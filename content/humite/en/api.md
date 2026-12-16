---
title: REST API Protocol, Auth, CSRF & RFC 9457 Error Contract
description: "Humite v1.0.0 (015539f) HTTP API architecture: 42 controllers and 221 OpenAPI 3.1 operations, HUMITE_SESSION cookie auth, double-submit CSRF tokens, Idempotency-Key headers, locale negotiation, and RFC 9457 Problem Details."
---

Every Humite REST endpoint is served same-origin under **`/api/v1`** and specified in **OpenAPI `3.1.0`** (download the complete specification at [`/humite-assets/openapi/humite-api.yaml`](/humite-assets/openapi/humite-api.yaml)).

## 1. 42 Controllers & 221 OpenAPI Endpoints Panorama

In **Humite `v1.0.0` (`015539f`)**, the HTTP layer comprises **41 REST `@RestController` classes** (**221 OpenAPI operations across 175 paths**), **`SpaForwardController`** (forwarding 39 client routes to `index.html`), and **`ApiExceptionHandler`**:

![Humite v1.0 Panorama of 42 Controllers and 221 Business HTTP Endpoints](/humite-assets/diagrams/api-panorama.svg)

## 2. Session Cookies, Double-Submit CSRF & Idempotency

### 1. `HUMITE_SESSION` Cookie Authentication
- Signing in via `POST /api/v1/auth/login` (plus `POST /api/v1/auth/login/two-factor/verify` when global login 2FA is active) issues `HUMITE_SESSION` with `HttpOnly; SameSite=Strict; Path=/` (and `Secure` when `HUMITE_COOKIE_SECURE=true`).
- Backed by PostgreSQL `spring_session` rows, surviving container restarts and honoring real-time `session_revocation` watermarks and `security_settings.max_session_minutes`.

### 2. Double-Submit Cookie CSRF (`X-XSRF-TOKEN`)
- Every state-changing request (`POST`, `PUT`, `PATCH`, `DELETE`) validates CSRF tokens.
- Clients obtain the token from `GET /api/v1/auth/csrf` (or the readable `XSRF-TOKEN` cookie) and send it via:
  ```http
  X-XSRF-TOKEN: <csrf-token-value>
  ```

### 3. `Idempotency-Key` & Optimistic `revision` Locking
- **Mutation Idempotency**: Upload session creation, draft commits, batch transfer jobs, and physical file operations accept `Idempotency-Key: <uuid>` to prevent duplicate execution across network retries.
- **Optimistic Concurrency**: Singleton settings (`site_settings`, `security_settings`, `role_permission_policy`, `ai_settings`, `advanced_settings`) and curated lists require the current integer `revision` in `PUT`/`PATCH` payloads, returning `409 Conflict` on concurrent edits.

## 3. Content Negotiation & Streaming Media Types

| Workflow | `Content-Type` | Protocol Behavior |
| --- | --- | --- |
| **Standard JSON CRUD** | `application/json` | UTF-8 JSON payloads with ISO-8601 UTC timestamps |
| **Online Book Streaming** | `application/epub+zip`, `application/pdf`, etc. | `GET /api/v1/books/{bookId}/content` supports `Range` headers and **`206 Partial Content`** byte-range streaming |
| **Binary Upload & Vault Chunks** | `application/octet-stream` / `multipart/form-data` | `PUT /api/v1/book-uploads/{id}/content` and `PUT /api/v1/vault/objects/{id}/chunks/{index}` stream raw bytes |
| **Streaming AI Responses** | `application/x-ndjson` | Line-delimited streaming chunks for low-latency AI enrichment |
| **Annotation Exports** | `.docx`, `.xlsx`, `.md`, `.csv` MIME types | `GET /api/v1/annotations/books/{bookId}/export/{format}` streams downloadable attachments |

## 4. Locale Negotiation & RFC 9457 Problem Details

Pass `X-Humite-Locale: en` or `X-Humite-Locale: zh-CN` (or standard `Accept-Language`) to localize API diagnostics. Every error response conforms to **RFC 9457 Problem Details** (`application/problem+json`) with a stable machine `code` and log-correlating `traceId`:

```json
{
  "type": "urn:humite:error:auth_required",
  "title": "Authentication required",
  "status": 401,
  "detail": "Please sign in first.",
  "code": "AUTH_REQUIRED",
  "traceId": "26b025cc-d0db-413b-9b63-c03161c824ca"
}
```

| HTTP Status | Representative `code` | Meaning & Client Recovery |
| --- | --- | --- |
| `400 Bad Request` | `VALIDATION_ERROR` / `INVALID_FORMAT` | Schema validation failure, unsupported format, or malformed archive |
| `401 Unauthorized` | `AUTH_REQUIRED` / `TWO_FACTOR_REQUIRED` | Missing/expired session or locked 5-minute Encrypted Vault window |
| `403 Forbidden` | `ACCESS_DENIED` / `CSRF_INVALID` / `MUST_CHANGE_PASSWORD` | Insufficient RBAC permission, missing `X-XSRF-TOKEN`, or pending temporary-password rotation |
| `404 Not Found` | `RESOURCE_NOT_FOUND` | Unknown entity ID or inaccessible private resource owned by another user |
| `409 Conflict` | `REVISION_CONFLICT` / `DUPLICATE_BOOK` / `FILE_LEASE_CONFLICT` | Stale `revision`, duplicate SHA-256 content, or active file lease lock |
| `410 Gone` | `UPLOAD_EXPIRED` | Expired draft upload session or expired 5-minute file preview token |
| `413 Payload Too Large` | `FILE_TOO_LARGE` | File exceeds `#advanced` book, cover, or font byte quota |
| `429 Too Many Requests` | `RATE_LIMITED` | Brute-force cooldown triggered on login or 2FA verification |
| `503 Service Unavailable` | `SETUP_REQUIRED` / `AI_UNAVAILABLE` | Initial `/setup` not yet completed, or upstream AI provider unreachable |

Continue to the complete 221-operation endpoint catalog: [API Endpoints Reference (221 Operations)](api-endpoints.md).
