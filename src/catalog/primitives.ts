/**
 * Foldorio CC0-1.0 Shared Scissors-Safe Profile & Artwork Primitives
 *
 * Pure panel-local geometry & ArtPrimitive builders enforcing R3 physical craft standards:
 * - Minimum exterior feature width >= 6.0 mm (nominally >= 7.2 mm for S-scale safety)
 * - Minimum concave notch opening >= 8.0 mm & >= 60 deg
 * - Ridge crest bridge >= 14.0 mm & >= 50% width
 * - Unbraced crest height <= min(22.0 mm, deckLengthMm - 4.0 mm)
 * - Zero interior cutouts (all windows/arches/doors are printed ArtPrimitives)
 * - Closed-base A-frame standee silhouettes with >= 12.0 mm top mountain bridge
 */

import type { ArtPrimitive, ColorRole, Polygon2D, Vec2 } from '../core/types.ts';

export function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

export function pt(x: number, y: number): Vec2 {
  return { x: round2(x), y: round2(y) };
}

/**
 * Clamps a crest height so it strictly honors R3:
 * unbraced crest <= min(22 mm, deckLengthMm - 4.0 mm), leaving a safe margin.
 */
export function safeCrestHeight(desiredMm: number, deckLengthMm: number): number {
  const maxAllowed = Math.max(0, Math.min(20.0, deckLengthMm - 4.5));
  return round2(Math.max(0, Math.min(desiredMm, maxAllowed)));
}

/**
 * Returns a safe ridge width honoring R3 (>= 14 mm and >= 50% of panel width).
 */
export function safeRidgeWidth(widthMm: number, desiredRatio = 1.0): number {
  const minW = Math.min(widthMm, Math.max(15.0, widthMm * 0.55));
  return round2(Math.max(minW, Math.min(widthMm, widthMm * desiredRatio)));
}

/**
 * Maps barycentric-like coordinates (u along base crease O->A, v along ridge O->R)
 * into a V-fold wing's exact 2D panel-local frame.
 * Stay inside u >= 0, v >= 0, u + v <= 1 to remain strictly inside the wing triangle.
 */
export function vFoldWingPt(
  wingLenMm: number,
  ridgeLenMm: number,
  wingAngleDeg: number,
  uBase: number,
  vRidge: number,
): Vec2 {
  const rad = (wingAngleDeg * Math.PI) / 180;
  const rx = ridgeLenMm * Math.cos(rad);
  const ry = ridgeLenMm * Math.sin(rad);
  return pt(uBase * wingLenMm + vRidge * rx, vRidge * ry);
}

/**
 * Builds a gentle outward-bowed outer contour for a V-fold wing from A(wingLen, 0)
 * toward R(ridgeLen * cos(beta), ridgeLen * sin(beta)).
 * Returns strictly intermediate vertices (excluding A and R) so no zero-length edges occur.
 */
