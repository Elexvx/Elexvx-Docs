---
title: Complete Settings Walkthrough — All 15 Panels (User Guide)
description: "Plain-language visual guide to every panel across all 6 groups in Humite Settings: Catalog & Files, Users & Permissions, Login & Security, Site & Reading, External Services, and System Updates."
---

Signed in as the **Site Owner** or an **Administrator**, open your top-right avatar menu and click **Settings** to manage every aspect of your library across **6 logical groups and 15 panels**. Most toggles auto-save immediately.

## Group 1: Catalog & Files (3 Panels)

1. **Library Roots (Owner & Admin)**: Check whether **Book Library**, **Articles Storage**, and **Encrypted Vault** are **Writable** (healthy) or **Read-Only**, inspect free disk space, and click **Recheck** after changing NAS folder permissions.
2. **File Operations (Owner & Admin)**: Live history log of every batch upload, file rename, metadata writeback, trash move, and restore.
3. **Recycle Bin (Owner & Admin restore; Owner-only purge)**: Trashed books remain here for **30 days**. Click **Restore** to put a book safely back on the shelf without overwriting newer files, or (Owner only) click **Purge Permanently** to free disk space right away.

## Group 2: Users & Permissions (2 Panels)

4. **Users (Owner & Admin)**:
   - Click **Create User**, enter a display name and username (`3–80` characters), and pick **Member** or **Administrator**.
   - Copy the **Shown Once Only** temporary password and share it with your family member—they'll be prompted to choose their own password on first sign-in.
   - Issue a fresh **Temporary Password** if someone forgets theirs, **Revoke All Sessions**, enable/disable accounts, or (Owner only) change user roles.
5. **Role Permissions (Owner Only)**: Fine-tune **62 granular permission toggles** for Administrators and Members—for example, deciding whether Members can download original book files or use Encrypted Vault.

## Groups 3 & 4: Login & Security + Site & Reading (5 Panels)

6. **Security Policy (Owner edits; Admin views read-only)**:
   - **Open Registration**: Allow visitors to register Member accounts on the sign-in screen.
   - **Session Duration**: Set maximum sign-in duration from **`5` to `43200` minutes** (up to 30 days).
   - **Encrypted Vault**: Master switch enabling personal 2FA vaults.
   - **Login Two-Factor Authentication**: Require every user to verify a 6-digit TOTP code (or enroll on next login) after entering their password.
   - **Password Complexity**: Set minimum password length (**`8–64` characters**) and optional uppercase, lowercase, digit, or symbol rules.
7. **Active Sessions (Owner & Admin)**: Inspect signed-in devices and click **Sign Out User** to flush progress and sign out all devices for an account.
8. **Login Logs (Owner & Admin)**: Chronological log of succeeded and failed sign-in attempts with source IP addresses.
9. **Site Settings (Owner Only)**: Customize **Site Name**, **Tagline**, **Description**, **Default Language**, toggle **Enable 3D Library**, toggle **Allow Search Engine Indexing**, and configure footer **Copyright**, **Public Contact Email**, and filing numbers.
10. **Reader Fonts (Owner & Admin)**: Click **Select Font File** to upload custom `WOFF2 / WOFF / TTF / OTF` fonts (`<= 25 MB`) as Serif or Sans-Serif so everyone can select them inside the reader.

## Groups 5 & 6: External Services + System & Updates (5 Panels)

11. **AI Service (Owner & Admin)**:
    - Enable/disable AI assistance globally, toggle **AI Auto-Match Fallback**, set candidate count (`1–10`) and timeout (`5–120` seconds).
    - Pick from **8 built-in providers** (**OpenAI, DeepSeek, Zhipu AI, Qwen, SiliconFlow, Anthropic, Google Gemini, or local Ollama**), fetch models automatically, and click **Test Saved Configuration** (never sends private book contents during testing).
12. **Metadata Sources (Owner & Admin)**: Toggle **Open Library** (enabled by default) and **Wikidata** for one-click online book matching.
13. **Mail Service (Owner Only)**: Configure SMTP host, port (`587` STARTTLS or `465` TLS), credentials, sender address, and public HTTPS site URL, then click **Send Test Email** to enable self-service password recovery.
14. **System Updates (Owner & Admin)**: View current version and runtime (`Docker` vs. `Local`), click **Check for Updates**, switch between **Stable Only** and **Include Pre-releases**, set automatic checks (`1–168` hours), read full release notes, and either trigger **In-App Upgrade** or copy ready-to-run manual Docker update commands.
15. **About & Copyright (Owner & Admin)**: View version info, MIT License, font attributions, and quick links to GitHub Issues.

Next, learn how to run Humite 24/7 on a home NAS or custom HTTPS domain: [Home NAS & Cloud Server Deployment](deployment.md).
