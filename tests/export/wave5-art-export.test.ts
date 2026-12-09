import { describe, expect, it } from 'vitest';
import type {
  CompiledScene,
  FoldorioDocument,
  PageSheetLayout,
  ParallelStageMechanism,
  ResolvedStandee,
  VFoldMechanism,
} from '../../src/core/types.ts';
import { FOLDORIO_SCHEMA_VERSION, PAPER_STOCK_PRESETS } from '../../src/core/types.ts';
import {
  INTER_PIECE_GAP_MM,
  getPlacementSheetBounds,
  unfoldScene,
} from '../../src/core/unfold/index.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import { computePrintBudget, verifyScene } from '../../src/core/verify/index.ts';
import { createBookFromDocument } from '../../src/core/book/index.ts';
import {
  exportBookPdf,
  exportClassroomBatchPdf,
  exportCricutSvgPages,
  exportPreviewSvgPages,
  exportPrintablePdf,
} from '../../src/core/export/index.ts';
import { MM_TO_PT } from '../../src/core/export/shared.ts';
import { CATALOG_BY_ID, STARTER_SCENES } from '../../src/catalog/index.ts';

function decodeLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]!);
  }
  return out;
}

function assertSheetLayoutValid(
  sheets: readonly PageSheetLayout[],
  gapMm = INTER_PIECE_GAP_MM,
): void {
  const eps = 1e-4;
  for (const sheet of sheets) {
    const usableMaxX = sheet.pageWidthMm - sheet.marginMm;
    const usableMaxY = sheet.pageHeightMm - sheet.marginMm - sheet.bottomReserveMm;

    for (let i = 0; i < sheet.placements.length; i++) {
      const a = getPlacementSheetBounds(sheet.placements[i]!);
      expect(a.minX).toBeGreaterThanOrEqual(sheet.marginMm - eps);
      expect(a.minY).toBeGreaterThanOrEqual(sheet.marginMm - eps);
      expect(a.maxX).toBeLessThanOrEqual(usableMaxX + eps);
      expect(a.maxY).toBeLessThanOrEqual(usableMaxY + eps);

      for (let j = i + 1; j < sheet.placements.length; j++) {
        const b = getPlacementSheetBounds(sheet.placements[j]!);
        const separatedX = a.maxX + gapMm <= b.minX + eps || b.maxX + gapMm <= a.minX + eps;
        const separatedY = a.maxY + gapMm <= b.minY + eps || b.maxY + gapMm <= a.minY + eps;
        expect(separatedX || separatedY).toBe(true);
      }
    }
  }
}

