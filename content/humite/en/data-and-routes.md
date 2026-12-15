---
title: Database Schema, Storage Layout & SPA Routes (Engineering)
description: "Humite v1.0.0 engineering schema & routing reference: 10 Flyway migrations, all 71 PostgreSQL 18 tables, 4 PL/pgSQL functions, managed directory layout, and 43 SPA route guards."
---

This **Engineering Reference** documents the exact PostgreSQL `18` schema across all **10 Flyway migrations**, the managed filesystem layout, and all **43 SPA routes** forwarded by `SpaForwardController.java` and guarded in `apps/web/src/App.tsx`.

## 1. Flyway Migration History (10 Migrations)

Note that `V8` was intentionally skipped during branch consolidation; production sequence runs `V1`–`V7`, `V9`–`V11`:

| Version | Script Filename | Schema Evolution Summary |
| --- | --- | --- |
| `V1` | `V1__initial_schema.sql` | Consolidated baseline schema (core domain tables, Spring Session JDBC, Spring Batch metadata, and triggers) |
| `V2` | `V2__unique_reading_list_titles.sql` | Normalized reading-list title functions and uniqueness triggers |
| `V3` | `V3__lower_default_password_minimum.sql` | Lowers default `password_policy` minimum length to `8` characters |
| `V4` | `V4__cap_new_password_length.sql` | Enforces upper password length bound of `64` characters |
| `V5` | `V5__independent_booklist_and_collection_titles.sql` | Decouples `booklists` and `article_collections` title uniqueness namespaces per owner |
| `V6` | `V6__remove_google_books_metadata_provider.sql` | Removes legacy `GOOGLE_BOOKS` provider rows and cache entries, retaining `OPEN_LIBRARY` and `WIKIDATA` |
| `V7` | `V7__widen_books_language.sql` | Widens `books.language` for composite BCP-47 language tags |
| `V9` | `V9__user_preferred_language.sql` | Adds `preferred_language` column to `app_users` |
| `V10` | `V10__system_updates.sql` | Creates `system_update_state` and `system_upgrade_jobs` tables |
| `V11` | `V11__login_two_factor.sql` | Adds `login_two_factor_enabled` and `login_two_factor_revision` to `security_settings` |

### PL/pgSQL Functions (4)
- `humite_bump_catalog_revision()`: Atomically increments `catalog_state.revision` on catalog mutations.
- `humite_claim_book_content()`: Concurrency-safe SHA-256 content claim helper (`book_content_claims`).
- `reading_list_title_key(text)` & `check_reading_list_title()`: Normalized per-owner title uniqueness enforcement.

## 2. All 71 PostgreSQL Tables by Domain

### Identity, RBAC, Two-Factor & Security Audit (15 Tables)

| Table | Key / Cardinality | Purpose |
| --- | --- | --- |
| `app_users` | `id` (UUID) | User accounts (`username`, password hash, `display_name`, `role`, `enabled`, `must_change_password`, `preferred_language`) |
| `role_permission_policy` | Singleton / Role map | Custom `ADMIN` & `MEMBER` overrides across 62 permission codes + `revision` |
| `security_settings` | Singleton | Open registration, `max_session_minutes`, `login_two_factor_enabled` (`V11`), and `revision` columns |
| `password_policy` | Singleton | Minimum password length (`8–64`) and character-class rules |
| `spring_session` | `primary_id` | Spring Session JDBC active sessions |
| `spring_session_attributes` | `(session_primary_id, attribute_name)` | Serialized security context and login 2FA challenge attributes |
| `session_revocation` | `user_id` | Forced sign-out watermark timestamps |
| `two_factor_credentials` | `user_id` | AES-GCM encrypted TOTP secret (bound to `user_id` AAD), credential version, and 5m rate-limit counter |
| `two_factor_recovery_codes` | `id` | `SHA-256(userId:code)` hashes for 10 one-time 32-char hex backup codes per user |
| `recovery_mailboxes` | `user_id` | Verified password-recovery email addresses |
| `recovery_tokens` | `id` | Email verification / reset tokens and attempt counters |
| `mail_settings` | Singleton | Encrypted SMTP host, port, TLS/STARTTLS mode, sender, and public URL |
| `site_settings` | Singleton | Site branding, default language, 3D toggle, `robots.txt` indexing toggle, ICP/police filings, footer |
| `audit_events` | `id` | Login outcomes and administrative security audit trail |
| `vault_policy` | Singleton | Global Encrypted Vault enable switch and `revision` |

### Catalog, Controlled Terms, Booklists & Public Shelf (17 Tables)

