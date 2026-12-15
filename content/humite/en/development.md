---
title: Local Development, Build & Automated Testing (Engineering)
description: "Humite v1.0.0 contributor guide: repository layout, Java 21 + Maven + Checkstyle + Node.js 22+ / pnpm workspace setup, local preview scripts, OpenAPI client generation, and Vitest/JUnit suites."
---

This **Engineering Reference** covers workspace organization, local startup scripts, Maven + Checkstyle gates, OpenAPI client generation, and automated test suites for contributors working on Humite.

## 1. Repository Structure

```text
Humite/
├── apps/
│   ├── server/                 # Spring Boot 4.1.0 + Java 21 + jOOQ + Maven backend (228 Java files)
│   │   ├── checkstyle.xml      # Checkstyle 10.26 zero-violation rule set (enforced at validate phase)
│   │   ├── pom.xml             # Maven build & generate-client OpenAPI TypeScript generator profile
│   │   ├── src/main/java/com/elexvx/humite/   # 15 domain packages + HumiteApplication & 47 Controllers
│   │   └── src/main/resources/
│   │       ├── db/migration/   # V1–V7, V9–V11 Flyway PostgreSQL migrations
│   │       ├── messages*.properties # UTF-8 server & worker zh-CN / en resource bundles
│   │       └── role-permissions.json # 62 RBAC permission codes
│   └── web/                    # React 19 + TypeScript + Vite 8 + Three.js frontend
├── docker/                     # deploy.sh, entrypoint.sh, and multi-stage humite.Dockerfile
├── docs/openapi/humite-api.yaml# Machine-readable OpenAPI 3.1 specification
├── scripts/                    # local-preview.mjs, start-local.sh, and stop-local.sh helpers
└── compose.yaml                # Production app + worker + postgres stack
```

## 2. Prerequisites & Local Startup

- **Prerequisites**: JDK `21`, Node.js `>= 22.0.0`, `pnpm 10.33+`, and a local PostgreSQL `18` database.
- **One-Command Local Launch & Managed Preview**:
  ```bash
  pnpm install
  pnpm start:local
  pnpm stop:local

  # Background preview controller
  pnpm start:preview
  pnpm status:preview
  pnpm stop:preview
  ```
- **Split Hot-Reload Mode**:
  - Terminal 1 (API on `:8080`): `./apps/server/mvnw -f apps/server/pom.xml spring-boot:run`
  - Terminal 2 (Vite on `:4173`, proxying `/api` to `:8080`): `pnpm dev`
- **Regenerate TypeScript OpenAPI Client**:
  ```bash
  pnpm generate:client
  ```

## 3. Verification & Test Commands

```bash
# Frontend strict typecheck, ESLint (zero warnings), Vitest unit tests, and production bundle
pnpm typecheck
pnpm lint
pnpm test
pnpm build

# Backend Checkstyle validation + JUnit 5 / Testcontainers / i18n bundle parity suite
./apps/server/mvnw -f apps/server/pom.xml checkstyle:check test

# Build layered Spring Boot executable JAR without re-running tests
./apps/server/mvnw -f apps/server/pom.xml package -DskipTests
```

## 4. Contributor Guardrails

1. **Immutable Flyway History**: Never edit committed `V1`–`V11` SQL files; introduce incremental `V12__*.sql` migrations for schema changes.
2. **SPA Deep-Link Parity**: Every new top-level browser route added in `apps/web/src/App.tsx` must also be registered in `SpaForwardController.java`.
3. **RBAC & Full-Stack Bilingual Completeness**: Guard every new endpoint via `SecurityConfig`, `ApiPermissionPolicy`, and `apps/server/src/main/resources/role-permissions.json` (verified by `ApiPermissionCoverageTest`), and add matching keys to both `apps/web/src/i18n/` (`zh-CN` / `en`) and `messages.properties` / `messages_en.properties` (verified by `MessagesBundleParityTest`).
