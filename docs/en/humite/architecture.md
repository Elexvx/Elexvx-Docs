---
title: System Architecture, Security Pipeline & State Machines
description: Deep dive into Humite's API/Worker architecture, 6-stage Spring Security defense pipeline, controlled NAS file transaction engine, and core state machines.
---

# System Architecture, Security Pipeline & State Machines

Humite combines a **same-origin embedded React 19 SPA**, a **dual-profile Java 21 / Spring Boot backend (`api` + `worker`)**, and **PostgreSQL 18** into a cohesive self-hosted architecture that enforces multi-user isolation and crash-safe NAS file mutations without external cloud dependencies.

## 1. Runtime Layers & Responsibilities

| Layer | Stack | Core Responsibilities |
| --- | --- | --- |
| **Browser Client (Web & 3D)** | React 19, TypeScript, Vite, Ant Design, EPUB.js, PDF.js, Three.js (`ming-library`), Web Crypto API | Catalog UI, resilient `binary-upload.ts` streaming, dual-engine reader with offline progress queue, 3D Ming Library pavilion, and client-side `HKDF-SHA256` + `1 MiB AES-256-GCM` Personal Vault |
| **API Process (`profile: api`)** | Java 21, Spring Boot, Spring Security, Spring Session JDBC, jOOQ, Flyway | Serves bundled SPA static assets and **46 business controllers (184 HTTP routes)** under `/api/v1/*`; enforces sessions, CSRF, RBAC, streaming staging, HTTP `Range` delivery, and file previews |
| **Worker Process (`profile: worker`)** | Same artifact & codebase as `api` (no HTTP port) | Processes database queues and Spring Batch jobs: library scanning, cover rendering, physical renames, EPUB/PDF metadata writeback, `.humite-versions` backups, recycle bin operations, and expired upload cleanup |
| **Persistence & Storage** | PostgreSQL 18, `/var/lib/humite` volume, `/library/main` NAS mount, `/tmp/humite` tmpfs | PostgreSQL holds catalog, RBAC, optimistic revisions, leases, and task queues; NAS keeps authoritative books; `humite-data` isolates keys, fonts, offline articles, and Vault chunks |

## 2. Six-Stage Spring Security Pipeline

Client-side route guards (`ProtectedShell`) are UX conveniences only. Every `/api/v1/*` request passes through six server-side security stages:

![Humite Six-Stage Server Security Filter & Authorization Pipeline](/humite-assets/diagrams/security-chain.svg)

1. **Same-Origin Session Resolution (`HUMITE_SESSION`)**: Backed by `Spring Session JDBC` (`spring_session`, `spring_session_attributes`) with `HttpOnly=true`, `SameSite=Strict`, and 30-day max age (`Secure=true` behind HTTPS).
2. **Instant Session Revocation (`SessionRevocation`)**: Checks per-session and per-user revocation records in `session_revocation` so password resets, account suspensions, or admin kickouts invalidate cookies immediately (`401`).
3. **CSRF Double-Submit Protection (`SpaCsrfTokenRequestHandler`)**: Every mutating verb (`POST`/`PUT`/`PATCH`/`DELETE`) must supply an `X-XSRF-TOKEN` header matching the same-origin `XSRF-TOKEN` cookie (`403` on mismatch).
4. **Dynamic RBAC Policy (`ApiPermissionPolicy`)**: Evaluates `SecurityConfig` endpoint matchers plus customizable `role_permission_policy` rules (60 permission codes) while hard-locking `OWNER`-only operations.
5. **Session-Bound TOTP Vault Gate (`/api/v1/vault/*`)**: Requires an active 5-minute TOTP verification window stored in the current server session (renewed every 60s while visible, zeroed immediately on tab hide or `/lock`).
6. **Domain Ownership & Optimistic Revision Checks**: Service methods verify `user_id` ownership on private annotations, reviews, booklists, collections, and Vault objects, and enforce `revision` numbers to prevent lost updates.

Additional runtime guardrails include **SSRF DNS/IP filtering** on every web-clip connection and redirect, **`PathPolicy` canonicalization** blocking `..` traversal and external symlinks, and bounded `/tmp/humite` quotas for archive inspection.

## 3. Controlled NAS File Transaction Engine

Because POSIX/NAS shares do not participate in PostgreSQL ACID transactions, every mutating physical book operation (rename, metadata writeback, trash, restore, version rollback) uses a **four-step preview-and-lease protocol**:

![Controlled File Operations: Preview, Idempotent Queueing & Worker Lease Sequence](/humite-assets/diagrams/file-ops-sequence.svg)

1. **Read-Only Preview (`POST /api/v1/file-operations/preview`)**: Verifies live disk SHA-256 against `expectedFingerprint`, checks target collisions, writability, and free space, and issues a **5-minute** `previewToken` (`file_operation_previews`).
2. **Idempotent Submission (`POST /api/v1/file-operations`)**: Enqueues a `PENDING` task bound to `(operator_id, Idempotency-Key)` alongside `previewToken` and `expectedFingerprint`.
3. **30-Second Exclusive Worker Lease (`file_leases`)**: Before touching disk, Worker acquires a renewable 30-second lease on `book_file_id` and re-verifies the live SHA-256 digest so external edits made after preview are never clobbered.
4. **Version Backup Before Atomic Swap**: Metadata writebacks copy the untouched original file into `.humite-versions/` (`file_versions`), build and hash the updated file in staging, atomically replace the target, and bump `catalog_state` via `humite_bump_catalog_revision()`.

## 4. Core Domain State Machines

![Humite Core Lifecycle State Machines: Book Uploads, File Operations & Personal Vault](/humite-assets/diagrams/state-machines.svg)

- **Book Upload Sessions (`book_uploads`)**: `CREATED` → `UPLOADING` / `UPLOADED` (streamed into `.humite-staging` with SHA-256) → `PARSED` / `READY` (candidate enrichment & cover selection) → `COMMITTED` (`humite_claim_book_content`), or `CANCELLED` / `EXPIRED` (`24h` TTL).
- **Controlled File Tasks (`file_operations`)**: `PREVIEWED` (`5m` TTL) → `PENDING` → `RUNNING` (30s `file_leases` + `stage` updates) → terminal `SUCCEEDED` or `FAILED` (`errorCode`).
- **Personal Vault Session (`personal_vault`)**: `UNINITIALIZED` → `v3 two-factor` envelope (or `LEGACY_MIGRATION_REQUIRED` for v1/v2 until `/vault/key/migrate`) → `LOCKED` → `UNLOCKED (5m TTL)` via `/auth/two-factor/verify` (60s `/renew`, instant `/lock` on hide).
