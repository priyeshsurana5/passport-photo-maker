// --- Application Configurations & Constants ---
const DPI_SCALE = 11.811; // 1 mm = 11.811 px at 300 DPI

const PRESETS = {
    in: { name: 'India (Passport)', w_mm: 35, h_mm: 45, w_px: 413, h_px: 531 },
    in_visa: { name: 'India (OCI / Visa)', w_mm: 50.8, h_mm: 50.8, w_px: 600, h_px: 600 },
    '4x6': { name: '4" x 6" Photo', w_mm: 101.6, h_mm: 152.4, w_px: 1200, h_px: 1800 }
};

const PAPERS = {
    '4x6': { name: '4" x 6" Photo Card (10 x 15 cm)', w_mm: 101.6, h_mm: 152.4 },
    single: { name: 'Single Photo (Digital)', w_mm: 0, h_mm: 0 }
};

// --- Application State ---
const state = {
    currentStep: 1,
    originalImage: null,
    imageLoaded: false,
    crop: {
        x: 0,        // offset relative to crop center
        y: 0,
        zoom: 1.0,
        rotate: 0,   // degrees
        flipH: 1,    // 1 or -1
    },
    cropBox: {
        x: 150,
        y: 50,
        w: 300,
        h: 385
    },
    presetKey: 'in',
    targetW_px: 413,
    targetH_px: 531,
    targetW_mm: 35,
    targetH_mm: 45,
    showGuides: true,
    filters: {
        brightness: 0,
        contrast: 0,
        saturation: 0,
        presetFilter: 'normal',
        replaceBg: false,
        bgKeyColor: { r: 240, g: 240, b: 240 },
        bgReplaceColor: '#ffffff',
        bgTolerance: 30,
        bgFeather: 5,
        sampleX: 10,
        sampleY: 10
    },
    sheet: {
        paperSize: '4x6',
        gap: 0, // mm
        showCutMarks: true,
        copies: 8
    }
};

// --- DOM Cache ---
const el = {
    // Top Editor Header
    editorHeader: document.getElementById('editor-header'),
    headerPaperSize: document.getElementById('header-paper-size'),
    btnDone: document.getElementById('btn-done'),
    btnCancelEditor: document.getElementById('btn-cancel-editor'),

    // Sidebar Toolbar Buttons
    toolCrop: document.getElementById('tool-crop'),
    toolBg: document.getElementById('tool-bg'),
    btnTriggerHelp: document.getElementById('btn-trigger-help'),

    // Sidebar Content Panels
    panelCrop: document.getElementById('panel-crop'),
    panelBg: document.getElementById('panel-bg'),

    // Preset selection cards
    presetCards: document.querySelectorAll('.preset-card'),

    // Step 1: Upload Page elements
    dropZone: document.getElementById('drop-zone'),
    fileInput: document.getElementById('file-input'),
    btnOpenWebcam: document.getElementById('btn-open-webcam'),

    // Crop Panel controls
    sliderZoom: document.getElementById('slider-zoom'),
    sliderRotate: document.getElementById('slider-rotate'),
    rotateVal: document.getElementById('rotate-val'),
    btnResetCrop: document.getElementById('btn-reset-crop'),
    btnRotateCCW: document.getElementById('btn-rotate-ccw'),
    btnRotateCW: document.getElementById('btn-rotate-cw'),
    btnFlipH: document.getElementById('btn-flip-h'),
    toggleGuides: document.getElementById('toggle-guides'),

    // Background Changer controls
    toggleReplaceBg: document.getElementById('toggle-replace-bg'),
    bgChangerControls: document.getElementById('bg-changer-controls'),
    colorOptions: document.querySelectorAll('.color-option'),
    bgCustomColor: document.getElementById('bg-custom-color'),
    sliderTolerance: document.getElementById('slider-tolerance'),
    toleranceVal: document.getElementById('tolerance-val'),
    sliderFeather: document.getElementById('slider-feather'),
    featherVal: document.getElementById('feather-val'),
    canvasContainer: document.getElementById('canvas-container'),

    // Filters and Image sliders
    sliderBrightness: document.getElementById('slider-brightness'),
    brightnessVal: document.getElementById('brightness-val'),
    sliderContrast: document.getElementById('slider-contrast'),
    contrastVal: document.getElementById('contrast-val'),
    sliderSaturation: document.getElementById('slider-saturation'),
    saturationVal: document.getElementById('saturation-val'),
    btnResetFilters: document.getElementById('btn-reset-filters'),
    presetButtons: document.querySelectorAll('.btn-preset'),

    // Step 3 (Export Page) Sidebar
    paperSize: document.getElementById('paper-size'),
    sheetSettingsCard: document.getElementById('sheet-settings-card'),
    sliderCopies: document.getElementById('slider-copies'),
    copiesVal: document.getElementById('copies-val'),
    sliderGap: document.getElementById('slider-gap'),
    gapVal: document.getElementById('gap-val'),
    toggleCutMarks: document.getElementById('toggle-cut-marks'),
    btnDownloadPhoto: document.getElementById('btn-download-photo'),
    btnDownloadSheet: document.getElementById('btn-download-sheet'),
    btnPrintSheet: document.getElementById('btn-print-sheet'),
    btnBackTo3: document.getElementById('btn-back-to-3'), // back button in Step 3

    // Views containers
    views: [
        document.getElementById('view-step-1'),
        document.getElementById('view-step-2'),
        document.getElementById('view-step-3')
    ],

    // Modals
    webcamModal: document.getElementById('webcam-modal'),
    webcamStream: document.getElementById('webcam-stream'),
    webcamDeviceSelect: document.getElementById('webcam-device-select'),
    btnTriggerCapture: document.getElementById('btn-trigger-capture'),
    btnCancelCapture: document.getElementById('btn-cancel-capture'),
    btnCloseWebcamModal: document.getElementById('btn-close-webcam-modal'),

    helpModal: document.getElementById('help-modal'),
    btnCloseHelpModal: document.getElementById('btn-close-help-modal'),
    btnCloseHelpBtn: document.getElementById('btn-close-help-btn'),

    // Canvases
    cropCanvas: document.getElementById('crop-canvas'),
    sheetCanvas: document.getElementById('sheet-canvas'),
    sheetDimTag: document.getElementById('sheet-dim-tag'),
    toast: document.getElementById('toast'),
    themeToggles: document.querySelectorAll('#theme-toggle-step-1, #theme-toggle-header'),
    btnQuickBg: document.getElementById('btn-quick-bg')
};

// Canvas 2D contexts
const cropCtx = el.cropCanvas.getContext('2d');
const sheetCtx = el.sheetCanvas.getContext('2d');

// --- Global helper variables ---
let isDragging = false;
let isResizing = false;
let isPanningBox = false;
let activeHandle = null;
let startBoxX = 0;
let startBoxY = 0;
let startDragX = 0;
let startDragY = 0;
let baseCropX = 0;
let baseCropY = 0;
let activeStream = null;
let renderImage = null;
let processedRenderImage = null;
let bgCacheNeedUpdate = true;
let dragMoved = false;

