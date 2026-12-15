---
title: Environment Variables & Runtime Configuration (Engineering)
description: Humite v1.0.0 engineering configuration dictionary covering .env and compose.yaml variables, api/worker profiles, HikariCP, automatic dual 256-bit master keys, 8 AI providers, and upload limits.
---

This **Engineering Reference** documents every runtime variable supported by `compose.yaml`, `.env.example`, `docker/entrypoint.sh`, and `apps/server/src/main/resources/application.yml`.

## 1. Core `.env` & Container Variables

| Variable | Default | Scope | Description & Constraints |
| --- | --- | --- | --- |
| `SPRING_PROFILES_ACTIVE` | `api` / `worker` | Container internal | Selects HTTP API serving role (`api`) vs. background job processor (`worker`) |
| `HUMITE_HTTP_PORT` | `8080` | Host port mapping | External HTTP port mapped to `app` container `HUMITE_API_PORT` (`8080`) |
| `HUMITE_PUBLIC_BASE_URL` | `http://localhost:8080` | `app` + `worker` | Public origin used in password-recovery email callback links |
| `HUMITE_LIBRARY_MAIN` | `./data/library` | Host bind source | Host ebook directory mounted at `/library/main` (`HUMITE_STORAGE_ROOTS_0_PATH`) in both `app` and `worker` |
| `HUMITE_LIBRARY_NAME` | `主书库` | `app` + `worker` | Display name of the primary library root (`HUMITE_STORAGE_ROOTS_0_NAME`) |
| `HUMITE_UID` / `HUMITE_GID` | `1000` / `1000` | `app` + `worker` | Container process UID/GID; align with NAS shared-folder ownership |
| `POSTGRES_DB` / `POSTGRES_USER` | `humite` / `humite` | `postgres` + app | PostgreSQL 18 database and user (`compose.yaml` wires `HUMITE_DATABASE_URL` & `HUMITE_DATABASE_USER`) |
| `POSTGRES_PASSWORD` | **Required** (auto-set by `deploy.sh`) | `postgres` + app | Strong PostgreSQL password (`compose.yaml` fails fast when empty; wires `HUMITE_DATABASE_PASSWORD`) |
| `HUMITE_DB_POOL_SIZE` | `16` | `app` + `worker` | Maximum HikariCP connection pool size (`minimum-idle=2`) |
| `HUMITE_COOKIE_SECURE` (`HUMITE_SESSION_COOKIE_SECURE`) | `false` | `app` | Marks `HUMITE_SESSION` (`HttpOnly`, `SameSite=Strict`) cookies `Secure` (`true` behind HTTPS; `false` over plain LAN HTTP) |
| `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` | Auto-generated & persisted | `app` + `worker` | **256-bit instance key** protecting TOTP secrets and Encrypted Vault key envelopes. Auto-generated (`openssl rand -hex 32`) into `.env` by `deploy.sh`, or persisted automatically in `/var/lib/humite/keys/two-factor-encryption-key` by `entrypoint.sh` if blank. Never erase or rotate once Vault objects exist |
| `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` | Auto-generated & persisted | `app` + `worker` | **256-bit symmetric key** encrypting stored AI provider API keys and SMTP credentials (`/var/lib/humite/keys/ai-settings-encryption-key`) |
| `HUMITE_FONT_STORAGE_PATH` / `HUMITE_CONTENT_STORAGE_PATH` / `HUMITE_KEY_STORAGE_PATH` | `/var/lib/humite/{fonts,content,keys}` | `app` + `worker` | Internal persistent subdirectories inside the `humite-data` volume |
| `HUMITE_UPLOAD_MAX_FILE_SIZE` / `HUMITE_UPLOAD_MAX_BATCH_FILES` / `HUMITE_UPLOAD_RETENTION` / `HUMITE_UPLOAD_MAX_COVER_SIZE` | `2147483648` (`2 GiB`) / `20` / `24h` / `20971520` (`20 MiB`) | `app` + `worker` | Streaming ebook upload caps, staging draft TTL, and cover upload size limit |
| `HUMITE_METADATA_OPEN_LIBRARY_ENABLED` | `true` | `app` + `worker` | Enables Open Library lookups by default on initial bootstrap |
| `HUMITE_IMAGE` / `HUMITE_UPDATES_*` | `ghcr.io/johntao2004/humite:latest` / `johntao2004/Humite` | `app` | Container image repository and GitHub Release check coordinates (`HUMITE_UPDATES_GITHUB_TOKEN`, `HUMITE_UPDATES_UPGRADE_MODE=auto`) |
| `TZ` | `Asia/Shanghai` | Stack-wide | Container and database timezone |

## 2. Initial AI Defaults (Overridable Live in `/settings#services/ai`)

| Variable | Default | Description |
| --- | --- | --- |
| `HUMITE_AI_ENABLED` | `false` | Initial global AI enable flag |
| `HUMITE_AI_AUTO_MATCH` | `true` | Allow AI fallback when Open Library / Wikidata return no high-confidence match |
| `HUMITE_AI_MAX_CANDIDATES` | `4` | Candidate limit (`1–10`) |
| `HUMITE_AI_TIMEOUT` | `20s` | Upstream provider request timeout (`5–120` seconds in UI) |

## 3. Built-In AI Provider Adapters (8 Providers)

`humite.ai.providers` preconfigures **OpenAI (`openai`)**, **DeepSeek (`deepseek`)**, **Zhipu AI (`zhipu`)**, **Qwen (`qwen`)**, **SiliconFlow (`siliconflow`)**, **Anthropic (`anthropic`)**, **Google Gemini (`gemini`)**, and **Ollama (`ollama` — use `http://host.docker.internal:11434/v1` from inside Docker)**. Provider API keys are encrypted at rest in `ai_provider_settings`.

## 4. Enforced Resource Limits & Health Probes

- **Book Uploads**: Max **20 files/batch**, max **`2 GiB`/file** (`.epub` / `.pdf`), max **`20 MiB`** custom cover upload.
- **Reader Fonts**: `WOFF2`, `WOFF`, `TTF`, `OTF` up to **`25 MiB`/font**.
- **Article Clipping**: Up to **20 public `HTTPS` URLs** per NDJSON stream (blocks private/loopback/link-local IPs against SSRF); manual import allows up to **40 images** (`<= 5 MB`/image).
- **Encrypted Vault**: Up to **`100 MB`/book**, **`1 MiB` `AES-256-GCM` chunks**, 10-minute QR enrollment TTL, 8-attempt / 5-minute verification rate limit, 5-minute sliding unlock window (60s auto-renew).
- **File Leases & Retention**: **5-minute** preview snapshot TTL, **30-second** worker file lease, **30-day** `.humite-trash` and `.humite-versions` retention, **1-minute** incremental root scan (`batch-size=500`).
- **Actuator Endpoints**: Exposes `health` (`/actuator/health/liveness`, `/actuator/health/readiness`), `info`, `metrics`, and `prometheus`.
