import { describe, expect, it } from 'vitest';
import type {
  ClassroomBatchEntry,
  CustomAssetSpec,
  FoldorioDocument,
  Polygon2D,
} from '../../src/core/types.ts';
import { smoothContourToScissorsSafe } from '../../src/core/custom/index.ts';
import { createBlankStageDocument } from '../../src/core/model/index.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import { unfoldScene } from '../../src/core/unfold/index.ts';
import {
  exportClassroomBatchPdf,
  exportCricutSvgPages,
  exportPreviewSvgPages,
  exportPrintablePdf,
} from '../../src/core/export/index.ts';
import {
  decodeImageDataUrlForPdf,
  encodeBase64,
  encodeZlibStored,
} from '../../src/core/export/imageCodec.ts';
import { TEST_CATALOG } from '../core/fixtures.ts';

function crc32Bytes(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data[i]!;
    for (let b = 0; b < 8; b++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  const len = data.length;
  chunk[0] = (len >>> 24) & 0xff;
  chunk[1] = (len >>> 16) & 0xff;
  chunk[2] = (len >>> 8) & 0xff;
  chunk[3] = len & 0xff;
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  const crc = crc32Bytes(chunk.subarray(4, 8 + data.length));
  chunk[8 + data.length] = (crc >>> 24) & 0xff;
  chunk[9 + data.length] = (crc >>> 16) & 0xff;
  chunk[10 + data.length] = (crc >>> 8) & 0xff;
  chunk[11 + data.length] = crc & 0xff;
  return chunk;
}

/**
 * Generates a real valid RGBA PNG data URL in pure TypeScript (with transparency + Sub/None filters).
 */
function createTestRgbaPngDataUrl(width: number, height: number): string {
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = new Uint8Array(13);
  ihdr[0] = (width >>> 24) & 0xff;
  ihdr[1] = (width >>> 16) & 0xff;
  ihdr[2] = (width >>> 8) & 0xff;
  ihdr[3] = width & 0xff;
  ihdr[4] = (height >>> 24) & 0xff;
  ihdr[5] = (height >>> 16) & 0xff;
  ihdr[6] = (height >>> 8) & 0xff;
  ihdr[7] = height & 0xff;
  ihdr[8] = 8; // 8-bit
  ihdr[9] = 6; // RGBA

  const stride = width * 4;
  const rawScanlines = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowOff = y * (stride + 1);
    rawScanlines[rowOff] = 0; // Filter None
    for (let x = 0; x < width; x++) {
      const p = rowOff + 1 + x * 4;
      rawScanlines[p] = 200; // R
      rawScanlines[p + 1] = 80; // G
      rawScanlines[p + 2] = 60; // B
      rawScanlines[p + 3] = x === 0 ? 0 : 255; // transparent left column to test white compositing
    }
  }

  const ihdrChunk = makePngChunk('IHDR', ihdr);
  const idatChunk = makePngChunk('IDAT', encodeZlibStored(rawScanlines));
  const iendChunk = makePngChunk('IEND', new Uint8Array(0));

  const out = new Uint8Array(sig.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let pos = 0;
  out.set(sig, pos);
  pos += sig.length;
  out.set(ihdrChunk, pos);
  pos += ihdrChunk.length;
  out.set(idatChunk, pos);
  pos += idatChunk.length;
  out.set(iendChunk, pos);

  return `data:image/png;base64,${encodeBase64(out)}`;
}

/**
 * Generates a minimal valid JPEG header + SOF0 marker with exact dimensions for `/DCTDecode` tests.
 */
function createTestJpegDataUrl(width: number, height: number): string {
  const bytes = new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe0, 0x00, 0x10, // APP0 length 16
    0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
    0xff, 0xc0, 0x00, 0x11, // SOF0 length 17
    0x08, // 8-bit precision
    (height >>> 8) & 0xff, height & 0xff,
    (width >>> 8) & 0xff, width & 0xff,
    0x03, // 3 components (RGB)
    0x01, 0x11, 0x00,
    0x02, 0x11, 0x01,
    0x03, 0x11, 0x01,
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

function makeCustomSceneDoc(title: string, titleDe?: string): FoldorioDocument {
  const pngColor = createTestRgbaPngDataUrl(8, 6);
  const pngBw = createTestRgbaPngDataUrl(8, 6);
  const jpegColor = createTestJpegDataUrl(16, 12);

  const standeeOutline: Polygon2D = [
    { x: 0, y: 0 },
    { x: 26, y: 0 },
    { x: 24, y: 34 },
    { x: 2, y: 34 },
  ];
  const standeeSmooth = smoothContourToScissorsSafe(standeeOutline, {
    targetPrimitive: 'standee',
    widthMm: 26,
    heightMm: 34,
  });

  const stageSmooth = smoothContourToScissorsSafe(
    [
      { x: 0, y: 0 },
      { x: 34, y: 0 },
      { x: 30, y: 30 },
      { x: 4, y: 30 },
    ],
    {
      targetPrimitive: 'parallel-stage',
      widthMm: 34,
      heightMm: 30,
    },
  );

  const customStandee: CustomAssetSpec = {
    id: 'asset-hero-fox',
    name: 'Forest Fox',
    nameDe: 'Waldfuchs',
    kind: 'drawing',
    targetPrimitive: 'standee',
    outlineMm: standeeSmooth.outlineMm,
    widthMm: standeeSmooth.widthMm,
    heightMm: standeeSmooth.heightMm,
    topBridgeWidthMm: standeeSmooth.topBridgeWidthMm,
    colorImageDataUrl: pngColor,
    bwOutlineDataUrl: pngBw,
    vectorStrokes: [
      {
        points: [
          { x: 6, y: 8 },
          { x: 13, y: 24 },
          { x: 20, y: 8 },
        ],
        color: '#D46A3C',
        widthMm: 1.0,
      },
    ],
  };

  const customStage: CustomAssetSpec = {
    id: 'asset-photo-barn',
    name: 'Red Barn',
    nameDe: 'Rote Scheune',
    kind: 'image',
    targetPrimitive: 'parallel-stage',
    outlineMm: stageSmooth.outlineMm,
    widthMm: stageSmooth.widthMm,
    heightMm: stageSmooth.heightMm,
    depthMm: 14,
    colorImageDataUrl: jpegColor,
    bwOutlineDataUrl: pngBw,
  };

  const base = createBlankStageDocument({ title, titleDe });
  return {
    ...base,
    customAssets: [customStandee, customStage],
    objects: [
      {
        id: 'obj-barn',
        source: 'custom',
        recipeId: customStage.id,
        zone: 'mid-stage',
        xMm: -35,
        depthSlot: 'mid',
        scale: 1,
        flipX: false,
      },
    ],
    standees: [
      {
        id: 'st-fox',
        source: 'custom',
        recipeId: customStandee.id,
        baseKind: 'a-frame',
        stagePosMm: { x: 25, z: 40 },
        yawDeg: 0,
        scale: 1,
      },
    ],
  };
}

describe('Pure-TS PNG & JPEG Codec and PDF/SVG Custom Artwork Embedding', () => {
  it('decodes RGBA PNG into /FlateDecode /DeviceRGB and JPEG into /DCTDecode /DeviceRGB', () => {
    const pngUrl = createTestRgbaPngDataUrl(8, 6);
    const decodedPng = decodeImageDataUrlForPdf(pngUrl);
    expect(decodedPng).not.toBeNull();
    expect(decodedPng!.width).toBe(8);
    expect(decodedPng!.height).toBe(6);
    expect(decodedPng!.colorSpace).toBe('/DeviceRGB');
    expect(decodedPng!.filter).toBe('/FlateDecode');
    expect(decodedPng!.data.length).toBeGreaterThan(8 * 6 * 3);

    const jpgUrl = createTestJpegDataUrl(16, 12);
    const decodedJpg = decodeImageDataUrlForPdf(jpgUrl);
    expect(decodedJpg).not.toBeNull();
    expect(decodedJpg!.width).toBe(16);
    expect(decodedJpg!.height).toBe(12);
    expect(decodedJpg!.colorSpace).toBe('/DeviceRGB');
    expect(decodedJpg!.filter).toBe('/DCTDecode');
  });

  it('unfolds custom artworks and embeds PNG, JPEG, and vector strokes in PDF 1.4, Preview SVG, and 96-DPI Cricut SVG', () => {
    const doc = makeCustomSceneDoc('Forest Adventure', 'Waldabenteuer');
    const compiled = compileScene(doc, TEST_CATALOG);
    const net = unfoldScene(compiled);

    const standeePiece = net.pieces.find((p) => p.kind === 'standee');
    expect(standeePiece?.customArtworks).toHaveLength(2);
    expect(standeePiece!.customArtworks!.some((a) => a.flipY === true)).toBe(true);
    expect(standeePiece!.customArtworks!.some((a) => a.flipY === false)).toBe(true);

    const popupPiece = net.pieces.find((p) => p.kind === 'popup');
    expect(popupPiece?.customArtworks).toHaveLength(1);
    expect(popupPiece!.customArtworks![0]!.clipPolygonMm.length).toBeGreaterThanOrEqual(4);

    // Color PDF: embeds both PNG (/FlateDecode) and JPEG (/DCTDecode) Image XObjects + vector strokes + clip paths
    const colorPdf = exportPrintablePdf(compiled, net, { colorMode: 'color' });
    const colorText = pdfToLatin1(colorPdf);
    expect(colorText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(colorText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(colorText).toContain('/Subtype /Image');
    expect(colorText).toContain('/Filter /FlateDecode');
    expect(colorText).toContain('/Filter /DCTDecode');
    expect(colorText).toContain('/XObject <<');
    expect(colorText).toContain('/Im1 Do');
    expect(colorText).toContain('W n');

    // Coloring-Page B&W PDF: embeds bwOutlineDataUrl PNG (/FlateDecode) & #222222 strokes, no color JPEG
    const bwPdf = exportPrintablePdf(compiled, net, { colorMode: 'coloring-page' });
    const bwText = pdfToLatin1(bwPdf);
    expect(bwText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(bwText).toContain('/Subtype /Image');
    expect(bwText).toContain('/Filter /FlateDecode');
    expect(bwText).not.toContain('/Filter /DCTDecode');

    // Preview SVG & 96-DPI Cricut SVG
    const previewPages = exportPreviewSvgPages(compiled, net, { colorMode: 'color' });
    expect(previewPages[0]!.svg).toContain('<clipPath id="custom-clip-');
    expect(previewPages[0]!.svg).toContain('<image ');
    expect(previewPages[0]!.svg).toContain('href="data:image/png;base64,');
    expect(previewPages[0]!.svg).toContain('href="data:image/jpeg;base64,');
    expect(previewPages[0]!.svg).toContain('data-custom-asset="asset-hero-fox"');

    const cricutPages = exportCricutSvgPages(compiled, net, { colorMode: 'coloring-page' });
    const cricutSvg = cricutPages[0]!.svg;
    expect(cricutSvg).toContain('data-dpi="96"');
    expect(cricutSvg).toContain('<g id="artwork">');
    expect(cricutSvg).toContain('<g id="cut"');
    const mountainMatch = /<g id="score-mountain"[^>]*>/.exec(cricutSvg);
    const valleyMatch = /<g id="score-valley"[^>]*>/.exec(cricutSvg);
    expect(mountainMatch).not.toBeNull();
    expect(valleyMatch).not.toBeNull();
    expect(mountainMatch![0]).not.toContain('stroke-dasharray');
    expect(valleyMatch![0]).not.toContain('stroke-dasharray');
  });
});

describe('Classroom Pack Multi-Page Batch PDF Exporter (Wave 2)', () => {
  it('bundles multiple students with copies + EN Teacher Prep Summary Sheet and stamps names alongside 50 mm ruler', () => {
    const doc1 = makeCustomSceneDoc('Castle Quest');
    const doc2 = createBlankStageDocument({ title: 'Dragon Valley' });
    const doc3 = createBlankStageDocument({ title: 'Ocean Island', paperStockId: 'cardstock-250' });

    const entries: ClassroomBatchEntry[] = [
      { studentName: 'Maya Lin', document: doc1, copies: 2 },
      { studentName: 'Liam Novak', document: doc2, copies: 1 },
      { studentName: 'Sofia Meier', document: doc3, copies: 1 },
    ];

    const res = exportClassroomBatchPdf(entries, TEST_CATALOG, {
      batchTitle: 'Grade 4 Storybook Dioramas',
      className: 'Class 4B',
      teacherName: 'Ms. Rivera',
      locale: 'en',
      pageSize: 'A4',
      colorMode: 'color',
      includeTeacherSummarySheet: true,
    });

    expect(res.hasSummarySheet).toBe(true);
    expect(res.entriesCount).toBe(3);
    expect(res.rows).toHaveLength(3);
    expect(res.totalStudentSheets).toBe(4); // 2 + 1 + 1
    // R16: doc1 has non-base pieces (1 Fold-Guide); doc2 & doc3 are blank stages (0 Fold-Guides)
    expect(res.totalFoldGuidePages).toBe(1);
    expect(res.foldGuidePageRange).toEqual([2, 2]);
    expect(res.cutoutPageRange).toEqual([3, 6]);
    expect(res.totalPages).toBe(6); // 1 summary + 1 fold-guide + 4 student sheets
    expect(res.allScissorsSafe).toBe(true);

    const text = pdfToLatin1(res.pdfBytes);
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/Count 6 >>');
    expect(text).toContain('Fold-Guides: pp. 2');
    expect(text).toContain('Cut-Outs: pp. 3-6');
    expect(text).toContain('Grade 4 Storybook Dioramas');
    expect(text).toContain('Class 4B');
    expect(text).toContain('Ms. Rivera');
    expect(text).toContain('Maya Lin');
    expect(text).toContain('Liam Novak');
    expect(text).toContain('Sofia Meier');
    expect(text).toContain('50mm calibration ruler (141.7323 pt)');

    // Opting out of Mode 2 per-entry Fold-Guides returns exact 1 summary + 4 student sheets = 5 pages
    const noGuidesRes = exportClassroomBatchPdf(entries, TEST_CATALOG, {
      locale: 'en',
      includeTeacherSummarySheet: true,
      includeFoldGuidePerEntry: false,
    });
    expect(noGuidesRes.totalFoldGuidePages).toBe(0);
    expect(noGuidesRes.foldGuidePageRange).toBeNull();
    expect(noGuidesRes.cutoutPageRange).toEqual([2, 5]);
    expect(noGuidesRes.totalPages).toBe(5);

    // Image XObjects should be deduplicated across Maya's 2 copies
    const imageObjCount = (text.match(/\/Subtype \/Image/g) ?? []).length;
    expect(imageObjCount).toBe(2); // 1 PNG + 1 JPEG shared across both copies
  });

  it('supports German DE Teacher Summary Sheet, B&W coloring mode, US Letter, copy clamping, and summary toggle', () => {
    const docDe = createBlankStageDocument({
      title: 'Forest Camp',
      titleDe: 'Waldlager Übung',
      paperStockId: 'cardstock-250',
      locale: 'de',
    });

    const deRes = exportClassroomBatchPdf(
      [{ studentName: 'Lukas Müller', document: docDe, copies: 3 }],
      TEST_CATALOG,
      {
        className: '3a',
        teacherName: 'Frau Köhler',
        locale: 'de',
        pageSize: 'LETTER',
        colorMode: 'coloring-page',
        includeTeacherSummarySheet: true,
      },
    );

    expect(deRes.hasSummarySheet).toBe(true);
    expect(deRes.totalStudentSheets).toBe(3);
    expect(deRes.totalPages).toBe(4);
    const deText = pdfToLatin1(deRes.pdfBytes);
    expect(deText).toContain('/Count 4 >>');
    expect(deText).toContain('Klassenpaket');
    expect(deText).toContain('Ausmal-Druck');
    expect(deText).toContain('Scherensicher');
    expect(deText).toContain('Frau K'); // WinAnsi-encoded Frau Köhler
    expect(deText).toContain('Lukas M'); // WinAnsi-encoded Lukas Müller

    // Without summary sheet + copies clamping (0 -> 1, 99 -> 30)
    const noSummaryRes = exportClassroomBatchPdf(
      [{ studentName: 'Test Kid', document: docDe, copies: 0 }],
      TEST_CATALOG,
      { includeTeacherSummarySheet: false },
    );
    expect(noSummaryRes.hasSummarySheet).toBe(false);
    expect(noSummaryRes.rows[0]!.copies).toBe(1);
    expect(noSummaryRes.totalPages).toBe(noSummaryRes.totalStudentSheets);

    const clampedHigh = exportClassroomBatchPdf(
      [{ studentName: 'Class Set', document: docDe, copies: 99 }],
      TEST_CATALOG,
      { includeTeacherSummarySheet: false },
    );
    expect(clampedHigh.rows[0]!.copies).toBe(30);
    expect(clampedHigh.totalPages).toBe(30);

    expect(() => exportClassroomBatchPdf([], TEST_CATALOG)).toThrow();
  });
});
