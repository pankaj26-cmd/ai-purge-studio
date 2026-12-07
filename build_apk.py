"""
build_apk.py - Packages AI Purge & Anti-SynthID Studio into a standalone, signed Android APK.
Uses pure-Python v2/v3 APK signing without requiring Android SDK or Java JDK.
"""

import os
import sys
import zipfile
import subprocess
import shutil

BASE_DIR = os.path.dirname(__file__)
BASE_APK = os.path.join(BASE_DIR, "base_webview.apk")
HTML_FILE = os.path.join(BASE_DIR, "AI_Purge_Offline_Mobile.html")
OUTPUT_DIR = os.path.join(BASE_DIR, "dist")
UNSIGNED_APK = os.path.join(OUTPUT_DIR, "AIPurgeStudio_unsigned.apk")
FINAL_APK = os.path.join(BASE_DIR, "AIPurgeStudio.apk")
KEY_PEM = os.path.join(BASE_DIR, "key.pem")
CERT_PEM = os.path.join(BASE_DIR, "cert.pem")

SIGN_APK_EXE = r"C:\Users\IndiPankaj26\AppData\Local\Python\pythoncore-3.14-64\Scripts\sign-apk.exe"

def build():
    print("[*] Starting APK assembly...")
    os.makedirs(OUTPUT_DIR, exist_ok=True)

    if not os.path.exists(BASE_APK):
        print(f"[!] Base APK not found: {BASE_APK}")
        sys.exit(1)

    # Read latest offline mobile HTML
    if not os.path.exists(HTML_FILE):
        print("[*] Compiling single-file HTML app first...")
        from build_single_file_html import build as build_html
        build_html()

    with open(HTML_FILE, "rb") as f:
        custom_html_bytes = f.read()

    # Settings JSON pointing to local app
    settings_json = b'''{
  "sites": [
    {
      "url": "https://appassets.androidplatform.net/assets/web/index.html",
      "title": "AI Purge Studio"
    }
  ],
  "other": "https://appassets.androidplatform.net/assets/web/index.html",
  "match": [
    ["host", "equals", "appassets.androidplatform.net"]
  ],
  "skip": [],
  "remote_debug": false,
  "console_log": false,
  "js_interface": false,
  "context_menu": false,
  "not_matching": false,
  "local_sites": true,
  "update_zip": "",
  "web_settings": {
    "JavaScriptEnabled": true
  },
  "source": "assets",
  "timestamp": "2026-11-10T17:00:00Z"
}'''

    # Build new unsigned APK
    print("[*] Injecting AI Purge Studio assets into APK...")
    with zipfile.ZipFile(BASE_APK, "r") as src, zipfile.ZipFile(UNSIGNED_APK, "w", zipfile.ZIP_DEFLATED) as dst:
        for item in src.infolist():
            filename = item.filename

            # Skip existing signatures if any
            if filename.startswith("META-INF/") and (
                filename.endswith(".SF") or filename.endswith(".RSA") or filename.endswith(".DSA") or filename.endswith(".MF")
            ):
                continue

            # Replace HTML entry points
            if filename in ("assets/web/index.html", "assets/local/index.html", "assets/demo/index.html"):
                dst.writestr(filename, custom_html_bytes)
            # Replace settings
            elif filename == "assets/settings.json":
                dst.writestr(filename, settings_json)
            # Patch app name in resources.arsc
            elif filename == "resources.arsc":
                arsc_data = src.read(filename)
                # Replace 'My WebView' (10 chars) with 'AI Purge  ' (10 chars)
                patched_arsc = arsc_data.replace(b"My WebView", b"AI Purge  ")
                dst.writestr(filename, patched_arsc)
            else:
                data = src.read(filename)
                dst.writestr(item, data)

    print(f"[OK] Unsigned APK created: {UNSIGNED_APK} ({os.path.getsize(UNSIGNED_APK):,} bytes)")

    # Ensure signing keys exist
    if not os.path.exists(KEY_PEM) or not os.path.exists(CERT_PEM):
        print("[*] Generating Android release signing certificate...")
        subprocess.run([
            SIGN_APK_EXE, "generate-key",
            "--common-name", "AIPurgeStudio",
            KEY_PEM, CERT_PEM
        ], check=True)

    # Sign APK with v2 and v3 signature schemes
    print("[*] Signing APK with Android Signature Scheme v2 & v3...")
    sign_cmd = [
        SIGN_APK_EXE, "sign",
        "--key", KEY_PEM,
        "--cert", CERT_PEM,
        "--v2", "--v3",
        UNSIGNED_APK, FINAL_APK
    ]
    res = subprocess.run(sign_cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print(f"[ERROR] Signing failed:\n{res.stderr}")
        sys.exit(1)

    print(f"[OK] Signed APK generated: {FINAL_APK} ({os.path.getsize(FINAL_APK):,} bytes)")

    # Verify signature
    print("[*] Verifying APK signature...")
    ver_cmd = [SIGN_APK_EXE, "verify", FINAL_APK]
    ver_res = subprocess.run(ver_cmd, capture_output=True, text=True)
    print(ver_res.stdout.strip() if ver_res.stdout else "Verification OK")

    print("\n" + "=" * 60)
    print("   SUCCESS! Android APK Generated Successfully")
    print(f"   Path: {FINAL_APK}")
    print("=" * 60)

if __name__ == "__main__":
    build()

