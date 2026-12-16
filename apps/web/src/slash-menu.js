/**
 * CloudBook Notion-Exact "/" Slash Command Menu
 * - Exact caret-line block insertion (never jumps outside section wrappers)
 * - Theme-aware Notion surface, hover states, slim scrollbar, & color badges
 * - Full Notion categories, monochrome SVG icons, shortcuts, and "Close menu esc" footer
 */
(function (global) {
  let menuEl = null;
  let listEl = null;
  let isOpen = false;
  let activeIndex = 0;
  let activeCategoryIndex = 0;
  let filteredItems = [];
  let triggerNode = null;
  let triggerOffset = 0;
  let currentQuery = '';
  let dismissedSlash = { node: null, offset: -1 };
  let hiddenFileInput = null;
  const RECENT_STORAGE_KEY = 'cloudbook_slash_recent_v1';
  const DEFAULT_RECENT_IDS = global.CloudBookShared?.DEFAULT_RECENT_SLASH_IDS ? [...global.CloudBookShared.DEFAULT_RECENT_SLASH_IDS] : ['text', 'h1', 'todo', 'bullet', 'code', 'callout'];

  function getRecentCommandIds() {
    try {
      const raw = localStorage.getItem(RECENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {}
    return [...DEFAULT_RECENT_IDS];
  }

  function recordRecentCommand(id) {
    if (!id) return;
    const next = [id, ...getRecentCommandIds().filter((x) => x !== id)].slice(0, 8);
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
    } catch (e) {}
    global.CloudBookSync?.persistPreferences?.({ recent_slash_ids: next });
  }

  // Crisp Notion-style 18x18 monochrome icons
  const ICONS = {
    text: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><path d="M4.5 5.5h11M10 5.5v10"/></svg>`,
    h1: `<span class="text-[11px] font-semibold tracking-tighter leading-none">H<sub class="text-[8px]">1</sub></span>`,
    h2: `<span class="text-[11px] font-semibold tracking-tighter leading-none">H<sub class="text-[8px]">2</sub></span>`,
    h3: `<span class="text-[11px] font-semibold tracking-tighter leading-none">H<sub class="text-[8px]">3</sub></span>`,
    h4: `<span class="text-[11px] font-semibold tracking-tighter leading-none">H<sub class="text-[8px]">4</sub></span>`,
    bullet: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><circle cx="4.5" cy="6" r="1" fill="currentColor"/><circle cx="4.5" cy="10" r="1" fill="currentColor"/><circle cx="4.5" cy="14" r="1" fill="currentColor"/><path d="M8 6h8M8 10h8M8 14h8"/></svg>`,
    numbered: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"><path d="M3.5 5.5l1-.8v3M3.5 11.5c.4-.5 1.5-.5 1.5.3 0 .8-1.5 1.5-1.5 2.2h1.7M8 6h8M8 10h8M8 14h8"/></svg>`,
    todo: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="13" height="12" rx="2"/><path d="M7 10l2 2 4-4"/></svg>`,
    toggle: `<svg viewBox="0 0 20 20" fill="currentColor"><path d="M7 5.5l6.5 4.5L7 14.5V5.5z"/></svg>`,
    callout: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7" cy="10" r="1.2"/><path d="M10.5 8.5h3.5M10.5 11.5h2.5"/></svg>`,
    quote: `<svg viewBox="0 0 20 20" fill="currentColor"><path d="M5 7.5A2.5 2.5 0 0 1 7.5 5H8v2h-.5a.5.5 0 0 0-.5.5V9h2v4H5V7.5zm6 0A2.5 2.5 0 0 1 13.5 5H14v2h-.5a.5.5 0 0 0-.5.5V9h2v4h-4V7.5z"/></svg>`,
    table: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M3 8.5h14M9.5 4v12"/></svg>`,
    divider: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3.5 10h13"/></svg>`,
    linkPage: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h6l3.5 3.5V16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z"/><path d="M8 12l3-3m0 0H8.5m2.5 0v2.5"/></svg>`,
    image: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="14" height="12" rx="2"/><circle cx="7.5" cy="8" r="1.1"/><path d="M4.5 14l3.5-3.5 2.5 2.5 2.5-2.5 2.5 3.5"/></svg>`,
    video: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="10" height="10" rx="2"/><path d="M13 8.5l4-2.2v7.4l-4-2.2V8.5z"/></svg>`,
    audio: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 14.5V6l7-1.5V13"/><circle cx="6" cy="14.5" r="2"/><circle cx="13" cy="13" r="2"/></svg>`,
    code: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M7 6.5L3.5 10 7 13.5M13 6.5l3.5 3.5L13 13.5M11 4.5l-2 11"/></svg>`,
    file: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h5.5L15 7v9.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z"/><path d="M11.5 3.5V7H15"/></svg>`,
    bookmark: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.5h9a1 1 0 0 1 1 1v12l-5.5-3.5L4.5 16.5v-12a1 1 0 0 1 1-1z"/></svg>`,
    toc: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 5.5h12M6.5 9.5h9.5M6.5 13.5h7"/></svg>`,
    equation: `<span class="text-[12px] font-serif font-semibold leading-none">∑</span>`,
    columns: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M10 4v12"/></svg>`,
    date: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="3" y="4.5" width="14" height="12" rx="2"/><path d="M6.5 2.8v2.4M13.5 2.8v2.4M3 8.5h14"/></svg>`,
    emoji: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="10" cy="10" r="6.5"/><circle cx="7.8" cy="8.8" r=".6" fill="currentColor"/><circle cx="12.2" cy="8.8" r=".6" fill="currentColor"/><path d="M7.5 12a3 3 0 0 0 5 0"/></svg>`,
    embed: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="14" height="11" rx="2"/><path d="M8.5 8L6 10l2.5 2M11.5 8L14 10l-2.5 2"/></svg>`,
    copy: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="7" width="9" height="9" rx="1.5"/><path d="M4 13V5.5A1.5 1.5 0 0 1 5.5 4H13"/></svg>`,
    trash: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h12M8 6V4.5h4V6M6 6l.8 10h6.4L14 6"/></svg>`,
    link: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8.5 11.5l3-3M7 8.5L5.5 10a2.5 2.5 0 0 0 3.5 3.5L10.5 12M13 11.5l1.5-1.5A2.5 2.5 0 0 0 11 6.5L9.5 8"/></svg>`
  };

  const TEXT_COLORS = [
    { id: 'default', label: 'Default text', color: 'inherit', swatch: 'var(--text-main)' },
    { id: 'gray', label: 'Gray text', color: '#9b9a97', swatch: '#9b9a97' },
    { id: 'brown', label: 'Brown text', color: '#ba856f', swatch: '#ba856f' },
    { id: 'orange', label: 'Orange text', color: '#d9730d', swatch: '#d9730d' },
    { id: 'yellow', label: 'Yellow text', color: '#dfab01', swatch: '#dfab01' },
    { id: 'green', label: 'Green text', color: '#4dab9a', swatch: '#4dab9a' },
    { id: 'blue', label: 'Blue text', color: '#529cca', swatch: '#529cca' },
    { id: 'purple', label: 'Purple text', color: '#9a6dd7', swatch: '#9a6dd7' },
    { id: 'pink', label: 'Pink text', color: '#e255a1', swatch: '#e255a1' },
    { id: 'red', label: 'Red text', color: '#ff7369', swatch: '#ff7369' }
  ];

  const BG_COLORS = [
    { id: 'bg-default', label: 'Default background', bg: 'transparent', swatch: 'transparent' },
    { id: 'bg-gray', label: 'Gray background', bg: 'rgba(155, 154, 151, 0.2)', swatch: '#5a5a58' },
    { id: 'bg-brown', label: 'Brown background', bg: 'rgba(147, 114, 100, 0.24)', swatch: '#64473a' },
    { id: 'bg-orange', label: 'Orange background', bg: 'rgba(217, 115, 13, 0.22)', swatch: '#854c1d' },
    { id: 'bg-yellow', label: 'Yellow background', bg: 'rgba(223, 171, 1, 0.2)', swatch: '#89632a' },
    { id: 'bg-green', label: 'Green background', bg: 'rgba(77, 171, 154, 0.2)', swatch: '#2b593f' },
    { id: 'bg-blue', label: 'Blue background', bg: 'rgba(82, 156, 202, 0.22)', swatch: '#28456c' },
    { id: 'bg-purple', label: 'Purple background', bg: 'rgba(154, 109, 215, 0.22)', swatch: '#492f64' },
    { id: 'bg-pink', label: 'Pink background', bg: 'rgba(226, 85, 161, 0.2)', swatch: '#69314c' },
    { id: 'bg-red', label: 'Red background', bg: 'rgba(255, 115, 105, 0.2)', swatch: '#6e3630' }
  ];

  function injectStyles() {
    if (document.getElementById('slashMenuStyles')) return;
    const style = document.createElement('style');
    style.id = 'slashMenuStyles';
    style.textContent = `
      #slashCommandMenu {
        --slash-bg: #252525;
        --slash-border: rgba(255, 255, 255, 0.09);
        --slash-shadow: 0 0 0 1px rgba(255, 255, 255, 0.08), 0 12px 32px rgba(0, 0, 0, 0.65);
        --slash-hover: rgba(255, 255, 255, 0.065);
        --slash-badge-border: rgba(255, 255, 255, 0.14);
        background-color: var(--slash-bg);
        border: 1px solid var(--slash-border);
        box-shadow: var(--slash-shadow);
        color: var(--text-main);
      }
      body.theme-light #slashCommandMenu {
        --slash-bg: #ffffff;
        --slash-border: rgba(15, 15, 15, 0.08);
        --slash-shadow: 0 0 0 1px rgba(15, 15, 15, 0.06), 0 10px 28px rgba(15, 15, 15, 0.16);
        --slash-hover: rgba(55, 53, 47, 0.065);
        --slash-badge-border: rgba(55, 53, 47, 0.16);
      }
      body.theme-grey #slashCommandMenu {
        --slash-bg: #28292c;
      }
      .slash-row {
        width: 100%;
        height: 32px;
        min-height: 32px;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 0 8px;
        border-radius: 6px;
        text-align: left;
        cursor: pointer;
        background-color: transparent;
        transition: background-color 0.08s ease;
      }
      .slash-row.is-active {
        background-color: var(--slash-hover);
      }
      .slash-color-badge {
        width: 19px;
        height: 19px;
        border-radius: 4px;
        border: 1px solid var(--slash-badge-border);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 600;
      }
      #slashCommandList::-webkit-scrollbar { width: 5px; }
      #slashCommandList::-webkit-scrollbar-track { background: transparent; }
      #slashCommandList::-webkit-scrollbar-thumb { background: var(--scrollbar-thumb); border-radius: 9999px; }
    `;
    document.head.appendChild(style);
  }

  function getSlashCommands() {
    return [
      // Basic blocks (exact Notion order)
      { id: 'text', category: 'Basic blocks', title: 'Text', icon: ICONS.text, keywords: 'text paragraph plain p', action: () => insertBlockElement('<p class="my-1" style="color: var(--text-secondary);">Type something...</p>', true) },
      { id: 'h1', category: 'Basic blocks', title: 'Heading 1', icon: ICONS.h1, shortcut: '#', keywords: 'h1 heading 1 title', action: () => insertHeadingBlock('h1', 'text-3xl font-bold pt-4 pb-1') },
      { id: 'h2', category: 'Basic blocks', title: 'Heading 2', icon: ICONS.h2, shortcut: '##', keywords: 'h2 heading 2', action: () => insertHeadingBlock('h2', 'text-2xl font-bold pt-3 pb-1') },
      { id: 'h3', category: 'Basic blocks', title: 'Heading 3', icon: ICONS.h3, shortcut: '###', keywords: 'h3 heading 3', action: () => insertHeadingBlock('h3', 'text-xl font-semibold pt-2 pb-1') },
      { id: 'h4', category: 'Basic blocks', title: 'Heading 4', icon: ICONS.h4, shortcut: '####', keywords: 'h4 heading 4', action: () => insertHeadingBlock('h4', 'text-base font-semibold pt-2 pb-0.5') },
      { id: 'bullet', category: 'Basic blocks', title: 'Bulleted list', icon: ICONS.bullet, shortcut: '-', keywords: 'bullet list ul unordered', action: () => insertListBlock('ul') },
      { id: 'numbered', category: 'Basic blocks', title: 'Numbered list', icon: ICONS.numbered, shortcut: '1.', keywords: 'numbered list ol ordered', action: () => insertListBlock('ol') },
      { id: 'todo', category: 'Basic blocks', title: 'To-do list', icon: ICONS.todo, shortcut: '[]', keywords: 'todo task checkbox checklist', action: () => insertTodoBlock() },
      { id: 'toggle', category: 'Basic blocks', title: 'Toggle list', icon: ICONS.toggle, shortcut: '>', keywords: 'toggle list details collapse', action: () => insertToggleBlock('Toggle list', 'Empty toggle content...') },
      { id: 'callout', category: 'Basic blocks', title: 'Callout', icon: ICONS.callout, keywords: 'callout box alert note info', action: () => insertCalloutBlock() },
      { id: 'quote', category: 'Basic blocks', title: 'Quote', icon: ICONS.quote, shortcut: '"', keywords: 'quote blockquote cite', action: () => insertQuoteBlock() },
      { id: 'table', category: 'Basic blocks', title: 'Table', icon: ICONS.table, keywords: 'table grid rows columns', action: () => insertTableBlock() },
      { id: 'divider', category: 'Basic blocks', title: 'Divider', icon: ICONS.divider, shortcut: '---', keywords: 'divider line hr separator', action: () => insertDividerBlock() },
      { id: 'link-page', category: 'Basic blocks', title: 'Link to page', icon: ICONS.linkPage, keywords: 'link page note reference', action: () => insertLinkToNote() },

      // Media
      { id: 'image', category: 'Media', title: 'Image', icon: ICONS.image, keywords: 'image picture photo upload media', action: () => triggerImageUpload() },
      { id: 'video', category: 'Media', title: 'Video', icon: ICONS.video, keywords: 'video embed mp4 youtube', action: () => insertEmbedMediaBlock('Video') },
      { id: 'audio', category: 'Media', title: 'Audio', icon: ICONS.audio, keywords: 'audio sound mp3', action: () => insertEmbedMediaBlock('Audio') },
      { id: 'code', category: 'Media', title: 'Code', icon: ICONS.code, shortcut: '```', keywords: 'code snippet block programming', action: () => insertCodeBlockFromSlash() },
      { id: 'file', category: 'Media', title: 'File', icon: ICONS.file, keywords: 'file attachment upload', action: () => triggerImageUpload() },
      { id: 'bookmark', category: 'Media', title: 'Web bookmark', icon: ICONS.bookmark, keywords: 'web bookmark url link', action: () => insertBookmarkBlock() },

      // Advanced blocks
      { id: 'toc', category: 'Advanced blocks', title: 'Table of contents', icon: ICONS.toc, keywords: 'toc table of contents outline', action: () => insertTocBlock() },
      { id: 'equation', category: 'Advanced blocks', title: 'Block equation', icon: ICONS.equation, keywords: 'math equation formula block latex', action: () => insertEquationBlock() },
      { id: 'toggle-h1', category: 'Advanced blocks', title: 'Toggle heading 1', icon: ICONS.h1, shortcut: '# >', keywords: 'toggle heading 1', action: () => insertToggleHeadingBlock('h1', 'text-2xl font-bold') },
      { id: 'toggle-h2', category: 'Advanced blocks', title: 'Toggle heading 2', icon: ICONS.h2, shortcut: '## >', keywords: 'toggle heading 2', action: () => insertToggleHeadingBlock('h2', 'text-xl font-bold') },
      { id: 'toggle-h3', category: 'Advanced blocks', title: 'Toggle heading 3', icon: ICONS.h3, shortcut: '### >', keywords: 'toggle heading 3', action: () => insertToggleHeadingBlock('h3', 'text-lg font-semibold') },
      { id: 'cols-2', category: 'Advanced blocks', title: '2 columns', icon: ICONS.columns, keywords: '2 columns layout', action: () => insertColumnsBlock(2) },
      { id: 'cols-3', category: 'Advanced blocks', title: '3 columns', icon: ICONS.columns, keywords: '3 columns layout', action: () => insertColumnsBlock(3) },
      { id: 'cols-4', category: 'Advanced blocks', title: '4 columns', icon: ICONS.columns, keywords: '4 columns layout', action: () => insertColumnsBlock(4) },
      { id: 'cols-5', category: 'Advanced blocks', title: '5 columns', icon: ICONS.columns, keywords: '5 columns layout', action: () => insertColumnsBlock(5) },
      { id: 'mermaid', category: 'Advanced blocks', title: 'Code - Mermaid', icon: ICONS.code, keywords: 'mermaid diagram code chart', action: () => insertCodeBlockFromSlash('graph TD;\n  A-->B;\n  A-->C;') },

      // Inline
      { id: 'mention-page', category: 'Inline', title: 'Mention a page', icon: ICONS.linkPage, keywords: 'mention page note', action: () => insertLinkToNote() },
      { id: 'date', category: 'Inline', title: 'Date or reminder', icon: ICONS.date, keywords: 'date reminder today', action: () => insertDatePill() },
      { id: 'emoji', category: 'Inline', title: 'Emoji', icon: ICONS.emoji, keywords: 'emoji icon symbol', action: () => insertInlineText('✨ ') },
      { id: 'inline-eq', category: 'Inline', title: 'Inline equation', icon: ICONS.equation, keywords: 'inline equation math', action: () => insertInlineText('\\(x^2 + y^2 = z^2\\) ') },

      // Embeds
      { id: 'embed', category: 'Embeds', title: 'Embed', icon: ICONS.embed, keywords: 'embed iframe url', action: () => insertEmbedMediaBlock('Embed') },
      { id: 'html', category: 'Embeds', title: 'HTML', icon: ICONS.code, badge: 'New', keywords: 'html embed custom', action: () => insertCodeBlockFromSlash('<div class="card">Hello CloudBook</div>') },

      // Turn into
      { id: 'turn-text', category: 'Turn into', title: 'Text', icon: ICONS.text, keywords: 'turn into text paragraph', action: () => turnCurrentBlockInto('p') },
      { id: 'turn-h1', category: 'Turn into', title: 'Heading 1', icon: ICONS.h1, keywords: 'turn into h1 heading 1', action: () => turnCurrentBlockInto('h1') },
      { id: 'turn-h2', category: 'Turn into', title: 'Heading 2', icon: ICONS.h2, keywords: 'turn into h2 heading 2', action: () => turnCurrentBlockInto('h2') },
      { id: 'turn-h3', category: 'Turn into', title: 'Heading 3', icon: ICONS.h3, keywords: 'turn into h3 heading 3', action: () => turnCurrentBlockInto('h3') },
      { id: 'turn-h4', category: 'Turn into', title: 'Heading 4', icon: ICONS.h4, keywords: 'turn into h4 heading 4', action: () => turnCurrentBlockInto('h4') },
      { id: 'turn-bullet', category: 'Turn into', title: 'Bulleted list', icon: ICONS.bullet, keywords: 'turn into bulleted list', action: () => turnCurrentBlockInto('ul') },
      { id: 'turn-numbered', category: 'Turn into', title: 'Numbered list', icon: ICONS.numbered, keywords: 'turn into numbered list', action: () => turnCurrentBlockInto('ol') },
      { id: 'turn-quote', category: 'Turn into', title: 'Quote', icon: ICONS.quote, keywords: 'turn into quote', action: () => turnCurrentBlockInto('blockquote') },

      // Actions
      { id: 'action-copy-link', category: 'Actions', title: 'Copy link to block', icon: ICONS.link, shortcut: 'Alt+⇧+L', keywords: 'copy link block url', action: () => copyNoteLink() },
      { id: 'action-duplicate', category: 'Actions', title: 'Duplicate', icon: ICONS.copy, shortcut: 'Ctrl+D', keywords: 'action duplicate copy', action: () => duplicateCurrentBlock() },
      { id: 'action-delete', category: 'Actions', title: 'Delete', icon: ICONS.trash, shortcut: 'Del', keywords: 'action delete remove', action: () => deleteCurrentBlock() },

      // Text & Background colors (Notion-style 19x19 bordered A badges)
      ...TEXT_COLORS.map((c) => ({
        id: `color-${c.id}`,
        category: 'Text color',
        title: c.label,
        icon: `<span class="slash-color-badge" style="color: ${c.swatch};">A</span>`,
        keywords: `text color ${c.label.toLowerCase()}`,
        action: () => applyBlockStyle('color', c.color)
      })),
      ...BG_COLORS.map((c) => ({
        id: c.id,
        category: 'Background color',
        title: c.label,
        icon: `<span class="slash-color-badge" style="background-color: ${c.swatch}; color: var(--text-main);">A</span>`,
        keywords: `background color highlight ${c.label.toLowerCase()}`,
        action: () => applyBlockStyle('backgroundColor', c.bg)
      }))
    ];
  }

  function ensureMenuDOM() {
    injectStyles();
    if (menuEl) return;

    menuEl = document.createElement('div');
    menuEl.id = 'slashCommandMenu';
    menuEl.className = 'hidden fixed z-50 w-[268px] max-h-[380px] rounded-[10px] flex flex-col overflow-hidden select-none';

    menuEl.innerHTML = `
      <div id="slashCategoryHeader" class="px-2 py-1.5 border-b flex items-center justify-between gap-1.5"
           style="border-color: var(--slash-border);">
        <button type="button" id="slashPrevCatBtn" title="Previous heading (Left Arrow)" aria-label="Previous heading"
                class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-white/10 transition cursor-pointer flex-shrink-0"
                style="color: var(--text-muted);">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div class="flex items-center gap-1.5 min-w-0 justify-center flex-1">
          <span id="slashCatTitle" class="font-semibold text-[12px] truncate" style="color: var(--text-main);">Recent</span>
          <span id="slashCatCounter" class="text-[10.5px] opacity-65 flex-shrink-0" style="color: var(--text-muted);">1/10</span>
        </div>
        <button type="button" id="slashNextCatBtn" title="Next heading (Right Arrow)" aria-label="Next heading"
                class="w-6 h-6 rounded-md flex items-center justify-center hover:bg-white/10 transition cursor-pointer flex-shrink-0"
                style="color: var(--text-muted);">
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
      <div id="slashCommandList" class="overflow-y-auto py-1 px-1.5" style="max-height: 200px;"></div>
      <div class="px-3 py-1.5 border-t flex items-center justify-between text-[11px]"
           style="border-color: var(--slash-border); color: var(--text-muted);">
        <button type="button" id="slashCloseMenuBtn" class="hover:opacity-80 cursor-pointer">Close menu</button>
        <span class="opacity-70">&larr; &rarr; sections &bull; esc</span>
      </div>
    `;

    menuEl.addEventListener('mousedown', (e) => {
      e.preventDefault();
    });

    document.body.appendChild(menuEl);
    listEl = document.getElementById('slashCommandList');
    document.getElementById('slashCloseMenuBtn')?.addEventListener('click', () => closeMenu());
    document.getElementById('slashPrevCatBtn')?.addEventListener('click', () => stepCategory(-1));
    document.getElementById('slashNextCatBtn')?.addEventListener('click', () => stepCategory(1));
  }

  function getCategories(commands) {
    const seen = ['Recent'];
    commands.forEach((c) => {
      if (!seen.includes(c.category)) seen.push(c.category);
    });
    return seen;
  }

  function stepCategory(delta) {
    if (currentQuery.trim()) return;
    const all = getSlashCommands();
    const cats = getCategories(all);
    if (!cats.length) return;
    activeCategoryIndex = (activeCategoryIndex + delta + cats.length) % cats.length;
    renderList('');
    positionMenu();
  }

  function getCaretRect() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0).cloneRange();
    range.collapse(true);
    const rects = range.getClientRects();
    if (rects.length > 0) return rects[0];
    const span = document.createElement('span');
    span.textContent = '\u200b';
    range.insertNode(span);
    const rect = span.getBoundingClientRect();
    const parent = span.parentNode;
    span.remove();
    if (parent) parent.normalize();
    return rect;
  }

  function positionMenu() {
    if (!menuEl) return;
    const rect = getCaretRect();
    const menuWidth = 268;
    const menuHeight = Math.min(280, menuEl.getBoundingClientRect().height || 268);

    let left = rect ? rect.left : 280;
    let top = rect ? rect.bottom + 4 : 220;

    left = Math.max(16, left);
    top = Math.max(16, top);

    if (left + menuWidth > window.innerWidth - 16) {
      left = Math.max(16, window.innerWidth - menuWidth - 16);
    }
    if (top + menuHeight > window.innerHeight - 16) {
      const aboveTop = (rect ? rect.top : 220) - menuHeight - 4;
      top = aboveTop >= 16 ? aboveTop : Math.max(16, window.innerHeight - menuHeight - 16);
    }
    top = Math.max(16, top);

    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = `${Math.round(top)}px`;
  }

  function renderList(query) {
    ensureMenuDOM();
    currentQuery = query || '';
    const q = currentQuery.trim().toLowerCase();

    const allCommands = getSlashCommands();
    const categories = getCategories(allCommands);
    if (activeCategoryIndex >= categories.length) activeCategoryIndex = 0;
    const activeCat = categories[activeCategoryIndex] || 'Recent';

    const titleSpan = document.getElementById('slashCatTitle');
    const counterSpan = document.getElementById('slashCatCounter');
    const prevBtn = document.getElementById('slashPrevCatBtn');
    const nextBtn = document.getElementById('slashNextCatBtn');

    if (q) {
      filteredItems = allCommands.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.keywords.includes(q) ||
          (item.shortcut && item.shortcut.toLowerCase().includes(q))
      );
      if (titleSpan) titleSpan.textContent = `Filter: ${currentQuery.trim()}`;
      if (counterSpan) counterSpan.textContent = `${filteredItems.length}`;
      prevBtn?.classList.add('opacity-30', 'pointer-events-none');
      nextBtn?.classList.add('opacity-30', 'pointer-events-none');
    } else {
      if (activeCat === 'Recent') {
        const byId = new Map(allCommands.map((cmd) => [cmd.id, cmd]));
        const recent = getRecentCommandIds().map((id) => byId.get(id)).filter(Boolean);
        filteredItems = recent.length > 0 ? recent : DEFAULT_RECENT_IDS.map((id) => byId.get(id)).filter(Boolean);
      } else {
        filteredItems = allCommands.filter((item) => item.category === activeCat);
      }
      if (titleSpan) titleSpan.textContent = activeCat;
      if (counterSpan) counterSpan.textContent = `${activeCategoryIndex + 1}/${categories.length}`;
      prevBtn?.classList.remove('opacity-30', 'pointer-events-none');
      nextBtn?.classList.remove('opacity-30', 'pointer-events-none');
    }

    listEl.innerHTML = '';
    listEl.scrollTop = 0;
    activeIndex = 0;

    if (filteredItems.length === 0) {
      const emptyEl = document.createElement('div');
      emptyEl.className = 'px-3 py-4 text-center text-xs';
      emptyEl.style.color = 'var(--text-muted)';
      emptyEl.textContent = 'No results';
      listEl.appendChild(emptyEl);
      return;
    }

    let lastCategory = q ? '' : activeCat;
    filteredItems.forEach((item, idx) => {
      if (q && item.category !== lastCategory) {
        if (lastCategory !== '') {
          const divider = document.createElement('div');
          divider.className = 'my-1.5 mx-1.5 h-px';
          divider.style.backgroundColor = 'var(--slash-border)';
          listEl.appendChild(divider);
        }
        lastCategory = item.category;
        const header = document.createElement('div');
        header.className = 'px-2 pt-1 pb-1 text-[11px] font-medium';
        header.style.color = 'var(--text-muted)';
        header.textContent = item.category;
        listEl.appendChild(header);
      }

      const row = document.createElement('button');
      row.type = 'button';
      row.setAttribute('data-slash-index', String(idx));
      row.className = `slash-row ${idx === activeIndex ? 'is-active' : ''}`;

      const iconWrap = document.createElement('span');
      iconWrap.className = 'w-[19px] h-[19px] flex items-center justify-center flex-shrink-0';
      iconWrap.style.color = 'var(--text-secondary)';
      iconWrap.innerHTML = item.icon;

      const titleEl = document.createElement('span');
      titleEl.className = 'flex-1 text-[13.5px] leading-[1.35] truncate';
      titleEl.style.color = 'var(--text-main)';
      titleEl.textContent = item.title;

      row.appendChild(iconWrap);
      row.appendChild(titleEl);

      if (item.badge) {
        const badgeEl = document.createElement('span');
        badgeEl.className = 'text-[10.5px] font-medium px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 flex-shrink-0';
        badgeEl.textContent = item.badge;
        row.appendChild(badgeEl);
      }

      if (item.shortcut) {
        const sc = document.createElement('span');
        sc.className = 'text-[11px] flex-shrink-0 opacity-55';
        sc.style.color = 'var(--text-muted)';
        sc.textContent = item.shortcut;
        row.appendChild(sc);
      }

      row.onmouseenter = () => setActiveIndex(idx);
      row.onclick = () => executeCommand(idx);
      listEl.appendChild(row);
    });
  }

  function setActiveIndex(idx) {
    if (filteredItems.length === 0) return;
    activeIndex = (idx + filteredItems.length) % filteredItems.length;
    const rows = listEl.querySelectorAll('[data-slash-index]');
    rows.forEach((r) => {
      const rIdx = parseInt(r.getAttribute('data-slash-index'), 10);
      const isSel = rIdx === activeIndex;
      r.classList.toggle('is-active', isSel);
      if (isSel) {
        r.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function removeSlashText() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !triggerNode) return;
    const range = sel.getRangeAt(0);
    if (triggerNode.nodeType === Node.TEXT_NODE && document.contains(triggerNode)) {
      const endOffset = range.startContainer === triggerNode ? range.startOffset : triggerOffset + currentQuery.length;
      const clampedStart = Math.min(triggerOffset, triggerNode.textContent.length);
      const clampedEnd = Math.min(triggerNode.textContent.length, Math.max(clampedStart, endOffset));
      if (clampedEnd > clampedStart) {
        const delRange = document.createRange();
        delRange.setStart(triggerNode, clampedStart);
        delRange.setEnd(triggerNode, clampedEnd);
        delRange.deleteContents();
        sel.removeAllRanges();
        sel.addRange(delRange);
      }
    }
  }

  function focusEditableInside(el) {
    if (!el) return;
    const target = el.matches('[contenteditable="true"], h1, h2, h3, h4, p, li, blockquote, td, summary')
      ? el
      : el.querySelector('[contenteditable="true"], p, li, span, td') || el;
    const range = document.createRange();
    range.selectNodeContents(target);
    range.collapse(false);
    const sel = window.getSelection();
    if (sel) {
      sel.removeAllRanges();
      sel.addRange(range);
    }
  }

  /**
   * Finds the exact block line containing the caret (without jumping up to #section-* wrappers).
   */
  function getCurrentLineBlock() {
    const editor = document.getElementById('editableNoteBody');
    const sel = window.getSelection();
    if (!editor || !sel || sel.rangeCount === 0) return null;
    let node = sel.anchorNode;
    if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
    while (node && node !== editor) {
      const tag = node.tagName ? node.tagName.toLowerCase() : '';
      const hasChildBlocks = Boolean(node.querySelector('h1, h2, h3, h4, p, div, blockquote, ul, ol'));
      if (!hasChildBlocks && ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'li', 'blockquote'].includes(tag)) {
        return node;
      }
      if (node.parentElement === editor) {
        return hasChildBlocks ? null : node;
      }
      node = node.parentElement;
    }
    return null;
  }

  function insertBlockElement(html, selectPlaceholder) {
    const editor = document.getElementById('editableNoteBody');
    if (!editor) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = html.trim();
    const newNode = wrapper.firstElementChild;
    if (!newNode) return;

    const currentLine = getCurrentLineBlock();
    if (currentLine && editor.contains(currentLine)) {
      const textOnly = currentLine.innerText.replace(/\u200B/g, '').trim();
      if (!textOnly) {
        currentLine.replaceWith(newNode);
      } else {
        currentLine.insertAdjacentElement('afterend', newNode);
      }
    } else {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editor.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        range.collapse(true);
        range.insertNode(newNode);
      } else {
        editor.appendChild(newNode);
      }
    }

    if (selectPlaceholder) {
      const editableTarget = newNode.querySelector('[contenteditable="true"]') || newNode;
      const target = editableTarget.querySelector('p') || editableTarget;
      const range = document.createRange();
      range.selectNodeContents(target);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else {
      focusEditableInside(newNode);
    }

    global.handleContentEdit?.();
  }

  function insertHeadingBlock(tag, classes) {
    insertBlockElement(`<${tag} class="${classes}" style="color: var(--text-main);">Heading</${tag}>`, true);
  }

  function insertListBlock(tag) {
    const listStyle = tag === 'ol' ? 'list-decimal' : 'list-disc';
    insertBlockElement(`<${tag} class="${listStyle} pl-6 my-2 space-y-1" style="color: var(--text-secondary);"><li>List item</li></${tag}>`, true);
  }

  function insertTodoBlock() {
    insertBlockElement(
      `<div class="flex items-center gap-2.5 my-1.5" contenteditable="false">
        <input type="checkbox" onchange="this.nextElementSibling.classList.toggle('line-through', this.checked); this.nextElementSibling.classList.toggle('opacity-50', this.checked);" class="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer">
        <span contenteditable="true" class="focus:outline-none text-sm flex-1" style="color: var(--text-main);">To-do</span>
      </div>`,
      true
    );
  }

  function insertToggleBlock(titleText, bodyText) {
    insertBlockElement(
      `<details open class="my-2 rounded-xl border px-3.5 py-2.5" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">
        <summary class="font-medium text-sm cursor-pointer focus:outline-none" style="color: var(--text-main);">${escapeSlashHtml(titleText)}</summary>
        <p class="mt-2 pl-4 text-sm focus:outline-none" style="color: var(--text-secondary);">${escapeSlashHtml(bodyText)}</p>
      </details>`,
      false
    );
  }

  function insertToggleHeadingBlock(tag, classes) {
    insertBlockElement(
      `<details open class="my-3">
        <summary class="cursor-pointer focus:outline-none">
          <${tag} class="${classes} inline" style="color: var(--text-main);">Toggle Heading</${tag}>
        </summary>
        <p class="mt-1.5 pl-5 text-sm" style="color: var(--text-secondary);">Toggle section content...</p>
      </details>`,
      false
    );
  }

  function insertCalloutBlock() {
    insertBlockElement(
      `<div class="my-3 p-3.5 rounded-xl border flex items-start gap-3" contenteditable="false" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">
        <span class="text-base leading-6 select-none flex-shrink-0">💡</span>
        <div class="flex-1 text-sm leading-6 focus:outline-none min-w-0" contenteditable="true" style="color: var(--text-main);"><p>Write a callout note here...</p></div>
      </div>`,
      true
    );
  }

  function insertQuoteBlock() {
    insertBlockElement(
      `<blockquote class="my-3 pl-4 py-1 border-l-4 italic text-sm" style="border-color: var(--google-blue); color: var(--text-main);">Quote text...</blockquote>`,
      true
    );
  }

  function insertDividerBlock() {
    insertBlockElement(`<hr class="my-4 border-t" style="border-color: var(--border-subtle);" />`, false);
  }

  function insertTableBlock() {
    insertBlockElement(
      `<div class="my-4 overflow-x-auto rounded-xl border" style="border-color: var(--border-subtle);">
        <table class="w-full text-xs text-left border-collapse">
          <thead>
            <tr style="background-color: var(--bg-surface-variant); color: var(--text-main);">
              <th class="p-2.5 border-b border-r font-semibold" style="border-color: var(--border-subtle);">Column 1</th>
              <th class="p-2.5 border-b border-r font-semibold" style="border-color: var(--border-subtle);">Column 2</th>
              <th class="p-2.5 border-b font-semibold" style="border-color: var(--border-subtle);">Column 3</th>
            </tr>
          </thead>
          <tbody style="color: var(--text-secondary);">
            <tr>
              <td class="p-2.5 border-b border-r" style="border-color: var(--border-subtle);">Cell</td>
              <td class="p-2.5 border-b border-r" style="border-color: var(--border-subtle);">Cell</td>
              <td class="p-2.5 border-b" style="border-color: var(--border-subtle);">Cell</td>
            </tr>
            <tr>
              <td class="p-2.5 border-r" style="border-color: var(--border-subtle);">Cell</td>
              <td class="p-2.5 border-r" style="border-color: var(--border-subtle);">Cell</td>
              <td class="p-2.5">Cell</td>
            </tr>
          </tbody>
        </table>
      </div>`,
      false
    );
  }

  function escapeSlashHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function insertLinkToNote() {
    const keys = Object.keys(global.NOTES_DATA || {});
    if (keys.length === 0) return;
    const firstOther = keys.find((k) => k !== global.currentActiveNoteKey) || keys[0];
    const targetNote = global.NOTES_DATA[firstOther];
    const title = targetNote ? targetNote.title : 'Linked Note';
    const safeKey = escapeSlashHtml(firstOther);
    const safeTitle = escapeSlashHtml(title);
    insertBlockElement(
      `<button type="button" data-note-link="${safeKey}" onclick="loadNote(this.dataset.noteLink)" contenteditable="false" class="my-1.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium hover:opacity-85 transition cursor-pointer" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--google-blue);">
        <span>↗</span><span class="underline">${safeTitle}</span>
      </button>`,
      false
    );
  }

  function insertCodeBlockFromSlash(customText) {
    const current = getCurrentLineBlock();
    if (current && !current.innerText.trim()) {
      current.remove();
    }
    if (typeof global.insertCodeSnippet === 'function') {
      global.insertCodeSnippet();
      if (customText) {
        const editors = document.querySelectorAll('#editableNoteBody .code-editor-area');
        const last = editors[editors.length - 1];
        if (last) {
          last.textContent = customText;
          global.syncCodeBlockGutter?.(last);
        }
      }
    }
  }

  function triggerImageUpload() {
    if (!hiddenFileInput) {
      hiddenFileInput = document.createElement('input');
      hiddenFileInput.type = 'file';
      hiddenFileInput.accept = 'image/*';
      hiddenFileInput.className = 'hidden';
      hiddenFileInput.addEventListener('change', (e) => {
        if (typeof global.handleImageUpload === 'function') {
          global.handleImageUpload(e);
        }
        hiddenFileInput.value = '';
      });
      document.body.appendChild(hiddenFileInput);
    }
    hiddenFileInput.click();
  }

  function insertEmbedMediaBlock(kind) {
    const url = prompt(`Enter ${kind} URL:`, 'https://example.com');
    if (!url || !url.trim()) return;
    const trimmed = url.trim();
    if (/^(?:javascript|vbscript|data):/i.test(trimmed.replace(/[\u0000-\u0020]+/g, ''))) {
      global.showToast?.('Unsafe URL blocked');
      return;
    }
    const cleanUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const safeUrl = escapeSlashHtml(cleanUrl);
    const safeKind = escapeSlashHtml(kind);
    const lower = cleanUrl.toLowerCase().split('?')[0];
    if (kind === 'Video' && /\.(mp4|webm|ogg)$/i.test(lower)) {
      insertBlockElement(`<div class="my-3 rounded-xl border overflow-hidden" contenteditable="false" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><video controls src="${safeUrl}" class="w-full max-h-80"></video></div>`, false);
      return;
    }
    if (kind === 'Audio' && /\.(mp3|wav|ogg|m4a)$/i.test(lower)) {
      insertBlockElement(`<div class="my-3 p-3 rounded-xl border" contenteditable="false" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);"><audio controls src="${safeUrl}" class="w-full h-9"></audio></div>`, false);
      return;
    }
    global.notifyUnderDevelopment?.(`${kind} interactive embed (inserted link fallback)`);
    insertBlockElement(
      `<div class="my-3 p-3.5 rounded-xl border flex items-center justify-between gap-3" contenteditable="false" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">
        <div class="min-w-0">
          <div class="text-xs font-semibold" style="color: var(--text-main);">${safeKind} Embed</div>
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="text-xs underline truncate block" style="color: var(--google-blue);">${safeUrl}</a>
        </div>
      </div>`,
      false
    );
  }

  function insertBookmarkBlock() {
    const url = prompt('Enter URL for Web Bookmark:', 'https://supabase.com/docs');
    if (!url || !url.trim()) return;
    const trimmed = url.trim();
    if (/^(?:javascript|vbscript|data):/i.test(trimmed.replace(/[\u0000-\u0020]+/g, ''))) {
      global.showToast?.('Unsafe URL blocked');
      return;
    }
    const cleanUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const safeUrl = escapeSlashHtml(cleanUrl);
    insertBlockElement(
      `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer" contenteditable="false" class="my-3 p-3.5 rounded-xl border flex items-center justify-between gap-3 hover:opacity-90 transition no-underline" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle); color: var(--text-main);">
        <div class="min-w-0">
          <div class="text-sm font-semibold truncate">${safeUrl}</div>
          <div class="text-[11px] truncate" style="color: var(--text-muted);">External Web Bookmark</div>
        </div>
        <span class="text-xs px-2 py-1 rounded-md" style="background-color: var(--google-blue-container); color: var(--google-blue);">Open ↗</span>
      </a>`,
      false
    );
  }

  function insertTocBlock() {
    const editor = document.getElementById('editableNoteBody');
    const headings = editor ? Array.from(editor.querySelectorAll('h1, h2, h3, h4')) : [];
    const itemsHtml =
      headings.length > 0
        ? headings.map((h) => `<div class="text-xs py-0.5" style="color: var(--google-blue);">• ${escapeSlashHtml(h.innerText.trim())}</div>`).join('')
        : `<div class="text-xs" style="color: var(--text-muted);">Add headings to populate Table of Contents</div>`;
    insertBlockElement(
      `<div class="my-3 p-3.5 rounded-xl border space-y-1" contenteditable="false" style="background-color: var(--bg-surface-variant); border-color: var(--border-subtle);">
        <div class="text-[11px] font-semibold uppercase tracking-wider mb-1" style="color: var(--text-muted);">Table of Contents</div>
        ${itemsHtml}
      </div>`,
      false
    );
  }

  function insertEquationBlock() {
    insertBlockElement(
      `<div class="my-3 p-3.5 rounded-xl font-mono text-sm text-center border" style="background-color: var(--bg-code); border-color: var(--border-subtle); color: var(--google-blue);">E = mc²</div>`,
      true
    );
  }

  function insertColumnsBlock(cols) {
    const colHtml = Array.from({ length: cols }, (_, i) =>
      `<div class="p-3 rounded-xl border min-h-[72px] text-sm" style="border-color: var(--border-subtle); color: var(--text-secondary);">Column ${i + 1}</div>`
    ).join('');
    insertBlockElement(
      `<div class="my-3 grid gap-3" style="grid-template-columns: repeat(${cols}, minmax(0, 1fr));">${colHtml}</div>`,
      false
    );
  }

  function insertDatePill() {
    const today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    insertInlineText(`@${today} `);
  }

  function insertInlineText(text) {
    document.execCommand('insertText', false, text);
    global.handleContentEdit?.();
  }

  function turnCurrentBlockInto(tag) {
    const block = getCurrentLineBlock();
    if (!block) return;
    const text = block.innerText.trim() || 'Text';

    if (tag === 'ul' || tag === 'ol') {
      const list = document.createElement(tag);
      list.className = `${tag === 'ol' ? 'list-decimal' : 'list-disc'} pl-6 my-2 space-y-1`;
      list.style.color = 'var(--text-secondary)';
      const li = document.createElement('li');
      li.textContent = text;
      list.appendChild(li);
      block.replaceWith(list);
      focusEditableInside(li);
      global.handleContentEdit?.();
      return;
    }

    const next = document.createElement(tag);
    if (tag === 'h1') next.className = 'text-3xl font-bold pt-4 pb-1';
    else if (tag === 'h2') next.className = 'text-2xl font-bold pt-3 pb-1';
    else if (tag === 'h3') next.className = 'text-xl font-semibold pt-2 pb-1';
    else if (tag === 'h4') next.className = 'text-base font-semibold pt-2 pb-0.5';
    else if (tag === 'blockquote') {
      next.className = 'my-3 pl-4 py-1 border-l-4 italic text-sm';
      next.style.borderColor = 'var(--google-blue)';
    } else {
      next.className = 'my-1';
    }
    next.style.color = tag === 'p' ? 'var(--text-secondary)' : 'var(--text-main)';
    next.textContent = text;
    block.replaceWith(next);
    focusEditableInside(next);
    global.handleContentEdit?.();
  }

  function copyNoteLink() {
    const key = encodeURIComponent(global.currentActiveNoteKey || 'avl-trees');
    const url = `${window.location.origin}/?note=${key}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    global.showToast?.('Page link copied to clipboard');
  }

  function duplicateCurrentBlock() {
    const block = getCurrentLineBlock();
    if (!block) return;
    const clone = block.cloneNode(true);
    block.insertAdjacentElement('afterend', clone);
    focusEditableInside(clone);
    global.handleContentEdit?.();
  }

  function deleteCurrentBlock() {
    const block = getCurrentLineBlock();
    if (!block) return;
    block.remove();
    global.handleContentEdit?.();
  }

  function applyBlockStyle(prop, value) {
    const block = getCurrentLineBlock();
    if (!block) return;
    block.style[prop] = value;
    if (prop === 'backgroundColor' && value !== 'transparent') {
      block.style.padding = '6px 10px';
      block.style.borderRadius = '6px';
    }
    global.handleContentEdit?.();
  }

  function executeCommand(idx) {
    const item = filteredItems[idx];
    if (!item) return;
    recordRecentCommand(item.id);
    removeSlashText();
    closeMenu();
    item.action();
  }

  function openMenu(node, offset) {
    dismissedSlash = { node: null, offset: -1 };
    triggerNode = node;
    triggerOffset = offset;
    activeCategoryIndex = 0;
    isOpen = true;
    renderList('');
    menuEl.classList.remove('hidden');
    if (listEl) listEl.scrollTop = 0;
    positionMenu();
  }

  function closeMenu(rememberDismiss) {
    if (!isOpen) return;
    if (rememberDismiss && triggerNode) {
      dismissedSlash = { node: triggerNode, offset: triggerOffset };
    }
    isOpen = false;
    triggerNode = null;
    currentQuery = '';
    if (menuEl) menuEl.classList.add('hidden');
  }

  function updateQueryFromCaret() {
    if (!isOpen || !triggerNode) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) {
      closeMenu();
      return;
    }
    const range = sel.getRangeAt(0);
    if (triggerNode.nodeType !== Node.TEXT_NODE && range.startContainer.nodeType === Node.TEXT_NODE && triggerNode.contains(range.startContainer)) {
      triggerNode = range.startContainer;
      triggerOffset = 0;
    }
    if (range.startContainer !== triggerNode || range.startOffset < triggerOffset) {
      closeMenu();
      return;
    }
    const text = triggerNode.textContent || '';
    const filterText = text.slice(triggerOffset, range.startOffset);
    if (filterText.includes('\n') || filterText.length > 28) {
      closeMenu();
      return;
    }
    renderList(filterText);
    positionMenu();
  }

  function toggleMenuAtCaret() {
    if (isOpen) {
      closeMenu();
      return;
    }
    const editor = document.getElementById('editableNoteBody');
    if (!editor) return;
    if (editor.getAttribute('contenteditable') !== 'true') {
      global.showToast?.('Switch to Editing Mode to insert blocks with Ctrl+Space');
      return;
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !editor.contains(sel.anchorNode)) {
      editor.focus();
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    const activeSel = window.getSelection();
    const r = activeSel && activeSel.rangeCount > 0 ? activeSel.getRangeAt(0) : null;
    openMenu(r ? r.startContainer : editor, r ? r.startOffset : 0);
  }

  function initSlashMenu() {
    const editor = document.getElementById('editableNoteBody');
    if (!editor) return;

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && !e.altKey && !e.metaKey && (e.code === 'Space' || e.key === ' ')) {
        if (e.target && e.target.closest && e.target.closest('.code-editor-area')) return;
        e.preventDefault();
        toggleMenuAtCaret();
        return;
      }
    });

    editor.addEventListener('keydown', (e) => {
      if (editor.getAttribute('contenteditable') !== 'true') return;
      if (e.target && e.target.closest && e.target.closest('.code-editor-area')) return;

      if (isOpen) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepCategory(1);
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepCategory(-1);
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setActiveIndex(activeIndex + 1);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActiveIndex(activeIndex - 1);
          return;
        }
        if (e.key === 'Enter' || e.key === 'Tab') {
          if (filteredItems.length > 0) {
            e.preventDefault();
            executeCommand(activeIndex);
            return;
          }
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          closeMenu(true);
          return;
        }
      }
    });

    editor.addEventListener('input', () => {
      if (editor.getAttribute('contenteditable') !== 'true') return;
      if (isOpen) {
        updateQueryFromCaret();
      }
    });

    document.addEventListener('click', (e) => {
      if (isOpen && menuEl && !menuEl.contains(e.target)) {
        closeMenu();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initSlashMenu);

  global.CloudBookSlashMenu = {
    open: openMenu,
    close: closeMenu,
    toggle: toggleMenuAtCaret,
    stepCategory
  };
})(window);
