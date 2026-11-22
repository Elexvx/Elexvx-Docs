---
title: Troubleshooting & Error Codes
description: Diagnose startup, NAS library scanning, streaming uploads, legacy CID PDFs, Personal Vault encryption, reverse proxy issues, and RFC 9457 error codes.
---

# Troubleshooting & Error Codes

Humite returns structured **RFC 9457 (`application/problem+json`)** responses containing HTTP `status`, `code` (`urn:humite:error:<code>`), `detail`, and `traceId` (mirrored in `X-Request-ID`). Combine the browser Network tab's `code` + `traceId` with `docker compose logs app worker` for rapid root-cause isolation.

## 1. Startup, Database & Bootstrap

| Symptom | Typical Cause | Resolution |
| --- | --- | --- |
| `app` restarts with DB auth or connection errors | `postgres` still starting, or `POSTGRES_PASSWORD` in `.env` differs from the password initialized inside `humite-postgres` | Check `docker compose ps` and `docker compose logs postgres`. Restore the original password in `.env` (never delete existing volumes to retry). |
| `FlywayValidateException` on startup | Connected a pre-consolidation or manually altered schema whose checksum differs from consolidated `V1__initial_schema.sql` | **Do not run `flyway repair` blindly.** Back up immediately and align the schema on an isolated staging copy ([Upgrading](upgrading.md)). |
| `/setup` returns `403` or redirects to `/login` | An `OWNER` account already exists, or the request came from an untrusted external network | Sign in at `/login`; initial `/setup` runs only once before an Owner exists and expects local/LAN access. |

## 2. Library Scanning, Uploads & File Tasks

| Symptom | Typical Cause | Resolution |
| --- | --- | --- |
| Library scan finds 0 new books | Wrong `HUMITE_LIBRARY_MAIN` mount, UID/GID (`1000`) lacks read permission, or files sit inside `.humite-*` / `.silvae-*` hidden folders | Check `/settings#catalog/library-roots` online status, align `HUMITE_UID`/`HUMITE_GID` with host file ownership, and place `.epub`/`.pdf` files in regular folders. |
| Large upload fails with `413` or proxy timeout | Reverse proxy `client_max_body_size` is too small or proxy request buffering timed out | Set `client_max_body_size 2100m;` and `proxy_request_buffering off;` in Nginx ([Deployment](deployment.md)). |
| Upload rejected as duplicate (`409`) | Exact file SHA-256 already claimed in `book_content_claims` | The identical file bytes are already in your catalog; open the existing book entry instead of re-uploading. |
| Rename / metadata writeback fails (`409` or `FAILED`) | 5-minute `previewToken` expired, file changed on disk after preview, active 30s `file_leases` lock, or read-only NAS mount | Inspect `errorCode` in `/settings#catalog/operations`, fix permissions if needed, and run a fresh preview before resubmitting. |

## 3. Reader, Fonts, 3D Ming Library & External Services

| Symptom | Typical Cause | Resolution |
| --- | --- | --- |
| Garbled copied text or empty AI quote sample on older Chinese PDFs | Legacy PDF embeds broken CID fonts lacking a valid Unicode `ToUnicode CMap` | Visual page rendering in PDF.js remains unaffected, while text extraction depends on embedded Unicode maps; replace with an OCR/Unicode-mapped PDF if text selection is needed. |
| Custom reader font upload returns `400` | File is not a valid `.woff2`/`.ttf`/`.otf` binary or exceeds `25 MiB` (`HUMITE_FONT_MAX_FILE_SIZE`) | Convert to `.woff2` and re-upload in `/settings#services/reader-fonts`. |
| 3D Ming Library (`/virtual-library`) hidden or blank | Disabled in `#services/personalization`, role lacks `virtual.view`, or browser WebGL hardware acceleration is off | Verify site toggle, role permission, and browser WebGL support. |
| Book AI chat returns `410 BOOK_AI_DISABLED` | Free-form Q&A on `SourceType.BOOK` is intentionally disabled by product policy | Expected boundary—use upload AI match, Thema classification, or Knowledge Graph generation instead. |
| Web capture rejects internal URL | SSRF protection blocks loopback (`localhost`/`127.0.0.1`), RFC 1918 private IPs, and link-local addresses | Capture public `http(s)` URLs only, or create a Markdown article directly for internal notes. |
| Recovery email never arrives | Incorrect SMTP port/TLS mode, invalid credentials, or `HUMITE_PUBLIC_BASE_URL` still set to `localhost` | Send a live test message in `/settings#services/mail` and verify `HUMITE_PUBLIC_BASE_URL`. |

## 4. Personal Vault (`v3`) & 2FA

| Symptom | Typical Cause | Resolution |
| --- | --- | --- |
| Vault locks immediately when switching tabs | Intentional auto-lock on `visibilitychange` / `pagehide` | Re-enter your 6-digit TOTP code on `/vault` to open a fresh 5-minute window (auto-renewed every 60s while visible). |
| `409 VAULT_LEGACY_KEY_REQUIRED` | Vault still uses legacy v1 (passphrase) or v2 (browser IndexedDB) key wrapping | Open `/vault` in the **original browser** where it was created (do not clear site storage) and run the guided `/api/v1/vault/key/migrate` upgrade. |
| `500` unseal failure even with valid TOTP | `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` (or `/var/lib/humite/keys`) was changed or lost | Restore the original `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` / `keys/` directory from backup immediately. |

## 5. Common RFC 9457 Error Codes

| HTTP Status | Example `code` | Meaning & Client Action |
| --- | --- | --- |
| `400` | `VALIDATION_ERROR` / `INVALID_FILE_FORMAT` | Malformed request body, invalid path, or unsupported file magic header |
| `401` | `UNAUTHENTICATED` | Missing, expired, or revoked `HUMITE_SESSION`; sign in again |
| `403` | `ACCESS_DENIED` / `CSRF_INVALID` / `TWO_FACTOR_REQUIRED` | Missing RBAC permission, stale `X-XSRF-TOKEN` (re-fetch `GET /api/v1/auth/csrf`), or locked TOTP window |
| `404` | `RESOURCE_NOT_FOUND` | Target item does not exist or belongs to another user's private scope |
| `409` | `REVISION_CONFLICT` / `FINGERPRINT_MISMATCH` / `DUPLICATE_BOOK_CONTENT` / `VAULT_LEGACY_KEY_REQUIRED` | Optimistic lock mismatch, changed file SHA-256, duplicate book bytes, or legacy Vault migration needed |
| `410` | `BOOK_AI_DISABLED` / `PREVIEW_EXPIRED` | Disabled book chat endpoint or expired 5-minute file preview token |
| `413` | `PAYLOAD_TOO_LARGE` | Exceeded book (`2 GiB`), Vault (`100 MiB`), font (`25 MiB`), or cover (`20 MiB`) limit |

> **Log Redaction**: Always strip `HUMITE_SESSION` cookies, passwords, TOTP recovery codes, `.env` keys, and private content before sharing logs or HAR captures.
