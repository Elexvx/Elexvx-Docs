---
title: "Production Deployment: Docker, Home NAS, Feiniu fnOS & HTTPS Proxy"
description: Deploy Humite in production across Linux servers, Synology/QNAP/UGREEN NAS systems, native Feiniu fnOS (.fpk) packages, and Caddy/Nginx HTTPS reverse proxies.
---

Whether you host Humite on a quiet living-room NAS, a home mini PC, or a cloud VM behind a custom domain, this guide covers production-hardened deployment topologies.

## 1. Standard Docker Compose Deployment (Recommended)

Official multi-arch images (`amd64` and `arm64`) are published to **`ghcr.io/elexvx/humite:latest`**. A standard stack runs **`app` (`api` profile) + `worker` (`worker` profile) + `postgres:18-alpine`** under non-root `UID:GID 1000:1000` with `no-new-privileges:true`.

### Choose Your `deploy.sh` Launch Mode

```bash
git clone https://github.com/elexvx/Humite.git
cd Humite

# Mode A (Default least-privilege): Zero Docker socket access
bash docker/deploy.sh

# Mode B (Recommended for in-app upgrades): Restricted docker-socket-proxy sidecar
bash docker/deploy.sh --self-update-proxy

# Mode C (Build from local source): Multi-stage local Docker build + launch
bash docker/deploy.sh --build
```

You can return to zero-socket isolation anytime by running `bash docker/deploy.sh --disable-self-update`.

### Persistent Volumes & Storage Mapping

| Container Path | Default Host / Volume | Stored Data |
| --- | --- | --- |
| `/library/main` | `./data/library` (`HUMITE_LIBRARY_MAIN`) | Committed ebook files, `.humite-staging`, `.humite-versions`, and `.humite-trash` |
| `/var/lib/humite` | Named volume `humite-data` | Uploaded reader fonts (`fonts/`), localized article images (`content/articles/`), Encrypted Vault ciphertext chunks (`content/vault/`), and auto-generated 256-bit instance keys (`keys/`) |
| `/var/lib/postgresql` | Named volume `humite-postgres` | PostgreSQL 18 cluster housing all 74 application and session tables |

> In addition, `compose.yaml` mounts a `512 MB` `tmpfs` RAM disk at `/tmp/humite` for upload stream verification without unnecessary SSD wear.

## 2. Home NAS Deployment & Multi-Root Storage

### Synology DSM / QNAP QTS / UGREEN UGOS Pro Setup

1. **Match NAS Folder UID/GID**: Run `id <your-nas-user>` over SSH (for example, `1026:100` on Synology) and configure `.env`:
   ```dotenv
   POSTGRES_PASSWORD=replace-with-strong-random-secret
   HUMITE_HTTP_PORT=8080
   HUMITE_LIBRARY_MAIN=/volume1/books/humite-main
   HUMITE_UID=1026
   HUMITE_GID=100
   TZ=Asia/Shanghai
   ```
2. **Keep `HUMITE_COOKIE_SECURE=false` for Plain HTTP LAN Access**: When accessing Humite via `http://192.168.x.x:8080` without TLS, keep `HUMITE_COOKIE_SECURE=false` (the default) so browsers accept session cookies. Set it to `true` only after putting Humite behind `HTTPS`.

### Mounting Multiple Physical Disks (Multi-Root Libraries)

To split fast SSD shelves from bulk HDD scan archives, mount indexed roots (`HUMITE_STORAGE_ROOTS_0_*`, `HUMITE_STORAGE_ROOTS_1_*`, ...) identically on **both** `app` and `worker` (see `docker/compose.multi-root.example.yaml`):

```yaml
services:
  app:
    environment:
      HUMITE_STORAGE_ROOTS_0_NAME: Main Library
      HUMITE_STORAGE_ROOTS_0_PATH: /library/main
      HUMITE_STORAGE_ROOTS_1_NAME: Archival Scans
      HUMITE_STORAGE_ROOTS_1_PATH: /library/archive
    volumes:
      - /volume1/ssd-books:/library/main
      - /volume2/hdd-archive:/library/archive
  worker:
    environment:
      HUMITE_STORAGE_ROOTS_0_NAME: Main Library
      HUMITE_STORAGE_ROOTS_0_PATH: /library/main
      HUMITE_STORAGE_ROOTS_1_NAME: Archival Scans
      HUMITE_STORAGE_ROOTS_1_PATH: /library/archive
    volumes:
      - /volume1/ssd-books:/library/main
      - /volume2/hdd-archive:/library/archive
```

## 3. Native Feiniu fnOS Package (`.fpk`)

Humite ships first-class packaging under `fnos/` for **Feiniu fnOS (`os_min_version=1.2.0`, package ID `com.elexvx.humite`)**:

1. **Install via fnOS App Center**: Download `humite-v1.0.0.fpk` from GitHub Releases (or build locally), open **fnOS App Center → Manual Install**, select your target library folder and service port (`8080`), and launch **Humite · 书林** right from your fnOS desktop.
2. **Build `.fpk` from Source**: Run the packaging script from the repository root (automatically fetches official `fnpack v1.3.4` for Linux/macOS `amd64`/`arm64` and outputs `dist-fpk/humite-v1.0.0.fpk`):
   ```bash
   bash scripts/build-fpk.sh
   # or via pnpm:
   pnpm fpk:build
   ```

## 4. HTTPS Reverse Proxy (Required for Non-Localhost Encrypted Vault)

Modern browsers restrict `window.crypto.subtle` (WebCrypto API, required for client-side `AES-256-GCM` Vault encryption) to **Secure Contexts (`HTTPS` or `http://localhost` / `http://127.0.0.1`)**. Whenever you access Humite over a LAN IP or public domain and want to use the **Encrypted Vault**, terminate TLS in front of port `8080`.

### 1. Enable Secure Cookies & Canonical URL in `.env`

```dotenv
HUMITE_COOKIE_SECURE=true
HUMITE_PUBLIC_BASE_URL=https://library.example.com
```

Re-run `bash docker/deploy.sh` to apply.

### 2. Caddy Reverse Proxy (Automatic Let's Encrypt TLS)

```text
library.example.com {
    request_body {
        max_size 10GB
    }
    reverse_proxy 127.0.0.1:8080
}
```

### 3. Nginx Streaming Upload Configuration

Disable proxy request buffering and raise `client_max_body_size` so multi-gigabyte PDF uploads stream directly:

```nginx
server {
    listen 443 ssl http2;
    server_name library.example.com;

    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;

    client_max_body_size 10G;
    proxy_request_buffering off;
    proxy_buffering off;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
    }
}
```

Next, set up reliable 3-part backups, batch library migrations, and health monitoring: [Backups, Batch Transfer & Operations](operations.md).
