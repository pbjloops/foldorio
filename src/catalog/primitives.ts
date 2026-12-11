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
 * Builds a regal stepped castle battlement crest along x in [0, widthMm] at y = baseY + delta,
 * flanked by explicit on-ridge (y = baseY) mountain-fold hinge shoulders totaling >= 56% width & >= 15 mm.
 * Strictly scissors-safe (>= 6 mm features, >= 8 mm concave openings, turns < 50°, zero interior cutouts).
 */
export function steppedBattlementCrest(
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

  // Keep flank slope in (48.6°, 49.6°) when span is tight (W = 23 mm) and <= 49.5° overall so
  // both Rule 2 (< 50° turn) and Rule 3 (span * sin(slope) >= 6.0 mm) pass with zero warnings.
  const minSafeBevel = h * 0.865;
  const maxWidthSafeBevel = span < 9.0 ? h * 0.87 : span * 0.42;
  const bevel = round2(Math.min(maxWidthSafeBevel, Math.max(minSafeBevel, span * 0.22)));

  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + bevel, baseY + h),
    pt(right - bevel, baseY + h),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a swept pagoda roof eave & ridge finial crest along x in [0, widthMm] at y = baseY + delta,
 * flanked by explicit on-ridge (y = baseY) mountain-fold hinge shoulders totaling >= 56% width & >= 15 mm.
 */
export function pagodaEaveCrest(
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
  const cx = widthMm * 0.5;

  // Wide panels (W >= 34 mm): swept flared pagoda eaves curving smoothly up to a central ridge finial
  if (span >= 15.0 && Math.hypot(span * 0.5, h) >= 8.2) {
    const eaveBevel = round2(Math.min(span * 0.36, Math.max(h * 0.72 * 0.94, span * 0.26)));
    return [
      pt(0, baseY),
      pt(left, baseY),
      pt(left + eaveBevel, baseY + h * 0.72),
      pt(cx, baseY + h),
      pt(right - eaveBevel, baseY + h * 0.72),
      pt(right, baseY),
      pt(widthMm, baseY),
    ];
  }

  // Compact upper-tier pavilions (W 23..33 mm): gently flared pagoda eave roof cap
  // Keep span * sin(slope) >= 6.05 mm on tight spans (W = 23 mm) while keeping turns < 50°
  const maxSafeBevel =
    span < 9.0
      ? Math.min(span * 0.42, h * 0.87)
      : Math.min(span * 0.44, Math.max(h * 1.05, span * 0.32));
  const eaveBevel = round2(Math.max(h * 0.865, maxSafeBevel));
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + eaveBevel, baseY + h),
    pt(right - eaveBevel, baseY + h),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds a tapered architectural bell spire or rocket nosecone crest at y = baseY + delta,
 * maintaining an apex interior angle well above the R3 scissors-safe threshold and explicit
 * on-ridge mountain-fold hinge shoulders totaling >= 56% width & >= 15 mm.
 */
