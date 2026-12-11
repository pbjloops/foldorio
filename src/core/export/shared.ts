import type {
  ArtStrokeTier,
  CompiledScene,
  FlatCaption2D,
  FlatPiece2D,
  FoldGuideStyle,
  GlueOrderStep,
  LineKind,
  LocaleId,
  PageSheetLayout,
  Polygon2D,
  PrintColorMode,
  QrCodeMatrix,
  Segment2D,
  SheetPlacement,
  Vec2,
} from '../types.ts';
import { generateQrMatrix } from '../share/qr.ts';
import {
  CAPTION_MAX_FONT_SIZE_PT,
  CAPTION_MIN_FONT_SIZE_PT,
  DEFAULT_CAPTION_FONT_SIZE_PT,
  SCISSORS_SAFE_CONSTANTS,
} from '../types.ts';
import {
  BW_STROKE_WIDTH_DETAIL_MM,
  BW_STROKE_WIDTH_MAJOR_MM,
  COLOR_STROKE_WIDTH_DETAIL_MM,
  COLOR_STROKE_WIDTH_MAJOR_MM,
  DEFAULT_INK_STROKE_COLOR,
  WARM_ESPRESSO_HEX,
  computeHarmonizedStrokeColor,
} from '../geometry/art.ts';
import { getPlacementSheetBounds, transformPiecePointToSheet } from '../unfold/packer.ts';

export const MM_TO_PT = 72 / 25.4;
export const MM_TO_PX_96 = 96 / 25.4;
export const CALIBRATION_RULER_MM = SCISSORS_SAFE_CONSTANTS.CALIBRATION_RULER_MM;
export const TAB_BADGE_RADIUS_MM = 2.6;
export const GLUE_HATCH_PITCH_MM = 2.5;
export const GLUE_HATCH_WIDTH_MM = 0.18;
export const GLUE_HATCH_HEX = '#666666';
export const GLUE_HATCH_RGB: readonly [number, number, number] = [
  102 / 255,
  102 / 255,
  102 / 255,
];
export const TAB_HINGE_LINE_WIDTH_MM = 0.22;
export const TAB_HINGE_LINE_HEX = '#666666';
export const TAB_HINGE_LINE_RGB: readonly [number, number, number] = [
  102 / 255,
  102 / 255,
  102 / 255,
];
export const MARGIN_TICK_LENGTH_MM = 3.0;
export const MARGIN_TICK_WIDTH_MM = 0.32;
export const HALO_WHITE_HEX = '#FFFFFF';
export const HALO_WHITE_RGB: readonly [number, number, number] = [1, 1, 1];
export const HALO_WIDTH_MM = 0.56;

export interface StrokeStyleSpec {
  readonly hex: string;
  readonly rgb: readonly [number, number, number];
  readonly widthMm: number;
  readonly dashMm: readonly number[];
}

export function parseHexRgb(hex: string): readonly [number, number, number] {
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    const r = Number.parseInt(cleaned[0]! + cleaned[0]!, 16);
    const g = Number.parseInt(cleaned[1]! + cleaned[1]!, 16);
    const b = Number.parseInt(cleaned[2]! + cleaned[2]!, 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r / 255, g / 255, b / 255];
    }
  } else if (cleaned.length === 6) {
    const r = Number.parseInt(cleaned.slice(0, 2), 16);
    const g = Number.parseInt(cleaned.slice(2, 4), 16);
    const b = Number.parseInt(cleaned.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r / 255, g / 255, b / 255];
    }
  }
  return [0.95, 0.94, 0.91];
}

// ─────────────────────────────────────────────────────────────────────────────
// Exact R4 Photocopier-Proof Line Hierarchy (Color & B&W Coloring-Page)
// ─────────────────────────────────────────────────────────────────────────────

export const MOUNTAIN_DASH_MM: readonly number[] = [5.0, 1.8, 1.2, 1.8];
export const VALLEY_DASH_MM: readonly number[] = [2.2, 2.2];
export const GLUE_BORDER_DASH_MM: readonly number[] = [2.0, 1.5];

/** Colorblind-safe low-ink Fold-Guide & Color-mode crease palette (R15/R16). */
export const FOLD_GUIDE_MOUNTAIN_HEX = '#C83E2B';
export const FOLD_GUIDE_MOUNTAIN_RGB: readonly [number, number, number] =
  parseHexRgb(FOLD_GUIDE_MOUNTAIN_HEX);
export const FOLD_GUIDE_VALLEY_HEX = '#1D5FA7';
export const FOLD_GUIDE_VALLEY_RGB: readonly [number, number, number] =
  parseHexRgb(FOLD_GUIDE_VALLEY_HEX);
