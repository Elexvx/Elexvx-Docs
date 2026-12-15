---
title: HTTP API Protocol Specification (Engineering)
description: "Humite v1.0.0 HTTP API protocol guide: HUMITE_SESSION SameSite=Strict cookies, double-submit CSRF, X-Humite-Locale negotiation, Login & Vault 2FA challenges, optimistic concurrency revisions, NDJSON streams, Range streaming, and localized RFC 9457 ProblemDetail errors."
---

This **Engineering Reference** defines the transport conventions shared across Humite's REST and streaming endpoints. See [Full HTTP Endpoints Inventory (204 Routes)](api-endpoints.md) for every route, [RBAC Permissions Reference (62 Codes)](permissions.md) for fine-grained capability codes, and `/humite-assets/openapi/humite-api.yaml` for the full OpenAPI 3.1 specification.

![Humite HTTP API Panorama](/humite-assets/diagrams/api-panorama.svg)

## 1. Namespace, Content Types & Locale Negotiation

- **Prefix**: All business endpoints mount under `/api/v1/` (alongside `/robots.txt` and `/actuator/**`).
- **Media Types**:
  - Standard payloads: `application/json; charset=utf-8`
  - Error payloads: `application/problem+json` (RFC 9457, with localized `detail` text)
  - Live article fetch/import streams: `application/x-ndjson`
  - Cover uploads: `image/webp` (`<= 20 MiB`)
  - Book & font byte streams: HTTP `Range` (`206 Partial Content`)
- **Request Locale Precedence (`RequestLocaleResolver`)**:
  `HumiteLocaleFilter` resolves response and error localization (`zh-CN` or `en`) in strict order:
  1. Authenticated user's persisted `app_users.preferred_language` (`PUT /api/v1/auth/preferences`);
  2. Explicit `X-Humite-Locale: zh-CN | en` header;
  3. `Accept-Language` quality weights;
  4. `site_settings.default_language`;
  5. Fallback `zh-CN`.

## 2. Session Cookies & Double-Submit CSRF

1. **Session Cookie (`HUMITE_SESSION`)**: Backed by Spring Session JDBC (`HttpOnly`, `SameSite=Strict`, `Max-Age=30d`, plus `Secure` when `HUMITE_COOKIE_SECURE=true`), governed by `max_session_minutes` (`5–43200` min) and `session_revocation`.
2. **CSRF Handshake**: Call `GET /api/v1/auth/csrf` to obtain the `XSRF-TOKEN` cookie (`Path=/`), and send its exact value in the `X-XSRF-TOKEN` header on every `POST`, `PUT`, `PATCH`, and `DELETE` call.

## 3. Login Two-Factor (`V11`) & Encrypted Vault 2FA Flows

Enrollment generates **10 one-time 32-character hex recovery codes** and enforces an 8-attempt / 5-minute verification rate-limit window:
- **Login 2FA (`/api/v1/auth/login/two-factor/**`)**: When `login_two_factor_enabled = true`, `POST /api/v1/auth/login` establishes a challenge session requiring either `POST /api/v1/auth/login/two-factor/verify` (6-digit TOTP or 32-char backup code) or first-time enrollment (`/enrollment` → `/confirm`, returning **10** backup codes; `/cancel` aborts cleanly).
- **Encrypted Vault 2FA (`/api/v1/auth/two-factor/**` & `/api/v1/vault/**`)**: Requires an independent 5-minute sliding verification window (`POST /api/v1/auth/two-factor/verify`) bound to `userId | credentialVersion | policyRevision | expiry`, renewed every 60s via `/renew` and invalidated immediately via `/lock` when leaving `/vault`.

## 4. Optimistic Concurrency (`revision`) & Two-Phase File Operations

- **Optimistic Locking**: Settings and metadata endpoints return an integer `revision` that must be echoed back on `PUT` / `PATCH`; stale revisions fail safely with `409 Conflict`.
- **Controlled File Operations**: Clients must call `POST /api/v1/file-operations/preview` to obtain a 5-minute SHA-256 snapshot `previewToken` before submitting `POST /api/v1/file-operations`.
- **AI Assistance Scope**: `POST /api/v1/ai/assistance` supports note polishing (`NOTE_DRAFT`) and essay writing assistance; open-ended whole-book Q&A (`BOOK`) is intentionally disabled and returns `410 Gone` (`BOOK_AI_DISABLED`).

## 5. RFC 9457 Error Status Codes

| Status | Meaning | Recommended Client Handling |
| --- | --- | --- |
| `400 Bad Request` | Validation failure, password policy violation, unsupported file format, or non-HTTPS clip URL | Highlight offending form field with localized `detail` |
| `401 Unauthorized` | Unauthenticated, expired, or revoked session | Queue unsynced reading progress locally and redirect to `/login` |
| `403 Forbidden` | Missing/stale `X-XSRF-TOKEN`, missing RBAC permission code, pending password change, or locked Vault window | Refresh `/api/v1/auth/csrf` or prompt 2FA unlock |
| `404 Not Found` | Missing entity or another user's private resource | Render not-found empty state |
| `409 Conflict` | `revision` mismatch, duplicate SHA-256 upload, drifted file hash, or active reader lease | Reload current state or regenerate preview |
| `410 Gone` | Expired 5-minute file preview token or `BOOK_AI_DISABLED` | Request a fresh preview |
| `413 Payload Too Large` | Exceeded size cap (`> 2 GiB` book, `> 100 MB` vault item, `> 25 MB` font, `> 20 MiB` cover, `> 5 MB` image) | Display size limit notice |
| `429 Too Many Requests` | Auth/2FA rate limit (8 attempts / 5m) or upstream GitHub API rate limit | Back off until reset timestamp |