export function pointedSpireCrest(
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
  const cx = widthMm * 0.5;

  // Blunt very steep spires slightly so flank slope stays scissors-safe and apex interior angle >> 45°
  if (h > span * 0.55) {
    const tipHalf = round2(Math.min(1.5, Math.max(0.8, span * 0.14)));
    return [
      pt(0, baseY),
      pt(left, baseY),
      pt(cx - tipHalf, baseY + h),
      pt(cx + tipHalf, baseY + h),
      pt(right, baseY),
      pt(widthMm, baseY),
    ];
  }

  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(cx, baseY + h),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

/**
 * Builds 4-blade storybook windmill sails with wooden spars, lattice cloth panels, cross-battens,
 * soft cast shadow (stroke:'none' + opacity < 1 for B&W hygiene), and central hub.
 * All geometry is strictly bounded within `radiusMm` of `(cx, cy)` (zero interior cutouts).
 */
export function windmillSailPrimitives(
  cx: number,
  cy: number,
  radiusMm: number,
  options?: {
    readonly bladeRole?: ColorRole;
    readonly hubRole?: ColorRole;
    readonly latticeRole?: ColorRole;
    readonly angleOffsetDeg?: number;
  },
): ArtPrimitive[] {
  const r = Math.max(3.0, radiusMm);
  const bladeRole: ColorRole = options?.bladeRole ?? 'trim';
  const hubRole: ColorRole = options?.hubRole ?? 'roof';
  const latticeRole: ColorRole = options?.latticeRole ?? 'secondary';
  const angleOffsetDeg = options?.angleOffsetDeg ?? 45;

  const out: ArtPrimitive[] = [];

  // Soft cast shadow behind hub (omitted cleanly in B&W coloring mode: stroke:'none' & opacity < 0.999)
  out.push({
    kind: 'circle',
    cx: round2(cx + r * 0.04),
    cy: round2(cy - r * 0.05),
    r: round2(Math.max(1.6, r * 0.22)),
    role: 'secondary',
    stroke: 'none',
    bwFill: 'white',
    shade: -0.22,
    opacity: 0.24,
  });

  const innerR = r * 0.24;
  const outerR = r * 0.93;
  const innerW = r * 0.18;
  const outerW = r * 0.25;

  for (let k = 0; k < 4; k += 1) {
    const rad = ((angleOffsetDeg + k * 90) * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    // Perpendicular offset for the sail cloth alongside each wooden spar
    const px = -dy;
    const py = dx;

    // Sail cloth panel attached along one side of the spar (hypot(0.93, 0.25) = 0.963 < 1.0)
    const p0 = pt(cx + dx * innerR, cy + dy * innerR);
    const p1 = pt(cx + dx * outerR, cy + dy * outerR);
    const p2 = pt(cx + dx * outerR + px * outerW, cy + dy * outerR + py * outerW);
    const p3 = pt(cx + dx * innerR + px * innerW, cy + dy * innerR + py * innerW);

    out.push({
      kind: 'poly',
      points: [p0, p1, p2, p3],
      role: bladeRole,
      stroke: 'major',
      bwFill: 'white',
    });

    // Cross-batten lattice rungs across each sail panel
    for (const frac of [0.33, 0.66]) {
      const rr = innerR + (outerR - innerR) * frac;
      const rw = innerW + (outerW - innerW) * frac;
      out.push({
        kind: 'polyline',
        points: [
          pt(cx + dx * rr, cy + dy * rr),
          pt(cx + dx * rr + px * rw, cy + dy * rr + py * rw),
        ],
        role: latticeRole,
        stroke: 'detail',
      });
    }

    // Main timber spar from hub to blade tip
    out.push({
      kind: 'polyline',
      points: [pt(cx, cy), pt(cx + dx * outerR, cy + dy * outerR)],
      role: hubRole,
      stroke: 'major',
    });
  }

  // Central wooden hub cap + accent center pin
  out.push({
    kind: 'circle',
    cx: round2(cx),
    cy: round2(cy),
    r: round2(Math.max(1.3, r * 0.17)),
    role: hubRole,
    stroke: 'major',
    bwFill: 'white',
  });
  out.push({
    kind: 'circle',
    cx: round2(cx),
    cy: round2(cy),
    r: round2(Math.max(0.55, r * 0.07)),
    role: 'accent',
    stroke: 'detail',
    bwFill: 'white',
  });

  return out;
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

// ─────────────────────────────────────────────────────────────────────────────
// Wave 12 Shared Storybook Art & R3-Safe Profile Builders (R13 / R14)
// ─────────────────────────────────────────────────────────────────────────────

function rotateOffset(x: number, y: number, cosA: number, sinA: number): Vec2 {
  return {
    x: x * cosA - y * sinA,
    y: x * sinA + y * cosA,
  };
}

function clampVal(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Builds a true concave crescent moon polygon centered at `(cx, cy)` with outer radius `outerR`.
 * Uses an exact two-circle intersection so both outer and inner arcs are crisp and every vertex
 * stays strictly within `outerR` of `(cx, cy)` (zero self-intersections).
 *
 * @param thicknessRatio Belly thickness as a fraction of `outerR` in `[0.25, 0.85]` (default `0.62`).
 * @param rotationDeg Counter-clockwise tilt in degrees (default `22` for a classic storybook tilt).
 * @param steps Arc subdivisions per side (default `12`).
 */
export function crescentMoonPolygon(
  cx: number,
  cy: number,
  outerR: number,
  thicknessRatio = 0.62,
  rotationDeg = 22,
  steps = 12,
): Polygon2D {
  const r = Math.max(1.2, outerR);
  const thick = clampVal(thicknessRatio, 0.25, 0.85);
  const segs = Math.max(6, Math.round(steps));

  // Outer arc spans from +alpha CCW through PI to 2*PI - alpha (classic C-crescent opening toward +X).
  const alpha = (50 * Math.PI) / 180;
  const xTip = r * Math.cos(alpha);
  const yTip = r * Math.sin(alpha);
  const xInner = -r * (1 - thick);

  // Unique circle passing through (xTip, +yTip), (xTip, -yTip), and (xInner, 0):
  // cInner = (r^2 - xInner^2) / (2 * (xTip - xInner)), rInner = cInner - xInner.
  const cInner = (r * r - xInner * xInner) / (2 * (xTip - xInner));
  const rInner = cInner - xInner;
  const thetaTop = Math.atan2(yTip, xTip - cInner); // in (0, PI)

  const rotRad = (rotationDeg * Math.PI) / 180;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);
  const out: Vec2[] = [];

  // 1. Outer circular arc (CCW from top horn to bottom horn)
  const outerSpan = 2 * Math.PI - 2 * alpha;
  for (let i = 0; i <= segs; i += 1) {
    const a = alpha + (outerSpan * i) / segs;
    const local = rotateOffset(r * Math.cos(a), r * Math.sin(a), cosR, sinR);
    out.push(pt(cx + local.x, cy + local.y));
  }

  // 2. Inner concave arc (bottom horn -> inner belly -> top horn, interior strictly inside outer circle)
  const innerStart = 2 * Math.PI - thetaTop;
  const innerEnd = thetaTop;
  for (let i = 1; i < segs; i += 1) {
    const a = innerStart + ((innerEnd - innerStart) * i) / segs;
    const lx = cInner + rInner * Math.cos(a);
    const ly = rInner * Math.sin(a);
    const local = rotateOffset(lx, ly, cosR, sinR);
    out.push(pt(cx + local.x, cy + local.y));
  }

  return out;
}

const MAPLE_LEAF_UNIT_POINTS: readonly (readonly [number, number])[] = [
  // Short petiole stem at bottom
  [-0.055, -0.9],
  [0.055, -0.9],
  [0.07, -0.36],
  // Lower-right basal lobe
  [0.38, -0.44],
  [0.66, -0.28],
  [0.38, -0.12],
  // Main upper-right lobe
  [0.74, -0.02],
  [0.62, 0.1],
  [0.92, 0.34],
  [0.54, 0.36],
  [0.3, 0.22],
  // Crowned central top lobe
  [0.34, 0.58],
  [0.18, 0.54],
  [0.0, 0.98],
  [-0.18, 0.54],
  [-0.34, 0.58],
  // Main upper-left lobe
  [-0.3, 0.22],
  [-0.54, 0.36],
  [-0.92, 0.34],
  [-0.62, 0.1],
  [-0.74, -0.02],
  // Lower-left basal lobe
  [-0.38, -0.12],
  [-0.66, -0.28],
  [-0.38, -0.44],
  [-0.07, -0.36],
];

/**
 * Builds an unmistakable 5-lobed autumn maple leaf polygon centered at `(cx, cy)`.
 * Every vertex stays strictly within `radius` of `(cx, cy)`.
 */
export function mapleLeafPolygon(
  cx: number,
  cy: number,
  radius: number,
  rotationDeg = 0,
): Polygon2D {
  const r = Math.max(1.5, radius);
  const rad = (rotationDeg * Math.PI) / 180;
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);

  return MAPLE_LEAF_UNIT_POINTS.map(([ux, uy]) => {
    const local = rotateOffset(ux * r, uy * r, cosR, sinR);
    return pt(cx + local.x, cy + local.y);
  });
}

export interface MapleLeafOptions {
  readonly role?: ColorRole;
  readonly veinRole?: ColorRole;
  readonly stroke?: 'major' | 'detail';
  readonly shade?: number;
  readonly rotationDeg?: number;
  readonly includeVeins?: boolean;
  readonly includeShadow?: boolean;
}

/**
 * Builds a complete 5-lobed autumn maple leaf with crisp palmate veins and optional soft shadow
 * (`stroke: 'none'` + `opacity < 0.999` so B&W Coloring-Page skips the shadow cleanly).
 */
export function mapleLeafPrimitives(
  cx: number,
  cy: number,
  radius: number,
  options?: MapleLeafOptions,
): ArtPrimitive[] {
  const r = Math.max(1.5, radius);
  const role: ColorRole = options?.role ?? 'roof';
  const veinRole: ColorRole = options?.veinRole ?? 'secondary';
  const stroke: 'major' | 'detail' = options?.stroke ?? 'major';
  const rotationDeg = options?.rotationDeg ?? 0;
  const includeVeins = options?.includeVeins ?? true;
  const includeShadow = options?.includeShadow ?? false;

  const out: ArtPrimitive[] = [];
  if (includeShadow) {
    out.push({
      kind: 'poly',
      points: mapleLeafPolygon(cx + r * 0.06, cy - r * 0.07, r * 0.96, rotationDeg),
      role: 'secondary',
      stroke: 'none',
      bwFill: 'white',
      shade: -0.22,
      opacity: 0.24,
    });
  }

  out.push({
    kind: 'poly',
    points: mapleLeafPolygon(cx, cy, r, rotationDeg),
    role,
    stroke,
    bwFill: 'white',
    ...(options?.shade !== undefined ? { shade: options.shade } : {}),
  });

  if (includeVeins) {
    const rad = (rotationDeg * Math.PI) / 180;
    const cosR = Math.cos(rad);
    const sinR = Math.sin(rad);
    const mapPt = (ux: number, uy: number): Vec2 => {
      const local = rotateOffset(ux * r, uy * r, cosR, sinR);
      return pt(cx + local.x, cy + local.y);
    };

    const veinTargets: readonly (readonly [number, number, number, number])[] = [
      [0.0, -0.34, 0.0, 0.72], // central midrib
      [0.0, -0.26, 0.62, 0.24], // upper-right lobe vein
      [0.0, -0.26, -0.62, 0.24], // upper-left lobe vein
      [0.0, -0.32, 0.42, -0.24], // basal-right vein
      [0.0, -0.32, -0.42, -0.24], // basal-left vein
    ];
    for (const [x0, y0, x1, y1] of veinTargets) {
      out.push({
        kind: 'polyline',
        points: [mapPt(x0, y0), mapPt(x1, y1)],
        role: veinRole,
        stroke: 'detail',
      });
    }
  }

  return out;
}

export interface BlossomFlowerOptions {
  readonly petalRole?: ColorRole;
  readonly centerRole?: ColorRole;
  readonly stamenRole?: ColorRole;
  readonly glowRole?: ColorRole;
  readonly rotationDeg?: number;
  readonly glow?: boolean;
  readonly notchedPetals?: boolean;
  readonly shade?: number;
}

/**
 * Builds a 5-petal sakura / spring blossom centered at `(cx, cy)` with delicate center stamens
 * and an optional soft translucent glow (`stroke: 'none'` + `opacity < 0.999` for B&W hygiene).
 * Every primitive stays strictly within `radius` of `(cx, cy)`.
 */
export function blossomFlowerPrimitives(
  cx: number,
  cy: number,
  radius: number,
  options?: BlossomFlowerOptions,
): ArtPrimitive[] {
  const r = Math.max(1.8, radius);
  const petalRole: ColorRole = options?.petalRole ?? 'roof';
  const centerRole: ColorRole = options?.centerRole ?? 'accent';
  const stamenRole: ColorRole = options?.stamenRole ?? 'secondary';
  const glowRole: ColorRole = options?.glowRole ?? petalRole;
  const baseRotDeg = options?.rotationDeg ?? 90;
  const showGlow = options?.glow ?? true;
  const notched = options?.notchedPetals ?? true;

  const out: ArtPrimitive[] = [];

  // Optional soft translucent sakura glow halo (omitted cleanly in B&W Coloring-Page)
  if (showGlow) {
    out.push({
      kind: 'circle',
      cx: round2(cx),
      cy: round2(cy),
      r: round2(r * 0.98),
      role: glowRole,
      stroke: 'none',
      bwFill: 'white',
      shade: 0.2,
      opacity: 0.28,
    });
  }

  // 5 graceful notched cherry-blossom petals
  for (let k = 0; k < 5; k += 1) {
    const angleRad = ((baseRotDeg + k * 72) * Math.PI) / 180;
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);
    const mapPetal = (u: number, v: number): Vec2 =>
      pt(cx + (u * cosA - v * sinA) * r, cy + (u * sinA + v * cosA) * r);

    const petalPoints: Vec2[] = notched
      ? [
          mapPetal(0.14, 0),
          mapPetal(0.36, -0.22),
          mapPetal(0.74, -0.31),
          mapPetal(0.94, -0.14),
          mapPetal(0.83, 0),
          mapPetal(0.94, 0.14),
          mapPetal(0.74, 0.31),
          mapPetal(0.36, 0.22),
        ]
      : [
          mapPetal(0.14, 0),
          mapPetal(0.38, -0.24),
          mapPetal(0.76, -0.29),
          mapPetal(0.95, 0),
          mapPetal(0.76, 0.29),
          mapPetal(0.38, 0.24),
        ];

    out.push({
      kind: 'poly',
      points: petalPoints,
      role: petalRole,
      stroke: 'major',
      bwFill: 'white',
      ...(options?.shade !== undefined ? { shade: options.shade } : {}),
    });
  }

  // 5 radiating stamen filaments
  for (let k = 0; k < 5; k += 1) {
    const angleRad = ((baseRotDeg + k * 72) * Math.PI) / 180;
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);
    out.push({
      kind: 'polyline',
      points: [
        pt(cx + cosA * r * 0.16, cy + sinA * r * 0.16),
        pt(cx + cosA * r * 0.44, cy + sinA * r * 0.44),
      ],
      role: stamenRole,
      stroke: 'detail',
    });
  }

  // Golden blossom center
  out.push({
    kind: 'circle',
    cx: round2(cx),
    cy: round2(cy),
    r: round2(Math.max(0.7, r * 0.22)),
    role: centerRole,
    stroke: 'detail',
    bwFill: 'white',
  });

  return out;
}