export const FOLD_GUIDE_CREASE_WIDTH_MM = 0.48;
export const FOLD_GUIDE_MOUNTAIN_DASH_MM: readonly number[] = [4.5, 1.5, 1.0, 1.5];
export const FOLD_GUIDE_VALLEY_DASH_MM: readonly number[] = [2.2, 1.8];
export const FOLD_GUIDE_ART_STROKE_HEX = '#6E6E6E';
export const FOLD_GUIDE_ART_STROKE_RGB: readonly [number, number, number] =
  parseHexRgb(FOLD_GUIDE_ART_STROKE_HEX);
export const FOLD_GUIDE_ART_STROKE_WIDTH_MM = 0.2;

export const COLOR_LINE_STYLES: Readonly<Record<LineKind, StrokeStyleSpec>> = {
  cut: {
    hex: '#1A1E22',
    rgb: parseHexRgb('#1A1E22'),
    widthMm: 0.5,
    dashMm: [],
  },
  'tab-cut': {
    hex: '#1A1E22',
    rgb: parseHexRgb('#1A1E22'),
    widthMm: 0.5,
    dashMm: [],
  },
  mountain: {
    hex: FOLD_GUIDE_MOUNTAIN_HEX,
    rgb: FOLD_GUIDE_MOUNTAIN_RGB,
    widthMm: 0.32,
    dashMm: MOUNTAIN_DASH_MM,
  },
  valley: {
    hex: FOLD_GUIDE_VALLEY_HEX,
    rgb: FOLD_GUIDE_VALLEY_RGB,
    widthMm: 0.32,
    dashMm: VALLEY_DASH_MM,
  },
  'glue-slot': {
    hex: '#666666',
    rgb: parseHexRgb('#666666'),
    widthMm: 0.28,
    dashMm: GLUE_BORDER_DASH_MM,
  },
  guide: {
    hex: '#666666',
    rgb: parseHexRgb('#666666'),
    widthMm: 0.22,
    dashMm: [1.5, 1.5],
  },
};

export const BW_LINE_STYLES: Readonly<Record<LineKind, StrokeStyleSpec>> = {
  cut: {
    hex: '#000000',
    rgb: [0, 0, 0],
    widthMm: 0.5,
    dashMm: [],
  },
  'tab-cut': {
    hex: '#000000',
    rgb: [0, 0, 0],
    widthMm: 0.5,
    dashMm: [],
  },
  mountain: {
    hex: '#444444',
    rgb: parseHexRgb('#444444'),
    widthMm: 0.32,
    dashMm: MOUNTAIN_DASH_MM,
  },
  valley: {
    hex: '#444444',
    rgb: parseHexRgb('#444444'),
    widthMm: 0.32,
    dashMm: VALLEY_DASH_MM,
  },
  'glue-slot': {
    hex: '#666666',
    rgb: parseHexRgb('#666666'),
    widthMm: 0.28,
    dashMm: GLUE_BORDER_DASH_MM,
  },
  guide: {
    hex: '#666666',
    rgb: parseHexRgb('#666666'),
    widthMm: 0.22,
    dashMm: [1.5, 1.5],
  },
};

export function getLineStyle(kind: LineKind, colorMode: PrintColorMode): StrokeStyleSpec {
  return colorMode === 'coloring-page' ? BW_LINE_STYLES[kind] : COLOR_LINE_STYLES[kind];
}

export function resolveArtStroke(
  colorMode: PrintColorMode,
  tier: ArtStrokeTier | undefined,
  explicitStroke: string | undefined,
  explicitWidthMm: number | undefined,
  isPolyline = false,
  colorStroke?: string,
  colorStrokeWidthMm?: number,
  fillHex?: string,
): { readonly hex: string; readonly rgb: readonly [number, number, number]; readonly widthMm: number } | null {
  const isBw = colorMode === 'coloring-page';
  if (isBw) {
    const bwWidthMm =
      tier === 'major'
        ? BW_STROKE_WIDTH_MAJOR_MM
        : tier === 'detail'
          ? BW_STROKE_WIDTH_DETAIL_MM
          : explicitWidthMm !== undefined
            ? Math.max(0.24, Math.min(BW_STROKE_WIDTH_MAJOR_MM, explicitWidthMm))
            : BW_STROKE_WIDTH_DETAIL_MM;
    return { hex: '#222222', rgb: parseHexRgb('#222222'), widthMm: bwWidthMm };
  }

  if (!isPolyline && tier === 'none' && !explicitStroke && !colorStroke) {
    return null;
  }

  const effectiveTier: 'major' | 'detail' = tier === 'major' ? 'major' : 'detail';
  const colorWidthMm =
    colorStrokeWidthMm !== undefined
      ? Math.max(0.16, Math.min(BW_STROKE_WIDTH_MAJOR_MM, colorStrokeWidthMm))
      : tier === 'major'
        ? COLOR_STROKE_WIDTH_MAJOR_MM
        : tier === 'detail'
          ? COLOR_STROKE_WIDTH_DETAIL_MM
          : explicitWidthMm !== undefined
            ? Math.max(0.18, Math.min(BW_STROKE_WIDTH_MAJOR_MM, explicitWidthMm))
            : COLOR_STROKE_WIDTH_DETAIL_MM;

  const trimmedColorStroke = colorStroke?.trim() ?? '';
  const trimmedExplicit = explicitStroke?.trim() ?? '';
  const isDefaultColdInk =
    trimmedExplicit.toUpperCase() === DEFAULT_INK_STROKE_COLOR.toUpperCase();

  let hex = '';
  if (trimmedColorStroke.length > 0) {
    hex = trimmedColorStroke;
  } else if (trimmedExplicit.length > 0 && !isDefaultColdInk) {
    hex = trimmedExplicit;
  } else if (!isPolyline && fillHex && fillHex !== 'none') {
    hex = computeHarmonizedStrokeColor(fillHex, effectiveTier);
  } else if (trimmedExplicit.length > 0) {
    hex = trimmedExplicit;
  } else if (tier !== undefined || isPolyline) {
    hex = WARM_ESPRESSO_HEX;
  }

  if (!hex) return null;
  return { hex, rgb: parseHexRgb(hex), widthMm: colorWidthMm };
}

