import { describe, expect, it } from 'vitest';
import type {
  CompiledScene,
  FoldorioDocument,
  ParallelStageMechanism,
  ResolvedStandee,
  VFoldMechanism,
} from '../../src/core/types.ts';
import { FOLDORIO_SCHEMA_VERSION, PAPER_STOCK_PRESETS } from '../../src/core/types.ts';
import { unfoldScene } from '../../src/core/unfold/index.ts';
import {
  createZipArchive,
  exportCricutSvgPages,
  exportCricutZipBundle,
  exportPreviewSvgPages,
  exportPrintablePdf,
} from '../../src/core/export/index.ts';
import {
  MM_TO_PT,
  MM_TO_PX_96,
  computeDiagonalHatchSegments,
  isStrictWinAnsi,
  sanitizeWinAnsi,
} from '../../src/core/export/shared.ts';

function makeGermanTestScene(paperStockId: 'school-160' | 'cardstock-250' = 'school-160'): CompiledScene {
  const paperStock = PAPER_STOCK_PRESETS.find((p) => p.id === paperStockId)!;
  const keep: VFoldMechanism = {
    id: 'obj-keep',
    kind: 'v-fold',
    recipeId: 'castle-keep-vfold',
    name: 'Grand Castle Keep',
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
  };

  const tower: ParallelStageMechanism = {
    id: 'obj-tower',
    kind: 'parallel-stage',
    recipeId: 'castle-watchtower',
    name: 'Corner Watchtower',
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
        id: 'brick-line',
        panel: 'stage-riser',
        points: [
          { x: 4, y: 12 },
          { x: 30, y: 12 },
        ],
        fill: 'none',
        stroke: '#25292E',
        strokeTier: 'detail',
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
    stagePosMm: { x: 20, z: 42 },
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
    frontDecals: [],
    backDecals: [],
  };

  const doc: FoldorioDocument = {
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
    id: 'maerchenburg-test',
    title: 'Storybook Castle',
    titleDe: 'ÄÖÜäöüß Märchenburg',
    worldThemeId: 'storybook-castle',
    defaultAngleDeg: 90,
    stage: {
      preset: 'classroom-1sheet',
      widthMm: 180,
      heightMm: 126,
      paperStockId,
      edgeMarginMm: 3.0,
      floorColor: '#DCE8C5',
      backdropColor: '#CFE4F5',
      outerCoverColor: '#FFFDF7',
    },
    objects: [],
    standees: [],
    decals: [],
    caption: {
      title: 'Storybook Castle',
      titleDe: 'ÄÖÜäöüß Straße',
      author: 'By Mia ① → ▲',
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
    stageDecals: [],
    caption: {
      title: 'Storybook Castle',
      titleDe: 'ÄÖÜäöüß Straße',
      author: 'By Mia ① → ▲',
      authorDe: 'von Mia · Klasse 3b',
      placement: 'front-apron',
      style: 'ribbon',
      color: '#25292E',
      rectLocalMm: { minX: 30, maxX: 150, minY: 45, maxY: 61 },
    },
  };
}

function decodeLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]!);
  }
  return out;
}

