---
title: "Administration Guide: All 7 Groups & 17 Settings Panels"
description: Complete back-office reference for Site Owners and Administrators covering Library Roots, Batch ZIP Import/Export, Users & 64 RBAC Permissions, Security Policies, Site Branding, 8 AI Providers, Self-Updates, and Advanced Settings.
---

Open **Settings (`/settings`)** from your top-right avatar menu (or tap **Settings** on the mobile bottom bar) to enter Humite's administrative control center. Humite `v1.0.0` organizes back-office governance into **7 logical groups and 17 panels**—every setting persists immediately to PostgreSQL with optimistic concurrency locking (`revision`) and takes effect without restarting containers.

## Overview of All 7 Groups & 17 Panels

| Sidebar Group | Top Sub-Panels (Hash Routes) | Required Role |
| --- | --- | --- |
| **1. Catalog & Files** | Library Roots (`#catalog/library-roots`), Batch Import & Export (`#catalog/transfer`), File Operations (`#catalog/operations`), Recycle Bin (`#catalog/recycle-bin`) | `ADMIN` / `OWNER` (permanent purge is `OWNER`-only) |
| **2. Users & Permissions** | Users (`#users`), Role Permissions (`#users/roles`) | Users: `ADMIN` / `OWNER`; Role Permissions: `OWNER`-only |
| **3. Sign-in & Security** | Security Policy (`#users/security`), Active Sessions (`#users/sessions`), Login Logs (`#users/logins`) | `ADMIN` / `OWNER` |
| **4. Website & Reading** | Site Settings (`#services/personalization`), Reader Fonts (`#services/reader-fonts`) | Site Settings: `OWNER`-only; Reader Fonts: `ADMIN` / `OWNER` |
| **5. External Services** | AI Services (`#services/ai`), Metadata Sources (`#services/metadata`), Mail Service (`#services/mail`) | AI / Metadata: `ADMIN` / `OWNER`; Mail: `OWNER`-only |
| **6. System & Updates** | System Updates (`#system/updates`), About & Copyright (`#system/about`) | `ADMIN` / `OWNER` |
| **7. Advanced Settings** | Advanced Settings (`#advanced`) | `OWNER`-only |

## 1. Catalog & Files: Storage Health, Batch Transfer & Recycle Bin

### Library Roots Health (`#catalog/library-roots`)

Inspect every mounted book root, secondary archive mount, article asset volume, and vault volume for read/write availability, free gigabytes, and last scan timestamps—with a one-click **Recheck** button:

![Settings — Catalog & Files: Library Roots Health & Free Disk Space](/humite-assets/screenshots/humite-settings-roots.png)

### Batch Import & Export + Server Path Scan (`#catalog/transfer`)

Designed for seamless whole-library portability and zero-reupload NAS onboarding:
- **Export Library (ZIP Archive)**: Packages committed ebook files alongside a full structured `manifest.json` (titles, authors, identifiers, Thema subjects, and covers) into a downloadable `.zip` archive.
- **Upload ZIP Import**: Upload a Humite export archive (or any `.zip` bundle of ebooks) to batch-ingest, deduplicate, and restore metadata automatically in the background worker.
- **Scan Server Path**: Already have hundreds of ebooks sitting on a mounted NAS folder? Enter the container-visible directory path under **Scan Server Path** to index them directly in place!

![Settings — Catalog & Files: Batch ZIP Export, Upload Import & Server Directory Scan](/humite-assets/screenshots/humite-settings-transfer.png)

### File Operations & Recycle Bin

- **File Operations (`#catalog/operations`)**: Audit trail of controlled renames, metadata write-backs, trash moves, and restores.
- **Recycle Bin (`#catalog/recycle-bin`)**: Restore accidentally deleted books in one click (`ADMIN`/`OWNER`), or permanently purge trashed files from disk (`OWNER`-only).

## 2. Users & 64-Permission RBAC Matrix

- **Users (`#users`)**: Create `MEMBER` or `ADMIN` accounts, enable/disable access, issue one-time **temporary passwords** (forcing a password change on next login), or remove accounts cleanly.
- **Role Permissions (`#users/roles`, Owner-only)**: Toggle all **64 page and action permissions** across Administrator, Member, and Guest columns in an interactive dependency-aware tree table (see the full [RBAC Permissions Matrix](permissions.md)):

![Settings — Users & Permissions: 64-Code Interactive RBAC Tree Matrix](/humite-assets/screenshots/humite-settings-roles.png)

