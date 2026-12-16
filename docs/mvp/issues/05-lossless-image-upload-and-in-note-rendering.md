# 05: Lossless Image Upload and In-Note Rendering

**What to build:** Drag-and-drop or clipboard paste of image Assets directly into the editor, uploading the original binary to cloud blob storage without compression, and rendering the Asset inline within the Note.

**Blocked by:** 03: Rich-Text Note Editor and Cloud Auto-Save

**Status:** ready-for-agent

- [ ] User can paste an image from clipboard or drag-and-drop/upload from disk into the Note editor.
- [ ] Uploaded image is stored as an Asset in cloud storage without lossy re-encoding or aggressive downscaling, retaining exact byte fidelity and dimensions.
- [ ] Editor inserts the uploaded Asset inline, showing progress states during upload.
- [ ] Note content persists the Asset link, and images reload accurately across devices and sessions.
- [ ] Size/file-type validations prevent unsupported binary payloads with descriptive user notifications.
