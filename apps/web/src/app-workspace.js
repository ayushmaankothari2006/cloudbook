    function applyOneNoteStyle(tag) {
      if (!tag) return;
      if (tag === 'H1' || tag === 'H2' || tag === 'H3') {
        insertHeading(tag);
      } else if (tag === 'code') {
        insertCodeSnippet();
      } else {
        document.execCommand('formatBlock', false, '<p>');
        handleContentEdit();
      }
    }

    function applyOneNoteTag(tagName) {
      if (!tagName) return;
      let badge = '';
      if (tagName === 'important') badge = '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 mr-1.5 border border-amber-500/30" contenteditable="false">⭐ IMPORTANT</span>&nbsp;';
      else if (tagName === 'question') badge = '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 mr-1.5 border border-blue-500/30" contenteditable="false">❓ QUESTION</span>&nbsp;';
      else if (tagName === 'definition') badge = '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 mr-1.5 border border-emerald-500/30" contenteditable="false">📌 DEFINITION</span>&nbsp;';
      else if (tagName === 'exam') badge = '<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-500/20 text-red-300 mr-1.5 border border-red-500/30" contenteditable="false">⚠️ EXAM</span>&nbsp;';

      document.execCommand('insertHTML', false, badge);
      handleContentEdit();
    }

    function insertTodoItem() {
      const todoHtml = `
        <div class="flex items-center gap-2.5 my-1.5" contenteditable="false">
          <input type="checkbox" onchange="this.nextElementSibling.classList.toggle('line-through', this.checked); this.nextElementSibling.classList.toggle('opacity-50', this.checked);"
                 class="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer">
          <span contenteditable="true" class="focus:outline-none text-sm" style="color: var(--text-main);">To-do item...</span>
        </div>
      `;
      document.execCommand('insertHTML', false, todoHtml);
      handleContentEdit();
    }

    function toggleDictation() {
      if (window.CloudBookRibbon?.toggleVoiceDictation) {
        window.CloudBookRibbon.toggleVoiceDictation();
      } else {
        notifyUnderDevelopment('Voice dictation');
      }
    }

    function handlePasteAction() {
      if (navigator.clipboard) {
        navigator.clipboard.readText().then(text => {
          if (text) {
            document.execCommand('insertText', false, text);
            handleContentEdit();
          }
        }).catch(() => {
          showToast('Paste ready: use Ctrl+V in editor');
        });
      } else {
        showToast('Paste ready: use Ctrl+V in editor');
      }
    }

    function formatDoubleDigitDate(dateStr) {
      if (!dateStr) return '01 November 2026, Sunday';
      let str = dateStr.trim();
      // Match "Sunday, 01 November 2026"
      const m1 = str.match(/^([A-Za-z]+),\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
      if (m1) {
        const dayName = m1[1];
        const dayNum = m1[2].padStart(2, '0');
        const month = m1[3];
        const year = m1[4];
        return `${dayNum} ${month} ${year}, ${dayName}`;
      }
      // Match "01 November 2026, Sunday" or "1 November 2026, Sunday"
      const m2 = str.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),?\s*([A-Za-z]+)?/);
      if (m2) {
        const dayNum = m2[1].padStart(2, '0');
        const month = m2[2];
        const year = m2[3];
        const dayName = m2[4] || 'Sunday';
        return `${dayNum} ${month} ${year}, ${dayName}`;
      }
      return str;
    }

    function formatDoubleDigitTime(timeStr) {
      if (!timeStr) return '08:59 PM';
      const m = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
      if (m) {
        const hh = m[1].padStart(2, '0');
        const mm = m[2];
        const ap = m[3].toUpperCase();
        return `${hh}:${mm} ${ap}`;
      }
      return timeStr;
    }

    // Notes Data with double digit date (Matching User Reference: "01 November 2026, Sunday" + "08:59 PM")
    const FOLDERS_DATA = {
      'folder-cs204': { title: 'CS 204: Algorithms', isStarred: true },
      'folder-db': { title: 'Databases & Engines', isStarred: false },
      'folder-archive': { title: 'Research & Sandbox', isStarred: false }
    };
    window.FOLDERS_DATA = FOLDERS_DATA;

    function toggleStarFolder(folderId, event) {
      if (event) event.stopPropagation();
      if (!FOLDERS_DATA[folderId]) {
        const titleEl = document.getElementById(`folder-title-${folderId.replace('folder-', '')}`) || document.getElementById(`folder-title-${folderId}`);
        const title = titleEl ? titleEl.innerText.trim() : 'Folder';
        FOLDERS_DATA[folderId] = { title, isStarred: false };
      }
      const folder = FOLDERS_DATA[folderId];
      folder.isStarred = !folder.isStarred;
      updateAllFolderIcons();
      saveLocalWorkspace();
      window.CloudBookNotionMenus?.refreshIfOpen?.();
      window.CloudBookSync?.persistFolder(folderId);

      if (folder.isStarred) {
        showToast(`Added "${folder.title}" to Bookmarks ⭐`);
      } else {
        showToast(`Removed "${folder.title}" from Bookmarks`);
      }
    }

    const NOTES_DATA = {
      'avl-trees': {
        title: 'AVL Trees & Self-Balancing Rotations',
        folder: 'CS 204: Algorithms',
        date: '01 November 2026, Sunday',
        time: '08:59 PM',
        isStarred: true,
        content: `
          <div id="section-1" class="space-y-3">
            <h2 class="text-2xl font-bold flex items-center gap-2" style="color: var(--text-main);"><span style="color: var(--google-blue);">1.</span> Core Invariant & Balance Factor Definition</h2>
            <p>An AVL tree is a strictly height-balanced Binary Search Tree (BST) named after Georgy Adelson-Velsky and Evgenii Landis.</p>
          </div>
          <div id="section-2" class="space-y-3 pt-2">
            <h2 class="text-2xl font-bold flex items-center gap-2" style="color: var(--text-main);"><span style="color: var(--google-blue);">2.</span> Rotation Typology & Lossless Visual Schema</h2>
            <p>Rebalancing consists of four canonical cases: Left-Left, Right-Right, Left-Right, and Right-Left.</p>
          </div>
          <div id="section-3" class="space-y-3 pt-2 pb-24">
            <h2 class="text-2xl font-bold flex items-center gap-2" style="color: var(--text-main);"><span style="color: var(--google-blue);">3.</span> Algorithmic Implementation & Asymptotics</h2>
            <p>Lookups, insertions, and deletions run in guaranteed logarithmic time O(log n).</p>
          </div>
        `
      },
      'dijkstra': {
        title: 'Dijkstra Shortest Path Algorithm',
        folder: 'CS 204: Algorithms',
        date: '01 November 2026, Sunday',
        time: '04:15 pm',
        isStarred: false,
        content: `
          <div id="section-1" class="space-y-3">
            <h2 class="text-2xl font-bold flex items-center gap-2" style="color: var(--text-main);"><span style="color: var(--google-blue);">1.</span> Greedy Invariant & Relaxation</h2>
            <p>Dijkstra solves the shortest-path problem for graphs with non-negative edge weights.</p>
          </div>
          <div id="section-2" class="space-y-3 pt-2 pb-24">
            <h2 class="text-2xl font-bold flex items-center gap-2" style="color: var(--text-main);"><span style="color: var(--google-blue);">2.</span> Priority Queue Complexity</h2>
            <p>Using a min-heap, Dijkstra runs in O((V + E) log V) time.</p>
          </div>
        `
      },
            'distributed-consensus': {
        title: 'Distributed Consensus & Raft Protocol',
        folder: 'CS 204: Algorithms',
        date: '01 November 2026, Sunday',
        time: '08:59 PM',
        isStarred: false,
        content: ''
      },
      'redblack': {
        title: 'Red-Black Tree Structural Invariants',
        folder: 'CS 204: Algorithms',
        date: '01 November 2026, Sunday',
        time: '02:30 pm',
        isStarred: false,
        content: ''
      },
      'btree': {
        title: 'B+ Tree Disk Indexing & Storage Engine',
        folder: 'Databases & Engines',
        date: '01 November 2026, Sunday',
        time: '08:59 PM',
        isStarred: false,
        content: ''
      }
    };
    window.NOTES_DATA = NOTES_DATA;

    function editorUndo() {
      if (isViewOnlyMode) {
        showToast('View-only mode: enable Edit mode to undo');
        return;
      }
      const h = ensureNoteHistory(currentActiveNoteKey);
      if (!h) return;
      clearTimeout(historyIdleTimer);
      const cur = getNoteSnapshotState();
      if (cur.bodyHtml !== h.pendingBeforeWord.bodyHtml || cur.title !== h.pendingBeforeWord.title) {
        h.future.push(cur);
        h.kindRedo.push('text');
        const target = h.pendingBeforeWord;
        h.lastCommitted = target;
        h.pendingBeforeWord = target;
        h.pendingMode = null;
        applyHistorySnapshot(target);
        return;
      }

      const topKind = h.kindUndo.length ? h.kindUndo[h.kindUndo.length - 1] : null;
      const canInk = Boolean(window.CloudBookDrawTab?.canUndoInk?.());
      if ((topKind === 'ink' || (!h.past.length && canInk)) && canInk) {
        if (topKind === 'ink') h.kindUndo.pop();
        if (window.CloudBookDrawTab.undoInk()) {
          h.kindRedo.push('ink');
        }
        syncUndoRedoButtonsUi();
        return;
      }

      if (!h.past.length) {
        syncUndoRedoButtonsUi();
        return;
      }
      if (topKind === 'text') h.kindUndo.pop();
      const prev = h.past.pop();
      h.future.push(cur);
      h.kindRedo.push('text');
      h.lastCommitted = prev;
      h.pendingBeforeWord = prev;
      h.pendingMode = null;
      applyHistorySnapshot(prev);
    }

    function editorRedo() {
      if (isViewOnlyMode) {
        showToast('View-only mode: enable Edit mode to redo');
        return;
      }
      const h = ensureNoteHistory(currentActiveNoteKey);
      if (!h) return;
      clearTimeout(historyIdleTimer);
      const topKind = h.kindRedo.length ? h.kindRedo[h.kindRedo.length - 1] : null;
      const canInk = Boolean(window.CloudBookDrawTab?.canRedoInk?.());
      if ((topKind === 'ink' || (!h.future.length && canInk)) && canInk) {
        if (topKind === 'ink') h.kindRedo.pop();
        if (window.CloudBookDrawTab.redoInk()) {
          h.kindUndo.push('ink');
        }
        syncUndoRedoButtonsUi();
        return;
      }

      if (!h.future.length) {
        syncUndoRedoButtonsUi();
        return;
      }
      if (topKind === 'text') h.kindRedo.pop();
      const cur = getNoteSnapshotState();
      const next = h.future.pop();
      h.past.push(cur);
      h.kindUndo.push('text');
      h.lastCommitted = next;
      h.pendingBeforeWord = next;
      h.pendingMode = null;
      applyHistorySnapshot(next);
    }

    const LOCAL_WORKSPACE_STORAGE_KEY = 'cloudbook_local_workspace_v1';
    let isRestoringLocalWorkspace = false;

    function buildFormattedDateTimeParts(now = new Date()) {
      const weekday = now.toLocaleDateString('en-GB', { weekday: 'long' });
      const dayStr = String(now.getDate()).padStart(2, '0');
      const monthStr = now.toLocaleDateString('en-GB', { month: 'long' });
      const yearStr = now.getFullYear();
      const hours = String(now.getHours() % 12 || 12).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const ampm = now.getHours() >= 12 ? 'pm' : 'am';
      return {
        date: `${dayStr} ${monthStr} ${yearStr}, ${weekday}`,
        time: `${hours}:${minutes} ${ampm}`
      };
    }

    function escapeSidebarHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function sanitizeCssColor(val, fallback = '#a855f7') {
      const s = String(val || '').trim();
      return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
    }

    function isSafeAssetUrl(url, { allowDataMedia = true } = {}) {
      const s = String(url || '').trim();
      if (!s) return false;
      const compact = s.replace(/[\u0000-\u0020]+/g, '');
      if (/^(?:javascript|vbscript):/i.test(compact)) return false;
      if (/^data:/i.test(compact)) {
        return allowDataMedia
          ? /^data:(?:image\/(?:png|jpe?g|gif|webp|bmp)|audio\/(?:webm|ogg|mp3|mpeg|wav)|video\/(?:mp4|webm));base64,[A-Za-z0-9+/=]+$/i.test(s)
          : false;
      }
      return /^https?:\/\//i.test(s) || /^blob:/i.test(s) || s.startsWith('/') || s.startsWith('./');
    }

    function sanitizeNoteHtml(rawHtml, opts = {}) {
      const html = String(rawHtml ?? '');
      if (!html) return '';
      const strict = Boolean(opts && opts.strict);
      const tpl = document.createElement('template');
      tpl.innerHTML = html;

      const BLOCKED_TAGS = new Set([
        'SCRIPT', 'NOSCRIPT', 'STYLE', 'LINK', 'META', 'BASE',
        'OBJECT', 'EMBED', 'APPLET', 'FRAME', 'FRAMESET', 'FORM',
        'TEMPLATE', 'SLOT', 'MATH', 'FOREIGNOBJECT', 'ANIMATE', 'ANIMATETRANSFORM', 'SET'
      ]);
      const ALLOWED_CHECKBOX_ONCHANGE = /^this\.nextElementSibling\.classList\.toggle\('line-through'(?:,\s*this\.checked)?\);(?:\s*this\.nextElementSibling\.classList\.toggle\('opacity-50'(?:,\s*this\.checked)?\);)?(?:\s*if\s*\(\s*typeof handleContentEdit\s*===\s*'function'\s*\)\s*handleContentEdit\(\);)?$/;
      const ALLOWED_BTN_ONCLICK = /^(?:runCodeSnippet\(this\)|copyCodeSnippet\(this\)|loadNote\((?:['"][A-Za-z0-9_.:-]+['"]|this\.dataset\.noteLink)\));?$/;
      const ALLOWED_TEXTAREA_ONSCROLL = /^syncCodeEditorScroll\(this\);?$/;

      const walk = (root) => {
        const children = Array.from(root.childNodes);
        for (const node of children) {
          if (node.nodeType !== 1) continue;
          const tag = node.tagName.toUpperCase();

          if (BLOCKED_TAGS.has(tag)) {
            node.remove();
            continue;
          }

          if (tag === 'IFRAME') {
            const src = (node.getAttribute('src') || '').trim();
            const isTrustedEmbed = !strict && /^https:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com|player\.vimeo\.com|codesandbox\.io|stackblitz\.com)\//i.test(src);
            if (!isTrustedEmbed) {
              node.remove();
              continue;
            }
          }

          const attrs = Array.from(node.attributes);
          for (const attr of attrs) {
            const name = attr.name.toLowerCase();
            const val = String(attr.value || '').trim();

            if (name.startsWith('on')) {
              if (strict) {
                node.removeAttribute(attr.name);
                continue;
              }
              let keepHandler = false;
              if (name === 'onclick' && tag === 'BUTTON' && ALLOWED_BTN_ONCLICK.test(val)) {
                keepHandler = true;
              } else if (name === 'onchange' && tag === 'INPUT' && (node.getAttribute('type') || '').toLowerCase() === 'checkbox' && ALLOWED_CHECKBOX_ONCHANGE.test(val)) {
                keepHandler = true;
              } else if (name === 'onscroll' && tag === 'TEXTAREA' && ALLOWED_TEXTAREA_ONSCROLL.test(val)) {
                keepHandler = true;
              }
              if (!keepHandler) {
                node.removeAttribute(attr.name);
              }
              continue;
            }

            if (name === 'srcdoc') {
              node.removeAttribute(attr.name);
              continue;
            }

            if (name === 'href' || name === 'src' || name === 'action' || name === 'formaction' || name === 'poster' || name === 'xlink:href') {
              const cleaned = val.replace(/[\u0000-\u0020]+/g, '');
              if (/^(?:javascript|vbscript):/i.test(cleaned)) {
                node.removeAttribute(attr.name);
                continue;
              }
              if (/^data:/i.test(cleaned) && !isSafeAssetUrl(val, { allowDataMedia: true })) {
                node.removeAttribute(attr.name);
                continue;
              }
            }

            if (name === 'style' && /(?:expression\s*\(|javascript:|url\s*\(\s*["']?\s*(?:javascript:|data:text))/i.test(val)) {
              node.removeAttribute(attr.name);
            }
          }

          if (tag === 'A' && node.getAttribute('target') === '_blank') {
            node.setAttribute('rel', 'noopener noreferrer');
          }

          walk(node);
        }
      };

      walk(tpl.content);
      return tpl.innerHTML;
    }
    window.sanitizeNoteHtml = sanitizeNoteHtml;

    function createFolderTreeElement(folderId, title, isSubfolder = false) {
      const cleanTitle = escapeSidebarHtml(title || 'Folder');
      const titleId = `folder-title-${String(folderId).replace(/^folder-/, '')}`;
      const group = document.createElement('div');
      group.className = isSubfolder ? 'tree-folder-group pt-0.5' : 'tree-folder-group';
      group.id = `${folderId}-group`;
      group.setAttribute('data-folder-id', folderId);
      group.innerHTML = `
        <div draggable="true" onclick="toggleFolder(this.closest('.tree-folder-group')?.dataset.folderId)"
             class="folder-header group flex items-center justify-between px-2 py-1.5 rounded-lg ${isSubfolder ? 'font-semibold text-xs' : 'font-bold'} cursor-pointer transition select-none hover:bg-slate-500/10"
             style="color: var(--text-main);">
          <div class="flex items-center gap-2 min-w-0 pr-1 flex-1">
            <svg class="folder-svg-icon ${isSubfolder ? 'w-4 h-4' : 'w-[18px] h-[18px]'} flex-shrink-0" viewBox="0 0 24 24" fill="none"></svg>
            <span onclick="toggleStarFolder(this.closest('.tree-folder-group')?.dataset.folderId, event)" class="bookmark-left-star items-center flex-shrink-0 text-amber-400 hover:scale-110 transition-transform cursor-pointer" title="Bookmarked Folder" aria-label="Bookmarked Folder">
              <svg class="star-icon w-3.5 h-3.5 text-amber-400 fill-amber-400" viewBox="0 0 24 24" fill="#facc15" stroke="#facc15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </span>
            <span id="${titleId}" class="${isSubfolder ? 'truncate' : 'text-sm font-bold tracking-tight truncate'}" style="color: var(--text-main);">${cleanTitle}</span>
          </div>
          <div class="folder-actions flex items-center gap-0.5 ml-auto pl-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150" onclick="event.stopPropagation()">
            <button onclick="toggleStarFolder(this.closest('.tree-folder-group')?.dataset.folderId, event)" id="star-btn-${folderId}"
                    class="star-btn p-1 rounded-md text-neutral-400 hover:text-amber-400 hover:bg-slate-500/20 transition"
                    title="Bookmark Folder" aria-label="Bookmark Folder">
              <svg class="star-icon w-3.5 h-3.5 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            </button>
            <button onclick="openFolderMenu(this.closest('.tree-folder-group')?.dataset.folderId, event)"
                    class="more-btn p-1 rounded-md text-neutral-400 hover:text-white hover:bg-slate-500/20 transition"
                    title="Folder Options" aria-label="Folder Options">
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="1.8"/>
                <circle cx="12" cy="12" r="1.8"/>
                <circle cx="12" cy="19" r="1.8"/>
              </svg>
            </button>
          </div>
        </div>
        <div id="${folderId}-children" class="relative ${isSubfolder ? 'pl-5' : 'pl-7'} space-y-1 mt-1">
          <div class="absolute ${isSubfolder ? 'left-[13px]' : 'left-[17px]'} top-0 bottom-1 w-px" style="background-color: var(--border-subtle);"></div>
        </div>
      `;
      return group;
    }

    function createNoteTreeElement(key, note) {
      const cleanTitle = escapeSidebarHtml(normalizeNoteTitleForSidebar(note?.title));
      const empty = isContentEmpty(note?.content || '');
      const el = document.createElement('div');
      el.id = key === 'avl-trees' ? 'note-item-avl' : `note-item-${key}`;
      el.setAttribute('data-note-key', key);
      el.setAttribute('draggable', 'true');
      el.className = 'note-tree-item group flex items-center justify-between px-3 py-2 rounded-2xl cursor-pointer transition select-none hover:bg-slate-500/10 font-normal';
      el.style.color = 'var(--text-secondary)';
      el.innerHTML = `
        <div class="flex items-center gap-2 min-w-0 pr-1 flex-1">
          <svg class="note-file-icon w-4 h-4 flex-shrink-0" style="color: var(--text-muted);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            ${empty ? EMPTY_FILE_SVG_INNER : LINED_FILE_SVG_INNER}
          </svg>
          <span onclick="toggleStarNote(this.closest('.note-tree-item')?.dataset.noteKey, event)" class="bookmark-left-star items-center flex-shrink-0 text-amber-400 hover:scale-110 transition-transform cursor-pointer" title="Bookmarked Note" aria-label="Bookmarked Note">
            <svg class="star-icon w-3.5 h-3.5 text-amber-400 fill-amber-400" viewBox="0 0 24 24" fill="#facc15" stroke="#facc15" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </span>
          <span class="truncate note-title-span">${cleanTitle}</span>
        </div>
        <div class="note-actions flex items-center gap-0.5 ml-auto pl-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150" onclick="event.stopPropagation()">
          <button onclick="toggleStarNote(this.closest('.note-tree-item')?.dataset.noteKey, event)" id="star-btn-${key}"
                  class="star-btn p-1 rounded-md text-neutral-400 hover:text-amber-400 hover:bg-slate-500/20 transition"
                  title="Bookmark Note" aria-label="Bookmark Note">
            <svg class="star-icon w-3.5 h-3.5 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </button>
          <button onclick="openNoteMenu(this.closest('.note-tree-item')?.dataset.noteKey, event)"
                  class="more-btn p-1 rounded-md text-neutral-400 hover:text-white hover:bg-slate-500/20 transition"
                  title="Note Options" aria-label="Note Options">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="5" r="1.8"/>
              <circle cx="12" cy="12" r="1.8"/>
              <circle cx="12" cy="19" r="1.8"/>
            </svg>
          </button>
        </div>
      `;
      el.onclick = () => loadNote(key);
      return el;
    }

    function saveLocalWorkspace() {
      if (isRestoringLocalWorkspace) return;
      try {
        const noteParents = {};
        document.querySelectorAll('.note-tree-item').forEach((item) => {
          const nk = item.getAttribute('data-note-key') || (item.id === 'note-item-avl' ? 'avl-trees' : item.id.replace('note-item-', ''));
          const parentChildren = item.closest('[id$="-children"]');
          if (nk && parentChildren?.id) {
            noteParents[nk] = parentChildren.id.replace(/-children$/, '');
          }
        });
        const folderOrder = [];
        document.querySelectorAll('.tree-folder-group').forEach((group) => {
          const fid = group.getAttribute('data-folder-id') || group.id.replace(/-group$/, '');
          const parentChildren = group.parentElement?.closest('[id$="-children"]');
          const parentId = parentChildren?.id ? parentChildren.id.replace(/-children$/, '') : null;
          if (fid) folderOrder.push({ id: fid, parentId });
        });
        const payload = {
          version: 1,
          activeNoteKey: currentActiveNoteKey,
          folders: FOLDERS_DATA,
          notes: NOTES_DATA,
          noteParents,
          folderOrder,
          updatedAt: Date.now()
        };
        localStorage.setItem(LOCAL_WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
      } catch (e) {}
    }

    function restoreLocalWorkspace() {
      if (window.CloudBookSync?.isAuthenticated?.()) return false;
      let saved = null;
      try {
        const raw = localStorage.getItem(LOCAL_WORKSPACE_STORAGE_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch (e) {
        return false;
      }
      if (!saved || typeof saved !== 'object' || !saved.folders || !saved.notes) return false;

      isRestoringLocalWorkspace = true;
      try {
        const container = document.getElementById('sidebarTreeScrollContainer');
        if (!container) return false;

        Object.keys(FOLDERS_DATA).forEach((fid) => {
          if (!saved.folders[fid]) delete FOLDERS_DATA[fid];
        });
        Object.entries(saved.folders).forEach(([fid, fData]) => {
          FOLDERS_DATA[fid] = { title: fData?.title || 'Folder', isStarred: Boolean(fData?.isStarred) };
        });

        document.querySelectorAll('.tree-folder-group').forEach((group) => {
          const fid = group.getAttribute('data-folder-id') || group.id.replace(/-group$/, '');
          if (fid && !saved.folders[fid]) group.remove();
        });

        const orderedFolders = Array.isArray(saved.folderOrder) && saved.folderOrder.length
          ? saved.folderOrder
          : Object.keys(saved.folders).map((id) => ({ id, parentId: null }));

        orderedFolders.forEach(({ id, parentId }) => {
          const fData = FOLDERS_DATA[id];
          if (!fData) return;
          let groupEl = document.getElementById(`${id}-group`);
          if (!groupEl) {
            groupEl = createFolderTreeElement(id, fData.title, Boolean(parentId));
            const host = parentId ? document.getElementById(`${parentId}-children`) : container;
            (host || container).appendChild(groupEl);
          } else {
            const host = parentId ? document.getElementById(`${parentId}-children`) : container;
            if (host && groupEl.parentElement !== host && !groupEl.contains(host)) {
              host.appendChild(groupEl);
            }
            const tEl = document.getElementById(`folder-title-${String(id).replace(/^folder-/, '')}`)
              || groupEl.querySelector('.folder-header .truncate');
            if (tEl) tEl.innerText = fData.title;
          }
        });

        Object.keys(NOTES_DATA).forEach((nk) => {
          if (!saved.notes[nk]) delete NOTES_DATA[nk];
        });
        Object.entries(saved.notes).forEach(([nk, nData]) => {
          if (nData && typeof nData === 'object') {
            NOTES_DATA[nk] = {
              ...nData,
              title: normalizeNoteTitleForSidebar(nData.title),
              content: sanitizeNoteHtml(nData.content || '', { strict: Boolean(nData.isStrictSharedPreview) }),
              isStarred: Boolean(nData.isStarred)
            };
          }
        });

        document.querySelectorAll('.note-tree-item').forEach((item) => {
          const nk = item.getAttribute('data-note-key') || (item.id === 'note-item-avl' ? 'avl-trees' : item.id.replace('note-item-', ''));
          if (nk && !saved.notes[nk]) item.remove();
        });

        Object.entries(NOTES_DATA).forEach(([nk, note]) => {
          const safeSelKey = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(nk) : String(nk).replace(/["\\]/g, '\\$&');
          let itemEl = document.querySelector(`.note-tree-item[data-note-key="${safeSelKey}"]`)
            || document.getElementById(nk === 'avl-trees' ? 'note-item-avl' : `note-item-${nk}`);
          if (!itemEl) {
            itemEl = createNoteTreeElement(nk, note);
          } else {
            const tSpan = itemEl.querySelector('.note-title-span');
            if (tSpan) tSpan.innerText = normalizeNoteTitleForSidebar(note.title);
          }
          const parentFolderId = saved.noteParents?.[nk]
            || Object.keys(FOLDERS_DATA).find((fid) => FOLDERS_DATA[fid].title === note.folder)
            || Object.keys(FOLDERS_DATA)[0]
            || 'folder-cs204';
          const targetChildren = document.getElementById(`${parentFolderId}-children`);
          if (targetChildren && itemEl.parentElement !== targetChildren) {
            targetChildren.appendChild(itemEl);
          }
        });

        if (typeof refreshTreeDraggableAttributes === 'function') {
          refreshTreeDraggableAttributes();
        }
        return true;
      } finally {
        isRestoringLocalWorkspace = false;
      }
    }

    function canonicalizeNoteSizePayload(key, rawNote) {
      return {
        key: String(key || rawNote?.client_key || ''),
        title: String(rawNote?.title || 'Untitled Note'),
        content: String(rawNote?.content || ''),
        date: String(rawNote?.date || rawNote?.note_date || ''),
        time: String(rawNote?.time || rawNote?.note_time || ''),
        folder: String(rawNote?.folder || rawNote?.folder_name || '')
      };
    }

    function updateLocalStorageMeter() {
      if (window.CloudBookSync?.isAuthenticated?.()) {
        window.CloudBookSync?.refreshStorageMeter?.();
        return;
      }
      const quotaBytes = 500 * 1024 * 1024;
      let totalBytes = 0;
      try {
        const combinedNotes = Object.create(null);
        const combinedFolders = Object.create(null);

        const guestMultiRaw = localStorage.getItem('cloudbook_guest_multiws_v1');
        if (guestMultiRaw) {
          const guestMulti = JSON.parse(guestMultiRaw);
          if (Array.isArray(guestMulti?.folders)) {
            guestMulti.folders.forEach((f) => {
              if (f?.client_key) combinedFolders[f.client_key] = { key: f.client_key, title: f.title || 'Folder' };
            });
          }
          if (Array.isArray(guestMulti?.notes)) {
            guestMulti.notes.forEach((n) => {
              if (n?.client_key) combinedNotes[n.client_key] = canonicalizeNoteSizePayload(n.client_key, n);
            });
          }
        }
        Object.entries(FOLDERS_DATA || {}).forEach(([fid, f]) => {
          combinedFolders[fid] = { key: fid, title: f?.title || 'Folder' };
        });
        Object.entries(NOTES_DATA || {}).forEach(([nk, n]) => {
          combinedNotes[nk] = canonicalizeNoteSizePayload(nk, n);
        });

        totalBytes += new Blob([JSON.stringify({ folders: Object.values(combinedFolders), notes: Object.values(combinedNotes) })]).size;

        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (
            k &&
            k.startsWith('cloudbook_') &&
            k !== 'cloudbook_local_workspace_v1' &&
            k !== 'cloudbook_guest_multiws_v1'
          ) {
            totalBytes += new Blob([localStorage.getItem(k) || '']).size;
          }
        }
      } catch (e) {
        totalBytes = 0;
      }
      const mb = totalBytes / (1024 * 1024);
      const pct = Math.min(100, (totalBytes / quotaBytes) * 100);
      const usedText = totalBytes >= 1024 * 1024
        ? `${mb.toFixed(1)} MB / 500 MB`
        : `${Math.max(1, Math.round(totalBytes / 1024))} KB / 500 MB`;
      const usedEl = document.getElementById('storageUsedText');
      const barEl = document.getElementById('storageUsedBar');
      const pctEl = document.getElementById('storagePercentText');
      if (usedEl) usedEl.innerText = usedText;
      if (pctEl) pctEl.innerText = `(${pct.toFixed(1)}% used)`;
      if (barEl) barEl.style.width = `${Math.max(pct, 0.8).toFixed(1)}%`;
    }

    window.saveLocalWorkspace = saveLocalWorkspace;
    window.updateLocalStorageMeter = updateLocalStorageMeter;
    window.createFolderTreeElement = createFolderTreeElement;
    window.createNoteTreeElement = createNoteTreeElement;

    // Dynamic Tree Item Icons: Shows empty file icon if note content is blank, or lined file icon if written on
    function updateAllNoteIcons() {
      document.querySelectorAll('.note-tree-item').forEach(item => {
        const key = item.getAttribute('data-note-key') || (item.id === 'note-item-avl' ? 'avl-trees' : item.id.replace('note-item-', ''));
        const isActive = (key === currentActiveNoteKey);
        const noteData = NOTES_DATA[key];
        const content = noteData ? noteData.content : '';
        const empty = isContentEmpty(content);
        const iconState = empty ? 'empty' : 'lined';

        const svg = item.querySelector('.note-file-icon') || item.querySelector('svg');

        if (isActive) {
          item.style.backgroundColor = 'var(--active-note-bg)';
          item.style.color = 'var(--active-note-text)';
          item.classList.add('font-semibold');
          item.classList.remove('font-normal', 'hover:bg-slate-500/10');
          if (svg) {
            svg.style.color = 'var(--active-note-text)';
            svg.setAttribute('stroke-width', '2');
            if (svg.dataset.iconState !== iconState) {
              svg.dataset.iconState = iconState;
              svg.innerHTML = empty ? EMPTY_FILE_SVG_INNER : LINED_FILE_SVG_INNER;
            }
          }
        } else {
          item.style.backgroundColor = 'transparent';
          item.style.color = 'var(--text-secondary)';
          item.classList.remove('font-semibold');
          item.classList.add('font-normal', 'hover:bg-slate-500/10');
          if (svg) {
            svg.style.color = 'var(--text-muted)';
            svg.setAttribute('stroke-width', '1.8');
            if (svg.dataset.iconState !== iconState) {
              svg.dataset.iconState = iconState;
              svg.innerHTML = empty ? EMPTY_FILE_SVG_INNER : LINED_FILE_SVG_INNER;
            }
          }
        }

        // Update bookmark star SVG and permanent visibility classes
        const starBtn = item.querySelector('.star-btn') || item.querySelector(`[id^="star-btn-"]`);
        const starSvg = item.querySelector('.star-icon');
        if (noteData) {
          if (noteData.isStarred) {
            item.classList.add('is-starred');
            if (starBtn) {
              starBtn.classList.add('is-starred', 'text-amber-400');
              starBtn.classList.remove('text-neutral-400');
            }
            if (starSvg) {
              starSvg.setAttribute('fill', '#facc15');
              starSvg.setAttribute('stroke', '#facc15');
              starSvg.classList.remove('text-neutral-400');
              starSvg.classList.add('text-amber-400', 'fill-amber-400');
            }
          } else {
            item.classList.remove('is-starred');
            if (starBtn) {
              starBtn.classList.remove('is-starred', 'text-amber-400');
              starBtn.classList.add('text-neutral-400');
            }
            if (starSvg) {
              starSvg.setAttribute('fill', 'none');
              starSvg.setAttribute('stroke', 'currentColor');
              starSvg.classList.remove('text-amber-400', 'fill-amber-400');
              starSvg.classList.add('text-neutral-400');
            }
          }
        }
      });
    }

    // Dynamic Folder Tree Item Icons: Shows empty folder icon if 0 files inside, or folder with files icon (attached badge)
    function updateAllFolderIcons() {
      document.querySelectorAll('.tree-folder-group').forEach(group => {
        const folderIdMatch = group.id.match(/^(.+)-group$/);
        if (!folderIdMatch) return;
        const folderId = folderIdMatch[1];
        const childrenContainer = document.getElementById(`${folderId}-children`);
        const hasFiles = childrenContainer ? childrenContainer.querySelectorAll('.note-tree-item').length > 0 : false;

        const folderSvg = group.querySelector('.folder-svg-icon') || group.querySelector('svg');
        if (folderSvg) {
          folderSvg.innerHTML = hasFiles ? FILES_FOLDER_SVG_INNER : EMPTY_FOLDER_SVG_INNER;
          folderSvg.setAttribute('viewBox', '0 0 24 24');
          folderSvg.setAttribute('fill', 'none');
          if (hasFiles) {
            folderSvg.classList.add('folder-has-files');
            folderSvg.classList.remove('folder-empty');
          } else {
            folderSvg.classList.add('folder-empty');
            folderSvg.classList.remove('folder-has-files');
          }
        }

        // Update folder bookmark star SVG and permanent visibility classes
        const folderData = (typeof FOLDERS_DATA !== 'undefined' && FOLDERS_DATA[folderId]) ? FOLDERS_DATA[folderId] : null;
        const isStarred = folderData ? !!folderData.isStarred : false;
        const starBtn = group.querySelector(`#star-btn-${folderId}`) || group.querySelector('.star-btn');
        const folderHeader = group.querySelector('.folder-header') || group.querySelector('.group');

        if (folderHeader) {
          if (isStarred) {
            folderHeader.classList.add('is-starred');
            group.classList.add('is-starred');
          } else {
            folderHeader.classList.remove('is-starred');
            group.classList.remove('is-starred');
          }
        }

        if (starBtn) {
          const starSvg = starBtn.querySelector('.star-icon') || starBtn.querySelector('svg');
          if (isStarred) {
            starBtn.classList.add('is-starred', 'text-amber-400');
            starBtn.classList.remove('text-neutral-400');
            if (starSvg) {
              starSvg.setAttribute('fill', '#facc15');
              starSvg.setAttribute('stroke', '#facc15');
              starSvg.classList.remove('text-neutral-400');
              starSvg.classList.add('text-amber-400', 'fill-amber-400');
            }
          } else {
            starBtn.classList.remove('is-starred', 'text-amber-400');
            starBtn.classList.add('text-neutral-400');
            if (starSvg) {
              starSvg.setAttribute('fill', 'none');
              starSvg.setAttribute('stroke', 'currentColor');
              starSvg.classList.remove('text-amber-400', 'fill-amber-400');
              starSvg.classList.add('text-neutral-400');
            }
          }
        }
      });
    }

    function loadNote(noteKey, opts = {}) {
      if (!opts.skipSave && typeof lastTreeDragEndTime !== 'undefined' && (Date.now() - lastTreeDragEndTime < 350)) return;
      const note = NOTES_DATA[noteKey];
      if (!note) return;

      // 1. Save live content of current active note before switching
      if (!opts.skipSave && currentActiveNoteKey && NOTES_DATA[currentActiveNoteKey]) {
        const liveBody = document.getElementById('editableNoteBody');
        if (liveBody) {
          NOTES_DATA[currentActiveNoteKey].content = window.CloudBookViewTab?.getCleanNoteHtml
            ? window.CloudBookViewTab.getCleanNoteHtml(liveBody)
            : liveBody.innerHTML;
        }
        const liveTitle = document.getElementById('activeNoteTitle');
        if (liveTitle) {
          NOTES_DATA[currentActiveNoteKey].title = normalizeNoteTitleForSidebar(liveTitle.innerText.trim());
        }
      }

      currentActiveNoteKey = noteKey;
      try { localStorage.setItem('cloudbook_active_note', noteKey); } catch (e) {}
      const activeNoteNode = document.querySelector(`.note-tree-item[data-note-key="${CSS.escape ? CSS.escape(noteKey) : noteKey}"]`) || document.getElementById(`note-item-${noteKey}`);
      const parentChildrenEl = activeNoteNode?.closest('[id$="-children"]');
      if (parentChildrenEl?.id) {
        currentSelectedFolderId = parentChildrenEl.id.replace(/-children$/, '');
        document.getElementById('sidebarTreeScrollContainer')?.classList.remove('is-root-area-selected');
      }

      const displaySidebarTitle = normalizeNoteTitleForSidebar(note.title);
      const titleEl = document.getElementById('activeNoteTitle');
      if (titleEl) titleEl.innerText = isUntitledHeading(note.title) ? '' : displaySidebarTitle;
      if (document.getElementById('breadcrumbNote')) document.getElementById('breadcrumbNote').innerText = `${displaySidebarTitle}.note`;
      if (document.getElementById('breadcrumbFolder')) document.getElementById('breadcrumbFolder').innerText = note.folder;
      
      const dateEl = document.getElementById('noteDate');
      const timeEl = document.getElementById('noteTime');
      if (dateEl) dateEl.innerText = formatDoubleDigitDate(note.date);
      if (timeEl) timeEl.innerText = formatDoubleDigitTime(note.time);

      document.getElementById('editableNoteBody').innerHTML = sanitizeNoteHtml(note.content || '', {
        strict: Boolean(note.isStrictSharedPreview)
      });
      syncEditorEmptyPlaceholder();
      seedEditorHistory(noteKey);
      if (typeof applyViewOnlyMode === 'function') {
        applyViewOnlyMode(isViewOnlyMode);
      }

      updateAllNoteIcons();
      updateAllFolderIcons();
      window.CloudBookNotionMenus?.syncFavoriteButton?.();
      window.CloudBookNotionMenus?.syncShareHeaderButton?.();
      window.CloudBookNotionMenus?.syncAllSharedBadges?.();
      window.CloudBookNotionMenus?.refreshIfOpen?.();
      activeHeadingIndex = 0;
      rebuildDocumentOutline();
      window.CloudBookRibbonTabs?.onNoteLoaded?.(noteKey);
      setSyncStatus(true);
      if (!opts.skipSave) {
        saveLocalWorkspace();
      }
      updateLocalStorageMeter();
    }

    function handleImageUpload(e) {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function(evt) {
        const img = new Image();
        img.onload = async function() {
          const width = img.naturalWidth;
          const height = img.naturalHeight;
          const sizeStr = file.size > 1048576 ? `${(file.size / 1048576).toFixed(2)} MB` : `${(file.size / 1024).toFixed(1)} KB`;

          let imageSrc = evt.target.result;
          if (window.CloudBookSync && window.CloudBookSync.isAuthenticated()) {
            const uploaded = await window.CloudBookSync.uploadAsset(file);
            if (uploaded && uploaded.publicUrl) {
              imageSrc = uploaded.publicUrl;
            }
          }

          const assetCardHtml = `
            <div class="rounded-2xl border overflow-hidden my-5 transition-all shadow-sm" contenteditable="false"
                 style="background-color: var(--bg-surface); border-color: var(--border-subtle);">
              <div class="px-4 py-3 border-b flex items-center justify-between text-xs"
                   style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">
                <div class="flex items-center gap-2.5">
                  <span class="px-2.5 py-0.5 rounded-full font-medium text-xs text-white" style="background: linear-gradient(135deg, #4285F4, #34A853);">
                    Lossless Media
                  </span>
                  <span class="font-semibold" style="color: var(--text-main);">${escapeSidebarHtml(file.name)}</span>
                </div>
                <div class="flex items-center gap-3 text-xs" style="color: var(--text-muted);">
                  <span class="font-mono">${width} × ${height} px</span>
                  <span class="font-mono text-emerald-400 font-semibold">${sizeStr} (Original 100%)</span>
                </div>
              </div>
              <div class="p-6 flex items-center justify-center border-b"
                   style="background-color: var(--bg-canvas); border-color: var(--border-subtle);">
                <img src="${isSafeAssetUrl(imageSrc) ? escapeSidebarHtml(imageSrc) : ''}" alt="${escapeSidebarHtml(file.name)}" class="max-h-80 max-w-full rounded-xl object-contain">
              </div>
            </div>
          `;

          const editableBody = document.getElementById('editableNoteBody');
          editableBody.insertAdjacentHTML('beforeend', assetCardHtml);
          handleContentEdit();
        };
        img.src = evt.target.result;
      };
      reader.readAsDataURL(file);
    }

    let currentSelectedFolderId = 'folder-cs204';

    function getSelectedFolderId() {
      if (currentSelectedFolderId && document.getElementById(`${currentSelectedFolderId}-children`)) {
        return currentSelectedFolderId;
      }
      const firstGroup = document.querySelector('.tree-folder-group');
      return firstGroup ? firstGroup.id.replace(/-group$/, '') : 'folder-cs204';
    }

    function toggleFolder(folderId) {
      if (typeof lastTreeDragEndTime !== 'undefined' && (Date.now() - lastTreeDragEndTime < 350)) return;
      currentSelectedFolderId = folderId;
      document.getElementById('sidebarTreeScrollContainer')?.classList.remove('is-root-area-selected');
      const children = document.getElementById(`${folderId}-children`);
      const icon = document.getElementById(`${folderId}-icon`);
      if (children) {
        children.classList.toggle('hidden');
        if (icon) icon.classList.toggle('-rotate-90');
      }
    }

    function insertHeading(tag) {
      const safeTag = /^h[1-4]$/i.test(String(tag || '')) ? String(tag).toLowerCase() : 'h2';
      const safeText = escapeSidebarHtml(window.getSelection().toString() || 'New Section Heading');
      document.execCommand('insertHTML', false, `<${safeTag} class="text-2xl font-bold pt-4 pb-1" style="color: var(--text-main);">${safeText}</${safeTag}><p>Section content...</p>`);
      handleContentEdit();
    }

    function syncCodeEditorScroll(editorEl) {
      const container = editorEl.closest('.code-block-container');
      if (!container) return;
      const guides = container.querySelector('.code-indent-guides');
      if (guides) {
        guides.style.transform = `translateX(-${editorEl.scrollLeft}px)`;
      }
    }

    function getIndentGuidesHtml(text) {
      if (!text) return '';
      const lines = text.split(/\r\n|\r|\n/);
      if (lines.length < 2) return '';

      const indents = [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) {
          indents.push(null);
        } else {
          const match = line.match(/^(\s*)/);
          indents.push(match ? match[1].length : 0);
        }
      }

      // Infer indents for blank/whitespace-only lines from surrounding lines
      for (let i = 0; i < indents.length; i++) {
        if (indents[i] === null) {
          const prev = i > 0 ? (indents[i - 1] || 0) : 0;
          let next = 0;
          for (let j = i + 1; j < indents.length; j++) {
            if (indents[j] !== null) {
              next = indents[j];
              break;
            }
          }
          indents[i] = Math.min(prev, next);
        }
      }

      // Determine indentation step (standard 2 or 4 spaces)
      let indentStep = 2;
      const nonZero = indents.filter(x => x > 0);
      if (nonZero.length > 0) {
        const minIndent = Math.min(...nonZero);
        if (minIndent >= 4 && minIndent % 4 === 0 && nonZero.every(x => x % 4 === 0)) {
          indentStep = 4;
        } else {
          indentStep = 2;
        }
      }

      const maxIndent = Math.max(...indents, 0);
      let html = '';

      // Guides start at indentStep (first indentation level) and increment by indentStep.
      // An indent guide at column `col` spans consecutive lines where `indents[i] > col`
      // (which guarantees `col` is in the leading whitespace on line i, perfectly aligned
      // below the first character of the parent line that opened the block at `col`, with
      // zero overlap or collision with code text).
      for (let col = 0; col < maxIndent; col += indentStep) {
        let startLine = null;
        for (let i = 0; i < lines.length; i++) {
          if (indents[i] > col) {
            if (startLine === null) {
              startLine = i;
            }
          } else {
            if (startLine !== null) {
              const count = i - startLine;
              if (count >= 1) {
                html += `<div class="code-indent-guide-line" style="position: absolute; left: calc(16px + ${col}ch); top: calc(14px + ${startLine} * 24px); height: calc(${count} * 24px); width: 1px; background-color: rgba(255, 255, 255, 0.16); pointer-events: none;"></div>`;
              }
              startLine = null;
            }
          }
        }
        if (startLine !== null) {
          const count = lines.length - startLine;
          if (count >= 1) {
            html += `<div class="code-indent-guide-line" style="position: absolute; left: calc(16px + ${col}ch); top: calc(14px + ${startLine} * 24px); height: calc(${count} * 24px); width: 1px; background-color: rgba(255, 255, 255, 0.16); pointer-events: none;"></div>`;
          }
        }
      }

      return html;
    }

    function updateIndentGuides(container, text) {
      const guidesLayer = container.querySelector('.code-indent-guides');
      if (!guidesLayer) return;
      guidesLayer.innerHTML = getIndentGuidesHtml(text);
    }

    function syncCodeBlockGutter(editorEl) {
      const container = editorEl.closest('.code-block-container');
      if (!container) return;
      const gutter = container.querySelector('.code-gutter');
      if (!gutter) return;

      const text = editorEl.innerText || editorEl.textContent || '';
      const lines = text.split(/\r\n|\r|\n/);
      const lineCount = Math.max(1, lines.length);

      let html = '';
      for (let i = 1; i <= lineCount; i++) {
        html += `<div class="code-line-number leading-6">${i}</div>`;
      }
      gutter.innerHTML = html;

      updateIndentGuides(container, text);

      if (typeof handleContentEdit === 'function') {
        handleContentEdit();
      }
    }

    function handleCodeEditorKey(e, editorEl) {
      if (e.key === 'Tab') {
        e.preventDefault();
        document.execCommand('insertText', false, '  ');
        syncCodeBlockGutter(editorEl);
      }
    }

    function handleCodeEditorPaste(e, editorEl) {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, text);
      syncCodeBlockGutter(editorEl);
    }

    function copyCodeSnippet(btn) {
      const container = btn.closest('.code-block-container');
      if (!container) return;
      const editor = container.querySelector('.code-editor-area');
      if (!editor) return;
      const code = editor.innerText || editor.textContent || '';
      navigator.clipboard.writeText(code).then(() => {
        if (typeof showToast === 'function') showToast('Code copied to clipboard');
        const orig = btn.innerHTML;
        btn.innerHTML = `<svg class="w-4 h-4 text-emerald-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
        setTimeout(() => { btn.innerHTML = orig; }, 1800);
      }).catch(() => {
        if (typeof showToast === 'function') showToast('Code copied');
      });
    }

    function runCodeSnippet(btn) {
      notifyUnderDevelopment('In-browser code execution & export');
    }

    function insertCodeSnippet() {
      const editor = document.getElementById('editableNoteBody');
      if (!editor) return;
      
      const sel = window.getSelection();
      let hasValidSelection = false;
      if (sel && sel.rangeCount > 0) {
        const anchor = sel.anchorNode;
        if (anchor && (editor === anchor || editor.contains(anchor))) {
          hasValidSelection = true;
        }
      }

      if (!hasValidSelection) {
        editor.focus();
        if (typeof document.createRange === 'function' && sel && typeof sel.removeAllRanges === 'function') {
          const range = document.createRange();
          range.selectNodeContents(editor);
          range.collapse(false);
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }

      const selected = window.getSelection().toString().trim();
      let codeContentHtml = '';
      let lineCount = 21;
      let rawCodeText = '';

      if (selected) {
        rawCodeText = selected;
        const lines = selected.split(/\r\n|\r|\n/);
        lineCount = Math.max(1, lines.length);
        const escaped = selected.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        codeContentHtml = escaped;
      } else {
        lineCount = 21;
        rawCodeText = [
          `// Google Pay Desktop Dashboard Interactions`,
          ``,
          `document.addEventListener('DOMContentLoaded', () => {`,
          `  // 1. Sidebar navigation active item switching`,
          `  const navItems = document.querySelectorAll('#sidebarNav .nav-item');`,
          `  navItems.forEach(item => {`,
          `    item.addEventListener('click', () => {`,
          `      navItems.forEach(i => i.classList.remove('active'));`,
          `      item.classList.add('active');`,
          `    });`,
          `  });`,
          ``,
          `  // 2. Carousel indicator switching`,
          `  const dots = document.querySelectorAll('.carousel-dot');`,
          `  dots.forEach((dot, index) => {`,
          `    dot.addEventListener('click', () => {`,
          `      dots.forEach(d => d.classList.remove('active'));`,
          `      dot.classList.add('active');`,
          `    });`,
          `  });`,
          `});`
        ].join('\n');
        codeContentHtml = [
          `<span style="color: #7ee787;">// Google Pay Desktop Dashboard Interactions</span>`,
          ``,
          `<span style="color: #79c0ff;">document</span>.<span style="color: #ff7b72;">addEventListener</span>(<span style="color: #facc15;">'DOMContentLoaded'</span>, () =&gt; {`,
          `  <span style="color: #7ee787;">// 1. Sidebar navigation active item switching</span>`,
          `  <span style="color: #79c0ff;">const</span> navItems = <span style="color: #79c0ff;">document</span>.<span style="color: #ff7b72;">querySelectorAll</span>(<span style="color: #facc15;">'#sidebarNav .nav-item'</span>);`,
          `  navItems.<span style="color: #ff7b72;">forEach</span>(item =&gt; {`,
          `    item.<span style="color: #ff7b72;">addEventListener</span>(<span style="color: #facc15;">'click'</span>, () =&gt; {`,
          `      navItems.<span style="color: #ff7b72;">forEach</span>(i =&gt; i.classList.<span style="color: #ff7b72;">remove</span>(<span style="color: #facc15;">'active'</span>));`,
          `      item.classList.<span style="color: #ff7b72;">add</span>(<span style="color: #facc15;">'active'</span>);`,
          `    });`,
          `  });`,
          ``,
          `  <span style="color: #7ee787;">// 2. Carousel indicator switching</span>`,
          `  <span style="color: #79c0ff;">const</span> dots = <span style="color: #79c0ff;">document</span>.<span style="color: #ff7b72;">querySelectorAll</span>(<span style="color: #facc15;">'.carousel-dot'</span>);`,
          `  dots.<span style="color: #ff7b72;">forEach</span>((dot, index) =&gt; {`,
          `    dot.<span style="color: #ff7b72;">addEventListener</span>(<span style="color: #facc15;">'click'</span>, () =&gt; {`,
          `      dots.<span style="color: #ff7b72;">forEach</span>(d =&gt; d.classList.<span style="color: #ff7b72;">remove</span>(<span style="color: #facc15;">'active'</span>));`,
          `      dot.classList.<span style="color: #ff7b72;">add</span>(<span style="color: #facc15;">'active'</span>);`,
          `    });`,
          `  });`,
          `});`
        ].join('\n');
      }

      let gutterLinesHtml = '';
      for (let i = 1; i <= lineCount; i++) {
        gutterLinesHtml += `<div class="code-line-number leading-6">${i}</div>`;
      }

      const indentGuidesHtml = getIndentGuidesHtml(rawCodeText);

      const snippetHtml = `
<div class="code-block-container my-4 rounded-2xl border overflow-hidden shadow-2xl select-none"
     contenteditable="false"
     style="background-color: #0b0e14; border-color: rgba(255, 255, 255, 0.12); font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;">
  <!-- Header Separator Section -->
  <div class="code-block-header flex items-center justify-between px-4 py-2.5"
       style="border-bottom: 1px solid rgba(255, 255, 255, 0.12); background-color: #0b0e14;">
    <div class="flex items-center gap-2.5">
      <svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="7 8 3 12 7 16"></polyline>
        <line x1="10.5" y1="19" x2="13.5" y2="5"></line>
        <polyline points="17 8 21 12 17 16"></polyline>
      </svg>
      <span class="text-sm font-semibold text-white tracking-wide" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">Code</span>
    </div>
    <div class="flex items-center gap-1.5 text-neutral-400">
      <button type="button" onclick="runCodeSnippet(this)"
              class="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Run / Export Code" aria-label="Run Code">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 12h14"></path>
          <path d="m13 6 6 6-6 6"></path>
          <path d="M19 4v16" stroke-width="1.8"></path>
        </svg>
      </button>
      <button type="button" onclick="copyCodeSnippet(this)"
              class="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Copy Code" aria-label="Copy Code">
        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
        </svg>
      </button>
    </div>
  </div>
  <!-- Body: Gutter + Thin Vertical Divider + Editor Area with Indent Guides -->
  <div class="flex items-stretch text-xs sm:text-[13px] leading-6 relative" style="background-color: #0b0e14;">
    <!-- Line Number Gutter -->
    <div class="code-gutter py-3.5 px-3.5 text-right font-mono select-none"
         style="min-width: 2.75rem; color: #6e7681; line-height: 24px;">
      ${gutterLinesHtml}
    </div>
    <!-- Thin Vertical Divider extending from below header separator to bottom of code block -->
    <div class="code-gutter-divider flex-shrink-0"
         style="width: 1px; background-color: rgba(255, 255, 255, 0.12);"></div>
    <!-- Code Editor Wrapper with Indent Guides -->
    <div class="code-editor-wrapper relative flex-1 min-w-0 overflow-hidden">
      <!-- Indentation Guides Overlay (Shows hierarchy / who is under/inside whom) -->
      <div class="code-indent-guides pointer-events-none select-none absolute inset-0 overflow-hidden font-mono text-xs sm:text-[13px] leading-6" style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; line-height: 24px; transform: translateX(0px);" aria-hidden="true" style="transform: translateX(0px);">
        ${indentGuidesHtml}
      </div>
      <!-- Editable Code Area -->
      <div class="code-editor-area relative w-full py-3.5 px-4 font-mono text-xs sm:text-[13px] leading-6 outline-none whitespace-pre overflow-x-auto text-left"
           contenteditable="true" spellcheck="false"
           oninput="syncCodeBlockGutter(this)"
           onkeydown="handleCodeEditorKey(event, this)"
           onpaste="handleCodeEditorPaste(event, this)"
           onscroll="syncCodeEditorScroll(this)"
           style="color: #e6edf3; line-height: 24px; tab-size: 2; -moz-tab-size: 2; caret-color: #58a6ff;">${codeContentHtml}</div>
    </div>
  </div>
</div>
<p><br></p>`;

      document.execCommand('insertHTML', false, snippetHtml);
      handleContentEdit();
    }

    function filterNotesTree(query) {
      const q = String(query || '').toLowerCase().trim();
      document.querySelectorAll('.note-tree-item').forEach(item => {
        const text = item.innerText.toLowerCase();
        const match = !q || text.includes(q);
        item.style.display = match ? 'flex' : 'none';
        if (q && match) {
          let parentChildren = item.closest('[id$="-children"]');
          while (parentChildren) {
            parentChildren.classList.remove('hidden');
            parentChildren = parentChildren.parentElement?.closest('[id$="-children"]');
          }
        }
      });
    }

    function createNewNoteModal() {
      const title = prompt("Enter new Note title:", "Distributed Consensus & Raft");
      if (title && title.trim()) {
        const cleanTitle = title.trim();
        const key = 'custom-' + Date.now();
        const dt = buildFormattedDateTimeParts();
        const folderId = getSelectedFolderId();
        const folderTitleEl = document.getElementById(`folder-title-${String(folderId).replace(/^folder-/, '')}`)
          || document.getElementById(`folder-title-${folderId}`);
        const folderName = folderTitleEl ? folderTitleEl.innerText.trim() : (FOLDERS_DATA[folderId]?.title || 'CS 204: Algorithms');

        NOTES_DATA[key] = {
          title: cleanTitle,
          folder: folderName,
          date: dt.date,
          time: dt.time,
          isStarred: false,
          content: ''
        };

        const folderChildren = document.getElementById(`${folderId}-children`) || document.getElementById('folder-cs204-children');
        if (folderChildren) {
          folderChildren.classList.remove('hidden');
          const newNoteItem = createNoteTreeElement(key, NOTES_DATA[key]);
          folderChildren.appendChild(newNoteItem);
        }
        loadNote(key);
        saveLocalWorkspace();
        updateLocalStorageMeter();
        window.CloudBookSync?.persistNote(key);
        showToast(`Created note "${cleanTitle}"`);
      }
    }

    function createNewFolderModal() {
      const parentFolderId = currentSelectedFolderId && document.getElementById(`${currentSelectedFolderId}-children`)
        ? currentSelectedFolderId
        : null;
      const parentTitle = parentFolderId
        ? (FOLDERS_DATA[parentFolderId]?.title || document.getElementById(`folder-title-${String(parentFolderId).replace(/^folder-/, '')}`)?.innerText?.trim() || 'Folder')
        : null;
      const promptTitle = parentFolderId
        ? `Enter new Folder name inside "${parentTitle}":`
        : 'Enter new independent Folder name:';
      const name = prompt(promptTitle, parentFolderId ? 'Subtopic Archive' : 'Computer Systems Architecture');
      if (!name || !name.trim()) return;

      const cleanName = name.trim();
      const folderId = (parentFolderId ? 'subfolder-' : 'folder-') + Date.now();
      const targetContainer = parentFolderId
        ? document.getElementById(`${parentFolderId}-children`)
        : document.getElementById('sidebarTreeScrollContainer');
      if (!targetContainer) return;

      if (parentFolderId) targetContainer.classList.remove('hidden');
      const folderGroup = createFolderTreeElement(folderId, cleanName, Boolean(parentFolderId));
      targetContainer.appendChild(folderGroup);
      FOLDERS_DATA[folderId] = { title: cleanName, isStarred: false };
      currentSelectedFolderId = folderId;
      document.getElementById('sidebarTreeScrollContainer')?.classList.remove('is-root-area-selected');
      updateAllFolderIcons();
      saveLocalWorkspace();
      updateLocalStorageMeter();
      window.CloudBookSync?.persistFolder(folderId);
      showToast(parentFolderId ? `Created folder "${cleanName}" inside ${parentTitle}` : `Created folder "${cleanName}"`);
    }

    function createNewSubfolder(parentFolderId, event) {
      if (event) event.stopPropagation();
      const parentChildren = document.getElementById(`${parentFolderId}-children`);
      if (!parentChildren) return;
      parentChildren.classList.remove('hidden');

      const name = prompt("Enter new subfolder name:", "Subtopic Archive");
      if (!name || !name.trim()) return;

      const subfolderId = 'subfolder-' + Date.now();
      const subEl = createFolderTreeElement(subfolderId, name.trim(), true);
      parentChildren.appendChild(subEl);
      FOLDERS_DATA[subfolderId] = { title: name.trim(), isStarred: false };
      updateAllFolderIcons();
      saveLocalWorkspace();
      updateLocalStorageMeter();
      window.CloudBookSync?.persistFolder(subfolderId);
      showToast(`Created subfolder "${name.trim()}"`);
    }

    function createNewNoteInSelectedFolder(event) {
      if (event) event.stopPropagation();
      const targetFolderId = getSelectedFolderId();
      createNewNoteInFolder(targetFolderId, event, { skipPrompt: true });
    }

    function createNewNoteInFolder(folderId, event, opts = {}) {
      if (event) event.stopPropagation();
      const folderTitleEl = document.getElementById(`folder-title-${String(folderId).replace(/^folder-/, '')}`)
        || document.getElementById(`folder-title-${folderId}`);
      const folderName = folderTitleEl ? folderTitleEl.innerText.trim() : (FOLDERS_DATA[folderId]?.title || 'Folder');

      let cleanTitle = 'Untitled Note';
      if (!opts.skipPrompt) {
        const title = prompt(`Enter new Note title inside "${folderName}":`, "Untitled Note");
        if (!title || !title.trim()) return;
        cleanTitle = normalizeNoteTitleForSidebar(title.trim());
      }
      const key = 'custom-' + Date.now();
      const dt = buildFormattedDateTimeParts();

      NOTES_DATA[key] = {
        title: cleanTitle,
        folder: folderName,
        date: dt.date,
        time: dt.time,
        isStarred: false,
        content: ''
      };

      const folderChildren = document.getElementById(`${folderId}-children`);
      if (folderChildren) {
        folderChildren.classList.remove('hidden');
        const newNoteItem = createNoteTreeElement(key, NOTES_DATA[key]);
        folderChildren.appendChild(newNoteItem);
        loadNote(key);
        saveLocalWorkspace();
        updateLocalStorageMeter();
        window.CloudBookSync?.persistNote(key);
        showToast(`Created note "${cleanTitle}" inside ${folderName}`);
      }
    }

    function toggleStarNote(noteKey, event) {
      if (event) event.stopPropagation();
      const note = NOTES_DATA[noteKey];
      if (!note) return;

      note.isStarred = !note.isStarred;
      updateAllNoteIcons();
      window.CloudBookNotionMenus?.syncFavoriteButton?.();
      window.CloudBookNotionMenus?.refreshIfOpen?.();
      saveLocalWorkspace();
      window.CloudBookSync?.persistNote(noteKey);

      if (note.isStarred) {
        showToast(`Added "${note.title}" to Bookmarks ⭐`);
      } else {
        showToast(`Removed "${note.title}" from Bookmarks`);
      }
    }

    let currentContextMenuTarget = null;

    function closeContextMenu() {
      const menu = document.getElementById('itemContextMenu');
      if (menu) menu.classList.add('hidden');
      currentContextMenuTarget = null;
    }

    window.addEventListener('click', (e) => {
      closeContextMenu();
      const card = document.getElementById('calendarPickerModalCard');
      if (card && card.contains(e.target)) {
        const monthPopover = document.getElementById('calendarMonthSelectorPopover');
        const monthBtn = document.getElementById('calMonthBtn');
        if (monthPopover && !monthPopover.contains(e.target) && (!monthBtn || !monthBtn.contains(e.target))) {
          if (typeof closeMonthSelector === 'function') closeMonthSelector();
        }
        const yearPopover = document.getElementById('calendarYearSelectorPopover');
        const yearBtn = document.getElementById('calYearBtn');
        if (yearPopover && !yearPopover.contains(e.target) && (!yearBtn || !yearBtn.contains(e.target))) {
          if (typeof closeYearSelector === 'function') closeYearSelector();
        }
      }
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeContextMenu();
        if (typeof isMonthPickerOpen !== 'undefined' && isMonthPickerOpen) {
          closeMonthSelector();
        } else if (typeof isYearPickerOpen !== 'undefined' && isYearPickerOpen) {
          closeYearSelector();
        } else if (typeof closeCalendarDatePicker === 'function' && document.getElementById('calendarPickerModal') && !document.getElementById('calendarPickerModal').classList.contains('hidden')) {
          closeCalendarDatePicker();
        } else if (typeof closeTimePickerModal === 'function') {
          closeTimePickerModal();
        }
      }
    });

    function positionContextMenu(event) {
      const menu = document.getElementById('itemContextMenu');
      if (!menu) return;
      menu.classList.remove('hidden');

      const rect = event.currentTarget.getBoundingClientRect();
      let top = rect.bottom + 4;
      let left = rect.left;

      if (left + 180 > window.innerWidth) left = window.innerWidth - 185;
      if (top + 220 > window.innerHeight) top = rect.top - 190;

      menu.style.top = `${top}px`;
      menu.style.left = `${left}px`;
    }

    function openFolderMenu(folderId, event) {
      event.stopPropagation();
      const folderTitleEl = document.getElementById(`folder-title-${folderId.replace('folder-', '')}`) || document.getElementById(`folder-title-${folderId}`);
      const folderName = folderTitleEl ? folderTitleEl.innerText.trim() : 'Folder';
      const folderData = (typeof FOLDERS_DATA !== 'undefined' && FOLDERS_DATA[folderId]) ? FOLDERS_DATA[folderId] : { title: folderName, isStarred: false };
      const anchorRect = event?.currentTarget?.getBoundingClientRect?.() || null;
      currentContextMenuTarget = { type: 'folder', id: folderId, name: folderName, anchorRect };

      const content = document.getElementById('itemContextMenuContent');
      content.innerHTML = `
        <div class="px-3 py-1.5 font-bold border-b text-[11px] text-neutral-400 uppercase tracking-wider truncate" style="border-color: var(--border-subtle);">${escapeSidebarHtml(folderName)}</div>
        <button onclick="handleFolderMenuAction('share')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition cursor-pointer">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          <span>Share</span>
        </button>
        <button onclick="handleFolderMenuAction('toggleStar')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-amber-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5 text-amber-400" viewBox="0 0 24 24" fill="${folderData.isStarred ? '#facc15' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          <span>${folderData.isStarred ? 'Remove Bookmark' : 'Bookmark Folder'}</span>
        </button>
        <button onclick="handleFolderMenuAction('newNote')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
          <span>New Note</span>
        </button>
        <button onclick="handleFolderMenuAction('newSubfolder')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/><line x1="12" y1="10" x2="12" y2="16"/><line x1="9" y1="13" x2="15" y2="13"/></svg>
          <span>New Subfolder</span>
        </button>
        <button onclick="handleFolderMenuAction('moveTo', event)" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center justify-between gap-2 transition cursor-pointer">
          <span class="flex items-center gap-2">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>
            <span>Move to</span>
          </span>
          <svg class="w-3 h-3 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
        <button onclick="handleFolderMenuAction('rename')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
          <span>Rename Folder</span>
        </button>
        <div class="border-t my-1" style="border-color: var(--border-subtle);"></div>
        <button onclick="handleFolderMenuAction('delete')" class="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          <span>Delete Folder</span>
        </button>
      `;
      positionContextMenu(event);
    }

    function openNoteMenu(noteKey, event) {
      event.stopPropagation();
      const note = NOTES_DATA[noteKey];
      if (!note) return;
      const anchorRect = event?.currentTarget?.getBoundingClientRect?.() || null;
      currentContextMenuTarget = { type: 'note', key: noteKey, title: note.title, anchorRect };

      const content = document.getElementById('itemContextMenuContent');
      content.innerHTML = `
        <div class="px-3 py-1.5 font-bold border-b text-[11px] text-neutral-400 uppercase tracking-wider truncate" style="border-color: var(--border-subtle);">${escapeSidebarHtml(note.title)}</div>
        <button onclick="handleNoteMenuAction('share')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition cursor-pointer">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          <span>Share</span>
        </button>
        <button onclick="handleNoteMenuAction('toggleStar')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-amber-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5 text-amber-400" viewBox="0 0 24 24" fill="${note.isStarred ? '#facc15' : 'none'}" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          <span>${note.isStarred ? 'Remove Bookmark' : 'Bookmark Note'}</span>
        </button>
        <button onclick="handleNoteMenuAction('rename')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
          <span>Rename Note</span>
        </button>
        <button onclick="handleNoteMenuAction('moveTo', event)" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center justify-between gap-2 transition cursor-pointer">
          <span class="flex items-center gap-2">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>
            <span>Move to</span>
          </span>
          <svg class="w-3 h-3 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
        <button onclick="handleNoteMenuAction('duplicate')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          <span>Duplicate Note</span>
        </button>
        <button onclick="handleNoteMenuAction('copyLink')" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
          <span>Copy Link</span>
        </button>
        <div class="border-t my-1" style="border-color: var(--border-subtle);"></div>
        <button onclick="handleNoteMenuAction('delete')" class="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center gap-2 transition">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          <span>Delete Note</span>
        </button>
      `;
      positionContextMenu(event);
    }

    function getFolderDepthInTree(groupEl) {
      let depth = 0;
      let cur = groupEl?.parentElement?.closest?.('.tree-folder-group');
      while (cur) {
        depth += 1;
        cur = cur.parentElement?.closest?.('.tree-folder-group');
      }
      return depth;
    }

    function returnToContextMenuRoot(event) {
      if (event) event.stopPropagation();
      const target = currentContextMenuTarget;
      if (!target) return;
      const syntheticEv = {
        stopPropagation() {},
        currentTarget: {
          getBoundingClientRect: () => target.anchorRect || document.getElementById('itemContextMenu')?.getBoundingClientRect()
        }
      };
      if (target.type === 'folder') openFolderMenu(target.id, syntheticEv);
      else if (target.type === 'note') openNoteMenu(target.key, syntheticEv);
    }

    function openContextMenuMovePicker(event) {
      if (event) event.stopPropagation();
      const target = currentContextMenuTarget;
      const content = document.getElementById('itemContextMenuContent');
      const menu = document.getElementById('itemContextMenu');
      if (!target || !content || !menu) return;

      const isFolderTarget = target.type === 'folder';
      const sourceGroup = isFolderTarget
        ? (document.getElementById(`${target.id}-group`) || document.getElementById(target.id))
        : null;
      const sourceNoteEl = !isFolderTarget
        ? (document.querySelector(`.note-tree-item[data-note-key="${typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(target.key) : target.key}"]`)
          || document.getElementById(target.key === 'avl-trees' ? 'note-item-avl' : `note-item-${target.key}`))
        : null;

      const currentParentId = isFolderTarget
        ? (sourceGroup?.parentElement?.closest?.('[id$="-children"]')?.id?.replace(/-children$/, '') || null)
        : (sourceNoteEl?.parentElement?.id?.replace(/-children$/, '') || '');

      const candidateFolders = [];
      document.querySelectorAll('#sidebarTreeScrollContainer .tree-folder-group').forEach((groupEl) => {
        const fid = groupEl.getAttribute('data-folder-id') || groupEl.id.replace(/-group$/, '');
        if (!fid) return;
        if (isFolderTarget && (fid === target.id || sourceGroup?.contains(groupEl))) return;
        const titleEl = document.getElementById(`folder-title-${String(fid).replace(/^folder-/, '')}`)
          || document.getElementById(`folder-title-${fid}`)
          || groupEl.querySelector('.folder-header .truncate');
        const title = titleEl?.innerText?.trim() || FOLDERS_DATA[fid]?.title || 'Folder';
        candidateFolders.push({
          id: fid,
          title,
          depth: getFolderDepthInTree(groupEl)
        });
      });

      const rootRow = isFolderTarget ? `
        <button type="button" data-move-kind="folder" data-source-id="${escapeSidebarHtml(target.id)}" data-dest-id=""
                onclick="executeContextMenuMove(this)"
                class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center justify-between gap-2 transition cursor-pointer ${currentParentId === null ? 'text-blue-400 font-semibold' : ''}">
          <span class="flex items-center gap-2 truncate">
            <svg class="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-6l-2-2H5a2 2 0 0 0-2 2z"/></svg>
            <span class="truncate">Top level (Root)</span>
          </span>
          ${currentParentId === null ? '<svg class="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
        </button>
      ` : '';

      const folderRows = candidateFolders.map((f) => {
        const isCurrent = currentParentId === f.id;
        const padLeft = 12 + Math.min(f.depth, 4) * 12;
        const srcId = isFolderTarget ? target.id : target.key;
        const moveKind = isFolderTarget ? 'folder' : 'note';
        return `
          <button type="button" data-move-kind="${moveKind}" data-source-id="${escapeSidebarHtml(srcId)}" data-dest-id="${escapeSidebarHtml(f.id)}"
                  onclick="executeContextMenuMove(this)"
                  style="padding-left:${padLeft}px;"
                  class="w-full text-left pr-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center justify-between gap-2 transition cursor-pointer ${isCurrent ? 'text-blue-400 font-semibold' : ''}">
            <span class="flex items-center gap-2 min-w-0">
              <svg class="w-3.5 h-3.5 flex-shrink-0 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>
              <span class="truncate">${escapeSidebarHtml(f.title)}</span>
            </span>
            ${isCurrent ? '<svg class="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
          </button>
        `;
      }).join('');

      content.innerHTML = `
        <div class="px-2 py-1 border-b flex items-center gap-1.5" style="border-color: var(--border-subtle);">
          <button type="button" onclick="returnToContextMenuRoot(event)" class="p-1 rounded hover:bg-slate-500/20 cursor-pointer" title="Back" aria-label="Back">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <span class="font-bold text-[11px] uppercase tracking-wider truncate" style="color: var(--text-muted);">Move to</span>
        </div>
        <div class="max-h-56 overflow-y-auto py-0.5 space-y-0.5">
          ${rootRow}
          ${folderRows || '<div class="px-3 py-2 text-[11px]" style="color: var(--text-muted);">No destination folders available</div>'}
        </div>
      `;

      const rect = menu.getBoundingClientRect();
      if (rect.bottom > window.innerHeight - 10) {
        menu.style.top = `${Math.max(8, window.innerHeight - rect.height - 10)}px`;
      }
      if (rect.right > window.innerWidth - 10) {
        menu.style.left = `${Math.max(8, window.innerWidth - rect.width - 10)}px`;
      }
    }

    function executeContextMenuMove(btn) {
      if (!btn) return;
      const kind = btn.getAttribute('data-move-kind');
      const sourceId = btn.getAttribute('data-source-id');
      const destId = btn.getAttribute('data-dest-id') || null;
      if (kind === 'folder') moveFolderToTarget(sourceId, destId);
      else if (kind === 'note' && destId) moveNoteToTargetFolder(sourceId, destId);
    }

    function moveFolderToTarget(folderId, destFolderId) {
      const sourceGroup = document.getElementById(`${folderId}-group`) || document.getElementById(folderId);
      const container = document.getElementById('sidebarTreeScrollContainer');
      if (!sourceGroup || !container) { closeContextMenu(); return; }

      const destContainer = destFolderId
        ? document.getElementById(`${destFolderId}-children`)
        : container;
      if (!destContainer || sourceGroup === destContainer || sourceGroup.contains(destContainer)) {
        closeContextMenu();
        return;
      }

      if (destFolderId) destContainer.classList.remove('hidden');
      destContainer.appendChild(sourceGroup);

      const folderTitle = FOLDERS_DATA[folderId]?.title
        || document.getElementById(`folder-title-${String(folderId).replace(/^folder-/, '')}`)?.innerText?.trim()
        || 'Folder';
      const destTitle = destFolderId
        ? (FOLDERS_DATA[destFolderId]?.title || document.getElementById(`folder-title-${String(destFolderId).replace(/^folder-/, '')}`)?.innerText?.trim() || 'Folder')
        : 'Top level';

      updateAllFolderIcons();
      saveLocalWorkspace();
      window.CloudBookSync?.persistFolder(folderId);
      window.CloudBookNotionMenus?.syncAllSharedBadges?.();
      window.CloudBookNotionMenus?.refreshIfOpen?.();
      closeContextMenu();
      showToast(`Moved "${folderTitle}" to ${destTitle}`);
    }

    function moveNoteToTargetFolder(noteKey, destFolderId) {
      const note = NOTES_DATA[noteKey];
      const destChildren = document.getElementById(`${destFolderId}-children`);
      const safeSelKey = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(noteKey) : String(noteKey).replace(/["\\]/g, '\\$&');
      const noteEl = document.querySelector(`.note-tree-item[data-note-key="${safeSelKey}"]`)
        || document.getElementById(noteKey === 'avl-trees' ? 'note-item-avl' : `note-item-${noteKey}`);

      if (!note || !destChildren || !noteEl) { closeContextMenu(); return; }

      destChildren.classList.remove('hidden');
      destChildren.appendChild(noteEl);

      const destTitle = FOLDERS_DATA[destFolderId]?.title
        || document.getElementById(`folder-title-${String(destFolderId).replace(/^folder-/, '')}`)?.innerText?.trim()
        || 'Folder';
      note.folder = destTitle;

      if (currentActiveNoteKey === noteKey) {
        const bFolder = document.getElementById('breadcrumbFolder');
        if (bFolder) bFolder.innerText = destTitle;
      }

      updateAllFolderIcons();
      saveLocalWorkspace();
      window.CloudBookSync?.persistNote(noteKey);
      window.CloudBookNotionMenus?.syncAllSharedBadges?.();
      window.CloudBookNotionMenus?.refreshIfOpen?.();
      closeContextMenu();
      showToast(`Moved "${note.title}" to ${destTitle}`);
    }

    function handleFolderMenuAction(action, event) {
      if (action === 'moveTo') {
        openContextMenuMovePicker(event);
        return;
      }
      const target = currentContextMenuTarget;
      closeContextMenu();
      if (!target || target.type !== 'folder') return;

      if (action === 'share') {
        openShareModal({ kind: 'folder', key: target.id, title: target.name, anchorRect: target.anchorRect });
      } else if (action === 'toggleStar') {
        toggleStarFolder(target.id);
      } else if (action === 'toggleShare') {
        window.CloudBookNotionMenus?.toggleSharedItem?.('folder', target.id);
      } else if (action === 'newNote') {
        createNewNoteInFolder(target.id);
      } else if (action === 'newSubfolder') {
        createNewSubfolder(target.id);
      } else if (action === 'rename') {
        const newName = prompt(`Rename folder "${target.name}" to:`, target.name);
        if (newName && newName.trim()) {
          const folderTitleEl = document.getElementById(`folder-title-${target.id.replace('folder-', '')}`);
          if (folderTitleEl) folderTitleEl.innerText = newName.trim();
          if (FOLDERS_DATA[target.id]) {
            FOLDERS_DATA[target.id].title = newName.trim();
          }
          window.CloudBookSync?.persistFolder(target.id);
          Object.keys(NOTES_DATA).forEach(k => {
            if (NOTES_DATA[k].folder === target.name) {
              NOTES_DATA[k].folder = newName.trim();
              window.CloudBookSync?.persistNote(k);
            }
          });
          if (currentActiveNoteKey && NOTES_DATA[currentActiveNoteKey]) {
            const bFolder = document.getElementById('breadcrumbFolder');
            if (bFolder) bFolder.innerText = NOTES_DATA[currentActiveNoteKey].folder;
          }
          saveLocalWorkspace();
          window.CloudBookNotionMenus?.refreshIfOpen?.();
          showToast(`Renamed folder to "${newName.trim()}"`);
        }
      } else if (action === 'delete') {
        if (confirm(`Are you sure you want to delete folder "${target.name}" and its notes?`)) {
          const groupEl = document.getElementById(`${target.id}-group`) || document.getElementById(target.id);
          if (groupEl) {
            groupEl.querySelectorAll('.note-tree-item').forEach(el => {
              const nk = el.getAttribute('data-note-key');
              if (nk) {
                delete NOTES_DATA[nk];
                window.CloudBookSync?.removeNote(nk);
              }
            });
            groupEl.remove();
          }
          delete FOLDERS_DATA[target.id];
          window.CloudBookSync?.removeFolder(target.id);
          saveLocalWorkspace();
          updateLocalStorageMeter();
          if (currentActiveNoteKey && !NOTES_DATA[currentActiveNoteKey]) {
            const remainingKeys = Object.keys(NOTES_DATA);
            if (remainingKeys.length > 0) loadNote(remainingKeys[0], { skipSave: true });
          }
          showToast(`Deleted folder "${target.name}"`);
        }
      }
    }