// ─────────────────────────────────────────────────────────────────────────────
// Strict WinAnsi EN+DE Sanitizer & Encoder Helper (Zero Out-of-Range Unicode!)
// ─────────────────────────────────────────────────────────────────────────────

export const WINANSI_EXTRA_MAP: Readonly<Record<number, number>> = {
  0x2013: 0x96, // en dash
  0x2014: 0x97, // em dash
  0x2018: 0x91,
  0x2019: 0x92,
  0x201c: 0x93,
  0x201d: 0x94,
  0x2022: 0x95, // bullet
  0x2026: 0x85, // ellipsis
  0x20ac: 0x80, // euro
};

const UNICODE_ASCII_FALLBACKS: Readonly<Record<string, string>> = {
  '→': '->',
  '←': '<-',
  '↔': '<->',
  '✓': 'OK',
  '✔': 'OK',
  '▲': '^',
  '▼': 'v',
  '①': '1',
  '②': '2',
  '③': '3',
  '④': '4',
  '⑤': '5',
  '⑥': '6',
  '⑦': '7',
  '⑧': '8',
  '⑨': '9',
  '⑩': '10',
  '×': 'x',
};

/**
 * Sanitizes text for strict WinAnsi PDF Type1 encoding (EN + DE including ÄÖÜäöüß, °, ², ·).
 * Guarantees zero out-of-range Unicode glyphs ever reach PDF streams.
 */
export function sanitizeWinAnsi(raw: string, maxChars?: number): string {
  const collapsed = raw.replace(/\s+/g, ' ').trim();
  let out = '';
  for (let i = 0; i < collapsed.length; i++) {
    const ch = collapsed[i]!;
    const fallback = UNICODE_ASCII_FALLBACKS[ch];
    if (fallback !== undefined) {
      out += fallback;
    } else {
      const code = ch.charCodeAt(0);
      if (
        (code >= 0x20 && code <= 0x7e) ||
        (code >= 0xa0 && code <= 0xff) ||
        WINANSI_EXTRA_MAP[code] !== undefined
      ) {
        out += ch;
      }
    }
    if (maxChars !== undefined && out.length >= maxChars) {
      out = out.slice(0, maxChars);
      break;
    }
  }
  return out.trim();
}

export function isStrictWinAnsi(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (
      !(
        (code >= 0x20 && code <= 0x7e) ||
        (code >= 0xa0 && code <= 0xff) ||
        WINANSI_EXTRA_MAP[code] !== undefined
      )
    ) {
      return false;
    }
  }
  return true;
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure-TS Vector-Clipped 45° Diagonal Glue-Tab Hatch Generator (2.5 mm pitch)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates exact vector line segments clipped inside `polygon` at 45 degrees (`x - y = const`)
 * with perpendicular spacing `pitchMm` (default 2.5 mm per R4).
 */
