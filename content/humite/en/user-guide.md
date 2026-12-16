---
title: Sign-In, Navigation, Mobile Layout & Global Search
description: Master Humite's desktop top navigation bar, mobile 5-tab bottom bar, four reading themes, live zh-CN/en language switching, personal profile settings, and cross-library search.
---

Once Humite is running, everyone in your household can move effortlessly between a desktop monitor, an iPad on the couch, and a phone browser on the commute using the exact same URL. This chapter tours Humite's responsive navigation shell, theme and locale controls, global search, and personal account settings.

## 1. Desktop Top Navigation Bar

On desktop and landscape tablet viewports, the top navigation bar separates **five primary content destinations** on the left from **four global utilities** on the right:

![Desktop Top Navigation Bar & Two-Row Book Gallery](/humite-assets/screenshots/humite-library-desktop.png)

### Five Primary Content Destinations
1. **Library (Dropdown)**:
   - **All Books (`/library`)**: Your main cover gallery with instant format filters (all 10 ebook/comic formats), sort modes (Recently Added, Recently Read, Title, Publication Date), personal status filters (Unread, Read, Archived), and expandable Thema subject filtering.
   - **Library Overview (`/library/overview`)**: Personal reading metrics, weekly reading-time bar chart, and one-click **Continue Reading** cards.
   - **Knowledge Graph (`/knowledge-graph`)**: Interactive force-directed concept network built from verified book quotes.
   - **3D Library (`/virtual-library`)**: Enter the two-story WebGL **Ming Library (观文藏阁)** (owners can toggle this entry anytime in Advanced Settings).
2. **Articles (`/articles`)**: Your offline archive of clipped web articles and illustrated WeChat essays.
3. **Discover (`/discover`)**: Curated recommendation shelves, official and personal **Booklists**, and **Article Collections**.
4. **Reading Notes (Dropdown)**: Unified hub for **Book Notes (`/annotations/books`)**, **Article Notes (`/annotations/articles`)**, and long-form Markdown reading essays.
5. **Vault (`/vault`)**: Your TOTP-protected, browser-encrypted personal book safe.

### Four Global Utilities
- **Global Search (Magnifying glass)**: Search across books, clipped articles, booklists, and your own annotations from a single input box.
- **Four Eye-Care Themes (Sun/Moon icon)**: Switch live among **Follow System**, **Paper** (warm archival cream background tuned for long-form reading), **Light** (crisp high-contrast white), and **Night** (low-glare ink dark mode).
- **Bilingual Switcher (Globe icon)**: Toggle instantaneously between **简体中文 (`zh-CN`)** and **English (`en`)**—localizing UI chrome, Thema discipline labels, and backend RFC 9457 error diagnostics alike.
- **Account Avatar Menu**: Jump to **Profile (`/profile`)**, **Vault**, **Settings (`/settings`)**, or **Sign Out**.

## 2. Mobile Five-Tab Bottom Navigation

On portrait phone screens (`390×844` and similar iOS Safari or Android Chrome viewports), Humite replaces top dropdowns with a thumb-friendly **five-tab bottom navigation bar (`Library / Articles / Discover / Notes / Settings`)** and reflows the shelf into a balanced two-column cover grid:

![Mobile Responsive Shelf with Two-Column Covers & Five-Tab Bottom Bar](/humite-assets/screenshots/humite-library-mobile.png)

> Tip: Use **Add to Home Screen** in iOS Safari or Android Chrome to launch Humite full-screen like a dedicated native reading app.

## 3. Cross-Library Global Search

As your library grows to hundreds or thousands of items, type any title, author, ISBN, Thema keyword, or remembered note phrase into the header search bar to open **Global Search (`/search`)**:

![Global Search Grouping Matched Books and Clipped Web Articles](/humite-assets/screenshots/humite-search-global.png)

Global Search enforces two important guarantees:
- **Segmented Results**: Matches are cleanly grouped into **Books**, **Articles**, **Booklists**, and **Reading Notes** so you can jump straight to the right medium.
- **Permission & Privacy Scoping**: Search queries only inspect shared catalog holdings plus **your own** private articles and personal notes—never another household member's private records—and Encrypted Vault metadata remains encrypted client-side outside server plaintext indexes.

## 4. Personal Profile, Password & Account 2FA

Click your avatar in the top-right corner and choose **Profile (`/profile`)** to manage personal preferences and credentials:

![Personal Profile Page: Language Preference, Username & Display Name](/humite-assets/screenshots/humite-profile.png)

1. **Interface Language Preference**: Choose **Auto**, **简体中文**, or **English**. Your choice is saved to your user record in PostgreSQL so every device you sign into speaks your preferred language automatically.
2. **Username & Display Name**: Confirm your current password to rename your login handle (`3–80` allowed characters) or public display name without losing any reading history.
3. **Password, Recovery Email & Login 2FA**: Change your password, bind a verified recovery email address (when SMTP mail is enabled), or manage your personal TOTP authenticator and 10 one-time recovery codes.
   - If an administrator issues a **temporary password** for your account, Humite automatically holds your session on `/change-password` upon sign-in until you set a fresh personal password.

Next, learn how to batch-upload books across all 10 supported formats, match metadata, and keep your shelves spotless: [Uploading, Metadata Enrichment & Shelf Curation](catalog-and-upload.md).