## 3. Sign-in & Security Policies, Active Sessions & Audit Logs

Under **Sign-in & Security → Security Policy (`#users/security`)**, configure authentication guardrails across your site:
- **Open Registration**: Keep disabled on private home networks (admin-created accounts only) or enable temporarily so family members can self-register as `MEMBER`.
- **Session Lifetime (Minutes)**: Default `1440` minutes (24 hours, configurable from `5–43200` minutes); reading positions are flushed cleanly before expiry.
- **Encrypted Vault Toggle** & **Mandatory Login Two-Factor Authentication (2FA)**: Require every user to complete a TOTP second factor at sign-in.
- **Password Complexity Policy**: Enforce minimum character length and character-class rules.

![Settings — Sign-in & Security: Registration, Session Duration, Vault & Login 2FA Policy](/humite-assets/screenshots/humite-settings-security.png)

Use the sibling **Active Sessions** and **Login Logs** tabs to inspect signed-in devices, revoke all sessions for any user immediately, and audit sign-in attempts with IP addresses and failure reasons.

## 4. Site Branding & Custom Reader Fonts

In **Website & Reading → Site Settings (`#services/personalization`)**, the Site Owner customizes site identity and search-engine visibility:
- Set **Site Name** (e.g., `Humite · 书林`), **Subtitle**, **Default Language (`zh-CN` / `en`)**, and **Site Description**.
- Configure canonical **Site URL**, SEO keywords, **Allow Search Engine Indexing** (when off, Humite emits `X-Robots-Tag: noindex, nofollow` and restrictive `robots.txt` rules automatically), and footer copyright/contact details.

![Settings — Website & Reading: Site Title, Default Locale, Domain & Search Indexing](/humite-assets/screenshots/humite-settings-site.png)

In **Reader Fonts (`#services/reader-fonts`)**, upload licensed `.ttf`, `.otf`, `.woff`, or `.woff2` typefaces so every reader can select them inside the online reader.

## 5. External Services: 8 AI Providers, Open Catalogs & SMTP Mail

Under **External Services → AI Services (`#services/ai`)**, Humite provides native presets for **8 LLM providers**: **OpenAI, DeepSeek, Zhipu (GLM), Qwen, SiliconFlow, Anthropic, Google Gemini**, and air-gapped local **Ollama**:

![Settings — External Services: AI Toggle, Fallback Strategy & Encrypted Provider Credentials](/humite-assets/screenshots/humite-settings-ai.png)

- API keys are encrypted at rest with `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` (`AES-256-GCM`) and never echoed back in plaintext; click **Test Saved Configuration** to verify connectivity live.
- **Metadata Sources (`#services/metadata`)**: Enable, disable, or reorder **Open Library** and **Wikidata** lookups.
- **Mail Service (`#services/mail`)**: Configure SMTP credentials and sender address for self-service password recovery emails.

## 6. System Self-Updates & Runtime Advanced Settings

### System Updates (`#system/updates`)

Displays your running version (`1.0.0`), runtime environment, release channel (**Stable Only** vs. **Include Pre-releases**), and automatic check interval (`1–168` hours). When deployed with `bash docker/deploy.sh --self-update-proxy`, administrators can pull new images and trigger rolling upgrades right from this panel:

![Settings — System Updates: Running Version, Release Channel & Scheduled Check Interval](/humite-assets/screenshots/humite-settings-updates.png)

### Advanced Settings (`#advanced`, Owner-only)

Runtime quotas and feature switches live directly in **Advanced Settings**—eliminating container restarts for quota tuning:
- **Enable 3D Library**: Show or hide the 3D Ming Library entry on low-power devices.
- **Upload & Retention Limits**: Dynamically adjust max book file size (`1 MB–100 GB`, default `2048 MB`), max files per batch (`1–500`, default `20`), draft upload retention (`1–720` hours, default `24h`), max cover size (default `20 MB`), max font size (default `25 MB`), and Recycle Bin / file version retention (`1–3650` days, default `30d`).
- **Custom Updates Manifest URL**: Point update checks to an internal mirror if running on an isolated network.

![Settings — Advanced Settings: 3D Library Toggle & Dynamic Upload/Retention Quotas](/humite-assets/screenshots/humite-settings-advanced.png)

Next, deploy Humite cleanly in production across Docker hosts, Synology/QNAP NAS units, Feiniu fnOS, and HTTPS reverse proxies: [Production Deployment Guide](deployment.md).
