"""
detector.py - Scans image and video files for C2PA manifests, IPTC/XMP generative AI tags,
EXIF/container software markers, and assesses SynthID / invisible watermark risk.
"""

import io
import os
import re
import struct
from typing import Dict, Any, List, Optional, Tuple
from PIL import Image, ExifTags

VIDEO_EXTENSIONS = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi", ".3gp"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tiff", ".gif"}

# Known AI signatures and metadata indicators
AI_KEYWORDS = [
    b"c2pa",
    b"jumb",
    b"trainedAlgorithmicMedia",
    b"compositeWithTrainedAlgorithmicMedia",
    b"digitalsourcetype",
    b"dall-e",
    b"dalle",
    b"midjourney",
    b"stable diffusion",
    b"stablediffusion",
    b"firefly",
    b"synthid",
    b"gemini",
    b"imagen",
    b"chatgpt",
    b"openai",
    b"sora",
    b"veo",
    b"runway",
    b"kling",
    b"luma",
    b"pika",
    b"hailuo",
    b"minimax",
    b"generative",
    b"stRef:documentID",
    b"photoshop:History",
]


def is_video_file(data: bytes, filename: str = "") -> bool:
    """Determine if raw bytes or filename represent a supported video format."""
    ext = os.path.splitext(filename.lower())[1] if filename else ""
    if ext in VIDEO_EXTENSIONS:
        return True
    if ext in IMAGE_EXTENSIONS:
        return False

    # Magic bytes inspection
    if len(data) >= 12:
        # ISO BMFF (MP4 / MOV / M4V / 3GP): size + 'ftyp'
        if data[4:8] == b"ftyp":
            return True
        # EBML (WebM / MKV)
        if data[:4] == b"\x1a\x45\xdf\xa3":
            return True
        # RIFF AVI
        if data[:4] == b"RIFF" and data[8:12] == b"AVI ":
            return True
    return False


def scan_raw_bytes_for_signatures(data: bytes) -> Dict[str, Any]:
    """Scan raw binary data for C2PA, IPTC, and AI watermark markers."""
    detected: List[str] = []
    has_c2pa = False
    has_iptc_ai = False
    has_xmp_ai = False

    # For very large files (e.g. >32MB videos), scan head and tail chunks
    # where MP4 ftyp/moov/uuid/udta/meta headers reside
    if len(data) > 16 * 1024 * 1024:
        scan_slice = data[:4 * 1024 * 1024] + data[-4 * 1024 * 1024:]
    else:
        scan_slice = data

    # Strip null bytes so UTF-16LE/BE EXIF and XMP strings match reliably
    data_lower = scan_slice.replace(b"\x00", b"").lower()

    if b"c2pa" in data_lower or b"jumb" in data_lower:
        has_c2pa = True
        detected.append("C2PA Content Credentials Manifest (JUMBF)")

    if b"trainedalgorithmicmedia" in data_lower:
        has_iptc_ai = True
        detected.append("IPTC DigitalSourceType: trainedAlgorithmicMedia")

    if b"compositewithtrainedalgorithmicmedia" in data_lower:
        has_iptc_ai = True
        detected.append("IPTC DigitalSourceType: compositeWithTrainedAlgorithmicMedia")

    if b"made with google ai" in data_lower:
        detected.append("Google AI Credit Marker")
    elif b"made with ai" in data_lower:
        detected.append("Generic 'Made with AI' Marker")

    if b"dall-e" in data_lower or b"dalle" in data_lower:
        detected.append("OpenAI DALL-E Marker")

    if b"chatgpt" in data_lower or b"gpt-4o" in data_lower:
        detected.append("OpenAI ChatGPT Marker")

    if re.search(rb"\bsora\b", data_lower):
        detected.append("OpenAI Sora Video Marker")

    if re.search(rb"\bveo\b", data_lower):
        detected.append("Google Veo Video Marker")

    if b"runway" in data_lower:
        detected.append("Runway Gen Video Marker")

    if b"kling" in data_lower:
        detected.append("Kling AI Video Marker")

    if re.search(rb"\bluma\b", data_lower) or b"dream machine" in data_lower:
        detected.append("Luma Dream Machine Marker")

    if b"hailuo" in data_lower or b"minimax" in data_lower:
        detected.append("Hailuo / MiniMax Video Marker")

    if b"seedance" in data_lower:
        detected.append("Seedance Video Marker")

    if b"pika" in data_lower and (b"pika.art" in data_lower or b"pikalabs" in data_lower):
        detected.append("Pika Video Marker")

    if b"midjourney" in data_lower:
        detected.append("Midjourney Marker")

    if b"firefly" in data_lower:
        detected.append("Adobe Firefly Marker")

    if b"comfyui" in data_lower or b"automatic1111" in data_lower or b"stablediffusion" in data_lower or b"stable diffusion" in data_lower or b"invokeai" in data_lower:
        detected.append("Stable Diffusion / ComfyUI Marker")

    if b"ideogram" in data_lower:
        detected.append("Ideogram Marker")

    if b"leonardo" in data_lower and b"ai" in data_lower:
        detected.append("Leonardo AI Marker")

    if b"grok" in data_lower and (b"xai" in data_lower or b"x.ai" in data_lower):
        detected.append("xAI Grok Marker")

    if b"meta ai" in data_lower:
        detected.append("Meta AI Marker")

    if b"synthid" in data_lower:
        detected.append("Google SynthID Marker")

    if b"openai" in data_lower and "OpenAI" not in " ".join(detected):
        detected.append("OpenAI Metadata Marker")

    if b"gemini" in data_lower or b"imagen" in data_lower:
        detected.append("Google Gemini / Imagen Marker")

    if b"xmp" in data_lower and (b"generative" in data_lower or re.search(rb"\b(ai|artificial intelligence)\b", data_lower) or b"c2pa" in data_lower):
        has_xmp_ai = True
        if not has_c2pa:
            detected.append("XMP Generative AI Metadata")

    return {
        "has_c2pa": has_c2pa,
        "has_iptc_ai": has_iptc_ai,
        "has_xmp_ai": has_xmp_ai,
        "detected_markers": detected,
    }