| Table | Key / Cardinality | Purpose |
| --- | --- | --- |
| `books` | `id` (UUID) | Core book metadata (`title`, `subtitle`, `description`, `isbn`, `publisher`, `published_date`, `language`) |
| `authors` / `book_authors` | `id` / composite | Author records and ordered book-author links (2 tables) |
| `series` | `id` | Book series entities |
| `categories` / `book_categories` | `id` / composite | Thema 1.6 subject hierarchy and book assignments (max 4 per book) (2 tables) |
| `tags` / `book_tags` | `id` / composite | Freeform tags and book associations (2 tables) |
| `language_terms` | `code` | Controlled language vocabulary |
| `book_cover_assets` | `book_id` | Extracted and cropped WebP cover metadata |
| `catalog_state` | Singleton | Global monotonic catalog `revision` |
| `catalog_duplicate_candidates` | `id` | Potential duplicate book pairs |
| `book_content_claims` | `sha256` | Atomic binary SHA-256 deduplication claims |
| `display_catalog` / `display_catalog_entries` | Singleton / `book_id` | Public shelf state and ordered public books (2 tables) |
| `booklists` / `booklist_entries` | `id` / composite | Curated booklists (`PRIVATE` / `MEMBERS` / `PUBLIC`) and ordered entries (2 tables) |

### Library Roots, Upload Staging, File Transactions & Recycle Bin (11 Tables)

| Table | Key / Cardinality | Purpose |
| --- | --- | --- |
| `library_roots` | `id` | Mounted library paths, read/write health, free space, and scan timestamps |
| `content_storage_scans` | `id` | Articles & Vault storage inspection records |
| `book_files` | `id` | Physical `.epub`/`.pdf` path, byte size, and SHA-256 fingerprint |
| `book_uploads` | `id` | Streaming upload staging state machine and parsed draft metadata |
| `metadata_provider_settings` | `provider` | `OPEN_LIBRARY` and `WIKIDATA` provider toggles |
| `metadata_lookup_cache` | query hash | Cached upstream metadata responses |
| `file_leases` | `resource_key` | Shared reader / exclusive worker file leases |
| `file_operation_previews` | `id` | 5-minute preview tokens with source SHA-256 snapshots |
| `file_operations` | `id` | Controlled file jobs (`RENAME`, `MOVE`, `TRASH`, `RESTORE`, `WRITE_METADATA`, `PURGE`) |
| `file_versions` | `id` | Rollback file version history prior to metadata writeback |
| `recycle_bin_entries` | `id` | `.humite-trash` entries with original paths and 30-day purge timestamps |

### Reading, Annotations, Essays, Clipped Articles & Knowledge Graph (14 Tables)

| Table | Key / Cardinality | Purpose |
| --- | --- | --- |
| `reading_positions` | `(user_id, book_id)` | Account-isolated EPUB CFI / PDF page anchors, percentages, and bookmarks |
| `reading_time_daily` | `(user_id, book_id, read_date)` | Account-isolated daily reading seconds |
| `reader_fonts` | `id` | Bundled and uploaded `WOFF2`/`WOFF`/`TTF`/`OTF` reader fonts |
| `annotations` | `id` | Account-isolated 5-color highlights, underlines, bold spans, and margin notes |
| `book_reviews` | `id` | Long-form book essays (`PRIVATE` or `LIBRARY`) |
| `articles` | `id` | Clipped or manual web articles, sanitized content, and member-sharing flag |
| `article_assets` / `article_asset_links` | `id` / composite | Localized offline images/rasterized SVGs and reference links (2 tables) |
| `article_reading` | `(user_id, article_id)` | Personal article reading progress and private article highlights/notes |
| `article_posts` | `id` | Long-form essays linked to articles |
| `article_collections` / `article_collection_articles` | `id` / composite | Article collections (`PRIVATE` / `MEMBERS`) and ordered items (2 tables) |
| `knowledge_terms` / `book_knowledge` / `book_knowledge_terms` | `id` / `book_id` / composite | Cross-book concept nodes, extraction runs, and verbatim source citations (3 tables) |

### Encrypted Vault, AI Providers, System Updates & Spring Batch (14 Tables)

| Table | Key / Cardinality | Purpose |
| --- | --- | --- |
| `personal_vault` | `user_id` | Wrapped per-user vault key envelope, salt, and KDF parameters |
| `vault_objects` / `vault_chunks` | `id` / `(object_id, chunk_index)` | Encrypted book metadata and `1 MiB` `AES-256-GCM` chunk index (2 tables) |
| `ai_settings` / `ai_provider_settings` | Singleton / `provider` | Global AI switches and 8 provider credentials/models (2 tables) |
| `system_update_state` / `system_upgrade_jobs` | Singleton / `id` | Release channel (`STABLE`/`PRERELEASE`), check cadence, and upgrade job state machine (`V10`) (2 tables) |
| `batch_job_*` & `batch_step_*` | Spring Batch PKs | `batch_job_instance`, `batch_job_execution`, `batch_job_execution_params`, `batch_job_execution_context`, `batch_step_execution`, `batch_step_execution_context` (6 tables) |

