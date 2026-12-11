import { describe, expect, it } from 'vitest';
import type { FoldorioDocument } from '../../src/core/types.ts';
import { CATALOG_BY_ID, STARTER_SCENES } from '../../src/catalog/index.ts';
import { createBookFromDocument } from '../../src/core/book/index.ts';
import {
  exportBookPdf,
  exportClassroomBatchPdf,
  exportCricutSvgPages,
  exportFoldGuidePdf,
  exportFoldGuideSvgPages,
  exportPreviewSvgPages,
  exportPrintablePdf,
} from '../../src/core/export/index.ts';
import { encodeBase64, encodeZlibStored } from '../../src/core/export/imageCodec.ts';
import { MM_TO_PT, TAB_HINGE_LINE_WIDTH_MM, isStrictWinAnsi } from '../../src/core/export/shared.ts';
import {
  createBlankStageDocument,
  parseDocument,
  serializeDocument,
  validateDocumentSchema,
} from '../../src/core/model/index.ts';
import { decodeSceneFromShareHash, encodeSceneToShareHash } from '../../src/core/share/index.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import { unfoldScene } from '../../src/core/unfold/index.ts';

function decodeLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]!);
  }
  return out;
}

function extractPdfContentStreams(pdfText: string): readonly string[] {
  const streams: string[] = [];
  const regex = /<< \/Length \d+ >>\nstream\n([\s\S]*?)\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(pdfText)) !== null) {
    streams.push(match[1]!);
  }
  return streams;
}

