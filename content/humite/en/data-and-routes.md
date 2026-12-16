---
title: Database Schema (74 Tables), Storage Layout & Frontend Routes
description: "Authoritative Humite v1.0.0 (015539f) data and routing reference: 14 Flyway migrations (V1–V15), all 74 PostgreSQL application and framework tables, filesystem mount contracts, and all 39 SPA routes in App.tsx."
---

Extracted directly from a live **Humite `v1.0.0` (`015539f`)** PostgreSQL catalog and `apps/web/src/App.tsx`, this reference specifies every relational table, Flyway migration, managed disk directory, and client route guard.

## 1. Flyway Migration History (14 Versions: `V1`–`V15`)

On startup, Flyway applies **14 SQL migrations** under `apps/server/src/main/resources/db/migration/` (`V8` was skipped historically), producing **74 application/framework tables** (`75` total tables in `public` including `flyway_schema_history`):

| # | Version | Script | Key Schema Additions & Invariants |
| --- | --- | --- | --- |
| 1 | `V1` | `V1__initial_schema.sql` | Core users, RBAC, catalog, uploads, lease-locked file ops, annotations, articles, knowledge graph, vault, Spring Session & Batch |
| 2 | `V2` | `V2__unique_reading_list_titles.sql` | Normalized unique title trigger for reading lists |
| 3 | `V3` | `V3__lower_default_password_minimum.sql` | Lowers default password minimum length to 8 characters |
| 4 | `V4` | `V4__cap_new_password_length.sql` | Caps maximum password input length against hashing DoS |
| 5 | `V5` | `V5__independent_booklist_and_collection_titles.sql` | Decouples `booklists` and `article_collections` title uniqueness namespaces |
| 6 | `V6` | `V6__remove_google_books_metadata_provider.sql` | Removes legacy Google Books provider in favor of Open Library & Wikidata |
| 7 | `V7` | `V7__widen_books_language.sql` | Widens `books.language` for full BCP-47 language tags |
| 8 | `V9` | `V9__user_preferred_language.sql` | Adds `app_users.preferred_language` (`zh-CN` / `en`) |
| 9 | `V10` | `V10__system_updates.sql` | Adds `system_update_settings` and `system_update_jobs` for self-updates |
| 10 | `V11` | `V11__login_two_factor.sql` | Adds `security_settings.login_two_factor_enabled` global sign-in 2FA |
| 11 | `V12` | `V12__book_detail_enhancements.sql` | Adds `user_book_states` (per-user Read/Archived), `books.identifiers` JSONB & `books.rating` |
| 12 | `V13` | `V13__user_deletion_foreign_keys.sql` | Refines `ON DELETE CASCADE` / `SET NULL` foreign keys for clean user deletion |
| 13 | `V14` | `V14__multi_format_transfer_indexes_and_advanced_settings.sql` | Expands 10-format check constraints; adds `library_transfer_jobs` & `advanced_settings` |
| 14 | `V15` | `V15__article_excerpt_and_normalized_term_indexes.sql` | Adds `articles.excerpt` and NFKC functional indexes via `humite_normalized_term_name()` |

## 2. Complete 74-Table PostgreSQL Dictionary

