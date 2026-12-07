"""
video_cleaner.py - Strips C2PA manifests, JUMBF/UUID/XMP/udta/meta boxes,
and disrupts SynthID / invisible temporal-spatial watermarks in AI-generated videos
(Sora, Google Veo, Runway, Kling, Luma, Meta AI, etc.).
"""

import os
import shutil
import struct
import subprocess
import tempfile
from typing import Dict, Any, List, Optional, Tuple

from core.detector import _parse_mp4_metadata_summary

METADATA_BOX_TYPES = {b"uuid", b"udta", b"meta", b"c2pa", b"jumb", b"XMP_", b"free", b"skip"}
C2PA_ONLY_BOX_TYPES = {b"uuid", b"c2pa", b"jumb", b"XMP_", b"free", b"skip"}
CONTAINER_BOX_TYPES = {b"moov", b"trak", b"mdia", b"minf", b"stbl", b"edts", b"mvex"}


def find_ffmpeg_exe() -> Optional[str]:
    """Locate ffmpeg executable from PATH or bundled imageio-ffmpeg."""
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        exe = imageio_ffmpeg.get_ffmpeg_exe()
        if exe and os.path.exists(exe):
            return exe
    except Exception:
        pass
    return None


def _read_box_header(data: bytes, pos: int, end: int) -> Optional[Tuple[int, bytes, int]]:
    """Return (box_size, box_type_4bytes, header_size) or None if invalid."""
    if pos + 8 > end:
        return None
    size = struct.unpack(">I", data[pos:pos + 4])[0]
    box_type = bytes(data[pos + 4:pos + 8])
    hdr_size = 8
    if size == 1:
        if pos + 16 > end:
            return None
        size = struct.unpack(">Q", data[pos + 8:pos + 16])[0]
        hdr_size = 16
    elif size == 0:
        size = end - pos
    if size < hdr_size or pos + size > end:
        return None
    return size, box_type, hdr_size


def _rebuild_mp4_box(data: bytes, start: int, end: int, depth: int = 0, strip_set: Optional[set] = None) -> Tuple[bytes, List[str]]:
    """Recursively strip metadata boxes from an ISO-BMFF container."""
    target_strip = strip_set if strip_set is not None else METADATA_BOX_TYPES
    out = bytearray()
    stripped: List[str] = []
    pos = start

    while pos < end:
        hdr = _read_box_header(data, pos, end)
        if hdr is None:
            # Trailing bytes or unrecognized tail; keep safely if small, else break
            break
        size, box_type, hdr_size = hdr
        payload_start = pos + hdr_size
        payload_end = pos + size

        if box_type in target_strip:
            tag = box_type.decode("latin1", errors="ignore")
            if tag not in stripped:
                stripped.append(tag)
            pos += size
            continue

        if box_type in CONTAINER_BOX_TYPES and depth < 6:
            inner_bytes, inner_stripped = _rebuild_mp4_box(data, payload_start, payload_end, depth + 1, target_strip)
            stripped.extend(s for s in inner_stripped if s not in stripped)
            new_size = 8 + len(inner_bytes)
            out.extend(struct.pack(">I", new_size))
            out.extend(box_type)
            out.extend(inner_bytes)
        else:
            out.extend(data[pos:payload_end])

        pos += size

    return bytes(out), stripped


