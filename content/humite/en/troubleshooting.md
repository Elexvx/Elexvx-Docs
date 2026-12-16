---
title: Troubleshooting & FAQ
description: Fast fixes for common Humite issues including HTTP cookie sign-in loops, Encrypted Vault HTTPS requirements, large upload 413 errors, NAS folder UID/GID permissions, TOTP clock drift, and 3D WebGL performance.
---

This guide organizes the eight most common operational issues into **Symptom → Cause → 1-Minute Fix**. Every structured API error in Humite also includes a unique **`traceId`**—grep `docker compose logs app worker` for that ID to pinpoint exact stack context.

## 1. Sign-In & Account Recovery

### 1. Sign-in succeeds without an error, but refreshing immediately bounces back to `/login`
- **Cause**: `HUMITE_COOKIE_SECURE=true` is set in `.env`, while you are browsing over plain **`http://192.168.x.x:8080`**. Browsers refuse to store `Secure` cookies (`HUMITE_SESSION`) on non-HTTPS origins other than `localhost`.
- **Fix**: Set `HUMITE_COOKIE_SECURE=false` in `.env` and re-run `bash docker/deploy.sh` for plain HTTP LAN access, or switch to an `https://` reverse proxy URL.

### 2. A household member forgot their password
- **With SMTP Mail enabled**: Click **Forgot Password** on `/login` if the user verified a recovery email under `/profile`.
- **Without SMTP Mail**: The Site Owner or an Administrator can open **Settings → Users & Permissions → Users (`#users`)** and issue a one-time **temporary password**—Humite automatically forces the member to choose a fresh password upon signing in.

## 2. Encrypted Vault & Two-Factor Authentication

### 3. Opening Encrypted Vault warns that a Secure Context (`crypto.subtle`) is required
- **Cause**: W3C browser security rules expose WebCrypto (`window.crypto.subtle`, used for client-side `AES-256-GCM` chunk encryption) **only** on `https://` origins or `http://localhost` / `http://127.0.0.1`. Visiting `http://192.168.x.x:8080` disables WebCrypto in the browser itself.
- **Fix**: Browse via `http://localhost:8080` on the host machine, or put Humite behind Caddy, Nginx, Synology Reverse Proxy, or Tailscale HTTPS as shown in the [Production Deployment Guide](deployment.md).

### 4. Lost phone authenticator or 6-digit TOTP codes keep getting rejected
- **Use a Recovery Code**: Click **Use Recovery Code** on the verification prompt and enter one of the ten 32-character hexadecimal codes saved during TOTP enrollment—or click **Rebind Authenticator** with your current password + recovery code to enroll a new phone.
- **Check Server NTP Clock Sync**: RFC 6238 TOTP tokens expire every 30 seconds. Ensure your NAS or Linux VM system clock is NTP-synchronized (`timedatectl status`).

## 3. Uploads, NAS Storage Permissions & DRM

### 5. Uploading a large multi-hundred-MB PDF fails partway or returns HTTP `413`
- **Check Reverse Proxy Limits**:
  - Nginx defaults to `client_max_body_size 1m`; set `client_max_body_size 10G;` and `proxy_request_buffering off;`.
  - Cloudflare's free proxy caps single request bodies at 100 MB; upload large volumes directly over LAN or raise proxy limits.
- **Check Humite's Runtime Quota**: Have the Site Owner check **Max Book File Size** under **Settings → Advanced Settings (`#advanced`)** (defaults to `2048 MB`, configurable up to `100 GB`).

### 6. Library Roots panel shows a directory as Read-Only / Unwritable
- **Cause**: Host folder ownership does not match the non-root container user (`1000:1000` by default).
- **Fix**: Run `chown -R 1000:1000 ./data/library` on the host, or set `HUMITE_UID` and `HUMITE_GID` in `.env` to match your NAS folder owner and re-run `bash docker/deploy.sh`.

### 7. Uploaded Kindle or commercial ebook reports DRM protection
- **Cause**: DRM-encrypted retail files cannot be legally decrypted or reflowed by open self-hosted readers. Import DRM-free editions that you own.

## 4. 3D Ming Library Performance

### 8. The 3D Ming Library runs slowly on an older laptop without hardware graphics acceleration
- **Cause**: Software WebGL rasterization on older CPUs works much harder to render the two-story Ming palace, marble bridges, and 3D landscape.
- **Fix**: Enable **Use graphics acceleration when available** in Chrome/Edge browser settings, or toggle **Enable 3D Library** off under **Settings → Advanced Settings** on ultra-low-power setups without affecting 2D shelves or the multi-format reader.

That completes all 12 **User Guide** chapters! Next, dive into the **Engineering Specifications** starting with [System Architecture & UML Diagrams](architecture.md).
