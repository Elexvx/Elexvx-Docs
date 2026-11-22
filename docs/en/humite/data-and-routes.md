---
title: Database Schema, Storage Layout & SPA Routes
description: Complete reference for all 69 PostgreSQL tables and 2 PL/pgSQL functions in V1__initial_schema.sql, physical disk layouts, and SPA route guards.
---

# Database Schema, Storage Layout & SPA Routes

This reference maps every persistence table in `apps/server/src/main/resources/db/migration/V1__initial_schema.sql`, physical disk directories, and frontend routes in `apps/web/src/App.tsx`.

![Humite Core Domain Entity-Relationship Diagram](/humite-assets/diagrams/domain-model.svg)

## 1. PostgreSQL 18 Schema Dictionary (69 Tables + 2 Functions)

Consolidated baseline `V1__initial_schema.sql` (1,554 lines) defines **2 PL/pgSQL functions** (`humite_bump_catalog_revision()` and `humite_claim_book_content(...)`) and **69 tables** across seven domains (`13 + 22 + 6 + 7 + 6 + 4 + 11 = 69`).

### Domain 1: Accounts, Sessions, RBAC & Audit (13 Tables)

| Table | Purpose |
| --- | --- |
| `app_users` | User accounts (`username`, display name, password hash, `OWNER/ADMIN/MEMBER`, enabled flag, must-change-password flag) |
| `role_permission_policy` | Customizable 60-permission RBAC assignments per role with optimistic `revision` |
| `security_settings` | Instance-wide registration and session security switches |
| `password_policy` | Password minimum length and character-class complexity rules |
| `site_settings` | Site title (default `Humite`), welcome copy, public showcase toggle, and 3D Ming Library toggle |
| `spring_session` | Primary server-side JDBC session records backing `HUMITE_SESSION` |
| `spring_session_attributes` | Session attributes including security context and 5-minute TOTP Vault verification timestamps |
| `session_revocation` | Per-session and per-user revocation markers enforced on every request |
| `recovery_mailboxes` | Verified user password-recovery email addresses |
| `recovery_tokens` | Hashed single-use password reset tokens and expiration timestamps |
| `two_factor_credentials` | Encrypted user TOTP seeds sealed with `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` |
| `two_factor_recovery_codes` | Hashed 10 single-use emergency TOTP recovery codes per enrolled user |
| `audit_events` | Redacted security and administrative audit log |

### Domain 2: Catalog, Upload Workbench & Public Showcase (22 Tables)

| Table | Purpose |
| --- | --- |
| `library_roots` | Registered physical library mount roots, online status, and disk capacity metrics |
| `content_storage_scans` | Execution history and summary counts for incremental/full Worker library scans |
| `books` | Primary bibliographic records (title, subtitle, synopsis, ISBN, publisher, date, pages, language, rating, `revision`) |
| `book_files` | Physical EPUB/PDF file metadata, relative paths, byte size, and SHA-256 fingerprint |
| `book_content_claims` | Atomic unique SHA-256 content lock preventing duplicate book ingestion |
| `book_cover_assets` | Extracted or uploaded book cover image metadata and storage paths |
| `book_uploads` | Streaming upload workbench sessions, staged paths, parsed metadata, and state transitions |
| `authors`, `book_authors` | Normalized author directory and ordered M:N book-author links |
| `categories`, `book_categories` | Hierarchical categories & Thema 1.6 subjects and M:N book links |
| `tags`, `book_tags` | User/curator tags and M:N book links |
| `series` | Book series dictionary linked with volume numbers on `books` |
| `language_terms` | Standardized ISO language vocabulary |
| `catalog_state` | Monotonic catalog revision counter bumped by `humite_bump_catalog_revision()` |
| `catalog_duplicate_candidates` | Near-duplicate title/author/ISBN candidates flagged for curator review |
| `display_catalog`, `display_catalog_entries` | Anonymous public showcase configuration and curated book allowlist |
| `booklists`, `booklist_entries` | Public/private thematic reading lists and ordered annotated book entries |
| `metadata_lookup_cache` | Cached responses from Open Library, Google Books, and Wikidata |

### Domain 3: Reading Progress, Marginalia & Fonts (6 Tables)

| Table | Purpose |
| --- | --- |
| `reading_positions` | Per-user `(user_id, book_id)` EPUB CFI or PDF page/offset locator, `0..1` progress, and `revision` |
| `reading_time_daily` | Per-user, per-book daily focused reading duration aggregates |
| `annotations` | Strictly private per-user book & article highlights, colors, locators, and notes |
| `book_reviews` | Per-user star ratings and structured book reviews |
| `article_posts` | Standalone reading essays and cross-book reflections |
| `reader_fonts` | Custom uploaded WOFF2/TTF/OTF reader font metadata and enablement flags |

### Domain 4: Knowledge Graph, AI & External Providers (7 Tables)

