"""
server.py - FastAPI Backend Web Server for Anti-SynthID & AI Metadata Purge Tool.
Provides REST endpoints, serves Web UI, PWA manifest, and Android phone connectivity.
"""

import io
import os
import socket
import zipfile
import base64
from typing import List, Optional
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import Response, StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import qrcode

from core.detector import inspect_media
from core.cleaner import clean_media_bytes

app = FastAPI(
    title="AI Purge & Anti-SynthID Studio",
    description="Remove C2PA manifests, EXIF/IPTC AI tags, and SynthID watermarks from Photos & Videos.",
    version="1.2.0"
)

# Enable CORS for local network and mobile devices
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

WEB_DIR = os.path.join(os.path.dirname(__file__), "web")

def get_local_ip() -> str:
    """Detect local Wi-Fi / LAN IP address."""
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(('8.8.8.8', 80))
        ip = s.getsockname()[0]
    except Exception:
        ip = '127.0.0.1'
    finally:
        s.close()
    return ip

@app.get("/api/network-info")
def api_network_info():
    """Returns local network IP, phone URL, and base64 QR code image."""
    local_ip = get_local_ip()
    phone_url = f"http://{local_ip}:5000"

    # Generate QR Code
    qr = qrcode.QRCode(box_size=5, border=2)
    qr.add_data(phone_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    qr_b64 = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("utf-8")

    return {
        "local_ip": local_ip,
        "phone_url": phone_url,
        "qr_code_b64": qr_b64
    }

@app.post("/api/inspect")
async def api_inspect(file: UploadFile = File(...)):
    """Inspects an uploaded image or video and returns AI detection diagnosis."""
    try:
        content = await file.read()
        report = inspect_media(content, file.filename or "uploaded_media")
        return report
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Inspection failed: {str(e)}")

@app.post("/api/clean")
async def api_clean(
    file: UploadFile = File(...),
    mode: str = Form("stealth"),
    output_format: str = Form("AUTO"),
    jpeg_quality: int = Form(96),
    crop_watermark: bool = Form(False),
    watermark_margin: Optional[int] = Form(None),
    watermark_mode: str = Form("none"),
    watermark_corner: str = Form("bottom_right"),
    patch_width: int = Form(160),
    patch_height: int = Form(56),
    camera_profile: str = Form("none")
):
    """Cleans an uploaded image or video and returns the cleaned bytes with verified diagnosis headers."""
    try:
        content = await file.read()
        cleaned_bytes, summary = clean_media_bytes(
            content,
            filename=file.filename or "uploaded_media",
            mode=mode,
            output_format=output_format,
            jpeg_quality=jpeg_quality,
            crop_watermark=crop_watermark,
            watermark_margin=watermark_margin,
            watermark_mode=watermark_mode,
            watermark_corner=watermark_corner,
            patch_width=patch_width,
            patch_height=patch_height,
            camera_profile=camera_profile
        )

        ext = summary["format"].lower()
        mime_map = {
            "jpeg": "image/jpeg",
            "jpg": "image/jpeg",
            "png": "image/png",
            "webp": "image/webp",
            "mp4": "video/mp4",
            "mov": "video/quicktime",
            "webm": "video/webm",
        }
        media_type = mime_map.get(ext, "application/octet-stream")

        orig_stem = os.path.splitext(file.filename or "media")[0]
        file_ext = "jpg" if ext == "jpeg" else ext
        out_filename = f"{orig_stem}_cleaned.{file_ext}"

        # Run post-clean verification scan
        verify_report = inspect_media(cleaned_bytes, out_filename)

        headers = {
            "Content-Disposition": f'inline; filename="{out_filename}"',
            "X-Clean-Status": summary["social_media_status"],
            "X-Clean-Mode": summary["mode_used"],
            "X-Clean-Media-Type": summary.get("media_type", "image"),
            "X-Clean-Actions": "; ".join(summary["actions_taken"]),
            "X-Clean-Dimensions": str(summary["final_dimensions"]),
            "X-Clean-Size": str(summary["cleaned_size_bytes"]),
            "X-Clean-Verified-Risk": verify_report["social_media_risk"],
            "X-Clean-Verified-Tags": str(len(verify_report["ai_tags_found"])),
        }

        return Response(content=cleaned_bytes, media_type=media_type, headers=headers)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Cleaning failed: {str(e)}")

@app.post("/api/batch-clean")
async def api_batch_clean(
    files: List[UploadFile] = File(...),
    mode: str = Form("stealth"),
    output_format: str = Form("AUTO"),
    jpeg_quality: int = Form(96),
    crop_watermark: bool = Form(False),
    watermark_margin: Optional[int] = Form(None),
    watermark_mode: str = Form("none"),
    watermark_corner: str = Form("bottom_right"),
    patch_width: int = Form(160),
    patch_height: int = Form(56),
    camera_profile: str = Form("none")
):
    """Processes multiple uploaded images/videos and returns a ZIP file containing the cleaned files."""
    if not files:
        raise HTTPException(status_code=400, detail="No files uploaded.")

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "w", zipfile.ZIP_DEFLATED) as zip_file:
        for file in files:
            try:
                content = await file.read()
                cleaned_bytes, summary = clean_media_bytes(
                    content,
                    filename=file.filename or "media",
                    mode=mode,
                    output_format=output_format,
                    jpeg_quality=jpeg_quality,
                    crop_watermark=crop_watermark,
                    watermark_margin=watermark_margin,
                    watermark_mode=watermark_mode,
                    watermark_corner=watermark_corner,
                    patch_width=patch_width,
                    patch_height=patch_height,
                    camera_profile=camera_profile
                )
                orig_stem = os.path.splitext(file.filename or "media")[0]
                ext = summary["format"].lower()
                file_ext = "jpg" if ext == "jpeg" else ext
                clean_name = f"{orig_stem}_cleaned.{file_ext}"
                zip_file.writestr(clean_name, cleaned_bytes)
            except Exception as err:
                print(f"Error processing {file.filename}: {err}")

    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer,
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="cleaned_ai_media.zip"'}
    )

# Serve Web UI and PWA static assets
if os.path.exists(WEB_DIR):
    app.mount("/", StaticFiles(directory=WEB_DIR, html=True), name="static")

def start_server(host: str = "0.0.0.0", port: int = 5000):
    local_ip = get_local_ip()
    phone_url = f"http://{local_ip}:{port}"
    print("\n" + "=" * 60)
    print("   AI Purge & Anti-SynthID Studio - Server Started")
    print("=" * 60)
    print(f"[*] PC Desktop URL : http://localhost:{port}")
    print(f"[*] Android Phone  : {phone_url}")
    print("=" * 60)
    print(f"\n[+] To install on your phone:")
    print(f"    1. Make sure your phone is on the same Wi-Fi.")
    print(f"    2. Open Chrome on Android and visit: {phone_url}")
    print(f"    3. Tap 'Install App' or 'Add to Home screen'.\n")

    uvicorn.run(app, host=host, port=port, log_level="info")

if __name__ == "__main__":
    start_server()