def _parse_mp4_metadata_summary(data: bytes) -> Dict[str, Any]:
    """
    Lightweight pure-Python ISO-BMFF (MP4/MOV) parser to extract container format,
    duration, dimensions, and suspicious vendor atoms without requiring ffprobe.
    """
    info: Dict[str, Any] = {
        "format": "MP4",
        "dimensions": None,
        "duration_seconds": None,
        "metadata_boxes": [],
    }

    n = len(data)
    if n < 12 or data[4:8] != b"ftyp":
        if n >= 4 and data[:4] == b"\x1a\x45\xdf\xa3":
            info["format"] = "WEBM/MKV"
        elif n >= 12 and data[:4] == b"RIFF" and data[8:12] == b"AVI ":
            info["format"] = "AVI"
        return info

    brand = data[8:12].decode("latin1", errors="ignore").strip()
    if brand.startswith("qt"):
        info["format"] = "MOV"
    else:
        info["format"] = "MP4"

    def walk_boxes(start: int, end: int, depth: int = 0) -> None:
        pos = start
        while pos + 8 <= end:
            size = struct.unpack(">I", data[pos:pos + 4])[0]
            box_type = data[pos + 4:pos + 8].decode("latin1", errors="ignore")
            hdr_size = 8
            if size == 1:
                if pos + 16 > end:
                    break
                size = struct.unpack(">Q", data[pos + 8:pos + 16])[0]
                hdr_size = 16
            elif size == 0:
                size = end - pos

            if size < hdr_size or pos + size > end:
                break

            payload_start = pos + hdr_size
            payload_end = pos + size

            if box_type in ("uuid", "udta", "meta", "c2pa", "jumb", "XMP_"):
                if box_type not in info["metadata_boxes"]:
                    info["metadata_boxes"].append(box_type)

            if box_type == "mvhd" and payload_start + 20 <= payload_end:
                version = data[payload_start]
                if version == 0 and payload_start + 20 <= payload_end:
                    timescale, duration = struct.unpack(">II", data[payload_start + 12:payload_start + 20])
                    if timescale > 0:
                        info["duration_seconds"] = round(duration / timescale, 2)
                elif version == 1 and payload_start + 32 <= payload_end:
                    timescale, duration = struct.unpack(">IQ", data[payload_start + 20:payload_start + 32])
                    if timescale > 0:
                        info["duration_seconds"] = round(duration / timescale, 2)

            if box_type == "tkhd" and payload_start + 84 <= payload_end:
                version = data[payload_start]
                dim_offset = payload_start + (88 if version == 1 else 76)
                if dim_offset + 8 <= payload_end:
                    w_fixed, h_fixed = struct.unpack(">II", data[dim_offset:dim_offset + 8])
                    w = w_fixed >> 16
                    h = h_fixed >> 16
                    if w > 0 and h > 0:
                        info["dimensions"] = f"{w}x{h}"

            if box_type in ("moov", "trak", "mdia") and depth < 4:
                walk_boxes(payload_start, payload_end, depth + 1)

            pos += size

    walk_boxes(0, n, 0)
    return info


