# CloudBook

CloudBook is a lightweight, cross-device web note-taking platform designed for students and developers, providing lossless image retention, file-system style folder hierarchy, and outline-based in-note navigation.

## Language

### Core Workspace & Hierarchy

**Workspace**:
The isolated personal storage and note environment belonging to a single user.
_Avoid_: Account space, project, notebook

**Folder**:
A named container within a workspace that can hold notes or nested folders in a hierarchical tree.
_Avoid_: Directory, category, tag group

**Note**:
A single rich-text document with formatting, headings, and embedded assets, belonging directly to a workspace or folder.
_Avoid_: Page, file, document

### Content & Navigation

**Document Outline**:
The ordered list of headings extracted from a note's content and displayed in a dedicated navigation panel for in-page jumping.
_Avoid_: Table of contents, heading list, right navigation bar

**Section**:
A continuous block of note content grouped under a specific heading level.
_Avoid_: Chapter, paragraph block

**Asset**:
An uploaded media file (such as a lossless image or attachment) associated with a note, preserved in its original byte resolution and format.
_Avoid_: Attachment, media file, upload

### Storage & Sync

**Cloud Sync**:
The process of synchronising workspace structure, notes, and assets between the client browser and cloud storage.
_Avoid_: Backup, cloud save
