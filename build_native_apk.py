"""
build_native_apk.py - Real Android APK Builder for AI Purge Studio.
Compiles native Java MainActivity with WebChromeClient.onShowFileChooser,
bundles all offline web assets, packages, aligns, and signs with v2+v3 signatures.
"""

import os
import sys
import shutil
import subprocess

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
WEB_DIR = os.path.join(BASE_DIR, "web")
ANDROID_APP_DIR = os.path.join(BASE_DIR, "android_app", "app", "src", "main")
ASSETS_DIR = os.path.join(ANDROID_APP_DIR, "assets")
OUTPUT_APK = os.path.join(BASE_DIR, "AIPurgeStudio.apk")
WEB_APK = os.path.join(WEB_DIR, "AIPurgeStudio.apk")
DIST_APK = os.path.join(BASE_DIR, "dist", "AIPurgeStudio_v1.apk")

def build():
    print("=" * 60)
    print("   AI Purge Studio - Native Android APK Compiler")
    print("=" * 60)

    # 0. Generate icons from 'app icon/icons'
    print("[0/6] Processing custom app icons...")
    try:
        from update_app_icons import generate_icons
        generate_icons()
    except Exception as e:
        print(f"[!] Warning updating icons: {e}")

    # 1. Sync web assets into android assets
    print("[1/6] Syncing latest web assets...")
    os.makedirs(ASSETS_DIR, exist_ok=True)
    for item in os.listdir(WEB_DIR):
        if item.endswith(".apk"):
            continue
        s = os.path.join(WEB_DIR, item)
        d = os.path.join(ASSETS_DIR, item)
        if os.path.isdir(s):
            if os.path.exists(d):
                shutil.rmtree(d)
            shutil.copytree(s, d)
        else:
            shutil.copy2(s, d)

    # Also rebuild offline single-file HTML
    try:
        from build_single_file_html import build as build_html
        build_html()
    except Exception as e:
        print(f"[!] Warning building offline HTML: {e}")

    # 2. Build via WSL toolchain
    print("[2/6] Compiling Android resources and Java sources in WSL...")
    wsl_script = r"""
set -e
BUILD_DIR="/tmp/apk_build"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"/gen "$BUILD_DIR"/classes "$BUILD_DIR"/res "$BUILD_DIR"/assets

# Copy resources and assets
cp -r '/mnt/g/Remove synth id/android_app/app/src/main/res/'* "$BUILD_DIR"/res/
cp -r '/mnt/g/Remove synth id/android_app/app/src/main/assets/'* "$BUILD_DIR"/assets/
cp '/mnt/g/Remove synth id/android_app/app/src/main/AndroidManifest.xml' "$BUILD_DIR"/
cp '/mnt/g/Remove synth id/android_app/app/src/main/java/com/aipurge/studio/'*.java "$BUILD_DIR"/

# Generate R.java
aapt package -m -J "$BUILD_DIR"/gen -M "$BUILD_DIR"/AndroidManifest.xml -S "$BUILD_DIR"/res -I /usr/lib/android-sdk/platforms/android-34/android.jar

# Compile Java
javac -source 8 -target 8 -cp /usr/lib/android-sdk/platforms/android-34/android.jar -d "$BUILD_DIR"/classes "$BUILD_DIR"/gen/com/aipurge/studio/R.java "$BUILD_DIR"/*.java

# Convert to Dalvik Executable (classes.dex)
/usr/lib/android-sdk/build-tools/debian/dx --dex --output="$BUILD_DIR"/classes.dex "$BUILD_DIR"/classes

# Package APK
aapt package -f -M "$BUILD_DIR"/AndroidManifest.xml -S "$BUILD_DIR"/res -A "$BUILD_DIR"/assets -I /usr/lib/android-sdk/platforms/android-34/android.jar -F "$BUILD_DIR"/app.unsigned.apk

# Add DEX
cd "$BUILD_DIR"
aapt add app.unsigned.apk classes.dex

# 4-byte ZipAlign
zipalign -p -f 4 "$BUILD_DIR"/app.unsigned.apk "$BUILD_DIR"/app.aligned.apk

# Convert certificate and sign
openssl pkcs8 -topk8 -outform DER -in '/mnt/g/Remove synth id/key.pem' -out "$BUILD_DIR"/key.pk8 -nocrypt
apksigner sign --key "$BUILD_DIR"/key.pk8 --cert '/mnt/g/Remove synth id/cert.pem' --v2-signing-enabled true --v3-signing-enabled true "$BUILD_DIR"/app.aligned.apk

# Verify
apksigner verify --verbose "$BUILD_DIR"/app.aligned.apk

# Copy output to G drive
cp "$BUILD_DIR"/app.aligned.apk '/mnt/g/Remove synth id/AIPurgeStudio.apk'
cp "$BUILD_DIR"/app.aligned.apk '/mnt/g/Remove synth id/web/AIPurgeStudio.apk'
mkdir -p '/mnt/g/Remove synth id/dist'
cp "$BUILD_DIR"/app.aligned.apk '/mnt/g/Remove synth id/dist/AIPurgeStudio_v1.apk'
"""
    res = subprocess.run(["wsl", "-e", "bash", "-c", wsl_script], capture_output=True, text=True)
    print(res.stdout)
    if res.returncode != 0:
        print("[!] Build failed:")
        print(res.stderr)
        sys.exit(1)

    apk_size = os.path.getsize(OUTPUT_APK)
    print("=" * 60)
    print(f"[SUCCESS] Native APK built and signed successfully!")
    print(f"Path: {OUTPUT_APK} ({apk_size:,} bytes)")
    print(f"Web Path: {WEB_APK}")
    print("Features included:")
    print(" - Native WebChromeClient.onShowFileChooser for photos & videos")
    print(" - 1-Tap Share-to-App (ACTION_SEND / ACTION_SEND_MULTIPLE)")
    print(" - Hardware MediaCodec + GLES20 + MediaMuxer GPU video cleaner")
    print(" - Chunked MediaStore saver (Pictures, Movies, Downloads)")
    print(" - Android 14/15 (SDK 34) compliance with v2+v3 signature")
    print("=" * 60)

if __name__ == "__main__":
    build()

