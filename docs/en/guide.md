---
title: About and Maintenance
description: Learn about the active Humite documentation module, source baseline, search workflow, and maintenance pipeline on Elexvx Docs.
---

# About and Maintenance

Elexvx Docs hosts comprehensive usage, architecture, API, and deployment reference documentation for self-hosted software systems. Currently, the complete documentation suite for **Humite** (self-hosted digital library) is active on this site; documentation and navigation entry points for other projects are temporarily hidden and will reopen in future releases.

## Recommended reading paths

| Audience | Suggested path | Entry points |
| --- | --- | --- |
| Readers & family members | Roles & privacy boundaries → Accounts & navigation → Dual-engine reader & notes → Articles & encrypted vault | [User & Navigation Guide](/en/humite/user-guide) |
| Catalog curators | Streaming uploads & precheck → External providers & AI cataloging → Booklists & 3D Ming Library | [Catalog & Smart Cataloging](/en/humite/catalog-and-upload) |
| Instance owners & operators | Docker Compose deployment → Environment variables & dual keys → 13 admin panels → Consistent backup & restore | [Administration](/en/humite/administration) · [Deployment](/en/humite/deployment) |
| Engineers & QA | Security filter chain & state machines → 69-table schema & SPA routes → 184 HTTP endpoints & 60 permissions → QA checklist | [Architecture](/en/humite/architecture) · [Data & Routes](/en/humite/data-and-routes) |

Press **⌘ K** (**Ctrl K** on Windows / Linux) from any page to search across features, environment variables, HTTP routes, error codes, and operational commands. Use “Copy page” under the right-hand outline to copy raw Markdown text.

## Source baseline

| Module | Repository & baseline | Coverage |
| --- | --- | --- |
| Humite | [`johntao2004/Silvae`](https://github.com/johntao2004/Silvae) (baseline `f23284c` + [verification record](/en/humite/release-verification)) | Covers 12 functional subsystems, 4 actor tiers & 60 RBAC permissions, 69 PostgreSQL tables, 184 business HTTP routes, Docker operations, and QA checklists |

## Repository layout

| Path | Purpose |
| --- | --- |
| `docs/humite/` | Chinese Humite feature guides, admin manuals, architecture specs, API reference, and QA checklists |
| `docs/en/humite/` | Paired English Humite documentation |
| `docs/public/humite-assets/` | Brand SVGs, architecture & sequence diagrams, OpenAPI YAML, and runtime screenshots |
| `docs/guide.md` / `docs/markdown.mdx` | Site maintenance guide and Markdown / MDX authoring reference |
| `theme/` | Shared header, secondary module bar, pinned sidebar, search dialog, and reading frame |
| `scripts/` | Catalog builder, search indexer, Markdown exporter, `sitemap.xml`, and output verification scripts |

## Authoring and verification

1. Add or edit paired `.md` / `.mdx` files in both `docs/humite/` and `docs/en/humite/`.
2. Provide `title` and `description` in YAML frontmatter and include exactly one `#` level-one heading per page.
3. Register the filename in `docs/humite/_meta.json` and `docs/en/humite/_meta.json`.
4. Run `pnpm build` and `pnpm check` to verify prerendered HTML, canonical links, internal links, and bilingual search indexes.

See the [Markdown authoring guide](/en/markdown) for supported Markdown syntax and MDX components.