// --- Initialize Application Events ---
function init() {
    // Clipboard Image Paste (CTRL+V)
    window.addEventListener('paste', handleClipboardPaste);

    // Done and Close in Top Header
    el.btnDone.addEventListener('click', () => goToStep(3));
    el.btnCancelEditor.addEventListener('click', resetAll);

    // Sidebar Toolbar Tab Switching
    el.toolCrop.addEventListener('click', () => switchSidebarTab('crop'));
    el.toolBg.addEventListener('click', () => switchSidebarTab('bg'));
    el.btnTriggerHelp.addEventListener('click', () => showModal(el.helpModal));

    // Help Modal close triggers
    el.btnCloseHelpModal.addEventListener('click', () => hideModal(el.helpModal));
    el.btnCloseHelpBtn.addEventListener('click', () => hideModal(el.helpModal));

    // File Drop & Drag
    el.dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        el.dropZone.classList.add('dragging');
    });
    el.dropZone.addEventListener('dragleave', () => el.dropZone.classList.remove('dragging'));
    el.dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        el.dropZone.classList.remove('dragging');
        if (e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    });
    el.dropZone.addEventListener('click', () => el.fileInput.click());
    el.fileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    });

    // Webcam Modal Event binding
    if (el.btnOpenWebcam) {
        el.btnOpenWebcam.addEventListener('click', (e) => {
            e.stopPropagation();
            startWebcam();
        });
    }

    if (el.btnQuickBg) {
        el.btnQuickBg.addEventListener('click', () => switchSidebarTab('bg'));
    }

    el.btnCancelCapture.addEventListener('click', stopWebcam);
    el.btnCloseWebcamModal.addEventListener('click', stopWebcam);
    el.btnTriggerCapture.addEventListener('click', captureWebcam);
    el.webcamDeviceSelect.addEventListener('change', startWebcamStream);

    // Preset selection cards click
    el.presetCards.forEach(card => {
        card.addEventListener('click', () => {
            el.presetCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            setPreset(card.dataset.preset);
            drawCropCanvas();
        });
    });

    // Zoom/Rotation
    el.sliderZoom.addEventListener('input', (e) => {
        state.crop.zoom = parseFloat(e.target.value);
        drawCropCanvas();
    });
    el.sliderRotate.addEventListener('input', (e) => {
        state.crop.rotate = parseInt(e.target.value);
        el.rotateVal.innerText = `${state.crop.rotate}°`;
        drawCropCanvas();
    });
    el.btnResetCrop.addEventListener('click', () => {
        resetCropTransformations();
        drawCropCanvas();
    });
    el.btnRotateCCW.addEventListener('click', () => {
        state.crop.rotate = (state.crop.rotate - 90) % 360;
        el.sliderRotate.value = state.crop.rotate;
        el.rotateVal.innerText = `${state.crop.rotate}°`;
        drawCropCanvas();
    });
    el.btnRotateCW.addEventListener('click', () => {
        state.crop.rotate = (state.crop.rotate + 90) % 360;
        el.sliderRotate.value = state.crop.rotate;
        el.rotateVal.innerText = `${state.crop.rotate}°`;
        drawCropCanvas();
    });
    el.btnFlipH.addEventListener('click', () => {
        state.crop.flipH *= -1;
        drawCropCanvas();
    });
    el.toggleGuides.addEventListener('change', (e) => {
        state.showGuides = e.target.checked;
        drawCropCanvas();
    });



    el.colorOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            el.colorOptions.forEach(o => o.classList.remove('active'));
            opt.classList.add('active');

            if (opt.dataset.color === 'original') {
                state.filters.replaceBg = false;
                el.canvasContainer.classList.remove('sampling');
            } else {
                state.filters.replaceBg = true;
                state.filters.bgReplaceColor = opt.dataset.color;
                el.canvasContainer.classList.add('sampling');
            }

            bgCacheNeedUpdate = true;
            updateBackgroundReplacementCache();
            drawCropCanvas();
        });
    });

    el.bgCustomColor.addEventListener('input', (e) => {
        el.colorOptions.forEach(o => o.classList.remove('active'));
        const customPickerBtn = document.querySelector('.custom-picker-btn');
        if (customPickerBtn) customPickerBtn.classList.add('active');
        state.filters.replaceBg = true;
        state.filters.bgReplaceColor = e.target.value;
        el.canvasContainer.classList.add('sampling');

        bgCacheNeedUpdate = true;
        updateBackgroundReplacementCache();
        drawCropCanvas();
    });

    el.sliderTolerance.addEventListener('input', (e) => {
        state.filters.bgTolerance = parseInt(e.target.value);
        el.toleranceVal.innerText = state.filters.bgTolerance;
        bgCacheNeedUpdate = true;
        updateBackgroundReplacementCache();
        drawCropCanvas();
    });

    el.sliderFeather.addEventListener('input', (e) => {
        state.filters.bgFeather = parseInt(e.target.value);
        el.featherVal.innerText = state.filters.bgFeather;
        bgCacheNeedUpdate = true;
        updateBackgroundReplacementCache();
        drawCropCanvas();
    });

    // Filters and Image sliders
    el.sliderBrightness.addEventListener('input', (e) => {
        state.filters.brightness = parseInt(e.target.value);
        el.brightnessVal.innerText = state.filters.brightness > 0 ? `+${state.filters.brightness}` : state.filters.brightness;
        drawCropCanvas();
    });
    el.sliderContrast.addEventListener('input', (e) => {
        state.filters.contrast = parseInt(e.target.value);
        el.contrastVal.innerText = state.filters.contrast > 0 ? `+${state.filters.contrast}` : state.filters.contrast;
        drawCropCanvas();
    });
    el.sliderSaturation.addEventListener('input', (e) => {
        state.filters.saturation = parseInt(e.target.value);
        el.saturationVal.innerText = state.filters.saturation > 0 ? `+${state.filters.saturation}` : state.filters.saturation;
        drawCropCanvas();
    });
    el.btnResetFilters.addEventListener('click', () => {
        resetFilters();
        drawCropCanvas();
    });
    el.presetButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            el.presetButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.filters.presetFilter = btn.dataset.filter;
            drawCropCanvas();
        });
    });

    // Step 3 (Export Page) Sidebar
    if (el.paperSize) {
        el.paperSize.addEventListener('change', (e) => {
            state.sheet.paperSize = e.target.value;
            el.headerPaperSize.value = e.target.value;
            updateSheetLayoutVisibility();
            renderPrintSheet();
        });
    }
    el.headerPaperSize.addEventListener('change', (e) => {
        state.sheet.paperSize = e.target.value;
        if (el.paperSize) {
            el.paperSize.value = e.target.value;
        }
        updateSheetLayoutVisibility();
        if (state.currentStep === 3) {
            renderPrintSheet();
        }
    });

    el.sliderCopies.addEventListener('input', (e) => {
        state.sheet.copies = parseInt(e.target.value);
        el.copiesVal.innerText = state.sheet.copies;
        renderPrintSheet();
    });

    el.sliderGap.addEventListener('input', (e) => {
        state.sheet.gap = parseFloat(e.target.value);
        el.gapVal.innerText = `${state.sheet.gap}mm`;
        renderPrintSheet();
    });
    el.toggleCutMarks.addEventListener('change', (e) => {
        state.sheet.showCutMarks = e.target.checked;
        renderPrintSheet();
    });
    el.btnBackTo3.addEventListener('click', () => goToStep(2));

    // Interactive Dragging on Crop Canvas
    el.cropCanvas.addEventListener('mousedown', startDrag);
    el.cropCanvas.addEventListener('mousemove', drag);
    window.addEventListener('mouseup', endDrag);

    // Touch support for dragging
    el.cropCanvas.addEventListener('touchstart', (e) => {
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent('mousedown', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        el.cropCanvas.dispatchEvent(mouseEvent);
    });
    el.cropCanvas.addEventListener('touchmove', (e) => {
        if (e.touches.length === 1) {
            e.preventDefault(); // Prevent scrolling
            const touch = e.touches[0];
            const mouseEvent = new MouseEvent('mousemove', {
                clientX: touch.clientX,
                clientY: touch.clientY
            });
            el.cropCanvas.dispatchEvent(mouseEvent);
        }
    });
    window.addEventListener('touchend', () => {
        const mouseEvent = new MouseEvent('mouseup', {});
        window.dispatchEvent(mouseEvent);
    });

    // Mouse wheel Zoom on Crop Canvas
    el.cropCanvas.addEventListener('wheel', (e) => {
        if (!state.imageLoaded || state.currentStep !== 2) return;
        e.preventDefault();
        const zoomFactor = 0.05;
        let change = -e.deltaY * zoomFactor * 0.01;
        state.crop.zoom = Math.max(0.1, Math.min(4.0, state.crop.zoom + change));
        el.sliderZoom.value = state.crop.zoom;
        drawCropCanvas();
    }, { passive: false });

    // Download action triggers
    el.btnDownloadPhoto.addEventListener('click', downloadSinglePhoto);
    el.btnDownloadSheet.addEventListener('click', downloadPrintSheet);
    el.btnPrintSheet.addEventListener('click', () => window.print());

    // Load saved theme
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.body.className = `${savedTheme}-theme`;

    // Theme Toggle click events
    el.themeToggles.forEach(toggle => {
        if (toggle) {
            toggle.addEventListener('click', toggleTheme);
        }
    });

    // Show initial preset configuration
    setPreset('in');
}

