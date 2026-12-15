---
title: Everyday Troubleshooting Guide (User Guide)
description: Plain-language symptom, cause, and step-by-step fix guide for login loops, forgotten passwords, lost 2FA phones, read-only folders, AI timeouts, article clipping, and 3D library performance.
---

If something doesn't behave as expected, match **what you see on screen** below and follow the quick fix.

## 1. Sign-In, Passwords & Two-Factor Authentication

### Signing in with the right password bounces right back to the Sign-In screen
- **Why it happens**: `HUMITE_COOKIE_SECURE` is set to `true` in `.env`, which tells browsers to only keep sign-in cookies over `HTTPS`—so opening Humite over plain LAN `HTTP` drops the cookie immediately.
- **How to fix**:
  1. For plain LAN IP access without HTTPS, set `HUMITE_COOKIE_SECURE=false` in `.env` and run `docker compose up -d app`.
  2. If you *are* using an HTTPS domain, confirm you are visiting via `https://` and set `HUMITE_PUBLIC_BASE_URL=https://your-domain` in `.env`.

### A family member (or the Site Owner) forgot their password
- **Members & Administrators**: Click **Forgot password?** on the sign-in screen to reset via verified Recovery Email or 2FA code; otherwise, ask the Site Owner to generate a one-time **Temporary Password** under **Settings → Users**.
- **Site Owner**: Reset via your bound Recovery Email or 2FA backup code on `/forgot-password`; if neither was configured on an existing server, an operator with host shell access can flag a password reset directly in the local `postgres` container without touching any book files.

### Replaced or lost your phone and can't open your 2FA Authenticator app
1. On the Login 2FA or Encrypted Vault prompt, click **Use Backup Code**.
2. Enter one unused **32-character backup code** from the `humite-2fa-backup-codes.txt` file you saved during enrollment.
3. Immediately open **Profile → Two-Factor Authentication → Rebind Authenticator**, verify with your password + another backup code, scan onto your new phone, and download a fresh set of **10 backup codes**.

### Encrypted Vault says the connection is insecure on another computer
- **Why it happens**: Browsers restrict Web Crypto hardware encryption to `localhost` or `HTTPS` origins.
- **How to fix**: Access via `localhost:8080` on the host machine, or set up an HTTPS domain as shown in [Home NAS & Cloud Server Deployment](deployment.md).

## 2. Uploading, Renaming & PDF Display

### "Library Roots" shows a yellow Read-Only warning
- **Why it happens**: The host folder (`HUMITE_LIBRARY_MAIN`, mounted at `/library/main`) lacks write permissions for the container UID/GID on your NAS.
- **How to fix**: Grant **Read & Write** permissions to the books folder (or match `HUMITE_UID` / `HUMITE_GID` in `.env`) in your NAS File Manager, then click **Recheck** under **Settings → Library Roots**.

### Renaming or trashing a book says "Preview expired" or "File in use"
- **Why it happens**: Preview snapshots expire after **5 minutes**, and Humite refuses to move a file while another family member has it open in the reader.
- **How to fix**: Close the open reader tab for that book, click **Rename** or **Move to Recycle Bin** again, and confirm within 5 minutes.

### An older scanned or CJK PDF shows blank boxes for some characters
- **Why it happens**: The PDF was created without embedded CJK font subsets.
- **How to fix**: Re-save the file with embedded fonts in a desktop PDF tool and re-upload.

## 3. AI Assistant, Web Clipping & 3D Ming Library

### AI enrichment or Knowledge Graph analysis times out
1. Check that **Enable AI Service** is turned on under **Settings → AI Service** and click **Test Saved Configuration**.
2. Increase **Provider Timeout** from `20` seconds to `60` seconds for long book chapters.
3. When connecting to **Ollama** running on the Docker host machine, use `http://host.docker.internal:11434/v1` instead of `localhost:11434`.

### A webpage link fails to clip automatically
- **Why it happens**: Humite blocks private/LAN URLs for security and only fetches public `HTTPS` pages; some sites also require a logged-in browser session.
- **How to fix**: Open **Articles → Add Article**, switch to **Manual Import**, and copy-paste the article text and images directly into the editor.

### 3D Ming Library feels choppy or shows a blank canvas
1. Enable **Use graphics acceleration when available** in your browser's system settings and restart the browser.
2. Disable low-power battery saver mode on mobile devices, or toggle off **Enable 3D Library** under **Settings → Site Settings** on older text-only machines.