export interface FishOptions {
  readonly facing?: 'left' | 'right';
  readonly bodyRole?: ColorRole;
  readonly finRole?: ColorRole;
  readonly stripeRole?: ColorRole;
  readonly eyeRole?: ColorRole;
  readonly cheekRole?: ColorRole;
  readonly stripes?: 0 | 1 | 2 | 3;
  readonly tailStyle?: 'forked' | 'fan';
  readonly showSmile?: boolean;
}

/**
 * Builds an unmistakable storybook fish strictly bounded inside `lengthMm × heightMm` centered
 * at `(cx, cy)`: tapered body, forked or fan tail fin, dorsal/ventral/pectoral fins, configurable
 * vertical stripes, friendly eye with sparkle catchlight, soft cheek, and smile.
 */
export function fishPrimitives(
  cx: number,
  cy: number,
  lengthMm: number,
  heightMm: number,
  options?: FishOptions,
): ArtPrimitive[] {
  const len = Math.max(5.0, lengthMm);
  const h = Math.max(3.2, heightMm);
  const halfL = len * 0.5;
  const halfH = h * 0.5;
  const dir = options?.facing === 'left' ? -1 : 1;

  const bodyRole: ColorRole = options?.bodyRole ?? 'roof';
  const finRole: ColorRole = options?.finRole ?? 'accent';
  const stripeRole: ColorRole = options?.stripeRole ?? 'trim';
  const eyeRole: ColorRole = options?.eyeRole ?? 'secondary';
  const cheekRole: ColorRole = options?.cheekRole ?? 'roof';
  const stripes = options?.stripes ?? 2;
  const tailStyle = options?.tailStyle ?? 'forked';
  const showSmile = options?.showSmile ?? true;

  const fpt = (u: number, v: number): Vec2 => pt(cx + dir * u * halfL, cy + v * halfH);
  const poly = (coords: readonly (readonly [number, number])[]): Polygon2D => {
    const pts = coords.map(([u, v]) => fpt(u, v));
    return dir < 0 ? pts.reverse() : pts;
  };

  const out: ArtPrimitive[] = [];

  // 1. Dorsal fin (top sweeping fin behind body)
  out.push({
    kind: 'poly',
    points: poly([
      [-0.34, 0.32],
      [-0.18, 0.84],
      [0.08, 0.96],
      [0.32, 0.72],
      [0.36, 0.4],
    ]),
    role: finRole,
    stroke: 'major',
    bwFill: 'white',
    smooth: true,
  });
  out.push({
    kind: 'polyline',
    points: [fpt(-0.02, 0.48), fpt(0.04, 0.82)],
    role: bodyRole,
    stroke: 'detail',
  });

  // 2. Small lower ventral/anal fin
  out.push({
    kind: 'poly',
    points: poly([
      [-0.34, -0.32],
      [-0.22, -0.82],
      [0.04, -0.78],
      [0.14, -0.44],
    ]),
    role: finRole,
    stroke: 'major',
    bwFill: 'white',
    smooth: true,
  });

  // 3. Forked or fan caudal tail fin
  const tailCoords: readonly (readonly [number, number])[] =
    tailStyle === 'fan'
      ? [
          [-0.46, 0.16],
          [-0.84, 0.64],
          [-0.98, 0.24],
          [-0.98, -0.24],
          [-0.84, -0.64],
          [-0.46, -0.16],
        ]
      : [
          [-0.46, 0.14],
          [-0.98, 0.68],
          [-0.76, 0.0],
          [-0.98, -0.68],
          [-0.46, -0.14],
        ];
  out.push({
    kind: 'poly',
    points: poly(tailCoords),
    role: finRole,
    stroke: 'major',
    bwFill: 'white',
    ...(tailStyle === 'fan' ? { smooth: true } : {}),
  });
  out.push({
    kind: 'polyline',
    points: [fpt(-0.56, 0.06), fpt(-0.84, 0.34)],
    role: bodyRole,
    stroke: 'detail',
  });
  out.push({
    kind: 'polyline',
    points: [fpt(-0.56, -0.06), fpt(-0.84, -0.34)],
    role: bodyRole,
    stroke: 'detail',
  });

  // 4. Tapered plump storybook fish body
  out.push({
    kind: 'poly',
    points: poly([
      [0.96, 0.0],
      [0.82, 0.34],
      [0.52, 0.54],
      [0.14, 0.58],
      [-0.24, 0.42],
      [-0.54, 0.14],
      [-0.54, -0.14],
      [-0.24, -0.42],
      [0.14, -0.56],
      [0.52, -0.5],
      [0.82, -0.28],
    ]),
    role: bodyRole,
    stroke: 'major',
    bwFill: 'white',
    smooth: true,
  });

  // 5. Soft sunlit dorsal highlight (omitted cleanly in B&W Coloring-Page)
  out.push({
    kind: 'poly',
    points: ovalPolygon(cx + dir * 0.14 * halfL, cy + 0.28 * halfH, halfL * 0.34, halfH * 0.13, 10),
    role: bodyRole,
    stroke: 'none',
    bwFill: 'white',
    shade: 0.22,
    opacity: 0.34,
    smooth: true,
  });

  // 6. Configurable vertical reef/clownfish stripes (strictly inside body silhouette)
  const stripeBands: readonly (readonly [number, number, number])[] =
    stripes === 0
      ? []
      : stripes === 1
        ? [[0.14, 0.11, 0.46]]
        : stripes === 2
          ? [
              [0.32, 0.095, 0.45],
              [-0.08, 0.095, 0.43],
            ]
          : [
              [0.36, 0.085, 0.44],
              [0.0, 0.09, 0.46],
              [-0.32, 0.07, 0.26],
            ];
  for (const [uCenter, uHalf, vExtent] of stripeBands) {
    const curve = uHalf * 0.55;
    out.push({
      kind: 'poly',
      points: poly([
        [uCenter - uHalf, vExtent],
        [uCenter + uHalf, vExtent],
        [uCenter + uHalf + curve, 0],
        [uCenter + uHalf, -vExtent],
        [uCenter - uHalf, -vExtent],
        [uCenter - uHalf + curve, 0],
      ]),
      role: stripeRole,
      stroke: 'detail',
      bwFill: 'white',
    });
  }

  // 7. Pectoral side fin
  out.push({
    kind: 'poly',
    points: poly([
      [0.24, -0.14],
      [-0.02, -0.02],
      [-0.1, -0.34],
      [0.14, -0.32],
    ]),
    role: finRole,
    stroke: 'detail',
    bwFill: 'white',
    smooth: true,
  });

  // 8. Soft rosy cheek (omitted cleanly in B&W Coloring-Page)
  const eyeR = clampVal(Math.min(len * 0.092, h * 0.145), 0.65, 2.2);
  const cheekPt = fpt(0.56, -0.12);
  out.push({
    kind: 'circle',
    cx: cheekPt.x,
    cy: cheekPt.y,
    r: round2(Math.max(0.45, eyeR * 0.72)),
    role: cheekRole,
    stroke: 'none',
    bwFill: 'white',
    shade: -0.12,
    opacity: 0.36,
  });

  // 9. Friendly eye + pupil + white sparkle catchlight
  const eyePt = fpt(0.62, 0.14);
  out.push({
    kind: 'circle',
    cx: eyePt.x,
    cy: eyePt.y,
    r: round2(eyeR),
    role: 'trim',
    stroke: 'major',
    bwFill: 'white',
  });
  out.push({
    kind: 'circle',
    cx: round2(eyePt.x + dir * eyeR * 0.2),
    cy: eyePt.y,
    r: round2(Math.max(0.35, eyeR * 0.52)),
    role: eyeRole,
    stroke: 'detail',
    bwFill: 'white',
    shade: -0.35,
  });
  out.push({
    kind: 'circle',
    cx: round2(eyePt.x - dir * eyeR * 0.14),
    cy: round2(eyePt.y + eyeR * 0.24),
    r: round2(Math.max(0.24, eyeR * 0.25)),
    role: 'trim',
    stroke: 'none',
    bwFill: 'white',
    shade: 0.25,
    opacity: 0.9,
  });

  // 10. Gentle storybook smile
  if (showSmile) {
    out.push({
      kind: 'polyline',
      points: [fpt(0.86, -0.05), fpt(0.76, -0.14), fpt(0.66, -0.09)],
      role: eyeRole,
      stroke: 'detail',
      shade: -0.3,
      smooth: true,
    });
  }

  return out;
}

