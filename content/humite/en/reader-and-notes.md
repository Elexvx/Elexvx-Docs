---
title: Multi-Format Reader, Five-Color Highlights & Reading Essays
description: Master Humite's three online reader engines (EPUB, PDF, and structured multi-format text/comic rendering), custom typography, 5-color annotations, 4-format exports, and Markdown reading essays.
---

Immersion without friction is the heart of Humite. Building upon its precision **dual-engine EPUB and PDF reader** foundation and adding a server-assisted structured text/image engine, Humite lets you read all **10 supported ebook and comic formats** right in your browser—while turning margin highlights into permanent, exportable knowledge.

## 1. Three Specialized Online Reader Engines

Clicking **Start Reading** (`/reader/:bookId`) launches the optimal engine for each file format automatically:

### 1. Reflowable EPUB Engine (`EpubDocumentReader`)

Used for `EPUB` books (as well as clipped web articles and unlocked Vault books):
- **Character-Accurate `CFI` Anchors**: Switching between a wide desktop display and a narrow mobile screen never loses your exact paragraph or highlight boundaries.
- **Paper / Light / Night Palettes & Custom Fonts**: Adjust font size, toggle between realistic paginated page-turns and continuous vertical scrolling, and apply custom uploaded fonts (`.ttf / .otf / .woff / .woff2`).
- **Inline Footnote Popovers**: Tap superscript footnote links to read citations in an anchored popover without jumping away from your page.

![EPUB Reader Showing Paper Theme Typography, Multi-Color Highlights & Underlines](/humite-assets/screenshots/humite-reader.png)

### 2. High-DPI PDF Layout Engine (`PdfDocumentReader`)

Built for academic papers, scanned facsimile editions, and figure-heavy `PDF` volumes:
- Combines crisp vector canvas rendering with a transparent text-selection overlay, supporting **single-page and two-page spreads**, smooth zoom controls, and outline navigation.
- Streams pages on demand via **HTTP `206 Partial Content` byte ranges**, opening multi-hundred-megabyte PDFs in seconds without downloading the entire file upfront.

![PDF Reader Rendering Fixed-Layout Architecture Monograph with Page & Zoom Controls](/humite-assets/screenshots/humite-reader-pdf.png)

### 3. Structured Multi-Format Text & Comic Engine (`DocumentTextReader`)

For `MOBI`, `AZW`, `AZW3`, `KFX`, `FB2`, `TXT`, `CBZ`, and `DJVU` holdings, Humite extracts structured chapters, prose blocks, or comic image frames on demand so every format reads cleanly inside the same distraction-free workspace.

## 2. Five-Color Annotations, Side Drawer & Four Export Formats

Select any sentence with a mouse drag or touch long-press to open the floating annotation bar:

1. **Five Colors × Three Visual Styles**:
   - **Colors**: **Yellow (`YELLOW`)**, **Green (`GREEN`)**, **Pink (`PINK`)**, **Blue (`BLUE`)**, and **Orange (`ORANGE`)**.
   - **Styles**: **Highlight (`HIGHLIGHT`)**, **Underline (`UNDERLINE`)**, and **Bold (`BOLD`)**.
2. **Markdown Margin Notes & Bookmarks**: Attach rich Markdown reflections to any quote (protected by local draft auto-recovery if your Wi-Fi drops) or bookmark key pages from the top bar.
3. **In-Reader Book Notes Drawer**: Click the notes icon on the far right of the reader toolbar to slide out the **Book Notes** drawer alongside your text—reviewing every quote, clicking any card to jump straight to that passage, or exporting in one click!

![In-Reader Book Notes Drawer Displaying Highlighted Quotes and Personal Reflections](/humite-assets/screenshots/humite-reader-notes.png)

### Export Annotations to DOCX, XLSX, Markdown & CSV

Every reader can export their personal annotations for any book via four open formats:
- **Word (`.docx`)**: Cleanly formatted study handout grouping quotes and notes.
- **Excel (`.xlsx`)** & **CSV (`.csv`)**: Tabular spreadsheets containing quote text, personal note, locator, color/style, and timestamp.
- **Markdown (`.md`)**: Portable blockquotes and bullet notes ready for Obsidian, Logseq, Notion, or Git repositories.

## 3. Reading Notes Hub & Long-Form Reading Essays

Open **Reading Notes** (`/annotations/books` or `/annotations/articles`) from the top navigation bar to browse and filter every highlight and essay across your entire library:

![Reading Notes Hub Showing Card Grid of Cross-Book Quotes and Margin Notes](/humite-assets/screenshots/humite-notes-hub.png)

When margin notes crystallize into a deeper synthesis, click **Write Essay** in the top-right corner to compose a full long-form review or reading essay:
- Powered by a WYSIWYG **Markdown editor** (built on Tiptap) supporting headings, blockquotes, lists, and syntax-highlighted code blocks.
- Set visibility per essay: keep it **Private (Only Me)** as a personal reading journal, or mark it **Visible to Library Members** so your household can read your review directly under the book's detail page.

![Long-Form Reading Essay Linked to Its Source Book](/humite-assets/screenshots/humite-reading-essay.png)

Next, see how Humite connects your holdings through curated shelves, evidence-backed concept graphs, and a 3D Ming-dynasty pavilion: [Discover, Knowledge Graph & 3D Ming Library](discovery-and-ming-library.md).