function toggleTheme() {
    const body = document.body;
    if (body.classList.contains('dark-theme')) {
        body.classList.replace('dark-theme', 'light-theme');
        localStorage.setItem('theme', 'light');
    } else {
        body.classList.replace('light-theme', 'dark-theme');
        localStorage.setItem('theme', 'dark');
    }
}

// --- Navigation Flow (Wizard Steps) ---
function goToStep(stepNum) {
    if (stepNum > 1 && !state.imageLoaded) {
        showToast('Please upload or paste a photo first.');
        return;
    }

    state.currentStep = stepNum;

    // Toggle view elements visibility
    el.views.forEach((view, index) => {
        view.classList.remove('active');
        if (index === stepNum - 1) {
            view.classList.add('active');
        }
    });

    if (stepNum === 1) {
        el.editorHeader.classList.add('hidden');
    } else if (stepNum === 2) {
        el.editorHeader.classList.remove('hidden');
        el.btnDone.classList.remove('hidden');

        // Auto-select crop tool
        switchSidebarTab('crop');
        setupWorkspaceCanvas();
        drawCropCanvas();
    } else if (stepNum === 3) {
        el.editorHeader.classList.add('hidden'); // Step 3 has its own Spacing drawer with Back button

        // Ensure default 4x8 sheet values are synced
        state.sheet.paperSize = el.headerPaperSize.value;
        if (el.paperSize) {
            el.paperSize.value = state.sheet.paperSize;
        }
        updateSheetLayoutVisibility();
        renderPrintSheet();
    }
}

function updateSheetLayoutVisibility() {
    if (state.sheet.paperSize === 'single') {
        el.sheetSettingsCard.classList.add('hidden');
        el.btnDownloadSheet.classList.add('hidden');
        el.btnPrintSheet.classList.add('hidden');

        // Single mode: Download Digital Photo is primary
        el.btnDownloadPhoto.className = 'btn btn-crimson btn-full';
    } else {
        el.sheetSettingsCard.classList.remove('hidden');
        el.btnDownloadSheet.classList.remove('hidden');
        el.btnPrintSheet.classList.remove('hidden');

        // Grid mode: Download Print Sheet is primary, digital is secondary
        el.btnDownloadSheet.className = 'btn btn-crimson btn-full';
        el.btnDownloadPhoto.className = 'btn btn-secondary btn-full';
    }
}

// --- Sidebar Tab Switches ---
function switchSidebarTab(tabName) {
    el.toolCrop.classList.remove('active');
    el.toolBg.classList.remove('active');
    el.panelCrop.classList.remove('active');
    el.panelBg.classList.remove('active');

    if (tabName === 'crop') {
        el.toolCrop.classList.add('active');
        el.panelCrop.classList.add('active');
    } else if (tabName === 'bg') {
        el.toolBg.classList.add('active');
        el.panelBg.classList.add('active');
    }
}

// --- Clipboard direct pasting ---
function handleClipboardPaste(e) {
    const items = (e.clipboardData || e.originalEvent.clipboardData).items;
    for (let item of items) {
        if (item.type.indexOf('image') !== -1) {
            const file = item.getAsFile();
            handleFile(file);
            showToast('Pasted image from clipboard!');
            break;
        }
    }
}

// --- Webcam capture system ---
async function startWebcam() {
    showModal(el.webcamModal);
    el.webcamDeviceSelect.innerHTML = '<option value="">Loading cameras...</option>';

    try {
        activeStream = await navigator.mediaDevices.getUserMedia({ video: true });
        el.webcamStream.srcObject = activeStream;

        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter(d => d.kind === 'videoinput');

        el.webcamDeviceSelect.innerHTML = '';
        if (videoDevices.length === 0) {
            el.webcamDeviceSelect.innerHTML = '<option value="">No cameras detected</option>';
        } else {
            videoDevices.forEach(device => {
                const opt = document.createElement('option');
                opt.value = device.deviceId;
                opt.text = device.label || `Camera ${el.webcamDeviceSelect.length + 1}`;
                el.webcamDeviceSelect.appendChild(opt);
            });
        }
    } catch (err) {
        console.error('Webcam Access Error:', err);
        showToast('Unable to access webcam. Please check permissions.');
        hideModal(el.webcamModal);
    }
}

async function startWebcamStream() {
    if (activeStream) {
        activeStream.getTracks().forEach(t => t.stop());
    }

    const deviceId = el.webcamDeviceSelect.value;
    const constraints = {
        video: deviceId ? { deviceId: { exact: deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } : true
    };

    try {
        activeStream = await navigator.mediaDevices.getUserMedia(constraints);
        el.webcamStream.srcObject = activeStream;
    } catch (err) {
        console.error('Camera source switch error:', err);
        showToast('Error switching camera source.');
    }
}

function stopWebcam() {
    if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
        activeStream = null;
    }
    el.webcamStream.srcObject = null;
    hideModal(el.webcamModal);
}

function captureWebcam() {
    if (!activeStream) return;

    const video = el.webcamStream;
    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = video.videoWidth || 1280;
    captureCanvas.height = video.videoHeight || 720;

    const ctx = captureCanvas.getContext('2d');

    // Mirroring
    ctx.translate(captureCanvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, captureCanvas.width, captureCanvas.height);

    const dataUrl = captureCanvas.toDataURL('image/jpeg', 0.95);
    stopWebcam();
    loadImage(dataUrl);
}

