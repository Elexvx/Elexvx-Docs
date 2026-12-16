---
title: 5-Minute Install & First Book
description: Launch Humite with the official one-command Docker script, initialize your Site Owner account, and upload your first ebook onto the shelf.
---

This guide walks you from a fresh machine to a live **Humite** digital library in **under five minutes**—covering prerequisites, one-command Docker deployment, Site Owner initialization, and uploading your very first book.

## 1. Prerequisites

Before running the installer, verify the following basics on your host:

- **Hardware**: Any Windows, macOS, or Linux computer; a Docker-capable home NAS (Synology DSM, QNAP QTS, UGREEN UGOS Pro, ZSpace, or Feiniu fnOS); or a Linux cloud VM with at least 2 vCPUs and 2 GB RAM (`amd64` and `arm64` are both supported).
- **Software**: **Docker** and **Docker Compose v2** (`docker compose version` should print v2.x+). If you run Feiniu fnOS, you can also install the native `.fpk` package (`com.elexvx.humite`) documented in the [Production Deployment Guide](deployment.md).
- **Disk Space**: Around `1.5 GB` for containers and PostgreSQL 18, plus storage for your ebooks and archived article images.

## 2. Launch Humite with One Command

Open a terminal (or SSH into your NAS) and run the official deployment script from the Humite repository root:

```bash
git clone https://github.com/elexvx/Humite.git
cd Humite
bash docker/deploy.sh
```

`bash docker/deploy.sh` automates the entire bootstrap sequence with zero manual `.env` editing required:
1. **Generates a locked-down `.env` (`chmod 600`)**: Creates a cryptographically random `POSTGRES_PASSWORD` alongside default port `HUMITE_HTTP_PORT=8080` and host library mount `HUMITE_LIBRARY_MAIN=./data/library`.
2. **Persists dual 256-bit instance encryption keys**: On first boot, `docker/entrypoint.sh` generates `ai-settings-encryption-key` and `two-factor-encryption-key` inside the `/var/lib/humite/keys` volume so encrypted AI credentials and TOTP/Vault key envelopes survive container upgrades.
3. **Starts `postgres`, `app`, and `worker` with health checks**: Applies all 14 Flyway schema migrations (`V1`–`V15`) automatically and waits until `/actuator/health/readiness` reports `UP`.

To enable **one-click in-app container upgrades** from **Settings → System Updates**, pass `--self-update-proxy` so Humite deploys a least-privilege `docker-socket-proxy` sidecar:

```bash
bash docker/deploy.sh --self-update-proxy
```

Once the script finishes, open `http://<your-server-ip>:8080` (or `http://localhost:8080` locally) in any modern browser.

## 3. Create Your Site Owner Account

On a fresh database, Humite automatically redirects every route to the one-time **Create Site Owner** wizard (`/setup`). Only this initial account receives the permanent `OWNER` role; as soon as setup succeeds, `/setup` is sealed permanently.

![First-Time Setup Wizard: Creating the Unique Site Owner Account](/humite-assets/screenshots/humite-setup.png)

Fill in the three fields on screen:
1. **Username**: `3–80` characters using letters, digits, dots, underscores, or hyphens (for example, `johntao`).
2. **Display Name**: Your friendly reader name shown on shared booklists and reading essays (for example, `书林主人`).
3. **Password & Confirm Password**: Minimum 8 characters by default (configurable later under **Settings → Sign-in & Security**).

Click **Create Owner Account** to sign in straight to your library shelf. On subsequent visits after signing out, household members sign in through the clean Humite login screen:

![Humite Sign-In Screen for Household Members](/humite-assets/screenshots/humite-login.png)

## 4. Upload & Commit Your First Book

With your shelf open, adding your first book takes three quick steps:

### Step 1: Drag Ebooks into the Upload Dialog

Click the **Upload Books** button in the top-right toolbar and drop in any `EPUB`, `PDF`, `MOBI`, `AZW3`, `FB2`, `TXT`, or `CBZ` files (up to **20 files per batch** and **2048 MB per file** by default—both adjustable anytime under **Settings → Advanced Settings**).

![Upload Books Dialog Showing Available Disk Space and Instant Precheck](/humite-assets/screenshots/humite-upload-dialog.png)

### Step 2: Review & Enrich Draft Metadata

Once uploaded, click **Edit Details** to inspect the staged draft. Humite automatically pre-fills embedded title, author, publisher, publication date, ISBN, word count, and cover art:

![Metadata Review Form: Title, Author, ISBN, Language & AI Enrichment](/humite-assets/screenshots/humite-upload-review.png)

- Query **Open Library** or **Wikidata** to pull missing bibliographic records, or click **AI** next to supported fields after configuring an AI provider to classify Thema subjects automatically.
- Click **Replace Cover** below the cover preview if you want to upload and crop custom cover artwork.

### Step 3: Commit to the Library & Start Reading

Click **Confirm Import** at the bottom of the form. Humite atomically moves the staged file into your primary library root and indexes its metadata. Click your newly shelved book to view its full detail page—complete with personal star rating, Read/Archive toggles, Thema subject trail, and **Start Reading** button!

![Book Detail Page: Cover, Star Rating, Thema Trail & Start Reading](/humite-assets/screenshots/humite-book-detail.png)

## 5. What to Explore Next

- Ready to invite family members or configure AI providers? Visit the [Administration Guide](administration.md).
- Want a tour of desktop menus, mobile bottom tabs, Paper/Night themes, bilingual switching, and global search? Continue to [Sign-In, Navigation & Global Search](user-guide.md).
