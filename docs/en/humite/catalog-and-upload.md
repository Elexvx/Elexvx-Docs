---
title: Catalog, Streaming Upload & Smart Enrichment
description: Filter and curate books with Thema 1.6 taxonomy, batch-stream up to 20 EPUB/PDF files, enrich metadata via public catalogs & AI, and write metadata back to files.
---

# Catalog, Streaming Upload & Smart Enrichment

Humite treats cataloging as a rigorous, non-destructive workflow: every uploaded or scanned file is deduplicated by full-content **SHA-256**, enriched with candidate records from open bibliographic sources and AI models, reviewed by a curator, and optionally written back into the underlying EPUB/PDF with automatic version backup.

![Streaming Book Upload, Deduplication & Smart Enrichment Sequence](/humite-assets/diagrams/upload-sequence.svg)

## Multi-Facet Catalog & Public Display (`/library`)

### 1. Search, Advanced Filtering & Sorting

On `/library`, signed-in members can combine instant keyword search with the **Advanced Filter** drawer (`?advanced=1`):

- **Bibliographic Facets**: Author (`authors`), Category (`categories`), **Thema 1.6** international subject hierarchy, Tag (`tags`), Series (`series`), and ISO Language (`language_terms`).
- **File & Personal Status Facets**: File format (`EPUB` / `PDF`), personal reading progress (`Unread`, `In Progress`, `Finished`), and public showcase status (`OWNER` / `ADMIN`).
- **Sorting**: Recently added, recently read, publication date, title, or rating, backed by cursor/paged catalog queries and `catalog_state` revision tracking.

### 2. Curated Public Showcase (`display_catalog`)

When anonymous public browsing is enabled in `/settings#services/personalization`, signed-out visitors opening `/library` only see titles explicitly added to `display_catalog_entries` by an `OWNER` or `ADMIN`. Private household acquisitions remain invisible until explicitly published.

### 3. Reading Overview (`/library/overview`)

Accessible to signed-in members (`library.overview`), **Reading Overview** summarizes:

- Total cataloged books, EPUB vs. PDF distribution, and subject coverage.
- Your active "Continue Reading" shelf synchronized with `reading_positions`.
- Daily focused reading duration charts aggregated from `reading_time_daily`.

## Streaming Batch Upload Workbench (`/library/uploads/:uploadId`)

Users with `library.upload` (`OWNER` and `ADMIN` by default) can upload books directly through the browser without hitting memory spikes:

1. **Batch Precheck (`POST /api/v1/book-uploads/precheck`)**
   - Drop up to **20 files per batch** (`HUMITE_UPLOAD_MAX_BATCH_FILES=20`), with each `.epub` or `.pdf` supporting up to **2 GiB** (`HUMITE_UPLOAD_MAX_FILE_SIZE=2147483648`).
2. **Session Creation & Streaming Binary Transfer (`PUT /api/v1/book-uploads/{id}/content`)**
   - `apps/web/src/api/binary-upload.ts` streams raw bytes into `.humite-staging` with real-time progress, CSRF credentials, strict response schema verification, and trace-preserving error handling.
   - As bytes stream to disk, the server computes the exact **SHA-256** digest and inspects file magic headers.
3. **Automatic Embedded Parsing & Duplicate Detection**
   - Humite extracts embedded OPF/DC metadata (EPUB) or XMP/Info dictionaries (PDF) plus embedded cover art.
   - Exact byte duplicates are caught against `book_content_claims`, while near-matches (similar title/author/ISBN) are flagged via `catalog_duplicate_candidates` before commit.
4. **Online Bibliographic & AI Enrichment**
   - **Public Providers**: Query **Open Library**, **Google Books**, and **Wikidata** (`POST /{id}/metadata-candidates`) and compare candidate fields side by side before applying selected fields.
   - **AI Smart Match & Thema 1.6 Classification**: When enabled in `/settings#services/ai`, invoke `POST /{id}/ai-match` or `POST /api/v1/ai/book-classification` to normalize noisy filenames, infer canonical authors/series, and suggest Thema 1.6 subject codes grounded in sampled front-matter text.
   - **Cover Selection**: Keep the extracted cover, pick an online candidate cover, or upload a custom high-resolution cover image (up to `20 MiB`).
5. **Atomic Commit (`POST /api/v1/book-uploads/{id}/commit`)**
   - Calling commit invokes PostgreSQL function `humite_claim_book_content`, moves the staged file into `/library/main`, creates `books` and `book_files`, and bumps `catalog_state`. Uncommitted uploads automatically expire after `24h` (`HUMITE_UPLOAD_RETENTION`).

## Deep Editing, Controlled Rename & Metadata Writeback

From `/library/books/:bookId/edit` (`OWNER` / `ADMIN`):

- **Optimistic Catalog Updates**: Edit titles, multi-author order, ISBN, publisher, synopsis, series volume, Thema categories, and tags with `revision` conflict protection (`409 REVISION_CONFLICT` if another curator edited simultaneously).
- **Controlled File Rename & Metadata Writeback**:
  - Need the physical `.epub` or `.pdf` on your NAS to carry the cleaned title, authors, and cover? Trigger **Rename File** or **Write Metadata to File**.
  - Both actions run through the two-phase file operation engine (`POST /api/v1/file-operations/preview` → `POST /api/v1/file-operations` with `Idempotency-Key`): the Worker acquires a 30-second `file_leases` lock, backs up the untouched original file into `.humite-versions/` (`file_versions`), writes the updated file atomically, recomputes the new SHA-256 claim, and allows rolling back to any saved historical version later.
