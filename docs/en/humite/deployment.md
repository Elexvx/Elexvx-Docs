---
title: Container Deployment & Reverse Proxy
description: Deploy Humite's API, Worker, and PostgreSQL 18 stack with Docker Compose, configure NAS UID/GID permissions, and set up Nginx or Caddy reverse proxies.
---

# Container Deployment & Reverse Proxy

Humite deploys as a **single-image dual-profile (`api` + `worker`) + PostgreSQL 18** Docker Compose stack. Compiled React SPA assets and the 3D Ming Library scene are bundled directly inside the Spring Boot image and served from the same origin.

![Humite Container Deployment & Storage Topology](/humite-assets/diagrams/deployment-topology.svg)

## Three-Container Runtime Topology

Defined in `compose.yaml` (default project name `humite`):

| Service | Profile / Image | Port Exposure | Responsibilities & Mounts |
| --- | --- | --- | --- |
| `app` | `SPRING_PROFILES_ACTIVE=api` (UID/GID `1000`) | Host `8080:8080` | Serves SPA static assets, `/api/v1/*` controllers, session auth, streaming uploads, and EPUB/PDF `Range` streams; mounts `humite-data`, `/library/main`, and `512 MiB` tmpfs `/tmp/humite` |
| `worker` | `SPRING_PROFILES_ACTIVE=worker` (UID/GID `1000`) | Internal only | Executes library scans, cover generation, controlled file renames, metadata writebacks, recycle-bin moves/purges, and expired upload cleanup against shared mounts |
| `postgres` | `postgres:18` | Internal network only (`5432` unexposed) | Stores all 69 schema tables inside named volume `humite-postgres` (`/var/lib/postgresql`) |

## Standard Production Deployment

### 1. Prepare `.env` and Host Permissions

Copy `.env.example` to `.env` (full variable table in [Configuration Reference](configuration.md)):

```sh
cp .env.example .env
```

Verify these essential fields before first launch:

- `POSTGRES_PASSWORD`: Replace the placeholder with a unique random secret.
- `HUMITE_LIBRARY_MAIN`: Host path to your EPUB/PDF library directory (e.g., `/volume1/books/library`).
- `HUMITE_UID` / `HUMITE_GID`: Defaults to `1000`; match the numeric UID/GID that owns your NAS library share so `app` and `worker` can read books and maintain `.humite-*` hidden directories.
- `HUMITE_PUBLIC_BASE_URL`: Canonical external root URL used for recovery links and security checks.
- `HUMITE_SESSION_COOKIE_SECURE`: Set `true` behind HTTPS reverse proxies (`false` only for local HTTP testing).
- `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` & `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`: Provide two distinct 32-byte Base64 secrets, or leave blank to let the container entrypoint generate and persist them under `/var/lib/humite/keys`.

### 2. Launch & Verify Readiness

```sh
docker compose up -d --build
docker compose ps
docker compose logs -f app worker
```

On startup, `app` applies Flyway baseline `V1__initial_schema.sql`. Confirm `http://localhost:8080/actuator/health/readiness` reports `UP`, then visit `/setup` to create the Owner account. When running a reverse proxy on the same host, bind `HUMITE_HTTP_PORT` to `127.0.0.1:8080` so external traffic cannot bypass TLS.

## Storage Zones & Rules

1. **NAS Library Bind Mount (`HUMITE_LIBRARY_MAIN` → `/library/main`)**: Keep only books here. Humite manages `.humite-assets` (covers), `.humite-staging` (active uploads), `.humite-trash` (recycle bin), and `.humite-versions` (pre-writeback backups). `docker/compose.multi-root.example.yaml` is retained only for advanced/historical multi-root deployments.
2. **Application Data Volume (`humite-data` → `/var/lib/humite`)**: Holds `keys/`, offline `content/articles/`, `fonts/`, and encrypted `content/vault/` chunks. **Never run `docker compose down -v` during updates.**
3. **Scratch RAM Disk (`/tmp/humite`)**: `512 MiB` `tmpfs` used for bounded EPUB unpacking, cover resizing, and PDF sampling without wearing out NAS drives.

## Reverse Proxy Guidelines

When terminating HTTPS in front of `app:8080`, observe four requirements:

1. **`forward-headers-strategy: none`**: Humite does not blindly trust client-supplied `X-Forwarded-*` headers; always set an accurate `HUMITE_PUBLIC_BASE_URL` and `HUMITE_SESSION_COOKIE_SECURE=true`.
2. **Disable Upload Request Buffering**: Book uploads support up to `2 GiB` per file (`HUMITE_UPLOAD_MAX_FILE_SIZE`); stream request bodies straight through without buffering giant files to proxy temp disk.
3. **Preserve Auth, CSRF & Range Headers**: Forward `Host`, `Cookie`, `X-XSRF-TOKEN`, `Idempotency-Key`, `Range`, and `If-Range`.
4. **Respect Upstream `Cache-Control`**: Do not override `Cache-Control: no-store` / `private` headers on authenticated API, annotation, or Personal Vault responses.

### Nginx Snippet

```nginx
client_max_body_size 2100m;

location / {
    proxy_pass http://localhost:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;

    proxy_request_buffering off;
    proxy_buffering off;

    proxy_read_timeout 600s;
    proxy_send_timeout 600s;
}
```

### Caddy Snippet

```text
<your-books-domain> {
    request_body {
        max_size 2100MB
    }
    reverse_proxy localhost:8080
}
```

## Updating Safely

Back up PostgreSQL, `humite-data`, `.env`, and your library first ([Backup & Recovery](operations.md)). If upgrading from an older `Silvae` stack, bind existing volumes via [Upgrading & Legacy Compatibility](upgrading.md):

```sh
docker compose up -d --build
docker compose logs -f app worker
```
