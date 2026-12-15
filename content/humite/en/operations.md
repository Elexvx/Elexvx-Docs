---
title: Routine Backups, Moving Machines & Version Upgrades (User Guide)
description: Plain-language guide to backing up your books, notes, covers, and vault keys, migrating losslessly to a new NAS or PC, and upgrading Humite versions.
---

Self-hosting means your books and years of reading notes belong completely to you. Follow this simple 4-item checklist to back up everything safely, move to a brand-new machine without losing a single bookmark, and keep Humite up to date.

## 1. The Four Things to Back Up

A complete Humite backup consists of just **four items**:
1. **Your `.env` file** (contains your database password and environment settings—**never lose this!**).
2. **Database dump (`humite-db-backup.dump`)** (accounts, metadata, categories, reading positions, 5-color highlights, essays, and booklists).
3. **`humite-data` volume archive (`humite-data-backup.tar.gz`)** (uploaded fonts, offline article images, Encrypted Vault chunks, and `/var/lib/humite/keys` master keys).
4. **Your Books Folder** (`HUMITE_LIBRARY_MAIN`, including all `.epub` / `.pdf` originals and hidden `.humite-assets` covers).

Follow the classic **3-2-1 backup habit**: keep **3 copies** across **2 different drives** (for example, NAS + external USB drive), with **1 copy stored offsite**.

## 2. Three-Step Clean Backup

Run these commands inside the folder containing `compose.yaml` when nobody is actively uploading books:

### Step 1: Export the Database
```bash
docker compose exec -T postgres pg_dump -U humite -d humite -Fc > humite-db-backup.dump
```

### Step 2: Pause App & Worker Briefly to Archive `humite-data`
```bash
docker compose stop app worker

docker run --rm \
  -v humite_humite-data:/source:ro \
  -v "$PWD":/backup \
  alpine tar czf /backup/humite-data-backup.tar.gz -C /source .

docker compose start app worker
```

### Step 3: Copy Everything to Your Backup Drive
Copy `humite-db-backup.dump`, `humite-data-backup.tar.gz`, `compose.yaml`, `.env`, and your **Books Folder** (including hidden subfolders) onto your backup disk.

## 3. Moving to a New NAS or Computer (100% Lossless Restore)

1. Place your original `compose.yaml`, **original `.env`**, and **Books Folder** onto the new machine.
2. Restore the data volume and database, then launch all containers:
   ```bash
   docker compose up -d postgres
   docker compose create app worker

   docker run --rm \
     -v humite_humite-data:/target \
     -v "$PWD":/backup:ro \
     alpine sh -c "rm -rf /target/* /target/.[!.]* 2>/dev/null || true; tar xzf /backup/humite-data-backup.tar.gz -C /target"

   docker compose exec -T postgres pg_restore -U humite -d humite --clean --if-exists < humite-db-backup.dump

   docker compose up -d
   ```
3. Sign in and click **Recheck** under **Settings → Library Roots**—every cover, highlight, reading percentage, clipped article, and vault item will be right where you left it.

## 4. Upgrading to a Newer Humite Version

1. Open **Settings → System Updates** to check for releases and read the full release notes.
2. Click **In-App Upgrade** if supported by your runtime, or copy and run the two standard Docker Compose commands in your project folder (never run `docker compose down -v`):
   ```bash
   docker compose pull app worker
   docker compose up -d app worker
   ```
   Humite automatically preserves your volumes and upgrades database tables on startup.

Run into any snags? Check the step-by-step solutions in [Everyday Troubleshooting Guide](troubleshooting.md).
