import { describe, expect, it } from 'vitest';
import type {
  ArtPrimitive,
  CatalogMap,
  CatalogRecipe,
  ColorRole,
  FoldorioDocument,
} from '../../src/core/types.ts';
import {
  applyColorShade,
  BW_STROKE_WIDTH_DETAIL_MM,
  BW_STROKE_WIDTH_MAJOR_MM,
  COLOR_STROKE_WIDTH_DETAIL_MM,
  COLOR_STROKE_WIDTH_MAJOR_MM,
  computeAABB2D,
  computeHarmonizedStrokeColor,
  expandArtPrimitiveToDecal,
  hexToCieLStar,
  normalizeArtOpacity,
  parseHexRgb255,
  polygonArea2D,
  PRINT_SAFE_MIN_L_ACCENT,
  PRINT_SAFE_MIN_L_FILL,
  smoothPolygonChaikin,
  smoothPolylineChaikin,
  WARM_CREAM_HEX,
  WARM_ESPRESSO_HEX,
} from '../../src/core/geometry/index.ts';
import { solveStagePose } from '../../src/core/kinematics/index.ts';
import { createBlankStageDocument } from '../../src/core/model/index.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import { unfoldScene } from '../../src/core/unfold/index.ts';
import {
  exportPreviewSvgPages,
  exportPrintablePdf,
} from '../../src/core/export/index.ts';
import { resolveArtStroke } from '../../src/core/export/shared.ts';

const GOUACHE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#E5D8C5',
  secondary: '#BFA78C',
  roof: '#D98F76',
  foliage: '#95BA94',
  accent: '#E6C26E',
  trim: '#F5EFE4',
};

function decodeLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]!);
  }
  return out;
}