export interface KelpFrondOptions {
  readonly stalkWidthMm?: number;
  readonly swayMm?: number;
  readonly phaseDeg?: number;
  readonly bladePairs?: number;
  readonly bladeLengthMm?: number;
  readonly stalkRole?: ColorRole;
  readonly bladeRole?: ColorRole;
  readonly bladderRole?: ColorRole;
  readonly includeBladders?: boolean;
  /** Optional `[minX, maxX]` horizontal clamp so swaying kelp blades stay strictly inside panel bounds. */
  readonly clampX?: readonly [number, number];
  /** Optional `[minY, maxY]` vertical clamp so kelp tips stay strictly inside panel bounds. */
  readonly clampY?: readonly [number, number];
}

/**
 * Builds a lush filled wavy kelp stalk ribbon polygon (never a bare 1px line!) complete with
 * alternating serrated/tapered kelp blades, central veins, and golden gas air-bladders
 * (pneumatocysts) nestled at each blade base.
 */
export function kelpFrondRibbon(
  baseX: number,
  baseY: number,
  heightMm: number,
  options?: KelpFrondOptions,
): ArtPrimitive[] {
  const h = Math.max(8.0, heightMm);
  const stalkW = options?.stalkWidthMm ?? clampVal(h * 0.085, 1.5, 2.8);
  const sway = options?.swayMm ?? clampVal(h * 0.11, 1.4, 3.6);
  const phaseRad = ((options?.phaseDeg ?? 0) * Math.PI) / 180;
  const bladePairs = Math.max(2, Math.min(5, Math.round(options?.bladePairs ?? 3)));
  const bladeLen = options?.bladeLengthMm ?? clampVal(h * 0.24, 4.2, 7.6);
  const stalkRole: ColorRole = options?.stalkRole ?? 'foliage';
  const bladeRole: ColorRole = options?.bladeRole ?? 'secondary';
  const bladderRole: ColorRole = options?.bladderRole ?? 'accent';
  const includeBladders = options?.includeBladders ?? true;

  const clampPt = (x: number, y: number): Vec2 => {
    const cx = options?.clampX ? clampVal(x, options.clampX[0], options.clampX[1]) : x;
    const cy = options?.clampY ? clampVal(y, options.clampY[0], options.clampY[1]) : y;
    return pt(cx, cy);
  };

  const sampleCenter = (t: number): { readonly x: number; readonly y: number; readonly dx: number; readonly dy: number } => {
    const waveFreq = Math.PI * 1.55;
    const amp = 0.28 + 0.72 * t;
    const x = baseX + Math.sin(t * waveFreq + phaseRad) * sway * amp;
    const y = baseY + t * h;
    // Analytic tangent derivative
    const dAmp = 0.72;
    const dx =
      sway * (dAmp * Math.sin(t * waveFreq + phaseRad) + amp * waveFreq * Math.cos(t * waveFreq + phaseRad));
    const dy = h;
    const len = Math.hypot(dx, dy) || 1;
    return { x, y, dx: dx / len, dy: dy / len };
  };

  const out: ArtPrimitive[] = [];

  // 1. Alternating serrated leafy kelp blades (drawn behind/along stalk so stalk reads cohesively)
  const totalBlades = bladePairs * 2;
  const bladderPositions: Vec2[] = [];
  for (let i = 0; i < totalBlades; i += 1) {
    const frac = 0.2 + (0.68 * i) / Math.max(1, totalBlades - 1);
    const c = sampleCenter(frac);
    const side = i % 2 === 0 ? 1 : -1;
    // Scale upper blades gently smaller for natural kelp taper
    const scale = 1.05 - frac * 0.34;
    const bL = bladeLen * scale;
    const bW = bL * 0.34;
    // Sweep outward & upward at ~30 deg above horizontal
    const tiltRad = (28 + frac * 14) * (Math.PI / 180);
    const ux = side * Math.cos(tiltRad);
    const uy = Math.sin(tiltRad);
    // Normal pointing upward relative to blade axis
    const nx = -side * Math.sin(tiltRad);
    const ny = Math.cos(tiltRad);

    const bx = c.x + side * stalkW * 0.32;
    const by = c.y;
    const bpt = (u: number, v: number): Vec2 =>
      clampPt(bx + ux * (u * bL) + nx * (v * bW), by + uy * (u * bL) + ny * (v * bW));

    // Gently serrated & tapered kelp blade polygon
    const bladePoly: Vec2[] = [
      bpt(0.0, -0.1),
      bpt(0.28, -0.46),
      bpt(0.5, -0.32),
      bpt(0.74, -0.42),
      bpt(1.0, 0.04),
      bpt(0.72, 0.46),
      bpt(0.48, 0.34),
      bpt(0.24, 0.48),
      bpt(0.0, 0.1),
    ];
    out.push({
      kind: 'poly',
      points: side < 0 ? bladePoly.reverse() : bladePoly,
      role: bladeRole,
      stroke: 'major',
      bwFill: 'white',
    });
    // Crisp central leaf vein
    out.push({
      kind: 'polyline',
      points: [bpt(0.08, 0), bpt(0.84, 0.02)],
      role: stalkRole,
      stroke: 'detail',
    });

    if (includeBladders) {
      bladderPositions.push(clampPt(bx + ux * Math.max(0.7, bL * 0.11), by + uy * Math.max(0.7, bL * 0.11)));
    }
  }

  // Crowning top kelp tip blade
  const tipSample = sampleCenter(0.92);
  const tipL = bladeLen * 0.62;
  const tipW = tipL * 0.38;
  const tipPoly: Vec2[] = [
    clampPt(tipSample.x - tipW * 0.35, tipSample.y),
    clampPt(tipSample.x - tipW * 0.72, tipSample.y + tipL * 0.45),
    clampPt(tipSample.x + tipSample.dx * tipL * 0.35, tipSample.y + tipL),
    clampPt(tipSample.x + tipW * 0.72, tipSample.y + tipL * 0.45),
    clampPt(tipSample.x + tipW * 0.35, tipSample.y),
  ];
  out.push({
    kind: 'poly',
    points: tipPoly,
    role: bladeRole,
    stroke: 'major',
    bwFill: 'white',
    smooth: true,
  });

  // 2. Filled wavy kelp stalk ribbon polygon (tapered base -> tip, never a 1px bare line)
  const samples = 9;
  const rightEdge: Vec2[] = [];
  const leftEdge: Vec2[] = [];
  const centerLine: Vec2[] = [];
  for (let s = 0; s <= samples; s += 1) {
    const t = (s / samples) * 0.94;
    const c = sampleCenter(t);
    const halfW = stalkW * (0.56 - 0.34 * t);
    // Perpendicular right-hand normal of (dx, dy) is (dy, -dx)
    const rx = c.dy;
    const ry = -c.dx;
    rightEdge.push(clampPt(c.x + rx * halfW, c.y + ry * halfW));
    leftEdge.push(clampPt(c.x - rx * halfW, c.y - ry * halfW));
    if (s > 0 && s < samples) {
      centerLine.push(clampPt(c.x, c.y));
    }
  }

  out.push({
    kind: 'poly',
    points: [...rightEdge, ...leftEdge.reverse()],
    role: stalkRole,
    stroke: 'major',
    bwFill: 'white',
    smooth: true,
  });

  // Subtle sunlit rib line along stalk core
  if (centerLine.length >= 2) {
    out.push({
      kind: 'polyline',
      points: centerLine,
      role: bladeRole,
      stroke: 'detail',
      smooth: true,
    });
  }

  // 3. Golden gas air-bladders (pneumatocysts) nestled at each leaf junction
  const bladderR = round2(clampVal(h * 0.044, 0.75, 1.45));
  for (const bp of bladderPositions) {
    out.push({
      kind: 'circle',
      cx: bp.x,
      cy: bp.y,
      r: bladderR,
      role: bladderRole,
      stroke: 'detail',
      bwFill: 'white',
    });
  }

  return out;
}

/**
 * Builds an undulating R3-safe kelp-wave ridge crest profile along `x in [0, widthMm]` at `y = baseY + delta`,
 * strictly honoring `computeSafeCrestSpan` (>= 14 mm & >= 50% on-ridge mountain hinge bridge,
 * >= 6 mm exterior features, >= 8 mm & >= 60 deg concave notches).
 */