function assertStreamStrictlyMonochrome(stream: string): void {
  const rgbRegex = /([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+(rg|RG)\b/g;
  let match: RegExpExecArray | null;
  let count = 0;
  while ((match = rgbRegex.exec(stream)) !== null) {
    const r = Number.parseFloat(match[1]!);
    const g = Number.parseFloat(match[2]!);
    const b = Number.parseFloat(match[3]!);
    expect(Math.abs(r - g), `Expected monochrome RGB (${match[0]})`).toBeLessThan(1e-3);
    expect(Math.abs(g - b), `Expected monochrome RGB (${match[0]})`).toBeLessThan(1e-3);
    count++;
  }
  expect(count).toBeGreaterThan(0);
}

function assertSvgStrictlyMonochrome(svg: string): void {
  const hexRegex = /(?:fill|stroke)="(#[0-9a-fA-F]{6})"/g;
  let match: RegExpExecArray | null;
  let count = 0;
  while ((match = hexRegex.exec(svg)) !== null) {
    const hex = match[1]!.slice(1);
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    expect(r === g && g === b, `Expected monochrome hex ${match[1]}`).toBe(true);
    count++;
  }
  expect(count).toBeGreaterThan(0);
}

function createMinimalPngDataUrl(): string {
  const crc32 = (data: Uint8Array): number => {
    let crc = 0xffffffff;
    for (let i = 0; i < data.length; i++) {
      crc ^= data[i]!;
      for (let b = 0; b < 8; b++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Uint8Array): Uint8Array => {
    const out = new Uint8Array(12 + data.length);
    out[0] = (data.length >>> 24) & 0xff;
    out[1] = (data.length >>> 16) & 0xff;
    out[2] = (data.length >>> 8) & 0xff;
    out[3] = data.length & 0xff;
    for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    const c = crc32(out.subarray(4, 8 + data.length));
    out[8 + data.length] = (c >>> 24) & 0xff;
    out[9 + data.length] = (c >>> 16) & 0xff;
    out[10 + data.length] = (c >>> 8) & 0xff;
    out[11 + data.length] = c & 0xff;
    return out;
  };
  const ihdr = new Uint8Array([0, 0, 0, 2, 0, 0, 0, 2, 8, 2, 0, 0, 0]);
  const raw = new Uint8Array([0, 180, 120, 90, 120, 160, 200, 0, 90, 140, 110, 220, 210, 190]);
  const parts = [
    new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', encodeZlibStored(raw)),
    chunk('IEND', new Uint8Array(0)),
  ];
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const full = new Uint8Array(total);
  let pos = 0;
  for (const p of parts) {
    full.set(p, pos);
    pos += p.length;
  }
  return `data:image/png;base64,${encodeBase64(full)}`;
}

describe('Wave 11: Clean Cut-Out Sheets Default & Model/Share Compatibility (R12, Bug B3)', () => {
  it('defaults blank docs and all 10 starters to foldGuideStyle: clean and round-trips all 3 fold styles cleanly', () => {
    const blank = createBlankStageDocument();
    expect(blank.print.foldGuideStyle).toBe('clean');
    expect(validateDocumentSchema(blank).valid).toBe(true);

    for (const starter of STARTER_SCENES) {
      expect(starter.print.foldGuideStyle).toBe('clean');
      expect(validateDocumentSchema(starter).valid).toBe(true);
    }

    for (const style of ['clean', 'on-piece', 'margin-ticks'] as const) {
      const doc: FoldorioDocument = {
        ...STARTER_SCENES[0]!,
        print: { ...STARTER_SCENES[0]!.print, foldGuideStyle: style },
      };
      const parsed = parseDocument(serializeDocument(doc));
      expect(parsed.print.foldGuideStyle).toBe(style);

      const encoded = encodeSceneToShareHash(doc);
      const decoded = decodeSceneFromShareHash(encoded.hash);
      expect(decoded.document.print.foldGuideStyle).toBe(style);
    }
  });

  it('emits ZERO mountain/valley fold lines over artwork in BOTH Color & B&W Clean Cut-Out PDF + SVG, with subtle 0.22 mm tab-boundary hinges only', () => {
    const castle = STARTER_SCENES.find((s) => s.worldThemeId === 'storybook-castle')!;
    const compiled = compileScene(castle, CATALOG_BY_ID);
    const flat = unfoldScene(compiled, { pageSize: 'A4', locale: 'en' });
    const expectedTabCount = flat.pieces.reduce((sum, p) => sum + p.glueTabs.length, 0);
    expect(expectedTabCount).toBeGreaterThan(0);

    const expectedHingeWidthPt = Math.round(TAB_HINGE_LINE_WIDTH_MM * MM_TO_PT * 10000) / 10000;

    for (const colorMode of ['color', 'coloring-page'] as const) {
      // Preview SVG in default 'clean' mode
      const svgPages = exportPreviewSvgPages(compiled, flat, {
        pageSize: 'A4',
        colorMode,
        locale: 'en',
      });
      expect(svgPages).toHaveLength(1);
      const svg = svgPages[0]!.svg;

      const mountainLayer = /<g id="score-mountain"[^>]*>([\s\S]*?)<\/g>/.exec(svg);
      const valleyLayer = /<g id="score-valley"[^>]*>([\s\S]*?)<\/g>/.exec(svg);
      expect(mountainLayer).not.toBeNull();
      expect(valleyLayer).not.toBeNull();
      expect(mountainLayer![1]!.trim()).toBe('');
      expect(valleyLayer![1]!.trim()).toBe('');
      expect(svg).not.toContain('stroke-dasharray="5 1.8 1.2 1.8"');
      expect(svg).not.toContain('stroke-dasharray="2.2 2.2"');

      // Subtle 0.22 mm #666666 tab-boundary hinges present for every glue tab
      const hingeMatches = svg.match(/data-kind="tab-hinge"/g) ?? [];
      expect(hingeMatches).toHaveLength(expectedTabCount);
      expect(svg).toContain('stroke="#666666" stroke-width="0.22" data-kind="tab-hinge"');

      // Cut-out essentials + Fold-Guide strip cue preserved
      expect(svg).toContain('Fold lines -&gt; See Fold-Guide Sheet');
      expect(svg).toContain('data-length-mm="50"');
      expect(svg).toContain('data-kind="glue-hatch"');

      // Printable PDF in default 'clean' mode (BOTH color and coloring-page)
      const pdfBytes = exportPrintablePdf(compiled, flat, {
        pageSize: 'A4',
        colorMode,
        locale: 'de',
      });
      const pdfText = decodeLatin1(pdfBytes);
      expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
      expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
      expect(pdfText).not.toContain('[14.1732 5.1024 3.4016 5.1024] 0 d');
      expect(pdfText).not.toContain('[6.2362 6.2362] 0 d');
      expect(pdfText).toContain(`${expectedHingeWidthPt} w`);
      expect(pdfText).toContain('Faltlinien -> siehe Faltanleitung');
      expect(pdfText).toContain('141.7323 pt');
    }
  });

  it('preserves solid un-dashed #score-mountain and #score-valley layers in 96-DPI Cricut SVG regardless of foldGuideStyle: clean', () => {
    const castle = STARTER_SCENES.find((s) => s.worldThemeId === 'storybook-castle')!;
    const compiled = compileScene(castle, CATALOG_BY_ID);
    const flat = unfoldScene(compiled, { pageSize: 'A4', locale: 'en' });

    const cricutPages = exportCricutSvgPages(compiled, flat, {
      pageSize: 'A4',
      colorMode: 'color',
      foldGuideStyle: 'clean',
      locale: 'en',
    });
    expect(cricutPages).toHaveLength(1);
    const svg = cricutPages[0]!.svg;
    expect(svg).toContain('data-dpi="96"');

    const mountainLayer = /<g id="score-mountain"[^>]*>([\s\S]*?)<\/g>/.exec(svg);
    const valleyLayer = /<g id="score-valley"[^>]*>([\s\S]*?)<\/g>/.exec(svg);
    expect(mountainLayer).not.toBeNull();
    expect(valleyLayer).not.toBeNull();
    expect(mountainLayer![0]).not.toContain('stroke-dasharray');
    expect(valleyLayer![0]).not.toContain('stroke-dasharray');
    expect(mountainLayer![1]).toContain('<path d="');
    expect(valleyLayer![1]).toContain('<path d="');
    expect(svg).not.toContain('data-kind="tab-hinge"');
  });
});

describe('Wave 11: Compact Monochrome B&W Fold-Guide Sheet (PDF & SVG)', () => {
  it('fits ALL 10 real catalog starters onto 1 pure monochrome B&W WinAnsi page on BOTH A4 and US Letter', () => {
    expect(STARTER_SCENES).toHaveLength(10);

    for (const starter of STARTER_SCENES) {
      const compiled = compileScene(starter, CATALOG_BY_ID);

      for (const pageSize of ['A4', 'LETTER'] as const) {
        const flat = unfoldScene(compiled, { pageSize, marginMm: 10, locale: 'en' });

        // SVG Fold-Guide: strictly 1 page, pure monochrome, all 4 zones
        const svgPages = exportFoldGuideSvgPages(compiled, flat, { pageSize, locale: 'en' });
        expect(svgPages, `${starter.id} (${pageSize}) Fold-Guide SVG must fit on 1 page`).toHaveLength(1);
        const svg = svgPages[0]!.svg;
        assertSvgStrictlyMonochrome(svg);
        expect(svg).toContain('data-sheet-kind="fold-guide"');
        expect(svg).toContain('DO NOT CUT - FOLD &amp; GLUE REFERENCE ONLY');
        expect(svg).toContain('data-fold-arrow="up"');
        expect(svg).toContain('data-fold-arrow="down"');
        expect(svg).toContain('data-base-hero="true"');
        expect(svg).toContain('BASE · Center valley spine (90°)');
        expect(svg).toContain('Test fold flat (0°) after each piece!');

        // PDF Fold-Guide: strictly 1 page, pure monochrome, WinAnsi EN & DE
        const pdfBytes = exportFoldGuidePdf(compiled, flat, { pageSize, locale: 'de' });
        const pdfText = decodeLatin1(pdfBytes);
        expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
        expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
        expect(pdfText).toContain('/Count 1 >>');
        expect(pdfText).toContain('NICHT AUSSCHNEIDEN - NUR FALT- & KLEBEANLEITUNG');
        expect(pdfText).toContain('Nach jedem Teil kurz flach zuklappen \\(0');

        const streams = extractPdfContentStreams(pdfText);
        expect(streams).toHaveLength(1);
        assertStreamStrictlyMonochrome(streams[0]!);
      }
    }
  });

  it('auto-paginates when a scene has > 12 pieces and embeds optional grayscale 3D preview', () => {
    const castle = STARTER_SCENES[0]!;
    const extraStandees = Array.from({ length: 10 }, (_, idx) => ({
      id: `extra-standee-${idx + 1}`,
      source: 'catalog' as const,
      recipeId: 'castle-knight-standee',
      baseKind: 'a-frame' as const,
      stagePosMm: { x: -70 + idx * 14, z: 38 },
      yawDeg: 0,
      scale: 0.9,
    }));
    const bigDoc: FoldorioDocument = {
      ...castle,
      standees: [...castle.standees, ...extraStandees],
    };
    const compiled = compileScene(bigDoc, CATALOG_BY_ID);
    const flat = unfoldScene(compiled, { pageSize: 'LETTER', locale: 'en' });
    expect(flat.pieces.length).toBeGreaterThan(12);

    const pngPreview = createMinimalPngDataUrl();
    const svgPages = exportFoldGuideSvgPages(compiled, flat, {
      pageSize: 'LETTER',
      locale: 'en',
      previewImageDataUrl: pngPreview,
    });
    expect(svgPages.length).toBeGreaterThanOrEqual(2);
    expect(svgPages[0]!.svg).toContain('filter="url(#fg-grayscale)"');
    expect(svgPages[0]!.svg).toContain('Fold-Guide 1 /');
    expect(svgPages[1]!.svg).toContain('Fold-Guide 2 /');

    const pdfBytes = exportFoldGuidePdf(compiled, flat, {
      pageSize: 'LETTER',
      locale: 'en',
      previewImageDataUrl: pngPreview,
    });
    const pdfText = decodeLatin1(pdfBytes);
    expect(pdfText).toContain(`/Count ${svgPages.length} >>`);
    expect(pdfText).toContain('/Subtype /Image');
    const streams = extractPdfContentStreams(pdfText);
    expect(streams).toHaveLength(svgPages.length);
    for (const st of streams) {
      assertStreamStrictlyMonochrome(st);
    }
  });

  it('wires ExportOptions.sheetSelection (cutouts-only, fold-guide-only, combined) & copy counts cleanly', () => {
    const castle = STARTER_SCENES[0]!;
    const compiled = compileScene(castle, CATALOG_BY_ID);
    const flat = unfoldScene(compiled, { pageSize: 'A4', locale: 'en' });

    const cutoutsOnly = decodeLatin1(
      exportPrintablePdf(compiled, flat, { sheetSelection: 'cutouts-only', locale: 'en' }),
    );
    expect(cutoutsOnly).toContain('/Count 1 >>');
    expect(cutoutsOnly).not.toContain('DO NOT CUT');

    const guideOnly = decodeLatin1(
      exportPrintablePdf(compiled, flat, {
        sheetSelection: 'fold-guide-only',
        foldGuideCopies: 2,
        locale: 'en',
      }),
    );
    expect(guideOnly).toContain('/Count 2 >>');
    expect(guideOnly).toContain('DO NOT CUT');
    expect(guideOnly).not.toContain('50mm calibration ruler');

    const combined = decodeLatin1(
      exportPrintablePdf(compiled, flat, {
        sheetSelection: 'combined',
        cutoutCopies: 2,
        foldGuideCopies: 3,
        locale: 'en',
      }),
    );
    expect(combined).toContain('/Count 5 >>');
    const streams = extractPdfContentStreams(combined);
    expect(streams).toHaveLength(5);
    expect(streams[0]).toContain('50mm calibration ruler');
    expect(streams[1]).toContain('50mm calibration ruler');
    expect(streams[2]).toContain('DO NOT CUT');
    expect(streams[3]).toContain('DO NOT CUT');
    expect(streams[4]).toContain('DO NOT CUT');
  });
});

describe('Wave 11: Contiguous Batch PDF [Summary -> Fold-Guides -> Cut-Outs] & Book PDF includeFoldGuide', () => {
  it('emits contiguous [Summary -> All B&W Fold-Guides -> All Cut-Outs] in Mode 1 with exact Summary page ranges & Fold-Guides-Only mode', () => {
    const castle = STARTER_SCENES[0]!;
    const res = exportClassroomBatchPdf(
      [{ studentName: 'Class 4B Set', document: castle, copies: 10 }],
      CATALOG_BY_ID,
      {
        batchTitle: 'Castle Workshop',
        locale: 'en',
        pageSize: 'A4',
        colorMode: 'color',
        foldGuideCopies: 5,
        includeTeacherSummarySheet: true,
      },
    );

    expect(res.hasSummarySheet).toBe(true);
    expect(res.totalFoldGuidePages).toBe(5);
    expect(res.totalStudentSheets).toBe(10);
    expect(res.totalPages).toBe(16);
    expect(res.foldGuidePageRange).toEqual([2, 6]);
    expect(res.cutoutPageRange).toEqual([7, 16]);

    const pdfText = decodeLatin1(res.pdfBytes);
    expect(pdfText).toContain('/Count 16 >>');
    expect(pdfText).toContain('Fold-Guides: pp. 2-6');
    expect(pdfText).toContain('Cut-Outs: pp. 7-16');

    // Verify exact contiguous page ordering across all 16 streams
    const streams = extractPdfContentStreams(pdfText);
    expect(streams).toHaveLength(16);
    expect(streams[0]).toContain('Castle Workshop');
    for (let i = 1; i <= 5; i++) {
      expect(streams[i]).toContain('DO NOT CUT');
      assertStreamStrictlyMonochrome(streams[i]!);
    }
    for (let i = 6; i <= 15; i++) {
      expect(streams[i]).toContain('50mm calibration ruler');
      expect(streams[i]).not.toContain('DO NOT CUT');
    }

    // Mode 1 Fold-Guides-Only download (copies: 0, foldGuideCopies: 4)
    const guidesOnly = exportClassroomBatchPdf(
      [{ studentName: 'Table Guides', document: castle, copies: 0 }],
      CATALOG_BY_ID,
      {
        locale: 'de',
        foldGuideCopies: 4,
        includeTeacherSummarySheet: true,
      },
    );
    expect(guidesOnly.totalStudentSheets).toBe(0);
    expect(guidesOnly.totalFoldGuidePages).toBe(4);
    expect(guidesOnly.foldGuidePageRange).toEqual([2, 5]);
    expect(guidesOnly.cutoutPageRange).toBeNull();
    expect(guidesOnly.totalPages).toBe(5);
    const deText = decodeLatin1(guidesOnly.pdfBytes);
    expect(deText).toContain('Faltanleitungen \\(S/W 80 g/m');
    expect(deText).toContain('S. 2-5');
  });

  it('appends compact monochrome B&W Fold-Guide sheet(s) per spread in exportBookPdf when includeFoldGuide is true', () => {
    const book = createBookFromDocument(STARTER_SCENES[0]!, STARTER_SCENES[1]!, {
      title: 'Two Worlds Book',
      titleDe: 'Zwei Welten Buch',
      author: 'Class 3A',
    });

    const withoutGuides = exportBookPdf(book, CATALOG_BY_ID, {
      pageSize: 'A4',
      locale: 'en',
      includeCoverSheet: true,
    });
    expect(withoutGuides.totalFoldGuidePages).toBe(0);
    expect(withoutGuides.totalPages).toBe(3);

    const withGuides = exportBookPdf(book, CATALOG_BY_ID, {
      pageSize: 'A4',
      locale: 'de',
      includeCoverSheet: true,
      includeFoldGuide: true,
    });
    expect(withGuides.totalFoldGuidePages).toBe(2);
    expect(withGuides.totalPages).toBe(5); // 1 Cover + 2 Spreads + 2 Fold-Guides
    const pdfText = decodeLatin1(withGuides.pdfBytes);
    expect(pdfText).toContain('/Count 5 >>');
    const streams = extractPdfContentStreams(pdfText);
    expect(streams).toHaveLength(5);
    expect(streams[3]).toContain('NICHT AUSSCHNEIDEN');
    expect(streams[4]).toContain('NICHT AUSSCHNEIDEN');
    assertStreamStrictlyMonochrome(streams[3]!);
    assertStreamStrictlyMonochrome(streams[4]!);
    expect(isStrictWinAnsi('NICHT AUSSCHNEIDEN - NUR FALT- & KLEBEANLEITUNG')).toBe(true);
  });
});
