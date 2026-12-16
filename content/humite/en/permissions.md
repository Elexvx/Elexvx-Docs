---
title: RBAC Permissions Matrix (64 Permission Codes)
description: Authoritative reference for all 64 granular RBAC permission codes in Humite v1.0.0 (015539f), including page/action kinds, parent dependency chains (requires), default role grants, and Owner-only hard guards.
---

Defined canonically in **`apps/server/src/main/resources/role-permissions.json`** and dynamically customizable in PostgreSQL (`role_permission_policy`), Humite enforces **64 granular permission codes** organized as a dependency-checked tree of `page` and `action` capabilities.

## 1. Four-Role Default Grants & Hard Security Ceilings

| Role | Display Name | Default Grants | Hard Guardrails |
| --- | --- | --- | --- |
| `OWNER` | Site Owner | **64 / 64** | Permanently holds all 64 permissions; exclusively guards Role Permissions (`#users/roles`), user role changes, Site Settings (`#services/personalization`), Mail (`#services/mail`), permanent Recycle Bin purge, and Advanced Settings (`#advanced`) |
| `ADMIN` | Administrator | **64 / 64** (subject to `OWNER`-only endpoint guards) | Configurable by the Site Owner across catalog, user, security, font, AI, and update panels |
| `MEMBER` | Member | **29 / 64** | Full reading, downloading, 5-color annotations, essays, booklists, web clipping, and personal Encrypted Vault; cannot be granted `/settings` administration codes |
| `GUEST` | Unauthenticated Guest | **8 / 64** | Restricted strictly to public read-only catalog/reader/discover codes, scoped to `display_catalog_entries` and `PUBLIC` items |

## 2. Complete 64-Permission Catalog & Dependency Matrix

