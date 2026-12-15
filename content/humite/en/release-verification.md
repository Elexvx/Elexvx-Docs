---
title: Release Baseline & Verification Record (Engineering)
description: Humite v1.0.0 (commit 9baa438 plus V9–V11 full-stack i18n, system updates & Login 2FA) codebase metrics and documentation parity verification log.
---

This **Engineering Record** archives verified codebase metrics for Humite `v1.0.0` (`9baa438` plus incremental `V9`–`V11` full-stack localization, online updates, and Login 2FA) and tracks every historical discrepancy resolved in this synchronization.

## 1. Verified Source Baseline Metrics

| Dimension | Source of Truth | Verified Count |
| --- | --- | --- |
| **Backend Java Sources** | `apps/server/src/main/java/com/elexvx/humite` | **228** Java files across 15 domain packages + `HumiteApplication` (Checkstyle `10.26` clean) |
| **Controllers & Endpoints** | `*Controller.java` (47 controllers) | **46** business REST controllers (**204** HTTP endpoints) + `SpaForwardController` (**43** SPA forward routes) |
| **Database Schema** | `apps/server/src/main/resources/db/migration` | **10** Flyway scripts (`V1`–`V7`, `V9`–`V11`), **71** tables, **4** PL/pgSQL functions |
| **RBAC Permission Catalog** | `apps/server/src/main/resources/role-permissions.json` | **62** granular permission codes |
| **Full-Stack i18n Bundles** | `messages*.properties` + `apps/web/src/i18n/` | 1:1 `zh-CN` / `en` parity across API errors, worker diagnostics, and SPA (`MessagesBundleParityTest`) |
| **Admin Console** | `SettingsPage.tsx` | **6** groups, **15** panels |
| **Embedded 3D Ming Library** | `apps/web` Ming Library bundle | 5 Golden Water Bridges + 2-story hall with **102** bookcases (**3,672** slots) + 5 weathers |
| **Static Docs Export** | Next.js 16 + Fumadocs 16 (`content/` → `dist/`) | **24** Humite pages per locale (**48** raw Markdown exports, **52** prerendered routes) |

## 2. Synchronized Codebase & Documentation Updates

1. **Docker Volumes, Mounts & Zero-Touch Master Keys**: Aligned all guides with `compose.yaml`, `.env.example`, and `docker/entrypoint.sh`—standardizing on `HUMITE_HTTP_PORT`, `HUMITE_LIBRARY_MAIN` (`/library/main`), `POSTGRES_PASSWORD`, named volumes `humite-data` (`/var/lib/humite`) + `humite-postgres`, and automatic dual 256-bit key persistence under `/var/lib/humite/keys/`.
2. **Maven + Checkstyle + OpenAPI Generator Toolchain**: Corrected developer commands to `./apps/server/mvnw -f apps/server/pom.xml checkstyle:check test` and `pnpm generate:client`.
3. **Password Bounds (`V3` / `V4`) & Metadata Providers (`V6`)**: Verified **`8–64` character** password policy bounds and **Open Library + Wikidata** metadata providers.
4. **Full-Stack Bilingual Localization (`V9` + `RequestLocaleResolver`)**: Documented `preferred_language`, `X-Humite-Locale`, `Accept-Language`, localized RFC 9457 `ProblemDetail`, and worker locale propagation.
5. **System Updates & About Panels (`V10`)**: Covered all **6 groups / 15 panels**, including `#system/updates` and `#system/about`.
6. **Login 2FA, `SameSite=Strict` Session Cookie & 10 Recovery Codes (`V11`)**: Verified `HUMITE_SESSION` (`SameSite=Strict`), **10** `SHA-256(userId:code)` one-time backup codes, inline Login 2FA QR enrollment, and decoupled Profile 2FA management.
7. **Next.js 16 + Fumadocs 16 Site & UML Diagram Parity**: Synchronized documentation pages, static export verification, and UML SVG diagrams (`api-panorama.svg`, `deployment-topology.svg`, `security-chain.svg`).
