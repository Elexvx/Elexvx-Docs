---
title: Account, Navigation & Global Search
description: Navigate Humite across desktop and mobile, switch Paper/Light/Dark themes, manage account security & recovery email, and run parallel global searches.
---

# Account, Navigation & Global Search

Humite provides a calm, distraction-free reading shell designed around warm honey-amber and archival paper tones (`HumiteThemeProvider`), scaling cleanly from wide desktop monitors down to mobile phones.

## Desktop & Mobile Navigation Structure

### Primary Workspace Entries

Once signed in, the top navigation bar and user menu organize daily workflows into clear destinations:

| Entry | Route | Purpose |
| --- | --- | --- |
| **Library (藏书楼)** | `/library` | Browse, filter, and sort the full EPUB/PDF catalog (or public showcase when signed out) |
| **Overview (楼中一览)** | `/library/overview` | Inspect collection metrics, recently read books, and your daily focused reading time |
| **Booklists (主题书目)** | `/booklists` | Explore public curated lists or build your own annotated reading lists |
| **Knowledge Graph (学脉图)** | `/knowledge-graph` | Traverse cross-book concepts, thinkers, and verbatim evidence snippets |
| **Ming Library (观文藏阁)** | `/virtual-library` | Enter the embedded 3D two-story Ming-dynasty library hall and garden |
| **Articles (文钞馆)** | `/articles` | Capture web articles offline, edit Markdown inline, and organize `/article-collections` |
| **Reading Notes (读书录)** | `/annotations` | Review, filter, and export your personal book highlights, article notes, reviews, and essays |
| **Personal Vault (秘阁)** | `/vault` | Unlock your TOTP-protected client-side encrypted private bookshelf |
| **Profile & Settings** | `/profile`, `/settings` | Manage display name, password, recovery email, 2FA TOTP, active sessions, and admin panels |

On mobile viewports (such as `390 × 844`), primary links collapse into a touch-friendly drawer while keeping search, theme switching, and reader controls within thumb reach.

## Three Visual Themes & Storage Resilience

Switch visual modes anytime from the header toggle:

- **Paper (纸感)**: Warm archival parchment background with reduced glare for multi-hour long-form reading.
- **Light (明亮)**: Crisp high-contrast daylight palette for catalog curation and metadata editing.
- **Dark (夜间)**: Low-luminance slate and warm amber accents for night reading.

Theme preferences, reader typography settings, and unsaved highlight drafts are persisted through `apps/web/src/utils/local-preferences.ts`. Even in restricted private-browsing contexts or when browser `localStorage` quota is full, Humite gracefully falls back to in-memory state without crashing the page or interrupting reading.

## Account Lifecycle, Password & Recovery Email

1. **Signing In & Registration (`/login`, `/register`)**
   - Sign in with your username and password to receive an `HttpOnly`, `SameSite=Strict` `HUMITE_SESSION` cookie.
   - Self-service member registration at `/register` is only available when the Owner explicitly enables open registration in `/settings#users/security`; otherwise accounts are provisioned by `OWNER` or `ADMIN`.
2. **Mandatory Temporary Password Change (`/change-password`)**
   - When an administrator creates your account or resets your credentials with a temporary password, your next login automatically redirects to `/change-password` until you set a personal password compliant with `password_policy`.
3. **Binding a Recovery Mailbox (`/profile`)**
   - When SMTP mail is configured by the Owner, bind and verify your personal recovery email in `/profile` (`recovery_mailboxes`).
   - If you forget your password later, submit `/forgot-password` to receive a single-use time-limited reset link (`/recover`). Resetting a password automatically revokes older sessions via `session_revocation`.
4. **Two-Factor Authentication (TOTP) & Active Sessions (`/profile`)**
   - Enroll any standard RFC 6238 authenticator app (1Password, Apple Passwords, Authy, Google Authenticator) in `/profile` and store the **10 single-use recovery codes** offline.
   - Review and revoke your own signed-in browsers/devices directly from `/profile`.

## Parallel Multi-Source Global Search (`/search`)

Pressing the global search bar queries `/search` across **five domains in parallel** while respecting your role and ownership boundaries:

1. **Books**: Matches titles, subtitles, authors, ISBNs, publishers, series, and tags.
2. **Authors & Series**: Surfaces normalized creator and series entries to jump straight into filtered shelves.
3. **Booklists**: Matches your own lists plus publicly shared curated lists.
4. **Articles (文钞馆)**: Searches captured web articles and Markdown notes accessible to your account.
5. **Personal Reading Notes**: Searches **only your own** book highlights, article annotations, reviews, and essays—never leaking another user's notes into search results.

> Note: Encrypted Personal Vault (`vault_objects`) titles and contents are encrypted client-side and are intentionally excluded from server-side global search; search Vault items inside `/vault` after unlocking with TOTP.
