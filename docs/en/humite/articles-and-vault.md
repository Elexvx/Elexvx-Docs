---
title: Articles, Collections & Personal Vault
description: Capture SSRF-sanitized offline web articles with rendered Markdown editing, organize article collections, and protect sensitive books in the TOTP + AES-256-GCM Personal Vault.
---

# Articles, Collections & Personal Vault

Alongside long-form books, Humite provides **Articles (文钞馆)** for durable offline web clipping and Markdown essays, plus **Personal Vault (秘阁)**—a session-bound 2FA and client-side chunk-encrypted compartment for sensitive personal documents.

## Part 1: Articles & Collections — 文钞馆 (`/articles`)

Web essays and research posts disappear behind dead links and broken image CDNs. Users with `articles.view` can read and annotate all shared articles, while `articles.edit` (`OWNER` / `ADMIN` by default) enables capturing and editing:

![Humite Articles Workspace](/humite-assets/screenshots/humite-articles.png)

### 1. SSRF-Hardened Offline Web Capture

- Paste any public `http://` or `https://` article URL into the **Capture URL** dialog.
- **Server-Side Security & Sanitization**: Before connecting—and on every HTTP redirect—Humite resolves DNS and blocks loopback (`127.0.0.0/8`, `::1`), RFC 1918 private subnets (`10/8`, `172.16/12`, `192.168/16`), link-local metadata endpoints (`169.254.0.0/16`), and non-HTTP schemes. Scripts, trackers, and unsafe attributes are stripped.
- **Offline Asset Localization**: Referenced illustrations are fetched, validated, stored locally under `/var/lib/humite/content/articles` (`article_assets` + `article_asset_links`), and rewritten to local URLs so articles remain intact years later even completely offline.

### 2. Rendered-Mode Inline Markdown Editing & Annotations

- **Direct Block Editing**: Edit captured articles or compose new Markdown documents directly in rendered typography mode or switch to raw Markdown source, safeguarded against concurrent overwrites by `revision` optimistic locking.
- **Personal Progress & Marginalia**: Every member tracks independent reading progress (`article_reading`), highlights key paragraphs (`articles.annotate`), and groups articles into private or shared **Article Collections** (`/article-collections`).

---

## Part 2: Encrypted Personal Vault — 秘阁 (`/vault`)

For private manuscripts, personal archives, or confidential PDFs/EPUBs that **must never appear in the shared catalog or lie in plaintext on NAS disks**, every member with `vault.use` receives an isolated **Personal Vault**.

![Personal Vault v3 TOTP Unsealing & Client-Side AES-256-GCM Chunk Encryption Sequence](/humite-assets/diagrams/vault-sequence.svg)

### 1. Session-Bound TOTP Gate & Auto-Lock Lifecycle

1. **Mandatory TOTP Enrollment**: Before opening `/vault`, you must enroll a TOTP authenticator (`POST /api/v1/auth/two-factor/enrollment` → `/confirm`), which issues **10 single-use recovery codes** (`two_factor_recovery_codes`).
2. **5-Minute Active Session Window**: Entering a valid 6-digit TOTP code (`POST /api/v1/auth/two-factor/verify`) opens a **5-minute** Vault window bound strictly to your current `HUMITE_SESSION`.
3. **Foreground Heartbeat & Instant Visibility Lock**:
   - While you actively read inside `/vault`, the browser renews the window every **60 seconds** (`POST /api/v1/auth/two-factor/renew`).
   - **The instant you switch browser tabs, minimize the window (`visibilitychange` / `pagehide`), or click Lock**, Humite wipes the decrypted master key from page memory and calls `POST /api/v1/auth/two-factor/lock` (`Cache-Control: no-store`).

### 2. Envelope Key & Browser `AES-256-GCM` Chunk Cryptography

- **Server-Enveloped 32-Byte Master Key (`v3 two-factor`)**:
  - `personal_vault` stores `envelope = {"version":3,"kind":"two-factor"}` alongside `access_key_ciphertext`, sealed by `VaultKeyCipher` (`humite:vault:content-key:v1` with read fallback for `silvae:vault:content-key:v1`) using the instance secret `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`.
  - Unsealing via `POST /api/v1/vault/key/open` succeeds **only** while your session's TOTP window is active, returning the 32-byte key with `Cache-Control: no-store`.
- **Client-Side Web Crypto Encryption (`<= 100 MiB` EPUB/PDF)**:
  - Metadata (title, filename, format, size) is encrypted in the browser before upload—PostgreSQL never sees plaintext Vault book titles.
  - For each file, Web Crypto derives a unique object key via **`HKDF-SHA256`**, splits the file into **`1 MiB` (`1,048,576`-byte) chunks**, and encrypts each chunk with **`AES-256-GCM`** using a fresh `12-byte` random IV, `16-byte` authentication tag, and authenticated additional data (`AAD`) binding `silvae:vault:chunk:v1:<objectId>:<chunkIndex>:<chunkCount>:<plaintextSize>`.
  - Reading a Vault book streams encrypted chunks into memory, verifies every GCM tag + AAD in Web Crypto, and renders directly in the in-memory EPUB/PDF viewer without writing plaintext files to disk.

### 3. Seamless Migration from Legacy v1 / v2 Vaults

Accounts created on earlier builds using passphrase-derived keys (v1 Argon2id) or browser IndexedDB device keys (v2) receive `409 VAULT_LEGACY_KEY_REQUIRED` when opening `/vault`. Sign in from the original browser holding the legacy key and follow the one-click prompt (`POST /api/v1/vault/key/migrate`) to re-wrap the master key into a `v3 two-factor` envelope without re-uploading a single chunk.