export function kelpWaveCrest(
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

  // Wide panels (W >= 36 mm -> span >= 15.8 mm): undulating twin-swell kelp crest with a broad
  // scissors-safe valley (mouth >= 8.5 mm, valley turn < 42 deg, peak interior angles >= 94 deg).
  if (span >= 15.8) {
    const x1 = left + span * 0.22;
    const xMid = left + span * 0.49;
    const x2 = left + span * 0.76;
    const h1 = h * 0.84;
    const dx1 = xMid - x1;
    const dx2 = x2 - xMid;
    const slopeLeft = Math.atan2(h1, x1 - left);
    const slopeRight = Math.atan2(h, right - x2);
    const maxTanLeft = Math.min(0.24, Math.tan(Math.max(0.05, (86 * Math.PI) / 180 - slopeLeft)));
    const maxTanRight = Math.min(0.46, Math.tan(Math.max(0.05, (86 * Math.PI) / 180 - slopeRight)));
    const hTrough = Math.max(h * 0.68, h1 - dx1 * maxTanLeft, h - dx2 * maxTanRight);

    return [
      pt(0, baseY),
      pt(left, baseY),
      pt(x1, baseY + h1),
      pt(xMid, baseY + hTrough),
      pt(x2, baseY + h),
      pt(right, baseY),
      pt(widthMm, baseY),
    ];
  }

  // Tall narrow panels (h >= span * 0.575): single kelp-tip crest where flank slopes >= 49 deg,
  // flank lengths >= 6.1 mm, apex interior angle > 42 deg, and cross-width >= 6.04 mm even at W = 23 mm.
  if (h >= span * 0.575) {
    return [
      pt(0, baseY),
      pt(left, baseY),
      pt(left + span * 0.5, baseY + h),
      pt(right, baseY),
      pt(widthMm, baseY),
    ];
  }

  // Compact panels (span 8.0..15.79 mm): keep flank slopes strictly below 50 deg (no Rule 2
  // micro-edge warning) while keeping span * sin(slope) >= 6.04 mm (Rule 3).
  if (span < 10.5) {
    const bevel = round2(Math.min(span * 0.48, h * 0.865));
    return [
      pt(0, baseY),
      pt(left, baseY),
      pt(left + bevel, baseY + h),
      pt(right - bevel, baseY + h),
      pt(right, baseY),
      pt(widthMm, baseY),
    ];
  }

  const hLeft = round2(h * 0.9);
  const bevelL = round2(Math.min(span * 0.42, hLeft * 0.88));
  const bevelR = round2(Math.min(span * 0.42, h * 0.92));
  return [
    pt(0, baseY),
    pt(left, baseY),
    pt(left + bevelL, baseY + hLeft),
    pt(right - bevelR, baseY + h),
    pt(right, baseY),
    pt(widthMm, baseY),
  ];
}

export interface LayeredCloudOptions {
  readonly fillRole?: ColorRole;
  readonly shadowRole?: ColorRole;
  readonly detailRole?: ColorRole;
  readonly includeShadow?: boolean;
  readonly includeBaseWash?: boolean;
  readonly includeDetailArcs?: boolean;
}

/**
 * Builds a multi-puff storybook cloud strictly bounded inside `widthMm × heightMm` centered
 * at `(cx, cy)`, with soft translucent base tint/shadow (`stroke: 'none'` + `opacity < 0.999`
 * so B&W Coloring-Page skips them cleanly) and a crisp unified puffy outline + detail arcs.
 */
export function layeredCloudPrimitives(
  cx: number,
  cy: number,
  widthMm: number,
  heightMm: number,
  options?: LayeredCloudOptions,
): ArtPrimitive[] {
  const w = Math.max(6.0, widthMm);
  const h = Math.max(3.6, heightMm);
  const hw = w * 0.5;
  const hh = h * 0.5;

  const fillRole: ColorRole = options?.fillRole ?? 'trim';
  const shadowRole: ColorRole = options?.shadowRole ?? 'secondary';
  const detailRole: ColorRole = options?.detailRole ?? 'secondary';
  const includeShadow = options?.includeShadow ?? true;
  const includeBaseWash = options?.includeBaseWash ?? true;
  const includeDetailArcs = options?.includeDetailArcs ?? true;

  const cpt = (u: number, v: number): Vec2 => pt(cx + u * hw, cy + v * hh);
  const out: ArtPrimitive[] = [];

  // 1. Soft translucent cast shadow beneath cloud belly (omitted cleanly in B&W Coloring-Page)
  if (includeShadow) {
    out.push({
      kind: 'poly',
      points: ovalPolygon(cx + hw * 0.04, cy - hh * 0.62, hw * 0.78, hh * 0.28, 12),
      role: shadowRole,
      stroke: 'none',
      bwFill: 'white',
      shade: -0.18,
      opacity: 0.26,
      smooth: true,
    });
  }

  // 2. Unified 4-puff storybook cloud outline (single clean closed shape — no Venn-diagram clutter in B&W!)
  const cloudContour: Vec2[] = [
    // Softly rounded flat base
    cpt(-0.74, -0.58),
    cpt(0.0, -0.62),
    cpt(0.74, -0.56),
    // Right cozy puff
    cpt(0.96, -0.34),
    cpt(0.94, 0.02),
    cpt(0.7, 0.24),
    cpt(0.54, 0.2),
    // Right-center plump puff
    cpt(0.46, 0.58),
    cpt(0.22, 0.72),
    cpt(0.04, 0.62),
    // Tall main center-left puff
    cpt(-0.14, 0.96),
    cpt(-0.44, 0.88),
    cpt(-0.56, 0.44),
    // Left puff
    cpt(-0.82, 0.42),
    cpt(-0.98, 0.1),
    cpt(-0.94, -0.32),
  ];

  out.push({
    kind: 'poly',
    points: cloudContour,
    role: fillRole,
    stroke: 'major',
    bwFill: 'white',
    smooth: true,
  });

  // 3. Soft translucent lower-cloud watercolor tint wash (omitted cleanly in B&W Coloring-Page)
  if (includeBaseWash) {
    out.push({
      kind: 'poly',
      points: [
        cpt(-0.76, -0.46),
        cpt(0.72, -0.44),
        cpt(0.8, -0.14),
        cpt(0.32, -0.06),
        cpt(-0.24, -0.02),
        cpt(-0.78, -0.16),
      ],
      role: shadowRole,
      stroke: 'none',
      bwFill: 'white',
      shade: -0.1,
      opacity: 0.28,
      smooth: true,
    });
  }

  // 4. Delicate internal puff-curl detail arcs
  if (includeDetailArcs) {
    out.push({
      kind: 'polyline',
      points: [cpt(-0.52, 0.22), cpt(-0.36, 0.34), cpt(-0.14, 0.28)],
      role: detailRole,
      stroke: 'detail',
      smooth: true,
    });
    out.push({
      kind: 'polyline',
      points: [cpt(0.14, 0.28), cpt(0.32, 0.36), cpt(0.48, 0.22)],
      role: detailRole,
      stroke: 'detail',
      smooth: true,
    });
  }

  return out;
}

export interface ConiferTreeOptions {
  readonly tiers?: 3 | 4;
  readonly foliageRole?: ColorRole;
  readonly shadeFoliageRole?: ColorRole;
  readonly trunkRole?: ColorRole;
  readonly snowCap?: boolean;
  readonly snowRole?: ColorRole;
  readonly groundShadow?: boolean;
}

/**
 * Builds a layered storybook conifer tree (trunk + 3–4 scalloped evergreen bough tiers +
 * soft bough cast shadows + optional snow-cap blankets) strictly bounded inside
 * `[cx - widthMm/2, cx + widthMm/2] × [baseY, baseY + heightMm]`.
 */
