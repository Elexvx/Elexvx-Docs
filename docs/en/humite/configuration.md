---
title: Environment & Configuration Reference
description: Complete reference for Humite Docker Compose .env variables, Spring Boot runtime properties, 8 built-in AI providers, and dual instance encryption keys.
---

# Environment & Configuration Reference

Humite reads production settings from `.env` in the repository root when launched via Docker Compose, and also accepts environment variables mapped directly in `apps/server/src/main/resources/application.yml`. Run `docker compose up -d` after editing `.env` to apply changes; **never commit production passwords or encryption keys to Git**.

## 1. Docker Compose `.env` Variables

| Variable | Default | Purpose & Production Guidance |
| --- | --- | --- |
| `POSTGRES_DB` | `humite` | PostgreSQL database name created on initial volume bootstrap |
| `POSTGRES_USER` | `humite` | PostgreSQL database user |
| `POSTGRES_PASSWORD` | Placeholder | **Must change**: database password (changing `.env` later does not alter an already-initialized PostgreSQL volume) |
| `HUMITE_IMAGE` | `humite:local` | Container image tag shared by `app` and `worker` |
| `HUMITE_PULL_POLICY` | `build` | Compose pull/build policy (`build` for local source builds) |
| `HUMITE_HTTP_PORT` | `8080` | Host port mapping (use `127.0.0.1:8080` behind a local reverse proxy) |
| `HUMITE_PUBLIC_BASE_URL` | `http://localhost:8080` | Canonical external root URL used in recovery links and security checks |
| `HUMITE_SESSION_COOKIE_SECURE` | `false` | Adds `Secure` flag to `HUMITE_SESSION`; set `true` under HTTPS |
| `HUMITE_LIBRARY_MAIN` | `./data/library` | Host/NAS bind-mount source path mapped to `/library/main` |
| `HUMITE_LIBRARY_NAME` | `主书库` | Display name registered for the default library root |
| `HUMITE_UID` / `HUMITE_GID` | `1000` / `1000` | Numeric UID/GID of container processes; must have R/W access to `HUMITE_LIBRARY_MAIN` |
| `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` | Blank (auto-generated) | Stable 256-bit key encrypting AI provider API keys stored in PostgreSQL |
| `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` | Blank (auto-generated) | Stable 256-bit key encrypting TOTP secrets and Personal Vault `v3` server envelopes |
| `HUMITE_UPLOAD_MAX_FILE_SIZE` | `2147483648` | Max bytes per uploaded book file (`2 GiB`) |
| `HUMITE_UPLOAD_MAX_BATCH_FILES` | `20` | Max files queued in a single upload batch |
| `HUMITE_UPLOAD_RETENTION` | `24h` | Retention window before Worker cleans uncommitted `.humite-staging` sessions |
| `HUMITE_UPLOAD_MAX_COVER_SIZE` | `20971520` | Max bytes for custom cover uploads (`20 MiB`) |
| `HUMITE_METADATA_OPEN_LIBRARY_ENABLED` | `true` | Enables Open Library bibliographic lookup |
| `HUMITE_METADATA_GOOGLE_API_KEY` | Blank | Optional Google Books API key |
| `TZ` | `Asia/Shanghai` | Container timezone |

## 2. Direct Spring Boot Runtime Variables (`application.yml`)

- **Database & Server**: `HUMITE_API_PORT` (`8080`), `HUMITE_DATABASE_URL`, `HUMITE_DATABASE_USER`, `HUMITE_DATABASE_PASSWORD`, `HUMITE_DB_POOL_SIZE` (`10`), and `HUMITE_COOKIE_SECURE`.
- **Storage Paths & Caps**:
  - `HUMITE_STORAGE_ROOTS_0_NAME` / `HUMITE_STORAGE_ROOTS_0_PATH` (`/library/main`)
  - `HUMITE_CONTENT_STORAGE_PATH` (`/var/lib/humite/content`), `HUMITE_ARTICLE_STORAGE_PATH`, `HUMITE_VAULT_STORAGE_PATH` (Vault object limit fixed at `100 MiB`, `1 MiB` chunks)
  - `HUMITE_FONT_STORAGE_PATH` (`/var/lib/humite/fonts`) & `HUMITE_FONT_MAX_FILE_SIZE` (`26214400` / `25 MiB`)
  - `HUMITE_KEY_STORAGE_PATH` (`/var/lib/humite/keys`)
- **AI Controls & 8 Built-In Providers**:
  - Global toggles: `HUMITE_AI_ENABLED`, `HUMITE_AI_AUTO_MATCH`, `HUMITE_AI_MAX_CANDIDATES`, `HUMITE_AI_TIMEOUT`.
  - Built-in provider prefixes: `OPENAI`, `DEEPSEEK`, `ZHIPU`, `QWEN`, `SILICONFLOW`, `ANTHROPIC`, `GEMINI`, and `OLLAMA`. Each supports `HUMITE_AI_<PROVIDER>_ENABLED`, `_BASE_URL`, `_API_KEY`, and `_MODEL`. Settings saved via `/settings#services/ai` are encrypted in `ai_provider_settings` and override environment defaults.

## 3. Dual Encryption Keys: Separation & Backup Mandate

Humite isolates two distinct symmetric instance keys that **must never be swapped or lost**:

1. **`HUMITE_AI_SETTINGS_ENCRYPTION_KEY`**: Encrypts LLM provider credentials in `ai_provider_settings`. If lost, administrators must re-enter AI API keys.
2. **`HUMITE_TWO_FACTOR_ENCRYPTION_KEY`**: Encrypts user TOTP secrets (`two_factor_credentials`) and Personal Vault 32-byte master key envelopes (`personal_vault.access_key_ciphertext` under `VaultKeyCipher` domain `humite:vault:content-key:v1` + legacy `silvae:vault:content-key:v1`). **Losing this key without a backup permanently prevents unsealing existing Vault master keys.**

When omitted from `.env`, the container entrypoint generates persistent key files inside `/var/lib/humite/keys` (`humite-data` volume). Always back up both `.env` and `humite-data/keys` in lockstep with your PostgreSQL dumps (see [Backup & Recovery](operations.md)).
