# CloudBook UI Design Specification

Following prototype evaluation and visual styling refinements, this specification defines the interface architecture, brand assets, 3-tier theme system, OneNote dual-tier navigation, device fullscreen mode, and double-digit timestamp formatting for CloudBook.

---

## 1. Brand Identity & Logo Assets

The official brand logo combines a cloud with an embedded document glyph alongside the bold modern wordmark:

- **Light Mode Logo**: [`apps/web/assets/cloudbook_logo_dark_text.png`](apps/web/assets/cloudbook_logo_dark_text.png) — Google-colored cloud + dark charcoal typography (`#1F1F1F`) on transparent background.
- **Dark & Grey Mode Logo**: [`apps/web/assets/cloudbook_logo_light_text.png`](apps/web/assets/cloudbook_logo_light_text.png) — Google-colored cloud + crisp white typography (`#FFFFFF`) on transparent background.
- **Pro Tier / "Get Pro" Badge**: A rounded pill badge (`#d3e3fd` light pastel blue with Google blue `#0b57d0` text and 4-point sparkle icon) placed immediately to the right of the CloudBook logo in the top app header.

---

## 2. Header & Sidebar Structure

### 2.1 Google-Philosophy Compact Top App Header (`#topAppHeader`)
- **Height**: Compact 48px (`h-12`), adhering strictly to Google Workspace (Google Docs, Google Sheets, Google Colab) clean header dimensions.
- **Left**:
  - Official CloudBook logo (scaled to `h-6.5` / `h-7`).
  - Vertical divider line.
  - Light pastel blue **`Get Pro`** pill badge (`#d3e3fd` / text `#0b57d0`) with 4-point sparkle icon.
- **Center**: Google Search Pill (`max-w-sm`, height 32px), with search icon and keyboard shortcuts.
- **Right Action Bar (Row 1)**:
  - **`[☁✓]` Cloud Sync Status (`#canvasSyncIndicator`)**: Exactly 2 states matching user specifications (no yellow color, no rotation/spinning):
    - **Synced**: Grey cloud outline with green checkmark inside (`#22c55e`), tooltip "Document Synced to Cloud".
    - **Unsaved**: Clean grey cloud outline with no checkmark inside, tooltip "Unsaved Changes". Auto-saves back to synced on debounce or immediately via click / `Ctrl+S`.
  - **`[☾ / ☼ / ⛅]` 3-Tier Color Mode Toggle (`#themeCycleBtn`)**:
    - **Dark OLED Mode**: Circular button with clean white crescent moon (`#ffffff`) matching User Image 1.
    - **Light Mode**: Circular button with sun icon (center circle with 8 radial pill rays in `#5f6368`) matching User Image 2.
    - **Grey Keep Mode**: Circular button with sun-behind-cloud icon matching User Image 3.
    - Comprehensive CSS variable token adaptation (`--active-note-bg`, `--active-note-text`, `--text-main`, `--text-secondary`, `--bg-app`, etc.) across all 3 color modes without hardcoded illegible text.
  - **`[🔒 Share]` Share Button**: Deep blue rounded pill with lock icon and white text (`#shareNoteBtn`, `#0078d4`).
  - **`|` Vertical Divider**: Subtle separating line.
  - **`[⚙]` Settings**: Circular gear icon button (`#settingsBtn`).
  - **`[A]` Account Avatar**: Google circular avatar with letter **`A`** on a cyan-to-green gradient (`#38bdf8` to `#22c55e`).

