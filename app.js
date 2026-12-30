// KidPaint — First Art Studio
// Zero-dependency kids paint app designed for easy tapping & zero forced dragging.
(function () {
  const CANVAS_W = 1200;
  const CANVAS_H = 800;
  const STORAGE_KEY = 'kidpaint_studio_v1';
  const MAX_HISTORY = 25;

  const SIZES = {
    small: { brush: 10, crayon: 14, spray: 26, trail: 24, trailGap: 28, eraser: 24, item: 90, step: 28 },
    medium: { brush: 22, crayon: 26, spray: 44, trail: 38, trailGap: 44, eraser: 44, item: 145, step: 42 },
    large: { brush: 42, crayon: 44, spray: 72, trail: 60, trailGap: 68, eraser: 72, item: 215, step: 62 },
  };

  const TRAIL_SHAPES = [
    { id: 'star', label: 'Stars' },
    { id: 'heart', label: 'Hearts' },
    { id: 'circle', label: 'Dots' },
    { id: 'diamond', label: 'Gems' },
    { id: 'sun', label: 'Suns' },
    { id: 'cloud', label: 'Clouds' },
  ];

  // 9 quick-placement coordinates on 1200x800 canvas
  const QUICK_SPOTS = [
    { x: 200, y: 155, label: 'Top Left' },
    { x: 600, y: 155, label: 'Top Middle' },
    { x: 1000, y: 155, label: 'Top Right' },
    { x: 200, y: 400, label: 'Middle Left' },
    { x: 600, y: 400, label: 'Center' },
    { x: 1000, y: 400, label: 'Middle Right' },
    { x: 200, y: 645, label: 'Bottom Left' },
    { x: 600, y: 645, label: 'Bottom Middle' },
    { x: 1000, y: 645, label: 'Bottom Right' },
  ];

  // App state
  const state = {
    tool: 'brush', // brush | crayon | spray | trail | fill | shape | sticker | eraser
    color: '#EF4444',
    isRainbow: false,
    rainbowHue: 0,
    sizeKey: 'medium',
    trailId: 'star',
    trailDist: 0,
    shapeId: 'star',
    shapePicked: true, // a picked shape places once, then has to be picked again (stamps keep stamping)
    shapeSticky: false, // Sticky button: keep adding the picked shape, one per tap
    lastShape: null, // how the last shape was left { id, size, sx, sy, rotation }, for Sticky to repeat
    shapeFilled: true,
    stickerId: 'smile',
    easyMode: true,
    stickyBrush: false,
    stickyDown: false,
    mirror: 'off', // 'off' | '2' (left & right) | '4' (four ways)
    soundOn: true,
    arrowPaint: true,

    // Paint Buddy cursor for Easy Buttons mode
    buddy: { x: 600, y: 400 },
    mouse: null, // where the mouse is over the page (null for touch, or when it's elsewhere)

    // Active floating shape/sticker that kids can move/resize/recolor with buttons
    activeItem: null, // { type: 'shape'|'sticker', id, x, y, size, sx, sy, color, filled, rotation } (sx/sy = width/height stretch)

    // Shapes and stamps already set down, bottom to top. They can be picked up again until
    // something is painted, filled or erased, which merges them into the picture.
    placed: [],
    justPicked: false, // a shape or stamp was just chosen below, so the next tap adds it, even on top of another

    // Pointer interaction tracking
    isDrawing: false,
    lastPt: null,
    dragStart: null,
    dragMode: null, // 'draw' | 'place-item' | 'move-item'
    itemDragOffset: { x: 0, y: 0 },
    hasMoved: false,

    // Multi-page management
    pages: [],
    currentPageIndex: 0,

    // Undo / Redo for active page
    undoStack: [],
    redoStack: [],
    dirtyHistory: false,
  };

  // DOM references
  const paintCanvas = document.getElementById('paint-canvas');
  const paintCtx = paintCanvas.getContext('2d', { willReadFrequently: true });
  const overlayCanvas = document.getElementById('overlay-canvas');
  const overlayCtx = overlayCanvas.getContext('2d');
  const canvasStage = document.getElementById('canvas-stage');
  const canvasFrame = document.getElementById('canvas-frame');

  const btnNewPage = document.getElementById('btn-new-page');
  const btnPages = document.getElementById('btn-pages');
  const pageCountBadge = document.getElementById('page-count-badge');
  const btnUndo = document.getElementById('btn-undo');
  const btnRedo = document.getElementById('btn-redo');
  const btnClear = document.getElementById('btn-clear');
  const btnEasyMode = document.getElementById('btn-easy-mode');
  const btnSave = document.getElementById('btn-save');
  const btnPrint = document.getElementById('btn-print');
  const btnSound = document.getElementById('btn-sound');
  const btnSticky = document.getElementById('btn-sticky');

  const hintText = document.getElementById('hint-text');
  const easyPad = document.getElementById('easy-pad');
  const easyPadSub = document.getElementById('easy-pad-sub');
  const easyMainAction = document.getElementById('easy-main-action');
  const easyMainIcon = document.getElementById('easy-main-icon');
  const easyMainLabel = document.getElementById('easy-main-label');
  const dpadLabel = document.getElementById('dpad-label');
  const spotLabel = document.getElementById('spot-label');
  const chkArrowPaint = document.getElementById('chk-arrow-paint');
  const itemControlsCard = document.getElementById('item-controls-card');
  const easyFillStyle = document.getElementById('easy-fill-style');

  const activeItemBar = document.getElementById('active-item-bar');
  const stretchBtns = {
    narrower: document.getElementById('stretch-narrower'),
    wider: document.getElementById('stretch-wider'),
    shorter: document.getElementById('stretch-shorter'),
    taller: document.getElementById('stretch-taller'),
  };
  const contextTray = document.getElementById('context-tray');
  const colorPaletteEl = document.getElementById('color-palette');
  const shadeBar = document.getElementById('shade-bar');
  const customColorInput = document.getElementById('custom-color-input');

  const modalNewPage = document.getElementById('modal-new-page');
  const modalPages = document.getElementById('modal-pages');
  const modalClear = document.getElementById('modal-clear');
  const modalMakeStamp = document.getElementById('modal-make-stamp');
  const modalDeleteStamp = document.getElementById('modal-delete-stamp');
  const allModals = [modalNewPage, modalPages, modalClear, modalMakeStamp, modalDeleteStamp];
  const pagesGallery = document.getElementById('pages-gallery');

  // Helper: active drawing color (advances hue when rainbow is active)
  function getStrokeColor(advance = true) {
    if (state.isRainbow) {
      const hex = hslToHex(state.rainbowHue, 92, 54);
      if (advance) {
        state.rainbowHue = (state.rainbowHue + 12) % 360;
      }
      return hex;
    }
    return state.color;
  }

  function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    const toHex = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
    return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
  }

  function hexToRgba(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    return [r, g, b, 255];
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function currentPage() {
    return state.pages[state.currentPageIndex];
  }

  // ---------------- PAGE PERSISTENCE ----------------
  function saveToStorage() {
    try {
      const payload = {
        currentPageIndex: state.currentPageIndex,
        easyMode: state.easyMode,
        soundOn: state.soundOn,
        pages: state.pages.map((p) => ({
          id: p.id,
          name: p.name,
          bgColor: p.bgColor,
          dataUrl: p.dataUrl,
        })),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      // Storage quota can fill on huge galleries; keep app running smoothly
      console.warn('Could not save gallery to localStorage:', err);
    }
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.pages) || parsed.pages.length === 0) return false;
      state.pages = parsed.pages;
      state.currentPageIndex = clamp(parsed.currentPageIndex || 0, 0, state.pages.length - 1);
      if (typeof parsed.easyMode === 'boolean') state.easyMode = parsed.easyMode;
      if (typeof parsed.soundOn === 'boolean') state.soundOn = parsed.soundOn;
      return true;
    } catch {
      return false;
    }
  }

  function snapshotCanvas() {
    return paintCanvas.toDataURL('image/png');
  }

  // Placed shapes are kept with their page too, but only until KidPaint closes (see saveToStorage)
  function rememberPage(picture = takePicture()) {
    const p = currentPage();
    if (!p) return;
    p.dataUrl = picture.dataUrl;
    p.base = picture.base;
    p.placed = picture.placed;
  }

  function syncCurrentPageData(picture) {
    if (!currentPage()) return;
    rememberPage(picture);
    saveToStorage();
    updatePageBadge();
  }

  function updatePageBadge() {
    pageCountBadge.textContent = String(state.pages.length);
  }

  // A picture is the finished page, plus what's needed to pick its shapes up again:
  // the page without them (base) and the shapes themselves (placed).
  function takePicture() {
    const dataUrl = snapshotCanvas();
    return { dataUrl, base: state.placed.length ? baseUrl : null, placed: state.placed };
  }

  let showing = 0;
  function showPicture(picture, done) {
    const turn = ++showing;
    const hasPlaced = Boolean(picture.base && picture.placed && picture.placed.length);
    const load = (url) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
    Promise.all([load(picture.dataUrl), hasPlaced ? load(picture.base) : null]).then(([img, base]) => {
      if (turn !== showing) return; // a newer picture is on its way
      if (img) {
        paintCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        paintCtx.drawImage(img, 0, 0, CANVAS_W, CANVAS_H);
      } else {
        paintCtx.fillStyle = '#FFFFFF';
        paintCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }
      mergePlaced();
      if (img && base) {
        baseCtx.drawImage(base, 0, 0, CANVAS_W, CANVAS_H);
        baseUrl = picture.base;
        state.placed = picture.placed;
      }
      if (done) done();
    });
  }

  function createNewPage({ name, bgColor = '#FFFFFF', coloringId = null }) {
    // Save current page before leaving
    commitActiveItem(false);
    rememberPage();
    mergePlaced();

    paintCtx.save();
    if (coloringId) {
      window.KidArt.drawColoringPage(paintCtx, coloringId, CANVAS_W, CANVAS_H);
    } else {
      paintCtx.fillStyle = bgColor;
      paintCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    paintCtx.restore();

    const pageNum = state.pages.length + 1;
    const newPage = {
      id: `page_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name || `Page ${pageNum}`,
      bgColor: coloringId ? '#FFFFFF' : bgColor,
      dataUrl: snapshotCanvas(),
    };
    state.pages.push(newPage);
    state.currentPageIndex = state.pages.length - 1;
    resetHistoryWithCurrent();
    state.buddy = { x: CANVAS_W / 2, y: CANVAS_H / 2 };
    state.stickyDown = false;
    saveToStorage();
    updatePageBadge();
    updateUI();
    renderOverlay();
    window.KidSound.newPage();
  }

  function switchToPage(idx) {
    if (idx < 0 || idx >= state.pages.length) return;
    commitActiveItem(false);
    rememberPage();
    state.currentPageIndex = idx;
    state.stickyDown = false;
    showPicture(state.pages[idx], () => {
      resetHistoryWithCurrent();
      saveToStorage();
      updateUI();
      renderOverlay();
    });
    window.KidSound.click();
  }

  function deletePage(idx) {
    if (state.pages.length <= 1) {
      // Wipe the only page instead of leaving zero pages
      openModal(modalClear);
      return;
    }
    state.pages.splice(idx, 1);
    if (state.currentPageIndex >= state.pages.length) {
      state.currentPageIndex = state.pages.length - 1;
    }
    showPicture(currentPage(), () => {
      resetHistoryWithCurrent();
      saveToStorage();
      updatePageBadge();
      renderPagesGallery();
      renderOverlay();
    });
    window.KidSound.clear();
  }

  // ---------------- UNDO / REDO ----------------
  function resetHistoryWithCurrent() {
    state.undoStack = [takePicture()];
    state.redoStack = [];
    updateHistoryButtons();
  }

  function pushHistory() {
    const snap = takePicture();
    const last = state.undoStack.length - 1;
    if (last >= 0 && state.undoStack[last].dataUrl === snap.dataUrl) {
      // Looks the same, so it's not a step of its own. The shapes may still have merged, though.
      state.undoStack[last] = snap;
      rememberPage(snap);
      return;
    }
    state.undoStack.push(snap);
    if (state.undoStack.length > MAX_HISTORY) {
      state.undoStack.shift();
    }
    state.redoStack = [];
    syncCurrentPageData(snap);
    updateHistoryButtons();
  }

  function updateHistoryButtons() {
    const hasPendingItem = Boolean(state.activeItem);
    btnUndo.disabled = state.undoStack.length <= 1 && !hasPendingItem;
    btnRedo.disabled = state.redoStack.length === 0;
  }

  function undo() {
    if (state.activeItem && state.activeItem.before) {
      // One that was picked up goes back how it was. If it hadn't changed, undo the step before it too.
      const changed = putBack();
      updateHistoryButtons();
      updateUI();
      renderOverlay();
      if (changed) {
        window.KidSound.undo();
        return;
      }
    } else if (state.activeItem) {
      // First undo removes the floating shape cleanly!
      state.activeItem = null;
      updateHistoryButtons();
      updateUI();
      renderOverlay();
      window.KidSound.undo();
      return;
    }
    if (state.undoStack.length <= 1) return;
    const current = state.undoStack.pop();
    state.redoStack.push(current);
    const prev = state.undoStack[state.undoStack.length - 1];
    showPicture(prev, () => {
      syncCurrentPageData(prev);
      updateHistoryButtons();
      updateUI();
      renderOverlay();
    });
    window.KidSound.undo();
  }

  function redo() {
    if (state.redoStack.length === 0) return;
    commitActiveItem(false);
    const next = state.redoStack.pop();
    state.undoStack.push(next);
    showPicture(next, () => {
      syncCurrentPageData(next);
      updateHistoryButtons();
      updateUI();
      renderOverlay();
    });
    window.KidSound.pop();
  }

  // ---------------- MIRROR / SYMMETRY ----------------
  // Returns the mirrored positions & flips for a point across the center of the page
  function getMirrorTransforms(x, y) {
    const list = [{ x, y, fx: 1, fy: 1 }];
    if (state.mirror === '2' || state.mirror === '4') {
      list.push({ x: CANVAS_W - x, y, fx: -1, fy: 1 });
    }
    if (state.mirror === '4') {
      list.push({ x, y: CANVAS_H - y, fx: 1, fy: -1 });
      list.push({ x: CANVAS_W - x, y: CANVAS_H - y, fx: -1, fy: -1 });
    }
    return list;
  }

  function getMirroredItem(item, m) {
    return {
      ...item,
      x: m.x,
      y: m.y,
      fx: (item.fx || 1) * m.fx,
      fy: (item.fy || 1) * m.fy,
    };
  }

  function drawMirrorGuides() {
    if (state.mirror === 'off') return;
    const px = CANVAS_W / (overlayCanvas.clientWidth || CANVAS_W);
    const midX = CANVAS_W / 2;
    const midY = CANVAS_H / 2;
    const trace = () => {
      overlayCtx.beginPath();
      overlayCtx.moveTo(midX, 0);
      overlayCtx.lineTo(midX, CANVAS_H);
      if (state.mirror === '4') {
        overlayCtx.moveTo(0, midY);
        overlayCtx.lineTo(CANVAS_W, midY);
      }
      overlayCtx.stroke();
    };
    overlayCtx.save();
    overlayCtx.setLineDash([12 * px, 10 * px]);
    // White halo underneath so the guide shows on dark Night Sky paper too
    overlayCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    overlayCtx.lineWidth = 4.5 * px;
    trace();
    overlayCtx.strokeStyle = 'rgba(13, 148, 136, 0.78)';
    overlayCtx.lineWidth = 2.2 * px;
    trace();
    overlayCtx.setLineDash([]);
    if (state.mirror === '4') {
      overlayCtx.fillStyle = '#FFFFFF';
      overlayCtx.strokeStyle = '#0D9488';
      overlayCtx.lineWidth = 2.5 * px;
      overlayCtx.beginPath();
      overlayCtx.arc(midX, midY, 6 * px, 0, Math.PI * 2);
      overlayCtx.fill();
      overlayCtx.stroke();
    }
    overlayCtx.restore();
  }

  // ---------------- DRAWING PRIMITIVES ----------------
  function drawBrushSegment(x1, y1, x2, y2, tool, color, sizeKey) {
    const sz = SIZES[sizeKey];
    const mirrors = getMirrorTransforms(0, 0); // only need fx/fy signs and canvas flips
    const toMirror = (m, px, py) => ({
      x: m.fx === -1 ? CANVAS_W - px : px,
      y: m.fy === -1 ? CANVAS_H - py : py,
    });
    mergePlaced();
    paintCtx.save();
    paintCtx.lineCap = 'round';
    paintCtx.lineJoin = 'round';

    if (tool === 'eraser') {
      paintCtx.strokeStyle = currentPage()?.bgColor || '#FFFFFF';
      paintCtx.lineWidth = sz.eraser;
      mirrors.forEach((m) => {
        const a = toMirror(m, x1, y1);
        const b = toMirror(m, x2, y2);
        paintCtx.beginPath();
        paintCtx.moveTo(a.x, a.y);
        paintCtx.lineTo(b.x, b.y);
        paintCtx.stroke();
      });
    } else if (tool === 'brush') {
      paintCtx.strokeStyle = color;
      paintCtx.lineWidth = sz.brush;
      mirrors.forEach((m) => {
        const a = toMirror(m, x1, y1);
        const b = toMirror(m, x2, y2);
        paintCtx.beginPath();
        paintCtx.moveTo(a.x, a.y);
        paintCtx.lineTo(b.x, b.y);
        paintCtx.stroke();
      });
    } else if (tool === 'crayon') {
      // Soft textured wax crayon using layered grainy dabs (generated once so mirrors match)
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.max(1, Math.ceil(dist / 3));
      const r = sz.crayon / 2;
      paintCtx.fillStyle = color;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = x1 + (x2 - x1) * t;
        const cy = y1 + (y2 - y1) * t;
        const grains = [];
        for (let g = 0; g < 6; g++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * r * 0.92;
          grains.push([Math.cos(ang) * rad, Math.sin(ang) * rad, 1.6 + Math.random() * 2.4]);
        }
        mirrors.forEach((m) => {
          const p = toMirror(m, cx, cy);
          paintCtx.globalAlpha = 0.28;
          paintCtx.beginPath();
          paintCtx.arc(p.x, p.y, r, 0, Math.PI * 2);
          paintCtx.fill();
          paintCtx.globalAlpha = 0.55;
          grains.forEach(([ox, oy, dotSize]) => {
            paintCtx.fillRect(p.x + ox * m.fx, p.y + oy * m.fy, dotSize, dotSize);
          });
        });
      }
    } else if (tool === 'spray') {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.max(1, Math.ceil(dist / 10));
      const radius = sz.spray / 2;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const cx = x1 + (x2 - x1) * t;
        const cy = y1 + (y2 - y1) * t;
        const c = state.isRainbow ? getStrokeColor(true) : color;
        const dots = [];
        for (let d = 0; d < 14; d++) {
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * radius;
          const star = d % 5 === 0;
          dots.push([
            Math.cos(ang) * rad,
            Math.sin(ang) * rad,
            star ? 3.2 + Math.random() * 2.2 : 1.5 + Math.random() * 2.2,
            star ? 0.9 : 0.45 + Math.random() * 0.4,
          ]);
        }
        paintCtx.fillStyle = c;
        mirrors.forEach((m) => {
          const p = toMirror(m, cx, cy);
          dots.forEach(([ox, oy, dotR, alpha]) => {
            paintCtx.globalAlpha = alpha;
            paintCtx.beginPath();
            paintCtx.arc(p.x + ox * m.fx, p.y + oy * m.fy, dotR, 0, Math.PI * 2);
            paintCtx.fill();
          });
        });
      }
    } else if (tool === 'trail') {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const shapeSize = sz.trail;
      const gap = sz.trailGap;
      const gentleTilt = state.trailId === 'heart' || state.trailId === 'cloud' || state.trailId === 'sun';
      const stampTrailMark = (mx, my) => {
        const c = state.isRainbow ? getStrokeColor(true) : color;
        const rot = gentleTilt ? (Math.random() - 0.5) * 0.45 : (Math.random() - 0.5) * 1.1;
        mirrors.forEach((m) => {
          const p = toMirror(m, mx, my);
          paintCtx.save();
          paintCtx.translate(p.x, p.y);
          paintCtx.scale(m.fx, m.fy);
          window.KidArt.drawShape(paintCtx, state.trailId, 0, 0, shapeSize, c, true, rot);
          paintCtx.restore();
        });
      };

      if (dist < 1) {
        stampTrailMark(x1, y1);
        state.trailDist = 0;
      } else {
        let traveled = gap - state.trailDist;
        while (traveled <= dist) {
          const t = traveled / dist;
          stampTrailMark(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t);
          traveled += gap;
        }
        state.trailDist = dist - (traveled - gap);
      }
    }

    paintCtx.restore();
  }

  function stampDot(x, y) {
    const color = getStrokeColor(true);
    drawBrushSegment(x, y, x + 0.1, y + 0.1, state.tool, color, state.sizeKey);
    pushHistory();
    if (state.tool === 'spray' || state.tool === 'trail') window.KidSound.sparkle();
    else window.KidSound.pop();
  }

  // Fast scanline flood fill with color tolerance (supports Mirror Mode in one undo step!)
  function fillRegionInData(data, startX, startY, fr, fg, fb, fa) {
    const x0 = clamp(Math.floor(startX), 0, CANVAS_W - 1);
    const y0 = clamp(Math.floor(startY), 0, CANVAS_H - 1);

    const startIdx = (y0 * CANVAS_W + x0) * 4;
    const sr = data[startIdx];
    const sg = data[startIdx + 1];
    const sb = data[startIdx + 2];
    const sa = data[startIdx + 3];
    const tolerance = 32;

    if (
      Math.abs(sr - fr) <= 6 &&
      Math.abs(sg - fg) <= 6 &&
      Math.abs(sb - fb) <= 6 &&
      Math.abs(sa - fa) <= 6
    ) {
      return false;
    }

    function matches(idx) {
      return (
        Math.abs(data[idx] - sr) <= tolerance &&
        Math.abs(data[idx + 1] - sg) <= tolerance &&
        Math.abs(data[idx + 2] - sb) <= tolerance &&
        Math.abs(data[idx + 3] - sa) <= tolerance
      );
    }

    const visited = new Uint8Array(CANVAS_W * CANVAS_H);
    const stack = [[x0, y0]];

    while (stack.length > 0) {
      const [cx, cy] = stack.pop();
      let left = cx;
      while (left >= 0 && !visited[cy * CANVAS_W + left] && matches((cy * CANVAS_W + left) * 4)) {
        left--;
      }
      left++;
      let right = cx;
      while (right < CANVAS_W && !visited[cy * CANVAS_W + right] && matches((cy * CANVAS_W + right) * 4)) {
        right++;
      }
      right--;

      for (let x = left; x <= right; x++) {
        const pos = cy * CANVAS_W + x;
        visited[pos] = 1;
        const pIdx = pos * 4;
        data[pIdx] = fr;
        data[pIdx + 1] = fg;
        data[pIdx + 2] = fb;
        data[pIdx + 3] = fa;

        if (cy > 0 && !visited[(cy - 1) * CANVAS_W + x] && matches(((cy - 1) * CANVAS_W + x) * 4)) {
          stack.push([x, cy - 1]);
        }
        if (cy < CANVAS_H - 1 && !visited[(cy + 1) * CANVAS_W + x] && matches(((cy + 1) * CANVAS_W + x) * 4)) {
          stack.push([x, cy + 1]);
        }
      }
    }
    return true;
  }

  function floodFillAt(startX, startY, fillHex) {
    const imgData = paintCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    const [fr, fg, fb, fa] = hexToRgba(fillHex);
    const points = getMirrorTransforms(startX, startY);
    let filled = false;
    points.forEach((p) => {
      if (fillRegionInData(imgData.data, p.x, p.y, fr, fg, fb, fa)) {
        filled = true;
      }
    });
    if (!filled) return;

    paintCtx.putImageData(imgData, 0, 0);
    mergePlaced();
    pushHistory();
    window.KidSound.fill();
  }

  // ---------------- ACTIVE ITEM (FLOATING SHAPE / STICKER) ----------------
  function drawItemToContext(ctx, item) {
    const fx = item.fx || 1;
    const fy = item.fy || 1;
    const drawAt = (px, py) => {
      if (item.type === 'shape') {
        window.KidArt.drawShape(ctx, item.id, px, py, item.size, item.color, item.filled, item.rotation, item.sx, item.sy);
      } else if (item.type === 'sticker' && window.KidStamps.has(item.id)) {
        window.KidStamps.draw(ctx, item.id, px, py, item.size, item.rotation, item.sx, item.sy);
      } else if (item.type === 'sticker') {
        window.KidArt.drawSticker(ctx, item.id, px, py, item.size, item.color, item.rotation, item.sx, item.sy);
      }
    };
    if (fx === 1 && fy === 1) {
      drawAt(item.x, item.y);
    } else {
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.scale(fx, fy);
      drawAt(0, 0);
      ctx.restore();
    }
  }

  function createActiveItem(type, id, x, y, sizeOverride = null) {
    commitActiveItem(true);
    const size = sizeOverride || SIZES[state.sizeKey].item;
    const item = {
      type,
      id,
      x: clamp(x, 40, CANVAS_W - 40),
      y: clamp(y, 40, CANVAS_H - 40),
      size: clamp(size, 40, 480),
      sx: 1,
      sy: 1,
      color: getStrokeColor(true),
      filled: state.shapeFilled,
      rotation: 0,
    };
    // Sticky repeats the last shape just as it was left, so a stretched box makes a row of bricks
    if (type === 'shape' && state.shapeSticky && state.lastShape && state.lastShape.id === id) {
      Object.assign(item, state.lastShape);
    }
    state.activeItem = item;
    state.justPicked = false;
    state.buddy = { x: item.x, y: item.y };
    if (type === 'shape') setShapePicked(true);
    updateUI();
    updateHistoryButtons();
    renderOverlay();
    window.KidSound.stamp();
  }

  function setShapePicked(picked) {
    if (state.shapePicked === picked) return;
    state.shapePicked = picked;
    if (state.tool === 'shape') buildContextTray();
  }

  // Wiggle the shape row to show where to pick the next one
  function nudgeTray() {
    contextTray.classList.remove('nudge');
    void contextTray.offsetWidth; // restart the animation
    contextTray.classList.add('nudge');
  }

  function commitActiveItem(saveUndo = true) {
    if (!state.activeItem) return;
    const { from, before, ...item } = state.activeItem;
    if (before && baseUrl) {
      // Picked up earlier: back into the pile at the same height
      state.placed = [...state.placed.slice(0, from), item, ...state.placed.slice(from)];
      repaintPlaced();
      if (JSON.stringify(item) === JSON.stringify(before)) saveUndo = false; // nothing to undo
    } else {
      if (!state.placed.length) {
        baseCtx.drawImage(paintCanvas, 0, 0);
        baseUrl = snapshotCanvas();
      }
      const additions = [item];
      if (state.mirror !== 'off') {
        getMirrorTransforms(item.x, item.y).slice(1).forEach((m) => {
          if (Math.hypot(m.x - item.x, m.y - item.y) > 4) {
            additions.push(getMirroredItem(item, m));
          }
        });
      }
      state.placed = [...state.placed, ...additions];
      additions.forEach((a) => drawItemToContext(paintCtx, a));
    }
    if (item.type === 'shape') {
      const { id, size, sx, sy, rotation, fx, fy } = item;
      state.lastShape = { id, size, sx, sy, rotation };
      if (fx === -1) state.lastShape.fx = -1;
      if (fy === -1) state.lastShape.fy = -1;
      setShapePicked(state.shapeSticky); // one per pick, unless Sticky is on
    }
    state.activeItem = null;
    if (saveUndo) {
      pushHistory();
    }
    updateUI();
    updateHistoryButtons();
    renderOverlay();
  }

  // ---------------- PICKING PLACED SHAPES BACK UP ----------------
  // The page as it was before the shapes in state.placed went on top
  const baseCanvas = document.createElement('canvas');
  baseCanvas.width = CANVAS_W;
  baseCanvas.height = CANVAS_H;
  const baseCtx = baseCanvas.getContext('2d');
  let baseUrl = null;

  function repaintPlaced() {
    paintCtx.drawImage(baseCanvas, 0, 0);
    state.placed.forEach((item) => drawItemToContext(paintCtx, item));
  }

  // From here on the placed shapes are just part of the picture
  function mergePlaced() {
    state.placed = [];
    baseUrl = null;
  }

  const probe = document.createElement('canvas');
  const probeCtx = probe.getContext('2d', { willReadFrequently: true });
  // Is any of the item's paint within `reach` of the point?
  function touchesPaint(item, pt, reach) {
    const span = reach * 2 + 1;
    probe.width = span; // also clears it
    probe.height = span;
    drawItemToContext(probeCtx, { ...item, x: item.x - pt.x + reach, y: item.y - pt.y + reach });
    const px = probeCtx.getImageData(0, 0, span, span).data;
    for (let i = 3; i < px.length; i += 4) {
      if (px[i] > 40) return true;
    }
    return false;
  }

  // The placed shape at this point (its place in state.placed), or -1 if a tap here shouldn't pick one up
  function findPlaced(pt) {
    const isItemTool = state.tool === 'shape' || state.tool === 'sticker';
    if (!isItemTool || state.justPicked || state.shapeSticky) return -1;
    const topmost = (test) => {
      for (let i = state.placed.length - 1; i >= 0; i--) {
        if (test(state.placed[i])) return i;
      }
      return -1;
    };
    let i = topmost((item) => isInItemBox(item, pt, 6) && touchesPaint(item, pt, 4));
    if (i < 0) i = topmost((item) => isInItemBox(item, pt, 24) && touchesPaint(item, pt, 20)); // a near miss
    // Inside an outline. But if a tap would add something here, let it: it may be going in the frame.
    if (i < 0 && state.tool === 'shape' && !state.shapePicked) i = topmost((item) => isInItemBox(item, pt, 0));
    return i;
  }

  function pickUp(i) {
    const before = state.placed[i];
    state.placed = state.placed.filter((_, n) => n !== i);
    state.activeItem = { ...before, from: i, before };
    state.buddy = { x: before.x, y: before.y };
    repaintPlaced();

    // Show the row it came from, with its kind marked
    state.tool = before.type;
    if (before.type === 'shape') {
      state.shapeId = before.id;
      state.shapeFilled = before.filled;
      state.shapePicked = true;
    } else if ([...window.KidArt.STICKERS, ...window.KidStamps.list()].some((st) => st.id === before.id)) {
      state.stickerId = before.id;
    }
    buildContextTray();
    updateUI();
    updateHistoryButtons();
    renderOverlay();
    window.KidSound.pop();
  }

  // Undo picking up. Returns whether the item had been changed.
  function putBack() {
    const { from, before, ...now } = state.activeItem;
    state.activeItem = null;
    state.placed = [...state.placed.slice(0, from), before, ...state.placed.slice(from)];
    repaintPlaced();
    if (before.type === 'shape') setShapePicked(state.shapeSticky);
    return JSON.stringify(now) !== JSON.stringify(before);
  }

  function isInItemBox(item, pt, margin, least = 0) {
    const box = getItemBox(item);
    // Turn the tap into the shape's own (unflipped, unrotated) space
    const fx = item.fx || 1;
    const fy = item.fy || 1;
    const cos = Math.cos(-item.rotation);
    const sin = Math.sin(-item.rotation);
    const dx = (pt.x - item.x) * fx;
    const dy = (pt.y - item.y) * fy;
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    return Math.abs(lx - box.cx) <= Math.max(least, box.hw + margin) && Math.abs(ly - box.cy) <= Math.max(least, box.hh + margin);
  }

  function hitTestActiveItem(pt) {
    return Boolean(state.activeItem) && isInItemBox(state.activeItem, pt, 8, 44);
  }

  // ---------------- SELECTION BOX + WIDTH / HEIGHT BUTTONS ----------------
  // Each shape or stamp fills a different part of its square, so measure what it
  // really covers (once per kind) as a fraction of its size.
  const itemBoundsCache = {};
  function getItemBounds(item) {
    const key = `${item.type}:${item.id}:${item.type === 'shape' && item.filled}`;
    if (itemBoundsCache[key]) return itemBoundsCache[key];
    const span = 160;
    const size = 100;
    const c = document.createElement('canvas');
    c.width = span;
    c.height = span;
    const cctx = c.getContext('2d', { willReadFrequently: true });
    drawItemToContext(cctx, { ...item, x: span / 2, y: span / 2, size, sx: 1, sy: 1, fx: 1, fy: 1, rotation: 0, color: '#000000' });
    const px = cctx.getImageData(0, 0, span, span).data;
    let l = span, t = span, r = 0, b = 0;
    for (let y = 0; y < span; y++) {
      for (let x = 0; x < span; x++) {
        if (px[(y * span + x) * 4 + 3] > 20) {
          l = Math.min(l, x);
          r = Math.max(r, x + 1);
          t = Math.min(t, y);
          b = Math.max(b, y + 1);
        }
      }
    }
    const f = (v) => (v - span / 2) / size;
    itemBoundsCache[key] = { l: f(l), t: f(t), r: f(r), b: f(b) };
    return itemBoundsCache[key];
  }

  // The dashed box in the item's own space: centre (cx, cy), half width and half height
  function getItemBox(item) {
    const b = getItemBounds(item);
    const w = item.size * item.sx;
    const h = item.size * item.sy;
    const pad = 9;
    return {
      cx: ((b.l + b.r) / 2) * w,
      cy: ((b.t + b.b) / 2) * h,
      hw: Math.max(26, ((b.r - b.l) / 2) * w + pad),
      hh: Math.max(26, ((b.b - b.t) / 2) * h + pad),
    };
  }

  // One button press: never past the limit, and never a jump the wrong way
  function stepWithin(value, delta, min, max) {
    return delta > 0 ? Math.max(value, Math.min(value + delta, max)) : Math.min(value, Math.max(value + delta, min));
  }

  const STRETCH_STEP = 28;
  const STRETCH_LIMITS = { sx: [44, 1100], sy: [44, 740] };

  function stretchedSide(item, axis, delta) {
    const [min, max] = STRETCH_LIMITS[axis];
    return stepWithin(item.size * item[axis], delta, min, max);
  }

  function stretchActive(axis, delta) {
    const item = state.activeItem;
    if (!item) return;
    item[axis] = stretchedSide(item, axis, delta) / item.size;
    renderOverlay();
    window.KidSound.click();
  }

  function placeStretchButtons() {
    const item = state.activeItem;
    const show = Boolean(item) && !(state.isDrawing && state.hasMoved);
    Object.values(stretchBtns).forEach((b) => b.classList.toggle('hidden', !show));
    if (!show) return;

    const stageRect = canvasStage.getBoundingClientRect();
    const overlayRect = overlayCanvas.getBoundingClientRect();
    const barRect = activeItemBar.getBoundingClientRect();
    const border = 4; // the canvas frame border
    const scale = (overlayRect.width - border * 2) / CANVAS_W;
    const box = getItemBox(item);
    const fx = item.fx || 1;
    const fy = item.fy || 1;
    const cos = Math.cos(item.rotation);
    const sin = Math.sin(item.rotation);
    const center = {
      x: overlayRect.left - stageRect.left + border + (item.x + fx * (box.cx * cos - box.cy * sin)) * scale,
      y: overlayRect.top - stageRect.top + border + (item.y + fy * (box.cx * sin + box.cy * cos)) * scale,
    };
    const R = 20; // button radius
    const GAP = 22; // each button's distance from the middle of its edge
    const NEAR = 52; // on small shapes, stay this far out so nothing overlaps

    const bar = {
      l: barRect.left - stageRect.left,
      r: barRect.right - stageRect.left,
      t: barRect.top - stageRect.top,
      b: barRect.bottom - stageRect.top,
    };
    const placed = [];

    // A button needs to be on the stage, off the floating bar, and clear of the other buttons
    const isFree = (p) => {
      if (p.x < R || p.x > stageRect.width - R || p.y < R || p.y > stageRect.height - R) return false;
      const nearX = clamp(p.x, bar.l, bar.r);
      const nearY = clamp(p.y, bar.t, bar.b);
      if (Math.hypot(p.x - nearX, p.y - nearY) < R) return false;
      return placed.every((o) => Math.hypot(p.x - o.x, p.y - o.y) >= GAP * 2 - 2);
    };

    // along = direction the edge runs, out = direction from the middle to the edge
    const placePair = (minusBtn, plusBtn, along, out, half) => {
      const sideways = Math.abs(along.x) >= Math.abs(along.y) - 1e-6;
      // Plus goes on the right, or on top
      const flip = sideways ? along.x < 0 : along.y > 0;
      const a = flip ? { x: -along.x, y: -along.y } : along;
      const pairAt = (mid) => [
        { x: mid.x - a.x * GAP, y: mid.y - a.y * GAP },
        { x: mid.x + a.x * GAP, y: mid.y + a.y * GAP },
      ];
      // Best is the middle of the lower (or left) edge, then the middle of the edge across from it
      const usual = sideways ? (out.y >= 0 ? 1 : -1) : (out.x <= 0 ? 1 : -1);
      const dist = Math.max(half * scale, NEAR);
      const mids = [usual, -usual].map((side) => ({
        x: center.x + out.x * dist * side,
        y: center.y + out.y * dist * side,
      }));
      let spot = mids.find((mid) => pairAt(mid).every(isFree));
      if (!spot) {
        // Both are blocked (huge shape, or near the bar): use the closest clear place
        let bestCost = Infinity;
        for (let y = R; y <= stageRect.height - R; y += 8) {
          for (let x = R; x <= stageRect.width - R; x += 8) {
            const cost = Math.min(...mids.map((m) => Math.hypot(x - m.x, y - m.y)));
            if (cost < bestCost && pairAt({ x, y }).every(isFree)) {
              bestCost = cost;
              spot = { x, y };
            }
          }
        }
      }
      const pair = pairAt(spot || mids[0]);
      placed.push(...pair);
      [minusBtn, plusBtn].forEach((btn, i) => {
        btn.style.left = `${pair[i].x}px`;
        btn.style.top = `${pair[i].y}px`;
      });
    };

    placePair(stretchBtns.narrower, stretchBtns.wider, { x: fx * cos, y: fy * sin }, { x: -fx * sin, y: fy * cos }, box.hh);
    placePair(stretchBtns.shorter, stretchBtns.taller, { x: -fx * sin, y: fy * cos }, { x: fx * cos, y: fy * sin }, box.hw);

    const stuck = (axis, delta) => Math.abs(stretchedSide(item, axis, delta) - item.size * item[axis]) < 0.5;
    stretchBtns.narrower.disabled = stuck('sx', -STRETCH_STEP);
    stretchBtns.wider.disabled = stuck('sx', STRETCH_STEP);
    stretchBtns.shorter.disabled = stuck('sy', -STRETCH_STEP);
    stretchBtns.taller.disabled = stuck('sy', STRETCH_STEP);
  }

  // ---------------- OVERLAY RENDER (Buddy cursor + active item selection) ----------------
  // The target is big while it's still, so it's easy to spot, and small while it moves
  const spot = { x: 600, y: 400, still: true, grow: 1, timer: 0, frame: 0 };
  const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function animateTarget() {
    if (spot.frame) return;
    const step = () => {
      spot.frame = 0;
      const goal = spot.still ? 1 : 0;
      const speed = lessMotion.matches ? 1 : spot.still ? 0.09 : 0.3;
      spot.grow = goal > spot.grow ? Math.min(goal, spot.grow + speed) : Math.max(goal, spot.grow - speed);
      renderOverlay();
      if (spot.grow !== goal) animateTarget();
    };
    spot.frame = requestAnimationFrame(step);
  }

  function drawTarget({ x, y }) {
    if (Math.hypot(x - spot.x, y - spot.y) > 0.5) {
      spot.x = x;
      spot.y = y;
      spot.still = false;
      clearTimeout(spot.timer);
      spot.timer = setTimeout(() => {
        spot.still = true;
        animateTarget();
      }, 350);
      animateTarget();
    }

    const px = CANVAS_W / (overlayCanvas.clientWidth || CANVAS_W); // canvas units per screen pixel
    const isItemTool = state.tool === 'shape' || state.tool === 'sticker';
    const toolSize = isItemTool ? 28 : Math.max(14, (SIZES[state.sizeKey][state.tool] || 22) / 2 + 6);
    const small = Math.max(toolSize, 9 * px);
    // Radius grows a little with the screen: about 20 pixels on a phone or iPad, 32 on a big iMac
    const big = Math.max(small, 20 * px, CANVAS_W * 0.02);
    const ease = spot.grow * spot.grow * (3 - 2 * spot.grow);
    const ring = small + (big - small) * ease;
    const line = 2 * px + ring * 0.085 * ease;
    const color = state.stickyDown ? '#7E22CE' : '#DB2777';

    const trace = () => {
      overlayCtx.beginPath();
      overlayCtx.arc(0, 0, ring, 0, Math.PI * 2);
      const from = ring - (3 + 2 * ease) * px;
      const to = ring + (3 + 4 * ease) * px;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        overlayCtx.moveTo(dx * from, dy * from);
        overlayCtx.lineTo(dx * to, dy * to);
      });
      overlayCtx.stroke();
    };

    overlayCtx.save();
    overlayCtx.translate(x, y);
    overlayCtx.lineCap = 'round';
    // White underneath, so it shows up on any color
    overlayCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    overlayCtx.lineWidth = line + 3 * px;
    trace();
    overlayCtx.strokeStyle = color;
    overlayCtx.lineWidth = line;
    trace();

    // Inner dot showing selected color
    overlayCtx.beginPath();
    overlayCtx.arc(0, 0, (3 + 2 * ease) * px, 0, Math.PI * 2);
    overlayCtx.fillStyle = state.tool === 'eraser' ? '#FFFFFF' : state.isRainbow ? '#A855F7' : state.color;
    overlayCtx.fill();
    overlayCtx.lineWidth = 2 * px;
    overlayCtx.strokeStyle = '#1F2937';
    overlayCtx.stroke();
    overlayCtx.restore();
    // Subtle mirror dots so kids can see where the matching paint will appear
    if (state.mirror !== 'off') {
      const mirrors = getMirrorTransforms(x, y).slice(1);
      overlayCtx.save();
      mirrors.forEach((m) => {
        if (Math.hypot(m.x - x, m.y - y) < 6) return;
        overlayCtx.beginPath();
        overlayCtx.arc(m.x, m.y, Math.max(6 * px, ring * 0.55), 0, Math.PI * 2);
        overlayCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        overlayCtx.lineWidth = 3.5 * px;
        overlayCtx.stroke();
        overlayCtx.strokeStyle = 'rgba(13, 148, 136, 0.85)';
        overlayCtx.lineWidth = 2 * px;
        overlayCtx.setLineDash([4 * px, 4 * px]);
        overlayCtx.stroke();
        overlayCtx.setLineDash([]);
      });
      overlayCtx.restore();
    }
  }

  function renderOverlay() {
    overlayCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawMirrorGuides();

    // Draw active floating shape or sticker (plus live mirrored twins) with soft highlight ring
    if (state.activeItem) {
      const item = state.activeItem;
      if (state.mirror !== 'off' && !item.before) {
        getMirrorTransforms(item.x, item.y).slice(1).forEach((m) => {
          if (Math.hypot(m.x - item.x, m.y - item.y) <= 4) return;
          overlayCtx.save();
          overlayCtx.globalAlpha = 0.72;
          drawItemToContext(overlayCtx, getMirroredItem(item, m));
          overlayCtx.restore();
        });
      }
      drawItemToContext(overlayCtx, item);

      const box = getItemBox(item);
      const fx = item.fx || 1;
      const fy = item.fy || 1;
      const left = box.cx - box.hw;
      const right = box.cx + box.hw;
      const top = box.cy - box.hh;
      const bottom = box.cy + box.hh;
      overlayCtx.save();
      overlayCtx.translate(item.x, item.y);
      overlayCtx.scale(fx, fy);
      overlayCtx.rotate(item.rotation);
      overlayCtx.strokeStyle = '#2563EB';
      overlayCtx.lineWidth = 4;
      overlayCtx.setLineDash([10, 8]);
      overlayCtx.strokeRect(left, top, box.hw * 2, box.hh * 2);
      overlayCtx.setLineDash([]);
      // Friendly corner dots
      overlayCtx.fillStyle = '#FFFFFF';
      [[left, top], [right, top], [left, bottom], [right, bottom]].forEach(([cx, cy]) => {
        overlayCtx.beginPath();
        overlayCtx.arc(cx, cy, 8, 0, Math.PI * 2);
        overlayCtx.fill();
        overlayCtx.stroke();
      });
      overlayCtx.restore();
    }

    // A faint box around a placed shape says the mouse can pick it up
    if (state.mouse && !state.isDrawing && !hitTestActiveItem(state.mouse)) {
      const item = state.placed[findPlaced(state.mouse)];
      if (item) {
        const box = getItemBox(item);
        overlayCtx.save();
        overlayCtx.translate(item.x, item.y);
        overlayCtx.scale(item.fx || 1, item.fy || 1);
        overlayCtx.rotate(item.rotation);
        overlayCtx.strokeStyle = 'rgba(37, 99, 235, 0.55)';
        overlayCtx.lineWidth = 3;
        overlayCtx.setLineDash([6, 8]);
        overlayCtx.strokeRect(box.cx - box.hw, box.cy - box.hh, box.hw * 2, box.hh * 2);
        overlayCtx.restore();
      }
    }

    // Only one target shows at a time: around the mouse while it's over the page, else the Paint Buddy
    if (state.mouse) {
      if (!hitTestActiveItem(state.mouse)) drawTarget(state.mouse);
    } else if (!state.activeItem && (state.easyMode || state.stickyDown)) {
      drawTarget(state.buddy);
    }

    // Show/hide floating mini action bar
    if (state.activeItem) {
      activeItemBar.classList.remove('hidden');
    } else {
      activeItemBar.classList.add('hidden');
    }
    placeStretchButtons();
  }

  // ---------------- POINTER EVENTS ----------------
  function getCanvasPoint(e) {
    const rect = paintCanvas.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - rect.left) / rect.width) * CANVAS_W, 0, CANVAS_W),
      y: clamp(((e.clientY - rect.top) / rect.height) * CANVAS_H, 0, CANVAS_H),
    };
  }

  paintCanvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    paintCanvas.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e);
    state.mouse = e.pointerType === 'mouse' ? pt : null;
    state.buddy = { x: pt.x, y: pt.y };
    state.hasMoved = false;

    // Fill bucket is always a single tap
    if (state.tool === 'fill') {
      commitActiveItem(true);
      floodFillAt(pt.x, pt.y, getStrokeColor(true));
      renderOverlay();
      return;
    }

    // Shapes & Stickers: tap to place OR grab existing active item
    if (state.tool === 'shape' || state.tool === 'sticker') {
      if (hitTestActiveItem(pt)) {
        state.isDrawing = true;
        state.dragMode = 'move-item';
        state.itemDragOffset = { x: pt.x - state.activeItem.x, y: pt.y - state.activeItem.y };
        return;
      }
      if (findPlaced(pt) >= 0) {
        commitActiveItem(true);
        pickUp(findPlaced(pt)); // looked up again, since setting one down can change the order
        state.isDrawing = true;
        state.dragMode = 'move-item';
        state.dragStart = pt;
        state.itemDragOffset = { x: pt.x - state.activeItem.x, y: pt.y - state.activeItem.y };
        return;
      }
      // Tapping away from a shape, or anything picked up, sets it down without starting another
      // (Sticky does start one)
      if (state.activeItem && !state.shapeSticky && (state.tool === 'shape' || state.activeItem.before)) {
        commitActiveItem(true);
        window.KidSound.stamp();
        return;
      }
      if (state.tool === 'shape' && !state.shapePicked) {
        nudgeTray();
        renderOverlay(); // the target still moves here, ready for Add Shape!
        return;
      }
      // Single click places a crisp shape/sticker immediately (no dragging needed!),
      // and if they DO drag, it smoothly grows the shape!
      const id = state.tool === 'shape' ? state.shapeId : state.stickerId;
      createActiveItem(state.tool, id, pt.x, pt.y);
      state.isDrawing = true;
      if (state.tool === 'shape' && state.shapeSticky && state.lastShape) {
        // A repeated shape keeps its size, so a wobbly tap or a drag slides it into place
        state.dragMode = 'move-item';
        state.itemDragOffset = { x: pt.x - state.activeItem.x, y: pt.y - state.activeItem.y };
        return;
      }
      state.dragMode = 'place-item';
      state.dragStart = pt;
      return;
    }

    // Sticky "No-Hold" brush mode: tap once to put brush down, move without holding, tap again to lift!
    if (state.stickyBrush) {
      if (state.stickyDown) {
        state.stickyDown = false;
        state.lastPt = null;
        pushHistory();
        updateUI();
        renderOverlay();
      } else {
        commitActiveItem(true);
        state.stickyDown = true;
        state.lastPt = pt;
        const c = getStrokeColor(true);
        drawBrushSegment(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, state.tool, c, state.sizeKey);
        window.KidSound.pop();
        updateUI();
        renderOverlay();
      }
      return;
    }

    // Normal freehand draw (click & drag OR single tap dot)
    commitActiveItem(true);
    state.isDrawing = true;
    state.dragMode = 'draw';
    state.lastPt = pt;
    const c = getStrokeColor(true);
    drawBrushSegment(pt.x, pt.y, pt.x + 0.1, pt.y + 0.1, state.tool, c, state.sizeKey);
    renderOverlay();
  });

  paintCanvas.addEventListener('pointermove', (e) => {
    const pt = getCanvasPoint(e);
    if (e.pointerType === 'mouse') state.mouse = pt;

    // Sticky brush: moves smoothly with NO button held!
    if (state.stickyBrush && state.stickyDown && !['fill', 'shape', 'sticker'].includes(state.tool)) {
      const from = state.lastPt || pt;
      const c = getStrokeColor(true);
      drawBrushSegment(from.x, from.y, pt.x, pt.y, state.tool, c, state.sizeKey);
      state.lastPt = pt;
      state.buddy = { x: pt.x, y: pt.y };
      renderOverlay();
      return;
    }

    if (!state.isDrawing) {
      // Just hovering: the target follows the mouse, while the Paint Buddy stays put for the arrows
      if (state.mouse) renderOverlay();
      return;
    }

    state.hasMoved = true;

    if (state.dragMode === 'draw') {
      const from = state.lastPt || pt;
      const c = getStrokeColor(true);
      drawBrushSegment(from.x, from.y, pt.x, pt.y, state.tool, c, state.sizeKey);
      state.lastPt = pt;
      state.buddy = { x: pt.x, y: pt.y };
      renderOverlay();
    } else if (state.dragMode === 'move-item' && state.activeItem) {
      // Tapping to pick something up shouldn't nudge it
      if (state.dragStart && Math.hypot(pt.x - state.dragStart.x, pt.y - state.dragStart.y) < 10) return;
      state.dragStart = null;
      state.activeItem.x = clamp(pt.x - state.itemDragOffset.x, 30, CANVAS_W - 30);
      state.activeItem.y = clamp(pt.y - state.itemDragOffset.y, 30, CANVAS_H - 30);
      state.buddy = { x: state.activeItem.x, y: state.activeItem.y };
      renderOverlay();
    } else if (state.dragMode === 'place-item' && state.activeItem && state.dragStart) {
      const dist = Math.hypot(pt.x - state.dragStart.x, pt.y - state.dragStart.y);
      if (dist > 28) {
        state.activeItem.size = clamp(dist * 2, 48, 460);
        renderOverlay();
      }
    }
  });

  function endPointerStroke() {
    if (!state.isDrawing) return;
    if (state.dragMode === 'draw') {
      pushHistory();
      if (!state.hasMoved) {
        if (state.tool === 'spray' || state.tool === 'trail') window.KidSound.sparkle();
        else window.KidSound.pop();
      }
    }
    state.isDrawing = false;
    state.dragMode = null;
    state.lastPt = null;
    state.dragStart = null;
    state.trailDist = 0;
    renderOverlay();
  }

  paintCanvas.addEventListener('pointerup', endPointerStroke);
  paintCanvas.addEventListener('pointercancel', endPointerStroke);
  paintCanvas.addEventListener('pointerleave', () => {
    if (!state.mouse) return;
    state.mouse = null;
    renderOverlay();
  });

  // ---------------- EASY BUTTON ACTIONS ----------------
  function performMainEasyAction() {
    if (state.activeItem) {
      commitActiveItem(true);
      window.KidSound.stamp();
      return;
    }
    const { x, y } = state.buddy;
    if (state.tool === 'shape') {
      createActiveItem('shape', state.shapeId, x, y);
    } else if (state.tool === 'sticker') {
      createActiveItem('sticker', state.stickerId, x, y);
    } else if (state.tool === 'fill') {
      floodFillAt(x, y, getStrokeColor(true));
    } else {
      stampDot(x, y);
    }
    renderOverlay();
  }

  function nudgeByDirection(dir, multiplier = 1) {
    const step = (state.activeItem ? 32 : SIZES[state.sizeKey].step) * multiplier;
    let dx = 0;
    let dy = 0;
    if (dir === 'up') dy = -step;
    if (dir === 'down') dy = step;
    if (dir === 'left') dx = -step;
    if (dir === 'right') dx = step;

    if (state.activeItem) {
      state.activeItem.x = clamp(state.activeItem.x + dx, 30, CANVAS_W - 30);
      state.activeItem.y = clamp(state.activeItem.y + dy, 30, CANVAS_H - 30);
      state.buddy = { x: state.activeItem.x, y: state.activeItem.y };
      renderOverlay();
      return;
    }

    const oldX = state.buddy.x;
    const oldY = state.buddy.y;
    const newX = clamp(oldX + dx, 24, CANVAS_W - 24);
    const newY = clamp(oldY + dy, 24, CANVAS_H - 24);
    state.buddy = { x: newX, y: newY };

    const paintable = ['brush', 'crayon', 'spray', 'trail', 'eraser'].includes(state.tool);
    if (paintable && state.arrowPaint) {
      const c = getStrokeColor(true);
      drawBrushSegment(oldX, oldY, newX, newY, state.tool, c, state.sizeKey);
      state.dirtyHistory = true;
    }
    renderOverlay();
  }

  function finishArrowPaintHistory() {
    state.trailDist = 0;
    if (state.dirtyHistory) {
      state.dirtyHistory = false;
      pushHistory();
    }
  }

  function jumpToSpot(spotIdx) {
    const spot = QUICK_SPOTS[spotIdx];
    if (!spot) return;

    if (state.activeItem) {
      state.activeItem.x = spot.x;
      state.activeItem.y = spot.y;
      state.buddy = { x: spot.x, y: spot.y };
      renderOverlay();
      window.KidSound.pop();
      return;
    }

    state.buddy = { x: spot.x, y: spot.y };

    if (state.tool === 'shape') {
      createActiveItem('shape', state.shapeId, spot.x, spot.y);
    } else if (state.tool === 'sticker') {
      createActiveItem('sticker', state.stickerId, spot.x, spot.y);
    } else if (state.tool === 'fill') {
      floodFillAt(spot.x, spot.y, getStrokeColor(true));
    } else if (state.arrowPaint && state.tool !== 'eraser') {
      stampDot(spot.x, spot.y);
    } else {
      window.KidSound.click();
    }
    renderOverlay();
  }

  // Fun One-Tap Magic Buttons!
  function magicWave() {
    commitActiveItem(true);
    state.trailDist = 0;
    const startX = clamp(state.buddy.x - 190, 60, CANVAS_W - 420);
    const baseY = clamp(state.buddy.y, 110, CANVAS_H - 110);
    const tool = ['shape', 'sticker', 'fill'].includes(state.tool) ? 'brush' : state.tool;
    let prevX = startX;
    let prevY = baseY;
    if (tool === 'trail') {
      drawBrushSegment(startX, baseY, startX + 0.1, baseY + 0.1, tool, getStrokeColor(true), state.sizeKey);
    }
    for (let i = 1; i <= 48; i++) {
      const t = i / 48;
      const nx = startX + t * 380;
      const ny = baseY + Math.sin(t * Math.PI * 4) * 58;
      const c = getStrokeColor(true);
      drawBrushSegment(prevX, prevY, nx, ny, tool, c, state.sizeKey);
      prevX = nx;
      prevY = ny;
    }
    state.trailDist = 0;
    state.buddy = { x: prevX, y: prevY };
    pushHistory();
    renderOverlay();
    window.KidSound.sparkle();
  }

  function magicSwirl() {
    commitActiveItem(true);
    state.trailDist = 0;
    const cx = state.buddy.x;
    const cy = state.buddy.y;
    const tool = ['shape', 'sticker', 'fill'].includes(state.tool) ? 'brush' : state.tool;
    let prevX = cx;
    let prevY = cy;
    for (let i = 1; i <= 70; i++) {
      const t = i / 70;
      const ang = t * Math.PI * 5;
      const rad = t * 135;
      const nx = clamp(cx + Math.cos(ang) * rad, 25, CANVAS_W - 25);
      const ny = clamp(cy + Math.sin(ang) * rad, 25, CANVAS_H - 25);
      const c = getStrokeColor(true);
      drawBrushSegment(prevX, prevY, nx, ny, tool, c, state.sizeKey);
      prevX = nx;
      prevY = ny;
    }
    state.trailDist = 0;
    pushHistory();
    renderOverlay();
    window.KidSound.sparkle();
  }

  function magicSplash() {
    commitActiveItem(true);
    const cx = state.buddy.x;
    const cy = state.buddy.y;
    const blobs = [];
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 190;
      blobs.push({
        ox: Math.cos(ang) * dist,
        oy: Math.sin(ang) * dist,
        rad: 8 + Math.random() * 28,
        color: state.isRainbow ? hslToHex(Math.random() * 360, 90, 56) : getStrokeColor(false),
        alpha: 0.72 + Math.random() * 0.28,
      });
    }
    const mirrors = getMirrorTransforms(cx, cy);
    mergePlaced();
    paintCtx.save();
    mirrors.forEach((m) => {
      blobs.forEach((b) => {
        paintCtx.fillStyle = b.color;
        paintCtx.globalAlpha = b.alpha;
        paintCtx.beginPath();
        paintCtx.arc(
          clamp(m.x + b.ox * m.fx, 12, CANVAS_W - 12),
          clamp(m.y + b.oy * m.fy, 12, CANVAS_H - 12),
          b.rad,
          0,
          Math.PI * 2
        );
        paintCtx.fill();
      });
    });
    paintCtx.restore();
    pushHistory();
    renderOverlay();
    window.KidSound.sparkle();
  }

  function magicPaintWholePage() {
    commitActiveItem(true);
    const bg = getStrokeColor(false);
    mergePlaced();
    paintCtx.fillStyle = bg;
    paintCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    if (currentPage()) {
      currentPage().bgColor = bg;
    }
    pushHistory();
    renderOverlay();
    window.KidSound.fill();
  }

  // ---------------- UI BUILDING ----------------
  function buildColorPalette() {
    colorPaletteEl.innerHTML = '';
    window.KidArt.COLORS.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch';
      btn.dataset.color = c.value;
      btn.title = c.label;
      btn.setAttribute('aria-label', c.label);
      if (c.value === 'rainbow') {
        btn.classList.add('swatch-rainbow');
      } else {
        btn.style.background = c.value;
        if (c.id === 'white') btn.classList.add('swatch-white');
      }
      if (c.shades) wireShades(btn, c);
      else btn.addEventListener('click', () => pickColor(c.value));
      colorPaletteEl.appendChild(btn);
    });
  }

  function pickColor(value) {
    state.isRainbow = value === 'rainbow';
    if (!state.isRainbow) {
      state.color = value;
      customColorInput.value = value.toLowerCase();
    }
    // Recolor floating shape immediately for instant joy!
    if (state.activeItem) {
      state.activeItem.color = getStrokeColor(true);
      renderOverlay();
    }
    if (state.tool === 'eraser') {
      setTool('brush');
    } else {
      if (state.tool === 'trail') buildContextTray();
      updateUI();
    }
    window.KidSound.click();
  }

  // ---------------- MORE SHADES ----------------
  // Lingering on a color means "close, but not quite": offer 7 similar ones just above it.
  // A mouse lingers by resting on the color, a finger by holding it.
  const SHADE_HOVER_MS = 650;
  const SHADE_AFTER_CLICK_MS = 1200; // they just chose this one, so be in less of a hurry
  const SHADE_HOLD_MS = 450;
  const SHADE_LEAVE_MS = 450; // time to get from the color up to its shades
  let shadesFor = null; // the color whose shades are showing
  let shadesByTouch = false;
  let shadesScroll = 0; // where the color bar was scrolled to when they opened
  let shadeOpenTimer = 0;
  let shadeCloseTimer = 0;

  function wireShades(btn, c) {
    let held = false;
    const openIn = (ms) => {
      clearTimeout(shadeOpenTimer);
      shadeOpenTimer = setTimeout(() => openShades(btn, c, false), ms);
    };
    btn.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      if (shadesFor === c) clearTimeout(shadeCloseTimer);
      else openIn(SHADE_HOVER_MS);
    });
    btn.addEventListener('pointerdown', (e) => {
      held = false;
      clearTimeout(shadeOpenTimer);
      if (e.pointerType === 'mouse') return;
      shadeOpenTimer = setTimeout(() => {
        // A slow press still picks the color, then offers the shades too
        held = true;
        pickColor(c.value);
        openShades(btn, c, true);
      }, SHADE_HOLD_MS);
    });
    btn.addEventListener('pointerup', (e) => {
      clearTimeout(shadeOpenTimer);
      if (e.pointerType === 'mouse' && shadesFor !== c) openIn(SHADE_AFTER_CLICK_MS);
    });
    btn.addEventListener('pointercancel', () => clearTimeout(shadeOpenTimer));
    btn.addEventListener('pointerleave', (e) => {
      clearTimeout(shadeOpenTimer);
      if (e.pointerType !== 'touch' && shadesFor === c && !shadesByTouch) closeShadesSoon();
    });
    btn.addEventListener('contextmenu', (e) => e.preventDefault()); // holding a finger down can open a menu
    btn.addEventListener('click', () => {
      if (!held) pickColor(c.value);
      held = false;
    });
  }

  function openShades(btn, c, byTouch) {
    clearTimeout(shadeCloseTimer);
    shadesFor = c;
    shadesByTouch = byTouch;
    shadesScroll = colorPaletteEl.parentElement.scrollLeft;
    shadeBar.innerHTML = '';
    shadeBar.setAttribute('aria-label', `More like ${c.label}`);
    c.shades.forEach((value, i) => {
      const shade = document.createElement('button');
      shade.type = 'button';
      shade.className = 'shade-swatch';
      shade.dataset.color = value;
      shade.style.background = value;
      shade.setAttribute('aria-label', `${c.label} shade ${i + 1}`);
      shade.addEventListener('click', () => {
        pickColor(value);
        if (shadesByTouch) closeShadesSoon(); // a mouse closes it by moving away
      });
      shadeBar.appendChild(shade);
    });
    shadeBar.classList.remove('hidden');
    markColors();

    // Just above the color bar, centered on the color but never off the screen
    const at = btn.getBoundingClientRect();
    const row = colorPaletteEl.parentElement.getBoundingClientRect();
    const w = shadeBar.offsetWidth;
    const middle = at.left + at.width / 2;
    const left = clamp(middle - w / 2, 8, Math.max(8, window.innerWidth - w - 8));
    shadeBar.style.left = `${left}px`;
    shadeBar.style.top = `${row.top - shadeBar.offsetHeight - 10}px`;
    shadeBar.style.setProperty('--tip', `${clamp(middle - left, 22, w - 22)}px`);
  }

  function closeShades() {
    clearTimeout(shadeOpenTimer);
    clearTimeout(shadeCloseTimer);
    shadesFor = null;
    shadeBar.classList.add('hidden');
  }

  function closeShadesSoon() {
    clearTimeout(shadeCloseTimer);
    shadeCloseTimer = setTimeout(closeShades, SHADE_LEAVE_MS);
  }

  // Ring the color in use. For a shade, ring the color it came from and show the shade as a dot on it.
  function markColors() {
    const now = state.isRainbow ? 'rainbow' : state.color.toLowerCase();
    const isNow = (value) => value.toLowerCase() === now;
    window.KidArt.COLORS.forEach((c, i) => {
      const sw = colorPaletteEl.children[i];
      const shade = (c.shades || []).find(isNow);
      sw.classList.toggle('is-active', isNow(c.value) || !!shade);
      sw.classList.toggle('has-shade', !!shade);
      sw.style.setProperty('--shade', shade || 'transparent');
    });
    shadeBar.querySelectorAll('.shade-swatch').forEach((sw) => {
      sw.classList.toggle('is-active', isNow(sw.dataset.color));
    });
  }

  function pickStamp(id) {
    state.stickerId = id;
    if (state.activeItem && state.activeItem.type === 'sticker') {
      state.activeItem.id = id;
      renderOverlay();
    }
    state.justPicked = !state.activeItem;
    buildContextTray();
    updateUI();
    window.KidSound.click();
  }

  // ---------------- HOMEMADE STAMPS ----------------
  let stampDraft = null; // the cut-out drawing waiting for "Make It!"
  let stampToDelete = null;

  function showStampPreview(boxId, picture) {
    const box = document.getElementById(boxId);
    box.innerHTML = '';
    box.appendChild(picture);
  }

  function buildMakeStampTile() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'context-item-btn make-stamp-btn';
    btn.title = 'Turn your drawing into a stamp';
    const plus = document.createElement('span');
    plus.className = 'make-stamp-plus';
    plus.setAttribute('aria-hidden', 'true');
    plus.textContent = '+';
    const lbl = document.createElement('span');
    lbl.textContent = 'Make My Own';
    btn.append(plus, lbl);
    btn.addEventListener('click', openMakeStamp);
    return btn;
  }

  function buildMyStampTile(st) {
    const wrap = document.createElement('div');
    wrap.className = 'my-stamp';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'context-item-btn';
    if (state.stickerId === st.id) btn.classList.add('is-active');
    const img = document.createElement('img');
    img.src = st.dataUrl;
    img.alt = '';
    const lbl = document.createElement('span');
    lbl.textContent = st.name;
    btn.append(img, lbl);
    btn.addEventListener('click', () => pickStamp(st.id));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'my-stamp-del';
    del.textContent = '✕';
    del.title = `Throw away ${st.name}`;
    del.setAttribute('aria-label', del.title);
    del.addEventListener('click', () => {
      stampToDelete = st;
      const big = document.createElement('img');
      big.src = st.dataUrl;
      big.alt = st.name;
      showStampPreview('delete-stamp-preview', big);
      openModal(modalDeleteStamp);
      window.KidSound.click();
    });
    wrap.append(btn, del);
    return wrap;
  }

  function openMakeStamp() {
    commitActiveItem(true); // a shape still being placed is part of the drawing
    const full = window.KidStamps.list().length >= window.KidStamps.MAX_STAMPS;
    stampDraft = full ? null : window.KidStamps.cutOut(paintCanvas, hexToRgba(currentPage()?.bgColor || '#FFFFFF'));

    const title = document.getElementById('make-stamp-title');
    const text = document.getElementById('make-stamp-text');
    const preview = document.getElementById('make-stamp-preview');
    if (full) {
      title.textContent = 'Your stamp box is full!';
      text.textContent = 'Tap the ✕ on one of your stamps to make room for a new one.';
    } else if (stampDraft) {
      title.textContent = 'Make this a stamp?';
      text.textContent = 'This is everything on your page.';
      showStampPreview('make-stamp-preview', stampDraft);
    } else {
      title.textContent = 'Draw your stamp first!';
      text.textContent = 'Draw anything you like on the page, then come back and tap Make My Own.';
    }
    preview.classList.toggle('hidden', !stampDraft);
    document.getElementById('btn-stamp-make').classList.toggle('hidden', !stampDraft);
    document.getElementById('btn-stamp-new-page').classList.toggle('hidden', !stampDraft);
    document.getElementById('btn-stamp-cancel').textContent = stampDraft ? 'Not Yet' : 'OK!';
    openModal(modalMakeStamp);
    window.KidSound.click();
  }

  async function makeStamp() {
    if (!stampDraft) return;
    const draft = stampDraft;
    stampDraft = null; // a second quick tap does nothing
    const { stamp, saved } = await window.KidStamps.add(draft);
    closeAllModals();
    if (state.tool !== 'sticker') setTool('sticker');
    state.stickerId = stamp.id;
    state.justPicked = true;
    buildContextTray();
    contextTray.scrollLeft = 0;
    updateUI();
    hintText.textContent = saved
      ? 'Your stamp is ready! Tap the page to use it!'
      : 'Your stamp is ready! (It will go away when you close KidPaint.)';
    window.KidSound.sparkle();
  }

  async function deleteStamp() {
    const st = stampToDelete;
    if (!st) return;
    stampToDelete = null;
    // One that's still being placed stays on the page
    if (state.activeItem && state.activeItem.id === st.id) commitActiveItem(true);
    if (state.stickerId === st.id) state.stickerId = 'smile';
    const gone = window.KidStamps.remove(st.id);
    closeAllModals();
    buildContextTray();
    updateUI();
    window.KidSound.clear();
    await gone;
  }

  function buildContextTray() {
    // Rebuilding the same row shouldn't scroll it back to the start
    const keepScroll = contextTray.dataset.tool === state.tool ? contextTray.scrollLeft : 0;
    contextTray.dataset.tool = state.tool;
    fillContextTray();
    contextTray.scrollLeft = keepScroll;
  }

  // Off: one shape per pick. On: every tap on the page adds another.
  function buildStickyTile() {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'context-item-btn sticky-shape-btn';
    btn.classList.toggle('is-on', state.shapeSticky);
    btn.setAttribute('aria-pressed', String(state.shapeSticky));
    btn.setAttribute('aria-label', 'Sticky');
    btn.title = 'Keep adding the same shape with every tap';
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" width="30" height="36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 15.5V22"/>
        <path d="M8.5 2.5h7l-1 6.5 3.5 4v2.5H6V13l3.5-4z" fill="#F472B6" fill-opacity="0.6"/>
      </svg>
      <span>${state.shapeSticky ? 'Sticky ON' : 'Sticky'}</span>`;
    btn.addEventListener('click', () => {
      state.shapeSticky = !state.shapeSticky;
      state.justPicked = false;
      if (state.shapeSticky) state.shapePicked = true; // carry on with the last shape
      buildContextTray();
      updateUI();
      window.KidSound.pop();
    });
    return btn;
  }

  function fillContextTray() {
    contextTray.innerHTML = '';
    if (state.tool === 'shape') {
      contextTray.classList.remove('hidden');
      contextTray.appendChild(buildStickyTile());
      window.KidArt.SHAPES.forEach((s) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'context-item-btn';
        if (state.shapePicked && state.shapeId === s.id) btn.classList.add('is-active');
        const icon = window.KidArt.makeIconCanvas((ctx, w, h) => {
          window.KidArt.drawShape(ctx, s.id, w / 2, h / 2, 32, state.isRainbow ? '#EC4899' : state.color, state.shapeFilled, 0);
        }, 48, 36);
        const lbl = document.createElement('span');
        lbl.textContent = s.label;
        btn.appendChild(icon);
        btn.appendChild(lbl);
        btn.addEventListener('click', () => {
          // With Sticky on, the last shape is done: set it down and start on the new one
          if (state.shapeSticky) commitActiveItem(true);
          state.lastShape = null; // a fresh pick starts out plain
          state.shapeId = s.id;
          state.shapePicked = true;
          // If a shape is already active and kid picks another shape, swap it right away!
          if (state.activeItem && state.activeItem.type === 'shape') {
            state.activeItem.id = s.id;
            renderOverlay();
          }
          state.justPicked = !state.activeItem;
          buildContextTray();
          updateUI();
          window.KidSound.click();
        });
        contextTray.appendChild(btn);
      });
    } else if (state.tool === 'sticker') {
      contextTray.classList.remove('hidden');
      contextTray.appendChild(buildMakeStampTile());
      window.KidStamps.list().forEach((st) => contextTray.appendChild(buildMyStampTile(st)));
      window.KidArt.STICKERS.forEach((st) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'context-item-btn';
        if (state.stickerId === st.id) btn.classList.add('is-active');
        const icon = window.KidArt.makeIconCanvas((ctx, w, h) => {
          window.KidArt.drawSticker(ctx, st.id, w / 2, h / 2, 34, state.color, 0);
        }, 48, 36);
        const lbl = document.createElement('span');
        lbl.textContent = st.label;
        btn.appendChild(icon);
        btn.appendChild(lbl);
        btn.addEventListener('click', () => pickStamp(st.id));
        contextTray.appendChild(btn);
      });
    } else if (state.tool === 'trail') {
      contextTray.classList.remove('hidden');
      TRAIL_SHAPES.forEach((tr) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'context-item-btn';
        if (state.trailId === tr.id) btn.classList.add('is-active');
        const icon = window.KidArt.makeIconCanvas((ctx, w, h) => {
          const c = state.isRainbow ? '#EC4899' : state.color;
          window.KidArt.drawShape(ctx, tr.id, w * 0.28, h * 0.62, 16, c, true, -0.18);
          window.KidArt.drawShape(ctx, tr.id, w * 0.56, h * 0.44, 21, state.isRainbow ? '#FACC15' : c, true, 0.12);
          window.KidArt.drawShape(ctx, tr.id, w * 0.8, h * 0.56, 13, state.isRainbow ? '#38BDF8' : c, true, -0.1);
        }, 48, 36);
        const lbl = document.createElement('span');
        lbl.textContent = tr.label;
        btn.appendChild(icon);
        btn.appendChild(lbl);
        btn.addEventListener('click', () => {
          state.trailId = tr.id;
          state.trailDist = 0;
          buildContextTray();
          updateUI();
          window.KidSound.click();
        });
        contextTray.appendChild(btn);
      });
    } else {
      contextTray.classList.add('hidden');
    }
  }

  function buildNewPageModal() {
    const paperGrid = document.getElementById('paper-color-grid');
    paperGrid.innerHTML = '';
    window.KidArt.PAPERS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'starter-tile';
      const preview = document.createElement('span');
      preview.className = 'starter-preview';
      preview.style.background = p.color;
      const lbl = document.createElement('span');
      lbl.textContent = p.label;
      btn.appendChild(preview);
      btn.appendChild(lbl);
      btn.addEventListener('click', () => {
        createNewPage({ name: p.label, bgColor: p.color });
        closeAllModals();
      });
      paperGrid.appendChild(btn);
    });

    const coloringGrid = document.getElementById('coloring-grid');
    coloringGrid.innerHTML = '';
    window.KidArt.COLORING_PAGES.forEach((cp) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'starter-tile';
      const preview = window.KidArt.makeIconCanvas((ctx, w, h) => {
        window.KidArt.drawColoringPage(ctx, cp.id, w, h);
      }, 180, 120);
      preview.className = 'starter-preview';
      const lbl = document.createElement('span');
      lbl.textContent = cp.label;
      btn.appendChild(preview);
      btn.appendChild(lbl);
      btn.addEventListener('click', () => {
        createNewPage({ name: cp.label, coloringId: cp.id });
        closeAllModals();
      });
      coloringGrid.appendChild(btn);
    });
  }

  function renderPagesGallery() {
    commitActiveItem(true); // so a shape that's still selected shows up too
    rememberPage();
    pagesGallery.innerHTML = '';
    state.pages.forEach((p, idx) => {
      const card = document.createElement('div');
      card.className = 'page-card';
      if (idx === state.currentPageIndex) card.classList.add('is-current');

      const thumbBtn = document.createElement('button');
      thumbBtn.type = 'button';
      thumbBtn.className = 'page-thumb-btn';
      thumbBtn.title = `Open ${p.name}`;
      const img = document.createElement('img');
      img.src = p.dataUrl;
      img.alt = p.name;
      thumbBtn.appendChild(img);
      thumbBtn.addEventListener('click', () => {
        switchToPage(idx);
        closeAllModals();
      });

      const footer = document.createElement('div');
      footer.className = 'page-card-footer';
      const name = document.createElement('span');
      name.className = 'page-card-name';
      name.textContent = idx === state.currentPageIndex ? `★ ${p.name}` : p.name;

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'page-del-btn';
      del.textContent = state.pages.length > 1 ? 'Delete' : 'Clear';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        deletePage(idx);
      });

      footer.appendChild(name);
      footer.appendChild(del);
      card.appendChild(thumbBtn);
      card.appendChild(footer);
      pagesGallery.appendChild(card);
    });
  }

  function setTool(tool) {
    if (state.tool !== tool) {
      commitActiveItem(true);
      state.lastShape = null;
      state.shapeSticky = false; // so Sticky never surprises anyone later
    }
    state.tool = tool;
    state.justPicked = false;
    state.shapePicked = true;
    state.stickyDown = false;
    state.trailDist = 0;
    buildContextTray();
    updateUI();
    renderOverlay();
    window.KidSound.click();
  }

  function updateUI() {
    // Active tool button
    document.querySelectorAll('.tool-btn[data-tool]').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.tool === state.tool);
    });

    // No-Hold sticky button
    btnSticky.classList.toggle('is-active', state.stickyBrush);
    btnSticky.setAttribute('aria-pressed', String(state.stickyBrush));

    // Mirror buttons
    document.querySelectorAll('.mirror-btn').forEach((b) => {
      const on = b.dataset.mirror === state.mirror;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });

    // Size buttons
    document.querySelectorAll('.size-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.size === state.sizeKey);
    });

    // Color swatches
    markColors();

    // Easy Mode toggle & panel visibility
    btnEasyMode.classList.toggle('is-on', state.easyMode);
    btnEasyMode.setAttribute('aria-pressed', String(state.easyMode));
    btnEasyMode.querySelector('.toggle-text').innerHTML = `Easy Buttons: <strong>${state.easyMode ? 'ON' : 'OFF'}</strong>`;
    easyPad.classList.toggle('hidden', !state.easyMode);

    // Sound toggle
    window.KidSound.setEnabled(state.soundOn);
    btnSound.classList.toggle('is-on', state.soundOn);
    btnSound.setAttribute('aria-pressed', String(state.soundOn));

    // Canvas cursor
    canvasStage.classList.remove('cursor-cross', 'cursor-pointer', 'cursor-move');
    if (state.tool === 'fill') canvasStage.classList.add('cursor-pointer');
    else if (state.activeItem) canvasStage.classList.add('cursor-move');
    else canvasStage.classList.add('cursor-cross');

    // Update Easy Pad contextual controls
    const isItemTool = state.tool === 'shape' || state.tool === 'sticker';
    itemControlsCard.classList.toggle('hidden', !(isItemTool || state.activeItem));
    easyFillStyle.textContent = state.shapeFilled ? 'Filled ■' : 'Outline □';
    easyFillStyle.classList.toggle('hidden', state.tool === 'sticker' || (state.activeItem && state.activeItem.type === 'sticker'));

    if (state.activeItem) {
      easyMainIcon.textContent = '✓';
      easyMainLabel.textContent = 'Keep Shape!';
      const homemade = window.KidStamps.has(state.activeItem.id); // keeps the colors it was drawn with
      easyPadSub.textContent = homemade ? 'Move, stretch, or turn it!' : 'Move, resize, or tap a color!';
      dpadLabel.textContent = 'Move Shape';
      spotLabel.textContent = 'Move to Spot';
      if (state.shapeSticky) hintText.textContent = 'Sticky is on! Tap the page to add another!';
      else if (homemade) hintText.textContent = 'Tap arrows to move, + and − to stretch, or press ✓ Keep!';
      else hintText.textContent = 'Tap arrows to move, tap any color to change it, or press ✓ Keep!';
    } else if (state.tool === 'shape') {
      easyMainIcon.textContent = '＋';
      easyMainLabel.textContent = 'Add Shape!';
      easyPadSub.textContent = 'One click drops a shape!';
      dpadLabel.textContent = 'Move Spot';
      spotLabel.textContent = 'Stamp at Spot';
      if (state.shapeSticky) hintText.textContent = 'Sticky is on! Every tap on the page adds a shape!';
      else if (state.shapePicked) hintText.textContent = 'Pick a shape below, then tap the page OR press Add Shape!';
      else hintText.textContent = state.placed.length ? 'Pick a shape to add another, or tap one on the page to move it!' : 'Pick a shape to add another!';
    } else if (state.tool === 'sticker') {
      easyMainIcon.textContent = '★';
      easyMainLabel.textContent = 'Add Stamp!';
      easyPadSub.textContent = 'One click drops a stamp!';
      dpadLabel.textContent = 'Move Spot';
      spotLabel.textContent = 'Stamp at Spot';
      hintText.textContent = state.placed.length && !state.justPicked
        ? 'Tap the page to stamp again, or tap a stamp to move it!'
        : 'Pick a stamp below, then tap the page OR press Add Stamp!';
    } else if (state.tool === 'fill') {
      easyMainIcon.textContent = '▣';
      easyMainLabel.textContent = 'Fill Here!';
      easyPadSub.textContent = 'Tap inside any shape!';
      dpadLabel.textContent = 'Move Spot';
      spotLabel.textContent = 'Fill at Spot';
      hintText.textContent = 'Tap inside any space to color it all at once!';
    } else if (state.tool === 'eraser') {
      easyMainIcon.textContent = '◯';
      easyMainLabel.textContent = 'Erase Spot!';
      easyPadSub.textContent = 'Use arrows to erase!';
      dpadLabel.textContent = 'Move & Erase';
      spotLabel.textContent = 'Jump to Spot';
      hintText.textContent = state.stickyBrush ? 'No-Hold ON: Tap once to start erasing, tap again to stop!' : 'Tap arrows or drag to erase mistakes!';
    } else if (state.tool === 'spray') {
      easyMainIcon.textContent = '✦';
      easyMainLabel.textContent = 'Sparkle!';
      easyPadSub.textContent = 'Tap for confetti sparkles!';
      dpadLabel.textContent = 'Move & Spray';
      spotLabel.textContent = 'Sparkle Spot';
      hintText.textContent = state.stickyBrush ? 'No-Hold ON: Tap once to start, move mouse, tap to stop!' : 'Tap arrows or the page for sparkly paint!';
    } else if (state.tool === 'trail') {
      easyMainIcon.textContent = '★';
      easyMainLabel.textContent = 'Trail Pop!';
      easyPadSub.textContent = 'Paint a trail of shapes!';
      dpadLabel.textContent = 'Move & Trail';
      spotLabel.textContent = 'Trail at Spot';
      hintText.textContent = state.stickyBrush
        ? 'No-Hold ON: Tap once to start trailing shapes, tap again to stop!'
        : 'Pick a trail below, then paint, use arrows, or hit Wave or Swirl!';
    } else {
      easyMainIcon.textContent = '●';
      easyMainLabel.textContent = state.tool === 'crayon' ? 'Crayon Dab!' : 'Paint Dot!';
      easyPadSub.textContent = 'No dragging needed!';
      dpadLabel.textContent = 'Move & Paint';
      spotLabel.textContent = 'Dot at Spot';
      hintText.textContent = state.stickyBrush
        ? (state.stickyDown ? 'Brush is DOWN — move around to paint, tap again to lift!' : 'No-Hold ON: Click ONCE to start painting (no holding!).')
        : 'Tap to paint, or use the big Easy Buttons on the right!';
    }
  }

  // ---------------- MODALS ----------------
  function openModal(el) {
    closeAllModals();
    el.classList.remove('hidden');
  }

  function closeAllModals() {
    allModals.forEach((m) => m.classList.add('hidden'));
  }

  // ---------------- EVENT WIRING ----------------
  function wireEvents() {
    // Tool buttons
    document.querySelectorAll('.tool-btn[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => setTool(btn.dataset.tool));
    });

    // No-Hold sticky brush toggle
    btnSticky.addEventListener('click', () => {
      state.stickyBrush = !state.stickyBrush;
      state.stickyDown = false;
      state.lastPt = null;
      if (state.stickyBrush && ['shape', 'sticker', 'fill'].includes(state.tool)) {
        state.tool = 'brush';
        state.shapeSticky = false;
        buildContextTray();
      }
      updateUI();
      renderOverlay();
      window.KidSound.pop();
    });

    // Mirror buttons
    document.querySelectorAll('.mirror-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.mirror = btn.dataset.mirror;
        updateUI();
        renderOverlay();
        if (state.mirror === '2') hintText.textContent = 'Butterfly Mirror is ON! Everything you draw copies to the other side!';
        else if (state.mirror === '4') hintText.textContent = 'Snowflake Mirror is ON! Try drawing, stamping, or hitting Wave or Swirl!';
        window.KidSound.pop();
      });
    });

    // Size buttons
    document.querySelectorAll('.size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sizeKey = btn.dataset.size;
        if (state.activeItem) {
          state.activeItem.size = SIZES[state.sizeKey].item;
          renderOverlay();
        } else if (state.lastShape) {
          state.lastShape.size = SIZES[state.sizeKey].item;
        }
        updateUI();
        window.KidSound.click();
      });
    });

    // Custom color picker
    // Shades stay open while the mouse is on them, and close when anything else is tapped
    shadeBar.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(shadeOpenTimer);
      clearTimeout(shadeCloseTimer);
    });
    shadeBar.addEventListener('pointerleave', (e) => {
      if (e.pointerType !== 'touch') closeShadesSoon();
    });
    document.addEventListener('pointerdown', (e) => {
      if (shadesFor && !shadeBar.contains(e.target) && !colorPaletteEl.contains(e.target)) closeShades();
    }, true);
    const paletteRow = colorPaletteEl.parentElement;
    paletteRow.addEventListener('scroll', () => {
      // A picked color swells a little, which can shift the row by a hair: that's not scrolling
      if (shadesFor && Math.abs(paletteRow.scrollLeft - shadesScroll) > 6) closeShades();
    });
    window.addEventListener('resize', closeShades);

    customColorInput.addEventListener('input', (e) => {
      state.isRainbow = false;
      state.color = e.target.value;
      if (state.activeItem) {
        state.activeItem.color = state.color;
        renderOverlay();
      }
      if (state.tool === 'eraser') state.tool = 'brush';
      updateUI();
    });

    // Top bar
    btnNewPage.addEventListener('click', () => {
      openModal(modalNewPage);
      window.KidSound.click();
    });
    document.getElementById('close-new-page').addEventListener('click', closeAllModals);
    document.getElementById('btn-quick-blank').addEventListener('click', () => {
      createNewPage({ name: `Page ${state.pages.length + 1}`, bgColor: '#FFFFFF' });
      closeAllModals();
    });

    btnPages.addEventListener('click', () => {
      renderPagesGallery();
      openModal(modalPages);
      window.KidSound.click();
    });
    document.getElementById('close-pages').addEventListener('click', closeAllModals);
    document.getElementById('btn-pages-new').addEventListener('click', () => {
      openModal(modalNewPage);
    });

    btnUndo.addEventListener('click', undo);
    btnRedo.addEventListener('click', redo);

    btnClear.addEventListener('click', () => {
      openModal(modalClear);
      window.KidSound.click();
    });
    document.getElementById('btn-clear-cancel').addEventListener('click', closeAllModals);
    document.getElementById('btn-clear-confirm').addEventListener('click', () => {
      state.activeItem = null;
      mergePlaced();
      paintCtx.fillStyle = currentPage()?.bgColor || '#FFFFFF';
      paintCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      pushHistory();
      closeAllModals();
      updateUI();
      renderOverlay();
      window.KidSound.clear();
    });

    btnEasyMode.addEventListener('click', () => {
      state.easyMode = !state.easyMode;
      saveToStorage();
      updateUI();
      renderOverlay();
      window.KidSound.click();
    });

    btnSound.addEventListener('click', () => {
      state.soundOn = !state.soundOn;
      saveToStorage();
      updateUI();
      if (state.soundOn) window.KidSound.pop();
    });

    btnSave.addEventListener('click', () => {
      commitActiveItem(true);
      const link = document.createElement('a');
      const safeName = (currentPage()?.name || 'KidPaint').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
      link.download = `${safeName}.png`;
      link.href = snapshotCanvas();
      link.click();
      window.KidSound.newPage();
    });

    btnPrint.addEventListener('click', () => {
      commitActiveItem(true);
      window.print();
    });

    // Easy Pad main button
    easyMainAction.addEventListener('click', performMainEasyAction);

    // Arrow paint checkbox
    chkArrowPaint.addEventListener('change', (e) => {
      state.arrowPaint = e.target.checked;
    });

    // Direction pad (supports both single tap AND press-and-hold!)
    let holdTimer = null;
    let holdInterval = null;
    function stopHold() {
      clearTimeout(holdTimer);
      clearInterval(holdInterval);
      holdTimer = null;
      holdInterval = null;
      finishArrowPaintHistory();
    }

    document.querySelectorAll('.dpad-btn[data-dir]').forEach((btn) => {
      const dir = btn.dataset.dir;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        stopHold();
        nudgeByDirection(dir);
        holdTimer = setTimeout(() => {
          holdInterval = setInterval(() => nudgeByDirection(dir), 95);
        }, 280);
      });
      btn.addEventListener('pointerup', stopHold);
      btn.addEventListener('pointerleave', stopHold);
      btn.addEventListener('pointercancel', stopHold);
    });

    document.getElementById('dpad-center').addEventListener('click', () => {
      jumpToSpot(4); // Center
    });

    // Quick-place 9-spot buttons
    document.querySelectorAll('.spot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        jumpToSpot(Number(btn.dataset.spot));
      });
    });

    // Shape/sticker tweak controls (both right panel & floating mini bar)
    function resizeActive(delta) {
      if (state.activeItem) {
        const item = state.activeItem;
        // Keep a stretched shape's long side on the page and its short side visible
        const max = Math.min(480, STRETCH_LIMITS.sx[1] / item.sx, STRETCH_LIMITS.sy[1] / item.sy);
        const min = Math.max(44, 24 / Math.min(item.sx, item.sy));
        item.size = stepWithin(item.size, delta, min, max);
        renderOverlay();
        window.KidSound.click();
      } else {
        const order = ['small', 'medium', 'large'];
        const i = order.indexOf(state.sizeKey);
        const next = clamp(i + (delta > 0 ? 1 : -1), 0, 2);
        state.sizeKey = order[next];
        if (state.lastShape) state.lastShape.size = SIZES[state.sizeKey].item;
        updateUI();
        window.KidSound.click();
      }
    }

    function rotateActive(deg) {
      if (!state.activeItem) return;
      state.activeItem.rotation += (deg * Math.PI) / 180;
      renderOverlay();
      window.KidSound.click();
    }

    function flipActive(axis) {
      if (!state.activeItem) return;
      if (state.activeItem[axis] === -1) delete state.activeItem[axis];
      else state.activeItem[axis] = -1;
      renderOverlay();
      window.KidSound.click();
    }

    function copyActive() {
      if (!state.activeItem) return;
      const { from, before, ...copy } = state.activeItem;
      commitActiveItem(true);
      state.activeItem = {
        ...copy,
        x: clamp(copy.x + 56, 40, CANVAS_W - 40),
        y: clamp(copy.y + 36, 40, CANVAS_H - 40),
      };
      if (copy.type === 'shape') setShapePicked(true);
      state.buddy = { x: state.activeItem.x, y: state.activeItem.y };
      updateUI();
      updateHistoryButtons();
      renderOverlay();
      window.KidSound.stamp();
    }

    function deleteActive() {
      if (!state.activeItem) return;
      const { type, before } = state.activeItem;
      state.activeItem = null;
      if (before) {
        // It was part of the page, so Oops! can bring it back
        if (type === 'shape') setShapePicked(state.shapeSticky);
        pushHistory();
      }
      updateUI();
      updateHistoryButtons();
      renderOverlay();
      window.KidSound.undo();
    }

    document.getElementById('easy-smaller').addEventListener('click', () => resizeActive(-28));
    document.getElementById('easy-bigger').addEventListener('click', () => resizeActive(28));
    document.getElementById('easy-spin-left').addEventListener('click', () => rotateActive(-22.5));
    document.getElementById('easy-spin-right').addEventListener('click', () => rotateActive(22.5));
    document.getElementById('easy-flip-x').addEventListener('click', () => flipActive('fx'));
    document.getElementById('easy-flip-y').addEventListener('click', () => flipActive('fy'));
    document.getElementById('easy-copy').addEventListener('click', copyActive);
    document.getElementById('easy-keep').addEventListener('click', () => {
      commitActiveItem(true);
      window.KidSound.stamp();
    });
    document.getElementById('easy-remove').addEventListener('click', deleteActive);
    easyFillStyle.addEventListener('click', () => {
      state.shapeFilled = !state.shapeFilled;
      if (state.activeItem && state.activeItem.type === 'shape') {
        state.activeItem.filled = state.shapeFilled;
        renderOverlay();
      }
      buildContextTray();
      updateUI();
      window.KidSound.click();
    });

    // Homemade stamps
    document.getElementById('btn-stamp-cancel').addEventListener('click', closeAllModals);
    document.getElementById('btn-stamp-make').addEventListener('click', makeStamp);
    document.getElementById('btn-stamp-new-page').addEventListener('click', () => {
      closeAllModals();
      createNewPage({});
      setTool('brush');
      hintText.textContent = 'Draw your stamp here! Then tap Stamps and Make My Own.';
    });
    document.getElementById('btn-stamp-keep').addEventListener('click', closeAllModals);
    document.getElementById('btn-stamp-delete').addEventListener('click', deleteStamp);

    // Width / height buttons on the selection box
    stretchBtns.narrower.addEventListener('click', () => stretchActive('sx', -STRETCH_STEP));
    stretchBtns.wider.addEventListener('click', () => stretchActive('sx', STRETCH_STEP));
    stretchBtns.shorter.addEventListener('click', () => stretchActive('sy', -STRETCH_STEP));
    stretchBtns.taller.addEventListener('click', () => stretchActive('sy', STRETCH_STEP));

    // Floating bar
    document.getElementById('float-smaller').addEventListener('click', () => resizeActive(-28));
    document.getElementById('float-bigger').addEventListener('click', () => resizeActive(28));
    document.getElementById('float-rotate').addEventListener('click', () => rotateActive(22.5));
    document.getElementById('float-flip-x').addEventListener('click', () => flipActive('fx'));
    document.getElementById('float-flip-y').addEventListener('click', () => flipActive('fy'));
    document.getElementById('float-copy').addEventListener('click', copyActive);
    document.getElementById('float-stamp').addEventListener('click', () => {
      commitActiveItem(true);
      window.KidSound.stamp();
    });
    document.getElementById('float-delete').addEventListener('click', deleteActive);

    // Magic one-tap buttons
    document.getElementById('magic-wave').addEventListener('click', magicWave);
    document.getElementById('magic-loop').addEventListener('click', magicSwirl);
    document.getElementById('magic-splash').addEventListener('click', magicSplash);
    document.getElementById('magic-bg').addEventListener('click', magicPaintWholePage);

    // Close modals when clicking backdrop
    allModals.forEach((m) => {
      m.addEventListener('click', (e) => {
        if (e.target === m) closeAllModals();
      });
    });

    // Keyboard shortcuts (great for switch / accessibility use too!)
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') return;

      const modalOpen = allModals.some((m) => !m.classList.contains('hidden'));
      if (e.key === 'Escape') {
        if (modalOpen) closeAllModals();
        else if (shadesFor) closeShades();
        else if (state.activeItem) commitActiveItem(true);
        return;
      }
      if (modalOpen) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }

      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
        nudgeByDirection(map[e.key], e.shiftKey ? 2 : 1);
        return;
      }

      if ((e.key === ' ' || e.key === 'Enter') && e.target === document.body) {
        e.preventDefault();
        performMainEasyAction();
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.key.startsWith('Arrow')) {
        finishArrowPaintHistory();
      }
    });
  }

  // ---------------- RESPONSIVE CANVAS FRAME ----------------
  function fitCanvasFrame() {
    if (!canvasStage || !canvasFrame) return;
    const availW = Math.max(120, canvasStage.clientWidth - 4);
    const availH = Math.max(80, canvasStage.clientHeight - 4);
    const targetRatio = CANVAS_W / CANVAS_H;
    let w = availW;
    let h = w / targetRatio;
    if (h > availH) {
      h = availH;
      w = h * targetRatio;
    }
    canvasFrame.style.width = `${Math.floor(w)}px`;
    canvasFrame.style.height = `${Math.floor(h)}px`;
    renderOverlay(); // the target and stretch buttons are sized in screen pixels
  }

  // ---------------- ROOM FOR THE MAC'S DOCK ----------------
  // In full screen the Dock slides up over the bottom of the page whenever the mouse touches
  // the edge, and a page can't stop it. So leave a strip there for it to cover instead of the colors.
  let dockHeight = 80; // a typical Dock, until we can tell how tall this one is

  function leaveRoomForDock() {
    const mac = /^Mac/.test(navigator.platform) && !(navigator.maxTouchPoints > 1); // iPads say they're Macs too
    let room = 0;
    if (mac) {
      // While the Dock is showing, the space it takes up tells us its height
      const menuBar = screen.availTop > 0 && screen.availTop < 60 ? screen.availTop : 25;
      const taken = screen.height - screen.availHeight - menuBar;
      if (taken > 20 && taken < 200) dockHeight = taken;
      const dockOnSide = screen.width - screen.availWidth > 20;
      // Full screen, or as good as: with the Dock showing, a window can't get this tall.
      // (The 40 is for Macs with a camera notch, where full screen stops just below it.)
      const fullScreen = !!document.fullscreenElement || window.outerHeight >= screen.height - 40;
      if (fullScreen && !dockOnSide) room = clamp(dockHeight + 8, 60, 130);
    }
    document.querySelector('.app-shell').style.paddingBottom = room ? `${room}px` : '';
  }

  // Older Safari ignores gaps between flex items, so styles.css spaces them another way
  function checkFlexGap() {
    const box = document.createElement('div');
    box.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden';
    box.append(document.createElement('div'), document.createElement('div'));
    document.body.appendChild(box);
    const works = box.scrollHeight === 1;
    box.remove();
    document.documentElement.classList.toggle('no-flex-gap', !works);
  }

  // ---------------- BOOTSTRAP ----------------
  function init() {
    checkFlexGap();
    leaveRoomForDock();
    window.addEventListener('resize', () => {
      leaveRoomForDock();
      setTimeout(leaveRoomForDock, 700); // again once the full-screen animation has finished
    });
    buildColorPalette();
    buildNewPageModal();
    wireEvents();
    fitCanvasFrame();
    if (window.ResizeObserver) {
      new ResizeObserver(fitCanvasFrame).observe(canvasStage);
    } else {
      window.addEventListener('resize', fitCanvasFrame);
    }

    const loaded = loadFromStorage();
    if (loaded && currentPage()) {
      showPicture(currentPage(), () => {
        resetHistoryWithCurrent();
        updatePageBadge();
        buildContextTray();
        updateUI();
        renderOverlay();
      });
    } else {
      // Create a welcoming fresh blank page on first launch
      paintCtx.fillStyle = '#FFFFFF';
      paintCtx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      state.pages = [
        {
          id: `page_${Date.now()}`,
          name: 'Page 1',
          bgColor: '#FFFFFF',
          dataUrl: snapshotCanvas(),
        },
      ];
      state.currentPageIndex = 0;
      resetHistoryWithCurrent();
      saveToStorage();
      updatePageBadge();
      buildContextTray();
      updateUI();
      renderOverlay();
    }
  }

  init();
  window.KidStamps.load().then(() => {
    if (state.tool === 'sticker') buildContextTray();
  });
})();