export function computeDiagonalHatchSegments(
  polygon: Polygon2D,
  pitchMm: number = GLUE_HATCH_PITCH_MM,
): readonly Segment2D[] {
  if (polygon.length < 3 || pitchMm <= 0.1) return [];

  // Lines of slope +1: x - y = c. Perpendicular distance between c and c+dc is dc / sqrt(2).
  // So dc = pitchMm * Math.SQRT2 gives exact perpendicular pitchMm spacing.
  const step = pitchMm * Math.SQRT2;
  let minC = Infinity;
  let maxC = -Infinity;
  for (const p of polygon) {
    const c = p.x - p.y;
    if (c < minC) minC = c;
    if (c > maxC) maxC = c;
  }

  const startK = Math.ceil((minC + 0.15) / step);
  const endK = Math.floor((maxC - 0.15) / step);
  const segments: Segment2D[] = [];
  const n = polygon.length;

  for (let k = startK; k <= endK; k++) {
    const c = k * step;
    const hits: number[] = [];

    for (let i = 0; i < n; i++) {
      const a = polygon[i]!;
      const b = polygon[(i + 1) % n]!;
      const fa = a.x - a.y - c;
      const fb = b.x - b.y - c;

      // Half-open crossing test avoids double-counting shared vertices
      if ((fa <= 0 && fb > 0) || (fb <= 0 && fa > 0)) {
        const t = fa / (fa - fb);
        const ix = a.x + t * (b.x - a.x);
        const iy = a.y + t * (b.y - a.y);
        // Parameter along 45 deg line: u = x + y
        hits.push(ix + iy);
      }
    }

    if (hits.length < 2) continue;
    hits.sort((u, v) => u - v);

    for (let j = 0; j + 1 < hits.length; j += 2) {
      const u0 = hits[j]!;
      const u1 = hits[j + 1]!;
      if (u1 - u0 <= 0.3) continue;
      // Recover (x, y) from x - y = c and x + y = u
      const start: Vec2 = { x: (u0 + c) * 0.5, y: (u0 - c) * 0.5 };
      const end: Vec2 = { x: (u1 + c) * 0.5, y: (u1 - c) * 0.5 };
      segments.push({ start, end });
    }
  }

  return segments;
}

// ─────────────────────────────────────────────────────────────────────────────
// Bilingual EN + DE Export Copy (Zero Greeting-Card / Automata Jargon)
// ─────────────────────────────────────────────────────────────────────────────

export interface ExportCopy {
  readonly pageLabel: (pageNum: number, totalPages: number) => string;
  readonly legendCut: string;
  readonly legendMountain: string;
  readonly legendValley: string;
  readonly legendGlue: string;
  readonly rulerNote: string;
  readonly glueOrderTitle: string;
  readonly colorModeTag: string;
  readonly coloringModeTag: string;
  readonly toolsBase: string;
  readonly toolRulerScore: string;
  readonly toolMarkers: string;
  readonly paperLabel: (pageSize: string, gsm: number) => string;
  readonly gluePrefix: string;
  readonly preview3dLabel: string;
  readonly cleanFoldGuideNote: string;
}

export function getExportCopy(locale: LocaleId = 'en'): ExportCopy {
  if (locale === 'de') {
    return {
      pageLabel: (pageNum, totalPages) => `Bogen ${pageNum} / ${totalPages}`,
      legendCut: 'Schnitt',
      legendMountain: 'Bergfalte',
      legendValley: 'Talfalte',
      legendGlue: 'Klebelasche',
      rulerNote: '100 % Originalgröße · 50 mm prüfen',
      glueOrderTitle: 'Klebe-Reihenfolge (von hinten nach vorn):',
      colorModeTag: 'Farbdruck',
      coloringModeTag: 'Ausmal-Druck',
      toolsBase: 'Schere · Klebestift',
      toolRulerScore: 'Falzen mit Lineal',
      toolMarkers: 'Bunt- / Filzstifte',
      paperLabel: (pageSize, gsm) => `${pageSize} · ${gsm} g/m²`,
      gluePrefix: 'Kleben',
      preview3dLabel: 'Fertige Ansicht',
      cleanFoldGuideNote: 'Faltlinien -> siehe Faltanleitung',
    };
  }
  return {
    pageLabel: (pageNum, totalPages) => `Sheet ${pageNum} / ${totalPages}`,
    legendCut: 'Cut',
    legendMountain: 'Mountain',
    legendValley: 'Valley',
    legendGlue: 'Glue Tab',
    rulerNote: '100% Actual Size · Check 50 mm',
    glueOrderTitle: 'Glue Order (Back to Front):',
    colorModeTag: 'Color Print',
    coloringModeTag: 'Coloring Page',
    toolsBase: 'Scissors · Glue Stick',
    toolRulerScore: 'Score folds with ruler',
    toolMarkers: 'Markers & Crayons',
    paperLabel: (pageSize, gsm) => `${pageSize} · ${gsm} gsm`,
    gluePrefix: 'Glue',
    preview3dLabel: 'Finished 3D',
    cleanFoldGuideNote: 'Fold lines -> See Fold-Guide Sheet',
  };
}