// --- Image Loading & Operations ---
function handleFile(file) {
    if (!file.type.startsWith('image/')) {
        showToast('Please select a valid image file.');
        return;
    }

    if (file.size > 15 * 1024 * 1024) {
        showToast('File size is too large. Max limit is 15MB.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => loadImage(e.target.result);
    reader.readAsDataURL(file);
}

function loadImage(src) {
    showToast('Loading image...');
    const img = new Image();
    img.onload = () => {
        state.originalImage = img;
        state.imageLoaded = true;

        // Cache downscaled render image
        renderImage = createRenderImage(img);

        setupWorkspaceCanvas();
        resetCropTransformations();
        resetFilters();

        // Auto-sample key color from top-left (10, 10)
        const sampleCtx = renderImage.getContext('2d');
        const pixel = sampleCtx.getImageData(10, 10, 1, 1).data;
        state.filters.bgKeyColor = { r: pixel[0], g: pixel[1], b: pixel[2] };
        state.filters.sampleX = 10;
        state.filters.sampleY = 10;

        bgCacheNeedUpdate = true;
        updateBackgroundReplacementCache();
        autoZoomToFit();
        resetCropBox();

        goToStep(2);
        showToast('Image loaded successfully!');
    };
    img.onerror = () => {
        showToast('Failed to load image.');
    };
    img.src = src;
}

function autoZoomToFit() {
    if (!renderImage) return;
    const cropBox = calculateVisualCropBox();
    const scaleW = cropBox.w / renderImage.width;
    const scaleH = cropBox.h / renderImage.height;
    state.crop.zoom = Math.max(scaleW, scaleH);
    el.sliderZoom.value = state.crop.zoom;
}

// --- Setup Workspace Dimensions ---
function setupWorkspaceCanvas() {
    const container = el.canvasContainer;
    el.cropCanvas.width = 600;
    el.cropCanvas.height = 500;
}

// --- Preset Operations ---
function setPreset(key) {
    const preset = PRESETS[key];
    if (!preset) return;

    state.presetKey = key;
    state.targetW_mm = preset.w_mm;
    state.targetH_mm = preset.h_mm;
    state.targetW_px = preset.w_px;
    state.targetH_px = preset.h_px;

    autoZoomToFit();
    resetCropBox();
}

function resetCropBox() {
    const canvas = el.cropCanvas;
    const aspect = state.targetW_mm / state.targetH_mm;

    let h = canvas.height * 0.75;
    let w = h * aspect;

    if (w > canvas.width * 0.75) {
        w = canvas.width * 0.75;
        h = w / aspect;
    }

    state.cropBox = {
        x: (canvas.width - w) / 2,
        y: (canvas.height - h) / 2,
        w: w,
        h: h
    };
}

// --- Drawing logic for Crop Canvas ---
function calculateVisualCropBox() {
    const canvas = el.cropCanvas;
    const maxW = canvas.width - 120;
    const maxH = canvas.height - 100;
    const aspect = state.targetW_mm / state.targetH_mm;

    let cropW = maxW;
    let cropH = maxW / aspect;

    if (cropH > maxH) {
        cropH = maxH;
        cropW = maxH * aspect;
    }

    const cropX = (canvas.width - cropW) / 2;
    const cropY = (canvas.height - cropH) / 2;

    return { x: cropX, y: cropY, w: cropW, h: cropH };
}

function drawCropCanvas() {
    if (!state.originalImage || !renderImage || !processedRenderImage) return;

    const canvas = el.cropCanvas;
    const ctx = cropCtx;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    const box = state.cropBox;
    const boxCenterX = box.x + box.w / 2;

    // 1. Draw Image
    ctx.save();
    ctx.filter = getCSSFilterString();

    ctx.translate(centerX + state.crop.x, centerY + state.crop.y);
    ctx.rotate(state.crop.rotate * Math.PI / 180);
    ctx.scale(state.crop.zoom * state.crop.flipH, state.crop.zoom);

    ctx.drawImage(processedRenderImage, -processedRenderImage.width / 2, -processedRenderImage.height / 2);
    ctx.restore();

    // 2. Draw Translucent Overlay Mask
    ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
    ctx.fillRect(0, 0, canvas.width, box.y);
    ctx.fillRect(0, box.y + box.h, canvas.width, canvas.height - (box.y + box.h));
    ctx.fillRect(0, box.y, box.x, box.h);
    ctx.fillRect(box.x + box.w, box.y, canvas.width - (box.x + box.w), box.h);

    // 3. Draw Crop Outline (thin white line)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x, box.y, box.w, box.h);

    // 4. Draw Guidelines (aligned to the box)
    if (state.showGuides) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);

        // Vertical Center
        ctx.beginPath();
        ctx.moveTo(boxCenterX, box.y);
        ctx.lineTo(boxCenterX, box.y + box.h);
        ctx.stroke();

        // Eyes (~40% from top)
        const eyeY = box.y + box.h * 0.40;
        ctx.beginPath();
        ctx.moveTo(box.x, eyeY);
        ctx.lineTo(box.x + box.w, eyeY);
        ctx.stroke();

        // Chin (~75% from top)
        const chinY = box.y + box.h * 0.75;
        ctx.beginPath();
        ctx.moveTo(box.x, chinY);
        ctx.lineTo(box.x + box.w, chinY);
        ctx.stroke();

        // Oval Guide
        const ovalX = boxCenterX;
        const ovalY = box.y + box.h * 0.47;
        const radiusX = box.w * 0.23;
        const radiusY = box.h * 0.32;

        ctx.beginPath();
        ctx.ellipse(ovalX, ovalY, radiusX, radiusY, 0, 0, 2 * Math.PI);
        ctx.stroke();

        ctx.setLineDash([]); // Reset
    }

    // 5. Draw Interactive Handles (L-shaped corners & straight edge handles)
    ctx.fillStyle = '#ffffff';
    const len = 16;
    const thick = 3;

    // Top-Left L-corner
    ctx.fillRect(box.x - 1, box.y - 1, len, thick);
    ctx.fillRect(box.x - 1, box.y - 1, thick, len);

    // Top-Right L-corner
    ctx.fillRect(box.x + box.w - len + 1, box.y - 1, len, thick);
    ctx.fillRect(box.x + box.w - thick + 1, box.y - 1, thick, len);

    // Bottom-Left L-corner
    ctx.fillRect(box.x - 1, box.y + box.h - thick + 1, len, thick);
    ctx.fillRect(box.x - 1, box.y + box.h - len + 1, thick, len);

    // Bottom-Right L-corner
    ctx.fillRect(box.x + box.w - len + 1, box.y + box.h - thick + 1, len, thick);
    ctx.fillRect(box.x + box.w - thick + 1, box.y + box.h - len + 1, thick, len);

    // Straight mid-edge handles
    const edgeLen = 12;
    ctx.fillRect(box.x + box.w / 2 - edgeLen / 2, box.y - 1, edgeLen, thick); // top edge center
    ctx.fillRect(box.x + box.w / 2 - edgeLen / 2, box.y + box.h - thick + 1, edgeLen, thick); // bottom edge center
    ctx.fillRect(box.x - 1, box.y + box.h / 2 - edgeLen / 2, thick, edgeLen); // left edge center
    ctx.fillRect(box.x + box.w - thick + 1, box.y + box.h / 2 - edgeLen / 2, thick, edgeLen); // right edge center

    // 6. Draw Crop Dimensions Pixel Badge (Floating at bottom inside the box)
    const scaleCanvas = state.crop.zoom * (renderImage.width / state.originalImage.width);
    const cropPixelW = Math.round(box.w / scaleCanvas);
    const cropPixelH = Math.round(box.h / scaleCanvas);
    const badgeText = `${cropPixelW} x ${cropPixelH}`;

    ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const textWidth = ctx.measureText(badgeText).width;
    const badgeW = textWidth + 16;
    const badgeH = 22;
    const badgeX = box.x + box.w / 2 - badgeW / 2;
    const badgeY = box.y + box.h - 12 - badgeH;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 4);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, box.x + box.w / 2, badgeY + badgeH / 2);
}

function getCSSFilterString() {
    let filters = '';
    filters += `brightness(${100 + state.filters.brightness * 2}%) `;
    filters += `contrast(${100 + state.filters.contrast * 2}%) `;
    filters += `saturate(${100 + state.filters.saturation * 2}%) `;

    switch (state.filters.presetFilter) {
        case 'grayscale':
            filters += 'grayscale(100%) ';
            break;
        case 'warm':
            filters += 'sepia(25%) hue-rotate(-10deg) saturate(115%) ';
            break;
        case 'cool':
            filters += 'hue-rotate(8deg) saturate(95%) brightness(102%) ';
            break;
        case 'auto-enhance':
            filters += 'contrast(106%) saturate(106%) brightness(102%) ';
            break;
    }
    return filters.trim();
}

// --- Drag & Click Sampling handlers ---
// --- Drag & Click Sampling handlers ---
function startDrag(e) {
    if (!state.imageLoaded || state.currentStep !== 2) return;

    const rect = el.cropCanvas.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * el.cropCanvas.width;
    const mouseY = ((e.clientY - rect.top) / rect.height) * el.cropCanvas.height;

    const box = state.cropBox;
    const tol = 15;

    isDragging = true;
    startDragX = mouseX;
    startDragY = mouseY;
    dragMoved = false;

    // Check if clicked a handle
    let handle = null;
    if (Math.hypot(mouseX - box.x, mouseY - box.y) < tol) handle = 'tl';
    else if (Math.hypot(mouseX - (box.x + box.w), mouseY - box.y) < tol) handle = 'tr';
    else if (Math.hypot(mouseX - box.x, mouseY - (box.y + box.h)) < tol) handle = 'bl';
    else if (Math.hypot(mouseX - (box.x + box.w), mouseY - (box.y + box.h)) < tol) handle = 'br';
    else if (Math.hypot(mouseX - (box.x + box.w / 2), mouseY - box.y) < tol) handle = 't';
    else if (Math.hypot(mouseX - (box.x + box.w / 2), mouseY - (box.y + box.h)) < tol) handle = 'b';
    else if (Math.hypot(mouseX - box.x, mouseY - (box.y + box.h / 2)) < tol) handle = 'l';
    else if (Math.hypot(mouseX - (box.x + box.w), mouseY - (box.y + box.h / 2)) < tol) handle = 'r';

    if (handle) {
        isResizing = true;
        activeHandle = handle;
    } else if (mouseX >= box.x && mouseX <= box.x + box.w && mouseY >= box.y && mouseY <= box.y + box.h) {
        isPanningBox = true;
        startBoxX = box.x;
        startBoxY = box.y;
    } else {
        // Drag image fallback
        baseCropX = state.crop.x;
        baseCropY = state.crop.y;
    }
}

