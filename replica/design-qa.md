# OpenAI Developers replica: design QA

**final result: passed**

Date: 2026-11-08, Asia/Shanghai.

## Target and scope

Source: https://developers.openai.com/ . Implementation: http://127.0.0.1:4175/ . Acceptance now covers the complete homepage and 12 primary destination pages listed in src/captured/routes.json, at desktop and mobile sizes. It does not cover every destination article or an authenticated AI backend. Uncaptured destination pages remain outbound links. The original homepage acceptance evidence is retained below; the expansion acceptance follows it.

## Comparison evidence

Both source and implementation were browser-rendered in the Codex in-app browser, using the same theme, content, viewport and browser density. Each pair below was placed together in a combined comparison image before review; separate image views were not treated as a comparison.

| Surface | Source visual truth | Implementation screenshot | Combined comparison |
| --- | --- | --- | --- |
| Desktop above fold | qa/source-desktop-final.jpg | qa/implementation-desktop-final.jpg | qa/comparison-desktop.jpg |
| Desktop typography/card details | Same desktop capture | Same desktop capture | qa/comparison-focused.jpg |
| Homepage middle | qa/source-desktop-middle.jpg | qa/implementation-desktop-middle.jpg | qa/comparison-middle.jpg |
| Homepage bottom | qa/source-desktop-bottom.jpg | qa/implementation-desktop-bottom.jpg | qa/comparison-bottom.jpg |
| Mobile homepage | qa/source-mobile-final.jpg | qa/implementation-mobile-final.jpg | qa/comparison-mobile.jpg |
| Mobile navigation, API selected, Recent=realtime | qa/source-mobile-menu-final.jpg | qa/implementation-mobile-menu.jpg | qa/comparison-mobile-menu.jpg |
| Search empty/suggested | qa/source-search.jpg | qa/implementation-search.jpg | qa/comparison-search.jpg |

Desktop: CSS viewport 1320 × 900; both captured files are 1320 × 900 pixels. Mobile: CSS viewport 390 × 844; both captured files are 390 × 844 pixels. Effective capture density is 1 image pixel per CSS pixel. No density rescaling was required. Combined comparisons add a label strip without rescaling the component captures. Desktop document height is 3374px on both source and replica; mobile document height is 5548px on both.

## Fidelity surfaces

- **Fonts and typography:** exact source OpenAI Sans Regular/Medium/Semibold files, original source heading components and font metrics. Focused card comparison confirms copy wrapping, weight, baseline and CTA alignment. No replacement typeface.
- **Spacing/layout rhythm:** original source CSS and markup preserve content width, header height, card tracks, margins, radii and section rhythm. Full-view desktop, mobile, middle and bottom comparisons show matching region boundaries. Mobile has no horizontal page overflow.
- **Colors/tokens:** exact source CSS, original dark/light theme script and picker. Both themes were exercised; the source's dark hero on a light page is retained. No Elexvx token or brand substitution.
- **Images/assets:** 85 source asset URLs have local provenance entries in src/captured/assets.json, including the original logo, source SVG control marks, photos, model icons, fonts and all six hero-character faces. No generated or handmade visual substitutes. Source inline SVGs are retained verbatim. Final browser image check found no broken locally served images.
- **Copy/content:** original English text, link labels, dates, model names and section order retained. No invented product text.

## Comparison history and fixes

1. **[P2, fixed] Missing persistent arrows on promotional links.** The first local capture converted source relative href values into absolute original-domain URLs; a source CSS selector then hid those indicators. Evidence: qa/implementation-desktop-first.jpg. Fix: retain original href markup and perform destination routing at interaction time. Post-fix focused comparison qa/comparison-focused.jpg shows the original arrows and CTA spacing.
2. **[P1, fixed] Missing non-initial hero face assets.** Exercising the character selector exposed additional iterating/testing/shipping/thinking faces that were not loaded by the source's initial state. Fix: download the exact four additional original SVGs and favicon, then cold reload. All six original modes now resolve locally, and the final desktop/mobile comparisons show matching faces for matched modes.
3. **Final comparison:** no remaining actionable P0/P1/P2 visual findings in the scoped homepage. Mobile navigation comparison is pixel-identical (mean absolute RGB difference 0.0 on the paired JPEG captures). Desktop and mobile full views have small differences from pointer hover, animated gaze/timing and JPEG rasterization; layout and copy match.

## Interactions and runtime verification

