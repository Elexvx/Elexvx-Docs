---
title: Getting Started & Initial Setup
description: Launch Humite with Docker Compose in minutes, bootstrap your Owner account at /setup, and import your first books.
---

# Getting Started & Initial Setup

Humite ships as a self-contained Docker Compose stack (`app` + `worker` + `postgres` 18) with the React web interface and 3D Ming Library embedded directly inside the backend application.

## Prerequisites

- **Docker Engine** `24+` with **Docker Compose v2** (`docker compose`).
- At least **2 GB RAM** available for the container stack (`app`, `worker`, `postgres`, plus a `512 MiB` `/tmp/humite` RAM disk).
- A writable host directory or NAS share containing (or ready to store) your `.epub` and `.pdf` books.

## Step 1: Configure `.env` and Start Containers

Clone the repository, copy `.env.example` to `.env`, and set a strong PostgreSQL password plus your library path:

```sh
cp .env.example .env
```

Minimum recommended edits in `.env`:

```ini
POSTGRES_PASSWORD=replace-with-a-strong-random-password
HUMITE_LIBRARY_MAIN=./data/library
HUMITE_UID=1000
HUMITE_GID=1000
HUMITE_PUBLIC_BASE_URL=http://localhost:8080
HUMITE_SESSION_COOKIE_SECURE=false
```

> **Tip**: Make sure `HUMITE_UID` and `HUMITE_GID` match the host owner of `HUMITE_LIBRARY_MAIN` so both `app` and `worker` can read books and create `.humite-*` internal folders. When `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` and `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` are left blank, the container entrypoint generates persistent 256-bit keys under `/var/lib/humite/keys` on first boot.

Build and start the stack:

```sh
docker compose up -d --build
docker compose ps
```

Wait a few seconds for Flyway to apply `V1__initial_schema.sql`, then verify `http://localhost:8080/actuator/health/readiness` reports `"UP"`.

## Step 2: Bootstrap the Owner Account (`/setup`)

1. Open `http://localhost:8080` from the host machine or your trusted LAN.
2. When no `OWNER` exists yet, Humite automatically routes you to `/setup`.
3. Enter your **Username**, **Display Name**, and **Strong Password** to create the permanent `OWNER` account.
4. Once created, `/api/v1/auth/setup` permanently closes—subsequent visitors go straight to `/library` or `/login`.

![Humite Desktop Library View](/humite-assets/screenshots/humite-library-desktop.png)

## Step 3: Six-Minute First-Run Walkthrough

1. **Scan Existing NAS Books**: Open **Settings → Library Roots** (`/settings#catalog/library-roots`) and click **Scan Library**. The background `worker` indexes existing `.epub` and `.pdf` files, extracts embedded metadata and covers, and records SHA-256 content claims.
2. **Or Upload New Books via Browser**: Click **Upload** in the header, drop up to 20 EPUB/PDF files, enrich metadata via **Open Library / Google Books / Wikidata** or **AI**, adjust Thema 1.6 categories, and commit to the catalog (see [Catalog, Upload & Enrichment](catalog-and-upload.md)).
3. **Start Reading & Highlighting**: Open any book card and click **Read** (`/reader/:bookId`). Switch between **Paper**, **Light**, and **Dark** themes, adjust typography or custom fonts, and select text to save color-coded highlights (see [Reader & Reading Notes](reader-and-notes.md)).
4. **Roam the 3D Ming Library**: Visit `/virtual-library` (**观文藏阁**) to walk through the two-story classical wooden library hall where your actual catalog populates up to **3,672 shelf slots**, then step outside into the open classical garden (see [Booklists, Knowledge Graph & 3D Hall](discovery-and-ming-library.md)).
5. **Enable 2FA & Personal Vault**: Open `/profile` to enroll a TOTP authenticator app and save your **10 one-time recovery codes**, then visit `/vault` to import sensitive EPUB/PDF documents with client-side `AES-256-GCM` chunk encryption (see [Articles, Collections & Personal Vault](articles-and-vault.md)).
6. **Harden & Back Up Before Going Public**: Before exposing Humite behind an HTTPS domain, configure TLS reverse proxying ([Deployment](deployment.md)), set `HUMITE_SESSION_COOKIE_SECURE=true`, review registration policy under `/settings#users/security`, and test your backup script ([Backup & Recovery](operations.md)).
