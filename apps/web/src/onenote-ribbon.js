/**
 * CloudBook OneNote Online-Parity Ribbon, Popover & Nested Submenu Engine
 * Supports:
 * - Home Tab (1:1 OneNote Online groups, Simplified & Classic layouts, responsive fit)
 * - Help Tab (Help, Give Feedback, Ribbon Display Options)
 * - Tab delegation to window.CloudBookRibbonTabs for Insert, Draw, View
 * - Shared Popover + Nested Submenu Engine (viewport-clamped, hover/click submenus)
 * - Live AutoCorrect, Proofing Language, Format Painter, Feed Sticky Notes, Find Bar, Dictation
 * - Full theme adaptation across Dark OLED, Grey Keep, and Light modes
 */
(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    layout: 'cloudbook_ribbon_layout_v2',
    autoHide: 'cloudbook_ribbon_autohide',
    feedNotes: 'cloudbook_feed_notes',
    proofingLang: 'cloudbook_proofing_lang',
    autoCorrectEnabled: 'cloudbook_autocorrect_enabled',
    autoCorrectRules: 'cloudbook_autocorrect_rules',
    recentFonts: 'cloudbook_recent_fonts_v1'
  };

  const SHARED = global.CloudBookShared || {};

  const DEFAULT_RECENT_FONTS = SHARED.DEFAULT_RECENT_FONTS ? [...SHARED.DEFAULT_RECENT_FONTS] : ['Segoe UI Emoji', 'Calibri', 'Calibri Light'];

  const FONT_FAMILIES = SHARED.ONE_NOTE_FONT_FAMILIES ? [...SHARED.ONE_NOTE_FONT_FAMILIES] : [
    'Arial',
    'Arial Black',
    'Book Antiqua',
    'Bookman Old Style',
    'Calibri',
    'Calibri Light',
    'Cambria',
    'Candara',
    'Century',
    'Century Gothic',
    'Century Schoolbook',
    'Comic Sans MS',
    'Consolas',
    'Constantia',
    'Corbel',
    'Courier New',
    'Franklin Gothic Book',
    'Franklin Gothic Medium',
    'Garamond',
    'Georgia',
    'Gill Sans MT',
    'Lucida Sans',
    'Lucida Sans Unicode',
    'Malgun Gothic',
    'Microsoft JhengHei',
    'Microsoft YaHei',
    'MS Gothic',
    'MS PGothic',
    'PMingLiU-ExtB',
    'Rockwell',
    'Segoe UI',
    'Segoe UI Emoji',
    'Segoe UI Light',
    'SimSun',
    'SimSun-ExtB',
    'Sylfaen',
    'Tahoma',
    'Times',
    'Times New Roman',
    'Trebuchet MS',
    'Tw Cen MT',
    'Verdana'
  ];

  const FONT_MATCH_ORDER = [...FONT_FAMILIES].sort((a, b) => b.length - a.length);

  const FONT_SIZES = SHARED.FONT_SIZES ? [...SHARED.FONT_SIZES] : [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 26, 28, 36, 48, 72];

  // Exact 15 OneNote Online Highlight Swatches (3 rows x 5 columns)
  const HIGHLIGHT_SWATCHES = [
    { name: 'Yellow', color: '#FFFF00' },
    { name: 'Bright Green', color: '#00FF00' },
    { name: 'Turquoise', color: '#00FFFF' },
    { name: 'Pink', color: '#FF00FF' },
    { name: 'Blue', color: '#0000FF' },
    { name: 'Red', color: '#FF0000' },
    { name: 'Dark Blue', color: '#000080' },
    { name: 'Teal', color: '#008080' },
    { name: 'Green', color: '#008000' },
    { name: 'Violet', color: '#800080' },
    { name: 'Dark Red', color: '#800000' },
    { name: 'Dark Yellow', color: '#808000' },
    { name: 'Gray 50%', color: '#808080' },
    { name: 'Gray 25%', color: '#C0C0C0' },
    { name: 'Black', color: '#000000' }
  ];

  // Exact OneNote Online Font Color Palette
  const THEME_BASE_COLORS = [
    { name: 'White', color: '#FFFFFF' },
    { name: 'Black', color: '#000000' },
    { name: 'Light Tan', color: '#EEECE1' },
    { name: 'Dark Blue', color: '#1F497D' },
    { name: 'Blue', color: '#4F81BD' },
    { name: 'Red', color: '#C0504D' },
    { name: 'Olive Green', color: '#9BBB59' },
    { name: 'Purple', color: '#8064A2' },
    { name: 'Aqua', color: '#4BACC6' },
    { name: 'Orange', color: '#F79646' }
  ];

  // 5x10 Theme Tints / Shades (50 exact Office/OneNote hexes)
  const THEME_TINTS_SHADES = [
    ['#F2F2F2', '#7F7F7F', '#DDD9C3', '#C6D9F0', '#DBE5F1', '#F2DCDB', '#EBF1DD', '#E5E0EC', '#DBEEF3', '#FDEADA'],
    ['#D8D8D8', '#595959', '#C4BD97', '#8DB3E2', '#B8CCE4', '#E5B9B7', '#D7E3BC', '#CCC1D9', '#B7DDE8', '#FBD5B5'],
    ['#BFBFBF', '#3F3F3F', '#938953', '#548DD4', '#95B3D7', '#D99694', '#C3D69B', '#B2A2C7', '#92CDDC', '#FAC08F'],
    ['#A5A5A5', '#262626', '#494429', '#17365D', '#366092', '#953734', '#76923C', '#5F497A', '#31859B', '#E36C09'],
    ['#7F7F7F', '#0C0C0C', '#1D1B10', '#0F243E', '#244061', '#632423', '#4F6128', '#3F3151', '#205867', '#974806']
  ];

  const STANDARD_COLORS = [
    { name: 'Dark Red', color: '#C00000' },
    { name: 'Red', color: '#FF0000' },
    { name: 'Orange', color: '#FFC000' },
    { name: 'Yellow', color: '#FFFF00' },
    { name: 'Light Green', color: '#92D050' },
    { name: 'Green', color: '#00B050' },
    { name: 'Light Blue', color: '#00B0F0' },
    { name: 'Blue', color: '#0070C0' },
    { name: 'Dark Blue', color: '#002060' },
    { name: 'Purple', color: '#7030A0' }
  ];

  // Exact 29 OneNote Online Tags
  const ONENOTE_TAGS = [
    { id: 'todo', label: 'To Do', icon: '☑', glyph: 'checkbox', color: '#3b82f6', shortcut: 'Ctrl+1', isTodo: true },
    { id: 'important', label: 'Important', icon: '★', glyph: 'star', color: '#eab308' },
    { id: 'question', label: 'Question', icon: '?', glyph: 'question', color: '#8b5cf6' },
    { id: 'remember-for-later', label: 'Remember For Later', icon: '🕒', glyph: 'clock', color: '#f59e0b' },
    { id: 'definition', label: 'Definition', icon: '📌', glyph: 'pin', color: '#10b981' },
    { id: 'highlight-tag', label: 'Highlight', icon: '🖍', glyph: 'highlight', color: '#eab308' },
    { id: 'contact', label: 'Contact', icon: '👤', glyph: 'person', color: '#0ea5e9' },
    { id: 'address', label: 'Address', icon: '🏠', glyph: 'home', color: '#10b981' },
    { id: 'phone-number', label: 'Phone Number', icon: '📞', glyph: 'phone', color: '#3b82f6' },
    { id: 'website-to-visit', label: 'Website To Visit', icon: '🌐', glyph: 'globe', color: '#0ea5e9' },
    { id: 'idea', label: 'Idea', icon: '💡', glyph: 'bulb', color: '#f59e0b' },
    { id: 'password', label: 'Password', icon: '🔒', glyph: 'lock', color: '#ef4444' },
    { id: 'critical', label: 'Critical', icon: '!', glyph: 'alert', color: '#ef4444' },
    { id: 'project-a', label: 'Project A', icon: 'A', glyph: 'badge-a', color: '#3b82f6' },
    { id: 'project-b', label: 'Project B', icon: 'B', glyph: 'badge-b', color: '#10b981' },
    { id: 'movie-to-see', label: 'Movie To See', icon: '🎬', glyph: 'film', color: '#a855f7' },
    { id: 'book-to-read', label: 'Book To Read', icon: '📖', glyph: 'book', color: '#0ea5e9' },
    { id: 'music-to-listen-to', label: 'Music To Listen To', icon: '♫', glyph: 'music', color: '#ec4899' },
    { id: 'source-for-article', label: 'Source For Article', icon: '📰', glyph: 'doc', color: '#6366f1' },
    { id: 'remember-for-blog', label: 'Remember For Blog', icon: '✎', glyph: 'edit', color: '#f97316' },
    { id: 'discuss-with-person-a', label: 'Discuss With Person A', icon: '💬', glyph: 'chat', color: '#3b82f6' },
    { id: 'discuss-with-person-b', label: 'Discuss With Person B', icon: '💬', glyph: 'chat', color: '#10b981' },
    { id: 'discuss-with-manager', label: 'Discuss With Manager', icon: '👔', glyph: 'chat-mgr', color: '#8b5cf6' },
    { id: 'send-in-email', label: 'Send In Email', icon: '✉', glyph: 'mail', color: '#0ea5e9' },
    { id: 'schedule-meeting', label: 'Schedule Meeting', icon: '📅', glyph: 'calendar', color: '#6366f1' },
    { id: 'call-back', label: 'Call Back', icon: '📲', glyph: 'callback', color: '#14b8a6' },
    { id: 'todo-priority-1', label: 'To Do Priority 1', icon: '☑1', glyph: 'todo1', color: '#ef4444', isTodo: true, priority: 1 },
    { id: 'todo-priority-2', label: 'To Do Priority 2', icon: '☑2', glyph: 'todo2', color: '#f59e0b', isTodo: true, priority: 2 },
    { id: 'client-request', label: 'Client Request', icon: '⚑', glyph: 'flag', color: '#ec4899' }
  ];

  const PROOFING_LANGUAGES = [
    { code: 'en-US', label: 'English (United States)' },
    { code: 'en-GB', label: 'English (United Kingdom)' },
    { code: 'en-CA', label: 'English (Canada)' },
    { code: 'en-AU', label: 'English (Australia)' },
    { code: 'es-ES', label: 'Spanish (Spain)' },
    { code: 'fr-FR', label: 'French (France)' },
    { code: 'de-DE', label: 'German (Germany)' },
    { code: 'it-IT', label: 'Italian (Italy)' },
    { code: 'pt-BR', label: 'Portuguese (Brazil)' },
    { code: 'nl-NL', label: 'Dutch (Netherlands)' },
    { code: 'ja-JP', label: 'Japanese' },
    { code: 'zh-CN', label: 'Chinese (Simplified)' }
  ];

  const DEFAULT_AUTOCORRECT_RULES = [
    { find: '(c)', replace: '©', onTrigger: 'paren' },
    { find: '(r)', replace: '®', onTrigger: 'paren' },
    { find: '(tm)', replace: '™', onTrigger: 'paren' },
    { find: '--', replace: '—', onTrigger: 'space' },
    { find: '->', replace: '→', onTrigger: 'space' },
    { find: '<-', replace: '←', onTrigger: 'space' },
    { find: '<->', replace: '↔', onTrigger: 'space' },
    { find: '=>', replace: '⇒', onTrigger: 'space' },
    { find: '!=', replace: '≠', onTrigger: 'space' },
    { find: '+-', replace: '±', onTrigger: 'space' },
    { find: '1/2', replace: '½', onTrigger: 'space' },
    { find: '1/4', replace: '¼', onTrigger: 'space' },
    { find: '3/4', replace: '¾', onTrigger: 'space' },
    { find: '...', replace: '…', onTrigger: 'space' },
    { find: 'teh', replace: 'the', onTrigger: 'space' },
    { find: 'recieve', replace: 'receive', onTrigger: 'space' },
    { find: 'seperate', replace: 'separate', onTrigger: 'space' }
  ];

  const FEED_COLORS = [
    { id: 'yellow', name: 'Yellow', bar: '#eab308', bg: 'rgba(250, 204, 21, 0.12)' },
    { id: 'green', name: 'Green', bar: '#22c55e', bg: 'rgba(34, 197, 94, 0.12)' },
    { id: 'pink', name: 'Pink', bar: '#ec4899', bg: 'rgba(236, 72, 153, 0.12)' },
    { id: 'purple', name: 'Purple', bar: '#a855f7', bg: 'rgba(168, 85, 247, 0.12)' },
    { id: 'blue', name: 'Blue', bar: '#38bdf8', bg: 'rgba(56, 189, 248, 0.12)' }
  ];

  // Runtime state
  const DISABLED_RIBBON_TABS = new Set(['home', 'insert', 'view']);
  let currentTab = 'draw';
  let ribbonLayout = 'simplified';
  let isRibbonAutoHide = false;
  let currentViewOnly = true;

  let activeHighlightColor = '#FFFF00';
  let activeFontColor = '#FF0000';
  let activeFontFamily = 'Calibri';
  let activeFontSize = '11';

  let activePopover = null;
  let activePopoverAnchor = null;
  let activePopoverOnClose = null;
  let activeSubmenu = null;
  let activeSubmenuAnchor = null;

  let savedEditorRange = null;
  let formatPainterStyle = null;

  let recognition = null;
  let isDictating = false;
  let isSpellcheckOn = true;
  let hideSpellingErrors = false;
  let proofingLanguage = loadStored(STORAGE_KEYS.proofingLang, 'en-US');
  let autoCorrectEnabled = loadStored(STORAGE_KEYS.autoCorrectEnabled, 'true') !== 'false';
  let autoCorrectRules = loadAutoCorrectRules();

  let findMatches = [];
  let currentMatchIdx = -1;
  let activeFeedColor = 'yellow';
  let feedSearchQuery = '';
  let activeModal = null;
  let undoDepthByKey = Object.create(null);
  let ribbonResizeObs = null;
  let overflowRafId = null;
  let lastRibbonWidth = -1;
  let overflowRestoreFn = null;

  function loadStored(key, fallback) {
    try {
      const val = localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveStored(key, val) {
    try {
      localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  function loadAutoCorrectRules() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.autoCorrectRules);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    return DEFAULT_AUTOCORRECT_RULES.map((r) => ({ ...r }));
  }

  function saveAutoCorrectRules() {
    try {
      localStorage.setItem(STORAGE_KEYS.autoCorrectRules, JSON.stringify(autoCorrectRules));
    } catch (e) {}
    global.CloudBookSync?.persistPreferences?.({ autocorrect_rules: autoCorrectRules });
  }

  function loadFeedNotes() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.feedNotes);
      if (raw !== null) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {}
    const initial = [
      {
        id: 'feed-welcome-1',
        text: 'Quick capture: Jot ideas here or insert them directly into your active page.',
        color: 'yellow',
        pinned: true,
        updatedAt: Date.now()
      },
      {
        id: 'feed-welcome-2',
        text: 'Tip: Press Ctrl+1 for To-Do tags or / in the editor for Notion blocks.',
        color: 'blue',
        pinned: false,
        updatedAt: Date.now() - 60000
      }
    ];
    saveFeedNotes(initial);
    return initial;
  }

  function saveFeedNotes(notes) {
    try {
      localStorage.setItem(STORAGE_KEYS.feedNotes, JSON.stringify(notes));
    } catch (e) {}
    global.CloudBookSync?.persistPreferences?.({ feed_notes: notes });
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isReadOnly() {
    if (typeof isViewOnlyMode !== 'undefined') return Boolean(isViewOnlyMode);
    if (typeof global.isViewOnlyMode !== 'undefined') return Boolean(global.isViewOnlyMode);
    return Boolean(currentViewOnly);
  }

  function ensureEditAllowed() {
    if (isReadOnly()) {
      global.showToast?.('View-only mode: switch to Edit Mode to edit or format');
      return false;
    }
    return true;
  }

  function syncViewOnlyVisuals(viewOnly) {
    currentViewOnly = Boolean(viewOnly);
    document.querySelectorAll('#onenoteRibbon .on-rib-edit').forEach((el) => {
      el.classList.toggle('on-rib-dimmed', currentViewOnly);
    });
    if (typeof syncContextDisabledStates === 'function') {
      syncContextDisabledStates();
    }
  }

  function getEditorBody() {
    return document.getElementById('editableNoteBody');
  }

  function getNoteTitle() {
    return document.getElementById('activeNoteTitle');
  }

  function getEditableContainerForNode(node) {
    const body = getEditorBody();
    const title = getNoteTitle();
    if (body && (body === node || body.contains(node))) return body;
    if (title && (title === node || title.contains(node))) return title;
    return null;
  }

  function saveCurrentSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (getEditableContainerForNode(range.commonAncestorContainer)) {
      savedEditorRange = range.cloneRange();
    }
  }

  function restoreSavedSelection() {
    if (!savedEditorRange) return false;
    if (!getEditableContainerForNode(savedEditorRange.commonAncestorContainer)) return false;
    try {
      const sel = window.getSelection();
      if (!sel) return false;
      sel.removeAllRanges();
      sel.addRange(savedEditorRange);
      return true;
    } catch (e) {
      return false;
    }
  }

  function hasEditorTextSelection() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return false;
    return Boolean(getEditableContainerForNode(sel.anchorNode)) && sel.toString().length > 0;
  }

  function focusEditorIfNeeded() {
    const editor = getEditorBody();
    if (!editor) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && getEditableContainerForNode(sel.anchorNode)) {
      return;
    }
    if (restoreSavedSelection()) {
      return;
    }
    editor.focus();
    try {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
    } catch (e) {}
  }

  function injectStyles() {
    if (document.getElementById('onenoteRibbonStyles')) return;
    const style = document.createElement('style');
    style.id = 'onenoteRibbonStyles';
    style.textContent = `
      #onenoteRibbon {
        overflow: hidden !important;
        scrollbar-width: none;
        -ms-overflow-style: none;
      }
      .cb-rib-overflowed {
        display: none !important;
      }
      .on-rib-disabled {
        opacity: 0.42 !important;
      }
      .cb-overflow-pop {
        width: auto !important;
        max-width: min(92vw, 680px);
        padding: 6px 8px !important;
      }
      .cb-overflow-tray {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .cb-overflow-tray.is-classic-tray {
        align-items: stretch;
        gap: 6px;
      }
      #onenoteRibbon::-webkit-scrollbar {
        display: none;
      }
      #onenoteRibbon.on-ribbon-simplified {
        min-height: 40px;
        height: 40px;
      }
      #onenoteRibbon.on-ribbon-classic {
        min-height: 76px;
        height: auto;
        padding-top: 5px;
        padding-bottom: 4px;
        align-items: stretch;
      }
      .on-classic-group {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        gap: 2px;
        padding: 0 5px;
        flex-shrink: 0;
      }
      .on-classic-body {
        display: flex;
        align-items: center;
        gap: 3px;
        flex: 1;
      }
      .on-classic-rows {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 3px;
      }
      .on-classic-row {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .on-classic-label {
        font-size: 10px;
        line-height: 1;
        color: var(--text-muted);
        letter-spacing: 0.01em;
        white-space: nowrap;
        padding-top: 1px;
      }
      .on-classic-sep {
        width: 1px;
        align-self: stretch;
        margin: 2px 3px;
        background-color: var(--border-subtle);
        flex-shrink: 0;
      }
      .on-rib-tall {
        height: 48px;
        padding: 4px 7px;
        border-radius: 5px;
        border: 1px solid transparent;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        cursor: pointer;
        color: var(--text-main);
        font-size: 11px;
        line-height: 1.1;
        white-space: nowrap;
        transition: background-color 0.12s ease, border-color 0.12s ease, opacity 0.15s ease;
        flex-shrink: 0;
      }
      .on-rib-tall:hover {
        background-color: rgba(128, 128, 128, 0.14);
      }
      .on-rib-tall.is-active {
        background-color: rgba(128, 128, 128, 0.22);
        border-color: var(--border-strong);
      }
      .on-rib-split {
        display: inline-flex;
        align-items: center;
        border-radius: 5px;
        border: 1px solid transparent;
        transition: background-color 0.12s ease, border-color 0.12s ease, opacity 0.15s ease;
        flex-shrink: 0;
      }
      .on-rib-split:hover {
        background-color: rgba(128, 128, 128, 0.14);
      }
      .on-rib-split.is-active {
        background-color: rgba(128, 128, 128, 0.2);
        border-color: var(--border-strong);
      }
      .on-rib-btn {
        height: 26px;
        min-width: 24px;
        padding: 0 4px;
        border-radius: 5px;
        border: 1px solid transparent;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        cursor: pointer;
        color: var(--text-main);
        white-space: nowrap;
        transition: background-color 0.12s ease, border-color 0.12s ease, opacity 0.15s ease;
        flex-shrink: 0;
      }
      .on-rib-btn:hover {
        background-color: rgba(128, 128, 128, 0.14);
      }
      .on-rib-btn.is-active {
        background-color: rgba(128, 128, 128, 0.22);
        border-color: var(--border-strong);
      }
      .on-rib-main {
        height: 26px;
        padding: 0 3px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border-radius: 5px 0 0 5px;
      }
      .on-rib-caret {
        height: 26px;
        width: 12px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        border-radius: 0 5px 5px 0;
        opacity: 0.72;
      }
      .on-rib-caret:hover {
        background-color: rgba(128, 128, 128, 0.14);
        opacity: 1;
      }
      .on-rib-sep {
        height: 18px;
        width: 1px;
        margin: 0 2px;
        background-color: var(--border-subtle);
        flex-shrink: 0;
      }
      .on-rib-dimmed {
        opacity: 0.45 !important;
      }
      .on-rib-select {
        height: 24px;
        border-radius: 5px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface);
        color: var(--text-main);
        font-size: 11.5px;
        padding: 0 6px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: space-between;
        gap: 4px;
        outline: none;
        flex-shrink: 0;
        transition: background-color 0.12s ease, border-color 0.12s ease;
      }
      .on-rib-select:hover, .on-rib-select:focus {
        border-color: var(--border-strong);
        background-color: rgba(128, 128, 128, 0.14);
      }
      .on-rib-select-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        text-align: left;
      }
      .on-popover {
        position: fixed;
        z-index: 60;
        border-radius: 10px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface);
        box-shadow: var(--outline-card-shadow);
        color: var(--text-main);
        padding: 6px;
        min-width: 180px;
      }
      .on-submenu {
        z-index: 65;
      }
      .on-pop-header {
        padding: 4px 8px 6px;
        font-size: 11px;
        font-weight: 600;
        color: var(--text-muted);
      }
      .on-pop-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 5.5px 9px;
        border-radius: 6px;
        font-size: 12.5px;
        text-align: left;
        cursor: pointer;
        color: var(--text-main);
        transition: background-color 0.1s ease;
      }
      .on-pop-item:hover:not(:disabled),
      .on-pop-item.is-submenu-open {
        background-color: rgba(128, 128, 128, 0.15);
      }
      .on-pop-item:disabled {
        opacity: 0.4;
        cursor: default;
      }
      .on-pop-div {
        height: 1px;
        margin: 4px 0;
        background-color: var(--border-subtle);
      }
      .on-font-item {
        width: 100%;
        height: 26px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 0 9px;
        border-radius: 6px;
        font-size: 12.5px;
        line-height: 1.2;
        text-align: left;
        cursor: pointer;
        color: var(--text-main);
        transition: background-color 0.08s ease;
      }
      .on-font-item:hover,
      .on-font-item.is-kbd-focus {
        background-color: rgba(128, 128, 128, 0.14);
      }
      .on-font-item.is-active {
        background-color: rgba(128, 128, 128, 0.2);
      }
      .cb-font-scroll-list {
        max-height: 156px;
        overflow-y: auto;
      }
      .cb-font-scroll-list::-webkit-scrollbar {
        width: 5px;
      }
      .cb-font-scroll-list::-webkit-scrollbar-track {
        background: transparent;
      }
      .cb-font-scroll-list::-webkit-scrollbar-thumb {
        background: rgba(128, 128, 128, 0.45);
        border-radius: 9999px;
      }
      .on-lib-card {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface-variant);
        color: var(--text-main);
        cursor: pointer;
        transition: background-color 0.12s ease, border-color 0.12s ease, transform 0.1s ease;
      }
      .on-lib-card:hover {
        border-color: var(--google-blue);
        background-color: rgba(128, 128, 128, 0.16);
      }
      .on-lib-card.is-active {
        border-color: #a855f7;
        background-color: rgba(168, 85, 247, 0.14);
      }
      .on-style-tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        padding: 6px 4px;
        border-radius: 6px;
        border: 1px solid var(--border-subtle);
        background-color: var(--bg-surface-variant);
        cursor: pointer;
        overflow: hidden;
        transition: border-color 0.12s ease, background-color 0.12s ease;
      }
      .on-style-tile:hover {
        border-color: #a855f7;
        background-color: rgba(168, 85, 247, 0.12);
      }
      .on-dictate-pulse {
        animation: onDictatePulse 1.2s ease-in-out infinite;
      }
      @keyframes onDictatePulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(56, 189, 248, 0.45); }
        50% { box-shadow: 0 0 0 5px rgba(56, 189, 248, 0); }
      }
      .cb-find-mark {
        background-color: rgba(250, 204, 21, 0.35);
        color: inherit;
        border-radius: 2px;
      }
      .cb-find-mark.is-current {
        background-color: #f97316;
        color: #ffffff;
      }
      body.theme-light .cb-onenote-tag {
        color: #1f2937 !important;
      }
    `;
    document.head.appendChild(style);
  }

  // =========================================================================
  // Shared Popover & Nested Submenu Engine
  // =========================================================================

  function closeSubmenu() {
    if (activeSubmenu) {
      activeSubmenu.remove();
      activeSubmenu = null;
    }
    if (activeSubmenuAnchor) {
      activeSubmenuAnchor.classList.remove('is-submenu-open');
      activeSubmenuAnchor = null;
    }
  }

  function closePopover() {
    closeSubmenu();
    if (typeof overflowRestoreFn === 'function') {
      const restore = overflowRestoreFn;
      overflowRestoreFn = null;
      try { restore(); } catch (e) {}
    }
    if (activePopover) {
      activePopover.remove();
      activePopover = null;
    }
    if (activePopoverAnchor) {
      activePopoverAnchor.removeAttribute('aria-expanded');
      activePopoverAnchor.classList.remove('is-pop-open');
      activePopoverAnchor = null;
    }
    if (typeof activePopoverOnClose === 'function') {
      const cb = activePopoverOnClose;
      activePopoverOnClose = null;
      try { cb(); } catch (e) {}
    } else {
      activePopoverOnClose = null;
    }
  }

  function openPopover(anchorEl, contentHtml, width = 210, opts = {}) {
    if (!anchorEl) return null;
    if (anchorEl.closest?.('.cb-overflow-tray, .cb-overflow-pop')) {
      anchorEl = document.getElementById('RibbonOverflowBtn') || anchorEl;
    }
    const toggle = opts.toggle !== false;
    if (toggle && activePopover && activePopoverAnchor === anchorEl) {
      closePopover();
      return null;
    }
    closePopover();
    injectStyles();

    const pop = document.createElement('div');
    pop.className = `on-popover${opts.className ? ` ${opts.className}` : ''}`;
    if (opts.id) pop.id = opts.id;
    pop.style.width = `${width}px`;
    if (opts.padding !== undefined) pop.style.padding = opts.padding;
    if (opts.maxHeight) {
      pop.style.maxHeight = typeof opts.maxHeight === 'number' ? `${opts.maxHeight}px` : opts.maxHeight;
      pop.style.overflowY = 'auto';
    }
    pop.innerHTML = contentHtml;

    pop.addEventListener('mousedown', (e) => {
      if (!e.target.closest('select, input, textarea, [contenteditable="true"]')) {
        e.preventDefault();
      }
    });
    pop.addEventListener('click', (e) => {
      e._inCbPopover = true;
    });

    // Moving to any other main item in the parent popover closes open submenus
    pop.addEventListener('mouseover', (e) => {
      if (!activeSubmenu) return;
      const item = e.target.closest('.on-pop-item');
      if (item && pop.contains(item) && item !== activeSubmenuAnchor) {
        closeSubmenu();
      }
    });

    pop.style.visibility = 'hidden';
    document.body.appendChild(pop);

    const anchorRect = anchorEl.getBoundingClientRect();
    const popRect = pop.getBoundingClientRect();
    const effectiveW = popRect.width || width;
    const effectiveH = popRect.height || 200;

    let left = opts.align === 'right' ? (anchorRect.right - effectiveW) : anchorRect.left;
    if (left + effectiveW > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - effectiveW - 12);
    }
    if (left < 12) left = 12;

    const offsetY = opts.offsetY ?? 4;
    let top = anchorRect.bottom + offsetY;
    if (top + effectiveH > window.innerHeight - 12) {
      const aboveTop = anchorRect.top - effectiveH - offsetY;
      if (aboveTop >= 12) {
        top = aboveTop;
      } else {
        top = Math.max(12, window.innerHeight - effectiveH - 12);
        pop.style.maxHeight = `${Math.max(160, window.innerHeight - top - 12)}px`;
        pop.style.overflowY = 'auto';
      }
    }

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
    pop.style.visibility = 'visible';

    activePopover = pop;
    activePopoverAnchor = anchorEl;
    activePopoverOnClose = typeof opts.onClose === 'function' ? opts.onClose : null;
    anchorEl.setAttribute('aria-expanded', 'true');
    anchorEl.classList.add('is-pop-open');

    if (typeof opts.onOpen === 'function') {
      try { opts.onOpen(pop); } catch (e) {}
    }
    return pop;
  }

  function openSubmenu(anchorItemEl, contentHtml, width = 195, opts = {}) {
    if (!anchorItemEl) return null;
    if (activeSubmenu && activeSubmenuAnchor === anchorItemEl) {
      return activeSubmenu;
    }
    closeSubmenu();
    injectStyles();

    const sub = document.createElement('div');
    sub.className = `on-popover on-submenu${opts.className ? ` ${opts.className}` : ''}`;
    sub.style.width = `${width}px`;
    if (opts.padding !== undefined) sub.style.padding = opts.padding;
    sub.innerHTML = contentHtml;

    sub.addEventListener('mousedown', (e) => {
      if (!e.target.closest('select, input, textarea, [contenteditable="true"]')) {
        e.preventDefault();
      }
    });
    sub.addEventListener('click', (e) => {
      e._inCbPopover = true;
    });

    sub.style.visibility = 'hidden';
    document.body.appendChild(sub);

    const itemRect = anchorItemEl.getBoundingClientRect();
    const subRect = sub.getBoundingClientRect();
    const subW = subRect.width || width;
    const subH = subRect.height || 180;

    // Position cleanly to the right of anchorItemEl, or flip left if near viewport edge
    let left = itemRect.right + 4;
    if (left + subW > window.innerWidth - 12) {
      const leftAlt = itemRect.left - subW - 4;
      left = leftAlt >= 12 ? leftAlt : Math.max(12, window.innerWidth - subW - 12);
    }

    let top = itemRect.top - 6;
    if (top + subH > window.innerHeight - 12) {
      top = Math.max(12, window.innerHeight - subH - 12);
    }
    if (top < 12) top = 12;

    sub.style.left = `${Math.round(left)}px`;
    sub.style.top = `${Math.round(top)}px`;
    sub.style.visibility = 'visible';

    activeSubmenu = sub;
    activeSubmenuAnchor = anchorItemEl;
    anchorItemEl.classList.add('is-submenu-open');
    return sub;
  }

  // =========================================================================
  // Shared Modal Helper (Paragraph Spacing Options, Language, AutoCorrect, Help, Feedback)
  // =========================================================================

  function closeModal() {
    if (activeModal) {
      activeModal.remove();
      activeModal = null;
    }
  }

  function openModal({ id, title, bodyHtml, footerHtml = '', maxWidth = 'max-w-md' }) {
    closePopover();
    closeModal();
    injectStyles();

    const backdrop = document.createElement('div');
    backdrop.id = id || 'cbRibbonModal';
    backdrop.className = 'fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4';
    backdrop.innerHTML = `
      <div class="w-full ${maxWidth} rounded-2xl border overflow-hidden"
           style="background-color: var(--bg-surface); border-color: var(--border-subtle); color: var(--text-main); box-shadow: var(--outline-card-shadow);">
        <div class="px-4 py-3 border-b flex items-center justify-between" style="border-color: var(--border-subtle); background-color: var(--bg-surface-variant);">
          <h3 class="text-sm font-semibold">${escapeHtml(title)}</h3>
          <button type="button" class="on-rib-btn" data-modal-close aria-label="Close">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>
        <div class="p-4 text-xs space-y-3" id="cbModalBody">${bodyHtml}</div>
        ${footerHtml ? `<div class="px-4 py-3 border-t flex items-center justify-end gap-2" style="border-color: var(--border-subtle); background-color: var(--bg-surface-variant);">${footerHtml}</div>` : ''}
      </div>
    `;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.closest('[data-modal-close]')) {
        closeModal();
      }
    });
    document.body.appendChild(backdrop);
    activeModal = backdrop;
    return backdrop;
  }

  // =========================================================================
  // Formatting & Editor Actions
  // =========================================================================

  function getActiveNoteKeySafe() {
    if (typeof currentActiveNoteKey !== 'undefined' && currentActiveNoteKey) return currentActiveNoteKey;
    try { return localStorage.getItem('cloudbook_active_note') || 'avl-trees'; } catch (e) { return 'avl-trees'; }
  }

  function recordNoteEdit(delta = 1) {
    const key = getActiveNoteKeySafe();
    const next = Math.max(0, (undoDepthByKey[key] || 0) + delta);
    undoDepthByKey[key] = next;
  }

  function safeQueryCommandEnabled(cmd) {
    try { return document.queryCommandEnabled(cmd); } catch (e) { return false; }
  }

  function canEditorUndo() {
    if (typeof global.canEditorWordUndo === 'function') {
      return Boolean(global.canEditorWordUndo());
    }
    const key = getActiveNoteKeySafe();
    if ((undoDepthByKey[key] || 0) > 0) return true;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && getEditableContainerForNode(sel.anchorNode)) {
      return safeQueryCommandEnabled('undo');
    }
    return false;
  }

  function canEditorOutdent() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !getEditableContainerForNode(sel.anchorNode)) return false;
    let node = sel.anchorNode;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    if (!node) return false;
    if (node.closest?.('li, blockquote')) return true;
    let cur = node;
    const body = getEditorBody();
    while (cur && cur !== body) {
      if (cur.style && (parseFloat(cur.style.marginLeft) > 0 || parseFloat(cur.style.paddingLeft) > 0)) return true;
      cur = cur.parentElement;
    }
    return safeQueryCommandEnabled('outdent');
  }

  function syncContextDisabledStates() {
    const readOnly = isReadOnly();
    const sel = window.getSelection();
    let node = sel && sel.rangeCount > 0 ? sel.anchorNode : null;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    const titleEl = getNoteTitle();
    const onTitle = Boolean(node && titleEl && (titleEl === node || titleEl.contains(node)));

    const undoMain = document.getElementById('ribUndoMain');
    if (undoMain) {
      const undoDisabled = !readOnly && !canEditorUndo();
      undoMain.classList.toggle('on-rib-disabled', undoDisabled);
      undoMain.setAttribute('aria-disabled', undoDisabled || readOnly ? 'true' : 'false');
    }

    const outdentBtn = document.getElementById('ribOutdentBtn');
    if (outdentBtn) {
      const outdentDisabled = !readOnly && !canEditorOutdent();
      outdentBtn.classList.toggle('on-rib-disabled', outdentDisabled);
      outdentBtn.setAttribute('aria-disabled', outdentDisabled || readOnly ? 'true' : 'false');
    }

    ['Table', 'RecordAudio'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        const titleDisabled = !readOnly && onTitle;
        el.classList.toggle('on-rib-disabled', titleDisabled);
      }
    });
  }

  function execFormat(cmd, value = null) {
    closePopover();
    if (cmd !== 'copy' && !ensureEditAllowed()) return;
    focusEditorIfNeeded();
    if (cmd === 'cut') {
      const txt = window.getSelection()?.toString() || '';
      if (txt && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      document.execCommand('cut');
      recordNoteEdit(1);
    } else if (cmd === 'copy') {
      const txt = window.getSelection()?.toString() || '';
      document.execCommand('copy');
      if (txt && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      return;
    } else {
      document.execCommand(cmd, false, value);
      recordNoteEdit(1);
    }
    global.handleContentEdit?.();
    syncToolbarStates();
  }

  function editorUndoAction() {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    if (typeof global.editorUndo === 'function') {
      global.editorUndo();
    } else {
      document.execCommand('undo');
      global.handleContentEdit?.();
    }
    recordNoteEdit(-1);
    syncToolbarStates();
  }

  function editorRedoAction() {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    if (typeof global.editorRedo === 'function') {
      global.editorRedo();
    } else {
      document.execCommand('redo');
      global.handleContentEdit?.();
    }
    recordNoteEdit(1);
    syncToolbarStates();
  }

  function pasteRichOrText() {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    if (typeof global.handlePasteAction === 'function') {
      global.handlePasteAction();
    } else {
      pastePlainText();
    }
  }

  function pastePlainText() {
    closePopover();
    if (!ensureEditAllowed()) return;
    if (navigator.clipboard?.readText) {
      navigator.clipboard.readText().then((txt) => {
        if (txt) {
          focusEditorIfNeeded();
          document.execCommand('insertText', false, txt);
          global.handleContentEdit?.();
        }
      }).catch(() => {
        global.showToast?.('Use Ctrl+Shift+V to paste plain text');
      });
    } else {
      global.showToast?.('Use Ctrl+Shift+V to paste plain text');
    }
  }

  function getRecentFonts() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.recentFonts);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter((f) => FONT_FAMILIES.includes(f)).slice(0, 3);
          if (valid.length > 0) return valid;
        }
      }
    } catch (e) {}
    return DEFAULT_RECENT_FONTS.slice(0, 3);
  }

  function recordRecentFont(fontFamily) {
    if (!fontFamily || !FONT_FAMILIES.includes(fontFamily)) return;
    const next = [fontFamily, ...getRecentFonts().filter((f) => f !== fontFamily)].slice(0, 3);
    try {
      localStorage.setItem(STORAGE_KEYS.recentFonts, JSON.stringify(next));
    } catch (e) {}
    global.CloudBookSync?.persistPreferences?.({ recent_fonts: next });
  }

  function applyFontFamily(fontFamily) {
    if (!ensureEditAllowed()) {
      syncFontSelectDisplays();
      return;
    }
    restoreSavedSelection();
    focusEditorIfNeeded();
    activeFontFamily = fontFamily;
    recordRecentFont(fontFamily);

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
      const span = document.createElement('span');
      span.style.fontFamily = fontFamily;
      span.appendChild(document.createTextNode('\u200B'));
      const range = sel.getRangeAt(0);
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.setStart(span.firstChild, 1);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      saveCurrentSelection();
      global.handleContentEdit?.();
    } else {
      if (typeof global.changeNoteFont === 'function') {
        global.changeNoteFont(fontFamily);
      } else {
        document.execCommand('fontName', false, fontFamily);
        global.handleContentEdit?.();
      }
      saveCurrentSelection();
    }
    syncFontSelectDisplays();
  }

  function applyFontSize(size) {
    if (!ensureEditAllowed()) {
      syncFontSelectDisplays();
      return;
    }
    restoreSavedSelection();
    focusEditorIfNeeded();
    activeFontSize = String(size);

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && sel.isCollapsed) {
      const span = document.createElement('span');
      span.style.fontSize = `${size}pt`;
      span.appendChild(document.createTextNode('\u200B'));
      const range = sel.getRangeAt(0);
      range.insertNode(span);
      const nextRange = document.createRange();
      nextRange.setStart(span.firstChild, 1);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      global.handleContentEdit?.();
    } else {
      document.execCommand('fontSize', false, '7');
      const editor = getEditorBody();
      const title = getNoteTitle();
      [editor, title].forEach((root) => {
        if (!root) return;
        root.querySelectorAll('font[size="7"]').forEach((el) => {
          el.removeAttribute('size');
          el.style.fontSize = `${size}pt`;
        });
      });
      global.handleContentEdit?.();
    }
    syncFontSelectDisplays();
  }

  function syncFontSelectDisplays() {
    document.querySelectorAll('[data-ribbon-role="fontFamily"]').forEach((sel) => {
      const lbl = sel.querySelector('.on-rib-select-label');
      if (lbl) lbl.textContent = activeFontFamily;
      else if (sel.value !== activeFontFamily) sel.value = activeFontFamily;
    });
    document.querySelectorAll('[data-ribbon-role="fontSize"]').forEach((sel) => {
      const lbl = sel.querySelector('.on-rib-select-label');
      if (lbl) lbl.textContent = String(activeFontSize);
      else if (sel.value !== String(activeFontSize)) sel.value = String(activeFontSize);
    });
  }

  function applyHighlight(color) {
    closePopover();
    if (!ensureEditAllowed()) return;
    activeHighlightColor = color;
    const bar = document.getElementById('ribHighlightBar');
    if (bar) {
      bar.style.backgroundColor = color === 'transparent' ? 'transparent' : color;
      bar.style.border = color === 'transparent' ? '1px solid var(--border-strong)' : 'none';
    }
    focusEditorIfNeeded();
    document.execCommand('hiliteColor', false, color === 'transparent' ? 'transparent' : color);
    global.handleContentEdit?.();
  }

  function applyFontColor(color) {
    closePopover();
    if (!ensureEditAllowed()) return;
    activeFontColor = color;
    const bar = document.getElementById('ribFontColorBar');
    if (bar) {
      bar.style.backgroundColor = color === 'inherit' ? 'var(--text-main)' : color;
    }
    focusEditorIfNeeded();
    if (color === 'inherit') {
      // Clear inline color only (do not strip Bold/Italic/etc.)
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
        const range = sel.getRangeAt(0);
        const container = range.commonAncestorContainer;
        const root = container.nodeType === Node.TEXT_NODE ? container.parentElement : container;
        if (root) {
          root.querySelectorAll('font[color], span[style*="color"]').forEach((el) => {
            if (sel.containsNode(el, true)) {
              el.removeAttribute('color');
              el.style.color = '';
            }
          });
        }
        const marker = '#010203';
        document.execCommand('foreColor', false, marker);
        const editor = getEditorBody();
        editor?.querySelectorAll('font[color="#010203"], span[style*="rgb(1, 2, 3)"]').forEach((el) => {
          el.removeAttribute('color');
          el.style.color = '';
        });
      }
    } else {
      document.execCommand('foreColor', false, color);
    }
    global.handleContentEdit?.();
  }

  function clearFormatting() {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    document.execCommand('removeFormat', false, null);
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      let node = sel.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const span = node?.closest?.('span[style], font');
      if (span && getEditorBody()?.contains(span)) {
        span.removeAttribute('style');
        span.removeAttribute('color');
        span.removeAttribute('face');
        span.removeAttribute('size');
      }
    }
    global.handleContentEdit?.();
    syncToolbarStates();
  }

  function applyListStyle(listTag, styleType) {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    const cmd = listTag === 'ul' ? 'insertUnorderedList' : 'insertOrderedList';
    if (!document.queryCommandState(cmd)) {
      document.execCommand(cmd, false, null);
    }
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      let node = sel.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const list = node?.closest(listTag);
      if (list) {
        list.style.listStyleType = styleType;
        list.style.paddingLeft = '1.5rem';
      }
    }
    global.handleContentEdit?.();
    syncToolbarStates();
  }

  function getCurrentParagraphBlocks() {
    const editor = getEditorBody();
    if (!editor) return [];
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editor.contains(sel.anchorNode)) {
      return [];
    }

    const BLOCK_TAGS = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'BLOCKQUOTE']);
    function findLeafBlock(node) {
      let cur = node?.nodeType === Node.TEXT_NODE ? node.parentElement : node;
      while (cur && cur !== editor) {
        if (BLOCK_TAGS.has(cur.tagName)) return cur;
        if (cur.tagName === 'DIV') {
          const hasChildBlock = Array.from(cur.children).some((c) => BLOCK_TAGS.has(c.tagName) || c.tagName === 'DIV');
          if (!hasChildBlock) return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    }

    const range = sel.getRangeAt(0);
    const blocks = new Set();
    const startBlock = findLeafBlock(range.startContainer);
    const endBlock = findLeafBlock(range.endContainer);
    if (startBlock) blocks.add(startBlock);
    if (endBlock) blocks.add(endBlock);

    if (blocks.size === 0) {
      document.execCommand('formatBlock', false, '<p>');
      const nextSel = window.getSelection();
      if (nextSel && nextSel.rangeCount > 0) {
        const blk = findLeafBlock(nextSel.anchorNode);
        if (blk) blocks.add(blk);
      }
    } else if (!range.collapsed) {
      editor.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote').forEach((el) => {
        if (sel.containsNode(el, true)) blocks.add(el);
      });
    }
    return Array.from(blocks);
  }

  function setParagraphDirection(dir) {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    const blocks = getCurrentParagraphBlocks();
    if (blocks.length === 0) {
      const editor = getEditorBody();
      if (editor) editor.setAttribute('dir', dir);
    } else {
      blocks.forEach((b) => {
        b.setAttribute('dir', dir);
        b.style.direction = dir;
      });
    }
    global.handleContentEdit?.();
  }

  function applyParagraphSpacing(lineHeight, spaceBeforePt = null, spaceAfterPt = null) {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    const blocks = getCurrentParagraphBlocks();
    const targets = blocks.length > 0 ? blocks : [getEditorBody()].filter(Boolean);
    targets.forEach((b) => {
      if (lineHeight !== null && lineHeight !== undefined && lineHeight !== '') {
        b.style.lineHeight = String(lineHeight);
      }
      if (spaceBeforePt !== null && spaceBeforePt !== undefined && spaceBeforePt !== '') {
        b.style.marginTop = `${spaceBeforePt}pt`;
      }
      if (spaceAfterPt !== null && spaceAfterPt !== undefined && spaceAfterPt !== '') {
        b.style.marginBottom = `${spaceAfterPt}pt`;
      }
    });
    global.handleContentEdit?.();
  }

  function applyHeadingStyle(tag) {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    if (tag === 'clear') {
      document.execCommand('formatBlock', false, '<p>');
      document.execCommand('removeFormat', false, null);
      const sel = window.getSelection();
      let node = sel?.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const p = node?.closest('p');
      if (p) {
        p.removeAttribute('class');
        p.removeAttribute('data-cb-style');
        p.style.color = '';
      }
      global.handleContentEdit?.();
      syncToolbarStates();
      return;
    }
    if (tag === 'code') {
      if (typeof global.insertCodeSnippet === 'function') {
        global.insertCodeSnippet();
      } else {
        document.execCommand('formatBlock', false, '<pre>');
        global.handleContentEdit?.();
      }
      return;
    }
    if (tag === 'p') {
      document.execCommand('formatBlock', false, '<p>');
      const sel = window.getSelection();
      let node = sel?.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const p = node?.closest('p');
      if (p) {
        p.className = '';
        p.setAttribute('data-cb-style', 'normal');
        p.style.color = '';
      }
    } else if (tag === 'blockquote' || tag === 'citation') {
      document.execCommand('formatBlock', false, '<blockquote>');
      const sel = window.getSelection();
      let node = sel?.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const bq = node?.closest('blockquote');
      if (bq) {
        bq.setAttribute('data-cb-style', tag === 'citation' ? 'citation' : 'quote');
        bq.className = tag === 'citation'
          ? 'my-2 pl-3 border-l-2 text-xs italic opacity-80'
          : 'my-3 pl-4 py-1 border-l-4 italic text-sm';
        bq.style.borderColor = tag === 'citation' ? 'var(--border-strong)' : 'var(--google-blue)';
        bq.style.color = tag === 'citation' ? 'var(--text-muted)' : 'var(--text-secondary)';
      }
    } else if (tag === 'title') {
      document.execCommand('formatBlock', false, '<h1>');
      const sel = window.getSelection();
      let node = sel?.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const h = node?.closest('h1');
      if (h) {
        h.setAttribute('data-cb-style', 'title');
        h.className = 'text-3xl md:text-4xl font-light pt-2 pb-2 tracking-tight';
        h.style.color = 'var(--text-main)';
        h.style.fontFamily = "'Calibri Light', 'Calibri', sans-serif";
      }
    } else {
      document.execCommand('formatBlock', false, `<${tag}>`);
      const sel = window.getSelection();
      let node = sel?.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
      const heading = node?.closest('h1, h2, h3, h4, h5, h6');
      if (heading) {
        heading.setAttribute('data-cb-style', tag);
        const sizeMap = {
          h1: 'text-3xl font-bold pt-4 pb-1',
          h2: 'text-2xl font-bold pt-3 pb-1',
          h3: 'text-xl font-semibold pt-2 pb-1',
          h4: 'text-base font-semibold pt-2 pb-0.5',
          h5: 'text-sm font-semibold pt-1.5 pb-0.5',
          h6: 'text-xs font-semibold uppercase tracking-wide pt-1.5 pb-0.5'
        };
        heading.className = sizeMap[tag] || 'font-bold';
        heading.style.color = 'var(--text-main)';
      }
    }
    global.handleContentEdit?.();
    syncToolbarStates();
  }

  // =========================================================================
  // Format Painter
  // =========================================================================

  function toggleFormatPainter() {
    closePopover();
    if (!ensureEditAllowed()) return;
    const btn = document.getElementById('ribFormatPainterBtn');
    if (formatPainterStyle) {
      formatPainterStyle = null;
      btn?.classList.remove('is-active');
      global.showToast?.('Format Painter turned off');
      return;
    }

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !getEditableContainerForNode(sel.anchorNode)) {
      global.showToast?.('Place cursor on formatted text first, then click Format Painter');
      return;
    }
    let node = sel.anchorNode;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    if (!node) return;
    const cs = window.getComputedStyle(node);
    formatPainterStyle = {
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      textDecorationLine: cs.textDecorationLine,
      color: cs.color,
      backgroundColor: cs.backgroundColor
    };
    btn?.classList.add('is-active');
    global.showToast?.('Format Painter armed — select text to apply style');
  }

  function handleFormatPainterApply() {
    if (!formatPainterStyle) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !hasEditorTextSelection()) return;

    const span = document.createElement('span');
    span.style.fontFamily = formatPainterStyle.fontFamily;
    span.style.fontSize = formatPainterStyle.fontSize;
    span.style.fontWeight = formatPainterStyle.fontWeight;
    span.style.fontStyle = formatPainterStyle.fontStyle;
    if (formatPainterStyle.textDecorationLine && formatPainterStyle.textDecorationLine !== 'none') {
      span.style.textDecoration = formatPainterStyle.textDecorationLine;
    }
    span.style.color = formatPainterStyle.color;
    if (
      formatPainterStyle.backgroundColor &&
      formatPainterStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' &&
      formatPainterStyle.backgroundColor !== 'transparent'
    ) {
      span.style.backgroundColor = formatPainterStyle.backgroundColor;
    }

    const range = sel.getRangeAt(0);
    try {
      const contents = range.extractContents();
      span.appendChild(contents);
      range.insertNode(span);
    } catch (e) {}

    formatPainterStyle = null;
    document.getElementById('ribFormatPainterBtn')?.classList.remove('is-active');
    global.handleContentEdit?.();
    global.showToast?.('Applied copied formatting');
  }

  // =========================================================================
  // Toolbar State Sync
  // =========================================================================

  function matchFontPreset(rawFont) {
    if (!rawFont) return null;
    const clean = String(rawFont).replace(/["']/g, '').trim().toLowerCase();
    for (const f of FONT_FAMILIES) {
      if (clean === f.toLowerCase()) return f;
    }
    for (const f of FONT_MATCH_ORDER) {
      if (clean.includes(f.toLowerCase())) return f;
    }
    return null;
  }

  function matchFontSizePreset(rawSize) {
    if (!rawSize) return null;
    const str = String(rawSize).trim().toLowerCase();
    const num = parseFloat(str);
    if (!Number.isFinite(num) || num <= 0) return null;
    const pt = str.endsWith('pt') ? num : (num * 0.75);
    let best = FONT_SIZES[0];
    let bestDiff = Infinity;
    for (const preset of FONT_SIZES) {
      const diff = Math.abs(preset - pt);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = preset;
      }
    }
    return String(best);
  }

  function findFormattingNode(sel, selector) {
    if (!sel || sel.rangeCount === 0) return null;
    const candidates = [
      { node: sel.focusNode, offset: sel.focusOffset },
      { node: sel.anchorNode, offset: sel.anchorOffset }
    ];
    for (const { node: rawNode, offset } of candidates) {
      if (!rawNode) continue;
      const el = rawNode.nodeType === Node.TEXT_NODE ? rawNode.parentElement : rawNode;
      const found = el?.closest?.(selector);
      if (found) return found;
      if (rawNode.nodeType === Node.TEXT_NODE && offset === rawNode.length && rawNode.nextSibling?.nodeType === Node.ELEMENT_NODE) {
        if (rawNode.nextSibling.matches?.(selector)) return rawNode.nextSibling;
      }
      if (rawNode.nodeType === Node.ELEMENT_NODE) {
        const child = rawNode.childNodes[offset] || rawNode.childNodes[Math.max(0, offset - 1)];
        const childEl = child?.nodeType === Node.TEXT_NODE ? child.parentElement : child;
        const childFound = childEl?.closest?.(selector) || childEl?.querySelector?.(selector);
        if (childFound) return childFound;
      }
    }
    return null;
  }

  function syncToolbarStates() {
    saveCurrentSelection();

    const sel = window.getSelection();
    const container = sel && sel.rangeCount > 0 ? getEditableContainerForNode(sel.anchorNode) : null;
    if (container) {
      try {
        document.getElementById('ribBoldBtn')?.classList.toggle('is-active', document.queryCommandState('bold'));
        document.getElementById('ribItalicBtn')?.classList.toggle('is-active', document.queryCommandState('italic'));
        document.getElementById('ribUnderlineBtn')?.classList.toggle('is-active', document.queryCommandState('underline'));
        document.getElementById('ribBulletsSplit')?.classList.toggle('is-active', document.queryCommandState('insertUnorderedList'));
        document.getElementById('ribNumbersSplit')?.classList.toggle('is-active', document.queryCommandState('insertOrderedList'));
      } catch (e) {}

      let node = sel.anchorNode;
      if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;

      const titleEl = getNoteTitle();
      const onTitle = Boolean(titleEl && (titleEl === node || titleEl.contains(node))) || Boolean(node?.closest?.('[data-cb-style="title"]'));

      const explicitFontEl = findFormattingNode(sel, 'font[face], [style*="font-family"]');
      if (explicitFontEl) {
        const raw = explicitFontEl.getAttribute?.('face') || explicitFontEl.style?.fontFamily;
        const matched = matchFontPreset(raw);
        if (matched) activeFontFamily = matched;
        else activeFontFamily = onTitle ? 'Calibri Light' : 'Calibri';
      } else {
        activeFontFamily = onTitle ? 'Calibri Light' : 'Calibri';
      }

      const explicitSizeEl = findFormattingNode(sel, '[style*="font-size"]');
      if (explicitSizeEl) {
        const matchedSz = matchFontSizePreset(explicitSizeEl.style.fontSize);
        if (matchedSz) activeFontSize = matchedSz;
      } else {
        activeFontSize = onTitle ? '26' : '11';
      }

      syncFontSelectDisplays();
    }

    document.getElementById('ribFormatPainterBtn')?.classList.toggle('is-active', Boolean(formatPainterStyle));
    document.getElementById('ribDictateBtn')?.classList.toggle('is-active', Boolean(isDictating));
    document.getElementById('ribSpellcheckBtn')?.classList.toggle('is-active', Boolean(isSpellcheckOn && !hideSpellingErrors));
    const findBar = document.getElementById('cbFindBar');
    document.getElementById('ribFindBtn')?.classList.toggle('is-active', Boolean(findBar && !findBar.classList.contains('hidden')));
    syncContextDisabledStates();
  }

  // =========================================================================
  // Home Tab Popover Menus
  // =========================================================================

  function openUndoMenu(el) {
    openPopover(el, `
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.editorUndo()">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>
          <span>Undo</span>
        </span>
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.editorRedo()">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 0 0 4 14.5v0A5.5 5.5 0 0 0 9.5 20H13"/></svg>
          <span>Redo</span>
        </span>
      </button>
    `, 165);
  }

  function openClipboardMenu(el) {
    const hasSel = hasEditorTextSelection();
    openPopover(el, `
      <button type="button" class="on-pop-item" ${hasSel ? '' : 'disabled'} onclick="CloudBookRibbon.execFormat('cut')">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>
          <span>Cut</span>
        </span>
      </button>
      <button type="button" class="on-pop-item" ${hasSel ? '' : 'disabled'} onclick="CloudBookRibbon.execFormat('copy')">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          <span>Copy</span>
        </span>
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.pasteRichOrText()">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>
          <span>Paste</span>
        </span>
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.pastePlainText()">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M12 12v5"/></svg>
          <span>Paste Text Only</span>
        </span>
      </button>
    `, 185);
  }

  function openHighlightMenu(el) {
    const swatches = HIGHLIGHT_SWATCHES.map((s) => {
      const selected = activeHighlightColor.toUpperCase() === s.color.toUpperCase();
      return `
        <button type="button" title="${s.name}" aria-label="${s.name}"
                onclick="CloudBookRibbon.applyHighlight('${s.color}')"
                class="w-6 h-6 rounded-full border transition hover:scale-110 cursor-pointer flex items-center justify-center"
                style="background-color: ${s.color}; border-color: ${selected ? 'var(--text-main)' : 'var(--border-strong)'}; box-shadow: ${selected ? '0 0 0 2px #a855f7' : 'none'};">
        </button>
      `;
    }).join('');
    openPopover(el, `
      <div class="grid grid-cols-5 gap-2 p-2 justify-items-center">${swatches}</div>
      <div class="on-pop-div"></div>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.applyHighlight('transparent')">
        <span class="flex items-center gap-2">
          <span class="w-4 h-4 rounded-full border inline-flex items-center justify-center text-[10px]" style="border-color: var(--border-strong);">✕</span>
          <span>No Color</span>
        </span>
      </button>
    `, 180);
  }

  function renderColorSwatchBtn(item) {
    const selected = activeFontColor.toUpperCase() === item.color.toUpperCase();
    return `
      <button type="button" title="${item.name} (${item.color})" aria-label="${item.name}"
              onclick="CloudBookRibbon.applyFontColor('${item.color}')"
              class="w-4 h-4 rounded-xs border transition hover:scale-125 cursor-pointer"
              style="background-color: ${item.color}; border-color: ${selected ? '#a855f7' : 'rgba(128,128,128,0.4)'}; box-shadow: ${selected ? '0 0 0 1.5px #a855f7' : 'none'};"></button>
    `;
  }

  function openFontColorMenu(el) {
    const baseRow = THEME_BASE_COLORS.map(renderColorSwatchBtn).join('');
    const tintRows = THEME_TINTS_SHADES.map((row) => `
      <div class="grid grid-cols-10 gap-1">${row.map((hex) => renderColorSwatchBtn({ name: hex, color: hex })).join('')}</div>
    `).join('');
    const stdRow = STANDARD_COLORS.map(renderColorSwatchBtn).join('');

    openPopover(el, `
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.applyFontColor('inherit')">
        <span class="flex items-center gap-2">
          <span class="w-4 h-4 rounded-xs border inline-block" style="background-color: var(--text-main); border-color: var(--border-strong);"></span>
          <span>Automatic</span>
        </span>
      </button>
      <div class="on-pop-div"></div>
      <div class="px-1.5 py-1 space-y-1.5">
        <div class="grid grid-cols-10 gap-1">${baseRow}</div>
        <div class="on-pop-div"></div>
        <div class="space-y-1">${tintRows}</div>
      </div>
      <div class="on-pop-div"></div>
      <div class="on-pop-header" style="padding-bottom: 3px;">Standard Colors</div>
      <div class="px-1.5 pb-1.5 grid grid-cols-10 gap-1">${stdRow}</div>
    `, 222);
  }

  function buildFontPreviewStyle(fontName) {
    const safe = fontName.replace(/"/g, '&quot;');
    let extraWeight = '';
    if (fontName === 'Calibri Light' || fontName === 'Segoe UI Light') extraWeight = ' font-weight: 300;';
    else if (fontName === 'Arial Black') extraWeight = ' font-weight: 900;';
    return `font-family: '${safe}', sans-serif;${extraWeight}`;
  }

  function renderFontMenuRow(f) {
    const isActive = f === activeFontFamily;
    const safe = f.replace(/"/g, '&quot;');
    return `<button type="button" role="option" aria-selected="${isActive ? 'true' : 'false'}" class="on-font-item${isActive ? ' is-active' : ''}" data-val="${safe}" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.applyFontFamily(this.dataset.val); CloudBookRibbon.closePopover();"><span class="truncate" style="${buildFontPreviewStyle(f)}">${safe}</span>${isActive ? '<span class="text-purple-400 flex-shrink-0">✓</span>' : ''}</button>`;
  }

  function openFontFamilyMenu(el) {
    const recent = getRecentFonts().slice(0, 3);
    const recentHtml = recent.map(renderFontMenuRow).join('');
    const allHtml = FONT_FAMILIES.map(renderFontMenuRow).join('');
    let typeBuffer = '';
    let typeTimer = null;

    const onKeyDown = (e) => {
      if (!activePopover || !activePopover.classList.contains('cb-font-dropdown-pop')) return;
      const items = Array.from(activePopover.querySelectorAll('.on-font-item'));
      if (!items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const curIdx = items.findIndex((btn) => btn.classList.contains('is-kbd-focus') || btn.classList.contains('is-active'));
        const nextIdx = e.key === 'ArrowDown'
          ? (curIdx + 1) % items.length
          : (curIdx - 1 + items.length) % items.length;
        items.forEach((b) => b.classList.remove('is-kbd-focus'));
        items[nextIdx].classList.add('is-kbd-focus');
        items[nextIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        const focused = activePopover.querySelector('.on-font-item.is-kbd-focus');
        if (focused) {
          e.preventDefault();
          focused.click();
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        typeBuffer += e.key.toLowerCase();
        clearTimeout(typeTimer);
        typeTimer = setTimeout(() => { typeBuffer = ''; }, 700);
        const match = items.find((btn) => (btn.dataset.val || '').toLowerCase().startsWith(typeBuffer));
        if (match) {
          items.forEach((b) => b.classList.remove('is-kbd-focus'));
          match.classList.add('is-kbd-focus');
          match.scrollIntoView({ block: 'nearest' });
        }
      }
    };

    openPopover(
      el,
      `
        <div class="on-pop-header" style="padding: 2px 8px 4px;">Recent</div>
        <div role="group" aria-label="Recent">${recentHtml}</div>
        <div class="on-pop-div"></div>
        <div class="on-pop-header" style="padding: 2px 8px 4px;">All Fonts</div>
        <div id="cbAllFontsList" role="group" aria-label="All Fonts" class="cb-font-scroll-list">${allHtml}</div>
      `,
      195,
      {
        className: 'cb-font-dropdown-pop',
        offsetY: 2,
        onOpen: () => {
          document.addEventListener('keydown', onKeyDown, true);
        },
        onClose: () => {
          clearTimeout(typeTimer);
          document.removeEventListener('keydown', onKeyDown, true);
        }
      }
    );
  }

  function openFontSizeMenu(el) {
    const items = FONT_SIZES.map((s) => {
      const isActive = String(s) === String(activeFontSize);
      return `<button type="button" role="option" aria-selected="${isActive ? 'true' : 'false'}" class="on-font-item ${isActive ? 'is-active' : ''}" data-val="${s}" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.applyFontSize(this.dataset.val); CloudBookRibbon.closePopover();"><span>${s}</span>${isActive ? '<span class="text-purple-400">✓</span>' : ''}</button>`;
    }).join('');
    openPopover(el, `<div class="on-pop-header" style="padding: 2px 8px 4px;">Font Size</div><div class="cb-font-scroll-list" role="group" aria-label="Font Size">${items}</div>`, 110);
  }

  function openFontOverflowMenu(el) {
    const isSub = (() => { try { return document.queryCommandState('subscript'); } catch (e) { return false; } })();
    const isSup = (() => { try { return document.queryCommandState('superscript'); } catch (e) { return false; } })();
    const isStrike = (() => { try { return document.queryCommandState('strikeThrough'); } catch (e) { return false; } })();

    openPopover(el, `
      <div class="on-pop-header">Font</div>
      <div class="xl:hidden px-1.5 pb-2 space-y-1.5">
        <div class="flex items-center gap-1.5">
          <button type="button" id="ribbonPopFontFamily" data-ribbon-role="fontFamily"
                  onmousedown="event.preventDefault()"
                  onclick="CloudBookRibbon.openFontFamilyMenu(this)"
                  class="on-rib-select flex-1" aria-label="Font"><span class="on-rib-select-label">${activeFontFamily}</span>${ICONS.caret}</button>
          <button type="button" id="ribbonPopFontSize" data-ribbon-role="fontSize"
                  onmousedown="event.preventDefault()"
                  onclick="CloudBookRibbon.openFontSizeMenu(this)"
                  class="on-rib-select w-14" aria-label="Font Size"><span class="on-rib-select-label">${activeFontSize}</span>${ICONS.caret}</button>
        </div>
        <div class="on-pop-div"></div>
      </div>
      <button type="button" class="on-pop-item ${isSub ? 'is-active' : ''}" onclick="CloudBookRibbon.execFormat('subscript')">
        <span class="flex items-center gap-2"><span class="w-4 text-center font-serif">x<sub>2</sub></span><span>Subscript</span></span>
        ${isSub ? '<span class="text-purple-400">✓</span>' : ''}
      </button>
      <button type="button" class="on-pop-item ${isSup ? 'is-active' : ''}" onclick="CloudBookRibbon.execFormat('superscript')">
        <span class="flex items-center gap-2"><span class="w-4 text-center font-serif">x<sup>2</sup></span><span>Superscript</span></span>
        ${isSup ? '<span class="text-purple-400">✓</span>' : ''}
      </button>
      <button type="button" class="on-pop-item ${isStrike ? 'is-active' : ''}" onclick="CloudBookRibbon.execFormat('strikeThrough')">
        <span class="flex items-center gap-2"><span class="w-4 text-center line-through">ab</span><span>Strikethrough</span></span>
        ${isStrike ? '<span class="text-purple-400">✓</span>' : ''}
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.clearFormatting()">
        <span class="flex items-center gap-2"><span class="w-4 text-center font-semibold">A<span class="text-[10px] opacity-70">⌫</span></span><span>Clear Formatting</span></span>
      </button>
    `, 230);
  }

  function openBulletsMenu(el) {
    const items = [
      { type: 'disc', label: 'Filled Circle', glyph: '•' },
      { type: 'circle', label: 'Hollow Circle', glyph: '◦' },
      { type: 'square', label: 'Solid Square', glyph: '▪' }
    ];
    const cards = items.map((it) => `
      <button type="button" title="${it.label}" aria-label="${it.label}"
              onclick="CloudBookRibbon.applyListStyle('ul', '${it.type}')"
              class="on-lib-card h-11 w-12 text-lg leading-none">
        <span>${it.glyph}</span>
      </button>
    `).join('');

    openPopover(el, `
      <div class="on-pop-header">Bullet Library</div>
      <div class="grid grid-cols-3 gap-1.5 px-1.5 pb-1.5 justify-items-center">${cards}</div>
    `, 180);
  }

  function openNumbersMenu(el) {
    const items = [
      { type: 'decimal', label: '1, 2, 3', lines: ['1.', '2.', '3.'] },
      { type: 'lower-alpha', label: 'a, b, c', lines: ['a.', 'b.', 'c.'] },
      { type: 'lower-roman', label: 'i, ii, iii', lines: ['i.', 'ii.', 'iii.'] },
      { type: 'upper-alpha', label: 'A, B, C', lines: ['A.', 'B.', 'C.'] },
      { type: 'upper-roman', label: 'I, II, III', lines: ['I.', 'II.', 'III.'] }
    ];
    const cards = items.map((it) => `
      <button type="button" title="${it.label}" aria-label="${it.label}"
              onclick="CloudBookRibbon.applyListStyle('ol', '${it.type}')"
              class="on-lib-card h-12 w-full px-1.5 py-1 items-start gap-[2px]">
        ${it.lines.map((ln) => `
          <div class="flex items-center gap-1 w-full">
            <span class="text-[8.5px] leading-none font-medium w-3.5 text-right opacity-85">${ln}</span>
            <span class="flex-1 h-[1.5px] rounded-full opacity-45" style="background-color: var(--text-main);"></span>
          </div>
        `).join('')}
      </button>
    `).join('');

    openPopover(el, `
      <div class="on-pop-header">Numbering Library</div>
      <div class="grid grid-cols-5 gap-1.5 px-1 pb-1">${cards}</div>
    `, 270);
  }

  function openParagraphSpacingSubmenu(itemEl) {
    const blocks = getCurrentParagraphBlocks();
    const curLH = blocks[0]?.style?.lineHeight || '';
    const presets = ['1', '1.15', '1.5', '2', '2.5', '3'];
    const rows = presets.map((val) => {
      const active = curLH === val;
      return `
        <button type="button" class="on-pop-item" onclick="CloudBookRibbon.applyParagraphSpacing('${val}')">
          <span>${val}</span>
          ${active ? '<span class="text-purple-400">✓</span>' : ''}
        </button>
      `;
    }).join('');

    openSubmenu(itemEl, `
      <div class="on-pop-header">Paragraph Spacing</div>
      ${rows}
      <div class="on-pop-div"></div>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.openParagraphSpacingModal()">
        <span>Paragraph Spacing Options...</span>
      </button>
    `, 210);
  }

  function openParagraphSpacingModal() {
    const blocks = getCurrentParagraphBlocks();
    const sample = blocks[0] || getEditorBody();
    const curLH = parseFloat(sample?.style?.lineHeight) || 1.5;
    const curBefore = parseFloat(sample?.style?.marginTop) || 0;
    const curAfter = parseFloat(sample?.style?.marginBottom) || 8;

    openModal({
      id: 'cbSpacingModal',
      title: 'Paragraph Spacing Options',
      maxWidth: 'max-w-sm',
      bodyHtml: `
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-3">
            <label for="cbLineSpacingInput" class="font-medium">Line Spacing</label>
            <input id="cbLineSpacingInput" type="number" step="0.05" min="0.5" max="5" value="${curLH}"
                   class="w-24 px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                   style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
          </div>
          <div class="flex items-center justify-between gap-3">
            <label for="cbSpaceBeforeInput" class="font-medium">Before Paragraph (pt)</label>
            <input id="cbSpaceBeforeInput" type="number" step="1" min="0" max="72" value="${curBefore}"
                   class="w-24 px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                   style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
          </div>
          <div class="flex items-center justify-between gap-3">
            <label for="cbSpaceAfterInput" class="font-medium">After Paragraph (pt)</label>
            <input id="cbSpaceAfterInput" type="number" step="1" min="0" max="72" value="${curAfter}"
                   class="w-24 px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
                   style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" data-modal-close class="px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                style="border-color: var(--border-subtle);">Cancel</button>
        <button type="button" id="cbApplySpacingBtn" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style="background-color: #7c3aed;">Apply</button>
      `
    });

    document.getElementById('cbApplySpacingBtn')?.addEventListener('click', () => {
      const lh = document.getElementById('cbLineSpacingInput')?.value || '1.5';
      const before = document.getElementById('cbSpaceBeforeInput')?.value || '0';
      const after = document.getElementById('cbSpaceAfterInput')?.value || '8';
      closeModal();
      applyParagraphSpacing(lh, before, after);
    });
  }

  function openParagraphAlignmentMenu(el) {
    const blocks = getCurrentParagraphBlocks();
    const curDir = blocks[0]?.getAttribute('dir') || 'ltr';

    openPopover(el, `
      <div class="lg:hidden">
        <button type="button" class="on-pop-item" onclick="CloudBookRibbon.execFormat('outdent')">
          <span>Decrease Indent</span><span class="opacity-60">⇤</span>
        </button>
        <button type="button" class="on-pop-item" onclick="CloudBookRibbon.execFormat('indent')">
          <span>Increase Indent</span><span class="opacity-60">⇥</span>
        </button>
        <div class="on-pop-div"></div>
      </div>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.execFormat('justifyLeft')">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>
          <span>Align Left</span>
        </span>
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.execFormat('justifyCenter')">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>
          <span>Center</span>
        </span>
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.execFormat('justifyRight')">
        <span class="flex items-center gap-2">
          <svg class="w-3.5 h-3.5 opacity-80" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>
          <span>Align Right</span>
        </span>
      </button>
      <div class="on-pop-div"></div>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.setParagraphDirection('ltr')">
        <span class="flex items-center gap-2">
          <span class="text-[11px] font-mono opacity-80">¶→</span>
          <span>Left-to-Right</span>
        </span>
        ${curDir === 'ltr' ? '<span class="text-purple-400">✓</span>' : ''}
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.setParagraphDirection('rtl')">
        <span class="flex items-center gap-2">
          <span class="text-[11px] font-mono opacity-80">←¶</span>
          <span>Right-to-Left</span>
        </span>
        ${curDir === 'rtl' ? '<span class="text-purple-400">✓</span>' : ''}
      </button>
      <div class="on-pop-div"></div>
      <button type="button" id="cbParagraphSpacingTrigger" class="on-pop-item"
              onmouseenter="CloudBookRibbon.openParagraphSpacingSubmenu(this)"
              onclick="CloudBookRibbon.openParagraphSpacingSubmenu(this)">
        <span>Paragraph Spacing</span>
        <svg class="w-3 h-3 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    `, 205);
  }

  function openStylesMenu(el) {
    const gallery = [
      { id: 'p', label: 'Normal', preview: 'AaBb', style: 'font-size:12px;' },
      { id: 'h1', label: 'Heading 1', preview: 'AaBb', style: 'font-size:14px; font-weight:700; color:var(--google-blue);' },
      { id: 'h2', label: 'Heading 2', preview: 'AaBb', style: 'font-size:13px; font-weight:700; color:var(--google-blue);' },
      { id: 'h3', label: 'Heading 3', preview: 'AaBb', style: 'font-size:12.5px; font-weight:600;' },
      { id: 'h4', label: 'Heading 4', preview: 'AaBb', style: 'font-size:12px; font-weight:600; font-style:italic;' },
      { id: 'h5', label: 'Heading 5', preview: 'AaBb', style: 'font-size:11.5px; font-weight:500;' },
      { id: 'h6', label: 'Heading 6', preview: 'AaBb', style: 'font-size:10.5px; text-transform:uppercase; font-weight:600;' },
      { id: 'title', label: 'Title', preview: 'Title', style: 'font-size:14px; font-weight:300; letter-spacing:-0.02em;' },
      { id: 'citation', label: 'Citation', preview: 'Cite', style: 'font-size:11px; font-style:italic; opacity:0.75;' },
      { id: 'blockquote', label: 'Quote', preview: '"Aa"', style: 'font-size:12px; font-style:italic; border-left:2px solid var(--google-blue); padding-left:4px;' },
      { id: 'code', label: 'Code', preview: '&lt;/&gt;', style: 'font-size:11.5px; font-family:monospace;' }
    ];

    const tiles = gallery.map((s) => `
      <button type="button" class="on-style-tile" title="${s.label}" onclick="CloudBookRibbon.applyHeadingStyle('${s.id}')">
        <span class="leading-tight" style="${s.style}">${s.preview}</span>
        <span class="text-[10px] truncate w-full text-center" style="color: var(--text-muted);">${s.label}</span>
      </button>
    `).join('');

    openPopover(el, `
      <div class="on-pop-header">Styles</div>
      <div class="grid grid-cols-5 gap-1.5 px-1 pb-1.5">${tiles}</div>
      <div class="on-pop-div"></div>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.applyHeadingStyle('clear')">
        <span class="flex items-center gap-2"><span class="font-semibold">A⌫</span><span>Clear Formatting</span></span>
      </button>
    `, 372);
  }

  // =========================================================================
  // Tags (29 Exact OneNote Tags)
  // =========================================================================

  function getActiveTagNode() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    let node = sel.anchorNode;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    if (!node) return null;
    const inlineTag = node.closest?.('.cb-onenote-tag');
    if (inlineTag) return inlineTag;
    const todoRow = node.closest?.('.cb-todo-row');
    if (todoRow) return todoRow;
    const divWithCheck = node.closest?.('div');
    if (divWithCheck && getEditorBody()?.contains(divWithCheck) && divWithCheck.querySelector(':scope > input[type="checkbox"]')) {
      return divWithCheck;
    }
    return null;
  }

  function removeActiveTag() {
    closePopover();
    if (!ensureEditAllowed()) return;
    const tagNode = getActiveTagNode();
    if (!tagNode) return;
    if (tagNode.classList.contains('cb-onenote-tag')) {
      tagNode.remove();
    } else {
      // Unwrap checkbox row, keeping user text intact
      const textSpan = tagNode.querySelector('span');
      const txt = textSpan ? textSpan.textContent : tagNode.textContent;
      const p = document.createElement('p');
      p.textContent = (txt || '').trim();
      tagNode.replaceWith(p);
    }
    global.handleContentEdit?.();
    global.showToast?.('Tag removed');
  }

  function safeInsertTodo() {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    if (typeof global.insertTodoItem === 'function') {
      global.insertTodoItem();
    } else {
      insertOneNoteTagItem('todo');
    }
  }

  function insertOneNoteTagItem(tagId) {
    closePopover();
    if (!ensureEditAllowed()) return;
    focusEditorIfNeeded();
    const tag = ONENOTE_TAGS.find((t) => t.id === tagId);
    if (!tag) return;

    if (tag.id === 'todo' && typeof global.insertTodoItem === 'function') {
      global.insertTodoItem();
      return;
    }

    if (tag.isTodo) {
      const pBadge = tag.priority
        ? `<span class="text-[10px] font-bold px-1 rounded" style="background:${tag.color}22; color:${tag.color};">P${tag.priority}</span>`
        : '';
      const todoHtml = `
        <div class="cb-todo-row flex items-center gap-2 my-1.5" contenteditable="false">
          <input type="checkbox" onchange="this.parentElement.querySelector('[data-todo-text]')?.classList.toggle('line-through', this.checked); this.parentElement.querySelector('[data-todo-text]')?.classList.toggle('opacity-50', this.checked);"
                 class="w-4 h-4 rounded cursor-pointer">
          ${pBadge}
          <span data-todo-text contenteditable="true" class="focus:outline-none text-sm" style="color: var(--text-main);">${escapeHtml(tag.label)}...</span>
        </div>
      `;
      document.execCommand('insertHTML', false, todoHtml);
      global.handleContentEdit?.();
      return;
    }

    const badge = `<span class="cb-onenote-tag inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold mr-1.5 border" contenteditable="false" data-tag-id="${tag.id}" style="background-color: ${tag.color}22; color: ${tag.color}; border-color: ${tag.color}55;"><span>${escapeHtml(tag.icon)}</span><span>${escapeHtml(tag.label)}</span></span>&nbsp;`;
    document.execCommand('insertHTML', false, badge);
    global.handleContentEdit?.();
  }

  function openTagsMenu(el) {
    const hasTag = Boolean(getActiveTagNode());
    const rows = ONENOTE_TAGS.map((t) => `
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.insertOneNoteTagItem('${t.id}')">
        <span class="flex items-center gap-2 min-w-0">
          <span class="w-4 text-center flex-shrink-0 font-semibold text-xs" style="color: ${t.color};">${escapeHtml(t.icon)}</span>
          <span class="truncate">${escapeHtml(t.label)}</span>
        </span>
        ${t.shortcut ? `<span class="text-[11px] opacity-55 flex-shrink-0">${t.shortcut}</span>` : ''}
      </button>
    `).join('');

    openPopover(el, `
      <button type="button" class="on-pop-item" ${hasTag ? '' : 'disabled'} onclick="CloudBookRibbon.removeActiveTag()">
        <span class="flex items-center gap-2"><span class="w-4 text-center">✕</span><span>Remove Tag</span></span>
      </button>
      <div class="on-pop-div"></div>
      <div class="max-h-72 overflow-y-auto space-y-0.5 pr-0.5">${rows}</div>
    `, 255);
  }

  // =========================================================================
  // Spelling, Proofing Language & AutoCorrect
  // =========================================================================

  function applySpellcheckAttributes() {
    const enabled = Boolean(isSpellcheckOn && !hideSpellingErrors);
    const body = getEditorBody();
    const title = getNoteTitle();
    if (body) {
      body.setAttribute('spellcheck', String(enabled));
      body.setAttribute('lang', proofingLanguage);
    }
    if (title) {
      title.setAttribute('spellcheck', String(enabled));
      title.setAttribute('lang', proofingLanguage);
    }
    syncToolbarStates();
  }

  function runSpellingCheck() {
    closePopover();
    hideSpellingErrors = false;
    isSpellcheckOn = true;
    applySpellcheckAttributes();
    focusEditorIfNeeded();
    const body = getEditorBody();
    const text = (body?.innerText || '').trim();
    const words = text ? text.split(/\s+/).length : 0;
    const langLabel = PROOFING_LANGUAGES.find((l) => l.code === proofingLanguage)?.label || proofingLanguage;
    global.showToast?.(`Spelling check active (${langLabel}) • ${words} words`);
  }

  function toggleHideSpellingErrors() {
    closePopover();
    hideSpellingErrors = !hideSpellingErrors;
    applySpellcheckAttributes();
    global.showToast?.(hideSpellingErrors ? 'Spelling errors hidden' : 'Spelling errors shown');
  }

  function toggleSpellcheck() {
    closePopover();
    if (hideSpellingErrors) {
      hideSpellingErrors = false;
      isSpellcheckOn = true;
    } else {
      isSpellcheckOn = !isSpellcheckOn;
    }
    applySpellcheckAttributes();
    global.showToast?.(`Spellcheck ${isSpellcheckOn && !hideSpellingErrors ? 'enabled' : 'disabled'}`);
  }

  function openProofingLanguageModal() {
    const options = PROOFING_LANGUAGES.map((l) => `
      <option value="${l.code}" ${l.code === proofingLanguage ? 'selected' : ''}>${escapeHtml(l.label)}</option>
    `).join('');

    openModal({
      id: 'cbProofingLangModal',
      title: 'Set Proofing Language',
      maxWidth: 'max-w-sm',
      bodyHtml: `
        <p style="color: var(--text-secondary);">Choose the proofing and dictation language for your notes:</p>
        <select id="cbProofingLangSelect" class="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none"
                style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
          ${options}
        </select>
      `,
      footerHtml: `
        <button type="button" data-modal-close class="px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                style="border-color: var(--border-subtle);">Cancel</button>
        <button type="button" id="cbSaveProofingLangBtn" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style="background-color: #7c3aed;">OK</button>
      `
    });

    document.getElementById('cbSaveProofingLangBtn')?.addEventListener('click', () => {
      const sel = document.getElementById('cbProofingLangSelect');
      if (sel) {
        proofingLanguage = sel.value;
        saveStored(STORAGE_KEYS.proofingLang, proofingLanguage);
        global.CloudBookSync?.persistPreferences?.({ proofing_lang: proofingLanguage });
        applySpellcheckAttributes();
        const label = PROOFING_LANGUAGES.find((l) => l.code === proofingLanguage)?.label || proofingLanguage;
        global.showToast?.(`Proofing language set to ${label}`);
      }
      closeModal();
    });
  }

  function renderAutoCorrectModalBody() {
    const rows = autoCorrectRules.map((r, idx) => `
      <div class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-xs border"
           style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">
        <div class="flex items-center gap-2 min-w-0 font-mono">
          <span class="px-1.5 py-0.5 rounded bg-black/15">${escapeHtml(r.find)}</span>
          <span style="color: var(--text-muted);">→</span>
          <span class="font-semibold" style="color: var(--google-blue);">${escapeHtml(r.replace)}</span>
        </div>
        <button type="button" data-del-rule="${idx}" class="text-[11px] px-1.5 py-0.5 rounded hover:bg-red-500/20 text-red-400 cursor-pointer" title="Delete rule">✕</button>
      </div>
    `).join('');

    return `
      <label class="flex items-center gap-2 cursor-pointer select-none font-medium">
        <input id="cbAcEnabledToggle" type="checkbox" ${autoCorrectEnabled ? 'checked' : ''} class="w-4 h-4 rounded cursor-pointer">
        <span>Replace text as you type</span>
      </label>
      <div class="flex items-center gap-1.5">
        <input id="cbAcFindInput" type="text" placeholder="Replace (e.g. (c))"
               class="flex-1 px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
               style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
        <span style="color: var(--text-muted);">→</span>
        <input id="cbAcReplaceInput" type="text" placeholder="With (e.g. ©)"
               class="flex-1 px-2.5 py-1.5 rounded-lg border text-xs focus:outline-none"
               style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
        <button type="button" id="cbAcAddBtn" class="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style="background-color: #7c3aed;">Add</button>
      </div>
      <div id="cbAcRulesList" class="max-h-52 overflow-y-auto space-y-1 pr-1">${rows}</div>
    `;
  }

  function openAutoCorrectModal() {
    const modal = openModal({
      id: 'cbAutoCorrectModal',
      title: 'AutoCorrect Options',
      maxWidth: 'max-w-md',
      bodyHtml: renderAutoCorrectModalBody(),
      footerHtml: `
        <button type="button" id="cbAcResetBtn" class="mr-auto px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer"
                style="border-color: var(--border-subtle); color: var(--text-muted);">Reset Defaults</button>
        <button type="button" data-modal-close class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style="background-color: #7c3aed;">Done</button>
      `
    });

    function rebind() {
      const body = modal.querySelector('#cbModalBody');
      if (!body) return;
      body.innerHTML = renderAutoCorrectModalBody();

      body.querySelector('#cbAcEnabledToggle')?.addEventListener('change', (e) => {
        autoCorrectEnabled = Boolean(e.target.checked);
        saveStored(STORAGE_KEYS.autoCorrectEnabled, autoCorrectEnabled);
        global.CloudBookSync?.persistPreferences?.({ autocorrect_enabled: autoCorrectEnabled });
      });

      body.querySelector('#cbAcAddBtn')?.addEventListener('click', () => {
        const findVal = body.querySelector('#cbAcFindInput')?.value || '';
        const repVal = body.querySelector('#cbAcReplaceInput')?.value || '';
        if (!findVal.trim() || !repVal) return;
        const trigger = findVal.endsWith(')') ? 'paren' : 'space';
        const existingIdx = autoCorrectRules.findIndex((r) => r.find === findVal.trim());
        if (existingIdx >= 0) {
          autoCorrectRules[existingIdx].replace = repVal;
        } else {
          autoCorrectRules.unshift({ find: findVal.trim(), replace: repVal, onTrigger: trigger });
        }
        saveAutoCorrectRules();
        rebind();
      });

      body.querySelectorAll('[data-del-rule]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-del-rule'));
          if (!Number.isNaN(idx)) {
            autoCorrectRules.splice(idx, 1);
            saveAutoCorrectRules();
            rebind();
          }
        });
      });
    }

    modal.querySelector('#cbAcResetBtn')?.addEventListener('click', () => {
      autoCorrectRules = DEFAULT_AUTOCORRECT_RULES.map((r) => ({ ...r }));
      saveAutoCorrectRules();
      rebind();
      global.showToast?.('AutoCorrect rules reset to defaults');
    });

    rebind();
  }

  function handleAutoCorrectInput(e) {
    if (!autoCorrectEnabled || isReadOnly()) return;
    if (e.inputType && !e.inputType.startsWith('insert')) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const parentEl = node.parentElement;
    if (!parentEl || !getEditorBody()?.contains(parentEl)) return;
    if (parentEl.closest('.code-editor-area, pre, code')) return;

    const offset = sel.anchorOffset;
    const textBefore = (node.nodeValue || '').slice(0, offset);
    if (!textBefore) return;

    // 1. Immediate trigger rules ending in ')' like (c), (tm), (r)
    if (textBefore.endsWith(')')) {
      for (const rule of autoCorrectRules) {
        if (textBefore.toLowerCase().endsWith(rule.find.toLowerCase()) && rule.find.endsWith(')')) {
          const startIdx = offset - rule.find.length;
          const prevChar = startIdx > 0 ? textBefore[startIdx - 1] : '';
          if (startIdx === 0 || /\s|[(\["']/.test(prevChar)) {
            replaceTextNodeSegment(node, startIdx, offset, rule.replace);
            return;
          }
        }
      }
    }

    // 2. Whitespace-triggered rules (--, ->, teh, etc.) when user types space or NBSP
    const lastChar = textBefore[textBefore.length - 1];
    if (lastChar === ' ' || lastChar === '\u00A0') {
      const beforeSpace = textBefore.slice(0, -1);
      for (const rule of autoCorrectRules) {
        if (beforeSpace.endsWith(rule.find)) {
          const startIdx = beforeSpace.length - rule.find.length;
          const prevChar = startIdx > 0 ? beforeSpace[startIdx - 1] : '';
          if (startIdx === 0 || /\s|[(\["']/.test(prevChar)) {
            replaceTextNodeSegment(node, startIdx, offset - 1, rule.replace);
            return;
          }
        }
      }
    }
  }

  function replaceTextNodeSegment(textNode, start, end, replacement) {
    try {
      const range = document.createRange();
      range.setStart(textNode, start);
      range.setEnd(textNode, end);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      document.execCommand('insertText', false, replacement);
      global.handleContentEdit?.();
    } catch (err) {
      const val = textNode.nodeValue || '';
      textNode.nodeValue = val.slice(0, start) + replacement + val.slice(end);
      global.handleContentEdit?.();
    }
  }

  function openProofingMenu(el) {
    openPopover(el, `
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.runSpellingCheck()">
        <span>Spelling</span>
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.toggleHideSpellingErrors()">
        <span>Hide Spelling Errors</span>
        ${hideSpellingErrors ? '<span class="text-purple-400">✓</span>' : ''}
      </button>
      <div class="on-pop-div"></div>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.openProofingLanguageModal()">
        <span>Set Proofing Language...</span>
      </button>
      <button type="button" class="on-pop-item" onclick="CloudBookRibbon.openAutoCorrectModal()">
        <span>AutoCorrect Options...</span>
      </button>
    `, 215);
  }

  // =========================================================================
  // Voice Dictation (Web Speech API)
  // =========================================================================

  function toggleVoiceDictation() {
    closePopover();
    if (!ensureEditAllowed()) return;
    const btn = document.getElementById('ribDictateBtn');
    const SpeechRec = global.SpeechRecognition || global.webkitSpeechRecognition;

    if (!SpeechRec) {
      if (typeof global.notifyUnderDevelopment === 'function') {
        global.notifyUnderDevelopment('Voice dictation');
      } else {
        global.showToast?.('Voice dictation is under development (Web Speech API unavailable)');
      }
      return;
    }

    if (isDictating && recognition) {
      recognition.stop();
      return;
    }

    recognition = new SpeechRec();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = proofingLanguage || 'en-US';

    recognition.onstart = () => {
      isDictating = true;
      btn?.classList.add('is-active', 'on-dictate-pulse');
      global.showToast?.('Listening... speak to transcribe into your note');
    };
    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      if (last && last.isFinal) {
        focusEditorIfNeeded();
        document.execCommand('insertText', false, `${last[0].transcript.trim()} `);
        global.handleContentEdit?.();
      }
    };
    recognition.onerror = () => {
      isDictating = false;
      btn?.classList.remove('is-active', 'on-dictate-pulse');
      global.showToast?.('Microphone permission needed for voice dictation');
    };
    recognition.onend = () => {
      isDictating = false;
      btn?.classList.remove('is-active', 'on-dictate-pulse');
    };

    try {
      recognition.start();
    } catch (e) {
      global.showToast?.('Could not start voice dictation');
    }
  }

  // =========================================================================
  // Feed (OneNote Sticky Notes / Quick Feed Side Popover)
  // =========================================================================

  function formatFeedTime(ts) {
    try {
      const d = new Date(ts || Date.now());
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  }

  function renderFeedPopoverContent() {
    const notes = loadFeedNotes()
      .slice()
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.updatedAt || 0) - (a.updatedAt || 0));

    const q = feedSearchQuery.trim().toLowerCase();
    const filtered = q ? notes.filter((n) => (n.text || '').toLowerCase().includes(q)) : notes;

    const colorDots = FEED_COLORS.map((c) => `
      <button type="button" data-feed-color="${c.id}" title="${c.name}" aria-label="${c.name}"
              class="w-4 h-4 rounded-full border cursor-pointer transition hover:scale-110"
              style="background-color: ${c.bar}; border-color: ${activeFeedColor === c.id ? 'var(--text-main)' : 'transparent'}; box-shadow: ${activeFeedColor === c.id ? '0 0 0 1.5px var(--bg-surface)' : 'none'};"></button>
    `).join('');

    const cards = filtered.length === 0
      ? `<div class="py-6 text-center text-[11px]" style="color: var(--text-muted);">No sticky notes yet. Add a quick note above!</div>`
      : filtered.map((n) => {
          const palette = FEED_COLORS.find((c) => c.id === n.color) || FEED_COLORS[0];
          return `
            <div class="rounded-lg border overflow-hidden transition" style="background-color: ${palette.bg}; border-color: var(--border-subtle);">
              <div class="h-1" style="background-color: ${palette.bar};"></div>
              <div class="p-2.5 space-y-2">
                <div class="text-xs whitespace-pre-wrap break-words leading-relaxed" style="color: var(--text-main);">${escapeHtml(n.text)}</div>
                <div class="flex items-center justify-between text-[10px]" style="color: var(--text-muted);">
                  <span>${n.pinned ? '📌 Pinned · ' : ''}${formatFeedTime(n.updatedAt)}</span>
                  <div class="flex items-center gap-1">
                    <button type="button" data-feed-pin="${escapeHtml(n.id)}" title="${n.pinned ? 'Unpin' : 'Pin to top'}"
                            class="px-1.5 py-0.5 rounded hover:bg-black/15 cursor-pointer ${n.pinned ? 'font-bold text-amber-400' : ''}">📌</button>
                    <button type="button" data-feed-insert="${escapeHtml(n.id)}" title="Insert into current page"
                            class="px-1.5 py-0.5 rounded hover:bg-black/15 cursor-pointer">Insert</button>
                    <button type="button" data-feed-del="${escapeHtml(n.id)}" title="Delete note"
                            class="px-1.5 py-0.5 rounded hover:bg-red-500/20 text-red-400 cursor-pointer">✕</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('');

    return `
      <div class="p-2.5 space-y-2.5">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block"></span>
            <span class="text-xs font-semibold">Feed &bull; Sticky Notes</span>
          </div>
          <button type="button" data-feed-close class="on-rib-btn" title="Close Feed">✕</button>
        </div>
        <div class="rounded-lg border p-2 space-y-2" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">
          <textarea id="cbFeedDraft" rows="2" placeholder="Take a quick sticky note..."
                    class="w-full bg-transparent text-xs resize-none focus:outline-none"
                    style="color: var(--text-main);"></textarea>
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">${colorDots}</div>
            <button type="button" id="cbFeedAddBtn" class="px-2.5 py-1 rounded-md text-[11px] font-semibold text-white cursor-pointer"
                    style="background-color: #7c3aed;">Add Note</button>
          </div>
        </div>
        <input id="cbFeedSearch" type="text" value="${escapeHtml(feedSearchQuery)}" placeholder="Search sticky notes..."
               class="w-full px-2.5 py-1 rounded-md border text-[11px] focus:outline-none"
               style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
        <div class="max-h-64 overflow-y-auto space-y-2 pr-0.5">${cards}</div>
      </div>
    `;
  }

  function wireFeedPopoverEvents(pop) {
    if (!pop) return;
    const draft = pop.querySelector('#cbFeedDraft');
    const search = pop.querySelector('#cbFeedSearch');

    function refresh() {
      const draftVal = draft?.value || '';
      pop.innerHTML = renderFeedPopoverContent();
      const nextDraft = pop.querySelector('#cbFeedDraft');
      if (nextDraft && draftVal) nextDraft.value = draftVal;
      wireFeedPopoverEvents(pop);
    }

    function addCurrentDraft() {
      const text = (pop.querySelector('#cbFeedDraft')?.value || '').trim();
      if (!text) return;
      const notes = loadFeedNotes();
      notes.unshift({
        id: `feed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        color: activeFeedColor,
        pinned: false,
        updatedAt: Date.now()
      });
      saveFeedNotes(notes);
      if (pop.querySelector('#cbFeedDraft')) pop.querySelector('#cbFeedDraft').value = '';
      refresh();
    }

    pop.querySelector('[data-feed-close]')?.addEventListener('click', closePopover);
    pop.querySelector('#cbFeedAddBtn')?.addEventListener('click', addCurrentDraft);
    draft?.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        addCurrentDraft();
      }
    });

    search?.addEventListener('input', (e) => {
      feedSearchQuery = e.target.value;
      const pos = e.target.selectionStart;
      refresh();
      const nextSearch = pop.querySelector('#cbFeedSearch');
      if (nextSearch) {
        nextSearch.focus();
        nextSearch.setSelectionRange(pos, pos);
      }
    });

    pop.querySelectorAll('[data-feed-color]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFeedColor = btn.getAttribute('data-feed-color') || 'yellow';
        refresh();
      });
    });

    pop.querySelectorAll('[data-feed-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-feed-pin');
        const notes = loadFeedNotes();
        const target = notes.find((n) => n.id === id);
        if (target) {
          target.pinned = !target.pinned;
          saveFeedNotes(notes);
          refresh();
        }
      });
    });

    pop.querySelectorAll('[data-feed-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-feed-del');
        const notes = loadFeedNotes().filter((n) => n.id !== id);
        saveFeedNotes(notes);
        refresh();
      });
    });

    pop.querySelectorAll('[data-feed-insert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!ensureEditAllowed()) return;
        const id = btn.getAttribute('data-feed-insert');
        const target = loadFeedNotes().find((n) => n.id === id);
        if (!target) return;
        focusEditorIfNeeded();
        document.execCommand('insertHTML', false, `<p>${escapeHtml(target.text).replace(/\n/g, '<br>')}</p>`);
        global.handleContentEdit?.();
        global.showToast?.('Sticky note inserted into page');
      });
    });
  }

  function toggleFeedPopover(el) {
    const feedBtn = el || document.getElementById('ribFeedBtn');
    if (!feedBtn) return;
    const pop = openPopover(feedBtn, renderFeedPopoverContent(), 318, {
      align: 'right',
      padding: '0',
      onOpen: (p) => {
        feedBtn.classList.add('is-active');
        wireFeedPopoverEvents(p);
        p.querySelector('#cbFeedDraft')?.focus();
      },
      onClose: () => {
        document.getElementById('ribFeedBtn')?.classList.remove('is-active');
      }
    });
    return pop;
  }

  // Legacy template helpers preserved for compatibility
  function insertTemplate(type) {
    closePopover();
    if (!ensureEditAllowed()) return;
    const editor = getEditorBody();
    if (!editor) return;

    let html = '';
    if (type === 'meeting') {
      html = `
        <h2 class="text-2xl font-bold pt-3 pb-1" style="color: var(--text-main);">Meeting Notes</h2>
        <p><strong>Date:</strong> ${new Date().toLocaleDateString()} &bull; <strong>Attendees:</strong> </p>
        <h3 class="text-xl font-semibold pt-2 pb-1" style="color: var(--text-main);">Agenda</h3>
        <ul class="list-disc pl-6 my-2"><li>Topic 1</li><li>Topic 2</li></ul>
        <h3 class="text-xl font-semibold pt-2 pb-1" style="color: var(--text-main);">Action Items</h3>
      `;
    } else if (type === 'lecture') {
      html = `
        <h2 class="text-2xl font-bold pt-3 pb-1" style="color: var(--text-main);">Lecture Summary</h2>
        <p>Key definitions, formulas, and takeaways:</p>
        <h3 class="text-xl font-semibold pt-2 pb-1" style="color: var(--text-main);">Core Concepts</h3>
        <ul class="list-disc pl-6 my-2"><li>Concept 1</li></ul>
      `;
    } else if (type === 'checklist') {
      html = `<h2 class="text-2xl font-bold pt-3 pb-1" style="color: var(--text-main);">Task Checklist</h2>`;
    }

    editor.insertAdjacentHTML('beforeend', html);
    if (type === 'checklist') {
      global.insertTodoItem?.();
    }
    global.handleContentEdit?.();
    global.showToast?.('Template inserted');
  }

  function openTemplatesMenu(el) {
    toggleFeedPopover(el);
  }

  // =========================================================================
  // Find Bar
  // =========================================================================

  function clearFindHighlights() {
    const editor = getEditorBody();
    if (!editor) return;
    editor.querySelectorAll('mark.cb-find-mark').forEach((mark) => {
      const parent = mark.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(mark.textContent || ''), mark);
        parent.normalize();
      }
    });
    findMatches = [];
    currentMatchIdx = -1;
  }

  function runFindSearch() {
    clearFindHighlights();
    const input = document.getElementById('cbFindInput');
    const countEl = document.getElementById('cbFindCount');
    const query = (input?.value || '').trim();
    if (!query) {
      if (countEl) countEl.textContent = '0 / 0';
      return;
    }

    const editor = getEditorBody();
    if (!editor) return;

    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (node.parentElement?.closest('script, style, .code-gutter')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    const lowerQ = query.toLowerCase();
    nodes.forEach((node) => {
      const text = node.nodeValue;
      const lower = text.toLowerCase();
      if (!lower.includes(lowerQ)) return;

      const frag = document.createDocumentFragment();
      let lastIdx = 0;
      let idx = lower.indexOf(lowerQ, lastIdx);
      while (idx !== -1) {
        if (idx > lastIdx) frag.appendChild(document.createTextNode(text.slice(lastIdx, idx)));
        const mark = document.createElement('mark');
        mark.className = 'cb-find-mark';
        mark.textContent = text.slice(idx, idx + query.length);
        frag.appendChild(mark);
        findMatches.push(mark);
        lastIdx = idx + query.length;
        idx = lower.indexOf(lowerQ, lastIdx);
      }
      if (lastIdx < text.length) frag.appendChild(document.createTextNode(text.slice(lastIdx)));
      node.parentNode?.replaceChild(frag, node);
    });

    if (findMatches.length > 0) {
      jumpToMatch(0);
    } else if (countEl) {
      countEl.textContent = '0 / 0';
    }
  }

  function jumpToMatch(nextIdx) {
    if (findMatches.length === 0) return;
    if (currentMatchIdx >= 0 && findMatches[currentMatchIdx]) {
      findMatches[currentMatchIdx].classList.remove('is-current');
    }
    currentMatchIdx = (nextIdx + findMatches.length) % findMatches.length;
    const active = findMatches[currentMatchIdx];
    active.classList.add('is-current');
    active.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const countEl = document.getElementById('cbFindCount');
    if (countEl) countEl.textContent = `${currentMatchIdx + 1} / ${findMatches.length}`;
  }

  function toggleFindBar() {
    closePopover();
    let bar = document.getElementById('cbFindBar');
    if (!bar) {
      const host = document.getElementById('canvasTopTwoBars');
      if (!host) return;
      bar = document.createElement('div');
      bar.id = 'cbFindBar';
      bar.className = 'hidden px-4 py-1.5 border-b flex items-center gap-2 text-xs';
      bar.style.backgroundColor = 'var(--bg-surface)';
      bar.style.borderColor = 'var(--border-subtle)';
      bar.innerHTML = `
        <input id="cbFindInput" type="text" placeholder="Find in page..." class="px-2.5 py-1 rounded-md border text-xs w-52 focus:outline-none"
               style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);" />
        <span id="cbFindCount" class="text-[11px] min-w-[42px]" style="color: var(--text-muted);">0 / 0</span>
        <button type="button" onclick="CloudBookRibbon.jumpMatch(-1)" class="on-rib-btn" title="Previous match">↑</button>
        <button type="button" onclick="CloudBookRibbon.jumpMatch(1)" class="on-rib-btn" title="Next match">↓</button>
        <button type="button" onclick="CloudBookRibbon.toggleFindBar()" class="on-rib-btn ml-auto" title="Close Find">✕</button>
      `;
      host.appendChild(bar);
      const input = document.getElementById('cbFindInput');
      input?.addEventListener('input', runFindSearch);
      input?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          jumpToMatch(currentMatchIdx + (e.shiftKey ? -1 : 1));
        } else if (e.key === 'Escape') {
          toggleFindBar();
        }
      });
    }

    const willOpen = bar.classList.contains('hidden');
    bar.classList.toggle('hidden');
    if (willOpen) {
      document.getElementById('cbFindInput')?.focus();
    } else {
      clearFindHighlights();
    }
    syncToolbarStates();
  }

  // =========================================================================
  // Ribbon Display Options (#RibbonModeToggle)
  // =========================================================================

  function setRibbonLayout() {
    closePopover();
  }

  function setRibbonMode() {
    closePopover();
  }

  function openDisplayOptionsMenu() {
    closePopover();
  }

  // =========================================================================
  // Help & Feedback Modals
  // =========================================================================

  function openHelpModal() {
    openModal({
      id: 'cbHelpModal',
      title: 'CloudBook Help & Shortcuts',
      maxWidth: 'max-w-lg',
      bodyHtml: `
        <div class="space-y-3">
          <p style="color: var(--text-secondary);">Quick reference for CloudBook &amp; OneNote-style note-taking shortcuts:</p>
          <div class="grid grid-cols-2 gap-2 text-xs">
            <div class="p-2 rounded-lg border flex justify-between" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><span>Bold / Italic / Underline</span><span class="font-mono opacity-75">Ctrl+B/I/U</span></div>
            <div class="p-2 rounded-lg border flex justify-between" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><span>Insert To-Do Tag</span><span class="font-mono opacity-75">Ctrl+1</span></div>
            <div class="p-2 rounded-lg border flex justify-between" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><span>Find in Page</span><span class="font-mono opacity-75">Ctrl+F</span></div>
            <div class="p-2 rounded-lg border flex justify-between" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><span>Slash Block Menu</span><span class="font-mono opacity-75">/</span></div>
            <div class="p-2 rounded-lg border flex justify-between" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><span>Undo / Redo</span><span class="font-mono opacity-75">Ctrl+Z / Y</span></div>
            <div class="p-2 rounded-lg border flex justify-between" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><span>Save / Sync Now</span><span class="font-mono opacity-75">Ctrl+S</span></div>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" data-modal-close class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style="background-color: #7c3aed;">Got it</button>
      `
    });
  }

  function openFeedbackModal() {
    openModal({
      id: 'cbFeedbackModal',
      title: 'Send Feedback to CloudBook',
      maxWidth: 'max-w-md',
      bodyHtml: `
        <div class="space-y-3">
          <div class="grid grid-cols-3 gap-2">
            <button type="button" data-fb-kind="like" class="cb-fb-kind px-2 py-2 rounded-lg border text-xs text-center cursor-pointer is-picked"
                    style="background-color: rgba(124, 58, 237, 0.14); border-color: #7c3aed;">I like something</button>
            <button type="button" data-fb-kind="dislike" class="cb-fb-kind px-2 py-2 rounded-lg border text-xs text-center cursor-pointer"
                    style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">I dislike something</button>
            <button type="button" data-fb-kind="idea" class="cb-fb-kind px-2 py-2 rounded-lg border text-xs text-center cursor-pointer"
                    style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">I have a suggestion</button>
          </div>
          <textarea id="cbFeedbackText" rows="4" placeholder="Tell us about your experience..."
                    class="w-full px-3 py-2 rounded-lg border text-xs focus:outline-none"
                    style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);"></textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" data-modal-close class="px-3 py-1.5 rounded-lg border text-xs cursor-pointer"
                style="border-color: var(--border-subtle);">Cancel</button>
        <button type="button" id="cbSubmitFeedbackBtn" class="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
                style="background-color: #7c3aed;">Submit</button>
      `
    });

    const modal = activeModal;
    modal?.querySelectorAll('.cb-fb-kind').forEach((btn) => {
      btn.addEventListener('click', () => {
        modal.querySelectorAll('.cb-fb-kind').forEach((b) => {
          b.classList.remove('is-picked');
          b.style.backgroundColor = 'var(--bg-surface-variant)';
          b.style.borderColor = 'var(--border-subtle)';
        });
        btn.classList.add('is-picked');
        btn.style.backgroundColor = 'rgba(124, 58, 237, 0.14)';
        btn.style.borderColor = '#7c3aed';
      });
    });

    modal?.querySelector('#cbSubmitFeedbackBtn')?.addEventListener('click', async () => {
      const txt = modal.querySelector('#cbFeedbackText')?.value?.trim();
      if (!txt) {
        global.showToast?.('Please enter your feedback before submitting');
        return;
      }
      const picked = modal.querySelector('.cb-fb-kind.is-picked')?.getAttribute('data-fb-kind') || 'like';
      const submitBtn = modal.querySelector('#cbSubmitFeedbackBtn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving...';
      }
      let savedCloud = false;
      try {
        const res = await (global.CloudBookSync?.submitFeedback?.({ kind: picked, message: txt, page_url: global.location?.href || '' })
          || global.CloudBookSupabase?.submitFeedback?.({ kind: picked, message: txt, page_url: global.location?.href || '' }));
        savedCloud = Boolean(res && !res.error);
      } catch (e) {}
      closeModal();
      global.pushAppNotification?.('Feedback Saved', savedCloud ? 'Your feedback has been saved to CloudBook.' : 'Feedback recorded locally.');
      global.showToast?.(savedCloud ? 'Thank you! Feedback saved to CloudBook.' : 'Thank you! Your feedback has been saved locally.');
    });
  }

  // =========================================================================
  // Ribbon Markup Builders (Home & Help — Simplified + Classic)
  // =========================================================================

  function buildRibbonModeToggleHtml() {
    return `
      <div id="cbRibbonEndControls" class="ml-auto flex items-center gap-0.5 flex-shrink-0 pl-1">
        <button id="RibbonOverflowBtn" type="button" onmousedown="event.preventDefault()"
                onclick="CloudBookRibbon.openOverflowMenu(this)"
                class="on-rib-btn cb-rib-overflowed" title="More Options" aria-label="More Options">
          ${ICONS.dots}
        </button>
      </div>
    `;
  }

  function isRibbonSepNode(el) {
    return Boolean(el && (el.classList.contains('on-rib-sep') || el.classList.contains('on-classic-sep')));
  }

  function ensureRibbonEndControls(ribbon) {
    let end = document.getElementById('cbRibbonEndControls');
    if (!end || end.parentElement !== ribbon) {
      if (end) end.remove();
      const tmp = document.createElement('div');
      tmp.innerHTML = buildRibbonModeToggleHtml().trim();
      end = tmp.firstElementChild;
      ribbon.appendChild(end);
    }
    return end;
  }

  function applyResponsiveOverflow() {
    const ribbon = document.getElementById('onenoteRibbon');
    if (!ribbon || ribbon.classList.contains('hidden')) return;
    const availW = ribbon.clientWidth;
    if (availW <= 0) return;

    if (activePopover && activePopover.classList.contains('cb-overflow-pop')) {
      closePopover();
    }

    const endControls = ensureRibbonEndControls(ribbon);
    const overflowBtn = document.getElementById('RibbonOverflowBtn');
    const modeBtn = document.getElementById('RibbonModeToggle');
    const flow = Array.from(ribbon.children).filter(
      (el) => el !== endControls && el.id !== 'RibbonOverflowBtn' && el.id !== 'RibbonModeToggle'
    );

    flow.forEach((el, idx) => {
      el.classList.remove('cb-rib-overflowed');
      if (!el.dataset.ribIdx) el.dataset.ribIdx = String(idx);
    });

    if (!flow.length) {
      overflowBtn?.classList.add('cb-rib-overflowed');
      return;
    }

    overflowBtn?.classList.add('cb-rib-overflowed');
    const cs = getComputedStyle(ribbon);
    const padR = parseFloat(cs.paddingRight) || 8;
    const ribRect = ribbon.getBoundingClientRect();
    const modeW = modeBtn ? ((modeBtn.getBoundingClientRect().width || 24) + 6) : 0;
    const overflowW = 30;

    const lastControl = [...flow].reverse().find((el) => !isRibbonSepNode(el));
    const totalRight = lastControl ? (lastControl.getBoundingClientRect().right - ribRect.left) : 0;
    if (totalRight + modeW + padR <= availW + 1) {
      overflowBtn?.classList.add('cb-rib-overflowed');
      lastRibbonWidth = availW;
      return;
    }

    const maxRight = Math.max(80, availW - modeW - overflowW - padR - 4);
    let cutIdx = flow.length;
    for (let i = 0; i < flow.length; i++) {
      const el = flow[i];
      if (isRibbonSepNode(el)) continue;
      if ((el.getBoundingClientRect().right - ribRect.left) > maxRight) {
        cutIdx = i;
        break;
      }
    }

    const firstControlIdx = flow.findIndex((el) => !isRibbonSepNode(el));
    if (firstControlIdx >= 0 && cutIdx <= firstControlIdx) {
      cutIdx = firstControlIdx + 1;
    }

    for (let i = cutIdx; i < flow.length; i++) {
      flow[i].classList.add('cb-rib-overflowed');
    }
    for (let i = cutIdx - 1; i >= 0; i--) {
      if (isRibbonSepNode(flow[i])) flow[i].classList.add('cb-rib-overflowed');
      else break;
    }

    const hasHidden = flow.some((el) => !isRibbonSepNode(el) && el.classList.contains('cb-rib-overflowed'));
    overflowBtn?.classList.toggle('cb-rib-overflowed', !hasHidden);
    lastRibbonWidth = availW;
  }

  function scheduleResponsiveOverflow(force = false) {
    if (overflowRafId) cancelAnimationFrame(overflowRafId);
    overflowRafId = requestAnimationFrame(() => {
      overflowRafId = null;
      const ribbon = document.getElementById('onenoteRibbon');
      if (!ribbon) return;
      if (force || ribbon.clientWidth !== lastRibbonWidth) {
        applyResponsiveOverflow();
      }
    });
  }

  function openOverflowMenu(anchorEl) {
    const ribbon = document.getElementById('onenoteRibbon');
    if (!ribbon) return;
    const endControls = document.getElementById('cbRibbonEndControls');
    const overflowed = Array.from(ribbon.children).filter(
      (el) => el !== endControls && el.id !== 'RibbonOverflowBtn' && el.id !== 'RibbonModeToggle' && el.classList.contains('cb-rib-overflowed')
    );
    if (!overflowed.some((el) => !isRibbonSepNode(el))) return;

    const isClassic = ribbonLayout === 'classic';
    const pop = openPopover(
      anchorEl,
      `<div id="cbOverflowTray" class="cb-overflow-tray${isClassic ? ' is-classic-tray' : ''}"></div>`,
      320,
      { align: 'right', className: 'cb-overflow-pop' }
    );
    if (!pop) return;

    const tray = pop.querySelector('#cbOverflowTray');
    if (!tray) return;

    const filtered = overflowed.filter((el, idx) => {
      if (!isRibbonSepNode(el)) return true;
      const hasPrev = overflowed.slice(0, idx).some((p) => !isRibbonSepNode(p));
      const hasNext = overflowed.slice(idx + 1).some((n) => !isRibbonSepNode(n));
      return hasPrev && hasNext;
    });

    const moved = [];
    filtered.forEach((el) => {
      moved.push(el);
      el.classList.remove('cb-rib-overflowed');
      tray.appendChild(el);
    });

    pop.style.width = 'auto';
    const popRect = pop.getBoundingClientRect();
    const aRect = anchorEl.getBoundingClientRect();
    let left = aRect.right - popRect.width;
    if (left + popRect.width > window.innerWidth - 12) left = window.innerWidth - popRect.width - 12;
    if (left < 12) left = 12;
    pop.style.left = `${Math.round(left)}px`;

    overflowRestoreFn = () => {
      const r = document.getElementById('onenoteRibbon');
      const end = document.getElementById('cbRibbonEndControls');
      if (!r) return;
      const all = Array.from(new Set([...Array.from(r.children), ...moved])).filter(
        (el) => el !== end && el.id !== 'RibbonOverflowBtn' && el.id !== 'RibbonModeToggle'
      );
      all.sort((a, b) => Number(a.dataset.ribIdx || 0) - Number(b.dataset.ribIdx || 0));
      all.forEach((el) => {
        if (end && end.parentElement === r) r.insertBefore(el, end);
        else r.appendChild(el);
      });
      applyResponsiveOverflow();
    };
  }

  function buildFontSelectorsHtml(extraClass = '') {
    const safeFamily = String(activeFontFamily || 'Calibri').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeSize = String(activeFontSize || 11);
    return `
      <div class="${extraClass} items-center gap-1 flex-shrink-0">
        <button type="button" id="ribbonFontFamily" data-ribbon-role="fontFamily"
                onmousedown="event.preventDefault()"
                onclick="CloudBookRibbon.openFontFamilyMenu(this)"
                class="on-rib-select w-[96px]" title="Font" aria-label="Font"><span class="on-rib-select-label">${safeFamily}</span>${ICONS.caret}</button>
        <button type="button" id="ribbonFontSize" data-ribbon-role="fontSize"
                onmousedown="event.preventDefault()"
                onclick="CloudBookRibbon.openFontSizeMenu(this)"
                class="on-rib-select w-[42px]" title="Font Size" aria-label="Font Size"><span class="on-rib-select-label">${safeSize}</span>${ICONS.caret}</button>
      </div>
    `;
  }

  const ICONS = {
    undo: `<svg class="w-4 h-4 opacity-85" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5v0a5.5 5.5 0 0 1-5.5 5.5H11"/></svg>`,
    caret: `<svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>`,
    clipboard: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>`,
    painter: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/><path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7"/></svg>`,
    highlight: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>`,
    clearFmt: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18 9 5l5 13"/><path d="M5.7 13.5h6.6"/><path d="m15 15 5 5m0-5-5 5" stroke="#ec4899"/></svg>`,
    dots: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>`,
    bullets: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"><rect x="2.5" y="4.5" width="3" height="3" rx="0.4" fill="#0ea5e9"/><rect x="2.5" y="10.5" width="3" height="3" rx="0.4" fill="#0ea5e9"/><rect x="2.5" y="16.5" width="3" height="3" rx="0.4" fill="#0ea5e9"/><line x1="8.5" y1="6" x2="21" y2="6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><line x1="8.5" y1="12" x2="21" y2="12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><line x1="8.5" y1="18" x2="21" y2="18" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    numbers: `<span class="flex flex-col text-[7px] font-bold leading-[5.5px] text-sky-500 select-none text-right"><span>1</span><span>2</span><span>3</span></span><svg class="w-3 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><line x1="1" y1="3" x2="15" y2="3"/><line x1="1" y1="8" x2="15" y2="8"/><line x1="1" y1="13" x2="15" y2="13"/></svg>`,
    outdent: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 8 3 12 7 16"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="18" x2="11" y2="18"/></svg>`,
    indent: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 8 7 12 3 16"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="12" x2="11" y2="12"/><line x1="21" y1="18" x2="11" y2="18"/></svg>`,
    align: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="19" y2="18"/></svg>`,
    styles: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18 8.5 6 13 18"/><path d="M5.5 14h6"/><path d="M16 11.5c0-1.2 1-2 2.2-2 1.3 0 2.3.8 2.3 2v6.5" stroke="#a855f7"/><circle cx="18.2" cy="15.5" r="2.2" stroke="#a855f7"/></svg>`,
    tags: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="12" height="12" rx="2" stroke="currentColor" stroke-width="1.6"/><polyline points="6 9 8.5 11.5 13 6.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><polygon points="16.5 10.5 18.2 14.1 22.1 14.6 19.3 17.3 20 21.2 16.5 19.3 13 21.2 13.7 17.3 10.9 14.6 14.8 14.1" fill="#fb923c" stroke="#c2410c" stroke-width="1.1" stroke-linejoin="round"/></svg>`,
    mic: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"><rect x="9" y="2.5" width="6" height="11.5" rx="3" fill="#38bdf8" stroke="#0284c7" stroke-width="1.3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="12" y1="18" x2="12" y2="21.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><line x1="9" y1="21.5" x2="15" y2="21.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    feed: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none"><path d="M5 4h14a1 1 0 0 1 1 1v10l-5 5H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" fill="#facc15" fill-opacity="0.22" stroke="#eab308" stroke-width="1.6" stroke-linejoin="round"/><path d="M15 20v-5h5" stroke="#eab308" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    find: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    helpCircle: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.1-2.4 3.5"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>`,
    feedback: `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 14a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2z"/><path d="M9 9h6M9 12h4"/></svg>`
  };

  function buildHomeSimplifiedHtml() {
    const hlBg = activeHighlightColor === 'transparent' ? 'transparent' : activeHighlightColor;
    const hlBorder = activeHighlightColor === 'transparent' ? '1px solid var(--border-strong)' : 'none';
    const fcBg = activeFontColor === 'inherit' ? 'var(--text-main)' : activeFontColor;

    return `
      <!-- Group 1: Clipboard / Format Painter -->
      <button id="ribClipboardBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openClipboardMenu(this)"
              class="on-rib-btn on-rib-edit" title="Clipboard (Cut, Copy, Paste)" aria-label="Clipboard">
        ${ICONS.clipboard}${ICONS.caret}
      </button>

      <button id="ribFormatPainterBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleFormatPainter()"
              class="on-rib-btn on-rib-edit" title="Format Painter" aria-label="Format Painter">${ICONS.painter}</button>

      <div class="on-rib-sep"></div>

      <!-- Group 2: Font -->
      ${buildFontSelectorsHtml('inline-flex mr-0.5 on-rib-edit')}

      <button id="ribBoldBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('bold')"
              class="on-rib-btn on-rib-edit font-bold text-[13.5px]" title="Bold (Ctrl+B)" aria-label="Bold">B</button>
      <button id="ribItalicBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('italic')"
              class="on-rib-btn on-rib-edit italic font-serif text-[14px]" title="Italic (Ctrl+I)" aria-label="Italic">I</button>
      <button id="ribUnderlineBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('underline')"
              class="on-rib-btn on-rib-edit underline text-[13.5px]" title="Underline (Ctrl+U)" aria-label="Underline">U</button>

      <div class="on-rib-split on-rib-edit">
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.applyHighlight(CloudBookRibbon.getActiveHighlightColor())"
                class="on-rib-main flex-col gap-[1px]" title="Text Highlight Color" aria-label="Highlight Color">
          ${ICONS.highlight}
          <span id="ribHighlightBar" class="w-4 h-[3px] rounded-xs" style="background-color: ${hlBg}; border: ${hlBorder};"></span>
        </button>
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openHighlightMenu(this.parentElement)"
                class="on-rib-caret" title="Choose Highlight Color" aria-label="Choose Highlight Color">${ICONS.caret}</button>
      </div>

      <div class="on-rib-split on-rib-edit">
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.applyFontColor(CloudBookRibbon.getActiveFontColor())"
                class="on-rib-main flex-col gap-[1px]" title="Font Color" aria-label="Font Color">
          <span class="text-[13px] font-medium leading-none">A</span>
          <span id="ribFontColorBar" class="w-4 h-[3px] rounded-xs" style="background-color: ${fcBg};"></span>
        </button>
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openFontColorMenu(this.parentElement)"
                class="on-rib-caret" title="Choose Font Color" aria-label="Choose Font Color">${ICONS.caret}</button>
      </div>

      <button id="ribClearFmtBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.clearFormatting()"
              class="on-rib-btn on-rib-edit" title="Clear Formatting" aria-label="Clear Formatting">${ICONS.clearFmt}</button>

      <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openFontOverflowMenu(this)"
              class="on-rib-btn on-rib-edit" title="More Font Formatting" aria-label="More Font">${ICONS.dots}</button>

      <div class="on-rib-sep"></div>

      <!-- Group 3: Paragraph -->
      <div id="ribBulletsSplit" class="on-rib-split on-rib-edit">
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('insertUnorderedList')"
                class="on-rib-main" title="Bullets" aria-label="Bullets">${ICONS.bullets}</button>
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openBulletsMenu(this.parentElement)"
                class="on-rib-caret" title="Bullet Library" aria-label="Bullet Library">${ICONS.caret}</button>
      </div>

      <div id="ribNumbersSplit" class="on-rib-split on-rib-edit">
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('insertOrderedList')"
                class="on-rib-main gap-0.5" title="Numbering" aria-label="Numbering">${ICONS.numbers}</button>
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openNumbersMenu(this.parentElement)"
                class="on-rib-caret" title="Numbering Library" aria-label="Numbering Library">${ICONS.caret}</button>
      </div>

      <button id="ribOutdentBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('outdent')"
              class="on-rib-btn on-rib-edit" title="Decrease Indent" aria-label="Decrease Indent">${ICONS.outdent}</button>
      <button id="ribIndentBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('indent')"
              class="on-rib-btn on-rib-edit" title="Increase Indent" aria-label="Increase Indent">${ICONS.indent}</button>

      <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openParagraphAlignmentMenu(this)"
              class="on-rib-btn on-rib-edit" title="Paragraph Alignment &amp; Spacing" aria-label="Paragraph Alignment">
        ${ICONS.align}${ICONS.caret}
      </button>

      <div class="on-rib-sep"></div>

      <!-- Group 4: Styles -->
      <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openStylesMenu(this)"
              class="on-rib-btn on-rib-edit" title="Styles" aria-label="Styles">
        ${ICONS.styles}<span class="hidden 2xl:inline text-[11.5px]">Styles</span>${ICONS.caret}
      </button>

      <div class="on-rib-sep"></div>

      <!-- Group 5: Tags -->
      <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openTagsMenu(this)"
              class="on-rib-btn on-rib-edit" title="Tags" aria-label="Tags">
        ${ICONS.tags}<span class="hidden 2xl:inline text-[11.5px]">Tags</span>${ICONS.caret}
      </button>

      <div class="on-rib-sep"></div>

      <!-- Group 6: Spelling -->
      <div class="on-rib-split">
        <button id="ribSpellcheckBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.runSpellingCheck()"
                class="on-rib-main flex-col leading-none gap-[1px]" title="Spelling" aria-label="Spelling">
          <span class="text-[9px] font-semibold tracking-tight leading-none">abc</span>
          <svg class="w-3 h-2.5 text-emerald-500" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 6.5 6 10 14 2"/></svg>
        </button>
        <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openProofingMenu(this.parentElement)"
                class="on-rib-caret" title="Proofing &amp; AutoCorrect" aria-label="Spelling options">${ICONS.caret}</button>
      </div>

      <div class="on-rib-sep"></div>

      <!-- Group 7: Dictation -->
      <button id="ribDictateBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleVoiceDictation()"
              class="on-rib-btn on-rib-edit" title="Dictate (Voice to Text)" aria-label="Dictate">
        ${ICONS.mic}<span class="hidden 2xl:inline text-[11.5px]">Dictate</span>
      </button>

      <div class="on-rib-sep"></div>

      <!-- Group 8: Feed -->
      <button id="ribFeedBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleFeedPopover(this)"
              class="on-rib-btn" title="Feed (Sticky Notes)" aria-label="Feed">
        ${ICONS.feed}<span class="hidden 2xl:inline text-[11.5px]">Feed</span>
      </button>

      <div class="on-rib-sep"></div>

      <!-- Group 9: Find -->
      <button id="ribFindBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleFindBar()"
              class="on-rib-btn" title="Find in Note (Ctrl+F)" aria-label="Find">
        ${ICONS.find}<span class="hidden 2xl:inline text-[11.5px]">Find</span>
      </button>

      ${buildRibbonModeToggleHtml()}
    `;
  }

  function buildHomeClassicHtml() {
    const hlBg = activeHighlightColor === 'transparent' ? 'transparent' : activeHighlightColor;
    const hlBorder = activeHighlightColor === 'transparent' ? '1px solid var(--border-strong)' : 'none';
    const fcBg = activeFontColor === 'inherit' ? 'var(--text-main)' : activeFontColor;

    return `
      <!-- Classic Group 1: Clipboard -->
      <div class="on-classic-group on-rib-edit">
        <div class="on-classic-body">
          <button id="ribClipboardBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openClipboardMenu(this)"
                  class="on-rib-tall" title="Clipboard">
            ${ICONS.clipboard}
            <span class="flex items-center gap-0.5 text-[10.5px]">Clipboard${ICONS.caret}</span>
          </button>
          <button id="ribFormatPainterBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleFormatPainter()"
                  class="on-rib-btn" title="Format Painter">${ICONS.painter}</button>
        </div>
        <div class="on-classic-label">Clipboard</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 2: Font -->
      <div class="on-classic-group on-rib-edit">
        <div class="on-classic-rows">
          <div class="on-classic-row">
            ${buildFontSelectorsHtml('inline-flex')}
            <button id="ribClearFmtBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.clearFormatting()"
                    class="on-rib-btn" title="Clear Formatting">${ICONS.clearFmt}</button>
          </div>
          <div class="on-classic-row">
            <button id="ribBoldBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('bold')" class="on-rib-btn font-bold text-[13px]" title="Bold">B</button>
            <button id="ribItalicBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('italic')" class="on-rib-btn italic font-serif text-[13.5px]" title="Italic">I</button>
            <button id="ribUnderlineBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('underline')" class="on-rib-btn underline text-[13px]" title="Underline">U</button>
            <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('strikeThrough')" class="on-rib-btn line-through text-[12px]" title="Strikethrough">ab</button>
            <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('subscript')" class="on-rib-btn text-[11px]" title="Subscript">x<sub>2</sub></button>
            <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('superscript')" class="on-rib-btn text-[11px]" title="Superscript">x<sup>2</sup></button>
            <div class="on-rib-split">
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.applyHighlight(CloudBookRibbon.getActiveHighlightColor())" class="on-rib-main flex-col gap-[1px]" title="Highlight">
                ${ICONS.highlight}<span id="ribHighlightBar" class="w-4 h-[3px] rounded-xs" style="background-color: ${hlBg}; border: ${hlBorder};"></span>
              </button>
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openHighlightMenu(this.parentElement)" class="on-rib-caret" title="Highlight Colors">${ICONS.caret}</button>
            </div>
            <div class="on-rib-split">
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.applyFontColor(CloudBookRibbon.getActiveFontColor())" class="on-rib-main flex-col gap-[1px]" title="Font Color">
                <span class="text-[12.5px] font-medium leading-none">A</span><span id="ribFontColorBar" class="w-4 h-[3px] rounded-xs" style="background-color: ${fcBg};"></span>
              </button>
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openFontColorMenu(this.parentElement)" class="on-rib-caret" title="Font Colors">${ICONS.caret}</button>
            </div>
          </div>
        </div>
        <div class="on-classic-label">Font</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 3: Paragraph -->
      <div class="on-classic-group on-rib-edit">
        <div class="on-classic-rows">
          <div class="on-classic-row">
            <div id="ribBulletsSplit" class="on-rib-split">
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('insertUnorderedList')" class="on-rib-main" title="Bullets">${ICONS.bullets}</button>
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openBulletsMenu(this.parentElement)" class="on-rib-caret" title="Bullet Library">${ICONS.caret}</button>
            </div>
            <div id="ribNumbersSplit" class="on-rib-split">
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('insertOrderedList')" class="on-rib-main gap-0.5" title="Numbering">${ICONS.numbers}</button>
              <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openNumbersMenu(this.parentElement)" class="on-rib-caret" title="Numbering Library">${ICONS.caret}</button>
            </div>
            <button id="ribOutdentBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('outdent')" class="on-rib-btn" title="Decrease Indent">${ICONS.outdent}</button>
            <button id="ribIndentBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.execFormat('indent')" class="on-rib-btn" title="Increase Indent">${ICONS.indent}</button>
          </div>
          <div class="on-classic-row">
            <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openParagraphAlignmentMenu(this)" class="on-rib-btn" title="Alignment, Direction &amp; Spacing">
              ${ICONS.align}<span class="text-[11px]">Alignment</span>${ICONS.caret}
            </button>
          </div>
        </div>
        <div class="on-classic-label">Paragraph</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 4: Styles -->
      <div class="on-classic-group on-rib-edit">
        <div class="on-classic-body">
          <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openStylesMenu(this)" class="on-rib-tall" title="Styles">
            ${ICONS.styles}<span class="flex items-center gap-0.5 text-[10.5px]">Styles${ICONS.caret}</span>
          </button>
        </div>
        <div class="on-classic-label">Styles</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 5: Tags -->
      <div class="on-classic-group on-rib-edit">
        <div class="on-classic-body">
          <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openTagsMenu(this)" class="on-rib-tall" title="Tags">
            ${ICONS.tags}<span class="flex items-center gap-0.5 text-[10.5px]">Tags${ICONS.caret}</span>
          </button>
        </div>
        <div class="on-classic-label">Tags</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 6: Spelling -->
      <div class="on-classic-group">
        <div class="on-classic-body">
          <div class="on-rib-split">
            <button id="ribSpellcheckBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.runSpellingCheck()"
                    class="on-rib-tall" style="border-radius:5px 0 0 5px;" title="Spelling">
              <span class="text-[11px] font-semibold leading-none">abc</span>
              <svg class="w-3.5 h-3 text-emerald-500" viewBox="0 0 16 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 6.5 6 10 14 2"/></svg>
              <span class="text-[10.5px]">Spelling</span>
            </button>
            <button type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openProofingMenu(this.parentElement)"
                    class="on-rib-caret" style="height:48px;" title="Spelling Options">${ICONS.caret}</button>
          </div>
        </div>
        <div class="on-classic-label">Spelling</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 7: Dictate -->
      <div class="on-classic-group on-rib-edit">
        <div class="on-classic-body">
          <button id="ribDictateBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleVoiceDictation()" class="on-rib-tall" title="Dictate">
            ${ICONS.mic}<span class="text-[10.5px]">Dictate</span>
          </button>
        </div>
        <div class="on-classic-label">Voice</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 8: Feed -->
      <div class="on-classic-group">
        <div class="on-classic-body">
          <button id="ribFeedBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleFeedPopover(this)" class="on-rib-tall" title="Feed">
            ${ICONS.feed}<span class="text-[10.5px]">Feed</span>
          </button>
        </div>
        <div class="on-classic-label">Feed</div>
      </div>

      <div class="on-classic-sep"></div>

      <!-- Classic Group 9: Find -->
      <div class="on-classic-group">
        <div class="on-classic-body">
          <button id="ribFindBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.toggleFindBar()" class="on-rib-tall" title="Find">
            ${ICONS.find}<span class="text-[10.5px]">Find</span>
          </button>
        </div>
        <div class="on-classic-label">Search</div>
      </div>

      ${buildRibbonModeToggleHtml()}
    `;
  }

  function buildHelpTabHtml() {
    if (ribbonLayout === 'classic') {
      return `
        <div class="on-classic-group">
          <div class="on-classic-body">
            <button id="ribHelpBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openHelpModal()"
                    class="on-rib-tall" title="Help" aria-label="Help">
              ${ICONS.helpCircle}
              <span class="text-[11px]">Help</span>
            </button>
          </div>
          <div class="on-classic-label">Help</div>
        </div>
        <div class="on-classic-sep"></div>
        ${buildRibbonModeToggleHtml()}
      `;
    }

    return `
      <button id="ribHelpBtn" type="button" onmousedown="event.preventDefault()" onclick="CloudBookRibbon.openHelpModal()"
              class="on-rib-btn px-2" title="Help" aria-label="Help">
        ${ICONS.helpCircle}
        <span class="text-xs">Help</span>
      </button>
      <div class="on-rib-sep"></div>
      ${buildRibbonModeToggleHtml()}
    `;
  }

  // =========================================================================
  // Tab Rendering & Shared Contract
  // =========================================================================

  function renderTab(tabName = 'draw', opts = {}) {
    injectStyles();
    closePopover();
    let tab = String(tabName || 'draw').toLowerCase();
    if (DISABLED_RIBBON_TABS.has(tab) || tab === 'help') {
      tab = 'draw';
    }
    currentTab = tab;

    const ribbon = document.getElementById('onenoteRibbon');
    if (!ribbon) return;

    ribbon.classList.remove('on-ribbon-simplified', 'on-ribbon-classic', 'h-10');
    ribbon.classList.add(ribbonLayout === 'classic' ? 'on-ribbon-classic' : 'on-ribbon-simplified');

    if (isRibbonAutoHide && opts.preserveHidden) {
      ribbon.classList.add('hidden');
    } else {
      ribbon.classList.remove('hidden');
    }

    if (tab === 'home' || tab === 'help') {
      currentTab = 'home';
      ribbon.innerHTML = ribbonLayout === 'classic' ? buildHomeClassicHtml() : buildHomeSimplifiedHtml();
    } else if (tab === 'insert' || tab === 'draw' || tab === 'view') {
      if (global.CloudBookRibbonTabs && typeof global.CloudBookRibbonTabs.renderTab === 'function') {
        global.CloudBookRibbonTabs.renderTab(tab);
      } else {
        ribbon.innerHTML = `<span class="px-2 text-xs opacity-70">${escapeHtml(tab.charAt(0).toUpperCase() + tab.slice(1))} tab</span>`;
      }
      if (!ribbon.querySelector('#cbRibbonEndControls')) {
        ribbon.insertAdjacentHTML('beforeend', buildRibbonModeToggleHtml());
      }
    } else {
      ribbon.innerHTML = ribbonLayout === 'classic' ? buildHomeClassicHtml() : buildHomeSimplifiedHtml();
    }

    syncViewOnlyVisuals(isReadOnly());
    syncToolbarStates();
    applyResponsiveOverflow();
    scheduleResponsiveOverflow(true);
  }

  // =========================================================================
  // Legacy / Utility Exports Preserved
  // =========================================================================

  function exportCurrentNote() {
    closePopover();
    const title = getNoteTitle()?.innerText.trim() || 'cloudbook-note';
    const body = getEditorBody()?.innerHTML || '';
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head><body><h1>${escapeHtml(title)}</h1>${body}</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${title.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
    global.showToast?.(`Exported "${title}.html"`);
  }

  // =========================================================================
  // Initialization & Event Listeners
  // =========================================================================

  let toolbarSyncRaf = 0;
  function scheduleSyncToolbarStates() {
    saveCurrentSelection();
    if (toolbarSyncRaf) return;
    toolbarSyncRaf = requestAnimationFrame(() => {
      toolbarSyncRaf = 0;
      syncToolbarStates();
    });
  }

  function init() {
    injectStyles();
    renderTab(currentTab, { preserveHidden: true });
    applySpellcheckAttributes();

    document.addEventListener('selectionchange', scheduleSyncToolbarStates);

    document.addEventListener('mouseup', (e) => {
      if (formatPainterStyle && getEditorBody()?.contains(e.target)) {
        handleFormatPainterApply();
      }
    });

    document.addEventListener('keyup', (e) => {
      if (formatPainterStyle && e.shiftKey && getEditorBody()?.contains(e.target)) {
        handleFormatPainterApply();
      }
    });

    document.addEventListener('input', (e) => {
      if (getEditorBody()?.contains(e.target) || getNoteTitle()?.contains(e.target)) {
        recordNoteEdit(1);
        handleAutoCorrectInput(e);
        syncContextDisabledStates();
      }
    });

    const ribbonEl = document.getElementById('onenoteRibbon');
    if (ribbonEl && typeof ResizeObserver !== 'undefined') {
      ribbonResizeObs = new ResizeObserver(() => scheduleResponsiveOverflow(false));
      ribbonResizeObs.observe(ribbonEl);
    }
    window.addEventListener('resize', () => scheduleResponsiveOverflow(true));

    // Auto-hide ribbon when focusing editor if Automatically Hide is active
    document.addEventListener('pointerdown', (e) => {
      if (isRibbonAutoHide && !activePopover && e.target.closest('#editorScrollContainer')) {
        document.getElementById('onenoteRibbon')?.classList.add('hidden');
      }
    });

    document.addEventListener('click', (e) => {
      if (!activePopover) return;
      if (e._inCbPopover) return;
      const inPopover = activePopover.contains(e.target);
      const inSubmenu = activeSubmenu && activeSubmenu.contains(e.target);
      const inAnchor = activePopoverAnchor && activePopoverAnchor.contains(e.target);
      if (inPopover || inSubmenu || inAnchor) return;
      closePopover();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (activeModal) {
          closeModal();
          return;
        }
        if (activeSubmenu) {
          closeSubmenu();
          return;
        }
        if (activePopover) {
          closePopover();
          return;
        }
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFindBar();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === '1') {
        const active = document.activeElement;
        if (active && getEditableContainerForNode(active)) {
          e.preventDefault();
          safeInsertTodo();
        }
      }
    });

    syncViewOnlyVisuals(isReadOnly());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  function onNoteLoaded(noteKey) {
    const key = noteKey || getActiveNoteKeySafe();
    if (!(key in undoDepthByKey)) undoDepthByKey[key] = 0;
    syncToolbarStates();
    syncViewOnlyVisuals(isReadOnly());
    scheduleResponsiveOverflow(true);
  }

  function applySyncedPreferences(prefs) {
    if (!prefs || typeof prefs !== 'object') return;
    if (prefs.proofing_lang) {
      proofingLanguage = prefs.proofing_lang;
      applySpellcheckAttributes();
    }
    if (typeof prefs.autocorrect_enabled === 'boolean') {
      autoCorrectEnabled = prefs.autocorrect_enabled;
    }
    if (Array.isArray(prefs.autocorrect_rules) && prefs.autocorrect_rules.length > 0) {
      autoCorrectRules = prefs.autocorrect_rules.map((r) => ({ ...r }));
    }
    if (prefs.ribbon_layout && (prefs.ribbon_layout === 'simplified' || prefs.ribbon_layout === 'classic')) {
      ribbonLayout = prefs.ribbon_layout;
    }
    if (typeof prefs.ribbon_autohide === 'boolean') {
      isRibbonAutoHide = prefs.ribbon_autohide;
    }
    renderTab(currentTab, { preserveHidden: true });
  }

  global.CloudBookRibbon = {
    applySyncedPreferences,
    // Shared Contract
    renderTab,
    openPopover,
    openSubmenu,
    closeSubmenu,
    closePopover,
    ensureEditAllowed,
    focusEditorIfNeeded,
    syncViewOnlyVisuals,
    syncToolbarStates,
    openOverflowMenu,
    onNoteLoaded,

    // Home Tab Actions
    editorUndo: editorUndoAction,
    editorRedo: editorRedoAction,
    execFormat,
    openUndoMenu,
    openClipboardMenu,
    openPasteMenu: openClipboardMenu,
    pasteRichOrText,
    pastePlainText,
    toggleFormatPainter,

    // Font Group
    applyFontFamily,
    applyFontSize,
    openFontFamilyMenu,
    openFontSizeMenu,
    applyHighlight,
    openHighlightMenu,
    applyFontColor,
    openFontColorMenu,
    clearFormatting,
    openFontOverflowMenu,

    // Paragraph Group
    applyListStyle,
    openBulletsMenu,
    openNumbersMenu,
    setParagraphDirection,
    applyParagraphSpacing,
    openParagraphSpacingSubmenu,
    openParagraphSpacingModal,
    openParagraphAlignmentMenu,
    openParagraphOverflowMenu: openParagraphAlignmentMenu,

    // Styles Group
    applyHeadingStyle,
    openStylesMenu,

    // Tags Group
    openTagsMenu,
    safeInsertTodo,
    insertOneNoteTagItem,
    removeActiveTag,

    // Spelling / Proofing Group
    runSpellingCheck,
    toggleHideSpellingErrors,
    toggleSpellcheck,
    openProofingMenu,
    openProofingLanguageModal,
    openAutoCorrectModal,

    // Dictate, Feed, Find
    toggleVoiceDictation,
    toggleFeedPopover,
    insertTemplate,
    openTemplatesMenu,
    toggleFindBar,
    jumpMatch: (delta) => jumpToMatch(currentMatchIdx + delta),

    // Help & Ribbon Display Options
    openHelpModal,
    openFeedbackModal,
    openDisplayOptionsMenu,
    setRibbonMode,
    setRibbonLayout,

    // Utilities & Getters
    exportCurrentNote,
    openModal,
    closeModal,
    getActiveHighlightColor: () => activeHighlightColor,
    getActiveFontColor: () => activeFontColor,
    getRibbonLayout: () => ribbonLayout,
    getRibbonAutoHide: () => isRibbonAutoHide,
    getCurrentTab: () => currentTab,
    isViewOnly: isReadOnly
  };
})(window);
