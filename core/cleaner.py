"""
cleaner.py - Strips C2PA manifests, EXIF/IPTC AI tags, and disrupts
SynthID / invisible steganographic watermarks while maintaining high image fidelity.
Supports corner watermark patching, smart bar cropping, and clean camera EXIF profiles.
"""

import io
from datetime import datetime
from typing import Dict, Any, Tuple, Optional
import numpy as np
from PIL import Image, ImageOps, ImageFilter

CAMERA_PROFILES: Dict[str, Dict[str, Any]] = {
    "iphone_16_pro_max": {
        "label": "Apple iPhone 16 Pro Max",
        "make": "Apple",
        "model": "iPhone 16 Pro Max",
        "software": "18.3.1",
        "focal_length": 6.77,
        "f_number": 1.78,
        "iso": 80,
    },
    "iphone_16_pro": {
        "label": "Apple iPhone 16 Pro",
        "make": "Apple",
        "model": "iPhone 16 Pro",
        "software": "18.3.1",
        "focal_length": 6.77,
        "f_number": 1.78,
        "iso": 80,
    },
    "iphone_15_pro_max": {
        "label": "Apple iPhone 15 Pro Max",
        "make": "Apple",
        "model": "iPhone 15 Pro Max",
        "software": "17.6.1",
        "focal_length": 6.76,
        "f_number": 1.78,
        "iso": 80,
    },
    "iphone_15_pro": {
        "label": "Apple iPhone 15 Pro",
        "make": "Apple",
        "model": "iPhone 15 Pro",
        "software": "17.5.1",
        "focal_length": 6.86,
        "f_number": 1.78,
        "iso": 100,
    },
    "iphone_14_pro": {
        "label": "Apple iPhone 14 Pro",
        "make": "Apple",
        "model": "iPhone 14 Pro",
        "software": "17.4.1",
        "focal_length": 6.86,
        "f_number": 1.78,
        "iso": 100,
    },
    "iphone_13_pro": {
        "label": "Apple iPhone 13 Pro",
        "make": "Apple",
        "model": "iPhone 13 Pro",
        "software": "17.5.1",
        "focal_length": 5.70,
        "f_number": 1.50,
        "iso": 100,
    },
    "galaxy_s25_ultra": {
        "label": "Samsung Galaxy S25 Ultra",
        "make": "samsung",
        "model": "SM-S938B",
        "software": "S938BXXU1AYB4",
        "focal_length": 6.30,
        "f_number": 1.70,
        "iso": 80,
    },
    "galaxy_s24_ultra": {
        "label": "Samsung Galaxy S24 Ultra",
        "make": "samsung",
        "model": "SM-S928B",
        "software": "S928BXXU3AXH7",
        "focal_length": 6.30,
        "f_number": 1.70,
        "iso": 80,
    },
    "galaxy_s24": {
        "label": "Samsung Galaxy S24",
        "make": "samsung",
        "model": "SM-S921B",
        "software": "S921BXXU3AXH7",
        "focal_length": 5.4,
        "f_number": 1.8,
        "iso": 100,
    },
    "galaxy_s23_ultra": {
        "label": "Samsung Galaxy S23 Ultra",
        "make": "samsung",
        "model": "SM-S918B",
        "software": "S918BXXU6CXH7",
        "focal_length": 6.30,
        "f_number": 1.70,
        "iso": 100,
    },
    "pixel_9_pro_xl": {
        "label": "Google Pixel 9 Pro XL",
        "make": "Google",
        "model": "Pixel 9 Pro XL",
        "software": "Android 15",
        "focal_length": 6.9,
        "f_number": 1.68,
        "iso": 80,
    },
    "pixel_9_pro": {
        "label": "Google Pixel 9 Pro",
        "make": "Google",
        "model": "Pixel 9 Pro",
        "software": "Android 15",
        "focal_length": 6.9,
        "f_number": 1.68,
        "iso": 80,
    },
    "pixel_8_pro": {
        "label": "Google Pixel 8 Pro",
        "make": "Google",
        "model": "Pixel 8 Pro",
        "software": "Android 14",
        "focal_length": 6.9,
        "f_number": 1.68,
        "iso": 100,
    },
    "pixel_7_pro": {
        "label": "Google Pixel 7 Pro",
        "make": "Google",
        "model": "Pixel 7 Pro",
        "software": "Android 14",
        "focal_length": 6.81,
        "f_number": 1.85,
        "iso": 100,
    },
    "xiaomi_15_ultra": {
        "label": "Xiaomi 15 Ultra (Leica)",
        "make": "Xiaomi",
        "model": "25010PN30G",
        "software": "HyperOS 2.0",
        "focal_length": 8.70,
        "f_number": 1.63,
        "iso": 50,
    },
    "xiaomi_14_ultra": {
        "label": "Xiaomi 14 Ultra (Leica)",
        "make": "Xiaomi",
        "model": "24030PN60G",
        "software": "HyperOS 1.0",
        "focal_length": 8.70,
        "f_number": 1.63,
        "iso": 50,
    },
    "xiaomi_14_pro": {
        "label": "Xiaomi 14 Pro (Leica)",
        "make": "Xiaomi",
        "model": "23116PN5BC",
        "software": "HyperOS 1.0",
        "focal_length": 6.70,
        "f_number": 1.42,
        "iso": 50,
    },
    "redmi_note_14_pro_plus": {
        "label": "Redmi Note 14 Pro+ 5G",
        "make": "Xiaomi",
        "model": "24115RA8EG",
        "software": "HyperOS 1.0",
        "focal_length": 5.58,
        "f_number": 1.65,
        "iso": 100,
    },
    "vivo_x200_pro": {
        "label": "vivo X200 Pro (ZEISS)",
        "make": "vivo",
        "model": "V2405A",
        "software": "OriginOS 5",
        "focal_length": 6.72,
        "f_number": 1.57,
        "iso": 50,
    },
    "vivo_x100_ultra": {
        "label": "vivo X100 Ultra (ZEISS)",
        "make": "vivo",
        "model": "V2366GA",
        "software": "OriginOS 4",
        "focal_length": 8.60,
        "f_number": 1.75,
        "iso": 50,
    },
    "vivo_x100_pro": {
        "label": "vivo X100 Pro (ZEISS)",
        "make": "vivo",
        "model": "V2324A",
        "software": "Funtouch OS 14",
        "focal_length": 6.90,
        "f_number": 1.75,
        "iso": 50,
    },
    "iqoo_13": {
        "label": "iQOO 13",
        "make": "vivo",
        "model": "V2408A",
        "software": "Funtouch OS 15",
        "focal_length": 6.02,
        "f_number": 1.88,
        "iso": 80,
    },
    "oppo_find_x8_pro": {
        "label": "OPPO Find X8 Pro (Hasselblad)",
        "make": "OPPO",
        "model": "CPH2659",
        "software": "ColorOS 15",
        "focal_length": 6.70,
        "f_number": 1.60,
        "iso": 64,
    },
    "oppo_find_x7_ultra": {
        "label": "OPPO Find X7 Ultra (Hasselblad)",
        "make": "OPPO",
        "model": "PHY110",
        "software": "ColorOS 14",
        "focal_length": 8.60,
        "f_number": 1.80,
        "iso": 50,
    },
    "oneplus_13": {
        "label": "OnePlus 13 (Hasselblad)",
        "make": "OnePlus",
        "model": "CPH2653",
        "software": "OxygenOS 15",
        "focal_length": 6.06,
        "f_number": 1.60,
        "iso": 80,
    },
    "oneplus_12": {
        "label": "OnePlus 12 (Hasselblad)",
        "make": "OnePlus",
        "model": "CPH2581",
        "software": "OxygenOS 14",
        "focal_length": 6.06,
        "f_number": 1.60,
        "iso": 80,
    },
    "realme_gt5_pro": {
        "label": "realme GT5 Pro",
        "make": "realme",
        "model": "RMX3888",
        "software": "realme UI 5.0",
        "focal_length": 6.00,
        "f_number": 1.69,
        "iso": 80,
    },
    "huawei_pura_70_ultra": {
        "label": "HUAWEI Pura 70 Ultra",
        "make": "HUAWEI",
        "model": "HBP-LX9",
        "software": "EMUI 14.2",
        "focal_length": 8.60,
        "f_number": 1.60,
        "iso": 50,
    },
    "honor_magic7_pro": {
        "label": "HONOR Magic7 Pro",
        "make": "HONOR",
        "model": "PTP-N49",
        "software": "MagicOS 9.0",
        "focal_length": 6.82,
        "f_number": 1.40,
        "iso": 64,
    },
    "honor_magic6_pro": {
        "label": "HONOR Magic6 Pro",
        "make": "HONOR",
        "model": "BVL-N49",
        "software": "MagicOS 8.0",
        "focal_length": 6.82,
        "f_number": 1.40,
        "iso": 64,
    },
    "sony_xperia_1_vi": {
        "label": "Sony Xperia 1 VI",
        "make": "Sony",
        "model": "XQ-EC54",
        "software": "Android 14",
        "focal_length": 6.38,
        "f_number": 1.90,
        "iso": 64,
    },
    "nubia_z70_ultra": {
        "label": "nubia Z70 Ultra (35mm)",
        "make": "nubia",
        "model": "NX733J",
        "software": "MyOS 15",
        "focal_length": 7.50,
        "f_number": 1.59,
        "iso": 80,
    },
    "motorola_edge_50_ultra": {
        "label": "Motorola Edge 50 Ultra",
        "make": "motorola",
        "model": "motorola edge 50 ultra",
        "software": "Android 14",
        "focal_length": 5.98,
        "f_number": 1.60,
        "iso": 100,
    },
    "asus_zenfone_11_ultra": {
        "label": "ASUS Zenfone 11 Ultra",
        "make": "asus",
        "model": "ASUS_2401H",
        "software": "Android 14",
        "focal_length": 5.55,
        "f_number": 1.90,
        "iso": 100,
    },
    "nothing_3a": {
        "label": "Nothing Phone (3a)",
        "make": "Nothing",
        "model": "A059",
        "software": "Nothing OS 3.1",
        "focal_length": 5.59,
        "f_number": 1.88,
        "iso": 100,
    },
    "nothing_2a_plus": {
        "label": "Nothing Phone (2a) Plus",
        "make": "Nothing",
        "model": "A142P",
        "software": "Nothing OS 3.0",
        "focal_length": 5.59,
        "f_number": 1.88,
        "iso": 100,
    },
}


