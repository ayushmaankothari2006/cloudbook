/**
 * CloudBook Notion-Style Page Actions (#settingsBtn), Workspace/Account Switcher (#userProfileAvatar),
 * and Ribbon Favorite Star Toggle (#ribbonFavoriteBtn).
 */
(function (global) {
  'use strict';

  const STORAGE_NOTIFY_PREFIX = 'cloudbook_page_notify_';
  const STORAGE_WORKSPACES = 'cloudbook_workspaces_v1';
  const STORAGE_ACTIVE_WS = 'cloudbook_active_workspace_v1';
  const STORAGE_SHARED_MAP = 'cloudbook_shared_items_v2';

  const SHARED_PEOPLE_SVG = `<svg class="shared-icon w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9.2" cy="9.2" r="3.6"/><path d="M5.4 14.3 C3.7 14.3 2.6 15.6 2.6 17.5 L2.6 18.8 C2.6 20.0 3.5 20.8 4.7 20.8 L13.7 20.8 C14.9 20.8 15.8 20.0 15.8 18.8 L15.8 17.5 C15.8 15.6 14.7 14.3 13.0 14.3 L10.9 14.3 L9.2 16.0 L7.5 14.3 Z"/><circle cx="16.4" cy="6.7" r="3.1"/><path d="M13.8 11.4 L14.7 11.4 L16.4 13.0 L18.1 11.4 L19.4 11.4 C20.8 11.4 21.6 12.6 21.6 14.3 L21.6 15.8 C21.6 16.9 20.8 17.6 19.6 17.6 L17.0 17.6 C17.0 15.2 15.8 13.5 13.4 13.1 C13.5 12.3 13.6 11.8 13.8 11.4 Z"/></svg>`;

  let openMenuKind = null; // 'settings' | 'account' | null
  let openSubmenuKind = null; // 'duplicate' | 'move' | 'notify' | 'more' | null
  let searchFilter = '';
  let showNewWsForm = false;

  const getNotes = () => (typeof NOTES_DATA !== 'undefined' ? NOTES_DATA : {});
  const getFolders = () => (typeof FOLDERS_DATA !== 'undefined' ? FOLDERS_DATA : {});
  const getActiveKey = () => (typeof currentActiveNoteKey !== 'undefined' && currentActiveNoteKey ? currentActiveNoteKey : 'avl-trees');
  const getNote = (key = getActiveKey()) => getNotes()[key] || null;
  const isLocked = () => (typeof isViewOnlyMode !== 'undefined' ? Boolean(isViewOnlyMode) : true);
  const toast = (msg) => global.showToast?.(msg);
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  function getOwnerInfo() {
    const profile = global.CloudBookSync?.getProfile?.();
    const accName = profile?.full_name || document.getElementById('accountModalName')?.textContent?.trim();
    const accUsername = profile?.username || document.getElementById('accountModalUsername')?.textContent?.replace(/^@/, '')?.trim() || '';
    const accEmail = profile?.email || document.getElementById('accountModalEmail')?.textContent?.trim();
    const avatarEl = document.getElementById('userProfileAvatar');
    const title = avatarEl?.getAttribute('title') || '';
    const isSignedIn = Boolean(global.CloudBookSync?.isAuthenticated?.() || (title.startsWith('Supabase Account:') && Boolean(accEmail)));
    const name = isSignedIn ? (accName || accUsername || accEmail?.split('@')[0] || 'CloudBook User') : 'CloudBook Owner';
    const email = isSignedIn ? (accEmail || '') : 'Sign in to sync workspace';
    const initial = (avatarEl?.textContent?.trim() || name[0] || 'A').toUpperCase();
    return { name, username: accUsername, email, initial, isSignedIn };
  }

  function loadNotifySetting(key = getActiveKey()) {
    try { return localStorage.getItem(STORAGE_NOTIFY_PREFIX + key) || 'Comments'; } catch (e) { return 'Comments'; }
  }

  function saveNotifySetting(val, key = getActiveKey()) {
    try { localStorage.setItem(STORAGE_NOTIFY_PREFIX + key, val); } catch (e) {}
  }

  function loadWorkspaces() {
    const owner = getOwnerInfo();
    const defaultName = owner.isSignedIn ? `${owner.name}’s Space` : 'CloudBook Space';
    try {
      const raw = localStorage.getItem(STORAGE_WORKSPACES);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (e) {}
    return [{ id: 'ws-default', name: defaultName, plan: 'Free Plan', members: 1 }];
  }

  function saveWorkspaces(list) {
    try { localStorage.setItem(STORAGE_WORKSPACES, JSON.stringify(list)); } catch (e) {}
  }

  function getActiveWorkspaceId() {
    try { return localStorage.getItem(STORAGE_ACTIVE_WS) || 'ws-default'; } catch (e) { return 'ws-default'; }
  }

  function setActiveWorkspaceId(id) {
    try { localStorage.setItem(STORAGE_ACTIVE_WS, id); } catch (e) {}
  }

  function getMemberCountForDisplay(baseMembers = 1) {
    try {
      const raw = localStorage.getItem('cloudbook_share_state_v1_' + getActiveKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.invites)) return baseMembers + parsed.invites.length;
      }
    } catch (e) {}
    return baseMembers;
  }

  function injectStyles() {
    if (document.getElementById('cbNotionMenuStyles')) return;
    const style = document.createElement('style');
    style.id = 'cbNotionMenuStyles';
    style.textContent = `
      .cb-nm-pop {
        position: fixed;
        z-index: 62;
        border-radius: 10px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface);
        color: var(--text-main);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.42), 0 0 0 1px rgba(128, 128, 128, 0.08);
        font-size: 12.5px;
        user-select: none;
      }
      .cb-nm-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 6px 10px;
        border-radius: 6px;
        text-align: left;
        cursor: pointer;
        color: var(--text-main);
        transition: background-color 0.1s ease;
      }
      .cb-nm-item:hover, .cb-nm-item.is-open {
        background-color: rgba(128, 128, 128, 0.14);
      }
      .cb-nm-item-left {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
        flex: 1;
      }
      .cb-nm-item-left span {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .cb-nm-div {
        height: 1px;
        margin: 5px 0;
        background-color: var(--border-subtle);
      }
      .cb-nm-kbd {
        font-size: 11px;
        color: var(--text-muted);
        flex-shrink: 0;
      }
      .cb-nm-switch {
        width: 32px;
        height: 18px;
        border-radius: 9999px;
        padding: 2px;
        background-color: rgba(128, 128, 128, 0.35);
        display: inline-flex;
        align-items: center;
        transition: background-color 0.15s ease;
        flex-shrink: 0;
      }
      .cb-nm-switch.is-on {
        background-color: #2383e2;
      }
      .cb-nm-knob {
        width: 14px;
        height: 14px;
        border-radius: 9999px;
        background-color: #ffffff;
        box-shadow: 0 1px 2px rgba(0,0,0,0.3);
        transition: transform 0.15s ease;
      }
      .cb-nm-switch.is-on .cb-nm-knob {
        transform: translateX(14px);
      }
      .cb-nm-sub {
        position: fixed;
        z-index: 66;
        width: 224px;
        border-radius: 10px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface);
        color: var(--text-main);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
        padding: 5px;
        font-size: 12.5px;
      }
    `;
    document.head.appendChild(style);
  }

  function loadSharedMap() {
    try {
      const raw = localStorage.getItem(STORAGE_SHARED_MAP);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return {};
  }

  function saveSharedMap(map) {
    try { localStorage.setItem(STORAGE_SHARED_MAP, JSON.stringify(map)); } catch (e) {}
  }

  function isScopeSharedValue(scopeVal) {
    if (!scopeVal) return false;
    return String(scopeVal).trim().toLowerCase() !== 'restricted';
  }

  function isTargetExplicitlyShared(kind, key) {
    if (!kind || !key) return false;
    const candidates = kind === 'note' ? [key] : [`${kind}:${key}`];
    if (kind === 'notebook') {
      const wsList = global.CloudBookSync?.getWorkspaces?.() || loadWorkspaces();
      const ws = wsList.find((w) => w.client_key === key || w.id === key || w.name === key);
      if (ws?.id) candidates.push(`notebook:${ws.id}`);
      if (ws?.client_key) candidates.push(`notebook:${ws.client_key}`);
      if (ws?.name) candidates.push(`notebook:${ws.name}`);
    }
    for (const suffix of candidates) {
      try {
        const raw = localStorage.getItem('cloudbook_share_state_v1_' + suffix);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            parsed?.published ||
            isScopeSharedValue(parsed?.generalScope) ||
            (Array.isArray(parsed?.invites) && parsed.invites.length > 0)
          ) {
            return true;
          }
          // Explicitly saved local state overrides legacy map
          return false;
        }
      } catch (e) {}
    }
    const map = loadSharedMap();
    return candidates.some((c) => Boolean(map[kind === 'note' ? `note:${c}` : c]));
  }

  function isNoteActuallyShared(key) {
    return isTargetExplicitlyShared('note', key);
  }

  function isItemShared(kind, key) {
    if (!key) return false;
    if (kind === 'note') {
      return isNoteActuallyShared(key);
    }
    if (kind === 'folder') {
      if (isTargetExplicitlyShared('folder', key)) return true;
      const container = document.getElementById(`${key}-children`);
      if (container) {
        const childNotes = container.querySelectorAll('.note-tree-item');
        for (const item of childNotes) {
          const nk = item.getAttribute('data-note-key') || (item.id === 'note-item-avl' ? 'avl-trees' : item.id.replace(/^note-item-/, ''));
          if (nk && isNoteActuallyShared(nk)) return true;
        }
      }
      return false;
    }
    if (kind === 'notebook') {
      if (isTargetExplicitlyShared('notebook', key)) return true;
      const wsList = global.CloudBookSync?.getWorkspaces?.() || loadWorkspaces();
      const ws = wsList.find((w) => w.client_key === key || w.id === key || w.name === key);
      if (ws && Number(ws.members) > 1) return true;
      const targetWsKey = ws?.client_key || ws?.id || key;
      const activeName = document.getElementById('currentNotebookName')?.innerText?.trim();
      const activeKey = global.CloudBookSync?.getActiveWorkspaceKey?.();
      if ((activeName && key === activeName) || (activeKey && targetWsKey === activeKey)) {
        const treeNotes = document.querySelectorAll('#sidebarTreeScrollContainer .note-tree-item');
        for (const item of treeNotes) {
          const nk = item.getAttribute('data-note-key') || (item.id === 'note-item-avl' ? 'avl-trees' : item.id.replace(/^note-item-/, ''));
          if (nk && isNoteActuallyShared(nk)) return true;
        }
      }
      // Also check notes stored for inactive notebooks in CloudBookSync or guest multi-workspace cache
      let allNotes = global.CloudBookSync?.getAllNotesCache?.() || [];
      if (!allNotes.length) {
        try {
          const guest = JSON.parse(localStorage.getItem('cloudbook_guest_multiws_v1') || 'null');
          if (Array.isArray(guest?.notes)) allNotes = guest.notes;
        } catch (e) {}
      }
      for (const n of allNotes) {
        if (!n) continue;
        if ((n.workspace_key || 'ws-default') === targetWsKey) {
          const sc = n.share_config;
          const cacheShared = Boolean(
            n.is_shared ||
            sc?.published ||
            isScopeSharedValue(sc?.generalScope) ||
            (Array.isArray(sc?.invites) && sc.invites.length > 0)
          );
          if (cacheShared || (n.client_key && isNoteActuallyShared(n.client_key))) return true;
        }
      }
      return false;
    }
    const map = loadSharedMap();
    return Boolean(map[`${kind}:${key}`]);
  }

  function syncShareHeaderButton() {
    const btn = document.getElementById('shareNoteBtn');
    if (!btn) return;
    const shared = isItemShared('note', getActiveKey());
    btn.title = shared ? 'Shared note (click to manage sharing)' : 'Private note (click to share)';
    btn.setAttribute('data-shared', shared ? 'true' : 'false');
  }

  function setItemShared(kind, key, val, opts = {}) {
    const map = loadSharedMap();
    map[`${kind}:${key}`] = Boolean(val);
    saveSharedMap(map);

    if (!opts.skipShareWrite) {
      try {
        const storageKey = 'cloudbook_share_state_v1_' + (kind === 'note' ? key : `${kind}:${key}`);
        let st = null;
        const raw = localStorage.getItem(storageKey);
        if (raw) st = JSON.parse(raw);
        if (!st || typeof st !== 'object') {
          st = {
            ownerRole: 'Full access',
            generalScope: val ? 'Anyone with link' : 'Restricted',
            generalRole: 'View only',
            invites: []
          };
        } else {
          if (val) {
            if (!isScopeSharedValue(st.generalScope) && !(Array.isArray(st.invites) && st.invites.length > 0)) {
              st.generalScope = 'Anyone with link';
            }
          } else {
            st.generalScope = 'Restricted';
            st.invites = [];
          }
        }
        localStorage.setItem(storageKey, JSON.stringify(st));
        if (!document.getElementById('shareModal')?.classList.contains('hidden')) {
          global.renderSharePopover?.();
        }
      } catch (e) {}
    }

    syncAllSharedBadges();
    syncShareHeaderButton();

    if (!opts.skipBackendSave && global.CloudBookSync) {
      if (kind === 'note') global.CloudBookSync.persistNote?.(key);
      else if (kind === 'folder') global.CloudBookSync.persistFolder?.(key);
      else if (kind === 'notebook') global.CloudBookSync.persistWorkspaceShare?.(key, Boolean(val));
    }
  }

  function toggleSharedItem(kind, key, ev) {
    if (ev) ev.stopPropagation();
    const next = !isItemShared(kind, key);
    setItemShared(kind, key, next);
    refreshIfOpen();
    toast(next ? `Marked ${kind} as shared` : `Marked ${kind} as private`);
  }

  function syncNotebookBadges() {
    const name = document.getElementById('currentNotebookName')?.innerText?.trim() || 'My Notebook';
    const sharedSlot = document.getElementById('notebookSharedSlot');
    const isShared = isItemShared('notebook', name);

    if (sharedSlot) {
      if (isShared) {
        if (!sharedSlot.querySelector('.shared-icon')) sharedSlot.innerHTML = SHARED_PEOPLE_SVG;
        sharedSlot.classList.remove('hidden', 'opacity-30');
        sharedSlot.classList.add('opacity-95', 'cursor-pointer');
        sharedSlot.title = 'Shared Notebook';
      } else {
        sharedSlot.innerHTML = '';
        sharedSlot.classList.add('hidden');
        sharedSlot.classList.remove('opacity-95', 'opacity-30', 'cursor-pointer');
        sharedSlot.title = '';
      }
    }
  }

  function ensureSharedBtn(actionsEl, kind, key, shared) {
    if (!actionsEl || !key) return null;
    let btn = actionsEl.querySelector('.shared-btn');
    if (!shared) {
      if (btn) btn.remove();
      return null;
    }
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'shared-btn p-1 rounded-md hover:bg-slate-500/20 transition cursor-pointer is-shared';
      btn.innerHTML = SHARED_PEOPLE_SVG;
      btn.onclick = (e) => {
        e.stopPropagation();
        const rect = e.currentTarget?.getBoundingClientRect?.();
        global.openShareModal?.({ kind, key, title: key, anchorRect: rect });
      };
      actionsEl.appendChild(btn);
    }
    if (!btn.classList.contains('is-shared')) btn.classList.add('is-shared');
    const nextTitle = `Shared ${kind}`;
    if (btn.title !== nextTitle) {
      btn.title = nextTitle;
      btn.setAttribute('aria-label', nextTitle);
    }
    return btn;
  }

  function syncAllSharedBadges() {
    syncNotebookBadges();

    document.querySelectorAll('.note-tree-item').forEach((item) => {
      const key = item.getAttribute('data-note-key') || (item.id === 'note-item-avl' ? 'avl-trees' : item.id.replace(/^note-item-/, ''));
      if (!key) return;
      const actions = item.querySelector('.note-actions');
      const shared = isItemShared('note', key);
      item.classList.toggle('is-shared', shared);
      ensureSharedBtn(actions, 'note', key, shared);
    });

    document.querySelectorAll('.tree-folder-group').forEach((grp) => {
      const fid = grp.getAttribute('data-folder-id') || grp.id.replace(/-group$/, '');
      if (!fid) return;
      const header = grp.querySelector(':scope > .folder-header') || grp.querySelector('.folder-header');
      const actions = header?.querySelector('.folder-actions');
      const shared = isItemShared('folder', fid);
      if (header) header.classList.toggle('is-shared', shared);
      grp.classList.toggle('is-shared', shared);
      ensureSharedBtn(actions, 'folder', fid, shared);
    });
  }

  // =========================================================================
  // 1. Favorite Star Sync (#ribbonFavoriteBtn next to Fullscreen)
  // =========================================================================
  function syncFavoriteButton() {
    const btn = document.getElementById('ribbonFavoriteBtn');
    const svg = document.getElementById('ribbonFavoriteSvg');
    if (!btn || !svg) return;
    const note = getNote();
    const starred = Boolean(note?.isStarred);
    btn.setAttribute('aria-pressed', starred ? 'true' : 'false');
    btn.title = starred ? 'Remove from Favorites' : 'Favorite this page';
    if (starred) {
      svg.setAttribute('fill', '#facc15');
      svg.setAttribute('stroke', '#facc15');
      btn.style.color = '#facc15';
      btn.style.borderColor = 'rgba(250, 204, 21, 0.45)';
    } else {
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      btn.style.color = 'var(--text-muted)';
      btn.style.borderColor = 'var(--border-subtle)';
    }
  }

  function toggleFavoriteCurrentNote() {
    const key = getActiveKey();
    if (typeof global.toggleStarNote === 'function') {
      global.toggleStarNote(key);
    }
    syncFavoriteButton();
  }

  // =========================================================================
  // 2. Shared Menu Positioning & Close Engine
  // =========================================================================
  function closeSubmenu() {
    document.getElementById('cbNotionSubmenu')?.remove();
    document.querySelectorAll('#cbNotionPopover .cb-nm-item.is-open').forEach((el) => el.classList.remove('is-open'));
    openSubmenuKind = null;
  }

  function closeMenus() {
    closeSubmenu();
    document.getElementById('cbNotionPopover')?.remove();
    document.getElementById('settingsBtn')?.setAttribute('aria-expanded', 'false');
    document.getElementById('userProfileAvatar')?.setAttribute('aria-expanded', 'false');
    openMenuKind = null;
    searchFilter = '';
    showNewWsForm = false;
  }

  function positionPopover(pop, anchorEl, width) {
    pop.style.width = `${width}px`;
    const rect = anchorEl.getBoundingClientRect();
    let left = Math.max(10, Math.round(rect.right - width));
    if (left + width > window.innerWidth - 10) left = Math.max(10, window.innerWidth - width - 10);
    let top = Math.round(rect.bottom + 8);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    const pRect = pop.getBoundingClientRect();
    if (pRect.bottom > window.innerHeight - 10) {
      pop.style.maxHeight = `${Math.max(220, window.innerHeight - top - 10)}px`;
      pop.style.overflowY = 'auto';
    }
  }

  function openSubmenu(anchorItem, kind, html, width = 224) {
    closeSubmenu();
    openSubmenuKind = kind;
    anchorItem.classList.add('is-open');
    const sub = document.createElement('div');
    sub.id = 'cbNotionSubmenu';
    sub.className = 'cb-nm-sub';
    sub.style.width = `${width}px`;
    sub.innerHTML = html;
    sub.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(sub);

    const aRect = anchorItem.getBoundingClientRect();
    const sRect = sub.getBoundingClientRect();
    let left = aRect.left - sRect.width - 6;
    if (left < 10) left = Math.min(window.innerWidth - sRect.width - 10, aRect.right + 6);
    let top = aRect.top - 4;
    if (top + sRect.height > window.innerHeight - 10) {
      top = Math.max(10, window.innerHeight - sRect.height - 10);
    }
    sub.style.left = `${Math.round(left)}px`;
    sub.style.top = `${Math.round(top)}px`;
  }

  // =========================================================================
  // 3. Page / Folder Actions Helpers (Real Functional Execution)
  // =========================================================================
  function getFolderList() {
    const folders = getFolders();
    const list = [];
    Object.keys(folders).forEach((fid) => {
      list.push({ id: fid, title: folders[fid]?.title || fid });
    });
    if (!list.length) {
      document.querySelectorAll('#notesTreeContainer .tree-folder-group').forEach((grp) => {
        const fid = grp.getAttribute('data-folder-id') || grp.id.replace(/-group$/, '');
        const t = grp.querySelector('.folder-title-text')?.textContent?.trim() || fid;
        list.push({ id: fid, title: t });
      });
    }
    return list;
  }

  function copyActivePageLink() {
    const key = getActiveKey();
    const url = global.CloudBookSync?.getShareUrl?.(key) || `${window.location.origin}/?note=${encodeURIComponent(key)}`;
    if (navigator.clipboard) navigator.clipboard.writeText(url).catch(() => {});
    closeMenus();
    toast('Copied link to clipboard');
  }

  function duplicateActiveNote(targetFolderId = null) {
    const key = getActiveKey();
    const notes = getNotes();
    const orig = notes[key];
    if (!orig) return;
    const folders = getFolders();
    const folderName = targetFolderId && folders[targetFolderId] ? folders[targetFolderId].title : orig.folder;
    const dupKey = 'custom-' + Date.now();
    const dupTitle = `${orig.title} (Copy)`;
    notes[dupKey] = {
      title: dupTitle,
      folder: folderName,
      date: orig.date,
      time: orig.time,
      isStarred: false,
      content: document.getElementById('editableNoteBody')?.innerHTML || orig.content || ''
    };
    const origItem = document.getElementById(key === 'avl-trees' ? 'note-item-avl' : `note-item-${key}`);
    const parent = (targetFolderId && document.getElementById(`${targetFolderId}-children`))
      || origItem?.parentElement
      || document.getElementById('folder-cs204-children');
    if (parent && origItem) {
      const clone = origItem.cloneNode(true);
      clone.id = `note-item-${dupKey}`;
      clone.setAttribute('data-note-key', dupKey);
      clone.onclick = () => global.loadNote(dupKey);
      const tSpan = clone.querySelector('.note-title-span');
      if (tSpan) tSpan.textContent = dupTitle;
      const leftStar = clone.querySelector('.bookmark-left-star');
      if (leftStar) leftStar.setAttribute('onclick', `toggleStarNote('${dupKey}', event)`);
      const starBtn = clone.querySelector('[id^="star-btn-"]');
      if (starBtn) {
        starBtn.id = `star-btn-${dupKey}`;
        starBtn.setAttribute('onclick', `toggleStarNote('${dupKey}', event)`);
      }
      const moreBtn = clone.querySelector('.more-btn');
      if (moreBtn) moreBtn.setAttribute('onclick', `openNoteMenu('${dupKey}', event)`);
      parent.appendChild(clone);
    }
    closeMenus();
    global.loadNote?.(dupKey);
    global.refreshTreeDraggableAttributes?.();
    global.updateAllNoteIcons?.();
    global.updateAllFolderIcons?.();
    syncAllSharedBadges();
    global.saveLocalWorkspace?.();
    global.updateLocalStorageMeter?.();
    global.CloudBookSync?.persistNote(dupKey);
    toast(`Duplicated as "${dupTitle}"`);
  }

  function moveActiveNoteToFolder(folderId) {
    const key = getActiveKey();
    const notes = getNotes();
    const folders = getFolders();
    const note = notes[key];
    const folder = folders[folderId];
    const targetChildren = document.getElementById(`${folderId}-children`);
    const itemEl = document.getElementById(key === 'avl-trees' ? 'note-item-avl' : `note-item-${key}`);
    if (!note || !folder) return;

    note.folder = folder.title;
    if (itemEl && targetChildren) {
      targetChildren.classList.remove('hidden');
      targetChildren.appendChild(itemEl);
    }
    const bFolder = document.getElementById('breadcrumbFolder');
    if (bFolder) bFolder.textContent = folder.title;
    global.updateAllNoteIcons?.();
    global.updateAllFolderIcons?.();
    syncAllSharedBadges();
    global.saveLocalWorkspace?.();
    global.CloudBookSync?.persistNote(key);
    closeMenus();
    toast(`Moved to "${folder.title}"`);
  }

  function parseCsvRows(text) {
    const rows = [];
    let row = [], cell = '', inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i], next = text[i + 1];
      if (inQuotes) {
        if (ch === '"' && next === '"') { cell += '"'; i++; }
        else if (ch === '"') inQuotes = false;
        else cell += ch;
      } else {
        if (ch === '"') inQuotes = true;
        else if (ch === ',') { row.push(cell); cell = ''; }
        else if (ch === '\r' && next === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; }
        else if (ch === '\n' || ch === '\r') { row.push(cell); rows.push(row); row = []; cell = ''; }
        else cell += ch;
      }
    }
    if (cell.length > 0 || row.length > 0) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim() !== ''));
  }

  function triggerMergeCsv() {
    closeMenus();
    if (isLocked() && typeof global.applyViewOnlyMode === 'function') {
      toast('Unlock page (Edit Mode) to merge CSV rows into note');
      return;
    }
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.csv,text/csv', className: 'hidden' });
    input.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      input.remove();
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const rows = parseCsvRows(String(ev.target?.result || ''));
        if (!rows.length) { toast('CSV file is empty'); return; }
        const maxCols = Math.max(...rows.map((r) => r.length));
        const ths = rows[0].concat(Array(Math.max(0, maxCols - rows[0].length)).fill('')).map((h) => `<th style="border:1px solid var(--border-strong);padding:6px 10px;text-align:left;background:var(--bg-surface-variant);">${esc(h)}</th>`).join('');
        const bodyRows = rows.slice(1).map((r) => {
          const cells = r.concat(Array(Math.max(0, maxCols - r.length)).fill('')).map((c) => `<td style="border:1px solid var(--border-subtle);padding:6px 10px;">${esc(c)}</td>`).join('');
          return `<tr>${cells}</tr>`;
        }).join('');
        const tbl = `<div class="my-3 overflow-x-auto"><table style="width:100%;border-collapse:collapse;font-size:13px;"><thead><tr>${ths}</tr></thead><tbody>${bodyRows}</tbody></table></div><p><br></p>`;
        const body = document.getElementById('editableNoteBody');
        if (body) {
          body.insertAdjacentHTML('beforeend', tbl);
          global.handleContentEdit?.();
          toast(`Merged ${rows.length} CSV row(s) from ${file.name}`);
        }
      };
      reader.readAsText(file);
    });
    document.body.appendChild(input);
    input.click();
  }

  function openAnalyticsModal() {
    closeMenus();
    const note = getNote();
    const body = document.getElementById('editableNoteBody');
    const txt = (body?.innerText || '').trim();
    const words = txt ? txt.split(/\s+/).length : 0;
    const chars = txt.length;
    const mins = Math.max(1, Math.ceil(words / 200));
    const headings = body ? body.querySelectorAll('h1,h2,h3').length : 0;
    const inkStrokes = global.CloudBookDrawTab?.getState?.().strokeCount || 0;

    global.CloudBookRibbon?.openModal?.({
      id: 'cbAnalyticsModal',
      title: 'Updates & Analytics',
      maxWidth: 'max-w-sm',
      bodyHtml: `
        <div class="grid grid-cols-2 gap-2.5">
          <div class="p-3 rounded-xl border" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);"><div class="text-[11px]" style="color:var(--text-muted);">Words</div><div class="text-lg font-bold mt-0.5">${words}</div></div>
          <div class="p-3 rounded-xl border" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);"><div class="text-[11px]" style="color:var(--text-muted);">Characters</div><div class="text-lg font-bold mt-0.5">${chars}</div></div>
          <div class="p-3 rounded-xl border" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);"><div class="text-[11px]" style="color:var(--text-muted);">Read Time</div><div class="text-lg font-bold mt-0.5">${mins} min</div></div>
          <div class="p-3 rounded-xl border" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);"><div class="text-[11px]" style="color:var(--text-muted);">Headings / Ink</div><div class="text-lg font-bold mt-0.5">${headings} / ${inkStrokes}</div></div>
        </div>
        <div class="p-3 rounded-xl border text-xs space-y-1" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);">
          <div class="flex justify-between"><span style="color:var(--text-muted);">Page</span><span class="font-medium truncate max-w-[190px]">${esc(note?.title || 'Untitled')}</span></div>
          <div class="flex justify-between"><span style="color:var(--text-muted);">Last Modified</span><span>${esc(note?.date || 'Today')} ${esc(note?.time || '')}</span></div>
        </div>
      `,
      footerHtml: `<button type="button" data-modal-close class="px-3.5 py-1.5 rounded-lg border text-xs cursor-pointer" style="border-color:var(--border-subtle);">Close</button>`
    });
  }

  function toggleLockPage() {
    const nextLocked = !isLocked();
    global.applyViewOnlyMode?.(nextLocked);
    renderPageActionsMenu();
    toast(nextLocked ? 'Page locked (View-Only Mode)' : 'Page unlocked (Editing Mode)');
  }

  function moveActiveNoteToTrash() {
    const key = getActiveKey();
    const notes = getNotes();
    const note = notes[key];
    if (!note) return;
    closeMenus();
    global.CloudBookRibbonTabs?.handleNoteDeleted?.(key, note);
    const el = document.getElementById(key === 'avl-trees' ? 'note-item-avl' : `note-item-${key}`);
    el?.remove();
    delete notes[key];
    global.CloudBookSync?.removeNote(key);
    const remainingKeys = Object.keys(notes);
    if (remainingKeys.length > 0) {
      global.loadNote?.(remainingKeys[0]);
    } else {
      document.getElementById('activeNoteTitle').innerText = 'Untitled Note';
      document.getElementById('editableNoteBody').innerHTML = '';
    }
    global.updateAllNoteIcons?.();
    global.updateAllFolderIcons?.();
    syncAllSharedBadges();
    syncFavoriteButton();
    global.saveLocalWorkspace?.();
    global.updateLocalStorageMeter?.();
    toast(`Moved "${note.title}" to Trash`);
  }

  function copyNoteAsMarkdown() {
    const body = document.getElementById('editableNoteBody');
    const title = document.getElementById('activeNoteTitle')?.innerText?.trim() || 'Note';
    const md = `# ${title}\n\n` + (body?.innerText || '');
    if (navigator.clipboard) navigator.clipboard.writeText(md).catch(() => {});
    closeMenus();
    toast('Copied page as Markdown');
  }

  function openLearnDatabasesModal() {
    closeMenus();
    global.CloudBookRibbon?.openModal?.({
      id: 'cbLearnDbModal',
      title: 'About CloudBook Pages & Databases',
      maxWidth: 'max-w-md',
      bodyHtml: `
        <div class="space-y-2.5 text-xs leading-relaxed">
          <p>Use the page actions menu to organize, lock, track versions, merge CSV tables, or manage notifications for each note.</p>
          <div class="p-3 rounded-xl border space-y-1.5" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);">
            <div class="flex justify-between"><span>Copy page link</span><kbd class="px-1.5 py-0.5 rounded border text-[10px]" style="border-color:var(--border-strong);">Ctrl+Alt+L</kbd></div>
            <div class="flex justify-between"><span>Move page to folder</span><kbd class="px-1.5 py-0.5 rounded border text-[10px]" style="border-color:var(--border-strong);">Ctrl+Shift+P</kbd></div>
            <div class="flex justify-between"><span>Find in note</span><kbd class="px-1.5 py-0.5 rounded border text-[10px]" style="border-color:var(--border-strong);">Ctrl+F</kbd></div>
            <div class="flex justify-between"><span>Insert Slash blocks</span><kbd class="px-1.5 py-0.5 rounded border text-[10px]" style="border-color:var(--border-strong);">/</kbd></div>
          </div>
        </div>
      `,
      footerHtml: `<button type="button" data-modal-close class="px-3.5 py-1.5 rounded-lg border text-xs cursor-pointer" style="border-color:var(--border-subtle);">Close</button>`
    });
  }

  // =========================================================================
  // 4. Settings Gear Menu (Notion Image 0 Exact Parity)
  // =========================================================================
  const SVG = {
    search: `<svg class="w-3.5 h-3.5 flex-shrink-0 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    link: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
    dup: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
    move: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 14 20 9 15 4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>`,
    merge: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v10m0-10-4 4m4-4 4 4"/><path d="M6 20c3-3 5-5 6-6 1 1 3 3 6 6"/></svg>`,
    history: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`,
    clock: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
    layout: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6" height="16" rx="1"/><rect x="14" y="4" width="6" height="7" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>`,
    bell: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>`,
    lock: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/></svg>`,
    trash: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-14"/><line x1="10" y1="10" x2="10" y2="17"/><line x1="14" y1="10" x2="14" y2="17"/></svg>`,
    dots: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>`,
    feedback: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/><path d="M9 9h6M9 12h4"/></svg>`,
    chevR: `<svg class="w-3.5 h-3.5 opacity-60 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>`,
    help: `<svg class="w-4 h-4 opacity-70 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2-2.4 3.4"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>`,
    house: `<svg class="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24" fill="none"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9.5z" fill="#fde68a" stroke="#d97706" stroke-width="1.5"/><path d="M12 3 3 10.5M12 3l9 7.5" stroke="#dc2626" stroke-width="2" stroke-linecap="round"/><rect x="9.5" y="13.5" width="5" height="7.5" fill="#93c5fd" stroke="#2563eb" stroke-width="1.2"/></svg>`,
    upgrade: `<svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><circle cx="12" cy="12" r="9"/><path d="m16 12-4-4-4 4"/><line x1="12" y1="16" x2="12" y2="8"/></svg>`,
    gear: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    mail: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>`,
    addUser: `<svg class="w-4 h-4 opacity-80 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`,
    check: `<svg class="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
  };

  function getPageActionRows() {
    return [
      { id: 'trash', group: 1, icon: SVG.trash, label: 'Move to Trash', right: '', fn: 'CloudBookNotionMenus.moveActiveNoteToTrash()' },
      { id: 'more', group: 2, icon: SVG.dots, label: 'More', right: SVG.chevR, sub: 'more', fn: "CloudBookNotionMenus.openActionSubmenu(this, 'more')" },
      { id: 'feedback', group: 2, icon: SVG.feedback, label: 'Give Feedback', right: '', fn: 'CloudBookNotionMenus.closeMenus(); CloudBookRibbon?.openFeedbackModal?.()' }
    ];
  }

  function openActionSubmenu(el, kind) {
    const folders = getFolderList();
    if (kind === 'duplicate') {
      const folderItems = folders.slice(0, 6).map((f) =>
        `<button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.duplicateActiveNote('${esc(f.id)}')"><span class="cb-nm-item-left"><span>To: ${esc(f.title)}</span></span></button>`
      ).join('');
      openSubmenu(el, kind, `
        <button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.duplicateActiveNote()"><span class="cb-nm-item-left font-medium"><span>Duplicate in current folder</span></span></button>
        <div class="cb-nm-div"></div>
        ${folderItems}
      `);
    } else if (kind === 'move') {
      const currentFolder = getNote()?.folder;
      const folderItems = folders.map((f) =>
        `<button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.moveActiveNoteToFolder('${esc(f.id)}')">
          <span class="cb-nm-item-left"><span>${esc(f.title)}</span></span>
          ${f.title === currentFolder ? SVG.check : ''}
        </button>`
      ).join('');
      openSubmenu(el, kind, `<div class="px-2.5 py-1 text-[11px] font-semibold" style="color:var(--text-muted);">Move page to</div>${folderItems}`);
    } else if (kind === 'notify') {
      const cur = loadNotifySetting();
      const opts = ['All updates', 'Comments', 'Mentions only', 'Off'];
      openSubmenu(el, kind, opts.map((o) =>
        `<button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.setNotifyMode('${o}')">
          <span class="cb-nm-item-left"><span>${o}</span></span>
          ${cur === o ? SVG.check : ''}
        </button>`
      ).join(''), 190);
    } else if (kind === 'more') {
      openSubmenu(el, kind, `
        <button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.closeMenus(); CloudBookRibbon?.exportCurrentNote?.()"><span class="cb-nm-item-left"><span>Export as HTML</span></span></button>
        <button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.copyNoteAsMarkdown()"><span class="cb-nm-item-left"><span>Copy as Markdown</span></span></button>
        <button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.closeMenus(); CloudBookViewTab?.openAccessibilityChecker?.()"><span class="cb-nm-item-left"><span>Check Accessibility</span></span></button>
        <button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.closeMenus(); window.print()"><span class="cb-nm-item-left"><span>Print / Save as PDF</span></span></button>
        <div class="cb-nm-div"></div>
        <button type="button" class="cb-nm-item" onclick="CloudBookNotionMenus.closeMenus(); openSettingsModal?.()"><span class="cb-nm-item-left"><span>Workspace Settings...</span></span></button>
      `, 210);
    }
  }

  function setNotifyMode(mode) {
    saveNotifySetting(mode);
    closeSubmenu();
    renderPageActionsMenu();
    global.CloudBookSync?.persistNote?.(getActiveKey());
    toast(`Notifications set to "${mode}"`);
  }

  function renderPageActionsRows() {
    const rowsEl = document.getElementById('cbPageActionsRows');
    if (!rowsEl) return;
    const q = searchFilter.trim().toLowerCase();
    const rows = getPageActionRows().filter((r) => !q || r.label.toLowerCase().includes(q));
    if (!rows.length) {
      rowsEl.innerHTML = `<div class="py-4 text-center text-xs" style="color:var(--text-muted);">No matching actions</div>`;
      return;
    }
    let html = '', prevGroup = null;
    rows.forEach((r) => {
      if (prevGroup !== null && r.group !== prevGroup) html += `<div class="cb-nm-div"></div>`;
      prevGroup = r.group;
      html += `<button type="button" data-action-id="${r.id}" onclick="${r.fn}" ${r.sub ? `onmouseenter="CloudBookNotionMenus.openActionSubmenu(this, '${r.sub}')"` : 'onmouseenter="CloudBookNotionMenus.closeSubmenu()"'} class="cb-nm-item"><span class="cb-nm-item-left">${r.icon}<span>${esc(r.label)}</span></span>${r.right}</button>`;
    });
    rowsEl.innerHTML = html;
  }

  function renderPageActionsMenu() {
    injectStyles();
    let pop = document.getElementById('cbNotionPopover');
    const anchor = document.getElementById('settingsBtn');
    if (!anchor) return;

    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'cbNotionPopover';
      pop.className = 'cb-nm-pop';
      pop.addEventListener('click', (e) => e.stopPropagation());
      document.body.appendChild(pop);
    }

    pop.innerHTML = `
      <div class="p-2 pb-1.5">
        <div class="flex items-center gap-2 px-2.5 h-8 rounded-md border focus-within:ring-2"
             style="background-color: var(--bg-surface-variant); border-color: #2383e2; --tw-ring-color: rgba(35, 131, 226, 0.25);">
          ${SVG.search}
          <input id="cbPageActionsSearch" type="text" value="${esc(searchFilter)}"
                 placeholder="Search actions..."
                 oninput="CloudBookNotionMenus.onActionsSearchInput(this.value)"
                 class="w-full bg-transparent text-xs focus:outline-none" style="color: var(--text-main);" />
        </div>
      </div>
      <div id="cbPageActionsRows" class="px-1.5 pt-1 pb-1.5"></div>
    `;
    renderPageActionsRows();
    positionPopover(pop, anchor, 266);
    const inp = pop.querySelector('#cbPageActionsSearch');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(inp.value.length, inp.value.length);
    }
  }

  function onActionsSearchInput(val) {
    searchFilter = val;
    closeSubmenu();
    renderPageActionsRows();
  }

  function togglePageActionsMenu(anchorEl) {
    if (openMenuKind === 'settings') { closeMenus(); return; }
    closeMenus();
    global.closeShareModal?.();
    global.closeNotificationsPopover?.();
    openMenuKind = 'settings';
    (anchorEl || document.getElementById('settingsBtn'))?.setAttribute('aria-expanded', 'true');
    renderPageActionsMenu();
  }

  // =========================================================================
  // 5. Profile Icon Menu (Notion Image 1 Exact Parity)
  // =========================================================================
  function openUpgradePlanModal() {
    closeMenus();
    const stats = global.CloudBookSync?.getStats?.() || {
      workspacesCount: loadWorkspaces().length,
      foldersCount: Object.keys(getFolders()).length,
      notesCount: Object.keys(getNotes()).length
    };
    const storageUsed = document.getElementById('storageUsedText')?.textContent || '0 KB / 500 MB';
    const isAuth = Boolean(global.CloudBookSync?.isAuthenticated?.());
    global.CloudBookRibbon?.openModal?.({
      id: 'cbWorkspaceQuotaModal',
      title: 'Workspace Plan & Real Usage',
      maxWidth: 'max-w-sm',
      bodyHtml: `
        <div class="space-y-3 text-xs">
          <div class="p-3 rounded-xl border flex items-center justify-between" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);">
            <div>
              <div class="font-semibold">CloudBook Free Plan</div>
              <div class="text-[11px]" style="color:var(--text-muted);">${isAuth ? 'Synced with Supabase Cloud' : 'Local Browser Sync Mode'}</div>
            </div>
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400">Active</span>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <div class="p-2.5 rounded-xl border text-center" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);"><div class="text-[11px]" style="color:var(--text-muted);">Workspaces</div><div class="text-base font-bold mt-0.5">${stats.workspacesCount}</div></div>
            <div class="p-2.5 rounded-xl border text-center" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);"><div class="text-[11px]" style="color:var(--text-muted);">Folders</div><div class="text-base font-bold mt-0.5">${stats.foldersCount}</div></div>
            <div class="p-2.5 rounded-xl border text-center" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);"><div class="text-[11px]" style="color:var(--text-muted);">Notes</div><div class="text-base font-bold mt-0.5">${stats.notesCount}</div></div>
          </div>
          <div class="p-3 rounded-xl border flex items-center justify-between" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);">
            <span style="color:var(--text-muted);">Storage Used</span>
            <span class="font-semibold" style="color:var(--google-blue);">${esc(storageUsed)}</span>
          </div>
        </div>
      `,
      footerHtml: `<button type="button" data-modal-close class="px-3.5 py-1.5 rounded-lg border text-xs cursor-pointer" style="border-color:var(--border-subtle);">Close</button>`
    });
  }

  async function selectWorkspace(wsId) {
    setActiveWorkspaceId(wsId);
    showNewWsForm = false;
    const switched = await global.CloudBookSync?.switchWorkspace?.(wsId);
    const list = loadWorkspaces();
    const chosen = list.find((w) => w.id === wsId || w.name === wsId);
    closeMenus();
    if (switched !== false && chosen) toast(`Switched to "${chosen.name}"`);
  }

  async function submitNewWorkspace() {
    const inp = document.getElementById('cbNewWsInput');
    const name = inp?.value?.trim();
    if (!name) {
      inp?.focus();
      return;
    }
    const created = await global.CloudBookSync?.createWorkspace?.(name);
    if (created?.client_key) {
      setActiveWorkspaceId(created.client_key);
    } else {
      const list = loadWorkspaces();
      const wsId = 'ws-' + Date.now();
      list.push({ id: wsId, client_key: wsId, name, plan: 'Free Plan', members: 1 });
      saveWorkspaces(list);
      setActiveWorkspaceId(wsId);
    }
    showNewWsForm = false;
    closeMenus();
    toast(`Created workspace "${name}"`);
  }

  function getOtherSignedInAccounts(currentOwner) {
    let list = [];
    if (typeof global.CloudBookSync?.getSignedInAccounts === 'function') {
      list = global.CloudBookSync.getSignedInAccounts();
    } else if (typeof global.CloudBookSupabase?.getSignedInAccounts === 'function') {
      list = global.CloudBookSupabase.getSignedInAccounts();
    } else {
      try {
        const raw = localStorage.getItem('cloudbook_signed_accounts_v1');
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) list = parsed;
      } catch (e) {}
    }
    const activeEmail = currentOwner?.isSignedIn ? String(currentOwner.email || '').toLowerCase() : '';
    return (Array.isArray(list) ? list : []).filter((acc) => {
      if (!acc || !acc.email) return false;
      return !activeEmail || String(acc.email).toLowerCase() !== activeEmail;
    });
  }

  async function switchSignedInAccount(idOrEmail) {
    closeMenus();
    if (typeof global.CloudBookSync?.switchAccount === 'function') {
      const res = await global.CloudBookSync.switchAccount(idOrEmail);
      if (res?.ok) {
        toast(`Switched account to ${res.user?.email || idOrEmail}`);
      }
    } else {
      global.location.href = `auth.html?mode=login&email=${encodeURIComponent(idOrEmail)}`;
    }
  }

  function renderAccountMenu() {
    injectStyles();
    let pop = document.getElementById('cbNotionPopover');
    const anchor = document.getElementById('userProfileAvatar');
    if (!anchor) return;
    const owner = getOwnerInfo();
    const otherAccounts = getOtherSignedInAccounts(owner);

    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'cbNotionPopover';
      pop.className = 'cb-nm-pop';
      pop.addEventListener('click', (e) => e.stopPropagation());
      document.body.appendChild(pop);
    }

    const activeAccountTitle = owner.isSignedIn ? owner.name : 'Sign In Required';
    const activeAccountSub = owner.isSignedIn
      ? (owner.username ? `@${owner.username} · ${owner.email}` : owner.email)
      : 'Not signed in';

    const otherAccountsHtml = otherAccounts.length
      ? otherAccounts.map((acc) => {
          const accName = acc.name || acc.email.split('@')[0] || 'User';
          const accInitial = (accName.trim()[0] || acc.email[0] || 'U').toUpperCase();
          const accSub = acc.username ? `@${acc.username} · ${acc.email}` : acc.email;
          return `
            <button type="button" onclick="CloudBookNotionMenus.switchSignedInAccount('${esc(acc.id || acc.email)}')" class="cb-nm-item" title="Switch to ${esc(acc.email)}">
              <span class="cb-nm-item-left min-w-0">
                <span class="w-5 h-5 rounded-full border flex items-center justify-center text-[10px] font-semibold flex-shrink-0" style="background:var(--bg-surface-variant);border-color:var(--border-subtle);color:var(--text-main);">${esc(accInitial)}</span>
                <span class="min-w-0 text-left">
                  <span class="block text-[12px] font-medium truncate">${esc(accName)}</span>
                  <span class="block text-[10.5px] truncate" style="color:var(--text-muted);">${esc(accSub)}</span>
                </span>
              </span>
            </button>
          `;
        }).join('')
      : `<div class="px-2.5 py-1.5 text-[11.5px]" style="color:var(--text-muted);">No other signed-in accounts</div>`;

    pop.innerHTML = `
      <div class="p-3 pb-2.5 flex items-center gap-2.5">
        <span class="w-8 h-8 rounded-full border flex items-center justify-center text-xs font-semibold flex-shrink-0" style="background:var(--bg-surface-variant);border-color:var(--border-strong);color:var(--text-main);">${esc(owner.initial)}</span>
        <div class="min-w-0">
          <div class="text-[13px] font-semibold truncate">${esc(activeAccountTitle)}</div>
          <div class="text-[11px] truncate" style="color:var(--text-muted);">${esc(activeAccountSub)}</div>
        </div>
      </div>
      <div class="cb-nm-div"></div>
      <div class="px-1.5 py-0.5 space-y-0.5">
        <button type="button" onclick="CloudBookNotionMenus.closeMenus(); window.CloudBookSync?.openAccountModal?.()" class="cb-nm-item">
          <span class="cb-nm-item-left">${SVG.gear}<span>Manage account</span></span>
        </button>
        <button type="button" onclick="window.location.href='auth.html?mode=login&add_account=1'" class="cb-nm-item">
          <span class="cb-nm-item-left">${SVG.addUser}<span>Add account</span></span>
        </button>
      </div>
      <div class="cb-nm-div"></div>
      <div class="px-1.5 py-0.5 space-y-0.5">
        <div class="px-2.5 py-1 flex items-center justify-between gap-2 text-[11px]" style="color:var(--text-muted);">
          <span class="truncate">Other signed-in accounts</span>
          <button type="button" onclick="CloudBookNotionMenus.closeMenus(); window.CloudBookSync?.openAccountModal?.()" title="Account Details" class="p-0.5 rounded hover:bg-slate-500/15 cursor-pointer">${SVG.dots}</button>
        </div>
        ${otherAccountsHtml}
      </div>
      <div class="cb-nm-div"></div>
      <div class="px-1.5 pb-1.5">
        <button type="button" onclick="CloudBookNotionMenus.handleLogoutAction()" class="cb-nm-item">
          <span class="cb-nm-item-left" style="color:#ef4444;"><span style="color:#ef4444;font-weight:500;">Log out</span></span>
        </button>
      </div>
    `;
    positionPopover(pop, anchor, 266);
  }

  function showCreateWorkspaceForm() {
    showNewWsForm = true;
    renderAccountMenu();
  }

  async function handleLogoutAction() {
    closeMenus();
    if (global.CloudBookSync?.isAuthenticated?.()) {
      await global.CloudBookSync.handleSignOut();
    } else {
      global.location.href = 'auth.html';
    }
  }

  function toggleAccountMenu(anchorEl) {
    if (openMenuKind === 'account') { closeMenus(); return; }
    closeMenus();
    global.closeShareModal?.();
    global.closeNotificationsPopover?.();
    openMenuKind = 'account';
    (anchorEl || document.getElementById('userProfileAvatar'))?.setAttribute('aria-expanded', 'true');
    renderAccountMenu();
  }

  // =========================================================================
  // 6. Global Hooks & Keyboard Shortcuts (Ctrl+Alt+L, Ctrl+Shift+P, Esc)
  // =========================================================================
  function refreshIfOpen() {
    if (openMenuKind === 'settings') renderPageActionsMenu();
    else if (openMenuKind === 'account') renderAccountMenu();
  }

  function init() {
    injectStyles();
    syncFavoriteButton();
    syncAllSharedBadges();
    syncShareHeaderButton();

    if (typeof global.loadNote === 'function' && !global.loadNote.__cbNotionWrapped) {
      const origLoad = global.loadNote;
      global.loadNote = function () {
        const res = origLoad.apply(this, arguments);
        syncFavoriteButton();
        syncAllSharedBadges();
        syncShareHeaderButton();
        refreshIfOpen();
        return res;
      };
      global.loadNote.__cbNotionWrapped = true;
    }

    if (typeof global.toggleStarNote === 'function' && !global.toggleStarNote.__cbNotionWrapped) {
      const origStar = global.toggleStarNote;
      global.toggleStarNote = function () {
        const res = origStar.apply(this, arguments);
        syncFavoriteButton();
        syncAllSharedBadges();
        refreshIfOpen();
        return res;
      };
      global.toggleStarNote.__cbNotionWrapped = true;
    }

    if (typeof global.updateAllNoteIcons === 'function' && !global.updateAllNoteIcons.__cbSharedWrapped) {
      const origU = global.updateAllNoteIcons;
      global.updateAllNoteIcons = function () {
        const res = origU.apply(this, arguments);
        syncAllSharedBadges();
        return res;
      };
      global.updateAllNoteIcons.__cbSharedWrapped = true;
    }

    if (typeof global.updateAllFolderIcons === 'function' && !global.updateAllFolderIcons.__cbSharedWrapped) {
      const origF = global.updateAllFolderIcons;
      global.updateAllFolderIcons = function () {
        const res = origF.apply(this, arguments);
        syncAllSharedBadges();
        return res;
      };
      global.updateAllFolderIcons.__cbSharedWrapped = true;
    }

    if (typeof global.saveShareState === 'function' && !global.saveShareState.__cbSharedWrapped) {
      const origS = global.saveShareState;
      global.saveShareState = function (st, noteKey) {
        const res = origS.apply(this, arguments);
        const key = noteKey || getActiveKey();
        const isShared = Boolean(st && (st.published || st.generalScope === 'anyone' || st.generalScope === 'workspace' || (Array.isArray(st.invites) && st.invites.length > 0)));
        setItemShared('note', key, isShared, { skipShareWrite: true });
        return res;
      };
      global.saveShareState.__cbSharedWrapped = true;
    }

    document.addEventListener('click', (e) => {
      if (!openMenuKind) return;
      const sBtn = document.getElementById('settingsBtn');
      const aBtn = document.getElementById('userProfileAvatar');
      if (sBtn?.contains(e.target) || aBtn?.contains(e.target)) return;
      closeMenus();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && openMenuKind) {
        closeMenus();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        copyActivePageLink();
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  global.CloudBookNotionMenus = {
    togglePageActionsMenu,
    toggleAccountMenu,
    toggleFavoriteCurrentNote,
    syncFavoriteButton,
    syncAllSharedBadges,
    syncShareHeaderButton,
    refreshIfOpen,
    isItemShared,
    setItemShared,
    toggleSharedItem,
    closeMenus,
    closeSubmenu,
    onActionsSearchInput,
    openActionSubmenu,
    copyActivePageLink,
    duplicateActiveNote,
    moveActiveNoteToFolder,
    triggerMergeCsv,
    openAnalyticsModal,
    setNotifyMode,
    toggleLockPage,
    moveActiveNoteToTrash,
    copyNoteAsMarkdown,
    openLearnDatabasesModal,
    openUpgradePlanModal,
    selectWorkspace,
    showCreateWorkspaceForm,
    submitNewWorkspace,
    switchSignedInAccount,
    handleLogoutAction
  };
})(window);
