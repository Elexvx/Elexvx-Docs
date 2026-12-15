---
title: Upgrade Engine Internals & Legacy Compatibility (Engineering)
description: "Humite v1.0.0 engineering upgrade specification: SystemUpdateService check states, system_upgrade_jobs state machine, Flyway forward-only rules, and legacy Silvae compatibility."
---

This **Engineering Reference** explains the `updates` subsystem introduced in `V10__system_updates.sql`, production Docker rolling-update rules, and backward compatibility with legacy `Silvae` installations.

## 1. Online Update Detection & Upgrade Job State Machine (`V10`)

- **Runtime Detection**: `SystemUpdateService` detects whether the server is running inside `DOCKER` or a `LOCAL` host process and exposes capability metadata on `GET /api/v1/system-updates/status`.
- **Release Channels & Cadence**: Supports `STABLE` (filters out pre-releases) and `PRERELEASE` channels, configurable `1–168` hour background polling, per-version dismissal (`POST /api/v1/system-updates/dismiss`), and classified upstream check states (`IDLE`, `UP_TO_DATE`, `UPDATE_AVAILABLE`, `RATE_LIMITED`, `TIMEOUT`, `UNAVAILABLE`, `INVALID_RESPONSE`).
- **Upgrade Job Lifecycle (`system_upgrade_jobs`)**:
  `PENDING` → `CHECKING` → `PULLING` → `APPLYING` → `RESTARTING` → `SUCCEEDED` / `FAILED` / `BLOCKED`.
  Inside isolated Docker containers without host updater privileges, the service safely reports restricted mode and renders copyable host `docker compose` commands in the UI.

## 2. Production Rolling Upgrade & Rollback Rules

1. Snapshot PostgreSQL (`pg_dump -Fc`), `humite-data`, and `.env` prior to pulling new images.
2. Pull and recreate `app` and `worker`:
   ```bash
   docker compose pull app worker
   docker compose up -d app worker
   ```
3. On startup, `app` acquires a PostgreSQL Flyway advisory lock, applies pending `V*__*.sql` scripts, verifies historical checksums, and opens `/actuator/health/readiness`.
4. **Rollback Boundary**: Because Flyway migrations are forward-only, rolling back across a release that applied new schema versions requires restoring the paired pre-upgrade `pg_dump` snapshot alongside `humite-data`.

## 3. Legacy `Silvae` Compatibility

- **Internal Managed Directories**: New writes target `.humite-trash`, `.humite-staging`, `.humite-versions`, `.humite-cache`, and `.humite-assets`, while `InternalPaths` keeps read compatibility and scan exclusions for legacy `.silvae-*` directories.
- **Vault Envelope Migration (`POST /api/v1/vault/key/migrate`)**: Upgrades legacy KDF key envelopes seamlessly upon verified 2FA unlock without re-uploading encrypted `1 MiB` chunks.
- **Google Books Removal (`V6`)**: Automatically cleans deprecated `GOOGLE_BOOKS` provider rows and cached lookups during migration, standardizing on `OPEN_LIBRARY` and `WIKIDATA`.
