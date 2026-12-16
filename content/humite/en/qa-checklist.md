---
title: QA Verification Checklist
description: End-to-end functional, security, privacy-isolation, and responsive layout QA verification matrix for Humite v1.0.0 deployments and releases.
---

Use this end-to-end QA matrix to sign off on new **Humite `v1.0.0`** builds and production installations across authentication, 10-format ingestion, 3-engine reading, 3D WebGL, Encrypted Vault cryptography, and mobile viewports.

## 1. Initialization, Authentication & Two-Factor Security

| ID | Area | Procedure | Pass Criteria |
| --- | --- | --- | --- |
| `QA-01` | Virgin Setup Gate | Visit `/library` or query `/api/v1/books` on an empty database | SPA redirects to `/setup`; non-setup API endpoints return HTTP `503` |
| `QA-02` | Single-Owner Seal | Complete `/setup`, then revisit `/setup` or `POST /api/v1/auth/setup` | Redirects to `/library` and rejects duplicate setup attempts permanently |
| `QA-03` | Temporary Password Lock | Issue a temporary password to a user and sign in as that user | `MustChangePasswordFilter` confines the session to `/change-password` until rotated |
| `QA-04` | Global Login 2FA | Enable **Login Two-Factor Authentication** and sign in with password | Password verification enters restricted 2FA challenge; full session unlocks only after TOTP/recovery code |
| `QA-05` | Instant Session Revoke | Revoke a user's sessions from `#users/sessions` | `session_revocation` watermark updates immediately; the user's next API call returns `401` |

## 2. 10-Format Ingestion, Batch Transfer & Controlled File Ops

| ID | Area | Procedure | Pass Criteria |
| --- | --- | --- | --- |
| `QA-06` | 10-Format Parsing | Upload `EPUB, PDF, MOBI, AZW, AZW3, KFX, FB2, TXT, CBZ, DJVU` samples | Each draft reaches `READY_FOR_REVIEW` with extracted metadata/cover and commits cleanly to `SUCCEEDED` |
| `QA-07` | SHA-256 Deduplication | Re-upload an already shelved ebook file | `/book-uploads/precheck` detects the matching SHA-256 fingerprint before streaming duplicate bytes |
| `QA-08` | Open Catalogs & AI | Run Open Library / Wikidata match and click AI subject classification | Zero legacy Google Books UI; candidates populate cleanly and AI assigns valid Thema 1.6 subject codes |
| `QA-09` | Batch ZIP Export/Import | Run **Export Library** in `#catalog/transfer` and re-import on a clean host | Downloaded `.zip` restores all books, covers, identifiers, and Thema subjects intact |
| `QA-10` | Two-Phase File Leases | Attempt rename/delete while reading, then move to Recycle Bin and restore | Active reading lease guards file safety; trashed books restore cleanly from `.humite-trash`, while permanent purge stays `OWNER`-only |

## 3. Three-Engine Reader, Exports & Per-User Privacy Isolation

| ID | Area | Procedure | Pass Criteria |
| --- | --- | --- | --- |
| `QA-11` | 3-Engine Rendering | Open `EPUB`, `PDF`, and `FB2/TXT/CBZ` holdings in `/reader/:bookId` | `EPUB` paginates/scrolls with footnote popovers; `PDF` streams HTTP `206` ranges; text/comic formats render cleanly |
| `QA-12` | 5-Color Notes & Export | Apply Yellow/Green/Pink/Blue/Orange highlights & underlines, open Book Notes drawer, export | Inline marks persist across reload; drawer cards jump to passage; `docx`, `xlsx`, `md`, and `csv` exports open cleanly |
| `QA-13` | Cross-User Isolation | Record reading progress, Read flag, and highlights as User A, then inspect same book as `OWNER` | `OWNER` sees zero trace of User A's progress, Read/Archived state, or private annotations |

## 4. Knowledge Graph, 3D Ming Library, Clipping & Encrypted Vault

| ID | Area | Procedure | Pass Criteria |
| --- | --- | --- | --- |
| `QA-14` | Evidence Graph | Analyze books in `/knowledge-graph` and click a shared concept hub | Force-directed G6 canvas renders cleanly; every node cites a real book `quote` + `locator` and filters matching books |
| `QA-15` | 3D Ming Library | Visit `/virtual-library`, cycle 5 atmospheres, climb to 2F, inspect a 3D book & draw a Reading Card | Live catalog books populate nanmu shelves; 3D card opens `/reader/:id`; disabling `#advanced` 3D switch hides nav entry |
| `QA-16` | Offline Web Clipping | Clip an illustrated `HTTPS` article and open `/articles/:id` offline | Clean prose and locally hosted `/api/v1/articles/assets/*` images render instantly with full 5-color highlighting |
| `QA-17` | Zero-Plaintext Vault | Enroll TOTP, save 10 recovery codes, upload `EPUB/PDF`, inspect disk, and hide browser tab | Server disk holds only `1 MiB` ciphertext chunks; hiding/leaving tab immediately zero-fills keys and re-locks the vault |
| `QA-18` | Mobile & Bilingual Fit | Test `390×844` portrait viewport across `zh-CN` / `en` and Paper / Night themes | Five-tab bottom bar (`Library/Articles/Discover/Notes/Settings`) docks cleanly with zero horizontal scroll scroll overflow |
