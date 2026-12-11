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
