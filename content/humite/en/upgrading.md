---
title: Upgrading & Automated Schema Migrations
description: Safely upgrade Humite via the least-privilege docker-socket-proxy in-app updater, CLI rolling Compose pulls, or Feiniu fnOS .fpk packages, backed by forward-only Flyway migrations.
---

Humite is engineered for **zero-manual-SQL upgrades**: starting a newer image automatically acquires a PostgreSQL advisory lock and applies any pending Flyway schema migrations before serving traffic.

## 1. Recommended: Least-Privilege In-App Self-Update (`--self-update-proxy`)

Mounting raw `/var/run/docker.sock` directly into a web application container exposes root-equivalent host privileges. Humite `v1.0.0` solves this via **`docker/compose.socket-proxy.yaml`**:

### Step 1: Enable the Restricted Socket Proxy Sidecar

```bash
bash docker/deploy.sh --self-update-proxy
```

This launches an isolated `socket-proxy` sidecar on an internal Docker network that allowlists only image pulls and stack container lifecycle calls required to roll `app` and `worker`.

### Step 2: Trigger Upgrades from `#system/updates`

1. Sign in as `OWNER` or `ADMIN` and open **Settings → System & Updates → System Updates (`#system/updates`)**.
2. Click **Check for Updates** (or rely on scheduled `1–168h` checks against `elexvx/Humite` GitHub Releases).
3. After taking a routine [3-artifact hot backup](operations.md), click upgrade—Humite logs a `system_update_jobs` audit record, pre-pulls the new image (default `15m` timeout), and recreates `app` and `worker` cleanly.

## 2. Standard CLI Rolling Upgrade

For zero-socket deployments (`bash docker/deploy.sh`), upgrade from the terminal in three commands:

```bash
cd Humite

# 1. Take a pre-upgrade PostgreSQL snapshot for instant rollback safety
docker compose exec -T postgres sh -c 'pg_dump -U "${POSTGRES_USER:-humite}" -Fc "${POSTGRES_DB:-humite}"' > "./humite-pre-upgrade-$(date +%Y%m%d).dump"

# 2. Pull latest orchestration scripts and container image (ghcr.io/elexvx/humite:latest)
git pull --ff-only
docker compose pull app worker

# 3. Recreate containers and verify readiness probe
bash docker/deploy.sh
```

To pin a deterministic release tag instead of floating on `latest`, set `HUMITE_IMAGE` in `.env`:

```dotenv
HUMITE_IMAGE=ghcr.io/elexvx/humite:1.0.0
```

## 3. Feiniu fnOS (`.fpk`) Package Upgrades

On Feiniu fnOS, download the new `humite-v<version>.fpk` (or build via `bash scripts/build-fpk.sh <version>`) and upload it through **fnOS App Center → Manual Install**. Existing PostgreSQL data, book mounts, and `/var/lib/humite/keys` encryption keys are preserved intact across package upgrades.

## 4. Flyway Migration Concurrency & Rollback Discipline

1. **Advisory-Locked Startup Migrations**: Flyway `12.4.0` serializes schema checks against `flyway_schema_history`, so concurrent `app` and `worker` boots never race.
2. **Forward-Only Schema Rule**: Never point an older Humite binary at a database already migrated to a newer Flyway version; if you ever need to downgrade binaries, restore the pre-upgrade `pg_dump` snapshot taken before upgrading.

Next, set up a local full-stack development environment and run Humite's architectural and Checkstyle gates: [Local Build, Architecture Gates & Development Guide](development.md).
