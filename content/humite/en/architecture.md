---
title: System Architecture, UML Class & Sequence Diagrams
description: "Humite v1.0.0 (015539f) engineering architecture specification: single-image dual-profile container topology, UML use cases, 74-table domain model, Spring Security & locale filter chain, upload/file-op/vault sequences, 3-engine reader swimlane, and state machines."
---

This engineering reference documents the modular-monolith architecture, container runtime topology, domain invariants, and UML interaction contracts of **Humite `v1.0.0` (`elexvx/Humite`, commit `015539f`)**. For everyday feature walkthroughs, see [Meet Humite (User Guide)](overview.md).

## 1. Stack & Single-Image Dual-Profile Runtime Topology

Humite combines a **same-origin SPA frontend**, a **single container image split into `api` and `worker` Spring profiles**, and **PostgreSQL 18 transactional state**:

- **Frontend (`apps/web`, 302 TS/TSX source files + 189 test files)**:
  - Core runtime: **React `19.2.8`**, **TypeScript**, **Vite `8.2.1`** (Rolldown chunking), **Ant Design `6.6.2`**, and **TanStack Query `5.101.4`**.
  - Specialized engines: **`epubjs 0.3.93`** (reflowable CFI pagination/scrolling for EPUBs, clipped articles, and decrypted Vault books), **`pdfjs-dist 6.2.108`** (byte-range canvas pagination & text selection), **`DocumentTextReader`** (structured online reading for `MOBI/AZW/AZW3/KFX/FB2/TXT/CBZ/DJVU`), **`Tiptap 3.32.2`** (Markdown essay editor), **`@ant-design/graphs 2.1.1` / G6** (force-directed Knowledge Graph), **`Three.js 0.185.1`** (embedded 3D Ming Library sub-application), and browser **WebCrypto API** (`AES-256-GCM` + `HKDF-SHA256`).
  - Same-origin packaging: Production static bundles are embedded directly into the Spring Boot artifact, eliminating CORS preflight overhead and third-party cookie restrictions.
- **Backend (`apps/server`, 279 Java source files + 194 test files)**:
  - Core runtime: **Java `21` (LTS)**, **Spring Boot `4.1.0`**, **Spring Security**, **Spring Session JDBC**, **jOOQ `3.21.5`**, **Flyway `12.4.0`** (14 migrations `V1`–`V15`), and **Spring Batch**.
  - Document & crypto libraries: **Apache PDFBox `3.0.5`**, **Apache POI `5.5.1`** (`.docx`/`.xlsx` annotation exports), **Apache Batik `1.20`**, **BouncyCastle `1.85.2`**, enforced by **zero-violation Maven Checkstyle**.
  - HTTP surface: **42 `*Controller` classes** (41 REST controllers under `/api/v1` exposing **221 OpenAPI 3.1 operations across 175 paths** + `SpaForwardController` forwarding **39 SPA routes**) backed by RFC 9457 `ApiExceptionHandler`.
- **Dual-Profile Process Split (`ghcr.io/elexvx/humite:latest`)**:
  - **`app` (`SPRING_PROFILES_ACTIVE=api`)**: Serves port `8080`, handling interactive REST/NDJSON endpoints, HTTP `206` byte-range streaming, session/2FA auth, and SPA deep-link forwarding.
  - **`worker` (`SPRING_PROFILES_ACTIVE=worker`)**: Exposes zero network ports; executes async upload inspection across 10 formats, cover rendering, ZIP library import/export, server directory scans, lease-locked physical file mutations, and scheduled retention cleanup.

![Humite Component & Docker Deployment Topology Diagram](/humite-assets/diagrams/deployment-topology.svg)

## 2. Four-Tier Role Hierarchy & Subsystem Boundaries (UML Use Cases)

Access principals progress through four tiers—`GUEST` → `MEMBER` → `ADMIN` → `OWNER`—governed by **64 granular permission codes** defined in `role-permissions.json` and persisted in `role_permission_policy`.

![Humite System-Wide UML Use Case Diagram](/humite-assets/diagrams/use-cases.svg)

Core domain invariants:
1. **Query-Layer Private Data Isolation**: `reading_positions`, `reading_time_daily`, `user_book_states`, `annotations`, private `articles` / `reading_posts`, and `personal_vault` / `vault_objects` / `vault_chunks` always bind SQL predicates to the authenticated `user_id`—no admin cross-user read endpoint exists.
2. **Explicit Public Showcase Allowlist**: Unauthenticated visitors can only read books listed in `display_catalog_entries` and `PUBLIC` booklists/articles.
3. **Immutable Owner Supremacy**: `OWNER` permanently retains all 64 permissions plus exclusive guards for role matrix editing, role promotion/demotion, site branding & SMTP mail, Recycle Bin permanent purge, and `advanced_settings`.

## 3. Core Domain Model & 74-Table Relational Schema (UML Class / ER)

Domain aggregates span catalog holdings, multi-format upload staging, batch ZIP transfer, lease-locked file transactions, annotations, web clipping, evidence-backed knowledge graphs, auth auditing, self-updates, and personal vaults across **74 PostgreSQL application & framework tables** (75 tables in `public` including `flyway_schema_history`):

![Humite Core Domain Model & 74-Table Entity Relationship Diagram](/humite-assets/diagrams/domain-model.svg)

