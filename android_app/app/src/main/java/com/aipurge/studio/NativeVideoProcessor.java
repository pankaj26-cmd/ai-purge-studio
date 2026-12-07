package com.aipurge.studio;

import android.graphics.SurfaceTexture;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLExt;
import android.opengl.EGLSurface;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.os.Build;
import android.os.Handler;
import android.os.HandlerThread;
import android.view.Surface;
import java.io.File;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;

/**
 * Hardware-accelerated Android video cleaner:
 * - Lossless mode: MediaExtractor + MediaMuxer fast remux (strips C2PA/UUID/XMP/udta boxes in <0.5s).
 * - Stealth / Crop / Corner Patch modes: Hardware MediaCodec decode -> OpenGL ES 2.0 GPU filter -> MediaCodec H.264 encode -> MediaMuxer.
 */
public class NativeVideoProcessor {

    public interface ProgressListener {
        void onProgress(int pct, String label);
    }

    public interface AbortChecker {
        boolean isCancelled();
    }

    public static void cleanVideo(
        File inFile,
        File outFile,
        String mode,
        String wmMode,
        String wmCorner,
        int wmMargin,
        int patchW,
        int patchH,
        int quality,
        ProgressListener listener,
        AbortChecker abortChecker
    ) throws Exception {
        if ("lossless".equals(mode) && "none".equals(wmMode)) {
            if (listener != null) listener.onProgress(40, "Hardware lossless remuxing (stripping C2PA/atoms)...");
            remuxLossless(inFile, outFile, abortChecker);
            if (listener != null) listener.onProgress(100, "Lossless hardware purge complete!");
            return;
        }
        transcodeWithGpuFilter(inFile, outFile, mode, wmMode, wmCorner, wmMargin, patchW, patchH, quality, listener, abortChecker);
    }

