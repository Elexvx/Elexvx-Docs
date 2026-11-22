# Shared UI

shadcn/ui source components are checked into `ui/`, sourced from the official
`https://ui.shadcn.com/r/styles/new-york-v4/{component}.json` registry on 2026-11-16.
The upstream MIT license is in `ui/LICENSE.md`. Imports are adapted to this
Rspress project and default accessibility labels are Chinese.

## Reuse

- `Button`: header actions, copy, search filters, footer controls, error-page action.
- `DropdownMenu`: header project/resource menus, including keyboard navigation and dismissal.
- `Dialog` + `Command`: document search. Existing full-text scoring stays in the feature;
  `shouldFilter={false}` prevents cmdk from filtering out body-text matches.
- `Sheet`: mobile document navigation, with focus trapping, scroll locking and Escape handling.
- `Collapsible`: project reference navigation.
- `Tooltip`: theme control; one provider wraps the site.

The shared `Icon` adapter uses the same Lucide icon family.

Import from `theme/components/ui/` instead of adding another feature-specific primitive.
`components.json` and the root TypeScript alias configure future shadcn additions.
To add another component, run `pnpm dlx shadcn@latest add <name>` from the root,
then review generated imports, localize labels, and map any new tokens.

## Styling

`theme/shadcn.css` loads Tailwind v4 through the PostCSS plugin and maps semantic
colors to the site's existing black/white theme and Source Han Sans typography.
No global Tailwind Preflight is loaded; only shared controls have a scoped reset.
`theme/components/ui-integration.css` owns site-specific compact sizing and portal
layout. Portals live outside `.reference-layout`, so theme tokens live on `html`.

The homepage's title/mascot animations and the documentation frame remain custom.
Project-switch links stay ordinary links (they navigate routes, rather than swap
in-page tab panels). Markdown rendering and code-block tools stay with Rspress.

## Verify

Run `pnpm exec tsc --noEmit`, `pnpm build`, and `pnpm check`.
In the single root preview on port 4173, check menus, search (Chinese query,
project scope, arrows/Enter, Escape/focus return, no results), reference expansion,
and the mobile sheet at 390px in both themes. Check reduced-motion behavior too.

### Verification on 2026-11-16

TypeScript passed. A snapshot with the complete Chinese documentation passed the
build plus all 82 existing route/metadata/link/search checks. Browser checks on
that content snapshot passed: header menu dismissal/focus return, full-text query
and empty state, project scope, ArrowDown/Enter navigation, 390px Sheet navigation,
53 expanded reference links, light/dark search, Escape and scroll-lock release.
The saved screenshot is `design/shadcn/search-desktop.jpg`.

The workspace concurrently gained an unfinished English localization. Its build
was observed failing independently of the UI integration (missing English page
files, then a transient `scalar` helper error during `prepare-docs.mjs` edits).
The temporary QA configuration was used only for verification; the root preview
was restored to its normal `pnpm dev` command on port 4173 afterward.
