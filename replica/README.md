# OpenAI Developers local replica

A local frontend reproduction of https://developers.openai.com/, captured on 2026-11-08 (Asia/Shanghai). This pass retains the original OpenAI content, logo, OpenAI Sans files, layout, CSS, SVGs, imagery, Astro islands and responsive behavior. It does not apply Elexvx branding.

## Unified preview

This folder is retained as an offline source reference. Its separate preview service is stopped. Run `pnpm dev` from the parent project and use http://127.0.0.1:4173/ for the Elexvx documentation preview. Do not start a second replica preview alongside it. A separate original archive is preserved in the Desktop 归档 folder.

```sh
npm run build
npm run test:sites
npm run test:replica
```

## Source and behavior

- `src/captured/index.html`, `src/captured/routes/`: original page markup.
- `src/captured/routes.json`: the 13 captured local routes.
- `src/captured/assets.json`: original-to-local asset provenance.
- `scripts/prepare-replica.py`: prepares local documents, localizes visual files and normalizes module cache keys.
- `src/replica.html`: prepared frontend document.
- `public/`: locally stored original CSS, JS, fonts, images, prepared child pages, Markdown and the local Docs Agent panel interaction. Asset provenance currently lists 424 original URL variants.
- `vite.config.mjs`: serves the original native document without changing its CSS/module boundaries.
- `design-qa.md` and `qa/`: source/prototype comparisons and acceptance evidence.

The source's navigation menus, theme picker, mobile drawer, search (using the original public search service), hero interaction and video embed are retained. The following destinations now open locally, including clicks on search results:

- `/`, `/api/docs`, `/api/docs/models`
- `/api/docs/guides/agents`, `/api/docs/guides/tools`, `/api/docs/guides/audio`
- `/api/docs/guides/production-best-practices`, `/api/reference/overview`
- `/api/docs/quickstart`, `/api/docs/guides/latest-model`
- `/plugins`, `/chatgpt`, `/learn`

Documentation pages retain native code-language and operating-system switches, copy-code actions, local Markdown page copying, sticky sidebars and heading navigation. Other destination articles remain links to the original site. The source currently redirects `/codex` to `https://learn.chatgpt.com/docs`; no old Codex page was invented or included.

The local Docs Agent reproduces the captured loading/open/close interface but has no authenticated AI backend. Video playback remains a YouTube embed and is subject to YouTube availability. Analytics, WebMCP registration, and account/chat integration scripts are omitted. No cloud publication was made.

`qa/expansion/records.json` indexes browser screenshots of every added page at 1320×900 and 390×844. `comparison-metrics.json` records 193 equal-viewport comparisons and matching page heights. `scripts/compare-captures.py` regenerates combined images using Pillow; use `uv run --with pillow python scripts/compare-captures.py`.

Source assets retain their original ownership and license terms. This is a local review replica, not an official OpenAI site.
