"""
build_single_file_html.py - Bundles index.html, style.css, and app.js into a single
portable offline HTML file that can be opened directly on Android without any server!
"""

import os

BASE_DIR = os.path.dirname(__file__)
INDEX_PATH = os.path.join(BASE_DIR, "web", "index.html")
STYLE_PATH = os.path.join(BASE_DIR, "web", "style.css")
APP_PATH = os.path.join(BASE_DIR, "web", "app.js")
OUT_PATH = os.path.join(BASE_DIR, "AI_Purge_Offline_Mobile.html")

def build():
    with open(INDEX_PATH, "r", encoding="utf-8") as f:
        html = f.read()
    with open(STYLE_PATH, "r", encoding="utf-8") as f:
        css = f.read()
    with open(APP_PATH, "r", encoding="utf-8") as f:
        js = f.read()

    # Replace <link rel="stylesheet" href="style.css"> with <style>...</style>
    style_tag = f"<style>\n{css}\n</style>"
    html = html.replace('<link rel="stylesheet" href="style.css">', style_tag)

    # Replace <script src="app.js"></script> with <script>...</script>
    script_tag = f"<script>\n{js}\n</script>"
    html = html.replace('<script src="app.js"></script>', script_tag)

    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write(html)

    print(f"[OK] Generated standalone portable mobile file: {OUT_PATH}")

if __name__ == "__main__":
    build()

