---
title: Home NAS & Cloud Server Deployment (User Guide)
description: Plain-language guide to running Humite 24/7 on a Synology/UGREEN/fnOS/QNAP NAS or cloud server, setting writable folder permissions, managing dual 256-bit keys, and binding an HTTPS domain.
---

To keep your library available 24/7 for every phone, tablet, and laptop, running Humite on a **home NAS** (Synology, UGREEN, fnOS, QNAP) or a **private cloud server** is ideal. Here are the four practical setup details that keep everything running smoothly.

## 1. Where Humite Stores Your Data (Three Clean Locations)

Humite's three containers (`app` web server, `worker` background organizer, and `postgres` database) store everything in just three places:

| Storage Area | What Lives Inside | Default Location |
| --- | --- | --- |
| **1. Books Folder** | All `.epub` and `.pdf` originals plus hidden cover cache, version backups, and 30-day `.humite-trash` | Your host folder `HUMITE_LIBRARY_MAIN` (mounted at `/library/main`) |
| **2. App Data Volume** | Uploaded custom fonts, offline clipped-article images, Encrypted Vault chunks, and auto-generated master keys | Docker volume `humite-data` (`/var/lib/humite`) |
| **3. Database Volume** | Accounts, catalog metadata, reading progress, 5-color highlights, essays, and booklists | Docker volume `humite-postgres` (`/var/lib/postgresql`) |

:::warn[Golden Rule]
Both `app` and `worker` **must mount the exact same Books Folder and `humite-data` volume** (already pre-wired in `compose.yaml`; for multiple NAS roots, see `docker/compose.multi-root.example.yaml`).
:::

## 2. NAS Folder Permissions (Avoiding "Read-Only" Warnings)

If **Settings → Library Roots** reports your Books Folder as **Read-Only**, Humite can still open and read books, but renaming and Recycle Bin actions will pause until write access is granted:

1. Create a dedicated folder on your NAS—for example `/volume1/docker/humite/books`.
2. Configure `.env` with your password, port, path, and matching NAS user/group IDs:
   ```ini
   POSTGRES_PASSWORD=replace-with-a-strong-password
   HUMITE_HTTP_PORT=8080
   HUMITE_LIBRARY_MAIN=/volume1/docker/humite/books
   HUMITE_UID=1000
   HUMITE_GID=1000
   ```
3. In your NAS File Manager (such as Synology File Station → right-click `books` → **Properties → Permission**), grant **Read & Write** access to the container UID/GID (or Everyone) and apply to subfolders.
4. Open **Settings → Library Roots** in Humite and click **Recheck**—confirm it turns green (**Writable**).

## 3. Master Keys for Encrypted Vault & AI Settings

Humite uses two 256-bit keys to protect **2FA / Encrypted Vault envelopes** (`HUMITE_TWO_FACTOR_ENCRYPTION_KEY`) and **AI / SMTP credentials** (`HUMITE_AI_SETTINGS_ENCRYPTION_KEY`):
- **Automatic Zero-Touch Default**: `bash docker/deploy.sh` writes random 64-hex keys directly into `.env`; if left blank in `.env`, the container automatically generates and persists them inside `/var/lib/humite/keys/` on the `humite-data` volume.
- **Explicit `.env` Pinning (Optional)**: Run `openssl rand -hex 32` twice to generate 64-character hex keys, paste them into `.env`, and run `docker compose up -d`.
  > **Keep your keys backed up!** Once books are stored inside Encrypted Vault, never run `docker compose down -v` or replace your master key—keep `.env` and `humite-data` backed up together.

## 4. Custom Domain & HTTPS Setup (Required for Remote Access & Vault)

- **Home Wi-Fi LAN HTTP only**: Keep `HUMITE_COOKIE_SECURE=false` in `.env` so browsers stay signed in over local IP addresses.
- **Custom HTTPS Domain**: Modern browsers require `HTTPS` (or `localhost`) to run Web Crypto encryption for Encrypted Vault. Once your domain has HTTPS:
  1. Update `.env` and restart `docker compose up -d app worker`:
     ```ini
     HUMITE_COOKIE_SECURE=true
     HUMITE_PUBLIC_BASE_URL=https://books.example-domain.test
     ```
  2. Configure **Caddy** (automatic TLS certificates) or **Nginx**:
     - With **Caddy**:
       ```text
       books.example-domain.test {
           reverse_proxy 127.0.0.1:8080
       }
       ```
     - With **Nginx / NAS Reverse Proxy**: Set `client_max_body_size 2048m;` (for 2 GB PDFs), disable proxy buffering (`proxy_buffering off;`), and raise read/send timeouts to `300s`.

Next, see how to back up your entire library in three commands and upgrade smoothly: [Routine Backups, Moving Machines & Version Upgrades](operations.md).