### 2.2 Left Sidebar Navigation & Explorer ("FOLDERS & NOTES")
- **Sidebar Action Menu**: Dedicated `(File, Edit, Tools)` text button bar placed directly **above** the `My Notebook` selector.
- **Notebooks Selector**: Purple Notebook glyph + "My Notebook ⌄" with dropdown to switch notebooks or create new notes.
- **"FOLDERS & NOTES" Hierarchy (Matching User Reference)**:
  - **Header Row**: Uppercase section label `FOLDERS & NOTES` with a `[📁+]` New Folder icon button on the right (`w-4 h-4` / 16px).
  - **Parent Folders**: Clean, chevron-free rows with vibrant filled folder icons sized proportionally (`w-[18px] h-[18px]` rendering a 14.25px × 11.63px graphic):
    - Amber/yellow filled folder (`#fab121`) for `CS 204: Algorithms`.
    - Emerald/teal filled folder (`#00bc8d`) for `Databases & Engines`.
  - **Vertical Tree Guide Line**: A subtle vertical guide line positioned at `left-[17px]` directly below the horizontal center of the 18px folder icon (8px padding + 9px midpoint = 17px) running down through the child notes.
  - **Active Note Selection**: `AVL Trees & Balancing` is styled with an active pill background (`var(--active-note-bg)`), active blue text (`var(--active-note-text)`), and lined file icon (since it has written content).
  - **Dynamic Note Tree File Icons (Empty vs Lined - Matching User Reference)**:
    - **Lined File Icon** (`LINED_FILE_SVG_INNER`): Folded-corner document outline with 2 horizontal text lines inside (`line x1="16" y1="13" x2="8" y2="13"` and `line x1="16" y1="17" x2="8" y2="17"`). Displayed whenever a file has any text or media content written on it (`AVL Trees & Balancing`, `Dijkstra Shortest Path`).
    - **Empty File Icon** (`EMPTY_FILE_SVG_INNER`): Clean folded-corner document outline with empty interior (no text lines). Displayed whenever a note has no written text or media (`Red-Black Invariants`, `B+ Tree Disk Indexing`, or newly created blank notes).
    - **Live Real-Time Reactivity**: While typing or erasing in `#editableNoteBody`, the active note's sidebar icon updates instantly: typing changes an empty file icon into a lined file icon; erasing all content immediately returns it to an empty file icon. Note switching (`loadNote`) preserves note emptiness across all items.

### 2.3 Sidebar Folder & Note Action Icons (Matching User Reference Media)
Every folder and note item in the left sidebar features dedicated action icon groups aligned to the right:
- **Folder Row Action Group (`[📁+]`, `[📄+]`, `[⋮]`)**:
  - **`[📁+]` Create Subfolder**: Folder outline with centered plus icon (`createNewSubfolder(folderId)`). Directly prompts for subfolder name and dynamically inserts a nested folder item with full action controls and connecting tree guide lines.
  - **`[📄+]` Create File / Note**: Folded document outline with centered plus icon (`createNewNoteInFolder(folderId)`). Prompts for note title, creates the blank note under that specific folder in `NOTES_DATA`, loads it immediately, and opens it in the canvas.
  - **`[⋮]` Three Dots More Actions**: Three vertical dots (`openFolderMenu(folderId)`). Opens a sleek floating context menu (`#itemContextMenu`) with options to:
    - 📄 New Note inside folder
    - 📁 New Subfolder inside folder
    - ✏️ Rename Folder (updates folder heading and all contained note breadcrumbs)
    - 🗑️ Delete Folder (with confirmation)
- **Note Row Action Group (`[⭐]`, `[⋮]`)**:
  - **`[⭐]` Star / Bookmark**: Five-point star icon (`toggleStarNote(noteKey)`):
    - **Bookmarked / Starred State**: Filled warm gold star (`fill="#facc15" stroke="#facc15"` with `text-amber-400`), remaining permanently visible and highlighting favorite status.
    - **Unstarred State**: Crisp outline star (`fill="none" stroke="currentColor"` with `text-neutral-400 hover:text-amber-400`).
    - **Interactive Feedback**: Triggers real-time notification toasts (`Added "[Title]" to Bookmarks ⭐` / `Removed from Bookmarks`).
  - **`[⋮]` Three Dots More Actions**: Three vertical dots (`openNoteMenu(noteKey)`). Opens the floating context menu with options to:
    - ⭐ Toggle Bookmark / Star
    - ✏️ Rename Note (updates sidebar pill, editor title, and breadcrumbs)
    - 📋 Duplicate Note (creates an exact copy with `(Copy)` suffix)
    - 🔗 Copy Link (copies direct note URL to clipboard)
    - 🗑️ Delete Note (with confirmation; auto-switches to next note if active)