function drag(e) {
    if (!state.imageLoaded || state.currentStep !== 2) return;

    const rect = el.cropCanvas.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * el.cropCanvas.width;
    const mouseY = ((e.clientY - rect.top) / rect.height) * el.cropCanvas.height;

    if (!isDragging) {
        // Hover cursor updates
        const box = state.cropBox;
        const tol = 15;
        let cursor = 'default';
        if (Math.hypot(mouseX - box.x, mouseY - box.y) < tol) cursor = 'nwse-resize';
        else if (Math.hypot(mouseX - (box.x + box.w), mouseY - box.y) < tol) cursor = 'nesw-resize';
        else if (Math.hypot(mouseX - box.x, mouseY - (box.y + box.h)) < tol) cursor = 'nesw-resize';
        else if (Math.hypot(mouseX - (box.x + box.w), mouseY - (box.y + box.h)) < tol) cursor = 'nwse-resize';
        else if (Math.hypot(mouseX - (box.x + box.w / 2), mouseY - box.y) < tol) cursor = 'ns-resize';
        else if (Math.hypot(mouseX - (box.x + box.w / 2), mouseY - (box.y + box.h)) < tol) cursor = 'ns-resize';
        else if (Math.hypot(mouseX - box.x, mouseY - (box.y + box.h / 2)) < tol) cursor = 'ew-resize';
        else if (Math.hypot(mouseX - (box.x + box.w), mouseY - (box.y + box.h / 2)) < tol) cursor = 'ew-resize';
        else if (mouseX >= box.x && mouseX <= box.x + box.w && mouseY >= box.y && mouseY <= box.y + box.h) cursor = 'move';

        el.cropCanvas.style.cursor = cursor;
        return;
    }

    const dx = mouseX - startDragX;
    const dy = mouseY - startDragY;

    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragMoved = true;
    }

    if (isResizing) {
        resizeCropBox(mouseX, mouseY);
    } else if (isPanningBox) {
        const box = state.cropBox;
        let x = startBoxX + dx;
        let y = startBoxY + dy;
        box.x = Math.max(0, Math.min(el.cropCanvas.width - box.w, x));
        box.y = Math.max(0, Math.min(el.cropCanvas.height - box.h, y));
    } else {
        // Drag image fallback (using canvas space coordinates for responsive dragging speed)
        state.crop.x = baseCropX + dx;
        state.crop.y = baseCropY + dy;
    }

    drawCropCanvas();
}

function endDrag(e) {
    if (!isDragging) return;
    isDragging = false;
    isResizing = false;
    isPanningBox = false;
    activeHandle = null;

    // Eyedropper sampling logic
    if (!dragMoved && state.filters.replaceBg && state.currentStep === 2 && e.clientX !== undefined) {
        const rect = el.cropCanvas.getBoundingClientRect();
        const clickX = ((e.clientX - rect.left) / rect.width) * el.cropCanvas.width;
        const clickY = ((e.clientY - rect.top) / rect.height) * el.cropCanvas.height;

        try {
            const pixel = cropCtx.getImageData(Math.round(clickX), Math.round(clickY), 1, 1).data;
            if (pixel[3] > 0) {
                state.filters.bgKeyColor = { r: pixel[0], g: pixel[1], b: pixel[2] };
                state.filters.sampleX = clickX;
                state.filters.sampleY = clickY;
                bgCacheNeedUpdate = true;
                updateBackgroundReplacementCache();
                drawCropCanvas();
                showToast(`Sampled background color: rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`);
            }
        } catch (err) {
            console.error("Sampling error:", err);
        }
    }
}

function resizeCropBox(mouseX, mouseY) {
    const box = state.cropBox;
    const canvas = el.cropCanvas;
    const aspect = state.targetW_mm / state.targetH_mm;
    const minW = 80;

    if (activeHandle === 'br') {
        let maxW = canvas.width - box.x;
        let maxH = canvas.height - box.y;
        let w = mouseX - box.x;
        w = Math.max(minW, Math.min(w, maxW, maxH * aspect));
        box.w = w;
        box.h = w / aspect;
    } else if (activeHandle === 'tr') {
        let maxW = canvas.width - box.x;
        let maxH = box.y + box.h;
        let w = mouseX - box.x;
        w = Math.max(minW, Math.min(w, maxW, maxH * aspect));
        box.w = w;
        box.h = w / aspect;
        box.y = maxH - box.h;
    } else if (activeHandle === 'bl') {
        let maxW = box.x + box.w;
        let maxH = canvas.height - box.y;
        let w = maxW - mouseX;
        w = Math.max(minW, Math.min(w, maxW, maxH * aspect));
        box.w = w;
        box.h = w / aspect;
        box.x = maxW - box.w;
    } else if (activeHandle === 'tl') {
        let maxW = box.x + box.w;
        let maxH = box.y + box.h;
        let w = maxW - mouseX;
        w = Math.max(minW, Math.min(w, maxW, maxH * aspect));
        box.w = w;
        box.h = w / aspect;
        box.x = maxW - box.w;
        box.y = maxH - box.h;
    } else if (activeHandle === 't') {
        let maxH = box.y + box.h;
        let h = maxH - mouseY;
        h = Math.max(minW / aspect, Math.min(h, maxH, (canvas.width - box.x) / aspect));
        box.h = h;
        box.w = h * aspect;
        box.y = maxH - box.h;
    } else if (activeHandle === 'b') {
        let maxH = canvas.height - box.y;
        let h = mouseY - box.y;
        h = Math.max(minW / aspect, Math.min(h, maxH, (canvas.width - box.x) / aspect));
        box.h = h;
        box.w = h * aspect;
    } else if (activeHandle === 'l') {
        let maxW = box.x + box.w;
        let w = maxW - mouseX;
        w = Math.max(minW, Math.min(w, maxW, (canvas.height - box.y) * aspect));
        box.w = w;
        box.h = w / aspect;
        box.x = maxW - box.w;
    } else if (activeHandle === 'r') {
        let maxW = canvas.width - box.x;
        let w = mouseX - box.x;
        w = Math.max(minW, Math.min(w, maxW, (canvas.height - box.y) * aspect));
        box.w = w;
        box.h = w / aspect;
    }
}

// --- Reset Operations ---
function resetCropTransformations() {
    state.crop.x = 0;
    state.crop.y = 0;
    state.crop.rotate = 0;
    state.crop.flipH = 1;

    el.sliderZoom.value = 1.0;
    el.sliderRotate.value = 0;
    el.rotateVal.innerText = '0°';

    autoZoomToFit();
}

function resetFilters() {
    state.filters.brightness = 0;
    state.filters.contrast = 0;
    state.filters.saturation = 0;
    state.filters.presetFilter = 'normal';
    state.filters.replaceBg = false;
    state.filters.bgReplaceColor = 'original';
    state.filters.bgTolerance = 30;
    state.filters.bgFeather = 5;

    if (el.toggleReplaceBg) el.toggleReplaceBg.checked = false;
    el.canvasContainer.classList.remove('sampling');

    el.colorOptions.forEach(o => o.classList.remove('active'));
    if (el.colorOptions[0]) el.colorOptions[0].classList.add('active'); // Original BG
    el.bgCustomColor.value = '#ffffff';

    el.sliderTolerance.value = 30;
    el.toleranceVal.innerText = '30';
    el.sliderFeather.value = 5;
    el.featherVal.innerText = '5';

    el.sliderBrightness.value = 0;
    el.brightnessVal.innerText = '0';
    el.sliderContrast.value = 0;
    el.contrastVal.innerText = '0';
    el.sliderSaturation.value = 0;
    el.saturationVal.innerText = '0';

    el.presetButtons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.filter === 'normal') btn.classList.add('active');
    });

    bgCacheNeedUpdate = true;
}

function resetAll() {
    state.originalImage = null;
    renderImage = null;
    processedRenderImage = null;
    state.imageLoaded = false;
    resetCropTransformations();
    resetFilters();

    el.fileInput.value = '';

    // Select first preset card
    el.presetCards.forEach(c => c.classList.remove('active'));
    el.presetCards[0].classList.add('active');
    state.presetKey = 'in';

    // Set 4x6 default layouts
    state.sheet.paperSize = '4x6';
    state.sheet.gap = 0;
    state.sheet.copies = 8;
    el.headerPaperSize.value = '4x6';
    if (el.paperSize) {
        el.paperSize.value = '4x6';
    }
    el.sliderGap.value = 0;
    el.gapVal.innerText = '0mm';
    if (el.sliderCopies) {
        el.sliderCopies.value = 8;
        el.sliderCopies.max = 8;
    }
    if (el.copiesVal) {
        el.copiesVal.innerText = '8';
    }
    el.toggleCutMarks.checked = true;
    state.sheet.showCutMarks = true;

    goToStep(1);
    showToast('App reset complete.');
}