| # | Permission Code | Group & Capability | Prerequisite (`requires`) | Default Roles |
| --- | --- | --- | --- | --- |
| 1 | `library.view` | Library · View All Books & Book Details (Page) | — | `OWNER / ADMIN / MEMBER / GUEST` |
| 2 | `library.query` | Library · Query Book Catalog (Action) | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 3 | `library.download` | Library · Download Original Book Files (Action) | `library.view` | `OWNER / ADMIN / MEMBER` |
| 4 | `library.overview` | Library · Page: library.overview (Page) | `library.view` | `OWNER / ADMIN / MEMBER` |
| 5 | `library.upload` | Library · Upload New Books (Action) | `library.view` | `OWNER / ADMIN / MEMBER` |
| 6 | `library.edit` | Library · Action: library.edit (Action) | `library.view` | `OWNER / ADMIN` |
| 7 | `library.organize` | Library · Action: library.organize (Action) | `library.view` | `OWNER / ADMIN` |
| 8 | `library.files` | Library · Action: library.files (Action) | `library.view` | `OWNER / ADMIN` |
| 9 | `library.trash` | Library · Action: library.trash (Action) | `library.view` | `OWNER / ADMIN` |
| 10 | `reader.read` | Reader · Stream Book Content (Page) | `library.details.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 11 | `reader.annotate` | Reader · Create Book Highlights, Notes & Bookmarks (Action) | `reader.read` | `OWNER / ADMIN / MEMBER` |
| 12 | `knowledge.view` | Knowledge Graph · Read Extracted Knowledge Points (Page) | `library.view` | `OWNER / ADMIN / MEMBER` |
| 13 | `knowledge.generate` | Knowledge Graph · Trigger AI Knowledge Extraction (Action) | `knowledge.view` | `OWNER / ADMIN` |
| 14 | `virtual.view` | Virtuallibrary · Page: virtual.view (Page) | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 15 | `articles.view` | Articles · Browse Clipped Articles (Page) | — | `OWNER / ADMIN / MEMBER` |
| 16 | `articles.edit` | Articles · Action: articles.edit (Action) | `articles.view` | `OWNER / ADMIN` |
| 17 | `articles.collections.edit` | Articles · Action: articles.collections.edit (Action) | `articles.collections.view` | `OWNER / ADMIN / MEMBER` |
| 18 | `booklists.view` | Booklists · Browse Booklists & Details (Page) | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 19 | `booklists.edit` | Booklists · Create & Manage Booklists (Action) | `booklists.view` | `OWNER / ADMIN / MEMBER` |
| 20 | `notes.view` | Reading Notes · View Reading Notes & Reviews (Page) | — | `OWNER / ADMIN / MEMBER` |
| 21 | `notes.edit` | Reading Notes · Organize & Export Notes (Action) | `notes.posts.view` | `OWNER / ADMIN / MEMBER` |
| 22 | `vault.use` | Encrypted Vault · Page: vault.use (Page) | — | `OWNER / ADMIN / MEMBER` |
| 23 | `vault.read` | Encrypted Vault · Unlock & Read Encrypted Vault Books (Action) | `vault.use` | `OWNER / ADMIN / MEMBER` |
| 24 | `vault.upload` | Encrypted Vault · Encrypt & Upload Books to Vault (Action) | `vault.use` | `OWNER / ADMIN / MEMBER` |
| 25 | `vault.delete` | Encrypted Vault · Delete Encrypted Vault Objects (Action) | `vault.use` | `OWNER / ADMIN / MEMBER` |
| 26 | `settings.roots.view` | Settingsroots · View Library Roots Health (Page) | — | `OWNER / ADMIN` |
| 27 | `settings.roots.edit` | Settingsroots · Recheck & Manage Library Roots (Action) | `settings.roots.view` | `OWNER / ADMIN` |
| 28 | `settings.operations.view` | Settingsoperations · View Controlled File Operations History (Page) | — | `OWNER / ADMIN` |
| 29 | `settings.recycle.view` | Settingsrecycle · View Recycle Bin (Page) | — | `OWNER / ADMIN` |
| 30 | `settings.recycle.restore` | Settingsrecycle · Restore Books from Recycle Bin (Action) | `settings.recycle.view` | `OWNER / ADMIN` |
| 31 | `settings.recycle.purge` | Settingsrecycle · Permanently Purge Recycle Bin (Owner-guarded) (Action) | `settings.recycle.view` | `OWNER / ADMIN` |
| 32 | `settings.users.view` | Settingsusers · View User Directory (Page) | — | `OWNER / ADMIN` |
| 33 | `settings.users.create` | Settingsusers · Create User Accounts (Action) | `settings.users.view` | `OWNER / ADMIN` |
| 34 | `settings.users.manage` | Settingsusers · Enable/Disable Users & Issue Temporary Passwords (Action) | `settings.users.view` | `OWNER / ADMIN` |
| 35 | `settings.sessions.view` | Settingssessions · View Active User Sessions (Page) | — | `OWNER / ADMIN` |
| 36 | `settings.sessions.revoke` | Settingssessions · Revoke User Sessions (Action) | `settings.sessions.view` | `OWNER / ADMIN` |
| 37 | `settings.logs.view` | Settingslogs · Page: settings.logs.view (Page) | — | `OWNER / ADMIN` |
| 38 | `settings.security.view` | Settingssecurity · View Sign-in & Security Policy (Page) | — | `OWNER / ADMIN` |
| 39 | `settings.security.edit` | Settingssecurity · Update Sign-in & Password Security Policy (Action) | `settings.security.view` | `OWNER / ADMIN` |
| 40 | `settings.fonts.view` | Settingsfonts · View Custom Reader Fonts (Page) | — | `OWNER / ADMIN` |
| 41 | `settings.fonts.edit` | Settingsfonts · Upload & Manage Custom Reader Fonts (Action) | `settings.fonts.view` | `OWNER / ADMIN` |
| 42 | `settings.ai.view` | Settingsai · View AI Service Configuration (Page) | — | `OWNER / ADMIN` |
| 43 | `settings.ai.edit` | Settingsai · Configure AI Providers & API Keys (Action) | `settings.ai.view` | `OWNER / ADMIN` |
| 44 | `settings.site.view` | Settingssite · View Site Branding & Indexing Settings (Owner-only) (Page) | — | `OWNER / ADMIN` |
| 45 | `settings.site.edit` | Settingssite · Edit Site Branding & Indexing Settings (Owner-only) (Action) | `settings.site.view` | `OWNER / ADMIN` |
| 46 | `settings.advanced.view` | Settings · Advanced Settings · View Runtime Advanced Settings (Owner-only) (Page) | — | `OWNER / ADMIN` |
| 47 | `settings.advanced.edit` | Settings · Advanced Settings · Update Runtime Quotas & Feature Switches (Owner-only) (Action) | `settings.advanced.view` | `OWNER / ADMIN` |
| 48 | `settings.mail.view` | Settingsmail · View SMTP Mail Settings (Owner-only) (Page) | — | `OWNER / ADMIN` |
| 49 | `settings.mail.edit` | Settingsmail · Configure SMTP Mail Service (Owner-only) (Action) | `settings.mail.view` | `OWNER / ADMIN` |
| 50 | `roles.manage` | Roles · Page: roles.manage (Page) | — | `OWNER / ADMIN` |
| 51 | `library.details.view` | Library · Page: library.details.view (Page) | `library.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 52 | `library.search.view` | Library · Page: library.search.view (Page) | — | `OWNER / ADMIN / MEMBER / GUEST` |
| 53 | `booklists.details.view` | Booklists · Page: booklists.details.view (Page) | `booklists.view` | `OWNER / ADMIN / MEMBER / GUEST` |
| 54 | `articles.read` | Articles · Open Article Reader (Page) | `articles.view` | `OWNER / ADMIN / MEMBER` |
| 55 | `articles.annotate` | Articles · Highlight & Annotate Articles (Action) | `articles.read` | `OWNER / ADMIN / MEMBER` |
| 56 | `articles.collections.view` | Articles · Page: articles.collections.view (Page) | — | `OWNER / ADMIN / MEMBER` |
| 57 | `articles.collections.details.view` | Articles · Page: articles.collections.details.view (Page) | `articles.collections.view` | `OWNER / ADMIN / MEMBER` |
| 58 | `notes.books.view` | Reading Notes · Access Book Notes Hub (Page) | `notes.view` | `OWNER / ADMIN / MEMBER` |
| 59 | `notes.articles.view` | Reading Notes · Access Article Notes Hub (Page) | `notes.view` | `OWNER / ADMIN / MEMBER` |
| 60 | `notes.posts.view` | Reading Notes · Page: notes.posts.view (Page) | `notes.view` | `OWNER / ADMIN / MEMBER` |
| 61 | `settings.metadata.view` | Settingsai · View Bibliographic Metadata Sources (Page) | — | `OWNER / ADMIN` |
| 62 | `settings.metadata.edit` | Settingsai · Configure Metadata Sources (Action) | `settings.metadata.view` | `OWNER / ADMIN` |
| 63 | `settings.updates.view` | Settings · System Updates · View System Updates Status (Page) | — | `OWNER / ADMIN` |
| 64 | `settings.updates.manage` | Settings · System Updates · Check Updates & Trigger Container Self-Update (Action) | `settings.updates.view` | `OWNER / ADMIN` |

Next, review the full functional, security, and cross-viewport QA verification matrix: [QA Verification Checklist](qa-checklist.md).
