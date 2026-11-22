---
title: Dual-Engine Reader & Reading Notes
description: Read EPUB and PDF books seamlessly with custom fonts, HTTP Range streaming, offline progress replay, multi-color highlights, book reviews, and long-form essays.
---

# Dual-Engine Reader & Reading Notes

Humite pairs a reflowable **EPUB engine** and a high-precision **PDF engine** inside a unified reading workspace (`/reader/:bookId`), backed by fault-tolerant progress synchronization and a strictly private **Reading Notes (读书录)** hub (`/annotations`).

![Dual-Engine Reader Swimlane: Loading, Progress Sync & Highlight Persistence](/humite-assets/diagrams/reader-swimlane.svg)

## Reflowable EPUB Reader

- **Precise CFI Anchoring**: Positions and text selections use standard EPUB Canonical Fragment Identifiers (`epubcfi(...)`), keeping your reading spot and highlights accurate even when resizing the window or changing font size.
- **Typography & Custom Fonts**: Adjust font size, line height, paragraph spacing, page width, and paginated vs. scrolled flow. Switch between bundled editorial fonts and custom `.woff2` / `.ttf` / `.otf` typefaces uploaded by administrators in `/settings#services/reader-fonts`.
- **Table of Contents & In-Book Search**: Jump across nested TOC chapters, search full chapter text, and sync instantly with the global **Paper / Light / Dark** theme.

## HTTP `Range`-Streamed PDF Reader

- **Instant Opening on Large Volumes**: Multi-hundred-megabyte scanned monographs and art books stream on demand via HTTP `206 Partial Content` (`Range` requests) without waiting for full-file downloads.
- **Flexible Page Layouts**: Toggle single-page, dual-page spread, fit-to-width, fit-to-page, and smooth zoom levels with thumbnail/outline navigation.
- **Cross-Page & Multi-Column Selection**: Select passages spanning two columns or across a page boundary to create a single cohesive highlight anchored by page coordinates and normalized quote text.
  > **Note on Legacy Scanned CID PDFs**: Visual rendering works across virtually all PDFs, whereas text copying and quote extraction require the PDF to embed a valid Unicode `ToUnicode CMap` (see [Troubleshooting](troubleshooting.md)).

## Fault-Tolerant Progress & Reading Time Tracking

1. **Per-User Position & Revision (`reading_positions`)**: Every reader's position (`0.0` to `1.0` progress ratio + engine locator + `revision`) is stored independently per `(user_id, book_id)`.
2. **Offline Queue & Validated Replay (`session-save.ts`)**: If your Wi-Fi drops mid-chapter or you close the lid, pending progress updates are queued locally per user, validated on startup (discarding any corrupted storage entries without blocking valid neighbors), and replayed serially once connectivity returns.
3. **Daily Reading Duration (`reading_time_daily`)**: Active foreground reading heartbeats accumulate daily per-book reading time, powering `/library/overview` without inflating idle background tabs.

## Highlights, Draft Guard & Reading Notes Hub (`/annotations`)

### In-Reader Highlighting & Crash-Safe Note Drafts

- Select any passage in an EPUB or PDF to apply **multi-color highlights** or attach a marginal note (`reader.annotate`).
- While typing a note in the selection popover, `reader-note-draft.ts` continuously checkpoints your draft locally and validates structure on restore—so an accidental refresh never loses your thought, and malformed legacy storage data never crashes the reader.

### Centralized Reading Notes (`/annotations`)

Everything you write while reading converges in `/annotations`, organized into three views:

| View | Route | Contents |
| --- | --- | --- |
| **All Notes** | `/annotations` | Unified timeline across book highlights, article highlights, reviews, and standalone essays |
| **Book Notes (读书札记)** | `/annotations/books` | Grouped by book with color/keyword filters and one-click jump back to the exact EPUB CFI or PDF page |
| **Article Notes (阅文札记)** | `/annotations/articles` | Highlights and marginalia captured inside **Articles (文钞馆)** |
| **Reviews & Essays** | `/annotations/posts/:kind/:postId` | Starred book reviews (`book_reviews`) and standalone long-form reading essays (`article_posts`) |

- **Strict Personal Privacy**: Annotations and private reading posts are scoped strictly to your `user_id` at the service layer; neither other household members nor the `OWNER` can view or modify your private marginalia.
- **Portable Export**: Export any book's highlights and notes cleanly as structured Markdown for archival in Obsidian, Notion, or academic reference managers.