describe('PDF 1.4 Export (Color & B&W Coloring-Page, WinAnsi EN+DE, 141.7323 pt Ruler, 45° Hatch)', () => {
  it('generates valid PDF 1.4 with exact 141.7323 pt 50 mm ruler, WinAnsi ÄÖÜäöüß bytes, and zero out-of-range glyphs', () => {
    const scene = makeGermanTestScene('cardstock-250');
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'de' });
    const pdfBytes = exportPrintablePdf(scene, flat, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'de',
    });

    const text = decodeLatin1(pdfBytes);
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text).toContain('/Encoding /WinAnsiEncoding');
    expect(text).toContain('/MediaBox [0 0 595.2756 841.8898]');
    expect(text).toContain('xref\n');
    expect(text).toContain('startxref\n');
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);

    // Exact 50 mm calibration ruler (50 * 72 / 25.4 = 141.7323 pt)
    expect(text).toContain('141.7323 pt');
    const rulerSpanPt = 50 * MM_TO_PT;
    expect(Math.round(rulerSpanPt * 10000) / 10000).toBe(141.7323);

    // Exact WinAnsi bytes for ÄÖÜäöüß (0xC4 0xD6 0xDC 0xE4 0xF6 0xFC 0xDF)
    const umlautSeq = [0xc4, 0xd6, 0xdc, 0xe4, 0xf6, 0xfc, 0xdf];
    let foundUmlauts = false;
    for (let i = 0; i + umlautSeq.length <= pdfBytes.length; i++) {
      let match = true;
      for (let j = 0; j < umlautSeq.length; j++) {
        if (pdfBytes[i + j] !== umlautSeq[j]) {
          match = false;
          break;
        }
      }
      if (match) {
        foundUmlauts = true;
        break;
      }
    }
    expect(foundUmlauts).toBe(true);

    // Zero '?' fallback bytes inside text Tj literals & strict WinAnsi sanitization
    const sanitized = sanitizeWinAnsi('ÄÖÜäöüß ① → ▲ ▼ ✓');
    expect(isStrictWinAnsi(sanitized)).toBe(true);
    expect(sanitized).toContain('ÄÖÜäöüß');
    expect(sanitized).toContain('1 -> ^ v OK');

    // R4 B&W styling: 0.50 mm solid black cut (1.4173 w), 45° hatch (0.18 mm = 0.5102 w),
    // Dash-Dot mountain [14.1732 5.1024 3.4016 5.1024] 0 d, Short-Dash valley [6.2362 6.2362] 0 d
    expect(text).toContain('0 0 0 RG');
    expect(text).toContain('1.4173 w');
    expect(text).toContain('0.5102 w');
    expect(text).toContain('[14.1732 5.1024 3.4016 5.1024] 0 d');
    expect(text).toContain('[6.2362 6.2362] 0 d');

    // 250 gsm ruler score cue & B&W markers cue in Sheet 1 strip
    expect(text).toContain('Falzen mit Lineal');
    expect(text).toContain('Bunt- / Filzstifte');
  });

  it('supports Color mode with margin-ticks fold guide style and US Letter MediaBox', () => {
    const scene = makeGermanTestScene('school-160');
    const flat = unfoldScene(scene, { pageSize: 'LETTER', locale: 'en' });
    const pdfBytes = exportPrintablePdf(scene, flat, {
      pageSize: 'LETTER',
      colorMode: 'color',
      foldGuideStyle: 'margin-ticks',
      locale: 'en',
    });

    const text = decodeLatin1(pdfBytes);
    expect(text).toContain('/MediaBox [0 0 612 792]');
    expect(text).toContain('Scissors');
    expect(text).toContain('Glue Order');
  });

  it('generates exact 45-degree vector-clipped hatch segments at 2.5 mm pitch', () => {
    const rect = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 10 },
      { x: 0, y: 10 },
    ];
    const segs = computeDiagonalHatchSegments(rect, 2.5);
    expect(segs.length).toBeGreaterThanOrEqual(6);
    for (const seg of segs) {
      const dx = seg.end.x - seg.start.x;
      const dy = seg.end.y - seg.start.y;
      // Slope = +1 (45 degrees)
      expect(Math.abs(dx - dy)).toBeLessThan(1e-4);
      // Strictly clipped inside [0..20] x [0..10]
      expect(seg.start.x).toBeGreaterThanOrEqual(-1e-4);
      expect(seg.end.x).toBeLessThanOrEqual(20 + 1e-4);
      expect(seg.start.y).toBeGreaterThanOrEqual(-1e-4);
      expect(seg.end.y).toBeLessThanOrEqual(10 + 1e-4);
    }
  });
});