| # | Table Name | Domain | Primary Columns (First 6) | Responsibility & Isolation Contract |
| --- | --- | --- | --- | --- |
| 1 | `advanced_settings` | Settings, AI, Updates & Batch | `id`, `settings`, `updated_at` | V14 singleton runtime settings (3D library toggle, upload quotas, retention windows, manifest URL) |
| 2 | `ai_provider_settings` | Core Domain Extension | `provider_id`, `label`, `provider_type`, `enabled`, `base_url`, `api_key_ciphertext` (+3) | Persists `ai_provider_settings` domain state and relational records |
| 3 | `ai_settings` | Settings, AI, Updates & Batch | `id`, `enabled`, `auto_match`, `max_candidates`, `timeout_seconds`, `updated_by` (+1) | Singleton 8-provider AI settings and AES-256-GCM encrypted API credentials |
| 4 | `annotations` | Reading, Notes & Essays | `id`, `user_id`, `book_id`, `annotation_type`, `locator`, `quote` (+5) | Account-isolated 5-color, 3-style book highlights, notes, and bookmarks |
| 5 | `app_users` | Auth & Users | `id`, `username`, `display_name`, `password_hash`, `role`, `status` (+6) | Core user accounts (username, password hash, role, display name, preferred locale, forced password change) |
| 6 | `article_asset_links` | Core Domain Extension | `article_id`, `asset_id` | Persists `article_asset_links` domain state and relational records |
| 7 | `article_assets` | Articles & Collections | `id`, `owner_id`, `mime` | Locally archived inline images and media assets for clipped articles |
| 8 | `article_collection_articles` | Core Domain Extension | `collection_id`, `article_id`, `position` | Persists `article_collection_articles` domain state and relational records |
| 9 | `article_collections` | Articles & Collections | `id`, `owner_id`, `title`, `description`, `visibility`, `revision` (+2) | Themed article collections with visibility controls |
| 10 | `article_posts` | Core Domain Extension | `id`, `article_id`, `user_id`, `author_name`, `title`, `markdown` (+4) | Persists `article_posts` domain state and relational records |
| 11 | `article_reading` | Core Domain Extension | `article_id`, `user_id`, `state`, `revision` | Persists `article_reading` domain state and relational records |
| 12 | `articles` | Articles & Collections | `id`, `owner_id`, `title`, `author`, `source_url`, `published_at` (+11) | Offline clipped web articles (title, source URL, sanitized HTML, V15 excerpt, visibility) |
| 13 | `audit_events` | Core Domain Extension | `id`, `actor_id`, `event_type`, `subject_type`, `subject_id`, `source_path` (+8) | Persists `audit_events` domain state and relational records |
| 14 | `authors` | Catalog & Taxonomy | `id`, `name`, `sort_name` | Normalized author and translator dictionary |
| 15 | `batch_job_execution` | Settings, AI, Updates & Batch | `job_execution_id`, `version`, `job_instance_id`, `create_time`, `start_time`, `end_time` (+4) | Spring Batch job execution lifecycle records |
| 16 | `batch_job_execution_context` | Settings, AI, Updates & Batch | `job_execution_id`, `short_context`, `serialized_context` | Spring Batch job-level execution context |
| 17 | `batch_job_execution_params` | Settings, AI, Updates & Batch | `job_execution_id`, `parameter_name`, `parameter_type`, `parameter_value`, `identifying` | Spring Batch job execution input parameters |
| 18 | `batch_job_instance` | Settings, AI, Updates & Batch | `job_instance_id`, `version`, `job_name`, `job_key` | Spring Batch logical job instance registry |
| 19 | `batch_step_execution` | Settings, AI, Updates & Batch | `step_execution_id`, `version`, `step_name`, `job_execution_id`, `create_time`, `start_time` (+13) | Spring Batch step-level read/write/commit metrics |
| 20 | `batch_step_execution_context` | Settings, AI, Updates & Batch | `step_execution_id`, `short_context`, `serialized_context` | Spring Batch step-level execution context |
| 21 | `book_authors` | Catalog & Taxonomy | `book_id`, `author_id`, `position`, `contributor_role` | Ordered many-to-many join between books and authors/translators |
| 22 | `book_categories` | Catalog & Taxonomy | `book_id`, `category_id`, `created_by`, `created_at` | Many-to-many join between books and custom categories |
| 23 | `book_content_claims` | Core Domain Extension | `fingerprint`, `book_id`, `updated_at` | Persists `book_content_claims` domain state and relational records |
| 24 | `book_cover_assets` | Core Domain Extension | `id`, `book_id`, `library_root_id`, `relative_path`, `fingerprint`, `mime_type` (+7) | Persists `book_cover_assets` domain state and relational records |
| 25 | `book_files` | Storage, Uploads & File Ops | `id`, `book_id`, `library_root_id`, `relative_path`, `normalized_path`, `format` (+13) | Physical ebook file paths, availability status, and root mapping |
| 26 | `book_knowledge` | Discovery & Knowledge Graph | `book_id`, `file_id`, `fingerprint`, `status`, `operation_id`, `started_at` (+5) | Per-book quote-verified knowledge extraction results and status |
| 27 | `book_knowledge_terms` | Discovery & Knowledge Graph | `book_id`, `term_id`, `created_at` | Many-to-many index linking books to normalized knowledge concepts |
| 28 | `book_reviews` | Core Domain Extension | `id`, `book_id`, `user_id`, `author_name`, `title`, `markdown` (+4) | Persists `book_reviews` domain state and relational records |
| 29 | `book_tags` | Catalog & Taxonomy | `book_id`, `tag_id` | Many-to-many join between books and tags |
| 30 | `book_uploads` | Storage, Uploads & File Ops | `id`, `requested_by`, `library_root_id`, `original_filename`, `staging_path`, `format` (+24) | Streaming upload draft sessions and 10-format parsing/enrichment state |
| 31 | `booklist_entries` | Discovery & Knowledge Graph | `booklist_id`, `book_id`, `sort_order`, `created_at`, `updated_at` | Ordered book entries within each booklist |
| 32 | `booklists` | Discovery & Knowledge Graph | `id`, `owner_id`, `kind`, `visibility`, `title`, `description` (+4) | Official and personal curated booklists with 3-tier visibility |
| 33 | `books` | Catalog & Taxonomy | `id`, `title`, `sort_title`, `subtitle`, `primary_author`, `description` (+17) | Core committed books table (title, subtitle, description, publisher, pub date, JSONB identifiers, rating, word count) |
| 34 | `catalog_duplicate_candidates` | Core Domain Extension | `library_root_id`, `normalized_path`, `relative_path`, `quick_fingerprint`, `fingerprint`, `existing_book_id` (+2) | Persists `catalog_duplicate_candidates` domain state and relational records |
| 35 | `catalog_state` | Catalog & Taxonomy | `id`, `revision` | Singleton global catalog revision counter for cache invalidation |
| 36 | `categories` | Catalog & Taxonomy | `id`, `name`, `description`, `sort_order`, `created_by`, `created_at` (+1) | Custom catalog categories and sort order |
| 37 | `content_storage_scans` | Core Domain Extension | `kind`, `path_hash`, `last_scan_at` | Persists `content_storage_scans` domain state and relational records |
| 38 | `display_catalog` | Core Domain Extension | `id`, `revision`, `updated_at` | Persists `display_catalog` domain state and relational records |
| 39 | `display_catalog_entries` | Catalog & Taxonomy | `id`, `catalog_id`, `book_id`, `sort_order`, `created_by`, `created_at` (+1) | Explicit public showcase book allowlist and display ordering |
| 40 | `file_leases` | Storage, Uploads & File Ops | `id`, `book_file_id`, `holder_id`, `lease_type`, `acquired_at`, `expires_at` | Shared reading and exclusive mutation file lease locks |
| 41 | `file_operation_previews` | Storage, Uploads & File Ops | `token`, `requested_by`, `operation_type`, `book_file_id`, `recycle_bin_entry_id`, `file_version_id` (+11) | 5-minute two-phase physical file operation preview tokens |
| 42 | `file_operations` | Storage, Uploads & File Ops | `id`, `idempotency_key`, `requested_by`, `preview_token`, `operation_type`, `status` (+17) | Controlled physical file mutation jobs and status tracking |
| 43 | `file_versions` | Storage, Uploads & File Ops | `id`, `book_file_id`, `library_root_id`, `version_path`, `source_path`, `fingerprint` (+6) | Historical file versions retained in .humite-versions for safe rollback |
| 44 | `knowledge_terms` | Discovery & Knowledge Graph | `id`, `normalized_value`, `value`, `label`, `created_at` | Normalized cross-book knowledge concept dictionary |
| 45 | `language_terms` | Core Domain Extension | `id`, `normalized_value`, `value`, `label`, `created_at` | Persists `language_terms` domain state and relational records |
| 46 | `library_roots` | Storage, Uploads & File Ops | `id`, `name`, `configured_path`, `canonical_path`, `status`, `can_read` (+9) | Registered physical library root mounts and health status |
| 47 | `library_transfer_jobs` | Storage, Uploads & File Ops | `id`, `kind`, `status`, `requested_by`, `library_root_id`, `source_name` (+9) | V14 whole-library ZIP export, archive import, and server directory scan jobs |
| 48 | `mail_settings` | Settings, AI, Updates & Batch | `id`, `enabled`, `host`, `port`, `security`, `username` (+4) | Singleton SMTP mail server configuration and encrypted credentials |
| 49 | `metadata_lookup_cache` | Core Domain Extension | `provider`, `query_hash`, `normalized_response`, `expires_at`, `created_at` | Persists `metadata_lookup_cache` domain state and relational records |
| 50 | `metadata_provider_settings` | Catalog & Taxonomy | `provider_id`, `enabled`, `updated_by`, `updated_at` | External bibliographic provider toggles and priority order |
| 51 | `password_policy` | Auth & Users | `id`, `min_length`, `require_uppercase`, `require_lowercase`, `require_digit`, `require_special` | Singleton password complexity policy (min/max length & character classes) |
| 52 | `personal_vault` | Encrypted Vault | `user_id`, `envelope`, `revision`, `access_key_ciphertext` | Per-user sealed 32-byte master key envelope (access_key_ciphertext) |
| 53 | `reader_fonts` | Reading, Notes & Essays | `id`, `display_name`, `family_name`, `font_kind`, `source`, `status` (+10) | Custom uploaded reader font metadata and availability |
| 54 | `reading_positions` | Reading, Notes & Essays | `user_id`, `book_id`, `locator`, `progress`, `device_id`, `updated_at` | Account-isolated reading locators (CFI/page) and progress percentages |
| 55 | `reading_time_daily` | Reading, Notes & Essays | `user_id`, `book_id`, `reading_date`, `seconds`, `updated_at` | Account-isolated daily reading duration in seconds per book |
| 56 | `recovery_mailboxes` | Core Domain Extension | `user_id`, `email` | Persists `recovery_mailboxes` domain state and relational records |
| 57 | `recovery_tokens` | Core Domain Extension | `token_hash`, `user_id`, `purpose`, `email`, `password_hash`, `expires_at` | Persists `recovery_tokens` domain state and relational records |
| 58 | `recycle_bin_entries` | Storage, Uploads & File Ops | `id`, `book_file_id`, `library_root_id`, `original_path`, `trash_path`, `fingerprint` (+6) | Trashed book snapshots in .humite-trash with retention expiry |
| 59 | `role_permission_policy` | Auth & Users | `id`, `revision`, `grants`, `updated_by`, `updated_at` | Singleton 64-permission RBAC grant matrix (JSONB grants + optimistic lock revision) |
| 60 | `security_settings` | Auth & Users | `id`, `registration_enabled`, `updated_at`, `session_max_minutes`, `login_two_factor_enabled`, `login_two_factor_revision` | Singleton security policy (open registration, max session minutes, login 2FA toggle, revision) |
| 61 | `series` | Catalog & Taxonomy | `id`, `name`, `sort_name` | Book series dictionary |
| 62 | `session_revocation` | Auth & Users | `session_primary_id`, `revoke_at` | Per-user session revocation watermark invalidating older sessions immediately |
| 63 | `site_settings` | Settings, AI, Updates & Batch | `id`, `settings`, `updated_at` | Singleton site branding, default locale, indexing policy, and footer metadata |
| 64 | `spring_session` | Auth & Users | `primary_id`, `session_id`, `creation_time`, `last_access_time`, `max_inactive_interval`, `expiry_time` (+1) | Spring Session JDBC primary session store (HUMITE_SESSION) |
| 65 | `spring_session_attributes` | Auth & Users | `session_primary_id`, `attribute_name`, `attribute_bytes` | Spring Session JDBC serialized session attributes |
| 66 | `system_update_state` | Core Domain Extension | `id`, `auto_check_enabled`, `channel`, `check_interval_hours`, `last_checked_at`, `check_lease_until` (+15) | Persists `system_update_state` domain state and relational records |
| 67 | `system_upgrade_jobs` | Core Domain Extension | `id`, `target_tag`, `target_version`, `from_version`, `channel`, `strategy` (+11) | Persists `system_upgrade_jobs` domain state and relational records |
| 68 | `tags` | Catalog & Taxonomy | `id`, `name` | Normalized user tag dictionary |
| 69 | `two_factor_credentials` | Auth & Users | `user_id`, `secret_ciphertext`, `credential_version`, `pending_ciphertext`, `pending_id`, `pending_expires_at` (+3) | Active encrypted RFC 6238 TOTP secrets per user |
| 70 | `two_factor_recovery_codes` | Auth & Users | `user_id`, `code_hash` | Salted SHA-256 hashes of 10 one-time 32-hex recovery codes |
| 71 | `user_book_states` | Catalog & Taxonomy | `user_id`, `book_id`, `is_read`, `archived`, `updated_at` | V12 per-user personal Read (is_read) and Archived state per book |
| 72 | `vault_chunks` | Encrypted Vault | `user_id`, `object_id`, `chunk_index`, `storage_id`, `digest` | 1 MiB AES-256-GCM ciphertext chunk manifest per vault object |
| 73 | `vault_objects` | Encrypted Vault | `id`, `user_id`, `manifest`, `state`, `revision`, `created_at` (+1) | Encrypted Vault objects storing client-encrypted metadata and reading state |
| 74 | `vault_policy` | Encrypted Vault | `id`, `enabled`, `revision` | Singleton site-wide Encrypted Vault availability policy |

