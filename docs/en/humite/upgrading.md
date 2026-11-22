---
title: Upgrading & Legacy Compatibility
description: Upgrade Humite safely, understand the consolidated V1__initial_schema.sql baseline (f23284c), and reuse legacy Silvae volumes, folders, and encrypted Vault data.
---

# Upgrading & Legacy Compatibility

This guide covers both **routine Humite rolling updates** and **lossless migration from earlier `Silvae`-branded deployments** to the current `Humite` baseline (`f23284c`).

> **Golden Rule**: Never run search-and-replace across PostgreSQL dumps, NAS book files, or ciphertext directories, and never run `docker compose down -v`. Humite preserves read compatibility for legacy directories, embedded metadata extensions, and Vault ciphertexts in application code.

## 1. Routine Humite Rolling Updates

For instances already initialized on the current `Humite` baseline:

1. Run a quiesced backup of PostgreSQL, `humite-data`, `.env`, and your library ([Backup & Recovery](operations.md)).
2. Compare `.env` against `.env.example` and [Configuration Reference](configuration.md).
3. Rebuild and restart services without `-v`:
   ```sh
   docker compose up -d --build
   docker compose logs -f app worker
   ```
4. Confirm `http://localhost:8080/actuator/health/readiness` returns `UP`.

## 2. Consolidated Schema Baseline (`V1__initial_schema.sql`)

At commit `f23284c`, Flyway migrations were consolidated into a single immutable baseline file `apps/server/src/main/resources/db/migration/V1__initial_schema.sql` (1,554 lines defining **69 tables** plus functions `humite_bump_catalog_revision` and `humite_claim_book_content`; there is no separate `V2__humite_brand.sql`):

- **Fresh Deployments**: Flyway applies `V1__initial_schema.sql` cleanly on first startup.
- **Pre-Consolidation or Legacy `Silvae` Databases**: If an older database has a different `flyway_schema_history` checksum or split migration history, Flyway will halt startup rather than risking silent schema drift. **Never run `flyway repair` blindly**—rehearse schema/data alignment on a cloned staging database copy first before switching production traffic.

## 3. Binding Existing Docker Volumes from `Silvae`

Because the default Compose project name changed from `silvae` to `humite`, starting Compose without mapping external volumes would create empty `humite_*` volumes while leaving your real data untouched in `silvae_*` volumes.

1. List actual volume names with `docker volume ls`.
2. Copy your existing `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `HUMITE_LIBRARY_MAIN`, and both encryption keys into `.env` (editing `.env` does not change credentials inside an existing PostgreSQL volume).
3. Create `docker/compose.existing-volumes.yaml`:

```yaml
volumes:
  humite-data:
    external: true
    name: REPLACE_WITH_EXISTING_APP_DATA_VOLUME
  humite-postgres:
    external: true
    name: REPLACE_WITH_EXISTING_POSTGRES_VOLUME
```

4. Inspect the resolved config and launch after staging verification:

```sh
docker compose -f compose.yaml -f docker/compose.existing-volumes.yaml config
docker compose -f compose.yaml -f docker/compose.existing-volumes.yaml up -d --build
```

For bare-metal local installs that stored private files in `$HOME/.silvae/content`, set `HUMITE_CONTENT_STORAGE_PATH` explicitly to that directory and map all `SILVAE_*` variables to `HUMITE_*`.

## 4. Built-In Backward Compatibility Matrix

| Boundary | New Writes (`Humite`) | Legacy Read Support (`Silvae`) | Operational Rule |
| --- | --- | --- | --- |
| **Managed Library Folders** | `.humite-assets`, `.humite-staging`, `.humite-trash`, `.humite-versions` | Scanners ignore both `.humite-*` and `.silvae-*`; covers, recycle-bin restores, and file versions read existing `.silvae-*` relative paths seamlessly | **Do not rename existing `.silvae-*` folders**, as database rows store relative paths |
| **EPUB / PDF Embedded Extensions** | Writes `humite` metadata namespace | Readers parse both `humite` and historical `silvae` extension fields | No bulk file rewrite needed |
| **Vault Server Key Envelope** | `VaultKeyCipher` seals with `humite:vault:content-key:v1` | Automatically falls back to `silvae:vault:content-key:v1` for existing rows | Keep `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` unchanged |
| **Vault Browser Chunk Format** | Preserves immutable AAD `silvae:vault:chunk:v1:<id>:<index>:<count>:<size>` | Persistent chunk AAD, HKDF info strings, and legacy IndexedDB store names remain fixed binary format identifiers so existing ciphertexts decrypt losslessly | Never modify ciphertext chunks |
| **Legacy v1/v2 Vault Upgrade** | `v3 two-factor` server envelope | Returns `409 VAULT_LEGACY_KEY_REQUIRED` and guides one-click migration via `POST /api/v1/vault/key/migrate` on the original browser | Keep original browser IndexedDB until migrated |
| **Session Cookie & Local Prefs** | `HUMITE_SESSION` cookie & `humite.*` localStorage keys | Users sign in once after upgrade; server-side progress and notes remain intact | Update cookie allowlists in custom proxies if any |

## 5. Rollback Discipline

If an upgrade rehearsal or cutover encounters issues, stop `app` and `worker` immediately and restore the matching pre-upgrade PostgreSQL dump, `humite-data` archive, library snapshot, and `.env` onto clean targets before starting the prior image.