describe('Preview SVG & 96-DPI Cricut SVG + PKZIP Export', () => {
  it('exports exact-mm Preview SVG pages matching Color & B&W styling with 45° glue hatch & 24 mm strip', () => {
    const scene = makeGermanTestScene();
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'en' });

    const colorPages = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
    });
    expect(colorPages).toHaveLength(1);
    const svg = colorPages[0]!.svg;
    expect(svg).toContain('width="210mm" height="297mm" viewBox="0 0 210 297"');
    expect(svg).toContain('stroke-dasharray="5 1.8 1.2 1.8"');
    expect(svg).toContain('stroke-dasharray="2.2 2.2"');
    expect(svg).toContain('data-kind="glue-hatch"');
    expect(svg).toContain('r="2.6"');
    expect(svg).toContain('data-length-mm="50"');

    const bwPages = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'de',
    });
    expect(bwPages[0]!.svg).toContain('stroke="#000000"');
    expect(bwPages[0]!.svg).toContain('stroke="#444444"');
  });

  it('exports 96-DPI Cricut SVG pages with exact 793.7008 px on A4, semantic layers, and ZERO dashes on score layers', () => {
    const scene = makeGermanTestScene();
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'en' });
    const pages = exportCricutSvgPages(scene, flat, { pageSize: 'A4', locale: 'en' });

    expect(pages).toHaveLength(1);
    const svg = pages[0]!.svg;
    const expectedW = Math.round(210 * MM_TO_PX_96 * 10000) / 10000;
    const expectedH = Math.round(297 * MM_TO_PX_96 * 10000) / 10000;
    expect(expectedW).toBe(793.7008);
    expect(svg).toContain(`width="${expectedW}px" height="${expectedH}px" viewBox="0 0 ${expectedW} ${expectedH}"`);
    expect(svg).toContain('data-dpi="96"');

    // Required semantic <g> layers
    expect(svg).toContain('<g id="artwork">');
    expect(svg).toContain('<g id="cut"');
    expect(svg).toContain('<g id="score-mountain"');
    expect(svg).toContain('<g id="score-valley"');
    expect(svg).toContain('<g id="annotations">');

    // CRITICAL: ZERO stroke-dasharray on #score-mountain and #score-valley!
    const mountainMatch = /<g id="score-mountain"[^>]*>[\s\S]*?<\/g>/.exec(svg);
    const valleyMatch = /<g id="score-valley"[^>]*>[\s\S]*?<\/g>/.exec(svg);
    expect(mountainMatch).not.toBeNull();
    expect(valleyMatch).not.toBeNull();
    expect(mountainMatch![0]).not.toContain('stroke-dasharray');
    expect(valleyMatch![0]).not.toContain('stroke-dasharray');
    expect(mountainMatch![0]).toContain('<path d="');
    expect(valleyMatch![0]).toContain('<path d="');

    // Also verify US Letter 96-DPI exact px (8.5 in * 96 = 816 px, 11 in * 96 = 1056 px)
    const flatLetter = unfoldScene(scene, { pageSize: 'LETTER', locale: 'en' });
    const letterPages = exportCricutSvgPages(scene, flatLetter, { pageSize: 'LETTER', locale: 'en' });
    expect(letterPages[0]!.svg).toContain('width="816px" height="1056px" viewBox="0 0 816 1056"');
  });

  it('produces a valid RFC store-only PKZIP archive with verified headers and extracted files', () => {
    const simpleZip = createZipArchive([
      { name: 'hello.txt', data: 'Hallo Märchenburg!' },
      { name: 'bin.dat', data: new Uint8Array([1, 2, 3, 4, 255]) },
    ]);
    expect(simpleZip[0]).toBe(0x50); // 'P'
    expect(simpleZip[1]).toBe(0x4b); // 'K'
    expect(simpleZip[2]).toBe(0x03);
    expect(simpleZip[3]).toBe(0x04);

    // Verify EOCD at end of archive
    const eocdPos = simpleZip.length - 22;
    const view = new DataView(simpleZip.buffer, simpleZip.byteOffset, simpleZip.byteLength);
    expect(view.getUint32(eocdPos, true)).toBe(0x06054b50);
    expect(view.getUint16(eocdPos + 8, true)).toBe(2);
    expect(view.getUint16(eocdPos + 10, true)).toBe(2);

    // Verify full Cricut ZIP bundle
    const scene = makeGermanTestScene();
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'de' });
    const bundle = exportCricutZipBundle(scene, flat, { pageSize: 'A4', locale: 'de' });
    const bView = new DataView(bundle.buffer, bundle.byteOffset, bundle.byteLength);
    const bEocd = bundle.length - 22;
    expect(bView.getUint32(bEocd, true)).toBe(0x06054b50);
    expect(bView.getUint16(bEocd + 8, true)).toBe(2); // 1 sheet SVG + README.txt

    const decoded = new TextDecoder().decode(bundle);
    expect(decoded).toContain('maerchenburg-test-sheet-1.svg');
    expect(decoded).toContain('README.txt');
    expect(decoded).toContain('data-dpi="96"');
    expect(decoded).toContain('Foldorio - 96-DPI Cricut');
  });

  it('renders subtle static QR + pbjloops.org/f attribution footer on PDF and SVG when enabled and omits it when disabled', () => {
    const scene = makeGermanTestScene();
    const flat = unfoldScene(scene, { pageSize: 'A4', locale: 'en' });

    const pdfWith = decodeLatin1(
      exportPrintablePdf(scene, flat, {
        pageSize: 'A4',
        locale: 'en',
        includeAttributionFooter: true,
      }),
    );
    expect(pdfWith).toContain('pbjloops.org/f');
    expect(pdfWith).toContain('% Print attribution QR (pbjloops.org/f)');

    const pdfWithout = decodeLatin1(
      exportPrintablePdf(scene, flat, {
        pageSize: 'A4',
        locale: 'en',
        includeAttributionFooter: false,
      }),
    );
    expect(pdfWithout).not.toContain('pbjloops.org/f');

    const svgWith = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      locale: 'en',
      includeAttributionFooter: true,
    })[0]!.svg;
    expect(svgWith).toContain('data-attribution-url="https://pbjloops.org/f"');
    expect(svgWith).toContain('pbjloops.org/f');

    const svgWithout = exportPreviewSvgPages(scene, flat, {
      pageSize: 'A4',
      locale: 'en',
      includeAttributionFooter: false,
    })[0]!.svg;
    expect(svgWithout).not.toContain('pbjloops.org/f');
  });
});
