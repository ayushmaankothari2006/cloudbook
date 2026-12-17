/**
 * CloudBook Full Workspace <-> Supabase Sync Bridge
 */
(function (global) {
  'use strict';

  let currentUser = null;
  let currentProfile = null;
  let schemaReady = true;
  let activeWorkspaceKey = 'ws-default';
  let workspacesCache = [];
  let allFoldersCache = [];
  let allNotesCache = [];
  let noteUuidByKey = Object.create(null);
  let realtimeChannel = null;
  let realtimeRefreshTimer = null;
  let prefFlushTimer = null;
  let pendingPrefPatch = {};
  let suppressRealtimeUntil = 0;

  const DEFAULT_WORKSPACES = [
    { client_key: 'ws-default', name: 'My Notebook', color: '#a855f7', plan: 'Free Plan', is_shared: true, sort_order: 0 },
    { client_key: 'cs-studies', name: 'CS Studies', color: '#3b82f6', plan: 'Free Plan', is_shared: false, sort_order: 1 },
    { client_key: 'projects-labs', name: 'Projects & Labs', color: '#10b981', plan: 'Free Plan', is_shared: false, sort_order: 2 }
  ];

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function isMissingSchemaError(err) {
    if (!err) return false;
    const msg = (err.message || err.details || '').toLowerCase();
    return (
      err.code === '42P01' ||
      err.code === 'PGRST205' ||
      err.code === '42703' ||
      msg.includes('could not find the table') ||
      msg.includes('does not exist')
    );
  }

  function markLocalWrite() {
    suppressRealtimeUntil = Date.now() + 1400;
  }

  function getFolderClientKeyForNote(noteKey) {
    const noteEl =
      document.querySelector(`.note-tree-item[data-note-key="${noteKey}"]`) ||
      document.getElementById(noteKey === 'avl-trees' ? 'note-item-avl' : `note-item-${noteKey}`);
    if (noteEl) {
      const parentChildren = noteEl.closest('[id$="-children"]');
      if (parentChildren?.id) return parentChildren.id.replace(/-children$/, '');
    }
    const note = global.NOTES_DATA && global.NOTES_DATA[noteKey];
    if (note && global.FOLDERS_DATA) {
      const match = Object.keys(global.FOLDERS_DATA).find(
        (fid) => global.FOLDERS_DATA[fid]?.title === note.folder
      );
      if (match) return match;
    }
    return Object.keys(global.FOLDERS_DATA || {})[0] || 'folder-cs204';
  }

  function getParentFolderKey(folderId) {
    const group = document.getElementById(`${folderId}-group`);
    if (!group || !group.parentElement) return null;
    const parentGroup = group.parentElement.closest('.tree-folder-group');
    if (!parentGroup || !parentGroup.id) return null;
    return parentGroup.id.replace(/-group$/, '');
  }

  function updateAvatarAndModalUI(user, profile = currentProfile) {
    const avatar = document.getElementById('userProfileAvatar');
    const resolvedName = profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name || '';
    const resolvedUsername = profile?.username || user?.user_metadata?.username || '';
    const displayName = resolvedName || (resolvedUsername ? `@${resolvedUsername}` : '') || user?.email || 'Account';
    const initial = ((resolvedName || resolvedUsername || user?.email || 'A').trim()[0] || 'A').toUpperCase();

    if (avatar) {
      avatar.textContent = initial;
      avatar.title = user
        ? `Supabase Account: ${displayName}${resolvedUsername ? ` (@${resolvedUsername})` : ''} (${user.email})`
        : 'Sign in required';
    }

    const modalName = document.getElementById('accountModalName');
    const modalUsername = document.getElementById('accountModalUsername');
    const modalEmail = document.getElementById('accountModalEmail');
    const modalBadge = document.getElementById('accountModalBadge');
    const signOutBtn = document.getElementById('accountSignOutBtn');
    const signInLink = document.getElementById('accountSignInLink');
    const nameInput = document.getElementById('accountProfileNameInput');
    const usernameInput = document.getElementById('accountProfileUsernameInput');

    if (user) {
      if (modalName) modalName.textContent = resolvedName || resolvedUsername || 'CloudBook User';
      if (modalUsername) {
        if (resolvedUsername) {
          modalUsername.textContent = `@${resolvedUsername}`;
          modalUsername.classList.remove('hidden');
        } else {
          modalUsername.textContent = '';
          modalUsername.classList.add('hidden');
        }
      }
      if (modalEmail) modalEmail.textContent = user.email || '';
      if (nameInput && document.activeElement !== nameInput) nameInput.value = resolvedName;
      if (usernameInput && document.activeElement !== usernameInput) usernameInput.value = resolvedUsername;
      if (modalBadge) {
        modalBadge.textContent = schemaReady ? 'Connected & Synced (Live)' : 'Auth Connected (Migration Needed)';
        modalBadge.className = schemaReady
          ? 'text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400'
          : 'text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400';
      }
      signOutBtn?.classList.remove('hidden');
      signInLink?.classList.add('hidden');
    } else {
      if (modalName) modalName.textContent = 'Sign In Required';
      if (modalUsername) {
        modalUsername.textContent = '';
        modalUsername.classList.add('hidden');
      }
      if (modalEmail) modalEmail.textContent = 'Sign in to access your synced CloudBook workspace';
      if (modalBadge) {
        modalBadge.textContent = 'Signed Out';
        modalBadge.className = 'text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-500/20 text-slate-300';
      }
      signOutBtn?.classList.add('hidden');
      signInLink?.classList.remove('hidden');
    }
  }

  function syncWorkspacesToUiStorage(workspaces) {
    const mapped = workspaces.map((w) => ({
      id: w.client_key,
      client_key: w.client_key,
      name: w.name,
      color: w.color || '#a855f7',
      plan: w.plan || 'Free Plan',
      is_shared: Boolean(w.is_shared),
      sort_order: w.sort_order ?? 0,
      members: 1
    }));
    saveJson('cloudbook_workspaces_v1', mapped);
    try { localStorage.setItem('cloudbook_active_workspace_v1', activeWorkspaceKey); } catch (e) {}

    const activeWs = mapped.find((w) => w.id === activeWorkspaceKey) || mapped[0];
    if (activeWs) {
      const nbNameEl = document.getElementById('currentNotebookName');
      if (nbNameEl) nbNameEl.textContent = activeWs.name;
      try { localStorage.setItem('cloudbook_active_notebook_v1', activeWs.name); } catch (e) {}
      const sharedMap = loadJson('cloudbook_shared_items_v1', {});
      sharedMap[`notebook:${activeWs.name}`] = Boolean(activeWs.is_shared);
      saveJson('cloudbook_shared_items_v1', sharedMap);
    }
    global.renderNotebookDropdown?.();
    global.CloudBookNotionMenus?.syncAllSharedBadges?.();
    global.CloudBookNotionMenus?.refreshIfOpen?.();
  }

  function applyRowMetadataToLocalStorage(folders, notes) {
    const sharedMap = loadJson('cloudbook_shared_items_v1', {});
    folders.forEach((f) => {
      sharedMap[`folder:${f.client_key}`] = Boolean(f.is_shared);
    });
    notes.forEach((n) => {
      if (n.id) noteUuidByKey[n.client_key] = n.id;
      sharedMap[`note:${n.client_key}`] = Boolean(n.is_shared);
      if (n.share_config && typeof n.share_config === 'object' && Object.keys(n.share_config).length > 0) {
        saveJson(`cloudbook_share_state_v1_${n.client_key}`, n.share_config);
      }
      if (Array.isArray(n.ink_strokes) && n.ink_strokes.length > 0) {
        saveJson(`cloudbook_ink_${n.client_key}`, n.ink_strokes);
      } else {
        try { localStorage.removeItem(`cloudbook_ink_${n.client_key}`); } catch (e) {}
      }
      saveJson(`cloudbook_view_prefs_${n.client_key}`, {
        pageColor: n.page_color || '',
        ruleStyle: n.rule_style || 'none'
      });
      if (n.notify_mode) {
        try { localStorage.setItem(`cloudbook_page_notify_${n.client_key}`, n.notify_mode); } catch (e) {}
      }
    });
    saveJson('cloudbook_shared_items_v1', sharedMap);
  }

  const getFoldersObj = () => (typeof FOLDERS_DATA !== 'undefined' ? FOLDERS_DATA : (global.FOLDERS_DATA || (global.FOLDERS_DATA = {})));
  const getNotesObj = () => (typeof NOTES_DATA !== 'undefined' ? NOTES_DATA : (global.NOTES_DATA || (global.NOTES_DATA = {})));

  function renderWorkspaceTree(workspaceKey = activeWorkspaceKey) {
    const container = document.getElementById('sidebarTreeScrollContainer');
    if (!container) return;

    const foldersObj = getFoldersObj();
    const notesObj = getNotesObj();
    const wsFolders = allFoldersCache.filter((f) => (f.workspace_key || 'ws-default') === workspaceKey);
    const wsNotes = allNotesCache.filter((n) => (n.workspace_key || 'ws-default') === workspaceKey);

    container.innerHTML = '';
    Object.keys(foldersObj).forEach((k) => delete foldersObj[k]);
    Object.keys(notesObj).forEach((k) => delete notesObj[k]);

    const folderElements = {};
    wsFolders.forEach((f) => {
      foldersObj[f.client_key] = {
        title: f.title,
        isStarred: Boolean(f.is_starred)
      };
      const isSubfolder = Boolean(f.parent_client_key);
      const group = typeof global.createFolderTreeElement === 'function'
        ? global.createFolderTreeElement(f.client_key, f.title, isSubfolder)
        : null;
      if (group) folderElements[f.client_key] = { group, parent: f.parent_client_key };
    });

    wsFolders.forEach((f) => {
      const entry = folderElements[f.client_key];
      if (entry && !entry.parent) container.appendChild(entry.group);
    });
    wsFolders.forEach((f) => {
      const entry = folderElements[f.client_key];
      if (entry && entry.parent) {
        const parentChildren = document.getElementById(`${entry.parent}-children`);
        (parentChildren || container).appendChild(entry.group);
      }
    });

    wsNotes.forEach((n) => {
      const normalizedTitle = typeof global.normalizeNoteTitleForSidebar === 'function'
        ? global.normalizeNoteTitleForSidebar(n.title)
        : (n.title || 'Untitled Note');
      notesObj[n.client_key] = {
        title: normalizedTitle,
        folder: n.folder_name || 'Notes',
        date: n.note_date || '01 November 2026, Sunday',
        time: n.note_time || '08:59 PM',
        isStarred: Boolean(n.is_starred),
        isLocked: Boolean(n.is_locked),
        content: n.content || ''
      };
      const targetChildren =
        document.getElementById(`${n.folder_client_key}-children`) ||
        container.querySelector('[id$="-children"]');
      if (targetChildren && typeof global.createNoteTreeElement === 'function') {
        targetChildren.appendChild(global.createNoteTreeElement(n.client_key, notesObj[n.client_key]));
      }
    });

    if (typeof global.refreshTreeDraggableAttributes === 'function') {
      global.refreshTreeDraggableAttributes();
    }
    global.updateAllNoteIcons?.();
    global.updateAllFolderIcons?.();
    global.CloudBookNotionMenus?.syncAllSharedBadges?.();
  }

  function applyPreferencesFromCloud(prefs) {
    if (!prefs) return;
    if (prefs.theme && typeof global.setTheme === 'function') {
      global.setTheme(prefs.theme, { skipSave: true });
    }
    if (prefs.active_workspace_key) {
      activeWorkspaceKey = prefs.active_workspace_key;
    }
    if (prefs.active_note_key) {
      try { localStorage.setItem('cloudbook_active_note', prefs.active_note_key); } catch (e) {}
    }
    if (prefs.ribbon_layout) {
      try { localStorage.setItem('cloudbook_ribbon_layout_v2', prefs.ribbon_layout); } catch (e) {}
    }
    if (typeof prefs.ribbon_autohide === 'boolean') {
      try { localStorage.setItem('cloudbook_ribbon_autohide', String(prefs.ribbon_autohide)); } catch (e) {}
    }
    if (prefs.proofing_lang) {
      try { localStorage.setItem('cloudbook_proofing_lang', prefs.proofing_lang); } catch (e) {}
    }
    if (typeof prefs.autocorrect_enabled === 'boolean') {
      try { localStorage.setItem('cloudbook_autocorrect_enabled', String(prefs.autocorrect_enabled)); } catch (e) {}
    }
    if (Array.isArray(prefs.autocorrect_rules) && prefs.autocorrect_rules.length > 0) {
      saveJson('cloudbook_autocorrect_rules', prefs.autocorrect_rules);
    }
    if (Array.isArray(prefs.recent_fonts) && prefs.recent_fonts.length > 0) {
      saveJson('cloudbook_recent_fonts_v1', prefs.recent_fonts.slice(0, 3));
    }
    if (Array.isArray(prefs.recent_slash_ids) && prefs.recent_slash_ids.length > 0) {
      saveJson('cloudbook_slash_recent_v1', prefs.recent_slash_ids.slice(0, 8));
    }
    if (Array.isArray(prefs.feed_notes) && prefs.feed_notes.length > 0) {
      saveJson('cloudbook_feed_notes', prefs.feed_notes);
    }
    if (prefs.settings && typeof prefs.settings === 'object') {
      global.applyWorkspaceSettings?.(prefs.settings, { skipSave: true });
    }
    global.CloudBookRibbon?.applySyncedPreferences?.(prefs);
  }

  function applyNotificationsFromCloud(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return;
    const mapped = rows.map((r) => ({
      id: r.client_key || r.id,
      title: r.title || 'Notice',
      body: r.body || '',
      time: r.created_at ? new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
      unread: Boolean(r.is_unread)
    }));
    global.hydrateNotificationsFromCloud?.(mapped);
  }

  function applyDeletedNotesFromCloud(deletedRows) {
    if (!Array.isArray(deletedRows)) return;
    const mapped = deletedRows.map((n) => ({
      key: n.client_key,
      title: n.title || 'Untitled Note',
      folder: n.folder_name || 'My Notebook',
      date: n.note_date || '',
      time: n.note_time || '',
      isStarred: Boolean(n.is_starred),
      content: n.content || '',
      workspaceKey: n.workspace_key || 'ws-default',
      deletedAt: n.deleted_at ? new Date(n.deleted_at).getTime() : Date.now()
    }));
    saveJson('cloudbook_deleted_notes', mapped);
    global.CloudBookViewTab?.refreshDeletedNotes?.();
  }

  function collectSeedDataFromMemory() {
    const folders = [];
    document.querySelectorAll('#sidebarTreeScrollContainer .tree-folder-group').forEach((group, idx) => {
      const folderId = group.id.replace(/-group$/, '');
      const data = global.FOLDERS_DATA && global.FOLDERS_DATA[folderId];
      const titleEl = group.querySelector('.folder-header .truncate');
      folders.push({
        client_key: folderId,
        workspace_key: activeWorkspaceKey || 'ws-default',
        parent_client_key: getParentFolderKey(folderId),
        title: (data && data.title) || (titleEl ? titleEl.innerText.trim() : 'Folder'),
        is_starred: Boolean(data && data.isStarred),
        is_shared: Boolean(global.CloudBookNotionMenus?.isItemShared?.('folder', folderId)),
        sort_order: idx
      });
    });

    const notes = Object.keys(global.NOTES_DATA || {}).map((key) => buildNotePayload(key));
    return { workspaces: DEFAULT_WORKSPACES, folders, notes };
  }

  function buildNotePayload(noteKey) {
    const n = (global.NOTES_DATA && global.NOTES_DATA[noteKey]) || {};
    const folderId = getFolderClientKeyForNote(noteKey);
    const viewPrefs = loadJson(`cloudbook_view_prefs_${noteKey}`, { pageColor: '', ruleStyle: 'none' });
    const shareConfig = loadJson(`cloudbook_share_state_v1_${noteKey}`, {});
    const inkStrokes = loadJson(`cloudbook_ink_${noteKey}`, []);
    let notifyMode = 'Comments';
    try { notifyMode = localStorage.getItem(`cloudbook_page_notify_${noteKey}`) || 'Comments'; } catch (e) {}

    return {
      client_key: noteKey,
      workspace_key: activeWorkspaceKey || 'ws-default',
      folder_client_key: folderId,
      folder_name: n.folder || 'CS 204: Algorithms',
      title: n.title || 'Untitled Note',
      content: n.content || '',
      note_date: n.date || '',
      note_time: n.time || '',
      is_starred: Boolean(n.isStarred),
      is_shared: Boolean(global.CloudBookNotionMenus?.isItemShared?.('note', noteKey)),
      is_locked: Boolean(n.isLocked),
      share_config: shareConfig,
      ink_strokes: Array.isArray(inkStrokes) ? inkStrokes : [],
      page_color: viewPrefs.pageColor || '',
      rule_style: viewPrefs.ruleStyle || 'none',
      notify_mode: notifyMode
    };
  }

  async function refreshStorageMeter() {
    if (!currentUser || !global.CloudBookSupabase) return;
    const quotaBytes = global.CloudBookShared?.STORAGE_QUOTA_BYTES || 500 * 1024 * 1024;
    const assetBytes = await global.CloudBookSupabase.getStorageUsageBytes();
    let textBytes = 0;
    try {
      const mergedNotesByKey = Object.create(null);
      const canonical = (k, n) => ({
        key: String(k || n?.client_key || ''),
        title: String(n?.title || 'Untitled Note'),
        content: String(n?.content || ''),
        date: String(n?.date || n?.note_date || ''),
        time: String(n?.time || n?.note_time || ''),
        folder: String(n?.folder || n?.folder_name || '')
      });
      allNotesCache.forEach((n) => {
        if (n && n.client_key) mergedNotesByKey[n.client_key] = canonical(n.client_key, n);
      });
      if (global.NOTES_DATA && typeof global.NOTES_DATA === 'object') {
        Object.entries(global.NOTES_DATA).forEach(([k, n]) => {
          mergedNotesByKey[k] = canonical(k, n);
        });
      }
      const deletedNotes = loadJson('cloudbook_deleted_notes', []);
      textBytes = new Blob([
        JSON.stringify({
          workspaces: workspacesCache,
          folders: allFoldersCache,
          notes: Object.values(mergedNotesByKey),
          deletedNotes
        })
      ]).size;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith('cloudbook_versions_') || k.startsWith('cloudbook_ink_'))) {
          textBytes += new Blob([localStorage.getItem(k) || '']).size;
        }
      }
    } catch (e) {}
    const totalBytes = assetBytes + textBytes;
    const pct = Math.min(100, (totalBytes / quotaBytes) * 100);

    const usedText = document.getElementById('storageUsedText');
    const usedBar = document.getElementById('storageUsedBar');
    const percentText = document.getElementById('storagePercentText');

    if (usedText) {
      usedText.textContent = totalBytes >= 1024 * 1024
        ? `${(totalBytes / (1024 * 1024)).toFixed(1)} MB / 500 MB`
        : `${Math.max(1, Math.round(totalBytes / 1024))} KB / 500 MB`;
    }
    if (percentText) {
      percentText.textContent = `(${pct.toFixed(1)}% used)`;
    }
    if (usedBar) {
      usedBar.style.width = `${Math.max(0.8, pct).toFixed(1)}%`;
    }
  }

  async function hydrateSharedLinkPreviewIfNeeded() {
    const params = new URLSearchParams(global.location.search);
    const shareUuid = params.get('share');
    if (!shareUuid || !global.CloudBookSupabase) return false;

    const { data, error } = await global.CloudBookSupabase.fetchSharedNoteById(shareUuid);
    if (error || !data) return false;

    const key = data.client_key || `shared-${shareUuid}`;
    const safeSharedContent = typeof global.sanitizeNoteHtml === 'function'
      ? global.sanitizeNoteHtml(data.content || '', { strict: true })
      : '';
    if (global.NOTES_DATA) {
      global.NOTES_DATA[key] = {
        title: data.title || 'Shared Note',
        folder: data.folder_name || 'Shared Workspace',
        date: data.note_date || '',
        time: data.note_time || '',
        isStarred: false,
        isStrictSharedPreview: true,
        content: safeSharedContent
      };
    }
    if (Array.isArray(data.ink_strokes)) {
      saveJson(`cloudbook_ink_${key}`, data.ink_strokes);
    }
    saveJson(`cloudbook_view_prefs_${key}`, {
      pageColor: data.page_color || '',
      ruleStyle: data.rule_style || 'none'
    });
    if (typeof global.loadNote === 'function') {
      global.loadNote(key, { skipSave: true });
    }
    global.applyViewOnlyMode?.(true);
    global.showToast?.(`Viewing shared note: "${data.title || 'Shared Note'}"`);
    return true;
  }

  function setupRealtime(userId) {
    if (!global.CloudBookSupabase || realtimeChannel) return;
    const scheduleReload = () => {
      if (Date.now() < suppressRealtimeUntil) return;
      clearTimeout(realtimeRefreshTimer);
      realtimeRefreshTimer = setTimeout(() => {
        reloadFromCloud({ silent: true });
      }, 350);
    };
    realtimeChannel = global.CloudBookSupabase.subscribeToRealtime(userId, {
      onWorkspace: scheduleReload,
      onFolder: scheduleReload,
      onNote: scheduleReload,
      onPreferences: async () => {
        if (Date.now() < suppressRealtimeUntil) return;
        const { data } = await global.CloudBookSupabase.fetchPreferences();
        if (data) applyPreferencesFromCloud(data);
      },
      onNotification: async () => {
        if (Date.now() < suppressRealtimeUntil) return;
        const { data } = await global.CloudBookSupabase.fetchNotifications();
        if (data) applyNotificationsFromCloud(data);
      }
    });
  }

  async function reloadFromCloud(opts = {}) {
    if (!currentUser || !global.CloudBookSupabase) return false;
    const { workspaces, folders, notes, deletedNotes, preferences, notifications, error } =
      await global.CloudBookSupabase.fetchWorkspace();

    if (error) {
      if (isMissingSchemaError(error)) {
        schemaReady = false;
        updateAvatarAndModalUI(currentUser);
        if (!opts.silent) {
          global.showToast?.('Supabase Auth active — apply SQL migrations to enable cloud sync');
        }
      } else if (!opts.silent) {
        global.showToast?.(`Supabase sync error: ${error.message}`);
      }
      return false;
    }

    schemaReady = true;
    updateAvatarAndModalUI(currentUser);

    if (preferences && !opts.skipPrefs) {
      applyPreferencesFromCloud(preferences);
    }
    if (Array.isArray(notifications) && notifications.length > 0) {
      applyNotificationsFromCloud(notifications);
    }

    if (workspaces.length === 0 && folders.length === 0 && notes.length === 0) {
      const seed = collectSeedDataFromMemory();
      markLocalWrite();
      const { error: seedErr } = await global.CloudBookSupabase.seedWorkspace(seed.workspaces, seed.folders, seed.notes);
      if (!seedErr) {
        const fresh = await global.CloudBookSupabase.fetchWorkspace();
        workspacesCache = fresh.workspaces.length ? fresh.workspaces : [...DEFAULT_WORKSPACES];
        allFoldersCache = fresh.folders || [];
        allNotesCache = fresh.notes || [];
        applyRowMetadataToLocalStorage(allFoldersCache, allNotesCache);
        if (!opts.silent) global.showToast?.('Synced initial workspace to Supabase cloud');
      }
    } else {
      workspacesCache = workspaces.length ? workspaces : [...DEFAULT_WORKSPACES];
      allFoldersCache = folders;
      allNotesCache = notes;
      applyRowMetadataToLocalStorage(folders, notes);
      applyDeletedNotesFromCloud(deletedNotes);
    }

    if (!workspacesCache.some((w) => w.client_key === activeWorkspaceKey)) {
      activeWorkspaceKey = workspacesCache[0]?.client_key || 'ws-default';
    }

    syncWorkspacesToUiStorage(workspacesCache);
    renderWorkspaceTree(activeWorkspaceKey);

    const activeBody = document.getElementById('editableNoteBody');
    const activeTitle = document.getElementById('activeNoteTitle');
    const editingInProgress = opts.silent && ((activeBody && document.activeElement === activeBody) || (activeTitle && document.activeElement === activeTitle));
    if (!editingInProgress) {
      const params = new URLSearchParams(global.location.search);
      const urlKey = params.get('note');
      const savedKey = localStorage.getItem('cloudbook_active_note');
      const targetKey =
        (urlKey && global.NOTES_DATA?.[urlKey] && urlKey) ||
        (savedKey && global.NOTES_DATA?.[savedKey] && savedKey) ||
        Object.keys(global.NOTES_DATA || {})[0];
      if (targetKey && typeof global.loadNote === 'function') {
        global.loadNote(targetKey, { skipSave: true });
      }
    }

    await refreshStorageMeter();
    return true;
  }

  function saveGuestMultiWsCache() {
    if (currentUser) return;
    saveJson('cloudbook_guest_multiws_v1', {
      activeWorkspaceKey,
      workspaces: workspacesCache,
      folders: allFoldersCache,
      notes: allNotesCache
    });
  }

  function removeAuthGateOverlay() {
    const gate = document.getElementById('authGateOverlay');
    if (gate) gate.remove();
  }

  async function refreshCurrentProfile() {
    if (!currentUser || !global.CloudBookSupabase?.fetchProfile) return null;
    const { data } = await global.CloudBookSupabase.fetchProfile();
    if (data) currentProfile = data;
    updateAvatarAndModalUI(currentUser, currentProfile);
    global.CloudBookNotionMenus?.refreshIfOpen?.();
    return currentProfile;
  }

  async function init() {
    if (!global.CloudBookSupabase) {
      global.location.replace('auth.html');
      return;
    }

    const params = new URLSearchParams(global.location.search);
    const shareUuid = params.get('share');
    let user = null;
    try {
      const res = await global.CloudBookSupabase.getUser(true);
      user = res?.user || null;
    } catch (e) {
      user = null;
    }
    currentUser = user;

    if (!user) {
      if (shareUuid) {
        const loadedShare = await hydrateSharedLinkPreviewIfNeeded();
        if (loadedShare) {
          updateAvatarAndModalUI(null, null);
          removeAuthGateOverlay();
          return;
        }
      }
      global.location.replace('auth.html');
      return;
    }

    if (global.CloudBookSupabase.getClient) {
      try {
        const { data } = await global.CloudBookSupabase.getClient().auth.getSession();
        if (data?.session) global.CloudBookSupabase.upsertSignedAccount?.(data.session);
      } catch (e) {}
    }

    await Promise.all([refreshCurrentProfile(), reloadFromCloud()]);
    removeAuthGateOverlay();
    if (schemaReady) {
      setupRealtime(user.id);
    }
  }

  // --- Note & Folder Mutations ---
  async function persistNote(noteKey) {
    if (!noteKey) return true;
    const payload = buildNotePayload(noteKey);

    // Update local cache immediately even before response
    const idx = allNotesCache.findIndex((n) => n.client_key === noteKey);
    const cacheEntry = { ...(idx >= 0 ? allNotesCache[idx] : {}), ...payload };
    if (idx >= 0) allNotesCache[idx] = cacheEntry;
    else allNotesCache.push(cacheEntry);

    if (!currentUser || !schemaReady || !global.CloudBookSupabase) {
      saveGuestMultiWsCache();
      global.updateLocalStorageMeter?.();
      return true;
    }
    markLocalWrite();
    const { data, error } = await global.CloudBookSupabase.upsertNote(payload);
    if (error) {
      console.warn('Supabase note save failed:', error);
      return false;
    }
    if (data?.id) noteUuidByKey[noteKey] = data.id;
    refreshStorageMeter();
    return true;
  }

  async function persistNoteInk(noteKey, strokes) {
    if (!noteKey) return true;
    const idx = allNotesCache.findIndex((n) => n.client_key === noteKey);
    if (idx >= 0) allNotesCache[idx].ink_strokes = Array.isArray(strokes) ? strokes : [];
    return persistNote(noteKey);
  }

  async function persistFolder(folderId) {
    if (!folderId) return true;
    const folder = global.FOLDERS_DATA && global.FOLDERS_DATA[folderId];
    const shortId = String(folderId).replace(/^folder-/, '');
    const titleEl =
      document.getElementById(`folder-title-${shortId}`) ||
      document.querySelector(`#${folderId}-group .folder-header .truncate`);
    const title = (folder && folder.title) || (titleEl ? titleEl.innerText.trim() : 'Folder');
    const row = {
      client_key: folderId,
      workspace_key: activeWorkspaceKey || 'ws-default',
      parent_client_key: getParentFolderKey(folderId),
      title,
      is_starred: Boolean(folder && folder.isStarred),
      is_shared: Boolean(global.CloudBookNotionMenus?.isItemShared?.('folder', folderId)),
      sort_order: 0
    };

    const idx = allFoldersCache.findIndex((f) => f.client_key === folderId);
    if (idx >= 0) allFoldersCache[idx] = { ...allFoldersCache[idx], ...row };
    else allFoldersCache.push(row);

    if (!currentUser || !schemaReady || !global.CloudBookSupabase) {
      saveGuestMultiWsCache();
      global.updateLocalStorageMeter?.();
      return true;
    }
    markLocalWrite();
    const { error } = await global.CloudBookSupabase.upsertFolder(row);
    if (error) {
      console.warn('Supabase folder save failed:', error);
      return false;
    }
    return true;
  }

  async function removeNote(noteKey) {
    allNotesCache = allNotesCache.filter((n) => n.client_key !== noteKey);
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.softDeleteNote(noteKey);
    refreshStorageMeter();
  }

  async function restoreDeletedNote(noteKey) {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.restoreDeletedNote(noteKey);
    await reloadFromCloud({ silent: true, skipPrefs: true });
  }

  async function deleteNotePermanently(noteKey) {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.deleteNote(noteKey);
    refreshStorageMeter();
  }

  async function emptyDeletedNotes() {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.emptyDeletedNotes();
    refreshStorageMeter();
  }

  async function removeFolder(folderId) {
    allFoldersCache = allFoldersCache.filter((f) => f.client_key !== folderId);
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.deleteFolder(folderId);
  }

  // --- Multi-Workspace / Notebook Actions (100% Real & Savable) ---
  async function ensureStarterFolderForWorkspace(wsKey, wsName) {
    const hasFolders = allFoldersCache.some((f) => (f.workspace_key || 'ws-default') === wsKey);
    if (hasFolders) return;

    const folderId = `folder-${wsKey}-${Date.now()}`;
    const noteKey = `note-${wsKey}-${Date.now()}`;
    const dt = typeof global.buildFormattedDateTimeParts === 'function'
      ? global.buildFormattedDateTimeParts()
      : { date: '01 November 2026, Sunday', time: '09:00 AM' };

    const folderRow = {
      client_key: folderId,
      workspace_key: wsKey,
      parent_client_key: null,
      title: `${wsName} Notes`,
      is_starred: false,
      is_shared: false,
      sort_order: 0
    };
    const noteRow = {
      client_key: noteKey,
      workspace_key: wsKey,
      folder_client_key: folderId,
      folder_name: folderRow.title,
      title: `Welcome to ${wsName}`,
      content: `<p>Start capturing lossless notes in <strong>${escapeHtml(wsName)}</strong>. Press <kbd>/</kbd> or <kbd>Ctrl+Space</kbd> to insert blocks.</p>`,
      note_date: dt.date,
      note_time: dt.time,
      is_starred: false,
      is_shared: false
    };

    allFoldersCache.push(folderRow);
    allNotesCache.push(noteRow);

    if (currentUser && schemaReady && global.CloudBookSupabase) {
      markLocalWrite();
      await global.CloudBookSupabase.upsertFolder(folderRow);
      await global.CloudBookSupabase.upsertNote(noteRow);
    }
  }

  async function switchWorkspace(wsKeyOrName, opts = {}) {
    if (!wsKeyOrName) return false;
    if (!workspacesCache.length) {
      const localWs = loadJson('cloudbook_workspaces_v1', []);
      workspacesCache = localWs.length ? localWs.map((w, i) => ({
        client_key: w.client_key || w.id,
        name: w.name,
        color: w.color || '#a855f7',
        plan: w.plan || 'Free Plan',
        is_shared: Boolean(w.is_shared),
        sort_order: i
      })) : [...DEFAULT_WORKSPACES];
    }

    const found = workspacesCache.find((w) => w.client_key === wsKeyOrName || w.name === wsKeyOrName);
    if (!found) return false;

    const foldersObj = getFoldersObj();
    const notesObj = getNotesObj();

    // Ensure current workspace folders & notes are captured in cache before switching away
    if (!opts.skipCapture) {
      document.querySelectorAll('#sidebarTreeScrollContainer .tree-folder-group').forEach((group, idx) => {
        const folderId = group.getAttribute('data-folder-id') || group.id.replace(/-group$/, '');
        const fData = foldersObj[folderId];
        const titleEl = group.querySelector('.folder-header .truncate');
        const row = {
          client_key: folderId,
          workspace_key: activeWorkspaceKey || 'ws-default',
          parent_client_key: getParentFolderKey(folderId),
          title: (fData && fData.title) || (titleEl ? titleEl.innerText.trim() : 'Folder'),
          is_starred: Boolean(fData && fData.isStarred),
          is_shared: Boolean(global.CloudBookNotionMenus?.isItemShared?.('folder', folderId)),
          sort_order: idx
        };
        const fi = allFoldersCache.findIndex((x) => x.client_key === folderId);
        if (fi >= 0) allFoldersCache[fi] = { ...allFoldersCache[fi], ...row };
        else allFoldersCache.push(row);
      });

      Object.keys(notesObj).forEach((k) => {
        const p = buildNotePayload(k);
        const i = allNotesCache.findIndex((x) => x.client_key === k);
        if (i >= 0) allNotesCache[i] = { ...allNotesCache[i], ...p };
        else allNotesCache.push(p);
      });
    }

    activeWorkspaceKey = found.client_key;
    await ensureStarterFolderForWorkspace(found.client_key, found.name);

    syncWorkspacesToUiStorage(workspacesCache);
    renderWorkspaceTree(activeWorkspaceKey);

    const firstKey = Object.keys(notesObj)[0];
    if (firstKey && typeof global.loadNote === 'function') {
      global.loadNote(firstKey, { skipSave: true });
    }
    global.saveLocalWorkspace?.();
    if (!opts.skipSave) {
      persistPreferences({ active_workspace_key: activeWorkspaceKey, active_note_key: firstKey || '' });
    }
    saveGuestMultiWsCache();
    refreshStorageMeter();
    global.updateLocalStorageMeter?.();
    return true;
  }

  async function createWorkspace(name) {
    const clean = String(name || '').trim();
    if (!clean) return null;
    if (!workspacesCache.length) {
      workspacesCache = loadJson('cloudbook_workspaces_v1', DEFAULT_WORKSPACES).map((w, i) => ({
        client_key: w.client_key || w.id,
        name: w.name,
        color: w.color || '#a855f7',
        plan: w.plan || 'Free Plan',
        is_shared: Boolean(w.is_shared),
        sort_order: i
      }));
    }

    const key = 'ws-' + Date.now();
    const palette = ['#a855f7', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];
    const row = {
      client_key: key,
      name: clean,
      color: palette[workspacesCache.length % palette.length],
      plan: 'Free Plan',
      is_shared: false,
      sort_order: workspacesCache.length
    };
    workspacesCache.push(row);

    if (currentUser && schemaReady && global.CloudBookSupabase) {
      markLocalWrite();
      await global.CloudBookSupabase.upsertWorkspace(row);
    }

    await switchWorkspace(key);
    return row;
  }

  async function renameWorkspace(wsKeyOrName, newName) {
    const clean = String(newName || '').trim().slice(0, 120);
    if (!clean) return null;
    if (!workspacesCache.length) {
      workspacesCache = loadJson('cloudbook_workspaces_v1', DEFAULT_WORKSPACES).map((w, i) => ({
        client_key: w.client_key || w.id,
        name: w.name,
        color: w.color || '#a855f7',
        plan: w.plan || 'Free Plan',
        is_shared: Boolean(w.is_shared),
        sort_order: i
      }));
    }
    const ws = workspacesCache.find((w) => w.client_key === wsKeyOrName || w.name === wsKeyOrName);
    if (!ws) return null;
    ws.name = clean;
    syncWorkspacesToUiStorage(workspacesCache);
    if (activeWorkspaceKey === ws.client_key) {
      const nbEl = document.getElementById('currentNotebookName');
      if (nbEl) nbEl.innerText = clean;
      try { localStorage.setItem('cloudbook_active_notebook_v1', clean); } catch (e) {}
    }
    saveGuestMultiWsCache();
    if (currentUser && schemaReady && global.CloudBookSupabase) {
      markLocalWrite();
      await global.CloudBookSupabase.upsertWorkspace(ws);
    }
    return ws;
  }

  async function deleteWorkspace(wsKeyOrName) {
    if (!workspacesCache.length) {
      workspacesCache = loadJson('cloudbook_workspaces_v1', DEFAULT_WORKSPACES).map((w, i) => ({
        client_key: w.client_key || w.id,
        name: w.name,
        color: w.color || '#a855f7',
        plan: w.plan || 'Free Plan',
        is_shared: Boolean(w.is_shared),
        sort_order: i
      }));
    }
    if (workspacesCache.length <= 1) {
      return { ok: false, reason: 'last' };
    }
    const idx = workspacesCache.findIndex((w) => w.client_key === wsKeyOrName || w.name === wsKeyOrName);
    if (idx < 0) return { ok: false, reason: 'not_found' };
    const removed = workspacesCache[idx];
    const wsKey = removed.client_key;
    const wasActive = activeWorkspaceKey === wsKey;

    workspacesCache.splice(idx, 1);
    allFoldersCache = allFoldersCache.filter((f) => (f.workspace_key || 'ws-default') !== wsKey);
    allNotesCache = allNotesCache.filter((n) => (n.workspace_key || 'ws-default') !== wsKey);

    if (wasActive && workspacesCache[0]) {
      await switchWorkspace(workspacesCache[0].client_key, { skipCapture: true });
    } else {
      syncWorkspacesToUiStorage(workspacesCache);
    }
    saveGuestMultiWsCache();

    if (currentUser && schemaReady && global.CloudBookSupabase) {
      markLocalWrite();
      await global.CloudBookSupabase.deleteWorkspace(wsKey);
    }
    return { ok: true, removed };
  }

  async function persistWorkspaceShare(nameOrKey, isShared) {
    const ws = workspacesCache.find((w) => w.client_key === nameOrKey || w.name === nameOrKey);
    if (!ws) return;
    ws.is_shared = Boolean(isShared);
    syncWorkspacesToUiStorage(workspacesCache);
    if (currentUser && schemaReady && global.CloudBookSupabase) {
      markLocalWrite();
      await global.CloudBookSupabase.upsertWorkspace(ws);
    }
  }

  // --- Versions, Preferences, Notifications, Feedback ---
  async function syncVersionsForNote(noteKey) {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase || !noteKey) return null;
    const { data, error } = await global.CloudBookSupabase.fetchVersions(noteKey);
    if (error || !Array.isArray(data)) return null;
    const mapped = data.map((v) => ({
      id: v.version_client_key || v.id,
      ts: v.created_at ? new Date(v.created_at).getTime() : Date.now(),
      label: v.label || 'Snapshot',
      title: v.title || 'Untitled Note',
      content: v.content || '',
      words: v.words || 0,
      author: v.author_name || 'Author'
    }));
    saveJson(`cloudbook_versions_${noteKey}`, mapped);
    return mapped;
  }

  async function persistVersion(noteKey, entry) {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase || !noteKey || !entry) return;
    markLocalWrite();
    await global.CloudBookSupabase.upsertVersion({
      note_client_key: noteKey,
      version_client_key: entry.id || `v-${Date.now()}`,
      label: entry.label || 'Snapshot',
      title: entry.title || 'Untitled Note',
      content: entry.content || '',
      words: entry.words || 0,
      author_name: entry.author || 'Author'
    });
  }

  function persistPreferences(partial = {}) {
    pendingPrefPatch = { ...pendingPrefPatch, ...partial };
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    clearTimeout(prefFlushTimer);
    prefFlushTimer = setTimeout(async () => {
      const payload = { ...pendingPrefPatch };
      pendingPrefPatch = {};
      markLocalWrite();
      await global.CloudBookSupabase.upsertPreferences(payload);
    }, 300);
  }

  async function persistNotification(entry) {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase || !entry) return;
    markLocalWrite();
    await global.CloudBookSupabase.upsertNotification({
      client_key: entry.id,
      title: entry.title,
      body: entry.body,
      is_unread: Boolean(entry.unread)
    });
  }

  async function markNotificationRead(clientKey) {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.markNotificationRead(clientKey);
  }

  async function markAllNotificationsRead() {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.markAllNotificationsRead();
  }

  async function clearNotifications() {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) return;
    markLocalWrite();
    await global.CloudBookSupabase.clearNotifications();
  }

  async function submitFeedback(payload) {
    if (!global.CloudBookSupabase) return { error: new Error('Supabase SDK unavailable') };
    return global.CloudBookSupabase.submitFeedback(payload);
  }

  async function uploadAsset(fileOrBlob, fallbackName) {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) {
      return { publicUrl: null, error: null };
    }
    const res = await global.CloudBookSupabase.uploadAsset(fileOrBlob, fallbackName);
    if (!res.error) refreshStorageMeter();
    return res;
  }

  async function syncAllNow() {
    if (!currentUser || !schemaReady || !global.CloudBookSupabase) {
      global.saveLocalWorkspace?.();
      global.updateLocalStorageMeter?.();
      return false;
    }
    markLocalWrite();
    const noteKeys = Object.keys(global.NOTES_DATA || {});
    const folderKeys = Object.keys(global.FOLDERS_DATA || {});
    await Promise.all([
      ...folderKeys.map((fid) => persistFolder(fid)),
      ...noteKeys.map((nk) => persistNote(nk)),
      global.CloudBookSupabase.upsertPreferences({
        active_workspace_key: activeWorkspaceKey,
        active_note_key: global.currentActiveNoteKey || noteKeys[0] || 'avl-trees',
        theme: typeof global.currentTheme !== 'undefined' ? global.currentTheme : 'dark',
        recent_fonts: loadJson('cloudbook_recent_fonts_v1', ['Segoe UI Emoji', 'Calibri', 'Calibri Light']),
        feed_notes: loadJson('cloudbook_feed_notes', []),
        settings: loadJson('cloudbook_workspace_settings_v1', {
          losslessMedia: true,
          leftSidedCanvas: true,
          notionHoverOutline: true
        }),
        ...pendingPrefPatch
      })
    ]);
    pendingPrefPatch = {};
    await refreshStorageMeter();
    return true;
  }

  function getShareUrl(noteKey) {
    const uuid = noteUuidByKey[noteKey];
    if (uuid && global.CloudBookNotionMenus?.isItemShared?.('note', noteKey)) {
      return `${global.location.origin}/?share=${encodeURIComponent(uuid)}`;
    }
    return `${global.location.origin}/?note=${encodeURIComponent(noteKey)}`;
  }

  function getStats() {
    return {
      workspacesCount: workspacesCache.length || loadJson('cloudbook_workspaces_v1', DEFAULT_WORKSPACES).length,
      foldersCount: allFoldersCache.length || Object.keys(global.FOLDERS_DATA || {}).length,
      notesCount: allNotesCache.length || Object.keys(global.NOTES_DATA || {}).length
    };
  }

  function showAccountModalStatus(message, type = 'error') {
    const el = document.getElementById('accountModalStatus');
    if (!el) return;
    if (!message) {
      el.classList.add('hidden');
      el.textContent = '';
      return;
    }
    el.classList.remove('hidden');
    el.className = type === 'success'
      ? 'px-3 py-2 rounded-xl border text-[11.5px] font-medium bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
      : 'px-3 py-2 rounded-xl border text-[11.5px] font-medium bg-red-500/15 border-red-500/30 text-red-400';
    el.textContent = message;
  }

  function openAccountModal() {
    showAccountModalStatus('');
    updateAvatarAndModalUI(currentUser, currentProfile);
    document.getElementById('accountModal')?.classList.remove('hidden');
    if (currentUser) refreshCurrentProfile();
  }

  function closeAccountModal() {
    document.getElementById('accountModal')?.classList.add('hidden');
  }

  async function submitAccountProfileForm(e) {
    if (e) e.preventDefault();
    showAccountModalStatus('');
    if (!currentUser || !global.CloudBookSupabase?.updateProfile) return false;
    const full_name = document.getElementById('accountProfileNameInput')?.value?.trim() || '';
    const username = document.getElementById('accountProfileUsernameInput')?.value?.trim() || '';
    const btn = document.getElementById('accountSaveProfileBtn');
    if (btn) btn.disabled = true;
    const { data, error } = await global.CloudBookSupabase.updateProfile({ full_name, username });
    if (btn) btn.disabled = false;
    if (error) {
      showAccountModalStatus(error.message || 'Could not update profile.', 'error');
      return false;
    }
    if (data) currentProfile = data;
    const res = await global.CloudBookSupabase.getUser(true);
    if (res?.user) currentUser = res.user;
    updateAvatarAndModalUI(currentUser, currentProfile);
    global.CloudBookNotionMenus?.refreshIfOpen?.();
    showAccountModalStatus('Profile & username updated in Supabase.', 'success');
    global.showToast?.('Account profile saved');
    return false;
  }

  async function submitAccountPasswordForm(e) {
    if (e) e.preventDefault();
    showAccountModalStatus('');
    if (!currentUser || !global.CloudBookSupabase?.updatePassword) return false;
    const pw = document.getElementById('accountNewPasswordInput')?.value || '';
    const confirmPw = document.getElementById('accountConfirmPasswordInput')?.value || '';
    if (pw.length < 6) {
      showAccountModalStatus('New password must be at least 6 characters.', 'error');
      return false;
    }
    if (pw !== confirmPw) {
      showAccountModalStatus('Passwords do not match.', 'error');
      return false;
    }
    const btn = document.getElementById('accountUpdatePasswordBtn');
    if (btn) btn.disabled = true;
    const { error } = await global.CloudBookSupabase.updatePassword(pw);
    if (btn) btn.disabled = false;
    if (error) {
      showAccountModalStatus(error.message || 'Failed to update password.', 'error');
      return false;
    }
    const pwEl = document.getElementById('accountNewPasswordInput');
    const cEl = document.getElementById('accountConfirmPasswordInput');
    if (pwEl) pwEl.value = '';
    if (cEl) cEl.value = '';
    showAccountModalStatus('Password updated successfully.', 'success');
    global.showToast?.('Password updated');
    return false;
  }

  async function confirmAndDeleteAccount() {
    if (!currentUser || !global.CloudBookSupabase?.deleteAccount) return false;
    const confirmed = global.confirm(
      `Permanently delete your CloudBook account (${currentUser.email}) and all synced notebooks, folders, and notes? This cannot be undone.`
    );
    if (!confirmed) return false;
    const btn = document.getElementById('accountDeleteBtn');
    if (btn) btn.disabled = true;
    const { deleted, error } = await global.CloudBookSupabase.deleteAccount();
    if (btn) btn.disabled = false;
    if (error || !deleted) {
      showAccountModalStatus(error?.message || 'Unable to delete account.', 'error');
      return false;
    }
    try { localStorage.removeItem('cloudbook_active_note'); } catch (e) {}
    global.location.replace('auth.html');
    return true;
  }

  async function switchAccount(idOrEmail) {
    if (!global.CloudBookSupabase?.switchAccountSession) return { ok: false };
    const { user, error } = await global.CloudBookSupabase.switchAccountSession(idOrEmail);
    if (error || !user) {
      global.showToast?.(error?.message || 'Unable to switch account');
      return { ok: false, error };
    }
    if (realtimeChannel) {
      global.CloudBookSupabase.removeRealtimeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    currentUser = user;
    currentProfile = null;
    await Promise.all([refreshCurrentProfile(), reloadFromCloud()]);
    if (schemaReady) {
      setupRealtime(user.id);
    }
    global.CloudBookNotionMenus?.refreshIfOpen?.();
    return { ok: true, user };
  }

  function getSignedInAccounts() {
    return global.CloudBookSupabase?.getSignedInAccounts?.() || [];
  }

  async function handleSignOut() {
    if (realtimeChannel && global.CloudBookSupabase) {
      global.CloudBookSupabase.removeRealtimeChannel(realtimeChannel);
      realtimeChannel = null;
    }
    if (!global.CloudBookSupabase) return;
    await global.CloudBookSupabase.signOut();
    try { localStorage.removeItem('cloudbook_active_note'); } catch (e) {}
    global.location.href = 'auth.html';
  }

  global.CloudBookSync = {
    init,
    reloadFromCloud,
    syncAllNow,
    persistNote,
    persistNoteInk,
    persistFolder,
    removeNote,
    restoreDeletedNote,
    deleteNotePermanently,
    emptyDeletedNotes,
    removeFolder,
    createWorkspace,
    renameWorkspace,
    deleteWorkspace,
    switchWorkspace,
    persistWorkspaceShare,
    getWorkspaces: () => workspacesCache,
    getAllNotesCache: () => allNotesCache,
    getActiveWorkspaceKey: () => activeWorkspaceKey,
    syncVersionsForNote,
    persistVersion,
    persistPreferences,
    persistNotification,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    submitFeedback,
    uploadAsset,
    getShareUrl,
    getStats,
    getProfile: () => currentProfile,
    refreshCurrentProfile,
    openAccountModal,
    closeAccountModal,
    submitAccountProfileForm,
    submitAccountPasswordForm,
    confirmAndDeleteAccount,
    handleSignOut,
    getSignedInAccounts,
    switchAccount,
    refreshStorageMeter,
    isAuthenticated: () => Boolean(currentUser),
    isSchemaReady: () => Boolean(schemaReady)
  };
})(window);