export interface FoldGuideCopy {
  readonly titlePrefix: string;
  readonly doNotCutBanner: string;
  readonly legendCut: string;
  readonly legendMountain: string;
  readonly legendValley: string;
  readonly legendGlue: string;
  readonly baseHeroTitle: string;
  readonly stepBadge: (stepNum: number) => string;
  readonly stepsHeading: string;
  readonly closingTip: string;
  readonly pageLabel: (pageNum: number, totalPages: number) => string;
  readonly scaleNote: (pct: number) => string;
  readonly rulerScoreCue: string;
  readonly preview3dLabel: string;
}

export function getFoldGuideCopy(locale: LocaleId = 'en'): FoldGuideCopy {
  if (locale === 'de') {
    return {
      titlePrefix: 'Faltanleitung',
      doNotCutBanner: 'NICHT AUSSCHNEIDEN - NUR FALT- & KLEBEANLEITUNG',
      legendCut: 'Schnittlinie',
      legendMountain: 'Nach HINTEN - Bergfalte',
      legendValley: 'Nach VORN - Talfalte',
      legendGlue: 'Gleiche Zahlen kleben',
      baseHeroTitle: 'BASE · Mittlere Talfalte (90°)',
      stepBadge: (stepNum) => `Schritt ${stepNum}`,
      stepsHeading: 'Bastel-Schritte (von hinten nach vorn):',
      closingTip: 'Tipp: Nach jedem Teil kurz flach zuklappen (0°)!',
      pageLabel: (pageNum, totalPages) => `Faltanleitung ${pageNum} / ${totalPages}`,
      scaleNote: (pct) => `Diagramm ${pct} % (nicht 1:1)`,
      rulerScoreCue: '250 g/m²: Falten mit Lineal vorfalzen',
      preview3dLabel: '90°-Ansicht',
    };
  }
  return {
    titlePrefix: 'Fold-Guide',
    doNotCutBanner: 'DO NOT CUT - FOLD & GLUE REFERENCE ONLY',
    legendCut: 'Cut Outline',
    legendMountain: 'Fold AWAY like a roof',
    legendValley: 'Fold TOWARD you like a book',
    legendGlue: 'Glue matching numbers',
    baseHeroTitle: 'BASE · Center valley spine (90°)',
    stepBadge: (stepNum) => `Step ${stepNum}`,
    stepsHeading: 'Assembly Steps (Back to Front):',
    closingTip: 'Tip: Test fold flat (0°) after each piece!',
    pageLabel: (pageNum, totalPages) => `Fold-Guide ${pageNum} / ${totalPages}`,
    scaleNote: (pct) => `Diagram ${pct}% (not 1:1)`,
    rulerScoreCue: '250 gsm: score creases with ruler',
    preview3dLabel: '90° View',
  };
}

export function resolveSceneTitle(scene: CompiledScene, locale: LocaleId): string {
  const raw =
    locale === 'de' && scene.document.titleDe && scene.document.titleDe.trim().length > 0
      ? scene.document.titleDe
      : scene.document.title || 'Foldorio';
  return sanitizeWinAnsi(raw, 48);
}

export function resolveCaptionColors(
  captionColor: string | undefined,
  colorMode: PrintColorMode,
): {
  readonly bgHex: string;
  readonly bgRgb: readonly [number, number, number];
  readonly borderHex: string;
  readonly borderRgb: readonly [number, number, number];
  readonly textHex: string;
  readonly textRgb: readonly [number, number, number];
} {
  if (colorMode === 'coloring-page') {
    return {
      bgHex: '#FFFFFF',
      bgRgb: [1, 1, 1],
      borderHex: '#222222',
      borderRgb: parseHexRgb('#222222'),
      textHex: '#000000',
      textRgb: [0, 0, 0],
    };
  }
  const rawHex = captionColor && captionColor.trim().length > 0 ? captionColor.trim() : '#FAF5E8';
  const [r, g, b] = parseHexRgb(rawHex);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (luminance > 0.65) {
    // Light parchment color (e.g. '#f5efe2') -> use as ribbon background fill with charcoal ink text
    return {
      bgHex: rawHex,
      bgRgb: [r, g, b],
      borderHex: '#8B7355',
      borderRgb: parseHexRgb('#8B7355'),
      textHex: '#25292E',
      textRgb: parseHexRgb('#25292E'),
    };
  }
  // Dark ink color -> use on warm parchment ribbon background
  return {
    bgHex: '#FAF5E8',
    bgRgb: parseHexRgb('#FAF5E8'),
    borderHex: '#8B7355',
    borderRgb: parseHexRgb('#8B7355'),
    textHex: rawHex,
    textRgb: [r, g, b],
  };
}