export function vFoldWingBowProfile(
  wingLenMm: number,
  ridgeLenMm: number,
  wingAngleDeg: number,
  bulgeRatio = 0.08,
): readonly Vec2[] {
  const rad = (wingAngleDeg * Math.PI) / 180;
  const ax = wingLenMm;
  const ay = 0;
  const rx = ridgeLenMm * Math.cos(rad);
  const ry = ridgeLenMm * Math.sin(rad);
  const dx = rx - ax;
  const dy = ry - ay;
  // Outward normal pointing away from origin O(0,0): (dy, -dx) normalized
  const len = Math.hypot(dx, dy) || 1;
  let nx = dy / len;
  let ny = -dx / len;
  // Ensure normal points away from origin (dot with midpoint > 0)
  const mx = (ax + rx) * 0.5;
  const my = (ay + ry) * 0.5;
  if (nx * mx + ny * my < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bulge = Math.min(4.5, len * bulgeRatio);
  return [
    pt(ax + dx * 0.35 + nx * bulge * 0.85, ay + dy * 0.35 + ny * bulge * 0.85),
    pt(ax + dx * 0.68 + nx * bulge * 0.9, ay + dy * 0.68 + ny * bulge * 0.9),
  ];
}

/**
 * Computes a centered crest span [left, right] along [0, widthMm] that strictly
 * preserves R3 on-ridge mountain hinge bridges (>= 14 mm and >= 50% of widthMm,
 * with >= 6 mm shoulders on each side).
 * Returns null if the panel is too narrow to host a safe die-cut crest.
 */
function computeSafeCrestSpan(widthMm: number): { left: number; right: number; span: number } | null {
  const maxSpan = Math.min(widthMm * 0.44, widthMm - 15.0);
  if (maxSpan < 8.0) {
    return null;
  }
  const span = round2(maxSpan);
  const left = round2((widthMm - span) / 2);
  const right = round2(left + span);
  return { left, right, span };
}

/**
 * Builds a scissors-safe crenellated central turret crest along x in [0, widthMm] at y = baseY + delta,
 * flanked by explicit on-ridge (y = baseY) mountain-fold hinge shoulders totaling >= 56% width & >= 15 mm.
 */
export function crenellatedTop(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
  _merlonCount = 3,
): readonly Vec2[] {
  const h = round2(Math.max(0, crestHeightMm));
  const spanInfo = computeSafeCrestSpan(widthMm);
  if (h < 2.0 || !spanInfo) {
    return [];
  }

  const { left, right, span } = spanInfo;
  const topY = round2(baseY + h);
  const bevel = round2(Math.min(2.0, span * 0.12));

  // Centered crowned battlement merlon with gentle 60°+ beveled shoulders
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + bevel, topY),
    pt(right - bevel, topY),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a gentle peaked gable or roof crest along x in [0, widthMm] at y = baseY + delta,
 * flanked by explicit on-ridge (y = baseY) mountain-fold hinge shoulders totaling >= 56% width & >= 15 mm.
 */
export function gableHouse(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
  crownWidthMm = 8,
): readonly Vec2[] {
  const h = round2(Math.max(0, crestHeightMm));
  const spanInfo = computeSafeCrestSpan(widthMm);
  if (h < 2.0 || !spanInfo) {
    return [];
  }
  const { left, right, span } = spanInfo;
  const crown = Math.min(span * 0.58, Math.max(6.2, crownWidthMm));
  const cx = widthMm / 2;
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(cx - crown / 2, baseY + h),
    pt(cx + crown / 2, baseY + h),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a gentle rounded dome crest (e.g. lighthouse lantern dome or watchtower turret)
 * at y = baseY + delta, flanked by explicit on-ridge (y = baseY) hinge shoulders.
 */
export function domeCrest(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
  _spanRatio = 0.44,
  segments = 5,
): readonly Vec2[] {
  const h = round2(Math.max(0, crestHeightMm));
  const spanInfo = computeSafeCrestSpan(widthMm);
  if (h < 2.0 || !spanInfo) {
    return [];
  }
  const { left, right, span } = spanInfo;
  const pts: Vec2[] = [pt(0, baseY), pt(left, baseY)];
  for (let i = 1; i < segments; i += 1) {
    const t = i / segments;
    const angle = Math.PI * (1 - t);
    const x = left + span * (0.5 + 0.5 * Math.cos(angle));
    const y = baseY + h * Math.sin(angle);
    pts.push(pt(x, y));
  }
  pts.push(pt(right, baseY), pt(widthMm, baseY));
  return pts;
}

/**
 * Builds a rolling wave swell crest along x in [0, widthMm] at y = baseY + delta,
 * flanked by explicit on-ridge (y = baseY) hinge shoulders totaling >= 56% width & >= 15 mm.
 */
export function scallopWave(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
  _waveCount = 2,
): readonly Vec2[] {
  const h = round2(Math.max(0, crestHeightMm));
  const spanInfo = computeSafeCrestSpan(widthMm);
  if (h < 2.0 || !spanInfo) {
    return [];
  }
  const { left, right, span } = spanInfo;
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + span * 0.24, baseY + h * 0.8),
    pt(left + span * 0.56, baseY + h),
    pt(left + span * 0.84, baseY + h * 0.72),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a layered conifer canopy peak crest at y = baseY + delta,
 * flanked by explicit on-ridge (y = baseY) hinge shoulders totaling >= 56% width & >= 15 mm.
 */
export function layeredConifer(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
): readonly Vec2[] {
  const h = round2(Math.max(0, crestHeightMm));
  const spanInfo = computeSafeCrestSpan(widthMm);
  if (h < 2.0 || !spanInfo) {
    return [];
  }
  const { left, right, span } = spanInfo;
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + span * 0.22, baseY + h * 0.72),
    pt(left + span * 0.36, baseY + h),
    pt(left + span * 0.64, baseY + h),
    pt(left + span * 0.78, baseY + h * 0.72),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a soft palm crown crest at y = baseY + delta with explicit on-ridge hinge shoulders.
 */
export function palmCrown(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
): readonly Vec2[] {
  const h = round2(Math.max(0, crestHeightMm));
  const spanInfo = computeSafeCrestSpan(widthMm);
  if (h < 2.0 || !spanInfo) {
    return [];
  }
  const { left, right, span } = spanInfo;
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + span * 0.2, baseY + h * 0.78),
    pt(left + span * 0.5, baseY + h),
    pt(left + span * 0.8, baseY + h * 0.78),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a gentle banner/arch top profile along x in [0, widthMm] at y = baseY + delta,
 * flanked by explicit on-ridge hinge shoulders.
 */
export function bannerRibbon(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
): readonly Vec2[] {
  const h = round2(Math.max(0, crestHeightMm));
  const spanInfo = computeSafeCrestSpan(widthMm);
  if (h < 1.5 || !spanInfo) {
    return [];
  }
  const { left, right, span } = spanInfo;
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + span * 0.25, baseY + h * 0.85),
    pt(left + span * 0.5, baseY + h),
    pt(left + span * 0.75, baseY + h * 0.85),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a chunky, scissors-safe A-frame standee sticker-cut silhouette in [0, widthMm] × [0, heightMm].
 * Guarantees:
 * - Full-width stable base along y = 0 from (0, 0) to (widthMm, 0)
 * - Flat top mountain bridge of width >= topBridgeWidthMm centered at y = heightMm
 * - Chunky rounded shoulders/hips with >= 6 mm features and zero narrow notches
 */
export function aFrameSilhouette(
  widthMm: number,
  heightMm: number,
  topBridgeWidthMm: number,
  shoulderRatio = 0.92,
  waistRatio = 0.88,
): Polygon2D {
  const halfW = widthMm / 2;
  const bridgeHalf = Math.min(halfW - 1.5, Math.max(6.5, topBridgeWidthMm / 2));
  const waistHalf = Math.max(bridgeHalf + 1.5, halfW * waistRatio);
  const shoulderHalf = Math.max(bridgeHalf + 1.0, halfW * shoulderRatio);

  return [
    pt(0, 0),
    pt(widthMm, 0),
    pt(halfW + waistHalf, heightMm * 0.35),
    pt(halfW + shoulderHalf, heightMm * 0.7),
    pt(halfW + bridgeHalf, heightMm),
    pt(halfW - bridgeHalf, heightMm),
    pt(halfW - shoulderHalf, heightMm * 0.7),
    pt(halfW - waistHalf, heightMm * 0.35),
  ];
}

/**
 * Builds a horizontal course of stone bricks or timber planks as clean ArtPrimitives.
 */
export function brickCourses(
  x: number,
  y: number,
  w: number,
  h: number,
  rows: number,
  cols: number,
  role: ColorRole,
): ArtPrimitive[] {
  const out: ArtPrimitive[] = [];
  if (rows <= 0 || cols <= 0 || w <= 2 || h <= 2) {
    return out;
  }
  const rowH = h / rows;
  const colW = w / cols;

  // Horizontal mortar lines
  for (let r = 1; r < rows; r += 1) {
    const ry = round2(y + r * rowH);
    out.push({
      kind: 'polyline',
      points: [pt(x, ry), pt(x + w, ry)],
      role,
      stroke: 'detail',
    });
  }

  // Staggered vertical joints
  for (let r = 0; r < rows; r += 1) {
    const y0 = round2(y + r * rowH);
    const y1 = round2(y + (r + 1) * rowH);
    const stagger = r % 2 === 1 ? colW * 0.5 : 0;
    for (let c = 1; c < cols; c += 1) {
      const vx = x + c * colW - stagger;
      if (vx > x + 1.5 && vx < x + w - 1.5) {
        out.push({
          kind: 'polyline',
          points: [pt(vx, y0), pt(vx, y1)],
          role,
          stroke: 'detail',
        });
      }
    }
  }
  return out;
}

/**
 * Builds a charming arched window or castle doorway (printed graphic, zero cutout!).
 */
export function archWindow(
  cx: number,
  y: number,
  w: number,
  h: number,
  fillRole: ColorRole,
  trimRole: ColorRole,
): ArtPrimitive[] {
  return [
    {
      kind: 'arch',
      cx: round2(cx),
      y: round2(y),
      w: round2(w),
      h: round2(h),
      role: fillRole,
      stroke: 'major',
      bwFill: 'white',
    },
    {
      kind: 'polyline',
      points: [pt(cx, y), pt(cx, y + h * 0.85)],
      role: trimRole,
      stroke: 'detail',
    },
    {
      kind: 'polyline',
      points: [pt(cx - w * 0.45, y + h * 0.45), pt(cx + w * 0.45, y + h * 0.45)],
      role: trimRole,
      stroke: 'detail',
    },
  ];
}

/**
 * Builds horizontal timber plank lines across a panel region.
 */
export function timberPlanks(
  x: number,
  y: number,
  w: number,
  h: number,
  planks: number,
  role: ColorRole,
): ArtPrimitive[] {
  const out: ArtPrimitive[] = [];
  const step = h / Math.max(1, planks);
  for (let i = 1; i < planks; i += 1) {
    const py = round2(y + i * step);
    out.push({
      kind: 'polyline',
      points: [pt(x, py), pt(x + w, py)],
      role,
      stroke: 'detail',
    });
  }
  return out;
}

/**
 * Builds a cute stylized 5-point star polygon centered at (cx, cy).
 */
export function starPolygon(cx: number, cy: number, outerR: number, innerR: number): Polygon2D {
  const pts: Vec2[] = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 2) + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(pt(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r));
  }
  return pts;
}

/**
 * Builds a smooth ellipse/oval polygon for clouds, boulders, shields, or puddles.
 */
export function ovalPolygon(cx: number, cy: number, rx: number, ry: number, steps = 14): Polygon2D {
  const pts: Vec2[] = [];
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    pts.push(pt(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry));
  }
  return pts;
}

/**
 * Builds a friendly heraldic shield polygon centered at (cx, cy).
 */
export function shieldPolygon(cx: number, cy: number, w: number, h: number): Polygon2D {
  const hw = w / 2;
  const hh = h / 2;
  return [
    pt(cx - hw, cy + hh),
    pt(cx + hw, cy + hh),
    pt(cx + hw, cy - hh * 0.15),
    pt(cx + hw * 0.6, cy - hh * 0.72),
    pt(cx, cy - hh),
    pt(cx - hw * 0.6, cy - hh * 0.72),
    pt(cx - hw, cy - hh * 0.15),
  ];
}