- Theme picker: Light/Dark/System options retained; light and dark switching exercised.
- Search: opens/closes, accepts input, returns the original public service's eight results for `realtime`, and displays recent/suggested queries.
- Mobile drawer: open/close and API/ChatGPT section switching exercised; menu classes and source typography match.
- Hero: six-mode switch exercised; native source animation and typography components retained.
- Video: click creates the same youtube-nocookie.com iframe URL and title as the source.
- Docs Agent shell: open/close and focus restoration verified; its captured loading shell is intentional, with no authenticated chat backend.
- Navigation: original href markup and destinations retained. Local development requests for uncopied content routes redirect to the original site.
- Cold-loaded final preview console check: no captured error entries.
- `npm run build`: passed.
- `npm run test:sites`: 4 tests passed.

## Accepted external-service limits / follow-up polish

- Source-browser requests for the YouTube thumbnail failed during capture, producing a blank poster in the source evidence. The exact original thumbnail was obtainable during local asset acquisition and is correctly rendered in the replica. This is an external resource-availability difference, not substituted artwork. Playback still depends on YouTube and may show YouTube's sign-in restriction, as observed in the source.
- The original Docs Agent was captured in its loading state; this frontend replica does not provide OpenAI account access or AI conversations.
- Search remains online through the original public search service. No analytics, WebMCP registration or authenticated account integration is executed by the replica.

## Implementation checklist

- [x] Full source desktop and mobile capture
- [x] Locally acquired original fonts/assets
- [x] Full-view and focused side-by-side comparisons
- [x] Initial P1/P2 findings fixed and recaptured
- [x] Primary frontend interactions checked
- [x] Build and packaging checks passed
- [x] Local preview kept running; no publication performed

## Expanded destination-page acceptance — 2026-11-08

**final result: passed** for the 13-route scope (homepage plus 12 added pages).

### Source capture and visual comparison

Each added page was captured to its bottom at desktop 1320×900 and mobile 390×844, with the same source CSS, native components, font files and English content. Source and local screenshots have identical viewport sizes and density. Full capture provenance is in `qa/expansion/records.json`; equal-size source/local pairs are combined in `*-desktop-comparison.jpg` and `*-mobile-comparison.jpg` in that directory. `desktop-overview.jpg` and `mobile-overview.jpg` show the 12 page pairs together. `focused-code-toc.jpg` compares original-scale typography, code and the right-hand table of contents.

All 24 source/local page heights match exactly. Of 193 paired viewport frames, 168 have zero decoded RGB difference. Six added desktop pages are identical across all their frames. Small nonzero differences on other frames come from pointer hover, animated source artwork and embedded YouTube loading. The source Learn desktop capture was repeated after its lazy images loaded; original imagery then matches the local files. The production guide's embedded YouTube posters sometimes load at different times on source and local; this does not change article layout or replace the source media. No actionable P0/P1/P2 layout, type, content or component findings remain in this scope.

### Runtime issue found and fixed

**[P1, fixed] Duplicate React module instances across deployment cache keys.** Source HTML and imported chunks carried different `?dpl=` values. Treating them as separate module URLs caused missing content-switcher controls and table-of-contents hydration failures. Normalize those cache parameters in prepared HTML and local JS/CSS while keeping native component files unchanged otherwise. Fresh renders now retain original controls and the complete dependency graph. Captured post-fix pages contain no new console errors.

### Verified navigation and interactions

- All 12 added destinations render at localhost; the mobile API menu reaches the local Model catalog.
- Browser Back/Forward returns between local Learn and Models pages.
- Search for `Developer quickstart` returns native public-search results; clicking its original-domain result opens the local quickstart.
- Quickstart Windows/Python switches expose `setx` and `pip install openai`; code copy produces the original code.
- Copy Page copies the locally stored original Markdown, rather than the HTML shell. API Reference also has its native Markdown action and local `.md` document.
- The quickstart table-of-contents link updates the hash and places the target heading at 158.125px on both source and local, matching the source header offset.
- Combined interaction evidence `quickstart-python-comparison.jpg` and `quickstart-anchor-comparison.jpg` has zero decoded RGB difference for both matched states.
- Sticky sidebars, page contents and code blocks match desktop and mobile evidence; the checked quickstart viewport has no page overflow or broken images.
- `npm run build` passed. Existing Sites packaging checks: 4/4 passed. Added native-document/dependency-graph and Markdown checks: 2/2 passed.

### Scope limits

The `/codex` source currently responds with a 308 redirect to `https://learn.chatgpt.com/docs`; it remains an original destination rather than a fabricated captured page. Uncaptured documentation links and account actions remain original-site links. Docs Agent remains its captured frontend loading shell. Search and YouTube require their original public services. The existing parent Rspress/Elexvx project is preserved separately. Nothing was published to the cloud.