function makeWave5GouacheTestScene(): CompiledScene {
  const paperStock = PAPER_STOCK_PRESETS[0]!;

  const keep: VFoldMechanism = {
    id: 'obj-keep',
    kind: 'v-fold',
    recipeId: 'castle-keep-vfold',
    name: 'Gouache Castle Keep',
    nameDe: 'Märchenburg Übungsturm',
    color: '#D8C8B0',
    secondaryColor: '#C9B79C',
    apexXMm: 0,
    direction: 1,
    frontAngleDeg: 45,
    backAngleDeg: 45,
    frontWingAngleDeg: 56,
    backWingAngleDeg: 56,
    ridgeLengthMm: 42,
    frontWingLengthMm: 27,
    backWingLengthMm: 27,
    foldDirection: 'inward',
    decals: [
      {
        id: 'window-glow',
        panel: 'v-front-wing',
        points: [
          { x: 6, y: 12 },
          { x: 18, y: 12 },
          { x: 18, y: 24 },
          { x: 6, y: 24 },
        ],
        fill: '#F7D98B',
        strokeTier: 'none',
        opacity: 0.35,
      },
    ],
  };

  const tower: ParallelStageMechanism = {
    id: 'obj-tower',
    kind: 'parallel-stage',
    recipeId: 'castle-watchtower',
    name: 'Watchtower',
    nameDe: 'Östlicher Wachturm',
    color: '#D4B896',
    secondaryColor: '#C2A382',
    tabPlacement: 'inward',
    xCenterMm: -42,
    widthMm: 34,
    frontOffsetMm: 14,
    backOffsetMm: 32,
    riserLengthMm: 32,
    deckLengthMm: 14,
    decals: [
      {
        id: 'harmonized-door',
        panel: 'stage-riser',
        points: [
          { x: 10, y: 0 },
          { x: 24, y: 0 },
          { x: 24, y: 14 },
          { x: 10, y: 14 },
        ],
        fill: '#C49A6C',
        stroke: '#6B4E3D',
        colorStroke: '#6B4E3D',
        strokeWidthMm: 0.38,
        colorStrokeWidthMm: 0.34,
        strokeTier: 'major',
      },
      {
        id: 'roof-eave-shadow',
        panel: 'stage-riser',
        points: [
          { x: 2, y: 26 },
          { x: 32, y: 26 },
          { x: 32, y: 31 },
          { x: 2, y: 31 },
        ],
        fill: '#7E6552',
        strokeTier: 'none',
        opacity: 0.28,
      },
      {
        id: 'soft-stone-line',
        panel: 'stage-riser',
        points: [
          { x: 4, y: 18 },
          { x: 30, y: 18 },
        ],
        fill: 'none',
        stroke: '#7A6352',
        colorStroke: '#7A6352',
        strokeWidthMm: 0.3,
        colorStrokeWidthMm: 0.22,
        strokeTier: 'detail',
        opacity: 0.55,
        isPolyline: true,
      },
    ],
  };

  const knight: ResolvedStandee = {
    id: 'standee-knight',
    recipeId: 'castle-knight-standee',
    name: 'Brave Knight',
    nameDe: 'Großer Ritter',
    baseKind: 'a-frame',
    stagePosMm: { x: 34, z: 36 },
    yawDeg: 0,
    widthMm: 26,
    heightMm: 32,
    floorFlapMm: 14,
    topBridgeWidthMm: 14,
    glueTabMm: 10,
    silhouetteOutline: [
      { x: 0, y: 0 },
      { x: 26, y: 0 },
      { x: 20, y: 32 },
      { x: 6, y: 32 },
    ],
    color: '#A6BED6',
    frontDecals: [
      {
        id: 'rosy-cheek',
        panel: 'standee-front',
        points: [
          { x: 10, y: 20 },
          { x: 13, y: 20 },
          { x: 13, y: 23 },
          { x: 10, y: 23 },
        ],
        fill: '#E59686',
        strokeTier: 'none',
        opacity: 0.45,
      },
    ],
    backDecals: [],
  };

  const doc: FoldorioDocument = {
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
    id: 'wave5-gouache-test',
    title: 'Storybook Gouache Castle',
    titleDe: 'ÄÖÜäöüß Märchenburg',
    worldThemeId: 'storybook-castle',
    defaultAngleDeg: 90,
    stage: {
      preset: 'classroom-1sheet',
      widthMm: 180,
      heightMm: 126,
      paperStockId: 'school-160',
      edgeMarginMm: 3.0,
      floorColor: '#DCE8C5',
      backdropColor: '#CFE4F5',
      outerCoverColor: '#FFFDF7',
    },
    objects: [],
    standees: [],
    decals: [],
    caption: {
      title: 'Storybook Gouache Castle',
      titleDe: 'ÄÖÜäöüß Straße',
      author: 'By Mia · Class 3b',
      authorDe: 'von Mia · Klasse 3b',
      placement: 'front-apron',
      style: 'ribbon',
      color: '#25292E',
    },
    print: {
      pageSize: 'A4',
      colorMode: 'color',
      marginMm: 10,
      includeCalibrationRuler: true,
      includeGlueOrderStrip: true,
      foldGuideStyle: 'on-piece',
      cricutSvgEnabled: true,
      locale: 'de',
    },
  };

  return {
    document: doc,
    paperStock,
    mechanisms: [keep, tower],
    standees: [knight],
    decals: [],
    stageDecals: [
      {
        id: 'aurora-wash',
        panel: 'base-back',
        points: [
          { x: 15, y: 24 },
          { x: 165, y: 24 },
          { x: 165, y: 48 },
          { x: 15, y: 48 },
        ],
        fill: '#9AD4C8',
        strokeTier: 'none',
        opacity: 0.4,
      },
    ],
    caption: {
      title: 'Storybook Gouache Castle',
      titleDe: 'ÄÖÜäöüß Straße',
      author: 'By Mia · Class 3b',
      authorDe: 'von Mia · Klasse 3b',
      placement: 'front-apron',
      style: 'ribbon',
      color: '#25292E',
      rectLocalMm: { minX: 30, maxX: 150, minY: 45, maxY: 61 },
    },
  };
}

