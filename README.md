# AI Purge & Anti-SynthID Studio (v2.0.0) 🛡️
### Strip C2PA Manifests, IPTC Generative AI Tags & Disrupt Invisible SynthID Watermarks (Photos & Videos)
**Available for Windows PC (Web + CLI) & Android Phones (Signed Native APK + Portable Offline HTML)**

When you generate or edit photos or videos using **ChatGPT (DALL-E 3 / GPT-4o)**, **OpenAI Sora**, **Google Gemini (Imagen / Veo)**, **Runway**, **Kling**, **Luma**, **Hailuo / MiniMax**, **Midjourney**, **Adobe Firefly**, or **Stable Diffusion / ComfyUI**, platforms like **Instagram, Facebook, TikTok, YouTube, X, and LinkedIn** inspect hidden file headers and latent pixel watermarks to apply **"Made with AI"** / **"AI Info"** labels.

AI Purge & Anti-SynthID Studio **detects, purges, disrupts, verifies, and lets you share** clean media directly — **100% locally and offline**.

---

## ✨ What's New in v2.0.0

- **🎨 8 Switchable UI Themes + Startup Picker**:
  - Choose your workspace every launch or switch anytime from the header (**Switch UI**):
    1. **Nothing Glyph** (OLED Monochrome & Red Pulse)
    2. **Studio Pro Glass** (Frosted Creator Glass)
    3. **3-Step Mobile Wizard** (`Pick → Protect → Verified Save`)
    4. **Cyber Forensic Lab** (Live Container Atom & Byte Telemetry Tree)
    5. **Material You 15** (Android Expressive Tonal Surfaces)
    6. **Swiss Bento Light** (Daylight Editorial Cards)
    7. **Tactile Hardware Synth** (Industrial OP-1 Faceplate & LED Meters)
    8. **Fullscreen Reels / CapCut Studio** (Tall Media-First Editor + Quick Rail)
- **🔍 Instant AI vs Clean File Detector Banner**:
  - Immediately upon uploading any photo or video, a live status banner right under the dropzone and in the diagnostics panel shows whether the file is **🔴 `AI DETECTED`** (listing C2PA/IPTC/Sora/Veo/Gemini/ChatGPT markers) or **🟢 `CLEAN FILE`** (`0 AI Tags` + detected smartphone Camera EXIF if present), so you always know if a file was already cleaned.
- **📱 36 Flagship Smartphone Camera EXIF Profiles**:
  - Replace stripped AI headers with authentic, AI-free camera EXIF metadata across **36 flagship camera phones**:
    - **Apple iPhone**: `16 Pro Max`, `16 Pro`, `15 Pro Max`, `15 Pro`, `14 Pro`, `13 Pro`
    - **Samsung Galaxy**: `S25 Ultra`, `S24 Ultra`, `S24`, `S23 Ultra`
    - **Google Pixel**: `9 Pro XL`, `9 Pro`, `8 Pro`, `7 Pro`
    - **Xiaomi & Redmi (Leica)**: `Xiaomi 15 Ultra`, `Xiaomi 14 Ultra`, `Xiaomi 14 Pro`, `Redmi Note 14 Pro+ 5G`
    - **vivo & iQOO (ZEISS)**: `vivo X200 Pro`, `vivo X100 Ultra`, `vivo X100 Pro`, `iQOO 13`
    - **OPPO, OnePlus & realme (Hasselblad)**: `OPPO Find X8 Pro`, `OPPO Find X7 Ultra`, `OnePlus 13`, `OnePlus 12`, `realme GT5 Pro`
    - **HUAWEI, HONOR, Sony & More**: `HUAWEI Pura 70 Ultra`, `HONOR Magic7 Pro`, `HONOR Magic6 Pro`, `Sony Xperia 1 VI`, `nubia Z70 Ultra (35mm)`, `Motorola Edge 50 Ultra`, `ASUS Zenfone 11 Ultra`, `Nothing Phone (3a)`, `Nothing Phone (2a) Plus`
- **⚡ Async Hardware GPU Video Engine + Non-Blocking Progress & Abort**:
  - Android APK uses `MediaCodec` + OpenGL ES 2.0 + `MediaMuxer` with a dedicated `HandlerThread` and non-blocking async status polling so video progress streams smoothly past `20% -> 100%` without UI freezes.
  - A full-screen **Cleaning In Progress** dialog (`#cleaningModal`) prevents accidental preview taps from hanging the UI and includes an instant **🛑 Abort Cleaning** button across server, offline canvas/LUT, batch ZIP, and Android native hardware pipelines.
