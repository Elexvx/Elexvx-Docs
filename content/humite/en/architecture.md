---
title: System Architecture, UML Class & Sequence Diagrams (Engineering)
description: "Humite v1.0.0 engineering architecture reference: container deployment topology, UML use cases, 71-table domain model, Spring Security + HumiteLocaleFilter pipeline, upload/file-ops/vault sequence diagrams, reader swimlane, and state machines."
---

This **Engineering Reference** consolidates the internal architecture, UML class/ER models, sequence diagrams, swimlanes, and state machines of Humite `v1.0.0` (`9baa438` plus incremental `V9`–`V11` bilingual, system-update, and Login 2FA migrations). For step-by-step usage guides, see the [User Guides](overview.md).

## 1. Runtime Stack & Dual-Profile Container Topology

Humite runs as a **same-origin SPA + single-image dual-profile Spring Boot backend + PostgreSQL 18 persistence** stack:

- **Frontend (`apps/web`)**: React `19`, TypeScript, Vite `8`, TanStack Query, `zh-CN / en` i18n dictionaries, embedded Three.js 3D Ming Library (`观文藏阁`), and Web Crypto API (`AES-256-GCM` / `HKDF-SHA256` chunk encryption). Built static assets are served from the same origin by the backend container, eliminating CORS exposure.
- **Backend (`apps/server`)**: Java `21`, Spring Boot `4.1.0`, Spring Security `6`, Spring Session JDBC, jOOQ, Flyway, Spring Batch, Maven Checkstyle `10.26`, OpenAPI 3.1 client generation, and Actuator probes across **228 Java source files** and **47 `*Controller` classes** (**46** REST controllers exposing **204 HTTP routes** + `SpaForwardController` forwarding **43 SPA routes**).
- **Process Split (`api` vs. `worker`)**:
  - **`app` (`SPRING_PROFILES_ACTIVE=api`)**: Serves static assets, REST/NDJSON endpoints, HTTP `Range` streaming, authentication, locale resolution, and preview tokens.
  - **`worker` (`SPRING_PROFILES_ACTIVE=worker`)**: Headless background processor executing upload inspection, cover extraction, leased file transactions, 30-day Recycle Bin purges, and storage health scans, sharing the same UTF-8 `HumiteMessages` resource bundles for localized task diagnostics.

![Humite System Component & Docker Deployment Topology](/humite-assets/diagrams/deployment-topology.svg)

## 2. Role Hierarchy & Subsystem Boundaries (UML Use Case Diagram)

Access subjects follow a four-tier hierarchy—`ANONYMOUS` → `MEMBER` → `ADMIN` → `OWNER`—governed by `apps/server/src/main/resources/role-permissions.json` and `role_permission_policy` across **62 permission codes**.

![Humite System UML Use Case Diagram](/humite-assets/diagrams/use-cases.svg)

Core isolation invariants:
1. **Strict Account Isolation**: `reading_positions`, `reading_time_daily`, `annotations`, private `articles` / `book_reviews` / `article_posts`, and `personal_vault` / `vault_objects` enforce `user_id` predicates at the SQL layer—neither `ADMIN` nor `OWNER` has cross-account read endpoints.
2. **Explicit Public Allowlist**: Unauthenticated visitors can only read books listed in `display_catalog_entries` and booklists with `visibility = 'PUBLIC'`.

## 3. Domain Model & 71-Table Entity Relationships (UML Class / ER Diagram)

![Humite Domain Class & 71-Table ER Panorama](/humite-assets/diagrams/domain-model.svg)

Key consistency mechanisms:
- **Global Catalog Revision (`catalog_state` + `humite_bump_catalog_revision()`)**: Monotonically increments whenever catalog rows mutate, driving deterministic client cache invalidation.
- **Decoupled List Title Uniqueness (`V5`)**: `reading_list_title_key()` and `check_reading_list_title()` enforce normalized per-owner title uniqueness independently on `booklists` and `article_collections`.
- **Optimistic Concurrency (`revision`)**: Policy tables (`security_settings`, `role_permission_policy`, `site_settings`, `ai_settings`, `vault_policy`) and book metadata updates reject stale writes with `409 Conflict`.

## 4. Spring Security, Locale Resolution & Layered Authorization Pipeline

![Humite Security Filter Chain, CSRF, and Layered Authorization](/humite-assets/diagrams/security-chain.svg)

