# 03: Rich-Text Note Editor and Cloud Auto-Save

**What to build:** An in-browser rich-text editor for the active Note supporting headings, text formatting, code blocks, and reliable auto-save syncing to cloud storage with status indicators.

**Blocked by:** 02: Folder Hierarchy and Note Tree Management

**Status:** ready-for-agent

- [ ] Active Note renders a rich-text editing surface supporting standard formatting (bold, italic, lists, blockquotes, code snippets).
- [ ] Editor supports hierarchical headings (H1, H2, H3).
- [ ] Edits trigger debounced auto-saving to the cloud database.
- [ ] Save state indicator displays "Saving...", "Saved", or "Sync error".
- [ ] Switching notes or reloading the browser preserves Note content without data corruption or loss.
