/**
 * CloudBook OneNote Online-Parity Insert Tab Module
 * Controls: Table (10x8 grid), File (Attachment & Printout), Picture (Device, Camera, Web),
 * Insert Link, Audio (Voice Recorder), Symbol (5x5 + modal), Emoji (5x5 + modal), Office Add-ins.
 */
(function (global) {
  'use strict';

  const SYMBOLS_5X5 = '• € £ ¥ © ® ™ ± ≠ ≤ ≥ ÷ × ∞ µ α β π Ω Σ ° Δ ☺ ♥ ₹'.split(' ');

  const MORE_SYMBOLS = {
    Math: '± ≠ ≤ ≥ ÷ × ∞ √ ∑ ∏ ∫ ∂ ∇ ≈ ≡ ∈ ∉ ⊂ ∪ ∩ ∀ ∃ ∴ ° ‰'.split(' '),
    Greek: 'α β γ δ ε ζ η θ ι κ λ µ ν ξ π ρ σ τ φ χ ψ ω Δ Σ Ω'.split(' '),
    Arrows: '← ↑ → ↓ ↔ ↕ ↖ ↗ ↘ ↙ ⇐ ⇑ ⇒ ⇓ ⇔ ↩ ↪ ↺ ↻ ➔ ➜ ➤ ⟵ ⟶ ⟷'.split(' '),
    Currency: '$ € £ ¥ ₹ ¢ ₩ ₽ ₺ ₴ ₦ ₱ ฿ ₫ ₪ ₡ ƒ ₲ ₭ ₮ ₵ ₸ ₼ ₿ ¤'.split(' ')
  };

  const EMOJIS_5X5 = '😃 😁 😂 🤣 😀 😄 😅 😆 😉 😊 😋 😎 😍 😘 😗 😙 😚 🙂 🤗 🤔 😐 😑 😶 🙄 😏'.split(' ');

  const MORE_EMOJIS = {
    Smileys: '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 😊 😇 😍 🤩 😘 😋 😎 🤓 🧐 🤔 🤗 🥳 😴 🤯 🥺 😭'.split(' '),
    Hands: '👍 👎 👏 🙌 👐 🤝 🙏 ✌️ 🤞 🤟 🤘 👌 🤌 👋 🤚 ✋ 💪 ☝️ 👆 👇 👈 👉 ✍️ 🫶 🫡'.split(' '),
    Symbols: '❤️ 🧡 💛 💚 💙 💜 🖤 ⭐ 🌟 ✨ 🔥 ⚡ ✅ ❌ ⚠️ ❓ ❗ 💯 🎯 🚀 🏆 🎉 🔔 📌 ♻️'.split(' '),
    Objects: '📝 📓 📚 📎 📁 📅 🕒 💡 🔍 🔒 🔑 💻 🖥️ 📱 📷 🎙️ 🎧 🔗 📊 📈 🧪 🎨 🛠️ ⚙️ ☁️'.split(' ')
  };

  const ICONS = {
    caret: `<svg class="w-2.5 h-2.5 opacity-75 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>`,
    table: `<svg class="w-4 h-4" viewBox="0 0 20 20" fill="none"><rect x="2" y="3" width="16" height="4" rx="0.8" fill="#38bdf8" fill-opacity="0.28"/><rect x="2" y="3" width="16" height="14" rx="1.5" stroke="currentColor" stroke-width="1.4"/><line x1="2" y1="7.5" x2="18" y2="7.5" stroke="currentColor" stroke-width="1.3"/><line x1="2" y1="12.2" x2="18" y2="12.2" stroke="currentColor" stroke-width="1.2"/><line x1="7.3" y1="3" x2="7.3" y2="17" stroke="currentColor" stroke-width="1.2"/><line x1="12.7" y1="3" x2="12.7" y2="17" stroke="currentColor" stroke-width="1.2"/></svg>`,
    file: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>`,
    printout: `<svg class="w-4 h-4 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    picture: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5" fill="#facc15" stroke="none"/><path d="m21 16-5-5-4 4-2.5-2.5L3 19" fill="#38bdf8" fill-opacity="0.2"/></svg>`,
    camera: `<svg class="w-4 h-4 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    globe: `<svg class="w-4 h-4 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
    link: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    audio: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="4.5" fill="#ef4444"/></svg>`,
    symbol: `<span class="w-4 text-center text-[14px] font-serif leading-none">Ω</span>`,
    emoji: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5s1.3 2 3.5 2 3.5-2 3.5-2"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/></svg>`,
    addins: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"><polygon points="12 2.5 20.5 7.3 20.5 16.7 12 21.5 3.5 16.7 3.5 7.3" fill="#3b82f6" fill-opacity="0.22" stroke="#3b82f6" stroke-width="1.7" stroke-linejoin="round"/><path d="M3.5 7.3 12 12l8.5-4.7M12 12v9.5" stroke="#3b82f6" stroke-width="1.5" stroke-linejoin="round"/></svg>`
  };

  let savedRange = null, cameraStream = null, cameraObserver = null;
  let audioRecorder = null, audioStream = null, audioTimer = null, audioSeconds = 0, audioCancelled = false;

  const rib = () => global.CloudBookRibbon;
  const getEditor = () => document.getElementById('editableNoteBody');
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const fmtBytes = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`);
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const closeBtn = `<button type="button" data-modal-close class="px-3 py-1.5 rounded-lg border text-xs cursor-pointer" style="border-color:var(--border-subtle);">Close</button>`;
  const boxStyle = 'background-color:var(--bg-surface-variant);border-color:var(--border-subtle);color:var(--text-main);';
  const popItem = (icon, label, fn) => `<button type="button" class="on-pop-item" onclick="CloudBookInsertTab.${fn}"><span class="flex items-center gap-2">${icon}<span>${label}</span></span></button>`;
  const modalBtns = (okFn, okLabel, okExtra = '') =>
    `<button type="button" data-modal-close class="px-3 py-1.5 rounded-lg border text-xs cursor-pointer" style="border-color:var(--border-subtle);">Cancel</button><button type="button" ${okExtra} onclick="CloudBookInsertTab.${okFn}" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-45" style="background-color:#7c3aed;">${okLabel}</button>`;

  function captureSelection() {
    const editor = getEditor(), sel = window.getSelection();
    if (editor && sel?.rangeCount > 0 && editor.contains(sel.anchorNode)) {
      savedRange = sel.getRangeAt(0).cloneRange();
      return sel.toString();
    }
    return (savedRange = null, '');
  }

  function restoreCaretAndFocus() {
    const editor = getEditor();
    if (!editor) return null;
    if (savedRange && editor.contains(savedRange.commonAncestorContainer)) {
      try { editor.focus(); const sel = window.getSelection(); sel?.removeAllRanges(); sel?.addRange(savedRange); return editor; } catch (e) {}
    }
    rib()?.focusEditorIfNeeded?.();
    return editor;
  }

  function insertAtCaret(content, asText = false) {
    if (!rib()?.ensureEditAllowed?.()) return false;
    const editor = restoreCaretAndFocus();
    if (!editor) return false;
    if (!document.execCommand(asText ? 'insertText' : 'insertHTML', false, content)) {
      editor.insertAdjacentHTML('beforeend', asText ? esc(content) : content);
    }
    savedRange = null;
    global.handleContentEdit?.();
    return true;
  }

  function sanitizeUrl(raw, allowDataImg = false) {
    const v = String(raw || '').trim();
    if (!v) return '';
    if (allowDataImg && /^data:image\/[a-z0-9.+-]+;base64,/i.test(v)) return v;
    if (/^(javascript|vbscript|data):/i.test(v)) return '';
    return /^(https?:\/\/|mailto:|tel:)/i.test(v) ? v : `https://${v}`;
  }

  function pickFile(accept, onFile) {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: accept || '*/*', className: 'hidden' });
    input.addEventListener('change', (e) => { const file = e.target.files?.[0]; if (file) onFile(file, e); input.remove(); });
    document.body.appendChild(input);
    input.click();
  }

  async function resolveAssetSrc(file, uploadToCloud = true) {
    if (uploadToCloud && global.CloudBookSync?.isAuthenticated?.()) {
      try {
        const up = await global.CloudBookSync.uploadAsset(file, file?.name || 'cloudbook-asset');
        if (up?.publicUrl) return up.publicUrl;
      } catch (e) {}
    }
    if (file.size <= 8 * 1024 * 1024) {
      return await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = (ev) => resolve(ev.target?.result || URL.createObjectURL(file));
        r.onerror = () => resolve(URL.createObjectURL(file));
        r.readAsDataURL(file);
      });
    }
    return URL.createObjectURL(file);
  }

  // 1. Ribbon Markup (8 Controls, NO internal dividers, trailing .on-rib-sep)
  function buildHtml(layout) {
    const isClassic = (layout || rib()?.getRibbonLayout?.()) === 'classic';
    const cls = isClassic ? 'on-rib-tall on-rib-edit whitespace-nowrap flex-shrink-0' : 'on-rib-btn px-2 on-rib-edit whitespace-nowrap flex-shrink-0';
    const btn = (id, title, icon, label, caret, fn) => {
      const inner = isClassic
        ? `${icon}<span class="inline-flex items-center gap-0.5 text-[10.5px] whitespace-nowrap">${label}${caret ? ICONS.caret : ''}</span>`
        : `${icon}<span class="inline-flex items-center gap-1 text-[11.5px] whitespace-nowrap">${label}${caret ? ICONS.caret : ''}</span>`;
      return `<button id="${id}" type="button" onmousedown="event.preventDefault()" onclick="CloudBookInsertTab.${fn}" class="${cls}" title="${title}" aria-label="${title}">${inner}</button>`;
    };
    return [
      btn('Table', 'Table', ICONS.table, 'Table', true, 'openTableMenu(this)'),
      btn('File', 'File', ICONS.file, 'File', true, 'openFileMenu(this)'),
      btn('Picture', 'Picture', ICONS.picture, 'Picture', true, 'openPictureMenu(this)'),
      btn('InsertLink', 'Insert Link', ICONS.link, 'Insert Link', false, 'openLinkModal()'),
      btn('RecordAudio', 'Audio', ICONS.audio, 'Audio', false, 'toggleAudioRecording()'),
      btn('InsertSymbol', 'Symbol', ICONS.symbol, 'Symbol', true, 'openSymbolMenu(this)'),
      btn('InsertEmoji', 'Emoji', ICONS.emoji, 'Emoji', true, 'openEmojiMenu(this)'),
      btn('LaunchAppForOfficeDialog', 'Office Add-ins', ICONS.addins, 'Office Add-ins', false, 'openAddinsModal()'),
      `<div class="on-rib-sep${isClassic ? ' self-center' : ''}"></div>`
    ].join('');
  }

  // 2. Table (10 cols x 8 rows interactive hover grid)
  function openTableMenu(el) {
    if (!rib()?.ensureEditAllowed?.()) return;
    captureSelection();
    const cells = Array.from({ length: 80 }, (_, i) => {
      const c = (i % 10) + 1, r = Math.floor(i / 10) + 1;
      return `<button type="button" data-col="${c}" data-row="${r}" aria-label="${c} by ${r} table" style="width:16px;height:16px;border-radius:2px;border:1px solid var(--border-strong);background:var(--bg-surface-variant);cursor:pointer;"></button>`;
    }).join('');
    const pop = rib()?.openPopover(el, `<div id="cbTableSizeLabel" class="on-pop-header">Table Size</div><div id="cbTableGrid" style="display:grid;grid-template-columns:repeat(10,16px);gap:2px;padding:2px 4px 6px;">${cells}</div>`, 204);
    if (!pop) return;
    const label = pop.querySelector('#cbTableSizeLabel'), grid = pop.querySelector('#cbTableGrid'), btns = Array.from(grid.querySelectorAll('button'));
    const paint = (cMax, rMax) => {
      if (label) label.textContent = cMax && rMax ? `Table Size: ${cMax} x ${rMax}` : 'Table Size';
      btns.forEach((b) => {
        const on = cMax && Number(b.dataset.col) <= cMax && Number(b.dataset.row) <= rMax;
        b.style.backgroundColor = on ? 'rgba(168,85,247,0.28)' : 'var(--bg-surface-variant)';
        b.style.borderColor = on ? '#a855f7' : 'var(--border-strong)';
      });
    };
    const onCell = (e) => { const b = e.target.closest('button[data-col]'); if (b) paint(Number(b.dataset.col), Number(b.dataset.row)); };
    grid.addEventListener('mouseover', onCell);
    grid.addEventListener('focusin', onCell);
    grid.addEventListener('mouseleave', () => paint(0, 0));
    grid.addEventListener('click', (e) => { const b = e.target.closest('button[data-col]'); if (b) insertTable(Number(b.dataset.col), Number(b.dataset.row)); });
  }

  function insertTable(cols, rows) {
    rib()?.closePopover();
    const C = Math.max(1, Math.min(10, Number(cols) || 1)), R = Math.max(1, Math.min(8, Number(rows) || 1));
    const trs = Array.from({ length: R }, (_, r) => `<tr>${Array.from({ length: C }, () => `<td style="border:1px solid var(--border-subtle);padding:6px 10px;min-width:56px;vertical-align:top;${r === 0 ? 'background-color:var(--bg-surface-variant);font-weight:500;' : ''}"><br></td>`).join('')}</tr>`).join('');
    insertAtCaret(`<div class="my-3 overflow-x-auto"><table class="w-full text-sm border-collapse" style="border:1px solid var(--border-strong);color:var(--text-main);"><tbody>${trs}</tbody></table></div><p><br></p>`);
  }

  // 3. File (Attachment & Printout)
  function openFileMenu(el) {
    if (!rib()?.ensureEditAllowed?.()) return;
    captureSelection();
    rib()?.openPopover(el, popItem(ICONS.file, 'Insert File Attachment', 'triggerFileAttachment()') + popItem(ICONS.printout, 'Insert File Printout', 'triggerFilePrintout()'), 215);
  }

  function triggerFileAttachment() {
    rib()?.closePopover();
    if (!rib()?.ensureEditAllowed?.()) return;
    pickFile('*/*', async (file) => {
      const href = await resolveAssetSrc(file, true);
      insertAtCaret(`<div class="my-3 p-3 rounded-xl border flex items-center justify-between gap-3" contenteditable="false" style="${boxStyle}"><div class="flex items-center gap-2.5 min-w-0"><span class="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style="background-color:var(--google-blue-container);color:var(--google-blue);">📎</span><div class="min-w-0"><div class="text-xs font-semibold truncate">${esc(file.name)}</div><div class="text-[11px]" style="color:var(--text-muted);">${esc(fmtBytes(file.size))} &bull; Attachment</div></div></div><a href="${esc(href)}" download="${esc(file.name)}" class="px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0 no-underline" style="background-color:var(--google-blue-container);color:var(--google-blue);">Download</a></div><p><br></p>`);
    });
  }

  function triggerFilePrintout() {
    rib()?.closePopover();
    if (!rib()?.ensureEditAllowed?.()) return;
    pickFile('.txt,.md,.json,.csv,.html,.pdf,image/*', async (file) => {
      const lower = (file.name || '').toLowerCase();
      let bodyHtml = '';
      if (file.type?.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(lower)) {
        bodyHtml = `<div class="p-4 flex justify-center" style="background-color:var(--bg-canvas);"><img src="${esc(await resolveAssetSrc(file, true))}" alt="${esc(file.name)}" class="max-h-96 max-w-full rounded-lg object-contain"></div>`;
      } else if (file.type === 'application/pdf' || lower.endsWith('.pdf')) {
        const src = await resolveAssetSrc(file, false);
        bodyHtml = `<object data="${esc(src)}" type="application/pdf" class="w-full h-96 block bg-white"><div class="p-4 text-xs">PDF preview unavailable — <a href="${esc(src)}" download="${esc(file.name)}" class="underline">Download PDF</a></div></object>`;
      } else {
        const txt = await new Promise((res) => { const r = new FileReader(); r.onload = (ev) => res(String(ev.target?.result || '')); r.onerror = () => res('[Unable to read file]'); r.readAsText(file); });
        bodyHtml = `<pre class="p-4 text-xs font-mono whitespace-pre-wrap break-words max-h-96 overflow-y-auto m-0" style="background-color:var(--bg-code);color:var(--text-main);">${esc(txt.length > 40000 ? `${txt.slice(0, 40000)}\n\n... (truncated)` : txt)}</pre>`;
      }
      insertAtCaret(`<div class="my-4 rounded-xl border overflow-hidden" contenteditable="false" style="background-color:var(--bg-surface);border-color:var(--border-subtle);"><div class="px-3.5 py-2 border-b flex items-center justify-between text-xs" style="${boxStyle}"><span class="font-semibold truncate">🖨️ ${esc(file.name)}</span><span class="text-[11px] flex-shrink-0" style="color:var(--text-muted);">${esc(fmtBytes(file.size))} &bull; Printout</span></div>${bodyHtml}</div><p><br></p>`);
    });
  }

  // 4. Picture (This Device, Camera, Search on Web)
  function openPictureMenu(el) {
    if (!rib()?.ensureEditAllowed?.()) return;
    captureSelection();
    rib()?.openPopover(el, `<div class="on-pop-header">Insert Picture From</div>` + popItem(ICONS.picture, 'This Device', 'triggerDeviceImage()') + popItem(ICONS.camera, 'Camera', 'openCameraModal()') + popItem(ICONS.globe, 'Search on Web', 'openWebImageModal()'), 200);
  }

  function triggerDeviceImage() {
    rib()?.closePopover();
    if (!rib()?.ensureEditAllowed?.()) return;
    pickFile('image/*', (file, e) => {
      if (typeof global.handleImageUpload === 'function') global.handleImageUpload(e);
      else resolveAssetSrc(file, true).then((src) => insertImageCard(src, file.name));
    });
  }

  function insertImageCard(src, alt) {
    insertAtCaret(`<figure class="my-4 rounded-xl border overflow-hidden" contenteditable="false" style="background-color:var(--bg-surface);border-color:var(--border-subtle);"><div class="p-4 flex justify-center" style="background-color:var(--bg-canvas);"><img src="${esc(src)}" alt="${esc(alt || 'Image')}" class="max-h-80 max-w-full rounded-lg object-contain"></div></figure><p><br></p>`);
  }

  function stopCameraStream() {
    if (cameraObserver) { cameraObserver.disconnect(); cameraObserver = null; }
    if (cameraStream) { cameraStream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} }); cameraStream = null; }
  }

  function closeCameraModal() {
    stopCameraStream();
    rib()?.closeModal?.('cbCameraModal');
  }

  function openCameraModal() {
    captureSelection();
    if (!rib()?.ensureEditAllowed?.()) return;
    stopCameraStream();
    const modal = rib()?.openModal({
      id: 'cbCameraModal', title: 'Camera Capture', maxWidth: 'max-w-md',
      bodyHtml: `<div class="rounded-xl overflow-hidden bg-black border flex items-center justify-center min-h-[210px]" style="border-color:var(--border-subtle);"><video id="cbCamVideo" autoplay playsinline muted class="w-full max-h-64 object-cover hidden"></video><div id="cbCamStatus" class="text-xs px-4 py-8 text-center text-neutral-300">Starting camera preview...</div></div>`,
      footerHtml: `<button type="button" onclick="CloudBookInsertTab.closeCameraModal()" class="px-3 py-1.5 rounded-lg border text-xs cursor-pointer" style="border-color:var(--border-subtle);">Cancel</button><button type="button" id="cbSnapCamBtn" disabled onclick="CloudBookInsertTab.snapCameraPhoto()" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-45" style="background-color:#7c3aed;">Snap &amp; Insert</button>`
    });
    if (!modal) return;
    cameraObserver = new MutationObserver(() => { if (!modal.isConnected) stopCameraStream(); });
    cameraObserver.observe(document.body, { childList: true });
    const video = modal.querySelector('#cbCamVideo'), status = modal.querySelector('#cbCamStatus'), snapBtn = modal.querySelector('#cbSnapCamBtn');
    if (!navigator.mediaDevices?.getUserMedia) { if (status) status.textContent = 'Camera API unavailable in this browser.'; return; }
    navigator.mediaDevices.getUserMedia({ video: true, audio: false }).then((stream) => {
      if (!modal.isConnected) { stream.getTracks().forEach((t) => t.stop()); return; }
      cameraStream = stream;
      if (video) {
        video.srcObject = stream;
        video.onloadedmetadata = () => { video.classList.remove('hidden'); status?.classList.add('hidden'); if (snapBtn) snapBtn.disabled = false; };
      }
    }).catch(() => { if (status) status.textContent = 'Camera access denied or no camera device found.'; });
  }

  async function snapCameraPhoto() {
    const video = document.getElementById('cbCamVideo');
    if (!video || !video.videoWidth) return;
    const canvas = Object.assign(document.createElement('canvas'), { width: video.videoWidth, height: video.videoHeight });
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    let src = canvas.toDataURL('image/png');
    closeCameraModal();
    if (global.CloudBookSync?.isAuthenticated?.() && typeof canvas.toBlob === 'function') {
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/png'));
      if (blob) {
        const up = await global.CloudBookSync.uploadAsset(new File([blob], `camera-${Date.now()}.png`, { type: 'image/png' })).catch(() => null);
        if (up?.publicUrl) src = up.publicUrl;
      }
    }
    insertImageCard(src, 'Camera snapshot');
  }

  function openWebImageModal() {
    captureSelection();
    const modal = rib()?.openModal({
      id: 'cbWebImageModal', title: 'Search on Web', maxWidth: 'max-w-md',
      bodyHtml: `<div class="space-y-3"><div class="flex gap-1.5"><input id="cbWebImgInput" type="text" placeholder="Paste image URL or search keyword..." class="flex-1 px-3 py-1.5 rounded-lg border text-xs focus:outline-none" style="${boxStyle}"><button type="button" id="cbWebImgSearchBtn" class="px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer" style="${boxStyle}">Search</button></div><div id="cbWebImgResults" class="hidden grid grid-cols-4 gap-1.5 max-h-36 overflow-y-auto"></div><div class="rounded-xl border p-3 flex items-center justify-center min-h-[150px]" style="background-color:var(--bg-canvas);border-color:var(--border-subtle);"><img id="cbWebImgPreview" alt="Preview" class="hidden max-h-44 max-w-full rounded-lg object-contain"><span id="cbWebImgPlaceholder" class="text-[11px]" style="color:var(--text-muted);">Live image preview will appear here</span></div></div>`,
      footerHtml: modalBtns('insertWebImage()', 'Insert into Note')
    });
    if (!modal) return;
    const input = modal.querySelector('#cbWebImgInput'), prev = modal.querySelector('#cbWebImgPreview'), ph = modal.querySelector('#cbWebImgPlaceholder'), resEl = modal.querySelector('#cbWebImgResults');
    const setMsg = (m) => { prev?.classList.add('hidden'); ph?.classList.remove('hidden'); if (ph) ph.textContent = m; };
    const showPreview = (val) => {
      const safe = /^(https?:\/\/|data:image\/)/i.test(val.trim()) ? val.trim() : '';
      if (!safe) return setMsg('Live image preview will appear here');
      prev.onload = () => { prev.classList.remove('hidden'); ph?.classList.add('hidden'); };
      prev.onerror = () => setMsg('Could not load image preview');
      prev.src = safe;
    };
    const runSearch = async () => {
      const q = (input?.value || '').trim();
      if (!q) return;
      if (/^https?:\/\//i.test(q)) return showPreview(q);
      resEl.classList.remove('hidden');
      resEl.innerHTML = `<div class="col-span-4 text-[11px] py-2 text-center" style="color:var(--text-muted);">Searching images...</div>`;
      try {
        const res = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(q)}&prop=imageinfo&iiprop=url|mime&iiurlwidth=320&format=json&origin=*`);
        const pages = Object.values((await res.json())?.query?.pages || {}).filter((p) => p.imageinfo?.[0]?.thumburl);
        resEl.innerHTML = pages.length
          ? pages.map((p) => `<button type="button" data-pick-url="${esc(p.imageinfo[0].url || p.imageinfo[0].thumburl)}" class="rounded-lg border overflow-hidden h-16 cursor-pointer hover:border-purple-400" style="border-color:var(--border-subtle);"><img src="${esc(p.imageinfo[0].thumburl)}" alt="" class="w-full h-full object-cover"></button>`).join('')
          : `<div class="col-span-4 text-[11px] py-2 text-center" style="color:var(--text-muted);">No images found. Paste an image URL above.</div>`;
      } catch (e) { resEl.innerHTML = `<div class="col-span-4 text-[11px] py-2 text-center" style="color:var(--text-muted);">Search unavailable. Paste an image URL above.</div>`; }
    };
    input?.addEventListener('input', () => showPreview(input.value));
    input?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } });
    modal.querySelector('#cbWebImgSearchBtn')?.addEventListener('click', runSearch);
    resEl?.addEventListener('click', (e) => { const b = e.target.closest('[data-pick-url]'); if (b && input) { input.value = b.dataset.pickUrl || ''; showPreview(input.value); } });
    input?.focus();
  }

  function insertWebImage() {
    if (!rib()?.ensureEditAllowed?.()) return;
    const url = sanitizeUrl(document.getElementById('cbWebImgInput')?.value || '', true);
    if (!url) { global.showToast?.('Enter a valid image URL'); return; }
    rib()?.closeModal?.('cbWebImageModal');
    insertImageCard(url, 'Web image');
  }

  // 5. Insert Link
  function openLinkModal() {
    if (!rib()?.ensureEditAllowed?.()) return;
    const selected = captureSelection();
    const modal = rib()?.openModal({
      id: 'cbInsertLinkModal', title: 'Insert Link', maxWidth: 'max-w-sm',
      bodyHtml: `<div class="space-y-3"><label class="block space-y-1"><span class="font-medium">Text to display</span><input id="cbLinkTextInput" type="text" value="${esc(selected)}" placeholder="Link text" class="w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none" style="${boxStyle}"></label><label class="block space-y-1"><span class="font-medium">Address</span><input id="cbLinkUrlInput" type="text" placeholder="https://example.com" class="w-full px-3 py-1.5 rounded-lg border text-xs focus:outline-none" style="${boxStyle}"></label></div>`,
      footerHtml: modalBtns('confirmInsertLink()', 'Insert')
    });
    const txt = modal?.querySelector('#cbLinkTextInput'), url = modal?.querySelector('#cbLinkUrlInput');
    [txt, url].forEach((i) => i?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); confirmInsertLink(); } }));
    (selected ? url : txt)?.focus();
  }

  function confirmInsertLink() {
    if (!rib()?.ensureEditAllowed?.()) return;
    const url = sanitizeUrl(document.getElementById('cbLinkUrlInput')?.value || '', false);
    if (!url) { global.showToast?.('Enter a valid URL address'); return; }
    const text = (document.getElementById('cbLinkTextInput')?.value || '').trim() || url;
    rib()?.closeModal?.('cbInsertLinkModal');
    insertAtCaret(`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="underline" style="color:var(--google-blue);">${esc(text)}</a>&nbsp;`);
  }

  // 6. Audio Recording
  function cleanupAudioUi() {
    clearInterval(audioTimer); audioTimer = null;
    if (audioStream) { audioStream.getTracks().forEach((t) => { try { t.stop(); } catch (e) {} }); audioStream = null; }
    audioRecorder = null;
    document.getElementById('cbAudioRecordingBar')?.remove();
    document.getElementById('RecordAudio')?.classList.remove('is-active');
  }

  async function toggleAudioRecording() {
    rib()?.closePopover();
    if (!rib()?.ensureEditAllowed?.()) return;
    if (audioRecorder?.state === 'recording') { stopAudioRecording(); return; }
    if (!navigator.mediaDevices?.getUserMedia || typeof global.MediaRecorder === 'undefined') { global.showToast?.('Audio recording unavailable'); return; }
    captureSelection();
    try { audioStream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { global.showToast?.('Microphone access blocked or unavailable'); return; }
    const chunks = [];
    audioCancelled = false; audioSeconds = 0;
    try { audioRecorder = new MediaRecorder(audioStream); }
    catch (e) { cleanupAudioUi(); global.showToast?.('Could not start audio recorder'); return; }
    audioRecorder.ondataavailable = (ev) => { if (ev.data?.size > 0) chunks.push(ev.data); };
    audioRecorder.onstop = async () => {
      const cancelled = audioCancelled, dur = fmtTime(audioSeconds), mime = audioRecorder?.mimeType || 'audio/webm';
      cleanupAudioUi();
      if (cancelled || chunks.length === 0) { if (cancelled) global.showToast?.('Recording cancelled'); return; }
      const src = await resolveAssetSrc(new File([new Blob(chunks, { type: mime })], `audio-${Date.now()}.webm`, { type: mime }), false);
      insertAtCaret(`<div class="my-3 p-3 rounded-xl border space-y-2" contenteditable="false" style="${boxStyle}"><div class="flex items-center justify-between text-xs"><span class="font-semibold flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-red-500 inline-block"></span>Audio Recording</span><span class="font-mono text-[11px]" style="color:var(--text-muted);">${esc(dur)}</span></div><audio controls src="${esc(src)}" class="w-full h-9"></audio></div><p><br></p>`);
    };
    const bar = Object.assign(document.createElement('div'), {
      id: 'cbAudioRecordingBar',
      className: 'fixed bottom-5 right-5 z-[68] px-3.5 py-2 rounded-full border flex items-center gap-3 text-xs'
    });
    bar.style.cssText = 'background-color:var(--bg-surface);border-color:var(--border-strong);color:var(--text-main);box-shadow:var(--outline-card-shadow);';
    bar.innerHTML = `<span class="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span><span class="font-medium">Recording</span><span id="cbAudioTimer" class="font-mono font-semibold">00:00</span><button type="button" onclick="CloudBookInsertTab.stopAudioRecording()" class="px-2.5 py-1 rounded-full text-[11px] font-semibold text-white cursor-pointer" style="background-color:#7c3aed;">Stop &amp; Save</button><button type="button" onclick="CloudBookInsertTab.cancelAudioRecording()" class="px-2 py-1 rounded-full border text-[11px] cursor-pointer" style="border-color:var(--border-subtle);">Cancel</button>`;
    document.body.appendChild(bar);
    document.getElementById('RecordAudio')?.classList.add('is-active');
    audioRecorder.start(250);
    audioTimer = setInterval(() => { audioSeconds += 1; const t = document.getElementById('cbAudioTimer'); if (t) t.textContent = fmtTime(audioSeconds); }, 1000);
  }

  function stopAudioRecording() { if (audioRecorder?.state === 'recording') { audioCancelled = false; audioRecorder.stop(); } else cleanupAudioUi(); }
  function cancelAudioRecording() { if (audioRecorder?.state === 'recording') { audioCancelled = true; audioRecorder.stop(); } else cleanupAudioUi(); }
  function openGlyphMenu(el, items, isEmoji, moreTitle, moreFn) {
    if (!rib()?.ensureEditAllowed?.()) return;
    captureSelection();
    const cells = items.map((g) => `<button type="button" onclick="CloudBookInsertTab.insertGlyph('${esc(g)}', true)" class="on-lib-card h-8 w-full ${isEmoji ? 'text-base' : 'text-sm font-serif'}" title="${esc(g)}">${esc(g)}</button>`).join('');
    rib()?.openPopover(el, `<div class="grid grid-cols-5 gap-1 p-1">${cells}</div><div class="on-pop-div"></div><button type="button" class="on-pop-item" onclick="CloudBookInsertTab.${moreFn}()"><span>${moreTitle}</span></button>`, 196);
  }
  const openSymbolMenu = (el) => openGlyphMenu(el, SYMBOLS_5X5, false, 'More Symbols...', 'openMoreSymbolsModal');
  const openEmojiMenu = (el) => openGlyphMenu(el, EMOJIS_5X5, true, 'More Emojis...', 'openMoreEmojisModal');
  function insertGlyph(glyph, fromPopover) { if (fromPopover) rib()?.closePopover(); else rib()?.closeModal?.(); insertAtCaret(glyph, true); }

  function openCategorizedGlyphModal(id, title, map, isEmoji) {
    const sections = Object.entries(map).map(([cat, list]) => `<div class="space-y-1.5"><div class="text-[11px] font-semibold uppercase tracking-wider" style="color:var(--text-muted);">${esc(cat)}</div><div class="grid grid-cols-8 gap-1">${list.map((g) => `<button type="button" onclick="CloudBookInsertTab.insertGlyph('${esc(g)}', false)" class="on-lib-card h-8 w-full ${isEmoji ? 'text-base' : 'text-sm font-serif'}" title="${esc(g)}">${esc(g)}</button>`).join('')}</div></div>`).join('');
    rib()?.openModal({ id, title, maxWidth: 'max-w-md', bodyHtml: `<div class="max-h-80 overflow-y-auto space-y-3 pr-1">${sections}</div>`, footerHtml: closeBtn });
  }
  const openMoreSymbolsModal = () => openCategorizedGlyphModal('cbMoreSymbolsModal', 'More Symbols', MORE_SYMBOLS, false);
  const openMoreEmojisModal = () => openCategorizedGlyphModal('cbMoreEmojisModal', 'More Emojis', MORE_EMOJIS, true);

  // 9. Office Add-ins Modal
  function openAddinsModal() {
    if (!rib()?.ensureEditAllowed?.()) return;
    captureSelection();
    const cards = [
      ['code', '&lt;/&gt;', 'Code Snippet Block (</>)', 'Insert a syntax-ready code block with line numbers'],
      ['mermaid', '◇', 'Mermaid Diagram Block', 'Insert an editable Mermaid flowchart diagram block'],
      ['equation', '∑', 'Block Equation (∑)', 'Insert a centered mathematical formula block'],
      ['callout', '💡', 'Callout Card', 'Insert an accented callout highlight box']
    ].map(([id, icon, title, desc]) => `<button type="button" onclick="CloudBookInsertTab.insertAddinBlock('${id}')" class="w-full p-3 rounded-xl border flex items-center gap-3 text-left cursor-pointer hover:border-purple-400 transition" style="${boxStyle}"><span class="w-9 h-9 rounded-lg flex items-center justify-center font-mono text-sm font-semibold flex-shrink-0" style="background-color:var(--google-blue-container);color:var(--google-blue);">${icon}</span><span class="min-w-0"><span class="block text-xs font-semibold">${title}</span><span class="block text-[11px]" style="color:var(--text-muted);">${desc}</span></span></button>`).join('');
    rib()?.openModal({ id: 'cbAddinsModal', title: 'Office Add-ins', maxWidth: 'max-w-md', bodyHtml: `<div class="space-y-2">${cards}</div>`, footerHtml: closeBtn });
  }

  function insertAddinBlock(kind) {
    rib()?.closeModal?.('cbAddinsModal');
    if (!rib()?.ensureEditAllowed?.()) return;
    restoreCaretAndFocus();
    if (kind === 'code' || kind === 'mermaid') {
      if (typeof global.insertCodeSnippet === 'function') {
        global.insertCodeSnippet();
        if (kind === 'mermaid') {
          const blocks = document.querySelectorAll('#editableNoteBody .code-block-container');
          const last = blocks[blocks.length - 1], hdr = last?.querySelector('.code-block-header span'), area = last?.querySelector('.code-editor-area');
          if (hdr) hdr.textContent = 'Mermaid';
          if (area) { area.textContent = 'graph TD;\n  A[Idea] --> B{Validate};\n  B -->|Yes| C[Ship];\n  B -->|No| D[Iterate];'; global.syncCodeBlockGutter?.(area); }
          global.handleContentEdit?.();
        }
        return;
      }
      insertAtCaret(`<pre class="my-3 p-3 rounded-xl border font-mono text-xs overflow-x-auto" style="background-color:var(--bg-code);border-color:var(--border-subtle);color:var(--text-main);">${esc(kind === 'mermaid' ? 'graph TD;\n  A[Idea] --> B[Ship];' : '// Code snippet')}</pre><p><br></p>`);
    } else if (kind === 'equation') {
      insertAtCaret(`<div class="my-3 p-3.5 rounded-xl border flex items-center gap-3" contenteditable="false" style="background-color:var(--bg-code);border-color:var(--border-subtle);"><span class="px-2 py-0.5 rounded text-xs font-serif font-semibold select-none" style="background-color:var(--google-blue-container);color:var(--google-blue);">∑</span><div class="flex-1 text-center font-mono text-sm focus:outline-none" contenteditable="true" style="color:var(--google-blue);">E = mc²</div></div><p><br></p>`);
    } else if (kind === 'callout') {
      insertAtCaret(`<div class="my-3 p-3.5 rounded-xl border flex items-start gap-3" contenteditable="false" style="${boxStyle}"><span class="text-base leading-6 select-none flex-shrink-0">💡</span><div class="flex-1 text-sm leading-6 focus:outline-none min-w-0" contenteditable="true" style="color:var(--text-main);"><p>Write a callout note here...</p></div></div><p><br></p>`);
    }
  }

  global.CloudBookInsertTab = {
    buildHtml, openTableMenu, insertTable, openFileMenu, triggerFileAttachment, triggerFilePrintout,
    openPictureMenu, triggerDeviceImage, openCameraModal, snapCameraPhoto, closeCameraModal, openWebImageModal, insertWebImage,
    openLinkModal, confirmInsertLink, toggleAudioRecording, stopAudioRecording, cancelAudioRecording,
    openSymbolMenu, openMoreSymbolsModal, openEmojiMenu, openMoreEmojisModal, insertGlyph, openAddinsModal, insertAddinBlock
  };
})(window);
