/**
 * CloudBook OneNote Online-Parity Draw Tab, Ink Canvas & Interactive Ruler
 */
(function (global) {
  'use strict';

  const STORAGE_PREFIX = 'cloudbook_ink_';
  const SHORTHAND_COLORS = [
    { name: 'Black', hex: '#404040' }, { name: 'Blue', hex: '#1353ba' },
    { name: 'Dark Green', hex: '#167d1d' }, { name: 'Red', hex: '#c62938' }
  ];
  const PALETTE_COLORS = [
    '#c62a39', '#fa931e', '#ffcf1f', '#faf320', '#a4e617', '#167d1d', '#86ff57', '#3db7ff',
    '#1353ba', '#8152d1', '#fe72a5', '#904c15', '#404040', '#808080', '#c0c0c0', '#f3f2f1'
  ];
  const THICKNESSES = [1, 1.5, 2, 2.5, 4, 5, 6, 12, 16];
  const RULER_SNAP_PX = 18, RULER_W = 520, RULER_H = 72;

  const ICONS = {
    undo: `<svg class="w-4 h-4 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11"/></svg>`,
    caret: `<svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>`,
    type: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4l4 10 2-3.5 3.5-2L3 4z" fill="currentColor" stroke="none"/><path d="M12.5 18L15.5 9l3 9m-5-3h4M20.5 7.5v12M19 7.5h3M19 19.5h3"/></svg>`,
    lasso: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"><ellipse cx="10.5" cy="11.5" rx="7" ry="6.5" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2.2"/><path d="M17.5 14.5v6m-3-3h6" stroke="#22c55e" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    eraser: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-38 12 12)"><rect x="9" y="2.5" width="6" height="4" rx="1" fill="#f472b6" stroke="#be185d" stroke-width="1.1"/><rect x="9" y="6.5" width="6" height="2" fill="#94a3b8" stroke="#64748b" stroke-width="0.9"/><rect x="9" y="8.5" width="6" height="9" fill="#facc15" stroke="#ca8a04" stroke-width="1.1"/><polygon points="9,17.5 15,17.5 12,21.5" fill="#fde68a" stroke="#ca8a04" stroke-width="1"/></g></svg>`,
    pen: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3zm6-6-1.5-7.5L2 2l3.5 14.5L13 18l5-5zM2 2l7.6 7.6"/><circle cx="11" cy="11" r="1.5" fill="currentColor"/></svg>`,
    highlighter: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h6l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" fill="#facc15" fill-opacity="0.3"/><path d="M3 20h10" stroke="#facc15" stroke-width="2.2"/></svg>`,
    touch: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7c2.5-2.5 5 2 7.5-.5" stroke="#ef4444" stroke-width="2"/><path d="M10 13V6.5a1.5 1.5 0 0 1 3 0V11a1.5 1.5 0 0 1 3 0v1a1.5 1.5 0 0 1 3 0v2.5c0 3.5-2 6-5.5 6h-2c-2.2 0-3.5-1.2-4.7-3.4l-1.8-3.1a1.4 1.4 0 0 1 2.4-1.4L10 14" stroke="currentColor" stroke-width="1.5"/></svg>`,
    palette: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22a1 1 0 0 1-1-1v-.5a2.5 2.5 0 0 0-5 0c0 .6-.4 1-1 1a10 10 0 1 1 17-7.1c0 2.7-2.2 4.6-4.9 4.6H15a2 2 0 0 0-2 2v.5a1 1 0 0 1-1 1z"/><circle cx="7.5" cy="11.5" r="1.3" fill="#ef4444" stroke="none"/><circle cx="10.5" cy="7.5" r="1.3" fill="#eab308" stroke="none"/><circle cx="15" cy="7.5" r="1.3" fill="#22c55e" stroke="none"/><circle cx="17.5" cy="11" r="1.3" fill="#3b82f6" stroke="none"/></svg>`,
    thickness: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="#2563eb"><rect x="3" y="3.5" width="18" height="1.2" rx="0.6"/><rect x="3" y="7.5" width="18" height="2.2" rx="0.8"/><rect x="3" y="12.2" width="18" height="3.2" rx="1"/><rect x="3" y="17.5" width="18" height="4.4" rx="1.2"/></svg>`,
    ruler: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="1.5"/><path d="M7 6.5h3.5M7 10h2.2M7 13.5h3.5M7 17h2.2"/></svg>`
  };

  let tool = 'type', eraserMode = 'stroke', touchDraw = false, activeColor = '#404040', activeThickness = 2.5;
  let activeNoteKey = null, strokes = [], selectedIds = new Set();
  const historyByNote = Object.create(null);
  let canvas = null, ctx = null, resizeObs = null, rulerEl = null, pointerState = null, strokeSeq = 1;
  const ruler = { visible: false, x: 340, y: 240, angle: 0 };

  const ribbonApi = () => global.CloudBookRibbon;
  const isViewOnly = () => Boolean(ribbonApi()?.isViewOnly?.());
  const ensureEditAllowed = () => (ribbonApi() ? ribbonApi().ensureEditAllowed() : true);
  const cloneStrokes = (list) => list.map((s) => ({ ...s, points: s.points.map((p) => ({ x: p.x, y: p.y })) }));
  const getHistory = (key = activeNoteKey || getNoteKey()) => (historyByNote[key] || (historyByNote[key] = { undo: [], redo: [] }));
  const getWrapper = () => document.getElementById('editorScrollContainer')?.firstElementChild || null;

  const getNoteKey = () => {
    if (typeof currentActiveNoteKey !== 'undefined' && currentActiveNoteKey) return currentActiveNoteKey;
    try { return localStorage.getItem('cloudbook_active_note') || 'avl-trees'; } catch (e) { return 'avl-trees'; }
  };
  const pushUndo = (snapshot) => {
    const k = activeNoteKey || getNoteKey();
    const h = getHistory(k);
    h.undo.push(snapshot);
    if (h.undo.length > 50) h.undo.shift();
    h.redo.length = 0;
    global.recordUnifiedInkHistory?.(k);
    global.syncUndoRedoButtonsUi?.();
  };
  const loadNoteInk = (key) => { try { const p = JSON.parse(localStorage.getItem(STORAGE_PREFIX + key) || '[]'); return Array.isArray(p) ? p : []; } catch (e) { return []; } };
  const saveNoteInk = (key = activeNoteKey || getNoteKey()) => {
    try {
      if (!strokes.length) localStorage.removeItem(STORAGE_PREFIX + key);
      else localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(strokes));
    } catch (e) {}
    global.CloudBookSync?.persistNoteInk?.(key, strokes);
  };

  function attachOverlay(id, setupFn) {
    const wrapper = getWrapper();
    if (!wrapper) return null;
    if (getComputedStyle(wrapper).position === 'static') wrapper.style.position = 'relative';
    let el = document.getElementById(id);
    if (!el) { el = setupFn(); wrapper.appendChild(el); } else if (el.parentElement !== wrapper) wrapper.appendChild(el);
    return el;
  }

  function ensureCanvas() {
    const el = attachOverlay('cloudbookInkCanvas', () => {
      const c = document.createElement('canvas'); c.id = 'cloudbookInkCanvas';
      c.style.cssText = 'position:absolute;top:0;left:0;margin:0;z-index:15;pointer-events:none;touch-action:auto;';
      bindCanvasEvents(c); return c;
    });
    if (!el) return null;
    canvas = el; ctx = el.getContext('2d');
    if (!resizeObs && typeof ResizeObserver !== 'undefined') {
      let resizeRaf = 0;
      resizeObs = new ResizeObserver(() => {
        if (resizeRaf) return;
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = 0;
          resizeCanvas();
        });
      });
      resizeObs.observe(el.parentElement);
      const sc = document.getElementById('editorScrollContainer'); if (sc) resizeObs.observe(sc);
    }
    return el;
  }

  function resizeCanvas() {
    const wrapper = getWrapper(), sc = document.getElementById('editorScrollContainer');
    if (!canvas || !wrapper) return;
    const w = Math.max(wrapper.clientWidth, wrapper.scrollWidth, 1);
    const h = Math.max(wrapper.scrollHeight, wrapper.offsetHeight, sc ? sc.clientHeight - 2 : 400);
    const dpr = Math.min(global.devicePixelRatio || 1, 2), pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw; canvas.height = ph; canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    }
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    redraw();
  }

  function updateCanvasMode() {
    if (!canvas) return;
    const interactive = tool !== 'type' && !isViewOnly();
    canvas.style.pointerEvents = interactive ? 'auto' : 'none';
    canvas.style.touchAction = touchDraw ? 'none' : 'auto';
    canvas.style.cursor = !interactive ? 'default' : tool === 'eraser' ? 'cell' : 'crosshair';
  }

  const rulerFrame = () => { const rad = (ruler.angle * Math.PI) / 180, ux = Math.cos(rad), uy = Math.sin(rad); return { ux, uy, nx: -uy, ny: ux }; };
  function detectRulerEdge(pt) {
    if (!ruler.visible) return null;
    const { ux, uy, nx, ny } = rulerFrame(), dx = pt.x - ruler.x, dy = pt.y - ruler.y, s = dx * ux + dy * uy, d = dx * nx + dy * ny;
    if (Math.abs(s) > RULER_W / 2 + RULER_SNAP_PX) return null;
    const dTop = Math.abs(d + RULER_H / 2), dBot = Math.abs(d - RULER_H / 2);
    return dTop <= RULER_SNAP_PX && dTop <= dBot ? 'top' : dBot <= RULER_SNAP_PX ? 'bottom' : null;
  }
  function snapToRuler(pt, snapEdge, width) {
    if (!ruler.visible) return pt;
    const { ux, uy, nx, ny } = rulerFrame(), s = (pt.x - ruler.x) * ux + (pt.y - ruler.y) * uy;
    const pad = Math.min((width || 2) * 0.5, 5) + 1, edgeD = snapEdge === 'top' ? -(RULER_H / 2 + pad) : (RULER_H / 2 + pad);
    return { x: ruler.x + s * ux + edgeD * nx, y: ruler.y + s * uy + edgeD * ny };
  }

  function distPtSegSq(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) return (px - ax) ** 2 + (py - ay) ** 2;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    return (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2;
  }

  function lassoShape(path) {
    const xs = path.map((p) => p.x), ys = path.map((p) => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    let area = 0;
    for (let i = 0, j = path.length - 1; i < path.length; j = i++) area += (path[j].x + path[i].x) * (path[j].y - path[i].y);
    const isClick = maxX - minX < 5 && maxY - minY < 5;
    return { minX, maxX, minY, maxY, isClick, usePoly: !isClick && path.length >= 6 && Math.abs(area) * 0.5 >= 0.12 * (maxX - minX) * (maxY - minY) };
  }

  function pointInPoly(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi) inside = !inside;
    }
    return inside;
  }

  function getSelectionBounds() {
    if (!selectedIds.size) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const s of strokes) {
      if (!selectedIds.has(s.id)) continue;
      const pad = (s.width || 2) * 0.5 + 6;
      for (const p of s.points) { minX = Math.min(minX, p.x - pad); minY = Math.min(minY, p.y - pad); maxX = Math.max(maxX, p.x + pad); maxY = Math.max(maxY, p.y + pad); }
    }
    return minX < Infinity ? { minX, minY, maxX, maxY } : null;
  }

  function drawStroke(c, s) {
    const pts = s.points;
    if (!pts || !pts.length) return;
    c.save(); c.globalAlpha = s.alpha ?? 1; c.strokeStyle = c.fillStyle = s.color || '#404040';
    c.lineWidth = s.width || 2.5; c.lineCap = s.cap || 'round'; c.lineJoin = s.cap === 'butt' ? 'bevel' : 'round';
    if (pts.length === 1) {
      const hw = c.lineWidth / 2;
      if (c.lineCap === 'butt') c.fillRect(pts[0].x - hw, pts[0].y - hw, c.lineWidth, c.lineWidth);
      else { c.beginPath(); c.arc(pts[0].x, pts[0].y, hw, 0, Math.PI * 2); c.fill(); }
      return c.restore();
    }
    c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) c.lineTo(pts[1].x, pts[1].y);
    else {
      for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) * 0.5, (pts[i].y + pts[i + 1].y) * 0.5);
      c.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    }
    c.stroke(); c.restore();
  }

  function redraw() {
    if (!ctx || !canvas) return;
    const dpr = Math.min(global.devicePixelRatio || 1, 2);
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    for (const s of strokes) drawStroke(ctx, s);
    if (pointerState?.kind === 'draw' && pointerState.stroke) drawStroke(ctx, pointerState.stroke);
    if (pointerState?.kind === 'lasso' && pointerState.path.length > 1) {
      const lp = pointerState.path, sh = lassoShape(lp);
      ctx.save(); ctx.strokeStyle = '#3b82f6'; ctx.fillStyle = 'rgba(59,130,246,0.08)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.beginPath();
      if (!sh.usePoly) ctx.rect(sh.minX, sh.minY, sh.maxX - sh.minX, sh.maxY - sh.minY);
      else { ctx.moveTo(lp[0].x, lp[0].y); for (let i = 1; i < lp.length; i++) ctx.lineTo(lp[i].x, lp[i].y); ctx.closePath(); }
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
    const box = getSelectionBounds();
    if (box) {
      ctx.save(); ctx.strokeStyle = '#3b82f6'; ctx.fillStyle = 'rgba(59,130,246,0.07)'; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
      ctx.fillRect(box.minX, box.minY, box.maxX - box.minX, box.maxY - box.minY); ctx.strokeRect(box.minX, box.minY, box.maxX - box.minX, box.maxY - box.minY);
      ctx.setLineDash([]); ctx.fillStyle = '#3b82f6';
      [[box.minX, box.minY], [box.maxX, box.minY], [box.minX, box.maxY], [box.maxX, box.maxY]].forEach(([hx, hy]) => ctx.fillRect(hx - 3, hy - 3, 6, 6));
      ctx.restore();
    }
  }

  function splitStrokeByCircle(s, cx, cy, r) {
    const pts = s.points, r2 = r * r;
    if (!pts.length) return { changed: false, out: [] };
    if (pts.length === 1) { const hit = (pts[0].x - cx) ** 2 + (pts[0].y - cy) ** 2 <= r2; return { changed: hit, out: hit ? [] : [s] }; }
    const segs = []; let curr = null, changed = false;
    const addPt = (pt) => { if (!curr) curr = [{ x: pt.x, y: pt.y }]; else if (Math.hypot(curr[curr.length - 1].x - pt.x, curr[curr.length - 1].y - pt.y) > 0.25) curr.push({ x: pt.x, y: pt.y }); };
    const flush = () => { if (curr && curr.length >= 2) segs.push(curr); curr = null; };
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, fx = a.x - cx, fy = a.y - cy, aa = dx * dx + dy * dy;
      const inA = fx * fx + fy * fy <= r2, inB = (b.x - cx) ** 2 + (b.y - cy) ** 2 <= r2, ptAt = (t) => ({ x: a.x + t * dx, y: a.y + t * dy });
      if (aa < 1e-6) { if (!inA) addPt(a); else changed = true; continue; }
      const bb = 2 * (fx * dx + fy * dy), disc = bb * bb - 4 * aa * (fx * fx + fy * fy - r2);
      if (disc <= 0) { addPt(a); addPt(b); continue; }
      const sq = Math.sqrt(disc), t1 = (-bb - sq) / (2 * aa), t2 = (-bb + sq) / (2 * aa);
      if (inA && inB) { changed = true; flush(); }
      else if (!inA && inB) { changed = true; addPt(a); addPt(ptAt(Math.max(0, Math.min(1, t1)))); flush(); }
      else if (inA && !inB) { changed = true; flush(); addPt(ptAt(Math.max(0, Math.min(1, t2)))); addPt(b); }
      else if (t1 > 0 && t2 < 1 && t2 > t1) { changed = true; addPt(a); addPt(ptAt(t1)); flush(); addPt(ptAt(t2)); addPt(b); }
      else { addPt(a); addPt(b); }
    }
    flush();
    return changed ? { changed: true, out: segs.map((points, idx) => ({ ...s, id: idx === 0 ? s.id : `s_${Date.now()}_${strokeSeq++}`, points })) } : { changed: false, out: [s] };
  }

  function applyEraserAt(p0, p1) {
    const steps = Math.max(1, Math.ceil(Math.hypot(p1.x - p0.x, p1.y - p0.y) / 4)), baseR = 10;
    let dirty = false;
    for (let step = 0; step <= steps; step++) {
      const t = step / steps, ex = p0.x + (p1.x - p0.x) * t, ey = p0.y + (p1.y - p0.y) * t, next = [];
      for (const s of strokes) {
        if (eraserMode === 'stroke') {
          const r2 = (baseR + (s.width || 2) * 0.5) ** 2;
          const hit = s.points.some((a, i) => distPtSegSq(ex, ey, a.x, a.y, s.points[Math.min(i + 1, s.points.length - 1)].x, s.points[Math.min(i + 1, s.points.length - 1)].y) <= r2);
          if (hit) dirty = true; else next.push(s);
        } else {
          const res = splitStrokeByCircle(s, ex, ey, baseR + (s.width || 2) * 0.35);
          if (res.changed) dirty = true; next.push(...res.out);
        }
      }
      strokes = next;
    }
    if (dirty && pointerState && !pointerState.erasedAny) { pointerState.erasedAny = true; pushUndo(pointerState.preSnapshot); }
    if (dirty) redraw();
  }

  function selectByLasso(path) {
    selectedIds.clear();
    if (!path.length) return;
    const sh = lassoShape(path);
    for (const s of strokes) {
      let hit = false;
      for (let i = 0; i < s.points.length && !hit; i++) {
        const a = s.points[i], b = s.points[Math.min(i + 1, s.points.length - 1)], samples = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 12));
        for (let k = 0; k <= samples; k++) {
          const px = a.x + ((b.x - a.x) * k) / samples, py = a.y + ((b.y - a.y) * k) / samples;
          if (sh.isClick ? Math.hypot(px - path[0].x, py - path[0].y) <= 8 + (s.width || 2) * 0.5
            : (sh.usePoly ? pointInPoly(px, py, path) : (px >= sh.minX && px <= sh.maxX && py >= sh.minY && py <= sh.maxY))) { hit = true; break; }
        }
      }
      if (hit) selectedIds.add(s.id);
    }
  }

  function bindCanvasEvents(el) {
    const ptOf = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    el.addEventListener('pointerdown', (e) => {
      if (tool === 'type' || (e.pointerType === 'touch' && !touchDraw) || !ensureEditAllowed()) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      ribbonApi()?.closePopover?.(); e.preventDefault(); el.setPointerCapture?.(e.pointerId);
      const pt = ptOf(e);
      if (tool === 'pen' || tool === 'highlighter') {
        selectedIds.clear();
        const isHi = tool === 'highlighter', width = isHi ? activeThickness + 10 : activeThickness, snapEdge = detectRulerEdge(pt);
        pointerState = { kind: 'draw', pointerId: e.pointerId, snapEdge, stroke: { id: `s_${Date.now()}_${strokeSeq++}`, tool, color: activeColor, width, alpha: isHi ? 0.35 : 1, cap: isHi ? 'butt' : 'round', points: [snapEdge ? snapToRuler(pt, snapEdge, width) : pt] } };
        redraw();
      } else if (tool === 'eraser') {
        selectedIds.clear(); pointerState = { kind: 'erase', pointerId: e.pointerId, last: pt, preSnapshot: cloneStrokes(strokes), erasedAny: false };
        applyEraserAt(pt, pt);
      } else if (tool === 'lasso') {
        const box = getSelectionBounds();
        if (box && pt.x >= box.minX && pt.x <= box.maxX && pt.y >= box.minY && pt.y <= box.maxY) pointerState = { kind: 'move', pointerId: e.pointerId, start: pt, dx: 0, dy: 0, preSnapshot: cloneStrokes(strokes) };
        else { selectedIds.clear(); pointerState = { kind: 'lasso', pointerId: e.pointerId, path: [pt] }; redraw(); }
      }
    });
    el.addEventListener('pointermove', (e) => {
      if (!pointerState || pointerState.pointerId !== e.pointerId) return;
      const pt = ptOf(e);
      if (pointerState.kind === 'draw') {
        const s = pointerState.stroke, nextPt = pointerState.snapEdge ? snapToRuler(pt, pointerState.snapEdge, s.width) : pt, prev = s.points[s.points.length - 1];
        if (Math.hypot(nextPt.x - prev.x, nextPt.y - prev.y) >= 1.5) { s.points.push(nextPt); redraw(); }
      } else if (pointerState.kind === 'erase') { applyEraserAt(pointerState.last, pt); pointerState.last = pt; }
      else if (pointerState.kind === 'lasso') { pointerState.path.push(pt); redraw(); }
      else if (pointerState.kind === 'move') {
        const dx = pointerState.dx = pt.x - pointerState.start.x, dy = pointerState.dy = pt.y - pointerState.start.y;
        const origMap = new Map(pointerState.preSnapshot.map((s) => [s.id, s]));
        for (const s of strokes) { if (selectedIds.has(s.id) && origMap.has(s.id)) s.points = origMap.get(s.id).points.map((p) => ({ x: p.x + dx, y: p.y + dy })); }
        redraw();
      }
    });
    const finish = (e) => {
      if (!pointerState || pointerState.pointerId !== e.pointerId) return;
      const st = pointerState; pointerState = null;
      if (st.kind === 'draw') { pushUndo(cloneStrokes(strokes)); strokes.push(st.stroke); saveNoteInk(); }
      else if (st.kind === 'erase' && st.erasedAny) saveNoteInk();
      else if (st.kind === 'lasso') selectByLasso(st.path);
      else if (st.kind === 'move' && Math.hypot(st.dx, st.dy) > 1) { pushUndo(st.preSnapshot); saveNoteInk(); }
      redraw(); syncRibbonUI();
    };
    el.addEventListener('pointerup', finish); el.addEventListener('pointercancel', finish);
  }

  function updateRulerTransform() {
    if (!rulerEl) return;
    rulerEl.style.display = ruler.visible ? 'flex' : 'none';
    rulerEl.style.left = `${ruler.x}px`; rulerEl.style.top = `${ruler.y}px`;
    rulerEl.style.transform = `translate(-50%, -50%) rotate(${ruler.angle}deg)`;
    const degEl = rulerEl.querySelector('#cbRulerAngle');
    if (degEl) degEl.textContent = `${((Math.round(ruler.angle) % 360) + 360) % 360}°`;
  }

  function ensureRulerEl() {
    rulerEl = attachOverlay('cloudbookInkRuler', () => {
      let ticks = '';
      for (let x = 10; x < RULER_W; x += 10) {
        const len = x % 100 === 0 ? 15 : x % 50 === 0 ? 10 : 5;
        ticks += `<line x1="${x}" y1="0" x2="${x}" y2="${len}"/><line x1="${x}" y1="${RULER_H}" x2="${x}" y2="${RULER_H - len}"/>`;
      }
      const el = document.createElement('div'); el.id = 'cloudbookInkRuler';
      el.style.cssText = `position:absolute;width:${RULER_W}px;height:${RULER_H}px;margin:0;z-index:16;border-radius:6px;background:rgba(148,163,184,0.22);backdrop-filter:blur(4px);border:1px solid rgba(148,163,184,0.55);box-shadow:0 8px 22px rgba(0,0,0,0.22);display:none;align-items:center;justify-content:center;user-select:none;cursor:grab;touch-action:none;color:var(--text-main);`;
      el.innerHTML = `<svg width="${RULER_W}" height="${RULER_H}" viewBox="0 0 ${RULER_W} ${RULER_H}" style="position:absolute;inset:0;pointer-events:none;" stroke="currentColor" stroke-width="1" opacity="0.65">${ticks}</svg>
        <div class="relative z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold" style="background:var(--bg-surface);border-color:var(--border-subtle);color:var(--text-main);" onpointerdown="event.stopPropagation()">
          <button type="button" onclick="CloudBookDrawTab.rotateRuler(-5)" class="px-1.5 py-0.5 rounded hover:bg-slate-500/20 cursor-pointer" title="Rotate Left">↺</button>
          <span id="cbRulerAngle" class="min-w-[30px] text-center font-mono">0°</span>
          <button type="button" onclick="CloudBookDrawTab.rotateRuler(5)" class="px-1.5 py-0.5 rounded hover:bg-slate-500/20 cursor-pointer" title="Rotate Right">↻</button>
        </div>`;
      let drag = null;
      el.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        e.preventDefault(); el.setPointerCapture?.(e.pointerId); el.style.cursor = 'grabbing';
        drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, rx: ruler.x, ry: ruler.y };
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag || drag.id !== e.pointerId) return;
        ruler.x = drag.rx + (e.clientX - drag.sx); ruler.y = drag.ry + (e.clientY - drag.sy); updateRulerTransform();
      });
      const stop = (e) => { if (drag && drag.id === e.pointerId) { drag = null; el.style.cursor = 'grab'; } };
      el.addEventListener('pointerup', stop); el.addEventListener('pointercancel', stop);
      el.addEventListener('wheel', (e) => { e.preventDefault(); rotateRuler(e.deltaY > 0 ? 2 : -2); }, { passive: false });
      return el;
    });
    return rulerEl;
  }

  function toggleRuler() {
    ruler.visible = !ruler.visible;
    if (ruler.visible) {
      const sc = document.getElementById('editorScrollContainer'), w = getWrapper();
      if (sc && w) { ruler.x = Math.max(260, w.clientWidth * 0.5); ruler.y = sc.scrollTop + Math.max(120, sc.clientHeight * 0.42); }
      ensureRulerEl();
    }
    updateRulerTransform(); syncRibbonUI();
  }
  const rotateRuler = (deltaDeg) => { ruler.angle += deltaDeg; updateRulerTransform(); };

  function stepHistory(dir) {
    if (!ensureEditAllowed()) return false;
    const h = getHistory(), from = dir === 'undo' ? h.undo : h.redo, to = dir === 'undo' ? h.redo : h.undo;
    if (!from.length) return false;
    to.push(cloneStrokes(strokes)); strokes = from.pop(); selectedIds.clear();
    saveNoteInk(); redraw(); syncRibbonUI();
    global.syncUndoRedoButtonsUi?.();
    return true;
  }
  const undoInk = () => stepHistory('undo'), redoInk = () => stepHistory('redo');
  const canUndoInk = () => getHistory().undo.length > 0;
  const canRedoInk = () => getHistory().redo.length > 0;

  function setTool(nextTool) {
    if (nextTool !== 'type' && !ensureEditAllowed()) return;
    tool = nextTool; if (tool !== 'lasso') selectedIds.clear();
    updateCanvasMode(); redraw(); syncRibbonUI();
  }
  function setEraserMode(mode) {
    ribbonApi()?.closePopover?.(); if (!ensureEditAllowed()) return;
    eraserMode = mode === 'point' ? 'point' : 'stroke'; tool = 'eraser'; selectedIds.clear();
    updateCanvasMode(); redraw(); syncRibbonUI();
  }
  function toggleTouchDraw() {
    if (!ensureEditAllowed()) return;
    touchDraw = !touchDraw; if (touchDraw && tool === 'type') tool = 'pen';
    updateCanvasMode(); syncRibbonUI();
  }
  function setColor(hex) {
    ribbonApi()?.closePopover?.(); activeColor = hex;
    if ((tool === 'type' || tool === 'eraser' || tool === 'lasso') && !isViewOnly()) { tool = 'pen'; selectedIds.clear(); updateCanvasMode(); redraw(); }
    syncRibbonUI();
  }
  const setThickness = (px) => { ribbonApi()?.closePopover?.(); activeThickness = Number(px) || 2.5; syncRibbonUI(); };

  function openEraserMenu(el) {
    ribbonApi()?.openPopover(el, `<button type="button" class="on-pop-item ${eraserMode === 'stroke' ? 'is-active' : ''}" onclick="CloudBookDrawTab.setEraserMode('stroke')"><span>Stroke Eraser</span>${eraserMode === 'stroke' ? '<span class="text-purple-400">✓</span>' : ''}</button><div class="on-pop-div"></div><button type="button" class="on-pop-item ${eraserMode === 'point' ? 'is-active' : ''}" onclick="CloudBookDrawTab.setEraserMode('point')"><span>Point Eraser</span>${eraserMode === 'point' ? '<span class="text-purple-400">✓</span>' : ''}</button>`, 145);
  }
  function openColorMenu(el) {
    const cells = PALETTE_COLORS.map((hex) => {
      const sel = activeColor.toLowerCase() === hex.toLowerCase();
      return `<button type="button" title="${hex}" aria-label="Ink Color ${hex}" onclick="CloudBookDrawTab.setColor('${hex}')" class="w-6 h-6 rounded-full border transition hover:scale-110 cursor-pointer" style="background-color:${hex};border-color:${sel ? 'var(--text-main)' : 'rgba(128,128,128,0.45)'};box-shadow:${sel ? '0 0 0 2px var(--bg-surface), 0 0 0 3.5px var(--text-main)' : 'none'};"></button>`;
    }).join('');
    ribbonApi()?.openPopover(el, `<div class="grid grid-cols-4 gap-2 p-2 justify-items-center">${cells}</div>`, 156);
  }
  function openThicknessMenu(el) {
    const rows = THICKNESSES.map((w) => {
      const sel = activeThickness === w;
      return `<button type="button" data-thickness="${w}" title="${w} px" aria-label="${w} px" onclick="CloudBookDrawTab.setThickness(${w})" class="w-full flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-slate-500/15" style="min-height:22px;border:1.5px solid ${sel ? '#8a8885' : 'transparent'};"><span class="flex-1 rounded-full" style="height:${w}px;background-color:var(--text-main);"></span><span class="text-[10px] w-5 text-right opacity-65">${w}</span></button>`;
    }).join('');
    ribbonApi()?.openPopover(el, `<div class="flex flex-col gap-1 p-1">${rows}</div>`, 132);
  }

  function syncRibbonUI() {
    const activeMap = { ExitInkingOrEraserMode: tool === 'type', EnterMarqueeSelectMode: tool === 'lasso', Eraser: tool === 'eraser', EnterInkingPenMode: tool === 'pen', EnterInkingHighlighterMode: tool === 'highlighter', EnterInkingWithMouseOrTouchMode: touchDraw, Ruler: ruler.visible };
    Object.keys(activeMap).forEach((id) => document.getElementById(id)?.classList.toggle('is-active', activeMap[id]));
    document.querySelectorAll('#onenoteRibbon .cb-draw-swatch').forEach((b) => {
      const sel = (b.dataset.color || '').toLowerCase() === activeColor.toLowerCase();
      b.style.boxShadow = sel ? '0 0 0 2px var(--bg-surface-variant), 0 0 0 3.5px var(--text-main)' : 'none';
      b.classList.toggle('is-active', sel);
    });
  }

  const ribBtn = (id, icon, handler, cls, title, extra = '') =>
    `<button id="${id}" type="button" onmousedown="event.preventDefault()" onclick="CloudBookDrawTab.${handler}" class="on-rib-btn ${cls}" title="${title}" aria-label="${title}">${icon}${extra}</button>`;

  function buildHtml(layout) {
    const isClassic = (layout || ribbonApi()?.getRibbonLayout?.()) === 'classic';
    const sep = isClassic ? '<div class="on-classic-sep"></div>' : '<div class="on-rib-sep"></div>';
    const wrap = (label, inner, edit = true) => (isClassic ? `<div class="on-classic-group${edit ? ' on-rib-edit' : ''}"><div class="on-classic-body">${inner}</div><div class="on-classic-label">${label}</div></div>` : inner);
    const eraserHtml = `<div id="Eraser" class="on-rib-split on-rib-edit ${tool === 'eraser' ? 'is-active' : ''}" onclick="if(event.target===this)CloudBookDrawTab.onEraserClick()"><button type="button" onmousedown="event.preventDefault()" onclick="CloudBookDrawTab.onEraserClick()" class="on-rib-main" title="Eraser" aria-label="Eraser">${ICONS.eraser}</button><button type="button" onmousedown="event.preventDefault()" onclick="CloudBookDrawTab.openEraserMenu(this.parentElement)" class="on-rib-caret" title="Eraser Options" aria-label="Eraser Options">${ICONS.caret}</button></div>`;
    const toolsHtml = ribBtn('ExitInkingOrEraserMode', ICONS.type, "setTool('type')", tool === 'type' ? 'is-active' : '', 'Type')
      + ribBtn('EnterMarqueeSelectMode', ICONS.lasso, "setTool('lasso')", `on-rib-edit ${tool === 'lasso' ? 'is-active' : ''}`, 'Lasso Select')
      + eraserHtml + ribBtn('EnterInkingPenMode', ICONS.pen, "setTool('pen')", `on-rib-edit ${tool === 'pen' ? 'is-active' : ''}`, 'Pen')
      + ribBtn('EnterInkingHighlighterMode', ICONS.highlighter, "setTool('highlighter')", `on-rib-edit ${tool === 'highlighter' ? 'is-active' : ''}`, 'Highlighter')
      + ribBtn('EnterInkingWithMouseOrTouchMode', ICONS.touch, 'toggleTouchDraw()', `on-rib-edit ${touchDraw ? 'is-active' : ''}`, 'Draw with Touch');
    const swatches = SHORTHAND_COLORS.map((c) => {
      const sel = activeColor.toLowerCase() === c.hex.toLowerCase();
      return `<button type="button" data-color="${c.hex}" onmousedown="event.preventDefault()" onclick="CloudBookDrawTab.setColor('${c.hex}')" class="cb-draw-swatch on-rib-edit w-[18px] h-[18px] mx-0.5 rounded-full border cursor-pointer transition hover:scale-110 flex-shrink-0${sel ? ' is-active' : ''}" style="background-color:${c.hex};border-color:rgba(128,128,128,0.5);box-shadow:${sel ? '0 0 0 2px var(--bg-surface-variant), 0 0 0 3.5px var(--text-main)' : 'none'};" title="${c.name}" aria-label="${c.name}"></button>`;
    }).join('');
    const colorHtml = swatches + ribBtn('InkColor', ICONS.palette, 'openColorMenu(this)', 'on-rib-edit', 'Ink Color', ICONS.caret);
    const styleHtml = ribBtn('InkThicknessDropDownOpen', ICONS.thickness, 'openThicknessMenu(this)', 'on-rib-edit', 'Thickness', ICONS.caret);
    const rulerHtml = ribBtn('Ruler', ICONS.ruler, 'toggleRuler()', ruler.visible ? 'is-active' : '', 'Ruler', '<span class="text-[11.5px]">Ruler</span>');
    return [wrap('Tools', toolsHtml), wrap('Color', colorHtml), wrap('Style', styleHtml), wrap('Ruler', rulerHtml, false)].join(sep);
  }

  const onEraserClick = () => (tool === 'eraser' ? openEraserMenu(document.getElementById('Eraser')) : setTool('eraser'));
  function syncCanvasToNote() {
    const key = getNoteKey();
    if (activeNoteKey !== key) { activeNoteKey = key; strokes = loadNoteInk(key); selectedIds.clear(); }
    ensureCanvas(); if (ruler.visible) ensureRulerEl(); updateRulerTransform(); updateCanvasMode(); resizeCanvas();
  }
  function onNoteLoaded(noteKey) {
    activeNoteKey = noteKey || getNoteKey(); strokes = loadNoteInk(activeNoteKey); selectedIds.clear(); pointerState = null;
    ensureCanvas(); updateCanvasMode(); resizeCanvas(); syncRibbonUI();
    global.syncUndoRedoButtonsUi?.();
  }
  function init() {
    syncCanvasToNote();
    if (typeof global.loadNote === 'function' && !global.loadNote.__cbDrawWrapped) {
      const orig = global.loadNote;
      global.loadNote = function () { const r = orig.apply(this, arguments); if (activeNoteKey !== getNoteKey()) onNoteLoaded(getNoteKey()); return r; };
      global.loadNote.__cbDrawWrapped = true;
    }
    const body = document.getElementById('editableNoteBody');
    if (body && typeof MutationObserver !== 'undefined') new MutationObserver(updateCanvasMode).observe(body, { attributes: true, attributeFilter: ['contenteditable'] });
    document.addEventListener('keydown', (e) => {
      const ae = document.activeElement, inText = ae && (ae.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName));
      if (tool === 'lasso' && selectedIds.size && (e.key === 'Delete' || e.key === 'Backspace') && !inText) {
        if (!ensureEditAllowed()) return;
        e.preventDefault(); pushUndo(cloneStrokes(strokes)); strokes = strokes.filter((s) => !selectedIds.has(s.id)); selectedIds.clear();
        saveNoteInk(); redraw(); syncRibbonUI();
      } else if ((e.ctrlKey || e.metaKey) && tool !== 'type' && !inText) {
        const k = e.key.toLowerCase();
        if (k === 'z') { e.preventDefault(); e.shiftKey ? (global.editorRedo ? global.editorRedo() : redoInk()) : (global.editorUndo ? global.editorUndo() : undoInk()); }
        else if (k === 'y') { e.preventDefault(); global.editorRedo ? global.editorRedo() : redoInk(); }
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  global.CloudBookDrawTab = {
    buildHtml, syncCanvasToNote, onNoteLoaded, undoInk, redoInk, canUndoInk, canRedoInk,
    setTool, setEraserMode, onEraserClick, openEraserMenu, toggleTouchDraw,
    setColor, openColorMenu, setThickness, openThicknessMenu, toggleRuler, rotateRuler, syncRibbonUI,
    getState: () => ({ tool, eraserMode, touchDraw, activeColor, activeThickness, noteKey: activeNoteKey, strokeCount: strokes.length, ruler: { ...ruler }, canUndo: getHistory().undo.length > 0, canRedo: getHistory().redo.length > 0 })
  };
})(window);
