import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, STARTER_SCENES, getStarterScene } from '../../src/catalog/index.ts';
import { createBookFromDocument } from '../../src/core/book/index.ts';
import {
  exportBookPdf,
  exportPrintSheetsPdf,
  exportPrintablePdf,
} from '../../src/core/export/index.ts';
import { encodeBase64 } from '../../src/core/export/imageCodec.ts';
import { MM_TO_PT } from '../../src/core/export/shared.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import { PAGE_SIZES_MM, SCISSORS_SAFE_CONSTANTS } from '../../src/core/types.ts';
import { getPlacementSheetBounds, unfoldScene } from '../../src/core/unfold/index.ts';

/**
 * Constructs a minimal syntactically valid JPEG baseline SOF0 byte stream (240x160 RGB)
 * so pure-TS tests can exercise real /DCTDecode PDF XObject embedding without Canvas/Node deps.
 */
function makeSyntheticJpegDataUrl(width = 240, height = 160): string {
  const bytes = new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe0, 0x00, 0x10, // APP0 length 16
    0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, 0xc0, 0x00, 0x11, // SOF0 length 17 (3 components)
    0x08, // 8-bit precision
    (height >> 8) & 0xff,
    height & 0xff,
    (width >> 8) & 0xff,
    width & 0xff,
    0x03, // 3 components (RGB/YCbCr -> /DeviceRGB)
    0x01, 0x11, 0x00,
    0x02, 0x11, 0x00,
    0x03, 0x11, 0x00,
    0xff, 0xda, 0x00, 0x0c, // SOS
    0x03, 0x01, 0x00, 0x02, 0x00, 0x03, 0x00, 0x00, 0x3f, 0x00,
    0x12, 0x34, 0x56, 0x78, // Dummy scan payload
    0xff, 0xd9, // EOI
  ]);
  return `data:image/jpeg;base64,${encodeBase64(bytes)}`;
}

function pdfToLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]!);
  }
  return out;
}

interface ImagePlacementRectMm {
  readonly xMm: number;
  readonly yTopMm: number;
  readonly widthMm: number;
  readonly heightMm: number;
}

/**
 * Extracts the PDF `cm` matrix immediately preceding `/Im1 Do` and converts back to sheet mm.
 */