// --- High Res Crop Extraction ---
function generateHighResCropCanvas() {
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = state.targetW_px;
    cropCanvas.height = state.targetH_px;

    const ctx = cropCanvas.getContext('2d');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);

    let sourceImg = state.originalImage;
    if (state.filters.replaceBg) {
        sourceImg = processBackgroundReplacement(state.originalImage);
    }

    ctx.filter = getCSSFilterString();

    const box = state.cropBox;
    const canvasCenterX = el.cropCanvas.width / 2;
    const canvasCenterY = el.cropCanvas.height / 2;

    // Offset of the crop box center relative to the canvas center
    const offX = (box.x + box.w / 2) - canvasCenterX;
    const offY = (box.y + box.h / 2) - canvasCenterY;

    // Scale factor to map canvas-space crop box to high-res target dimensions
    const scaleFactor = state.targetW_px / box.w;

    // In high-res canvas space (centered):
    const destCenterX = cropCanvas.width / 2;
    const destCenterY = cropCanvas.height / 2;

    ctx.save();
    // Translate to center and apply crop offset (scaled)
    ctx.translate(destCenterX - offX * scaleFactor, destCenterY - offY * scaleFactor);
    ctx.rotate(state.crop.rotate * Math.PI / 180);

    // The total scale factor is the user's zoom multiplied by the mapping scale factor
    const totalScale = state.crop.zoom * (renderImage.width / sourceImg.width) * scaleFactor;
    ctx.scale(totalScale * state.crop.flipH, totalScale);

    ctx.drawImage(sourceImg, -sourceImg.width / 2, -sourceImg.height / 2);
    ctx.restore();

    return cropCanvas;
}

// --- Scissors (Cezer) Canvas Icon Helper (Stylized filled icon as requested) ---
function drawScissorsIcon(ctx, x, y, size = 26, angleRad = 0, color = '#1e293b') {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    
    const scale = size / 24;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2 * scale;
    
    // Top handle ring
    ctx.beginPath();
    ctx.arc(-8 * scale, -5.5 * scale, 3.5 * scale, 0, Math.PI * 2);
    ctx.stroke();
    
    // Bottom handle ring
    ctx.beginPath();
    ctx.arc(-8 * scale, 5.5 * scale, 3.5 * scale, 0, Math.PI * 2);
    ctx.stroke();
    
    // Top blade (curved filled path matching reference image)
    ctx.beginPath();
    ctx.moveTo(-5 * scale, -3 * scale);
    ctx.quadraticCurveTo(0, -1 * scale, 12 * scale, -7 * scale);
    ctx.quadraticCurveTo(4 * scale, 0, -2 * scale, 2 * scale);
    ctx.closePath();
    ctx.fill();
    
    // Bottom blade (curved filled path matching reference image)
    ctx.beginPath();
    ctx.moveTo(-5 * scale, 3 * scale);
    ctx.quadraticCurveTo(0, 1 * scale, 12 * scale, 7 * scale);
    ctx.quadraticCurveTo(4 * scale, 0, -2 * scale, -2 * scale);
    ctx.closePath();
    ctx.fill();
    
    // Small pivot circle
    ctx.beginPath();
    ctx.arc(0, 0, 1.2 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    ctx.restore();
}

// --- Layout Sheet Grid packing (Step 3) ---
function renderPrintSheet() {
    if (!state.imageLoaded) return;

    const sizeKey = state.sheet.paperSize;
    if (sizeKey === 'single') {
        const singleCrop = generateHighResCropCanvas();
        el.sheetCanvas.width = singleCrop.width;
        el.sheetCanvas.height = singleCrop.height;
        sheetCtx.clearRect(0, 0, el.sheetCanvas.width, el.sheetCanvas.height);
        sheetCtx.drawImage(singleCrop, 0, 0);

        el.sheetDimTag.innerText = `Digital Photo: ${singleCrop.width} x ${singleCrop.height} px (${state.targetW_mm}x${state.targetH_mm} mm @ 300 DPI)`;
        updatePrintOrientation(false); // Single digital defaults to portrait print
        return;
    }

    const paper = PAPERS[sizeKey];
    if (!paper) return;

    let paperW_mm = paper.w_mm;
    let paperH_mm = paper.h_mm;

    const photoW_mm = state.targetW_mm;
    const photoH_mm = state.targetH_mm;

    const margin_mm = 8; // margins around paper edge
    const gap_mm = state.sheet.gap;

    // Choose best portrait/landscape grid packing
    const colsP = Math.floor((paperW_mm - 2 * margin_mm + gap_mm) / (photoW_mm + gap_mm));
    const rowsP = Math.floor((paperH_mm - 2 * margin_mm + gap_mm) / (photoH_mm + gap_mm));
    const totalP = Math.max(0, colsP) * Math.max(0, rowsP);

    const colsL = Math.floor((paperH_mm - 2 * margin_mm + gap_mm) / (photoW_mm + gap_mm));
    const rowsL = Math.floor((paperW_mm - 2 * margin_mm + gap_mm) / (photoH_mm + gap_mm));
    const totalL = Math.max(0, colsL) * Math.max(0, rowsL);

    let isLandscape = totalL > totalP;
    if (isLandscape) {
        paperW_mm = paper.h_mm;
        paperH_mm = paper.w_mm;
    }

    let cols = isLandscape ? colsL : colsP;
    let rows = isLandscape ? rowsL : rowsP;

    // For standard small passport/visa photos on 4x8 or 4x6 card sheets, 
    // force a standard 4x2 grid (8 photos) layout as requested
    if ((sizeKey === '4x8' || sizeKey === '4x6') && photoW_mm < 60 && photoH_mm < 60) {
        cols = 4;
        rows = 2;
        isLandscape = true;
        paperW_mm = Math.max(paper.w_mm, paper.h_mm);
        paperH_mm = Math.min(paper.w_mm, paper.h_mm);
    }

    const maxCopies = cols * rows;
    updateCopiesSliderRange(maxCopies);

    const canvasW = Math.round(paperW_mm * DPI_SCALE);
    const canvasH = Math.round(paperH_mm * DPI_SCALE);

    el.sheetCanvas.width = canvasW;
    el.sheetCanvas.height = canvasH;

    updatePrintOrientation(isLandscape);

    sheetCtx.fillStyle = '#ffffff';
    sheetCtx.fillRect(0, 0, canvasW, canvasH);

    const croppedPhoto = generateHighResCropCanvas();
    const photoW_px = Math.round(photoW_mm * DPI_SCALE);
    const photoH_px = Math.round(photoH_mm * DPI_SCALE);
    const gap_px = Math.round(gap_mm * DPI_SCALE);

    const gridW_mm = cols * photoW_mm + (cols - 1) * gap_mm;
    const gridH_mm = rows * photoH_mm + (rows - 1) * gap_mm;
    const gridW_px = Math.round(gridW_mm * DPI_SCALE);
    const gridH_px = Math.round(gridH_mm * DPI_SCALE);

    const startX_px = Math.round(((paperW_mm - gridW_mm) / 2) * DPI_SCALE);
    const startY_px = Math.round(((paperH_mm - gridH_mm) / 2) * DPI_SCALE);

    // Draw outer paper margin Cut Marks with Scissors (Cezer) Icons & Dashed Lines (as in reference image)
    if (state.sheet.showCutMarks) {
        sheetCtx.save();
        sheetCtx.strokeStyle = '#334155';
        sheetCtx.lineWidth = 1.8;

        const scissorsSize = 26;
        const bladeOffset = 12 * (scissorsSize / 24);

        // Vertical cut lines on Top & Bottom paper margins
        for (let c = 0; c <= cols; c++) {
            const vX = (c === cols) 
                ? (startX_px + cols * photoW_px + (cols - 1) * gap_px)
                : (startX_px + c * (photoW_px + gap_px));

            // Top paper border scissors & dashed line (pointing down)
            if (startY_px > 20) {
                const scY = Math.max(16, startY_px / 2);
                drawScissorsIcon(sheetCtx, vX, scY, scissorsSize, Math.PI / 2, '#0f172a');

                sheetCtx.beginPath();
                sheetCtx.setLineDash([8, 6]);
                sheetCtx.moveTo(vX, scY + bladeOffset);
                sheetCtx.lineTo(vX, startY_px);
                sheetCtx.stroke();
            }

            // Bottom paper border scissors & dashed line (pointing up)
            if (canvasH - (startY_px + gridH_px) > 20) {
                const scY = canvasH - Math.max(16, (canvasH - (startY_px + gridH_px)) / 2);
                drawScissorsIcon(sheetCtx, vX, scY, scissorsSize, -Math.PI / 2, '#0f172a');

                sheetCtx.beginPath();
                sheetCtx.setLineDash([8, 6]);
                sheetCtx.moveTo(vX, startY_px + gridH_px);
                sheetCtx.lineTo(vX, scY - bladeOffset);
                sheetCtx.stroke();
            }
        }

        // Horizontal cut lines on Left & Right paper margins
        for (let r = 0; r <= rows; r++) {
            const hY = (r === rows)
                ? (startY_px + rows * photoH_px + (rows - 1) * gap_px)
                : (startY_px + r * (photoH_px + gap_px));

            // Left paper border scissors & dashed line (pointing right)
            if (startX_px > 20) {
                const scX = Math.max(16, startX_px / 2);
                drawScissorsIcon(sheetCtx, scX, hY, scissorsSize, 0, '#0f172a');

                sheetCtx.beginPath();
                sheetCtx.setLineDash([8, 6]);
                sheetCtx.moveTo(scX + bladeOffset, hY);
                sheetCtx.lineTo(startX_px, hY);
                sheetCtx.stroke();
            }

            // Right paper border scissors & dashed line (pointing left)
            if (canvasW - (startX_px + gridW_px) > 20) {
                const scX = canvasW - Math.max(16, (canvasW - (startX_px + gridW_px)) / 2);
                drawScissorsIcon(sheetCtx, scX, hY, scissorsSize, Math.PI, '#0f172a');

                sheetCtx.beginPath();
                sheetCtx.setLineDash([8, 6]);
                sheetCtx.moveTo(startX_px + gridW_px, hY);
                sheetCtx.lineTo(scX - bladeOffset, hY);
                sheetCtx.stroke();
            }
        }

        sheetCtx.restore();
    }

    // Draw grid copies onto the canvas sheet
    let copiesDrawn = 0;
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            if (copiesDrawn >= state.sheet.copies) {
                break;
            }
            copiesDrawn++;

            const x = startX_px + c * (photoW_px + gap_px);
            const y = startY_px + r * (photoH_px + gap_px);

            if (state.sheet.showCutMarks) {
                // 1. Draw outer black border around the cell (acting as grid lines)
                sheetCtx.strokeStyle = '#000000';
                sheetCtx.lineWidth = 1.5;
                sheetCtx.strokeRect(x, y, photoW_px, photoH_px);

                // 2. Calculate inner portrait coordinates leaving a 2mm white border
                const marginInner_px = Math.round(2 * DPI_SCALE); // 2mm margin
                const x_port = x + marginInner_px;
                const y_port = y + marginInner_px;
                const w_port = photoW_px - 2 * marginInner_px;
                const h_port = photoH_px - 2 * marginInner_px;

                // 3. Draw a thin grey border around the actual portrait image
                sheetCtx.strokeStyle = '#cccccc';
                sheetCtx.lineWidth = 1;
                sheetCtx.strokeRect(x_port, y_port, w_port, h_port);

                // 4. Draw the cropped photo image inside (Photo stays 100% clean)
                sheetCtx.drawImage(croppedPhoto, x_port, y_port, w_port, h_port);
            } else {
                // Draw standard photo directly
                sheetCtx.drawImage(croppedPhoto, x, y, photoW_px, photoH_px);
            }
        }
    }

    const count = state.sheet.copies;
    el.sheetDimTag.innerText = `Layout Sheet: ${canvasW} x ${canvasH} px (${count} photos on ${paperW_mm}x${paperH_mm} mm sheet @ 300 DPI)`;
}

