---
title: Clean Code Audit & Remediation
description: Clean Code audit and boundary-hardening fixes for Humite browser storage, binary uploads, error diagnostics, and draft recovery.
---

# Humite Web Clean Code Audit & Remediation

Audit date: 2026-11-17

Reference criteria: `clean-code` guidelines (corresponding to Robert C. Martin's *Clean Code*, including Chapter 17 heuristics). This audit reviewed site theme preferences, local reader settings, note drafts, pending reading-position sync records, and book/font upload boundaries; all confirmed issues have been resolved.

## Resolved Issues

1. **Browser storage failures could interrupt the site and reader.** `apps/web/src/theme/HumiteThemeProvider.tsx` read `localStorage` directly during initialization and wrote directly when saving themes; restricted environments or quota exhaustion throwing storage exceptions broke initialization or theme switching. `apps/web/src/pages/ReaderPage.tsx` also read and wrote reader settings and note drafts directly. Heuristics: `G26` (boundary & error handling), `G3` (correct behavior at boundaries), `T5/T6` (boundary and regression tests). Storage reads, writes, and removals are now centralized in `apps/web/src/utils/local-preferences.ts`, falling back to in-memory state when storage is unavailable so themes still apply and draft/setting persistence failures never block reading.

2. **Font uploads hung indefinitely on malformed 2xx responses and duplicated upload transport logic.** `apps/web/src/api/client.ts` configured XHR separately for book and font uploads; book uploads caught JSON parse failures on 2xx responses while font uploads did not, leaving the upload UI pending forever on a corrupted response. Heuristics: `G5` (duplication), `G26` (error handling), `G3`, `T5/T6`. Added `apps/web/src/api/binary-upload.ts` to unify credentials, CSRF headers, progress callbacks, 2xx response parsing, server errors, network aborts, and cancellation.

3. **Uploads accepted invalid resource payloads as successful.** The prior implementation only parsed JSON, allowing `null`, empty objects, mismatched resource IDs, or unrecognized status values through. Heuristics: `G3`, `G26`, `T5/T6`. The shared upload helper now verifies that the returned ID matches the active upload session and validates legal book or font states, failing fast with an explicit error when the contract is violated without altering existing endpoints or valid state transitions.

4. **Upload errors dropped structured diagnostics and diverged from standard request error rules.** Upload errors previously kept only a message string, losing HTTP status, business error codes, and trace IDs, or exposing raw proxy/server 5xx bodies. Heuristics: `G5`, `G26`, `T5/T6`. Unified fetch and XHR error construction in `apps/web/src/api/errors.ts`: validated `status`, `code`, and `traceId` (with `X-Request-ID` fallback) are preserved, unrecognized 5xx responses use a safe generic message, and recognized server business diagnostics remain visible.

5. **Corrupted local note drafts crashed the reader.** An object-valued `note` inside valid JSON triggered a runtime type error, and incomplete selections could enter reader state. Heuristics: `G3`, `G26`, `T5/T6`. Added `apps/web/src/components/readers/reader-note-draft.ts` to validate note text, selection quote and locator, finite coordinates, and popover placement before restoration while remaining compatible with legacy drafts missing note text. Corrupted drafts are ignored without deleting or overwriting raw stored data on read.

6. **Corrupted pending reading-progress entries halted replay for adjacent valid records.** `apps/web/src/auth/session-save.ts` previously parsed JSON without validating the outer map or individual records. Heuristics: `G3`, `G26`, `T5/T6`. Invalid containers and entries are now filtered out—checking matching book IDs, non-empty locators and revisions, and finite `[0, 1]` progress values—so valid neighboring entries replay cleanly while preserving per-user isolation and serial persistence.

## Verification

- Pre-fix baseline: `pnpm typecheck`, `pnpm lint`, and `pnpm build` passed; `pnpm test` passed (151 test files, 957 tests).
- Defect reproduction: confirmed theme read/save failures and font upload hangs on malformed responses; added boundary tests reproducing 11 failures prior to remediation across invalid resource payloads, lost diagnostics, corrupted drafts, and corrupted progress records.
- First remediation pass: 153 test files, 972 tests passed.
- Final full regression: `pnpm test` passed (**154 test files, 1,002 tests**); `pnpm lint`, `pnpm typecheck`, `pnpm build`, and `git diff --check` all passed, including online note save and selection dismissal when both storage write and delete throw.
- Demo preview: checked `/virtual-library` on local port 4180 to verify 3D Ming Library rendering, shelf category switching, catalog opening, and title search.
- Live API: started an isolated backend process on local port 18081 against a fresh temporary database and isolated book, font, and article directories. All 10 checks passed, covering setup status, temporary Owner authentication, library root readiness, PDF upload session and binary reception, WOFF2 activation after upload, structured 400 validation diagnostics with error code and trace ID on invalid font bytes, and 403 rejection on writes without CSRF.
- Live browser: ran the frontend on local port 4181 with demo mode disabled, verified sign-in, library catalog, and upload entry points, and confirmed the reader-fonts management page displayed the uploaded font as enabled with zero console errors. Binary upload transport was verified via the live API checks and frontend transport regression suite.

![Live verification screenshot of uploaded and enabled reader font](/humite-assets/verification/clean-code-fonts-2026-11-17.jpg)

<a href="/humite-assets/verification/clean-code-runtime-2026-11-17.json" target="_blank" rel="noopener">View Clean Code runtime verification JSON</a>

## Scope & Environment

The isolated backend listened only on the local loopback interface and connected directly to local PostgreSQL. Temporary library roots were registered and passed standard capability checks as part of test setup.

Accepting uploaded book bytes does not cover full downstream metadata review and catalog commit; end-to-end ingestion publication was outside this audit's scope. Verification used synthetic PDFs, repository-bundled fonts, and temporary accounts without touching user data, and temporary processes, databases, and directories were cleaned up afterward.
