# DocuFlow

A free, private, all-in-one document toolkit that runs in the browser. No account, no uploads, no paywalls — every listed tool is genuinely implemented and tested.

## What is included

- **PDF:** merge, split, compress, rotate, delete pages, extract pages, protect (AES-256), unlock, PDF→Word, PDF→Images, Images→PDF, Word→PDF
- **Image:** compress, resize, convert, JPG→PNG, PNG→JPG, WebP convert, crop, rotate/flip
- **Document:** text extractor, page counter, text comparison, file format information
- **Productivity:** QR code, barcode, word counter, character counter, text case converter, JSON formatter, CSV viewer
- **Platform:** responsive light/dark UI, command-palette search, recent tools, PWA install + offline support, five languages (English, Urdu, Arabic, Spanish, French) with RTL for Urdu/Arabic

## Running locally

```bash
npm install
npm run dev
```

Production build and preview:

```bash
npm run build
npm run preview
```

## Verification

The repository contains a real end-to-end harness that drives Chrome with generated PDF, DOCX, image, CSV and JSON sample files and inspects downloaded output (page counts, ZIP entries, image dimensions, DOCX structure, checksums):

```bash
npm run build
npm run preview -- --port 4173
npm run test:e2e
npm run test:visual
```

Latest run: **39/39 functional checks passed**, with zero page or console errors. Visual checks confirm zero horizontal overflow at 375–1440px in LTR and RTL.

## Privacy model

All document processing happens in the browser tab. Files are read into memory, converted with JavaScript/Canvas/WebAssembly libraries and downloaded back to the device. DocuFlow operates no document upload endpoint and stores only the chosen theme, language and recently used tool slugs in `localStorage`. Passwords used for PDF protection/unlocking are never transmitted or stored.

## Honest limitations

- **Compress PDF** rasterizes each page into a JPEG, so text stops being selectable. Some already-efficient PDFs can grow; the UI warns about this.
- **PDF→Word** extracts selectable text page by page. It does not reconstruct original layout or images, and scanned PDFs need OCR, which is not included.
- **Word→PDF** renders DOCX through a browser print-style layout; very complex documents may shift slightly.
- **Unlock PDF** requires the correct password or authorized permission. DocuFlow cannot recover lost passwords.
- File size limits (30–100 MB) exist because processing uses device memory, not because of a paid tier.
