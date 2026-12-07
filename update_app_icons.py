"""
update_app_icons.py - Generates all Android & Web app icon assets from 'app icon/icons'.
"""

import os
from PIL import Image

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SRC_ICON = os.path.join(BASE_DIR, "app icon", "icons")

def generate_icons():
    if not os.path.exists(SRC_ICON):
        print(f"[!] Source icon not found at: {SRC_ICON}")
        return

    print(f"[*] Loading source icon: {SRC_ICON}")
    src_img = Image.open(SRC_ICON).convert("RGBA")
    print(f"[*] Source size: {src_img.size}")

    # Targets to generate: (directory, filename, (width, height))
    targets = [
        # Android drawable & mipmap icons
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "res", "drawable"), "ic_launcher.png", (512, 512)),
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "res", "drawable-xxxhdpi"), "ic_launcher.png", (192, 192)),
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "res", "mipmap-mdpi"), "ic_launcher.png", (48, 48)),
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "res", "mipmap-hdpi"), "ic_launcher.png", (72, 72)),
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "res", "mipmap-xhdpi"), "ic_launcher.png", (96, 96)),
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "res", "mipmap-xxhdpi"), "ic_launcher.png", (144, 144)),
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "res", "mipmap-xxxhdpi"), "ic_launcher.png", (192, 192)),
        
        # Web / PWA icons
        (os.path.join(BASE_DIR, "web", "icons"), "icon-192.png", (192, 192)),
        (os.path.join(BASE_DIR, "web", "icons"), "icon-512.png", (512, 512)),
        (os.path.join(BASE_DIR, "web"), "favicon.png", (64, 64)),

        # Synced Android Web assets
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "assets", "icons"), "icon-192.png", (192, 192)),
        (os.path.join(BASE_DIR, "android_app", "app", "src", "main", "assets", "icons"), "icon-512.png", (512, 512)),
    ]

    for dir_path, filename, (w, h) in targets:
        os.makedirs(dir_path, exist_ok=True)
        out_path = os.path.join(dir_path, filename)
        resized = src_img.resize((w, h), Image.Resampling.LANCZOS)
        resized.save(out_path, format="PNG", optimize=True)
        print(f" [OK] Generated ({w}x{h}): {out_path}")

    print("\n[SUCCESS] All Android & Web icons updated from 'app icon/icons'.")

if __name__ == "__main__":
    generate_icons()

