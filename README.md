# OurFirm.ai — Document Region Extractor

A web application that accepts a PDF upload and extracts three specific regions — **letterhead**, **signature**, and **footer** — returning each as a downloadable PNG image.

---

## Setup

### Prerequisites

Install system dependencies (macOS):

```bash
brew install ghostscript
brew install graphicsmagick
```

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```
OPENAI_API_KEY=your_openai_api_key_here
```

### Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Approach

### Letterhead
- Extract all text items with Y coordinates from page 1 using `pdfjs-dist` (legacy Node.js build)
- Group text items sharing the same Y coordinate into readable lines
- Send grouped lines to GPT-4o-mini and ask it to identify the last line of the letterhead
- Map that line back to its Y coordinate
- Crop from Y:0 to that Y coordinate across the full width of page 1

### Footer
- Same text extraction and LLM boundary detection as letterhead
- Ask GPT-4o-mini to identify the first line of the footer
- Crop from that Y coordinate to the bottom of the last page across the full width

### Signature
- Rasterize the last page to a high-resolution PNG using `pdf2pic` (Ghostscript + GraphicsMagick)
- Send the rasterized page to GPT-4o vision to get an approximate vertical location (expressed as % of page height)
- Take a generous full-width crop of that vertical range
- Run pixel-level ink detection using `sharp` — scan all pixels, find bounding box of dark pixels (threshold < 180/255)
- Crop precisely to the ink bounding box with padding

### Scanned PDFs
- Detected when `pdfjs-dist` extracts zero text items from the document
- Letterhead and footer return `not_found` with a clear message
- Signature detection still runs via GPT-4o vision on the rasterized page

---

## Stack

| Purpose | Library |
|---|---|
| Framework | Next.js 14, TypeScript, Tailwind CSS |
| PDF text extraction | `pdfjs-dist` v3 (legacy Node.js build) |
| PDF rasterization | `pdf2pic` (wraps Ghostscript + GraphicsMagick) |
| Image cropping + ink detection | `sharp` |
| LLM boundary detection | OpenAI GPT-4o-mini |
| Signature location | OpenAI GPT-4o vision |
| File upload | `react-dropzone` |
| PDF preview | `pdfjs-dist` v3 (browser build) |

---

## Key Decisions

### Next.js 14 over Next.js 16
Next.js 16 with Turbopack introduced a service worker that delayed React hydration on first load, causing the upload zone to be non-interactive until a second page load. Next.js 14 with webpack has no such behavior and has well-documented, battle-tested compatibility with every library in this stack.

### LLM for boundary detection, not hardcoded percentages
Using fixed percentages (e.g. "top 15% is letterhead") fails on documents with variable-length headers and footers. Sending extracted text lines to GPT-4o-mini and asking it to identify boundaries adapts to any document layout. The LLM identifies the text, we look up the Y coordinate — clean separation of concerns.

### sharp for ink detection over opencv4nodejs or jimp
`opencv4nodejs` requires native bindings that conflict with other packages in this stack and are difficult to build reliably. `jimp` is pure JavaScript but significantly slower for pixel-level operations. `sharp` is fast, well-maintained, and handles the pixel scanning we need without native binary conflicts.

### GPT-4o vision for signature location
Signature location is open-ended — it can appear anywhere on the page. A fixed region heuristic (e.g. "bottom 30%") is too fragile. GPT-4o vision understands document layout and can locate the signature regardless of its position. We use it only for approximate vertical bounds — `sharp` does the precise pixel work.

### img over next/image for extracted regions
`next/image` requires a known source URL or domain to optimize images. Our extracted region images are base64 strings generated at runtime on our own server — `next/image` cannot optimize these. We use a standard `<img>` tag and suppress the ESLint warning with an inline comment explaining the decision.

### UX — Upload screen
- The upload zone is the clear hero — nothing competes with it
- Three region preview cards below set user expectations before upload
- Format badges (PDF, DOCX, 20MB) answer common questions upfront
- Clean nav with just the product name — no distractions

### UX — Results screen
- Split layout — PDF preview on the left, extracted regions on the right
- Shimmer skeleton animation while extraction is in progress
- Each region card shows a found/not-found/error badge, extracted image, and download button
- Not-found state shows a clear inline message — no broken images or empty boxes
- Filename in nav with "Upload new" button for easy re-upload

---

## Known Limitations

- **Signature includes surrounding text** — the ink bounding box approach finds all dark pixels in the cropped region, which can include "Respectfully," and the signer's printed name. Cleanly isolating only the handwritten strokes requires a trained ML model.
- **Footer crop extends to bottom of page** — we detect the first line of the footer but not the last. If the last page contains only a footer, the crop may include whitespace below it.
- **pdfjs-dist bundles its own canvas** — this conflicts with the sharp native library (libvips). A warning is printed to the server console on every request. This is a warning not an error but could theoretically cause instability.
- **GPT-4o signature coordinates are approximate** — the vision model is not reliable for pixel-precise bounding boxes, which is why we use it only for vertical range and let sharp do the precise work. Accuracy varies across document layouts.
- **System dependencies required** — Ghostscript and GraphicsMagick must be installed manually. The app is not portable without Docker.
- **DOCX support not implemented** — file type validation accepts .docx but extraction pipeline only handles PDF.

---

## What I Would Do With More Time

### Signature extraction with a trained ML model
Replace the GPT-4o + sharp heuristic with a pre-trained signature detection model (e.g. YOLOv8 fine-tuned on document signatures). This would cleanly separate handwritten ink from surrounding printed text without relying on a vision LLM.

### Scanned PDF support
For scanned PDFs where no text is extractable:
- **Letterhead** — crop top 12% of page 1 as a fixed heuristic
- **Footer** — crop bottom 8% of last page as a fixed heuristic
- **Signature** — GPT-4o vision already works on rasterized images, so no change needed

### DOCX support
Convert .docx to PDF server-side using libreoffice or docx2pdf, then run through the existing extraction pipeline unchanged.

### Adjustable crop regions
Allow users to drag handles on the PDF preview to adjust detected region boundaries before downloading — useful when automatic detection is slightly off.

### Batch upload and ZIP download
Accept multiple PDFs, run extraction in parallel, and return all extracted regions as a single ZIP file.

### Docker setup
Package Ghostscript, GraphicsMagick, Node.js, and the application into a single Docker image so the app runs with docker compose up — no manual system dependency installation required.

### Tests
- Unit tests for parsePdf, groupItemsIntoLines, findYForLine, extractLetterhead, extractFooter
- End-to-end test using a known sample PDF and asserting extracted regions are non-empty and correctly sized

---

## Sample Documents

Sample PDFs are in public/samples/. These demonstrate the app working end to end:
- A legal court filing with a clear letterhead, footer, and handwritten signature
- A law firm letter with a prominent letterhead and signature

---

## Assumptions

- Letterhead is defined as the header section on page 1 before the main body content begins
- Footer is defined as the section at the bottom of the last page
- Signature is a handwritten ink mark — embedded signature images are not detected
- Documents with no extractable text are treated as scanned PDFs
- Multi-page documents use page 1 for letterhead and the last page for footer and signature