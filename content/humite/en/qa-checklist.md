---
title: QA Acceptance Checklist & Engineering Boundaries (Engineering)
description: Humite v1.0.0 pre-release regression checklist covering setup, Login 2FA, full-stack i18n, streaming uploads, dual-engine reader exports, 3D Ming Library, clipping, Encrypted Vault, and strict privacy isolation.
---

Use this **Engineering QA Checklist** before cutting any new Humite release tag.

## 1. Setup, Auth, Login 2FA, Full-Stack i18n & Session Lifecycle

- [ ] **First-Run `/setup` Gate**: Empty database redirects all routes to `/setup`; once the `OWNER` account is created, `/setup` redirects to `/library` and rejects repeat `POST /api/v1/auth/setup` calls.
- [ ] **Mandatory Temporary Password Change**: Newly created users stay confined to `/change-password` until replacing their one-time password.
- [ ] **Login Two-Factor (`V11`)**: Enabling Login 2FA requires 6-digit TOTP or 32-char backup codes on sign-in, guides unbound users through inline QR enrollment + **10 backup codes**, and cleans up partial state on cancel.
- [ ] **Full-Stack Bilingual Localization (`V9`)**: Switching top-bar language (`Auto / 简体中文 / English`) updates UI copy, persists `preferred_language` (`PUT /api/v1/auth/preferences`), sends `X-Humite-Locale`, and returns matching localized RFC 9457 `ProblemDetail` and worker task messages.
- [ ] **Self-Service Password Recovery**: Verified Recovery Email codes and 2FA / one-time backup codes both reset passwords cleanly, burning used backup codes immediately.

## 2. Catalog, Streaming Upload, AI & Controlled File Ops

- [ ] **Instant SHA-256 Deduplication**: Dropping an already-cataloged `.epub`/`.pdf` marks it `DUPLICATE` during precheck prior to streaming.
- [ ] **20-File Batch Upload & Draft Strip**: Uncommitted uploads persist in the top **Pending Review** strip across refreshes.
- [ ] **Open Library, Wikidata & AI Enrichment**: Online lookups (confirming Google Books is absent per `V6`), cover cropping, and all 5 AI metadata actions populate fields cleanly.
- [ ] **5m Preview Lock & 30-Day Recycle Bin**: File renames, writebacks, and trash moves enforce 5-minute SHA-256 preview parity and active reader lease checks; `OWNER` alone can permanently purge `.humite-trash` items early.

## 3. Reader, Exports, Essays & Account Isolation

- [ ] **EPUB & PDF Reader**: Bundled and custom fonts (`<= 25 MB`), `16–28 px` sizing, page-turn toggle, 4 themes, HTTP `206` PDF range streaming, and offline progress replay work smoothly.
- [ ] **5-Color Highlights & 4 Export Formats**: Highlights/underlines/bold in 5 colors + `AI Polish Note`; Book Notes export `.docx` / `.xlsx` and Article Notes export `.md` / `.csv`.
- [ ] **Zero Cross-Account Leakage (Blocker)**: Signing in as User B (including `OWNER`) cannot access User A's reading positions, reading time, private annotations, private essays/articles, or Vault objects via UI, search, or direct ID requests.

## 4. Discover, Knowledge Graph, 3D Ming Library, Clipping & Vault

- [ ] **Independent List Titles (`V5`) & Privacy Guard**: Identical titles across Booklists and Article Collections succeed; `MEMBERS` collections reject private articles.
- [ ] **Knowledge Graph & 3D Ming Library**: Cross-book concept bridges render with source quotes; all 102 Ming bookcases (3,672 slots), 5 weathers, catalog teleport, and courtyard quote card downloads operate cleanly.
- [ ] **SSRF-Hardened Clipping & Zero-Plaintext Vault**: Up to 20 HTTPS URLs stream via NDJSON while blocking private IPs; Vault encrypts `<= 100 MB` files in `1 MiB` `AES-256-GCM` chunks under `/var/lib/humite/content/vault` (`humite-data` volume) and locks instantaneously on tab hide or route leave.
