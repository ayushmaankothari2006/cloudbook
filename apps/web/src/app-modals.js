    function handleNoteMenuAction(action, event) {
      if (action === 'moveTo') {
        openContextMenuMovePicker(event);
        return;
      }
      const target = currentContextMenuTarget;
      closeContextMenu();
      if (!target || target.type !== 'note') return;

      if (action === 'share') {
        openShareModal({ kind: 'note', key: target.key, title: target.title, anchorRect: target.anchorRect });
      } else if (action === 'toggleStar') {
        toggleStarNote(target.key);
      } else if (action === 'toggleShare') {
        window.CloudBookNotionMenus?.toggleSharedItem?.('note', target.key);
      } else if (action === 'rename') {
        const note = NOTES_DATA[target.key];
        const newTitle = prompt(`Rename note "${target.title}" to:`, target.title);
        if (newTitle && newTitle.trim()) {
          note.title = newTitle.trim();
          const itemEl = document.getElementById(`note-item-${target.key}`)
            || document.querySelector(`.note-tree-item[data-note-key="${target.key}"]`);
          if (itemEl) {
            const span = itemEl.querySelector('.note-title-span') || itemEl.querySelector('span');
            if (span) span.innerText = newTitle.trim();
          }
          if (currentActiveNoteKey === target.key) {
            document.getElementById('activeNoteTitle').innerText = newTitle.trim();
            const bNote = document.getElementById('breadcrumbNote');
            if (bNote) bNote.innerText = `${newTitle.trim()}.note`;
          }
          saveLocalWorkspace();
          window.CloudBookNotionMenus?.refreshIfOpen?.();
          window.CloudBookSync?.persistNote(target.key);
          showToast(`Renamed note to "${newTitle.trim()}"`);
        }
      } else if (action === 'duplicate') {
        const orig = NOTES_DATA[target.key];
        if (!orig) return;
        const dupKey = 'custom-' + Date.now();
        const dupTitle = `${orig.title} (Copy)`;
        NOTES_DATA[dupKey] = {
          title: dupTitle,
          folder: orig.folder,
          date: orig.date,
          time: orig.time,
          isStarred: false,
          content: orig.content
        };
        const origItem = document.querySelector(`.note-tree-item[data-note-key="${target.key}"]`)
          || document.getElementById(`note-item-${target.key}`);
        const parent = origItem ? origItem.parentElement : document.getElementById('folder-cs204-children');
        if (parent) {
          const dupEl = createNoteTreeElement(dupKey, NOTES_DATA[dupKey]);
          parent.appendChild(dupEl);
        }
        loadNote(dupKey);
        saveLocalWorkspace();
        updateLocalStorageMeter();
        window.CloudBookSync?.persistNote(dupKey);
        showToast(`Duplicated note as "${dupTitle}"`);
      } else if (action === 'copyLink') {
        const url = `${window.location.origin}/?note=${encodeURIComponent(target.key)}`;
        navigator.clipboard?.writeText(url).catch(() => {});
        showToast(`Link copied to clipboard!`);
      } else if (action === 'delete') {
        if (confirm(`Are you sure you want to delete note "${target.title}"?`)) {
          window.CloudBookRibbonTabs?.handleNoteDeleted?.(target.key, NOTES_DATA[target.key]);
          const itemEl = document.querySelector(`.note-tree-item[data-note-key="${target.key}"]`)
            || document.getElementById(`note-item-${target.key}`);
          if (itemEl) itemEl.remove();
          delete NOTES_DATA[target.key];
          window.CloudBookSync?.removeNote(target.key);
          updateAllFolderIcons();
          saveLocalWorkspace();
          updateLocalStorageMeter();
          showToast(`Deleted note "${target.title}"`);
          if (currentActiveNoteKey === target.key) {
            const remainingKeys = Object.keys(NOTES_DATA);
            if (remainingKeys.length > 0) {
              loadNote(remainingKeys[0], { skipSave: true });
            }
          }
        }
      }
    }

    // Modal & Toast Controls
    function showToast(message) {
      const toast = document.getElementById('appToast');
      const toastText = document.getElementById('appToastText');
      if (!toast || !toastText) return;
      toastText.innerText = message;
      toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-3');
      toast.classList.add('opacity-100', 'translate-y-0');
      setTimeout(() => {
        toast.classList.remove('opacity-100', 'translate-y-0');
        toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-3');
      }, 2500);
    }

    function openAiAssistant() {
      window.open('https://www.chatgpt.com', '_blank', 'noopener,noreferrer');
    }

    const NOTIFICATION_STORAGE_KEY = 'cloudbook_notifications_v1';
    let notificationItems = (() => {
      try {
        const raw = localStorage.getItem(NOTIFICATION_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        }
      } catch (e) {}
      return [
        { id: 'n1', title: 'Workspace synced', body: 'All notes & ink strokes saved cleanly.', time: 'Just now', unread: true },
        { id: 'n2', title: 'Sharing ready', body: 'Invite collaborators or publish a link from Share.', time: 'Today', unread: true }
      ];
    })();

    function saveNotificationsState() {
      try { localStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(notificationItems)); } catch (e) {}
      const badge = document.getElementById('notificationsBadge');
      if (badge) badge.classList.toggle('hidden', !notificationItems.some((n) => n.unread));
    }

    function pushAppNotification(title, body) {
      const entry = {
        id: 'n-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        title: String(title || 'Notice'),
        body: String(body || ''),
        time: 'Just now',
        unread: true
      };
      notificationItems.unshift(entry);
      if (notificationItems.length > 25) notificationItems = notificationItems.slice(0, 25);
      saveNotificationsState();
      renderNotificationsList();
      window.CloudBookSync?.persistNotification?.(entry);
    }

    function hydrateNotificationsFromCloud(list) {
      if (!Array.isArray(list)) return;
      notificationItems = list.slice(0, 25);
      saveNotificationsState();
      if (!document.getElementById('notificationsPopover')?.classList.contains('hidden')) {
        renderNotificationsList();
      }
    }
    window.hydrateNotificationsFromCloud = hydrateNotificationsFromCloud;

    function notifyUnderDevelopment(featureName, customMessage) {
      const msg = customMessage || `${featureName} is currently under development.`;
      showToast(msg);
      pushAppNotification('Under Development', msg);
    }

    window.pushAppNotification = pushAppNotification;
    window.notifyUnderDevelopment = notifyUnderDevelopment;

    function syncNotificationsClearButtonColor() {
      const clearBtn = document.getElementById('notificationsClearBtn');
      if (!clearBtn) return;
      if (notificationItems.length > 0) {
        clearBtn.style.color = '#f87171';
      } else {
        clearBtn.style.color = 'var(--text-muted)';
      }
    }

    function renderNotificationsList() {
      syncNotificationsClearButtonColor();
      const list = document.getElementById('notificationsList');
      if (!list) return;
      if (!notificationItems.length) {
        list.innerHTML = `<div class="py-6 text-center text-xs" style="color: var(--text-muted);">You're all caught up.</div>`;
        return;
      }
      list.innerHTML = notificationItems.map((n) => `
        <button type="button" data-notif-id="${escapeSidebarHtml(n.id)}" onclick="markNotificationRead(this.dataset.notifId)" class="w-full text-left p-2.5 rounded-lg border transition hover:bg-slate-500/10 flex items-start gap-2.5 cursor-pointer" style="border-color: var(--border-subtle); background-color: ${n.unread ? 'rgba(56, 189, 248, 0.06)' : 'transparent'};">
          <span class="w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${n.unread ? 'bg-sky-500' : 'bg-transparent'}"></span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-medium truncate" style="color: var(--text-main);">${escapeSidebarHtml(n.title)}</span>
              <span class="text-[10px] flex-shrink-0" style="color: var(--text-muted);">${escapeSidebarHtml(n.time)}</span>
            </div>
            <p class="text-[11px] mt-0.5 leading-snug" style="color: var(--text-muted);">${escapeSidebarHtml(n.body)}</p>
          </div>
        </button>
      `).join('');
    }

    function markNotificationRead(id) {
      notificationItems = notificationItems.map((n) => (n.id === id ? { ...n, unread: false } : n));
      saveNotificationsState();
      renderNotificationsList();
      window.CloudBookSync?.markNotificationRead?.(id);
    }

    function markAllNotificationsRead() {
      notificationItems = notificationItems.map((n) => ({ ...n, unread: false }));
      saveNotificationsState();
      renderNotificationsList();
      window.CloudBookSync?.markAllNotificationsRead?.();
    }

    function clearNotifications() {
      notificationItems = [];
      saveNotificationsState();
      renderNotificationsList();
      window.CloudBookSync?.clearNotifications?.();
    }

    function closeNotificationsPopover() {
      const pop = document.getElementById('notificationsPopover');
      const btn = document.getElementById('notificationsBtn');
      const wasOpen = Boolean(pop && !pop.classList.contains('hidden'));
      if (pop) pop.classList.add('hidden');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      // Clear the unread bell dot and mark unread items seen when the notification card closes
      if (wasOpen && notificationItems.some((n) => n.unread)) {
        notificationItems = notificationItems.map((n) => ({ ...n, unread: false }));
        saveNotificationsState();
        window.CloudBookSync?.markAllNotificationsRead?.();
      }
    }

    function toggleNotificationsPopover(anchorEl) {
      const pop = document.getElementById('notificationsPopover');
      const btn = anchorEl || document.getElementById('notificationsBtn');
      if (!pop || !btn) return;
      const isOpen = !pop.classList.contains('hidden');
      if (isOpen) {
        closeNotificationsPopover();
        return;
      }
      closeShareModal();
      window.CloudBookNotionMenus?.closeMenus?.();
      const rect = btn.getBoundingClientRect();
      pop.style.top = `${Math.round(rect.bottom + 8)}px`;
      pop.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;
      // Keep unread dot and unread highlights intact until the notification card is closed
      renderNotificationsList();
      pop.classList.remove('hidden');
      btn.setAttribute('aria-expanded', 'true');
    }

    const SHARE_STATE_PREFIX = 'cloudbook_share_state_v1_';
    let shareInviteDraftRole = 'View only';
    let activeShareTarget = { kind: 'note', key: 'avl-trees', title: '' };

    function normalizeShareAccessRole(rawRole, fallback = 'Full access') {
      const val = String(rawRole || '').trim().toLowerCase();
      if (val === 'view only' || val === 'can view' || val === 'can comment') return 'View only';
      if (val === 'full access' || val === 'can edit') return 'Full access';
      return fallback;
    }

    function normalizeShareGeneralScope(rawScope, fallback = 'Restricted') {
      const val = String(rawScope || '').trim().toLowerCase();
      if (val === 'restricted') return 'Restricted';
      if (val === 'anyone' || val === 'anyone with link' || val === 'anyone with the link' || val === 'anyone on the web with link') return 'Anyone with link';
      return fallback === 'Anyone with link' ? 'Anyone with link' : 'Restricted';
    }

    function getShareOwnerInfo() {
      const accName = document.getElementById('accountModalName')?.textContent?.trim();
      const accEmail = document.getElementById('accountModalEmail')?.textContent?.trim();
      const avatarText = document.getElementById('userProfileAvatar')?.textContent?.trim();
      const avatarTitle = document.getElementById('userProfileAvatar')?.getAttribute('title') || '';
      const isSignedIn = avatarTitle.startsWith('Supabase Account:') && Boolean(accEmail);
      const name = isSignedIn ? (accName || accEmail.split('@')[0]) : 'CloudBook Owner';
      const email = isSignedIn ? accEmail : 'owner@cloudbook.workspace';
      const initial = (avatarText || name[0] || 'A').toUpperCase();
      return { name, email, initial };
    }

    function resolveShareTarget(override) {
      if (override && override.key) {
        return {
          kind: override.kind === 'notebook' ? 'notebook' : (override.kind === 'folder' ? 'folder' : 'note'),
          key: String(override.key),
          title: String(override.title || override.key)
        };
      }
      if (activeShareTarget && activeShareTarget.key) return activeShareTarget;
      const k = (typeof currentActiveNoteKey !== 'undefined' && currentActiveNoteKey) ? currentActiveNoteKey : 'avl-trees';
      const title = document.getElementById('activeNoteTitle')?.innerText?.trim() || NOTES_DATA?.[k]?.title || k;
      return { kind: 'note', key: k, title };
    }

    function getShareStorageKey(target = resolveShareTarget()) {
      return target.kind === 'note' ? (SHARE_STATE_PREFIX + target.key) : (SHARE_STATE_PREFIX + `${target.kind}:${target.key}`);
    }

    function getShareNoteUrl(target = resolveShareTarget()) {
      if (target.kind === 'note') {
        return window.CloudBookSync?.getShareUrl?.(target.key) || `${window.location.origin}/?note=${encodeURIComponent(target.key)}`;
      }
      if (target.kind === 'folder') {
        return `${window.location.origin}/?folder=${encodeURIComponent(target.key)}`;
      }
      return `${window.location.origin}/?notebook=${encodeURIComponent(target.key)}`;
    }

    function loadShareState(targetArg) {
      const target = typeof targetArg === 'string'
        ? { kind: 'note', key: targetArg, title: targetArg }
        : resolveShareTarget(targetArg);
      const isShared = window.CloudBookNotionMenus?.isItemShared?.(target.kind, target.key);
      const defaultScope = isShared ? 'Anyone with link' : 'Restricted';
      try {
        const raw = localStorage.getItem(getShareStorageKey(target));
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            ownerRole: normalizeShareAccessRole(parsed?.ownerRole, 'Full access'),
            generalScope: normalizeShareGeneralScope(parsed?.generalScope, defaultScope),
            generalRole: normalizeShareAccessRole(parsed?.generalRole, 'View only'),
            invites: Array.isArray(parsed?.invites)
              ? parsed.invites.map((i) => ({ email: i.email, role: normalizeShareAccessRole(i.role, 'View only') }))
              : []
          };
        }
      } catch (e) {}
      return {
        ownerRole: 'Full access',
        generalScope: defaultScope,
        generalRole: 'View only',
        invites: []
      };
    }

    function saveShareState(state, targetArg) {
      const target = typeof targetArg === 'string'
        ? { kind: 'note', key: targetArg, title: targetArg }
        : resolveShareTarget(targetArg);
      try { localStorage.setItem(getShareStorageKey(target), JSON.stringify(state)); } catch (e) {}
      const isSharedNow = Boolean(
        state?.generalScope === 'Anyone with link' ||
        (Array.isArray(state?.invites) && state.invites.length > 0)
      );
      window.CloudBookNotionMenus?.setItemShared?.(target.kind, target.key, isSharedNow, { skipShareWrite: true });
      if (target.kind === 'note') {
        window.CloudBookSync?.persistNote?.(target.key);
      } else if (target.kind === 'notebook' && typeof renderNotebookDropdown === 'function') {
        renderNotebookDropdown();
      }
    }

    function escapeShareHtml(str) {
      return String(str ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function switchShareModalTab() {}
    function closeShareRoleDropdowns() {}

    function renderTapToggleButton({ key, value, nextTitle, onClickExpr, ariaLabel, extraClasses = '' }) {
      return `
        <button type="button"
                data-share-role-btn="${escapeShareHtml(key)}"
                onclick="event.stopPropagation(); ${onClickExpr}"
                aria-label="${escapeShareHtml(ariaLabel)}"
                title="${escapeShareHtml(nextTitle)}"
                class="cb-share-select-btn inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium whitespace-nowrap flex-shrink-0 transition active:scale-95 cursor-pointer ${extraClasses}">
          <span>${escapeShareHtml(value)}</span>
        </button>
      `;
    }

    function syncInviteRoleToggleVisibility(forceFocus) {
      const input = document.getElementById('shareInviteInput');
      const roleBtn = document.getElementById('shareInviteRoleBtn');
      if (!roleBtn || !input) return;
      const isFocused = forceFocus === true ? true : (forceFocus === false ? false : (document.activeElement === input));
      const hasValue = input.value.trim().length > 0;
      roleBtn.classList.toggle('hidden', !(isFocused || hasValue));
      roleBtn.textContent = shareInviteDraftRole;
    }

    function toggleInviteDraftRole() {
      shareInviteDraftRole = (shareInviteDraftRole === 'Full access') ? 'View only' : 'Full access';
      const roleBtn = document.getElementById('shareInviteRoleBtn');
      if (roleBtn) roleBtn.textContent = shareInviteDraftRole;
    }

    const SHARE_LOCK_SVG_HTML = `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
    const SHARE_EARTH_SVG_HTML = `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 3.6 9 14 14 0 0 1-3.6 9 14 14 0 0 1-3.6-9 14 14 0 0 1 3.6-9z"/></svg>`;

    function renderSlidingPillSwitch({ key, value, isRightActive, leftIconHtml, rightIconHtml, title, onClickExpr, ariaLabel }) {
      const safeLeft = leftIconHtml || '';
      const safeRight = rightIconHtml || '';
      return `
        <button type="button"
                data-share-role-btn="${escapeShareHtml(key)}"
                data-value="${escapeShareHtml(value)}"
                onclick="event.stopPropagation(); ${onClickExpr}"
                title="${escapeShareHtml(title)}"
                aria-label="${escapeShareHtml(ariaLabel)}"
                class="relative w-[66px] h-[30px] rounded-full border-2 flex items-center px-[3px] transition-all duration-200 focus:outline-none select-none flex-shrink-0 cursor-pointer shadow-sm hover:opacity-90"
                style="background-color: var(--mode-toggle-bg); border-color: var(--mode-toggle-border); color: var(--mode-toggle-slot);">
          <span class="w-[24px] h-[24px] flex items-center justify-center transition-opacity duration-150 z-10 ${isRightActive ? '' : 'opacity-0'} pointer-events-none" style="color: var(--mode-toggle-slot);">
            ${safeLeft}
          </span>
          <span class="w-[24px] h-[24px] flex items-center justify-center transition-opacity duration-150 z-10 ml-auto ${isRightActive ? 'opacity-0' : ''} pointer-events-none" style="color: var(--mode-toggle-slot);">
            ${safeRight}
          </span>
          <span class="absolute left-[3px] top-[2px] w-[22px] h-[22px] rounded-full shadow-md flex items-center justify-center transition-transform duration-200 ease-in-out z-20 pointer-events-none"
                style="transform: translateX(${isRightActive ? '36px' : '0px'}); background-color: var(--mode-toggle-thumb-bg); color: var(--mode-toggle-thumb-fg);">
            <span class="flex items-center justify-center">
              ${isRightActive ? safeRight : safeLeft}
            </span>
          </span>
        </button>
      `;
    }

    function renderSharePopover() {
      const state = loadShareState();
      const owner = getShareOwnerInfo();

      syncInviteRoleToggleVisibility();

      const peopleList = document.getElementById('sharePeopleList');
      if (peopleList) {
        const canCurrentUserManage = state.ownerRole === 'Full access';
        const ownerBadge = `
          <span aria-label="Your access level"
                title="Your access level cannot be changed"
                class="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium cb-cal-muted whitespace-nowrap flex-shrink-0 select-none cursor-default">
            ${escapeShareHtml(state.ownerRole)}
          </span>
        `;
        const ownerRow = `
          <div class="flex items-center justify-between gap-2 py-1">
            <div class="flex items-center gap-2 min-w-0">
              <div class="w-7 h-7 rounded-full border flex items-center justify-center text-xs font-semibold flex-shrink-0 cb-cal-subsurface">${escapeShareHtml(owner.initial)}</div>
              <div class="min-w-0">
                <div class="text-xs font-medium truncate cb-cal-text">${escapeShareHtml(owner.name)} <span class="cb-cal-muted font-normal">(You)</span></div>
                <div class="text-[11px] truncate cb-cal-muted">${escapeShareHtml(owner.email)}</div>
              </div>
            </div>
            ${ownerBadge}
          </div>
        `;
        const inviteRows = (state.invites || []).map((inv, idx) => {
          const initial = (inv.email.trim()[0] || 'U').toUpperCase();
          const invRole = normalizeShareAccessRole(inv.role, 'View only');
          const roleControl = canCurrentUserManage
            ? renderTapToggleButton({
                key: `invite-${idx}`,
                value: invRole,
                nextTitle: 'Tap to switch between Full access and View only',
                onClickExpr: `toggleInvitedRole(${idx})`,
                ariaLabel: 'Collaborator access level'
              })
            : `<span class="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium cb-cal-muted whitespace-nowrap flex-shrink-0 select-none">${escapeShareHtml(invRole)}</span>`;
          const canDeleteThisRow = canCurrentUserManage && invRole === 'View only';
          const deleteBtn = canDeleteThisRow
            ? `<button type="button" onclick="event.stopPropagation(); updateInvitedRole(${idx}, 'Remove')" aria-label="Remove collaborator" title="Remove View only collaborator" class="w-7 h-7 rounded-lg flex items-center justify-center text-red-500 hover:bg-red-500/15 transition active:scale-95 cursor-pointer flex-shrink-0"><svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg></button>`
            : '';
          return `
            <div class="flex items-center justify-between gap-2 py-1" data-share-invite-email="${escapeShareHtml(inv.email)}">
              <div class="flex items-center gap-2 min-w-0">
                <div class="w-7 h-7 rounded-full border flex items-center justify-center text-xs font-semibold flex-shrink-0 cb-cal-subsurface">${escapeShareHtml(initial)}</div>
                <div class="min-w-0">
                  <div class="text-xs font-medium truncate cb-cal-text">${escapeShareHtml(inv.email)}</div>
                  <div class="text-[11px] cb-cal-muted">Invited collaborator</div>
                </div>
              </div>
              <div class="flex items-center gap-1 flex-shrink-0">
                ${roleControl}
                ${deleteBtn}
              </div>
            </div>
          `;
        }).join('');
        peopleList.innerHTML = ownerRow + inviteRows;
      }

      const isRestricted = state.generalScope === 'Restricted';

      const scopeDropdownMount = document.getElementById('shareGeneralScopeMount');
      if (scopeDropdownMount) {
        scopeDropdownMount.innerHTML = renderSlidingPillSwitch({
          key: 'general-scope',
          value: state.generalScope,
          isRightActive: !isRestricted,
          leftIconHtml: SHARE_LOCK_SVG_HTML,
          rightIconHtml: SHARE_EARTH_SVG_HTML,
          title: isRestricted ? 'Restricted (Click to allow Anyone with link)' : 'Anyone with link (Click to set Restricted)',
          onClickExpr: 'toggleShareGeneralScope()',
          ariaLabel: 'General access scope'
        });
      }

      const generalDropdownMount = document.getElementById('shareGeneralLevelMount');
      if (generalDropdownMount) {
        const isFullAccess = state.generalRole === 'Full access';
        generalDropdownMount.classList.toggle('hidden', isRestricted);
        generalDropdownMount.innerHTML = renderSlidingPillSwitch({
          key: 'general',
          value: state.generalRole,
          isRightActive: isFullAccess,
          leftIconHtml: EYE_SVG_HTML,
          rightIconHtml: PENCIL_SVG_HTML,
          title: isFullAccess ? 'Full access (Click for View only)' : 'View only (Click for Full access)',
          onClickExpr: 'toggleShareGeneralRole()',
          ariaLabel: 'General access level'
        });
      }

      const copyBtn = document.getElementById('shareCopyLinkBtn');
      if (copyBtn) copyBtn.classList.toggle('hidden', isRestricted);

      const restrictBtn = document.getElementById('shareMakeRestrictedBtn');
      if (restrictBtn) restrictBtn.classList.toggle('hidden', !isRestricted);
    }

    function submitShareInvite() {
      const input = document.getElementById('shareInviteInput');
      const raw = (input?.value || '').trim();
      if (!raw) {
        showToast('Enter one or more emails separated by commas');
        input?.focus();
        return;
      }
      const entries = raw.split(',').map((s) => s.trim()).filter(Boolean);
      const state = loadShareState();
      entries.forEach((email) => {
        if (!state.invites.some((i) => i.email.toLowerCase() === email.toLowerCase())) {
          state.invites.push({ email, role: normalizeShareAccessRole(shareInviteDraftRole, 'View only') });
        }
      });
      saveShareState(state);
      if (input) input.value = '';
      renderSharePopover();
      const inviteSummary = `Saved ${entries.length} ${entries.length === 1 ? 'collaborator' : 'collaborators'} (${shareInviteDraftRole}).`;
      pushAppNotification('Collaborator Added', inviteSummary);
      showToast(inviteSummary);
    }

    function toggleShareOwnerRole() {
      // Owner cannot modify their own access level
      return;
    }

    function toggleInvitedRole(index) {
      const state = loadShareState();
      if (state.ownerRole !== 'Full access' || !state.invites[index]) return;
      state.invites[index].role = (normalizeShareAccessRole(state.invites[index].role, 'Full access') === 'Full access') ? 'View only' : 'Full access';
      saveShareState(state);
      renderSharePopover();
    }

    function updateInvitedRole(index, role) {
      const state = loadShareState();
      if (state.ownerRole !== 'Full access' || !state.invites[index]) return;
      if (role === 'Remove') {
        if (normalizeShareAccessRole(state.invites[index].role, 'View only') !== 'View only') return;
        state.invites.splice(index, 1);
      } else {
        state.invites[index].role = normalizeShareAccessRole(role, 'View only');
      }
      saveShareState(state);
      renderSharePopover();
    }

    function toggleShareGeneralScope() {
      const state = loadShareState();
      state.generalScope = (state.generalScope === 'Restricted') ? 'Anyone with link' : 'Restricted';
      saveShareState(state);
      renderSharePopover();
    }

    function applyMakeRestricted() {
      const state = loadShareState();
      state.generalScope = 'Restricted';
      saveShareState(state);
      renderSharePopover();
      showToast('Access restricted to invited people only');
    }

    function toggleShareGeneralRole() {
      const state = loadShareState();
      state.generalRole = (state.generalRole === 'Full access') ? 'View only' : 'Full access';
      saveShareState(state);
      renderSharePopover();
    }

    function openShareModal(targetOpt) {
      const modal = document.getElementById('shareModal');
      if (!modal) return;
      const isOpen = !modal.classList.contains('hidden');
      const incoming = (targetOpt && targetOpt.key) ? resolveShareTarget(targetOpt) : null;
      if (isOpen && (!incoming || (incoming.kind === activeShareTarget.kind && incoming.key === activeShareTarget.key))) {
        closeShareModal();
        return;
      }
      activeShareTarget = incoming || resolveShareTarget();
      closeNotificationsPopover();
      window.CloudBookNotionMenus?.closeMenus?.();
      shareInviteDraftRole = 'View only';
      const card = document.getElementById('sharePopoverCard');
      if (card) {
        const cardW = 372;
        const rect = targetOpt?.anchorRect || null;
        if (rect && typeof rect.top === 'number') {
          let left = Math.round(rect.right + 10);
          if (left + cardW > window.innerWidth - 12) {
            left = Math.max(12, Math.round(rect.left - cardW - 10));
          }
          if (left + cardW > window.innerWidth - 12) {
            left = Math.max(12, window.innerWidth - cardW - 12);
          }
          const top = Math.max(12, Math.min(Math.round(rect.top - 8), window.innerHeight - 280));
          card.style.left = `${left}px`;
          card.style.right = 'auto';
          card.style.top = `${top}px`;
        } else {
          card.style.left = 'auto';
          card.style.right = '16px';
          card.style.top = '56px';
        }
      }
      renderSharePopover();
      modal.classList.remove('hidden');
    }

    function closeShareModal() {
      document.getElementById('shareModal')?.classList.add('hidden');
    }

    function copyShareLink(customUrl = null) {
      const link = customUrl || getShareNoteUrl();
      if (navigator.clipboard) {
        navigator.clipboard.writeText(link).catch(() => {});
      }
      const btnText = document.getElementById('shareCopyLinkText');
      if (btnText && !customUrl) {
        btnText.textContent = 'Copied!';
        setTimeout(() => { if (btnText) btnText.textContent = 'Copy'; }, 1600);
      }
      showToast('Shareable link copied to clipboard!');
    }

    const WORKSPACE_SETTINGS_KEY = 'cloudbook_workspace_settings_v1';
    let workspaceSettings = {
      losslessMedia: true,
      leftSidedCanvas: true,
      notionHoverOutline: true
    };

    function applyWorkspaceSettings(nextSettings = {}, opts = {}) {
      workspaceSettings = { ...workspaceSettings, ...(nextSettings || {}) };
      if (!opts.skipSave) {
        try { localStorage.setItem(WORKSPACE_SETTINGS_KEY, JSON.stringify(workspaceSettings)); } catch (e) {}
        window.CloudBookSync?.persistPreferences?.({ settings: workspaceSettings });
      }
      const canvasInner = document.getElementById('editorCanvasInner');
      if (canvasInner) {
        canvasInner.classList.toggle('mx-auto', !workspaceSettings.leftSidedCanvas);
      }
      if (typeof rebuildDocumentOutline === 'function') {
        rebuildDocumentOutline();
      } else {
        const outlineWrap = document.getElementById('outlineHoverWrapper');
        if (outlineWrap) outlineWrap.style.display = workspaceSettings.notionHoverOutline ? 'flex' : 'none';
      }
      ['losslessMedia', 'leftSidedCanvas', 'notionHoverOutline'].forEach((k) => {
        const badge = document.getElementById(`settingBadge-${k}`);
        if (!badge) return;
        const on = Boolean(workspaceSettings[k]);
        badge.textContent = on ? 'Enabled' : 'Disabled';
        badge.className = on
          ? 'text-emerald-400 font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10'
          : 'text-neutral-400 font-semibold px-2.5 py-0.5 rounded-full bg-slate-500/15';
      });
    }
    window.applyWorkspaceSettings = applyWorkspaceSettings;

    function toggleWorkspaceSetting(key) {
      if (!(key in workspaceSettings)) return;
      applyWorkspaceSettings({ [key]: !workspaceSettings[key] });
      const labels = {
        losslessMedia: 'Lossless Media Preservation',
        leftSidedCanvas: 'OneNote Left-Sided Canvas',
        notionHoverOutline: 'Notion Hover Outline'
      };
      showToast(`${labels[key] || key}: ${workspaceSettings[key] ? 'Enabled' : 'Disabled'}`);
    }

    function openSettingsModal() {
      applyWorkspaceSettings(workspaceSettings, { skipSave: true });
      document.getElementById('settingsModal').classList.remove('hidden');
    }

    function closeSettingsModal() {
      document.getElementById('settingsModal').classList.add('hidden');
    }

    function openAccountModal() {
      if (window.CloudBookSync) {
        window.CloudBookSync.openAccountModal();
      } else {
        showToast("CloudBook Account");
      }
    }

    // =========================================================================
    // CALENDAR DATE PICKER ENGINE (Exact Match to User Reference Images 1, 2, 3)
    // =========================================================================
    const CAL_MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const CAL_MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const CAL_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    let calendarSelectedDate = new Date(2026, 10, 1); // Default Nov 1, 2026
    let calendarViewingYear = 2026;
    let calendarViewingMonth = 10; // November (0-indexed)
    let calendarViewingDecadeStart = 2020;
    let isMonthPickerOpen = false;
    let isYearPickerOpen = false;

    function formatCalendarFullDate(date) {
      if (!date || isNaN(date.getTime())) date = new Date();
      const dayNum = String(date.getDate()).padStart(2, '0');
      const monthName = CAL_MONTH_NAMES[date.getMonth()];
      const year = date.getFullYear();
      const dayName = CAL_DAY_NAMES[date.getDay()];
      return `${dayNum} ${monthName} ${year}, ${dayName}`;
    }

    function parseCurrentNoteDate() {
      const dateEl = document.getElementById('noteDate');
      if (dateEl && dateEl.innerText) {
        const text = dateEl.innerText.trim();
        const m = text.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
        if (m) {
          const day = parseInt(m[1], 10);
          const monthStr = m[2].toLowerCase();
          const year = parseInt(m[3], 10);
          const monthIdx = CAL_MONTH_NAMES.findIndex(mn => mn.toLowerCase().startsWith(monthStr.slice(0, 3)));
          if (monthIdx !== -1 && !isNaN(day) && !isNaN(year)) {
            return new Date(year, monthIdx, day);
          }
        }
      }
      return new Date(2026, 10, 1);
    }

    function openCalendarDatePicker(event) {
      if (event) event.stopPropagation();
      calendarSelectedDate = parseCurrentNoteDate();
      calendarViewingYear = calendarSelectedDate.getFullYear();
      calendarViewingMonth = calendarSelectedDate.getMonth();
      calendarViewingDecadeStart = Math.floor(calendarViewingYear / 10) * 10;

      closeMonthSelector();
      closeYearSelector();
      renderCalendarGrid();

      const modal = document.getElementById('calendarPickerModal');
      if (modal) modal.classList.remove('hidden');
      const tModal = document.getElementById('timePickerModal');
      if (tModal) tModal.classList.remove('hidden');
      if (typeof updateCombinedFooterDateTime === 'function') updateCombinedFooterDateTime();
    }

    function closeCalendarDatePicker() {
      const modal = document.getElementById('calendarPickerModal');
      if (modal) modal.classList.add('hidden');
      closeMonthSelector();
      closeYearSelector();
    }

    function handleCalendarBackdropClick(event) {
      if (event.target.id === 'calendarPickerModal') {
        closeCalendarDatePicker();
      }
    }

    function calPrevMonth(event) {
      if (event) event.stopPropagation();
      calendarViewingMonth--;
      if (calendarViewingMonth < 0) {
        calendarViewingMonth = 11;
        calendarViewingYear--;
      }
      closeMonthSelector();
      closeYearSelector();
      renderCalendarGrid();
    }

    function calNextMonth(event) {
      if (event) event.stopPropagation();
      calendarViewingMonth++;
      if (calendarViewingMonth > 11) {
        calendarViewingMonth = 0;
        calendarViewingYear++;
      }
      closeMonthSelector();
      closeYearSelector();
      renderCalendarGrid();
    }

    function toggleMonthSelector(event) {
      if (event) event.stopPropagation();
      if (isMonthPickerOpen) {
        closeMonthSelector();
      } else {
        closeYearSelector();
        openMonthSelector();
      }
    }

    function openMonthSelector() {
      isMonthPickerOpen = true;
      const popover = document.getElementById('calendarMonthSelectorPopover');
      const chevron = document.getElementById('calMonthChevron');
      if (popover) popover.classList.remove('hidden');
      if (chevron) chevron.classList.add('rotate-180');
      renderMonthPopoverGrid();
    }

    function closeMonthSelector() {
      isMonthPickerOpen = false;
      const popover = document.getElementById('calendarMonthSelectorPopover');
      const chevron = document.getElementById('calMonthChevron');
      if (popover) popover.classList.add('hidden');
      if (chevron) chevron.classList.remove('rotate-180');
    }

    function renderMonthPopoverGrid() {
      const container = document.getElementById('calendarMonthGrid');
      if (!container) return;
      container.innerHTML = '';
      CAL_MONTH_SHORT.forEach((shortName, idx) => {
        const btn = document.createElement('button');
        const isSelected = (idx === calendarViewingMonth);
        btn.innerText = shortName;
        btn.className = isSelected
          ? 'py-1.5 px-2 text-xs font-bold text-center rounded-xl border cb-cal-pill-active shadow-sm transition cursor-pointer'
          : 'py-1.5 px-2 text-xs font-medium text-center rounded-xl border cb-cal-pill-idle transition cursor-pointer';
        btn.onclick = (e) => {
          e.stopPropagation();
          calendarViewingMonth = idx;
          closeMonthSelector();
          renderCalendarGrid();
        };
        container.appendChild(btn);
      });
    }

    function toggleYearSelector(event) {
      if (event) event.stopPropagation();
      if (isYearPickerOpen) {
        closeYearSelector();
      } else {
        closeMonthSelector();
        openYearSelector();
      }
    }

    function openYearSelector() {
      isYearPickerOpen = true;
      calendarViewingDecadeStart = Math.floor(calendarViewingYear / 10) * 10;
      const popover = document.getElementById('calendarYearSelectorPopover');
      const chevron = document.getElementById('calYearChevron');
      if (popover) popover.classList.remove('hidden');
      if (chevron) chevron.classList.add('rotate-180');
      renderYearPopoverGrid();
    }

    function closeYearSelector() {
      isYearPickerOpen = false;
      const popover = document.getElementById('calendarYearSelectorPopover');
      const chevron = document.getElementById('calYearChevron');
      if (popover) popover.classList.add('hidden');
      if (chevron) chevron.classList.remove('rotate-180');
    }

    function calPrevDecade(event) {
      if (event) event.stopPropagation();
      calendarViewingDecadeStart -= 10;
      renderYearPopoverGrid();
    }

    function calNextDecade(event) {
      if (event) event.stopPropagation();
      calendarViewingDecadeStart += 10;
      renderYearPopoverGrid();
    }

    function renderYearPopoverGrid() {
      const label = document.getElementById('calDecadeLabel');
      if (label) label.innerText = `${calendarViewingDecadeStart} – ${calendarViewingDecadeStart + 9}`;

      const container = document.getElementById('calendarYearGrid');
      if (!container) return;
      container.innerHTML = '';

      for (let y = calendarViewingDecadeStart; y <= calendarViewingDecadeStart + 9; y++) {
        const btn = document.createElement('button');
        const isSelected = (y === calendarViewingYear);
        btn.innerText = y;
        btn.className = isSelected
          ? 'py-1.5 px-2 text-xs font-bold text-center rounded-xl border cb-cal-pill-active shadow-sm transition cursor-pointer'
          : 'py-1.5 px-2 text-xs font-medium text-center rounded-xl border cb-cal-pill-idle transition cursor-pointer';
        btn.onclick = (e) => {
          e.stopPropagation();
          calendarViewingYear = y;
          closeYearSelector();
          renderCalendarGrid();
        };
        container.appendChild(btn);
      }
    }

    function handleCalYearInputKey(event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        const val = parseInt(event.target.value, 10);
        if (!isNaN(val) && val >= 1900 && val <= 2100) {
          calendarViewingYear = val;
          calendarViewingDecadeStart = Math.floor(val / 10) * 10;
          closeYearSelector();
          renderCalendarGrid();
        }
      }
    }

    function renderCalendarGrid() {
      const container = document.getElementById('calendarDaysGrid');
      if (!container) return;

      const headerMonth = document.getElementById('calHeaderMonthText');
      const headerYear = document.getElementById('calHeaderYearText');
      const footerDate = document.getElementById('calFooterDateText');
      if (headerMonth) headerMonth.innerText = CAL_MONTH_NAMES[calendarViewingMonth];
      if (headerYear) headerYear.innerText = calendarViewingYear;
      if (footerDate) footerDate.innerText = formatCalendarFullDate(calendarSelectedDate);

      container.innerHTML = '';

      const firstDayOfMonth = new Date(calendarViewingYear, calendarViewingMonth, 1);
      const startDayOfWeek = (firstDayOfMonth.getDay() + 6) % 7; // Monday = 0 ... Sunday = 6
      const daysInMonth = new Date(calendarViewingYear, calendarViewingMonth + 1, 0).getDate();
      const daysInPrevMonth = new Date(calendarViewingYear, calendarViewingMonth, 0).getDate();

      const totalCells = 42; // 6 rows * 7 columns

      for (let i = 0; i < totalCells; i++) {
        const cell = document.createElement('div');
        cell.className = 'w-7 h-7 mx-auto flex items-center justify-center text-xs select-none cursor-pointer transition';

        if (i < startDayOfWeek) {
          const prevDay = daysInPrevMonth - (startDayOfWeek - 1 - i);
          const prevDate = new Date(calendarViewingYear, calendarViewingMonth - 1, prevDay);
          cell.innerText = prevDay;
          cell.classList.add('cb-cal-day-outside', 'rounded-2xl');
          cell.onclick = (e) => {
            e.stopPropagation();
            calSelectDate(prevDate.getFullYear(), prevDate.getMonth(), prevDay);
          };
        } else if (i < startDayOfWeek + daysInMonth) {
          const dayNum = i - startDayOfWeek + 1;
          const isSelected = (
            calendarSelectedDate.getFullYear() === calendarViewingYear &&
            calendarSelectedDate.getMonth() === calendarViewingMonth &&
            calendarSelectedDate.getDate() === dayNum
          );
          cell.innerText = dayNum;

          if (isSelected) {
            cell.classList.add('cb-cal-day-active', 'rounded-2xl');
          } else {
            cell.classList.add('cb-cal-day-idle', 'rounded-2xl');
          }

          cell.onclick = (e) => {
            e.stopPropagation();
            calSelectDate(calendarViewingYear, calendarViewingMonth, dayNum);
          };
        } else {
          const nextDay = i - (startDayOfWeek + daysInMonth) + 1;
          const nextDate = new Date(calendarViewingYear, calendarViewingMonth + 1, nextDay);
          cell.innerText = nextDay;
          cell.classList.add('cb-cal-day-outside', 'rounded-2xl');
          cell.onclick = (e) => {
            e.stopPropagation();
            calSelectDate(nextDate.getFullYear(), nextDate.getMonth(), nextDay);
          };
        }

        container.appendChild(cell);
      }
    }

    function calSelectDate(year, month, day) {
      calendarSelectedDate = new Date(year, month, day);
      const formattedDate = formatDoubleDigitDate(formatCalendarFullDate(calendarSelectedDate));
      
      const dateEl = document.getElementById('noteDate');
      if (dateEl) dateEl.innerText = formattedDate;

      if (currentActiveNoteKey && NOTES_DATA[currentActiveNoteKey]) {
        NOTES_DATA[currentActiveNoteKey].date = formattedDate;
        saveLocalWorkspace();
        window.CloudBookSync?.persistNote(currentActiveNoteKey);
      }
      if (typeof updateCombinedFooterDateTime === 'function') updateCombinedFooterDateTime();

      setSyncStatus(false);
      renderCalendarGrid();
      showToast(`Note date set to ${formattedDate}`);
    }

    function calSelectToday() {
      const today = new Date();
      calSelectDate(today.getFullYear(), today.getMonth(), today.getDate());
    }

    // =========================================================================
    // TIME PICKER ENGINE (Exact Match to User Reference Screenshot)
    // =========================================================================
    let pickerHour12 = 8;
    let pickerMinute = 59;
    let pickerPeriod = 'PM'; // 'AM' | 'PM'
    let pickerIs24Hour = false;

    function parseCurrentNoteTime() {
      const timeEl = document.getElementById('noteTime');
      let hour = 5;
      let minute = 59;
      let period = 'PM';

      if (timeEl && timeEl.innerText) {
        const text = timeEl.innerText.trim();
        const m12 = text.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
        if (m12) {
          hour = parseInt(m12[1], 10);
          minute = parseInt(m12[2], 10);
          period = m12[3].toUpperCase();
        } else {
          const m24 = text.match(/^(\d{1,2}):(\d{2})$/);
          if (m24) {
            let h24 = parseInt(m24[1], 10);
            minute = parseInt(m24[2], 10);
            if (h24 >= 12) {
              period = 'PM';
              hour = h24 > 12 ? h24 - 12 : 12;
            } else {
              period = 'AM';
              hour = h24 === 0 ? 12 : h24;
            }
          }
        }
      }
      if (hour < 1 || hour > 12) hour = 12;
      if (minute < 0 || minute > 59) minute = 0;
      return { hour, minute, period };
    }

    function openTimePickerModal(event) {
      if (event) event.stopPropagation();
      const parsed = parseCurrentNoteTime();
      pickerHour12 = parsed.hour;
      pickerMinute = parsed.minute;
      pickerPeriod = parsed.period;

      updateTimePickerUI();

      const modal = document.getElementById('calendarPickerModal') || document.getElementById('timePickerModal');
      if (modal) modal.classList.remove('hidden');
      const tModal = document.getElementById('timePickerModal');
      if (tModal) tModal.classList.remove('hidden');
      if (typeof updateCombinedFooterDateTime === 'function') updateCombinedFooterDateTime();
    }

    function closeTimePickerModal() {
      const modal = document.getElementById('calendarPickerModal');
      if (modal) modal.classList.add('hidden');
      const tModal = document.getElementById('timePickerModal');
      if (tModal) tModal.classList.add('hidden');
    }

    function handleTimePickerBackdropClick(event) {
      if (event.target.id === 'timePickerModal') {
        closeTimePickerModal();
      }
    }

    function timePickerSetFormat24H(is24) {
      pickerIs24Hour = is24;
      updateTimePickerUI();
    }

    function timePickerStepHour(delta) {
      if (pickerIs24Hour) {
        let h24 = pickerHour12 % 12;
        if (pickerPeriod === 'PM') h24 += 12;
        h24 = (h24 + delta + 24) % 24;
        pickerPeriod = h24 >= 12 ? 'PM' : 'AM';
        pickerHour12 = h24 % 12;
        if (pickerHour12 === 0) pickerHour12 = 12;
      } else {
        pickerHour12 += delta;
        if (pickerHour12 > 12) pickerHour12 = 1;
        if (pickerHour12 < 1) pickerHour12 = 12;
      }
      applyTimePickerSelection();
    }

    function timePickerStepMinute(delta) {
      pickerMinute = (pickerMinute + delta + 60) % 60;
      applyTimePickerSelection();
    }

    function timePickerTogglePeriod() {
      pickerPeriod = pickerPeriod === 'AM' ? 'PM' : 'AM';
      applyTimePickerSelection();
    }

    function timePickerSetCurrent() {
      const now = new Date();
      let h24 = now.getHours();
      pickerMinute = now.getMinutes();
      pickerPeriod = h24 >= 12 ? 'PM' : 'AM';
      pickerHour12 = h24 % 12;
      if (pickerHour12 === 0) pickerHour12 = 12;
      applyTimePickerSelection();
      showToast('Set to current time');
    }

    function applyTimePickerSelection() {
      updateTimePickerUI();

      // Format for canvas: strict double-digit '08:59 PM'
      const formattedCanvasTime = `${String(pickerHour12).padStart(2, '0')}:${String(pickerMinute).padStart(2, '0')} ${pickerPeriod.toLowerCase()}`;
      
      const timeEl = document.getElementById('noteTime');
      if (timeEl) timeEl.innerText = formattedCanvasTime;

      if (typeof currentActiveNoteKey !== 'undefined' && NOTES_DATA[currentActiveNoteKey]) {
        NOTES_DATA[currentActiveNoteKey].time = formattedCanvasTime;
        saveLocalWorkspace();
        window.CloudBookSync?.persistNote(currentActiveNoteKey);
      }

      setSyncStatus(false);
    }

    function updateCombinedFooterDateTime() {
      const dateEl = document.getElementById('noteDate');
      const timeEl = document.getElementById('noteTime');
      const footerDateTimeEl = document.getElementById('cardFooterDateTime');
      const footerCalEl = document.getElementById('calFooterDateText');
      const footerTimeEl = document.getElementById('timePickerFooterTime');

      const dateStr = dateEl ? dateEl.innerText.trim() : '01 November 2026, Sunday';
      let timeStr = timeEl ? timeEl.innerText.trim() : '08:59 PM';
      const m = timeStr.match(/^(\d{1,2}):(\d{2})\s*(am|pm)$/i);
      if (m) {
        timeStr = `${m[1].padStart(2, '0')}:${m[2]} ${m[3].toUpperCase()}`;
      } else if (typeof pickerHour12 !== 'undefined' && typeof pickerMinute !== 'undefined' && typeof pickerPeriod !== 'undefined') {
        timeStr = `${String(pickerHour12).padStart(2, '0')}:${String(pickerMinute).padStart(2, '0')} ${pickerPeriod}`;
      }
      const combined = `${dateStr} ${timeStr}`;

      if (footerDateTimeEl) footerDateTimeEl.innerText = combined;
      if (footerCalEl) footerCalEl.innerText = dateStr;
      if (footerTimeEl) footerTimeEl.innerText = `Time: ${timeStr}`;
    }

    function setCurrentDateTimeNow() {
      const now = new Date();
      calendarSelectedDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      calendarViewingYear = now.getFullYear();
      calendarViewingMonth = now.getMonth();
      calendarViewingDecadeStart = Math.floor(calendarViewingYear / 10) * 10;
      renderCalendarGrid();

      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const dayName = dayNames[now.getDay()];
      const dayNum = String(now.getDate()).padStart(2, '0');
      const month = monthNames[now.getMonth()];
      const year = now.getFullYear();
      const dateStr = `${dayNum} ${month} ${year}, ${dayName}`;

      let h24 = now.getHours();
      let mm = now.getMinutes();
      pickerPeriod = h24 >= 12 ? 'PM' : 'AM';
      pickerHour12 = h24 % 12;
      if (pickerHour12 === 0) pickerHour12 = 12;
      pickerMinute = mm;
      const timeStr = `${String(pickerHour12).padStart(2, '0')}:${String(pickerMinute).padStart(2, '0')} ${pickerPeriod}`;

      const dateEl = document.getElementById('noteDate');
      const timeEl = document.getElementById('noteTime');
      if (dateEl) dateEl.innerText = dateStr;
      if (timeEl) timeEl.innerText = timeStr;

      updateTimePickerUI();
      if (typeof updateCombinedFooterDateTime === 'function') updateCombinedFooterDateTime();

      if (currentActiveNoteKey && NOTES_DATA[currentActiveNoteKey]) {
        NOTES_DATA[currentActiveNoteKey].date = dateStr;
        NOTES_DATA[currentActiveNoteKey].time = timeStr;
        window.CloudBookSync?.persistNote(currentActiveNoteKey);
      }
      setSyncStatus(false);
      setTimeout(() => setSyncStatus(true), 400);
      showToast('Date & time updated to current');
    }

    function positionDateTimeCardPopover() {
      const modal = document.getElementById('calendarPickerModal');
      const anchor = document.getElementById('noteDateTimeContainer');
      if (!modal || !anchor) return;
      const rect = anchor.getBoundingClientRect();
      const cardW = Math.min(540, window.innerWidth - 24);
      let left = rect.left;
      if (left + cardW > window.innerWidth - 12) left = window.innerWidth - cardW - 12;
      if (left < 12) left = 12;
      let top = rect.bottom + 8;
      modal.style.left = `${Math.round(left)}px`;
      modal.style.top = `${Math.round(top)}px`;
      modal.style.width = `${Math.round(cardW)}px`;
      requestAnimationFrame(() => {
        const cardRect = modal.getBoundingClientRect();
        if (cardRect.bottom > window.innerHeight - 12) {
          const aboveTop = rect.top - cardRect.height - 8;
          modal.style.top = `${Math.max(12, Math.round(aboveTop > 12 ? aboveTop : window.innerHeight - cardRect.height - 12))}px`;
        }
      });
    }

    function openDateTimePickerModal(event) {
      if (event) event.stopPropagation();
      const modal = document.getElementById('calendarPickerModal');
      if (modal && !modal.classList.contains('hidden')) {
        closeDateTimePickerModal();
        return;
      }
      openCalendarDatePicker();
      openTimePickerModal();
      positionDateTimeCardPopover();
      if (typeof updateCombinedFooterDateTime === 'function') updateCombinedFooterDateTime();
    }

    function closeDateTimePickerModal() {
      closeCalendarDatePicker();
      closeTimePickerModal();
    }

    function updateTimePickerUI() {
      // 1. Calculate 24h & 12h representation
      let h24 = pickerHour12 % 12;
      if (pickerPeriod === 'PM') h24 += 12;

      // 2. Update 12H vs 24H Toggle styles
      const btn12 = document.getElementById('timeFormat12HBtn');
      const btn24 = document.getElementById('timeFormat24HBtn');
      const periodBtn = document.getElementById('timePickerPeriodBtn');
      const periodDiv = document.getElementById('timePickerPeriodDivider');

      if (btn12 && btn24) {
        if (pickerIs24Hour) {
          btn24.className = 'px-4 py-1.5 rounded-xl text-xs font-bold cb-cal-pill-active transition shadow';
          btn12.className = 'px-4 py-1.5 rounded-xl text-xs font-semibold cb-cal-pill-idle transition cursor-pointer';
          if (periodBtn) periodBtn.classList.add('hidden');
          if (periodDiv) periodDiv.classList.add('hidden');
        } else {
          btn12.className = 'px-4 py-1.5 rounded-xl text-xs font-bold cb-cal-pill-active transition shadow';
          btn24.className = 'px-4 py-1.5 rounded-xl text-xs font-semibold cb-cal-pill-idle transition cursor-pointer';
          if (periodBtn) periodBtn.classList.remove('hidden');
          if (periodDiv) periodDiv.classList.remove('hidden');
        }
      }

      // 3. Update Steppers
      const hourDisplay = document.getElementById('timePickerHourDisplay');
      const minuteDisplay = document.getElementById('timePickerMinuteDisplay');
      const periodText = document.getElementById('timePickerPeriodText');

      if (hourDisplay) {
        const displayedHour = pickerIs24Hour ? h24 : pickerHour12;
        hourDisplay.innerText = String(displayedHour).padStart(2, '0');
      }
      if (minuteDisplay) {
        minuteDisplay.innerText = String(pickerMinute).padStart(2, '0');
      }
      if (periodText) {
        periodText.innerText = pickerPeriod;
      }

      // 4. Update Footer Text (e.g. "Time: 05:59 PM")
      const footerTime = document.getElementById('timePickerFooterTime');
      if (footerTime) {
        if (pickerIs24Hour) {
          footerTime.innerText = `Time: ${String(h24).padStart(2, '0')}:${String(pickerMinute).padStart(2, '0')}`;
        } else {
          footerTime.innerText = `Time: ${String(pickerHour12).padStart(2, '0')}:${String(pickerMinute).padStart(2, '0')} ${pickerPeriod}`;
        }
      }

      // 5. Update Analog Clock Hands
      const hourHand = document.getElementById('clockHourHand');
      const minuteHand = document.getElementById('clockMinuteHand');

      const hourAngle = ((pickerHour12 % 12) + pickerMinute / 60) * 30;
      const minuteAngle = pickerMinute * 6;

      if (hourHand) {
        hourHand.setAttribute('transform', `rotate(${hourAngle} 90 90)`);
      }
      if (minuteHand) {
        minuteHand.setAttribute('transform', `rotate(${minuteAngle} 90 90)`);
      }
    }

    function handleClockDialClick(e) {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const dx = clickX - cx;
      const dy = clickY - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 12) return; // deadzone near center

      let angleDeg = (Math.atan2(dy, dx) * 180 / Math.PI) + 90;
      if (angleDeg < 0) angleDeg += 360;

      // Inner 40% adjusts hour; outer 60% adjusts minute
      const isHourAdjustment = dist < (rect.width * 0.32);
      if (isHourAdjustment) {
        let h = Math.round(angleDeg / 30);
        if (h === 0) h = 12;
        pickerHour12 = h;
      } else {
        let m = Math.round(angleDeg / 6);
        if (m === 60) m = 0;
        pickerMinute = m;
      }
      applyTimePickerSelection();
    }

    // Startup Initialization
    
    /* ========================================================================= */
    /* TREE DRAG & DROP & EDGE AUTO-SCROLL ENGINE                                */
    /* ========================================================================= */
    let draggedItemType = null; // 'note' | 'folder'
    let draggedElement = null; // .note-tree-item or .tree-folder-group
    let draggedKey = null; // noteKey (e.g. 'avl-trees') or folderId (e.g. 'folder-cs204')
    let currentDropTarget = null;
    let currentDropPlacement = null; // 'before' | 'after' | 'inside'
    let lastTreeDragEndTime = 0; // Guard against click trigger after drop
    let autoscrollAnimId = null;
    let autoscrollVelocity = 0;
    let hoverFolderTimer = null;
    let hoveredFolderHeader = null;

    function clearDropIndicators() {
      document.querySelectorAll('.drop-indicator-top, .drop-indicator-bottom, .drop-target-active').forEach(el => {
        el.classList.remove('drop-indicator-top', 'drop-indicator-bottom', 'drop-target-active');
      });
      currentDropTarget = null;
      currentDropPlacement = null;
    }

    function startTreeAutoscrollLoop() {
      function step() {
        const container = document.getElementById('sidebarTreeScrollContainer');
        if (!container || autoscrollVelocity === 0 || !draggedElement) {
          stopTreeAutoscroll();
          return;
        }

        container.scrollTop += autoscrollVelocity;

        // Check boundary limits
        if (autoscrollVelocity < 0 && container.scrollTop <= 0) {
          container.scrollTop = 0;
          stopTreeAutoscroll();
          return;
        }
        if (autoscrollVelocity > 0 && (container.scrollTop + container.clientHeight >= container.scrollHeight)) {
          stopTreeAutoscroll();
          return;
        }

        autoscrollAnimId = requestAnimationFrame(step);
      }
      autoscrollAnimId = requestAnimationFrame(step);
    }

    function stopTreeAutoscroll() {
      if (autoscrollAnimId) {
        cancelAnimationFrame(autoscrollAnimId);
        autoscrollAnimId = null;
      }
      autoscrollVelocity = 0;
      const container = document.getElementById('sidebarTreeScrollContainer');
      if (container) {
        container.classList.remove('autoscroll-top-active', 'autoscroll-bottom-active');
      }
    }

    function updateTreeAutoscroll(clientY) {
      const container = document.getElementById('sidebarTreeScrollContainer');
      if (!container || !draggedElement) return;

      const rect = container.getBoundingClientRect();
      const edgeThreshold = 55; // 55px top/bottom threshold zone

      // Only autoscroll if pointer is vertically within or near container
      if (clientY < rect.top - 40 || clientY > rect.bottom + 40) {
        stopTreeAutoscroll();
        return;
      }

      const distFromTop = clientY - rect.top;
      const distFromBottom = rect.bottom - clientY;

      let velocity = 0;
      if (distFromTop < edgeThreshold && container.scrollTop > 0) {
        // Near top: scroll upwards
        const ratio = Math.max(0, Math.min(1, 1 - (distFromTop / edgeThreshold)));
        velocity = -Math.round(ratio * 16 + 2); // -2px to -18px per frame
        container.classList.add('autoscroll-top-active');
        container.classList.remove('autoscroll-bottom-active');
      } else if (distFromBottom < edgeThreshold && (container.scrollTop + container.clientHeight < container.scrollHeight - 1)) {
        // Near bottom: scroll downwards
        const ratio = Math.max(0, Math.min(1, 1 - (distFromBottom / edgeThreshold)));
        velocity = Math.round(ratio * 16 + 2); // 2px to 18px per frame
        container.classList.add('autoscroll-bottom-active');
        container.classList.remove('autoscroll-top-active');
      } else {
        stopTreeAutoscroll();
        return;
      }

      autoscrollVelocity = velocity;
      if (!autoscrollAnimId) {
        startTreeAutoscrollLoop();
      }
    }

    function updateNoteFolderMembership(noteKey, folderId) {
      const titleEl = document.getElementById(`folder-title-${folderId.replace('folder-', '')}`) ||
                      document.querySelector(`#${folderId}-group .folder-header span[id^="folder-title"]`) ||
                      document.querySelector(`#${folderId}-group .folder-header .truncate`);
      const folderName = titleEl ? titleEl.innerText.trim() : 'Folder';

      if (NOTES_DATA[noteKey]) {
        NOTES_DATA[noteKey].folder = folderName;
        saveLocalWorkspace();
        updateLocalStorageMeter();
        window.CloudBookNotionMenus?.refreshIfOpen?.();
        window.CloudBookSync?.persistNote(noteKey);
      }

      // If active note, update breadcrumb
      if (currentActiveNoteKey === noteKey) {
        const breadcrumbFolder = document.getElementById('breadcrumbFolder');
        if (breadcrumbFolder) {
          breadcrumbFolder.innerText = folderName;
        }
      }

      const noteTitle = NOTES_DATA[noteKey] ? NOTES_DATA[noteKey].title : 'Note';
      showToast(`Moved "${noteTitle}" to "${folderName}"`);
    }

    function refreshTreeDraggableAttributes() {
      // Set draggable="true" on all note items and folder headers
      document.querySelectorAll('.note-tree-item').forEach(item => {
        item.setAttribute('draggable', 'true');
      });
      document.querySelectorAll('.folder-header').forEach(header => {
        header.setAttribute('draggable', 'true');
        const group = header.closest('.tree-folder-group');
        if (group && !group.hasAttribute('data-folder-id')) {
          group.setAttribute('data-folder-id', group.id.replace(/-group$/, ''));
        }
      });
    }

    function initTreeDragAndDrop() {
      const container = document.getElementById('sidebarTreeScrollContainer');
      if (!container) return;

      refreshTreeDraggableAttributes();

      // Drag start listener (delegated on container)
      container.addEventListener('dragstart', (e) => {
        // Don't drag if user clicked on action buttons or stars
        if (e.target.closest('button, .more-btn, .star-btn, .folder-action-btn, .bookmark-left-star')) {
          e.preventDefault();
          return;
        }

        const noteItem = e.target.closest('.note-tree-item');
        const folderHeader = e.target.closest('.folder-header');

        if (noteItem) {
          draggedItemType = 'note';
          draggedElement = noteItem;
          draggedKey = noteItem.getAttribute('data-note-key') || noteItem.id.replace('note-item-', '');
          noteItem.classList.add('is-dragging');
          e.dataTransfer.effectAllowed = 'move';
          try {
            e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'note', key: draggedKey }));
          } catch (err) {}
        } else if (folderHeader) {
          const group = folderHeader.closest('.tree-folder-group');
          draggedItemType = 'folder';
          draggedElement = group || folderHeader;
          draggedKey = group ? group.id.replace(/-group$/, '') : (folderHeader.getAttribute('data-folder-id') || 'folder');
          folderHeader.classList.add('is-dragging');
          if (group) group.classList.add('is-dragging');
          e.dataTransfer.effectAllowed = 'move';
          try {
            e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'folder', key: draggedKey }));
          } catch (err) {}
        }
      });

      // Drag over listener on container
      container.addEventListener('dragover', (e) => {
        if (!draggedElement) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';

        // Update auto-scroll
        updateTreeAutoscroll(e.clientY);

        const targetNote = e.target.closest('.note-tree-item');
        const targetHeader = e.target.closest('.folder-header');
        const targetChildren = e.target.closest('[id$="-children"]');

        clearDropIndicators();

        if (draggedItemType === 'note') {
          if (targetNote && targetNote !== draggedElement) {
            const rect = targetNote.getBoundingClientRect();
            const isTopHalf = (e.clientY - rect.top) < (rect.height / 2);
            if (isTopHalf) {
              targetNote.classList.add('drop-indicator-top');
              currentDropTarget = targetNote;
              currentDropPlacement = 'before';
            } else {
              targetNote.classList.add('drop-indicator-bottom');
              currentDropTarget = targetNote;
              currentDropPlacement = 'after';
            }
          } else if (targetHeader) {
            targetHeader.classList.add('drop-target-active');
            currentDropTarget = targetHeader;
            currentDropPlacement = 'inside';

            // Auto-expand folder on hover
            if (hoveredFolderHeader !== targetHeader) {
              clearTimeout(hoverFolderTimer);
              hoveredFolderHeader = targetHeader;
              hoverFolderTimer = setTimeout(() => {
                const targetGroup = targetHeader.closest('.tree-folder-group');
                const folderId = targetGroup ? targetGroup.id.replace(/-group$/, '') : null;
                if (folderId) {
                  const children = document.getElementById(`${folderId}-children`);
                  if (children && children.classList.contains('hidden')) {
                    toggleFolder(folderId);
                  }
                }
              }, 500);
            }
          } else if (targetChildren && (!targetNote || targetNote === draggedElement)) {
            // Dragging over empty space inside a folder's children
            const parentGroup = targetChildren.closest('.tree-folder-group');
            const parentHeader = parentGroup ? parentGroup.querySelector('.folder-header') : null;
            if (parentHeader) {
              parentHeader.classList.add('drop-target-active');
              currentDropTarget = parentHeader;
              currentDropPlacement = 'inside';
            }
          }
        } else if (draggedItemType === 'folder') {
          // Check circular inheritance: cannot drop into self or descendants
          if (draggedElement.contains(e.target)) return;

          if (targetHeader && !draggedElement.contains(targetHeader)) {
            const targetGroup = targetHeader.closest('.tree-folder-group');
            const rect = targetHeader.getBoundingClientRect();
            const relY = e.clientY - rect.top;

            if (relY < rect.height * 0.3) {
              // Reorder above
              if (targetGroup) {
                targetGroup.classList.add('drop-indicator-top');
                currentDropTarget = targetGroup;
                currentDropPlacement = 'before';
              }
            } else if (relY > rect.height * 0.7) {
              // Reorder below
              if (targetGroup) {
                targetGroup.classList.add('drop-indicator-bottom');
                currentDropTarget = targetGroup;
                currentDropPlacement = 'after';
              }
            } else {
              // Drop inside as subfolder
              targetHeader.classList.add('drop-target-active');
              currentDropTarget = targetHeader;
              currentDropPlacement = 'inside';
            }
          }
        }
      });

      // Window-level dragover to keep autoscroll going if dragged slightly above or below container
      window.addEventListener('dragover', (e) => {
        if (draggedElement) {
          updateTreeAutoscroll(e.clientY);
        }
      });

      // Drop listener
      container.addEventListener('drop', (e) => {
        if (!draggedElement) return;
        e.preventDefault();
        lastTreeDragEndTime = Date.now();
        stopTreeAutoscroll();
        clearTimeout(hoverFolderTimer);
        hoveredFolderHeader = null;

        if (draggedItemType === 'note' && currentDropTarget) {
          if (currentDropPlacement === 'before') {
            currentDropTarget.parentNode.insertBefore(draggedElement, currentDropTarget);
          } else if (currentDropPlacement === 'after') {
            currentDropTarget.parentNode.insertBefore(draggedElement, currentDropTarget.nextSibling);
          } else if (currentDropPlacement === 'inside') {
            const folderHeader = currentDropTarget.closest('.folder-header') || currentDropTarget;
            const folderGroup = folderHeader.closest('.tree-folder-group');
            const folderId = folderGroup ? folderGroup.id.replace(/-group$/, '') : null;
            if (folderId) {
              const children = document.getElementById(`${folderId}-children`);
              if (children) {
                children.classList.remove('hidden');
                children.appendChild(draggedElement);
              }
            }
          }

          // Update note folder membership
          const newParentGroup = draggedElement.closest('.tree-folder-group');
          if (newParentGroup) {
            const newFolderId = newParentGroup.id.replace(/-group$/, '');
            updateNoteFolderMembership(draggedKey, newFolderId);
          }

          updateAllFolderIcons();
          updateAllNoteIcons();
        } else if (draggedItemType === 'folder' && currentDropTarget) {
          if (currentDropPlacement === 'before') {
            currentDropTarget.parentNode.insertBefore(draggedElement, currentDropTarget);
          } else if (currentDropPlacement === 'after') {
            currentDropTarget.parentNode.insertBefore(draggedElement, currentDropTarget.nextSibling);
          } else if (currentDropPlacement === 'inside') {
            const folderHeader = currentDropTarget.closest('.folder-header') || currentDropTarget;
            const folderGroup = folderHeader.closest('.tree-folder-group');
            const folderId = folderGroup ? folderGroup.id.replace(/-group$/, '') : null;
            if (folderId && !draggedElement.contains(folderGroup)) {
              const children = document.getElementById(`${folderId}-children`);
              if (children && !draggedElement.contains(children)) {
                children.classList.remove('hidden');
                children.appendChild(draggedElement);
                draggedElement.classList.add('pl-2');
              }
            }
          }

          updateAllFolderIcons();
        }

        clearDropIndicators();
        if (draggedElement) {
          draggedElement.classList.remove('is-dragging');
          const header = draggedElement.querySelector('.folder-header');
          if (header) header.classList.remove('is-dragging');
        }
        draggedElement = null;
        draggedItemType = null;
        draggedKey = null;
      });

      // Drag end listener
      container.addEventListener('dragend', (e) => {
        lastTreeDragEndTime = Date.now();
        stopTreeAutoscroll();
        clearDropIndicators();
        clearTimeout(hoverFolderTimer);
        hoveredFolderHeader = null;

        if (draggedElement) {
          draggedElement.classList.remove('is-dragging');
          const header = draggedElement.querySelector('.folder-header');
          if (header) header.classList.remove('is-dragging');
        }
        draggedElement = null;
        draggedItemType = null;
        draggedKey = null;
      });
    }


    window.addEventListener('DOMContentLoaded', () => {
      const initialBodyEl = document.getElementById('editableNoteBody');
      if (initialBodyEl && NOTES_DATA['avl-trees'] && !NOTES_DATA['avl-trees'].content) {
        NOTES_DATA['avl-trees'].content = initialBodyEl.innerHTML;
      }

      let savedTheme = 'dark';
      try {
        const storedTheme = localStorage.getItem('cloudbook_theme_v1');
        if (storedTheme && THEME_CYCLE.includes(storedTheme)) savedTheme = storedTheme;
      } catch (e) {}
      setTheme(savedTheme, { skipSave: true });

      let savedWsSettings = { losslessMedia: true, leftSidedCanvas: true, notionHoverOutline: true };
      try {
        const rawSet = localStorage.getItem('cloudbook_workspace_settings_v1');
        if (rawSet) savedWsSettings = { ...savedWsSettings, ...JSON.parse(rawSet) };
      } catch (e) {}
      applyWorkspaceSettings(savedWsSettings, { skipSave: true });

      try {
        const savedNotebook = localStorage.getItem('cloudbook_active_notebook_v1');
        if (savedNotebook) selectNotebook(savedNotebook, { skipSave: true, skipToggle: true, silent: true });
      } catch (e) {}
      renderNotebookDropdown();

      restoreLocalWorkspace();

      const params = new URLSearchParams(window.location.search);
      const deepNote = params.get('note') || window.location.hash.replace(/^#/, '');
      let targetNoteKey = currentActiveNoteKey || 'avl-trees';
      if (deepNote && NOTES_DATA[deepNote]) {
        targetNoteKey = deepNote;
      } else {
        try {
          const savedNote = localStorage.getItem('cloudbook_active_note');
          if (savedNote && NOTES_DATA[savedNote]) targetNoteKey = savedNote;
        } catch (e) {}
      }

      applyViewOnlyMode(true); // Always start application in view-only mode to prevent undesired edits
      if (NOTES_DATA[targetNoteKey]) {
        loadNote(targetNoteKey, { skipSave: true });
      } else {
        updateAllNoteIcons();
        updateAllFolderIcons();
        rebuildDocumentOutline();
      }
      updateLocalStorageMeter();
      setupScrollSpy();
      initTreeDragAndDrop();
      if (window.CloudBookSync?.init) {
        window.CloudBookSync.init();
      } else {
        const paramsCheck = new URLSearchParams(window.location.search);
        if (!paramsCheck.get('share')) {
          window.location.replace('auth.html');
          return;
        }
        document.getElementById('authGateOverlay')?.remove();
      }

      saveNotificationsState();

      window.addEventListener('storage', (e) => {
        if (!e.key) return;
        if (e.key === 'cloudbook_theme_v1' && e.newValue && THEME_CYCLE.includes(e.newValue)) {
          setTheme(e.newValue, { skipSave: true });
        } else if (e.key === LOCAL_WORKSPACE_STORAGE_KEY && !window.CloudBookSync?.isAuthenticated?.()) {
          if (restoreLocalWorkspace() && currentActiveNoteKey && NOTES_DATA[currentActiveNoteKey]) {
            const note = NOTES_DATA[currentActiveNoteKey];
            const activeBody = document.getElementById('editableNoteBody');
            const activeTitle = document.getElementById('activeNoteTitle');
            if (activeTitle && document.activeElement !== activeTitle) activeTitle.innerText = note.title || '';
            if (activeBody && document.activeElement !== activeBody) {
              activeBody.innerHTML = sanitizeNoteHtml(note.content || '', {
                strict: Boolean(note.isStrictSharedPreview)
              });
            }
            if (document.getElementById('breadcrumbNote')) document.getElementById('breadcrumbNote').innerText = `${note.title || 'Untitled Note'}.note`;
            if (document.getElementById('breadcrumbFolder')) document.getElementById('breadcrumbFolder').innerText = note.folder || '';
            updateAllNoteIcons();
            updateAllFolderIcons();
            window.CloudBookNotionMenus?.syncFavoriteButton?.();
            window.CloudBookNotionMenus?.syncAllSharedBadges?.();
            window.CloudBookNotionMenus?.refreshIfOpen?.();
            rebuildDocumentOutline();
            updateLocalStorageMeter();
          }
        } else if (e.key === NOTIFICATION_STORAGE_KEY) {
          try {
            const parsed = JSON.parse(e.newValue || '[]');
            if (Array.isArray(parsed)) notificationItems = parsed;
          } catch (err) {}
          const badge = document.getElementById('notificationsBadge');
          if (badge) badge.classList.toggle('hidden', !notificationItems.some((n) => n.unread));
          if (!document.getElementById('notificationsPopover')?.classList.contains('hidden')) {
            renderNotificationsList();
          }
        } else if (e.key.startsWith(SHARE_STATE_PREFIX) || e.key === 'cloudbook_shared_items_v1') {
          window.CloudBookNotionMenus?.syncAllSharedBadges?.();
          window.CloudBookNotionMenus?.syncShareHeaderButton?.();
          window.CloudBookNotionMenus?.refreshIfOpen?.();
          if (!document.getElementById('shareModal')?.classList.contains('hidden')) {
            renderSharePopover();
          }
        } else if (e.key === 'cloudbook_active_notebook_v1' && e.newValue) {
          selectNotebook(e.newValue, { skipSave: true, skipToggle: true, silent: true });
        }
      });

      const treeScrollEl = document.getElementById('sidebarTreeScrollContainer');
      if (treeScrollEl) {
        treeScrollEl.addEventListener('click', (e) => {
          if (!e.target.closest('.folder-header, .note-tree-item')) {
            currentSelectedFolderId = null;
            treeScrollEl.classList.add('is-root-area-selected');
          }
        });
      }

      document.addEventListener('click', (e) => {
        const nPop = document.getElementById('notificationsPopover');
        const nBtn = document.getElementById('notificationsBtn');
        if (nPop && !nPop.classList.contains('hidden') && !nPop.contains(e.target) && !nBtn?.contains(e.target)) {
          closeNotificationsPopover();
        }
        const calModal = document.getElementById('calendarPickerModal');
        const calCard = document.getElementById('calendarPickerModalCard');
        const dtBtn = document.getElementById('noteDateTimeContainer');
        if (calModal && !calModal.classList.contains('hidden') && !calCard?.contains(e.target) && !dtBtn?.contains(e.target)) {
          closeDateTimePickerModal();
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeShareModal();
          closeNotificationsPopover();
        }
      });

      window.addEventListener('pagehide', flushPendingNoteSave);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushPendingNoteSave();
      });

      const noteBody = document.getElementById('editableNoteBody');
      if (noteBody) {
        noteBody.addEventListener('click', () => {
          if (isViewOnlyMode) {
            showToast('View-only mode: click toggle switch next to Share to edit');
          }
        });
      }
    });