export function coniferTreePrimitives(
  cx: number,
  baseY: number,
  widthMm: number,
  heightMm: number,
  options?: ConiferTreeOptions,
): ArtPrimitive[] {
  const w = Math.max(7.0, widthMm);
  const h = Math.max(10.0, heightMm);
  const tiers: 3 | 4 = options?.tiers === 4 ? 4 : 3;
  const foliageRole: ColorRole = options?.foliageRole ?? 'foliage';
  const shadeFoliageRole: ColorRole = options?.shadeFoliageRole ?? 'secondary';
  const trunkRole: ColorRole = options?.trunkRole ?? 'accent';
  const snowCap = options?.snowCap ?? false;
  const snowRole: ColorRole = options?.snowRole ?? 'trim';
  const groundShadow = options?.groundShadow ?? false;

  const out: ArtPrimitive[] = [];

  // Optional soft ground shadow oval (omitted cleanly in B&W Coloring-Page)
  if (groundShadow) {
    out.push({
      kind: 'poly',
      points: ovalPolygon(cx, baseY + Math.min(1.2, h * 0.04), w * 0.42, Math.min(1.2, h * 0.04), 10),
      role: 'secondary',
      stroke: 'none',
      bwFill: 'white',
      shade: -0.22,
      opacity: 0.24,
      smooth: true,
    });
  }

  // 1. Sturdy slightly-tapered cedar/spruce trunk
  const trunkBotHalf = w * 0.13;
  const trunkTopHalf = w * 0.085;
  const trunkTopY = baseY + h * 0.26;
  out.push({
    kind: 'poly',
    points: [
      pt(cx - trunkBotHalf, baseY),
      pt(cx + trunkBotHalf, baseY),
      pt(cx + trunkTopHalf, trunkTopY),
      pt(cx - trunkTopHalf, trunkTopY),
    ],
    role: trunkRole,
    stroke: 'major',
    bwFill: 'white',
  });
  out.push({
    kind: 'polyline',
    points: [pt(cx, baseY + h * 0.04), pt(cx, trunkTopY - h * 0.03)],
    role: 'secondary',
    stroke: 'detail',
  });

  // 2. Stacked scalloped evergreen bough tiers (bottom -> top)
  const canopyStartY = baseY + h * 0.18;
  const canopyH = h * 0.82;
  const stepY = canopyH / (tiers + 0.55);

  for (let i = 0; i < tiers; i += 1) {
    const frac = i / Math.max(1, tiers - 1);
    const yBot = canopyStartY + i * stepY;
    const isTop = i === tiers - 1;
    const yTop = isTop ? baseY + h : yBot + stepY * 1.62;
    const hw = w * (0.5 - frac * 0.21);
    const droop = Math.min(1.4, (yTop - yBot) * 0.12);
    const role: ColorRole = i % 2 === 0 ? foliageRole : shadeFoliageRole;

    // Soft cast shadow under this tier onto the lower tier (omitted cleanly in B&W Coloring-Page)
    if (i > 0) {
      out.push({
        kind: 'poly',
        points: [
          pt(cx - hw * 0.82, yBot + droop * 0.4),
          pt(cx, yBot - droop * 0.9),
          pt(cx + hw * 0.82, yBot + droop * 0.4),
          pt(cx, yBot + droop * 1.1),
        ],
        role: foliageRole,
        stroke: 'none',
        bwFill: 'white',
        shade: -0.24,
        opacity: 0.28,
        smooth: true,
      });
    }

    // Scalloped bough skirt polygon
    out.push({
      kind: 'poly',
      points: [
        pt(cx - hw, yBot + droop),
        pt(cx - hw * 0.48, yBot),
        pt(cx, yBot + droop * 0.55),
        pt(cx + hw * 0.48, yBot),
        pt(cx + hw, yBot + droop),
        pt(cx + hw * 0.48, yBot + (yTop - yBot) * 0.52),
        pt(cx, yTop),
        pt(cx - hw * 0.48, yBot + (yTop - yBot) * 0.52),
      ],
      role,
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    });

    // Optional snow-cap blanket along each bough crown
    if (snowCap) {
      const snowBotY = yBot + (yTop - yBot) * 0.46;
      const snowHW = hw * 0.62;
      out.push({
        kind: 'poly',
        points: [
          pt(cx - snowHW, snowBotY + droop * 0.4),
          pt(cx - snowHW * 0.45, snowBotY - droop * 0.25),
          pt(cx, snowBotY + droop * 0.35),
          pt(cx + snowHW * 0.45, snowBotY - droop * 0.25),
          pt(cx + snowHW, snowBotY + droop * 0.4),
          pt(cx, yTop - 0.15),
        ],
        role: snowRole,
        stroke: 'detail',
        bwFill: 'white',
        smooth: true,
      });
    }
  }

  // Sunlit crown glint highlight (omitted cleanly in B&W Coloring-Page)
  const topStart = canopyStartY + (tiers - 1) * stepY;
  out.push({
    kind: 'poly',
    points: [
      pt(cx - w * 0.12, topStart + (baseY + h - topStart) * 0.35),
      pt(cx, baseY + h - 0.5),
      pt(cx + w * 0.06, topStart + (baseY + h - topStart) * 0.35),
    ],
    role: snowCap ? snowRole : shadeFoliageRole,
    stroke: 'none',
    bwFill: 'white',
    shade: 0.22,
    opacity: 0.32,
  });

  return out;
}

export type CharacterMouthStyle = 'smile' | 'cat' | 'beak' | 'snout' | 'open' | 'none';

// ─────────────────────────────────────────────────────────────────────────────
// Inclusive Storybook Skin Tones (L* >= 58) & Standee Backdrop Pastels (L* >= 78)
// ─────────────────────────────────────────────────────────────────────────────

/** Inclusive print-safe (`L* >= 58`) storybook skin tones for `ArtPrimitive.fixedHex`. */
export const SKIN_PEACH = '#f4d5bc';
export const SKIN_HONEY = '#e8be96';
export const SKIN_CARAMEL = '#d4a27c';
export const SKIN_CHESTNUT = '#bd8a68';

export interface StandeeBackdropSwatch {
  readonly id: string;
  readonly hex: string;
  readonly labelEn: string;
  readonly labelDe: string;
}

/** Default warm-cream standee card backdrop (`L* >= 95`). */
export const DEFAULT_STANDEE_BACKDROP_HEX = '#faf5e8';

/** Curated print-safe (`L* >= 78`) pastel backdrop swatches for A-frame standees. */
export const STANDEE_BACKDROP_SWATCHES: readonly StandeeBackdropSwatch[] = [
  {
    id: 'warm-cream',
    hex: '#faf5e8',
    labelEn: 'Warm Cream',
    labelDe: 'Warmes Creme',
  },
  {
    id: 'sky-mist',
    hex: '#d8ebf6',
    labelEn: 'Sky Mist',
    labelDe: 'Himmelblau',
  },
  {
    id: 'meadow-mint',
    hex: '#d9eedf',
    labelEn: 'Meadow Mint',
    labelDe: 'Wiesenminze',
  },
  {
    id: 'blossom-blush',
    hex: '#f7dce2',
    labelEn: 'Blossom Blush',
    labelDe: 'Blütenrosa',
  },
  {
    id: 'sunbeam-butter',
    hex: '#f9ecc6',
    labelEn: 'Sunbeam Butter',
    labelDe: 'Sonnengelb',
  },
  {
    id: 'lavender-cloud',
    hex: '#e5ddf4',
    labelEn: 'Lavender Cloud',
    labelDe: 'Lavendelwolke',
  },
  {
    id: 'apricot-sand',
    hex: '#f5e2cc',
    labelEn: 'Apricot Sand',
    labelDe: 'Aprikosensand',
  },
];

const DEFAULT_FACE_PUPIL_HEX = '#3c2e26';
const DEFAULT_FACE_SCLERA_HEX = '#fffdf9';
const DEFAULT_FACE_CHEEK_HEX = '#f0a49e';
const DEFAULT_FACE_SMILE_HEX = '#6b3f36';

export interface CharacterFaceOptions {
  readonly eyeRole?: ColorRole;
  readonly scleraRole?: ColorRole;
  readonly cheekRole?: ColorRole;
  readonly mouthRole?: ColorRole;
  readonly snoutRole?: ColorRole;
  /** Fixed hex for pupils, brows, happy-eyes & snout nose (default espresso `'#3c2e26'`; pass `null` to follow `eyeRole`). */
  readonly eyeHex?: string | null;
  /** Fixed hex for sclera & sparkle catchlight (default warm white `'#fffdf9'`; pass `null` to follow `scleraRole`). */
  readonly scleraHex?: string | null;
  /** Fixed hex for soft rosy cheeks (default `'#f0a49e'`; pass `null` to follow `cheekRole`). */
  readonly cheekHex?: string | null;
  /** Fixed hex for smiles/open/cat mouths & snout grins (default `'#6b3f36'`; pass `null` to follow `mouthRole`). For `'beak'`, only applied when explicitly specified. */
  readonly mouthHex?: string | null;
  /** Optional fixed hex for animal muzzle oval in `'snout'` mode (defaults to `snoutRole`). */
  readonly snoutHex?: string | null;
  readonly cheekOpacity?: number;
  readonly mouthStyle?: CharacterMouthStyle;
  readonly eyeStyle?: 'round' | 'happy' | 'wide';
  readonly eyeSpacingRatio?: number;
  readonly eyeYOffsetRatio?: number;
  readonly showCheeks?: boolean;
  readonly showSparkle?: boolean;
  readonly showBrows?: boolean;
  readonly eyeCount?: 2 | 3;
}

/**
 * Builds a charming, cohesive storybook character face centered at `(cx, cy)` within `faceRadiusMm`:
 * warm espresso pupils (`#3c2e26`), crisp white sclera & sparkle catchlights (`#fffdf9`),
 * soft rosy cheeks (`#f0a49e`, `stroke: 'none'`, `opacity: 0.42` so B&W Coloring-Page skips them cleanly),
 * and warm smiles (`#6b3f36`) locked via `fixedHex` so faces stay friendly under every swatch palette.
 */