Database consistency primitives:
- **Global Catalog Revision Trigger (`catalog_state` + `humite_bump_catalog_revision()`)**: Monotonically increments revision counters whenever shelf-visible records mutate, invalidating client and 3D Ming Library caches cleanly.
- **Atomic Content Claim (`humite_claim_book_content()`) & NFKC Normalization (`humite_normalized_term_name()`, `V15`)**: Prevents orphan content objects under concurrent uploads and deduplicates authors, tags, and knowledge terms across Unicode width/case variants.
- **Optimistic Concurrency Control (`revision` column)**: Every singleton policy table (`security_settings`, `role_permission_policy`, `site_settings`, `ai_settings`, `vault_policy`, `advanced_settings`) rejects stale writes with `409 Conflict`.

## 4. Spring Security Filter Chain, Locale Resolution & Multi-Tier Auth

Every HTTP request entering `app` traverses an ordered security and localization pipeline:

![Humite API Security Filter Chain, Session, CSRF & Multi-Tier Authorization](/humite-assets/diagrams/security-chain.svg)

1. **Request Tracing, Dynamic Robots & CSP**: Attaches `X-Request-ID` / MDC `traceId`, emits `X-Robots-Tag` according to `site_settings.allow_indexing`, and enforces strict same-origin CSP (`frame-ancestors 'self'` scoped to `/assets/ming-library/**`).
2. **Spring Session JDBC & 5-Stage Locale Resolution (`HumiteLocaleFilter`)**:
   - Restores `HUMITE_SESSION` (`HttpOnly`, `SameSite=Strict`) from `spring_session`, enforcing `session_revocation` and `security_settings.max_session_minutes`.
   - Resolves request locale strictly in priority order: **authenticated `app_users.preferred_language` > `X-Humite-Locale` header > `Accept-Language` > `site_settings.default_language` > `zh-CN` fallback**, localizing all domain messages and RFC 9457 `ProblemDetail` payloads.
3. **Forced Password Rotation & Double-Submit Cookie CSRF**: `MustChangePasswordFilter` isolates temporary-password sessions to `/change-password`, while mutating requests must match `XSRF-TOKEN` via `X-XSRF-TOKEN`.
4. **Setup Gate & Login 2FA Challenge**: Blocks non-setup routes with `503` before Owner creation, and holds password-verified logins in a restricted challenge session when `login_two_factor_enabled = true` until TOTP/recovery verification succeeds.
5. **64-Code Dynamic RBAC Filter & 5-Minute Vault Window**: `RolePermissionFilter` checks action codes plus parent page dependencies in real time; `/api/v1/vault/**` additionally enforces a 5-minute sliding TOTP unlock lease.

## 5. Core Workflow UML Sequence & Swimlane Diagrams

### 1. Multi-Format Streaming Upload, SHA-256 Precheck & Enrichment

Browsers precheck file size and SHA-256 via `/api/v1/book-uploads/precheck`, stream bytes through `/tmp/humite` into `.humite-staging`, advance through `RECEIVING` → `INSPECTING` → `ENRICHING` → `READY_FOR_REVIEW` on the `worker`, optionally match Open Library / Wikidata / 8 AI providers, and commit atomically (`SUCCEEDED`):

![Streaming Upload, Deduplication Precheck, Async Parsing & Commit Sequence Diagram](/humite-assets/diagrams/upload-sequence.svg)

### 2. Controlled Physical File Transactions & Two-Phase Preview Leases

Physical disk mutations (`RENAME`, `WRITE_METADATA`, `TRASH`, `RESTORE`, `PURGE`) require a **two-phase preview token**: `/api/v1/file-operations/preview` snapshots file fingerprints and checks active `file_leases` (5-minute TTL), after which `worker` acquires an exclusive lease, verifies zero fingerprint drift, writes rollback copies to `.humite-versions` or `.humite-trash`, and commits atomically:

![Controlled File Transaction Preview Lease, Metadata Write-Back & Recycle Bin Sequence](/humite-assets/diagrams/file-ops-sequence.svg)

### 3. Encrypted Vault TOTP Verification, Key Envelope Unsealing & 1 MiB Chunk Crypto

`VaultKeyCipher` seals each user's 32-byte master key under `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` with `user_id` as AAD, returning unsealed key bytes (`Cache-Control: no-store`) only inside a verified 5-minute TOTP window. Browser WebCrypto derives per-file keys via `HKDF-SHA256`, encrypts `1 MiB` chunks with `AES-256-GCM`, and zero-fills memory immediately on tab hide, route exit, or manual lock:

![Encrypted Vault TOTP Verification, Key Envelope & 1 MiB AES-256-GCM Chunk Sequence](/humite-assets/diagrams/vault-sequence.svg)

### 4. Three-Engine Multi-Format Reader & Account-Isolated Annotations Swimlane

![Three-Engine Multi-Format Reader & Account-Isolated Annotations Swimlane Diagram](/humite-assets/diagrams/reader-swimlane.svg)

## 6. Core Aggregate Lifecycle State Machines

The state machine diagram below specifies legal transitions and timeout recovery paths for **`BookUpload` (`RECEIVING` → `INSPECTING` → `ENRICHING` → `READY_FOR_REVIEW` → `COMMITTING` → `SUCCEEDED`)**, **Controlled File Operations / Recycle Bin entries**, and **Two-Factor / Encrypted Vault sessions**:

![Core Domain Aggregate Lifecycle UML State Machine Diagram](/humite-assets/diagrams/state-machines.svg)

Continue to the complete relational schema dictionary, filesystem layout, and SPA route table: [Database Schema (74 Tables), Storage Layout & Frontend Routes](data-and-routes.md).
