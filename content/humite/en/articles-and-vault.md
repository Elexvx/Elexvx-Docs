---
title: Web Article Clipping & Encrypted Vault
description: Archive WeChat essays and web articles offline with localized illustrations, and protect confidential EPUB/PDF documents inside Humite's TOTP-gated AES-256-GCM Encrypted Vault.
---

Alongside published books, serious readers rely on two more collections: **long-form web essays that might vanish from the internet tomorrow**, and **confidential documents or private books that must never appear on a shared household shelf**. Humite addresses these with **Articles** and the **Encrypted Vault**.

## 1. Permanent Offline Web & WeChat Article Clipping

### Illustrated Article Gallery & Visibility Controls

Open **Articles (`/articles`)** from the top bar to browse your offline essay archive. Every newly clipped article defaults to **Private**, and you can share selected pieces with **Library Members** or make them **Public** at any time:

![Articles Gallery Showing Locally Archived Covers, Authors & Visibility Badges](/humite-assets/screenshots/humite-articles.png)

### Queued Link Clipping & Manual Import

Click **Add Article** in the top-right corner to slide open the web clipper drawer:

![Add Article Drawer Accepting Queued HTTPS & WeChat Article URLs](/humite-assets/screenshots/humite-article-clipper.png)

- **Clean Prose Extraction & Local Image Archival**: Paste any public `HTTPS` blog post, essay, or WeChat Official Account link (paste multiple URLs one after another to queue a batch automatically). Humite strips tracking scripts and ad chrome while **downloading every inline image onto your local server storage**—keeping your copy intact even if the source site shuts down.
- **Manual Import Fallback**: For paywalled intranet notes or local drafts, click **Manual Import** at the bottom-left of the drawer to paste content directly.

### Distraction-Free Article Reader & Highlights

Click any card to read inside the **Article Reader (`/articles/:articleId`)**:

![Article Reader Rendering Clean Paper-Toned Prose, Callout Blockquotes & Reader Toolbar](/humite-assets/screenshots/humite-article-reader.png)

Clipped articles share the exact same reading superpowers as books: generated section outlines, Paper/Light/Night palettes, 5-color highlights and margin notes, linked reading essays, and curated **Article Collections** under Discover.

## 2. Two-Factor Gated, Zero-Plaintext Encrypted Vault

On a shared home NAS, everyone deserves a private safe for personal journals, financial contracts, research manuscripts, or confidential books. Humite's **Encrypted Vault (`/vault`)** guarantees that **even someone with root SSH access or physical access to your hard drives sees only encrypted ciphertext chunks**.

### Step 1: First-Time TOTP Authenticator Enrollment

With the vault policy enabled under **Settings → Sign-in & Security** (enabled by default), opening **Vault** for the first time asks you to confirm your account password and generates a 10-minute RFC 6238 TOTP QR code:

![Encrypted Vault First-Time TOTP Enrollment Showing QR Code and 6-Digit Input](/humite-assets/screenshots/humite-vault-onboarding.png)

1. Scan the QR code using any standard authenticator app (Google Authenticator, Microsoft Authenticator, 1Password, Bitwarden, or Apple Passwords).
2. Enter the **6-digit dynamic verification code** into the boxes and click **Confirm Binding**.
3. **Download Your 10 One-Time Recovery Codes**: Humite displays ten 32-character hexadecimal recovery codes once (storing only salted SHA-256 hashes server-side). Click **Download Recovery Codes**, store them safely, and click **Saved, Continue to Vault**.

### Step 2: Client-Side AES-256-GCM Encryption & Instant Auto-Lock

Once unlocked, click **Upload Books** in the top-right corner of your vault to import `.epub` or `.pdf` files (up to `100 MB` per file):

![Unlocked Encrypted Vault Shelf Displaying Three AES-256-GCM Protected Books](/humite-assets/screenshots/humite-vault-unlocked.png)

Four security invariants protect every vault item:
- **Browser-Side 1 MiB Chunk Encryption**: Inside browser WebCrypto memory, Humite derives per-file keys via `HKDF-SHA256` and encrypts every **`1 MiB` chunk—plus book titles and reading states—with `AES-256-GCM`** before a single byte leaves your browser.
- **In-Memory Decryption Only**: Opening a vault book decrypts chunks transiently in browser memory without writing plaintext files to server disk.
- **Zero-Fill Auto-Lock on Blur or Route Exit**: Clicking **Lock Vault**, navigating to another page, hiding or minimizing the browser tab (`visibilitychange`), or exceeding the **5-minute** unlock lease immediately overwrites in-memory key `Uint8Array` buffers with zeros and revokes the server unlock window.
- **Per-Account Key Envelopes**: Every household member binds their own authenticator and owns an isolated cryptographic master-key envelope.

With all everyday reader features covered, let's tour the complete back-office control center for Site Owners and Administrators: [Administration Guide (7 Groups, 17 Panels)](administration.md).