- **📲 1-Tap Direct Share to Social Apps (Single & Batch)**:
  - Share cleaned photos or videos directly from the results bar (**Share to Social Apps**) to **Instagram, TikTok, WhatsApp, YouTube, X, Telegram, Snapchat, LinkedIn**, or any installed app via Android `ShareFileProvider` (`ACTION_SEND` / `ACTION_SEND_MULTIPLE`) and Web Share API.
- **ℹ️ About Version & Share Installable App APK**:
  - View the live app version (`v2.0.0`, Build `2`), runtime info, and package size in **About**, and tap **Share Installable App APK** to send `AI_Purge_Studio_v2.0.0.apk` directly via **WhatsApp, Gmail, Telegram, Drive, or Quick Share** so anyone receiving it can install the app immediately.
- **🪄 Smart Watermark Removal, Presets & Batch ZIP**:
  - **Corner Patch Blur** (`corner_patch`) with live preview overlay for corner badges (`Veo`, `Sora`, `Kling`, `Gemini`), **Bottom Bar Trim**, 1-tap presets (**Instagram / Reels, TikTok, YouTube Shorts, X / LinkedIn**), multi-file **Batch ZIP** export, and **Before vs After Verification Audit**.

---

## 📱 How to Install on Your Android Phone

You have **3 flexible options** to run the app on Android:

### Option 1: Direct Signed Android APK (`.apk`) — ⭐ Recommended
- Install [`AIPurgeStudio.apk`](./AIPurgeStudio.apk) on your Android device (or share it directly from the app's **About** modal).
- **Highlights**:
  - Native `WebChromeClient.onShowFileChooser` for photos & videos + **Share-to-App** (`ACTION_SEND` / `ACTION_SEND_MULTIPLE`) receiver.
  - Hardware `MediaCodec` + GLES 2.0 GPU video cleaning + fast lossless MP4/MOV stream remux.
  - Direct MediaStore saving (`Pictures/AIPurgeStudio`, `Movies/AIPurgeStudio`, `Downloads/AIPurgeStudio`) and `ShareFileProvider` outgoing sharing.
  - Android 14 / 15 (SDK 34) compliant with v2 + v3 signatures.
- Rebuild & re-sign the APK anytime (uses WSL Android SDK):
  ```bash
  python build_native_apk.py
  ```

### Option 2: Browser / PWA Install
1. Double-click `Start_AI_Cleaner.bat` (auto-detects your Python install and starts the server on port `5000`).
2. Click **"Get Android App"** in the top header to scan the QR code or open the local URL in Chrome.
3. Tap **"Install App"** or Chrome Menu (`⋮`) → *Add to Home screen*.

### Option 3: Portable Single-File Mobile HTML
- Transfer [`AI_Purge_Offline_Mobile.html`](./AI_Purge_Offline_Mobile.html) to your phone and open it in Chrome — works 100% offline with zero server setup.

---

## 💻 Running on Windows PC

### Web Studio
Double-click [`Start_AI_Cleaner.bat`](./Start_AI_Cleaner.bat) (or run `python server.py`) and open:
```
http://localhost:5000
```

### Command-Line Interface (`cli.py`)
```bash
# Inspect an image or video for AI traces
python cli.py "input.mp4" --inspect

# Clean with Stealth mode + iPhone 16 Pro Max EXIF profile
python cli.py "my_photo.jpg" --mode stealth --camera-profile iphone_16_pro_max -o "clean_photo.jpg"

# Clean a video and patch a bottom-right corner watermark
python cli.py "ai_video.mp4" --mode stealth --patch-corner bottom_right -o "clean_video.mp4"

# Batch clean an entire folder
python cli.py "./ai_folder" --mode stealth --camera-profile xiaomi_15_ultra -o "./cleaned_folder"
```

---

## ⚙️ Cleaning Modes Explained

| Mode | What it Does | Visual Fidelity | Social Media Status |
| :--- | :--- | :--- | :--- |
| **🛡️ Stealth Anti-SynthID** *(Recommended)* | Purges 100% of C2PA, IPTC & container metadata + disrupts SynthID frequency/latent patterns (grid shift + micro-noise + gamma curve) | **99.9%** | **Safe from AI content labels** |
| **⚡ Pure Metadata Purge** | Strips C2PA manifests, IPTC tags, XMP, and EXIF/container headers without re-encoding media streams | **100% Lossless** | **Bypasses C2PA & metadata scans** |
| **🌪️ Deep Stealth Shield** | Stronger spatial/temporal jitter + frequency perturbation for resilient AI watermarks | **99.7%** | **Maximum anti-detection** |

---

## 🔒 100% Local & Private
All photo and video scanning, pixel disruption, EXIF injection, and packaging run locally on your PC or Android phone. Zero media files ever leave your device unless you explicitly choose to share them.
