/**
 * WinAnsi Text Sanitization & ArtPrimitive -> PanelDecal Expansion (MIT License).
 */

import type {
  ArtPrimitive,
  ColorRole,
  DecalTargetPanel,
  PanelDecal,
  Vec2,
} from '../types.ts';
import { deduplicatePolygon2D } from './vec2.ts';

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
 * into a resolved `PanelDecal` with R4 ink stroke hierarchy (`0.38 mm` major, `0.30 mm` detail).
 */
export function expandArtPrimitiveToDecal(
  prim: ArtPrimitive,
  id: string,
  panel: DecalTargetPanel,
  palette: Readonly<Record<ColorRole, string>>,
): PanelDecal {
  const roleColor = palette[prim.role] ?? '#888888';

  if (prim.kind === 'polyline') {
    return {
      id,
      panel,
      points: prim.points,
      fill: 'none',
      stroke: roleColor,
      strokeTier: prim.stroke,
      strokeWidthMm: prim.stroke === 'major' ? 0.38 : 0.3,
      isPolyline: true,
    };
  }

  let points: readonly Vec2[];
  switch (prim.kind) {
    case 'poly':
      points = prim.points;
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

  const strokeTier = prim.stroke ?? 'detail';
  const hasStroke = strokeTier !== 'none';

  return {
    id,
    panel,
    points,
    fill: roleColor,
    strokeTier,
    ...(hasStroke
      ? {
          stroke: DEFAULT_INK_STROKE_COLOR,
          strokeWidthMm: strokeTier === 'major' ? 0.38 : 0.3,
        }
      : {}),
    ...(prim.bwFill !== undefined ? { bwFill: prim.bwFill } : {}),
  };
}
