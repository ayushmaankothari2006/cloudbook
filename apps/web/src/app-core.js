    let currentTheme = 'dark';
    let isZenMode = false;
    let isFavorite = false;
    let saveTimeout = null;
    let hasPendingNoteSave = false;
    let activeHeadingIndex = -1;
    let isCardForceOpen = false;
    let currentActiveNoteKey = 'avl-trees';

    // SVG templates for Note Tree Items (matching user reference: folded document outline)
    const EMPTY_FILE_SVG_INNER = `
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
    `;

    const LINED_FILE_SVG_INNER = `
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
    `;

    // SVG templates for Folder Tree Items (Empty Folder vs Folder with Files, Matching User Attached Icon)
    const EMPTY_FOLDER_SVG_INNER = `
      <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h4.379a1.5 1.5 0 0 1 1.06.44l1.622 1.62A.5.5 0 0 0 11.414 6.5H20A1.5 1.5 0 0 1 21.5 8v10A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V5.5z" fill="#FEC104"/>
    `.trim();

    const FILES_FOLDER_SVG_INNER = `
      <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h4.379a1.5 1.5 0 0 1 1.06.44l1.622 1.62A.5.5 0 0 0 11.414 6.5H20A1.5 1.5 0 0 1 21.5 8v10A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V5.5z" fill="#FEC104"/>
      <path d="M12.5 10.5A1.2 1.2 0 0 1 13.7 9.3h4.1l3 3v5.4a1.2 1.2 0 0 1-1.2 1.2h-5.9a1.2 1.2 0 0 1-1.2-1.2v-7.2z" fill="#FFFFFF" stroke="#035FFD" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M17.8 9.3v2.2a.8.8 0 0 0 .8.8h2.2" fill="#FFFFFF" stroke="#035FFD" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="14.2" y1="13.7" x2="19" y2="13.7" stroke="#035FFD" stroke-width="1" stroke-linecap="round"/>
      <line x1="14.2" y1="15.5" x2="19" y2="15.5" stroke="#035FFD" stroke-width="1" stroke-linecap="round"/>
      <line x1="14.2" y1="17.2" x2="17.2" y2="17.2" stroke="#035FFD" stroke-width="1" stroke-linecap="round"/>
    `.trim();

    // Robust empty detection: checks if content has actual text or rich media elements
    function isContentEmpty(htmlOrText) {
      if (!htmlOrText) return true;
      if (typeof htmlOrText !== 'string') return true;
      if (/<(img|video|audio|iframe|table|svg|canvas|hr|pre|code)/i.test(htmlOrText)) {
        return false;
      }
      const textOnly = htmlOrText
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&#160;/gi, ' ')
        .trim();
      return textOnly.length === 0;
    }

    const LOGO_DARK_TEXT = 'assets/cloudbook_logo_dark_text.png';
    const LOGO_LIGHT_TEXT = 'assets/cloudbook_logo_light_text.png';

    // Exactly 3 themes in strict cycle order: Light -> Grey -> Dark OLED -> Light
    const THEME_CYCLE = ['light', 'grey', 'dark'];

    // 1. Single Interactive Theme Controller (Cycles on each click)
    function cycleTheme() {
      const currentIndex = THEME_CYCLE.indexOf(currentTheme);
      const nextIndex = (currentIndex + 1) % THEME_CYCLE.length;
      setTheme(THEME_CYCLE[nextIndex]);
    }

    function setTheme(theme, opts = {}) {
      if (!THEME_CYCLE.includes(theme)) theme = 'dark';
      currentTheme = theme;
      if (!opts.skipSave) {
        try { localStorage.setItem('cloudbook_theme_v1', theme); } catch (e) {}
        window.CloudBookSync?.persistPreferences?.({ theme });
      }
      document.body.className = `theme-${theme} h-screen max-h-screen overflow-hidden antialiased select-none flex flex-col`;
      document.documentElement.style.colorScheme = (theme === 'light') ? 'light' : 'dark';

      // Update Logo
      const logoImg = document.getElementById('appLogoImg');
      if (logoImg) {
        if (theme === 'light') {
          logoImg.src = LOGO_DARK_TEXT;
          logoImg.onerror = () => { logoImg.src = 'cloudbook_logo_dark_text.png'; };
        } else {
          logoImg.src = LOGO_LIGHT_TEXT;
          logoImg.onerror = () => { logoImg.src = 'cloudbook_logo_light_text.png'; };
        }
      }

      // Update the single interactive theme button icon & tooltip
      updateThemeButton(theme);
    }

    function updateThemeButton(theme) {
      const btn = document.getElementById('themeCycleBtn');
      const iconContainer = document.getElementById('themeIconContainer');
      if (!btn || !iconContainer) return;

      if (theme === 'light') {
        btn.title = "Current: Light Mode (Click for Grey Keep)";
        btn.setAttribute('aria-label', 'Current: Light Mode. Switch to Grey Mode');
        iconContainer.innerHTML = `
          <!-- Light Mode: Sun icon matching gear icon color in light theme -->
          <svg class="w-4 h-4" style="color: var(--header-icon-color);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="4.5"/>
            <line x1="12" y1="2" x2="12" y2="4.5"/>
            <line x1="12" y1="19.5" x2="12" y2="22"/>
            <line x1="2" y1="12" x2="4.5" y2="12"/>
            <line x1="19.5" y1="12" x2="22" y2="12"/>
            <line x1="4.93" y1="4.93" x2="6.7" y2="6.7"/>
            <line x1="17.3" y1="17.3" x2="19.07" y2="19.07"/>
            <line x1="4.93" y1="19.07" x2="6.7" y2="17.3"/>
            <line x1="17.3" y1="6.7" x2="19.07" y2="4.93"/>
          </svg>
        `;
      } else if (theme === 'grey') {
        btn.title = "Current: Grey Keep Mode (Click for Dark OLED)";
        btn.setAttribute('aria-label', 'Current: Grey Mode. Switch to Dark OLED Mode');
        iconContainer.innerHTML = `
          <!-- Grey Keep Mode: Sun behind cloud icon -->
          <svg class="w-4 h-4" style="color: var(--header-icon-color);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 2v2"/>
            <path d="m4.93 4.93 1.41 1.41"/>
            <path d="M20 12h2"/>
            <path d="m19.07 4.93-1.41 1.41"/>
            <path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"/>
            <path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>
          </svg>
        `;
      } else { // dark OLED
        btn.title = "Current: Dark OLED Mode (Click for Light Mode)";
        btn.setAttribute('aria-label', 'Current: Dark OLED Mode. Switch to Light Mode');
        iconContainer.innerHTML = `
          <!-- Dark OLED Mode: Crescent Moon -->
          <svg class="w-4 h-4" style="color: var(--header-icon-color);" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        `;
      }
    }

    // 1b. View-Only vs Edit Mode Controller (Always starts in View-Only mode)
    let isViewOnlyMode = true;

    const EYE_SVG_HTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13c2.5-4.8 6-7.2 10-7.2s7.5 2.4 10 7.2c-2.5 4.8-6 7.2-10 7.2s-7.5-2.4-10-7.2Z"/><circle cx="12" cy="13" r="3.2"/><line x1="5.5" y1="5.5" x2="3.8" y2="3"/><line x1="9.5" y1="4.2" x2="8.8" y2="1.5"/><line x1="14.5" y1="4.2" x2="15.2" y2="1.5"/><line x1="18.5" y1="5.5" x2="20.2" y2="3"/></svg>`;

    const PENCIL_SVG_HTML = `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 3.5a2.12 2.12 0 0 1 3 3L7.5 17.5 4 18.5l1-3.5L15.5 3.5Z"/><line x1="14" y1="5" x2="17" y2="8"/><line x1="11" y1="20" x2="20" y2="20" stroke-width="2.4"/></svg>`;

    function applyViewOnlyMode(viewOnly) {
      isViewOnlyMode = viewOnly;
      window.CloudBookRibbon?.syncViewOnlyVisuals?.(viewOnly);
      if (viewOnly) {
        window.CloudBookSlashMenu?.close?.();
      }
      const toggleBtn = document.getElementById('viewEditModeToggle');
      const thumb = document.getElementById('viewEditThumb');
      const thumbIcon = document.getElementById('thumbActiveIcon');
      const viewSlot = document.getElementById('viewSlotIcon');
      const editSlot = document.getElementById('editSlotIcon');
      const editorBody = document.getElementById('editableNoteBody');
      const noteTitle = document.getElementById('activeNoteTitle');

      if (viewOnly) {
        if (thumb) thumb.style.transform = 'translateX(0px)';
        if (thumbIcon) thumbIcon.innerHTML = EYE_SVG_HTML;
        if (viewSlot) viewSlot.classList.add('opacity-0');
        if (editSlot) editSlot.classList.remove('opacity-0');
        if (toggleBtn) {
          toggleBtn.title = "Current: View-Only Mode (Click to enable Editing)";
          toggleBtn.setAttribute('aria-label', 'Current: View-Only Mode. Switch to Edit Mode');
        }

        if (editorBody) {
          editorBody.setAttribute('contenteditable', 'false');
          editorBody.classList.add('cursor-default');
        }
        if (noteTitle) {
          noteTitle.setAttribute('contenteditable', 'false');
        }
        document.querySelectorAll('.code-editor-area').forEach(el => {
          el.setAttribute('contenteditable', 'false');
        });
      } else {
        if (thumb) thumb.style.transform = 'translateX(36px)';
        if (thumbIcon) thumbIcon.innerHTML = PENCIL_SVG_HTML;
        if (viewSlot) viewSlot.classList.remove('opacity-0');
        if (editSlot) editSlot.classList.add('opacity-0');
        if (toggleBtn) {
          toggleBtn.title = "Current: Editing Mode (Click to enable View-Only)";
          toggleBtn.setAttribute('aria-label', 'Current: Editing Mode. Switch to View-Only Mode');
        }

        if (editorBody) {
          editorBody.setAttribute('contenteditable', 'true');
          editorBody.classList.remove('cursor-default');
        }
        if (noteTitle) {
          noteTitle.setAttribute('contenteditable', 'true');
        }
        document.querySelectorAll('.code-editor-area').forEach(el => {
          el.setAttribute('contenteditable', 'true');
        });
      }
      window.CloudBookDrawTab?.syncRibbonUI?.();
      window.CloudBookNotionMenus?.refreshIfOpen?.();
    }

    function toggleViewEditMode() {
      const target = !isViewOnlyMode;
      applyViewOnlyMode(target);
      if (target) {
        showToast('View-only mode enabled (changes protected)');
      } else {
        showToast('Editing mode enabled');
      }
    }

    // 2. Favorite Star Toggle (Matching Image 2)
    function toggleFavorite() {
      isFavorite = !isFavorite;
      const star = document.getElementById('starSvg');
      if (star) {
        if (isFavorite) {
          star.setAttribute('fill', '#fbbc04');
          star.setAttribute('stroke', '#fbbc04');
        } else {
          star.setAttribute('fill', 'none');
          star.setAttribute('stroke', 'currentColor');
        }
      }
    }

    // 3. Notebooks Dropdown (MRU-Ranked + Shared Status Indicator)
    const NOTEBOOK_MRU_STORAGE_KEY = 'cloudbook_workspace_mru_v1';
    const NOTEBOOK_DROPDOWN_SHARED_SVG = `<svg class="shared-icon w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9.2" cy="9.2" r="3.6"/><path d="M5.4 14.3 C3.7 14.3 2.6 15.6 2.6 17.5 L2.6 18.8 C2.6 20.0 3.5 20.8 4.7 20.8 L13.7 20.8 C14.9 20.8 15.8 20.0 15.8 18.8 L15.8 17.5 C15.8 15.6 14.7 14.3 13.0 14.3 L10.9 14.3 L9.2 16.0 L7.5 14.3 Z"/><circle cx="16.4" cy="6.7" r="3.1"/><path d="M13.8 11.4 L14.7 11.4 L16.4 13.0 L18.1 11.4 L19.4 11.4 C20.8 11.4 21.6 12.6 21.6 14.3 L21.6 15.8 C21.6 16.9 20.8 17.6 19.6 17.6 L17.0 17.6 C17.0 15.2 15.8 13.5 13.4 13.1 C13.5 12.3 13.6 11.8 13.8 11.4 Z"/></svg>`;
    let notebookMruCounter = 0;
    let lastTrackedNotebookKey = '';

    function getNotebookMruMap() {
      try {
        const raw = localStorage.getItem(NOTEBOOK_MRU_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch (e) {}
      return {};
    }

    function touchNotebookMru(...keys) {
      const map = getNotebookMruMap();
      const maxExisting = Object.values(map).reduce((m, v) => Math.max(m, Number(v) || 0), 0);
      notebookMruCounter = Math.max(Date.now(), maxExisting + 1, notebookMruCounter + 1);
      let updated = false;
      keys.forEach((k) => {
        if (k && typeof k === 'string') {
          map[k] = notebookMruCounter;
          updated = true;
        }
      });
      if (updated) {
        try { localStorage.setItem(NOTEBOOK_MRU_STORAGE_KEY, JSON.stringify(map)); } catch (e) {}
      }
    }
    window.touchNotebookMru = touchNotebookMru;

    function renderNotebookDropdown() {
      const container = document.getElementById('notebookDropdownList');
      if (!container) return;
      let list = [];
      try {
        const raw = localStorage.getItem('cloudbook_workspaces_v1');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length) list = parsed.slice();
        }
      } catch (e) {}
      if (!list.length) {
        list = [
          { id: 'ws-default', name: 'My Notebook', color: '#a855f7' },
          { id: 'cs-studies', name: 'CS Studies', color: '#3b82f6' },
          { id: 'projects-labs', name: 'Projects & Labs', color: '#10b981' }
        ];
      }
      const activeName = document.getElementById('currentNotebookName')?.innerText?.trim() || list[0].name;
      const activeKey = window.CloudBookSync?.getActiveWorkspaceKey?.() || '';
      const activeItem = list.find((w) => (activeKey ? (w.id === activeKey || w.client_key === activeKey || w.name === activeName) : (w.name === activeName)));
      const trackingSig = activeItem ? (activeItem.id || activeItem.client_key || activeItem.name) : (activeKey || activeName);
      if (trackingSig && trackingSig !== lastTrackedNotebookKey) {
        lastTrackedNotebookKey = trackingSig;
        if (activeItem) touchNotebookMru(activeItem.id, activeItem.client_key, activeItem.name);
        else touchNotebookMru(activeKey, activeName);
      }

      const mruMap = getNotebookMruMap();
      const getMruScore = (w) => Math.max(
        Number(w?.id ? mruMap[w.id] : 0) || 0,
        Number(w?.client_key ? mruMap[w.client_key] : 0) || 0,
        Number(w?.name ? mruMap[w.name] : 0) || 0,
        Number(w?.lastOpenedAt || 0) || 0
      );

      list = list.map((w, origIdx) => {
        const isAct = activeKey ? (w.id === activeKey || w.client_key === activeKey || w.name === activeName) : (w.name === activeName);
        return { w, isAct, mru: getMruScore(w), origIdx };
      }).sort((a, b) => {
        if (a.isAct !== b.isAct) return a.isAct ? -1 : 1;
        if (b.mru !== a.mru) return b.mru - a.mru;
        return a.origIdx - b.origIdx;
      }).map((entry) => entry.w);

      container.innerHTML = list.map((w) => {
        const isAct = activeKey ? (w.id === activeKey || w.client_key === activeKey || w.name === activeName) : (w.name === activeName);
        const safeName = escapeSidebarHtml(w.name);
        const safeId = escapeSidebarHtml(w.id || w.client_key || w.name);
        const safeColor = sanitizeCssColor(w.color, '#a855f7');
        const isShared = Boolean(
          window.CloudBookNotionMenus?.isItemShared?.('notebook', w.id || w.client_key || w.name) ||
          (w.name && window.CloudBookNotionMenus?.isItemShared?.('notebook', w.name))
        );
        const sharedIconHtml = isShared
          ? `<span class="inline-flex items-center flex-shrink-0" style="color: var(--text-muted);" title="Shared notebook" aria-label="Shared notebook">${NOTEBOOK_DROPDOWN_SHARED_SVG}</span>`
          : '';
        return `
          <div data-ws-name="${safeName}" data-ws-id="${safeId}" onclick="selectNotebook(this.dataset.wsName, { wsId: this.dataset.wsId })"
               class="group w-full text-left px-3 py-2 rounded-lg font-medium flex items-center justify-between hover:bg-slate-500/10 cursor-pointer"
               style="color: ${isAct ? 'var(--text-main)' : 'var(--text-secondary)'};">
            <span class="flex items-center gap-2 truncate min-w-0">
              <span class="w-2 h-2 rounded-full flex-shrink-0" style="background-color: ${safeColor};"></span>
              <span class="truncate">${safeName}</span>
            </span>
            <span class="flex items-center justify-end gap-1.5 flex-shrink-0 ml-2">
              ${sharedIconHtml}
              <span class="flex items-center justify-center w-5 h-5 flex-shrink-0">
                ${isAct ? '<svg class="w-3.5 h-3.5 text-purple-400 group-hover:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>' : ''}
                <button type="button" data-ws-id="${safeId}" data-ws-name="${safeName}"
                        onclick="event.stopPropagation(); openNotebookRowMenu(this.dataset.wsId, this.dataset.wsName, event)"
                        class="hidden group-hover:inline-flex items-center justify-center w-5 h-5 rounded hover:bg-slate-500/25 text-neutral-400 hover:text-white cursor-pointer"
                        title="Notebook Options" aria-label="Notebook Options">⋮</button>
              </span>
            </span>
          </div>
        `;
      }).join('');
    }
    window.renderNotebookDropdown = renderNotebookDropdown;

    function openNotebookRowMenu(wsId, wsName, event) {
      if (event) event.stopPropagation();
      const content = document.getElementById('itemContextMenuContent');
      if (!content) return;
      const safeId = escapeSidebarHtml(wsId);
      const safeName = escapeSidebarHtml(wsName);
      window._pendingNotebookMenuRect = event?.currentTarget?.getBoundingClientRect?.() || null;
      content.innerHTML = `
        <div class="px-3 py-1.5 font-bold border-b text-[11px] text-neutral-400 uppercase tracking-wider truncate" style="border-color: var(--border-subtle);">${safeName}</div>
        <button type="button" data-ws-id="${safeId}" data-ws-name="${safeName}" onclick="closeContextMenu(); openShareModal({ kind: 'notebook', key: this.dataset.wsId || this.dataset.wsName, title: this.dataset.wsName, anchorRect: window._pendingNotebookMenuRect })" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition cursor-pointer">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>
          <span>Share</span>
        </button>
        <button type="button" data-ws-id="${safeId}" data-ws-name="${safeName}" onclick="closeContextMenu(); renameNotebookAction(this.dataset.wsId, this.dataset.wsName)" class="w-full text-left px-3 py-1.5 hover:bg-blue-600/20 hover:text-blue-400 flex items-center gap-2 transition cursor-pointer">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
          <span>Rename</span>
        </button>
        <button type="button" data-ws-id="${safeId}" data-ws-name="${safeName}" onclick="closeContextMenu(); deleteNotebookAction(this.dataset.wsId, this.dataset.wsName)" class="w-full text-left px-3 py-1.5 hover:bg-red-500/20 text-red-400 flex items-center gap-2 transition cursor-pointer">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          <span>Delete</span>
        </button>
      `;
      positionContextMenu(event);
    }

    async function renameNotebookAction(wsId, currentName) {
      const next = prompt('Rename Notebook:', currentName || 'My Notebook');
      if (!next || !next.trim() || next.trim() === currentName) return;
      const clean = next.trim();
      if (window.CloudBookSync?.renameWorkspace) {
        await window.CloudBookSync.renameWorkspace(wsId || currentName, clean);
      } else {
        try {
          const list = JSON.parse(localStorage.getItem('cloudbook_workspaces_v1') || '[]');
          const item = list.find((w) => w.id === wsId || w.client_key === wsId || w.name === currentName);
          if (item) {
            item.name = clean;
            localStorage.setItem('cloudbook_workspaces_v1', JSON.stringify(list));
          }
          if (document.getElementById('currentNotebookName')?.innerText?.trim() === currentName) {
            document.getElementById('currentNotebookName').innerText = clean;
            localStorage.setItem('cloudbook_active_notebook_v1', clean);
          }
        } catch (e) {}
      }
      renderNotebookDropdown();
      showToast(`Renamed notebook to "${clean}"`);
    }

    async function deleteNotebookAction(wsId, name) {
      if (!confirm(`Delete notebook "${name}" and its notes?`)) return;
      if (window.CloudBookSync?.deleteWorkspace) {
        const res = await window.CloudBookSync.deleteWorkspace(wsId || name);
        if (res && !res.ok && res.reason === 'last') {
          showToast('At least one notebook must remain');
          return;
        }
      } else {
        try {
          const list = JSON.parse(localStorage.getItem('cloudbook_workspaces_v1') || '[]');
          if (list.length <= 1) {
            showToast('At least one notebook must remain');
            return;
          }
          const filtered = list.filter((w) => w.id !== wsId && w.client_key !== wsId && w.name !== name);
          localStorage.setItem('cloudbook_workspaces_v1', JSON.stringify(filtered));
          if (document.getElementById('currentNotebookName')?.innerText?.trim() === name && filtered[0]) {
            await selectNotebook(filtered[0].name, { wsId: filtered[0].id || filtered[0].name, silent: true });
          }
        } catch (e) {}
      }
      renderNotebookDropdown();
      showToast(`Deleted notebook "${name}"`);
    }

    async function createNewNotebookPrompt() {
      toggleNotebookDropdown();
      const name = prompt('Enter new Notebook / Workspace name:', 'Research Notes');
      if (!name || !name.trim()) return;
      const created = await window.CloudBookSync?.createWorkspace?.(name.trim());
      if (created) {
        touchNotebookMru(created.id, created.client_key, created.name);
        lastTrackedNotebookKey = created.id || created.client_key || created.name;
      }
      renderNotebookDropdown();
      if (created) {
        showToast(`Created notebook "${created.name}"`);
      }
    }

    function toggleNotebookDropdown() {
      const dd = document.getElementById('notebookDropdown');
      const chev = document.getElementById('notebookChevron');
      if (dd) {
        if (dd.classList.contains('hidden')) renderNotebookDropdown();
        dd.classList.toggle('hidden');
        if (chev) chev.classList.toggle('rotate-180');
      }
    }

    async function selectNotebook(name, opts = {}) {
      const el = document.getElementById('currentNotebookName');
      if (el) el.innerText = name;
      if (!opts.skipSave) {
        touchNotebookMru(opts.wsId, name);
        lastTrackedNotebookKey = opts.wsId || name;
        try { localStorage.setItem('cloudbook_active_notebook_v1', name); } catch (e) {}
        if (window.CloudBookSync?.switchWorkspace) {
          await window.CloudBookSync.switchWorkspace(opts.wsId || name);
        }
        if (!opts.silent) {
          showToast(`Switched to "${name}"`);
        }
      }
      if (!opts.skipToggle) {
        const dd = document.getElementById('notebookDropdown');
        const chev = document.getElementById('notebookChevron');
        dd?.classList.add('hidden');
        chev?.classList.remove('rotate-180');
      }
      renderNotebookDropdown();
      window.CloudBookNotionMenus?.syncAllSharedBadges?.();
    }

    // Close notebook dropdown on outside click
    document.addEventListener('click', (e) => {
      const btn = document.getElementById('notebookSelectorBtn');
      const dd = document.getElementById('notebookDropdown');
      if (dd && btn && !btn.contains(e.target) && !dd.contains(e.target)) {
        dd.classList.add('hidden');
        const chev = document.getElementById('notebookChevron');
        if (chev) chev.classList.remove('rotate-180');
      }
    });

    // 3b. Floating Move to Top: Smoothly scrolls editor back to the top-leftest
    function scrollToTopLeft() {
      const editorScroll = document.getElementById('editorScrollContainer');
      if (editorScroll) {
        editorScroll.scrollTo({
          top: 0,
          left: 0,
          behavior: 'smooth'
        });
      }
    }

    // 4. Device Native Fullscreen Toggle for Visible Area (Editor Canvas)
    let isDeviceFullscreen = false;

    function toggleDeviceFullscreen() {
      if (isDeviceFullscreen) {
        exitDeviceFullscreen();
      } else {
        enterDeviceFullscreen();
      }
    }

    let isSidebarOpen = true;

    // Toggle Left Sidebar (Close & Open "The Thing")
    function toggleSidebar() {
      const sidebar = document.getElementById('leftSidebar');
      const toggleBtn = document.getElementById('sidebarToggleBtn');
      if (!sidebar) return;

      const isHidden = sidebar.style.display === 'none' || sidebar.classList.contains('hidden');

      if (isHidden) {
        sidebar.style.display = 'flex';
        sidebar.classList.remove('hidden');
        isSidebarOpen = true;
        if (toggleBtn) {
          toggleBtn.title = "Close Sidebar";
          toggleBtn.style.color = 'var(--text-muted)';
        }
        showToast('Sidebar opened');
      } else {
        sidebar.style.display = 'none';
        sidebar.classList.add('hidden');
        isSidebarOpen = false;
        if (toggleBtn) {
          toggleBtn.title = "Open Sidebar";
          toggleBtn.style.color = 'var(--google-blue)';
        }
        showToast('Sidebar closed');
      }
    }

    function enterDeviceFullscreen() {
      isDeviceFullscreen = true;
      const topHeader = document.getElementById('topAppHeader');
      const leftSidebar = document.getElementById('leftSidebar');
      const zenSvg = document.getElementById('zenArrowSvg');
      const zenBtn = document.getElementById('zenExpandBtn');

      if (topHeader) topHeader.style.display = 'none';
      if (leftSidebar) leftSidebar.style.display = 'none';

      if (zenBtn) {
        zenBtn.title = "Exit Fullscreen / Restore View (Esc)";
        zenBtn.style.color = 'var(--google-blue)';
      }
      if (zenSvg) {
        zenSvg.innerHTML = `
          <polyline points="4 14 10 14 10 20"/>
          <polyline points="20 10 14 10 14 4"/>
          <line x1="14" y1="10" x2="21" y2="3"/>
          <line x1="3" y1="21" x2="10" y2="14"/>
        `;
      }

      // Request device native fullscreen
      const docEl = document.documentElement;
      if (!document.fullscreenElement && !document.webkitFullscreenElement) {
        if (docEl.requestFullscreen) {
          docEl.requestFullscreen().catch(() => {});
        } else if (docEl.webkitRequestFullscreen) {
          docEl.webkitRequestFullscreen();
        }
      }
      showToast('Entered Device Full Screen (Press Esc to exit)');
    }

    function exitDeviceFullscreen() {
      isDeviceFullscreen = false;
      const topHeader = document.getElementById('topAppHeader');
      const leftSidebar = document.getElementById('leftSidebar');
      const zenSvg = document.getElementById('zenArrowSvg');
      const zenBtn = document.getElementById('zenExpandBtn');

      if (topHeader) topHeader.style.display = '';
      if (leftSidebar && isSidebarOpen) leftSidebar.style.display = 'flex';

      if (zenBtn) {
        zenBtn.title = "Toggle Fullscreen / Expand Canvas";
        zenBtn.style.color = 'var(--text-muted)';
      }
      if (zenSvg) {
        zenSvg.innerHTML = `
          <polyline points="15 3 21 3 21 9"/>
          <polyline points="9 21 3 21 3 15"/>
          <line x1="21" y1="3" x2="14" y2="10"/>
          <line x1="3" y1="21" x2="10" y2="14"/>
        `;
      }

      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        } else if (document.webkitExitFullscreen) {
          document.webkitExitFullscreen();
        }
      }
      showToast('Exited Full Screen mode');
    }

    function toggleZenFocusMode() {
      toggleSidebar();
    }

    // Automatically sync when user exits native fullscreen via Esc key
    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && isDeviceFullscreen) {
        exitDeviceFullscreen();
      }
    });
    document.addEventListener('webkitfullscreenchange', () => {
      if (!document.webkitFullscreenElement && isDeviceFullscreen) {
        exitDeviceFullscreen();
      }
    });

    // 6. Notion-Style Right-Aligned Hierarchical Lines & Hover Outline Card
    let lastOutlineSignature = '';
    let outlineHeadingsCache = [];
    let outlineTicksCache = [];
    let outlineCardItemsCache = [];
    let outlineScrollSpyBound = false;
    let scrollSpyRaf = 0;

    function collectHeuristicOutlineItems(editableBody) {
      const baseFontSize = parseFloat(window.getComputedStyle(editableBody).fontSize) || 15;
      const HEADING_MIN_PX = { H1: 30, H2: 24, H3: 20, H4: 17 };
      const SKIP_SELECTOR = '.code-block-container, pre, code, .katex, [data-cb-draw], #slashCommandMenu, svg';
      const seenElements = new Set();
      const rawItems = [];

      const isSkippable = (el) => !el || el === editableBody || Boolean(el.closest(SKIP_SELECTOR));
      const extractConciseText = (el) => {
        if (!el) return '';
        const text = (el.innerText || el.textContent || '').replace(/\s*\n+\s*/g, ' ').trim();
        return text;
      };
      const getFontMetrics = (el) => {
        const cs = window.getComputedStyle(el);
        const fontSize = parseFloat(cs.fontSize) || baseFontSize;
        const fwRaw = cs.fontWeight;
        const fontWeight = fwRaw === 'bold' ? 700 : (fwRaw === 'bolder' ? 700 : (parseInt(fwRaw, 10) || 400));
        return { fontSize, fontWeight };
      };
      const getEffectiveBlockFontSize = (blockEl, blockText) => {
        let bestSize = getFontMetrics(blockEl).fontSize;
        if (bestSize >= baseFontSize * 1.15) return bestSize;
        const styledChildren = blockEl.querySelectorAll('font[size], span[style*="font-size"], span[class*="text-"], b, strong');
        for (const ch of styledChildren) {
          if (isSkippable(ch)) continue;
          const chText = extractConciseText(ch);
          if (!chText) continue;
          const { fontSize } = getFontMetrics(ch);
          if (fontSize >= baseFontSize * 1.15 && chText.length >= Math.min(blockText.length * 0.45, 8)) {
            if (fontSize > bestSize) bestSize = fontSize;
          }
        }
        return bestSize;
      };
      const hasContainedItem = (el) => {
        for (const existing of seenElements) {
          if (existing === el || el.contains(existing) || existing.contains(el)) return true;
        }
        return false;
      };

      const candidates = editableBody.querySelectorAll('h1, h2, h3, h4, details > summary, ul > li, ol > li, p, div, blockquote, font, span[style*="font-size"], span[class*="text-"]');
      for (const el of candidates) {
        if (isSkippable(el) || hasContainedItem(el)) continue;
        const tag = el.tagName;
        if (tag === 'DIV' && el.querySelector('h1, h2, h3, h4, p, div, ul, ol, details, li')) continue;

        const fullText = extractConciseText(el);
        if (!fullText) continue;

        if (/^H[1-4]$/.test(tag)) {
          const { fontSize } = getFontMetrics(el);
          const score = Math.round(Math.max(fontSize, HEADING_MIN_PX[tag] || 18));
          seenElements.add(el);
          rawItems.push({ el, label: fullText, score, kind: 'heading' });
          continue;
        }

        if (tag === 'SUMMARY') {
          const { fontSize } = getFontMetrics(el);
          const score = Math.round(Math.max(fontSize, baseFontSize + 2));
          seenElements.add(el);
          rawItems.push({ el, label: fullText.slice(0, 90), score, kind: 'toggle' });
          continue;
        }

        if (tag === 'LI') {
          let nest = 0;
          let p = el.parentElement;
          while (p && p !== editableBody) {
            if (p.tagName === 'UL' || p.tagName === 'OL') nest++;
            p = p.parentElement;
          }
          const clone = el.cloneNode(true);
          clone.querySelectorAll('ul, ol').forEach((sub) => sub.remove());
          const ownText = (clone.textContent || '').replace(/\s+/g, ' ').trim();
          if (!ownText) continue;
          const effPx = getEffectiveBlockFontSize(el, ownText);
          const score = effPx >= baseFontSize * 1.15 ? Math.round(effPx) : Math.max(4, 12 - Math.min(3, Math.max(0, nest - 1)) * 2);
          seenElements.add(el);
          rawItems.push({ el, label: ownText.slice(0, 80), score, kind: 'list' });
          continue;
        }

        if (tag === 'P' || tag === 'DIV' || tag === 'BLOCKQUOTE') {
          if (fullText.length > 120) continue;
          const effPx = getEffectiveBlockFontSize(el, fullText);
          const { fontWeight } = getFontMetrics(el);
          const boldChild = el.querySelector(':scope > b, :scope > strong, :scope > span');
          const childBold = boldChild && extractConciseText(boldChild).length >= fullText.length * 0.75 && getFontMetrics(boldChild).fontWeight >= 600;
          if (effPx >= baseFontSize * 1.15) {
            seenElements.add(el);
            rawItems.push({ el, label: fullText, score: Math.round(effPx), kind: 'sized' });
          } else if ((fontWeight >= 600 || childBold) && fullText.length <= 80 && !/[.!?]$/.test(fullText)) {
            seenElements.add(el);
            rawItems.push({ el, label: fullText, score: Math.round(baseFontSize + 1), kind: 'bold' });
          }
          continue;
        }

        if (tag === 'FONT' || tag === 'SPAN') {
          if (fullText.length > 120) continue;
          const { fontSize } = getFontMetrics(el);
          if (fontSize >= baseFontSize * 1.15) {
            const parentLine = el.parentElement;
            const parentText = parentLine && parentLine !== editableBody ? extractConciseText(parentLine) : fullText;
            if (parentText.length <= 120) {
              const target = (parentLine && parentLine !== editableBody && !isSkippable(parentLine) && parentLine.tagName !== 'LI' && parentText.length <= fullText.length * 1.35) ? parentLine : el;
              if (!hasContainedItem(target)) {
                seenElements.add(target);
                rawItems.push({ el: target, label: extractConciseText(target), score: Math.round(fontSize), kind: 'sized' });
              }
            }
          }
        }
      }

      if (!rawItems.length) return [];
      const distinctScores = Array.from(new Set(rawItems.map((i) => i.score))).sort((a, b) => b - a);
      return rawItems.map((item) => ({
        ...item,
        depth: Math.min(2, Math.max(0, distinctScores.indexOf(item.score)))
      }));
    }

    function rebuildDocumentOutline() {
      const outlineWrapper = document.getElementById('outlineHoverWrapper');
      const tickLadder = document.getElementById('outlineTickLadder');
      const outlineCardList = document.getElementById('outlineCardList');
      const editableBody = document.getElementById('editableNoteBody');

      if (!outlineWrapper || !tickLadder || !outlineCardList || !editableBody) return;

      const entries = collectHeuristicOutlineItems(editableBody);
      const count = entries.length;
      const outlineEnabled = !(typeof workspaceSettings !== 'undefined' && workspaceSettings.notionHoverOutline === false);
      const shouldHide = !outlineEnabled;
      outlineWrapper.style.display = shouldHide ? 'none' : 'flex';

      const pageTitleText = document.getElementById('activeNoteTitle')?.innerText?.trim() || 'Untitled Note';
      let sig = `${currentActiveNoteKey}|${outlineEnabled ? '1' : '0'}|${count === 0 ? `empty:${pageTitleText}` : count}`;
      for (let i = 0; i < count; i++) {
        sig += `|${entries[i].depth}:${entries[i].label}`;
      }
      if (sig === lastOutlineSignature) {
        outlineHeadingsCache = entries.map((e) => e.el);
        return;
      }
      lastOutlineSignature = sig;
      outlineHeadingsCache = entries.map((e) => e.el);

      if (count === 0) {
        tickLadder.style.gap = '6px';
        const scrollTopHandler = (e) => {
          e.stopPropagation();
          document.getElementById('editorScrollContainer')?.scrollTo({ top: 0, behavior: 'smooth' });
        };

        const tick = document.createElement('div');
        tick.id = 'outline-tick-0';
        tick.className = 'outline-tick tick-d0 active-tick opacity-60';
        tick.onclick = scrollTopHandler;
        tickLadder.replaceChildren(tick);

        const cardItem = document.createElement('button');
        cardItem.id = 'outline-card-item-0';
        cardItem.type = 'button';
        cardItem.className = 'outline-card-item active-item';
        cardItem.style.paddingLeft = '10px';
        const label = document.createElement('span');
        label.className = 'outline-card-item-label';
        label.textContent = pageTitleText;
        cardItem.appendChild(label);
        cardItem.onclick = scrollTopHandler;

        const hint = document.createElement('div');
        hint.className = 'px-2.5 pt-1 pb-0.5 text-[11px] leading-snug';
        hint.style.color = 'var(--text-muted)';
        hint.textContent = 'Add headings, larger text, or bullet points to navigate.';

        outlineCardList.replaceChildren(cardItem, hint);
        outlineTicksCache = [tick];
        outlineCardItemsCache = [cardItem];
        return;
      }

      const tickFrag = document.createDocumentFragment();
      const cardFrag = document.createDocumentFragment();
      const nextTicks = [];
      const nextCards = [];

      // Tighten vertical gap automatically for long documents so all ticks remain compact
      tickLadder.style.gap = count > 45 ? '3px' : (count > 24 ? '4px' : '6px');

      const indentPadding = ['10px', '22px', '34px'];

      entries.forEach((entry, idx) => {
        const targetEl = entry.el;
        if (!targetEl.id) targetEl.id = `heading-doc-${idx}`;

        const depth = entry.depth;
        const text = entry.label || 'Untitled Section';

        const scrollToHeading = (e) => {
          e.stopPropagation();
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          targetEl.classList.add('pulse-glow');
          setTimeout(() => targetEl.classList.remove('pulse-glow'), 1800);
          updateActiveHeading(idx, true);
        };

        // 1. Right-aligned hierarchical tick line (width encodes relative depth: 16px / 10px / 5px)
        const tick = document.createElement('div');
        tick.id = `outline-tick-${idx}`;
        tick.className = `outline-tick tick-d${depth}`;
        tick.setAttribute('data-index', idx);
        tick.onclick = scrollToHeading;
        tickFrag.appendChild(tick);
        nextTicks.push(tick);

        // 2. Indented item inside the floating hover card (2-line clamp, Notion-blue active text)
        const cardItem = document.createElement('button');
        cardItem.id = `outline-card-item-${idx}`;
        cardItem.type = 'button';
        cardItem.className = 'outline-card-item';
        cardItem.style.paddingLeft = indentPadding[depth];

        const label = document.createElement('span');
        label.className = 'outline-card-item-label';
        label.textContent = text;
        cardItem.appendChild(label);

        cardItem.onclick = scrollToHeading;
        cardFrag.appendChild(cardItem);
        nextCards.push(cardItem);
      });

      tickLadder.replaceChildren(tickFrag);
      outlineCardList.replaceChildren(cardFrag);
      outlineTicksCache = nextTicks;
      outlineCardItemsCache = nextCards;

      const clampedIndex = Math.min(Math.max(0, activeHeadingIndex), count - 1);
      updateActiveHeading(clampedIndex, true);
    }

    // Scroll-Spy: tracks which heading is currently active in the viewport cleanly at 60fps
    function setupScrollSpy() {
      const scrollContainer = document.getElementById('editorScrollContainer');
      const editableBody = document.getElementById('editableNoteBody');
      if (!scrollContainer || !editableBody || outlineScrollSpyBound) return;
      outlineScrollSpyBound = true;

      scrollContainer.addEventListener('scroll', () => {
        if (scrollSpyRaf) return;
        scrollSpyRaf = requestAnimationFrame(() => {
          scrollSpyRaf = 0;
          const headings = outlineHeadingsCache.length
            ? outlineHeadingsCache
            : Array.from(editableBody.querySelectorAll('h1, h2, h3, h4'));
          if (headings.length === 0) return;

          if (scrollContainer.scrollTop + scrollContainer.clientHeight >= scrollContainer.scrollHeight - 6) {
            updateActiveHeading(headings.length - 1);
            return;
          }

          const containerTop = scrollContainer.getBoundingClientRect().top;
          let currentIndex = 0;
          for (let idx = 0; idx < headings.length; idx++) {
            const rect = headings[idx].getBoundingClientRect();
            if (rect.top - containerTop <= 120) {
              currentIndex = idx;
            }
          }
          updateActiveHeading(currentIndex);
        });
      }, { passive: true });
    }

    function updateActiveHeading(index, forceUpdate = false) {
      if (!forceUpdate && index === activeHeadingIndex) return;
      activeHeadingIndex = index;

      for (let idx = 0; idx < outlineTicksCache.length; idx++) {
        outlineTicksCache[idx].classList.toggle('active-tick', idx === index);
      }

      let activeItem = null;
      for (let idx = 0; idx < outlineCardItemsCache.length; idx++) {
        const isActive = idx === index;
        const item = outlineCardItemsCache[idx];
        item.classList.toggle('active-item', isActive);
        if (isActive) activeItem = item;
      }

      if (activeItem) {
        const wrapper = document.getElementById('outlineHoverWrapper');
        const card = document.getElementById('outlineCard');
        const cardOpen = isCardForceOpen || (card && card.style.opacity === '1') || Boolean(wrapper?.matches(':hover, :focus-within'));
        if (cardOpen) {
          activeItem.scrollIntoView({ block: 'nearest' });
        }
      }
    }

    // Mouse & Touch Handlers for Outline Card (Lines disappear, Card appears - Never both at once)
    function handleOutlineMouseEnter() {
      const card = document.getElementById('outlineCard');
      const ladder = document.getElementById('outlineTickLadder');
      if (card) {
        card.style.opacity = '1';
        card.style.transform = 'translateY(-50%) translateX(0)';
        card.style.pointerEvents = 'auto';
      }
      if (ladder) {
        ladder.style.opacity = '0';
        ladder.style.visibility = 'hidden';
        ladder.style.pointerEvents = 'none';
      }
      const activeItem = document.querySelector('#outlineCardList .active-item');
      if (activeItem) {
        activeItem.scrollIntoView({ block: 'nearest' });
      }
    }

    function handleOutlineMouseLeave() {
      if (isCardForceOpen) return;
      const card = document.getElementById('outlineCard');
      const ladder = document.getElementById('outlineTickLadder');
      if (card) {
        card.style.opacity = '0';
        card.style.transform = 'translateY(-50%) translateX(8px)';
        card.style.pointerEvents = 'none';
      }
      if (ladder) {
        ladder.style.opacity = '1';
        ladder.style.visibility = 'visible';
        ladder.style.pointerEvents = 'auto';
      }
    }

    function toggleOutlineCardTouch(e) {
      e.stopPropagation();
      isCardForceOpen = !isCardForceOpen;
      const card = document.getElementById('outlineCard');
      const ladder = document.getElementById('outlineTickLadder');
      if (card) {
        if (isCardForceOpen) {
          card.style.opacity = '1';
          card.style.transform = 'translateY(-50%) translateX(0)';
          card.style.pointerEvents = 'auto';
          if (ladder) {
            ladder.style.opacity = '0';
            ladder.style.visibility = 'hidden';
            ladder.style.pointerEvents = 'none';
          }
        } else {
          card.style.opacity = '0';
          card.style.transform = 'translateY(-50%) translateX(8px)';
          card.style.pointerEvents = 'none';
          if (ladder) {
            ladder.style.opacity = '1';
            ladder.style.visibility = 'visible';
            ladder.style.pointerEvents = 'auto';
          }
        }
      }
    }

    // Keyboard Accessibility
    document.addEventListener('keydown', (e) => {
      const wrapper = document.getElementById('outlineHoverWrapper');
      if (e.key === 'Escape') {
        isCardForceOpen = false;
        handleOutlineMouseLeave();
      }
      if (document.activeElement === wrapper && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        toggleOutlineCardTouch(e);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        toggleSidebar();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        syncNow();
      }
    });

    document.addEventListener('click', (e) => {
      const wrapper = document.getElementById('outlineHoverWrapper');
      if (wrapper && !wrapper.contains(e.target)) {
        isCardForceOpen = false;
        handleOutlineMouseLeave();
      }
    });

    // Cloud Sync State: ONLY 2 states (Green Tick for Synced, No Tick for Unsaved)
    let isDocumentSynced = true;

    function setSyncStatus(synced) {
      isDocumentSynced = synced;
      const cloudSvg = document.getElementById('syncCloudIcon');
      const checkPoly = document.getElementById('syncCheckPolyline');
      const indicator = document.getElementById('canvasSyncIndicator');

      if (!cloudSvg || !checkPoly || !indicator) return;

      // Strictly ensure: NO yellow color, NO rotation/spinning
      cloudSvg.classList.remove('animate-spin');
      cloudSvg.style.color = '';

      if (synced) {
        // State 1: Synced -> Green tick visible inside cloud
        checkPoly.style.display = '';
        checkPoly.style.opacity = '1';
        indicator.title = 'Document Synced to Cloud';
        indicator.setAttribute('aria-label', 'Document Synced to Cloud');
      } else {
        // State 2: Unsaved -> No tick inside cloud (clean cloud outline only)
        checkPoly.style.display = 'none';
        checkPoly.style.opacity = '0';
        indicator.title = 'Unsaved Changes (Saving to cloud...)';
        indicator.setAttribute('aria-label', 'Unsaved Changes');
      }
    }

    async function syncNow() {
      clearTimeout(saveTimeout);
      if (currentActiveNoteKey) {
        window.CloudBookRibbonTabs?.recordVersion?.(currentActiveNoteKey);
      }
      if (window.CloudBookSync?.syncAllNow) {
        const ok = await window.CloudBookSync.syncAllNow();
        setSyncStatus(true);
        if (window.CloudBookSync.isAuthenticated?.()) {
          showToast(ok ? 'All notes, ink & settings synced to Supabase cloud' : 'Saved locally (Supabase schema check needed)');
        } else {
          showToast('Saved locally — Sign in via profile icon to sync across devices');
        }
      } else {
        saveLocalWorkspace();
        setSyncStatus(true);
        showToast('Workspace saved locally');
      }
    }

    // Word-by-word Undo/Redo Snapshot Manager & Empty Placeholder Sync
    const editorHistoryByNote = Object.create(null);
    let isApplyingHistoryState = false;
    let historyIdleTimer = null;

    function getNoteSnapshotState() {
      const bodyEl = document.getElementById('editableNoteBody');
      const titleEl = document.getElementById('activeNoteTitle');
      const rawBody = bodyEl
        ? (window.CloudBookViewTab?.getCleanNoteHtml ? window.CloudBookViewTab.getCleanNoteHtml(bodyEl) : bodyEl.innerHTML)
        : '';
      return {
        title: titleEl ? titleEl.innerText : '',
        bodyHtml: rawBody
      };
    }

    function normalizeNoteTitleForSidebar(rawTitle) {
      const t = String(rawTitle ?? '').replace(/\u200B/g, '').trim();
      if (!t || /^Untitled Note(?:\s+\d+)?$/i.test(t)) return 'Untitled Note';
      return t;
    }
    window.normalizeNoteTitleForSidebar = normalizeNoteTitleForSidebar;

    function isUntitledHeading(rawTitle) {
      const t = String(rawTitle ?? '').replace(/\u200B/g, '').trim();
      return !t || /^Untitled Note(?:\s+\d+)?$/i.test(t);
    }

    function syncEditorEmptyPlaceholder() {
      const titleEl = document.getElementById('activeNoteTitle');
      if (titleEl) {
        const titleText = (titleEl.textContent || '').replace(/\u200B/g, '').trim();
        titleEl.classList.toggle('is-title-empty', !titleText);
      }
      const bodyEl = document.getElementById('editableNoteBody');
      if (!bodyEl) return;
      const text = (bodyEl.textContent || '').replace(/\u200B/g, '').trim();
      const hasStructured = Boolean(bodyEl.querySelector('img,table,hr,input,video,audio,iframe,svg,details,blockquote,ul,ol,div.code-block-container'));
      bodyEl.classList.toggle('is-note-empty', !text && !hasStructured);
    }
    window.syncEditorEmptyPlaceholder = syncEditorEmptyPlaceholder;

    function seedEditorHistory(noteKey) {
      if (!noteKey) return;
      const snap = getNoteSnapshotState();
      editorHistoryByNote[noteKey] = {
        past: [],
        future: [],
        kindUndo: [],
        kindRedo: [],
        lastCommitted: snap,
        pendingBeforeWord: snap,
        pendingMode: null
      };
      syncUndoRedoButtonsUi();
    }

    function ensureNoteHistory(noteKey) {
      if (!noteKey) return null;
      if (!editorHistoryByNote[noteKey]) seedEditorHistory(noteKey);
      return editorHistoryByNote[noteKey];
    }

    function syncUndoRedoButtonsUi() {
      const key = typeof currentActiveNoteKey !== 'undefined' ? currentActiveNoteKey : '';
      const h = key ? editorHistoryByNote[key] : null;
      const cur = getNoteSnapshotState();
      const textCanUndo = Boolean(h && (h.past.length > 0 || cur.bodyHtml !== h.pendingBeforeWord.bodyHtml || cur.title !== h.pendingBeforeWord.title));
      const textCanRedo = Boolean(h && h.future.length > 0);
      const inkCanUndo = Boolean(window.CloudBookDrawTab?.canUndoInk?.());
      const inkCanRedo = Boolean(window.CloudBookDrawTab?.canRedoInk?.());
      const canUndo = textCanUndo || inkCanUndo;
      const canRedo = textCanRedo || inkCanRedo;
      const uBtn = document.getElementById('editorUndoBtn');
      const rBtn = document.getElementById('editorRedoBtn');
      if (uBtn) uBtn.style.opacity = canUndo ? '1' : '0.45';
      if (rBtn) rBtn.style.opacity = canRedo ? '1' : '0.45';
    }
    window.syncUndoRedoButtonsUi = syncUndoRedoButtonsUi;

    function recordUnifiedInkHistory(noteKey = currentActiveNoteKey) {
      const h = ensureNoteHistory(noteKey);
      if (!h) return;
      commitPendingWordCheckpoint(noteKey);
      h.kindUndo.push('ink');
      if (h.kindUndo.length > 150) h.kindUndo.shift();
      h.kindRedo = [];
      syncUndoRedoButtonsUi();
    }
    window.recordUnifiedInkHistory = recordUnifiedInkHistory;

    function canEditorWordUndo() {
      const key = typeof currentActiveNoteKey !== 'undefined' ? currentActiveNoteKey : '';
      const h = key ? editorHistoryByNote[key] : null;
      if (!h) return Boolean(window.CloudBookDrawTab?.canUndoInk?.());
      if (h.past.length > 0 || Boolean(window.CloudBookDrawTab?.canUndoInk?.())) return true;
      const cur = getNoteSnapshotState();
      return cur.bodyHtml !== h.pendingBeforeWord.bodyHtml || cur.title !== h.pendingBeforeWord.title;
    }
    window.canEditorWordUndo = canEditorWordUndo;

    function commitPendingWordCheckpoint(noteKey = currentActiveNoteKey) {
      const h = ensureNoteHistory(noteKey);
      if (!h) return;
      clearTimeout(historyIdleTimer);
      const cur = getNoteSnapshotState();
      const base = h.pendingBeforeWord || h.lastCommitted;
      if (cur.bodyHtml !== base.bodyHtml || cur.title !== base.title) {
        h.past.push(base);
        if (h.past.length > 100) h.past.shift();
        h.kindUndo.push('text');
        if (h.kindUndo.length > 150) h.kindUndo.shift();
        h.future = [];
        h.kindRedo = [];
        h.lastCommitted = cur;
        h.pendingBeforeWord = cur;
        h.pendingMode = null;
      }
      syncUndoRedoButtonsUi();
    }

    function recordWordHistoryMutation(opts = {}) {
      if (isApplyingHistoryState || !currentActiveNoteKey) return;
      const h = ensureNoteHistory(currentActiveNoteKey);
      if (!h) return;
      const cur = getNoteSnapshotState();
      if (cur.bodyHtml === h.pendingBeforeWord.bodyHtml && cur.title === h.pendingBeforeWord.title) return;

      if (opts.commitNow) {
        commitPendingWordCheckpoint(currentActiveNoteKey);
        return;
      }
      clearTimeout(historyIdleTimer);
      historyIdleTimer = setTimeout(() => {
        commitPendingWordCheckpoint(currentActiveNoteKey);
      }, 650);
      syncUndoRedoButtonsUi();
    }

    function applyHistorySnapshot(snapshot) {
      if (!snapshot) return;
      isApplyingHistoryState = true;
      try {
        const titleEl = document.getElementById('activeNoteTitle');
        const bodyEl = document.getElementById('editableNoteBody');
        if (titleEl) titleEl.innerText = snapshot.title || '';
        if (bodyEl) {
          bodyEl.innerHTML = sanitizeNoteHtml(snapshot.bodyHtml || '', {
            strict: Boolean(NOTES_DATA[currentActiveNoteKey]?.isStrictSharedPreview)
          });
          if (!isViewOnlyMode) {
            bodyEl.focus();
            try {
              const range = document.createRange();
              range.selectNodeContents(bodyEl);
              range.collapse(false);
              const sel = window.getSelection();
              sel?.removeAllRanges();
              sel?.addRange(range);
            } catch (e) {}
          }
        }
        syncEditorEmptyPlaceholder();
        handleContentEdit({ skipHistory: true });
        syncUndoRedoButtonsUi();
      } finally {
        isApplyingHistoryState = false;
      }
    }

    // Content Edit Auto-save with clean 2-state Cloud Sync feedback & dynamic sidebar note icon update
    function handleProtectedKeydown(e) {
      if (isViewOnlyMode) {
        if (e.ctrlKey || e.metaKey) {
          if (e.key === 'c' || e.key === 'C' || e.key === 'a' || e.key === 'A') return;
        }
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key)) {
          return;
        }
        e.preventDefault();
        showToast('View-only mode: click toggle switch next to Share to edit');
        return;
      }

      if ((e.ctrlKey || e.metaKey) && !e.altKey) {
        const k = (e.key || '').toLowerCase();
        if (k === 'z' && !e.shiftKey) {
          e.preventDefault();
          editorUndo();
          return;
        }
        if (k === 'y' || (k === 'z' && e.shiftKey)) {
          e.preventDefault();
          editorRedo();
          return;
        }
      }

      const h = ensureNoteHistory(currentActiveNoteKey);
      if (!h) return;

      const isDelimiter = e.key === ' ' || e.key === 'Enter' || e.key === 'Tab' || /^[.,;:!?()[\]{}/\\]$/.test(e.key);
      const isDeleteKey = e.key === 'Backspace' || e.key === 'Delete';
      const isCharKey = e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

      if (isDeleteKey) {
        if (h.pendingMode === 'word') commitPendingWordCheckpoint(currentActiveNoteKey);
        h.pendingMode = 'delete';
      } else if (isDelimiter) {
        h.pendingMode = 'delimiter';
      } else if (isCharKey) {
        if (h.pendingMode === 'delete' || h.pendingMode === 'delimiter') {
          commitPendingWordCheckpoint(currentActiveNoteKey);
        }
        h.pendingMode = 'word';
        // Hide placeholder immediately on first typed character
        if (document.activeElement?.id === 'activeNoteTitle') {
          document.getElementById('activeNoteTitle')?.classList.remove('is-title-empty');
        } else {
          document.getElementById('editableNoteBody')?.classList.remove('is-note-empty');
        }
      }
    }

    function syncActiveNoteEmptyIcon() {
      if (!currentActiveNoteKey || !NOTES_DATA[currentActiveNoteKey]) return;
      const itemEl = document.querySelector(`.note-tree-item[data-note-key="${currentActiveNoteKey}"]`)
        || document.getElementById(currentActiveNoteKey === 'avl-trees' ? 'note-item-avl' : `note-item-${currentActiveNoteKey}`);
      const svg = itemEl?.querySelector('.note-file-icon') || itemEl?.querySelector('svg');
      if (!svg) return;
      const nextState = isContentEmpty(NOTES_DATA[currentActiveNoteKey].content) ? 'empty' : 'lined';
      if (svg.dataset.iconState !== nextState) {
        svg.dataset.iconState = nextState;
        svg.innerHTML = nextState === 'empty' ? EMPTY_FILE_SVG_INNER : LINED_FILE_SVG_INNER;
      }
    }

    function flushPendingNoteSave() {
      if (!hasPendingNoteSave || !currentActiveNoteKey) return;
      hasPendingNoteSave = false;
      clearTimeout(saveTimeout);
      saveLocalWorkspace();
      updateLocalStorageMeter();
      window.CloudBookSync?.persistNote?.(currentActiveNoteKey);
    }

    function handleContentEdit(opts = {}) {
      syncEditorEmptyPlaceholder();
      if (!opts.skipHistory) {
        const h = ensureNoteHistory(currentActiveNoteKey);
        const commitNow = Boolean(h && h.pendingMode === 'delimiter');
        recordWordHistoryMutation({ commitNow });
        if (commitNow && h) h.pendingMode = null;
      }

      // 1. Immediately switch to Unsaved state (empty cloud, no tick, no yellow, no spin)
      setSyncStatus(false);
      hasPendingNoteSave = true;

      // 2. Synchronize active note content in memory and update active sidebar state cleanly in O(1)
      if (currentActiveNoteKey && NOTES_DATA[currentActiveNoteKey]) {
        const bodyEl = document.getElementById('editableNoteBody');
        if (bodyEl) {
          NOTES_DATA[currentActiveNoteKey].content = window.CloudBookViewTab?.getCleanNoteHtml
            ? window.CloudBookViewTab.getCleanNoteHtml(bodyEl)
            : bodyEl.innerHTML;
        }
        const titleEl = document.getElementById('activeNoteTitle');
        if (titleEl) {
          const rawTitle = titleEl.innerText.replace(/\u200B/g, '').trim();
          const sidebarTitle = normalizeNoteTitleForSidebar(rawTitle);
          if (NOTES_DATA[currentActiveNoteKey].title !== sidebarTitle) {
            NOTES_DATA[currentActiveNoteKey].title = sidebarTitle;
            const bNote = document.getElementById('breadcrumbNote');
            if (bNote) bNote.innerText = `${sidebarTitle}.note`;
            const itemEl = document.querySelector(`.note-tree-item[data-note-key="${CSS.escape ? CSS.escape(currentActiveNoteKey) : currentActiveNoteKey}"]`)
              || document.getElementById(currentActiveNoteKey === 'avl-trees' ? 'note-item-avl' : `note-item-${currentActiveNoteKey}`);
            const sideTitle = itemEl?.querySelector('.note-title-span');
            if (sideTitle && sideTitle.innerText.trim() !== sidebarTitle) {
              sideTitle.innerText = sidebarTitle;
            }
          }
        }
        syncActiveNoteEmptyIcon();
      }

      rebuildDocumentOutline();

      // 3. Debounce persistence, outline storage meter, and Supabase cloud sync (flushed immediately on pagehide)
      clearTimeout(saveTimeout);
      saveTimeout = setTimeout(async () => {
        hasPendingNoteSave = false;
        if (currentActiveNoteKey) {
          window.CloudBookRibbonTabs?.recordVersion?.(currentActiveNoteKey);
        }
        saveLocalWorkspace();
        updateLocalStorageMeter();
        if (currentActiveNoteKey && window.CloudBookSync) {
          const ok = await window.CloudBookSync.persistNote(currentActiveNoteKey);
          setSyncStatus(ok);
        } else {
          setSyncStatus(true);
        }
      }, 750);
    }

    // Menu Bar & Ribbon Action Handlers (File, Edit, View, Insert, Runtime, Tools, Help)
    function handleMenuAction(action) {
      document.querySelectorAll('.onenote-tab').forEach(tab => {
        tab.style.color = 'var(--text-secondary)';
        tab.classList.remove('font-semibold');
        const ind = tab.querySelector('span:nth-child(2)');
        if (ind) ind.remove();
      });

      const activeTab = document.getElementById(`tab-${action.toLowerCase()}`);
      if (activeTab) {
        activeTab.style.color = 'var(--text-main)';
        activeTab.classList.add('font-semibold');
        const indicator = document.createElement('span');
        indicator.id = 'tab-active-indicator';
        indicator.className = 'absolute bottom-0 left-1 right-1 h-[2px] rounded-full';
        indicator.style.backgroundColor = 'var(--google-blue)';
        activeTab.appendChild(indicator);
      }

      const act = action.toLowerCase();
      if (act === 'view') {
        toggleDeviceFullscreen();
      } else {
        notifyUnderDevelopment(`${action} menu actions`);
      }
    }

    // Handlers for Sidebar Actions (File, Edit, Tools)
    function handleSidebarAction(action) {
      if (action === 'File' || action === 'Edit' || action === 'Tools') {
        notifyUnderDevelopment(action);
      }
    }

    // OneNote Ribbon & Tab Controllers (File, Home, Insert, Draw, View, Help)
    const DISABLED_RIBBON_TABS = new Set(['home', 'insert', 'view']);

    function switchOneNoteTab(tabName) {
      const tab = String(tabName || 'draw').toLowerCase();
      if (DISABLED_RIBBON_TABS.has(tab)) return;
      document.querySelectorAll('.onenote-tab').forEach(btn => {
        btn.style.color = 'var(--text-secondary)';
        btn.classList.remove('font-semibold', 'relative');
        const ind = btn.querySelector('span[id$="-indicator"]');
        if (ind) ind.remove();
      });

      const activeTab = document.getElementById(`tab-${tab}`);
      if (activeTab) {
        activeTab.style.color = 'var(--text-main)';
        activeTab.classList.add('font-semibold', 'relative');
        const indicator = document.createElement('span');
        indicator.id = `tab-${tab}-indicator`;
        indicator.className = 'absolute bottom-0 left-1 right-1 h-[2px] rounded-full';
        indicator.style.backgroundColor = '#a855f7';
        activeTab.appendChild(indicator);
      }

      if (tab === 'file') {
        window.CloudBookRibbon?.exportCurrentNote?.();
      } else {
        window.CloudBookRibbon?.renderTab?.(tab);
      }
    }

    function handleMenuAction(tabName) {
      switchOneNoteTab(tabName);
    }

    function handleTellMeAction(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
      }
    }

    function focusSearchOrTellMe() {
      const tellMe = document.getElementById('tellMeInput');
      if (tellMe) {
        tellMe.focus();
      }
    }

    function changeNoteFont(fontFamily) {
      document.execCommand('fontName', false, fontFamily);
      handleContentEdit();
    }

    function changeNoteFontSize(size) {
      document.execCommand('fontSize', false, '5');
      const fontElements = document.getElementsByTagName('font');
      for (let i = 0; i < fontElements.length; i++) {
        if (fontElements[i].size === '5') {
          fontElements[i].removeAttribute('size');
          fontElements[i].style.fontSize = `${size}px`;
        }
      }
      handleContentEdit();
    }

    function toggleHighlight() {
      document.execCommand('hiliteColor', false, '#fecaca');
      handleContentEdit();
    }

    function toggleFontColor() {
      document.execCommand('foreColor', false, '#ffffff');
      handleContentEdit();
    }

    function cycleAlignment() {
      alignmentState = (alignmentState + 1) % 3;
      if (alignmentState === 0) document.execCommand('justifyLeft');
      else if (alignmentState === 1) document.execCommand('justifyCenter');
      else document.execCommand('justifyRight');
      handleContentEdit();
    }
    let alignmentState = 0;