- **Defensive Event Isolation**:
  - All action buttons execute `event.stopPropagation()` so clicking any action never collapses/toggles the folder or inadvertently re-selects notes.
  - The dynamic icon updater (`updateAllNoteIcons`) targets `.note-file-icon` specifically, preventing any conflict with the star or 3-dots action icons.

---

## 3. Editor Canvas: Fixed Dual Top Bars & Fullscreen Mode

### 3.1 Fixed Dual Top Bars (`#canvasTopTwoBars`)
Positioned within a fixed/sticky container (`sticky top-0 z-30 w-full flex-shrink-0`) directly above the scrollable document canvas:
1. **OneNote Tab Navigation Row (`#onenoteTabsRow`)**:
   - Top-left sidebar toggle icon ([`#sidebarToggleBtn`](apps/web/index.html) / `[▯|]`): Closes and opens the left sidebar (also supported via `Ctrl+\` keyboard shortcut).
   - OneNote tabs: `Home` · `Insert` · `Draw` · `View` (with purple active underline indicator under `Home`; `File` and `Help` tabs removed from tab row).
   - Search input: "Help" with lightbulb icon (`placeholder="Help"`).
   - **Right Actions (Row 2)**:
     - **`[↶]` Undo Button**: Dark rounded button triggering `document.execCommand('undo')` (`#editorUndoBtn`).
     - **`[↷]` Redo Button**: Dark rounded button triggering `document.execCommand('redo')` (`#editorRedoBtn`).
     - **`|` Vertical Divider Line**: Separating history navigation from window controls.
     - **`[⤢]` Device Fullscreen Expand Button**: Rounded button with diagonal expand icon (`#zenExpandBtn`).
2. **OneNote Ribbon Toolbar (`#onenoteRibbon`)**:
   - Replaced with Microsoft OneNote's simplified ribbon layout matching the user-provided reference:
     - **Clipboard**: Paste with dropdown chevron (`📋 ⌄`).
     - **Typography**: Font family dropdown (`Calibri ⌄`, default Calibri) and Font size dropdown (`11 ⌄`, default 11).
     - **Character Formatting**: Bold (`B`), Serif Italic (`I`), Underline (`U`), Strikethrough (`ab`), Font Color (`A ⌄` with white indicator bar), and Highlighter / Pen (`🖍 ⌄` with red indicator bar).
     - **Paragraph & Lists**: Cyan/blue bullets with chevron (`:≡ ⌄`), Cyan/blue numbering with chevron (`1≡ ⌄`), Decrease indent (`⇤`), Increase indent (`⇥`), and Paragraph Alignment with chevron (`≡ ⌄`).
3. **Fixed Scrolling Behavior**:
   - As the document content in `#editorScrollContainer` scrolls in fullscreen (or normal mode), both top bars remain completely **fixed** and stationary at the top of the canvas.

### 3.2 Device Native Fullscreen Mode
- Hides the top app header (`#topAppHeader`) and left sidebar (`#leftSidebar`).
- The editor canvas expands to occupy 100% of the device screen via `document.documentElement.requestFullscreen()`.
- Pressing `Esc` or clicking the fullscreen expand icon (`#zenExpandBtn`) exits fullscreen and restores the top header and sidebar according to previous sidebar open/closed state.

### 3.3 Independent Scrolling Architecture & Static Storage Meter
- **Root & Viewport Locking**:
  - `html, body` have `height: 100%; max-height: 100vh; overflow: hidden; margin: 0; padding: 0;`.
  - `body` uses `h-screen max-h-screen overflow-hidden flex flex-col`.
  - Window-level and page-level scrolling are strictly disabled across all themes.
- **Static Left Sidebar & Cloud Storage Meter**:
  - `#leftSidebar` is constrained to `h-full max-h-full overflow-hidden flex flex-col`.
  - Folder tree navigation is enclosed in `flex-1 min-h-0 overflow-y-auto`.
  - Cloud Storage Meter (`#storageMeterContainer`) is anchored at the bottom with `flex-shrink-0 mt-auto`, ensuring it is completely static, stationary, and 100% independent of document canvas length.
- **Isolated Document Workspace Canvas Scrolling**:
  - Document canvas scrolling is strictly isolated to `#editorScrollContainer` (`flex-1 min-h-0 overflow-y-auto`).
  - All other regions remain completely immovable during document scrolling:
    1. **Top App Header** (`#topAppHeader`, 48px `h-12 flex-shrink-0`)
    2. **Left Sidebar** (`#leftSidebar`, 256px `w-64 flex-shrink-0`)
    3. **Storage Meter** (`#storageMeterContainer`, docked at sidebar bottom)
    4. **Canvas Top Bars** (`#canvasTopTwoBars`, 84px `flex-shrink-0` containing Tabs Row + Ribbon)

### 3.4 Note Header Date & Time Row (Matching User Reference)
- Positioned below the note title and horizontal divider:
  - **Date Item**: Calendar glyph with 6 internal date grid dots + **`01 November 2026, Sunday`** (`#noteDate`).
  - **Interactive Trigger**: Entire container `#noteDateContainer` is clickable with hover highlight and cursor pointer to open the Calendar Date Picker modal.
  - **Spacing**: Clean horizontal separation (`gap-8`).
  - **Time Item**: Clock circle glyph with 90° hands + **`05:59 pm`** (`#noteTime`).
  - Styled with `var(--text-secondary)` for optimal contrast in Dark, Grey, and Light modes.

### 3.5 Interactive Calendar & Date Picker Modal (Matching User Visual References 1, 2, 3)
- **Modal Geometry & Aesthetics**:
  - Modal container (`#calendarPickerModal`): Semi-transparent backdrop (`bg-black/70 backdrop-blur-sm z-50`).
  - Modal card (`#calendarPickerModalCard`): `w-full max-w-[360px] bg-black text-white rounded-3xl border border-neutral-700/80 p-5 shadow-2xl`.
- **Header Navigation Bar**:
  - Previous Month (`<` button): Square rounded pill `w-9 h-9 rounded-xl border border-neutral-700/80 hover:bg-neutral-800`.
  - Month Selector Trigger (`#calMonthBtn`): `px-4 py-1.5 rounded-2xl border border-neutral-700/80` with flipping chevron `⌄` / `^`.
  - Year Selector Trigger (`#calYearBtn`): `px-4 py-1.5 rounded-2xl border border-neutral-700/80` with flipping chevron `⌄` / `^`.
  - Next Month (`>` button): Square rounded pill `w-9 h-9 rounded-xl border border-neutral-700/80 hover:bg-neutral-800`.
- **Weekday Header Row**:
  - `Mon   Tue   Wed   Thu   Fri   Sat   Sun` in `text-xs font-semibold text-neutral-400 py-2 border-b border-neutral-800`.
- **42-Cell Days Grid (6 Weeks x 7 Columns, Monday-First)**:
  - Previous month leading days: Dimmed grey `text-neutral-600 hover:bg-neutral-800/60 rounded-2xl`.
  - Active month normal days: Clean white `text-white hover:bg-neutral-800 rounded-2xl font-medium`.
  - Selected day: White pill `bg-white text-black font-bold rounded-2xl shadow-md`.
  - Next month trailing days: Dimmed grey `text-neutral-600 hover:bg-neutral-800/60 rounded-2xl`.
- **Month Popover Overlay (Image 2)**:
  - Header: `Select Month` with upward pointing caret.
  - 3x4 grid of months (`Jan` to `Dec`) with active month in white pill `bg-white text-black font-bold`.
- **Year Popover Overlay (Image 3)**:
  - Header: `Select Year` with upward pointing caret.
  - Decade navigation: `< 2020 – 2029 >` with previous/next decade controls.
  - 3-column grid of years with active year highlighted in white pill `bg-white text-black font-bold`.
  - Direct input: `[📅] Go to year...` allowing direct keyboard jump to any year.
- **Footer Bar**:
  - Left: Mini calendar icon + full date string formatted as `DD MMMM YYYY, dddd` (`#calFooterDateText`).
  - Separator: `|`.
  - Right: `Today` button (`border border-neutral-700 hover:border-neutral-500 rounded-full px-4 py-1 text-xs text-white`).
- **State Reactivity**:
  - Selecting any date or clicking Today immediately updates `#noteDate`, persists to `NOTES_DATA[currentActiveNoteKey].date`, marks sync state unsaved (`setSyncStatus(false)`), shows an actionable toast, and closes the modal.
  - Keyboard: Pressing `Escape` smoothly closes active popovers or the calendar modal. Outside click closes popovers and modal.

### 3.3 Interactive Time Picker Modal & Time Engine (`#timePickerModal`)
- **Trigger**: Clicking either the clock icon or time text (`#noteTimeContainer`, `#noteClockIcon`, `#noteTime`) in the document canvas timestamp row opens the Time Picker Modal.
- **Header**:
  - Left: Mini clock icon `[🕒]` + `Change Page Time` title.
  - Right: Close button `[✕]`.
  - Divider: Horizontal separator line underneath.
- **Body Architecture (2 Columns with Vertical Divider - Matching User Reference Media)**:
  - **Left Column (Squircle Analog Clock Dial)**:
    - Pure black squircle face with crisp white outer bezel rim (`<rect rx="34" ry="34" stroke="#ffffff" ... />`).
    - **60 Perimeter Ticks**: 12 prominent major hour ticks and 48 subtle minor minute ticks following the squircle geometry (vertical on top/bottom, horizontal on sides, angled along corner arcs).
    - **12 Clean Digits**: Symmetrically positioned around the squircle perimeter (`12` at top, `6` at bottom, `3` at right, `9` at left, and numbers along the rounded corners).
    - Mechanical center pivot hub with outer ring and inner dot.
    - White rounded hour hand rotating at `(hour % 12 + minute / 60) * 30` deg.
    - White slender minute hand rotating at `minute * 6` deg.
    - Interactive click-to-dial: Clicking on the dial intuitively adjusts hour (inner radius) or minute (outer radius).
  - **Center Divider**: Vertical dividing line (`w-px bg-neutral-800`).
  - **Right Column (Vertically Centered Precision Stepper Group)**:
    - Outer container: Sleek rounded rectangle border (`border border-neutral-700/90 rounded-3xl p-4 sm:p-5 bg-black`).
    - **Hour Stepper**: Outer rounded capsule container with up chevron `^`, **inner rounded outline box enclosing `05`**, and down chevron `v`.
    - **Colon Separator**: Double dots `:`.
    - **Minute Stepper**: Outer rounded capsule container with up chevron `^`, **inner rounded outline box enclosing `59`**, and down chevron `v`.
    - **Vertical Divider**: Thin line `|`.
    - **Period Toggle Button**: `PM ⌄` / `AM ⌄` dropdown button that toggles period cleanly.
- **Footer Bar**:
  - Left: Mini clock icon + live formatted time string `Time: 05:59 PM` (`#timePickerFooterTime`).
  - Separator: `|`.
  - Right: `Current` button (`border border-neutral-700 hover:border-neutral-500 rounded-full px-4 py-1 text-xs text-white`) that sets time immediately to current live system time.
- **State Reactivity & Persistence**:
  - Any time adjustment live-updates `#noteTime` in canvas (formatted strictly as `hh:mm a`, e.g. `05:59 pm`), updates `NOTES_DATA[currentActiveNoteKey].time`, sets cloud sync to unsaved (`setSyncStatus(false)`), and synchronizes the analog hands.
  - Pressing `Escape` or clicking backdrop or `[✕]` closes the modal.
  - Pressing `Escape` or clicking backdrop or `[✕]` closes the modal.

---

## 4. Scrollbar & Notion-Style Document Outline (TOC)

### 4.1 Inverted Dark Theme Scrollbar
- Enforced `color-scheme: dark;` on `html`, `body.theme-dark`, and `body.theme-grey`.
- Prevents light-mode default browser scrollbar rendering on Windows Chrome/Edge.
- Sleek custom scrollbar thumb (`--scrollbar-thumb: #2b2b2b;`) on transparent track.

### 4.2 Notion-Style Document Outline (TOC)
- **Minimal Indicator**: Stacked uniform horizontal capsule ticks (`14px` x `3px`, `border-radius: 9999px`) on the right edge of the editor.
- **Color Inversion**: Inactive ticks are low-contrast dark grey (`rgba(255, 255, 255, 0.22)`); the active section tick is highlighted in bright soft blue (`#5b9cf6`) with a subtle glow.
- **Mutual Exclusivity**: Hovering over the indicator smoothly fades out the tick ladder and reveals the floating outline card; leaving both restores the ticks.
- **Floating Outline Card**: Clean Notion typography and hierarchy indentation without noisy badges. Clicking any heading smoothly scrolls the editor to that section.

---

## 5. Verification Status

| Feature | Requirement | Status |
| :--- | :--- | :--- |
| **Inverted Scrollbar & Ticks** | Dark color-scheme, dark thumb, muted inactive ticks with blue active tick | Verified |
| **Fixed Top Two Bars** | `#canvasTopTwoBars` fixed at top during scrolling in fullscreen | Verified |
| **Reverted Home View Tabs** | `File  Home  Insert  Draw  View  Help` with purple underline indicator | Verified |
| **Reverted Profile Avatar** | Google Workspace circular avatar **`A`** with gradient | Verified |
| **Sidebar Action Menu** | Only `(File, Edit, Tools)` placed above `My Notebook` in left sidebar | Verified |
| **Top Bar Sizing** | Compact 48px (`h-12`) matching Google's design philosophy | Verified |
| **Get Pro Badge** | Light pastel blue `Get Pro` pill badge with sparkle icon beside CloudBook logo | Verified |
| **Two-State Cloud Sync** | Exactly 2 actions: green tick for synced, no tick for unsaved (no yellow/spin) | Verified |
| **3-Tier Color Mode UI** | Moon (Dark), Sun (Light), Sun-Cloud (Grey) matching user references & tokens | Verified |
| **Note Date/Time Row** | `[📅 01 November 2026, Sunday]  [🕒 05:59 pm]` with icons matching reference | Verified |
| **Static Storage Meter** | Independent & anchored at sidebar bottom (`#storageMeterContainer`) | Verified |
| **Isolated Canvas Scrolling** | Scrolling down moves only `#editorScrollContainer`; header, sidebar, ribbon stationary | Verified |
| **Dynamic Note File Icons** | Empty file icon for blank notes, lined file icon for written notes; live update on edit | Verified |
| **Interactive Calendar Modal** | Clickable note date opens modal; month/year popovers, 42-cell grid, Today button | Verified |
| **Interactive Time Picker Modal** | Clickable clock/time opens modal; analog clock, 12H/24H, steppers, Current button | Verified |
| **Dev Server** | Running live at `http://localhost:3000/` | Verified |