## 3. Managed Filesystem Storage Layout

Large binary files live on structured POSIX volumes rather than PostgreSQL `BYTEA` blobs:

| Container Path | Subpath / File | Purpose & Concurrency Guarantee |
| --- | --- | --- |
| `/library/main` (+ secondary roots) | `<normalized book files>` | Committed 10-format ebook files protected by `file_leases` |
| `/library/main` | `.humite-staging/` | Uploaded draft files awaiting metadata review (default 24h TTL) |
| `/library/main` | `.humite-versions/` | Pre-mutation rollback snapshots created before metadata write-backs (default 30d TTL) |
| `/library/main` | `.humite-trash/` | Recycle Bin files awaiting restore or expiry purge (default 30d TTL) |
| `/var/lib/humite` | `keys/ai-settings-encryption-key` | Auto-generated 256-bit key encrypting AI provider credentials (`0600`) |
| `/var/lib/humite` | `keys/two-factor-encryption-key` | Auto-generated 256-bit key sealing TOTP secrets & Vault master-key envelopes (`0600`) |
| `/var/lib/humite` | `content/articles/` | Locally archived inline illustrations for clipped web articles |
| `/var/lib/humite` | `content/vault/<userId>/` | Per-user `1 MiB` `AES-256-GCM` ciphertext chunks |
| `/var/lib/humite` | `fonts/` | Custom uploaded `.ttf / .otf / .woff / .woff2` reader fonts |
| `/tmp/humite` | `tmpfs` RAM disk | High-speed streaming upload & ZIP archive scratch space |

