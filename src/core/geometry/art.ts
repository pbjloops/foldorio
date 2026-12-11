/**
 * WinAnsi Text Sanitization & ArtPrimitive -> PanelDecal Expansion (MIT License).
 */

import type {
  ArtPrimitive,
  ColorRole,
  DecalTargetPanel,
  PanelDecal,
  Polygon2D,
  Vec2,
} from '../types.ts';
import { deduplicatePolygon2D, polygonArea2D } from './vec2.ts';
import { clamp } from './vec3.ts';

const WINANSI_EXTRA_ALLOWED = new Set<number>([
  0x2013, // en dash
  0x2014, // em dash
  0x2018,
  0x2019,
  0x201c,
  0x201d,
  0x2022, // bullet
  0x2026, // ellipsis
  0x20ac, // euro
]);

export const DEFAULT_INK_STROKE_COLOR = '#25292E';
export const WARM_ESPRESSO_HEX = '#3D3028';
export const WARM_CREAM_HEX = '#FFFDF7';

export const MIN_ART_SHADE = -0.35;
export const MAX_ART_SHADE = 0.35;
export const PRINT_SAFE_MIN_L_ACCENT = 52;
export const PRINT_SAFE_MIN_L_FILL = 55;
export const BROAD_FILL_AREA_MM2 = 160;

export const COLOR_STROKE_WIDTH_MAJOR_MM = 0.34;
export const COLOR_STROKE_WIDTH_DETAIL_MM = 0.22;
export const BW_STROKE_WIDTH_MAJOR_MM = 0.38;
export const BW_STROKE_WIDTH_DETAIL_MM = 0.3;

const WARM_ESPRESSO_RGB: readonly [number, number, number] = [61, 48, 40];
const WARM_CREAM_RGB: readonly [number, number, number] = [255, 253, 247];
const CIE_EPS = 216 / 24389;
const CIE_KAPPA = 24389 / 27;

