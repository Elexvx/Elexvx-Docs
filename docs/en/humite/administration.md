---
title: Administration & System Settings
description: Complete administrator guide to Humite's 5 settings groups and 13 panels, RBAC role matrix, library scans, file tasks, recycle bin, fonts, AI, metadata, and SMTP mail.
---

# Administration & System Settings

Humite centralizes instance governance, storage maintenance, user access control, and external integrations under `/settings` (**System Settings**). Defined in `apps/web/src/pages/settings-navigation.ts`, the workspace is organized into **5 groups and 13 panels**, rendered dynamically according to the signed-in user's permissions while enforcing every permission independently on `/api/v1/*` endpoints.

![Humite System Actors & Administrative Use Cases](/humite-assets/diagrams/use-cases.svg)

## Role Hierarchy & Hard Security Boundaries

Granular access is governed by **60 permission codes** in `apps/server/src/main/resources/role-permissions.json` (full table in [Permissions Reference](permissions.md)):

| Role | Purpose | Immutable Server-Side Guardrails |
| --- | --- | --- |
| **`OWNER`** | Permanent instance owner created once via `/setup` | Holds all 60 permissions; **cannot be demoted, disabled, or deleted**. Exclusively controls role permissions (`roles.manage`), permanent recycle-bin purge (`settings.recycle.purge`), security policy (`settings.security.edit`), site branding (`settings.site.*`), and SMTP mail (`settings.mail.*`) |
| **`ADMIN`** | Trusted library curator and member manager | Can upload/edit books, scan library roots, run file operations, restore trashed books, manage non-Owner users, upload fonts, and configure AI/metadata providers; cannot alter Owner or purge recycle bin |
| **`MEMBER`** | Household or team reader | Reads catalog, syncs personal progress, writes personal highlights/reviews/booklists/collections, and uses Personal Vault; download permission (`library.download`) can be toggled by Owner |
| **Anonymous** | Unauthenticated visitor | Restricted to books in `display_catalog_entries` and public booklists when public showcase is enabled; zero write access |

## All 13 Panels in `/settings`

Legacy URL hashes redirect automatically (`#recovery-email` → `/profile`, `#display-books` → `/library`).

### Group 1: Catalog & Files (`catalog`)

1. **Library Roots (`#catalog/library-roots`)** — `settings.roots.view`, `settings.roots.edit`
   - Inspect the deployment-mounted default library root (`/library/main`), online reachability, free disk space, indexed book count, and latest `content_storage_scans` summary.
   - Click **Scan Library** (`POST /api/v1/library-roots/{rootId}/scan`) to queue an asynchronous Worker scan that indexes new EPUB/PDF files by SHA-256 while ignoring `.humite-*` and legacy `.silvae-*` directories.
   - *UI Scope*: The web UI governs the single configured default library root and does not expose arbitrary host path mounting.
2. **File Operations (`#catalog/operations`)** — `settings.operations.view`
   - Monitor queued, running, succeeded, and failed physical file tasks (renames, EPUB/PDF metadata writebacks, trash moves, restores, and version rollbacks) with stage progress, operator, and structured `errorCode` diagnostics.
3. **Recycle Bin (`#catalog/recycle-bin`)** — `settings.recycle.view`, `settings.recycle.restore`, `settings.recycle.purge` (`OWNER` only)
   - Deleting a book moves its physical file safely into `.humite-trash` (`recycle_bin_entries`). Curators can preview path conflicts and **Restore** books intact; **only `OWNER`** can permanently purge files from disk.

### Group 2: Users & Permissions (`users`)

4. **Users (`#users` / `/admin/users`)** — `settings.users.view`, `settings.users.create`, `settings.users.manage`
   - Provision member or admin accounts with temporary passwords (forcing `/change-password` on first login), suspend/reactivate accounts, issue credential resets, and revoke all active sessions for a user.
5. **Role Permissions (`#users/roles`, `OWNER` only)** — `roles.manage`
   - Customize which of the 60 permissions are granted to `ADMIN` and `MEMBER` with automatic prerequisite dependency checks (e.g., `reader.annotate` requires `reader.read` and `library.view`) and optimistic `revision` saving.

### Group 3: Sign-In & Security (`security`)

6. **Security Policy (`#users/security`)** — `settings.security.view`, `settings.security.edit` (`OWNER` only)
   - Toggle open self-registration (`/register`), configure `password_policy` length/complexity rules, and review session & 2FA settings.
7. **Active Sessions (`#users/sessions`)** — `settings.sessions.view`, `settings.sessions.revoke`
   - Inspect live `spring_session` records across accounts and immediately revoke individual sessions or entire user session trees via `session_revocation`.
8. **Sign-In & Audit Logs (`#users/logins`)** — `settings.logs.view`
   - Audit authentication successes/failures, 2FA enrollments/resets, role updates, and administrative actions in `audit_events`. Passwords, tokens, encryption keys, and private content are never logged.

### Group 4: Website & Reading (`website`)

9. **Personalization (`#services/personalization`, `OWNER` only)** — `settings.site.view`, `settings.site.edit`
   - Set site title (default `Humite`), subtitle, anonymous public showcase visibility, and whether the **3D Ming Library** entry is enabled (`site_settings`).
10. **Reader Fonts (`#services/reader-fonts`)** — `settings.fonts.view`, `settings.fonts.edit`
    - Upload custom `.woff2`, `.ttf`, or `.otf` reading fonts (up to **25 MiB** per file via `HUMITE_FONT_MAX_FILE_SIZE`), toggle availability for the EPUB reader, or remove unused fonts.

### Group 5: External Services (`services`)

11. **AI Services (`#services/ai`)** — `settings.ai.view`, `settings.ai.edit`
    - Built-in support for **8 providers**: `OpenAI`, `DeepSeek`, `Zhipu GLM`, `Qwen`, `SiliconFlow`, `Anthropic`, `Google Gemini`, and local `Ollama`.
    - Configure global AI enablement, auto-match on upload, candidate limits, custom `Base URL`, model IDs, and API keys (encrypted at rest using `HUMITE_AI_SETTINGS_ENCRYPTION_KEY`).
12. **Metadata Sources (`#services/metadata`)** — `settings.metadata.view`, `settings.metadata.edit`
    - Enable/prioritize **Open Library**, **Google Books** (optional API key), and **Wikidata**, and manage `metadata_lookup_cache`.
13. **Mail Service (`#services/mail`, `OWNER` only)** — `settings.mail.view`, `settings.mail.edit`
    - Configure SMTP host, port, STARTTLS/SSL mode, sender identity, and credentials (`mail_settings`), and send a live test email to verify password-recovery delivery.

## Production Hardening Checklist

1. Complete `/setup` over LAN, enroll **TOTP 2FA** on the `OWNER` account, and store the 10 recovery codes offline.
2. Disable open registration in `#users/security` unless intentionally running a community instance.
3. Back up both `HUMITE_AI_SETTINGS_ENCRYPTION_KEY` and `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` alongside PostgreSQL and `humite-data`—losing `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` permanently locks encrypted Vault envelopes.
4. Put TLS termination in front of port `8080`, set `HUMITE_SESSION_COOKIE_SECURE=true`, and configure an exact `HUMITE_PUBLIC_BASE_URL`.