## 3. Managed Filesystem Layout

`app` and `worker` share the mounted book library root, the `humite-data` volume, and an in-memory `tmpfs` scratchpad (root scans skip `.humite-*` and remain read-compatible with legacy `.silvae-*` folders):

```text
/library/main/                        # Host ebook mount (HUMITE_LIBRARY_MAIN)
├── <folders>/<book>.epub|.pdf        # Managed catalog files
├── .humite-staging/                  # Uncommitted upload drafts (24h retention)
├── .humite-assets/                   # Extracted & cropped WebP cover assets
├── .humite-cache/                    # Parsed TOC and excerpt cache
├── .humite-versions/                 # Pre-writeback rollback snapshots (30d retention)
└── .humite-trash/                    # 30-day controlled Recycle Bin

/var/lib/humite/                      # Persistent state volume (humite-data)
├── fonts/                            # Uploaded custom reader fonts (HUMITE_FONT_STORAGE_PATH)
├── content/                          # Symlink-free private storage (HUMITE_CONTENT_STORAGE_PATH)
│   ├── articles/<userId>/            # Localized offline article images & rasterized SVGs
│   └── vault/<userId>/               # User-isolated 1 MiB AES-256-GCM Vault chunks
└── keys/                             # Auto-generated 256-bit master keys (chmod 600)
    ├── ai-settings-encryption-key
    └── two-factor-encryption-key

/tmp/humite/                          # 512 MiB tmpfs (mode 1777) for streaming verification & atomic writeback
```

## 4. Frontend SPA Route Matrix (43 Forwarded Routes)

| Route Pattern | Shell / Guard | Allowed Roles | Purpose |
| --- | --- | --- | --- |
| `/` | Root redirect | All | Redirects to `/library` (or `/setup` via `SetupGate` when uninitialized) |
| `/setup` | `SetupGate` | Uninitialized only | Bootstraps the single `OWNER` account |
| `/login`, `/register`, `/forgot-password` (`/recover`) | Public Auth | All | Password + Login 2FA sign-in, optional registration, email/2FA password reset |
| `/change-password` | `RequireAuth(passwordChangeOnly)` | Pending password reset | Mandatory temporary-password replacement screen |
| `/library` (`/library/all`, `/display-books`, `/settings/display-books`, `/categories`, `/categories/:categoryId`) | `PublicShell` | Guest (public items) / Signed-in | Main catalog shelf, Thema filters, and legacy category redirects |
| `/library/books/:bookId`, `/reader/:bookId` | `PublicShell` | Guest (public books) / Signed-in | Book detail and dual-engine EPUB/PDF reader |
| `/discover` (`/booklists`), `/booklists/:booklistId` | `PublicShell` | By visibility | Discover hub and curated booklist detail |
| `/virtual-library` | `PublicShell` | When `virtualLibraryEnabled` | Embedded Three.js 3D Ming Library (`观文藏阁`) |
| `/search` | `PublicShell` | Guest (public) / Signed-in (8 sections) | Parallel global search |
| `/library/overview` | `ProtectedShell` | Signed-in | Personal reading streak and collection overview |
| `/library/uploads/:uploadId`, `/library/books/:bookId/edit` | `ProtectedShell` (`OWNER`,`ADMIN`) | `OWNER` / `ADMIN` | Upload review & metadata/AI enrichment workbench |
| `/knowledge-graph` | `ProtectedShell` | Signed-in (generate: `OWNER`/`ADMIN`) | Cross-book concept graph |
| `/articles`, `/articles/:articleId`, `/article-collections` (`/:collectionId`) | `ProtectedShell` | Signed-in (isolated) | Web clipping, article reader, and collections |
| `/annotations`, `/annotations/books`, `/annotations/articles`, `/annotations/posts/:kind/:postId` (`/annotations/all`) | `ProtectedShell` | Signed-in (strictly personal notes) | Notes hub, exports, and reading essays |
| `/vault` | `ProtectedShell` + 2FA | `vault.use` + unlocked 2FA | End-to-end chunk-encrypted Personal Vault |
| `/profile` | `ProtectedShell` | Signed-in | Display name, password, recovery email, and personal 2FA binding |
| `/settings` (plus `/recycle-bin` and `/admin/*` redirects) | `ProtectedShell` | `OWNER` / `ADMIN` | 6-group, 15-panel administration console |