export function resolveLocalizedCaption(
  caption: FlatCaption2D,
  locale: LocaleId,
): { readonly title: string; readonly author?: string } | null {
  const rawTitle =
    locale === 'de' && caption.titleDe && caption.titleDe.trim().length > 0
      ? caption.titleDe
      : caption.title;
  const rawAuthor =
    locale === 'de' && caption.authorDe && caption.authorDe.trim().length > 0
      ? caption.authorDe
      : caption.author;
  const title = sanitizeWinAnsi(rawTitle, SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS);
  const author = rawAuthor
    ? sanitizeWinAnsi(rawAuthor, SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS)
    : '';
  if (title.length === 0 && author.length === 0) return null;
  return {
    title,
    ...(author.length > 0 ? { author } : {}),
  };
}

const CHAR_WIDTH_RATIO = 0.52;

export function fitTextFontSizePt(
  text: string,
  preferredPt: number,
  maxWidthMm: number,
  minPt = 4.2,
): number {
  if (text.length === 0) return preferredPt;
  const maxPt = (maxWidthMm * MM_TO_PT) / (text.length * CHAR_WIDTH_RATIO);
  return Math.max(minPt, Math.min(preferredPt, maxPt));
}

export function resolveCaptionFontSizes(
  caption: { readonly fontSizePt?: number },
  title: string,
  author: string | undefined,
  boxWidthMm: number,
  boxHeightMm: number,
): {
  readonly titlePt: number;
  readonly authorPt: number;
  readonly titleOffsetMm: number;
  readonly authorOffsetMm: number;
} {
  const rawPt =
    caption.fontSizePt !== undefined && Number.isFinite(caption.fontSizePt)
      ? caption.fontSizePt
      : DEFAULT_CAPTION_FONT_SIZE_PT;
  const preferredTitlePt = Math.max(
    CAPTION_MIN_FONT_SIZE_PT,
    Math.min(CAPTION_MAX_FONT_SIZE_PT, rawPt),
  );
  const safeW = Math.max(20, boxWidthMm);
  const safeH = Math.max(8, boxHeightMm);

  if (title && author) {
    const maxTitleByH = safeH * 0.46 * MM_TO_PT;
    const titlePt = fitTextFontSizePt(title, Math.min(preferredTitlePt, maxTitleByH), safeW, 6.0);
    const preferredAuthorPt = preferredTitlePt * 0.68;
    const authorPt = fitTextFontSizePt(
      author,
      Math.min(preferredAuthorPt, maxTitleByH * 0.68),
      safeW,
      4.8,
    );
    const titleOffsetMm = Math.min(safeH * 0.24, Math.max(1.8, (authorPt / MM_TO_PT) * 0.78));
    const authorOffsetMm = Math.min(safeH * 0.28, Math.max(2.4, (titlePt / MM_TO_PT) * 0.72));
    return { titlePt, authorPt, titleOffsetMm, authorOffsetMm };
  }

  const single = title || author || '';
  const maxSingleByH = safeH * 0.68 * MM_TO_PT;
  const titlePt = fitTextFontSizePt(single, Math.min(preferredTitlePt, maxSingleByH), safeW, 6.0);
  return { titlePt, authorPt: 0, titleOffsetMm: 0, authorOffsetMm: 0 };
}

export function formatGlueStepText(step: GlueOrderStep, locale: LocaleId): string {
  const label = sanitizeWinAnsi(locale === 'de' ? step.labelDe : step.labelEn, 32);
  if (step.kind === 'stage') {
    return `${step.stepNumber}. ${label}`;
  }
  if (step.tabNumbers.length > 0) {
    const first = step.tabNumbers[0]!;
    const last = step.tabNumbers[step.tabNumbers.length - 1]!;
    const tabTag = first === last ? `[${first}]` : `[${first}-${last}]`;
    const prefix = step.kind === 'popup' ? `${getExportCopy(locale).gluePrefix} ` : '';
    return `${step.stepNumber}. ${prefix}${tabTag} ${label}`;
  }
  return `${step.stepNumber}. ${label}`;
}

