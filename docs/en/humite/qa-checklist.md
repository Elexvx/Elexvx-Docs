---
title: QA Checklist & Engineering Boundaries
description: Subsystem acceptance checklist distilled from the 283-item v2.0 engineering verification matrix, alongside Humite's explicit architectural boundaries.
---

# QA Checklist & Engineering Boundaries

Distilled from the 283-item *Humite Functional Path & Manual Verification Checklist v2.0*, this page provides a practical release acceptance matrix across every subsystem plus a clear summary of intentional product boundaries at baseline `f23284c`.

## 1. Subsystem Acceptance Matrix

### Bootstrap, Auth & Account Security

- [ ] Visiting `/` on an empty database redirects to `/setup`; creating the first `OWNER` permanently disables `/setup` and `POST /api/v1/auth/setup`.
- [ ] Sign-in issues `HUMITE_SESSION` (`HttpOnly`, `SameSite=Strict`, `Secure` on HTTPS); mutating requests without a valid `X-XSRF-TOKEN` return `403`.
- [ ] Temporary passwords force `/change-password` before protected routes load, and password changes revoke prior sessions via `session_revocation`.
- [ ] Verified recovery emails receive single-use reset links via `/forgot-password` → `/recover`.

### Catalog, Streaming Upload & File Operations

- [ ] Anonymous visitors on `/library` see only `display_catalog_entries`; signed-in members filter across author, category, Thema 1.6, tag, series, language, format, and reading status.
- [ ] Batch streaming uploads (`<= 20` files, `<= 2 GiB`/file) report accurate progress, catch exact byte duplicates via SHA-256 (`humite_claim_book_content`), enrich via Open Library / Google Books / Wikidata & AI, and commit cleanly from `.humite-staging`.
- [ ] Physical file rename and EPUB/PDF metadata writeback require a valid 5-minute `previewToken` + `Idempotency-Key`, preserve pre-writeback originals in `.humite-versions/`, and allow recycle-bin purge **only** for `OWNER`.

### Dual-Engine Reader, Notes, Discovery & 3D Ming Library

- [ ] EPUB reader switches Paper/Light/Dark themes, custom WOFF2/TTF/OTF fonts (`<= 25 MiB`), TOC chapters, and CFI highlights cleanly; PDF reader streams via HTTP `Range` and supports cross-page selections.
- [ ] Unsaved highlight drafts survive refreshes (`reader-note-draft.ts`), offline reading positions replay cleanly on reconnect (`session-save.ts`), and `/annotations` strictly isolates notes per `user_id` (even from `OWNER`).
- [ ] `/knowledge-graph` displays cross-book concept edges backed by sampled text `evidence`.
- [ ] `/virtual-library` loads the embedded two-story Ming hall (54 bookcases / **3,672 slots** mapped 1:1 to catalog books), supports `5.2 m/s` WASD movement, wooden shelf plaques, Book Overview Cards → `/reader/:bookId`, and outdoor classical park + Quote Pavilion roaming.

### Articles, Personal Vault (`v3`) & Settings

- [ ] `/articles` captures public HTTP(S) essays with localized offline images while blocking loopback/RFC 1918 URLs (SSRF guard), and supports `revision`-locked rendered Markdown editing.
- [ ] `/vault` enforces TOTP enrollment (10 recovery codes), opens a 5-minute session window (60s foreground `/renew`), **locks immediately when switching tabs**, and encrypts `<= 100 MiB` files into `1 MiB AES-256-GCM` chunks in Web Crypto.
- [ ] All 13 `/settings` panels enforce role visibility and API permissions; toggling `MEMBER` permissions in `#users/roles` takes effect immediately.

## 2. Intentional Engineering Boundaries

1. **Single Deployment-Configured Library Root in UI**: Web settings manage the mounted default root (`HUMITE_LIBRARY_MAIN`) without exposing arbitrary host directory mounting in the browser.
2. **No Free-Form Book Chat (`410 BOOK_AI_DISABLED`)**: AI endpoints power structured cataloging, Thema classification, and citation-backed Knowledge Graph extraction; `POST /api/v1/ai/assistance` with `sourceType=BOOK` intentionally returns `410`.
3. **Server-Enveloped Vault Model**: Vault `v3` wraps the 32-byte master key on the server with `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` gated by session TOTP while encrypting chunks in browser memory—protecting against DB leaks, stolen NAS drives, and unverified sessions, without claiming zero-knowledge immunity against a compromised host holding the active instance key.
4. **`forward-headers-strategy: none`**: External links rely strictly on `HUMITE_PUBLIC_BASE_URL` rather than untrusted `X-Forwarded-*` headers.
5. **OpenAPI Subset vs. Full Runtime**: `humite-api.yaml` covers 108 client-generation paths; full runtime coverage is 184 routes ([HTTP Endpoints](api-endpoints.md)).
