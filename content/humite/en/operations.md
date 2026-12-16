---
title: Backups, Batch Transfer & Daily Operations
description: Day-2 operations guide for Humite covering browser-based ZIP library export/import, 3-artifact full hot backups (PostgreSQL + library mounts + instance keys), disaster recovery, and health probes.
---

A personal digital library built to last decades must be trivially portable and 100% recoverable after hardware failure. Humite gives you two complementary backup and migration workflows.

## 1. Option A: In-Browser ZIP Export & Import (Catalog Portability)

When moving your curated books and bibliographic records (titles, authors, identifiers, Thema subjects, and covers) to another machine without SSH:
1. Open **Settings → Catalog & Files → Batch Import & Export (`#catalog/transfer`)**.
2. Click **Export Library**. The background `worker` packages your committed books and structured `manifest.json` metadata into a single `.zip` archive ready to download in your browser.
3. On the destination Humite instance, open the same panel and click **Upload ZIP Import** to restore all volumes and catalog records automatically.

> Scope note: Browser ZIP export transfers **shared catalog books and metadata**. To clone **all user accounts, private reading progress, 5-color annotations, clipped articles, custom fonts, and Encrypted Vaults**, run Option B below.

## 2. Option B: Full 3-Artifact Lossless Backup

Every piece of state in a Humite installation lives in exactly **three artifacts**—back up all three together:

1. **PostgreSQL Custom Dump (`humite.dump`)**: Users, RBAC policies, catalog metadata, reading positions, annotations, essays, and runtime settings.
2. **Library Root Directories (`./data/library`)**: Physical ebook files and cover images.
3. **`humite-data` Volume (`/var/lib/humite`, especially `keys/`!)**: Localized article images, uploaded fonts, Encrypted Vault ciphertext chunks, and the **two 256-bit instance encryption keys** (`ai-settings-encryption-key` and `two-factor-encryption-key`).

> Critical warning: Losing `/var/lib/humite/keys/two-factor-encryption-key` makes existing Encrypted Vault master-key envelopes permanently undecryptable, even if database rows and vault chunks remain intact!

### Online Hot Backup Script (Zero Downtime)

Run from your Humite repository root while containers remain online:

```bash
BACKUP_DIR="./backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"

# 1. Consistent PostgreSQL snapshot
docker compose exec -T postgres sh -c 'pg_dump -U "${POSTGRES_USER:-humite}" -Fc "${POSTGRES_DB:-humite}"' > "$BACKUP_DIR/humite.dump"

# 2. Archive host library directory (include any secondary roots as well)
tar -czf "$BACKUP_DIR/library-main.tar.gz" -C ./data library

# 3. Archive humite-data volume (keys/, content/articles, content/vault, fonts/)
docker compose exec -T app tar -czf - -C /var/lib/humite . > "$BACKUP_DIR/humite-var.tar.gz"

# 4. Copy .env (store encrypted off-site)
cp .env "$BACKUP_DIR/env.backup"
chmod 600 "$BACKUP_DIR"/*
```

## 3. Full Disaster Recovery on a New Host

```bash
# 1. Restore .env and library directory
cp env.backup .env && chmod 600 .env
mkdir -p ./data && tar -xzf library-main.tar.gz -C ./data

# 2. Start PostgreSQL and restore database dump
docker compose up -d postgres
cat humite.dump | docker compose exec -T postgres sh -c 'pg_restore -U "${POSTGRES_USER:-humite}" -d "${POSTGRES_DB:-humite}" --clean --if-exists'

# 3. Restore humite-data volume contents (including keys/)
docker compose run --rm --entrypoint sh app -c 'tar -xzf - -C /var/lib/humite' < humite-var.tar.gz

# 4. Launch full stack and verify readiness
bash docker/deploy.sh
```

## 4. Health Probes, Logs & Automated Retention Housekeeping

- **Actuator Health Endpoints**:
  - Overall status: `curl -fsS http://127.0.0.1:8080/actuator/health` (`{"groups":["liveness","readiness"],"status":"UP"}`).
  - Readiness probe (ideal for Uptime Kuma or reverse-proxy upstreams): `http://127.0.0.1:8080/actuator/health/readiness`.
- **Container Logs**:
  - Tail all services: `pnpm docker:logs` (`docker compose logs -f`).
  - Inspect async parsing, transfer jobs, or file operations: `docker compose logs -f worker`.
- **Automatic Housekeeping**: The `worker` service automatically purges expired uncommitted upload drafts (default 24h), expired `.humite-trash` Recycle Bin items (default 30d), and old `.humite-versions` backups (default 30d) according to your **Settings → Advanced Settings** retention thresholds.

Running into cookie login loops, Encrypted Vault HTTPS warnings, or large upload errors? Check [Troubleshooting & FAQ](troubleshooting.md).
