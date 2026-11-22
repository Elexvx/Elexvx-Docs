---
title: Humite Rename & Baseline Verification
description: Review test suite results, isolated runtime checks, consolidated V1 baseline alignment (f23284c), and backward-compatibility verification for Humite.
---

# Humite Rename & Baseline Verification

This record summarizes the automated test suites, isolated runtime browser checks, and baseline consolidation (`f23284c`) verifying the transition from `Silvae` to **Humite (书林)**.

- **Headline Results**: Web Vitest suite (**154 files / 1,002 tests passing** after Clean Code hardening; 153 files / 972 tests at initial rename), backend Maven unit & persistence suite (**452 tests passing, 0 failures, 0 errors, 0 skipped**), Ming Library interaction suite (**25 groups passing**), and isolated Playwright + live JAR verification (**17 runtime checks passing, 0 uncaught console exceptions**).

## 1. Scope of Rename & Consolidation (`f23284c`)

1. **Unified Humite Identity**: Product display names, page titles, default site name, Java package (`com.elexvx.humite` / `HumiteApplication`), npm workspaces, session cookie (`HUMITE_SESSION`), RFC 9457 error URNs (`urn:humite:error:*`), Docker Compose project/volumes, `HUMITE_*` environment variables, and bundled `Humite Cover Sans` font metadata are unified on `Humite`.
2. **Consolidated Flyway Schema (`V1__initial_schema.sql`)**: Commit `f23284c` consolidated database migrations into a single immutable `V1__initial_schema.sql` (1,554 lines, **69 tables**, and functions `humite_bump_catalog_revision` + `humite_claim_book_content`).
3. **Streamlined Theme Tokens**: Retired legacy `design/tokens.json` and `generate:tokens` / `check:tokens` scripts in favor of `apps/web/src/theme/tokens.ts` and `tokens.css`.
4. **Lossless Storage & Crypto Compatibility**: New writes use `.humite-*` folders and `humite:vault:content-key:v1`, while readers retain fallback support for `.silvae-*` directories, historical EPUB/PDF metadata extensions, `silvae:vault:content-key:v1` envelopes, and immutable browser chunk AAD (`silvae:vault:chunk:v1:*`).

## 2. Verification Matrix

| Suite / Check | Outcome |
| --- | --- |
| **Web Unit & Boundary Suite (`pnpm test`)** | 153 files / 972 passing at rename; **154 files / 1,002 passing** after [Clean Code Audit](clean-code-audit.md). |
| **Web Static & Build Checks** | `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm build`, and `pnpm generate:client` all passed. |
| **Backend Native PostgreSQL 18 + Packaging** | Passed including `SiteSettingsPersistenceTest` and production embedded-SPA JAR build. |
| **Backend Testcontainers Run (Docker 29.6.2)** | `DatabaseMigrationTest` (2), `CatalogOrganizationIntegrationTest` (3), and `ReaderFontRepositoryIntegrationTest` (1) all passed — **452 total backend tests with 0 skipped**. |
| **3D Ming Library `verify:interaction`** | **25 check groups passed**. |
| **API & Permission Index Generation** | `scripts/generate-api-reference.py` verified **184 HTTP routes** and **60 permissions**. |
| **Isolated Live Instance + Playwright** | **17 end-to-end checks passed** on Java 21 + PostgreSQL 18.6 (`1440×1000` desktop & `390×844` mobile) with 0 uncaught errors. |

See [Screenshot Credits](screenshot-credits.md) for capture provenance.

<a href="/humite-assets/verification/humite-runtime-checks.json" target="_blank" rel="noopener">View Isolated Runtime Checks JSON</a>

## 3. Retained Compatibility Identifiers & External Scope

- **Intentional Legacy Constants**: Remaining `silvae` literals exist solely for `.silvae-*` path fallbacks, historical EPUB/PDF extension parsing, `silvae:vault:content-key:v1` server envelope fallback, immutable browser Vault chunk AAD / IndexedDB v2 migration, and the external GitHub repository URL (`johntao2004/Silvae`).
- **Deployment Acceptance**: Operators deploying to production NAS/cloud hosts should still execute live SMTP, upstream LLM provider, and reverse-proxy large-upload checks per the [QA Checklist](qa-checklist.md).