export function characterFacePrimitives(
  cx: number,
  cy: number,
  faceRadiusMm: number,
  options?: CharacterFaceOptions,
): ArtPrimitive[] {
  const r = Math.max(2.4, faceRadiusMm);
  const eyeRole: ColorRole = options?.eyeRole ?? 'secondary';
  const scleraRole: ColorRole = options?.scleraRole ?? 'trim';
  const cheekRole: ColorRole = options?.cheekRole ?? 'roof';
  const mouthRole: ColorRole = options?.mouthRole ?? 'roof';
  const snoutRole: ColorRole = options?.snoutRole ?? 'trim';
  const eyeHex = options?.eyeHex === undefined ? DEFAULT_FACE_PUPIL_HEX : options.eyeHex;
  const scleraHex = options?.scleraHex === undefined ? DEFAULT_FACE_SCLERA_HEX : options.scleraHex;
  const cheekHex = options?.cheekHex === undefined ? DEFAULT_FACE_CHEEK_HEX : options.cheekHex;
  const mouthHex = options?.mouthHex === undefined ? DEFAULT_FACE_SMILE_HEX : options.mouthHex;
  const explicitBeakHex = typeof options?.mouthHex === 'string' ? options.mouthHex : undefined;
  const snoutHex = typeof options?.snoutHex === 'string' ? options.snoutHex : undefined;
  const cheekOpacity = clampVal(options?.cheekOpacity ?? 0.42, 0.05, 0.95);
  const mouthStyle: CharacterMouthStyle = options?.mouthStyle ?? 'smile';
  const eyeStyle = options?.eyeStyle ?? 'round';
  const eyeSpacing = r * (options?.eyeSpacingRatio ?? 0.4);
  const eyeY = cy + r * (options?.eyeYOffsetRatio ?? 0.14);
  const showCheeks = options?.showCheeks ?? true;
  const showSparkle = options?.showSparkle ?? true;
  const showBrows = options?.showBrows ?? false;
  const eyeCount: 2 | 3 = options?.eyeCount === 3 ? 3 : 2;

  const out: ArtPrimitive[] = [];

  // 1. Soft rosy cheeks (MUST use stroke:'none' + opacity < 0.999 so B&W omits cleanly!)
  if (showCheeks) {
    const cheekR = round2(clampVal(r * 0.21, 0.7, 2.0));
    const cheekX = r * 0.56;
    const cheekY = round2(cy - r * 0.14);
    const cheekColorFields = cheekHex ? { fixedHex: cheekHex } : { shade: 0.06 };
    out.push(
      {
        kind: 'circle',
        cx: round2(cx - cheekX),
        cy: cheekY,
        r: cheekR,
        role: cheekRole,
        ...cheekColorFields,
        stroke: 'none',
        bwFill: 'white',
        opacity: cheekOpacity,
      },
      {
        kind: 'circle',
        cx: round2(cx + cheekX),
        cy: cheekY,
        r: cheekR,
        role: cheekRole,
        ...cheekColorFields,
        stroke: 'none',
        bwFill: 'white',
        opacity: cheekOpacity,
      },
    );
  }

  // 2. Eyes (2 eyes, or 3 for Friendly Alien)
  const eyeCenters: Vec2[] =
    eyeCount === 3
      ? [
          pt(cx - eyeSpacing * 1.05, eyeY - r * 0.04),
          pt(cx, eyeY + r * 0.22),
          pt(cx + eyeSpacing * 1.05, eyeY - r * 0.04),
        ]
      : [pt(cx - eyeSpacing, eyeY), pt(cx + eyeSpacing, eyeY)];

  const baseEyeR = clampVal(r * (eyeStyle === 'wide' ? 0.22 : 0.175), 0.75, 2.2);

  for (const ep of eyeCenters) {
    if (eyeStyle === 'happy') {
      out.push({
        kind: 'polyline',
        points: [
          pt(ep.x - baseEyeR * 1.05, ep.y - baseEyeR * 0.18),
          pt(ep.x, ep.y + baseEyeR * 0.55),
          pt(ep.x + baseEyeR * 1.05, ep.y - baseEyeR * 0.18),
        ],
        role: eyeRole,
        ...(eyeHex ? { fixedHex: eyeHex } : { shade: -0.32 }),
        stroke: 'major',
        smooth: true,
      });
    } else {
      // Crisp white sclera / eye contour
      out.push({
        kind: 'circle',
        cx: ep.x,
        cy: ep.y,
        r: round2(baseEyeR),
        role: scleraRole,
        ...(scleraHex ? { fixedHex: scleraHex } : {}),
        stroke: 'major',
        bwFill: 'white',
      });
      // Warm espresso storybook pupil (omit shade when fixedHex is set so dark espresso stays crisp)
      out.push({
        kind: 'circle',
        cx: ep.x,
        cy: round2(ep.y - baseEyeR * 0.04),
        r: round2(Math.max(0.4, baseEyeR * 0.56)),
        role: eyeRole,
        ...(eyeHex ? { fixedHex: eyeHex } : { shade: -0.35 }),
        stroke: 'detail',
        bwFill: 'white',
      });
      // Glossy white sparkle catchlight (skipped cleanly in B&W Coloring-Page)
      if (showSparkle) {
        out.push({
          kind: 'circle',
          cx: round2(ep.x - baseEyeR * 0.24),
          cy: round2(ep.y + baseEyeR * 0.26),
          r: round2(Math.max(0.24, baseEyeR * 0.26)),
          role: scleraRole,
          ...(scleraHex ? { fixedHex: scleraHex } : { shade: 0.25 }),
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.92,
        });
      }
    }

    if (showBrows) {
      out.push({
        kind: 'polyline',
        points: [
          pt(ep.x - baseEyeR * 0.85, ep.y + baseEyeR * 1.35),
          pt(ep.x, ep.y + baseEyeR * 1.55),
          pt(ep.x + baseEyeR * 0.85, ep.y + baseEyeR * 1.35),
        ],
        role: eyeRole,
        ...(eyeHex ? { fixedHex: eyeHex } : { shade: -0.25 }),
        stroke: 'detail',
        smooth: true,
      });
    }
  }

  // 3. Mouth / beak / snout variants
  if (mouthStyle === 'smile') {
    out.push({
      kind: 'polyline',
      points: [
        pt(cx - r * 0.3, cy - r * 0.22),
        pt(cx, cy - r * 0.38),
        pt(cx + r * 0.3, cy - r * 0.22),
      ],
      role: mouthRole,
      ...(mouthHex ? { fixedHex: mouthHex } : { shade: -0.22 }),
      stroke: 'detail',
      smooth: true,
    });
  } else if (mouthStyle === 'open') {
    out.push({
      kind: 'poly',
      points: [
        pt(cx - r * 0.28, cy - r * 0.2),
        pt(cx + r * 0.28, cy - r * 0.2),
        pt(cx + r * 0.18, cy - r * 0.44),
        pt(cx, cy - r * 0.48),
        pt(cx - r * 0.18, cy - r * 0.44),
      ],
      role: mouthRole,
      ...(mouthHex ? { fixedHex: mouthHex } : {}),
      stroke: 'detail',
      bwFill: 'white',
      smooth: true,
    });
  } else if (mouthStyle === 'cat') {
    // Tiny cute triangular button nose + warm 'w' smile
    out.push({
      kind: 'poly',
      points: [
        pt(cx - r * 0.14, cy - r * 0.08),
        pt(cx + r * 0.14, cy - r * 0.08),
        pt(cx, cy - r * 0.22),
      ],
      role: mouthRole,
      ...(mouthHex ? { fixedHex: mouthHex } : {}),
      stroke: 'detail',
      bwFill: 'white',
    });
    out.push({
      kind: 'polyline',
      points: [
        pt(cx - r * 0.3, cy - r * 0.26),
        pt(cx - r * 0.14, cy - r * 0.38),
        pt(cx, cy - r * 0.24),
        pt(cx + r * 0.14, cy - r * 0.38),
        pt(cx + r * 0.3, cy - r * 0.26),
      ],
      role: eyeRole,
      ...(mouthHex ? { fixedHex: mouthHex } : { shade: -0.25 }),
      stroke: 'detail',
      smooth: true,
    });
  } else if (mouthStyle === 'beak') {
    out.push({
      kind: 'poly',
      points: [
        pt(cx, cy + r * 0.04),
        pt(cx + r * 0.24, cy - r * 0.14),
        pt(cx, cy - r * 0.4),
        pt(cx - r * 0.24, cy - r * 0.14),
      ],
      role: mouthRole,
      ...(explicitBeakHex ? { fixedHex: explicitBeakHex } : {}),
      stroke: 'major',
      bwFill: 'white',
    });
    out.push({
      kind: 'polyline',
      points: [pt(cx - r * 0.18, cy - r * 0.16), pt(cx + r * 0.18, cy - r * 0.16)],
      role: eyeRole,
      ...(eyeHex ? { fixedHex: eyeHex } : { shade: -0.25 }),
      stroke: 'detail',
    });
  } else if (mouthStyle === 'snout') {
    // Cozy rounded animal muzzle + espresso button nose + warm friendly grin
    out.push({
      kind: 'poly',
      points: ovalPolygon(cx, cy - r * 0.28, r * 0.44, r * 0.32, 12),
      role: snoutRole,
      ...(snoutHex ? { fixedHex: snoutHex } : {}),
      stroke: 'detail',
      bwFill: 'white',
      smooth: true,
    });
    out.push({
      kind: 'poly',
      points: ovalPolygon(cx, cy - r * 0.16, r * 0.18, r * 0.12, 10),
      role: eyeRole,
      ...(eyeHex ? { fixedHex: eyeHex } : { shade: -0.32 }),
      stroke: 'detail',
      bwFill: 'white',
    });
    out.push({
      kind: 'polyline',
      points: [
        pt(cx - r * 0.22, cy - r * 0.34),
        pt(cx, cy - r * 0.44),
        pt(cx + r * 0.22, cy - r * 0.34),
      ],
      role: eyeRole,
      ...(mouthHex ? { fixedHex: mouthHex } : { shade: -0.25 }),
      stroke: 'detail',
      smooth: true,
    });
  }

  return out;
}