describe('core/geometry storybook gouache art engine', () => {
  it('computes accurate CIE L* lightness and shifts shade deterministically toward espresso / cream with print-safe floors', () => {
    expect(hexToCieLStar('#000000')).toBeCloseTo(0, 4);
    expect(hexToCieLStar('#FFFFFF')).toBeCloseTo(100, 4);
    expect(hexToCieLStar(WARM_ESPRESSO_HEX)).toBeGreaterThan(19);
    expect(hexToCieLStar(WARM_ESPRESSO_HEX)).toBeLessThan(23);
    expect(hexToCieLStar(WARM_CREAM_HEX)).toBeGreaterThan(98);

    const base = GOUACHE_PALETTE.primary;
    const baseL = hexToCieLStar(base);

    // Negative shade moves toward warm espresso (#3D3028) and lowers L*
    const shadedNeg = applyColorShade(base, -0.25, PRINT_SAFE_MIN_L_ACCENT);
    expect(hexToCieLStar(shadedNeg)).toBeLessThan(baseL);
    expect(hexToCieLStar(shadedNeg)).toBeGreaterThanOrEqual(PRINT_SAFE_MIN_L_ACCENT);

    // Positive shade moves toward warm cream (#FFFDF7) and raises L*
    const shadedPos = applyColorShade(base, 0.25, PRINT_SAFE_MIN_L_ACCENT);
    expect(hexToCieLStar(shadedPos)).toBeGreaterThan(baseL);

    // Clamping outside [-0.35, +0.35] matches boundary exactly
    expect(applyColorShade(base, -0.95, PRINT_SAFE_MIN_L_ACCENT)).toBe(
      applyColorShade(base, -0.35, PRINT_SAFE_MIN_L_ACCENT),
    );
    expect(applyColorShade(base, 1.5, PRINT_SAFE_MIN_L_ACCENT)).toBe(
      applyColorShade(base, 0.35, PRINT_SAFE_MIN_L_ACCENT),
    );

    // Print-safe L* floor prevents dark ink-soaked curls even on mid-tone fills at max negative shade
    const midTone = '#8E7B6A'; // L* ~= 52.5
    const broadSafe = applyColorShade(midTone, -0.35, PRINT_SAFE_MIN_L_FILL);
    const accentSafe = applyColorShade(midTone, -0.35, PRINT_SAFE_MIN_L_ACCENT);
    expect(hexToCieLStar(broadSafe)).toBeGreaterThanOrEqual(PRINT_SAFE_MIN_L_FILL);
    expect(hexToCieLStar(accentSafe)).toBeGreaterThanOrEqual(PRINT_SAFE_MIN_L_ACCENT);

    // Broad fill primitive enforces L* >= 55 while small accent enforces L* >= 52
    const broadDecal = expandArtPrimitiveToDecal(
      { kind: 'rect', x: 0, y: 0, w: 30, h: 20, role: 'secondary', shade: -0.35, stroke: 'none' },
      'broad',
      'stage-riser',
      { ...GOUACHE_PALETTE, secondary: '#9B826B' },
    );
    const smallDecal = expandArtPrimitiveToDecal(
      { kind: 'rect', x: 0, y: 0, w: 6, h: 6, role: 'secondary', shade: -0.35, stroke: 'none' },
      'small',
      'stage-riser',
      { ...GOUACHE_PALETTE, secondary: '#9B826B' },
    );
    expect(hexToCieLStar(broadDecal.fill)).toBeGreaterThanOrEqual(PRINT_SAFE_MIN_L_FILL);
    expect(hexToCieLStar(smallDecal.fill)).toBeGreaterThanOrEqual(PRINT_SAFE_MIN_L_ACCENT);
    expect(hexToCieLStar(smallDecal.fill)).toBeLessThanOrEqual(hexToCieLStar(broadDecal.fill));
  });

  it('deterministically smooths closed polygons and open polylines via Chaikin corner-cutting', () => {
    const square = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 0, y: 20 },
    ];
    const smoothedPoly = smoothPolygonChaikin(square);
    const smoothedPolyAgain = smoothPolygonChaikin(square);
    expect(smoothedPoly).toEqual(smoothedPolyAgain);
    // 2 Chaikin iterations on 4 vertices -> 16 vertices
    expect(smoothedPoly.length).toBe(16);

    // Convex-hull / bounds preservation: smoothed polygon stays within control AABB and rounds corners
    const polyBB = computeAABB2D(smoothedPoly);
    expect(polyBB.minX).toBeGreaterThanOrEqual(0);
    expect(polyBB.maxX).toBeLessThanOrEqual(20);
    expect(polyBB.minY).toBeGreaterThanOrEqual(0);
    expect(polyBB.maxY).toBeLessThanOrEqual(20);
    expect(polygonArea2D(smoothedPoly)).toBeLessThan(400);
    expect(polygonArea2D(smoothedPoly)).toBeGreaterThan(320);

    // Open polyline preserves exact start & end points while rounding interior bends
    const bentLine = [
      { x: 2, y: 4 },
      { x: 10, y: 18 },
      { x: 18, y: 4 },
    ];
    const smoothedLine = smoothPolylineChaikin(bentLine);
    expect(smoothedLine.length).toBeGreaterThan(bentLine.length);
    expect(smoothedLine[0]).toEqual(bentLine[0]);
    expect(smoothedLine[smoothedLine.length - 1]).toEqual(bentLine[bentLine.length - 1]);
    // Peak is softly rounded below y=18
    const lineBB = computeAABB2D(smoothedLine);
    expect(lineBB.maxY).toBeLessThan(18);
    expect(lineBB.maxY).toBeGreaterThan(10);

    // < 3 points pass through untouched
    const twoPts = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    ];
    expect(smoothPolylineChaikin(twoPts)).toEqual(twoPts);

    // Integrated via expandArtPrimitiveToDecal
    const polyDecal = expandArtPrimitiveToDecal(
      { kind: 'poly', points: square, role: 'foliage', smooth: true, stroke: 'detail' },
      'smooth-bush',
      'stage-riser',
      GOUACHE_PALETTE,
    );
    expect(polyDecal.points.length).toBe(16);

    const lineDecal = expandArtPrimitiveToDecal(
      { kind: 'polyline', points: bentLine, role: 'roof', stroke: 'major', smooth: true, shade: -0.2, opacity: 0.6 },
      'smooth-ribbon',
      'stage-riser',
      GOUACHE_PALETTE,
    );
    expect(lineDecal.points[0]).toEqual(bentLine[0]);
    expect(lineDecal.points[lineDecal.points.length - 1]).toEqual(bentLine[bentLine.length - 1]);
    expect(lineDecal.points.length).toBeGreaterThan(bentLine.length);
    expect(lineDecal.opacity).toBe(0.6);
    expect(lineDecal.stroke).not.toBe(GOUACHE_PALETTE.roof);
  });

  it('harmonizes warm strokes in Color mode (0.34 / 0.22 mm) while keeping B&W #222222 (0.38 / 0.30 mm) invariant', () => {
    const majorHex = computeHarmonizedStrokeColor(GOUACHE_PALETTE.roof, 'major');
    const detailHex = computeHarmonizedStrokeColor(GOUACHE_PALETTE.roof, 'detail');
    const fillL = hexToCieLStar(GOUACHE_PALETTE.roof);

    // Both harmonized strokes are darker than fill; major is stronger espresso than detail
    expect(hexToCieLStar(majorHex)).toBeLessThan(hexToCieLStar(detailHex));
    expect(hexToCieLStar(detailHex)).toBeLessThan(fillL);
    // Warm tint preserved (R > B for terracotta roof stroke)
    const majorRgb = parseHexRgb255(majorHex)!;
    expect(majorRgb[0]).toBeGreaterThan(majorRgb[2]);

    const majorDecal = expandArtPrimitiveToDecal(
      { kind: 'rect', x: 2, y: 2, w: 12, h: 10, role: 'roof', stroke: 'major' },
      'roof-major',
      'stage-riser',
      GOUACHE_PALETTE,
    );
    expect(majorDecal.colorStroke).toBe(majorHex);
    expect(majorDecal.stroke).toBe(majorHex);
    expect(majorDecal.colorStrokeWidthMm).toBe(COLOR_STROKE_WIDTH_MAJOR_MM);
    expect(majorDecal.strokeWidthMm).toBe(BW_STROKE_WIDTH_MAJOR_MM);

    const detailDecal = expandArtPrimitiveToDecal(
      { kind: 'circle', cx: 8, cy: 8, r: 4, role: 'foliage', stroke: 'detail' },
      'leaf-detail',
      'stage-riser',
      GOUACHE_PALETTE,
    );
    expect(detailDecal.colorStroke).toBe(computeHarmonizedStrokeColor(GOUACHE_PALETTE.foliage, 'detail'));
    expect(detailDecal.colorStrokeWidthMm).toBe(COLOR_STROKE_WIDTH_DETAIL_MM);
    expect(detailDecal.strokeWidthMm).toBe(BW_STROKE_WIDTH_DETAIL_MM);

    // resolveArtStroke: Color mode vs B&W Coloring-Page invariant
    const resolvedColorMajor = resolveArtStroke(
      'color',
      'major',
      majorDecal.stroke,
      majorDecal.strokeWidthMm,
      false,
      majorDecal.colorStroke,
      majorDecal.colorStrokeWidthMm,
      majorDecal.fill,
    );
    expect(resolvedColorMajor?.hex).toBe(majorHex);
    expect(resolvedColorMajor?.widthMm).toBe(0.34);

    const resolvedColorFallback = resolveArtStroke(
      'color',
      'detail',
      '#25292E',
      0.3,
      false,
      undefined,
      undefined,
      GOUACHE_PALETTE.roof,
    );
    expect(resolvedColorFallback?.hex).toBe(detailHex);
    expect(resolvedColorFallback?.widthMm).toBe(0.22);

    const resolvedBwMajor = resolveArtStroke(
      'coloring-page',
      'major',
      majorDecal.stroke,
      majorDecal.strokeWidthMm,
      false,
      majorDecal.colorStroke,
      majorDecal.colorStrokeWidthMm,
      majorDecal.fill,
    );
    expect(resolvedBwMajor?.hex).toBe('#222222');
    expect(resolvedBwMajor?.widthMm).toBe(0.38);

    const resolvedBwDetail = resolveArtStroke(
      'coloring-page',
      'detail',
      detailDecal.stroke,
      detailDecal.strokeWidthMm,
      false,
      detailDecal.colorStroke,
      detailDecal.colorStrokeWidthMm,
      detailDecal.fill,
    );
    expect(resolvedBwDetail?.hex).toBe('#222222');
    expect(resolvedBwDetail?.widthMm).toBe(0.3);
  });

  it('propagates opacity, colorStroke, and colorStrokeWidthMm across kinematics, unfold, PDF ExtGState, and SVG', () => {
    expect(normalizeArtOpacity(undefined)).toBeUndefined();
    expect(normalizeArtOpacity(1)).toBeUndefined();
    expect(normalizeArtOpacity(0.9995)).toBeUndefined();
    expect(normalizeArtOpacity(0.35)).toBe(0.35);
    expect(normalizeArtOpacity(-0.2)).toBe(0.01);

    const artPrimitives: readonly ArtPrimitive[] = [
      {
        kind: 'poly',
        points: [
          { x: 4, y: 4 },
          { x: 26, y: 4 },
          { x: 26, y: 20 },
          { x: 4, y: 20 },
        ],
        role: 'accent',
        shade: 0.15,
        smooth: true,
        opacity: 0.35,
        stroke: 'major',
      },
      {
        kind: 'polyline',
        points: [
          { x: 6, y: 8 },
          { x: 15, y: 16 },
          { x: 24, y: 8 },
        ],
        role: 'roof',
        shade: -0.2,
        smooth: true,
        opacity: 0.5,
        stroke: 'detail',
      },
      {
        kind: 'rect',
        x: 3,
        y: 20,
        w: 24,
        h: 4,
        role: 'secondary',
        shade: -0.22,
        opacity: 0.28,
        stroke: 'none',
      },
    ];

    const recipe: CatalogRecipe = {
      id: 'gouache-test-tower',
      world: 'storybook-castle',
      name: { en: 'Gouache Tower', de: 'Gouache-Turm' },
      primitive: 'parallel-stage',
      allowedZones: ['mid-stage'],
      nominalSizeMm: { widthMm: 30, heightMm: 26, depthMm: 14 },
      safeScaleRange: [0.9, 1.1],
      defaultPalette: GOUACHE_PALETTE,
      buildProfile: () => ({
        primitive: 'parallel-stage',
        artByPanel: {
          'stage-riser': artPrimitives,
        },
      }),
    };

    const catalog: CatalogMap = { [recipe.id]: recipe };
    const baseDoc = createBlankStageDocument();
    const doc: FoldorioDocument = {
      ...baseDoc,
      objects: [
        {
          id: 'obj-gouache',
          recipeId: recipe.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };

    const compiled = compileScene(doc, catalog);
    const pose = solveStagePose(compiled, 90);
    const riserPanel = pose.allPanels.find((p) => p.role === 'stage-riser');
    expect(riserPanel?.decals).toHaveLength(3);

    const solvedGlow = riserPanel!.decals![0]!;
    const solvedStroke = riserPanel!.decals![1]!;
    expect(solvedGlow.opacity).toBe(0.35);
    expect(solvedGlow.colorStroke).toBeDefined();
    expect(solvedGlow.colorStrokeWidthMm).toBe(0.34);
    expect(solvedGlow.vertices.length).toBe(16);
    expect(solvedStroke.opacity).toBe(0.5);
    expect(solvedStroke.colorStrokeWidthMm).toBe(0.22);

    // Unfold propagation -> FlatFillPolygon2D
    const flatNet = unfoldScene(compiled, { pageSize: 'A4', locale: 'en' });
    const popupPiece = flatNet.pieces.find((p) => p.objectId === 'obj-gouache');
    expect(popupPiece).toBeDefined();
    const decalFills = popupPiece!.fillPolygons.filter((fp) => fp.layer === 'decal');
    expect(decalFills).toHaveLength(3);
    expect(decalFills[0]!.opacity).toBe(0.35);
    expect(decalFills[0]!.colorStroke).toBe(solvedGlow.colorStroke);
    expect(decalFills[0]!.colorStrokeWidthMm).toBe(0.34);
    expect(decalFills[1]!.opacity).toBe(0.5);
    expect(decalFills[1]!.colorStrokeWidthMm).toBe(0.22);
    expect(decalFills[2]!.opacity).toBe(0.28);
    expect(decalFills[2]!.strokeTier).toBe('none');

    // Color PDF emits /ExtGState alpha resources and q /GSn gs ... Q
    const colorPdfText = decodeLatin1(
      exportPrintablePdf(compiled, flatNet, { pageSize: 'A4', colorMode: 'color', locale: 'en' }),
    );
    expect(colorPdfText).toContain('/ExtGState << /GS1');
    expect(colorPdfText).toContain('<< /Type /ExtGState /ca 0.35 /CA 0.35 >>');
    expect(colorPdfText).toContain('<< /Type /ExtGState /ca 0.5 /CA 0.5 >>');
    expect(colorPdfText).toContain('<< /Type /ExtGState /ca 0.28 /CA 0.28 >>');
    expect(colorPdfText).toContain('/GS1 gs');
    expect(colorPdfText).toContain('/GS2 gs');
    expect(colorPdfText).toContain('/GS3 gs');

    // B&W Coloring-Page PDF omits /ExtGState alpha washes and preserves crisp #222222 0.38/0.30 mm
    const bwPdfText = decodeLatin1(
      exportPrintablePdf(compiled, flatNet, {
        pageSize: 'A4',
        colorMode: 'coloring-page',
        locale: 'en',
      }),
    );
    expect(bwPdfText).not.toContain('/ExtGState');
    expect(bwPdfText).not.toContain('/GS1 gs');
    expect(bwPdfText).toContain('0.1333 0.1333 0.1333 RG');
    expect(bwPdfText).toContain('1.0772 w'); // 0.38 mm in pt
    expect(bwPdfText).toContain('0.8504 w'); // 0.30 mm in pt

    // Color SVG emits fill-opacity / stroke-opacity and harmonized stroke widths (0.34 / 0.22 mm)
    const colorSvg = exportPreviewSvgPages(compiled, flatNet, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
    })[0]!.svg;
    expect(colorSvg).toContain('fill-opacity="0.35"');
    expect(colorSvg).toContain('fill-opacity="0.28"');
    expect(colorSvg).toContain('stroke-opacity="0.35"');
    expect(colorSvg).toContain('stroke-opacity="0.5"');
    expect(colorSvg).toContain(`stroke="${solvedGlow.colorStroke}"`);
    expect(colorSvg).toContain('stroke-width="0.34"');
    expect(colorSvg).toContain('stroke-width="0.22"');

    // B&W Coloring-Page SVG emits ZERO opacity attributes, omits translucent unstroked washes, and stays crisp #222222 at 0.38 / 0.3 mm
    const bwSvg = exportPreviewSvgPages(compiled, flatNet, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'en',
    })[0]!.svg;
    expect(bwSvg).not.toContain('fill-opacity');
    expect(bwSvg).not.toContain('stroke-opacity');
    expect(bwSvg).toContain('stroke="#222222" stroke-width="0.38"');
    expect(bwSvg).toContain('stroke="#222222" stroke-width="0.3"');
  });

  it('honors ArtPrimitive.fixedHex across all 5 primitive variants while preserving shade, harmonized strokes, and B&W output (R20)', () => {
    const palette: Record<ColorRole, string> = {
      primary: '#4A8E62', // intentionally green so fixedHex override is unambiguous
      secondary: '#3A74B8',
      roof: '#D96B52',
      foliage: '#2D9B5E',
      accent: '#E8B84B',
      trim: '#FAF5E8',
    };

    const prims: readonly ArtPrimitive[] = [
      {
        kind: 'poly',
        points: [
          { x: 2, y: 2 },
          { x: 10, y: 2 },
          { x: 6, y: 10 },
        ],
        role: 'foliage',
        fixedHex: '#F4D5BC',
        stroke: 'major',
      },
      {
        kind: 'rect',
        x: 4,
        y: 4,
        w: 6,
        h: 4,
        role: 'secondary',
        fixedHex: '#E8BE96',
        shade: -0.15,
        stroke: 'detail',
      },
      {
        kind: 'circle',
        cx: 6,
        cy: 6,
        r: 1.2,
        role: 'trim',
        fixedHex: '#3C2E26',
        stroke: 'none',
      },
      {
        kind: 'arch',
        cx: 8,
        y: 2,
        w: 4,
        h: 6,
        role: 'primary',
        fixedHex: '#D4A27C',
        stroke: 'detail',
      },
      {
        kind: 'polyline',
        points: [
          { x: 3, y: 5 },
          { x: 7, y: 5 },
        ],
        role: 'foliage',
        fixedHex: '#6B3F36',
        stroke: 'detail',
      },
    ];

    const expanded = prims.map((p, idx) =>
      expandArtPrimitiveToDecal(p, `fx-${idx}`, 'standee-front', palette),
    );
    expect(expanded[0]!.fill).toBe('#F4D5BC');
    expect(expanded[0]!.colorStroke).toBe(computeHarmonizedStrokeColor('#F4D5BC', 'major'));
    expect(expanded[1]!.fill).toBe(applyColorShade('#E8BE96', -0.15));
    expect(expanded[1]!.colorStroke).toBe(computeHarmonizedStrokeColor(expanded[1]!.fill, 'detail'));
    expect(expanded[2]!.fill).toBe('#3C2E26');
    expect(expanded[2]!.stroke).toBeUndefined();
    expect(expanded[3]!.fill).toBe('#D4A27C');
    expect(expanded[4]!.fill).toBe('none');
    expect(expanded[4]!.stroke).toBe('#6B3F36');
    expect(expanded[4]!.colorStroke).toBe('#6B3F36');
  });
});