## 4. Frontend `App.tsx` Route & Guard Matrix (39 Routes)

Wrapped inside `<SetupGate>`, `App.tsx` declares **39 `<Route>` rules** (23 primary views, 15 legacy compatibility redirects, and 1 `*` 404 fallback) partitioned across standalone auth routes, `PublicShell`, and `ProtectedShell`:

| # | Route Pattern | Shell / Guard | Target Component / Redirect | Access & Notes |
| --- | --- | --- | --- | --- |
| 1 | `/` | Root | Redirects to `/library` | Default landing redirect |
| 2 | `/setup` | Standalone Auth | `SetupPage` | Open only before `OWNER` exists |
| 3 | `/login` | Standalone Auth | `LoginPage` | Password sign-in + optional login 2FA challenge |
| 4 | `/register` | Standalone Auth | `RegisterPage` | Active only when open registration is enabled |
| 5 | `/forgot-password` | Standalone Auth | `RecoveryPage` | Email verification password reset flow |
| 6 | `/recover` | Standalone Auth | `RecoverRedirect` → `/forgot-password` | Legacy recovery path alias |
| 7 | `/change-password` | `RequireAuth(passwordChangeOnly)` | `ChangePasswordPage` | Mandatory password rotation screen for temporary passwords |
| 8 | `/library` | `PublicShell` | `LibraryPage` | Main catalog shelf (guests see public display items only) |
| 9 | `/library/books/:bookId` | `PublicShell` | `BookDetailPage` | Book bibliography, star rating, Read/Archive flags, reviews |
| 10 | `/reader/:bookId` | `PublicShell` | `ReaderPage` | 3-engine multi-format online reader workspace |
| 11 | `/virtual-library` | `PublicShell` | `VirtualLibraryRoute` | 3D WebGL Ming Library (gated by `virtualLibraryEnabled`) |
| 12 | `/knowledge-graph` | `PublicShell` | `KnowledgeGraphPage` | Quote-verified force-directed cross-book Knowledge Graph |
| 13 | `/discover` | `PublicShell` | `DiscoverPage` | Discover hub (Recommendations, Booklists, Article Collections) |
| 14 | `/discover/recommendations/:shelfId` | `PublicShell` | `RecommendationDetailPage` | Full shelf view for a recommendation topic |
| 15 | `/booklists/:booklistId` | `PublicShell` | `BooklistDetailPage` | Curated booklist detail and ordering |
| 16 | `/articles` | `PublicShell` | `ArticlesPage` | Offline clipped articles gallery & web clipper drawer |
| 17 | `/articles/:articleId` | `PublicShell` | `ArticleReaderPage` | Distraction-free clipped article reader & highlights |
| 18 | `/search` | `PublicShell` | `SearchPage` | Cross-library global search (Books, Articles, Booklists, Notes) |
| 19 | `/booklists` | `PublicShell` | Redirects to `/discover?tab=booklists` | Legacy standalone booklists URL |
| 20 | `/categories` | `PublicShell` | `LegacyCategoryRedirect` → `/library?advanced=1` | Opens Thema advanced filter panel |
| 21 | `/categories/:categoryId` | `PublicShell` | `LegacyCategoryRedirect` → `/library?category=...&advanced=1` | Preserves deep-linked category filter |
| 22 | `/library/overview` | `ProtectedShell` | `LibraryOverviewPage` | Personal holdings stats & weekly reading bar chart |
| 23 | `/library/uploads/:uploadId` | `ProtectedShell` | `MetadataEditPage` | Staged upload draft metadata review & commit |
| 24 | `/library/books/:bookId/edit` | `ProtectedShell` | `MetadataEditPage` | Post-import bibliographic & 2:3 cover editor |
| 25 | `/article-collections/:collectionId` | `ProtectedShell` | `ArticleCollectionDetailPage` | Article collection detail and ordering |
| 26 | `/annotations` | `ProtectedShell` | `ReadingNotesIndex` (`ReadingNotesPage`) | Unified reading notes & query-param redirector |
| 27 | `/annotations/books` | `ProtectedShell` | `ReadingNotesPage(kind="BOOK")` | Book highlights, margin notes & essays |
| 28 | `/annotations/articles` | `ProtectedShell` | `ReadingNotesPage(kind="ARTICLE")` | Clipped article highlights & essays |
| 29 | `/annotations/posts/:kind/:postId` | `ProtectedShell` | `ReadingPostPage` | Long-form Markdown essay reader & editor |
| 30 | `/vault` | `ProtectedShell` | `VaultPage` | TOTP-gated AES-256-GCM Encrypted Vault |
| 31 | `/profile` | `ProtectedShell` | `ProfilePage` | Personal locale preference, handle/display name, password & 2FA |
| 32 | `/settings` | `ProtectedShell` | `SettingsPage` | 7-group, 17-panel back-office control center |
| 33 | `/article-collections` | `ProtectedShell` | Redirects to `/discover?tab=collections` | Legacy collections index redirect |
| 34 | `/library/all` | `ProtectedShell` | `LegacyLibraryRedirect` → `/library` | Legacy catalog alias |
| 35 | `/display-books` | `ProtectedShell` | `LegacyLibraryRedirect` → `/library` | Legacy public showcase alias |
| 36 | `/settings/display-books` | `ProtectedShell` | `LegacyLibraryRedirect` → `/library` | Legacy showcase settings alias |
| 37 | `/annotations/all` | `ProtectedShell` | `LegacyNotesOverviewRedirect` → `/annotations` | Legacy notes alias |
| 38 | `/recycle-bin` & `/admin/*` (7 legacy paths) | `ProtectedShell` | Redirects to `/settings#...` hashes | Maps `/recycle-bin`, `/admin/library-roots`, `/admin/users`, `/admin/file-operations`, `/admin/reader-fonts`, `/admin/recycle-bin`, and `/admin/updates` into unified Settings panels |
| 39 | `*` | `ProtectedShell` | `NotFoundPage` | Localized 404 fallback |

Next, review boot-time `.env` variables versus database-backed runtime settings: [Configuration Reference](configuration.md).
