---
title: Screenshot & Technical Diagram Credits (Engineering)
description: Inventory of all 11 authentic live-app screenshots, 10 UML engineering diagrams, and the real-Chrome screenshot automation script.
---

This page catalogs all **11 authentic live-application screenshots** (`/humite-assets/screenshots/`, with zero synthetic mockups) and **10 UML engineering SVG diagrams** (`/humite-assets/diagrams/`) embedded across the documentation suite.

## 1. Authentic Live Product & 3D Ming Library Captures (11 PNGs)

- `humite-library-desktop.png`, `humite-library-mobile.png`, `humite-reader.png`, `humite-knowledge-graph.png`, `humite-articles.png`
- `ming-library-gate.png`, `ming-library-courtyard.png`, `ming-library-hall.png`, `ming-library-upper.png`, `ming-library-shelf.png`, `ming-library-reading-card.png`

## 2. Automated Real-Chrome Capture Script (`scripts/capture-real-screenshots.mjs`)

Run `node scripts/capture-real-screenshots.mjs` from a host macOS terminal to drive Google Chrome against the real compiled Humite frontend (or pass `--url` for a live local instance) and capture 26 additional real Retina screenshots (`real-*.png`) covering setup, sign-in, dialogs, drawers, Vault, and Settings panels.

## 3. UML 2.5 Engineering Architecture Diagrams (10 SVGs)

- `deployment-topology.svg`, `use-cases.svg`, `domain-model.svg`, `security-chain.svg`, `upload-sequence.svg`, `file-ops-sequence.svg`, `vault-sequence.svg`, `reader-swimlane.svg`, `state-machines.svg`, `api-panorama.svg`

## 4. Bundled Open-Source Fonts & 3D Assets

Full third-party license notices are maintained in:
- `apps/web/public/fonts/FONT_SOURCES.md`
- `apps/server/src/main/resources/fonts/README.md`
- `apps/web/public/assets/ming-library/licenses/html2canvas-MIT.txt`
