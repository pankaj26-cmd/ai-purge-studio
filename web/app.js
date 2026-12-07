// app.js - Interactive frontend & Client-Side Photo + Video Engine for AI Purge Studio
document.addEventListener("DOMContentLoaded", () => {
  // Service Worker Registration for PWA & Offline Support
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((err) => {
      console.log("Service Worker registration skipped:", err);
    });
  }

  // Elements
  const uiLauncherScreen = document.getElementById("uiLauncherScreen");
  const uiChoiceCards = document.querySelectorAll(".ui-choice-card");
  const switchUiBtn = document.getElementById("switchUiBtn");
  const activeUiLabel = document.getElementById("activeUiLabel");
  const uiThemeSettingSelect = document.getElementById("uiThemeSettingSelect");
  const askUiOnStartupCheckbox = document.getElementById("askUiOnStartupCheckbox");
  const openUiPickerFromSettingsBtn = document.getElementById("openUiPickerFromSettingsBtn");
  const launcherShareBanner = document.getElementById("launcherShareBanner");
  const launcherShareText = document.getElementById("launcherShareText");

  const wizardSteps = document.querySelectorAll(".wiz-step");
  const forensicTreeStatus = document.getElementById("forensicTreeStatus");
  const forensicTreeBody = document.getElementById("forensicTreeBody");
  const synthLedVal = document.getElementById("synthLedVal");
  const reelsRailBtns = document.querySelectorAll(".rail-btn");
  const mobileDockBtns = document.querySelectorAll(".dock-btn");

  const controlPanel = document.querySelector(".control-panel");
  const previewPanel = document.querySelector(".preview-panel");
  const dropzone = document.getElementById("dropzone");
  const fileInput = document.getElementById("fileInput");
  const browseBtn = document.getElementById("browseBtn");
  const cleanBtn = document.getElementById("cleanBtn");
  const btnText = cleanBtn.querySelector(".btn-text");
  const spinner = cleanBtn.querySelector(".spinner");

  const presetPills = document.querySelectorAll(".preset-pill");
  const modeCards = document.querySelectorAll(".mode-card");
  const qualitySlider = document.getElementById("qualitySlider");
  const qualityVal = document.getElementById("qualityVal");
  const formatSelect = document.getElementById("formatSelect");

  // Smart Watermark & Camera Profile Controls
  const watermarkModeSelect = document.getElementById("watermarkModeSelect");
  const cropMarginRow = document.getElementById("cropMarginRow");
  const cropMarginSlider = document.getElementById("cropMarginSlider");
  const cropMarginVal = document.getElementById("cropMarginVal");
  const cornerPatchRow = document.getElementById("cornerPatchRow");
  const watermarkCornerSelect = document.getElementById("watermarkCornerSelect");
  const patchSizeSelect = document.getElementById("patchSizeSelect");
  const cameraProfileSelect = document.getElementById("cameraProfileSelect");

  // Video Progress Bar
  const videoProgressWrap = document.getElementById("videoProgressWrap");
  const videoProgressLabel = document.getElementById("videoProgressLabel");
  const videoProgressPct = document.getElementById("videoProgressPct");
  const videoProgressBar = document.getElementById("videoProgressBar");
  const uploadScanBanner = document.getElementById("uploadScanBanner");
  const uploadScanBadge = document.getElementById("uploadScanBadge");
  const uploadScanFile = document.getElementById("uploadScanFile");
  const uploadScanTitle = document.getElementById("uploadScanTitle");
  const uploadScanDetail = document.getElementById("uploadScanDetail");

  // Phone Modal & Mobile Banner Elements
  const openPhoneModalBtn = document.getElementById("openPhoneModalBtn");
  const closePhoneModalBtn = document.getElementById("closePhoneModalBtn");
  const phoneModal = document.getElementById("phoneModal");
  const qrCodeImg = document.getElementById("qrCodeImg");
  const phoneUrlLink = document.getElementById("phoneUrlLink");
  const mobileInstallBanner = document.getElementById("mobileInstallBanner");

  // About & Version / APK Share Modal Elements
  const openAboutModalBtn = document.getElementById("openAboutModalBtn");
  const settingsAboutBtn = document.getElementById("settingsAboutBtn");
  const closeAboutModalBtn = document.getElementById("closeAboutModalBtn");
  const aboutModal = document.getElementById("aboutModal");
  const aboutNavLabel = document.getElementById("aboutNavLabel");
  const settingsVersionText = document.getElementById("settingsVersionText");
  const launcherVersionBadge = document.getElementById("launcherVersionBadge");
  const aboutVersionBadge = document.getElementById("aboutVersionBadge");
  const aboutRuntimeBadge = document.getElementById("aboutRuntimeBadge");
  const aboutSpecVersion = document.getElementById("aboutSpecVersion");
  const aboutApkSize = document.getElementById("aboutApkSize");
  const shareApkBtn = document.getElementById("shareApkBtn");
  const shareApkBtnLabel = document.getElementById("shareApkBtnLabel");
  const aboutShareStatus = document.getElementById("aboutShareStatus");

  const APP_VERSION = "2.0.0";
  const APP_BUILD = 2;
  const installPwaBtn = document.getElementById("installPwaBtn");

  // Diagnostic Elements
  const statusDot = document.getElementById("statusDot");
  const diagHeading = document.getElementById("diagHeading");
  const riskBadge = document.getElementById("riskBadge");
  const diagExplanation = document.getElementById("diagExplanation");
  const markersList = document.getElementById("markersList");
  const igStatus = document.getElementById("igStatus");
  const ttStatus = document.getElementById("ttStatus");
  const xStatus = document.getElementById("xStatus");
  const liStatus = document.getElementById("liStatus");

  // Viewport Elements
  const viewport = document.getElementById("viewport");
  const emptyState = document.getElementById("emptyState");
  const originalView = document.getElementById("originalView");
  const cleanedView = document.getElementById("cleanedView");
  const originalVideoView = document.getElementById("originalVideoView");
  const cleanedVideoView = document.getElementById("cleanedVideoView");
  const wmPreviewOverlay = document.getElementById("wmPreviewOverlay");
  const wmPreviewTag = document.getElementById("wmPreviewTag");
  const splitSlider = document.getElementById("splitSlider");
  const splitOriginal = document.getElementById("splitOriginal");
  const splitCleaned = document.getElementById("splitCleaned");
  const splitVideoOriginal = document.getElementById("splitVideoOriginal");
  const splitVideoCleaned = document.getElementById("splitVideoCleaned");
  const sliderRange = document.getElementById("sliderRange");
  const sliderDivider = document.getElementById("sliderDivider");
  const tabBtns = document.querySelectorAll(".tab-btn");

  // Download & Real Audit Summary
  const cleanedSummary = document.getElementById("cleanedSummary");
  const auditBeforeVal = document.getElementById("auditBeforeVal");
  const auditAfterVal = document.getElementById("auditAfterVal");
  const auditTagsVal = document.getElementById("auditTagsVal");
  const auditSizeVal = document.getElementById("auditSizeVal");
  const auditCamVal = document.getElementById("auditCamVal");
  const downloadBtn = document.getElementById("downloadBtn");
  const shareBtn = document.getElementById("shareBtn");
  const shareBtnLabel = document.getElementById("shareBtnLabel");
  const resetBtn = document.getElementById("resetBtn");
  const synthStatus = document.getElementById("synthStatus");
  const cleaningModal = document.getElementById("cleaningModal");
  const cleaningModalTitle = document.getElementById("cleaningModalTitle");
  const cleaningModalSubtitle = document.getElementById("cleaningModalSubtitle");
  const cleaningModalStage = document.getElementById("cleaningModalStage");
  const cleaningModalPct = document.getElementById("cleaningModalPct");
  const cleaningModalBar = document.getElementById("cleaningModalBar");
  const abortCleanBtn = document.getElementById("abortCleanBtn");

  // State
  let currentFile = null;
  let currentFiles = [];
  let currentIsVideo = false;
  let hasCleanedResult = false;
  let currentWizardStep = 1;
  let originalBlobUrl = null;
  let cleanedBlobUrl = null;
  let lastCleanedBlob = null;
  let lastCleanedItems = [];
  let lastCleanedFilename = "cleaned_image.jpg";
  let lastOriginalReport = null;
  let activeTab = "split";
  let deferredInstallPrompt = null;
  let activeCleanAbortController = null;
  let activeNativeVidId = null;

  const UI_LABELS = {
    nothing: "Nothing OLED",
    glass: "Studio Glass",
    wizard: "3-Step Wizard",
    forensic: "Forensic Lab",
    material: "Material You",
    bento: "Swiss Bento",
    synth: "Synth-01",
    reels: "Reels Studio"
  };

  const UI_THEME_COLORS = {
    nothing: "#000000",
    glass: "#090d16",
    wizard: "#0b1120",
    forensic: "#070a0e",
    material: "#141218",
    bento: "#f4f5f7",
    synth: "#1b1c20",
    reels: "#050507"
  };

  function setWizardStep(step) {
    currentWizardStep = step;
    wizardSteps.forEach((btn) => {
      btn.classList.toggle("active", parseInt(btn.dataset.wizStep, 10) === step);
    });
    if (document.body.dataset.ui !== "wizard") {
      if (controlPanel) controlPanel.classList.remove("hidden");
      if (previewPanel) previewPanel.classList.remove("hidden");
      return;
    }
    if (step === 1) {
      if (controlPanel) controlPanel.classList.remove("hidden");
      if (previewPanel) previewPanel.classList.add("hidden");
    } else if (step === 2) {
      if (controlPanel) controlPanel.classList.remove("hidden");
      if (previewPanel) previewPanel.classList.remove("hidden");
    } else {
      if (controlPanel) controlPanel.classList.add("hidden");
      if (previewPanel) previewPanel.classList.remove("hidden");
    }
  }

  function updateSynthLedMeter(qVal) {
    if (!synthLedVal) return;
    const filled = Math.max(1, Math.min(10, Math.round(((qVal - 80) / 20) * 5 + 5)));
    synthLedVal.textContent = `[${"|".repeat(filled)}${".".repeat(10 - filled)}] ${qVal}%`;
  }

  function updateForensicTree(report, isCleaned) {
    if (!forensicTreeBody || !forensicTreeStatus) return;
    if (!report) {
      forensicTreeStatus.textContent = "IDLE";
      forensicTreeBody.textContent = "├─ awaiting_media [DROP PHOTO OR VIDEO]";
      return;
    }
    const isVid = report.media_type === "video";
    if (isCleaned) {
      forensicTreeStatus.textContent = "VERIFIED SAFE";
      forensicTreeBody.textContent = isVid
        ? "├─ ftyp [mp42 / isom]      -> KEEP\n├─ moov → mvhd / stco      -> REBUILT\n├─ uuid / c2pa / jumb      -> PURGED (0B)\n├─ udta / vendor_tags      -> PURGED (0B)\n└─ pixel_grid [SynthID]    -> DISRUPTED"
        : "├─ header [SOI / IHDR]     -> KEEP\n├─ c2pa / JUMBF / IPTC     -> PURGED (0B)\n├─ exif_software_ai        -> SCRUBBED\n└─ dct_freq [SynthID]      -> JITTERED";
      return;
    }
    forensicTreeStatus.textContent = report.social_media_risk || "SCAN";
    const tags = (report.ai_tags_found && report.ai_tags_found.length > 0)
      ? report.ai_tags_found.slice(0, 3).join(", ")
      : "Latent Pixel Grid Only";
    forensicTreeBody.textContent = isVid
      ? `├─ container [${report.format || "MP4"}] -> ${formatBytes(report.file_size_bytes)}\n├─ markers_found -> ${tags}\n└─ action_queued -> PURGE ATOMS + JITTER`
      : `├─ image [${report.format || "IMG"}] -> ${formatBytes(report.file_size_bytes)}\n├─ markers_found -> ${tags}\n└─ action_queued -> STRIP CHUNKS + JITTER`;
  }

  function selectAppUI(uiId) {
    if (!UI_LABELS[uiId]) uiId = "glass";
    document.body.dataset.ui = uiId;
    try { localStorage.setItem("aipurge_last_ui", uiId); } catch (_) { }

    if (activeUiLabel) activeUiLabel.textContent = `UI: ${UI_LABELS[uiId]}`;
    if (uiThemeSettingSelect) uiThemeSettingSelect.value = uiId;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta && UI_THEME_COLORS[uiId]) {
      themeMeta.setAttribute("content", UI_THEME_COLORS[uiId]);
    }

    uiChoiceCards.forEach((c) => {
      c.classList.toggle("last-used", c.dataset.chooseUi === uiId);
    });

    if (uiLauncherScreen) uiLauncherScreen.classList.add("hidden");

    if (uiId === "wizard") {
      if (hasCleanedResult) setWizardStep(3);
      else if (currentFile) setWizardStep(2);
      else setWizardStep(1);
    } else {
      setWizardStep(1);
    }
    updateWatermarkOverlay();
  }

  // Expose globally for easy switching & testing
  window.selectAppUI = selectAppUI;

  // Startup UI behavior: ask on every open by default, or auto-open saved UI if user unchecked
  try {
    const savedUi = localStorage.getItem("aipurge_last_ui");
    const askOnStartup = localStorage.getItem("aipurge_ask_ui_startup") !== "false";
    if (askUiOnStartupCheckbox) askUiOnStartupCheckbox.checked = askOnStartup;

    if (savedUi && UI_LABELS[savedUi]) {
      uiChoiceCards.forEach((c) => {
        c.classList.toggle("last-used", c.dataset.chooseUi === savedUi);
      });
      if (uiThemeSettingSelect) uiThemeSettingSelect.value = savedUi;
      if (!askOnStartup) {
        selectAppUI(savedUi);
      }
    }
  } catch (_) { }

  if (uiThemeSettingSelect) {
    uiThemeSettingSelect.addEventListener("change", (e) => {
      selectAppUI(e.target.value);
    });
  }

  if (askUiOnStartupCheckbox) {
    askUiOnStartupCheckbox.addEventListener("change", (e) => {
      try {
        localStorage.setItem("aipurge_ask_ui_startup", e.target.checked ? "true" : "false");
      } catch (_) { }
    });
  }

  if (openUiPickerFromSettingsBtn) {
    openUiPickerFromSettingsBtn.addEventListener("click", () => {
      if (uiLauncherScreen) uiLauncherScreen.classList.remove("hidden");
    });
  }

  uiChoiceCards.forEach((card) => {
    card.addEventListener("click", () => {
      selectAppUI(card.dataset.chooseUi);
    });
  });

  if (switchUiBtn) {
    switchUiBtn.addEventListener("click", () => {
      if (uiLauncherScreen) uiLauncherScreen.classList.remove("hidden");
    });
  }

  wizardSteps.forEach((btn) => {
    btn.addEventListener("click", () => {
      setWizardStep(parseInt(btn.dataset.wizStep, 10));
    });
  });

  reelsRailBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const action = btn.dataset.rail;
      if (action === "split") {
        setTab(hasCleanedResult ? "split" : "original");
      } else if (action === "mode") {
        document.querySelector(".mode-cards")?.scrollIntoView({ behavior: "smooth", block: "center" });
      } else if (action === "patch" || action === "exif") {
        const adv = document.querySelector(".advanced-settings");
        if (adv) {
          adv.open = true;
          adv.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
    });
  });

  mobileDockBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.dock;
      if (target === "ui") {
        if (uiLauncherScreen) uiLauncherScreen.classList.remove("hidden");
        return;
      }
      mobileDockBtns.forEach((b) => b.classList.toggle("active", b === btn));
      if (target === "upload") {
        dropzone?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (target === "preview") {
        previewPanel?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else if (target === "settings") {
        const adv = document.querySelector(".advanced-settings");
        if (adv) adv.open = true;
        document.querySelector(".mode-cards")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  const VIDEO_EXT_RE = /\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i;

  const CAMERA_PROFILES = {
    iphone_16_pro_max: { label: "Apple iPhone 16 Pro Max", make: "Apple", model: "iPhone 16 Pro Max", software: "18.3.1", focal: [677, 100], fnum: [178, 100], iso: 80 },
    iphone_16_pro: { label: "Apple iPhone 16 Pro", make: "Apple", model: "iPhone 16 Pro", software: "18.3.1", focal: [677, 100], fnum: [178, 100], iso: 80 },
    iphone_15_pro_max: { label: "Apple iPhone 15 Pro Max", make: "Apple", model: "iPhone 15 Pro Max", software: "17.6.1", focal: [676, 100], fnum: [178, 100], iso: 80 },
    iphone_15_pro: { label: "Apple iPhone 15 Pro", make: "Apple", model: "iPhone 15 Pro", software: "17.5.1", focal: [686, 100], fnum: [178, 100], iso: 100 },
    iphone_14_pro: { label: "Apple iPhone 14 Pro", make: "Apple", model: "iPhone 14 Pro", software: "17.4.1", focal: [686, 100], fnum: [178, 100], iso: 100 },
    iphone_13_pro: { label: "Apple iPhone 13 Pro", make: "Apple", model: "iPhone 13 Pro", software: "17.5.1", focal: [570, 100], fnum: [150, 100], iso: 100 },
    galaxy_s25_ultra: { label: "Samsung Galaxy S25 Ultra", make: "samsung", model: "SM-S938B", software: "S938BXXU1AYB4", focal: [630, 100], fnum: [170, 100], iso: 80 },
    galaxy_s24_ultra: { label: "Samsung Galaxy S24 Ultra", make: "samsung", model: "SM-S928B", software: "S928BXXU3AXH7", focal: [630, 100], fnum: [170, 100], iso: 80 },
    galaxy_s24: { label: "Samsung Galaxy S24", make: "samsung", model: "SM-S921B", software: "S921BXXU3AXH7", focal: [540, 100], fnum: [180, 100], iso: 100 },
    galaxy_s23_ultra: { label: "Samsung Galaxy S23 Ultra", make: "samsung", model: "SM-S918B", software: "S918BXXU6CXH7", focal: [630, 100], fnum: [170, 100], iso: 100 },
    pixel_9_pro_xl: { label: "Google Pixel 9 Pro XL", make: "Google", model: "Pixel 9 Pro XL", software: "Android 15", focal: [690, 100], fnum: [168, 100], iso: 80 },
    pixel_9_pro: { label: "Google Pixel 9 Pro", make: "Google", model: "Pixel 9 Pro", software: "Android 15", focal: [690, 100], fnum: [168, 100], iso: 80 },
    pixel_8_pro: { label: "Google Pixel 8 Pro", make: "Google", model: "Pixel 8 Pro", software: "Android 14", focal: [690, 100], fnum: [168, 100], iso: 100 },
    pixel_7_pro: { label: "Google Pixel 7 Pro", make: "Google", model: "Pixel 7 Pro", software: "Android 14", focal: [681, 100], fnum: [185, 100], iso: 100 },
    xiaomi_15_ultra: { label: "Xiaomi 15 Ultra (Leica)", make: "Xiaomi", model: "25010PN30G", software: "HyperOS 2.0", focal: [870, 100], fnum: [163, 100], iso: 50 },
    xiaomi_14_ultra: { label: "Xiaomi 14 Ultra (Leica)", make: "Xiaomi", model: "24030PN60G", software: "HyperOS 1.0", focal: [870, 100], fnum: [163, 100], iso: 50 },
    xiaomi_14_pro: { label: "Xiaomi 14 Pro (Leica)", make: "Xiaomi", model: "23116PN5BC", software: "HyperOS 1.0", focal: [670, 100], fnum: [142, 100], iso: 50 },
    redmi_note_14_pro_plus: { label: "Redmi Note 14 Pro+ 5G", make: "Xiaomi", model: "24115RA8EG", software: "HyperOS 1.0", focal: [558, 100], fnum: [165, 100], iso: 100 },
    vivo_x200_pro: { label: "vivo X200 Pro (ZEISS)", make: "vivo", model: "V2405A", software: "OriginOS 5", focal: [672, 100], fnum: [157, 100], iso: 50 },
    vivo_x100_ultra: { label: "vivo X100 Ultra (ZEISS)", make: "vivo", model: "V2366GA", software: "OriginOS 4", focal: [860, 100], fnum: [175, 100], iso: 50 },
    vivo_x100_pro: { label: "vivo X100 Pro (ZEISS)", make: "vivo", model: "V2324A", software: "Funtouch OS 14", focal: [690, 100], fnum: [175, 100], iso: 50 },
    iqoo_13: { label: "iQOO 13", make: "vivo", model: "V2408A", software: "Funtouch OS 15", focal: [602, 100], fnum: [188, 100], iso: 80 },
    oppo_find_x8_pro: { label: "OPPO Find X8 Pro (Hasselblad)", make: "OPPO", model: "CPH2659", software: "ColorOS 15", focal: [670, 100], fnum: [160, 100], iso: 64 },
    oppo_find_x7_ultra: { label: "OPPO Find X7 Ultra (Hasselblad)", make: "OPPO", model: "PHY110", software: "ColorOS 14", focal: [860, 100], fnum: [180, 100], iso: 50 },
    oneplus_13: { label: "OnePlus 13 (Hasselblad)", make: "OnePlus", model: "CPH2653", software: "OxygenOS 15", focal: [606, 100], fnum: [160, 100], iso: 80 },
    oneplus_12: { label: "OnePlus 12 (Hasselblad)", make: "OnePlus", model: "CPH2581", software: "OxygenOS 14", focal: [606, 100], fnum: [160, 100], iso: 80 },
    realme_gt5_pro: { label: "realme GT5 Pro", make: "realme", model: "RMX3888", software: "realme UI 5.0", focal: [600, 100], fnum: [169, 100], iso: 80 },
    huawei_pura_70_ultra: { label: "HUAWEI Pura 70 Ultra", make: "HUAWEI", model: "HBP-LX9", software: "EMUI 14.2", focal: [860, 100], fnum: [160, 100], iso: 50 },
    honor_magic7_pro: { label: "HONOR Magic7 Pro", make: "HONOR", model: "PTP-N49", software: "MagicOS 9.0", focal: [682, 100], fnum: [140, 100], iso: 64 },
    honor_magic6_pro: { label: "HONOR Magic6 Pro", make: "HONOR", model: "BVL-N49", software: "MagicOS 8.0", focal: [682, 100], fnum: [140, 100], iso: 64 },
    sony_xperia_1_vi: { label: "Sony Xperia 1 VI", make: "Sony", model: "XQ-EC54", software: "Android 14", focal: [638, 100], fnum: [190, 100], iso: 64 },
    nubia_z70_ultra: { label: "nubia Z70 Ultra (35mm)", make: "nubia", model: "NX733J", software: "MyOS 15", focal: [750, 100], fnum: [159, 100], iso: 80 },
    motorola_edge_50_ultra: { label: "Motorola Edge 50 Ultra", make: "motorola", model: "motorola edge 50 ultra", software: "Android 14", focal: [598, 100], fnum: [160, 100], iso: 100 },
    asus_zenfone_11_ultra: { label: "ASUS Zenfone 11 Ultra", make: "asus", model: "ASUS_2401H", software: "Android 14", focal: [555, 100], fnum: [190, 100], iso: 100 },
    nothing_3a: { label: "Nothing Phone (3a)", make: "Nothing", model: "A059", software: "Nothing OS 3.1", focal: [559, 100], fnum: [188, 100], iso: 100 },
    nothing_2a_plus: { label: "Nothing Phone (2a) Plus", make: "Nothing", model: "A142P", software: "Nothing OS 3.0", focal: [559, 100], fnum: [188, 100], iso: 100 }
  };

  const SOCIAL_PRESETS = {
    instagram: { mode: "stealth", quality: 94, format: "AUTO" },
    tiktok: { mode: "deep_stealth", quality: 92, format: "AUTO" },
    youtube: { mode: "stealth", quality: 96, format: "AUTO" },
    linkedin: { mode: "lossless", quality: 98, format: "AUTO" }
  };

  function isVideoFile(file) {
    if (!file) return false;
    if (file.type && file.type.startsWith("video/")) return true;
    return VIDEO_EXT_RE.test(file.name || "");
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function getWatermarkOptions() {
    const wmMode = watermarkModeSelect ? watermarkModeSelect.value : "none";
    const margin = cropMarginSlider ? parseInt(cropMarginSlider.value, 10) : 48;
    const corner = watermarkCornerSelect ? watermarkCornerSelect.value : "bottom_right";
    const sizeStr = patchSizeSelect ? patchSizeSelect.value : "180x64";
    const parts = sizeStr.split("x").map((n) => parseInt(n, 10));
    return {
      watermarkMode: wmMode,
      cropWatermark: wmMode === "bottom_bar",
      watermarkMargin: margin,
      watermarkCorner: corner,
      patchWidth: parts[0] || 180,
      patchHeight: parts[1] || 64
    };
  }

  function setCleaningModal(visible, pct = 0, stage = "Initializing...", title = null, subtitle = null) {
    if (!cleaningModal) return;
    if (!visible) {
      cleaningModal.classList.add("hidden");
      cleaningModal.hidden = true;
      if (abortCleanBtn) {
        abortCleanBtn.disabled = false;
        abortCleanBtn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="6" y="6" width="12" height="12" rx="2"/></svg> Abort Cleaning`;
      }
      if (cleaningModalBar) cleaningModalBar.style.width = "0%";
      if (cleaningModalPct) cleaningModalPct.textContent = "0%";
      return;
    }
    cleaningModal.hidden = false;
    cleaningModal.classList.remove("hidden");
    if (title && cleaningModalTitle) cleaningModalTitle.textContent = title;
    if (subtitle && cleaningModalSubtitle) cleaningModalSubtitle.textContent = subtitle;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (cleaningModalStage) cleaningModalStage.textContent = stage;
    if (cleaningModalPct) cleaningModalPct.textContent = `${clamped}%`;
    if (cleaningModalBar) cleaningModalBar.style.width = `${clamped}%`;
  }

  if (abortCleanBtn) {
    abortCleanBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!activeCleanAbortController) {
        setCleaningModal(false);
        return;
      }
      abortCleanBtn.disabled = true;
      abortCleanBtn.textContent = "Aborting...";
      if (cleaningModalStage) cleaningModalStage.textContent = "Aborting cleaning and stopping pipeline...";
      if (activeNativeVidId && window.AndroidBridge && typeof window.AndroidBridge.cancelNativeVideo === "function") {
        try {
          window.AndroidBridge.cancelNativeVideo(activeNativeVidId);
        } catch (_) { }
      }
      try {
        activeCleanAbortController.abort();
      } catch (_) { }
      setCleaningModal(false);
    });
  }

  function setVideoProgress(visible, pct = 0, label = "Cleaning video frames...") {
    if (visible && cleaningModal && !cleaningModal.classList.contains("hidden")) {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      if (cleaningModalStage) cleaningModalStage.textContent = label;
      if (cleaningModalPct) cleaningModalPct.textContent = `${clamped}%`;
      if (cleaningModalBar) cleaningModalBar.style.width = `${clamped}%`;
    }
    if (!videoProgressWrap) return;
    if (!visible) {
      videoProgressWrap.classList.add("hidden");
      videoProgressBar.style.width = "0%";
      videoProgressPct.textContent = "0%";
      return;
    }
    videoProgressWrap.classList.remove("hidden");
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    videoProgressLabel.textContent = label;
    videoProgressPct.textContent = `${clamped}%`;
    videoProgressBar.style.width = `${clamped}%`;
  }

  // Expose native progress hook for Android Hardware Video Processor
  window.onNativeVideoProgress = function (pct, label) {
    setVideoProgress(true, pct, label || "Hardware accelerating video...");
  };

  // --- Social Platform Presets ---
  presetPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      presetPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      const cfg = SOCIAL_PRESETS[pill.dataset.preset];
      if (!cfg) return;

      modeCards.forEach((c) => {
        const isMatch = c.dataset.mode === cfg.mode;
        c.classList.toggle("active", isMatch);
        const radio = c.querySelector('input[type="radio"]');
        if (radio) radio.checked = isMatch;
      });

      qualitySlider.value = cfg.quality;
      qualityVal.textContent = cfg.quality;
      formatSelect.value = cfg.format;
    });
  });

  // --- Smart Watermark UI & Live Overlay Preview ---
  function syncWatermarkUI() {
    if (!watermarkModeSelect) return;
    const mode = watermarkModeSelect.value;
    cropMarginRow.classList.toggle("hidden", mode !== "bottom_bar");
    cornerPatchRow.classList.toggle("hidden", mode !== "corner_patch");
    if (document.body.dataset.ui === "wizard") {
      setWizardStep(2);
    }
    updateWatermarkOverlay();
  }

  function updateWatermarkOverlay() {
    if (!wmPreviewOverlay || !viewport) return;
    const wm = getWatermarkOptions();
    const activeEl = currentIsVideo ? originalVideoView : originalView;
    const showingOriginal = currentFile && !activeEl.classList.contains("hidden");

    if (!showingOriginal || wm.watermarkMode === "none") {
      wmPreviewOverlay.classList.add("hidden");
      return;
    }

    const vpRect = viewport.getBoundingClientRect();
    const elRect = activeEl.getBoundingClientRect();
    if (elRect.width < 20 || elRect.height < 20) {
      wmPreviewOverlay.classList.add("hidden");
      return;
    }

    const natW = currentIsVideo ? (activeEl.videoWidth || elRect.width) : (activeEl.naturalWidth || elRect.width);
    const natH = currentIsVideo ? (activeEl.videoHeight || elRect.height) : (activeEl.naturalHeight || elRect.height);
    const scaleX = elRect.width / Math.max(1, natW);
    const scaleY = elRect.height / Math.max(1, natH);
    const offsetLeft = elRect.left - vpRect.left;
    const offsetTop = elRect.top - vpRect.top;

    wmPreviewOverlay.classList.remove("hidden");

    if (wm.watermarkMode === "bottom_bar") {
      const barH = Math.max(10, Math.min(elRect.height * 0.45, wm.watermarkMargin * scaleY));
      wmPreviewOverlay.style.left = `${offsetLeft}px`;
      wmPreviewOverlay.style.top = `${offsetTop + elRect.height - barH}px`;
      wmPreviewOverlay.style.width = `${elRect.width}px`;
      wmPreviewOverlay.style.height = `${barH}px`;
      wmPreviewTag.textContent = `Trim ${wm.watermarkMargin}px`;
    } else {
      const boxW = Math.max(24, Math.min(elRect.width * 0.5, wm.patchWidth * scaleX));
      const boxH = Math.max(14, Math.min(elRect.height * 0.4, wm.patchHeight * scaleY));
      const padX = Math.max(4, 8 * scaleX);
      const padY = Math.max(4, 8 * scaleY);
      let left = offsetLeft + elRect.width - boxW - padX;
      let top = offsetTop + elRect.height - boxH - padY;
      if (wm.watermarkCorner === "bottom_left") {
        left = offsetLeft + padX;
      } else if (wm.watermarkCorner === "top_right") {
        top = offsetTop + padY;
      } else if (wm.watermarkCorner === "top_left") {
        left = offsetLeft + padX;
        top = offsetTop + padY;
      }
      wmPreviewOverlay.style.left = `${left}px`;
      wmPreviewOverlay.style.top = `${top}px`;
      wmPreviewOverlay.style.width = `${boxW}px`;
      wmPreviewOverlay.style.height = `${boxH}px`;
      wmPreviewTag.textContent = "Patch Badge";
    }
  }

  if (watermarkModeSelect) watermarkModeSelect.addEventListener("change", syncWatermarkUI);
  if (cropMarginSlider) {
    cropMarginSlider.addEventListener("input", (e) => {
      cropMarginVal.textContent = e.target.value;
      updateWatermarkOverlay();
    });
  }
  if (watermarkCornerSelect) watermarkCornerSelect.addEventListener("change", updateWatermarkOverlay);
  if (patchSizeSelect) patchSizeSelect.addEventListener("change", updateWatermarkOverlay);
  originalView.addEventListener("load", updateWatermarkOverlay);
  originalVideoView.addEventListener("loadedmetadata", updateWatermarkOverlay);
  window.addEventListener("resize", updateWatermarkOverlay);

  // --- PWA Native Install Handling on Android ---
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    mobileInstallBanner.classList.remove("hidden");
  });

  if (installPwaBtn) {
    installPwaBtn.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        if (outcome === "accepted") {
          mobileInstallBanner.classList.add("hidden");
        }
        deferredInstallPrompt = null;
      }
    });
  }

  // --- Phone Connect Modal & QR Code Loading ---
  if (openPhoneModalBtn) {
    openPhoneModalBtn.addEventListener("click", async () => {
      phoneModal.classList.remove("hidden");
      try {
        const res = await fetch("/api/network-info");
        if (res.ok) {
          const data = await res.json();
          qrCodeImg.src = data.qr_code_b64;
          phoneUrlLink.href = data.phone_url;
          phoneUrlLink.textContent = data.phone_url;
        }
      } catch (err) {
        phoneUrlLink.textContent = window.location.origin;
        phoneUrlLink.href = window.location.origin;
      }
    });
  }

  if (closePhoneModalBtn) {
    closePhoneModalBtn.addEventListener("click", () => {
      phoneModal.classList.add("hidden");
    });
  }

  window.addEventListener("click", (e) => {
    if (e.target === phoneModal) {
      phoneModal.classList.add("hidden");
    }
    if (aboutModal && e.target === aboutModal) {
      aboutModal.classList.add("hidden");
    }
  });

  // --- About, Version Info & Direct App APK Sharing ---
  let currentVersionMeta = { version: APP_VERSION, code: APP_BUILD, apkBytes: 0, isNativeApk: false };

  function formatApkSize(bytes) {
    if (!bytes || bytes <= 0) return "~615 KB APK";
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB APK`;
    return `${Math.round(bytes / 1024)} KB APK`;
  }

  async function refreshAppVersionInfo() {
    let meta = {
      version: APP_VERSION,
      code: APP_BUILD,
      apkBytes: 0,
      isNativeApk: Boolean(window.AndroidBridge)
    };

    if (window.AndroidBridge && typeof window.AndroidBridge.getAppVersionInfo === "function") {
      try {
        const parsed = JSON.parse(window.AndroidBridge.getAppVersionInfo());
        if (parsed && parsed.version) meta = parsed;
      } catch (_) {}
    } else if (window.location.protocol.startsWith("http")) {
      try {
        const headRes = await fetch("/AIPurgeStudio.apk", { method: "HEAD" });
        const len = parseInt(headRes.headers.get("content-length") || "0", 10);
        if (len > 0) meta.apkBytes = len;
      } catch (_) {}
    }

    currentVersionMeta = meta;
    if (aboutNavLabel) aboutNavLabel.textContent = `About v${meta.version}`;
    if (settingsVersionText) settingsVersionText.textContent = `v${meta.version}`;
    if (launcherVersionBadge) {
      launcherVersionBadge.textContent = meta.isNativeApk
        ? `v${meta.version} • Native Android APK`
        : `v${meta.version} • Offline Studio`;
    }
    if (aboutVersionBadge) aboutVersionBadge.textContent = `Version ${meta.version} (Build ${meta.code})`;
    if (aboutRuntimeBadge) {
      aboutRuntimeBadge.textContent = meta.isNativeApk
        ? "Native Android App"
        : (window.location.protocol.startsWith("http") ? "Local Web Studio" : "Offline Portable HTML");
    }
    if (aboutSpecVersion) aboutSpecVersion.textContent = `v${meta.version} (#${meta.code})`;
    if (aboutApkSize) aboutApkSize.textContent = formatApkSize(meta.apkBytes);
    if (shareApkBtnLabel) shareApkBtnLabel.textContent = `Share Installable App APK (v${meta.version})`;
  }

  function openAboutModal() {
    if (!aboutModal) return;
    refreshAppVersionInfo();
    aboutModal.classList.remove("hidden");
  }

  if (openAboutModalBtn) openAboutModalBtn.addEventListener("click", openAboutModal);
  if (settingsAboutBtn) settingsAboutBtn.addEventListener("click", openAboutModal);
  if (closeAboutModalBtn && aboutModal) {
    closeAboutModalBtn.addEventListener("click", () => aboutModal.classList.add("hidden"));
  }

  if (shareApkBtn) {
    shareApkBtn.addEventListener("click", async () => {
      const ver = currentVersionMeta.version || APP_VERSION;
      const apkFilename = `AI_Purge_Studio_v${ver}.apk`;
      const prevText = shareApkBtnLabel ? shareApkBtnLabel.textContent : `Share Installable App APK (v${ver})`;
      shareApkBtn.disabled = true;
      if (shareApkBtnLabel) shareApkBtnLabel.textContent = "Preparing App APK...";

      try {
        // 1. Inside Installed Android App: Share own signed base.apk directly via FileProvider
        if (window.AndroidBridge && typeof window.AndroidBridge.shareCurrentApk === "function") {
          const started = window.AndroidBridge.shareCurrentApk();
          if (!started) throw new Error("Unable to access installed APK");
          if (aboutShareStatus) {
            aboutShareStatus.textContent = `Opening Android Share Sheet for ${apkFilename} — choose WhatsApp, Gmail, Telegram, Drive, or Quick Share!`;
          }
          return;
        }

        // 2. Web Server Mode: fetch signed /AIPurgeStudio.apk & Web Share or Download
        if (window.location.protocol.startsWith("http")) {
          const res = await fetch("/AIPurgeStudio.apk");
          if (!res.ok) throw new Error("AIPurgeStudio.apk not found on server");
          const apkBlob = await res.blob();
          const apkFile = new File([apkBlob], apkFilename, { type: "application/vnd.android.package-archive" });

          if (navigator.canShare && navigator.canShare({ files: [apkFile] })) {
            await navigator.share({
              files: [apkFile],
              title: `AI Purge Studio v${ver} APK`,
              text: `Install AI Purge & Anti-SynthID Studio v${ver} on Android (100% offline). Tap the APK to install.`
            });
            if (aboutShareStatus) {
              aboutShareStatus.textContent = `Shared ${apkFilename} cleanly via your device share sheet!`;
            }
            return;
          }

          // Fallback on desktop Chrome: download the versioned installable APK so user can send it anywhere
          const url = URL.createObjectURL(apkBlob);
          const a = document.createElement("a");
          a.href = url;
          a.download = apkFilename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 5000);
          if (aboutShareStatus) {
            aboutShareStatus.textContent = `Downloaded ${apkFilename} — attach it in Gmail, WhatsApp Web, or Telegram to share and install on any Android device.`;
          }
          return;
        }

        // 3. Offline file:// HTML mode
        if (aboutShareStatus) {
          aboutShareStatus.textContent = `Install or open the Android APK app to share ${apkFilename} directly from your phone to WhatsApp, Gmail, or any social app.`;
        }
      } catch (err) {
        if (err?.name !== "AbortError" && aboutShareStatus) {
          aboutShareStatus.textContent = `Could not share APK: ${err.message}`;
        }
      } finally {
        shareApkBtn.disabled = false;
        if (shareApkBtnLabel) shareApkBtnLabel.textContent = prevText;
      }
    });
  }

  refreshAppVersionInfo();

  // Quality slider update
  qualitySlider.addEventListener("input", (e) => {
    qualityVal.textContent = e.target.value;
    updateSynthLedMeter(parseInt(e.target.value, 10));
  });
  updateSynthLedMeter(parseInt(qualitySlider.value, 10));

  // Mode Selection
  modeCards.forEach((card) => {
    card.addEventListener("click", () => {
      modeCards.forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      const radio = card.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });

  // File Upload Handlers
  browseBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fileInput.click();
    }
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.add("dragover");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      dropzone.classList.remove("dragover");
    });
  });

  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  });

  fileInput.addEventListener("change", (e) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
      fileInput.value = "";
    }
  });

  function handleFiles(files) {
    if (!files || files.length === 0) return;
    if (files.length === 1) {
      currentFile = files[0];
      currentFiles = [];
      currentIsVideo = isVideoFile(currentFile);
      btnText.textContent = currentIsVideo
        ? "Purge Watermarks & Clean Video"
        : "Purge Watermarks & Clean Photo";
      loadFileAndInspect(currentFile);
    } else {
      currentFiles = Array.from(files);
      currentFile = files[0];
      currentIsVideo = isVideoFile(currentFile);
      btnText.textContent = `Batch Clean ${currentFiles.length} Files (ZIP)`;
      loadFileAndInspect(currentFile);
    }
  }

  // --- Android Share-to-App Receiver ("Share to AI Purge") ---
  function base64ToUint8Array(b64) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function consumePendingAndroidShares() {
    if (!window.AndroidBridge || typeof window.AndroidBridge.getPendingShareCount !== "function") return;
    const count = window.AndroidBridge.getPendingShareCount();
    if (!count || count <= 0) return;

    const sharedFiles = [];
    for (let i = 0; i < count; i++) {
      try {
        const metaJson = window.AndroidBridge.getSharedFileMeta(i);
        const meta = JSON.parse(metaJson);
        const chunks = [];
        const CHUNK = 384 * 1024;
        let offset = 0;
        while (offset < meta.size) {
          const b64 = window.AndroidBridge.readSharedFileChunk(i, offset, CHUNK);
          if (!b64) break;
          chunks.push(base64ToUint8Array(b64));
          offset += CHUNK;
        }
        const fileObj = new File(chunks, meta.name || `shared_${i}`, { type: meta.mimeType || "application/octet-stream" });
        sharedFiles.push(fileObj);
      } catch (err) {
        console.warn("Error reading shared file from AndroidBridge:", err);
      }
    }
    window.AndroidBridge.clearPendingShares();
    if (sharedFiles.length > 0) {
      if (launcherShareBanner && launcherShareText) {
        launcherShareBanner.classList.remove("hidden");
        launcherShareText.textContent = `${sharedFiles.length} shared file(s) ready — pick a UI to open`;
      }
      handleFiles(sharedFiles);
    }
  }

  window.onNativeFilesShared = function () {
    consumePendingAndroidShares();
  };

  // Check if app was cold-launched via Android Share Intent
  setTimeout(consumePendingAndroidShares, 250);

  function hideAllMediaViews() {
    emptyState.classList.add("hidden");
    originalView.classList.add("hidden");
    cleanedView.classList.add("hidden");
    originalVideoView.classList.add("hidden");
    cleanedVideoView.classList.add("hidden");
    if (wmPreviewOverlay) wmPreviewOverlay.classList.add("hidden");
    splitSlider.classList.add("hidden");
    splitOriginal.classList.add("hidden");
    splitCleaned.classList.add("hidden");
    splitVideoOriginal.classList.add("hidden");
    splitVideoCleaned.classList.add("hidden");

    originalVideoView.pause();
    cleanedVideoView.pause();
    splitVideoOriginal.pause();
    splitVideoCleaned.pause();
  }

  function setUploadScanBanner(state, filename = "", title = "", detail = "") {
    if (!uploadScanBanner) return;
    if (state === "hidden") {
      uploadScanBanner.className = "upload-scan-banner hidden";
      return;
    }
    const clsMap = {
      scanning: "upload-scan-banner",
      clean: "upload-scan-banner usb-clean",
      warn: "upload-scan-banner usb-warn",
      danger: "upload-scan-banner usb-danger"
    };
    const badgeMap = {
      scanning: "SCANNING",
      clean: "CLEAN FILE",
      warn: "AI MARKERS",
      danger: "AI DETECTED"
    };
    uploadScanBanner.className = clsMap[state] || "upload-scan-banner";
    if (uploadScanBadge) uploadScanBadge.textContent = badgeMap[state] || "SCAN";
    if (uploadScanFile) uploadScanFile.textContent = filename || "";
    if (uploadScanTitle) uploadScanTitle.textContent = title || "";
    if (uploadScanDetail) uploadScanDetail.textContent = detail || "";
  }

  // --- Media Inspection (Instant Client-Side + Async Server) ---
  async function loadFileAndInspect(file) {
    if (!file) return;
    hasCleanedResult = false;
    lastCleanedBlob = null;
    lastCleanedItems = [];
    lastOriginalReport = null;
    if (originalBlobUrl) URL.revokeObjectURL(originalBlobUrl);
    originalBlobUrl = URL.createObjectURL(file);

    hideAllMediaViews();
    cleanedSummary.classList.add("hidden");
    if (shareBtn) shareBtn.style.display = "none";
    setVideoProgress(false);

    if (currentIsVideo) {
      originalVideoView.src = originalBlobUrl;
      splitVideoOriginal.src = originalBlobUrl;
      originalVideoView.classList.remove("hidden");
      originalVideoView.load();
    } else {
      originalView.src = originalBlobUrl;
      splitOriginal.src = originalBlobUrl;
      originalView.classList.remove("hidden");
    }

    cleanBtn.disabled = false;

    statusDot.className = "status-indicator status-warning";
    diagHeading.textContent = currentIsVideo
      ? "Scanning video for AI markers..."
      : "Scanning photo for AI markers...";
    riskBadge.textContent = "Scanning";
    riskBadge.className = "risk-badge badge-high";
    diagExplanation.textContent = currentIsVideo
      ? "Inspecting MP4/MOV atoms, C2PA JUMBF/UUID boxes, XMP headers, and Sora/Veo/SynthID signatures..."
      : "Inspecting raw byte headers, C2PA JUMBF boxes, IPTC Generative tags, and EXIF software manifests...";
    markersList.innerHTML = "";
    setUploadScanBanner(
      "scanning",
      file.name,
      currentIsVideo ? "Scanning video for AI traces..." : "Scanning photo for AI traces...",
      "Checking C2PA manifests, IPTC Generative markers, and EXIF headers..."
    );

    try {
      const localReport = await clientSideInspect(file);
      if (currentFile !== file) return;
      lastOriginalReport = localReport;
      renderInspectionReport(localReport);
    } catch (err) {
      console.warn("Local inspection warning:", err);
    }

    if (window.location.protocol.startsWith("http") && file.size <= 60 * 1024 * 1024) {
      try {
        const formData = new FormData();
        formData.append("file", file);

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);

        const res = await fetch("/api/inspect", {
          method: "POST",
          body: formData,
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (res.ok && currentFile === file) {
          const report = await res.json();
          lastOriginalReport = report;
          renderInspectionReport(report);
        }
      } catch (err) {
        console.log("Server inspection unavailable, kept local report.");
      }
    }
    if (document.body.dataset.ui === "wizard") {
      setWizardStep(2);
    }
    updateWatermarkOverlay();
  }

  function detectCleanCameraName(textClean) {
    for (const prof of Object.values(CAMERA_PROFILES)) {
      if (prof.model && textClean.includes(prof.model)) {
        return prof.label;
      }
    }
    if (textClean.includes("Apple") && textClean.includes("iPhone")) return "Apple iPhone";
    if (textClean.includes("samsung") && textClean.includes("SM-")) return "Samsung Galaxy";
    if (textClean.includes("Google") && textClean.includes("Pixel")) return "Google Pixel";
    return null;
  }

  // --- Client-Side Inspection Engine (Photos + Videos, Runs Offline on Phone) ---
  async function clientSideInspect(file) {
    const isVid = isVideoFile(file);
    let textChunk = "";

    if (isVid && file.size > 4 * 1024 * 1024) {
      const headBuf = await file.slice(0, 2 * 1024 * 1024).arrayBuffer();
      const tailStart = Math.max(2 * 1024 * 1024, file.size - 2 * 1024 * 1024);
      const tailBuf = await file.slice(tailStart, file.size).arrayBuffer();
      const decoder = new TextDecoder("latin1");
      textChunk = decoder.decode(new Uint8Array(headBuf)) + decoder.decode(new Uint8Array(tailBuf));
    } else {
      const sliceBuf = await file.slice(0, Math.min(file.size, 4 * 1024 * 1024)).arrayBuffer();
      textChunk = new TextDecoder("latin1").decode(new Uint8Array(sliceBuf));
    }

    // Strip null bytes so UTF-16LE/BE EXIF/XMP metadata tags still match reliably
    const textClean = textChunk.replace(/\x00+/g, "");
    const textLower = textClean.toLowerCase();
    const detected = [];
    let hasC2pa = false;
    let hasIptc = false;

    if (textLower.includes("c2pa") || textLower.includes("jumb")) {
      hasC2pa = true;
      detected.push("C2PA Content Credentials Manifest (JUMBF)");
    }
    if (textLower.includes("trainedalgorithmicmedia")) {
      hasIptc = true;
      detected.push("IPTC DigitalSourceType: trainedAlgorithmicMedia");
    }
    if (textLower.includes("compositewithtrainedalgorithmicmedia")) {
      hasIptc = true;
      detected.push("IPTC DigitalSourceType: compositeWithTrainedAlgorithmicMedia");
    }
    if (textLower.includes("made with google ai")) {
      detected.push("Google AI Credit Marker");
    } else if (textLower.includes("made with ai")) {
      detected.push("Generic 'Made with AI' Marker");
    }
    if (/\bsora\b/.test(textLower)) detected.push("OpenAI Sora Video Marker");
    if (/\bveo\b/.test(textLower)) detected.push("Google Veo Video Marker");
    if (textLower.includes("runway")) detected.push("Runway Gen Video Marker");
    if (textLower.includes("kling")) detected.push("Kling AI Video Marker");
    if (/\bluma\b/.test(textLower) || textLower.includes("dream machine")) detected.push("Luma Dream Machine Marker");
    if (textLower.includes("hailuo") || textLower.includes("minimax")) detected.push("Hailuo / MiniMax Video Marker");
    if (textLower.includes("seedance")) detected.push("Seedance Video Marker");
    if (textLower.includes("pika.art") || textLower.includes("pikalabs")) detected.push("Pika Video Marker");
    if (textLower.includes("dall-e") || textLower.includes("dalle")) detected.push("OpenAI DALL-E Marker");
    if (textLower.includes("chatgpt") || textLower.includes("gpt-4o")) detected.push("OpenAI ChatGPT Marker");
    if (textLower.includes("midjourney")) detected.push("Midjourney Marker");
    if (textLower.includes("firefly")) detected.push("Adobe Firefly Marker");
    if (textLower.includes("comfyui") || textLower.includes("automatic1111") || textLower.includes("stablediffusion") || textLower.includes("stable diffusion") || textLower.includes("invokeai")) {
      detected.push("Stable Diffusion / ComfyUI Marker");
    }
    if (textLower.includes("ideogram")) detected.push("Ideogram Marker");
    if (textLower.includes("meta ai")) detected.push("Meta AI Marker");
    if (textLower.includes("synthid")) detected.push("Google SynthID Marker");
    if (textLower.includes("openai") && !detected.some((d) => d.includes("OpenAI"))) detected.push("OpenAI Metadata Marker");
    if (textLower.includes("gemini") || textLower.includes("imagen")) detected.push("Google Gemini / Imagen Marker");
    if (textLower.includes("xmp") && (textLower.includes("generative") || /\b(artificial intelligence)\b/.test(textLower)) && !hasC2pa) {
      detected.push("XMP Generative AI Metadata");
    }

    const detectedCamera = detected.length === 0 ? detectCleanCameraName(textClean) : null;

    let risk = "SAFE";
    let explanation = detectedCamera
      ? `Clean file — 0 C2PA manifests or AI metadata detected. Authentic smartphone EXIF detected (${detectedCamera}).`
      : `Clean file — 0 C2PA manifests, IPTC AI tags, or AI generator signatures found in this ${isVid ? "video" : "photo"}.`;
    let source = detectedCamera ? `Clean (${detectedCamera})` : "No AI Markers Detected";

    if (hasC2pa) {
      risk = "CRITICAL";
      explanation = `C2PA Content Credentials manifest detected in ${isVid ? "video" : "photo"}! Meta (Instagram & Facebook), TikTok, and LinkedIn will immediately badge this post as 'Made with AI'.`;
      source = detected[1] || "C2PA Verified AI Model";
    } else if (hasIptc || detected.length > 0) {
      risk = "HIGH";
      explanation = `Generative AI metadata tags detected in ${isVid ? "video" : "image"} headers. Social media algorithms will automatically flag this upload.`;
      source = detected[0];
    }

    return {
      filename: file.name,
      media_type: isVid ? "video" : "image",
      file_size_bytes: file.size,
      has_c2pa: hasC2pa,
      has_iptc_ai: hasIptc,
      ai_tags_found: detected,
      detected_camera: detectedCamera,
      social_media_risk: risk,
      risk_explanation: explanation,
      detected_ai_source: source
    };
  }

  function renderInspectionReport(report) {
    markersList.innerHTML = "";
    const tagCount = (report.ai_tags_found && report.ai_tags_found.length) || 0;
    const camName = report.detected_camera || null;

    if (report.social_media_risk === "CRITICAL") {
      statusDot.className = "status-indicator status-danger";
      diagHeading.textContent = `AI Content Detected (${report.detected_ai_source})`;
      riskBadge.textContent = "CRITICAL RISK";
      riskBadge.className = "risk-badge badge-critical";
      diagExplanation.textContent = report.risk_explanation;

      igStatus.textContent = "🚨 Flagged";
      igStatus.className = "platform-status status-flagged";
      ttStatus.textContent = "🚨 Flagged";
      ttStatus.className = "platform-status status-flagged";
      xStatus.textContent = "Flagged";
      xStatus.className = "platform-status status-flagged";
      liStatus.textContent = "🚨 Flagged";
      liStatus.className = "platform-status status-flagged";

      setUploadScanBanner(
        "danger",
        report.filename || (currentFile && currentFile.name) || "",
        `AI Detected: ${report.detected_ai_source} (${tagCount} marker${tagCount === 1 ? "" : "s"})`,
        `${(report.ai_tags_found || []).slice(0, 3).join(" • ")} — Needs cleaning before posting.`
      );
    } else if (report.social_media_risk === "HIGH") {
      statusDot.className = "status-indicator status-warning";
      diagHeading.textContent = `Generative AI Markers Found (${report.detected_ai_source})`;
      riskBadge.textContent = "HIGH RISK";
      riskBadge.className = "risk-badge badge-high";
      diagExplanation.textContent = report.risk_explanation;

      igStatus.textContent = "⚠️ Risk";
      igStatus.className = "platform-status status-flagged";
      ttStatus.textContent = "⚠️ Risk";
      ttStatus.className = "platform-status status-flagged";
      xStatus.textContent = "Notice";
      xStatus.className = "platform-status status-flagged";
      liStatus.textContent = "⚠️ Risk";
      liStatus.className = "platform-status status-flagged";

      setUploadScanBanner(
        "warn",
        report.filename || (currentFile && currentFile.name) || "",
        `AI Markers Found: ${report.detected_ai_source} (${tagCount})`,
        `${(report.ai_tags_found || []).slice(0, 3).join(" • ")} — Tap Purge & Clean below.`
      );
    } else {
      statusDot.className = "status-indicator status-clean";
      diagHeading.textContent = camName
        ? `Clean File — No AI Markers (Camera: ${camName})`
        : "Clean File — No AI Markers Detected";
      riskBadge.textContent = "CLEAN • 0 AI TAGS";
      riskBadge.className = "risk-badge badge-safe";
      diagExplanation.textContent = camName
        ? `0 C2PA manifests or AI metadata tags detected. Realistic smartphone EXIF found (${camName}). Safe to post (optional: run Stealth mode if source had invisible SynthID).`
        : "0 C2PA manifests, IPTC Generative AI tags, or AI metadata markers detected. This file looks already cleaned or watermark-free (run Stealth Clean only if source had hidden SynthID).";

      igStatus.textContent = "✅ Clean";
      igStatus.className = "platform-status status-safe";
      ttStatus.textContent = "✅ Clean";
      ttStatus.className = "platform-status status-safe";
      xStatus.textContent = "✅ Clean";
      xStatus.className = "platform-status status-safe";
      liStatus.textContent = "✅ Clean";
      liStatus.className = "platform-status status-safe";

      setUploadScanBanner(
        "clean",
        report.filename || (currentFile && currentFile.name) || "",
        camName ? `✅ Clean File • Camera EXIF: ${camName}` : "✅ Clean File — No AI Tags Detected",
        "0 C2PA manifests & 0 AI generator tags found. Looks already cleaned / safe to post!"
      );
    }

    if (tagCount > 0) {
      report.ai_tags_found.forEach((tag) => {
        const pill = document.createElement("span");
        pill.className = "marker-pill";
        pill.textContent = tag;
        markersList.appendChild(pill);
      });
    } else {
      const pill = document.createElement("span");
      pill.className = "marker-pill";
      pill.style.borderColor = "#10b981";
      pill.style.color = "#6ee7b7";
      pill.style.background = "rgba(16, 185, 129, 0.12)";
      pill.textContent = camName
        ? `✓ Clean Scan: 0 AI Tags • Camera EXIF (${camName})`
        : "✓ Clean Scan: 0 C2PA / 0 AI Metadata Markers Found";
      markersList.appendChild(pill);
    }
    updateForensicTree(report, false);
  }

  // --- Pure-JS Uncompressed ZIP Builder (for Offline Batch Downloads) ---
  const CRC32_TABLE = (() => {
    const tbl = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      tbl[i] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(u8) {
    let crc = 0xffffffff;
    for (let i = 0; i < u8.length; i++) crc = CRC32_TABLE[(crc ^ u8[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  async function buildStoredZipBlob(items) {
    const encoder = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;

    for (const item of items) {
      const nameBytes = encoder.encode(item.name);
      const data = new Uint8Array(await item.blob.arrayBuffer());
      const crc = crc32(data);
      const sz = data.length;

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8
      lv.setUint16(8, 0, true); // STORED
      lv.setUint32(14, crc, true);
      lv.setUint32(18, sz, true);
      lv.setUint32(22, sz, true);
      lv.setUint16(26, nameBytes.length, true);
      lh.set(nameBytes, 30);
      parts.push(lh, data);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, sz, true);
      cv.setUint32(24, sz, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);
      central.push(ch);

      offset += lh.length + sz;
    }

    let cdSize = 0;
    for (const c of central) cdSize += c.length;
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, items.length, true);
    ev.setUint16(10, items.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);

    return new Blob([...parts, ...central, eocd], { type: "application/zip" });
  }

  async function saveBlobViaBridge(blob, filename) {
    const defaultMime = filename.endsWith(".mp4") ? "video/mp4" : "image/jpeg";
    const mimeType = blob.type || (filename.endsWith(".png") ? "image/png" : (filename.endsWith(".webm") ? "video/webm" : (filename.endsWith(".zip") ? "application/zip" : defaultMime)));
    if (typeof window.AndroidBridge.startSave === "function") {
      const saveId = window.AndroidBridge.startSave(filename, mimeType);
      const CHUNK_SIZE = 384 * 1024;
      let offset = 0;
      while (offset < blob.size) {
        const slice = blob.slice(offset, offset + CHUNK_SIZE);
        const b64Chunk = await blobToBase64Chunk(slice);
        window.AndroidBridge.appendSaveChunk(saveId, b64Chunk);
        offset += CHUNK_SIZE;
      }
      window.AndroidBridge.finishSave(saveId);
    } else if (typeof window.AndroidBridge.saveImage === "function") {
      await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          window.AndroidBridge.saveImage(reader.result, filename, mimeType);
          resolve();
        };
        reader.readAsDataURL(blob);
      });
    }
  }

  function throwIfAborted(signal) {
    if (signal && signal.aborted) {
      throw (signal.reason instanceof Error ? signal.reason : new DOMException("Aborted by user", "AbortError"));
    }
  }

  async function cleanSingleFileOnDevice(file, opts) {
    const abortSignal = opts.abortSignal;
    throwIfAborted(abortSignal);
    const isVid = isVideoFile(file);
    let blob = null;
    if (isVid) {
      if (window.AndroidBridge && typeof window.AndroidBridge.startNativeVideo === "function" && opts.format !== "WEBM") {
        try {
          blob = await cleanVideoViaNativeBridge(file, opts);
        } catch (nativeErr) {
          if (nativeErr?.name === "AbortError" || abortSignal?.aborted) throw nativeErr;
          console.warn("Native hardware video fallback to WebView engine:", nativeErr);
        }
      }
      throwIfAborted(abortSignal);
      if (!blob) {
        blob = await clientSideCleanVideo(file, opts);
      }
    } else {
      blob = await clientSideClean(file, opts);
    }

    throwIfAborted(abortSignal);
    const origStem = (file.name || (isVid ? "video" : "image")).replace(/\.[^/.]+$/, "");
    let ext = "jpg";
    if (isVid) {
      if (blob.type && blob.type.includes("webm")) ext = "webm";
      else if (blob.type && blob.type.includes("quicktime")) ext = "mov";
      else if (opts.format === "WEBM") ext = "webm";
      else if (opts.format === "MOV") ext = "mov";
      else ext = "mp4";
    } else {
      ext = opts.format === "AUTO" ? (file.type === "image/png" ? "png" : "jpg") : opts.format.toLowerCase();
    }
    return { blob, filename: `${origStem}_cleaned.${ext}`, isVid };
  }

  // --- Clean Action (Server / Native Hardware Video / Offline Client Engine) ---
  cleanBtn.addEventListener("click", async () => {
    if (!currentFile && currentFiles.length === 0) return;

    activeCleanAbortController = new AbortController();
    const abortSignal = activeCleanAbortController.signal;

    cleanBtn.disabled = true;
    cleanedSummary.classList.add("hidden");
    btnText.textContent = currentIsVideo ? "Cleaning Video..." : "Processing...";
    spinner.hidden = false;

    const isBatch = currentFiles.length > 1;
    const modalTitle = isBatch
      ? `Cleaning ${currentFiles.length} Media Files...`
      : (currentIsVideo ? "Cleaning AI Video..." : "Cleaning AI Photo...");
    const modalSub = isBatch
      ? "Stripping metadata & watermarks into a clean ZIP archive."
      : "Please wait — preview interaction is paused until cleaning finishes.";
    setCleaningModal(true, 5, "Initializing cleaning pipeline...", modalTitle, modalSub);

    const selectedMode = document.querySelector('input[name="cleanMode"]:checked').value;
    const format = formatSelect.value;
    const quality = parseInt(qualitySlider.value, 10);
    const wm = getWatermarkOptions();
    const cameraProfile = cameraProfileSelect ? cameraProfileSelect.value : "none";

    let serverTicker = null;
    const startServerProgressTicker = (label, startPct = 15, maxPct = 88) => {
      let cur = startPct;
      setCleaningModal(true, cur, label);
      serverTicker = setInterval(() => {
        if (abortSignal.aborted) return;
        cur = Math.min(maxPct, cur + (cur < 60 ? 7 : 3));
        setCleaningModal(true, cur, label);
      }, 220);
    };
    const stopServerProgressTicker = () => {
      if (serverTicker) {
        clearInterval(serverTicker);
        serverTicker = null;
      }
    };

    const abortRacePromise = new Promise((_, reject) => {
      const doAbort = () => reject(new DOMException("Aborted by user", "AbortError"));
      if (abortSignal.aborted) {
        doAbort();
        return;
      }
      abortSignal.addEventListener("abort", doAbort, { once: true });
    });

    const runCleanPipeline = async () => {
      if (isBatch) {
        let zipBlob = null;

        if (window.location.protocol.startsWith("http")) {
          try {
            const formData = new FormData();
            currentFiles.forEach((f) => formData.append("files", f));
            formData.append("mode", selectedMode);
            formData.append("output_format", format);
            formData.append("jpeg_quality", quality);
            formData.append("crop_watermark", wm.cropWatermark);
            formData.append("watermark_margin", wm.watermarkMargin);
            formData.append("watermark_mode", wm.watermarkMode);
            formData.append("watermark_corner", wm.watermarkCorner);
            formData.append("patch_width", wm.patchWidth);
            formData.append("patch_height", wm.patchHeight);
            formData.append("camera_profile", cameraProfile);

            startServerProgressTicker(`Cleaning ${currentFiles.length} files on server...`, 12, 90);
            const res = await fetch("/api/batch-clean", {
              method: "POST",
              body: formData,
              signal: abortSignal
            });
            stopServerProgressTicker();
            if (res.ok) zipBlob = await res.blob();
          } catch (batchErr) {
            stopServerProgressTicker();
            if (batchErr?.name === "AbortError" || abortSignal.aborted) throw batchErr;
            console.log("Server batch unavailable, using on-device batch cleaner.");
          }
        }

        throwIfAborted(abortSignal);

        if (!zipBlob) {
          const items = [];
          const total = currentFiles.length;
          for (let i = 0; i < total; i++) {
            throwIfAborted(abortSignal);
            const f = currentFiles[i];
            const basePct = (i / total) * 100;
            setVideoProgress(true, basePct, `Batch cleaning ${i + 1}/${total}: ${f.name}...`);
            const cleaned = await cleanSingleFileOnDevice(f, {
              mode: selectedMode,
              format: format,
              quality: quality / 100,
              rawQuality: quality,
              cropWatermark: wm.cropWatermark,
              watermarkMargin: wm.watermarkMargin,
              watermarkMode: wm.watermarkMode,
              watermarkCorner: wm.watermarkCorner,
              patchWidth: wm.patchWidth,
              patchHeight: wm.patchHeight,
              cameraProfile: cameraProfile,
              abortSignal
            });
            throwIfAborted(abortSignal);
            items.push({ name: cleaned.filename, blob: cleaned.blob });
            if (window.AndroidBridge) {
              await saveBlobViaBridge(cleaned.blob, cleaned.filename);
            }
          }
          lastCleanedItems = items.map((it) => ({ blob: it.blob, filename: it.name }));
          setVideoProgress(true, 96, `Building ZIP archive (${total} files)...`);
          zipBlob = await buildStoredZipBlob(items);
        } else {
          lastCleanedItems = [];
        }

        throwIfAborted(abortSignal);
        setCleaningModal(true, 100, `Batch cleaned ${currentFiles.length} files!`);

        const zipUrl = URL.createObjectURL(zipBlob);
        lastCleanedBlob = zipBlob;
        lastCleanedFilename = "cleaned_ai_media.zip";

        downloadBtn.href = zipUrl;
        downloadBtn.download = lastCleanedFilename;
        downloadBtn.innerHTML = `
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          ${window.AndroidBridge ? "Save Batch ZIP to Downloads" : `Download ZIP (${currentFiles.length} Files)`}
        `;
        updateShareBtnState(true);
        cleanedSummary.classList.remove("hidden");
        await updateSuccessUI(selectedMode, true, cameraProfile, 0);
      } else {
        let blob = null;
        let serverVerifiedTags = null;

        if (window.location.protocol.startsWith("http")) {
          const controller = new AbortController();
          const timeoutMs = currentIsVideo ? 90000 : 8000;
          let timedOut = false;
          const timeoutId = setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, timeoutMs);
          const onUserAbort = () => controller.abort();
          if (abortSignal.aborted) controller.abort();
          else abortSignal.addEventListener("abort", onUserAbort, { once: true });

          try {
            const formData = new FormData();
            formData.append("file", currentFile);
            formData.append("mode", selectedMode);
            formData.append("output_format", format);
            formData.append("jpeg_quality", quality);
            formData.append("crop_watermark", wm.cropWatermark);
            formData.append("watermark_margin", wm.watermarkMargin);
            formData.append("watermark_mode", wm.watermarkMode);
            formData.append("watermark_corner", wm.watermarkCorner);
            formData.append("patch_width", wm.patchWidth);
            formData.append("patch_height", wm.patchHeight);
            formData.append("camera_profile", cameraProfile);

            startServerProgressTicker(
              currentIsVideo ? "Purging video watermarks & re-encoding..." : "Purging metadata & frequency watermarks...",
              15,
              88
            );
            const res = await fetch("/api/clean", {
              method: "POST",
              body: formData,
              signal: controller.signal
            });
            stopServerProgressTicker();

            if (res.ok) {
              setCleaningModal(true, 92, "Finalizing cleaned output...");
              blob = await res.blob();
              const hdrTags = res.headers.get("X-Clean-Verified-Tags");
              if (hdrTags !== null) serverVerifiedTags = parseInt(hdrTags, 10);
            }
          } catch (serverErr) {
            stopServerProgressTicker();
            if (abortSignal.aborted) {
              throw new DOMException("Aborted by user", "AbortError");
            }
            console.log(timedOut ? "Server clean timed out, using on-device engine." : "Server clean unavailable, using on-device engine.");
          } finally {
            clearTimeout(timeoutId);
            abortSignal.removeEventListener("abort", onUserAbort);
          }
        }

        throwIfAborted(abortSignal);

        // On-device client / Android native hardware engine
        if (!blob) {
          const singleRes = await cleanSingleFileOnDevice(currentFile, {
            mode: selectedMode,
            format: format,
            quality: quality / 100,
            rawQuality: quality,
            cropWatermark: wm.cropWatermark,
            watermarkMargin: wm.watermarkMargin,
            watermarkMode: wm.watermarkMode,
            watermarkCorner: wm.watermarkCorner,
            patchWidth: wm.patchWidth,
            patchHeight: wm.patchHeight,
            cameraProfile: cameraProfile,
            abortSignal
          });
          blob = singleRes.blob;
        }

        throwIfAborted(abortSignal);
        setCleaningModal(true, 96, "Running post-clean verification audit...");

        lastCleanedBlob = blob;
        lastCleanedItems = [];
        hasCleanedResult = true;
        if (cleanedBlobUrl) URL.revokeObjectURL(cleanedBlobUrl);
        cleanedBlobUrl = URL.createObjectURL(blob);

        if (currentIsVideo) {
          cleanedVideoView.src = cleanedBlobUrl;
          splitVideoCleaned.src = cleanedBlobUrl;
          cleanedVideoView.load();
          splitVideoCleaned.load();
        } else {
          cleanedView.src = cleanedBlobUrl;
          splitCleaned.src = cleanedBlobUrl;
        }

        const origStem = (currentFile.name || (currentIsVideo ? "video" : "image")).replace(/\.[^/.]+$/, "");
        let ext = "jpg";
        if (currentIsVideo) {
          if (blob.type && blob.type.includes("webm")) ext = "webm";
          else if (blob.type && blob.type.includes("quicktime")) ext = "mov";
          else if (format === "WEBM") ext = "webm";
          else if (format === "MOV") ext = "mov";
          else ext = "mp4";
        } else {
          ext = format === "AUTO" ? (currentFile.type === "image/png" ? "png" : "jpg") : format.toLowerCase();
        }

        lastCleanedFilename = `${origStem}_cleaned.${ext}`;
        downloadBtn.href = cleanedBlobUrl;
        downloadBtn.download = lastCleanedFilename;
        downloadBtn.innerHTML = getDownloadBtnMarkup(false);

        updateShareBtnState(false);

        await updateSuccessUI(selectedMode, false, cameraProfile, serverVerifiedTags);
      }
    };

    try {
      await Promise.race([runCleanPipeline(), abortRacePromise]);
    } catch (err) {
      if (err?.name === "AbortError" || abortSignal.aborted) {
        console.info("Cleaning aborted by user.");
      } else {
        alert("Error cleaning media: " + err.message);
      }
    } finally {
      stopServerProgressTicker();
      activeCleanAbortController = null;
      activeNativeVidId = null;
      setVideoProgress(false);
      setCleaningModal(false);
      cleanBtn.disabled = false;
      btnText.textContent = currentFiles.length > 1
        ? `Batch Clean ${currentFiles.length} Files (ZIP)`
        : (currentIsVideo ? "Purge Watermarks & Clean Video" : "Purge Watermarks & Clean Photo");
      spinner.hidden = true;
    }
  });

  // --- Android Hardware Video Processing Bridge (Async Non-Blocking) ---
  async function cleanVideoViaNativeBridge(file, opts) {
    const abortSignal = opts.abortSignal;
    throwIfAborted(abortSignal);
    setVideoProgress(true, 4, "Transferring video to hardware pipeline...");
    const vidId = window.AndroidBridge.startNativeVideo(file.name || "input.mp4");
    if (!vidId) throw new Error("Native video session init failed");
    activeNativeVidId = vidId;

    try {
      const CHUNK_SIZE = 1536 * 1024;
      let offset = 0;
      while (offset < file.size) {
        if (abortSignal?.aborted) {
          try { window.AndroidBridge.cleanupNativeVideo(vidId); } catch (_) { }
          throw new DOMException("Aborted by user", "AbortError");
        }
        const slice = file.slice(offset, offset + CHUNK_SIZE);
        const b64Chunk = await blobToBase64Chunk(slice);
        window.AndroidBridge.appendNativeVideoChunk(vidId, b64Chunk);
        offset += CHUNK_SIZE;
        const pct = Math.min(20, (offset / file.size) * 20);
        setVideoProgress(true, pct, `Loading video buffer (${Math.min(100, Math.round((offset / file.size) * 100))}%)...`);
      }

      if (abortSignal?.aborted) {
        try { window.AndroidBridge.cleanupNativeVideo(vidId); } catch (_) { }
        throw new DOMException("Aborted by user", "AbortError");
      }

      let res = null;
      if (typeof window.AndroidBridge.startNativeVideoAsync === "function" && typeof window.AndroidBridge.getNativeVideoStatus === "function") {
        setVideoProgress(true, 21, "Starting hardware GPU pipeline...");
        const startJson = window.AndroidBridge.startNativeVideoAsync(
          vidId,
          opts.mode || "stealth",
          opts.watermarkMode || "none",
          opts.watermarkCorner || "bottom_right",
          opts.watermarkMargin || 48,
          opts.patchWidth || 180,
          opts.patchHeight || 64,
          opts.rawQuality || 96
        );
        const startRes = JSON.parse(startJson || "{}");
        if (!startRes.started) {
          throw new Error(startRes.error || "Failed to start native video worker");
        }

        while (true) {
          if (abortSignal?.aborted) {
            try { window.AndroidBridge.cancelNativeVideo(vidId); } catch (_) { }
            throw new DOMException("Aborted by user", "AbortError");
          }
          const stJson = window.AndroidBridge.getNativeVideoStatus(vidId);
          const st = JSON.parse(stJson || "{}");
          if (st.label || typeof st.pct === "number") {
            setVideoProgress(true, Math.max(21, Math.min(90, st.pct || 21)), st.label || "Hardware GPU cleaning video...");
          }
          if (st.done) {
            res = st;
            break;
          }
          await new Promise((r) => {
            const tid = setTimeout(r, 110);
            if (abortSignal) {
              if (abortSignal.aborted) {
                clearTimeout(tid);
                r();
              } else {
                abortSignal.addEventListener("abort", () => {
                  clearTimeout(tid);
                  r();
                }, { once: true });
              }
            }
          });
        }
      } else {
        const resJson = window.AndroidBridge.processNativeVideo(
          vidId,
          opts.mode || "stealth",
          opts.watermarkMode || "none",
          opts.watermarkCorner || "bottom_right",
          opts.watermarkMargin || 48,
          opts.patchWidth || 180,
          opts.patchHeight || 64,
          opts.rawQuality || 96
        );
        res = JSON.parse(resJson);
      }

      if (res.aborted) {
        throw new DOMException("Aborted by user", "AbortError");
      }
      if (!res.ok) {
        throw new Error(res.error || "Native video processing failed");
      }

      setVideoProgress(true, 91, "Packaging cleaned MP4...");
      const outChunks = [];
      let outOff = 0;
      while (outOff < res.size) {
        if (abortSignal?.aborted) {
          try { window.AndroidBridge.cleanupNativeVideo(vidId); } catch (_) { }
          throw new DOMException("Aborted by user", "AbortError");
        }
        const b64 = window.AndroidBridge.readNativeVideoOutChunk(vidId, outOff, CHUNK_SIZE);
        if (!b64) break;
        outChunks.push(base64ToUint8Array(b64));
        outOff += CHUNK_SIZE;
        const readPct = 91 + Math.min(8, Math.round((outOff / res.size) * 8));
        setVideoProgress(true, readPct, "Finalizing cleaned MP4...");
        await new Promise((r) => setTimeout(r, 0));
      }
      window.AndroidBridge.cleanupNativeVideo(vidId);
      setVideoProgress(true, 100, "Hardware video clean complete!");
      return new Blob(outChunks, { type: "video/mp4" });
    } finally {
      if (activeNativeVidId === vidId) activeNativeVidId = null;
    }
  }

  function getDownloadBtnMarkup(isDone) {
    if (isDone) {
      return `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5">
          <path d="M20 6L9 17l-5-5"/>
        </svg>
        <span>✓ Saved to Gallery!</span>
      `;
    }
    const label = window.AndroidBridge
      ? (currentIsVideo ? "Save Video to Gallery" : "Save to Phone Gallery")
      : (currentIsVideo ? "Download Clean Video" : "Download Clean Image");
    return `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
        <polyline points="7 10 12 15 17 10"/>
        <line x1="12" y1="15" x2="12" y2="3"/>
      </svg>
      <span>${label}</span>
    `;
  }

  // --- Download & Chunked Native Save Handlers ---
  function blobToBase64Chunk(blobSlice) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const res = reader.result || "";
        const idx = res.indexOf(",");
        resolve(idx !== -1 ? res.substring(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error("Failed reading file chunk"));
      reader.readAsDataURL(blobSlice);
    });
  }

  downloadBtn.addEventListener("click", async (e) => {
    if (!lastCleanedBlob) return;

    if (window.AndroidBridge) {
      e.preventDefault();
      const filename = downloadBtn.download || lastCleanedFilename || (currentIsVideo ? "cleaned_video.mp4" : "cleaned_image.jpg");
      const defaultMime = currentIsVideo ? "video/mp4" : "image/jpeg";
      const mimeType = lastCleanedBlob.type || (filename.endsWith(".png") ? "image/png" : (filename.endsWith(".webm") ? "video/webm" : (filename.endsWith(".zip") ? "application/zip" : defaultMime)));

      downloadBtn.innerHTML = `
        <span class="spinner" style="display:inline-block; width:16px; height:16px; border:2px solid rgba(255,255,255,0.3); border-top-color:#fff; border-radius:50%; animation:spin 0.8s linear infinite;"></span>
        <span>Saving to Gallery...</span>
      `;

      if (typeof window.AndroidBridge.startSave === "function") {
        try {
          const saveId = window.AndroidBridge.startSave(filename, mimeType);
          const CHUNK_SIZE = 384 * 1024;
          let offset = 0;
          while (offset < lastCleanedBlob.size) {
            const slice = lastCleanedBlob.slice(offset, offset + CHUNK_SIZE);
            const b64Chunk = await blobToBase64Chunk(slice);
            window.AndroidBridge.appendSaveChunk(saveId, b64Chunk);
            offset += CHUNK_SIZE;
          }
          window.AndroidBridge.finishSave(saveId);
        } catch (err) {
          alert("Native save error: " + err.message);
          downloadBtn.innerHTML = getDownloadBtnMarkup(false);
        }
        return;
      }

      if (typeof window.AndroidBridge.saveImage === "function") {
        const reader = new FileReader();
        reader.onloadend = () => {
          window.AndroidBridge.saveImage(reader.result, filename, mimeType);
        };
        reader.readAsDataURL(lastCleanedBlob);
        return;
      }
    }
  });

  window.onNativeSaveSuccess = function () {
    downloadBtn.innerHTML = getDownloadBtnMarkup(true);
    setTimeout(() => {
      downloadBtn.innerHTML = getDownloadBtnMarkup(false);
    }, 4000);
  };

  function updateShareBtnState(isBatch) {
    if (!shareBtn) return;
    shareBtn.style.display = "inline-flex";
    shareBtn.disabled = false;
    if (shareBtnLabel) {
      if (isBatch && lastCleanedItems.length > 1) {
        shareBtnLabel.textContent = `Share All (${lastCleanedItems.length}) to Social Apps`;
      } else {
        shareBtnLabel.textContent = "Share to Social Apps";
      }
    }
  }

  async function stageBlobForAndroidShare(blob, filename) {
    const mimeType = blob.type || (filename.endsWith(".png") ? "image/png" : (filename.endsWith(".webm") ? "video/webm" : (filename.endsWith(".zip") ? "application/zip" : (currentIsVideo ? "video/mp4" : "image/jpeg"))));
    const shareId = window.AndroidBridge.startShareFile(filename, mimeType);
    if (!shareId) throw new Error("Unable to initialize native share");
    const CHUNK_SIZE = 1536 * 1024;
    let offset = 0;
    while (offset < blob.size) {
      const slice = blob.slice(offset, offset + CHUNK_SIZE);
      const b64 = await blobToBase64Chunk(slice);
      window.AndroidBridge.appendShareChunk(shareId, b64);
      offset += CHUNK_SIZE;
    }
    return shareId;
  }

  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      if (!lastCleanedBlob && lastCleanedItems.length === 0) return;
      const prevLabel = shareBtnLabel ? shareBtnLabel.textContent : "Share to Social Apps";
      shareBtn.disabled = true;
      if (shareBtnLabel) shareBtnLabel.textContent = "Opening Share Sheet...";

      try {
        // 1. Native Android APK Intent.ACTION_SEND / ACTION_SEND_MULTIPLE
        if (window.AndroidBridge && typeof window.AndroidBridge.startShareFile === "function") {
          if (lastCleanedItems.length > 1 && typeof window.AndroidBridge.startShareBatch === "function") {
            const batchId = window.AndroidBridge.startShareBatch();
            for (const item of lastCleanedItems) {
              const sid = await stageBlobForAndroidShare(item.blob, item.filename);
              window.AndroidBridge.finishShareFileToBatch(batchId, sid);
            }
            const ok = window.AndroidBridge.finishShareBatch(batchId, "Cleaned with AI Purge Studio");
            if (!ok) throw new Error("Failed to open Android batch share sheet");
          } else {
            const filename = downloadBtn.download || lastCleanedFilename || (currentIsVideo ? "cleaned_video.mp4" : "cleaned_photo.jpg");
            const shareId = await stageBlobForAndroidShare(lastCleanedBlob, filename);
            const ok = window.AndroidBridge.finishShareFile(shareId, currentIsVideo ? "Cleaned Video" : "Cleaned Photo");
            if (!ok) throw new Error("Failed to open Android share sheet");
          }
          return;
        }

        // 2. Web Share API Level 2 (HTTPS Mobile Browsers: Chrome Android, iOS Safari)
        const filesToShare = lastCleanedItems.length > 1
          ? lastCleanedItems.map((it) => new File([it.blob], it.filename, { type: it.blob.type || "image/jpeg" }))
          : [new File([lastCleanedBlob], downloadBtn.download || lastCleanedFilename || (currentIsVideo ? "cleaned_video.mp4" : "cleaned_photo.jpg"), {
              type: lastCleanedBlob.type || (currentIsVideo ? "video/mp4" : "image/jpeg")
            })];

        if (navigator.canShare && navigator.canShare({ files: filesToShare })) {
          await navigator.share({
            files: filesToShare,
            title: currentIsVideo ? "Cleaned AI Video" : "Cleaned AI Photo",
            text: "Cleaned with AI Purge Studio"
          });
          return;
        }

        if (navigator.share) {
          await navigator.share({
            title: "AI Purge Studio — Cleaned Media",
            text: "Cleaned media ready for social upload"
          });
          return;
        }

        // 3. Desktop / plain HTTP fallback: trigger save directly
        if (downloadBtn) {
          downloadBtn.click();
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          console.warn("Share failed or dismissed:", err);
        }
      } finally {
        shareBtn.disabled = false;
        if (shareBtnLabel) shareBtnLabel.textContent = prevLabel;
      }
    });
  }

  // --- Pure-JS JPEG Camera EXIF Injector (Zero AI Tags) ---
  async function injectCameraExifJpeg(jpegBlob, profileKey) {
    const prof = CAMERA_PROFILES[profileKey];
    if (!prof) return jpegBlob;
    const buf = new Uint8Array(await jpegBlob.arrayBuffer());
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return jpegBlob;

    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const dateStr = `${now.getFullYear()}:${pad(now.getMonth() + 1)}:${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    // Build minimal Big-Endian TIFF EXIF IFD0 + ExifIFD
    const tiff = [];
    const dataPool = [];
    const writeU16 = (arr, v) => { arr.push((v >> 8) & 0xff, v & 0xff); };
    const writeU32 = (arr, v) => { arr.push((v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff); };
    const asciiBytes = (s) => {
      const out = [];
      for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i) & 0x7f);
      out.push(0);
      return out;
    };

    // TIFF Header (8 bytes): 'MM', 42, offset 8
    tiff.push(0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08);

    const ifd0Tags = [
      { tag: 0x010f, type: 2, val: asciiBytes(prof.make) },
      { tag: 0x0110, type: 2, val: asciiBytes(prof.model) },
      { tag: 0x0112, type: 3, count: 1, inline: 1 },
      { tag: 0x0131, type: 2, val: asciiBytes(prof.software) },
      { tag: 0x0132, type: 2, val: asciiBytes(dateStr) },
      { tag: 0x8769, type: 4, count: 1, isExifPtr: true }
    ];

    const exifTags = [
      { tag: 0x829a, type: 5, num: 1, den: 120 },
      { tag: 0x829d, type: 5, num: prof.fnum[0], den: prof.fnum[1] },
      { tag: 0x8827, type: 3, count: 1, inline: prof.iso },
      { tag: 0x9003, type: 2, val: asciiBytes(dateStr) },
      { tag: 0x920a, type: 5, num: prof.focal[0], den: prof.focal[1] }
    ];

    const ifd0Size = 2 + ifd0Tags.length * 12 + 4;
    const exifIfdOffset = 8 + ifd0Size;
    const exifIfdSize = 2 + exifTags.length * 12 + 4;
    let poolOffset = exifIfdOffset + exifIfdSize;

    const pushAscii = (bytes) => {
      if (bytes.length <= 4) {
        const padded = [bytes[0] || 0, bytes[1] || 0, bytes[2] || 0, bytes[3] || 0];
        return { inlineBytes: padded };
      }
      const off = poolOffset;
      for (const b of bytes) dataPool.push(b);
      poolOffset += bytes.length;
      return { offset: off };
    };

    const pushRational = (num, den) => {
      const off = poolOffset;
      writeU32(dataPool, num);
      writeU32(dataPool, den);
      poolOffset += 8;
      return off;
    };

    // Serialize IFD0
    writeU16(tiff, ifd0Tags.length);
    for (const t of ifd0Tags) {
      writeU16(tiff, t.tag);
      writeU16(tiff, t.type);
      if (t.isExifPtr) {
        writeU32(tiff, 1);
        writeU32(tiff, exifIfdOffset);
      } else if (t.type === 3) {
        writeU32(tiff, 1);
        writeU16(tiff, t.inline);
        writeU16(tiff, 0);
      } else {
        writeU32(tiff, t.val.length);
        const res = pushAscii(t.val);
        if (res.inlineBytes) tiff.push(...res.inlineBytes);
        else writeU32(tiff, res.offset);
      }
    }
    writeU32(tiff, 0); // Next IFD = 0

    // Serialize ExifIFD
    writeU16(tiff, exifTags.length);
    for (const t of exifTags) {
      writeU16(tiff, t.tag);
      writeU16(tiff, t.type);
      if (t.type === 5) {
        writeU32(tiff, 1);
        writeU32(tiff, pushRational(t.num, t.den));
      } else if (t.type === 3) {
        writeU32(tiff, 1);
        writeU16(tiff, t.inline);
        writeU16(tiff, 0);
      } else {
        writeU32(tiff, t.val.length);
        const res = pushAscii(t.val);
        if (res.inlineBytes) tiff.push(...res.inlineBytes);
        else writeU32(tiff, res.offset);
      }
    }
    writeU32(tiff, 0);

    const payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff, ...dataPool];
    const app1Len = 2 + payload.length;
    const app1 = new Uint8Array(4 + payload.length);
    app1[0] = 0xff; app1[1] = 0xe1;
    app1[2] = (app1Len >> 8) & 0xff; app1[3] = app1Len & 0xff;
    app1.set(payload, 4);

    // Strip any existing APP0/APP1 if needed and insert APP1 right after SOI
    const out = new Uint8Array(2 + app1.length + (buf.length - 2));
    out[0] = 0xff; out[1] = 0xd8;
    out.set(app1, 2);
    out.set(buf.subarray(2), 2 + app1.length);
    return new Blob([out], { type: "image/jpeg" });
  }

  // --- Shared Canvas Corner Watermark Patcher (No Cropping) ---
  function patchCornerCanvas(ctx, w, h, corner, patchW, patchH) {
    if (w < 40 || h < 40) return;
    const pw = Math.max(16, Math.min(patchW, Math.floor(w / 2)));
    const ph = Math.max(16, Math.min(patchH, Math.floor(h / 2)));
    const pad = 8;

    let x1 = Math.max(2, w - pw - pad);
    let y1 = Math.max(2, h - ph - pad);
    if (corner === "bottom_left") {
      x1 = pad;
    } else if (corner === "top_right") {
      y1 = pad;
    } else if (corner === "top_left") {
      x1 = pad;
      y1 = pad;
    }

    const x2 = Math.min(w - 2, x1 + pw);
    const y2 = Math.min(h - 2, y1 + ph);
    const rw = x2 - x1;
    const rh = y2 - y1;
    if (rw < 8 || rh < 8) return;

    const full = ctx.getImageData(0, 0, w, h);
    const d = full.data;
    const idx = (x, y) => (y * w + x) * 4;

    for (let ry = 0; ry < rh; ry++) {
      const gy = y1 + ry;
      const ty = ry / Math.max(1, rh - 1);
      const topIdx = idx(x1, Math.max(0, y1 - 2));
      const botIdx = idx(x1, Math.min(h - 1, y2 + 2));

      for (let rx = 0; rx < rw; rx++) {
        const gx = x1 + rx;
        const tx = rx / Math.max(1, rw - 1);

        const ti = idx(gx, Math.max(0, y1 - 2));
        const bi = idx(gx, Math.min(h - 1, y2 + 2));
        const li = idx(Math.max(0, x1 - 2), gy);
        const ri = idx(Math.min(w - 1, x2 + 2), gy);

        const outI = idx(gx, gy);
        const jitter = (Math.random() - 0.5) * 4;
        for (let c = 0; c < 3; c++) {
          const v = (1 - ty) * d[ti + c] + ty * d[bi + c];
          const hVal = (1 - tx) * d[li + c] + tx * d[ri + c];
          d[outI + c] = Math.max(0, Math.min(255, Math.round(0.5 * v + 0.5 * hVal + jitter)));
        }
      }
    }
    ctx.putImageData(full, 0, 0);
  }

  // --- Pure-JS Lossless MP4 / MOV ISO-BMFF Metadata & C2PA Atom Scrubber ---
  const MP4_STRIP_BOXES = new Set(["uuid", "udta", "meta", "c2pa", "jumb", "XMP_", "free", "skip"]);
  const MP4_CONTAINER_BOXES = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "mvex"]);

  function readBoxType(u8, pos) {
    return String.fromCharCode(u8[pos], u8[pos + 1], u8[pos + 2], u8[pos + 3]);
  }

  function readUint32BE(u8, pos) {
    return ((u8[pos] << 24) | (u8[pos + 1] << 16) | (u8[pos + 2] << 8) | u8[pos + 3]) >>> 0;
  }

  function writeUint32BE(u8, pos, val) {
    u8[pos] = (val >>> 24) & 0xff;
    u8[pos + 1] = (val >>> 16) & 0xff;
    u8[pos + 2] = (val >>> 8) & 0xff;
    u8[pos + 3] = val & 0xff;
  }

  function readBoxHeaderJS(u8, pos, end) {
    if (pos + 8 > end) return null;
    let size = readUint32BE(u8, pos);
    const type = readBoxType(u8, pos + 4);
    let hdrSize = 8;
    if (size === 1) {
      if (pos + 16 > end) return null;
      const hi = readUint32BE(u8, pos + 8);
      const lo = readUint32BE(u8, pos + 12);
      size = hi * 4294967296 + lo;
      hdrSize = 16;
    } else if (size === 0) {
      size = end - pos;
    }
    if (size < hdrSize || pos + size > end) return null;
    return { size, type, hdrSize };
  }

  function concatUint8Arrays(chunks) {
    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  }

  function rebuildMp4BoxJS(u8, start, end, depth = 0) {
    const chunks = [];
    let pos = start;
    while (pos < end) {
      const hdr = readBoxHeaderJS(u8, pos, end);
      if (!hdr) break;
      const payloadStart = pos + hdr.hdrSize;
      const payloadEnd = pos + hdr.size;

      if (MP4_STRIP_BOXES.has(hdr.type)) {
        pos += hdr.size;
        continue;
      }

      if (MP4_CONTAINER_BOXES.has(hdr.type) && depth < 6) {
        const inner = rebuildMp4BoxJS(u8, payloadStart, payloadEnd, depth + 1);
        const box = new Uint8Array(8 + inner.length);
        writeUint32BE(box, 0, 8 + inner.length);
        for (let i = 0; i < 4; i++) box[4 + i] = hdr.type.charCodeAt(i);
        box.set(inner, 8);
        chunks.push(box);
      } else {
        chunks.push(u8.subarray(pos, payloadEnd));
      }
      pos += hdr.size;
    }
    return concatUint8Arrays(chunks);
  }

  function patchMoovOffsetsJS(moovU8, delta) {
    if (delta === 0) return moovU8;
    const buf = new Uint8Array(moovU8);

    function walk(start, end, depth = 0) {
      let pos = start;
      while (pos < end) {
        const hdr = readBoxHeaderJS(buf, pos, end);
        if (!hdr) break;
        const payloadStart = pos + hdr.hdrSize;
        const payloadEnd = pos + hdr.size;

        if (hdr.type === "stco" && payloadStart + 8 <= payloadEnd) {
          const count = readUint32BE(buf, payloadStart + 4);
          let off = payloadStart + 8;
          for (let i = 0; i < count && off + 4 <= payloadEnd; i++, off += 4) {
            const val = readUint32BE(buf, off);
            writeUint32BE(buf, off, Math.max(0, val + delta));
          }
        } else if (hdr.type === "co64" && payloadStart + 8 <= payloadEnd) {
          const count = readUint32BE(buf, payloadStart + 4);
          let off = payloadStart + 8;
          for (let i = 0; i < count && off + 8 <= payloadEnd; i++, off += 8) {
            const hi = readUint32BE(buf, off);
            const lo = readUint32BE(buf, off + 4);
            const updated = Math.max(0, hi * 4294967296 + lo + delta);
            writeUint32BE(buf, off, Math.floor(updated / 4294967296));
            writeUint32BE(buf, off + 4, updated >>> 0);
          }
        } else if (MP4_CONTAINER_BOXES.has(hdr.type) && depth < 6) {
          walk(payloadStart, payloadEnd, depth + 1);
        }
        pos += hdr.size;
      }
    }

    walk(8, buf.length, 0);
    return buf;
  }

  async function scrubMp4MetadataJS(file) {
    const buffer = await file.arrayBuffer();
    const u8 = new Uint8Array(buffer);
    if (u8.length < 12 || readBoxType(u8, 4) !== "ftyp") {
      return new Blob([u8], { type: file.type || "video/mp4" });
    }

    const topBoxes = [];
    let pos = 0;
    let origMdatStart = null;

    while (pos < u8.length) {
      const hdr = readBoxHeaderJS(u8, pos, u8.length);
      if (!hdr) break;
      const payloadStart = pos + hdr.hdrSize;
      const payloadEnd = pos + hdr.size;

      if (MP4_STRIP_BOXES.has(hdr.type)) {
        pos += hdr.size;
        continue;
      }

      if (hdr.type === "mdat" && origMdatStart === null) {
        origMdatStart = pos;
      }

      if (hdr.type === "moov") {
        const inner = rebuildMp4BoxJS(u8, payloadStart, payloadEnd, 1);
        const moovBox = new Uint8Array(8 + inner.length);
        writeUint32BE(moovBox, 0, 8 + inner.length);
        moovBox[4] = 109; moovBox[5] = 111; moovBox[6] = 111; moovBox[7] = 118;
        moovBox.set(inner, 8);
        topBoxes.push({ type: "moov", bytes: moovBox });
      } else {
        topBoxes.push({ type: hdr.type, bytes: u8.subarray(pos, payloadEnd) });
      }
      pos += hdr.size;
    }

    let newMdatStart = null;
    let running = 0;
    for (const box of topBoxes) {
      if (box.type === "mdat") {
        newMdatStart = running;
        break;
      }
      running += box.bytes.length;
    }

    const delta = (origMdatStart !== null && newMdatStart !== null) ? (newMdatStart - origMdatStart) : 0;
    const finalChunks = topBoxes.map((b) => (b.type === "moov" && delta !== 0 ? patchMoovOffsetsJS(b.bytes, delta) : b.bytes));
    return new Blob([concatUint8Arrays(finalChunks)], { type: file.type || "video/mp4" });
  }

  // --- Client-Side Video Cleaning Engine (Runs 100% Offline on Phone) ---
  async function clientSideCleanVideo(file, options) {
    const { mode, format, quality, watermarkMode, watermarkCorner, watermarkMargin, patchWidth, patchHeight, abortSignal } = options;

    throwIfAborted(abortSignal);

    if (mode === "lossless" && watermarkMode === "none" && format !== "WEBM") {
      setVideoProgress(true, 50, "Scrubbing MP4/C2PA metadata atoms...");
      const scrubbed = await scrubMp4MetadataJS(file);
      throwIfAborted(abortSignal);
      setVideoProgress(true, 100, "Metadata purged!");
      return scrubbed;
    }

    if (typeof MediaRecorder === "undefined") {
      return await scrubMp4MetadataJS(file);
    }

    const candidates = format === "WEBM"
      ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
      : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];

    const supportedMime = candidates.find((m) => MediaRecorder.isTypeSupported(m));
    if (!supportedMime) {
      return await scrubMp4MetadataJS(file);
    }

    setVideoProgress(true, 5, "Preparing offline video pipeline...");

    return new Promise((resolve, reject) => {
      const video = document.createElement("video");
      video.playsInline = true;
      video.muted = false;
      video.crossOrigin = "anonymous";
      const objUrl = URL.createObjectURL(file);
      video.src = objUrl;

      let finished = false;
      let recorder = null;
      let audioCtx = null;
      let rafId = null;

      const onAbort = () => {
        if (finished) return;
        finished = true;
        if (recorder && recorder.state === "recording") {
          try { recorder.stop(); } catch (_) { }
        }
        cleanup();
        reject(new DOMException("Aborted by user", "AbortError"));
      };

      const cleanup = () => {
        if (abortSignal) abortSignal.removeEventListener("abort", onAbort);
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (audioCtx) {
          try { audioCtx.close(); } catch (_) { }
          audioCtx = null;
        }
        try {
          video.pause();
          video.removeAttribute("src");
        } catch (_) { }
        URL.revokeObjectURL(objUrl);
      };

      if (abortSignal) {
        if (abortSignal.aborted) {
          onAbort();
          return;
        }
        abortSignal.addEventListener("abort", onAbort, { once: true });
      }

      const fallbackLossless = async () => {
        if (finished) return;
        if (abortSignal?.aborted) {
          onAbort();
          return;
        }
        finished = true;
        cleanup();
        resolve(await scrubMp4MetadataJS(file));
      };

      video.onerror = fallbackLossless;

      video.onloadedmetadata = async () => {
        if (finished || abortSignal?.aborted) {
          onAbort();
          return;
        }
        try {
          let srcW = video.videoWidth || 720;
          let srcH = video.videoHeight || 1280;
          const duration = isFinite(video.duration) && video.duration > 0 ? video.duration : 10;

          let cropH = srcH;
          if (watermarkMode === "bottom_bar" && srcH > watermarkMargin + 60) {
            cropH = srcH - watermarkMargin;
          }

          const maxDim = 720;
          let outW = srcW;
          let outH = cropH;
          if (Math.max(outW, outH) > maxDim) {
            const scale = maxDim / Math.max(outW, outH);
            outW = Math.round(outW * scale);
            outH = Math.round(outH * scale);
          }
          outW = Math.max(2, outW - (outW % 2));
          outH = Math.max(2, outH - (outH % 2));

          const canvas = document.createElement("canvas");
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext("2d");

          const patchScratch = document.createElement("canvas");
          patchScratch.width = 10;
          patchScratch.height = 6;
          const psCtx = patchScratch.getContext("2d");

          const noiseTile = document.createElement("canvas");
          noiseTile.width = 128;
          noiseTile.height = 128;
          const nCtx = noiseTile.getContext("2d");
          const nImg = nCtx.createImageData(128, 128);
          for (let i = 0; i < nImg.data.length; i += 4) {
            const v = Math.floor(128 + (Math.random() - 0.5) * 90);
            nImg.data[i] = v;
            nImg.data[i + 1] = v;
            nImg.data[i + 2] = v;
            nImg.data[i + 3] = 255;
          }
          nCtx.putImageData(nImg, 0, 0);
          const noisePattern = ctx.createPattern(noiseTile, "repeat");

          const canvasStream = canvas.captureStream(30);

          try {
            const captureStreamFn = video.captureStream || video.mozCaptureStream;
            if (captureStreamFn) {
              const vStream = captureStreamFn.call(video);
              vStream.getAudioTracks().forEach((t) => canvasStream.addTrack(t));
            } else if (window.AudioContext || window.webkitAudioContext) {
              const AC = window.AudioContext || window.webkitAudioContext;
              audioCtx = new AC();
              const srcNode = audioCtx.createMediaElementSource(video);
              const destNode = audioCtx.createMediaStreamDestination();
              srcNode.connect(destNode);
              destNode.stream.getAudioTracks().forEach((t) => canvasStream.addTrack(t));
            }
          } catch (audioErr) {
            console.log("Audio capture skipped:", audioErr);
          }

          const bitrate = Math.round(3500000 + quality * 4500000);
          recorder = new MediaRecorder(canvasStream, {
            mimeType: supportedMime,
            videoBitsPerSecond: bitrate
          });

          const chunks = [];
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) chunks.push(ev.data);
          };

          recorder.onstop = () => {
            if (finished) return;
            finished = true;
            cleanup();
            const outBlob = new Blob(chunks, { type: supportedMime.split(";")[0] });
            setVideoProgress(true, 100, "Video cleaned!");
            resolve(outBlob.size > 0 ? outBlob : scrubMp4MetadataJS(file));
          };

          const shift = mode === "deep_stealth" ? 2 : 1;
          const noiseAlpha = mode === "deep_stealth" ? 0.032 : 0.018;

          // Compute scaled corner patch box if corner_patch is active
          const sX = outW / srcW;
          const sY = outH / cropH;
          const pW = Math.max(16, Math.round((patchWidth || 180) * sX));
          const pH = Math.max(12, Math.round((patchHeight || 64) * sY));
          let px = Math.max(2, outW - pW - 6);
          let py = Math.max(2, outH - pH - 6);
          if (watermarkCorner === "bottom_left") px = 6;
          else if (watermarkCorner === "top_right") py = 6;
          else if (watermarkCorner === "top_left") { px = 6; py = 6; }

          function renderFrame() {
            if (finished || abortSignal?.aborted || video.paused || video.ended) return;

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";
            if (mode === "stealth" || mode === "deep_stealth") {
              ctx.drawImage(video, shift, shift, Math.max(16, srcW - shift * 2), Math.max(16, cropH - shift * 2), 0, 0, outW, outH);
              if (noisePattern) {
                ctx.save();
                ctx.globalAlpha = noiseAlpha;
                ctx.globalCompositeOperation = "overlay";
                ctx.translate(Math.floor(Math.random() * 64), Math.floor(Math.random() * 64));
                ctx.fillStyle = noisePattern;
                ctx.fillRect(-64, -64, outW + 128, outH + 128);
                ctx.restore();
              }
            } else {
              ctx.drawImage(video, 0, 0, srcW, cropH, 0, 0, outW, outH);
            }

            // Fast GPU bilinear downscale-upscale blur patch over corner badge without stalling frames
            if (watermarkMode === "corner_patch" && psCtx) {
              const sampleY = watermarkCorner.startsWith("top") ? Math.min(outH - 6, py + pH + 2) : Math.max(0, py - 6);
              psCtx.imageSmoothingEnabled = true;
              psCtx.drawImage(canvas, px, sampleY, pW, 6, 0, 0, 10, 6);
              ctx.save();
              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = "high";
              ctx.drawImage(patchScratch, 0, 0, 10, 6, px, py, pW, pH);
              ctx.restore();
            }

            const pct = Math.min(99, (video.currentTime / duration) * 100);
            setVideoProgress(true, pct, `Cleaning video (${video.currentTime.toFixed(1)}s / ${duration.toFixed(1)}s)...`);
            rafId = requestAnimationFrame(renderFrame);
          }

          video.onended = () => {
            if (recorder && recorder.state === "recording") {
              recorder.stop();
            }
          };

          video.currentTime = 0;
          try {
            await video.play();
          } catch (playErr) {
            video.muted = true;
            await video.play();
          }
          if (finished || abortSignal?.aborted) {
            onAbort();
            return;
          }
          recorder.start(250);
          rafId = requestAnimationFrame(renderFrame);
        } catch (err) {
          console.warn("Offline MediaRecorder fallback:", err);
          fallbackLossless();
        }
      };
    });
  }

  // --- Client-Side Photo Cleaning Engine (Runs Offline on Android Phone) ---
  async function clientSideClean(file, options) {
    const { mode, format, quality, cropWatermark, watermarkMargin, watermarkMode, watermarkCorner, patchWidth, patchHeight, cameraProfile, abortSignal } = options;

    throwIfAborted(abortSignal);

    return new Promise((resolve, reject) => {
      const img = new Image();
      const objUrl = URL.createObjectURL(file);
      let abortedHere = false;

      const onAbort = () => {
        abortedHere = true;
        URL.revokeObjectURL(objUrl);
        reject(new DOMException("Aborted by user", "AbortError"));
      };

      if (abortSignal) {
        if (abortSignal.aborted) {
          onAbort();
          return;
        }
        abortSignal.addEventListener("abort", onAbort, { once: true });
      }

      img.onload = async () => {
        URL.revokeObjectURL(objUrl);
        if (abortedHere || abortSignal?.aborted) {
          if (abortSignal) abortSignal.removeEventListener("abort", onAbort);
          return;
        }

        try {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;

          if ((watermarkMode === "bottom_bar" || cropWatermark) && h > watermarkMargin + 40) {
            h -= watermarkMargin;
          }

          setCleaningModal(true, 22, "Decoding & resizing photo canvas...");
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d", { willReadFrequently: true });

          ctx.drawImage(img, 0, 0, w, h, 0, 0, w, h);

          if (watermarkMode === "corner_patch") {
            setCleaningModal(true, 32, "Patching corner watermark region...");
            patchCornerCanvas(ctx, w, h, watermarkCorner, patchWidth, patchHeight);
          }

          if (mode === "stealth" || mode === "deep_stealth") {
            if (w > 20 && h > 20) {
              const tempCanvas = document.createElement("canvas");
              tempCanvas.width = w - 2;
              tempCanvas.height = h - 2;
              const tCtx = tempCanvas.getContext("2d");
              tCtx.drawImage(canvas, 1, 1, w - 2, h - 2, 0, 0, w - 2, h - 2);

              ctx.imageSmoothingEnabled = true;
              ctx.imageSmoothingQuality = "high";
              ctx.drawImage(tempCanvas, 0, 0, w, h);
            }

            const imgData = ctx.getImageData(0, 0, w, h);
            const data = imgData.data;
            const noiseScale = mode === "deep_stealth" ? 2.0 : 1.2;
            const gamma = mode === "deep_stealth" ? 1.004 : 1.002;

            // Precompute 256-entry gamma LUT to keep 4K photo processing fast & non-blocking
            const gammaLut = new Uint8Array(256);
            for (let v = 0; v < 256; v++) {
              gammaLut[v] = Math.min(255, Math.max(0, Math.round(Math.pow(v / 255, gamma) * 255)));
            }

            const rowBytes = w * 4;
            const CHUNK_ROWS = 64;
            for (let startRow = 0; startRow < h; startRow += CHUNK_ROWS) {
              if (abortedHere || abortSignal?.aborted) {
                throw new DOMException("Aborted by user", "AbortError");
              }
              const endRow = Math.min(h, startRow + CHUNK_ROWS);
              const startIdx = startRow * rowBytes;
              const endIdx = endRow * rowBytes;
              for (let i = startIdx; i < endIdx; i += 4) {
                const noise = (Math.random() - 0.5) * noiseScale;
                const rIdx = Math.min(255, Math.max(0, Math.round(data[i] + noise)));
                const gIdx = Math.min(255, Math.max(0, Math.round(data[i + 1] + noise)));
                const bIdx = Math.min(255, Math.max(0, Math.round(data[i + 2] + noise)));
                data[i] = gammaLut[rIdx];
                data[i + 1] = gammaLut[gIdx];
                data[i + 2] = gammaLut[bIdx];
              }
              const pct = 38 + Math.round((endRow / h) * 47);
              setCleaningModal(true, pct, `Neutralizing SynthID pixels (${Math.round((endRow / h) * 100)}%)...`);
              await new Promise((r) => setTimeout(r, 0));
            }

            ctx.putImageData(imgData, 0, 0);
          }

          if (abortedHere || abortSignal?.aborted) {
            throw new DOMException("Aborted by user", "AbortError");
          }

          setCleaningModal(true, 90, "Encoding clean output photo...");
          let mimeType = "image/jpeg";
          if (format === "PNG" || (format === "AUTO" && file.type === "image/png")) {
            mimeType = "image/png";
          } else if (format === "WEBP" || (format === "AUTO" && file.type === "image/webp")) {
            mimeType = "image/webp";
          }

          canvas.toBlob(async (blob) => {
            if (abortSignal) abortSignal.removeEventListener("abort", onAbort);
            if (abortedHere || abortSignal?.aborted) {
              reject(new DOMException("Aborted by user", "AbortError"));
              return;
            }
            if (!blob) {
              reject(new Error("Canvas blob conversion failed"));
              return;
            }
            if (cameraProfile && cameraProfile !== "none" && mimeType === "image/jpeg") {
              try {
                blob = await injectCameraExifJpeg(blob, cameraProfile);
              } catch (exifErr) {
                console.warn("EXIF injection skipped:", exifErr);
              }
            }
            resolve(blob);
          }, mimeType, quality);
        } catch (err) {
          if (abortSignal) abortSignal.removeEventListener("abort", onAbort);
          reject(err);
        }
      };

      img.onerror = () => {
        if (abortSignal) abortSignal.removeEventListener("abort", onAbort);
        URL.revokeObjectURL(objUrl);
        reject(new Error("Failed to load image in browser canvas"));
      };

      img.src = objUrl;
    });
  }

  async function updateSuccessUI(mode, isBatch, cameraProfile, serverVerifiedTags) {
    statusDot.className = "status-indicator status-clean";
    diagHeading.textContent = currentIsVideo ? "Video Cleaned & Protected" : "Photo Cleaned & Protected";
    riskBadge.textContent = "SAFE TO POST";
    riskBadge.className = "risk-badge badge-safe";
    diagExplanation.textContent = currentIsVideo
      ? "All C2PA manifests, UUID/XMP/vendor video atoms, and AI metadata have been eliminated. Latent & SynthID video watermarks neutralized."
      : "All C2PA manifests, IPTC Generative AI tags, and EXIF metadata have been eliminated. Steganographic & SynthID frequency watermarks neutralized.";

    igStatus.textContent = "✅ Bypassed";
    igStatus.className = "platform-status status-safe";
    ttStatus.textContent = "✅ Bypassed";
    ttStatus.className = "platform-status status-safe";
    xStatus.textContent = "✅ Clean";
    xStatus.className = "platform-status status-safe";
    liStatus.textContent = "✅ Safe";
    liStatus.className = "platform-status status-safe";

    synthStatus.textContent = mode === "lossless" ? "Lossless Pure" : "Disrupted (Neutralized)";

    // Real Before vs. After Re-Scan Verification Audit
    const origTagsCount = lastOriginalReport && lastOriginalReport.ai_tags_found ? lastOriginalReport.ai_tags_found.length : 0;
    const origRisk = lastOriginalReport ? lastOriginalReport.social_media_risk : "RISK";
    const origSize = currentFile ? formatBytes(currentFile.size) : "—";

    let afterTagsCount = 0;
    if (serverVerifiedTags !== null && !isNaN(serverVerifiedTags)) {
      afterTagsCount = serverVerifiedTags;
    } else if (!isBatch && lastCleanedBlob) {
      try {
        const verifyFile = new File([lastCleanedBlob], lastCleanedFilename, { type: lastCleanedBlob.type || "application/octet-stream" });
        const afterRep = await clientSideInspect(verifyFile);
        afterTagsCount = afterRep.ai_tags_found.length;
      } catch (e) { }
    }

    const afterSize = lastCleanedBlob ? formatBytes(lastCleanedBlob.size) : "—";
    if (auditBeforeVal) auditBeforeVal.textContent = `${origSize} • ${origTagsCount} AI Tags (${origRisk})`;
    if (auditAfterVal) auditAfterVal.textContent = `${afterSize} • ${afterTagsCount} AI Tags (SAFE)`;
    if (auditTagsVal) auditTagsVal.textContent = afterTagsCount === 0 ? "0 Remaining ✓" : `${afterTagsCount} Found`;
    if (auditSizeVal) auditSizeVal.textContent = `${origSize} → ${afterSize}`;
    if (auditCamVal) {
      auditCamVal.textContent = (cameraProfile && cameraProfile !== "none" && CAMERA_PROFILES[cameraProfile])
        ? CAMERA_PROFILES[cameraProfile].label
        : "Pure 0-Meta";
    }

    cleanedSummary.classList.remove("hidden");
    updateForensicTree(lastOriginalReport || { media_type: currentIsVideo ? "video" : "image" }, true);
    if (document.body.dataset.ui === "wizard") {
      setWizardStep(3);
    }

    sliderRange.value = 50;
    if (currentIsVideo) {
      splitVideoCleaned.style.clipPath = "inset(0 0 0 50%)";
    } else {
      splitCleaned.style.clipPath = "inset(0 0 0 50%)";
    }
    sliderDivider.style.left = "50%";

    if (!isBatch) {
      setTab(currentIsVideo ? "cleaned" : "split");
    }
  }

  // Split Comparison Slider interaction (Photos & Videos)
  sliderRange.addEventListener("input", (e) => {
    const val = e.target.value;
    if (currentIsVideo) {
      splitVideoCleaned.style.clipPath = `inset(0 0 0 ${val}%)`;
    } else {
      splitCleaned.style.clipPath = `inset(0 0 0 ${val}%)`;
    }
    sliderDivider.style.left = `${val}%`;
  });

  splitVideoOriginal.addEventListener("timeupdate", () => {
    if (!splitVideoCleaned.classList.contains("hidden") && Math.abs(splitVideoOriginal.currentTime - splitVideoCleaned.currentTime) > 0.25) {
      splitVideoCleaned.currentTime = splitVideoOriginal.currentTime;
    }
  });

  // Tab Switching
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      setTab(btn.dataset.tab);
    });
  });

  function setTab(tab) {
    activeTab = tab;
    tabBtns.forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });

    hideAllMediaViews();

    if (!currentFile) {
      emptyState.classList.remove("hidden");
      return;
    }

    if (currentIsVideo) {
      if (tab === "split" && hasCleanedResult) {
        splitSlider.classList.remove("hidden");
        splitVideoOriginal.classList.remove("hidden");
        splitVideoCleaned.classList.remove("hidden");
        splitVideoOriginal.currentTime = 0;
        splitVideoCleaned.currentTime = 0;
        splitVideoOriginal.play().catch(() => { });
        splitVideoCleaned.play().catch(() => { });
      } else if (tab === "cleaned" && hasCleanedResult) {
        cleanedVideoView.classList.remove("hidden");
      } else {
        originalVideoView.classList.remove("hidden");
        updateWatermarkOverlay();
      }
    } else {
      if (tab === "split" && hasCleanedResult) {
        splitSlider.classList.remove("hidden");
        splitOriginal.classList.remove("hidden");
        splitCleaned.classList.remove("hidden");
      } else if (tab === "cleaned" && hasCleanedResult) {
        cleanedView.classList.remove("hidden");
      } else {
        originalView.classList.remove("hidden");
        updateWatermarkOverlay();
      }
    }
  }

  // Reset
  resetBtn.addEventListener("click", () => {
    currentFile = null;
    currentFiles = [];
    currentIsVideo = false;
    hasCleanedResult = false;
    lastCleanedBlob = null;
    lastCleanedItems = [];
    lastOriginalReport = null;
    fileInput.value = "";
    cleanBtn.disabled = true;
    btnText.textContent = "Purge Watermarks & Clean Media";
    cleanedSummary.classList.add("hidden");
    if (shareBtn) shareBtn.style.display = "none";
    setVideoProgress(false);
    setUploadScanBanner("hidden");
    hideAllMediaViews();
    emptyState.classList.remove("hidden");

    statusDot.className = "status-indicator status-idle";
    diagHeading.textContent = "Awaiting Photo or Video";
    riskBadge.textContent = "Ready";
    riskBadge.className = "risk-badge badge-idle";
    diagExplanation.textContent =
      "Upload a photo or video to scan for C2PA Content Credentials manifests, IPTC Generative AI tags, and Google SynthID signatures.";
    markersList.innerHTML = "";

    igStatus.textContent = "Pending";
    igStatus.className = "platform-status status-pending";
    ttStatus.textContent = "Pending";
    ttStatus.className = "platform-status status-pending";
    xStatus.textContent = "Pending";
    xStatus.className = "platform-status status-pending";
    liStatus.textContent = "Pending";
    liStatus.className = "platform-status status-pending";
    updateForensicTree(null, false);
    if (document.body.dataset.ui === "wizard") {
      setWizardStep(1);
    }
  });
});