def _finalize_risk_report(report: Dict[str, Any], media_label: str) -> Dict[str, Any]:
    """Compute risk tier, explanation, and suspected AI source."""
    ai_count = len(report["ai_tags_found"])
    if report["has_c2pa"]:
        report["has_ai_metadata"] = True
        report["social_media_risk"] = "CRITICAL"
        report["risk_explanation"] = (
            f"C2PA Content Credentials manifest detected in {media_label}! "
            "Meta (Instagram & Facebook), TikTok, and LinkedIn will immediately badge this post as 'Made with AI' or 'AI Info'."
        )
    elif report["has_iptc_ai"] or ai_count > 0:
        report["has_ai_metadata"] = True
        report["social_media_risk"] = "HIGH"
        report["risk_explanation"] = (
            f"Generative AI metadata tags detected in {media_label} headers. "
            "Social media algorithms scanning metadata will automatically flag this upload."
        )
    else:
        report["social_media_risk"] = "SAFE"
        report["risk_explanation"] = (
            f"Zero C2PA manifests or plain AI metadata markers detected in {media_label}, "
            "though latent SynthID video/pixel watermarks may still exist. Stealth cleaning will disrupt them."
        )

    tags_joined = " ".join(report["ai_tags_found"]).lower()
    if "sora" in tags_joined:
        report["detected_ai_source"] = "OpenAI Sora"
    elif "veo" in tags_joined:
        report["detected_ai_source"] = "Google Veo / SynthID"
    elif "runway" in tags_joined:
        report["detected_ai_source"] = "Runway Gen"
    elif "kling" in tags_joined:
        report["detected_ai_source"] = "Kling AI"
    elif "luma" in tags_joined:
        report["detected_ai_source"] = "Luma Dream Machine"
    elif "dall-e" in tags_joined or "openai" in tags_joined:
        report["detected_ai_source"] = "ChatGPT / DALL-E"
    elif "midjourney" in tags_joined:
        report["detected_ai_source"] = "Midjourney"
    elif "firefly" in tags_joined:
        report["detected_ai_source"] = "Adobe Firefly"
    elif "synthid" in tags_joined or "gemini" in tags_joined or "imagen" in tags_joined:
        report["detected_ai_source"] = "Google Gemini / SynthID"
    elif report["has_c2pa"]:
        report["detected_ai_source"] = "C2PA Verified AI Model"
    else:
        report["detected_ai_source"] = "Clean or Latent / SynthID Only"

    return report


