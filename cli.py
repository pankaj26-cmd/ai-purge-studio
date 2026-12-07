"""
cli.py - Command Line Interface for AI Purge & Anti-SynthID Cleaner.
Easily clean single images or entire folders to prevent AI Content tags on social media.
"""

import os
import sys
import argparse
from pathlib import Path
from core.detector import inspect_media, IMAGE_EXTENSIONS, VIDEO_EXTENSIONS
from core.cleaner import CAMERA_PROFILES, clean_media_bytes

SUPPORTED_EXTS = IMAGE_EXTENSIONS | VIDEO_EXTENSIONS

def process_file(
    file_path: Path,
    output_path: Path,
    mode: str = "stealth",
    fmt: str = "AUTO",
    quality: int = 96,
    crop_wm: bool = False,
    wm_margin: int = 32,
    wm_mode: str = "none",
    wm_corner: str = "bottom_right",
    camera_profile: str = "none"
):
    print(f"\n[+] Analyzing: {file_path.name}")
    with open(file_path, "rb") as f:
        data = f.read()

    # Inspect before
    report = inspect_media(data, file_path.name)
    print(f"    Type       : {report.get('media_type', 'image').upper()}")
    print(f"    Risk Level : {report['social_media_risk']}")
    print(f"    Suspected  : {report['detected_ai_source']}")
    if report['ai_tags_found']:
        print(f"    AI Tags    : {', '.join(report['ai_tags_found'])}")

    # Clean
    cleaned_bytes, summary = clean_media_bytes(
        data,
        filename=file_path.name,
        mode=mode,
        output_format=fmt,
        jpeg_quality=quality,
        crop_watermark=crop_wm,
        watermark_margin=wm_margin,
        watermark_mode=wm_mode,
        watermark_corner=wm_corner,
        camera_profile=camera_profile
    )

    # Save output
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with open(output_path, "wb") as f:
        f.write(cleaned_bytes)

    verify = inspect_media(cleaned_bytes, output_path.name)
    print(f"    [OK] Saved to: {output_path}")
    print(f"    Actions    : {', '.join(summary['actions_taken'])}")
    print(f"    Verified   : {verify['social_media_risk']} ({len(verify['ai_tags_found'])} AI tags)")

def main():
    parser = argparse.ArgumentParser(
        description="Remove C2PA manifests, AI metadata, and SynthID watermarks from photos and videos."
    )
    parser.add_argument("input", help="Path to an image/video file or a directory of media files.")
    parser.add_argument("-o", "--output", help="Output file or directory path. Default: appends '_cleaned'.")
    parser.add_argument(
        "-m", "--mode",
        choices=["stealth", "lossless", "deep_stealth"],
        default="stealth",
        help="Cleaning mode: 'stealth' (Anti-SynthID + Metadata Purge), 'lossless' (Metadata & C2PA purge only), 'deep_stealth' (Strongest anti-watermark)."
    )
    parser.add_argument(
        "-f", "--format",
        choices=["AUTO", "JPEG", "PNG", "WEBP", "MP4", "MOV", "WEBM"],
        default="AUTO",
        help="Target output format (default: AUTO, keeps original media format)."
    )
    parser.add_argument(
        "-q", "--quality",
        type=int,
        default=96,
        help="JPEG quality level (1-100, default: 96)."
    )
    parser.add_argument(
        "--crop-watermark",
        action="store_true",
        help="Crop bottom watermark bar (useful for DALL-E / Gemini / Sora visible stamps)."
    )
    parser.add_argument(
        "--patch-corner",
        choices=["none", "bottom_right", "bottom_left", "top_right", "top_left"],
        default="none",
        help="Smoothly patch a visible corner watermark badge without cropping."
    )
    parser.add_argument(
        "--camera-profile",
        choices=["none", *CAMERA_PROFILES.keys()],
        default="none",
        help="Optional clean smartphone camera EXIF profile to inject."
    )
    parser.add_argument(
        "--inspect",
        action="store_true",
        help="Only inspect the image/video for AI traces without modifying it."
    )

    args = parser.parse_args()
    input_path = Path(args.input)

    if not input_path.exists():
        print(f"[ERROR] Input path does not exist: {input_path}")
        sys.exit(1)

    # Inspection only mode
    if args.inspect:
        if input_path.is_file():
            with open(input_path, "rb") as f:
                rep = inspect_media(f.read(), input_path.name)
            print("\n=== AI TRACE REPORT ===")
            print(f"File: {input_path.name} ({rep.get('media_type', 'image').upper()}, {rep['dimensions']}, {rep['format']})")
            print(f"Social Media Risk: {rep['social_media_risk']}")
            print(f"Suspected Source: {rep['detected_ai_source']}")
            print(f"Detected Tags: {rep['ai_tags_found']}")
            print(f"Details: {rep['risk_explanation']}")
        else:
            print("[ERROR] Inspection requires a single file path.")
        return

    # Single file
    if input_path.is_file():
        if args.output:
            out_path = Path(args.output)
        else:
            suffix = input_path.suffix
            out_path = input_path.with_name(f"{input_path.stem}_cleaned{suffix}")
        wm_mode = "corner_patch" if args.patch_corner != "none" else ("bottom_bar" if args.crop_watermark else "none")
        wm_corner = args.patch_corner if args.patch_corner != "none" else "bottom_right"
        process_file(
            input_path, out_path,
            mode=args.mode,
            fmt=args.format,
            quality=args.quality,
            crop_wm=args.crop_watermark,
            wm_mode=wm_mode,
            wm_corner=wm_corner,
            camera_profile=args.camera_profile
        )
    # Directory batch
    elif input_path.is_dir():
        out_dir = Path(args.output) if args.output else input_path / "cleaned_images"
        out_dir.mkdir(parents=True, exist_ok=True)
        files = [p for p in input_path.iterdir() if p.suffix.lower() in SUPPORTED_EXTS]
        if not files:
            print(f"[!] No supported images found in {input_path}")
            return
        print(f"[*] Processing {len(files)} images into: {out_dir}")
        for p in files:
            target = out_dir / f"{p.stem}_clean{p.suffix}"
            try:
                wm_mode = "corner_patch" if args.patch_corner != "none" else ("bottom_bar" if args.crop_watermark else "none")
                wm_corner = args.patch_corner if args.patch_corner != "none" else "bottom_right"
                process_file(
                    p, target,
                    mode=args.mode,
                    fmt=args.format,
                    quality=args.quality,
                    crop_wm=args.crop_watermark,
                    wm_mode=wm_mode,
                    wm_corner=wm_corner,
                    camera_profile=args.camera_profile
                )
            except Exception as e:
                print(f"[!] Error processing {p.name}: {e}")
        print(f"\n[DONE] Batch processing complete! Output saved to: {out_dir}")

if __name__ == "__main__":
    main()