/** Parses `#RGB` or `#RRGGBB` hex string into integer-range `[r, g, b]` in `0..255`. */
export function parseHexRgb255(hex: string): readonly [number, number, number] | null {
  const cleaned = hex.trim().replace(/^#/, '');
  if (cleaned.length === 3) {
    const r = Number.parseInt(cleaned[0]! + cleaned[0]!, 16);
    const g = Number.parseInt(cleaned[1]! + cleaned[1]!, 16);
    const b = Number.parseInt(cleaned[2]! + cleaned[2]!, 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  } else if (cleaned.length === 6) {
    const r = Number.parseInt(cleaned.slice(0, 2), 16);
    const g = Number.parseInt(cleaned.slice(2, 4), 16);
    const b = Number.parseInt(cleaned.slice(4, 6), 16);
    if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
      return [r, g, b];
    }
  }
  return null;
}

/** Formats `[r, g, b]` in `0..255` into an uppercase `#RRGGBB` hex string. */
export function rgb255ToHex(r: number, g: number, b: number): string {
  const toByte = (v: number): string =>
    Math.round(clamp(v, 0, 255))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

/** Converts a normalized sRGB channel (`0..1`) into linear-light luminance space (IEC 61966-2-1). */
export function srgbChannelToLinear(c01: number): number {
  const c = clamp(c01, 0, 1);
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Computes exact CIE 1976 lightness `L*` (`0..100`, D65) from sRGB `0..255` channels. */
export function rgb255ToCieLStar(r: number, g: number, b: number): number {
  const rl = srgbChannelToLinear(r / 255);
  const gl = srgbChannelToLinear(g / 255);
  const bl = srgbChannelToLinear(b / 255);
  const y = 0.2126 * rl + 0.7152 * gl + 0.0722 * bl;
  return y > CIE_EPS ? 116 * Math.cbrt(y) - 16 : CIE_KAPPA * y;
}

/** Computes exact CIE 1976 lightness `L*` (`0..100`, D65) from a hex color string. */
export function hexToCieLStar(hex: string): number {
  const rgb = parseHexRgb255(hex);
  if (!rgb) return 55;
  return rgb255ToCieLStar(rgb[0], rgb[1], rgb[2]);
}

function blendRgb255(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  t: number,
): readonly [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

function roundedRgbLStar(rgb: readonly [number, number, number]): number {
  return rgb255ToCieLStar(
    Math.round(clamp(rgb[0], 0, 255)),
    Math.round(clamp(rgb[1], 0, 255)),
    Math.round(clamp(rgb[2], 0, 255)),
  );
}

/**
 * Deterministically shades `hex` by `shade` (clamped to `[-0.35, +0.35]`):
 * - Negative values blend toward warm espresso shadow (`#3D3028`) while respecting `minLightnessL`
 *   (default `L* >= 52` for small accents/shadows, `L* >= 55` for broad fills) so prints never curl.
 * - Positive values blend toward warm cream paper (`#FFFDF7`).
 */
export function applyColorShade(
  hex: string,
  shade: number | undefined,
  minLightnessL: number = PRINT_SAFE_MIN_L_ACCENT,
): string {
  if (shade === undefined || !Number.isFinite(shade) || Math.abs(shade) < 1e-6) {
    return hex;
  }
  const baseRgb = parseHexRgb255(hex);
  if (!baseRgb) {
    return hex;
  }

  const s = clamp(shade, MIN_ART_SHADE, MAX_ART_SHADE);
  if (s > 0) {
    const tinted = blendRgb255(baseRgb, WARM_CREAM_RGB, s);
    return rgb255ToHex(tinted[0], tinted[1], tinted[2]);
  }

  const t = -s;
  const fullShaded = blendRgb255(baseRgb, WARM_ESPRESSO_RGB, t);
  if (minLightnessL <= 0 || roundedRgbLStar(fullShaded) >= minLightnessL) {
    return rgb255ToHex(fullShaded[0], fullShaded[1], fullShaded[2]);
  }

  const baseL = roundedRgbLStar(baseRgb);
  if (baseL >= minLightnessL) {
    let lo = 0;
    let hi = t;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) * 0.5;
      const cand = blendRgb255(baseRgb, WARM_ESPRESSO_RGB, mid);
      if (roundedRgbLStar(cand) >= minLightnessL) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const safe = blendRgb255(baseRgb, WARM_ESPRESSO_RGB, lo);
    return rgb255ToHex(safe[0], safe[1], safe[2]);
  }

  // Base color is already darker than minLightnessL: lift the warm-shaded tone toward cream paper
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) * 0.5;
    const cand = blendRgb255(fullShaded, WARM_CREAM_RGB, mid);
    if (roundedRgbLStar(cand) >= minLightnessL) {
      hi = mid;
    } else {
      lo = mid;
    }
  }
  const lifted = blendRgb255(fullShaded, WARM_CREAM_RGB, hi);
  return rgb255ToHex(lifted[0], lifted[1], lifted[2]);
}

/**
 * Computes a warm storybook gouache stroke harmonized to `fillHex`:
 * - `major`: deeper warm espresso blend (`#3D3028`) for primary architectural / silhouette ink.
 * - `detail`: softer tone-on-tone darkened fill with a gentle espresso anchor for interior lines.
 */
export function computeHarmonizedStrokeColor(fillHex: string, tier: 'major' | 'detail'): string {
  const rgb = parseHexRgb255(fillHex);
  if (!rgb) {
    return WARM_ESPRESSO_HEX;
  }
  const darkened: readonly [number, number, number] = [
    rgb[0] * 0.82,
    rgb[1] * 0.82,
    rgb[2] * 0.82,
  ];
  const espressoWeight = tier === 'major' ? 0.68 : 0.35;
  const harmonized = blendRgb255(darkened, WARM_ESPRESSO_RGB, espressoWeight);
  return rgb255ToHex(harmonized[0], harmonized[1], harmonized[2]);
}

/** Clamps opacity into `(0, 1]` and omits values `>= 0.999` (fully opaque). */
export function normalizeArtOpacity(opacity: number | undefined): number | undefined {
  if (opacity === undefined || !Number.isFinite(opacity)) {
    return undefined;
  }
  const clamped = clamp(opacity, 0.01, 1);
  const rounded = Math.round(clamped * 1000) / 1000;
  return rounded >= 0.999 ? undefined : rounded;
}

/**
 * Pure-TS Chaikin corner-cutting subdivision (default 2 iterations, 0.25/0.75 ratio)
 * for closed polygons (`>= 3` pts). Convex-hull preserving so smoothed decals stay in bounds.
 */
export function smoothPolygonChaikin(points: Polygon2D, iterations = 2): Vec2[] {
  const clean = deduplicatePolygon2D(points, 1e-4);
  if (clean.length < 3 || iterations <= 0) {
    return [...clean];
  }
  const iters = Math.max(1, Math.min(4, Math.floor(iterations)));
  let current: Vec2[] = [...clean];

  for (let iter = 0; iter < iters; iter++) {
    const n = current.length;
    const next: Vec2[] = new Array(n * 2);
    for (let i = 0; i < n; i++) {
      const a = current[i]!;
      const b = current[(i + 1) % n]!;
      next[2 * i] = { x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y };
      next[2 * i + 1] = { x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y };
    }
    current = next;
  }

  const deduped = deduplicatePolygon2D(current, 0.02);
  return deduped.length >= 3 ? deduped : current;
}

function deduplicateOpenPoints(points: readonly Vec2[], eps: number): Vec2[] {
  if (points.length <= 1) return [...points];
  const epsSq = eps * eps;
  const out: Vec2[] = [points[0]!];
  const lastIdx = points.length - 1;

  for (let i = 1; i < lastIdx; i++) {
    const p = points[i]!;
    const prev = out[out.length - 1]!;
    const dx = p.x - prev.x;
    const dy = p.y - prev.y;
    if (dx * dx + dy * dy > epsSq) {
      out.push(p);
    }
  }

  const lastPt = points[lastIdx]!;
  const beforeLast = out[out.length - 1]!;
  const ldx = lastPt.x - beforeLast.x;
  const ldy = lastPt.y - beforeLast.y;
  if (out.length > 1 && ldx * ldx + ldy * ldy <= epsSq) {
    out[out.length - 1] = lastPt;
  } else if (ldx * ldx + ldy * ldy > epsSq || out.length === 1) {
    out.push(lastPt);
  }
  return out;
}

/**
 * Pure-TS endpoint-preserving Chaikin corner-cutting subdivision (default 2 iterations, 0.25/0.75 ratio)
 * for open polylines (`>= 3` pts). Preserves exact start & end points while rounding interior bends.
 */
export function smoothPolylineChaikin(points: readonly Vec2[], iterations = 2): Vec2[] {
  const clean = deduplicateOpenPoints(points, 1e-4);
  if (clean.length < 3 || iterations <= 0) {
    return [...clean];
  }
  const iters = Math.max(1, Math.min(4, Math.floor(iterations)));
  let current: Vec2[] = [...clean];

  for (let iter = 0; iter < iters; iter++) {
    const n = current.length;
    const next: Vec2[] = [current[0]!];
    for (let i = 0; i < n - 1; i++) {
      const a = current[i]!;
      const b = current[i + 1]!;
      if (i > 0) {
        next.push({ x: 0.75 * a.x + 0.25 * b.x, y: 0.75 * a.y + 0.25 * b.y });
      }
      if (i < n - 2) {
        next.push({ x: 0.25 * a.x + 0.75 * b.x, y: 0.25 * a.y + 0.75 * b.y });
      }
    }
    next.push(current[n - 1]!);
    current = next;
  }

  const deduped = deduplicateOpenPoints(current, 0.02);
  return deduped.length >= 2 ? deduped : current;
}

export function isWinAnsiCharCode(code: number): boolean {
  return (
    (code >= 0x20 && code <= 0x7e) ||
    (code >= 0xa0 && code <= 0xff) ||
    WINANSI_EXTRA_ALLOWED.has(code)
  );
}

export function isWinAnsiString(input: string): boolean {
  for (let i = 0; i < input.length; i++) {
    if (!isWinAnsiCharCode(input.charCodeAt(i))) {
      return false;
    }
  }
  return true;
}

/**
 * Sanitizes user text to clean single-line WinAnsi EN + DE characters (preserving ÄÖÜäöüß,
 * accents, digits, punctuation) and optionally clamps to `maxChars`.
 */
export function sanitizeWinAnsiText(input: string, maxChars?: number): string {
  const collapsed = input.replace(/\s+/g, ' ').trim();
  const limit = maxChars !== undefined && Number.isFinite(maxChars) ? Math.max(0, Math.floor(maxChars)) : Infinity;
  if (limit === 0) return '';
  let out = '';
  for (let i = 0; i < collapsed.length; i++) {
    const code = collapsed.charCodeAt(i);
    if (isWinAnsiCharCode(code)) {
      out += collapsed[i]!;
      if (out.length >= limit) break;
    }
  }
  return out.trim();
}

function buildRoundedRectPoints(x: number, y: number, w: number, h: number, rx?: number): Vec2[] {
  const safeW = Math.max(0, w);
  const safeH = Math.max(0, h);
  const r = rx !== undefined && rx > 0.05 ? Math.min(rx, safeW * 0.5, safeH * 0.5) : 0;
  if (r <= 0.05) {
    return [
      { x, y },
      { x: x + safeW, y },
      { x: x + safeW, y: y + safeH },
      { x, y: y + safeH },
    ];
  }

  const pts: Vec2[] = [];
  const segs = 4;
  const corners: readonly { readonly cx: number; readonly cy: number; readonly a0: number; readonly a1: number }[] = [
    { cx: x + safeW - r, cy: y + r, a0: -Math.PI * 0.5, a1: 0 },
    { cx: x + safeW - r, cy: y + safeH - r, a0: 0, a1: Math.PI * 0.5 },
    { cx: x + r, cy: y + safeH - r, a0: Math.PI * 0.5, a1: Math.PI },
    { cx: x + r, cy: y + r, a0: Math.PI, a1: Math.PI * 1.5 },
  ];
  for (const c of corners) {
    for (let i = 0; i <= segs; i++) {
      const a = c.a0 + ((c.a1 - c.a0) * i) / segs;
      pts.push({ x: c.cx + r * Math.cos(a), y: c.cy + r * Math.sin(a) });
    }
  }
  return deduplicatePolygon2D(pts, 1e-4);
}

function buildCirclePoints(cx: number, cy: number, r: number, segments = 20): Vec2[] {
  const safeR = Math.max(0.1, r);
  const pts: Vec2[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (2 * Math.PI * i) / segments;
    pts.push({ x: cx + safeR * Math.cos(a), y: cy + safeR * Math.sin(a) });
  }
  return pts;
}

function buildArchPoints(cx: number, y: number, w: number, h: number, arcSegments = 12): Vec2[] {
  const halfW = Math.max(0.1, w * 0.5);
  const safeH = Math.max(0.1, h);
  const ry = Math.min(halfW, safeH);
  const springY = y + safeH - ry;

  const pts: Vec2[] = [
    { x: cx - halfW, y },
    { x: cx + halfW, y },
  ];
  for (let i = 0; i <= arcSegments; i++) {
    const a = (Math.PI * i) / arcSegments;
    pts.push({
      x: cx + halfW * Math.cos(a),
      y: springY + ry * Math.sin(a),
    });
  }
  return deduplicatePolygon2D(pts, 1e-4);
}

/**
 * Expands a declarative catalog `ArtPrimitive` (`poly`, `rect`, `circle`, `arch`, `polyline`)
 * into a resolved `PanelDecal` with deterministic storybook gouache shading, Chaikin curve
 * smoothing, translucent opacity propagation, fill-harmonized Color-mode warm strokes
 * (`0.34 mm` major, `0.22 mm` detail), and preserved R4 B&W ink widths (`0.38 mm` / `0.30 mm`).
 */
export function expandArtPrimitiveToDecal(
  prim: ArtPrimitive,
  id: string,
  panel: DecalTargetPanel,
  palette: Readonly<Record<ColorRole, string>>,
): PanelDecal {
  const baseColor = prim.fixedHex ?? palette[prim.role] ?? '#888888';
  const opacity = normalizeArtOpacity(prim.opacity);

  if (prim.kind === 'polyline') {
    const shadedStroke = applyColorShade(baseColor, prim.shade, 0);
    const points = prim.smooth ? smoothPolylineChaikin(prim.points) : prim.points;
    const isMajor = prim.stroke === 'major';
    return {
      id,
      panel,
      points,
      fill: 'none',
      stroke: shadedStroke,
      colorStroke: shadedStroke,
      strokeTier: prim.stroke,
      strokeWidthMm: isMajor ? BW_STROKE_WIDTH_MAJOR_MM : BW_STROKE_WIDTH_DETAIL_MM,
      colorStrokeWidthMm: isMajor ? COLOR_STROKE_WIDTH_MAJOR_MM : COLOR_STROKE_WIDTH_DETAIL_MM,
      ...(opacity !== undefined ? { opacity } : {}),
      isPolyline: true,
    };
  }

  let points: readonly Vec2[];
  switch (prim.kind) {
    case 'poly':
      points = prim.smooth ? smoothPolygonChaikin(prim.points) : prim.points;
      break;
    case 'rect':
      points = buildRoundedRectPoints(prim.x, prim.y, prim.w, prim.h, prim.rx);
      break;
    case 'circle':
      points = buildCirclePoints(prim.cx, prim.cy, prim.r);
      break;
    case 'arch':
      points = buildArchPoints(prim.cx, prim.y, prim.w, prim.h);
      break;
  }

  const areaMm2 = polygonArea2D(points);
  const isBroadFill = areaMm2 >= BROAD_FILL_AREA_MM2 && (opacity === undefined || opacity >= 0.85);
  const minLightnessL = isBroadFill ? PRINT_SAFE_MIN_L_FILL : PRINT_SAFE_MIN_L_ACCENT;
  const fillHex = applyColorShade(baseColor, prim.shade, minLightnessL);

  const strokeTier = prim.stroke ?? 'detail';
  const hasStroke = strokeTier !== 'none';
  const harmonizedStroke = hasStroke ? computeHarmonizedStrokeColor(fillHex, strokeTier) : undefined;

  return {
    id,
    panel,
    points,
    fill: fillHex,
    strokeTier,
    ...(hasStroke && harmonizedStroke !== undefined
      ? {
          stroke: harmonizedStroke,
          colorStroke: harmonizedStroke,
          strokeWidthMm:
            strokeTier === 'major' ? BW_STROKE_WIDTH_MAJOR_MM : BW_STROKE_WIDTH_DETAIL_MM,
          colorStrokeWidthMm:
            strokeTier === 'major' ? COLOR_STROKE_WIDTH_MAJOR_MM : COLOR_STROKE_WIDTH_DETAIL_MM,
        }
      : {}),
    ...(prim.bwFill !== undefined ? { bwFill: prim.bwFill } : {}),
    ...(opacity !== undefined ? { opacity } : {}),
  };
}