def inspect_video(video_bytes: bytes, filename: str = "video.mp4") -> Dict[str, Any]:
    """
    Inspect a video file for C2PA JUMBF/UUID boxes, vendor metadata atoms,
    and AI generator signatures (Sora, Veo, Runway, Kling, Luma, SynthID).
    """
    report: Dict[str, Any] = {
        "filename": filename,
        "media_type": "video",
        "file_size_bytes": len(video_bytes),
        "format": "MP4",
        "dimensions": None,
        "duration_seconds": None,
        "has_c2pa": False,
        "has_iptc_ai": False,
        "has_ai_metadata": False,
        "ai_tags_found": [],
        "exif_tags_found": {},
        "metadata_boxes": [],
        "social_media_risk": "LOW",
        "risk_explanation": "",
        "detected_ai_source": "None detected",
    }

    raw_scan = scan_raw_bytes_for_signatures(video_bytes)
    report["has_c2pa"] = raw_scan["has_c2pa"]
    report["has_iptc_ai"] = raw_scan["has_iptc_ai"]
    report["has_xmp_ai"] = raw_scan.get("has_xmp_ai", False)
    report["ai_tags_found"].extend(raw_scan["detected_markers"])

    mp4_info = _parse_mp4_metadata_summary(video_bytes)
    report["format"] = mp4_info["format"]
    report["dimensions"] = mp4_info["dimensions"]
    report["duration_seconds"] = mp4_info["duration_seconds"]
    report["metadata_boxes"] = mp4_info["metadata_boxes"]

    for box in mp4_info["metadata_boxes"]:
        if box in ("uuid", "udta", "meta", "XMP_"):
            tag_label = f"Container Metadata Atom ({box})"
            if tag_label not in report["ai_tags_found"] and (report["has_c2pa"] or box in ("uuid", "XMP_")):
                report["ai_tags_found"].append(tag_label)

    return _finalize_risk_report(report, "video")


def inspect_image(image_bytes: bytes, filename: str = "image.jpg") -> Dict[str, Any]:
    """
    Comprehensive inspection of an image for AI detection tags.
    Returns details on C2PA, EXIF, IPTC, and Social Media flagging risk.
    """
    report: Dict[str, Any] = {
        "filename": filename,
        "media_type": "image",
        "file_size_bytes": len(image_bytes),
        "format": "Unknown",
        "dimensions": None,
        "duration_seconds": None,
        "has_c2pa": False,
        "has_iptc_ai": False,
        "has_ai_metadata": False,
        "ai_tags_found": [],
        "exif_tags_found": {},
        "social_media_risk": "LOW",  # LOW, MEDIUM, HIGH, CRITICAL
        "risk_explanation": "",
        "detected_ai_source": "None detected",
    }

    # 1. Raw byte scan
    raw_scan = scan_raw_bytes_for_signatures(image_bytes)
    report["has_c2pa"] = raw_scan["has_c2pa"]
    report["has_iptc_ai"] = raw_scan["has_iptc_ai"]
    report["has_xmp_ai"] = raw_scan.get("has_xmp_ai", False)
    report["ai_tags_found"].extend(raw_scan["detected_markers"])

    # 2. Pillow image inspection
    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            report["format"] = img.format or "Unknown"
            report["dimensions"] = f"{img.width}x{img.height}"

            # Check EXIF
            exif_data = img.getexif()
            if exif_data:
                make = str(exif_data.get(0x010F, "")).strip()
                model = str(exif_data.get(0x0110, "")).strip()
                if make or model:
                    report["detected_camera"] = f"{make} {model}".strip()
                exif_re = re.compile(r"\b(dall-e|chatgpt|midjourney|stable diffusion|stablediffusion|comfyui|ai generated|generative ai|gemini|synthid|firefly)\b", re.IGNORECASE)
                for tag_id, value in exif_data.items():
                    tag_name = ExifTags.TAGS.get(tag_id, str(tag_id))
                    val_str = str(value)
                    if exif_re.search(val_str):
                        report["ai_tags_found"].append(f"EXIF {tag_name}: {val_str[:50]}")
                        report["exif_tags_found"][tag_name] = val_str[:100]

            # Check PNG text chunks
            if hasattr(img, "text") and img.text:
                png_re = re.compile(r"\b(dall-e|midjourney|prompt|c2pa|synthid|ai generated|generative|seed)\b", re.IGNORECASE)
                for k, v in img.text.items():
                    if png_re.search(k) or png_re.search(str(v)):
                        report["ai_tags_found"].append(f"PNG Text [{k}]: {str(v)[:60]}")
    except Exception as e:
        report["inspect_error"] = str(e)

    return _finalize_risk_report(report, "image")


def inspect_media(media_bytes: bytes, filename: str = "media") -> Dict[str, Any]:
    """Auto-detect image vs video and run the appropriate AI signature inspection."""
    if is_video_file(media_bytes, filename):
        return inspect_video(media_bytes, filename)
    return inspect_image(media_bytes, filename)
