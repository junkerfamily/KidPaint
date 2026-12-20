// Homemade stamps for KidPaint: cuts a drawing out of its paper, and keeps the
// finished stamps in IndexedDB (separate from saved pages, so neither crowds out the other).
(function () {
  const DB_NAME = 'kidpaint_stamps';
  const STORE = 'stamps';
  const MAX_SIDE = 480; // longest side of a saved stamp, in pixels
  const MAX_STAMPS = 12;

  const images = new Map(); // stamp id -> loaded Image
  let stamps = []; // { id, name, num, dataUrl }, newest first

  // ---------------- STORAGE ----------------
  function withStore(mode, work) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open(DB_NAME, 1);
      open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction(STORE, mode);
        const req = work(tx.objectStore(STORE));
        tx.oncomplete = () => { db.close(); resolve(req.result); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }

  function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = dataUrl;
    });
  }

  async function load() {
    try {
      const saved = await withStore('readonly', (s) => s.getAll());
      const ready = [];
      for (const st of saved) {
        try {
          images.set(st.id, await loadImage(st.dataUrl));
          ready.push(st);
        } catch {
          // Skip a stamp whose picture can't be read
        }
      }
      const known = new Set(stamps.map((s) => s.id));
      stamps = stamps.concat(ready.filter((s) => !known.has(s.id))).sort((a, b) => b.num - a.num);
    } catch (err) {
      console.warn('Could not load homemade stamps:', err);
    }
    return stamps;
  }

  // Returns { stamp, saved }. If the browser won't store it, it still works until the page closes.
  async function add(canvas) {
    const num = stamps.reduce((n, s) => Math.max(n, s.num), 0) + 1;
    const stamp = {
      id: `mine_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `Mine ${num}`,
      num,
      dataUrl: canvas.toDataURL('image/png'),
    };
    images.set(stamp.id, await loadImage(stamp.dataUrl));
    stamps.unshift(stamp);
    let saved = true;
    try {
      await withStore('readwrite', (s) => s.put(stamp));
    } catch (err) {
      saved = false;
      console.warn('Could not save homemade stamp:', err);
    }
    return { stamp, saved };
  }

  async function remove(id) {
    stamps = stamps.filter((s) => s.id !== id);
    // Its picture stays loaded, for any copies already on a page that get picked up again
    try {
      await withStore('readwrite', (s) => s.delete(id));
    } catch (err) {
      console.warn('Could not delete homemade stamp:', err);
    }
  }

  // ---------------- CUT THE DRAWING OUT OF ITS PAPER ----------------
  // The paper is whatever color covers most of the page's edge
  function findPaper(d, w, h, fallback) {
    const counts = new Map();
    let total = 0;
    const look = (x, y) => {
      const i = (y * w + x) * 4;
      const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      counts.set(key, (counts.get(key) || 0) + 1);
      total++;
    };
    for (let x = 0; x < w; x++) { look(x, 0); look(x, h - 1); }
    for (let y = 1; y < h - 1; y++) { look(0, y); look(w - 1, y); }
    let best = 0;
    let key = 0;
    counts.forEach((n, k) => { if (n > best) { best = n; key = k; } });
    if (best < total * 0.35) return fallback;
    return [key >> 16, (key >> 8) & 255, key & 255];
  }

  // Returns a trimmed canvas with see-through paper, or null if there's nothing drawn
  function cutOut(source, paperFallback) {
    const w = source.width;
    const h = source.height;
    const img = source.getContext('2d').getImageData(0, 0, w, h);
    const d = img.data;
    const paper = findPaper(d, w, h, paperFallback);
    const away = new Uint8Array(w * h); // how different each pixel is from the paper
    for (let p = 0, i = 0; p < away.length; p++, i += 4) {
      away[p] = Math.max(Math.abs(d[i] - paper[0]), Math.abs(d[i + 1] - paper[1]), Math.abs(d[i + 2] - paper[2]));
    }

    // Flood in from the page edge, so paper-colored spots closed in by the drawing stay
    const TOLERANCE = 14;
    const gone = new Uint8Array(w * h);
    const stack = new Int32Array(w * h);
    let top = 0;
    const visit = (p) => {
      if (!gone[p] && away[p] <= TOLERANCE) {
        gone[p] = 1;
        stack[top++] = p;
      }
    };
    for (let x = 0; x < w; x++) { visit(x); visit((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { visit(y * w); visit(y * w + w - 1); }
    while (top > 0) {
      const p = stack[--top];
      const x = p % w;
      if (x > 0) visit(p - 1);
      if (x < w - 1) visit(p + 1);
      if (p >= w) visit(p - w);
      if (p < w * (h - 1)) visit(p + w);
    }

    // Edge pixels are part paint, part paper. Work out how much is paint, so no pale rim is left.
    const out = new ImageData(new Uint8ClampedArray(d), w, h);
    const o = out.data;
    let l = w, t = h, r = -1, b = -1, inked = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const p = y * w + x;
        const i = p * 4;
        if (gone[p]) {
          o[i + 3] = 0;
          continue;
        }
        let nearPaper = false;
        let strongest = p;
        for (let yy = Math.max(0, y - 2); yy <= Math.min(h - 1, y + 2); yy++) {
          for (let xx = Math.max(0, x - 2); xx <= Math.min(w - 1, x + 2); xx++) {
            const q = yy * w + xx;
            if (gone[q]) nearPaper = true;
            else if (away[q] > away[strongest]) strongest = q;
          }
        }
        if (nearPaper && away[strongest] > 0) {
          const s = strongest * 4;
          o[i] = d[s];
          o[i + 1] = d[s + 1];
          o[i + 2] = d[s + 2];
          o[i + 3] = Math.round(255 * Math.min(1, away[p] / away[strongest]));
        }
        if (o[i + 3] > 30) {
          inked++;
          if (x < l) l = x;
          if (x > r) r = x;
          if (y < t) t = y;
          if (y > b) b = y;
        }
      }
    }
    if (inked < 60) return null;

    const full = document.createElement('canvas');
    full.width = w;
    full.height = h;
    full.getContext('2d').putImageData(out, 0, 0);

    const cw = r - l + 1;
    const ch = b - t + 1;
    const scale = Math.min(1, MAX_SIDE / Math.max(cw, ch));
    const cut = document.createElement('canvas');
    cut.width = Math.max(1, Math.round(cw * scale));
    cut.height = Math.max(1, Math.round(ch * scale));
    const ctx = cut.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(full, l, t, cw, ch, 0, 0, cut.width, cut.height);
    return cut;
  }

  // ---------------- DRAWING ----------------
  function draw(ctx, id, x, y, size, rotation = 0, sx = 1, sy = 1) {
    const img = images.get(id);
    if (!img) return;
    const s = (size * 0.96) / Math.max(img.width, img.height);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(s * sx, s * sy);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  }

  window.KidStamps = {
    MAX_STAMPS,
    load,
    add,
    remove,
    cutOut,
    draw,
    has: (id) => images.has(id),
    list: () => stamps,
  };
})();