export type BridgeRailingCrestStyle =
  | 'arch'
  | 'battlement'
  | 'gable'
  | 'chamfer'
  | 'timber'
  | 'wave'
  | 'crystal'
  | 'bollard';

/**
 * Builds a tailored, strictly R3 scissors-safe `topProfile` for any `cross-bridge` panel
 * (`x in [0, widthMm]`, endpoints anchored exactly at `(0, baseY)` and `(widthMm, baseY)` so
 * dual-stage side glue-tab hinges keep full `>= 20 mm` height).
 * Guarantees >= 6 mm exterior features, >= 8 mm & >= 60 deg concave notches, and 0 interior cutouts.
 */
export function bridgeRailingCrest(
  widthMm: number,
  baseY: number,
  crestHeightMm: number,
  style: BridgeRailingCrestStyle,
): readonly Vec2[] {
  const w = round2(Math.max(12, widthMm));
  const h = round2(clampVal(crestHeightMm, 0, Math.min(8.0, w * 0.22)));
  if (h < 1.8) {
    return [pt(0, baseY), pt(w, baseY)];
  }

  if (style === 'arch') {
    const segs = 6;
    const pts: Vec2[] = [pt(0, baseY)];
    for (let i = 1; i < segs; i += 1) {
      const t = i / segs;
      const angle = Math.PI * t;
      pts.push(pt(w * t, baseY + h * Math.sin(angle)));
    }
    pts.push(pt(w, baseY));
    return pts;
  }

  if (style === 'gable') {
    const crown = Math.min(w * 0.24, Math.max(4.0, w * 0.14));
    const cx = w * 0.5;
    return [
      pt(0, baseY),
      pt(cx - crown * 0.5, baseY + h),
      pt(cx + crown * 0.5, baseY + h),
      pt(w, baseY),
    ];
  }

  if (style === 'timber') {
    return [
      pt(0, baseY),
      pt(w * 0.16, baseY + h * 0.62),
      pt(w * 0.36, baseY + h),
      pt(w * 0.64, baseY + h),
      pt(w * 0.84, baseY + h * 0.62),
      pt(w, baseY),
    ];
  }

  if (style === 'crystal') {
    return [
      pt(0, baseY),
      pt(w * 0.22, baseY + h * 0.64),
      pt(w * 0.46, baseY + h),
      pt(w * 0.74, baseY + h * 0.72),
      pt(w, baseY),
    ];
  }

  if (style === 'wave') {
    if (w >= 34) {
      const x1 = w * 0.26;
      const xMid = w * 0.54;
      const x2 = w * 0.78;
      const h1 = h * 0.96;
      const h2 = h * 0.88;
      // Keep central trough gentle (reflex turn < 40 deg, mouth >= 17 mm)
      const hDip = Math.max(h * 0.56, h1 - (xMid - x1) * 0.25, h2 - (x2 - xMid) * 0.25);
      return [
        pt(0, baseY),
        pt(x1, baseY + h1),
        pt(xMid, baseY + hDip),
        pt(x2, baseY + h2),
        pt(w, baseY),
      ];
    }
    return [
      pt(0, baseY),
      pt(w * 0.32, baseY + h),
      pt(w * 0.68, baseY + h * 0.78),
      pt(w, baseY),
    ];
  }

  if (style === 'battlement') {
    const shoulder = Math.max(6.5, w * 0.2);
    // Keep bevel slope <= 44 deg so every turn is strictly < 50 deg
    const bevel = Math.max(h * 1.08, 3.8);
    if (w - 2 * (shoulder + bevel) >= 7.0) {
      return [
        pt(0, baseY),
        pt(shoulder, baseY),
        pt(shoulder + bevel, baseY + h),
        pt(w - shoulder - bevel, baseY + h),
        pt(w - shoulder, baseY),
        pt(w, baseY),
      ];
    }
  }

  if (style === 'bollard') {
    // Twin harbor pier bollards framing a wide flat center railing (>= 9.5 mm wide)
    const riseX = Math.max(h * 1.15, w * 0.14);
    const capEndX = riseX + Math.max(3.6, w * 0.08);
    const dipX = capEndX + Math.max(h * 0.75, w * 0.1);
    if (w - 2 * dipX >= 9.5) {
      return [
        pt(0, baseY),
        pt(riseX, baseY + h),
        pt(capEndX, baseY + h),
        pt(dipX, baseY + h * 0.42),
        pt(w - dipX, baseY + h * 0.42),
        pt(w - capEndX, baseY + h),
        pt(w - riseX, baseY + h),
        pt(w, baseY),
      ];
    }
  }

  // Default / 'chamfer' (also safe fallback for narrow battlement/bollard spans)
  const bevel = Math.min(w * 0.28, Math.max(h * 1.15, 4.5));
  return [
    pt(0, baseY),
    pt(bevel, baseY + h),
    pt(w - bevel, baseY + h),
    pt(w, baseY),
  ];
}

export interface StandeeStickerBackingOptions {
  readonly shoulderRatio?: number;
  readonly waistRatio?: number;
  readonly haloRole?: ColorRole;
  readonly shadowRole?: ColorRole;
  /** Optional subtle translucent inner halo glow behind the character (default `false` so `StandeeCharacter.backgroundColor` shows edge-to-edge). */
  readonly includeHalo?: boolean;
  /** Optional fixed hex for the subtle inner halo glow (default `'#fffdf9'`). */
  readonly haloFixedHex?: string;
  /** Optional opacity for the subtle inner halo glow (default `0.24`, clamped `< 0.99` for B&W Coloring-Page skip). */
  readonly haloOpacity?: number;
  readonly includeGroundShadow?: boolean;
  readonly groundShadowYRatio?: number;
  /** Optional opacity for the grounded feet shadow oval (default `0.24`, clamped `< 0.99` for B&W Coloring-Page skip). */
  readonly shadowOpacity?: number;
}

/**
 * Builds the soft grounded contact shadow oval (`opacity: 0.24`) and an optional subtle
 * translucent inner halo glow (`fixedHex: '#fffdf9'`, `opacity: 0.24`) for A-frame standee
 * front/back panels.
 *
 * The card itself renders `StandeeCharacter.backgroundColor` cleanly edge-to-edge (no opaque
 * full-card cover polygon). Both overlays use `stroke: 'none'` + `opacity < 0.999` + `bwFill: 'white'`
 * so B&W Coloring-Page mode omits them cleanly. Every vertex stays strictly inside
 * `aFrameSilhouette(widthMm, heightMm, topBridgeWidthMm, ...)`.
 */
export function standeeStickerBacking(
  widthMm: number,
  heightMm: number,
  topBridgeWidthMm: number,
  options?: StandeeStickerBackingOptions,
): ArtPrimitive[] {
  const w = Math.max(12, widthMm);
  const h = Math.max(16, heightMm);
  const shoulderRatio = options?.shoulderRatio ?? 0.92;
  const waistRatio = options?.waistRatio ?? 0.88;
  const haloRole: ColorRole = options?.haloRole ?? 'trim';
  const shadowRole: ColorRole = options?.shadowRole ?? 'secondary';
  const includeHalo = options?.includeHalo ?? false;
  const haloFixedHex = options?.haloFixedHex ?? '#fffdf9';
  const haloOpacity = clampVal(options?.haloOpacity ?? 0.24, 0.05, 0.95);
  const includeGroundShadow = options?.includeGroundShadow ?? true;
  const shadowYRatio = options?.groundShadowYRatio ?? 0.085;
  const shadowOpacity = clampVal(options?.shadowOpacity ?? 0.24, 0.05, 0.95);

  const out: ArtPrimitive[] = [];

  if (includeHalo) {
    const outer = aFrameSilhouette(w, h, topBridgeWidthMm, shoulderRatio, waistRatio);
    const cx = w * 0.5;
    const cy = h * 0.5;
    // Shrink strictly inward toward centroid so the subtle glow frames the character inside the pastel card backdrop
    const scaleX = Math.max(0.68, Math.min(0.82, (w - 4.4) / w));
    const scaleY = Math.max(0.72, Math.min(0.82, (h - 4.8) / h));
    const insetPoly: Vec2[] = outer.map((p) =>
      pt(cx + (p.x - cx) * scaleX, cy + (p.y - cy) * scaleY),
    );
    out.push({
      kind: 'poly',
      points: insetPoly,
      role: haloRole,
      fixedHex: haloFixedHex,
      stroke: 'none',
      bwFill: 'white',
      opacity: haloOpacity,
      smooth: true,
    });
  }

  if (includeGroundShadow) {
    const ry = round2(clampVal(h * 0.042, 1.0, 1.8));
    const sy = round2(Math.max(ry + 0.9, h * shadowYRatio));
    const rx = round2(Math.min(w * 0.31, (w - 4.0) * 0.45));
    out.push({
      kind: 'poly',
      points: ovalPolygon(w * 0.5, sy, rx, ry, 12),
      role: shadowRole,
      stroke: 'none',
      bwFill: 'white',
      shade: -0.22,
      opacity: shadowOpacity,
      smooth: true,
    });
  }

  return out;
}