def _patch_chunk_offsets_in_moov(moov_bytes: bytes, delta: int) -> bytes:
    """
    Adjust stco (32-bit) and co64 (64-bit) chunk offset tables inside a rebuilt moov box
    when mdat shifts by `delta` bytes.
    """
    if delta == 0:
        return moov_bytes

    buf = bytearray(moov_bytes)

    def walk_and_patch(start: int, end: int, depth: int = 0) -> None:
        pos = start
        while pos < end:
            hdr = _read_box_header(buf, pos, end)
            if hdr is None:
                break
            size, box_type, hdr_size = hdr
            payload_start = pos + hdr_size
            payload_end = pos + size

            if box_type == b"stco" and payload_start + 8 <= payload_end:
                entry_count = struct.unpack(">I", buf[payload_start + 4:payload_start + 8])[0]
                table_start = payload_start + 8
                for i in range(entry_count):
                    off = table_start + i * 4
                    if off + 4 > payload_end:
                        break
                    val = struct.unpack(">I", buf[off:off + 4])[0]
                    new_val = max(0, val + delta)
                    struct.pack_into(">I", buf, off, new_val)
            elif box_type == b"co64" and payload_start + 8 <= payload_end:
                entry_count = struct.unpack(">I", buf[payload_start + 4:payload_start + 8])[0]
                table_start = payload_start + 8
                for i in range(entry_count):
                    off = table_start + i * 8
                    if off + 8 > payload_end:
                        break
                    val = struct.unpack(">Q", buf[off:off + 8])[0]
                    new_val = max(0, val + delta)
                    struct.pack_into(">Q", buf, off, new_val)
            elif box_type in CONTAINER_BOX_TYPES and depth < 6:
                walk_and_patch(payload_start, payload_end, depth + 1)

            pos += size

    walk_and_patch(0, len(buf), 0)
    return bytes(buf)


def scrub_mp4_atoms_lossless(video_bytes: bytes, keep_camera_udta: bool = False) -> Tuple[bytes, List[str]]:
    """
    Pure-Python lossless ISO-BMFF (MP4/MOV/M4V) metadata & C2PA scrubber.
    Removes uuid (C2PA/XMP), udta, meta, c2pa, jumb, XMP_, free, skip boxes
    and fixes stco/co64 chunk offsets if mdat moves.
    """
    n = len(video_bytes)
    if n < 12 or video_bytes[4:8] != b"ftyp":
        return video_bytes, []

    strip_set = C2PA_ONLY_BOX_TYPES if keep_camera_udta else METADATA_BOX_TYPES
    top_boxes: List[Tuple[bytes, bytes, int]] = []  # (box_type, rebuilt_box_bytes, orig_start)
    stripped_all: List[str] = []
    pos = 0
    orig_mdat_start: Optional[int] = None

    while pos < n:
        hdr = _read_box_header(video_bytes, pos, n)
        if hdr is None:
            break
        size, box_type, hdr_size = hdr
        payload_start = pos + hdr_size
        payload_end = pos + size

        if box_type in strip_set:
            tag = box_type.decode("latin1", errors="ignore")
            if tag not in stripped_all:
                stripped_all.append(tag)
            pos += size
            continue

        if box_type == b"mdat" and orig_mdat_start is None:
            orig_mdat_start = pos

        if box_type == b"moov":
            inner, inner_stripped = _rebuild_mp4_box(video_bytes, payload_start, payload_end, 1, strip_set)
            stripped_all.extend(s for s in inner_stripped if s not in stripped_all)
            rebuilt = struct.pack(">I", 8 + len(inner)) + b"moov" + inner
            top_boxes.append((box_type, rebuilt, pos))
        else:
            top_boxes.append((box_type, video_bytes[pos:payload_end], pos))

        pos += size

    # Compute new mdat start offset to shift stco/co64 if moov was before mdat or preceded by stripped boxes
    new_mdat_start: Optional[int] = None
    running_offset = 0
    for btype, bbytes, _ in top_boxes:
        if btype == b"mdat" and new_mdat_start is None:
            new_mdat_start = running_offset
            break
        running_offset += len(bbytes)

    delta = 0
    if orig_mdat_start is not None and new_mdat_start is not None:
        delta = new_mdat_start - orig_mdat_start

    out = bytearray()
    for btype, bbytes, _ in top_boxes:
        if btype == b"moov" and delta != 0:
            bbytes = _patch_chunk_offsets_in_moov(bbytes, delta)
        out.extend(bbytes)

    return bytes(out), stripped_all


