/**
 * CloudBook OneNote Online-Parity View Tab
 * Exposes window.CloudBookViewTab: Immersive Reader, Zoom, Zoom to 100%, Page Color,
 * Rule Lines & Grid Lines, Page Versions, Show Authors, Deleted Notes, Check Accessibility.
 */
(function (global) {
  'use strict';

  const ZOOM_LEVELS = [50, 75, 90, 100, 120, 150, 175, 200];
  const PAGE_COLORS = ['#ecf3fa', '#eef8f6', '#f1f9f3', '#fceeee', '#eef1f9', '#f0f8fa', '#f2f9ed', '#fdf5f5', '#f2f1f9', '#f5f7f9', '#f5f9eb', '#f6ede6', '#f9f1f8', '#fdeff7', '#fef8e6', '#fcf3ea'];
  const RULE_LINES = [{ id: 'rule-24', size: 24, label: 'Narrow (24px)' }, { id: 'rule-18', size: 18, label: 'Densest (18px)' }, { id: 'rule-32', size: 32, label: 'Wide (32px)' }, { id: 'rule-44', size: 44, label: 'Extra Wide (44px)' }];
  const GRID_LINES = [{ id: 'grid-16', size: 16, label: 'Finest (16px)' }, { id: 'grid-22', size: 22, label: 'Small (22px)' }, { id: 'grid-32', size: 32, label: 'Medium (32px)' }, { id: 'grid-44', size: 44, label: 'Large (44px)' }];
  const DELETED_KEY = 'cloudbook_deleted_notes';
  const VERSION_PREFIX = 'cloudbook_versions_';
  const PREFS_PREFIX = 'cloudbook_view_prefs_';

  const state = {
    zoom: 100, zoomMode: 'percent', pageColor: '', ruleStyle: 'none',
    showAuthors: false, drawer: null, user: null, lastNoteKey: null,
    reader: { size: 'M', spacing: 1.8, theme: 'light', speaking: false, paused: false, idx: 0, els: [] }
  };

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const getNotes = () => (typeof NOTES_DATA !== 'undefined' ? NOTES_DATA : global.NOTES_DATA) || {};
  const getFolders = () => (typeof FOLDERS_DATA !== 'undefined' ? FOLDERS_DATA : global.FOLDERS_DATA) || {};
  const getActiveKey = () => (typeof currentActiveNoteKey !== 'undefined' ? currentActiveNoteKey : global.currentActiveNoteKey) || loadJson('cloudbook_active_note', 'avl-trees');
  const getScrollEl = () => document.getElementById('editorScrollContainer');
  const getBodyEl = () => document.getElementById('editableNoteBody');
  const getTitleEl = () => document.getElementById('activeNoteTitle');
  const toast = (msg) => (typeof showToast === 'function' ? showToast : global.showToast)?.(msg);
  const rib = () => global.CloudBookRibbon;
  const loadJson = (k, fb) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } };
  const saveJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function getCleanNoteHtml(rootOrHtml) {
    if (typeof rootOrHtml === 'string') {
      if (!rootOrHtml.includes('cb-author-badge') && !rootOrHtml.includes('data-cb-nonpersistent')) {
        return rootOrHtml;
      }
      const tmp = document.createElement('div');
      tmp.innerHTML = rootOrHtml;
      tmp.querySelectorAll('.cb-author-badge,[data-cb-nonpersistent="true"]').forEach((el) => el.remove());
      return tmp.innerHTML;
    }
    if (!rootOrHtml) return '';
    if (!rootOrHtml.querySelector?.('.cb-author-badge,[data-cb-nonpersistent="true"]')) {
      return rootOrHtml.innerHTML || '';
    }
    const tmp = document.createElement('div');
    tmp.innerHTML = rootOrHtml.innerHTML || '';
    tmp.querySelectorAll('.cb-author-badge,[data-cb-nonpersistent="true"]').forEach((el) => el.remove());
    return tmp.innerHTML;
  }

  function getAuthorInfo() {
    if (state.user) return state.user;
    const title = document.getElementById('userProfileAvatar')?.getAttribute('title') || '';
    if (title.startsWith('Supabase Account:')) {
      const name = title.replace('Supabase Account:', '').split('(')[0].trim();
      if (name) return { name, initial: name[0].toUpperCase() };
    }
    return { name: 'Author', initial: 'A' };
  }

  function injectStyles() {
    if (document.getElementById('cbViewTabStyles')) return;
    const style = document.createElement('style');
    style.id = 'cbViewTabStyles';
    style.textContent = `
      #editorScrollContainer.cb-page-tinted { --bg-canvas:transparent; --bg-surface:rgba(255,255,255,0.88); --bg-surface-variant:rgba(255,255,255,0.7); --bg-code:#f3f4f6; --border-subtle:rgba(15,23,42,0.14); --border-strong:rgba(15,23,42,0.28); --text-main:#1f1f1f; --text-secondary:#374151; --text-muted:#5f6368; --google-blue:#0b57d0; color:#1f1f1f !important; color-scheme:light; }
      #editorScrollContainer.cb-page-tinted #noteDateTime, #editorScrollContainer.cb-page-tinted #noteDateTimeContainer svg { color:#444746 !important; }
      #editorScrollContainer.cb-page-tinted .text-emerald-400 { color:#15803d !important; }
      .cb-author-badge { float:right; margin:2px 0 4px 10px; display:inline-flex; align-items:center; gap:5px; padding:2px 8px 2px 3px; border-radius:9999px; font-size:11px; line-height:1.2; font-weight:500; user-select:none; border:1px solid var(--border-subtle); background:var(--bg-surface-variant); color:var(--text-muted); }
      .cb-author-dot { width:16px; height:16px; border-radius:9999px; display:inline-flex; align-items:center; justify-content:center; font-size:10px; font-weight:700; color:#fff; background:#7c3aed; }
      .cb-swatch { width:28px; height:22px; border-radius:4px; border:1px solid rgba(128,128,128,0.35); cursor:pointer; transition:transform .1s; }
      .cb-swatch:hover { transform:scale(1.08); border-color:#3b82f6; }
      .cb-swatch.is-active, .cb-rule-tile.is-active { outline:2px solid #a855f7; outline-offset:1px; }
      .cb-rule-tile { width:42px; height:42px; border-radius:6px; border:1px solid var(--border-subtle); background:#fff; cursor:pointer; transition:border-color .12s, transform .1s; }
      .cb-rule-tile:hover { border-color:#3497d1; transform:scale(1.04); }
      #cbViewSideDrawer { position:fixed; top:0; right:0; bottom:0; width:min(360px,94vw); z-index:58; background:var(--bg-surface); color:var(--text-main); border-left:1px solid var(--border-subtle); box-shadow:-12px 0 32px rgba(0,0,0,0.35); display:flex; flex-direction:column; }
      #cbImmersiveOverlay { position:fixed; inset:0; z-index:90; display:flex; flex-direction:column; transition:background-color .2s,color .2s; --bg-canvas:transparent; --bg-surface:rgba(128,128,128,0.08); --bg-surface-variant:rgba(128,128,128,0.12); --bg-code:rgba(128,128,128,0.12); }
      #cbImmersiveOverlay.theme-dark { background:#111318; color:#e5e7eb; --text-main:#f3f4f6; --text-secondary:#d1d5db; --text-muted:#9ca3af; --border-subtle:#2a2f3a; --ir-bar:#191c24; --ir-bd:#2a2f3a; }
      #cbImmersiveOverlay.theme-sepia { background:#f4ecd8; color:#433422; --text-main:#3b2d1b; --text-secondary:#4a3925; --text-muted:#786246; --border-subtle:#d6c5a0; --ir-bar:#eadec2; --ir-bd:#d6c5a0; }
      #cbImmersiveOverlay.theme-light { background:#ffffff; color:#1f2937; --text-main:#111827; --text-secondary:#374151; --text-muted:#6b7280; --border-subtle:#e2e8f0; --ir-bar:#f8fafc; --ir-bd:#e2e8f0; }
      .cb-ir-speakable.is-speaking { background:rgba(56,189,248,0.22); border-radius:6px; padding:2px 6px; margin:-2px -6px; }
    `;
    document.head.appendChild(style);
  }

  const CARET = `<svg class="w-2.5 h-2.5 opacity-75 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>`;
  const ICONS = {
    reader: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v16H4.5A2.5 2.5 0 0 0 2 21V5.5zM22 5.5A2.5 2.5 0 0 0 19.5 3H13v16h6.5a2.5 2.5 0 0 1 2.5 2V5.5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 9.5h2.2l2.3-2v7l-2.3-2H15z" fill="#0ea5e9"/><path d="M21 9.2a3.2 3.2 0 0 1 0 3.6" stroke="#0ea5e9" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    zoom100: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" stroke="currentColor" stroke-width="1.6"/><rect x="7" y="10" width="13" height="9" rx="2" fill="#0284c7"/><text x="13.5" y="16.4" text-anchor="middle" fill="#fff" font-size="6.4" font-weight="700" font-family="sans-serif">100</text></svg>`,
    bucket: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><path d="m14.5 5.5-7 7 5 5 7-7-5-5z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 5.5 14.5 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M5.5 15.5c-1.4 1.6-2 2.8-2 3.7a2 2 0 0 0 4 0c0-.9-.6-2.1-2-3.7z" fill="#0ea5e9"/></svg>`,
    rules: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><rect x="4" y="3" width="16" height="18" rx="1.5" stroke="currentColor" stroke-width="1.6"/><line x1="8" y1="3.5" x2="8" y2="20.5" stroke="#f2918f" stroke-width="1.4"/><line x1="4.5" y1="8" x2="19.5" y2="8" stroke="#3497d1" stroke-width="1.3"/><line x1="4.5" y1="12" x2="19.5" y2="12" stroke="#3497d1" stroke-width="1.3"/><line x1="4.5" y1="16" x2="19.5" y2="16" stroke="#3497d1" stroke-width="1.3"/></svg>`,
    versions: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="7" y="3" width="13" height="15" rx="1.5"/><path d="M4 7v12a2 2 0 0 0 2 2h10"/></svg>`,
    authors: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="3"/><path d="M3 19a5 5 0 0 1 10 0"/><path d="M14 5h6a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-3l-2.5 2V12H14a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" stroke="#0ea5e9"/></svg>`,
    trash: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14"/><line x1="10" y1="10" x2="10" y2="17"/><line x1="14" y1="10" x2="14" y2="17"/></svg>`,
    a11y: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none"><path d="M6 3h8l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" stroke="currentColor" stroke-width="1.6"/><circle cx="14.5" cy="14.5" r="5" fill="#0ea5e9" fill-opacity="0.16" stroke="#0ea5e9" stroke-width="1.4"/><circle cx="14.5" cy="12.3" r="0.9" fill="#0ea5e9"/><path d="M12.2 14h4.6M14.5 14v2.6m0-.4-1.3 1.8m1.3-1.8 1.3 1.8" stroke="#0ea5e9" stroke-width="1.3" stroke-linecap="round"/></svg>`
  };

  const zoomText = () => (state.zoomMode === 'fit' ? 'Fit' : `${state.zoom}%`);

  function buildHtml(layout) {
    injectStyles();
    const isClassic = (layout || rib()?.getRibbonLayout?.() || 'simplified') === 'classic';
    const btn = (id, fn, icon, text, extra = '', active = false) =>
      `<button id="${id}" type="button" onmousedown="event.preventDefault()" onclick="CloudBookViewTab.${fn}(this)" class="${isClassic ? 'on-rib-tall' : 'on-rib-btn px-2'} whitespace-nowrap flex-shrink-0 ${active ? 'is-active' : ''}" title="${esc(text)}">${icon}<span class="${isClassic ? 'text-[10.5px]' : 'text-[11.5px]'} inline-flex items-center gap-1 whitespace-nowrap">${text}${extra}</span></button>`;
    const zoomBox = `<button id="SelectZoomOption" type="button" onmousedown="event.preventDefault()" onclick="CloudBookViewTab.openZoomMenu(this)" class="on-rib-btn px-2 gap-1.5 whitespace-nowrap flex-shrink-0" title="Zoom Level" aria-label="Zoom"><span class="inline-flex items-center gap-1.5 whitespace-nowrap"><span class="text-[11.5px] opacity-75">Zoom</span><span id="cbZoomVal" class="text-[11.5px] font-medium px-1.5 py-0.5 rounded border" style="background:var(--bg-surface);border-color:var(--border-subtle);">${zoomText()}</span>${CARET}</span></button>`;

    const groups = [
      { label: 'Immersive', html: btn('ImmersiveReader', 'openImmersiveReader', ICONS.reader, 'Immersive Reader') },
      { label: 'Zoom', html: zoomBox + btn('ZoomTo100', 'zoomTo100', ICONS.zoom100, 'Zoom to 100%') },
      { label: 'Page Setup', html: btn('MenuPageColor', 'openPageColorMenu', ICONS.bucket, 'Page Color', CARET) + btn('MenuRuleLinesPageStyle', 'openRuleLinesMenu', ICONS.rules, 'Rule Lines', CARET) },
      { label: 'Page Details', html: btn('ToggleVersionsVisibility', 'toggleVersionsDrawer', ICONS.versions, 'Page Versions', '', state.drawer === 'versions') + btn('ToggleAuthorInfoVisibility', 'toggleShowAuthors', ICONS.authors, 'Show Authors', '', state.showAuthors) + btn('ToggleRecycleBinVisibility', 'toggleDeletedNotesDrawer', ICONS.trash, 'Deleted Notes', '', state.drawer === 'trash') },
      { label: 'Accessibility', html: btn('ShowAccCheckerPane', 'openAccessibilityChecker', ICONS.a11y, 'Check Accessibility', '', state.drawer === 'a11y') }
    ];
    return isClassic
      ? groups.map((g) => `<div class="on-classic-group"><div class="on-classic-body">${g.html}</div><div class="on-classic-label">${g.label}</div></div>`).join('<div class="on-classic-sep"></div>')
      : groups.map((g) => g.html).join('<div class="on-rib-sep"></div>');
  }

  function syncButtons() {
    const zEl = document.getElementById('cbZoomVal');
    if (zEl) zEl.textContent = zoomText();
    document.getElementById('ToggleAuthorInfoVisibility')?.classList.toggle('is-active', state.showAuthors);
    document.getElementById('ToggleVersionsVisibility')?.classList.toggle('is-active', state.drawer === 'versions');
    document.getElementById('ToggleRecycleBinVisibility')?.classList.toggle('is-active', state.drawer === 'trash');
    document.getElementById('ShowAccCheckerPane')?.classList.toggle('is-active', state.drawer === 'a11y');
  }

  // --- Zoom, Page Color & Rule Lines ---
  function applyZoom() {
    const scrollEl = getScrollEl(), wrap = scrollEl?.firstElementChild;
    if (!scrollEl || !wrap) return;
    if (state.zoomMode === 'fit') {
      const avail = Math.max(320, scrollEl.clientWidth - 24);
      state.zoom = Math.max(50, Math.min(200, Math.round((avail / 896) * 100)));
    }
    wrap.style.zoom = String(state.zoom / 100);
    scrollEl.style.overflowX = state.zoom > 100 ? 'auto' : '';
    syncButtons();
  }
  function setZoom(val) {
    rib()?.closePopover?.();
    state.zoomMode = val === 'fit' ? 'fit' : 'percent';
    if (val !== 'fit') state.zoom = Number(val) || 100;
    applyZoom();
    toast(val === 'fit' ? 'Zoom set to Fit width' : `Zoom set to ${state.zoom}%`);
  }
  const zoomTo100 = () => setZoom(100);
  function openZoomMenu(anchor) {
    const row = (val, label) => {
      const on = val === 'fit' ? state.zoomMode === 'fit' : (state.zoomMode === 'percent' && state.zoom === val);
      return `<button type="button" class="on-pop-item ${on ? 'font-semibold' : ''}" style="${on ? 'background:rgba(168,85,247,0.16);color:#a855f7;' : ''}" onclick="CloudBookViewTab.setZoom('${val}')"><span>${label}</span>${on ? '<span>✓</span>' : ''}</button>`;
    };
    rib()?.openPopover?.(anchor, ZOOM_LEVELS.map((z) => row(z, `${z}%`)).join('') + '<div class="on-pop-div"></div>' + row('fit', 'Fit'), 140);
  }

  function applyPageColor(hex, persist = true) {
    injectStyles();
    state.pageColor = hex || '';
    const scrollEl = getScrollEl();
    if (scrollEl) {
      scrollEl.style.backgroundColor = state.pageColor;
      scrollEl.classList.toggle('cb-page-tinted', Boolean(state.pageColor));
    }
    if (persist && getActiveKey()) {
      saveJson(PREFS_PREFIX + getActiveKey(), { pageColor: state.pageColor, ruleStyle: state.ruleStyle });
      global.CloudBookSync?.persistNote?.(getActiveKey());
    }
  }
  function setPageColor(hex) { rib()?.closePopover?.(); applyPageColor(hex, true); toast(hex ? `Page color set to ${hex}` : 'Page color cleared'); }
  function openPageColorMenu(anchor) {
    const swatches = PAGE_COLORS.map((c) => `<button type="button" class="cb-swatch ${state.pageColor === c ? 'is-active' : ''}" style="background:${c};" title="${c}" aria-label="Page color ${c}" onclick="CloudBookViewTab.setPageColor('${c}')"></button>`).join('');
    rib()?.openPopover?.(anchor, `<div class="on-pop-header">Page Color</div><div class="grid grid-cols-4 gap-1.5 px-1 pb-1">${swatches}</div><div class="on-pop-div"></div><button type="button" class="on-pop-item" onclick="CloudBookViewTab.setPageColor('')"><span class="flex items-center gap-2"><span class="w-3.5 h-3.5 rounded-full inline-block" style="background:#facc15;border:2px solid #f97316;"></span><span>No Color</span></span>${!state.pageColor ? '<span>✓</span>' : ''}</button>`, 156);
  }

  function ruleBgCss(styleId, preview = false) {
    const r = RULE_LINES.find((x) => x.id === styleId);
    if (r) {
      const sp = preview ? Math.max(6, Math.round(r.size * 0.36)) : r.size, ml = preview ? 9 : 38;
      return { image: `linear-gradient(90deg,transparent ${ml}px,rgba(242,145,143,0.75) ${ml}px,rgba(242,145,143,0.75) ${ml + 1.5}px,transparent ${ml + 1.5}px),repeating-linear-gradient(to bottom,transparent 0,transparent ${sp - 1}px,rgba(52,151,209,0.42) ${sp - 1}px,rgba(52,151,209,0.42) ${sp}px)`, size: 'auto' };
    }
    const g = GRID_LINES.find((x) => x.id === styleId);
    if (g) {
      const sz = preview ? Math.max(5, Math.round(g.size * 0.36)) : g.size;
      return { image: 'linear-gradient(to right,rgba(52,151,209,0.36) 1px,transparent 1px),linear-gradient(to bottom,rgba(52,151,209,0.36) 1px,transparent 1px)', size: `${sz}px ${sz}px` };
    }
    return { image: '', size: '' };
  }
  function applyRuleStyle(styleId, persist = true) {
    state.ruleStyle = styleId || 'none';
    const scrollEl = getScrollEl();
    if (scrollEl) {
      const css = ruleBgCss(state.ruleStyle, false);
      scrollEl.style.backgroundImage = css.image; scrollEl.style.backgroundSize = css.size;
      scrollEl.style.backgroundAttachment = css.image ? 'local' : ''; scrollEl.style.backgroundPosition = css.image ? '0 0' : '';
    }
    if (persist && getActiveKey()) {
      saveJson(PREFS_PREFIX + getActiveKey(), { pageColor: state.pageColor, ruleStyle: state.ruleStyle });
      global.CloudBookSync?.persistNote?.(getActiveKey());
    }
  }
  function setRuleStyle(styleId) { rib()?.closePopover?.(); applyRuleStyle(styleId, true); toast(styleId === 'none' ? 'Rule lines removed' : 'Page rule style updated'); }
  function openRuleLinesMenu(anchor) {
    const tile = (it) => { const css = ruleBgCss(it.id, true); return `<button type="button" class="cb-rule-tile ${state.ruleStyle === it.id ? 'is-active' : ''}" style="background-image:${css.image};background-size:${css.size};" title="${it.label}" aria-label="${it.label}" onclick="CloudBookViewTab.setRuleStyle('${it.id}')"></button>`; };
    rib()?.openPopover?.(anchor, `<div class="on-pop-header">Rule Lines</div><div class="grid grid-cols-4 gap-1.5 px-1 pb-1">${RULE_LINES.map(tile).join('')}</div><div class="on-pop-div"></div><div class="on-pop-header">Grid Lines</div><div class="grid grid-cols-4 gap-1.5 px-1 pb-1">${GRID_LINES.map(tile).join('')}</div><div class="on-pop-div"></div><button type="button" class="on-pop-item" onclick="CloudBookViewTab.setRuleStyle('none')"><span>None</span>${state.ruleStyle === 'none' ? '<span>✓</span>' : ''}</button>`, 206);
  }

  // --- Immersive Reader ---
  function stopSpeech() {
    try { global.speechSynthesis?.cancel(); } catch (e) {}
    state.reader.speaking = false; state.reader.paused = false;
    state.reader.els.forEach((el) => el.classList.remove('is-speaking'));
    updateReaderControls();
  }
  function speakAt(idx) {
    const synth = global.speechSynthesis;
    if (!synth) return toast('Read Aloud is not supported in this browser');
    if (idx >= state.reader.els.length) return stopSpeech();
    state.reader.idx = idx; state.reader.speaking = true; state.reader.paused = false;
    state.reader.els.forEach((el, i) => el.classList.toggle('is-speaking', i === idx));
    const utt = new SpeechSynthesisUtterance(state.reader.els[idx].innerText.trim());
    utt.onend = () => { if (state.reader.speaking && !state.reader.paused) speakAt(idx + 1); };
    utt.onerror = () => { state.reader.speaking = false; updateReaderControls(); };
    synth.speak(utt);
    updateReaderControls();
  }
  function readerPlayPause() {
    const synth = global.speechSynthesis;
    if (!synth) return toast('Read Aloud is not supported in this browser');
    if (!state.reader.speaking) { synth.cancel(); return speakAt(0); }
    state.reader.paused = !state.reader.paused;
    state.reader.paused ? synth.pause() : synth.resume();
    updateReaderControls();
  }
  function updateReaderControls() {
    const ov = document.getElementById('cbImmersiveOverlay');
    if (!ov) return;
    ov.className = `theme-${state.reader.theme}`;
    const body = document.getElementById('cbIrContent');
    if (body) { body.style.fontSize = ({ S: '15px', M: '18px', L: '22px', XL: '26px' })[state.reader.size] || '18px'; body.style.lineHeight = String(state.reader.spacing); }
    const cls = (on) => `px-2.5 py-1 rounded-md text-xs border cursor-pointer ${on ? 'bg-sky-500 text-white border-sky-500 font-semibold' : ''}`;
    ov.querySelectorAll('[data-ir-size]').forEach((b) => (b.className = cls(state.reader.size === b.dataset.irSize)));
    ov.querySelectorAll('[data-ir-sp]').forEach((b) => (b.className = cls(state.reader.spacing === parseFloat(b.dataset.irSp))));
    ov.querySelectorAll('[data-ir-th]').forEach((b) => (b.className = cls(state.reader.theme === b.dataset.irTh)));
    const playBtn = document.getElementById('cbIrPlayBtn');
    if (playBtn) playBtn.textContent = state.reader.speaking && !state.reader.paused ? '⏸ Pause' : '▶ Play';
  }
  function openImmersiveReader() {
    rib()?.closePopover?.(); injectStyles(); closeImmersiveReader();
    const title = getTitleEl()?.innerText.trim() || 'Untitled Note';
    const rawBody = getCleanNoteHtml(getBodyEl());
    const bodyHtml = global.sanitizeNoteHtml ? global.sanitizeNoteHtml(rawBody, { strict: true }) : '';
    const ov = document.createElement('div');
    ov.id = 'cbImmersiveOverlay';
    ov.innerHTML = `
      <div class="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-3" style="background:var(--ir-bar);border-color:var(--ir-bd);">
        <div class="flex flex-wrap items-center gap-3 text-xs">
          <span class="font-semibold">Immersive Reader</span>
          <div class="flex items-center gap-1"><span>Size:</span>${['S', 'M', 'L', 'XL'].map((s) => `<button type="button" data-ir-size="${s}" style="border-color:var(--ir-bd);">${s}</button>`).join('')}</div>
          <div class="flex items-center gap-1"><span>Spacing:</span>${[[1.4, '1.4×'], [1.8, '1.8×'], [2.2, '2.2×']].map(([v, l]) => `<button type="button" data-ir-sp="${v}" style="border-color:var(--ir-bd);">${l}</button>`).join('')}</div>
          <div class="flex items-center gap-1"><span>Theme:</span>${[['dark', 'Dark'], ['sepia', 'Sepia'], ['light', 'Light']].map(([t, l]) => `<button type="button" data-ir-th="${t}" style="border-color:var(--ir-bd);">${l}</button>`).join('')}</div>
        </div>
        <div class="flex items-center gap-2">
          <button id="cbIrPlayBtn" type="button" class="px-3 py-1 rounded-md text-xs font-semibold bg-sky-600 text-white cursor-pointer">▶ Play</button>
          <button id="cbIrStopBtn" type="button" class="px-2.5 py-1 rounded-md text-xs border cursor-pointer" style="border-color:var(--ir-bd);">■ Stop</button>
          <button id="cbIrCloseBtn" type="button" class="px-3 py-1 rounded-md text-xs border cursor-pointer" style="border-color:var(--ir-bd);">✕ Close</button>
        </div>
      </div>
      <div class="flex-1 overflow-y-auto px-6 py-10">
        <article id="cbIrContent" class="max-w-3xl mx-auto space-y-5">
          <h1 class="cb-ir-speakable text-3xl font-bold pb-3 border-b" style="border-color:var(--ir-bd);">${esc(title)}</h1>
          <div id="cbIrBody" class="space-y-4">${bodyHtml || '<p class="opacity-60 italic">This note has no body text yet.</p>'}</div>
        </article>
      </div>`;
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.irSize) state.reader.size = b.dataset.irSize;
      else if (b.dataset.irSp) state.reader.spacing = parseFloat(b.dataset.irSp);
      else if (b.dataset.irTh) state.reader.theme = b.dataset.irTh;
      else if (b.id === 'cbIrPlayBtn') return readerPlayPause();
      else if (b.id === 'cbIrStopBtn') return stopSpeech();
      else if (b.id === 'cbIrCloseBtn') return closeImmersiveReader();
      updateReaderControls();
    });
    document.body.appendChild(ov);
    const speakNodes = Array.from(ov.querySelectorAll('#cbIrContent > h1, #cbIrBody h1, #cbIrBody h2, #cbIrBody h3, #cbIrBody h4, #cbIrBody p, #cbIrBody li, #cbIrBody blockquote')).filter((el) => el.innerText.trim());
    speakNodes.forEach((el) => el.classList.add('cb-ir-speakable'));
    state.reader.els = speakNodes;
    updateReaderControls();
  }
  const closeImmersiveReader = () => { stopSpeech(); document.getElementById('cbImmersiveOverlay')?.remove(); };

  // --- Shared Drawer, Versions, Show Authors, Deleted Notes ---
  function closeDrawer() { state.drawer = null; document.getElementById('cbViewSideDrawer')?.remove(); syncButtons(); }
  function renderDrawer(kind, title, bodyHtml) {
    injectStyles(); state.drawer = kind;
    let d = document.getElementById('cbViewSideDrawer');
    if (!d) { d = document.createElement('aside'); d.id = 'cbViewSideDrawer'; document.body.appendChild(d); }
    d.innerHTML = `<div class="px-4 py-3 border-b flex items-center justify-between" style="border-color:var(--border-subtle);background:var(--bg-surface-variant);"><h3 class="text-sm font-semibold">${esc(title)}</h3><button type="button" class="on-rib-btn" onclick="CloudBookViewTab.closeDrawer()" aria-label="Close">✕</button></div><div class="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">${bodyHtml}</div>`;
    syncButtons();
  }

  const countWords = (html) => { const t = getCleanNoteHtml(html).replace(/<[^>]+>/g, ' ').trim(); return t ? t.split(/\s+/).length : 0; };
  function recordVersion(noteKey = getActiveKey(), label = 'Snapshot', force = false) {
    if (!noteKey) return;
    const notes = getNotes(), live = noteKey === getActiveKey();
    const title = (live ? getTitleEl()?.innerText.trim() : notes[noteKey]?.title) || notes[noteKey]?.title || 'Untitled';
    const content = live && getBodyEl() ? getCleanNoteHtml(getBodyEl()) : getCleanNoteHtml(notes[noteKey]?.content || '');
    const list = loadJson(VERSION_PREFIX + noteKey, []);
    if (!force && list[0] && list[0].title === title && list[0].content === content) return;
    const entry = { id: 'v-' + Date.now(), ts: Date.now(), label, title, content, words: countWords(content), author: getAuthorInfo().name };
    list.unshift(entry);
    saveJson(VERSION_PREFIX + noteKey, list.slice(0, 25));
    global.CloudBookSync?.persistVersion?.(noteKey, entry);
  }
  const saveVersionNow = () => { recordVersion(getActiveKey(), 'Manual snapshot', true); toast('Page version snapshot saved'); renderVersionsDrawer(); };
  function previewVersion(idx) {
    const v = loadJson(VERSION_PREFIX + getActiveKey(), [])[idx]; if (!v) return;
    const safePreviewHtml = global.sanitizeNoteHtml ? global.sanitizeNoteHtml(v.content || '') : '';
    rib()?.openModal?.({
      id: 'cbVersionPreviewModal', title: `Version Preview — ${new Date(v.ts).toLocaleString()}`, maxWidth: 'max-w-2xl',
      bodyHtml: `<div class="max-h-[60vh] overflow-y-auto space-y-3 p-3 rounded-xl border" style="border-color:var(--border-subtle);background:var(--bg-canvas);"><h4 class="text-lg font-bold">${esc(v.title)}</h4><div>${safePreviewHtml || '<em class="opacity-60">Empty note</em>'}</div></div>`,
      footerHtml: `<button type="button" data-modal-close class="px-3 py-1.5 rounded-lg border text-xs cursor-pointer" style="border-color:var(--border-subtle);">Close</button><button type="button" onclick="CloudBookViewTab.restoreVersion(${idx});CloudBookRibbon.closeModal('cbVersionPreviewModal')" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-purple-600 cursor-pointer">Restore This Version</button>`
    });
  }
  function restoreVersion(idx) {
    const key = getActiveKey(), v = loadJson(VERSION_PREFIX + key, [])[idx]; if (!v) return;
    const safeContent = global.sanitizeNoteHtml ? global.sanitizeNoteHtml(v.content || '') : '';
    const notes = getNotes();
    if (notes[key]) { notes[key].title = v.title; notes[key].content = safeContent; }
    if (getTitleEl()) getTitleEl().innerText = v.title;
    if (getBodyEl()) getBodyEl().innerHTML = safeContent;
    const bNote = document.getElementById('breadcrumbNote');
    if (bNote) bNote.innerText = `${v.title}.note`;
    const safeSelKey = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(key) : String(key).replace(/["\\]/g, '\\$&');
    const treeSpan = document.querySelector(`.note-tree-item[data-note-key="${safeSelKey}"] .note-title-span`);
    if (treeSpan) treeSpan.innerText = v.title;
    if (state.showAuthors) applyAuthorBadges(true);
    global.rebuildDocumentOutline?.();
    global.updateAllNoteIcons?.();
    global.saveLocalWorkspace?.();
    global.updateLocalStorageMeter?.();
    global.CloudBookSync?.persistNote?.(key);
    toast(`Restored version from ${new Date(v.ts).toLocaleTimeString()}`);
  }
  function renderVersionsDrawer() {
    const list = loadJson(VERSION_PREFIX + getActiveKey(), []);
    const rows = list.length ? list.map((v, i) => `<div class="p-2.5 rounded-xl border space-y-1.5" style="border-color:var(--border-subtle);background:var(--bg-surface-variant);"><div class="flex items-center justify-between gap-2"><span class="font-semibold">${esc(new Date(v.ts).toLocaleString())}</span><span class="opacity-70">${v.words} words</span></div><div class="opacity-75 truncate">${esc(v.label)} · ${esc(v.author)}</div><div class="flex items-center gap-2 pt-0.5"><button type="button" onclick="CloudBookViewTab.previewVersion(${i})" class="px-2.5 py-1 rounded-md border text-[11px] cursor-pointer" style="border-color:var(--border-subtle);">Preview</button><button type="button" onclick="CloudBookViewTab.restoreVersion(${i})" class="px-2.5 py-1 rounded-md text-[11px] font-semibold text-white bg-purple-600 cursor-pointer">Restore</button></div></div>`).join('') : '<p class="opacity-70 py-4 text-center">No saved versions for this note yet.</p>';
    renderDrawer('versions', 'Page Versions', `<button type="button" onclick="CloudBookViewTab.saveVersionNow()" class="w-full py-2 rounded-xl text-xs font-semibold text-white bg-purple-600 hover:bg-purple-700 cursor-pointer">+ Save Snapshot Now</button>${rows}`);
  }
  function toggleVersionsDrawer() {
    rib()?.closePopover?.();
    if (state.drawer === 'versions') return closeDrawer();
    const key = getActiveKey();
    recordVersion(key, 'Auto snapshot', false);
    renderVersionsDrawer();
    global.CloudBookSync?.syncVersionsForNote?.(key).then((rows) => {
      if (rows && state.drawer === 'versions' && getActiveKey() === key) {
        renderVersionsDrawer();
      }
    });
  }

  function applyAuthorBadges(on) {
    const body = getBodyEl(); if (!body) return;
    body.querySelectorAll('.cb-author-badge,[data-cb-nonpersistent="true"]').forEach((el) => el.remove());
    if (!on) { const k = getActiveKey(), n = getNotes(); if (k && n[k]) n[k].content = getCleanNoteHtml(body); return; }
    const { name, initial } = getAuthorInfo();
    const stamp = document.getElementById('noteTime')?.innerText.trim() || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    Array.from(body.children).forEach((sec) => {
      if (sec.tagName === 'SCRIPT' || sec.tagName === 'STYLE') return;
      const b = document.createElement('span');
      b.className = 'cb-author-badge'; b.setAttribute('contenteditable', 'false'); b.setAttribute('data-cb-nonpersistent', 'true');
      b.title = `Edited by ${name} (${stamp})`;
      b.innerHTML = `<span class="cb-author-dot">${esc(initial)}</span><span>${esc(stamp)}</span>`;
      sec.prepend(b);
    });
  }
  function toggleShowAuthors() { rib()?.closePopover?.(); state.showAuthors = !state.showAuthors; applyAuthorBadges(state.showAuthors); syncButtons(); toast(state.showAuthors ? 'Author badges shown' : 'Author badges hidden'); }

  function handleNoteDeleted(noteKey, noteObj) {
    const src = noteKey && (noteObj || getNotes()[noteKey]); if (!src) return;
    const list = loadJson(DELETED_KEY, []).filter((x) => x.key !== noteKey);
    list.unshift({ key: noteKey, title: src.title || 'Untitled Note', folder: src.folder || 'CS 204: Algorithms', date: src.date || '', time: src.time || '', isStarred: Boolean(src.isStarred), content: getCleanNoteHtml(src.content || ''), deletedAt: Date.now() });
    saveJson(DELETED_KEY, list);
    if (state.drawer === 'trash') renderDeletedNotesDrawer();
  }
  function restoreDeletedNote(idx) {
    const list = loadJson(DELETED_KEY, []), item = list[idx]; if (!item) return;
    const notes = getNotes(), key = notes[item.key] ? `${item.key}-${Date.now()}` : item.key;
    notes[key] = { title: item.title, folder: item.folder, date: item.date, time: item.time, isStarred: item.isStarred, content: item.content };
    const folders = getFolders(), fid = Object.keys(folders).find((id) => folders[id]?.title === item.folder) || 'folder-cs204';
    const parent = document.getElementById(`${fid}-children`) || document.querySelector('#sidebarTreeScrollContainer [id$="-children"]');
    if (parent && !document.querySelector(`.note-tree-item[data-note-key="${key}"]`)) {
      const el = document.createElement('div');
      el.id = key === 'avl-trees' ? 'note-item-avl' : `note-item-${key}`; el.setAttribute('data-note-key', key); el.setAttribute('draggable', 'true');
      el.className = 'note-tree-item group flex items-center justify-between px-3 py-2 rounded-2xl cursor-pointer transition select-none hover:bg-slate-500/10 font-normal';
      el.style.color = 'var(--text-secondary)';
      el.onclick = () => (typeof loadNote === 'function' ? loadNote(key) : global.loadNote?.(key));
      el.innerHTML = `<div class="flex items-center gap-2 min-w-0 pr-1 flex-1"><svg class="note-file-icon w-4 h-4 flex-shrink-0" style="color:var(--text-muted);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg><span class="truncate note-title-span">${esc(item.title)}</span></div><div class="note-actions flex items-center gap-0.5 ml-auto pl-1 flex-shrink-0 opacity-0 group-hover:opacity-100" onclick="event.stopPropagation()"><button onclick="openNoteMenu(this.closest('.note-tree-item')?.dataset.noteKey,event)" class="more-btn p-1 rounded-md text-neutral-400 hover:text-white" title="Note Options">⋮</button></div>`;
      parent.appendChild(el);
    }
    list.splice(idx, 1); saveJson(DELETED_KEY, list);
    global.CloudBookSync?.restoreDeletedNote?.(item.key);
    global.updateAllNoteIcons?.(); global.updateAllFolderIcons?.(); global.saveLocalWorkspace?.(); global.updateLocalStorageMeter?.();
    (typeof loadNote === 'function' ? loadNote : global.loadNote)?.(key);
    renderDeletedNotesDrawer(); toast(`Restored "${item.title}"`);
  }
  function permanentlyDeleteNote(idx) {
    const list = loadJson(DELETED_KEY, []), [rem] = list.splice(idx, 1);
    saveJson(DELETED_KEY, list);
    if (rem?.key) global.CloudBookSync?.deleteNotePermanently?.(rem.key);
    renderDeletedNotesDrawer();
    if (rem) toast(`Permanently deleted "${rem.title}"`);
  }
  function emptyDeletedNotes() {
    saveJson(DELETED_KEY, []);
    global.CloudBookSync?.emptyDeletedNotes?.();
    renderDeletedNotesDrawer();
    toast('Deleted Notes emptied');
  }
  function refreshDeletedNotes() {
    if (state.drawer === 'trash') renderDeletedNotesDrawer();
  }
  function renderDeletedNotesDrawer() {
    const list = loadJson(DELETED_KEY, []);
    const rows = list.length ? list.map((n, i) => `<div class="p-2.5 rounded-xl border space-y-1.5" style="border-color:var(--border-subtle);background:var(--bg-surface-variant);"><div class="font-semibold truncate">${esc(n.title)}</div><div class="opacity-70">${esc(n.folder)} · Deleted ${esc(new Date(n.deletedAt).toLocaleString())}</div><div class="flex items-center gap-2 pt-0.5"><button type="button" onclick="CloudBookViewTab.restoreDeletedNote(${i})" class="px-2.5 py-1 rounded-md text-[11px] font-semibold text-white bg-emerald-600 cursor-pointer">Restore</button><button type="button" onclick="CloudBookViewTab.permanentlyDeleteNote(${i})" class="px-2.5 py-1 rounded-md border text-[11px] text-red-400 cursor-pointer" style="border-color:var(--border-subtle);">Delete Permanently</button></div></div>`).join('') : '<p class="opacity-70 py-6 text-center">No deleted notes in trash.</p>';
    renderDrawer('trash', 'Deleted Notes', `${list.length ? '<button type="button" onclick="CloudBookViewTab.emptyDeletedNotes()" class="w-full py-1.5 rounded-xl border text-xs text-red-400 hover:bg-red-500/10 cursor-pointer" style="border-color:var(--border-subtle);">Empty Trash</button>' : ''}${rows}`);
  }
  function toggleDeletedNotesDrawer() { rib()?.closePopover?.(); if (state.drawer === 'trash') return closeDrawer(); renderDeletedNotesDrawer(); }

  // --- Accessibility Checker ---
  let a11yTargets = [];
  const parseRgb = (s) => { const m = String(s || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/); return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null; };
  function effectiveBgRgb(el) {
    for (let c = el; c && c !== document.documentElement; c = c.parentElement) {
      const rgb = parseRgb(getComputedStyle(c).backgroundColor);
      if (rgb && rgb[3] > 0.2) return rgb;
    }
    return document.body.classList.contains('theme-light') ? [255, 255, 255, 1] : [18, 18, 18, 1];
  }
  const lum = (c) => [0, 1, 2].reduce((a, i) => { const s = c[i] / 255; return a + (s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)) * [0.2126, 0.7152, 0.0722][i]; }, 0);
  const contrastRatio = (fg, bg) => { const l1 = lum(fg), l2 = lum(bg); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };

  function auditAccessibility() {
    const issues = []; a11yTargets = [];
    const titleEl = getTitleEl(), body = getBodyEl();
    const push = (el, item) => { a11yTargets.push(el); issues.push({ idx: a11yTargets.length - 1, ...item }); };
    if (titleEl && !titleEl.innerText.trim()) push(titleEl, { kind: 'title', msg: 'Missing document title' });
    if (!body) return issues;
    body.querySelectorAll('img').forEach((img) => { if (!img.getAttribute('alt')?.trim()) push(img, { kind: 'alt', msg: 'Image missing alternative text' }); });
    let prevLv = 1;
    body.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => {
      if (h.closest('.cb-author-badge')) return;
      const lv = parseInt(h.tagName[1], 10);
      if (!h.innerText.trim()) push(h, { kind: 'empty', msg: `Empty ${h.tagName} heading` });
      else if (lv - prevLv > 1) push(h, { kind: 'heading', targetLv: prevLv + 1, msg: `Skipped heading level (H${prevLv} → H${lv})` });
      prevLv = lv;
    });
    body.querySelectorAll('a').forEach((a) => { if (!a.innerText.trim() && !a.getAttribute('aria-label')?.trim() && !a.querySelector('img[alt]')) push(a, { kind: 'empty', msg: 'Empty link without accessible label' }); });
    body.querySelectorAll('p,span,div,h1,h2,h3,h4,h5,h6,li,a').forEach((el) => {
      if (el.closest('.cb-author-badge') || !Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      const cs = getComputedStyle(el), fg = parseRgb(cs.color), bg = effectiveBgRgb(el);
      if (!fg || !bg) return;
      const ratio = contrastRatio(fg, bg), px = parseFloat(cs.fontSize) || 14;
      const minR = (px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight, 10) >= 700)) ? 3.0 : 4.5;
      if (ratio < minR) push(el, { kind: 'contrast', msg: `Low contrast (${ratio.toFixed(1)}:1) on "${el.innerText.trim().slice(0, 26)}"` });
    });
    return issues;
  }
  function focusA11yIssue(idx) { const el = a11yTargets[idx]; if (!el) return; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('pulse-glow'); setTimeout(() => el.classList.remove('pulse-glow'), 1800); }
  function fixA11yAltText(idx) { const img = a11yTargets[idx]; if (!img) return; img.setAttribute('alt', document.getElementById(`cbAltInp-${idx}`)?.value.trim() || 'Note image'); global.handleContentEdit?.(); toast('Added image alt text'); renderA11yDrawer(); }
  function fixA11yHeading(idx, lv) {
    const oldH = a11yTargets[idx]; if (!oldH) return;
    const h = document.createElement(`h${lv}`);
    if (oldH.id) h.id = oldH.id;
    h.className = oldH.className; h.style.cssText = oldH.style.cssText; h.innerHTML = oldH.innerHTML;
    oldH.replaceWith(h); global.handleContentEdit?.(); global.rebuildDocumentOutline?.(); toast(`Adjusted heading to H${lv}`); renderA11yDrawer();
  }
  function removeEmptyA11yEl(idx) { a11yTargets[idx]?.remove(); global.handleContentEdit?.(); toast('Removed empty element'); renderA11yDrawer(); }
  function fixA11yContrast(idx) { const el = a11yTargets[idx]; if (!el) return; el.style.color = lum(effectiveBgRgb(el)) > 0.4 ? '#111827' : '#f9fafb'; global.handleContentEdit?.(); toast('Adjusted text contrast'); renderA11yDrawer(); }
  function renderA11yDrawer() {
    const issues = auditAccessibility();
    const listHtml = issues.length ? issues.map((iss) => {
      const fixBtn = iss.kind === 'heading' ? `<button type="button" onclick="CloudBookViewTab.fixA11yHeading(${iss.idx},${iss.targetLv})" class="px-2.5 py-1 rounded text-[11px] font-semibold text-white bg-sky-600 cursor-pointer">Fix to H${iss.targetLv}</button>`
        : iss.kind === 'empty' ? `<button type="button" onclick="CloudBookViewTab.removeEmptyA11yEl(${iss.idx})" class="px-2.5 py-1 rounded text-[11px] font-semibold text-white bg-amber-600 cursor-pointer">Remove Empty</button>`
        : iss.kind === 'contrast' ? `<button type="button" onclick="CloudBookViewTab.fixA11yContrast(${iss.idx})" class="px-2.5 py-1 rounded text-[11px] font-semibold text-white bg-sky-600 cursor-pointer">Fix Contrast</button>` : '';
      const altRow = iss.kind === 'alt' ? `<div class="flex gap-1.5 pt-1"><input id="cbAltInp-${iss.idx}" type="text" placeholder="Describe image..." class="flex-1 px-2 py-1 rounded border text-[11px]" style="border-color:var(--border-subtle);background:var(--bg-surface);color:var(--text-main);" /><button type="button" onclick="CloudBookViewTab.fixA11yAltText(${iss.idx})" class="px-2.5 py-1 rounded text-[11px] font-semibold text-white bg-sky-600 cursor-pointer">Apply</button></div>` : '';
      return `<div class="p-2.5 rounded-xl border space-y-1.5" style="border-color:var(--border-subtle);background:var(--bg-surface-variant);"><div class="font-medium">${esc(iss.msg)}</div><div class="flex flex-wrap gap-1.5"><button type="button" onclick="CloudBookViewTab.focusA11yIssue(${iss.idx})" class="px-2.5 py-1 rounded border text-[11px] cursor-pointer" style="border-color:var(--border-subtle);">Focus</button>${fixBtn}</div>${altRow}</div>`;
    }).join('') : `<div class="p-4 rounded-xl border text-center space-y-1" style="border-color:var(--border-subtle);background:var(--bg-surface-variant);"><div class="text-emerald-400 font-semibold">✓ No accessibility issues found</div><p class="opacity-70">Headings, alt text, links, and contrast look great.</p></div>`;
    renderDrawer('a11y', 'Accessibility Checker', `<div class="flex items-center justify-between px-1"><span class="opacity-75">${issues.length} issue(s) found</span><button type="button" onclick="CloudBookViewTab.openAccessibilityChecker(true)" class="text-sky-400 hover:underline cursor-pointer">Re-check</button></div>${listHtml}`);
  }
  function openAccessibilityChecker(force) { rib()?.closePopover?.(); if (force !== true && state.drawer === 'a11y') return closeDrawer(); renderA11yDrawer(); }

  // --- Lifecycle ---
  function onNoteLoaded(noteKey = getActiveKey()) {
    const notes = getNotes();
    if (state.lastNoteKey && state.lastNoteKey !== noteKey && notes[state.lastNoteKey]?.content) {
      notes[state.lastNoteKey].content = getCleanNoteHtml(notes[state.lastNoteKey].content);
    }
    state.lastNoteKey = noteKey;
    const body = getBodyEl();
    if (body) body.querySelectorAll('.cb-author-badge,[data-cb-nonpersistent="true"]').forEach((el) => el.remove());
    const prefs = loadJson(PREFS_PREFIX + noteKey, { pageColor: '', ruleStyle: 'none' });
    applyPageColor(prefs.pageColor || '', false);
    applyRuleStyle(prefs.ruleStyle || 'none', false);
    applyZoom();
    if (state.showAuthors) applyAuthorBadges(true);
    recordVersion(noteKey, 'Loaded baseline', false);
    if (state.drawer === 'versions') renderVersionsDrawer();
    else if (state.drawer === 'a11y') renderA11yDrawer();
  }

  function init() {
    injectStyles();
    global.CloudBookSupabase?.getUser?.().then(({ user }) => {
      if (!user) return;
      const name = user.user_metadata?.full_name || user.email || 'Author';
      state.user = { name, initial: (name.trim()[0] || 'A').toUpperCase() };
      if (state.showAuthors) applyAuthorBadges(true);
    }).catch(() => {});
    onNoteLoaded(getActiveKey());
    global.addEventListener('resize', () => { if (state.zoomMode === 'fit') applyZoom(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (document.getElementById('cbImmersiveOverlay')) closeImmersiveReader();
        else if (state.drawer) closeDrawer();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.CloudBookViewTab = {
    buildHtml, onNoteLoaded, recordVersion, handleNoteDeleted, getCleanNoteHtml,
    openImmersiveReader, closeImmersiveReader, openZoomMenu, setZoom, zoomTo100,
    openPageColorMenu, setPageColor, openRuleLinesMenu, setRuleStyle,
    toggleVersionsDrawer, saveVersionNow, previewVersion, restoreVersion,
    toggleShowAuthors, toggleDeletedNotesDrawer, restoreDeletedNote, permanentlyDeleteNote, emptyDeletedNotes, refreshDeletedNotes,
    openAccessibilityChecker, focusA11yIssue, fixA11yAltText, fixA11yHeading, removeEmptyA11yEl, fixA11yContrast, closeDrawer
  };
})(window);