function hasByteSequence(bytes: Uint8Array, seq: readonly number[]): boolean {
  for (let i = 0; i + seq.length <= bytes.length; i++) {
    let match = true;
    for (let j = 0; j < seq.length; j++) {
      if (bytes[i + j] !== seq[j]) {
        match = false;
        break;
      }
    }
    if (match) return true;
  }
  return false;
}

describe('Wave 5 Storybook Gouache Art Export (PDF ExtGState, SVG Opacity, Harmonized Strokes & B&W Parity)', () => {
  it('emits valid PDF /ExtGState alpha resources (/ExtGState, /ca, /CA, /GS) in Color mode without breaking PDF 1.4 or WinAnsi', () => {
    const scene = makeWave5GouacheTestScene();
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'de' });

    const colorPdfBytes = exportPrintablePdf(scene, flat, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'de',
    });
    const colorText = decodeLatin1(colorPdfBytes);

    // Core PDF 1.4 structure & calibration ruler remain intact
    expect(colorText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(colorText).toContain('/Encoding /WinAnsiEncoding');
    expect(colorText).toContain('xref\n');
    expect(colorText).toContain('startxref\n');
    expect(colorText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(colorText).toContain('141.7323');

    // German WinAnsi umlauts ÄÖÜäöüß remain cleanly encoded
    expect(hasByteSequence(colorPdfBytes, [0xc4, 0xd6, 0xdc, 0xe4, 0xf6, 0xfc, 0xdf])).toBe(true);

    // Wave 5 /ExtGState alpha resources emitted in Color mode for translucent decals
    expect(colorText).toContain('/ExtGState');
    expect(colorText).toMatch(/\/GS\d+\s+\d+\s+0\s+R|\/GS\d+\s*<</);
    expect(colorText).toContain('/ca ');
    expect(colorText).toContain('/CA ');
    expect(colorText).toMatch(/\/GS\d+\s+gs\b/);

    // B&W Coloring-Page PDF remains valid and omits translucent alpha washes
    const bwPdfBytes = exportPrintablePdf(scene, flat, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'de',
    });
    const bwText = decodeLatin1(bwPdfBytes);
    expect(bwText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(bwText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(bwText).not.toMatch(/\/GS\d+\s+gs\b/);
    // Pure #222222 outlines (34/255 = 0.1333) at exact 0.38 mm (1.0772 pt) & 0.30 mm (0.8504 pt)
    expect(bwText).toContain('0.1333 0.1333 0.1333 RG');
    const majorPt = Math.round(0.38 * MM_TO_PT * 10000) / 10000;
    const detailPt = Math.round(0.3 * MM_TO_PT * 10000) / 10000;
    expect(bwText).toContain(`${majorPt} w`);
    expect(bwText).toContain(`${detailPt} w`);
  });

  it('emits SVG fill-opacity / stroke-opacity in Color mode and omits them in B&W Coloring-Page mode', () => {
    const scene = makeWave5GouacheTestScene();
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'en' });

    const colorPreview = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
    });
    expect(colorPreview).toHaveLength(1);
    const colorSvg = colorPreview[0]!.svg;

    expect(colorSvg).toContain('fill-opacity="0.35"');
    expect(colorSvg).toContain('fill-opacity="0.28"');
    expect(colorSvg).toContain('fill-opacity="0.4"');
    expect(colorSvg).toContain('stroke-opacity="0.55"');

    const cricutPages = exportCricutSvgPages(scene, flat, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
    });
    expect(cricutPages).toHaveLength(1);
    expect(cricutPages[0]!.svg).toContain('fill-opacity="0.35"');
    expect(cricutPages[0]!.svg).toContain('stroke-opacity="0.55"');

    // B&W Coloring-Page SVG omits fill-opacity and stroke-opacity completely
    const bwPreview = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'en',
    });
    expect(bwPreview).toHaveLength(1);
    const bwSvg = bwPreview[0]!.svg;
    expect(bwSvg).not.toContain('fill-opacity=');
    expect(bwSvg).not.toContain('stroke-opacity=');
  });

  it('renders harmonized warm color strokes in Color mode while keeping B&W Coloring-Page 100% pure #222222 + #FFFFFF (0.38 / 0.30 mm)', () => {
    const scene = makeWave5GouacheTestScene();
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'en' });

    const colorSvg = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
    })[0]!.svg;
    const bwSvg = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'en',
    })[0]!.svg;

    // Color mode carries the harmonized warm strokes & refined 0.34 / 0.22 mm widths
    expect(colorSvg).toContain('stroke="#6B4E3D"');
    expect(colorSvg).toContain('stroke="#7A6352"');
    expect(colorSvg).toContain('stroke-width="0.34"');
    expect(colorSvg).toContain('stroke-width="0.22"');

    // B&W Coloring-Page mode NEVER leaks harmonized color strokes — strictly #222222 at 0.38 / 0.30 mm & #FFFFFF fills
    expect(bwSvg).not.toContain('stroke="#6B4E3D"');
    expect(bwSvg).not.toContain('stroke="#7A6352"');
    expect(bwSvg).toContain('stroke="#222222"');
    expect(bwSvg).toContain('fill="#FFFFFF"');
    expect(bwSvg).toContain('stroke-width="0.38"');
    expect(bwSvg).toContain('stroke-width="0.3"');
  });

  it('verifies real compiled catalog starters emit harmonized strokes (not uniform #25292E) and translucent alpha washes in Color mode, with pure B&W parity', () => {
    const castleDoc = STARTER_SCENES.find((s) => s.worldThemeId === 'storybook-castle')!;
    const arcticDoc = STARTER_SCENES.find((s) => s.worldThemeId === 'arctic-cove')!;
    expect(castleDoc).toBeDefined();
    expect(arcticDoc).toBeDefined();

    for (const starter of [castleDoc, arcticDoc]) {
      const compiled = compileScene(starter, CATALOG_BY_ID);
      const flat = unfoldScene(compiled, { pageSize: 'A4', marginMm: 10, locale: 'en' });

      // Check unfolded decal polygons use harmonized strokes (not uniform #25292E)
      const strokedDecals = flat.pieces
        .flatMap((p) => p.fillPolygons)
        .filter((fp) => fp.layer === 'decal' && fp.strokeTier !== 'none');
      expect(strokedDecals.length).toBeGreaterThan(0);

      const nonCharcoalColorStrokes = strokedDecals.filter((fp) => {
        const effective = (fp.colorStroke ?? fp.stroke ?? '').toUpperCase();
        return effective.length > 0 && effective !== '#25292E';
      });
      expect(
        nonCharcoalColorStrokes.length,
        `${starter.id} should emit harmonized warm color strokes instead of uniform #25292E`,
      ).toBeGreaterThan(0);

      // Check translucent decals propagate through unfold into both PDF /ExtGState and Color SVG
      const translucentDecals = flat.pieces
        .flatMap((p) => p.fillPolygons)
        .filter((fp) => fp.layer === 'decal' && fp.opacity !== undefined && fp.opacity < 0.999);
      expect(
        translucentDecals.length,
        `${starter.id} should contain translucent gouache glow/shadow/wash decals`,
      ).toBeGreaterThan(0);

      const colorPdf = decodeLatin1(
        exportPrintablePdf(compiled, flat, { pageSize: 'A4', colorMode: 'color', locale: 'en' }),
      );
      expect(colorPdf.startsWith('%PDF-1.4\n')).toBe(true);
      expect(colorPdf.trimEnd().endsWith('%%EOF')).toBe(true);
      expect(colorPdf).toContain('/ExtGState');
      expect(colorPdf).toContain('/ca ');
      expect(colorPdf).toContain('/CA ');
      expect(colorPdf).toMatch(/\/GS\d+\s+gs\b/);

      const colorSvg = exportPreviewSvgPages(compiled, flat, {
        pageSize: 'A4',
        colorMode: 'color',
        locale: 'en',
      })[0]!.svg;
      expect(colorSvg).toMatch(/(?:fill|stroke)-opacity="0\.\d+"/);

      const bwSvg = exportPreviewSvgPages(compiled, flat, {
        pageSize: 'A4',
        colorMode: 'coloring-page',
        locale: 'en',
      })[0]!.svg;
      expect(bwSvg).not.toContain('fill-opacity=');
      expect(bwSvg).not.toContain('stroke-opacity=');
      expect(bwSvg).toContain('stroke="#222222"');
      expect(bwSvg).toContain('fill="#FFFFFF"');
    }

    // Verify multi-page Book PDF & Classroom Batch PDF preserve valid /ExtGState resources
    const book = createBookFromDocument(castleDoc, arcticDoc, {
      title: 'Gouache Story Book',
      author: 'Class 3b',
      coverColor: '#d9c6a5',
    });
    const bookResult = exportBookPdf(book, CATALOG_BY_ID, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
      includeCoverSheet: true,
    });
    const bookPdfText = decodeLatin1(bookResult.pdfBytes);
    expect(bookPdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(bookPdfText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(bookPdfText).toContain('/ExtGState');

    const batchResult = exportClassroomBatchPdf(
      [{ studentName: 'Mia', document: arcticDoc, copies: 1 }],
      CATALOG_BY_ID,
      { pageSize: 'A4', colorMode: 'color', locale: 'en', includeTeacherSummarySheet: true },
    );
    const batchPdfText = decodeLatin1(batchResult.pdfBytes);
    expect(batchPdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(batchPdfText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(batchPdfText).toContain('/ExtGState');
  });

  it('packs ALL 8 updated Wave 5 starters (with backdrop stamps & wider standees) strictly onto 1 sheet on BOTH A4 and US Letter, valid & scissors-safe', () => {
    expect(STARTER_SCENES).toHaveLength(8);

    for (const starter of STARTER_SCENES) {
      // Every Wave 5 starter includes at least one zero-cut backdrop stamp framing the hero
      const compiled160 = compileScene(starter, CATALOG_BY_ID);
      const backdropStamps = compiled160.decals.filter((d) => d.target === 'stage-backdrop');
      expect(
        backdropStamps.length,
        `${starter.id} must include at least 1 zero-cut stage-backdrop stamp`,
      ).toBeGreaterThanOrEqual(1);

      // Standees are spread wide (|x| >= 30 mm) for a clear sightline to the center V-fold hero
      expect(compiled160.standees.length).toBeGreaterThanOrEqual(2);
      for (const standee of compiled160.standees) {
        expect(
          Math.abs(standee.stagePosMm.x),
          `${starter.id} standee ${standee.id} should stand wide of center hero (|x| >= 30 mm)`,
        ).toBeGreaterThanOrEqual(30);
      }

      // Valid on BOTH 160 gsm and 250 gsm
      for (const stockId of ['school-160', 'cardstock-250'] as const) {
        const docWithStock: FoldorioDocument = {
          ...starter,
          stage: { ...starter.stage, paperStockId: stockId },
        };
        const compiled = compileScene(docWithStock, CATALOG_BY_ID);
        const report = verifyScene(compiled);
        const errors = report.diagnostics.filter((d) => d.severity === 'error');
        expect(
          report.valid,
          `${starter.id} (${stockId}) verifyScene errors: ${errors.map((e) => `${e.code}:${e.objectId}`).join(', ')}`,
        ).toBe(true);

        if (stockId === 'school-160') {
          for (const pageSize of ['A4', 'LETTER'] as const) {
            const flat = unfoldScene(compiled, { pageSize, marginMm: 10, locale: 'en' });
            expect(flat.sheets, `${starter.id} (${pageSize}) must pack onto strictly 1 sheet`).toHaveLength(
              1,
            );
            assertSheetLayoutValid(flat.sheets);

            const budget = computePrintBudget(compiled, flat, report);
            expect(budget.sheets, `${starter.id} (${pageSize}) budget.sheets`).toBe(1);
            expect(budget.scissorsSafe, `${starter.id} (${pageSize}) scissorsSafe`).toBe('scissors-safe');
          }
        }
      }
    }
  });
});
