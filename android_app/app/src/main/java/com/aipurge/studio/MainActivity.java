package com.aipurge.studio;

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.view.Window;
import android.webkit.DownloadListener;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.BufferedOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class MainActivity extends Activity {
    private static final int FILE_CHOOSER_REQUEST = 1001;
    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;

    private static class PendingSave {
        String filename;
        String mimeType;
        boolean isVideo;
        boolean isZip;
        Uri mediaUri;
        File legacyFile;
        OutputStream outputStream;
    }

    private static class SharedItem {
        String name;
        String mimeType;
        File cacheFile;
        long size;
    }

    private static class NativeVideoJob {
        File inFile;
        File outFile;
        OutputStream inStream;
        volatile boolean cancelled = false;
        volatile boolean done = false;
        volatile boolean ok = false;
        volatile boolean aborted = false;
        volatile long outSize = 0L;
        volatile int pct = 20;
        volatile String label = "Preparing hardware engine...";
        volatile String error = null;
    }

    private static class PendingShare {
        File file;
        String filename;
        String mimeType;
        OutputStream outputStream;
    }

    private final List<SharedItem> pendingShares = new ArrayList<>();

    public class WebAppInterface {
        private final Map<String, PendingSave> pendingSaves = new HashMap<>();
        private final Map<String, NativeVideoJob> videoJobs = new HashMap<>();
        private final Map<String, PendingShare> outgoingShares = new HashMap<>();
        private final Map<String, ArrayList<String>> outgoingShareBatches = new HashMap<>();

        // --- Share-to-App Receiver Methods ---
        @JavascriptInterface
        public int getPendingShareCount() {
            synchronized (pendingShares) {
                return pendingShares.size();
            }
        }

        @JavascriptInterface
        public String getSharedFileMeta(int index) {
            synchronized (pendingShares) {
                if (index < 0 || index >= pendingShares.size()) return "{}";
                SharedItem item = pendingShares.get(index);
                String safeName = item.name.replace("\\", "\\\\").replace("\"", "\\\"");
                String safeMime = item.mimeType.replace("\\", "\\\\").replace("\"", "\\\"");
                return "{\"name\":\"" + safeName + "\",\"mimeType\":\"" + safeMime + "\",\"size\":" + item.size + "}";
            }
        }

        @JavascriptInterface
        public String readSharedFileChunk(int index, long offset, int length) {
            SharedItem item;
            synchronized (pendingShares) {
                if (index < 0 || index >= pendingShares.size()) return "";
                item = pendingShares.get(index);
            }
            try (FileInputStream fis = new FileInputStream(item.cacheFile)) {
                if (offset > 0) {
                    long skipped = fis.skip(offset);
                    if (skipped < offset) return "";
                }
                int toRead = (int) Math.min(length, Math.max(0, item.size - offset));
                if (toRead <= 0) return "";
                byte[] buf = new byte[toRead];
                int readTotal = 0;
                while (readTotal < toRead) {
                    int n = fis.read(buf, readTotal, toRead - readTotal);
                    if (n < 0) break;
                    readTotal += n;
                }
                return Base64.encodeToString(buf, 0, readTotal, Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void clearPendingShares() {
            synchronized (pendingShares) {
                for (SharedItem item : pendingShares) {
                    try {
                        if (item.cacheFile != null && item.cacheFile.exists()) {
                            item.cacheFile.delete();
                        }
                    } catch (Exception ignored) {}
                }
                pendingShares.clear();
            }
        }

        // --- Hardware Native Video Cleaning Bridge ---
        @JavascriptInterface
        public String startNativeVideo(final String filename) {
            try {
                String id = UUID.randomUUID().toString();
                File dir = new File(getCacheDir(), "vid_work");
                if (!dir.exists()) dir.mkdirs();
                NativeVideoJob job = new NativeVideoJob();
                job.inFile = new File(dir, id + "_in.mp4");
                job.outFile = new File(dir, id + "_out.mp4");
                job.inStream = new BufferedOutputStream(new FileOutputStream(job.inFile), 256 * 1024);
                synchronized (videoJobs) {
                    videoJobs.put(id, job);
                }
                return id;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void appendNativeVideoChunk(final String id, final String base64Chunk) {
            NativeVideoJob job;
            synchronized (videoJobs) {
                job = videoJobs.get(id);
            }
            if (job == null || job.inStream == null) return;
            try {
                byte[] bytes = Base64.decode(base64Chunk, Base64.DEFAULT);
                if (bytes != null && bytes.length > 0) {
                    job.inStream.write(bytes);
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void cancelNativeVideo(final String id) {
            NativeVideoJob job;
            synchronized (videoJobs) {
                job = videoJobs.get(id);
            }
            if (job != null) {
                job.cancelled = true;
            }
        }

        private String jsonEscape(String s) {
            if (s == null) return "";
            return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", " ").replace("\r", " ");
        }

        private String executeNativeVideoJob(
            final String id,
            final NativeVideoJob job,
            final String mode,
            final String wmMode,
            final String wmCorner,
            final int wmMargin,
            final int patchW,
            final int patchH,
            final int quality,
            final boolean pushUiCallbacks
        ) {
            try {
                if (job.inStream != null) {
                    job.inStream.flush();
                    job.inStream.close();
                    job.inStream = null;
                }
                job.pct = 21;
                job.label = "Starting hardware GPU pipeline...";
                NativeVideoProcessor.cleanVideo(
                    job.inFile,
                    job.outFile,
                    mode,
                    wmMode,
                    wmCorner,
                    wmMargin,
                    patchW,
                    patchH,
                    quality,
                    new NativeVideoProcessor.ProgressListener() {
                        @Override
                        public void onProgress(final int pct, final String label) {
                            if (job.cancelled) return;
                            job.pct = pct;
                            job.label = label;
                            if (pushUiCallbacks) {
                                runOnUiThread(new Runnable() {
                                    @Override
                                    public void run() {
                                        String safe = label.replace("'", "\\'");
                                        webView.evaluateJavascript("if (typeof window.onNativeVideoProgress === 'function') window.onNativeVideoProgress(" + pct + ", '" + safe + "');", null);
                                    }
                                });
                            }
                        }
                    },
                    new NativeVideoProcessor.AbortChecker() {
                        @Override
                        public boolean isCancelled() {
                            return job.cancelled;
                        }
                    }
                );
                long sz = job.outFile.exists() ? job.outFile.length() : 0;
                if (sz <= 0) {
                    job.ok = false;
                    job.error = "Empty output video";
                    job.done = true;
                    return "{\"ok\":false,\"error\":\"Empty output video\"}";
                }
                job.outSize = sz;
                job.pct = 90;
                job.label = "Hardware encode finished! Reading output...";
                job.ok = true;
                job.done = true;
                return "{\"ok\":true,\"size\":" + sz + "}";
            } catch (java.util.concurrent.CancellationException ce) {
                job.aborted = true;
                job.ok = false;
                job.done = true;
                cleanupNativeVideo(id);
                return "{\"ok\":false,\"aborted\":true}";
            } catch (Exception e) {
                String msg = e.getMessage() != null ? e.getMessage() : e.toString();
                job.error = msg;
                job.ok = false;
                job.done = true;
                return "{\"ok\":false,\"error\":\"" + jsonEscape(msg) + "\"}";
            }
        }

        @JavascriptInterface
        public String startNativeVideoAsync(
            final String id,
            final String mode,
            final String wmMode,
            final String wmCorner,
            final int wmMargin,
            final int patchW,
            final int patchH,
            final int quality
        ) {
            final NativeVideoJob job;
            synchronized (videoJobs) {
                job = videoJobs.get(id);
            }
            if (job == null) return "{\"started\":false,\"error\":\"Job missing\"}";
            job.done = false;
            job.ok = false;
            job.aborted = false;
            job.pct = 21;
            job.label = "Starting hardware GPU pipeline...";
            Thread worker = new Thread(new Runnable() {
                @Override
                public void run() {
                    executeNativeVideoJob(id, job, mode, wmMode, wmCorner, wmMargin, patchW, patchH, quality, false);
                }
            }, "AIPurgeVideoWorker");
            worker.start();
            return "{\"started\":true}";
        }

        @JavascriptInterface
        public String getNativeVideoStatus(final String id) {
            final NativeVideoJob job;
            synchronized (videoJobs) {
                job = videoJobs.get(id);
            }
            if (job == null) {
                return "{\"done\":true,\"ok\":false,\"aborted\":true,\"pct\":0,\"label\":\"Cancelled\"}";
            }
            return "{\"done\":" + job.done
                + ",\"ok\":" + job.ok
                + ",\"aborted\":" + job.aborted
                + ",\"pct\":" + job.pct
                + ",\"size\":" + job.outSize
                + ",\"label\":\"" + jsonEscape(job.label) + "\""
                + ",\"error\":\"" + jsonEscape(job.error) + "\"}";
        }

        @JavascriptInterface
        public String processNativeVideo(
            final String id,
            final String mode,
            final String wmMode,
            final String wmCorner,
            final int wmMargin,
            final int patchW,
            final int patchH,
            final int quality
        ) {
            final NativeVideoJob job;
            synchronized (videoJobs) {
                job = videoJobs.get(id);
            }
            if (job == null) return "{\"ok\":false,\"error\":\"Job missing\"}";
            return executeNativeVideoJob(id, job, mode, wmMode, wmCorner, wmMargin, patchW, patchH, quality, true);
        }

        @JavascriptInterface
        public String readNativeVideoOutChunk(final String id, final long offset, final int length) {
            NativeVideoJob job;
            synchronized (videoJobs) {
                job = videoJobs.get(id);
            }
            if (job == null || job.outFile == null || !job.outFile.exists()) return "";
            long total = job.outFile.length();
            try (FileInputStream fis = new FileInputStream(job.outFile)) {
                if (offset > 0) {
                    long skipped = fis.skip(offset);
                    if (skipped < offset) return "";
                }
                int toRead = (int) Math.min(length, Math.max(0, total - offset));
                if (toRead <= 0) return "";
                byte[] buf = new byte[toRead];
                int readTotal = 0;
                while (readTotal < toRead) {
                    int n = fis.read(buf, readTotal, toRead - readTotal);
                    if (n < 0) break;
                    readTotal += n;
                }
                return Base64.encodeToString(buf, 0, readTotal, Base64.NO_WRAP);
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void cleanupNativeVideo(final String id) {
            NativeVideoJob job;
            synchronized (videoJobs) {
                job = videoJobs.remove(id);
            }
            if (job == null) return;
            try { if (job.inStream != null) job.inStream.close(); } catch (Exception ignored) {}
            try { if (job.inFile != null) job.inFile.delete(); } catch (Exception ignored) {}
            try { if (job.outFile != null) job.outFile.delete(); } catch (Exception ignored) {}
        }

        // --- Chunked Gallery / Movies / Downloads Saver ---
        private PendingSave openSaveTarget(String filename, String mimeType) throws Exception {
            PendingSave ps = new PendingSave();
            ps.filename = filename;
            ps.mimeType = mimeType;

            String lowerName = filename.toLowerCase();
            String lowerMime = mimeType != null ? mimeType.toLowerCase() : "";
            ps.isZip = lowerName.endsWith(".zip") || lowerMime.contains("zip");
            ps.isVideo = !ps.isZip && (
                lowerMime.startsWith("video/")
                || lowerName.endsWith(".mp4")
                || lowerName.endsWith(".mov")
                || lowerName.endsWith(".webm")
                || lowerName.endsWith(".m4v")
                || lowerName.endsWith(".mkv")
            );

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, filename);
                values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);

                Uri targetUri;
                if (ps.isZip) {
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/AIPurgeStudio");
                    targetUri = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                } else if (ps.isVideo) {
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_MOVIES + "/AIPurgeStudio");
                    targetUri = MediaStore.Video.Media.EXTERNAL_CONTENT_URI;
                } else {
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_PICTURES + "/AIPurgeStudio");
                    targetUri = MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
                }

                Uri uri = getContentResolver().insert(targetUri, values);
                if (uri == null) {
                    throw new Exception("Could not allocate MediaStore storage record");
                }
                OutputStream os = getContentResolver().openOutputStream(uri);
                if (os == null) {
                    throw new Exception("Could not open MediaStore output stream");
                }
                ps.mediaUri = uri;
                ps.outputStream = os;
            } else {
                File targetDir;
                if (ps.isZip) {
                    targetDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                } else if (ps.isVideo) {
                    targetDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES);
                } else {
                    targetDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES);
                }
                File subDir = new File(targetDir, "AIPurgeStudio");
                if (!subDir.exists()) subDir.mkdirs();
                File outFile = new File(subDir, filename);
                ps.legacyFile = outFile;
                ps.outputStream = new FileOutputStream(outFile);
            }
            return ps;
        }

        private void finalizeSave(PendingSave ps) throws Exception {
            if (ps.outputStream != null) {
                ps.outputStream.flush();
                ps.outputStream.close();
                ps.outputStream = null;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && ps.mediaUri != null) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContentResolver().update(ps.mediaUri, values, null, null);
            } else if (ps.legacyFile != null) {
                Intent scanIntent = new Intent(Intent.ACTION_MEDIA_SCANNER_SCAN_FILE);
                scanIntent.setData(Uri.fromFile(ps.legacyFile));
                sendBroadcast(scanIntent);
            }

            final String msg;
            if (ps.isZip) {
                msg = "Saved to Downloads: " + ps.filename;
            } else if (ps.isVideo) {
                msg = "Video saved to Gallery / Movies: " + ps.filename;
            } else {
                msg = "Saved to Gallery / Pictures: " + ps.filename;
            }

            final String fname = ps.filename;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Toast.makeText(MainActivity.this, "✓ " + msg, Toast.LENGTH_LONG).show();
                    String safeName = fname.replace("'", "\\'");
                    webView.evaluateJavascript("if (typeof window.onNativeSaveSuccess === 'function') window.onNativeSaveSuccess('" + safeName + "');", null);
                }
            });
        }

        @JavascriptInterface
        public String startSave(final String filename, final String mimeType) {
            try {
                String id = UUID.randomUUID().toString();
                PendingSave ps = openSaveTarget(filename, mimeType);
                synchronized (pendingSaves) {
                    pendingSaves.put(id, ps);
                }
                return id;
            } catch (final Exception e) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(MainActivity.this, "Save init failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                });
                return "";
            }
        }

        @JavascriptInterface
        public void appendSaveChunk(final String saveId, final String base64Chunk) {
            PendingSave ps;
            synchronized (pendingSaves) {
                ps = pendingSaves.get(saveId);
            }
            if (ps == null || ps.outputStream == null) return;
            try {
                byte[] chunkBytes = Base64.decode(base64Chunk, Base64.DEFAULT);
                if (chunkBytes != null && chunkBytes.length > 0) {
                    ps.outputStream.write(chunkBytes);
                }
            } catch (final Exception e) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(MainActivity.this, "Save chunk failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                });
            }
        }

        @JavascriptInterface
        public void finishSave(final String saveId) {
            PendingSave ps;
            synchronized (pendingSaves) {
                ps = pendingSaves.remove(saveId);
            }
            if (ps == null) return;
            try {
                finalizeSave(ps);
            } catch (final Exception e) {
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        Toast.makeText(MainActivity.this, "Save failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                });
            }
        }

        @JavascriptInterface
        public void saveImage(final String base64Data, final String filename, final String mimeType) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        String cleanBase64 = base64Data;
                        int commaIdx = cleanBase64.indexOf(",");
                        if (commaIdx != -1) {
                            cleanBase64 = cleanBase64.substring(commaIdx + 1);
                        }
                        byte[] fileBytes = Base64.decode(cleanBase64, Base64.DEFAULT);
                        if (fileBytes == null || fileBytes.length == 0) {
                            throw new Exception("Empty payload received");
                        }
                        PendingSave ps = openSaveTarget(filename, mimeType);
                        ps.outputStream.write(fileBytes);
                        finalizeSave(ps);
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Save failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public String getAppVersionInfo() {
            try {
                android.content.pm.PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
                String vName = pInfo.versionName != null ? pInfo.versionName : "2.0.0";
                long vCode = (Build.VERSION.SDK_INT >= 28) ? pInfo.getLongVersionCode() : pInfo.versionCode;
                File srcApk = new File(getApplicationInfo().sourceDir);
                long apkBytes = srcApk.exists() ? srcApk.length() : 0L;
                return "{\"version\":\"" + jsonEscape(vName) + "\",\"code\":" + vCode + ",\"apkBytes\":" + apkBytes + ",\"isNativeApk\":true}";
            } catch (Exception e) {
                return "{\"version\":\"2.0.0\",\"code\":2,\"apkBytes\":0,\"isNativeApk\":true}";
            }
        }

        @JavascriptInterface
        public boolean shareCurrentApk() {
            try {
                android.content.pm.PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
                final String vName = pInfo.versionName != null ? pInfo.versionName : "2.0.0";
                final File srcApk = new File(getApplicationInfo().sourceDir);
                if (!srcApk.exists() || srcApk.length() <= 0) {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            Toast.makeText(MainActivity.this, "APK package unavailable on this device", Toast.LENGTH_LONG).show();
                        }
                    });
                    return false;
                }
                final String shareName = ("AI_Purge_Studio_v" + vName + ".apk").replaceAll("[^a-zA-Z0-9._-]", "_");
                final File outFile = prepareShareFile(shareName);
                Thread copyThread = new Thread(new Runnable() {
                    @Override
                    public void run() {
                        try (FileInputStream fis = new FileInputStream(srcApk);
                             FileOutputStream fos = new FileOutputStream(outFile)) {
                            byte[] buf = new byte[64 * 1024];
                            int n;
                            while ((n = fis.read(buf)) > 0) {
                                fos.write(buf, 0, n);
                            }
                            fos.flush();
                            final Uri apkUri = Uri.parse("content://" + ShareFileProvider.AUTHORITY + "/" + Uri.encode(outFile.getName()));
                            runOnUiThread(new Runnable() {
                                @Override
                                public void run() {
                                    try {
                                        Intent intent = new Intent(Intent.ACTION_SEND);
                                        intent.setType("application/vnd.android.package-archive");
                                        intent.putExtra(Intent.EXTRA_STREAM, apkUri);
                                        intent.putExtra(Intent.EXTRA_SUBJECT, "AI Purge Studio v" + vName + " (Android App APK)");
                                        intent.putExtra(Intent.EXTRA_TEXT, "Install AI Purge & Anti-SynthID Studio v" + vName + " to strip AI watermarks & metadata 100% offline. Open the attached APK file on Android to install.");
                                        intent.setClipData(ClipData.newRawUri(outFile.getName(), apkUri));
                                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                        Intent chooser = Intent.createChooser(intent, "Share AI Purge Studio v" + vName + " APK");
                                        chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                                        startActivity(chooser);
                                    } catch (Exception e) {
                                        Toast.makeText(MainActivity.this, "Failed to open APK share sheet: " + e.getMessage(), Toast.LENGTH_LONG).show();
                                    }
                                }
                            });
                        } catch (final Exception e) {
                            runOnUiThread(new Runnable() {
                                @Override
                                public void run() {
                                    Toast.makeText(MainActivity.this, "Could not prepare APK for sharing: " + e.getMessage(), Toast.LENGTH_LONG).show();
                                }
                            });
                        }
                    }
                }, "AIPurgeShareApkThread");
                copyThread.start();
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        // --- Direct Share to Any Installed Social App (Instagram / WhatsApp / TikTok / YouTube / X / etc.) ---
        private File prepareShareFile(String filename) throws Exception {
            File dir = new File(getCacheDir(), "share_out");
            if (!dir.exists()) dir.mkdirs();
            long now = System.currentTimeMillis();
            File[] existing = dir.listFiles();
            if (existing != null) {
                for (File f : existing) {
                    if (now - f.lastModified() > 600_000L) {
                        try { f.delete(); } catch (Exception ignored) {}
                    }
                }
            }
            String cleanName = new File(filename != null ? filename : "cleaned_media.mp4").getName()
                .replaceAll("[^a-zA-Z0-9._-]", "_");
            if (cleanName.isEmpty()) cleanName = "cleaned_media.bin";
            return new File(dir, cleanName);
        }

        @JavascriptInterface
        public String startShareFile(final String filename, final String mimeType) {
            try {
                String id = UUID.randomUUID().toString();
                File outFile = prepareShareFile(filename);
                PendingShare psh = new PendingShare();
                psh.file = outFile;
                psh.filename = outFile.getName();
                psh.mimeType = (mimeType != null && !mimeType.isEmpty())
                    ? mimeType
                    : ShareFileProvider.inferMimeType(outFile.getName());
                psh.outputStream = new BufferedOutputStream(new FileOutputStream(outFile), 256 * 1024);
                synchronized (outgoingShares) {
                    outgoingShares.put(id, psh);
                }
                return id;
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public void appendShareChunk(final String shareId, final String base64Chunk) {
            PendingShare psh;
            synchronized (outgoingShares) {
                psh = outgoingShares.get(shareId);
            }
            if (psh == null || psh.outputStream == null) return;
            try {
                byte[] chunkBytes = Base64.decode(base64Chunk, Base64.DEFAULT);
                if (chunkBytes != null && chunkBytes.length > 0) {
                    psh.outputStream.write(chunkBytes);
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public String startShareBatch() {
            String batchId = UUID.randomUUID().toString();
            synchronized (outgoingShareBatches) {
                outgoingShareBatches.put(batchId, new ArrayList<String>());
            }
            return batchId;
        }

        @JavascriptInterface
        public boolean finishShareFileToBatch(final String batchId, final String shareId) {
            PendingShare psh;
            synchronized (outgoingShares) {
                psh = outgoingShares.remove(shareId);
            }
            if (psh == null) return false;
            try {
                if (psh.outputStream != null) {
                    psh.outputStream.flush();
                    psh.outputStream.close();
                    psh.outputStream = null;
                }
                synchronized (outgoingShareBatches) {
                    ArrayList<String> list = outgoingShareBatches.get(batchId);
                    if (list != null) list.add(psh.filename);
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean finishShareBatch(final String batchId, final String title) {
            final ArrayList<String> filenames;
            synchronized (outgoingShareBatches) {
                filenames = outgoingShareBatches.remove(batchId);
            }
            if (filenames == null || filenames.isEmpty()) return false;
            final ArrayList<Uri> uris = new ArrayList<>();
            boolean hasVideo = false;
            boolean hasImage = false;
            for (String fn : filenames) {
                Uri u = Uri.parse("content://" + ShareFileProvider.AUTHORITY + "/" + Uri.encode(fn));
                uris.add(u);
                String mt = ShareFileProvider.inferMimeType(fn);
                if (mt.startsWith("video/")) hasVideo = true;
                else if (mt.startsWith("image/")) hasImage = true;
            }
            final String commonMime = (hasVideo && hasImage) ? "*/*" : (hasVideo ? "video/*" : (hasImage ? "image/*" : "*/*"));
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent intent = new Intent(uris.size() == 1 ? Intent.ACTION_SEND : Intent.ACTION_SEND_MULTIPLE);
                        intent.setType(commonMime);
                        if (uris.size() == 1) {
                            intent.putExtra(Intent.EXTRA_STREAM, uris.get(0));
                            intent.setClipData(ClipData.newRawUri("Cleaned Media", uris.get(0)));
                        } else {
                            intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
                            ClipData cd = ClipData.newRawUri("Cleaned Media", uris.get(0));
                            for (int i = 1; i < uris.size(); i++) {
                                cd.addItem(new ClipData.Item(uris.get(i)));
                            }
                            intent.setClipData(cd);
                        }
                        if (title != null && !title.isEmpty()) {
                            intent.putExtra(Intent.EXTRA_SUBJECT, title);
                        }
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        Intent chooser = Intent.createChooser(intent, "Share Cleaned Media to Social App");
                        chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(chooser);
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Could not open share sheet: " + e.getMessage(), Toast.LENGTH_LONG).show();
                    }
                }
            });
            return true;
        }

        @JavascriptInterface
        public boolean finishShareFile(final String shareId, final String title) {
            PendingShare psh;
            synchronized (outgoingShares) {
                psh = outgoingShares.remove(shareId);
            }
            if (psh == null) return false;
            try {
                if (psh.outputStream != null) {
                    psh.outputStream.flush();
                    psh.outputStream.close();
                    psh.outputStream = null;
                }
                final Uri contentUri = Uri.parse("content://" + ShareFileProvider.AUTHORITY + "/" + Uri.encode(psh.filename));
                final String mime = psh.mimeType;
                final String name = psh.filename;
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent shareIntent = new Intent(Intent.ACTION_SEND);
                            shareIntent.setType(mime);
                            shareIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                            if (title != null && !title.isEmpty()) {
                                shareIntent.putExtra(Intent.EXTRA_SUBJECT, title);
                            }
                            shareIntent.setClipData(ClipData.newRawUri(name, contentUri));
                            shareIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            Intent chooser = Intent.createChooser(shareIntent, "Share Cleaned Media to Social App");
                            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(chooser);
                        } catch (Exception e) {
                            Toast.makeText(MainActivity.this, "Could not open share sheet: " + e.getMessage(), Toast.LENGTH_LONG).show();
                        }
                    }
                });
                return true;
            } catch (Exception e) {
                return false;
            }
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        pruneStaleCacheDirs();

        webView = new WebView(this);
        setContentView(webView);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setMediaPlaybackRequiresUserGesture(false);

        webView.addJavascriptInterface(new WebAppInterface(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false;
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return false;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                notifyWebOfPendingShares();
            }
        });

        webView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimetype, long contentLength) {
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    try {
                        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        startActivity(intent);
                    } catch (Exception ignored) {}
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback, FileChooserParams fileChooserParams) {
                if (MainActivity.this.filePathCallback != null) {
                    MainActivity.this.filePathCallback.onReceiveValue(null);
                }
                MainActivity.this.filePathCallback = filePathCallback;

                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"});
                intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);

                try {
                    startActivityForResult(Intent.createChooser(intent, "Select AI Edited Photos or Videos"), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) {
                    if (MainActivity.this.filePathCallback != null) {
                        MainActivity.this.filePathCallback.onReceiveValue(null);
                        MainActivity.this.filePathCallback = null;
                    }
                    return false;
                }
            }
        });

        checkStoragePermissions();
        handleIncomingShareIntent(getIntent());

        webView.loadUrl("file:///android_asset/index.html");
    }

    private void pruneStaleCacheDirs() {
        long cutoff = System.currentTimeMillis() - (60L * 60L * 1000L);
        String[] subDirs = {"shared_in", "vid_work"};
        for (String sub : subDirs) {
            try {
                File dir = new File(getCacheDir(), sub);
                if (dir.exists() && dir.isDirectory()) {
                    File[] files = dir.listFiles();
                    if (files != null) {
                        for (File f : files) {
                            if (f.lastModified() < cutoff) {
                                f.delete();
                            }
                        }
                    }
                }
            } catch (Exception ignored) {}
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingShareIntent(intent);
        notifyWebOfPendingShares();
    }

    private void notifyWebOfPendingShares() {
        int count;
        synchronized (pendingShares) {
            count = pendingShares.size();
        }
        if (count > 0 && webView != null) {
            webView.post(new Runnable() {
                @Override
                public void run() {
                    webView.evaluateJavascript("if (typeof window.onNativeFilesShared === 'function') window.onNativeFilesShared();", null);
                }
            });
        }
    }

    private void handleIncomingShareIntent(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        List<Uri> uris = new ArrayList<>();

        if (Intent.ACTION_SEND.equals(action)) {
            Uri uri = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (uri != null) uris.add(uri);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> list = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (list != null) uris.addAll(list);
            else if (intent.getClipData() != null) {
                ClipData cd = intent.getClipData();
                for (int i = 0; i < cd.getItemCount(); i++) {
                    Uri u = cd.getItemAt(i).getUri();
                    if (u != null) uris.add(u);
                }
            }
        }
        if (uris.isEmpty()) return;

        File shareDir = new File(getCacheDir(), "shared_in");
        if (!shareDir.exists()) shareDir.mkdirs();

        for (Uri uri : uris) {
            try {
                String mime = getContentResolver().getType(uri);
                if (mime == null) mime = "application/octet-stream";
                String name = resolveDisplayName(uri, mime);
                File dst = new File(shareDir, UUID.randomUUID().toString() + "_" + name);

                try (InputStream is = getContentResolver().openInputStream(uri);
                     FileOutputStream fos = new FileOutputStream(dst)) {
                    if (is == null) continue;
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = is.read(buf)) >= 0) {
                        fos.write(buf, 0, n);
                    }
                }
                SharedItem item = new SharedItem();
                item.name = name;
                item.mimeType = mime;
                item.cacheFile = dst;
                item.size = dst.length();
                synchronized (pendingShares) {
                    pendingShares.add(item);
                }
            } catch (Exception ignored) {}
        }
    }

    private String resolveDisplayName(Uri uri, String mime) {
        String name = null;
        try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                if (idx >= 0) name = c.getString(idx);
            }
        } catch (Exception ignored) {}
        if (name == null || name.isEmpty()) {
            String ext = mime.startsWith("video/") ? ".mp4" : ".jpg";
            name = "shared_media" + ext;
        }
        return name;
    }

    private void checkStoragePermissions() {
        if (Build.VERSION.SDK_INT >= 33) {
            boolean needImages = checkSelfPermission("android.permission.READ_MEDIA_IMAGES") != PackageManager.PERMISSION_GRANTED;
            boolean needVideos = checkSelfPermission("android.permission.READ_MEDIA_VIDEO") != PackageManager.PERMISSION_GRANTED;
            if (needImages || needVideos) {
                requestPermissions(new String[]{
                    "android.permission.READ_MEDIA_IMAGES",
                    "android.permission.READ_MEDIA_VIDEO"
                }, 2001);
            }
        } else if (Build.VERSION.SDK_INT >= 23) {
            if (checkSelfPermission("android.permission.READ_EXTERNAL_STORAGE") != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(new String[]{"android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE"}, 2001);
            }
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST) {
            if (filePathCallback == null) return;
            Uri[] results = null;
            if (resultCode == Activity.RESULT_OK && data != null) {
                ClipData clipData = data.getClipData();
                if (clipData != null) {
                    int count = clipData.getItemCount();
                    results = new Uri[count];
                    for (int i = 0; i < count; i++) {
                        results[i] = clipData.getItemAt(i).getUri();
                    }
                } else if (data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
            }
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
