---
title: Development Guide
description: Set up the Humite monorepo locally, run frontend and backend test suites, regenerate the OpenAPI client, and maintain design tokens.
---

# Development Guide

Humite is organized as a workspace monorepo containing the React 19 web application (`apps/web`), embedded 3D Ming Library assets (`apps/web/public/assets/ming-library`), the Java 21 / Spring Boot server (`apps/server`), OpenAPI contracts (`docs/openapi`), and automation scripts (`scripts`).

## 1. Prerequisites

- **Node.js** `>= 22` and **pnpm** `10.33+`
- **JDK 21** (Maven is managed automatically via `./apps/server/mvnw`)
- **PostgreSQL 18** (for local dev and `*NativePersistenceTest` suites) and **Docker** (for Compose & Testcontainers integration tests)

Install workspace dependencies:

```sh
pnpm install --frozen-lockfile
```

## 2. Root `package.json` Scripts (`f23284c`)

| Script | Description |
| --- | --- |
| `pnpm dev` | Prepares bundled public fonts and starts Vite with embedded 3D scene HMR |
| `pnpm build` | Prepares public fonts and builds the production web bundle + 3D assets |
| `pnpm test` | Runs the Vitest frontend suite (154 files / 1,002 tests) |
| `pnpm lint` | Runs ESLint across `apps/web` with zero-warning enforcement |
| `pnpm typecheck` | Runs TypeScript project-wide type checking |
| `pnpm generate:client` | Regenerates `apps/web/src/generated/humite-api` from `docs/openapi/humite-api.yaml` via Maven `generate-client` |
| `pnpm start:local` / `pnpm stop:local` | Starts or stops local `api` + `worker` processes |
| `pnpm start:preview` / `pnpm status:preview` / `pnpm stop:preview` | Manages the local built preview server |
| `pnpm docker:up` / `pnpm docker:build` / `pnpm docker:down` / `pnpm docker:logs` | Convenience wrappers around `docker compose` |

> **Design Tokens Note**: Legacy `design/tokens.json`, `generate:tokens`, and `check:tokens` scripts were retired in `f23284c`. Theme tokens are maintained directly in `apps/web/src/theme/tokens.ts` and `apps/web/src/theme/tokens.css`.

## 3. Backend Build & Dual-Mode Persistence Tests

Run backend unit and integration tests:

```sh
./apps/server/mvnw -f apps/server/pom.xml test
```

- **Native PostgreSQL Tests (`*NativePersistenceTest`)**: Never point tests at a live library database. Create an isolated test database and pass:
  ```sh
  HUMITE_NATIVE_TEST_URL=jdbc:postgresql://localhost:5432/humite_test \
  HUMITE_NATIVE_TEST_USER=humite_test \
  HUMITE_NATIVE_TEST_PASSWORD=humite_test \
  ./apps/server/mvnw -f apps/server/pom.xml test
  ```
  Each `*NativePersistenceTest` creates and drops a unique isolated schema automatically.
- **Testcontainers Suites**: Tests such as `DatabaseMigrationTest`, `CatalogOrganizationIntegrationTest`, and `ReaderFontRepositoryIntegrationTest` require a running local Docker daemon; always verify `0 skipped` with Docker running before release.

## 4. Generated Artifacts & Schema Discipline

1. **OpenAPI Client**: After editing `docs/openapi/humite-api.yaml`, run `pnpm generate:client` rather than hand-editing `apps/web/src/generated/humite-api`.
2. **Endpoint & Permission Indexes**: Run `python3 scripts/generate-api-reference.py` whenever controllers or `role-permissions.json` change to keep [HTTP Endpoints](api-endpoints.md) (184 routes) and [Permissions Reference](permissions.md) (60 permissions) synchronized.
3. **Immutable Flyway Baseline**: Keep `apps/server/src/main/resources/db/migration/V1__initial_schema.sql` checksum-immutable; add future schema changes as sequential `V2__*.sql` migrations.