function updateCopiesSliderRange(maxCopies) {
    if (!el.sliderCopies) return;
    el.sliderCopies.max = maxCopies;
    if (state.sheet.copies > maxCopies || state.sheet.copies <= 0) {
        state.sheet.copies = maxCopies;
    }
    el.sliderCopies.value = state.sheet.copies;
    el.copiesVal.innerText = state.sheet.copies;
}

// --- Downloads ---
function downloadSinglePhoto() {
    if (!state.imageLoaded) return;
    showToast('Exporting digital photo...');
    const croppedCanvas = generateHighResCropCanvas();
    const dataUrl = croppedCanvas.toDataURL('image/jpeg', 0.95);
    triggerDownload(dataUrl, `passport_photo_${state.presetKey}_${state.targetW_mm}x${state.targetH_mm}mm.jpg`);
}

function downloadPrintSheet() {
    if (!state.imageLoaded || state.sheet.paperSize === 'single') return;
    showToast('Exporting print layout card...');
    const dataUrl = el.sheetCanvas.toDataURL('image/jpeg', 0.95);
    triggerDownload(dataUrl, `passport_sheet_${state.sheet.paperSize}_${state.presetKey}.jpg`);
}

function triggerDownload(dataUrl, filename) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Download started!');
}

// --- Helpers ---
function createRenderImage(img) {
    const maxDim = 1000;
    const canvas = document.createElement('canvas');
    let w = img.width;
    let h = img.height;

    if (w > maxDim || h > maxDim) {
        if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
        } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
        }
    }

    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    return canvas;
}

function updateBackgroundReplacementCache() {
    if (!state.imageLoaded || !renderImage) return;
    if (!bgCacheNeedUpdate) return;

    if (!state.filters.replaceBg) {
        processedRenderImage = renderImage;
    } else {
        processedRenderImage = processBackgroundReplacement(renderImage);
    }
    bgCacheNeedUpdate = false;
}