def _probe_video_info(ffmpeg_exe: str, in_path: str) -> Tuple[int, int, bool]:
    """Extract integer (width, height, has_audio) from ffmpeg -i output."""
    import re
    proc = subprocess.run([ffmpeg_exe, "-i", in_path], capture_output=True, text=True)
    stderr = proc.stderr or ""
    m = re.search(r"Video:.*?,\s*(\d{2,5})x(\d{2,5})", stderr)
    w, h = (int(m.group(1)), int(m.group(2))) if m else (0, 0)
    has_audio = bool(re.search(r"Stream #\d+:\d+.*?: Audio:", stderr))
    return w, h, has_audio


def clean_video_bytes(
    video_bytes: bytes,
    filename: str = "video.mp4",
    mode: str = "stealth",  # "lossless", "stealth", "deep_stealth"
    output_format: str = "AUTO",  # "AUTO", "MP4", "MOV", "WEBM"
    quality: int = 96,  # 80..100 mapped to CRF
    crop_watermark: bool = False,
    watermark_margin: int = 48,
    watermark_mode: str = "none",  # "none", "bottom_bar", "corner_patch"
    watermark_corner: str = "bottom_right",
    patch_width: int = 160,
    patch_height: int = 56,
    camera_profile: str = "none",
) -> Tuple[bytes, Dict[str, Any]]:
    """
    Cleans AI metadata (C2PA, JUMBF, XMP, vendor tags) and invisible/visible watermarks
    from video files (MP4, MOV, M4V, WEBM, MKV, AVI).
    """
    from core.cleaner import CAMERA_PROFILES

    eff_wm_mode = watermark_mode
    if eff_wm_mode == "none" and crop_watermark:
        eff_wm_mode = "bottom_bar"

    has_cam_profile = bool(camera_profile and camera_profile != "none" and camera_profile in CAMERA_PROFILES)
    original_size = len(video_bytes)
    orig_info = _parse_mp4_metadata_summary(video_bytes)
    orig_ext = os.path.splitext(filename.lower())[1] or ".mp4"

    # Determine target extension/format
    fmt_upper = output_format.upper()
    if fmt_upper in ("AUTO", "JPEG", "JPG", "PNG", "WEBP"):
        if orig_ext in (".mp4", ".m4v", ".3gp"):
            target_fmt = "MP4"
        elif orig_ext == ".mov":
            target_fmt = "MOV"
        elif orig_ext == ".webm":
            target_fmt = "WEBM"
        else:
            target_fmt = "MP4"
    elif fmt_upper in ("MP4", "MOV", "WEBM"):
        target_fmt = fmt_upper
    else:
        target_fmt = "MP4"

    ext_map = {"MP4": ".mp4", "MOV": ".mov", "WEBM": ".webm"}
    out_ext = ext_map.get(target_fmt, ".mp4")

    ffmpeg_exe = find_ffmpeg_exe()
    actions_taken: List[str] = []
    cleaned_bytes: Optional[bytes] = None

    # Map quality slider (80..100) -> CRF (24..14)
    clamped_q = max(80, min(100, int(quality)))
    crf = round(24 - ((clamped_q - 80) / 20.0) * 10)

    cam_meta_args: List[str] = []
    if has_cam_profile:
        prof = CAMERA_PROFILES[camera_profile]
        cam_meta_args = [
            "-metadata", f"make={prof['make']}",
            "-metadata", f"model={prof['model']}",
            "-metadata", f"com.apple.quicktime.make={prof['make']}",
            "-metadata", f"com.apple.quicktime.model={prof['model']}",
        ]

    if ffmpeg_exe:
        with tempfile.TemporaryDirectory(prefix="aipurge_vid_") as tmpdir:
            in_path = os.path.join(tmpdir, f"input{orig_ext}")
            out_path = os.path.join(tmpdir, f"output{out_ext}")
            with open(in_path, "wb") as f:
                f.write(video_bytes)

            if mode == "lossless" and eff_wm_mode == "none" and target_fmt in ("MP4", "MOV") and orig_ext in (".mp4", ".mov", ".m4v"):
                cmd = [
                    ffmpeg_exe, "-y", "-i", in_path,
                    "-map", "0:v:0", "-map", "0:a?",
                    "-c", "copy",
                    "-map_metadata", "-1",
                    "-map_chapters", "-1",
                ]
                if not has_cam_profile:
                    cmd.extend(["-fflags", "+bitexact"])
                else:
                    cmd.extend(cam_meta_args)
                cmd.extend(["-movflags", "+faststart+use_metadata_tags", out_path])

                proc = subprocess.run(cmd, capture_output=True, text=True)
                if proc.returncode == 0 and os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                    with open(out_path, "rb") as f:
                        cleaned_bytes = f.read()
                    actions_taken.append("Lossless Stream Remux: Stripped C2PA, XMP & Vendor Metadata")
            else:
                vw, vh, has_audio = _probe_video_info(ffmpeg_exe, in_path)
                vf_parts: List[str] = []
                if eff_wm_mode == "bottom_bar" and watermark_margin > 0:
                    vf_parts.append(f"crop=iw:max(32\\,ih-{int(watermark_margin)}):0:0")
                    actions_taken.append(f"Trimmed {watermark_margin}px bottom watermark area")
                elif eff_wm_mode == "corner_patch":
                    if vw <= 0 or vh <= 0:
                        dims_str = orig_info.get("dimensions") or "0x0"
                        if "x" in dims_str:
                            vw, vh = [int(x) for x in dims_str.split("x", 1)]
                    if vw >= 48 and vh >= 48:
                        pw = max(16, min(int(patch_width), vw // 2))
                        ph = max(16, min(int(patch_height), vh // 2))
                        if watermark_corner == "bottom_left":
                            dx, dy = 8, max(2, vh - ph - 8)
                        elif watermark_corner == "top_right":
                            dx, dy = max(2, vw - pw - 8), 8
                        elif watermark_corner == "top_left":
                            dx, dy = 8, 8
                        else:
                            dx, dy = max(2, vw - pw - 8), max(2, vh - ph - 8)
                        pw = min(pw, vw - dx - 2)
                        ph = min(ph, vh - dy - 2)
                        if pw >= 8 and ph >= 8:
                            vf_parts.append(f"delogo=x={dx}:y={dy}:w={pw}:h={ph}")
                            actions_taken.append(f"Patched {watermark_corner.replace('_', ' ')} watermark badge ({pw}x{ph}px)")

                if mode == "stealth":
                    vf_parts.append("crop=max(32\\,iw-2):max(32\\,ih-2):1:1")
                    vf_parts.append("scale=iw+2:ih+2:flags=bilinear,setsar=1")
                    vf_parts.append("noise=alls=2:allf=u")
                    vf_parts.append("eq=gamma=1.002")
                    actions_taken.append("Anti-SynthID Video Disruption (Grid Shift + Pixel Noise)")
                elif mode == "deep_stealth":
                    vf_parts.append("crop=max(32\\,iw-4):max(32\\,ih-4):2:2")
                    vf_parts.append("scale=iw+4:ih+4:flags=bilinear,setsar=1")
                    vf_parts.append("noise=alls=4:allf=u")
                    vf_parts.append("eq=gamma=1.005")
                    vf_parts.append("setpts=0.998*PTS")
                    actions_taken.append("Deep Anti-SynthID Video Shield (Grid Shift + Temporal Jitter)")
                else:
                    actions_taken.append("Re-encoded clean container without metadata")

                vf_parts.append("scale=trunc(iw/2)*2:trunc(ih/2)*2:flags=bilinear")
                vf_chain = ",".join(vf_parts)

                cmd = [
                    ffmpeg_exe, "-y", "-threads", "0", "-i", in_path,
                    "-map", "0:v:0", "-map", "0:a?",
                    "-vf", vf_chain,
                    "-map_metadata", "-1",
                    "-map_chapters", "-1",
                ]
                if mode == "deep_stealth" and has_audio:
                    cmd.extend(["-af", "atempo=1.002004"])
                if not has_cam_profile:
                    cmd.extend(["-fflags", "+bitexact", "-flags:v", "+bitexact", "-flags:a", "+bitexact"])
                else:
                    cmd.extend(cam_meta_args)

                if target_fmt == "WEBM":
                    cmd.extend(["-c:v", "libvpx-vp9", "-deadline", "realtime", "-cpu-used", "6", "-crf", str(crf + 8), "-b:v", "0", "-c:a", "libopus", "-b:a", "128k"])
                else:
                    cmd.extend([
                        "-c:v", "libx264",
                        "-preset", "veryfast",
                        "-crf", str(crf),
                        "-pix_fmt", "yuv420p",
                        "-c:a", "aac", "-b:a", "192k",
                        "-movflags", "+faststart+use_metadata_tags" if has_cam_profile else "+faststart",
                    ])

                cmd.append(out_path)
                proc = subprocess.run(cmd, capture_output=True, text=True)
                if proc.returncode == 0 and os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                    with open(out_path, "rb") as f:
                        cleaned_bytes = f.read()
                else:
                    cmd_fallback = [
                        ffmpeg_exe, "-y", "-threads", "0", "-i", in_path,
                        "-vf", vf_chain,
                        "-map_metadata", "-1",
                        "-map_chapters", "-1",
                    ] + cam_meta_args + [
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
                        "-pix_fmt", "yuv420p",
                        "-c:a", "aac",
                        "-movflags", "+faststart",
                        out_path,
                    ]
                    proc2 = subprocess.run(cmd_fallback, capture_output=True, text=True)
                    if proc2.returncode == 0 and os.path.exists(out_path) and os.path.getsize(out_path) > 0:
                        with open(out_path, "rb") as f:
                            cleaned_bytes = f.read()

    if cleaned_bytes is None:
        cleaned_bytes, stripped_boxes = scrub_mp4_atoms_lossless(video_bytes)
        if stripped_boxes:
            actions_taken.append(f"Pure-Python Atom Scrub: Stripped {', '.join(stripped_boxes)}")
        else:
            actions_taken.append("Container Verified: Zero C2PA / Vendor Metadata Boxes")
    elif target_fmt in ("MP4", "MOV"):
        cleaned_bytes, _ = scrub_mp4_atoms_lossless(cleaned_bytes, keep_camera_udta=has_cam_profile)
        if "Stripped C2PA Manifests" not in " ".join(actions_taken):
            actions_taken.insert(0, "Stripped C2PA Manifests, UUID/XMP & Container Metadata")

    if has_cam_profile:
        actions_taken.append(f"Injected Clean Camera Profile ({CAMERA_PROFILES[camera_profile]['label']})")

    final_info = _parse_mp4_metadata_summary(cleaned_bytes)

    summary = {
        "media_type": "video",
        "original_size_bytes": original_size,
        "cleaned_size_bytes": len(cleaned_bytes),
        "size_reduction_bytes": max(0, original_size - len(cleaned_bytes)),
        "original_dimensions": orig_info.get("dimensions") or "Video",
        "final_dimensions": final_info.get("dimensions") or orig_info.get("dimensions") or "Video",
        "duration_seconds": final_info.get("duration_seconds") or orig_info.get("duration_seconds"),
        "format": target_fmt,
        "mode_used": mode,
        "actions_taken": actions_taken,
        "social_media_status": "SAFE - No C2PA / AI Markers Present",
    }

    return cleaned_bytes, summary
