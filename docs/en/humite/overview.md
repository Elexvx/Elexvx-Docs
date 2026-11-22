---
title: Product Overview & Boundaries
description: Understand Humite's core capabilities, four-tier access model, public vs. private isolation rules, and explicit engineering boundaries.
---

# Product Overview & Boundaries

**Humite (书林)** turns folders of **EPUB** and **PDF** files on a home NAS or private server into a structured, multi-user scholarly library. Instead of forcing every household member to share reading positions or exposing private files to anonymous visitors, Humite separates **shared catalog curation** from **strictly isolated personal reading workspaces**.

![Humite System Overview & Actor Use Cases](/humite-assets/diagrams/use-cases.svg)

## Four Core Design Principles

1. **Your NAS Files Stay Authoritative**: Books remain standard `.epub` and `.pdf` files inside your mounted library directory (`/library/main`). Every destructive or mutating file operation (rename, metadata writeback, trash, restore) runs through a two-phase preview, SHA-256 fingerprint check, Worker lease, and `.humite-versions` backup.
2. **Shared Shelf, Private Desk**: Catalog metadata, covers, categories, and public booklists can be shared across members, while reading progress, daily reading time, highlights, marginalia, private essays, private collections, and Personal Vault objects are strictly isolated per `user_id`.
3. **Human-in-the-Loop Curation**: Online metadata lookups (**Open Library**, **Google Books**, **Wikidata**) and **AI enrichment** (8 built-in LLM providers) always produce reviewable candidates with evidence—never silently overwriting your catalog.
4. **Defense-in-Depth Self-Hosting**: Same-origin `HUMITE_SESSION` cookies (`HttpOnly`, `SameSite=Strict`), CSRF double-submit tokens, 60 granular RBAC permissions, SSRF-hardened web capture, and TOTP-bound Vault session windows protect every endpoint on the server side.

## 12 Core Subsystems at a Glance

| Subsystem | Primary Route | What It Delivers |
| --- | --- | --- |
| **1. Catalog & Public Display** | `/library` | Multi-facet filtering (author, category, Thema 1.6 subject, tag, series, language, format, reading status), sorting, and curated anonymous public showcase |
| **2. Reading Overview** | `/library/overview` | Collection composition metrics, active reading shelf, and per-user daily focused reading duration (`reading_time_daily`) |
| **3. Streaming Upload Workbench** | `/library/uploads/:uploadId` | Up to 20 files per batch (up to `2 GiB` per file), SHA-256 content deduplication, multi-source metadata matching, AI enrichment, cover cropping, and atomic commit |
| **4. Dual-Engine Reader** | `/reader/:bookId` | Reflowable EPUB.js reader with custom WOFF2/TTF/OTF fonts + HTTP `Range`-streamed PDF.js reader with dual-page & cross-page selection, plus offline progress replay |
| **5. Reading Notes & Posts** | `/annotations` | Unified hub for book highlights, article highlights, star ratings, structured book reviews, and long-form essays with Markdown export |
| **6. Curated Booklists** | `/booklists` | Personal or publicly shared thematic reading lists with per-book commentary and custom ordering |
| **7. Knowledge Graph** | `/knowledge-graph` | Cross-book concept, figure, and school-of-thought graph backed by verbatim sampled text evidence |
| **8. 3D Ming Library (观文藏阁)** | `/virtual-library` | Embedded Three.js two-story Ming palace hall (54 shelves / **3,672 book slots** mapped 1:1 to real catalog entries) surrounded by an open classical garden and quote pavilion |
| **9. Articles & Collections (文钞馆)** | `/articles` | SSRF-protected web clipping with localized offline images, rendered-mode inline Markdown editing, reading progress, and collections |
| **10. Encrypted Personal Vault (秘阁)** | `/vault` | Session-bound TOTP 2FA (5-minute auto-renewing window + instant lock on tab hide) + server-enveloped 32-byte key + browser Web Crypto `1 MiB AES-256-GCM` chunk encryption |
| **11. Controlled File Operations** | `/settings#catalog/operations` | Two-phase preview, `Idempotency-Key` queueing, 30-second Worker leases, metadata writeback with version history, and Owner-purged recycle bin |
| **12. Settings, RBAC & Audit** | `/settings` | 5 groups / 13 panels governing library scans, users, 60-permission role matrix, password/session policy, custom fonts, 8 AI providers, metadata sources, and SMTP mail |

## Access Tiers & Visibility Matrix

| Capability | Anonymous Visitor | `MEMBER` (Default) | `ADMIN` (Default) | `OWNER` (Immutable) |
| --- | --- | --- | --- | --- |
| Browse public display catalog & public booklists | Yes | Yes | Yes | Yes |
| Browse full catalog, read online & sync own progress | No | Yes | Yes | Yes |
| Create personal highlights, reviews, booklists & collections | No | Yes | Yes | Yes |
| Use TOTP-protected encrypted Personal Vault (`<= 100 MiB`/file) | No | Yes | Yes | Yes |
| Upload books, edit catalog metadata, clip/edit shared articles | No | Configurable (Off) | Yes | Yes |
| Scan library root, rename/writeback files, restore from recycle bin | No | No | Yes | Yes |
| Manage non-Owner users, active sessions, fonts, AI & metadata | No | No | Yes | Yes |
| Edit 60-permission RBAC matrix, site branding, security & SMTP | No | No | No | **Owner Only** |
| Permanently purge files from recycle bin | No | No | No | **Owner Only** |

## Explicit Engineering Boundaries

- **Single Deployment-Configured Library Root in UI**: Humite manages the default mounted library directory (`HUMITE_LIBRARY_MAIN`) configured at deployment time rather than exposing arbitrary host filesystem mounting in the browser.
- **Structured AI Only (`410 BOOK_AI_DISABLED` for Book Chat)**: AI providers assist with upload matching, Thema 1.6 classification, evidence-backed Knowledge Graph extraction, and vocabulary normalization; free-form Q&A over copyrighted book full text via `/api/v1/ai/assistance` (`sourceType=BOOK`) is intentionally disabled.
- **Server-Enveloped Vault Threat Model**: Vault `v3 two-factor` seals each user's 32-byte master key on the server with `HUMITE_TWO_FACTOR_ENCRYPTION_KEY` and releases it only to a TOTP-verified session while encrypting/decrypting `1 MiB` file chunks in browser memory. It protects against database dumps, stolen NAS disks, and hijacked unverified sessions, without claiming zero-knowledge immunity against a compromised server host holding the active instance key.