1. **Request Correlation & Localized RFC 9457 Boundary**: Assigns `X-Request-ID`, writes `X-Robots-Tag` and same-origin `CSP`, and normalizes security/domain exceptions via `SecurityProblemWriter` and `ApiExceptionHandler` into localized `application/problem+json` responses with stable error codes.
2. **Spring Session JDBC & `HumiteLocaleFilter`**:
   - Hydrates `HUMITE_SESSION` (`HttpOnly`, `SameSite=Strict`, `Max-Age=30d`, plus `Secure` when `HUMITE_COOKIE_SECURE=true`) from `spring_session`, enforcing `session_revocation` and `max_session_minutes` (`5–43200` min) via `SessionLifetimeFilter`.
   - `HumiteLocaleFilter` runs immediately after `SecurityContextHolderFilter`, resolving request locale via `RequestLocaleResolver` in strict order: **authenticated `app_users.preferred_language` > `X-Humite-Locale` header > `Accept-Language` quality weights > `site_settings.default_language` > `zh-CN`**.
3. **Forced Password Change & Double-Submit Cookie CSRF**: `MustChangePasswordFilter` confines temporary-password sessions prior to `CsrfFilter`; `CookieCsrfTokenRepository` pairs the readable `XSRF-TOKEN` cookie against the required `X-XSRF-TOKEN` header on mutating calls.
4. **Initialization & Login 2FA Gate (`V11`)**: `InitializationRequiredFilter` returns `503` on non-setup APIs prior to `OWNER` bootstrap; when `login_two_factor_enabled = true`, post-password logins stay in a challenge state until `/api/v1/auth/login/two-factor/verify` (or `/enrollment` → `/confirm`) succeeds.
5. **Route RBAC (`RolePermissionFilter` + `ApiPermissionPolicy`)**: Enforces role ceilings and 62 granular permission codes with prerequisite page-grant checks.
6. **Independent Encrypted Vault 2FA Window**: Enforces a 5-minute sliding server verification window on `/api/v1/vault/**` (renewed every 60s, cleared immediately on `/lock`).

## 5. Core Sequence & Swimlane Diagrams

### Streaming Upload, SHA-256 Precheck & Commit Sequence

![Streaming Upload, Duplicate Precheck, Inspection, and Commit Sequence](/humite-assets/diagrams/upload-sequence.svg)

### Controlled File Transactions (5m Preview Fingerprint Lock & 30s Leases)

Physical renames (`RENAME`), metadata writebacks (`WRITE_METADATA`), Recycle Bin moves (`TRASH`), restores (`RESTORE`), and purges (`PURGE`) execute under a strict two-phase protocol:
- **Phase 1 (`POST /api/v1/file-operations/preview`)**: Snapshots file path, byte size, mtime, SHA-256 hash, target collisions, and active `file_leases`, issuing a **5-minute** `file_operation_previews` token.
- **Phase 2 (`POST /api/v1/file-operations`)**: Worker acquires an exclusive 30-second heartbeat lease, re-verifies on-disk SHA-256 parity against the preview snapshot, executes atomic move/writeback, and records rollback metadata in `.humite-versions` / `.humite-trash` (**30-day** retention).

![Controlled File Transactions & Recycle Bin Sequence](/humite-assets/diagrams/file-ops-sequence.svg)

### Encrypted Vault Envelope Unsealing & 1 MiB AES-256-GCM Chunking

![Encrypted Vault 2FA, Key Envelope, and Browser Chunk Encryption Sequence](/humite-assets/diagrams/vault-sequence.svg)

- Server wraps per-user 32-byte vault master keys with `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` (AES-GCM with `user_id` AAD) via `VaultKeyCipher` and unseals them only inside an active TOTP or **10-code** 32-hex recovery-code window (stored as `SHA-256(userId + ":" + code)` hashes in `two_factor_recovery_codes`).
- Browser derives per-file keys via `HKDF-SHA256`, encrypts files (`<= 100 MB`) in **`1 MiB` `AES-256-GCM` chunks** published via atomic hard links under `/var/lib/humite/content/vault/<userId>/`, and zero-fills `Uint8Array` buffers immediately on lock, tab hide, or route leave.

### Dual-Engine Reader & Isolated Annotations Swimlane

![Dual-Engine Reader & Account-Isolated Annotations Swimlane](/humite-assets/diagrams/reader-swimlane.svg)

## 6. Core Lifecycle State Machines

![BookUpload, FileOperation/RecycleBin, and 2FA Session State Machines](/humite-assets/diagrams/state-machines.svg)

Continue to [Database Schema (71 Tables), Storage Layout & SPA Routes (43)](data-and-routes.md) for table-by-table definitions.