export function wrapGlueOrderLines(
  steps: readonly GlueOrderStep[],
  locale: LocaleId,
  maxWidthMm: number,
  maxLines = 4,
): { readonly lines: readonly string[]; readonly fontSizePt: number } {
  if (steps.length === 0) return { lines: [], fontSizePt: 5.2 };
  const entries = steps.map((s) => formatGlueStepText(s, locale));
  const sep = ' -> ';

  const candidateSizes = [5.4, 5.0, 4.6, 4.2, 3.8];
  for (const fontPt of candidateSizes) {
    const maxChars = Math.max(
      18,
      Math.floor((maxWidthMm * MM_TO_PT) / (fontPt * CHAR_WIDTH_RATIO)),
    );
    const lines: string[] = [];
    let current = '';
    let overflow = false;

    for (const entry of entries) {
      const joined = current.length === 0 ? entry : `${current}${sep}${entry}`;
      if (joined.length <= maxChars) {
        current = joined;
      } else if (current.length === 0) {
        if (entry.length > maxChars) {
          overflow = true;
          break;
        }
        current = entry;
      } else {
        lines.push(current);
        if (lines.length >= maxLines) {
          overflow = true;
          break;
        }
        current = entry;
        if (current.length > maxChars) {
          overflow = true;
          break;
        }
      }
    }
    if (!overflow) {
      if (current.length > 0) lines.push(current);
      if (lines.length <= maxLines) {
        return { lines, fontSizePt: fontPt };
      }
    }
  }

  // Fallback compact fit at 3.8 pt
  const fontPt = 3.8;
  const maxChars = Math.max(18, Math.floor((maxWidthMm * MM_TO_PT) / (fontPt * CHAR_WIDTH_RATIO)));
  const lines: string[] = [];
  let current = '';
  for (const entry of entries) {
    const joined = current.length === 0 ? entry : `${current}${sep}${entry}`;
    if (joined.length <= maxChars || current.length === 0) {
      current = joined.slice(0, maxChars);
    } else {
      lines.push(current);
      if (lines.length >= maxLines) {
        current = '';
        break;
      }
      current = entry.slice(0, maxChars);
    }
  }
  if (current.length > 0 && lines.length < maxLines) {
    lines.push(current);
  }
  return { lines, fontSizePt: fontPt };
}

// ─────────────────────────────────────────────────────────────────────────────
// Margin Alignment Ticks ('margin-ticks' Craft Pro Fold Guide Style)
// ─────────────────────────────────────────────────────────────────────────────

export interface MarginScoreTick {
  readonly kind: 'mountain' | 'valley';
  readonly start: Vec2;
  readonly end: Vec2;
}

export function resolveEffectiveFoldStyle(
  _colorMode: PrintColorMode,
  foldGuideStyle?: FoldGuideStyle,
): FoldGuideStyle {
  return foldGuideStyle ?? 'clean';
}

export function computeSheetMarginTicks(sheet: PageSheetLayout): readonly MarginScoreTick[] {
  const ticks: MarginScoreTick[] = [];
  const gapOffset = 0.8;

  for (const placement of sheet.placements) {
    const piece = placement.piece;
    for (const path of piece.paths) {
      if (path.kind !== 'mountain' && path.kind !== 'valley') continue;
      if (path.points.length < 2) continue;
      const a = transformPiecePointToSheet(path.points[0]!, placement);
      const b = transformPiecePointToSheet(path.points[path.points.length - 1]!, placement);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 1e-4) continue;
      const ux = dx / len;
      const uy = dy / len;

      // Emit a 3 mm alignment tick extending outward from each crease endpoint
      const s0: Vec2 = { x: a.x - ux * gapOffset, y: a.y - uy * gapOffset };
      const e0: Vec2 = {
        x: a.x - ux * (gapOffset + MARGIN_TICK_LENGTH_MM),
        y: a.y - uy * (gapOffset + MARGIN_TICK_LENGTH_MM),
      };
      const s1: Vec2 = { x: b.x + ux * gapOffset, y: b.y + uy * gapOffset };
      const e1: Vec2 = {
        x: b.x + ux * (gapOffset + MARGIN_TICK_LENGTH_MM),
        y: b.y + uy * (gapOffset + MARGIN_TICK_LENGTH_MM),
      };

      const inBounds = (p: Vec2): boolean =>
        p.x >= 2 &&
        p.x <= sheet.pageWidthMm - 2 &&
        p.y >= 2 &&
        p.y <= sheet.pageHeightMm - sheet.marginMm - sheet.bottomReserveMm + 1;

      if (inBounds(s0) && inBounds(e0)) {
        ticks.push({ kind: path.kind, start: s0, end: e0 });
      }
      if (inBounds(s1) && inBounds(e1)) {
        ticks.push({ kind: path.kind, start: s1, end: e1 });
      }
    }
  }
  return ticks;
}

export function computeOutsidePieceCodePos(
  placement: SheetPlacement,
  sheet: PageSheetLayout,
): Vec2 | null {
  if (placement.piece.kind === 'stage-base') return null;
  const b = getPlacementSheetBounds(placement);
  const cx = (b.minX + b.maxX) * 0.5;
  const maxY = sheet.pageHeightMm - sheet.marginMm - sheet.bottomReserveMm;
  const belowY = b.maxY + 2.8;
  if (belowY <= maxY - 0.8) {
    return { x: cx, y: belowY };
  }
  const aboveY = b.minY - 1.8;
  if (aboveY >= 3.5) {
    return { x: cx, y: aboveY };
  }
  return null;
}

export function formatPieceCodeCaption(piece: FlatPiece2D, locale: LocaleId): string {
  const name = sanitizeWinAnsi(
    locale === 'de' && piece.labelDe ? piece.labelDe : piece.label,
    20,
  );
  return sanitizeWinAnsi(`${piece.pieceCode} · ${name}`, 26);
}