    public static void remuxLossless(File inFile, File outFile, AbortChecker abortChecker) throws Exception {
        MediaExtractor extractor = new MediaExtractor();
        MediaMuxer muxer = null;
        try {
            extractor.setDataSource(inFile.getAbsolutePath());
            int trackCount = extractor.getTrackCount();
            muxer = new MediaMuxer(outFile.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);

            int[] indexMap = new int[trackCount];
            int maxBufSize = 256 * 1024;
            int videoRotation = 0;

            for (int i = 0; i < trackCount; i++) {
                MediaFormat fmt = extractor.getTrackFormat(i);
                String mime = fmt.getString(MediaFormat.KEY_MIME);
                if (mime != null && (mime.startsWith("video/") || mime.startsWith("audio/"))) {
                    extractor.selectTrack(i);
                    indexMap[i] = muxer.addTrack(fmt);
                    if (fmt.containsKey(MediaFormat.KEY_MAX_INPUT_SIZE)) {
                        maxBufSize = Math.max(maxBufSize, fmt.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE));
                    }
                    if (mime.startsWith("video/") && fmt.containsKey(MediaFormat.KEY_ROTATION)) {
                        videoRotation = fmt.getInteger(MediaFormat.KEY_ROTATION);
                    }
                } else {
                    indexMap[i] = -1;
                }
            }

            if (videoRotation != 0) {
                muxer.setOrientationHint(videoRotation);
            }
            muxer.start();

            ByteBuffer buf = ByteBuffer.allocateDirect(maxBufSize);
            MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
            while (true) {
                if (abortChecker != null && abortChecker.isCancelled()) {
                    throw new java.util.concurrent.CancellationException("Aborted by user");
                }
                int trackIdx = extractor.getSampleTrackIndex();
                if (trackIdx < 0) break;
                int muxIdx = indexMap[trackIdx];
                if (muxIdx >= 0) {
                    info.offset = 0;
                    info.size = extractor.readSampleData(buf, 0);
                    if (info.size < 0) break;
                    info.presentationTimeUs = extractor.getSampleTime();
                    int sampleFlags = extractor.getSampleFlags();
                    int codecFlags = 0;
                    if ((sampleFlags & MediaExtractor.SAMPLE_FLAG_SYNC) != 0) {
                        codecFlags |= MediaCodec.BUFFER_FLAG_KEY_FRAME;
                    }
                    info.flags = codecFlags;
                    muxer.writeSampleData(muxIdx, buf, info);
                }
                extractor.advance();
            }
        } finally {
            try { extractor.release(); } catch (Exception ignored) {}
            if (muxer != null) {
                try { muxer.stop(); } catch (Exception ignored) {}
                try { muxer.release(); } catch (Exception ignored) {}
            }
        }
    }

    private static void transcodeWithGpuFilter(
        File inFile,
        File outFile,
        String mode,
        String wmMode,
        String wmCorner,
        int wmMargin,
        int patchW,
        int patchH,
        int quality,
        ProgressListener listener,
        AbortChecker abortChecker
    ) throws Exception {
        MediaExtractor videoExtractor = new MediaExtractor();
        MediaExtractor audioExtractor = new MediaExtractor();
        MediaMuxer muxer = null;
        MediaCodec decoder = null;
        MediaCodec encoder = null;
        Surface decoderSurface = null;
        Surface encoderSurface = null;
        SurfaceTexture surfaceTexture = null;
        HandlerThread frameThread = null;
        EglHelper egl = null;

        try {
            videoExtractor.setDataSource(inFile.getAbsolutePath());
            int videoTrack = -1;
            MediaFormat inVideoFmt = null;
            for (int i = 0; i < videoExtractor.getTrackCount(); i++) {
                MediaFormat f = videoExtractor.getTrackFormat(i);
                String m = f.getString(MediaFormat.KEY_MIME);
                if (m != null && m.startsWith("video/")) {
                    videoTrack = i;
                    inVideoFmt = f;
                    break;
                }
            }
            if (videoTrack < 0 || inVideoFmt == null) {
                throw new Exception("No video track found");
            }
            videoExtractor.selectTrack(videoTrack);

            int srcW = inVideoFmt.getInteger(MediaFormat.KEY_WIDTH);
            int srcH = inVideoFmt.getInteger(MediaFormat.KEY_HEIGHT);
            int rotation = inVideoFmt.containsKey(MediaFormat.KEY_ROTATION) ? inVideoFmt.getInteger(MediaFormat.KEY_ROTATION) : 0;
            long durationUs = inVideoFmt.containsKey(MediaFormat.KEY_DURATION) ? inVideoFmt.getLong(MediaFormat.KEY_DURATION) : 1_000_000L;
            int fps = inVideoFmt.containsKey(MediaFormat.KEY_FRAME_RATE) ? inVideoFmt.getInteger(MediaFormat.KEY_FRAME_RATE) : 30;
            if (fps <= 0 || fps > 120) fps = 30;

            // Compute visual dimensions accounting for orientation
            int dispW = (rotation == 90 || rotation == 270) ? srcH : srcW;
            int dispH = (rotation == 90 || rotation == 270) ? srcW : srcH;

            int cropBottomPx = ("bottom_bar".equals(wmMode) && dispH > wmMargin + 60) ? wmMargin : 0;
            int targetW = dispW;
            int targetH = dispH - cropBottomPx;

            // Cap at 1080p for guaranteed hardware encoder compatibility
            int maxDim = 1080;
            if (Math.max(targetW, targetH) > maxDim) {
                float sc = (float) maxDim / Math.max(targetW, targetH);
                targetW = Math.round(targetW * sc);
                targetH = Math.round(targetH * sc);
            }
            targetW = Math.max(16, targetW - (targetW % 2));
            targetH = Math.max(16, targetH - (targetH % 2));

            MediaFormat outVideoFmt = MediaFormat.createVideoFormat("video/avc", targetW, targetH);
            outVideoFmt.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
            float qFactor = Math.max(0.5f, Math.min(1.5f, (quality - 65) / 25.0f));
            int bitrate = Math.round(Math.max(2_500_000, Math.min(10_000_000, targetW * targetH * 4.5f * qFactor)));
            outVideoFmt.setInteger(MediaFormat.KEY_BIT_RATE, bitrate);
            outVideoFmt.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
            outVideoFmt.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);

            encoder = MediaCodec.createEncoderByType("video/avc");
            encoder.configure(outVideoFmt, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
            encoderSurface = encoder.createInputSurface();
            encoder.start();

            egl = new EglHelper(encoderSurface);
            egl.makeCurrent();

            float cropFrac = (float) cropBottomPx / Math.max(1, dispH);
            float noiseAmp = "deep_stealth".equals(mode) ? 0.012f : ("stealth".equals(mode) ? 0.006f : 0.0f);
            float gridInset = ("stealth".equals(mode) || "deep_stealth".equals(mode)) ? 0.0018f : 0.0f;
            float gammaVal = "deep_stealth".equals(mode) ? 1.004f : ("stealth".equals(mode) ? 1.002f : 1.0f);

            // Normalized corner patch rect [x1, y1, x2, y2] in UV space (0..1, origin bottom-left in GL)
            float[] patchRect = new float[]{0f, 0f, 0f, 0f};
            if ("corner_patch".equals(wmMode)) {
                float pwFrac = Math.min(0.45f, (float) patchW / Math.max(1, dispW));
                float phFrac = Math.min(0.40f, (float) patchH / Math.max(1, dispH));
                float padX = 8f / Math.max(1, dispW);
                float padY = 8f / Math.max(1, dispH);
                if ("bottom_left".equals(wmCorner)) {
                    patchRect = new float[]{padX, padY, padX + pwFrac, padY + phFrac};
                } else if ("top_right".equals(wmCorner)) {
                    patchRect = new float[]{1f - padX - pwFrac, 1f - padY - phFrac, 1f - padX, 1f - padY};
                } else if ("top_left".equals(wmCorner)) {
                    patchRect = new float[]{padX, 1f - padY - phFrac, padX + pwFrac, 1f - padY};
                } else {
                    // bottom_right
                    patchRect = new float[]{1f - padX - pwFrac, padY, 1f - padX, padY + phFrac};
                }
            }

            GpuRenderer renderer = new GpuRenderer(cropFrac, gridInset, noiseAmp, gammaVal, patchRect);
            surfaceTexture = new SurfaceTexture(renderer.getTextureId());
            frameThread = new HandlerThread("AIPurgeGLFrame");
            frameThread.start();
            Handler frameHandler = new Handler(frameThread.getLooper());
            final Object frameSync = new Object();
            final boolean[] frameAvailable = new boolean[]{false};
            surfaceTexture.setOnFrameAvailableListener(new SurfaceTexture.OnFrameAvailableListener() {
                @Override
                public void onFrameAvailable(SurfaceTexture st) {
                    synchronized (frameSync) {
                        frameAvailable[0] = true;
                        frameSync.notifyAll();
                    }
                }
            }, frameHandler);
            decoderSurface = new Surface(surfaceTexture);

            String inMime = inVideoFmt.getString(MediaFormat.KEY_MIME);
            decoder = MediaCodec.createDecoderByType(inMime);
            decoder.configure(inVideoFmt, decoderSurface, null, 0);
            decoder.start();

            // Prepare audio extractor track only if MP4-muxer compatible (AAC / MP3)
            audioExtractor.setDataSource(inFile.getAbsolutePath());
            int audioTrack = -1;
            MediaFormat audioFmt = null;
            for (int i = 0; i < audioExtractor.getTrackCount(); i++) {
                MediaFormat f = audioExtractor.getTrackFormat(i);
                String m = f.getString(MediaFormat.KEY_MIME);
                if (m != null && ("audio/mp4a-latm".equals(m) || "audio/mpeg".equals(m))) {
                    audioTrack = i;
                    audioFmt = f;
                    audioExtractor.selectTrack(i);
                    break;
                }
            }

            muxer = new MediaMuxer(outFile.getAbsolutePath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
            int muxVideoTrack = -1;
            int muxAudioTrack = -1;
            boolean muxerStarted = false;
            boolean audioDone = (audioTrack < 0);
            ByteBuffer audioBuf = (audioTrack >= 0) ? ByteBuffer.allocateDirect(256 * 1024) : null;
            MediaCodec.BufferInfo aInfo = new MediaCodec.BufferInfo();
            long lastVideoPts = 0L;

            MediaCodec.BufferInfo decInfo = new MediaCodec.BufferInfo();
            MediaCodec.BufferInfo encInfo = new MediaCodec.BufferInfo();
            boolean inputDone = false;
            boolean decoderDone = false;
            boolean encoderDone = false;
            float[] texMatrix = new float[16];
            int frameIndex = 0;
            long lastProgressMs = 0L;

            while (!encoderDone) {
                if (abortChecker != null && abortChecker.isCancelled()) {
                    throw new java.util.concurrent.CancellationException("Aborted by user");
                }
                // Feed decoder input
                if (!inputDone) {
                    int inIdx = decoder.dequeueInputBuffer(2_000);
                    if (inIdx >= 0) {
                        ByteBuffer inBuf = decoder.getInputBuffer(inIdx);
                        int sampleSize = videoExtractor.readSampleData(inBuf, 0);
                        if (sampleSize < 0) {
                            decoder.queueInputBuffer(inIdx, 0, 0, 0L, MediaCodec.BUFFER_FLAG_END_OF_STREAM);
                            inputDone = true;
                        } else {
                            long pts = videoExtractor.getSampleTime();
                            decoder.queueInputBuffer(inIdx, 0, sampleSize, pts, 0);
                            videoExtractor.advance();
                        }
                    }
                }

                // Drain decoder -> render via GPU -> feed encoder surface
                if (!decoderDone) {
                    int outIdx = decoder.dequeueOutputBuffer(decInfo, 2_000);
                    if (outIdx >= 0) {
                        boolean doRender = decInfo.size != 0;
                        if (doRender) {
                            synchronized (frameSync) {
                                frameAvailable[0] = false;
                            }
                        }
                        decoder.releaseOutputBuffer(outIdx, doRender);
                        if (doRender) {
                            synchronized (frameSync) {
                                long deadline = System.currentTimeMillis() + 800;
                                while (!frameAvailable[0]) {
                                    if (abortChecker != null && abortChecker.isCancelled()) {
                                        throw new java.util.concurrent.CancellationException("Aborted by user");
                                    }
                                    long rem = deadline - System.currentTimeMillis();
                                    if (rem <= 0) break;
                                    frameSync.wait(Math.min(100, rem));
                                }
                                frameAvailable[0] = false;
                            }
                            surfaceTexture.updateTexImage();
                            surfaceTexture.getTransformMatrix(texMatrix);
                            renderer.drawFrame(texMatrix, targetW, targetH, frameIndex++);
                            egl.setPresentationTime(decInfo.presentationTimeUs * 1000L);
                            egl.swapBuffers();
                            lastVideoPts = Math.max(lastVideoPts, decInfo.presentationTimeUs);

                            long nowMs = System.currentTimeMillis();
                            if (listener != null && (nowMs - lastProgressMs >= 80 || (decInfo.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0)) {
                                lastProgressMs = nowMs;
                                int pct;
                                if (durationUs > 0 && decInfo.presentationTimeUs > 0) {
                                    pct = (int) Math.min(89, 21 + (decInfo.presentationTimeUs * 68L / durationUs));
                                } else {
                                    pct = Math.min(85, 21 + (frameIndex % 65));
                                }
                                listener.onProgress(pct, "Hardware GPU cleaning (" + frameIndex + " frames)...");
                            }
                        }
                        if ((decInfo.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) {
                            decoderDone = true;
                            encoder.signalEndOfInputStream();
                        }
                    }
                }

                // Drain encoder -> write to muxer and interleave audio chronologically
                // Non-blocking drain (0us) while decoding frames; wait up to 5ms only after EOS
                while (true) {
                    int encIdx = encoder.dequeueOutputBuffer(encInfo, decoderDone ? 5_000 : 0);
                    if (encIdx == MediaCodec.INFO_TRY_AGAIN_LATER) {
                        break;
                    } else if (encIdx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
                        if (muxerStarted) throw new Exception("Encoder format changed twice");
                        MediaFormat newFmt = encoder.getOutputFormat();
                        muxVideoTrack = muxer.addTrack(newFmt);
                        if (audioTrack >= 0 && audioFmt != null) {
                            muxAudioTrack = muxer.addTrack(audioFmt);
                        }
                        muxer.start();
                        muxerStarted = true;
                    } else if (encIdx >= 0) {
                        ByteBuffer encodedBuf = encoder.getOutputBuffer(encIdx);
                        if ((encInfo.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) != 0) {
                            encInfo.size = 0;
                        }
                        if (encInfo.size != 0 && muxerStarted) {
                            encodedBuf.position(encInfo.offset);
                            encodedBuf.limit(encInfo.offset + encInfo.size);
                            muxer.writeSampleData(muxVideoTrack, encodedBuf, encInfo);
                            lastVideoPts = Math.max(lastVideoPts, encInfo.presentationTimeUs);
                        }
                        encoder.releaseOutputBuffer(encIdx, false);
                        if ((encInfo.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) {
                            encoderDone = true;
                            break;
                        }
                    }
                }

                // Interleave audio samples up to current video PTS
                if (muxerStarted && muxAudioTrack >= 0 && !audioDone && audioBuf != null) {
                    while (true) {
                        int aTrackIdx = audioExtractor.getSampleTrackIndex();
                        if (aTrackIdx < 0) {
                            audioDone = true;
                            break;
                        }
                        long aPts = audioExtractor.getSampleTime();
                        if (!encoderDone && aPts > lastVideoPts) {
                            break;
                        }
                        int sz = audioExtractor.readSampleData(audioBuf, 0);
                        if (sz < 0) {
                            audioDone = true;
                            break;
                        }
                        aInfo.offset = 0;
                        aInfo.size = sz;
                        aInfo.presentationTimeUs = aPts;
                        int sf = audioExtractor.getSampleFlags();
                        aInfo.flags = ((sf & MediaExtractor.SAMPLE_FLAG_SYNC) != 0) ? MediaCodec.BUFFER_FLAG_KEY_FRAME : 0;
                        muxer.writeSampleData(muxAudioTrack, audioBuf, aInfo);
                        audioExtractor.advance();
                    }
                }
            }
        } finally {
            try { if (decoder != null) { decoder.stop(); decoder.release(); } } catch (Exception ignored) {}
            try { if (encoder != null) { encoder.stop(); encoder.release(); } } catch (Exception ignored) {}
            try { if (decoderSurface != null) decoderSurface.release(); } catch (Exception ignored) {}
            try { if (surfaceTexture != null) surfaceTexture.release(); } catch (Exception ignored) {}
            try { if (frameThread != null) frameThread.quitSafely(); } catch (Exception ignored) {}
            try { if (egl != null) egl.release(); } catch (Exception ignored) {}
            try { videoExtractor.release(); } catch (Exception ignored) {}
            try { audioExtractor.release(); } catch (Exception ignored) {}
            try {
                if (muxer != null) {
                    muxer.stop();
                    muxer.release();
                }
            } catch (Exception ignored) {}
        }
    }

    private static class EglHelper {
        private EGLDisplay display = EGL14.EGL_NO_DISPLAY;
        private EGLContext context = EGL14.EGL_NO_CONTEXT;
        private EGLSurface surface = EGL14.EGL_NO_SURFACE;

        EglHelper(Surface inputSurface) {
            display = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
            int[] ver = new int[2];
            EGL14.eglInitialize(display, ver, 0, ver, 1);

            int[] attribs = {
                EGL14.EGL_RED_SIZE, 8,
                EGL14.EGL_GREEN_SIZE, 8,
                EGL14.EGL_BLUE_SIZE, 8,
                EGL14.EGL_ALPHA_SIZE, 8,
                EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT,
                0x3142, 1, // EGL_RECORDABLE_ANDROID
                EGL14.EGL_NONE
            };
            EGLConfig[] configs = new EGLConfig[1];
            int[] numConfigs = new int[1];
            EGL14.eglChooseConfig(display, attribs, 0, configs, 0, 1, numConfigs, 0);

            int[] ctxAttribs = { EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE };
            context = EGL14.eglCreateContext(display, configs[0], EGL14.EGL_NO_CONTEXT, ctxAttribs, 0);

            int[] surfAttribs = { EGL14.EGL_NONE };
            surface = EGL14.eglCreateWindowSurface(display, configs[0], inputSurface, surfAttribs, 0);
        }

        void makeCurrent() {
            EGL14.eglMakeCurrent(display, surface, surface, context);
        }

        void setPresentationTime(long nsecs) {
            EGLExt.eglPresentationTimeANDROID(display, surface, nsecs);
        }

        void swapBuffers() {
            EGL14.eglSwapBuffers(display, surface);
        }

        void release() {
            if (display != EGL14.EGL_NO_DISPLAY) {
                EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
                if (surface != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(display, surface);
                if (context != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(display, context);
                EGL14.eglTerminate(display);
            }
            display = EGL14.EGL_NO_DISPLAY;
            context = EGL14.EGL_NO_CONTEXT;
            surface = EGL14.EGL_NO_SURFACE;
        }
    }

    private static class GpuRenderer {
        private static final String VS =
            "uniform mat4 uTexMatrix;\n" +
            "uniform float uCropBottom;\n" +
            "attribute vec4 aPos;\n" +
            "attribute vec4 aTexCoord;\n" +
            "varying vec2 vTex;\n" +
            "varying vec2 vScreen;\n" +
            "void main() {\n" +
            "  gl_Position = aPos;\n" +
            "  vScreen = aPos.xy * 0.5 + 0.5;\n" +
            "  float cy = (uCropBottom > 0.001) ? mix(uCropBottom, 1.0, aTexCoord.y) : aTexCoord.y;\n" +
            "  vTex = (uTexMatrix * vec4(aTexCoord.x, cy, 0.0, 1.0)).xy;\n" +
            "}\n";

        private static final String FS =
            "#extension GL_OES_EGL_image_external : require\n" +
            "precision mediump float;\n" +
            "uniform samplerExternalOES sTex;\n" +
            "uniform float uGridInset;\n" +
            "uniform float uNoiseAmp;\n" +
            "uniform float uGamma;\n" +
            "uniform float uFrame;\n" +
            "uniform vec4 uPatchRect;\n" +
            "varying vec2 vTex;\n" +
            "varying vec2 vScreen;\n" +
            "float rand(vec2 co) {\n" +
            "  return fract(sin(dot(co, vec2(12.9898, 78.233)) + uFrame * 0.37) * 43758.5453);\n" +
            "}\n" +
            "void main() {\n" +
            "  vec2 uv = mix(vec2(uGridInset), vec2(1.0 - uGridInset), vTex);\n" +
            "  vec3 col = texture2D(sTex, clamp(uv, 0.0, 1.0)).rgb;\n" +
            "  if (uPatchRect.z > uPatchRect.x && vScreen.x >= uPatchRect.x && vScreen.x <= uPatchRect.z && vScreen.y >= uPatchRect.y && vScreen.y <= uPatchRect.w) {\n" +
            "    float w = uPatchRect.z - uPatchRect.x;\n" +
            "    float h = uPatchRect.w - uPatchRect.y;\n" +
            "    float tx = (vScreen.x - uPatchRect.x) / w;\n" +
            "    float ty = (vScreen.y - uPatchRect.y) / h;\n" +
            "    vec2 topUv = vec2(uv.x, clamp(uv.y + (uPatchRect.w - vScreen.y + 0.015), 0.0, 1.0));\n" +
            "    vec2 botUv = vec2(uv.x, clamp(uv.y - (vScreen.y - uPatchRect.y + 0.015), 0.0, 1.0));\n" +
            "    vec3 cTop = texture2D(sTex, topUv).rgb;\n" +
            "    vec3 cBot = texture2D(sTex, botUv).rgb;\n" +
            "    col = mix(cBot, cTop, ty);\n" +
            "  }\n" +
            "  if (uNoiseAmp > 0.0) {\n" +
            "    float n = (rand(vScreen * 512.0) - 0.5) * uNoiseAmp;\n" +
            "    col = clamp(pow(clamp(col + vec3(n), 0.0, 1.0), vec3(uGamma)), 0.0, 1.0);\n" +
            "  }\n" +
            "  gl_FragColor = vec4(col, 1.0);\n" +
            "}\n";

        private final int program;
        private final int texId;
        private final FloatBuffer quadBuf;
        private final float cropBottom, gridInset, noiseAmp, gamma;
        private final float[] patchRect;

        GpuRenderer(float cropBottom, float gridInset, float noiseAmp, float gamma, float[] patchRect) {
            this.cropBottom = cropBottom;
            this.gridInset = gridInset;
            this.noiseAmp = noiseAmp;
            this.gamma = gamma;
            this.patchRect = patchRect;

            float[] quad = {
                -1f, -1f, 0f, 0f,
                 1f, -1f, 1f, 0f,
                -1f,  1f, 0f, 1f,
                 1f,  1f, 1f, 1f
            };
            quadBuf = ByteBuffer.allocateDirect(quad.length * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();
            quadBuf.put(quad).position(0);

            int vs = loadShader(GLES20.GL_VERTEX_SHADER, VS);
            int fs = loadShader(GLES20.GL_FRAGMENT_SHADER, FS);
            program = GLES20.glCreateProgram();
            GLES20.glAttachShader(program, vs);
            GLES20.glAttachShader(program, fs);
            GLES20.glLinkProgram(program);

            int[] tex = new int[1];
            GLES20.glGenTextures(1, tex, 0);
            texId = tex[0];
            GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, texId);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_MAG_FILTER, GLES20.GL_LINEAR);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_CLAMP_TO_EDGE);
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, GLES20.GL_TEXTURE_WRAP_T, GLES20.GL_CLAMP_TO_EDGE);
        }

        int getTextureId() {
            return texId;
        }

        void drawFrame(float[] texMatrix, int w, int h, int frameIdx) {
            GLES20.glViewport(0, 0, w, h);
            GLES20.glUseProgram(program);

            int aPos = GLES20.glGetAttribLocation(program, "aPos");
            int aTex = GLES20.glGetAttribLocation(program, "aTexCoord");
            quadBuf.position(0);
            GLES20.glVertexAttribPointer(aPos, 2, GLES20.GL_FLOAT, false, 16, quadBuf);
            GLES20.glEnableVertexAttribArray(aPos);
            quadBuf.position(2);
            GLES20.glVertexAttribPointer(aTex, 2, GLES20.GL_FLOAT, false, 16, quadBuf);
            GLES20.glEnableVertexAttribArray(aTex);

            GLES20.glUniformMatrix4fv(GLES20.glGetUniformLocation(program, "uTexMatrix"), 1, false, texMatrix, 0);
            GLES20.glUniform1f(GLES20.glGetUniformLocation(program, "uCropBottom"), cropBottom);
            GLES20.glUniform1f(GLES20.glGetUniformLocation(program, "uGridInset"), gridInset);
            GLES20.glUniform1f(GLES20.glGetUniformLocation(program, "uNoiseAmp"), noiseAmp);
            GLES20.glUniform1f(GLES20.glGetUniformLocation(program, "uGamma"), gamma);
            GLES20.glUniform1f(GLES20.glGetUniformLocation(program, "uFrame"), (float) frameIdx);
            GLES20.glUniform4f(GLES20.glGetUniformLocation(program, "uPatchRect"), patchRect[0], patchRect[1], patchRect[2], patchRect[3]);

            GLES20.glActiveTexture(GLES20.GL_TEXTURE0);
            GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, texId);
            GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        }

        private static int loadShader(int type, String src) {
            int s = GLES20.glCreateShader(type);
            GLES20.glShaderSource(s, src);
            GLES20.glCompileShader(s);
            return s;
        }
    }
}