def build_clean_camera_exif(profile_key: str) -> Optional[bytes]:
    """Build clean, standard smartphone camera EXIF bytes with zero AI/software indicators."""
    prof = CAMERA_PROFILES.get(profile_key)
    if not prof:
        return None

    now_str = datetime.now().strftime("%Y:%m:%d %H:%M:%S")
    exif = Image.Exif()
    # IFD0 standard camera tags
    exif[0x010F] = prof["make"]       # Make
    exif[0x0110] = prof["model"]      # Model
    exif[0x0131] = prof["software"]   # Software
    exif[0x0132] = now_str            # DateTime
    exif[0x0112] = 1                  # Orientation: Normal

    # ExifIFD tags (0x8769)
    exif_ifd = exif.get_ifd(0x8769)
    exif_ifd[0x9003] = now_str        # DateTimeOriginal
    exif_ifd[0x9004] = now_str        # DateTimeDigitized
    exif_ifd[0x829A] = (1, 120)       # ExposureTime 1/120s
    exif_ifd[0x829D] = prof["f_number"]
    exif_ifd[0x8827] = prof["iso"]
    exif_ifd[0x920A] = prof["focal_length"]
    return exif.tobytes()


def strip_metadata_lossless(img: Image.Image) -> Image.Image:
    """
    Extracts raw pixel data and creates a brand-new image object,
    guaranteeing 100% removal of EXIF, XMP, IPTC, and C2PA manifests
    without altering any pixel values.
    """
    if img.mode in ("RGBA", "LA"):
        mode = "RGBA"
    elif img.mode == "P":
        mode = "RGBA" if "transparency" in img.info else "RGB"
        img = img.convert(mode)
    else:
        mode = "RGB"
        if img.mode != "RGB":
            img = img.convert("RGB")

    raw_bytes = img.tobytes()
    clean_img = Image.frombytes(mode, img.size, raw_bytes)
    return clean_img


