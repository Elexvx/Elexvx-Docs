---
title: API Reference
description: Humite HTTP API protocol guide covering HUMITE_SESSION auth, CSRF handshake, optimistic revision locking, RFC 9457 ProblemDetail errors, and 11 controller domains.
---

# API Reference

All Humite HTTP endpoints live under `/api/v1`. Standard payloads use UTF-8 `application/json`, binary transfers (book uploads, fonts, covers, Vault chunks) stream raw bytes, and book reading endpoints support HTTP `Range` (`206 Partial Content`).

The server contains **48 Web controller classes**: **46 business controllers exposing 184 HTTP routes** (listed in full in [HTTP Endpoints](api-endpoints.md)), plus `SpaForwardController` (32 SPA GET routes) and `ApiExceptionHandler`.

![Humite HTTP API 11-Domain Controller Panorama](/humite-assets/diagrams/api-panorama.svg)

## 1. Authentication, CSRF & Concurrency

- **Session Cookie (`HUMITE_SESSION`)**: Humite uses stateful JDBC sessions (`HttpOnly=true, SameSite=Strict, Max-Age=30d`), not bearer JWTs or static API keys. Browser calls must be same-origin with `credentials: 'include'`.
  - Bootstrap & auth endpoints: `GET /auth/setup-status`, `POST /auth/setup` (one-time LAN Owner bootstrap), `POST /auth/login`, `GET /auth/session`, `GET /auth/permissions`, `POST /auth/logout`.
- **CSRF Double-Submit Handshake**: Before issuing mutating requests (`POST`/`PUT`/`PATCH`/`DELETE`)—and after login/logout transitions—call `GET /api/v1/auth/csrf`, read the **raw `XSRF-TOKEN` cookie value** from the cookie jar, and pass it in `X-XSRF-TOKEN` (note: Spring's SPA handler may mask the JSON body token, so non-browser HTTP clients should read the raw cookie value).
- **Optimistic Concurrency (`revision`)**: Mutable resources (books, articles, booklists, RBAC policy, site settings, reading positions, Vault state) carry monotonic `revision` integers. Stale writes return `409 REVISION_CONFLICT`; re-fetch and merge before retrying.
- **Idempotency (`Idempotency-Key`)**: `POST /api/v1/file-operations` requires an `Idempotency-Key` header bound per operator to the exact `previewToken` and `expectedFingerprint`.

## 2. RFC 9457 `ProblemDetail` Error Contract

Errors return `Content-Type: application/problem+json`:

```json
{
  "type": "urn:humite:error:REVISION_CONFLICT",
  "title": "Conflict",
  "status": 409,
  "detail": "Resource revision does not match current state.",
  "code": "REVISION_CONFLICT",
  "traceId": "8f3c9b12a4e04d71"
}
```

Branch client logic strictly on `status` and `code` (never on localized `detail` strings). Unexpected `5xx` errors mask internal stack traces while returning `traceId` (and `X-Request-ID`) for server log correlation.

## 3. 11 Controller Domain Groups

| Domain | Prefix Examples | Access & Contract Notes |
| --- | --- | --- |
| **1. Auth & 2FA** | `/auth/*`, `/auth/two-factor/*` | Login/recovery, profile, TOTP enrollment (10 recovery codes), and 5m Vault session window (`/verify`, `/renew`, `/lock`, `/reset`) |
| **2. Users, Sessions & RBAC** | `/users/*`, `/role-permissions`, `/sessions/*`, `/audit-events` | User provisioning, session revocation, audit logs; RBAC matrix & Owner account locked to `OWNER` |
| **3. Public Showcase** | `/display-books/*`, `/categories`, `/booklists` | Anonymous reads filtered by `display_catalog_entries` and public booklists |
| **4. Catalog & Reader** | `/books/*` | Metadata, covers, EPUB/PDF `Range` byte streams, `reading_positions`, and `reading_time_daily` |
| **5. Streaming Upload** | `/book-uploads/*` | `precheck` (`<= 20` files, `<= 2 GiB`), session creation, `PUT /content`, public/AI candidate match, cover upload, atomic `commit` |
| **6. Roots, File Ops & Trash** | `/library-roots/*`, `/file-operations/*`, `/recycle-bin/*` | Scan triggers, 5m preview + queued Worker tasks, restore, and `OWNER`-only permanent `purge` |
| **7. Annotations & Posts** | `/annotations/*`, `/reading-posts/*`, `/reading-overview`, `/reading-stats` | Strictly isolated to the authenticated `user_id` |
| **8. Articles & Collections** | `/articles/*`, `/article-collections/*` | SSRF-guarded URL capture, inline Markdown updates (`revision`), and collections |
| **9. Personal Vault (`v3`)** | `/vault/*` | Requires `vault.*` + active TOTP window; `/vault/key/open`, `/vault/key/migrate`, and `1 MiB` ciphertext chunks (`Cache-Control: no-store`) |
| **10. Knowledge & Terms** | `/knowledge/*`, `/metadata-terms/*`, `/ai/*` | Evidence-backed Knowledge Graph, Thema 1.6 AI classification, term normalization (`sourceType=BOOK` on `/ai/assistance` returns `410 BOOK_AI_DISABLED`) |
| **11. Site & External Services** | `/site-settings`, `/security-settings`, `/reader-fonts/*`, `/metadata-providers/*`, `/mail/*` | Custom fonts (`<= 25 MiB`), 8 AI providers, metadata cache, and Owner-only branding/security/SMTP |

## 4. OpenAPI Specification & Generated Client

<a href="/humite-assets/openapi/humite-api.yaml" download>Download OpenAPI 3 YAML (humite-api.yaml)</a>

`docs/openapi/humite-api.yaml` (108 path keys) drives `pnpm generate:client` (`apps/web/src/generated/humite-api`), while streaming uploads, Vault chunk transfers, and newer endpoints are called through `apps/web/src/api/client.ts`, `binary-upload.ts`, and `features/*/api.ts`. Always consult [HTTP Endpoints](api-endpoints.md) for the complete 184-route runtime surface.
