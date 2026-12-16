---
title: Local Build, Architecture Gates & Development Guide
description: Contributor handbook for elexvx/Humite v1.0.0 covering repository layout, toolchain requirements (Java 21, Node 26, pnpm 10, PostgreSQL 15–18), embedded JAR packaging, OpenAPI client codegen, and quality gates.
---

This guide covers everything required to build, debug, and test **`elexvx/Humite`** locally from source while satisfying all static architecture and Checkstyle gates.

## 1. Repository Layout

```text
Humite/
├── apps/
│   ├── server/                # Spring Boot 4.1.0 + Java 21 + jOOQ 3.21.5 + Flyway 12.4.0 backend
│   │   ├── src/main/java/com/elexvx/humite/   # 279 Java source classes (42 Controllers)
│   │   ├── src/main/resources/
│   │   │   ├── db/migration/  # 14 Flyway SQL migrations (V1–V15)
│   │   │   └── role-permissions.json          # Canonical 64-permission RBAC catalog
│   │   └── src/test/java/     # 194 JUnit 5 unit, slice & integration tests
│   └── web/                   # React 19.2.8 + Vite 8.2.1 + Ant Design 6.6.2 SPA
│       ├── public/assets/ming-library/        # Embedded 3D Ming Library WebGL bundle
│       └── src/               # 302 TS/TSX source files + 189 Vitest test suites
├── compose.yaml               # Single-image dual-profile (app + worker + postgres:18-alpine) stack
├── docker/                    # deploy.sh, entrypoint.sh, multi-stage Dockerfile & socket-proxy overlays
├── docs/openapi/              # humite-api.yaml (221 OpenAPI 3.1 operations across 175 paths)
├── fnos/                      # Feiniu fnOS (com.elexvx.humite) manifest, UI entry & lifecycle scripts
└── scripts/                   # start-local.sh, local-preview.mjs, check-frontend-architecture.mjs, build-fpk.sh
```

## 2. Required Toolchain

| Tool | Version | Purpose |
| --- | --- | --- |
| **JDK** | **Java `21` (LTS)** | Compiles and runs `apps/server` (Eclipse Temurin 21 recommended) |
| **Node.js** | **`>= 26.0.0`** (`package.json` `engines`) | Runs Vite 8, Rolldown bundler, Vitest, and architecture linters |
| **pnpm** | **`10.33.0`** (via `corepack enable`) | Workspace package manager |
| **PostgreSQL** | **`15` – `18`** (`postgres:18-alpine` in Compose) | Transactional database and Flyway migration target |

## 3. Local Development & Full-Stack Packaging

### Running Locally with Hot Reload

```bash
pnpm install

# Option A: Launch full local stack via helper script
pnpm start:local
pnpm stop:local

# Option B: Run Vite dev server on :4173 proxying /api and /robots.txt to HUMITE_API_PORT (default :8080)
pnpm dev

# Option C: Manage local preview stack
pnpm start:preview
pnpm status:preview
pnpm stop:preview
```

### Building a Standalone Embedded Fat JAR (Without Docker)

To package the complete React SPA + 3D Ming Library inside `humite-1.0.0.jar` for bare-metal or sandbox execution:

```bash
# 1. Build production SPA bundle into apps/web/dist/client
pnpm build

# 2. Copy static assets into Spring Boot classpath resources
rm -rf apps/server/src/main/resources/static/*
cp -a apps/web/dist/client/. apps/server/src/main/resources/static/

# 3. Compile server, verify Checkstyle, and package executable JAR
./apps/server/mvnw -f apps/server/pom.xml package -DskipTests
```

Run the resulting JAR as two processes using `--spring.profiles.active=api` and `--spring.profiles.active=worker`.

## 4. Code Generation & Pre-PR Quality Gates

1. **Regenerate Type-Safe OpenAPI Client**:
   ```bash
   pnpm generate:client
   ```
2. **Frontend Typecheck, Lint, Architecture DAG & Vitest Suites**:
   ```bash
   pnpm typecheck      # Strict TypeScript project references check
   pnpm lint           # ESLint verification
   pnpm arch:check     # check-frontend-architecture.mjs + dependency-cruiser layering rules
   pnpm test           # All 189 Vitest frontend test files
   ```
3. **Backend Maven Checkstyle & JUnit 5 Suite**:
   ```bash
   ./apps/server/mvnw -f apps/server/pom.xml checkstyle:check test
   ```
4. **Release Versioning & Feiniu fnOS `.fpk` Packaging**:
   ```bash
   pnpm version:bump
   pnpm fpk:build
   ```

Next, inspect Humite's HTTP protocol conventions, CSRF/idempotency headers, streaming content types, and RFC 9457 error contract: [REST API Protocol, Auth, CSRF & Error Codes](api.md).