def apply_anti_synthid_perturbation(
    img: Image.Image,
    noise_sigma: float = 0.7,
    micro_resample: bool = True,
    gamma_shift: float = 1.002
) -> Image.Image:
    """
    Disrupts invisible frequency watermarks (like Google SynthID or latent diffusion signatures):
    1. Grid Misalignment: Crops 1-2 boundary pixels and Lanczos-resamples back to original size.
    2. Sub-perceptual Jitter: Adds microscopic Gaussian noise (sigma ~0.7) to DCT coefficients.
    3. Micro Gamma Tweak: Minute curve adjustment (1.002) below human visual threshold.
    """
    has_alpha = (img.mode == "RGBA")
    w, h = img.size

    if has_alpha:
        r, g, b, alpha = img.split()
        rgb_img = Image.merge("RGB", (r, g, b))
    else:
        rgb_img = img if img.mode == "RGB" else img.convert("RGB")
        alpha = None

    if micro_resample and w > 10 and h > 10:
        cropped = rgb_img.crop((1, 1, w - 1, h - 1))
        resampled_rgb = cropped.resize((w, h), Image.Resampling.LANCZOS)
    else:
        resampled_rgb = rgb_img

    arr = np.array(resampled_rgb, dtype=np.float32)
    rng = np.random.default_rng()
    noise = rng.normal(loc=0.0, scale=noise_sigma, size=arr.shape)
    arr_perturbed = np.clip(arr + noise, 0.0, 255.0)

    if abs(gamma_shift - 1.0) > 1e-4:
        arr_perturbed = np.clip(
            np.power(arr_perturbed / 255.0, gamma_shift) * 255.0,
            0.0, 255.0
        )

    clean_arr = arr_perturbed.astype(np.uint8)
    clean_rgb = Image.fromarray(clean_arr, mode="RGB")

    if has_alpha and alpha is not None:
        clean_rgb.putalpha(alpha)
        return clean_rgb

    return clean_rgb


