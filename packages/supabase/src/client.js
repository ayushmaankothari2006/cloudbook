/**
 * CloudBook Supabase Client & Full Data Sync Layer
 * Project: cloudbook (skngeodqgsiwykauvcsi)
 */
(function (global) {
  const SHARED_SUPABASE = global.CloudBookShared?.SUPABASE || {};
  const SUPABASE_URL = SHARED_SUPABASE.url || 'https://skngeodqgsiwykauvcsi.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = SHARED_SUPABASE.publishableKey || 'sb_publishable_3keVsjvae0XKNasnfGRNIQ_L0ACpwho';
  const STORAGE_BUCKET = SHARED_SUPABASE.storageBucket || 'cloudbook-assets';

  const STORAGE_SIGNED_ACCOUNTS = 'cloudbook_signed_accounts_v1';
  const STORAGE_SESSION_ONLY_FLAG = 'cloudbook_session_only';
  const USERNAME_RE = /^[a-z0-9_.-]{3,32}$/i;
  let clientInstance = null;
  let clientStorageMode = null;
  let cachedUser = null;
  let authListenerBound = false;

  function normalizeUsername(raw) {
    return String(raw || '').trim().toLowerCase();
  }

  function isValidUsername(raw) {
    return USERNAME_RE.test(normalizeUsername(raw));
  }

  function isSessionOnlyMode() {
    try {
      return global.sessionStorage?.getItem(STORAGE_SESSION_ONLY_FLAG) === '1';
    } catch (e) {
      return false;
    }
  }

  function readSignedAccounts() {
    try {
      const raw = global.localStorage?.getItem(STORAGE_SIGNED_ACCOUNTS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.filter((a) => a && a.email);
      }
    } catch (e) {}
    return [];
  }

  function writeSignedAccounts(list) {
    try {
      global.localStorage?.setItem(STORAGE_SIGNED_ACCOUNTS, JSON.stringify(list));
    } catch (e) {}
  }

  function upsertSignedAccount(session) {
    const user = session?.user;
    if (!user || !user.email) return null;
    const sessionOnly = isSessionOnlyMode();
    const entry = {
      id: user.id || user.email,
      email: user.email,
      username: normalizeUsername(user.user_metadata?.username || ''),
      name: user.user_metadata?.full_name || user.user_metadata?.name || user.user_metadata?.username || user.email.split('@')[0] || 'CloudBook User',
      access_token: sessionOnly ? '' : (session.access_token || ''),
      refresh_token: sessionOnly ? '' : (session.refresh_token || ''),
      lastUsedAt: Date.now()
    };
    const accounts = readSignedAccounts().filter(
      (a) => a.id !== entry.id && String(a.email).toLowerCase() !== String(entry.email).toLowerCase()
    );
    accounts.unshift(entry);
    writeSignedAccounts(accounts.slice(0, 10));
    return entry;
  }

  function removeSignedAccount(idOrEmail) {
    if (!idOrEmail) return;
    const target = String(idOrEmail).toLowerCase();
    const filtered = readSignedAccounts().filter(
      (a) => String(a.id).toLowerCase() !== target && String(a.email).toLowerCase() !== target
    );
    writeSignedAccounts(filtered);
  }

  function getSignedInAccounts() {
    return readSignedAccounts().map((a) => ({
      id: a.id,
      email: a.email,
      username: a.username || '',
      name: a.name,
      hasSession: Boolean(a.access_token && a.refresh_token),
      lastUsedAt: a.lastUsedAt || 0
    }));
  }

  async function switchAccountSession(idOrEmail) {
    const client = getClient();
    if (!client) return { user: null, error: new Error('Supabase SDK not loaded') };
    const target = String(idOrEmail || '').toLowerCase();
    const acc = readSignedAccounts().find(
      (a) => String(a.id).toLowerCase() === target || String(a.email).toLowerCase() === target
    );
    if (!acc || !acc.access_token || !acc.refresh_token) {
      return { user: null, error: new Error('Saved session unavailable for this account. Please sign in again.') };
    }
    const { data, error } = await client.auth.setSession({
      access_token: acc.access_token,
      refresh_token: acc.refresh_token
    });
    if (error || !data?.session?.user) {
      return { user: null, error: error || new Error('Could not switch account session') };
    }
    cachedUser = data.session.user;
    upsertSignedAccount(data.session);
    return { user: data.session.user, session: data.session, error: null };
  }

  function getClient() {
    const sessionOnly = isSessionOnlyMode();
    const targetMode = sessionOnly ? 'session' : 'local';
    if (clientInstance && clientStorageMode === targetMode) return clientInstance;
    if (!global.supabase || typeof global.supabase.createClient !== 'function') {
      return null;
    }
    const authStorage = sessionOnly ? global.sessionStorage : global.localStorage;
    clientInstance = global.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: authStorage
      }
    });
    clientStorageMode = targetMode;
    authListenerBound = false;
    if (!authListenerBound && clientInstance.auth?.onAuthStateChange) {
      authListenerBound = true;
      clientInstance.auth.onAuthStateChange((_event, session) => {
        cachedUser = session?.user || null;
        if (session?.user) upsertSignedAccount(session);
      });
    }
    return clientInstance;
  }

  async function getUser(forceRefresh = false) {
    const client = getClient();
    if (!client) return { user: null, error: new Error('Supabase SDK not loaded') };
    if (!forceRefresh && cachedUser) {
      return { user: cachedUser, error: null };
    }
    const { data, error } = await client.auth.getUser();
    cachedUser = data?.user || null;
    return { user: cachedUser, error };
  }

  async function checkUsernameAvailable(username) {
    const clean = normalizeUsername(username);
    if (!USERNAME_RE.test(clean)) {
      return {
        available: false,
        reason: 'Username must be 3-32 characters using letters, numbers, dots, underscores, or hyphens.'
      };
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/functions/v1/account-auth`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'check_username', username: clean })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { available: false, reason: json.error || 'Could not verify username.' };
      }
      return { available: Boolean(json.available), reason: json.reason || '' };
    } catch (e) {
      return { available: false, reason: 'Unable to check username availability right now.' };
    }
  }

  async function signUp({ name, username, email, password }) {
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };
    const cleanUsername = normalizeUsername(username);
    if (cleanUsername && !USERNAME_RE.test(cleanUsername)) {
      return {
        data: null,
        error: new Error('Username must be 3-32 characters using letters, numbers, dots, underscores, or hyphens.')
      };
    }
    if (cleanUsername) {
      const check = await checkUsernameAvailable(cleanUsername);
      if (!check.available) {
        return { data: null, error: new Error(check.reason || 'Username is already taken.') };
      }
    }
    const res = await client.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name || '', username: cleanUsername || undefined },
        emailRedirectTo: `${global.location.origin}/index.html`
      }
    });
    if (res?.data?.user && !res?.data?.session && Array.isArray(res.data.user.identities) && res.data.user.identities.length === 0) {
      return { data: null, error: new Error('An account with this email already exists. Please log in.') };
    }
    if (res?.data?.user) cachedUser = res.data.user;
    return res;
  }

  async function signIn({ identifier, email, password, remember = true }) {
    try {
      if (!remember) sessionStorage.setItem(STORAGE_SESSION_ONLY_FLAG, '1');
      else sessionStorage.removeItem(STORAGE_SESSION_ONLY_FLAG);
    } catch (e) {}
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };

    const rawId = String(identifier || email || '').trim();
    if (!rawId || !password) {
      return { data: null, error: new Error('Please enter both your username/email and password.') };
    }

    if (rawId.includes('@')) {
      const res = await client.auth.signInWithPassword({ email: rawId.toLowerCase(), password });
      if (res?.data?.user) cachedUser = res.data.user;
      return res;
    }

    try {
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/account-auth`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'login', identifier: normalizeUsername(rawId), password })
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json?.session?.access_token || !json?.session?.refresh_token) {
        const err = new Error(json?.error || 'Invalid username or password.');
        if (json?.code) err.code = json.code;
        if (json?.email) err.email = json.email;
        return { data: null, error: err };
      }
      const { data, error } = await client.auth.setSession({
        access_token: json.session.access_token,
        refresh_token: json.session.refresh_token
      });
      if (error) return { data: null, error };
      if (data?.user) cachedUser = data.user;
      if (data?.session) upsertSignedAccount(data.session);
      return { data, error: null };
    } catch (e) {
      return { data: null, error: new Error('Unable to reach authentication server.') };
    }
  }

  async function fetchProfile() {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };
    return client
      .from('profiles')
      .select('id, email, full_name, username, avatar_url, created_at, updated_at')
      .eq('id', user.id)
      .maybeSingle();
  }

  async function updateProfile({ full_name, username }) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: new Error('Not signed in') };

    const cleanName = String(full_name ?? '').trim();
    const cleanUsername = normalizeUsername(username);
    if (cleanUsername && !USERNAME_RE.test(cleanUsername)) {
      return {
        data: null,
        error: new Error('Username must be 3-32 characters using letters, numbers, dots, underscores, or hyphens.')
      };
    }

    const row = {
      id: user.id,
      email: user.email || '',
      full_name: cleanName,
      username: cleanUsername || null
    };

    const { data: profData, error: profErr } = await client
      .from('profiles')
      .upsert(row, { onConflict: 'id' })
      .select('id, email, full_name, username, avatar_url, created_at, updated_at')
      .single();

    if (profErr) {
      if (profErr.code === '23505' || /unique|duplicate/i.test(profErr.message || '')) {
        return { data: null, error: new Error('That username is already taken. Please choose another.') };
      }
      return { data: null, error: profErr };
    }

    const { data: authData, error: authErr } = await client.auth.updateUser({
      data: {
        full_name: cleanName,
        username: cleanUsername || null
      }
    });
    if (authErr) {
      return { data: profData, error: authErr };
    }
    if (authData?.user) {
      cachedUser = authData.user;
      const { data: sessData } = await client.auth.getSession();
      if (sessData?.session) upsertSignedAccount(sessData.session);
    }
    return { data: profData, error: null };
  }

  async function deleteAccount() {
    const client = getClient();
    if (!client) return { deleted: false, error: new Error('Supabase SDK not loaded') };
    const { data: sessData } = await client.auth.getSession();
    const accessToken = sessData?.session?.access_token;
    const prevId = cachedUser?.id || cachedUser?.email;
    if (!accessToken) {
      return { deleted: false, error: new Error('Active session required to delete account.') };
    }
    try {
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/account-delete`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok || !json?.deleted) {
        return { deleted: false, error: new Error(json?.error || 'Could not delete account.') };
      }
      if (prevId) removeSignedAccount(prevId);
      cachedUser = null;
      try { global.sessionStorage?.removeItem(STORAGE_SESSION_ONLY_FLAG); } catch (e) {}
      try { await client.auth.signOut(); } catch (e) {}
      return { deleted: true, error: null };
    } catch (e) {
      return { deleted: false, error: new Error('Unable to delete account right now.') };
    }
  }

  async function updatePassword(newPassword) {
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };
    return client.auth.updateUser({ password: newPassword });
  }

  async function verifyEmailOtp({ email, token }) {
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };
    const res = await client.auth.verifyOtp({ email, token, type: 'signup' });
    if (res?.data?.user) cachedUser = res.data.user;
    return res;
  }

  async function resendSignupOtp(email) {
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };
    return client.auth.resend({ type: 'signup', email });
  }

  async function signInWithGoogle() {
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };
    return client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${global.location.origin}/index.html`
      }
    });
  }

  async function resetPassword(email) {
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };
    return client.auth.resetPasswordForEmail(email, {
      redirectTo: `${global.location.origin}/auth.html`
    });
  }

  async function signOut(opts = {}) {
    const client = getClient();
    const prevId = cachedUser?.id || cachedUser?.email;
    cachedUser = null;
    try { global.sessionStorage?.removeItem(STORAGE_SESSION_ONLY_FLAG); } catch (e) {}
    if (!opts.preserveAccounts && prevId) {
      removeSignedAccount(prevId);
    }
    if (!client) return { error: null };
    return client.auth.signOut();
  }

  // --- Workspaces / Notebooks ---
  async function fetchWorkspaces() {
    const client = getClient();
    if (!client) return { data: [], error: new Error('Supabase SDK not loaded') };
    return client
      .from('workspaces')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });
  }

  async function upsertWorkspace(ws) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };

    return client
      .from('workspaces')
      .upsert(
        {
          user_id: user.id,
          client_key: ws.client_key,
          name: ws.name || 'My Notebook',
          color: ws.color || '#a855f7',
          plan: ws.plan || 'Free Plan',
          is_shared: Boolean(ws.is_shared),
          sort_order: Number.isFinite(ws.sort_order) ? ws.sort_order : 0
        },
        { onConflict: 'user_id,client_key' }
      )
      .select()
      .single();
  }

  async function deleteWorkspace(clientKey) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    await client.from('notes').delete().eq('user_id', user.id).eq('workspace_key', clientKey);
    await client.from('folders').delete().eq('user_id', user.id).eq('workspace_key', clientKey);
    return client.from('workspaces').delete().eq('user_id', user.id).eq('client_key', clientKey);
  }

  // --- Full Workspace Hydrate (Workspaces + Folders + Notes + Trash + Preferences + Notifications) ---
  async function fetchWorkspace() {
    const client = getClient();
    if (!client) {
      return {
        workspaces: [], folders: [], notes: [], deletedNotes: [],
        preferences: null, notifications: [], error: new Error('Supabase SDK not loaded')
      };
    }

    const [wsRes, foldersRes, notesRes, prefsRes, notifRes] = await Promise.all([
      client.from('workspaces').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
      client.from('folders').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
      client.from('notes').select('*').order('created_at', { ascending: true }),
      client.from('user_preferences').select('*').maybeSingle(),
      client.from('notifications').select('*').order('created_at', { ascending: false }).limit(50)
    ]);

    const allNotes = notesRes.data || [];
    const notes = allNotes.filter((n) => !n.deleted_at);
    const deletedNotes = allNotes.filter((n) => Boolean(n.deleted_at));

    const firstError = wsRes.error || foldersRes.error || notesRes.error || prefsRes.error || notifRes.error || null;

    return {
      workspaces: wsRes.data || [],
      folders: foldersRes.data || [],
      notes,
      deletedNotes,
      preferences: prefsRes.data || null,
      notifications: notifRes.data || [],
      error: firstError
    };
  }

  async function fetchSharedNoteById(noteId) {
    const client = getClient();
    if (!client || !noteId) return { data: null, error: null };
    return client
      .from('notes')
      .select('id, client_key, folder_name, title, content, note_date, note_time, page_color, rule_style, ink_strokes, is_shared, share_config, updated_at')
      .eq('id', noteId)
      .is('deleted_at', null)
      .eq('is_shared', true)
      .maybeSingle();
  }

  async function upsertFolder(folder) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };

    return client
      .from('folders')
      .upsert(
        {
          user_id: user.id,
          client_key: folder.client_key,
          workspace_key: folder.workspace_key || 'ws-default',
          parent_client_key: folder.parent_client_key || null,
          title: folder.title,
          is_starred: Boolean(folder.is_starred),
          is_shared: Boolean(folder.is_shared),
          sort_order: Number.isFinite(folder.sort_order) ? folder.sort_order : 0
        },
        { onConflict: 'user_id,client_key' }
      )
      .select()
      .single();
  }

  async function deleteFolder(clientKey) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('folders')
      .delete()
      .eq('user_id', user.id)
      .eq('client_key', clientKey);
  }

  async function upsertNote(note) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };

    const row = {
      user_id: user.id,
      client_key: note.client_key,
      workspace_key: note.workspace_key || 'ws-default',
      folder_client_key: note.folder_client_key || 'folder-cs204',
      folder_name: note.folder_name || 'CS 204: Algorithms',
      title: note.title || 'Untitled Note',
      content: note.content || '',
      note_date: note.note_date || '',
      note_time: note.note_time || '',
      is_starred: Boolean(note.is_starred),
      is_shared: Boolean(note.is_shared),
      is_locked: Boolean(note.is_locked),
      share_config: note.share_config && typeof note.share_config === 'object' ? note.share_config : {},
      ink_strokes: Array.isArray(note.ink_strokes) ? note.ink_strokes : [],
      page_color: note.page_color || '',
      rule_style: note.rule_style || 'none',
      notify_mode: note.notify_mode || 'Comments',
      deleted_at: note.deleted_at || null
    };

    return client
      .from('notes')
      .upsert(row, { onConflict: 'user_id,client_key' })
      .select()
      .single();
  }

  async function softDeleteNote(clientKey) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('notes')
      .update({ deleted_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('client_key', clientKey);
  }

  async function restoreDeletedNote(clientKey) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('notes')
      .update({ deleted_at: null })
      .eq('user_id', user.id)
      .eq('client_key', clientKey);
  }

  async function deleteNote(clientKey) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('notes')
      .delete()
      .eq('user_id', user.id)
      .eq('client_key', clientKey);
  }

  async function emptyDeletedNotes() {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('notes')
      .delete()
      .eq('user_id', user.id)
      .not('deleted_at', 'is', null);
  }

  async function seedWorkspace(workspaces, folders, notes) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    if (Array.isArray(workspaces) && workspaces.length > 0) {
      const wsRows = workspaces.map((w, idx) => ({
        user_id: user.id,
        client_key: w.client_key,
        name: w.name,
        color: w.color || '#a855f7',
        plan: w.plan || 'Free Plan',
        is_shared: Boolean(w.is_shared),
        sort_order: Number.isFinite(w.sort_order) ? w.sort_order : idx
      }));
      const wRes = await client.from('workspaces').upsert(wsRows, { onConflict: 'user_id,client_key' });
      if (wRes.error) return wRes;
    }

    const folderRows = (folders || []).map((f, idx) => ({
      user_id: user.id,
      client_key: f.client_key,
      workspace_key: f.workspace_key || 'ws-default',
      parent_client_key: f.parent_client_key || null,
      title: f.title,
      is_starred: Boolean(f.is_starred),
      is_shared: Boolean(f.is_shared),
      sort_order: idx
    }));

    const noteRows = (notes || []).map((n) => ({
      user_id: user.id,
      client_key: n.client_key,
      workspace_key: n.workspace_key || 'ws-default',
      folder_client_key: n.folder_client_key || 'folder-cs204',
      folder_name: n.folder_name || 'CS 204: Algorithms',
      title: n.title,
      content: n.content || '',
      note_date: n.note_date || '',
      note_time: n.note_time || '',
      is_starred: Boolean(n.is_starred),
      is_shared: Boolean(n.is_shared),
      is_locked: Boolean(n.is_locked),
      share_config: n.share_config || {},
      ink_strokes: Array.isArray(n.ink_strokes) ? n.ink_strokes : [],
      page_color: n.page_color || '',
      rule_style: n.rule_style || 'none',
      notify_mode: n.notify_mode || 'Comments'
    }));

    if (folderRows.length > 0) {
      const fRes = await client.from('folders').upsert(folderRows, { onConflict: 'user_id,client_key' });
      if (fRes.error) return fRes;
    }
    if (noteRows.length > 0) {
      const nRes = await client.from('notes').upsert(noteRows, { onConflict: 'user_id,client_key' });
      if (nRes.error) return nRes;
    }
    return { error: null };
  }

  // --- Note Versions ---
  async function fetchVersions(noteClientKey) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: [], error: null };

    return client
      .from('note_versions')
      .select('*')
      .eq('user_id', user.id)
      .eq('note_client_key', noteClientKey)
      .order('created_at', { ascending: false })
      .limit(25);
  }

  async function upsertVersion(version) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };

    return client
      .from('note_versions')
      .upsert(
        {
          user_id: user.id,
          note_client_key: version.note_client_key,
          version_client_key: version.version_client_key,
          label: version.label || 'Snapshot',
          title: version.title || 'Untitled Note',
          content: version.content || '',
          words: Number(version.words) || 0,
          author_name: version.author_name || 'Author'
        },
        { onConflict: 'user_id,version_client_key' }
      )
      .select()
      .single();
  }

  // --- User Preferences ---
  async function fetchPreferences() {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };

    return client
      .from('user_preferences')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();
  }

  async function upsertPreferences(prefs) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };

    return client
      .from('user_preferences')
      .upsert(
        { user_id: user.id, ...prefs },
        { onConflict: 'user_id' }
      )
      .select()
      .single();
  }

  // --- Notifications ---
  async function fetchNotifications() {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: [], error: null };

    return client
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
  }

  async function upsertNotification(n) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { data: null, error: null };

    return client
      .from('notifications')
      .upsert(
        {
          user_id: user.id,
          client_key: n.client_key,
          title: n.title || 'Notice',
          body: n.body || '',
          is_unread: n.is_unread !== false
        },
        { onConflict: 'user_id,client_key' }
      )
      .select()
      .single();
  }

  async function markNotificationRead(clientKey) {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('notifications')
      .update({ is_unread: false })
      .eq('user_id', user.id)
      .eq('client_key', clientKey);
  }

  async function markAllNotificationsRead() {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('notifications')
      .update({ is_unread: false })
      .eq('user_id', user.id)
      .eq('is_unread', true);
  }

  async function clearNotifications() {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return { error: null };

    return client
      .from('notifications')
      .delete()
      .eq('user_id', user.id);
  }

  // --- Feedback ---
  async function submitFeedback({ kind = 'like', message = '', page_url = '' }) {
    const client = getClient();
    if (!client) return { data: null, error: new Error('Supabase SDK not loaded') };
    const { user } = await getUser();

    return client
      .from('feedback_submissions')
      .insert({
        user_id: user ? user.id : null,
        kind,
        message: String(message || '').trim(),
        page_url: page_url || global.location?.href || ''
      });
  }

  // --- Storage Assets ---
  async function uploadAsset(fileOrBlob, fallbackName = 'attachment.bin') {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) {
      return { publicUrl: null, path: null, error: new Error('Not authenticated') };
    }

    const rawName = (fileOrBlob && fileOrBlob.name) || fallbackName;
    const safeName = String(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${user.id}/${Date.now()}-${safeName}`;
    const opts = { cacheControl: '3600', upsert: false };
    if (fileOrBlob?.type) opts.contentType = fileOrBlob.type;

    const { error: uploadErr } = await client.storage
      .from(STORAGE_BUCKET)
      .upload(path, fileOrBlob, opts);

    if (uploadErr) {
      return { publicUrl: null, path: null, error: uploadErr };
    }

    const { data } = client.storage.from(STORAGE_BUCKET).getPublicUrl(path);
    return { publicUrl: data?.publicUrl || null, path, error: null };
  }

  async function getStorageUsageBytes() {
    const client = getClient();
    const { user } = await getUser();
    if (!client || !user) return 0;

    let bucketBytes = 0;
    try {
      const { data, error } = await client.storage.from(STORAGE_BUCKET).list(user.id, { limit: 1000 });
      if (!error && Array.isArray(data)) {
        bucketBytes = data.reduce((sum, item) => sum + (item.metadata?.size || 0), 0);
      }
    } catch (e) {}

    return bucketBytes;
  }

  // --- Realtime Subscription ---
  function subscribeToRealtime(userId, handlers = {}) {
    const client = getClient();
    if (!client || !userId) return null;

    const filter = `user_id=eq.${userId}`;
    const channel = client
      .channel(`cloudbook-sync-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workspaces', filter }, (p) => handlers.onWorkspace?.(p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'folders', filter }, (p) => handlers.onFolder?.(p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes', filter }, (p) => handlers.onNote?.(p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_preferences', filter }, (p) => handlers.onPreferences?.(p))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter }, (p) => handlers.onNotification?.(p))
      .subscribe();

    return channel;
  }

  function removeRealtimeChannel(channel) {
    const client = getClient();
    if (client && channel) {
      try { client.removeChannel(channel); } catch (e) {}
    }
  }

  global.CloudBookSupabase = {
    url: SUPABASE_URL,
    publishableKey: SUPABASE_PUBLISHABLE_KEY,
    isValidUsername,
    normalizeUsername,
    checkUsernameAvailable,
    getClient,
    getUser,
    signUp,
    signIn,
    fetchProfile,
    updateProfile,
    deleteAccount,
    verifyEmailOtp,
    resendSignupOtp,
    signInWithGoogle,
    resetPassword,
    updatePassword,
    signOut,
    getSignedInAccounts,
    upsertSignedAccount,
    removeSignedAccount,
    switchAccountSession,
    fetchWorkspaces,
    upsertWorkspace,
    deleteWorkspace,
    fetchWorkspace,
    fetchSharedNoteById,
    upsertFolder,
    deleteFolder,
    upsertNote,
    softDeleteNote,
    restoreDeletedNote,
    deleteNote,
    emptyDeletedNotes,
    seedWorkspace,
    fetchVersions,
    upsertVersion,
    fetchPreferences,
    upsertPreferences,
    fetchNotifications,
    upsertNotification,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    submitFeedback,
    uploadAsset,
    getStorageUsageBytes,
    subscribeToRealtime,
    removeRealtimeChannel
  };
})(window);
