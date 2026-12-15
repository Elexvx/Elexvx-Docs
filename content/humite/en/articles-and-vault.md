---
title: Web Article Clipping & Personal Encrypted Vault (User Guide)
description: Step-by-step visual guide to clipping up to 20 WeChat/HTTPS web articles with offline images, importing manual articles, and securing private books in the 2FA Encrypted Vault.
---

Beyond full-length books, Humite gives you **Articles** for saving long-form web essays permanently offline, and **Encrypted Vault** for books that require two-factor authentication and browser-side encryption.

## 1. Clipping Web & WeChat Articles Offline

Open **Articles** from the top bar to browse your ad-free offline reading room:

![Offline Clipped Articles Library](/humite-assets/screenshots/humite-articles.png)

Unlike ordinary browser bookmarks that break when pages go offline or images block hotlinking, Humite downloads both the cleaned article text and **every embedded image** directly onto your server disk.

### Clipping Single or Batch URLs (Up to 20 at Once) & Manual Import

Click **Add Article** in the top-right corner of Articles:

1. **Paste 1 to 20 `HTTPS` Links**: Paste a single WeChat Official Account / blog URL—or up to **20 URLs (one per line)**—and watch live extraction and image-localization progress in the **Pending Queue**.
2. **Manual Import for Paywalled Pages**: If an article sits behind a login screen, switch to **Manual Import**, paste the title and rich content, and paste or drag up to **40 images** (`<= 5 MB` each).
3. **Member Sharing Toggle & Save**: Clipped articles are **private to you by default**. Flip on **Allow library members to read** if you want to share an article with your household, then click **Save**, **Save & Add Another**, or **Save All**.

When reading any saved article, you can highlight passages in 5 colors, write margin notes, export notes to Markdown/CSV, and extract AI concept summaries.

## 2. Using the Personal Encrypted Vault

Your **Encrypted Vault** is a private room for sensitive `EPUB` and `PDF` files that never appear on the shared bookshelf, in global search, or in AI prompts.

:::info[Before First Use (set up once by the Site Owner)]
1. Your server has an active 2FA master key (automatically generated and persisted in `humite-data` `/var/lib/humite/keys/` or `.env` on first launch).
2. **Enable Encrypted Vault** is turned on under **Settings → Security Policy**.
3. You open Humite via `localhost` or an **`HTTPS`** address (required by modern browsers for hardware-backed Web Crypto encryption).
:::

### First-Time Setup: Scan QR Code & Save Your 10 Backup Codes

1. **Confirm Your Password**: Enter your Humite account password and click **Get QR Code** (valid for **10 minutes**).
2. **Scan with Your Phone Authenticator**: Scan the QR code using Microsoft Authenticator, Google Authenticator, Apple Passwords, or 1Password, enter the **6-digit code**, and click **Confirm Binding**.
3. **Download `humite-2fa-backup-codes.txt`**: Download and safely store your **10 one-time backup codes**—they are your lifeline if you ever lose or replace your phone. Check the confirmation box and click **Saved, Continue**.

### Unlocking, Uploading Encrypted Books & Instant Auto-Lock

On future visits, enter your phone's 6-digit code (or a backup code) to unlock your vault:

1. **Import Encrypted Books (`<= 100 MB`)**: Click **Import Encrypted Book** to pick an `.epub` or `.pdf`. Your browser slices the file into `1 MB` chunks and encrypts every chunk locally before uploading—so the server disk never touches plaintext.
2. **Read Directly in Memory**: Click any book to decrypt and read inside browser memory with zero disk cache left behind.
3. **Triple Auto-Lock Protection**:
   - Click **Lock Vault** anytime to wipe in-memory keys immediately.
   - Switching browser tabs, minimizing the window, or navigating away from **Encrypted Vault** **locks the vault instantaneously**.
   - While actively reading inside the vault, your 5-minute unlock session renews silently every minute.

Next, if you're a Site Owner or Administrator, let's walk through all 15 panels in Settings: [Complete Settings Walkthrough (All 15 Panels)](administration.md).
