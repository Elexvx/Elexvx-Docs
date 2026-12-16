---
title: Uploading, Metadata Enrichment & Shelf Curation
description: Learn how Humite ingests 10 ebook and comic formats, deduplicates via SHA-256 prechecks, enriches metadata via Open Library/Wikidata & AI, crops covers in a 2:3 crop frame, and protects files with a Recycle Bin.
---

As your collection scales from a dozen ebooks to thousands of volumes, Humite keeps ingestion fast, consistent, and reversible. This guide covers all 10 supported formats, batch uploads, automated metadata enrichment, shelf filtering, and controlled file safety.

## 1. Ten Supported Ebook & Comic Formats

Humite natively inspects, catalogs, and renders **10 formats** out of the box:

| Category | Formats | Ingestion & Online Reading Behavior |
| --- | --- | --- |
| **Reflowable Ebooks** | `EPUB`, `FB2`, `TXT` | Parses embedded OPF/XML metadata, TOC hierarchy, word counts, and covers; `EPUB` runs in the paginated/scrolled CFI reader, while `FB2` and `TXT` auto-detect character encodings and chapter breaks. |
| **Fixed-Layout Documents** | `PDF`, `DJVU` | Renders crisp first-page covers and document outlines; `PDF` supports high-DPI single/two-page spreads and text selection, while `DJVU` supports structured online reading and original file downloads. |
| **Kindle Family Formats** | `MOBI`, `AZW`, `AZW3`, `KFX` | Detects encryption/DRM flags upfront (flagging DRM-locked files clearly) and extracts clean structured chapters from DRM-free books for direct browser reading. |
| **Comic Archives** | `CBZ` | Orders archived comic pages automatically, extracts the cover frame, and enables smooth browser viewing. |

## 2. Batch Upload, Local SHA-256 Precheck & Draft Staging

### Step 1: Drag & Drop with Zero-Waste Deduplication

Open **Library → All Books** and click **Upload Books** to drop single or multiple files at once (defaults: **20 files per batch**, **2048 MB max file size**; Site Owners can raise limits up to **500 files / 100 GB** in **Settings → Advanced Settings**):

![Upload Books Dialog Showing Available Library Disk Space](/humite-assets/screenshots/humite-upload-dialog.png)

- **Client-Side SHA-256 Precheck**: Before streaming file bytes, a background Web Worker computes each file's `SHA-256` fingerprint and calls `/api/v1/book-uploads/precheck` to skip exact duplicates immediately.
- **Draft Holding Area**: Uploaded files that have not yet been committed remain safely in the **Pending Metadata Review** draft shelf (retained for **24 hours** by default, configurable up to 720 hours) until you confirm import.

### Step 2: Review Metadata, Match Catalogs & Crop Covers

Click **Edit Details** on any uploaded draft to open the metadata review workspace:

![Draft Metadata Review Workspace with ISBN, Language & AI Enrichment](/humite-assets/screenshots/humite-upload-review.png)

From this single screen, you can turn messy filenames into archival-grade catalog records:
- **Multi-Scheme Identifiers**: Click **+ Add Identifier** to store `ISBN`, `CIP`, `ASIN`, `DOI`, and custom catalog numbers side by side.
- **Open Library & Wikidata Matching**: Search authoritative public bibliographic sources by title, author, or ISBN to populate subtitles, translators, publishers, dates, synopses, and high-resolution covers.
- **AI Subject & Keyword Suggestions**: With an AI provider configured, click **AI** beside language, subject classification, or tags to sample real book passages and assign **Thema 1.6 hierarchical subject codes** automatically.
- **Uniform Cover Cropping**: Click **Replace Cover** to upload custom artwork and frame it inside an interactive **2:3 crop frame** so every spine and cover card aligns cleanly across your shelves.

## 3. Multi-Dimensional Shelf Filtering & Post-Import Editing

### Filtering by Format, Reading State & Thema Discipline

On **All Books**, combine format dropdowns, sort modes, and personal reading status filters, or click **Advanced Filters** to filter across the full Thema subject hierarchy:

![Library Advanced Filters Panel Filtering by Thema Subject Classification](/humite-assets/screenshots/humite-library-filter.png)

### Book Details, Personal Read/Archive States & Public Display

Click any book card to open its **Book Details** page:

![Book Detail View Showing Star Rating, Thema Subject Trail & File Metadata](/humite-assets/screenshots/humite-book-detail.png)

- **Per-User Read & Archived Flags**: Marking a book **Read** or **Archived** updates your personal `user_book_states` record without altering anyone else's shelf view in your household.
- **Star Ratings & Rich Identifiers**: Review format badges, file size, character/word count, ingestion date, publisher, and structured identifiers at a glance.
- **Public Display Toggle**: Authorized curators can add selected titles to the public showcase shelf for unauthenticated visitors.

### Editing Committed Books & Writing Metadata Back to Files

Click **Edit Details** on any shelved book (`/library/books/:bookId/edit`) to refine bibliographic fields, re-read embedded book metadata, or restore the original embedded cover:

![Editing a Committed Book: Cover Controls, Publisher, Publication Date & Identifiers](/humite-assets/screenshots/humite-book-edit.png)

Administrators can also run **controlled physical file operations**—renaming underlying disk filenames or writing updated metadata back into `EPUB`/`PDF` files under lease-locked snapshot protection, while automatically preserving rollback copies in `.humite-versions`.

## 4. Two-Stage Recycle Bin Protection

Deleting a book never immediately erases bytes from your NAS. Instead, Humite moves the file into `.humite-trash` inside the owning library root (retained for **30 days** by default, configurable from `1–3650` days):
- Administrators can restore trashed books in one click from **Settings → Catalog & Files → Recycle Bin**.
- Only the **Site Owner (`OWNER`)** can trigger permanent physical purge.

Next, step inside Humite's reading workspace: [Multi-Format Reader, Five-Color Highlights & Reading Essays](reader-and-notes.md).