function extractPreviewRectMm(pdfText: string, pageHeightMm: number): ImagePlacementRectMm | null {
  const regex =
    /% Embedded 3D finished-world reference preview\nq\n([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+cm\n\/Im\d+\s+Do\nQ/;
  const match = regex.exec(pdfText);
  if (!match) {
    return null;
  }
  const a = Number(match[1]);
  const d = Number(match[4]);
  const e = Number(match[5]);
  const f = Number(match[6]);
  const widthMm = a / MM_TO_PT;
  const heightMm = d / MM_TO_PT;
  const xMm = e / MM_TO_PT;
  const yBottomMm = pageHeightMm - f / MM_TO_PT;
  const yTopMm = yBottomMm - heightMm;
  return { xMm, yTopMm, widthMm, heightMm };
}

describe('Wave 7 — PDF 3D Reference Preview Embedding (Sheet 1 & Book Cover)', () => {
  const samplePreviewJpeg = makeSyntheticJpegDataUrl(240, 160);

  it('embeds a valid /DCTDecode Image XObject on Sheet 1 for A4 & US Letter (Color & B&W) with zero piece or 50 mm ruler collisions', () => {
    expect(exportPrintSheetsPdf).toBe(exportPrintablePdf);

    const configs = [
      { pageSize: 'A4' as const, colorMode: 'color' as const, locale: 'en' as const },
      { pageSize: 'LETTER' as const, colorMode: 'coloring-page' as const, locale: 'de' as const },
    ];

    for (const cfg of configs) {
      const dims = PAGE_SIZES_MM[cfg.pageSize];
      for (const starter of STARTER_SCENES) {
        const compiled = compileScene(starter, CATALOG_BY_ID);
        const flatNet = unfoldScene(compiled, {
          pageSize: cfg.pageSize,
          colorMode: cfg.colorMode,
          locale: cfg.locale,
        });

        const pdfWithout = exportPrintSheetsPdf(compiled, flatNet, {
          pageSize: cfg.pageSize,
          colorMode: cfg.colorMode,
          locale: cfg.locale,
        });
        const pdfWith = exportPrintSheetsPdf(compiled, flatNet, {
          pageSize: cfg.pageSize,
          colorMode: cfg.colorMode,
          locale: cfg.locale,
          previewImageDataUrl: samplePreviewJpeg,
        });

        expect(pdfWith.length).toBeGreaterThan(pdfWithout.length);

        const text = pdfToLatin1(pdfWith);
        expect(text.startsWith('%PDF-1.4\n')).toBe(true);
        expect(text).toContain('xref\n');
        expect(text).toContain('startxref\n');
        expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
        expect(text).toContain('/Type /XObject /Subtype /Image /Width 240 /Height 160');
        expect(text).toContain('/Filter /DCTDecode');
        expect(text).toContain('/Im1 Do');
        expect(text).toContain('50mm calibration ruler (141.7323 pt)');
        expect(text).toContain(cfg.locale === 'de' ? 'Fertige Ansicht' : 'Finished 3D');

        // Verify exact mm placement: strictly below ALL pieces & strictly right of 50 mm ruler
        const rect = extractPreviewRectMm(text, dims.heightMm);
        expect(rect).not.toBeNull();
        if (!rect) continue;

        expect(rect.widthMm).toBeGreaterThan(15);
        expect(rect.heightMm).toBeGreaterThan(10);
        // Preserves 3:2 aspect ratio closely
        expect(Math.abs(rect.widthMm / rect.heightMm - 1.5)).toBeLessThan(0.05);

        const sheet1 = flatNet.sheets[0]!;
        const textLeftMm = Math.max(sheet1.marginMm, SCISSORS_SAFE_CONSTANTS.TEXT_INSET_MM);
        const textRightMm = dims.widthMm - textLeftMm;
        const rulerMaxX = textLeftMm + SCISSORS_SAFE_CONSTANTS.CALIBRATION_RULER_MM;
        const stripTopMm = dims.heightMm - sheet1.marginMm - sheet1.bottomReserveMm;

        // Strictly inside horizontal margins and strictly right of the 50 mm calibration ruler
        expect(rect.xMm).toBeGreaterThan(rulerMaxX + 20);
        expect(rect.xMm + rect.widthMm).toBeLessThanOrEqual(textRightMm + 0.05);
        // Strictly inside reserved bottom strip (zero overlap with cut pieces!)
        expect(rect.yTopMm).toBeGreaterThan(stripTopMm);
        expect(rect.yTopMm + rect.heightMm).toBeLessThanOrEqual(dims.heightMm - sheet1.marginMm + 0.05);

        for (const placement of sheet1.placements) {
          const b = getPlacementSheetBounds(placement);
          expect(b.maxY).toBeLessThanOrEqual(stripTopMm + 0.05);
        }
      }
    }
  });

  it('embeds a compact 3D preview on Sheet 1 even when includeGlueOrderStrip is false and degrades gracefully on invalid data URLs', () => {
    const starter = getStarterScene('storybook-castle');
    const compiled = compileScene(starter, CATALOG_BY_ID);
    const flatNet = unfoldScene(compiled, {
      pageSize: 'A4',
      includeGlueOrderStrip: false,
      locale: 'en',
    });

    const compactPdf = exportPrintSheetsPdf(compiled, flatNet, {
      pageSize: 'A4',
      includeGlueOrderStrip: false,
      locale: 'en',
      previewImageDataUrl: samplePreviewJpeg,
    });
    const compactText = pdfToLatin1(compactPdf);
    expect(compactText).toContain('/Subtype /Image /Width 240 /Height 160');
    expect(compactText).toContain('/Im1 Do');

    const rect = extractPreviewRectMm(compactText, PAGE_SIZES_MM.A4.heightMm);
    expect(rect).not.toBeNull();
    expect(rect!.widthMm).toBeGreaterThan(10);
    expect(rect!.xMm).toBeGreaterThan(60);

    // Malformed preview data URL must never throw or corrupt the PDF
    const fallbackPdf = exportPrintSheetsPdf(compiled, flatNet, {
      pageSize: 'A4',
      locale: 'en',
      previewImageDataUrl: 'data:image/jpeg;base64,NOT_A_REAL_JPEG',
    });
    const fallbackText = pdfToLatin1(fallbackPdf);
    expect(fallbackText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(fallbackText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(fallbackText).not.toContain('/Subtype /Image');
  });

  it('embeds a crisp 3D reference preview on the Pop-Up Book Cover sheet for A4 Color and US Letter B&W without overlapping cover bounds or 50 mm ruler', () => {
    const s1 = getStarterScene('winter-village');
    const s2 = getStarterScene('arctic-cove');
    const book = createBookFromDocument(s1, s2, {
      title: 'Winter Story Book',
      titleDe: 'Winter-Geschichtenbuch',
      author: 'Class 3B',
      authorDe: 'Klasse 3b',
      coverColor: '#cfe0ee',
    });

    for (const cfg of [
      { pageSize: 'A4' as const, colorMode: 'color' as const, locale: 'en' as const },
      { pageSize: 'LETTER' as const, colorMode: 'coloring-page' as const, locale: 'de' as const },
    ]) {
      const dims = PAGE_SIZES_MM[cfg.pageSize];
      const withoutPreview = exportBookPdf(book, CATALOG_BY_ID, {
        ...cfg,
        includeCoverSheet: true,
      });
      const withPreview = exportBookPdf(book, CATALOG_BY_ID, {
        ...cfg,
        includeCoverSheet: true,
        previewImageDataUrl: samplePreviewJpeg,
      });

      expect(withPreview.pdfBytes.length).toBeGreaterThan(withoutPreview.pdfBytes.length);
      expect(withPreview.hasCoverSheet).toBe(true);

      const text = pdfToLatin1(withPreview.pdfBytes);
      expect(text.startsWith('%PDF-1.4\n')).toBe(true);
      expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
      expect(text).toContain('/Type /XObject /Subtype /Image /Width 240 /Height 160');
      expect(text).toContain('/Filter /DCTDecode');
      expect(text).toContain('/XObject << /Im1');
      expect(text).toContain('/Im1 Do');
      expect(text).toContain('50mm calibration ruler (141.7323 pt)');

      const rect = extractPreviewRectMm(text, dims.heightMm);
      expect(rect).not.toBeNull();
      if (!rect) continue;

      // Preview sits cleanly inside the Front Cover panel, well above the bottom 50 mm ruler footer
      const footerTopY = dims.heightMm - 22.0;
      expect(rect.xMm).toBeGreaterThan(dims.widthMm * 0.5);
      expect(rect.xMm + rect.widthMm).toBeLessThan(dims.widthMm - 10);
      expect(rect.yTopMm).toBeGreaterThan(60);
      expect(rect.yTopMm + rect.heightMm).toBeLessThan(footerTopY - 40);
    }
  });
});
