# Prototype Instructions

Run the local server yourself and open the preview in the browser available to this environment. Do not give the user server-start instructions when you can run it.

Before making substantial visual changes, use the Product Design plugin's `get-context` skill when the visual source is unclear or no longer matches the current goal. When the user gives durable prototype-specific design feedback, preferences, or decisions, record them in `AGENTS.md`.

When implementing from a selected generated mock, treat that image as the source of truth for layout, component anatomy, density, spacing, color, typography, visible content, and hierarchy.

Build app UI in `src/`. Keep `.openai/hosting.json`, `worker/index.js`, `scripts/prepare-sites-build.mjs`, and `tests/sites-worker.test.mjs` intact so the same local prototype can be handed to Sites. Before a Sites handoff, run `npm run build` and `npm run test:sites`; the build must leave `dist/client/index.html`, `dist/server/index.js`, and `dist/.openai/hosting.json`.

## Selected visual target

Recreate https://developers.openai.com/ directly, 1:1. Preserve original homepage copy, assets, typography, layout and responsive behavior; do not adapt it to Elexvx branding during this pass. UI source capture is maintained in src/captured/index.html and prepared into src/replica.html.

The “进一步 1:1” iteration includes the homepage plus 12 primary destination pages in src/captured/routes.json. Keep those routes local, including search-result links and hash navigation. Preserve source markup and native component behavior. Normalize source deployment cache parameters so all islands share a single React module instance. Additional uncaptured pages remain original-site destinations. Do not claim that the complete OpenAI documentation corpus or authenticated Docs Agent backend is cloned.
