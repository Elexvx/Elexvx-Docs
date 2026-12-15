---
title: Clean Code Audit & Refactoring Log (Engineering)
description: Clean Code audit of Humite v1.0.0 covering ubiquitous naming, full-stack i18n decoupling, Checkstyle gates, N+1 query elimination, zero-copy reader streaming, and concurrency boundaries.
---

This **Engineering Audit** summarizes the structural refactorings applied across Humite `v1.0.0` (commit `9baa438` and full-stack bilingual/security hardening) against Robert C. Martin's *Clean Code* principles.

## 1. Meaningful Names, Ubiquitous Language & Full-Stack i18n Decoupling

- Unified package namespaces, PostgreSQL trigger functions (`humite_bump_catalog_revision`, `humite_claim_book_content`), `.env` prefixes (`HUMITE_*`), managed hidden directories (`.humite-*`, with read-only compatibility for legacy `.silvae-*`), and UI design tokens around `Humite`.
- Split HTTP entry points into **46 focused, single-purpose REST controllers** (for example separating `AiController`, `AiAvailabilityController`, `AiBookClassificationController`, `AiMetadataTermsController`, `AiBookKnowledgeController`, and `AiAssistanceController`) rather than monolithic God Controllers.
- **Decoupled Machine Error Codes from Localized Copy**: Replaced hardcoded error strings across controllers, security filters, and background workers with `LocalizedMessageException`, `HumiteMessages`, `SecurityProblemWriter`, and `BookUploadErrorLocalizer`, backed by `messages.properties` / `messages_en.properties` and enforced by `MessagesBundleParityTest`.

## 2. Eliminating N+1 Queries, Reader Memory Bloat & Dead Code

- **Batched jOOQ Projections**: Replaced per-book loop lookups across catalog shelves, Discover booklists, 8-section global search, and Reading Overview with batched relational joins and collection assembly.
- **Zero-Heap-Bloat Streaming**: Served `EPUB` and `PDF` binaries up to `2 GiB` via file channels and HTTP `Range` slices rather than buffering entire books in JVM heap memory.
- **Pruned Dead Code & Automated Lint Gates**: Removed deprecated Google Books adapters (`V6`), dead legacy route branches, and synthetic book-generation scripts; enforced `maven-checkstyle-plugin` (`10.26`) at Maven `validate` phase alongside zero-warning ESLint and strict TypeScript checks.

## 3. Explicit Concurrency & Boundary Isolation

- **Uniform RFC 9457 Error Translation (`ApiExceptionHandler`)**: Translates domain exceptions into localized `ProblemDetail` responses with stable `code` identifiers without leaking SQL traces or host filesystem paths.
- **Explicit Concurrency Locks**: Combines database `revision` optimistic locking, `humite_claim_book_content` atomic SHA-256 claims, two-phase `FileOperation` preview fingerprint locks + 30s `file_leases`, and atomic `fsync` + hard-link publication in `PrivateContentStore`.
- **Hardened Outbound Boundaries**: Isolates article fetching behind private-IP SSRF guards and wraps upstream AI and GitHub Release checks inside explicit timeouts and typed status enums.
