"""
update_android_assets.py - Syncs web files into android_app/app/src/main/assets/
"""

import shutil
import os

SRC = os.path.join(os.path.dirname(__file__), "web")
DST = os.path.join(os.path.dirname(__file__), "android_app", "app", "src", "main", "assets")

def sync():
    if not os.path.exists(SRC):
        print("[!] Source directory 'web' not found.")
        return

    os.makedirs(DST, exist_ok=True)
    for item in os.listdir(SRC):
        s = os.path.join(SRC, item)
        d = os.path.join(DST, item)
        if os.path.isdir(s):
            if os.path.exists(d):
                shutil.rmtree(d)
            shutil.copytree(s, d)
        else:
            shutil.copy2(s, d)

    print(f"[OK] Successfully synced web assets into: {DST}")

if __name__ == "__main__":
    sync()