| Table | Purpose |
| --- | --- |
| `knowledge_terms` | Normalized cross-book concepts, thinkers, schools, and topics |
| `book_knowledge` | Per-book structured thesis drafts and publication state |
| `book_knowledge_terms` | Book-to-concept edges storing verbatim sampled text `evidence` |
| `ai_settings` | Global AI enablement, auto-match, candidate cap, and timeout settings |
| `ai_provider_settings` | Per-provider URLs, models, and encrypted API keys for all 8 built-in LLM providers |
| `metadata_provider_settings` | Enablement, priority, and credentials for Open Library, Google Books, and Wikidata |
| `mail_settings` | SMTP host, port, TLS mode, sender identity, and encrypted credentials |

### Domain 5: Articles & Collections — 文钞馆 (6 Tables)

| Table | Purpose |
| --- | --- |
| `articles` | Captured web articles and Markdown essays with source URL, word count, path, and `revision` |
| `article_assets`, `article_asset_links` | Sanitized offline localized images and reference links |
| `article_reading` | Per-user article reading progress and completion state |
| `article_collections`, `article_collection_articles` | Personal or shared article collections and ordered entries |

### Domain 6: Encrypted Personal Vault — 秘阁 (4 Tables)

| Table | Purpose |
| --- | --- |
| `personal_vault` | Per-user Vault `v3 two-factor` envelope JSON and server-sealed 32-byte `access_key_ciphertext` |
| `vault_policy` | Global Personal Vault policy and capacity limits |
| `vault_objects` | Encrypted Vault book records (client-encrypted metadata, size `<= 100 MiB`, chunk count) |
| `vault_chunks` | `1 MiB` `AES-256-GCM` ciphertext chunk index (`12B` IV, byte size, storage path) |

### Domain 7: Controlled File Operations & Spring Batch (11 Tables)

| Table | Purpose |
| --- | --- |
| `file_operation_previews` | 5-minute read-only preview tokens, expected SHA-256 fingerprints, and conflict snapshots |
| `file_operations` | Idempotent async file task queue (`PENDING/RUNNING/SUCCEEDED/FAILED`, `stage`, `errorCode`) |
| `file_leases` | Renewable 30-second exclusive Worker locks per `book_file_id` |
| `file_versions` | Pre-writeback original file backups stored in `.humite-versions` |
| `recycle_bin_entries` | Trashed book records and original paths stored in `.humite-trash` |
| `batch_job_instance`, `batch_job_execution`, `batch_job_execution_params`, `batch_job_execution_context`, `batch_step_execution`, `batch_step_execution_context` | Standard Spring Batch job/step execution metadata tables |

## 2. Managed Physical Directory Layout

```text
/library/main/                      # Mounted NAS library root (HUMITE_LIBRARY_MAIN)
├── <author-or-topic-subfolders>/   # Authoritative .epub and .pdf files
├── .humite-assets/                 # Extracted & resized cover cache (ignored by scanner)
├── .humite-staging/                # Streaming upload staging area (24h auto-expiry)
├── .humite-trash/                  # Trashed files awaiting restore or Owner purge
├── .humite-versions/               # Immutable pre-writeback file backups
└── .silvae-*/                      # Optional legacy folders preserved for read compatibility

/var/lib/humite/                    # Named volume `humite-data`
├── keys/                           # Auto-generated instance encryption keys (when unset in .env)
├── fonts/                          # Uploaded custom WOFF2 / TTF / OTF reader fonts
└── content/
    ├── articles/                   # Sanitized Markdown & localized offline images
    └── vault/                      # Per-user 1 MiB AES-256-GCM ciphertext chunks
```

## 3. Frontend SPA Route Matrix (`App.tsx`)

`SpaForwardController` forwards **32 GET routes** to the SPA shell:

- **Bootstrap & Auth Gates**: `/setup` (pre-Owner only), `/login`, `/register`, `/forgot-password`, `/recover`, and `/change-password` (`RequireAuth`).
- **`PublicShell` Routes** (filtered to `display_catalog_entries` when anonymous; full catalog when signed in): `/library`, `/library/books/:bookId`, `/reader/:bookId`, `/search`, `/booklists`, `/booklists/:booklistId`, `/virtual-library`, and `/categories` / `/categories/:categoryId` (redirecting to `/library?...&advanced=1`).
- **`ProtectedShell` Routes** (require sign-in + role permissions): `/library/overview`, `/library/uploads/:uploadId` (`OWNER/ADMIN`), `/library/books/:bookId/edit` (`OWNER/ADMIN`), `/knowledge-graph`, `/articles`, `/articles/:articleId`, `/article-collections`, `/article-collections/:collectionId`, `/annotations`, `/annotations/books`, `/annotations/articles`, `/annotations/posts/:kind/:postId`, `/vault` (plus TOTP window), `/profile`, `/settings` (13 hash panels), and `/admin/users` (`OWNER/ADMIN`).
- **Legacy Redirects**: `/`, `/library/all`, `/display-books`, `/settings/display-books` → `/library`; `/recycle-bin`, `/admin/recycle-bin` → `/settings#catalog/recycle-bin`; `/admin/library-roots` → `/settings#catalog/library-roots`; `/admin/file-operations` → `/settings#catalog/operations`; `/admin/reader-fonts` → `/settings#services/reader-fonts`; `/annotations/all` → `/annotations`; `*` → `NotFoundPage`.
