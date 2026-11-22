---
title: Booklists, Knowledge Graph & 3D Ming Library
description: Curate public or private booklists, explore citation-grounded cross-book knowledge graphs, and roam the embedded two-story 3D Ming-dynasty library hall.
---

# Booklists, Knowledge Graph & 3D Ming Library

Beyond linear search and flat grids, Humite offers three spatial and relational ways to rediscover your collection: **Curated Booklists**, an evidence-backed **Knowledge Graph**, and an embedded Three.js architectural space—**Ming Library (观文藏阁)**.

## 1. Curated Booklists (`/booklists`)

Members with `booklists.view` and `booklists.edit` can assemble thematic reading lists for research syllabi, annual reading plans, or household recommendations:

- **Private or Public Visibility**: Keep a booklist personal while drafting, or toggle it public so other members—and anonymous visitors if public showcase is enabled—can browse it at `/booklists/:booklistId`.
- **Per-Book Curator Notes & Ordering**: Attach custom commentary explaining *why* each volume belongs on the list, reorder entries freely, and update safely with optimistic `revision` locking.

## 2. Evidence-Backed Knowledge Graph (`/knowledge-graph`)

Traditional AI summaries often hallucinate claims detached from the source text. Humite's **Knowledge Graph** (`knowledge_terms`, `book_knowledge`, `book_knowledge_terms`) enforces **citation grounding**:

1. **Bounded Text Sampling & Draft Extraction**: When an `OWNER` or `ADMIN` (`knowledge.generate`) triggers analysis on a book (`/api/v1/ai/book-knowledge`), Humite samples bounded chapters/pages from the EPUB/PDF and extracts normalized concepts, thinkers, historical events, and core theses as a reviewable `KnowledgeDraft`.
2. **Verbatim Evidence Snippets**: Every link connecting a book to a `knowledge_terms` node stores the exact supporting passage (`evidence`) sampled from the book, allowing curators to inspect, edit, or prune nodes before publishing.
3. **Interactive Cross-Book Exploration**: At `/knowledge-graph`, any member (`knowledge.view`) can pan, zoom, filter by subject or term type, click shared concept nodes to discover unexpected bridges across disparate books, and jump directly to each book's detail page.

## 3. 3D Ming Library — 观文藏阁 (`/virtual-library`)

**Ming Library (观文藏阁)** renders a real-time WebGL/Three.js classical Ming-dynasty two-story timber library pavilion directly inside the browser (bundled under `apps/web/public/assets/ming-library`, requiring zero external cloud servers).

![Historical Ming Library Grand Hall Scene](/humite-assets/screenshots/ming-library-hall.png)

### Architectural Layout & 1:1 Catalog Mapping

- **Two Stories, 54 Bookcases, 3,672 Slots**:
  - **First Floor Grand Hall**: 32 dark-lacquered timber bookcases arranged along the structural column aisles without blocking sightlines.
  - **Second Floor Gallery**: 22 mezzanine gallery bookcases overlooking the central atrium, reachable via stairs or quick floor teleport.
  - **Total Capacity**: **3,672 physical book slots** mapped 1:1 to your real Humite catalog (grouped by subject/category with dynamic wooden **Shelf Plaques** hanging on each bookcase end-post).
- **Open Classical Garden & Quote Pavilion (观文拾签)**:
  - Step out through the front palace doors into an open, wall-free classical garden featuring stone bridges, lotus ponds, pines, bamboo groves, scholar rocks, and the lakeside **Quote Pavilion (观文拾签)** where you can draw serendipitous book cards from your collection.

![Historical Ming Library Shelf Detail](/humite-assets/screenshots/ming-library-shelf.png)

### Controls & Interactive Reading Loop

| Action | Desktop Controls | Purpose |
| --- | --- | --- |
| **Walk & Strafe** | `W` `A` `S` `D` or Arrow Keys (`5.2 m/s` brisk walk) | Stroll smoothly through hall aisles, up to the mezzanine, or out into the park |
| **Look Around** | Click canvas to lock pointer + move mouse (`Esc` to release) | Inspect coffered ceilings, wooden category plaques, and book spines |
| **Inspect Shelf / Spine** | Center reticle + click a shelf bay or book | Open the shelf directory drawer or the clean **Book Overview Card** |
| **Search & Teleport** | Press `/` or use the top HUD search & floor buttons | Locate any cataloged book in 3D space, highlight its exact shelf slot, and jump directly to it |
| **Open Reader** | Click **Read Now** on the 3D Book Overview Card | Launch `/reader/:bookId` immediately from your spot in the pavilion |