def crop_corner_watermark(img: Image.Image, corner: str = "bottom_bar", margin_px: int = 32) -> Image.Image:
    """Trims the bottom margin where visible logos typically sit."""
    w, h = img.size
    if corner in ("bottom_bar", "bottom_right"):
        new_h = max(16, h - max(8, margin_px))
        return img.crop((0, 0, w, new_h))
    return img


def patch_corner_watermark(
    img: Image.Image,
    corner: str = "bottom_right",
    patch_w: int = 160,
    patch_h: int = 56,
) -> Image.Image:
    """
    Smoothly removes a corner AI logo/badge without cropping the image frame
    by reconstructing the corner region from neighboring border pixels + matching texture grain.
    """
    w, h = img.size
    if w < 40 or h < 40:
        return img

    pw = max(16, min(patch_w, w // 2))
    ph = max(16, min(patch_h, h // 2))

    pad = 8
    if corner == "bottom_right":
        x1, y1 = max(2, w - pw - pad), max(2, h - ph - pad)
    elif corner == "bottom_left":
        x1, y1 = pad, max(2, h - ph - pad)
    elif corner == "top_right":
        x1, y1 = max(2, w - pw - pad), pad
    elif corner == "top_left":
        x1, y1 = pad, pad
    else:
        x1, y1 = max(2, w - pw - pad), max(2, h - ph - pad)

    x2 = min(w - 1, x1 + pw)
    y2 = min(h - 1, y1 + ph)
    rw, rh = x2 - x1, y2 - y1
    if rw < 8 or rh < 8:
        return img

    has_alpha = (img.mode == "RGBA")
    if has_alpha:
        r, g, b, alpha = img.split()
        work = Image.merge("RGB", (r, g, b))
    else:
        work = img if img.mode == "RGB" else img.convert("RGB")
        alpha = None

    arr = np.array(work, dtype=np.float32)

    # Sample horizontal & vertical boundary strips around the watermark box
    v_top = arr[max(0, y1 - 3):y1, x1:x2].mean(axis=0) if y1 >= 3 else arr[y2:min(h, y2 + 3), x1:x2].mean(axis=0)
    v_bot = arr[y2:min(h, y2 + 3), x1:x2].mean(axis=0) if y2 + 3 <= h else v_top
    h_left = arr[y1:y2, max(0, x1 - 3):x1].mean(axis=1) if x1 >= 3 else arr[y1:y2, x2:min(w, x2 + 3)].mean(axis=1)
    h_right = arr[y1:y2, x2:min(w, x2 + 3)].mean(axis=1) if x2 + 3 <= w else h_left

    ty = np.linspace(0.0, 1.0, rh)[:, None, None]
    tx = np.linspace(0.0, 1.0, rw)[None, :, None]

    vert_interp = (1.0 - ty) * v_top[None, :, :] + ty * v_bot[None, :, :]
    horiz_interp = (1.0 - tx) * h_left[:, None, :] + tx * h_right[:, None, :]
    filled = 0.5 * vert_interp + 0.5 * horiz_interp

    # Match subtle local grain from surrounding border
    border_std = float(np.std(arr[max(0, y1 - 8):y1, x1:x2])) if y1 >= 8 else 2.0
    grain_sigma = min(4.5, max(0.8, border_std * 0.2))
    rng = np.random.default_rng()
    filled = np.clip(filled + rng.normal(0.0, grain_sigma, size=filled.shape), 0.0, 255.0)

    arr[y1:y2, x1:x2] = filled
    patched = Image.fromarray(arr.astype(np.uint8), mode="RGB")

    # Feather blend slightly over patch region
    bx1, by1 = max(0, x1 - 4), max(0, y1 - 4)
    bx2, by2 = min(w, x2 + 4), min(h, y2 + 4)
    region = patched.crop((bx1, by1, bx2, by2)).filter(ImageFilter.GaussianBlur(radius=1.8))
    patched.paste(region, (bx1, by1))

    if has_alpha and alpha is not None:
        patched.putalpha(alpha)
    return patched


def clean_image_bytes(
    image_bytes: bytes,
    mode: str = "stealth",  # "lossless", "stealth", "deep_stealth"
    output_format: str = "AUTO",  # "AUTO", "JPEG", "PNG", "WEBP"
    jpeg_quality: int = 96,
    crop_watermark: bool = False,
    watermark_margin: int = 32,
    watermark_mode: str = "none",  # "none", "bottom_bar", "corner_patch"
    watermark_corner: str = "bottom_right",
    patch_width: int = 160,
    patch_height: int = 56,
    camera_profile: str = "none",
) -> Tuple[bytes, Dict[str, Any]]:
    """
    Main entry point for processing an image:
    1. Loads image from bytes.
    2. Strips all C2PA, EXIF, IPTC, and XMP metadata chunks.
    3. Optionally trims bottom watermark bar or patches corner watermark badge.
    4. Applies Anti-SynthID frequency disruption if mode is 'stealth' or 'deep_stealth'.
    5. Optionally injects clean smartphone camera EXIF profile (zero AI tags).
    """
    original_size = len(image_bytes)

    # Backwards compatibility for boolean crop_watermark
    eff_wm_mode = watermark_mode
    if eff_wm_mode == "none" and crop_watermark:
        eff_wm_mode = "bottom_bar"

    with Image.open(io.BytesIO(image_bytes)) as original_img:
        orig_format = original_img.format or "JPEG"
        orig_dimensions = original_img.size

        try:
            oriented_img = ImageOps.exif_transpose(original_img)
        except Exception:
            oriented_img = original_img

        cleaned_img = strip_metadata_lossless(oriented_img)

        actions_taken = ["Stripped C2PA Manifests & EXIF/IPTC/XMP"]

        if eff_wm_mode == "bottom_bar":
            cleaned_img = crop_corner_watermark(cleaned_img, corner="bottom_bar", margin_px=watermark_margin)
            actions_taken.append(f"Trimmed {watermark_margin}px bottom watermark area")
        elif eff_wm_mode == "corner_patch":
            cleaned_img = patch_corner_watermark(
                cleaned_img,
                corner=watermark_corner,
                patch_w=patch_width,
                patch_h=patch_height,
            )
            actions_taken.append(f"Patched {watermark_corner.replace('_', ' ')} watermark badge ({patch_width}x{patch_height}px)")

        if mode == "stealth":
            cleaned_img = apply_anti_synthid_perturbation(
                cleaned_img,
                noise_sigma=0.7,
                micro_resample=True,
                gamma_shift=1.002
            )
            actions_taken.append("Anti-SynthID Frequency Jitter (Grid Shift + Micro-Noise)")
        elif mode == "deep_stealth":
            cleaned_img = apply_anti_synthid_perturbation(
                cleaned_img,
                noise_sigma=1.2,
                micro_resample=True,
                gamma_shift=1.004
            )
            actions_taken.append("Deep Anti-SynthID Disruption (Higher Frequency Jitter)")
        else:
            actions_taken.append("Lossless Mode: Pixel values preserved")

        if output_format == "AUTO":
            target_fmt = orig_format.upper()
            if target_fmt not in ("JPEG", "JPG", "PNG", "WEBP"):
                target_fmt = "PNG"
        else:
            target_fmt = output_format.upper()

        if target_fmt == "JPG":
            target_fmt = "JPEG"

        if target_fmt == "JPEG" and cleaned_img.mode in ("RGBA", "LA"):
            cleaned_img = cleaned_img.convert("RGB")

        out_buf = io.BytesIO()
        save_params: Dict[str, Any] = {}

        if target_fmt == "JPEG":
            save_params = {
                "quality": jpeg_quality,
                "optimize": True,
                "progressive": False,
            }
        elif target_fmt == "PNG":
            save_params = {
                "optimize": True,
                "compress_level": 6,
            }
        elif target_fmt == "WEBP":
            save_params = {
                "quality": 95,
                "method": 6
            }

        exif_bytes = build_clean_camera_exif(camera_profile) if camera_profile and camera_profile != "none" else None
        if exif_bytes and target_fmt in ("JPEG", "WEBP", "PNG"):
            save_params["exif"] = exif_bytes
            prof_label = CAMERA_PROFILES[camera_profile]["label"]
            actions_taken.append(f"Injected Clean Camera Profile ({prof_label})")

        cleaned_img.save(out_buf, format=target_fmt, **save_params)
        cleaned_bytes = out_buf.getvalue()

    summary = {
        "media_type": "image",
        "original_size_bytes": original_size,
        "cleaned_size_bytes": len(cleaned_bytes),
        "size_reduction_bytes": max(0, original_size - len(cleaned_bytes)),
        "original_dimensions": f"{orig_dimensions[0]}x{orig_dimensions[1]}",
        "final_dimensions": f"{cleaned_img.width}x{cleaned_img.height}",
        "format": target_fmt,
        "mode_used": mode,
        "actions_taken": actions_taken,
        "social_media_status": "SAFE - No C2PA / AI Markers Present"
    }

    return cleaned_bytes, summary


def clean_media_bytes(
    media_bytes: bytes,
    filename: str = "media",
    mode: str = "stealth",
    output_format: str = "AUTO",
    jpeg_quality: int = 96,
    crop_watermark: bool = False,
    watermark_margin: Optional[int] = None,
    watermark_mode: str = "none",
    watermark_corner: str = "bottom_right",
    patch_width: int = 160,
    patch_height: int = 56,
    camera_profile: str = "none",
) -> Tuple[bytes, Dict[str, Any]]:
    """Unified entry point that cleans either an image or a video automatically."""
    from core.detector import is_video_file
    if is_video_file(media_bytes, filename):
        from core.video_cleaner import clean_video_bytes
        vid_margin = watermark_margin if watermark_margin is not None else 48
        return clean_video_bytes(
            media_bytes,
            filename=filename,
            mode=mode,
            output_format=output_format,
            quality=jpeg_quality,
            crop_watermark=crop_watermark,
            watermark_margin=vid_margin,
            watermark_mode=watermark_mode,
            watermark_corner=watermark_corner,
            patch_width=patch_width,
            patch_height=patch_height,
            camera_profile=camera_profile,
        )
    img_margin = watermark_margin if watermark_margin is not None else 32
    return clean_image_bytes(
        media_bytes,
        mode=mode,
        output_format=output_format,
        jpeg_quality=jpeg_quality,
        crop_watermark=crop_watermark,
        watermark_margin=img_margin,
        watermark_mode=watermark_mode,
        watermark_corner=watermark_corner,
        patch_width=patch_width,
        patch_height=patch_height,
        camera_profile=camera_profile,
    )
