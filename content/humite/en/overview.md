---
title: "Meet Humite: Capabilities, Supported Formats & Household Privacy"
description: Explore Humite's self-hosted philosophy, 10 native ebook and comic formats, six core reading workflows, and strict per-account privacy boundaries for family libraries.
---

When hundreds of ebooks and long-form essays accumulate across laptop folders, external drives, cloud disks, and chat attachments, three frustrations inevitably appear: **finding a book means digging through nested directories**, **switching from a tablet to a desktop loses your page and margin notes**, and **bookmarked blog posts or WeChat essays quietly disappear offline**.

**Humite (书林)** solves all three as a **self-hosted private and family digital library**. Running on your own NAS, mini PC, or cloud VM, Humite keeps every original book file, cover image, highlight, reading essay, knowledge node, and clipped web illustration directly on your own storage—with zero lock-in to commercial reading platforms.

![Humite Four Core Design Pillars](/humite-assets/humite-pillars.svg)

## Six Core Capabilities

### 1. Ten Native Ebook & Comic Formats with Smart Cataloging

Humite natively ingests and catalogs **`EPUB`, `PDF`, `MOBI`, `AZW`, `AZW3`, `KFX`, `FB2`, `TXT`, `CBZ`, and `DJVU` (10 formats total)**:
- **Client-Side SHA-256 Precheck**: Before uploading bytes, your browser hashes each file locally to catch exact duplicates instantly.
- **Open Catalogs + 8 AI Providers**: Extract embedded OPF/PDF metadata and covers automatically, query **Open Library** and **Wikidata** in one click, or connect OpenAI, DeepSeek, Qwen, Zhipu, SiliconFlow, Anthropic, Google Gemini, or local Ollama to complete descriptions, identifiers, and **Thema 1.6 subject classifications**.
- **At-a-Glance Reading Analytics**: The **Library Overview** dashboard tracks total holdings, finished titles, weekly reading duration, and daily reading activity bars.

![Library Overview: Holdings Metrics, Weekly Reading Chart & Continue Reading](/humite-assets/screenshots/humite-library-overview.png)

### 2. Three-Engine Paper-Toned Web Reader & Five-Color Annotations

Read every format directly in desktop, tablet, or mobile browsers without installing proprietary client apps:
- **Three Specialized Reader Engines**: `EPUB` runs on a reflowable `CFI`-anchored engine with realistic page-turn transitions and footnote popovers; `PDF` runs on a high-DPI paginated canvas + text-selection engine with two-page spreads; `MOBI / AZW / AZW3 / KFX / FB2 / TXT / CBZ / DJVU` render online through Humite's structured chapter and image extraction reader.
- **Five Colors, Three Styles & Four Export Formats**: Drag across any passage to apply **Yellow, Green, Pink, Blue, or Orange** marks in **Highlight, Underline, or Bold** style, attach Markdown notes, and export a book's annotations to `DOCX`, `XLSX`, `Markdown`, or `CSV`.

![Humite EPUB Reader with Multi-Color Highlights and Underlines](/humite-assets/screenshots/humite-reader.png)

### 3. Two-Story 3D Ming-Dynasty Pavilion ("Ming Library / 观文藏阁")

Humite embeds a live WebGL architectural sanctuary modeled on classical Ming-dynasty imperial timber book pavilions:
- Enter through **Guanwen Gate**, cross five carved white-marble **Golden Water Bridges**, and explore a courtyard flanked by Chongwen Hall, Jigu Hall, stele pavilions, and an eastern mountain-and-lake landscape with a 22-meter waterfall.
- Inside the two-story main hall, nanmu bookcases are **mapped 1:1 to the real books** in your catalog and grouped by Thema disciplines. Switch among five atmospheres (**Clear Day, Dawn Mist, Autumn Woods, Winter Snow, Dusk**), pull any 3D volume off the shelf to inspect or open in the reader, and draw an illustrated **Daily Reading Card** with a verbatim book quote.

![3D Ming Library Courtyard: Five Marble Golden Water Bridges & Main Hall](/humite-assets/screenshots/ming-library-courtyard.png)

### 4. Evidence-Backed Cross-Book Knowledge Graph

Every concept node in Humite's **Knowledge Graph** must carry verifiable source-text evidence (`quote` + `locator`) from the book body rather than ungrounded AI hallucinations. When multiple books share core concepts, an interactive force-directed network links them together so you can click any concept node to filter matching volumes and jump back to the exact passage.

![Cross-Book Force-Directed Knowledge Graph](/humite-assets/screenshots/humite-knowledge-graph.png)

### 5. Offline Web & WeChat Article Clipping

Paste one or multiple `HTTPS` article links into **Articles**, and Humite fetches clean prose while downloading every inline image onto your local disk. Even if the original site vanishes years later, your illustrated copy remains intact, searchable, highlightable, and organizable into themed **Article Collections**.

![Articles Gallery: Locally Archived Illustrated Long-Form Essays](/humite-assets/screenshots/humite-articles.png)

### 6. TOTP-Gated, Zero-Plaintext Browser Encrypted Vault

Sensitive journals, contracts, manuscripts, or private books belong in your personal **Encrypted Vault**:
- Every visit requires a 6-digit RFC 6238 TOTP authenticator code (or a one-time 32-hex recovery code).
- Files are sliced into **`1 MiB` chunks and encrypted with `AES-256-GCM` inside browser WebCrypto memory** before upload; hiding the tab, navigating away, locking manually, or idling past the 5-minute window immediately zero-fills in-memory keys.

![Unlocked Encrypted Vault Showing AES-256-GCM Protected Books](/humite-assets/screenshots/humite-vault-unlocked.png)

## Household Roles & Strict Privacy Boundaries

Humite defines four roles so an entire household can share a curated library while keeping personal reading activity strictly isolated at the SQL query layer:

| Role | Intended For | Default Capabilities |
| --- | --- | --- |
| **Site Owner (`OWNER`)** | The primary host who initialized Humite (unique per site) | Holds all **64 permissions** permanently, plus exclusive Owner-only controls for editing the role permission matrix, promoting/demoting admins, configuring site branding & SMTP mail, permanently purging the Recycle Bin, and tuning runtime **Advanced Settings**. |
| **Administrator (`ADMIN`)** | Trusted co-curators in your household | Holds full day-to-day catalog and user governance: uploading & editing books, batch ZIP import/export, controlled file renames & restores, creating member accounts, and configuring AI & reader fonts. |
| **Member (`MEMBER`)** | Family readers, kids, and close friends | Holds **29 everyday reading & creation permissions**: browsing and searching the catalog, reading & downloading books, saving private annotations and essays, building personal or shared booklists, clipping articles, and using a private Encrypted Vault—without modifying shared catalog files. |
| **Guest (`GUEST`)** | Unauthenticated visitors (optional) | Holds **8 public read-only permissions** scoped strictly to books explicitly marked **Public Display** and public booklists/articles. |

Privacy guarantee:
- **Shared across members**: Committed library books, official shelves, and booklists/articles/essays explicitly shared with library members.
- **Strictly private per account**: Reading progress positions, daily reading duration, personal Read/Archived flags, 5-color highlights and notes, private clipped articles, and each user's Encrypted Vault. **Neither Administrators nor the Site Owner can inspect another member's private reading progress, private annotations, or Encrypted Vault.**

Ready to launch your own instance? Continue to [5-Minute Install & First Book](getting-started.md).