function processBackgroundReplacement(sourceCanvasOrImg) {
    const tempCanvas = document.createElement('canvas');
    const w = sourceCanvasOrImg.width || sourceCanvasOrImg.videoWidth || 1000;
    const h = sourceCanvasOrImg.height || sourceCanvasOrImg.videoHeight || 1000;
    tempCanvas.width = w;
    tempCanvas.height = h;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(sourceCanvasOrImg, 0, 0);

    const imgData = tempCtx.getImageData(0, 0, w, h);
    const data = imgData.data;

    const keyR = state.filters.bgKeyColor.r;
    const keyG = state.filters.bgKeyColor.g;
    const keyB = state.filters.bgKeyColor.b;

    const tolerance = state.filters.bgTolerance;
    const feather = state.filters.bgFeather;
    const replaceColorRGB = hexToRgb(state.filters.bgReplaceColor) || { r: 255, g: 255, b: 255 };

    const threshold = tolerance * 3.5;

    // Visited map for flood fill
    const visited = new Uint8Array(w * h);
    const queue = [];

    // Seed points along the borders to catch the background thoroughly
    const step = 5;
    for (let x = 0; x < w; x += step) {
        queue.push(x, 0);
        queue.push(x, h - 1);
    }
    for (let y = 0; y < h; y += step) {
        queue.push(0, y);
        queue.push(w - 1, y);
    }

    // Add exact corners
    queue.push(0, 0);
    queue.push(w - 1, 0);
    queue.push(0, h - 1);
    queue.push(w - 1, h - 1);

    // Add clicked sample coordinate scaled to target width/height
    let sourceScale = w / el.cropCanvas.width;

    // Subject protection parameters scaled to source width/height
    const boxX = state.cropBox.x * sourceScale;
    const boxY = state.cropBox.y * sourceScale;
    const boxW = state.cropBox.w * sourceScale;
    const boxH = state.cropBox.h * sourceScale;

    const headCenterX = boxX + boxW / 2;
    const headCenterY = boxY + boxH * 0.47;
    const headRadiusX = boxW * 0.28;
    const headRadiusY = boxH * 0.38;

    if (state.filters.sampleX !== undefined) {
        const sx = Math.round(state.filters.sampleX * sourceScale);
        const sy = Math.round(state.filters.sampleY * sourceScale);
        if (sx >= 0 && sx < w && sy >= 0 && sy < h) {
            queue.push(sx, sy);
        }
    }

    // Flood fill traversal
    let head = 0;
    while (head < queue.length) {
        const cx = queue[head++];
        const cy = queue[head++];

        const idx = cy * w + cx;
        if (visited[idx]) continue;
        visited[idx] = 1;

        // 4-connected neighbors
        const neighbors = [
            cx - 1, cy,
            cx + 1, cy,
            cx, cy - 1,
            cx, cy + 1
        ];

        for (let i = 0; i < neighbors.length; i += 2) {
            const nx = neighbors[i];
            const ny = neighbors[i + 1];

            if (nx >= 0 && nx < w && ny >= 0 && ny < h) {
                const nIdx = ny * w + nx;
                if (!visited[nIdx]) {
                    // Check if neighbor is inside the protected subject zone (head oval + shoulders)
                    const ndx = nx - headCenterX;
                    const ndy = ny - headCenterY;
                    const isInsideHead = (ndx * ndx) / (headRadiusX * headRadiusX) + (ndy * ndy) / (headRadiusY * headRadiusY) <= 1.0;
                    const isInsideBody = ny > headCenterY && Math.abs(nx - headCenterX) < (boxW * 0.38);

                    if (isInsideHead || isInsideBody) {
                        continue;
                    }

                    const pxIdx = nIdx * 4;
                    const r = data[pxIdx];
                    const g = data[pxIdx + 1];
                    const b = data[pxIdx + 2];

                    const dist = Math.sqrt((r - keyR) * (r - keyR) + (g - keyG) * (g - keyG) + (b - keyB) * (b - keyB));
                    if (dist < threshold) {
                        queue.push(nx, ny);
                    }
                }
            }
        }
    }

    // Apply feathered background replacement on the mask
    const featherWidth = feather;
    if (featherWidth > 0) {
        // Average neighbor visited values to get simple edge softness
        const smoothMask = new Float32Array(w * h);
        for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
                const idx = y * w + x;
                let sum = 0;
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        sum += visited[(y + dy) * w + (x + dx)];
                    }
                }
                smoothMask[idx] = sum / 9;
            }
        }

        for (let i = 0; i < w * h; i++) {
            const maskVal = smoothMask[i];
            if (maskVal > 0) {
                const pxIdx = i * 4;
                const r = data[pxIdx];
                const g = data[pxIdx + 1];
                const b = data[pxIdx + 2];

                data[pxIdx] = Math.round(replaceColorRGB.r * maskVal + r * (1 - maskVal));
                data[pxIdx + 1] = Math.round(replaceColorRGB.g * maskVal + g * (1 - maskVal));
                data[pxIdx + 2] = Math.round(replaceColorRGB.b * maskVal + b * (1 - maskVal));
            }
        }
    } else {
        // Flat replacement
        for (let i = 0; i < w * h; i++) {
            if (visited[i]) {
                const pxIdx = i * 4;
                data[pxIdx] = replaceColorRGB.r;
                data[pxIdx + 1] = replaceColorRGB.g;
                data[pxIdx + 2] = replaceColorRGB.b;
            }
        }
    }

    tempCtx.putImageData(imgData, 0, 0);
    return tempCanvas;
}

function hexToRgb(hex) {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    const fullHex = hex.replace(shorthandRegex, (m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

function showToast(msg) {
    el.toast.innerText = msg;
    el.toast.classList.remove('hidden');
    if (el.toast.timeoutId) clearTimeout(el.toast.timeoutId);
    el.toast.timeoutId = setTimeout(() => el.toast.classList.add('hidden'), 3000);
}

function updatePrintOrientation(isLandscape) {
    let styleEl = document.getElementById('print-orientation-style');
    if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'print-orientation-style';
        document.head.appendChild(styleEl);
    }
    styleEl.innerHTML = `@media print { @page { size: ${isLandscape ? 'landscape' : 'portrait'}; margin: 0; } }`;
}

function showModal(modalEl) { modalEl.classList.remove('hidden'); }
function hideModal(modalEl) { modalEl.classList.add('hidden'); }

// --- Startup DOM listener ---
window.addEventListener('DOMContentLoaded', () => {
    init();
    initPWA();
});

// --- Pure JavaScript PWA Registration & Install System ---
function initPWA() {
    // 1. Inject Manifest dynamically via JS Blob
    const manifestObj = {
        name: "Surana E-Services | Passport Photo Maker",
        short_name: "Passport Maker",
        description: "Create, crop, edit, and print official passport size photos online.",
        start_url: "./",
        display: "standalone",
        background_color: "#0b0f19",
        theme_color: "#e11d48",
        orientation: "any",
        icons: [
            {
                src: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`
                    <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
                        <rect width="512" height="512" rx="100" fill="#e11d48"/>
                        <circle cx="256" cy="200" r="80" fill="#ffffff"/>
                        <path d="M120 400 c0 -80 60 -120 136 -120 s136 40 136 120 z" fill="#ffffff"/>
                        <circle cx="360" cy="160" r="40" fill="#0f172a" stroke="#ffffff" stroke-width="8"/>
                        <line x1="390" y1="130" x2="330" y2="190" stroke="#ffffff" stroke-width="8"/>
                    </svg>
                `),
                sizes: "512x512",
                type: "image/svg+xml",
                purpose: "any maskable"
            }
        ]
    };

    try {
        const manifestBlob = new Blob([JSON.stringify(manifestObj)], { type: 'application/json' });
        const manifestURL = URL.createObjectURL(manifestBlob);
        
        let linkManifest = document.querySelector('link[rel="manifest"]');
        if (!linkManifest) {
            linkManifest = document.createElement('link');
            linkManifest.rel = 'manifest';
            document.head.appendChild(linkManifest);
        }
        linkManifest.href = manifestURL;

        // Inject Meta tags dynamically via JS
        if (!document.querySelector('meta[name="theme-color"]')) {
            const metaTheme = document.createElement('meta');
            metaTheme.name = 'theme-color';
            metaTheme.content = '#e11d48';
            document.head.appendChild(metaTheme);
        }

        if (!document.querySelector('meta[name="apple-mobile-web-app-capable"]')) {
            const metaMobile = document.createElement('meta');
            metaMobile.name = 'apple-mobile-web-app-capable';
            metaMobile.content = 'yes';
            document.head.appendChild(metaMobile);
        }
    } catch (e) {
        console.warn('PWA Manifest injection warning:', e);
    }

    // 2. Register Service Worker dynamically via JS inline Blob code
    if ('serviceWorker' in navigator) {
        try {
            const swCode = `
                const CACHE_NAME = 'passport-maker-pwa-v1';
                self.addEventListener('install', (e) => {
                    self.skipWaiting();
                });
                self.addEventListener('activate', (e) => {
                    e.waitUntil(clients.claim());
                });
                self.addEventListener('fetch', (e) => {
                    if (e.request.method !== 'GET') return;
                    e.respondWith(
                        fetch(e.request).catch(() => caches.match(e.request))
                    );
                });
            `;
            const swBlob = new Blob([swCode], { type: 'application/javascript' });
            const swURL = URL.createObjectURL(swBlob);

            navigator.serviceWorker.register(swURL).catch(err => {
                console.log('PWA ServiceWorker registration fallback');
            });
        } catch (e) {
            console.warn('ServiceWorker Blob warning:', e);
        }
    }

    // 3. PWA Install Prompt Listener
    let deferredPrompt = null;
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;

        let btnInstall = document.getElementById('btn-pwa-install');
        if (!btnInstall) {
            btnInstall = document.createElement('button');
            btnInstall.id = 'btn-pwa-install';
            btnInstall.className = 'btn btn-crimson btn-sm';
            btnInstall.innerHTML = `
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                </svg>
                Install App
            `;
            
            const headerRight = document.querySelector('.header-right');
            if (headerRight) {
                headerRight.prepend(btnInstall);
            }
        }

        if (btnInstall) {
            btnInstall.style.display = 'inline-flex';
            btnInstall.onclick = () => {
                if (deferredPrompt) {
                    deferredPrompt.prompt();
                    deferredPrompt.userChoice.then(() => {
                        deferredPrompt = null;
                        btnInstall.style.display = 'none';
                    });
                }
            };
        }
    });
}
