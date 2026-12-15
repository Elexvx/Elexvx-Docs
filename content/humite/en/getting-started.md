---
title: Zero-to-One Install & First Book (User Guide)
description: Beginner-friendly step-by-step guide to installing Humite with Docker, creating your Site Owner account, uploading your first EPUB or PDF, and adding Humite to your phone home screen.
---

You don't need any server administration background to set up Humite. Whether you're installing on a Windows PC, Mac, Linux mini PC, or a home NAS (Synology, UGREEN, fnOS, ZSpace, QNAP), follow these **5 straightforward steps** and you'll be turning pages in about ten minutes.

## Step 1: Install Docker

Humite packages its web interface, background organizer, and database into standard **Docker** containers so you don't have to install Java or database software manually:

- **Windows 10/11 or Mac**: Download and install **Docker Desktop** from the official Docker website, launch it, and wait until the bottom-left status indicator turns green.
- **Synology / UGREEN / fnOS / QNAP NAS**: Open your NAS App Center / Package Center and install **Docker** (called **Container Manager** on Synology DSM 7.2+).
- **Linux Mini PC or Cloud Server**: Make sure Docker Engine and the Docker Compose plugin are installed and port `8080` is free (or pick any other port in Step 2).

## Step 2: Launch Humite (Pick Option A or Option B)

Choose whichever launch style fits your device best:

### Option A: Zero-Prompt One-Click Script (Best for PC, Mac & Linux)

1. Download or clone the `johntao2004/Humite` repository from GitHub and open a terminal inside the `Humite` folder.
2. Run the turnkey deployment script:
   ```bash
   bash docker/deploy.sh
   ```
3. The script handles everything automatically with **zero interactive prompts**:
   - If `.env` does not exist yet, it copies `.env.example` (`chmod 600`) and generates strong random credentials for `POSTGRES_PASSWORD`, `HUMITE_AI_SETTINGS_ENCRYPTION_KEY`, and `HUMITE_TWO_FACTOR_ENCRYPTION_KEY`.
   - Creates the default `./data/library` host books folder (`HUMITE_LIBRARY_MAIN`).
   - Pulls `ghcr.io/johntao2004/humite:latest` (falling back automatically to a local multi-stage build if unreachable, or pass `--build` to force a local build), launches `postgres`, `app`, and `worker`, and waits until `/actuator/health/readiness` reports healthy (usually 30–90 seconds).

### Option B: Folder + `compose.yaml` (Best for Home NAS GUI)

If you prefer clicking inside your NAS graphical interface:

1. Create a folder named `humite` in your NAS shared storage, and create a `books` subfolder inside it.
2. Copy `compose.yaml` and `.env.example` from the repository into `humite`, then rename `.env.example` to `.env`.
3. Edit `.env` to set a strong database password (`POSTGRES_PASSWORD=`), your web port (`HUMITE_HTTP_PORT=8080`), and your books folder (`HUMITE_LIBRARY_MAIN=./books` or an absolute NAS path such as `/volume1/docker/humite/books`). Encryption keys can stay blank—the container automatically generates and persists them inside the `humite-data` volume on first launch (see [Home NAS & Cloud Server Deployment](deployment.md)).
4. Open Docker / Container Manager on your NAS → **Projects (Compose)** → **Create**, select the `humite` folder, and click **Start**. All three containers (`app`, `worker`, and `postgres`) will come online automatically.

## Step 3: Create the Unique Site Owner Account

Open Chrome, Safari, Edge, or Firefox:
- On the same computer, visit `localhost:8080`.
- On another device on your home Wi-Fi, visit `<your-NAS-LAN-IP>:8080`.

On first launch, Humite automatically opens the **Site Owner Setup** screen. Fill in the form fields below:

1. **Display Name**: How your name appears on booklists and essays (for example, "Alex" or "Curator"). You can change this anytime in Profile.
2. **Username**: Your login handle (`3–80` letters, numbers, dots, underscores, or hyphens).
3. **Password & Confirm Password**: At least **8 characters** (up to 64 characters).
4. **Click "Create Site Owner Account"**: You'll be signed right into your new library, and the `/setup` page permanently locks itself so nobody else can claim Owner access.

## Step 4: Upload & Open Your Very First Book

Let's put your first book onto the shelf right away:

1. In the top-right corner of **Library**, click the coral **Upload Books** button.
2. **Drag & Drop Files**: Drop `.epub` or `.pdf` files into the dashed box (up to **20 books per batch**, up to **2 GB** per file).
3. **Instant Duplicate Check**: Before uploading even starts, Humite checks each file's fingerprint so you never upload the same book twice.
4. **Click "Start Upload"**: Once finished, click **Edit Metadata** next to the book, verify its extracted title, author, and cover, and click **Confirm & Add to Library** at the bottom right.
5. Back on the bookshelf, click your book's cover and press **Start Reading**!

## Step 5: Add Humite to Your Phone & Tablet Home Screen

Any phone or tablet on your home Wi-Fi can open `<your-NAS-LAN-IP>:8080` and read with a thumb-friendly 5-tab bottom bar:

![Mobile 5-Tab Bottom Bar and Home Screen Shortcut](/humite-assets/screenshots/humite-library-mobile.png)

To make Humite open full-screen just like a native app:
- **iPhone / iPad (Safari)**: Tap the **Share** button → **Add to Home Screen** → **Add**.
- **Android (Chrome)**: Tap the **⋮** menu → **Add to Home screen** or **Install app**.

Next up, take a 3-minute tour of [Sign-In, Navigation, Themes & Global Search](user-guide.md), or jump straight to [Uploading, Auto-Metadata & Organizing Your Shelf](catalog-and-upload.md).
