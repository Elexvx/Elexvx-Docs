---
title: Backup, Recovery & Routine Operations
description: Perform consistent backups and disaster recovery across PostgreSQL 18, humite-data (keys, articles, fonts, vault), and NAS library mounts.
---

# Backup, Recovery & Routine Operations

Humite state spans multiple persistence zones. **A PostgreSQL dump alone is never a complete backup**—without the matching encryption keys, offline article assets, Vault ciphertexts, and NAS library files, restored instances will lose custom fonts, article illustrations, or permanently lock Personal Vault envelopes.

## 1. Four Persistence Zones

| Zone | Default Location | Critical Contents | Impact if Lost |
| --- | --- | --- | --- |
| **PostgreSQL 18** | Volume `humite-postgres` (export via `pg_dump -Fc`) | All 69 tables: catalog, taxonomy, users, 60 RBAC rules, reading positions/time, annotations, reviews, Vault envelopes, and task queues | Complete loss of catalog, accounts, marginalia, and state |
| **App Data Volume** | Volume `humite-data` (`/var/lib/humite`) | `keys/` (auto-generated AI & 2FA/Vault keys), `content/articles/`, `content/vault/` (`1 MiB` AES-256-GCM chunks), and `fonts/` | **Permanent Vault lock**, broken 2FA, missing offline images & reader fonts |
| **NAS Library Mount** | `HUMITE_LIBRARY_MAIN` (`/library/main`) | Original EPUB/PDF files plus `.humite-assets`, `.humite-staging`, `.humite-trash`, `.humite-versions` (and legacy `.silvae-*`) | Books, covers, recycle bin items, and pre-writeback versions unavailable |
| **Environment Secrets** | Host `.env` | Explicit `HUMITE_AI_SETTINGS_ENCRYPTION_KEY`, `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`, DB credentials, and mount paths | Encrypted DB fields and Vault envelopes unrecoverable if external keys are lost |

> **Legacy Vault Note**: If any user has not yet migrated an older browser-keyed Vault (v2 IndexedDB) to `v3 two-factor`, preserve that original browser's site data until migration completes.

## 2. Quiesced Consistent Backup Procedure

Stop `app` and `worker` briefly during a maintenance window so no file move or Vault chunk write straddles the snapshot:

```sh
mkdir -p backups
docker compose stop app worker

# 1. Logical custom-format PostgreSQL dump (never tar a live PG data directory)
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  > backups/humite-db.dump

# 2. Archive application volume (confirm exact volume name via `docker volume ls` first)
docker run --rm -v humite_humite-data:/source:ro -v "$PWD/backups:/backup" \
  alpine tar -C /source -czf /backup/humite-data.tar.gz .

# 3. Archive physical library directory (includes hidden .humite-* folders)
tar -C /path/to/library -czf backups/humite-library.tar.gz .

docker compose start worker app
```

Store `humite-db.dump`, `humite-data.tar.gz`, `humite-library.tar.gz`, and an encrypted copy of `.env` on independent storage with restricted read permissions.

## 3. Clean-Target Disaster Recovery

Always restore into an **isolated, empty PostgreSQL database and empty target directories** rather than overwriting a populated production database in place:

```sh
# 1. Start empty postgres container and keep app/worker stopped
docker compose up -d postgres
docker compose stop app worker

# 2. Restore PostgreSQL dump
cat backups/humite-db.dump | docker compose exec -T postgres \
  sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner'

# 3. Restore application data volume and library mount
docker run --rm -v humite_humite-data:/restore -v "$PWD/backups:/backup:ro" \
  alpine tar -C /restore -xzf /backup/humite-data.tar.gz

tar -C /path/to/restored-library -xzf backups/humite-library.tar.gz

# 4. Bring worker and app online
docker compose up -d worker app
```

## 4. Quarterly Recovery Drill & Maintenance Habits

- **Verify Restores End-to-End**: Spin up an isolated Compose project (`docker compose -p humite-drill ...`) and verify `/actuator/health/readiness`, Owner sign-in, EPUB/PDF reading + highlights, offline article images, custom fonts, and TOTP Personal Vault decryption.
- **Monitor Queues & Recycle Bin**: Uncommitted uploads in `.humite-staging` expire after `24h` (`HUMITE_UPLOAD_RETENTION`), whereas `.humite-trash` and `.humite-versions` stay intact until intentionally purged by the `OWNER` in `/settings#catalog/recycle-bin`. Check `/settings#catalog/operations` and `/settings#users/logins` periodically.