// ─────────────────────────────────────────────────────────────────────────────
// Static Print Attribution QR & Human-Readable Footer (`https://pbjloops.org/f`)
// ─────────────────────────────────────────────────────────────────────────────

export const PRINT_ATTRIBUTION_URL = 'https://pbjloops.org/f';
export const PRINT_ATTRIBUTION_LABEL = 'pbjloops.org/f';

export interface QrHorizontalRun {
  readonly row: number;
  readonly col: number;
  readonly len: number;
}

let cachedAttributionQr: { readonly matrix: QrCodeMatrix; readonly runs: readonly QrHorizontalRun[] } | null =
  null;

export function getPrintAttributionQr(): {
  readonly matrix: QrCodeMatrix;
  readonly runs: readonly QrHorizontalRun[];
} {
  if (!cachedAttributionQr) {
    const matrix = generateQrMatrix(PRINT_ATTRIBUTION_URL, 'M');
    const runs: QrHorizontalRun[] = [];
    const n = matrix.size;
    for (let r = 0; r < n; r++) {
      let c = 0;
      while (c < n) {
        if (!matrix.modules[r * n + c]) {
          c++;
          continue;
        }
        const start = c;
        while (c < n && matrix.modules[r * n + c]) {
          c++;
        }
        runs.push({ row: r, col: start, len: c - start });
      }
    }
    cachedAttributionQr = { matrix, runs };
  }
  return cachedAttributionQr;
}

function fmtAttrSvg(v: number): string {
  const r = Math.round(v * 1000) / 1000;
  return String(Object.is(r, -0) ? 0 : r);
}

/**
 * Renders a subtle vector QR code (`https://pbjloops.org/f`) + human-readable `pbjloops.org/f`
 * label into an SVG `<g id="annotations">` array. Zero external resources.
 * - `stacked`: QR centered above `pbjloops.org/f` inside `[rightXMm - boxWidthMm, rightXMm]`
 * - `inline`: `pbjloops.org/f` to the left of the compact QR, right-aligned to `rightXMm`
 */
export function renderSvgAttributionFooter(
  out: string[],
  rightXMm: number,
  topYMm: number,
  qrSizeMm: number,
  scale: number,
  colorMode: PrintColorMode,
  layout: 'stacked' | 'inline' = 'stacked',
  boxWidthMm = 14.5,
): void {
  const { matrix, runs } = getPrintAttributionQr();
  const s = (mm: number): string => fmtAttrSvg(mm * scale);
  const quiet = 1;
  const totalModules = matrix.size + quiet * 2;
  const modMm = qrSizeMm / totalModules;

  const qrXMm =
    layout === 'stacked'
      ? rightXMm - boxWidthMm * 0.5 - qrSizeMm * 0.5
      : rightXMm - qrSizeMm;
  const qrYMm = topYMm;
  const darkHex = colorMode === 'coloring-page' ? '#1A1A1A' : '#25292E';
  const labelHex = colorMode === 'coloring-page' ? '#333333' : '#525252';

  const parts: string[] = [];
  for (const run of runs) {
    const rx = qrXMm + (run.col + quiet) * modMm;
    const ry = qrYMm + (run.row + quiet) * modMm;
    const rw = run.len * modMm;
    parts.push(`M${s(rx)} ${s(ry)}h${s(rw)}v${s(modMm)}h${s(-rw)}z`);
  }

  out.push(`    <g class="foldorio-print-attribution" data-attribution-url="${PRINT_ATTRIBUTION_URL}">`);
  out.push(
    `      <rect x="${s(qrXMm)}" y="${s(qrYMm)}" width="${s(qrSizeMm)}" height="${s(qrSizeMm)}" fill="#FFFFFF" stroke="#CCCCCC" stroke-width="${s(0.14)}" />`,
  );
  if (parts.length > 0) {
    out.push(`      <path d="${parts.join('')}" fill="${darkHex}" stroke="none" />`);
  }
  if (layout === 'stacked') {
    const cx = rightXMm - boxWidthMm * 0.5;
    const ty = qrYMm + qrSizeMm + 2.3;
    out.push(
      `      <text x="${s(cx)}" y="${s(ty)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${s(4.3 / MM_TO_PT)}" fill="${labelHex}">${PRINT_ATTRIBUTION_LABEL}</text>`,
    );
  } else {
    const tx = qrXMm - 1.4;
    const ty = qrYMm + qrSizeMm * 0.5 + 0.7;
    out.push(
      `      <text x="${s(tx)}" y="${s(ty)}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="${s(4.6 / MM_TO_PT)}" fill="${labelHex}">${PRINT_ATTRIBUTION_LABEL}</text>`,
    );
  }
  out.push(`    </g>`);
}
