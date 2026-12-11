import type {
  AABB2D,
  CompiledScene,
  CrossBridgeMechanism,
  CustomAssetSpec,
  FlatCaption2D,
  FlatCustomArtwork2D,
  FlatFillPolygon2D,
  FlatPath2D,
  FlatPiece2D,
  GlueTab2D,
  GlueZone2D,
  LocaleId,
  PanelDecal,
  ParallelStageMechanism,
  Polygon2D,
  ResolvedStandee,
  Segment2D,
  Vec2,
  VFoldMechanism,
} from '../types.ts';
import { DEFAULT_STANDEE_BACKGROUND_COLOR, SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import {
  degToRad,
  vec2Add,
  vec2Distance,
  vec2Dot,
  vec2Length,
  vec2Normalize,
  vec2Scale,
  vec2Sub,
} from '../geometry/index.ts';

const SQRT3 = Math.sqrt(3);
const TAN_BEVEL = Math.tan(degToRad(SCISSORS_SAFE_CONSTANTS.TAB_BEVEL_DEG));
const DEFAULT_BLEED_MM = SCISSORS_SAFE_CONSTANTS.BLEED_MM;
const RIDGE_ON_LINE_TOL_MM = 0.25;

// ─────────────────────────────────────────────────────────────────────────────
// Pure 2D Geometry Utilities (Self-contained for pure-core unfold)
// ─────────────────────────────────────────────────────────────────────────────

export function add2(a: Vec2, b: Vec2): Vec2 {
  return vec2Add(a, b);
}

export function sub2(a: Vec2, b: Vec2): Vec2 {
  return vec2Sub(a, b);
}

export function scale2(v: Vec2, s: number): Vec2 {
  return vec2Scale(v, s);
}

export function dot2(a: Vec2, b: Vec2): number {
  return vec2Dot(a, b);
}

export function norm2(v: Vec2): number {
  return vec2Length(v);
}

export function dist2(a: Vec2, b: Vec2): number {
  return vec2Distance(a, b);
}

export function normalize2(v: Vec2, fallback: Vec2 = { x: 1, y: 0 }): Vec2 {
  const len = norm2(v);
  return len > 1e-9 ? scale2(v, 1 / len) : fallback;
}

export function midpoint2(a: Vec2, b: Vec2): Vec2 {
  return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
}

export function computeBounds2D(points: readonly Vec2[]): AABB2D {
  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

export function signedArea2D(poly: Polygon2D): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum * 0.5;
}

export function deduplicatePolygon2D(pts: readonly Vec2[], eps = 1e-4): Vec2[] {
  const out: Vec2[] = [];
  for (const p of pts) {
    const prev = out[out.length - 1];
    if (!prev || dist2(prev, p) > eps) {
      out.push(p);
    }
  }
  while (out.length > 1 && dist2(out[0]!, out[out.length - 1]!) <= eps) {
    out.pop();
  }
  return out;
}

function deduplicateOpenPolyline(pts: readonly Vec2[], eps = 1e-4): Vec2[] {
  const out: Vec2[] = [];
  for (const p of pts) {
    const prev = out[out.length - 1];
    if (!prev || dist2(prev, p) > eps) {
      out.push(p);
    }
  }
  return out;
}

function distPointToSegment2D(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) return dist2(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function pointInPolygonLocal(p: Vec2, poly: Polygon2D): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if ((a.y > p.y) !== (b.y > p.y) && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

function intersectLines2D(p1: Vec2, d1: Vec2, p2: Vec2, d2: Vec2): Vec2 | null {
  const denom = d1.x * d2.y - d1.y * d2.x;
  if (Math.abs(denom) <= 1e-9) return null;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const t = (dx * d2.y - dy * d2.x) / denom;
  return { x: p1.x + d1.x * t, y: p1.y + d1.y * t };
}

/**
 * Expands ONLY outer cut edges (`isOuterCutEdge[i] === true`) of a simple polygon outward by
 * `bleedMm`, leaving fold hinges and internal crease edges unexpanded so color bleed never
 * contaminates bare white glue tabs or crosses fold seams.
 */
export function computeOuterCutBleedPolygon(
  vertices: readonly Vec2[],
  isOuterCutEdge: readonly boolean[],
  bleedMm: number,
): Polygon2D {
  if (bleedMm <= 1e-6 || vertices.length < 3) {
    return vertices;
  }

  const cleanVerts: Vec2[] = [];
  const cleanFlags: boolean[] = [];
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i]!;
    const b = vertices[(i + 1) % vertices.length]!;
    if (dist2(a, b) > 1e-6) {
      cleanVerts.push(a);
      cleanFlags.push(Boolean(isOuterCutEdge[i]));
    }
  }

  const n = cleanVerts.length;
  if (n < 3) return vertices;

  const area = signedArea2D(cleanVerts);
  if (Math.abs(area) < 1e-6) return vertices;
  const outwardSign = area > 0 ? 1 : -1;

  interface OffsetEdge {
    readonly p: Vec2;
    readonly u: Vec2;
    readonly normal: Vec2;
    readonly offset: number;
  }

  const edges: OffsetEdge[] = [];
  for (let i = 0; i < n; i++) {
    const a = cleanVerts[i]!;
    const b = cleanVerts[(i + 1) % n]!;
    const u = vec2Normalize(sub2(b, a));
    const normal: Vec2 = { x: outwardSign * u.y, y: -outwardSign * u.x };
    const offset = cleanFlags[i]! ? bleedMm : 0;
    edges.push({
      p: add2(a, scale2(normal, offset)),
      u,
      normal,
      offset,
    });
  }

  const result: Vec2[] = [];
  const maxMiterDist = bleedMm * 2.4;

  for (let i = 0; i < n; i++) {
    const v = cleanVerts[i]!;
    const prev = edges[(i - 1 + n) % n]!;
    const curr = edges[i]!;

    if (prev.offset === 0 && curr.offset === 0) {
      result.push(v);
      continue;
    }

    const inter = intersectLines2D(prev.p, prev.u, curr.p, curr.u);
    if (inter === null) {
      if (prev.offset === curr.offset) {
        result.push(add2(v, scale2(curr.normal, curr.offset)));
      } else {
        result.push(add2(v, scale2(prev.normal, prev.offset)));
        result.push(add2(v, scale2(curr.normal, curr.offset)));
      }
      continue;
    }

    const d = dist2(inter, v);
    if (d <= maxMiterDist) {
      result.push(inter);
    } else if (prev.offset > 0 && curr.offset > 0) {
      const bisector = normalize2(add2(prev.normal, curr.normal), prev.normal);
      const capOrigin = add2(v, scale2(bisector, bleedMm * 1.8));
      const capTangent: Vec2 = { x: -bisector.y, y: bisector.x };
      const c1 = intersectLines2D(prev.p, prev.u, capOrigin, capTangent);
      const c2 = intersectLines2D(curr.p, curr.u, capOrigin, capTangent);
      result.push(c1 ?? add2(v, scale2(prev.normal, prev.offset)));
      result.push(c2 ?? add2(v, scale2(curr.normal, curr.offset)));
    } else {
      const zeroEdge = prev.offset === 0 ? prev : curr;
      const cutEdge = prev.offset > 0 ? prev : curr;
      const dir = prev.offset === 0 ? zeroEdge.u : scale2(zeroEdge.u, -1);
      const along = dot2(sub2(inter, v), dir);
      if (along > maxMiterDist) {
        const clampedOnZero = add2(v, scale2(dir, maxMiterDist));
        const cutCorner = add2(clampedOnZero, scale2(cutEdge.normal, cutEdge.offset));
        if (prev.offset === 0) {
          result.push(clampedOnZero, cutCorner);
        } else {
          result.push(cutCorner, clampedOnZero);
        }
      } else {
        result.push(inter);
      }
    }
  }

  return deduplicatePolygon2D(result);
}

// ─────────────────────────────────────────────────────────────────────────────
// Beveled Trapezoidal Glue Tabs & Spine-Guarded Setbacks (R3 Constants)
// ─────────────────────────────────────────────────────────────────────────────

export interface SpineGuardedTabParams {
  readonly depthMm: number;
  readonly startBevelMm: number;
  readonly endBevelMm: number;
}

export interface BuiltTabGeometry {
  readonly polygon: readonly [Vec2, Vec2, Vec2, Vec2];
  readonly hingeSegment: Segment2D;
  readonly outerCutPoints: readonly [Vec2, Vec2, Vec2, Vec2];
  readonly labelPos: Vec2;
  readonly depthMm: number;
  readonly startBevelMm: number;
  readonly endBevelMm: number;
}

export function computeParallelStageTabParams(
  hingeLengthMm: number,
  requestedDepthMm: number,
): SpineGuardedTabParams {
  const maxSafeDepth = hingeLengthMm > 0 ? Math.max(0.5, 0.35 * hingeLengthMm * SQRT3) : 0.5;
  const depthMm = Math.min(requestedDepthMm, maxSafeDepth);
  const bevel = Math.min(depthMm * TAN_BEVEL, hingeLengthMm * 0.48);
  return { depthMm, startBevelMm: bevel, endBevelMm: bevel };
}

export function computeSpineGuardedVFoldTabParams(
  hingeLengthMm: number,
  wingAngleDeg: number,
  baseAngleDeg: number,
  foldDirection: 'inward' | 'outward',
  requestedDepthMm: number,
  spineClearanceMm: number = SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM,
): SpineGuardedTabParams {
  const maxSafeDepth = hingeLengthMm > 0 ? Math.max(0.5, 0.35 * hingeLengthMm * SQRT3) : 0.5;
  let depth = Math.min(requestedDepthMm, maxSafeDepth);

  const dirSign = foldDirection === 'outward' ? -1 : 1;
  const betaRad = degToRad(wingAngleDeg);
  const alphaRad = degToRad(baseAngleDeg);
  const sinB = Math.sin(betaRad);
  const cosB = Math.cos(betaRad);
  const sinA = Math.sin(alphaRad);
  const cosA = Math.cos(alphaRad);

  const nV = -dirSign * cosA;
  const maxStartBevel = hingeLengthMm * 0.44;

  if (nV < -1e-6 && sinA > 1e-6) {
    const maxDepthForSpine = (maxStartBevel * sinA - spineClearanceMm) / -nV;
    if (depth > maxDepthForSpine) {
      depth = Math.max(2.0, Math.min(depth, maxDepthForSpine));
    }
  }

  let requiredBevel = depth * TAN_BEVEL;

  // Guard 1: flat-net symmetry axis clearance against wing angle beta
  const rawFlatX = -depth * cosB - requiredBevel * sinB;
  if (rawFlatX > -1.0 && sinB > 1e-6) {
    requiredBevel = Math.max(requiredBevel, (1.0 - depth * cosB) / sinB);
  }

  // Guard 2: folded-wing apex V-notch clearance against wing angle beta
  if (sinB > 1e-6) {
    requiredBevel = Math.max(requiredBevel, (depth * cosB + spineClearanceMm) / sinB);
  }

  // Guard 3: spine / parent-hinge clearance against base crease angle alpha
  if (nV < -1e-6 && sinA > 1e-6) {
    requiredBevel = Math.max(requiredBevel, (depth * -nV + spineClearanceMm) / sinA);
  }

  const startBevelMm = Math.min(requiredBevel, maxStartBevel);
  const endBevelMm = Math.min(depth * TAN_BEVEL, hingeLengthMm * 0.48);

  return { depthMm: depth, startBevelMm, endBevelMm };
}

export function computeVFoldTabSetbackLocal(
  hingeLengthMm: number,
  baseAngleDeg: number,
  foldDirection: 'inward' | 'outward',
  params: SpineGuardedTabParams,
  spineClearanceMm: number = SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM,
): number {
  const dirSign = foldDirection === 'outward' ? -1 : 1;
  const alphaRad = degToRad(baseAngleDeg);
  const sinA = Math.sin(alphaRad);
  const cosA = Math.cos(alphaRad);
  const nV = -dirSign * cosA;
  if (nV >= -1e-6) return 0;
  return Math.max(
    0,
    Math.min(
      spineClearanceMm / Math.max(sinA, 0.2),
      params.startBevelMm * 0.9,
      hingeLengthMm * 0.28,
    ),
  );
}

function buildTrapezoidTab2D(
  origin: Vec2,
  tangent: Vec2,
  normal: Vec2,
  lengthMm: number,
  params: SpineGuardedTabParams,
): {
  readonly p0: Vec2;
  readonly p1: Vec2;
  readonly q0: Vec2;
  readonly q1: Vec2;
  readonly polygon: readonly [Vec2, Vec2, Vec2, Vec2];
  readonly labelPos: Vec2;
} {
  const p0 = origin;
  const p1 = add2(origin, scale2(tangent, lengthMm));
  const q0 = add2(
    add2(origin, scale2(tangent, params.startBevelMm)),
    scale2(normal, params.depthMm),
  );
  const q1 = add2(
    add2(origin, scale2(tangent, lengthMm - params.endBevelMm)),
    scale2(normal, params.depthMm),
  );
  const polygon: readonly [Vec2, Vec2, Vec2, Vec2] = [p0, p1, q1, q0];
  const midInner = midpoint2(p0, p1);
  const midOuter = midpoint2(q0, q1);
  const labelPos = midpoint2(midInner, midOuter);
  return { p0, p1, q0, q1, polygon, labelPos };
}

export function buildTabFromParams(
  p0: Vec2,
  p1: Vec2,
  outwardUnitNormal: Vec2,
  params: SpineGuardedTabParams,
): BuiltTabGeometry {
  const diff = sub2(p1, p0);
  const length = norm2(diff);
  const tangent = length > 1e-9 ? scale2(diff, 1 / length) : { x: 1, y: 0 };
  const clampedParams: SpineGuardedTabParams = {
    depthMm: params.depthMm,
    startBevelMm: Math.min(params.startBevelMm, length * 0.48),
    endBevelMm: Math.min(params.endBevelMm, length * 0.48),
  };
  const trap = buildTrapezoidTab2D(p0, tangent, outwardUnitNormal, length, clampedParams);

  return {
    polygon: trap.polygon,
    hingeSegment: { start: trap.p0, end: trap.p1 },
    outerCutPoints: [trap.p0, trap.q0, trap.q1, trap.p1],
    labelPos: trap.labelPos,
    depthMm: clampedParams.depthMm,
    startBevelMm: clampedParams.startBevelMm,
    endBevelMm: clampedParams.endBevelMm,
  };
}

export function buildSlotPolygon(
  slotStart: Vec2,
  slotEnd: Vec2,
  outwardUnitNormal: Vec2,
  depthMm: number,
  startBevelMm: number,
  endBevelMm: number,
): { readonly polygon: readonly [Vec2, Vec2, Vec2, Vec2]; readonly labelPos: Vec2 } {
  const diff = sub2(slotEnd, slotStart);
  const length = norm2(diff);
  const tangent = length > 1e-9 ? scale2(diff, 1 / length) : { x: 1, y: 0 };
  const trap = buildTrapezoidTab2D(slotStart, tangent, outwardUnitNormal, length, {
    depthMm,
    startBevelMm: Math.min(startBevelMm, length * 0.48),
    endBevelMm: Math.min(endBevelMm, length * 0.48),
  });
  return {
    polygon: trap.polygon,
    labelPos: trap.labelPos,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Piece Normalization & Shared Helpers
// ─────────────────────────────────────────────────────────────────────────────

export interface UnfoldPieceOptions {
  readonly locale?: LocaleId;
  readonly bleedMm?: number;
  readonly pieceCode?: string;
}

export interface UnfoldedPieceInternal {
  readonly piece: FlatPiece2D;
  readonly normOffset: Vec2;
}

function collectPiecePoints(
  cutOutlines: readonly Polygon2D[],
  paths: readonly FlatPath2D[],
  tabs: readonly GlueTab2D[],
): Vec2[] {
  const pts: Vec2[] = [];
  for (const poly of cutOutlines) {
    for (const p of poly) pts.push(p);
  }
  for (const path of paths) {
    for (const p of path.points) pts.push(p);
  }
  for (const tab of tabs) {
    for (const p of tab.polygon) pts.push(p);
    pts.push(tab.hingeSegment.start, tab.hingeSegment.end, tab.labelPos);
  }
  return pts;
}

function translatePoint(p: Vec2, dx: number, dy: number): Vec2 {
  return { x: p.x + dx, y: p.y + dy };
}

function normalizePieceToOrigin(
  id: string,
  objectId: string,
  kind: FlatPiece2D['kind'],
  label: string,
  labelDe: string | undefined,
  pieceCode: string,
  cutOutlines: readonly Polygon2D[],
  paths: readonly FlatPath2D[],
  glueTabs: readonly GlueTab2D[],
  fillPolygons: readonly FlatFillPolygon2D[],
  glueZones: readonly GlueZone2D[] = [],
  customArtworks?: readonly FlatCustomArtwork2D[],
): UnfoldedPieceInternal {
  const rawBounds = computeBounds2D(collectPiecePoints(cutOutlines, paths, glueTabs));
  const dx = -rawBounds.minX;
  const dy = -rawBounds.minY;

  const normOutlines = cutOutlines.map((poly) => poly.map((p) => translatePoint(p, dx, dy)));
  const normPaths = paths.map((path) => ({
    ...path,
    points: path.points.map((p) => translatePoint(p, dx, dy)),
  }));
  const normTabs = glueTabs.map((tab) => ({
    ...tab,
    polygon: tab.polygon.map((p) => translatePoint(p, dx, dy)),
    hingeSegment: {
      start: translatePoint(tab.hingeSegment.start, dx, dy),
      end: translatePoint(tab.hingeSegment.end, dx, dy),
    },
    labelPos: translatePoint(tab.labelPos, dx, dy),
    ...(tab.targetPage === 'self'
      ? {
          slotSegment: {
            start: translatePoint(tab.slotSegment.start, dx, dy),
            end: translatePoint(tab.slotSegment.end, dx, dy),
          },
          ...(tab.slotPolygon
            ? { slotPolygon: tab.slotPolygon.map((p) => translatePoint(p, dx, dy)) }
            : {}),
          slotLabelPos: translatePoint(tab.slotLabelPos, dx, dy),
        }
      : {}),
  }));
  const normZones = glueZones.map((z) => ({
    ...z,
    polygon: z.polygon.map((p) => translatePoint(p, dx, dy)),
    hingeSegment: {
      start: translatePoint(z.hingeSegment.start, dx, dy),
      end: translatePoint(z.hingeSegment.end, dx, dy),
    },
    labelPos: translatePoint(z.labelPos, dx, dy),
  }));
  const normFills = fillPolygons.map((fp) => ({
    ...fp,
    points: fp.points.map((p) => translatePoint(p, dx, dy)),
    ...(fp.bleedPoints !== undefined
      ? { bleedPoints: fp.bleedPoints.map((p) => translatePoint(p, dx, dy)) }
      : {}),
  }));
  const normCustomArtworks: FlatCustomArtwork2D[] | undefined =
    customArtworks && customArtworks.length > 0
      ? customArtworks.map((art) => ({
          ...art,
          rectMm: {
            minX: art.rectMm.minX + dx,
            minY: art.rectMm.minY + dy,
            maxX: art.rectMm.maxX + dx,
            maxY: art.rectMm.maxY + dy,
          },
          clipPolygonMm: art.clipPolygonMm.map((p) => translatePoint(p, dx, dy)),
        }))
      : undefined;

  const widthMm = rawBounds.maxX - rawBounds.minX;
  const heightMm = rawBounds.maxY - rawBounds.minY;

  const piece: FlatPiece2D = {
    id,
    objectId,
    kind,
    label,
    ...(labelDe !== undefined ? { labelDe } : {}),
    pieceCode,
    widthMm,
    heightMm,
    cutOutlines: normOutlines,
    paths: normPaths,
    glueTabs: normTabs,
    fillPolygons: normFills,
    glueZones: normZones,
    ...(normCustomArtworks !== undefined ? { customArtworks: normCustomArtworks } : {}),
    bounds: {
      minX: 0,
      minY: 0,
      maxX: widthMm,
      maxY: heightMm,
    },
  };

  return { piece, normOffset: { x: dx, y: dy } };
}

function mapDecalToFillPolygon(decal: PanelDecal, mappedPoints: readonly Vec2[]): FlatFillPolygon2D {
  return {
    points: mappedPoints,
    fill: decal.fill,
    ...(decal.stroke !== undefined ? { stroke: decal.stroke } : {}),
    ...(decal.colorStroke !== undefined ? { colorStroke: decal.colorStroke } : {}),
    ...(decal.strokeWidthMm !== undefined ? { strokeWidthMm: decal.strokeWidthMm } : {}),
    ...(decal.colorStrokeWidthMm !== undefined
      ? { colorStrokeWidthMm: decal.colorStrokeWidthMm }
      : {}),
    ...(decal.strokeTier !== undefined ? { strokeTier: decal.strokeTier } : {}),
    ...(decal.bwFill !== undefined ? { bwFill: decal.bwFill } : {}),
    ...(decal.opacity !== undefined ? { opacity: decal.opacity } : {}),
    ...(decal.isPolyline !== undefined ? { isPolyline: decal.isPolyline } : {}),
    layer: 'decal',
  };
}

function resolveRequestedTabDepth(scene: CompiledScene): number {
  return Math.max(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM, scene.paperStock.minTabWidthMm);
}

function resolveSpineClearance(scene: CompiledScene): number {
  return Math.max(SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM, scene.paperStock.minClearanceMm);
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. V-Fold Unfolder
// ─────────────────────────────────────────────────────────────────────────────

export function unfoldVFoldInternal(
  vfold: VFoldMechanism,
  scene: CompiledScene,
  startTabNumber: number,
  options: UnfoldPieceOptions = {},
): UnfoldedPieceInternal {
  const W = scene.document.stage.widthMm;
  const H = scene.document.stage.heightMm;
  const bleedMm = options.bleedMm ?? DEFAULT_BLEED_MM;
  const requestedTabDepth = resolveRequestedTabDepth(scene);
  const spineClearanceMm = resolveSpineClearance(scene);

  const betaF = degToRad(vfold.frontWingAngleDeg);
  const betaB = degToRad(vfold.backWingAngleDeg);

  // Shared central ridge along +Y: O=(0,0) -> R=(0, ridgeLengthMm).
  // Front wing on left (-X); Back wing on right (+X).
  const exF: Vec2 = { x: -Math.sin(betaF), y: Math.cos(betaF) };
  const eyF: Vec2 = { x: Math.cos(betaF), y: Math.sin(betaF) };

  const exB: Vec2 = { x: Math.sin(betaB), y: Math.cos(betaB) };
  const eyB: Vec2 = { x: -Math.cos(betaB), y: Math.sin(betaB) };

  const origin: Vec2 = { x: 0, y: 0 };
  const ridgeTip: Vec2 = { x: 0, y: vfold.ridgeLengthMm };
  const frontTip = scale2(exF, vfold.frontWingLengthMm);
  const backTip = scale2(exB, vfold.backWingLengthMm);

  const frontProfilePts: Vec2[] = (vfold.frontProfile ?? []).map((p) =>
    add2(scale2(exF, p.x), scale2(eyF, p.y)),
  );
  const backProfilePts: Vec2[] = (vfold.backProfile ?? []).map((p) =>
    add2(scale2(exB, p.x), scale2(eyB, p.y)),
  );

  const frontTabNormal: Vec2 = scale2(eyF, -1);
  const backTabNormal: Vec2 = scale2(eyB, -1);

  const frontTabParams = computeSpineGuardedVFoldTabParams(
    vfold.frontWingLengthMm,
    vfold.frontWingAngleDeg,
    vfold.frontAngleDeg,
    vfold.foldDirection,
    requestedTabDepth,
    spineClearanceMm,
  );
  const backTabParams = computeSpineGuardedVFoldTabParams(
    vfold.backWingLengthMm,
    vfold.backWingAngleDeg,
    vfold.backAngleDeg,
    vfold.foldDirection,
    requestedTabDepth,
    spineClearanceMm,
  );

  const frontSetback = computeVFoldTabSetbackLocal(
    vfold.frontWingLengthMm,
    vfold.frontAngleDeg,
    vfold.foldDirection,
    frontTabParams,
    spineClearanceMm,
  );
  const backSetback = computeVFoldTabSetbackLocal(
    vfold.backWingLengthMm,
    vfold.backAngleDeg,
    vfold.foldDirection,
    backTabParams,
    spineClearanceMm,
  );

  const frontTabStart = scale2(exF, frontSetback);
  const backTabStart = scale2(exB, backSetback);

  const frontTabGeom = buildTabFromParams(frontTabStart, frontTip, frontTabNormal, {
    depthMm: frontTabParams.depthMm,
    startBevelMm: Math.max(0.5, frontTabParams.startBevelMm - frontSetback),
    endBevelMm: frontTabParams.endBevelMm,
  });
  const backTabGeom = buildTabFromParams(backTabStart, backTip, backTabNormal, {
    depthMm: backTabParams.depthMm,
    startBevelMm: Math.max(0.5, backTabParams.startBevelMm - backSetback),
    endBevelMm: backTabParams.endBevelMm,
  });

  // Default stage-base target glue slots (re-mapped in Pass 2 if mounted on a parent).
  const spineCenter: Vec2 = { x: W / 2 + vfold.apexXMm, y: H / 2 };
  const alphaF = degToRad(vfold.frontAngleDeg);
  const alphaB = degToRad(vfold.backAngleDeg);

  const frontHingeDir: Vec2 = {
    x: vfold.direction * Math.cos(alphaF),
    y: Math.sin(alphaF),
  };
  const backHingeDir: Vec2 = {
    x: vfold.direction * Math.cos(alphaB),
    y: -Math.sin(alphaB),
  };

  const frontSlotStart = add2(spineCenter, scale2(frontHingeDir, frontSetback));
  const frontSlotEnd = add2(spineCenter, scale2(frontHingeDir, vfold.frontWingLengthMm));
  const backSlotStart = add2(spineCenter, scale2(backHingeDir, backSetback));
  const backSlotEnd = add2(spineCenter, scale2(backHingeDir, vfold.backWingLengthMm));

  const frontOutNormal: Vec2 =
    vfold.foldDirection === 'inward'
      ? { x: vfold.direction * Math.sin(alphaF), y: -Math.cos(alphaF) }
      : { x: -vfold.direction * Math.sin(alphaF), y: Math.cos(alphaF) };
  const backOutNormal: Vec2 =
    vfold.foldDirection === 'inward'
      ? { x: vfold.direction * Math.sin(alphaB), y: Math.cos(alphaB) }
      : { x: -vfold.direction * Math.sin(alphaB), y: -Math.cos(alphaB) };

  const frontSlot = buildSlotPolygon(
    frontSlotStart,
    frontSlotEnd,
    frontOutNormal,
    frontTabGeom.depthMm,
    frontTabGeom.startBevelMm,
    frontTabGeom.endBevelMm,
  );
  const backSlot = buildSlotPolygon(
    backSlotStart,
    backSlotEnd,
    backOutNormal,
    backTabGeom.depthMm,
    backTabGeom.startBevelMm,
    backTabGeom.endBevelMm,
  );

  const glueTabs: GlueTab2D[] = [
    {
      tabNumber: startTabNumber,
      objectId: vfold.id,
      targetPage: 'front',
      targetPieceId: 'stage-base',
      polygon: frontTabGeom.polygon,
      hingeSegment: frontTabGeom.hingeSegment,
      labelPos: frontTabGeom.labelPos,
      slotSegment: { start: frontSlotStart, end: frontSlotEnd },
      slotPolygon: frontSlot.polygon,
      slotLabelPos: frontSlot.labelPos,
    },
    {
      tabNumber: startTabNumber + 1,
      objectId: vfold.id,
      targetPage: 'back',
      targetPieceId: 'stage-base',
      polygon: backTabGeom.polygon,
      hingeSegment: backTabGeom.hingeSegment,
      labelPos: backTabGeom.labelPos,
      slotSegment: { start: backSlotStart, end: backSlotEnd },
      slotPolygon: backSlot.polygon,
      slotLabelPos: backSlot.labelPos,
    },
  ];

  // Panel fill polygons & outer-cut-only 1.5 mm bleed
  const frontWingPoly: Vec2[] = [origin, frontTip, ...frontProfilePts, ridgeTip];
  const frontWingFlags: boolean[] = [
    false, // valley hinge
    ...Array.from({ length: frontProfilePts.length + 1 }, () => true), // outer cut
    false, // mountain ridge
  ];

  const revBackProfiles = backProfilePts.slice().reverse();
  const backWingPoly: Vec2[] = [origin, ridgeTip, ...revBackProfiles, backTip];
  const backWingFlags: boolean[] = [
    false, // mountain ridge
    ...Array.from({ length: revBackProfiles.length + 1 }, () => true), // outer cut
    false, // valley hinge
  ];

  const fillPolygons: FlatFillPolygon2D[] = [
    {
      points: frontWingPoly,
      bleedPoints: computeOuterCutBleedPolygon(frontWingPoly, frontWingFlags, bleedMm),
      fill: vfold.color,
      layer: 'panel',
    },
    {
      points: backWingPoly,
      bleedPoints: computeOuterCutBleedPolygon(backWingPoly, backWingFlags, bleedMm),
      fill: vfold.secondaryColor ?? vfold.color,
      layer: 'panel',
    },
  ];

  for (const decal of vfold.decals ?? []) {
    const isFront = decal.panel === 'v-front-wing';
    const isBack = decal.panel === 'v-back-wing';
    if (!isFront && !isBack) continue;
    const ex = isFront ? exF : exB;
    const ey = isFront ? eyF : eyB;
    const mappedPts = decal.points.map((pt) =>
      add2(origin, add2(scale2(ex, pt.x), scale2(ey, pt.y))),
    );
    fillPolygons.push(mapDecalToFillPolygon(decal, mappedPts));
  }

  const perimeter: Vec2[] = [
    origin,
    ...frontTabGeom.outerCutPoints,
    ...frontProfilePts,
    ridgeTip,
    ...revBackProfiles,
    ...backTabGeom.outerCutPoints.slice().reverse(),
  ];

  const wingOuterPolyline: Vec2[] = [
    frontTip,
    ...frontProfilePts,
    ridgeTip,
    ...revBackProfiles,
    backTip,
  ];

  const paths: FlatPath2D[] = [
    { kind: 'cut', points: wingOuterPolyline, closed: false },
    { kind: 'tab-cut', points: frontTabGeom.outerCutPoints, closed: false },
    { kind: 'tab-cut', points: backTabGeom.outerCutPoints, closed: false },
    { kind: 'mountain', points: [origin, ridgeTip], closed: false },
    { kind: 'valley', points: [frontTabStart, frontTip], closed: false },
    { kind: 'valley', points: [backTabStart, backTip], closed: false },
  ];

  return normalizePieceToOrigin(
    `piece-${vfold.id}`,
    vfold.id,
    'popup',
    vfold.name,
    vfold.nameDe,
    options.pieceCode ?? 'P1',
    [deduplicatePolygon2D(perimeter)],
    paths,
    glueTabs,
    fillPolygons,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Parallel-Stage Unfolder (with Die-Cut Ridge Crests & Inward/Outward Tabs)
// ─────────────────────────────────────────────────────────────────────────────

interface RidgeCrestPartition {
  readonly mountainSegments: readonly Segment2D[];
  readonly crestCutPolylines: readonly (readonly Vec2[])[];
}

function buildStagePanelPolyLocal(
  stage: ParallelStageMechanism,
  panel: 'riser' | 'deck',
  includeRidgeCrest: boolean,
): Vec2[] {
  const w = stage.widthMm;
  const rw =
    stage.ridgeWidthMm !== undefined &&
    Number.isFinite(stage.ridgeWidthMm) &&
    stage.ridgeWidthMm > 0
      ? stage.ridgeWidthMm
      : w;
  const inset = (w - rw) * 0.5;
  const len = panel === 'riser' ? stage.riserLengthMm : stage.deckLengthMm;
  const leftProfile = panel === 'riser' ? stage.riserLeftProfile : stage.deckLeftProfile;
  const rightProfile = panel === 'riser' ? stage.riserRightProfile : stage.deckRightProfile;

  const crestPts =
    panel === 'riser' &&
    includeRidgeCrest &&
    stage.ridgeCrestProfile &&
    stage.ridgeCrestProfile.length > 0
      ? [...stage.ridgeCrestProfile].reverse()
      : [];

  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    ...(rightProfile ?? []),
    { x: w - inset, y: len },
    ...crestPts,
    { x: inset, y: len },
    ...[...(leftProfile ?? [])].reverse(),
  ];
}

function clipPolylineOutsidePolygon2D(chain: readonly Vec2[], maskPoly: Polygon2D): Vec2[][] {
  if (chain.length < 2 || maskPoly.length < 3) {
    return chain.length >= 2 ? [[...chain]] : [];
  }

  const isStrictlyInside = (p: Vec2): boolean => {
    for (let i = 0; i < maskPoly.length; i++) {
      const a = maskPoly[i]!;
      const b = maskPoly[(i + 1) % maskPoly.length]!;
      if (distPointToSegment2D(p, a, b) <= 0.05) return false;
    }
    return pointInPolygonLocal(p, maskPoly);
  };

  const out: Vec2[][] = [];
  let active: Vec2[] = [];
  const flush = (): void => {
    if (active.length >= 2) out.push(active);
    active = [];
  };

  for (let i = 0; i + 1 < chain.length; i++) {
    const a = chain[i]!;
    const b = chain[i + 1]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (Math.hypot(dx, dy) <= 1e-6) continue;

    const ts: number[] = [0, 1];
    for (let j = 0; j < maskPoly.length; j++) {
      const c = maskPoly[j]!;
      const d = maskPoly[(j + 1) % maskPoly.length]!;
      const ex = d.x - c.x;
      const ey = d.y - c.y;
      const denom = dx * ey - dy * ex;
      if (Math.abs(denom) <= 1e-9) continue;
      const t = ((c.x - a.x) * ey - (c.y - a.y) * ex) / denom;
      const u = ((c.x - a.x) * dy - (c.y - a.y) * dx) / denom;
      if (t > 1e-5 && t < 1 - 1e-5 && u >= -1e-5 && u <= 1 + 1e-5) {
        ts.push(t);
      }
    }
    ts.sort((p, q) => p - q);

    const uniqueTs: number[] = [];
    for (const t of ts) {
      if (uniqueTs.length === 0 || t - uniqueTs[uniqueTs.length - 1]! > 1e-4) {
        uniqueTs.push(t);
      }
    }

    for (let k = 0; k + 1 < uniqueTs.length; k++) {
      const t0 = uniqueTs[k]!;
      const t1 = uniqueTs[k + 1]!;
      const tm = (t0 + t1) * 0.5;
      const p0: Vec2 = { x: a.x + dx * t0, y: a.y + dy * t0 };
      const p1: Vec2 = { x: a.x + dx * t1, y: a.y + dy * t1 };
      const pm: Vec2 = { x: a.x + dx * tm, y: a.y + dy * tm };
      if (!isStrictlyInside(pm)) {
        if (active.length === 0) {
          active.push(p0, p1);
        } else if (dist2(active[active.length - 1]!, p0) <= 1e-3) {
          active.push(p1);
        } else {
          flush();
          active.push(p0, p1);
        }
      } else {
        flush();
      }
    }
  }
  flush();
  return out;
}

function segmentLiesOnPolyline2D(
  a: Vec2,
  b: Vec2,
  chain: readonly Vec2[],
  tolMm = 0.12,
): boolean {
  const mid = midpoint2(a, b);
  for (let i = 0; i + 1 < chain.length; i++) {
    const c = chain[i]!;
    const d = chain[i + 1]!;
    if (
      distPointToSegment2D(a, c, d) <= tolMm &&
      distPointToSegment2D(b, c, d) <= tolMm &&
      distPointToSegment2D(mid, c, d) <= tolMm
    ) {
      return true;
    }
  }
  return false;
}

function polylineChainLength(chains: readonly (readonly Vec2[])[]): number {
  let sum = 0;
  for (const chain of chains) {
    for (let i = 0; i + 1 < chain.length; i++) {
      sum += dist2(chain[i]!, chain[i + 1]!);
    }
  }
  return sum;
}

function partitionRidgeCrestChain(
  ridgeLeft: Vec2,
  ridgeRight: Vec2,
  crestStripPts: readonly Vec2[],
  deckLen: number,
  leftDeckCutChain: readonly Vec2[],
  rightDeckCutChain: readonly Vec2[],
): RidgeCrestPartition {
  if (crestStripPts.length === 0) {
    return {
      mountainSegments: [{ start: ridgeLeft, end: ridgeRight }],
      crestCutPolylines: [],
    };
  }

  const chain = deduplicateOpenPolyline([ridgeLeft, ...crestStripPts, ridgeRight]);
  const mountainSegments: Segment2D[] = [];
  const crestCutPolylines: Vec2[][] = [];
  let activeCrest: Vec2[] = [];

  const flushCrest = (): void => {
    if (activeCrest.length >= 2) {
      crestCutPolylines.push(activeCrest);
    }
    activeCrest = [];
  };

  for (let i = 0; i + 1 < chain.length; i++) {
    const a = chain[i]!;
    const b = chain[i + 1]!;
    if (dist2(a, b) <= 1e-4) continue;

    const aOnRidge = Math.abs(a.y - deckLen) <= RIDGE_ON_LINE_TOL_MM;
    const bOnRidge = Math.abs(b.y - deckLen) <= RIDGE_ON_LINE_TOL_MM;

    if (aOnRidge && bOnRidge) {
      flushCrest();
      const prev = mountainSegments[mountainSegments.length - 1];
      if (prev && dist2(prev.end, a) <= 1e-3) {
        mountainSegments[mountainSegments.length - 1] = { start: prev.start, end: b };
      } else {
        mountainSegments.push({ start: a, end: b });
      }
      continue;
    }

    if (
      segmentLiesOnPolyline2D(a, b, leftDeckCutChain) ||
      segmentLiesOnPolyline2D(a, b, rightDeckCutChain)
    ) {
      flushCrest();
      continue;
    }

    if (activeCrest.length === 0) {
      activeCrest.push(a, b);
    } else if (dist2(activeCrest[activeCrest.length - 1]!, a) <= 1e-3) {
      activeCrest.push(b);
    } else {
      flushCrest();
      activeCrest.push(a, b);
    }
  }
  flushCrest();

  return { mountainSegments, crestCutPolylines };
}

export function unfoldParallelStageInternal(
  stage: ParallelStageMechanism,
  scene: CompiledScene,
  startTabNumber: number,
  options: UnfoldPieceOptions = {},
): UnfoldedPieceInternal {
  const W = scene.document.stage.widthMm;
  const H = scene.document.stage.heightMm;
  const bleedMm = options.bleedMm ?? DEFAULT_BLEED_MM;
  const requestedTabDepth = resolveRequestedTabDepth(scene);
  const fallbackPlacement = stage.tabPlacement === 'inward' ? 'inward' : 'outward';
  const frontIsInward = (stage.frontTabPlacement ?? fallbackPlacement) === 'inward';
  const backIsInward = (stage.backTabPlacement ?? fallbackPlacement) === 'inward';

  const w = stage.widthMm;
  const rw =
    stage.ridgeWidthMm !== undefined &&
    Number.isFinite(stage.ridgeWidthMm) &&
    stage.ridgeWidthMm > 0
      ? stage.ridgeWidthMm
      : w;
  const inset = (w - rw) / 2;
  const deckLen = stage.deckLengthMm;
  const riserLen = stage.riserLengthMm;
  const totalStripLen = deckLen + riserLen;

  // Strip coords: Back hinge (y=0), Ridge (y=deckLen), Front hinge (y=deckLen+riserLen).
  const backLeft: Vec2 = { x: 0, y: 0 };
  const backRight: Vec2 = { x: w, y: 0 };
  const ridgeLeft: Vec2 = { x: inset, y: deckLen };
  const ridgeRight: Vec2 = { x: w - inset, y: deckLen };
  const frontLeft: Vec2 = { x: 0, y: totalStripLen };
  const frontRight: Vec2 = { x: w, y: totalStripLen };

  const deckLeftPts: Vec2[] = (stage.deckLeftProfile ?? []).map((p) => ({ x: p.x, y: p.y }));
  const deckRightPts: Vec2[] = (stage.deckRightProfile ?? []).map((p) => ({ x: p.x, y: p.y }));
  const riserLeftPts: Vec2[] = (stage.riserLeftProfile ?? []).map((p) => ({
    x: p.x,
    y: totalStripLen - p.y,
  }));
  const riserRightPts: Vec2[] = (stage.riserRightProfile ?? []).map((p) => ({
    x: p.x,
    y: totalStripLen - p.y,
  }));
  const crestStripPts: Vec2[] = (stage.ridgeCrestProfile ?? []).map((p) => ({
    x: p.x,
    y: totalStripLen - p.y,
  }));

  const tabParams = computeParallelStageTabParams(w, requestedTabDepth);
  const frontTabGeom = buildTabFromParams(frontLeft, frontRight, { x: 0, y: 1 }, tabParams);
  const backTabGeom = buildTabFromParams(backLeft, backRight, { x: 0, y: -1 }, tabParams);

  const slotLeftX = W / 2 + stage.xCenterMm - w / 2;
  const slotRightX = W / 2 + stage.xCenterMm + w / 2;
  const frontSlotStart: Vec2 = { x: slotLeftX, y: H / 2 + stage.frontOffsetMm };
  const frontSlotEnd: Vec2 = { x: slotRightX, y: H / 2 + stage.frontOffsetMm };
  const backSlotStart: Vec2 = { x: slotLeftX, y: H / 2 - stage.backOffsetMm };
  const backSlotEnd: Vec2 = { x: slotRightX, y: H / 2 - stage.backOffsetMm };

  const frontSlotNormal: Vec2 = { x: 0, y: frontIsInward ? -1 : 1 };
  const backSlotNormal: Vec2 = { x: 0, y: backIsInward ? 1 : -1 };

  const frontSlot = buildSlotPolygon(
    frontSlotStart,
    frontSlotEnd,
    frontSlotNormal,
    frontTabGeom.depthMm,
    frontTabGeom.startBevelMm,
    frontTabGeom.endBevelMm,
  );
  const backSlot = buildSlotPolygon(
    backSlotStart,
    backSlotEnd,
    backSlotNormal,
    backTabGeom.depthMm,
    backTabGeom.startBevelMm,
    backTabGeom.endBevelMm,
  );

  const glueTabs: GlueTab2D[] = [
    {
      tabNumber: startTabNumber,
      objectId: stage.id,
      targetPage: 'front',
      targetPieceId: 'stage-base',
      polygon: frontTabGeom.polygon,
      hingeSegment: frontTabGeom.hingeSegment,
      labelPos: frontTabGeom.labelPos,
      slotSegment: { start: frontSlotStart, end: frontSlotEnd },
      slotPolygon: frontSlot.polygon,
      slotLabelPos: frontSlot.labelPos,
    },
    {
      tabNumber: startTabNumber + 1,
      objectId: stage.id,
      targetPage: 'back',
      targetPieceId: 'stage-base',
      polygon: backTabGeom.polygon,
      hingeSegment: backTabGeom.hingeSegment,
      labelPos: backTabGeom.labelPos,
      slotSegment: { start: backSlotStart, end: backSlotEnd },
      slotPolygon: backSlot.polygon,
      slotLabelPos: backSlot.labelPos,
    },
  ];

  const deckPoly: Vec2[] = buildStagePanelPolyLocal(stage, 'deck', false);
  const deckFlags: boolean[] = [
    false, // back hinge
    ...Array.from({ length: deckRightPts.length + 1 }, () => true),
    false, // mountain ridge
    ...Array.from({ length: deckLeftPts.length + 1 }, () => true),
  ];

  const riserPoly: Vec2[] = buildStagePanelPolyLocal(stage, 'riser', true).map((p) => ({
    x: p.x,
    y: totalStripLen - p.y,
  }));
  const riserFlags: boolean[] = [
    false, // front hinge
    ...Array.from({ length: riserRightPts.length + 1 }, () => true),
    ...Array.from({ length: crestStripPts.length + 1 }, () => false),
    ...Array.from({ length: riserLeftPts.length + 1 }, () => true),
  ];

  const deckDecalFills: FlatFillPolygon2D[] = [];
  const riserDecalFills: FlatFillPolygon2D[] = [];

  for (const decal of stage.decals ?? []) {
    if (decal.panel === 'stage-deck') {
      deckDecalFills.push(
        mapDecalToFillPolygon(
          decal,
          decal.points.map((pt) => ({ x: pt.x, y: pt.y })),
        ),
      );
    } else if (decal.panel === 'stage-riser') {
      riserDecalFills.push(
        mapDecalToFillPolygon(
          decal,
          decal.points.map((pt) => ({ x: pt.x, y: totalStripLen - pt.y })),
        ),
      );
    }
  }

  // Painter's order: deck -> deck decals -> riser (incl. crest) -> riser decals
  const fillPolygons: FlatFillPolygon2D[] = [
    {
      points: deckPoly,
      bleedPoints: computeOuterCutBleedPolygon(deckPoly, deckFlags, bleedMm),
      fill: stage.secondaryColor ?? stage.color,
      layer: 'panel',
    },
    ...deckDecalFills,
    {
      points: riserPoly,
      bleedPoints: computeOuterCutBleedPolygon(riserPoly, riserFlags, bleedMm),
      fill: stage.color,
      layer: 'panel',
    },
    ...riserDecalFills,
  ];

  const revDeckLeft = deckLeftPts.slice().reverse();
  const revRiserRight = riserRightPts.slice().reverse();

  const leftDeckCutChain: Vec2[] = [backLeft, ...deckLeftPts, ridgeLeft];
  const leftRiserCutChain: Vec2[] = [ridgeLeft, ...riserLeftPts.slice().reverse(), frontLeft];
  const rightDeckCutChain: Vec2[] = [backRight, ...deckRightPts, ridgeRight];
  const rightRiserCutChain: Vec2[] = [ridgeRight, ...revRiserRight, frontRight];

  const clippedLeftDeck: Vec2[][] =
    crestStripPts.length > 0
      ? clipPolylineOutsidePolygon2D(leftDeckCutChain, riserPoly)
      : [leftDeckCutChain];
  const clippedRightDeck: Vec2[][] =
    crestStripPts.length > 0
      ? clipPolylineOutsidePolygon2D(rightDeckCutChain, riserPoly)
      : [rightDeckCutChain];
  const crestClippedDeckEdge =
    crestStripPts.length > 0 &&
    (polylineChainLength(clippedLeftDeck) < polylineChainLength([leftDeckCutChain]) - 0.15 ||
      polylineChainLength(clippedRightDeck) < polylineChainLength([rightDeckCutChain]) - 0.15);

  const leftCutPolylines: Vec2[][] =
    crestStripPts.length > 0
      ? [...clippedLeftDeck, leftRiserCutChain]
      : [[...leftDeckCutChain, ...leftRiserCutChain.slice(1)]];
  const rightCutPolylines: Vec2[][] =
    crestStripPts.length > 0
      ? [...clippedRightDeck, rightRiserCutChain]
      : [[...rightDeckCutChain, ...rightRiserCutChain.slice(1)]];

  const perimeter: Vec2[] = deduplicatePolygon2D([
    ...backTabGeom.outerCutPoints,
    ...deckRightPts,
    ridgeRight,
    ...revRiserRight,
    ...frontTabGeom.outerCutPoints.slice().reverse(),
    ...riserLeftPts,
    ridgeLeft,
    ...revDeckLeft,
  ]);

  const ridgePartition = partitionRidgeCrestChain(
    ridgeLeft,
    ridgeRight,
    crestStripPts,
    deckLen,
    leftDeckCutChain,
    rightDeckCutChain,
  );

  const frontHingeKind: 'mountain' | 'valley' = frontIsInward ? 'mountain' : 'valley';
  const backHingeKind: 'mountain' | 'valley' = backIsInward ? 'mountain' : 'valley';

  const paths: FlatPath2D[] = [
    ...leftCutPolylines.map((pts) => ({ kind: 'cut' as const, points: pts, closed: false })),
    ...rightCutPolylines.map((pts) => ({ kind: 'cut' as const, points: pts, closed: false })),
    ...ridgePartition.crestCutPolylines.map((pts) => ({
      kind: 'cut' as const,
      points: pts,
      closed: false,
      label: 'ridge-crest-cut',
    })),
    { kind: 'tab-cut', points: backTabGeom.outerCutPoints, closed: false },
    { kind: 'tab-cut', points: frontTabGeom.outerCutPoints, closed: false },
    ...ridgePartition.mountainSegments.map((seg) => ({
      kind: 'mountain' as const,
      points: [seg.start, seg.end],
      closed: false,
    })),
    { kind: backHingeKind, points: [backLeft, backRight], closed: false },
    { kind: frontHingeKind, points: [frontLeft, frontRight], closed: false },
  ];

  let customArtworks: FlatCustomArtwork2D[] | undefined;
  if (stage.customAssetId) {
    const asset = scene.customAssets?.[stage.customAssetId];
    if (asset) {
      const totalRiserH =
        stage.ridgeCrestProfile && stage.ridgeCrestProfile.length > 0
          ? Math.max(riserLen, ...stage.ridgeCrestProfile.map((p) => p.y))
          : riserLen;
      customArtworks = [
        {
          assetId: asset.id,
          kind: asset.kind,
          widthMm: asset.widthMm,
          heightMm: asset.heightMm,
          rectMm: {
            minX: 0,
            minY: totalStripLen - totalRiserH,
            maxX: w,
            maxY: totalStripLen,
          },
          clipPolygonMm: riserPoly,
          flipX: Boolean(stage.flipX),
          flipY: false,
          ...(asset.colorImageDataUrl !== undefined
            ? { colorImageDataUrl: asset.colorImageDataUrl }
            : {}),
          ...(asset.bwOutlineDataUrl !== undefined
            ? { bwOutlineDataUrl: asset.bwOutlineDataUrl }
            : {}),
          ...(asset.vectorStrokes !== undefined ? { vectorStrokes: asset.vectorStrokes } : {}),
        },
      ];
    }
  }

  const baseNameDe =
    stage.nameDe && stage.nameDe.trim().length > 0 ? stage.nameDe : stage.name;
  const pieceLabelEn =
    stage.tierRole === 'lower'
      ? `${stage.name} (Lower)`
      : stage.tierRole === 'upper'
        ? `${stage.name} (Upper)`
        : stage.name;
  const pieceLabelDe =
    stage.tierRole === 'lower'
      ? `${baseNameDe} (Unten)`
      : stage.tierRole === 'upper'
        ? `${baseNameDe} (Oben)`
        : stage.nameDe;

  return normalizePieceToOrigin(
    `piece-${stage.id}`,
    stage.id,
    'popup',
    pieceLabelEn,
    pieceLabelDe,
    options.pieceCode ?? 'P1',
    crestClippedDeckEdge ? [] : [perimeter],
    paths,
    glueTabs,
    fillPolygons,
    [],
    customArtworks,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Cross-Bridge Unfolder (Dual-Stage Side Tabs or Standalone Bottom Tab)
// ─────────────────────────────────────────────────────────────────────────────

function buildCrossBridgePolyLocal(bridge: CrossBridgeMechanism): Vec2[] {
  const span = Math.max(1, bridge.xRightMm - bridge.xLeftMm);
  const h = Math.max(1, bridge.heightMm);
  const top =
    bridge.topProfile && bridge.topProfile.length > 0
      ? [...bridge.topProfile].reverse()
      : [
          { x: span, y: h },
          { x: 0, y: h },
        ];
  return [{ x: 0, y: 0 }, { x: span, y: 0 }, ...top];
}

export function unfoldCrossBridgeInternal(
  bridge: CrossBridgeMechanism,
  scene: CompiledScene,
  startTabNumber: number,
  options: UnfoldPieceOptions = {},
): UnfoldedPieceInternal {
  const W = scene.document.stage.widthMm;
  const H = scene.document.stage.heightMm;
  const bleedMm = options.bleedMm ?? DEFAULT_BLEED_MM;
  const requestedTabDepth = resolveRequestedTabDepth(scene);

  const span = Math.max(1, bridge.xRightMm - bridge.xLeftMm);
  const localPoly = buildCrossBridgePolyLocal(bridge);
  const bridgePoly: Vec2[] = localPoly.map((p) => ({ x: p.x, y: -p.y }));
  const bottomLeft: Vec2 = { x: 0, y: 0 };
  const bottomRight: Vec2 = { x: span, y: 0 };
  const topRightToLeft = bridgePoly.slice(2);
  const isFront = bridge.targetPage !== 'back';
  const hasDualStageAnchors = Boolean(bridge.parentStageId && bridge.rightStageId);

  if (hasDualStageAnchors) {
    const tp = bridge.topProfile;
    const leftH =
      tp && tp.length > 0 && Math.abs(tp[0]!.x) <= 0.5
        ? Math.max(1, tp[0]!.y)
        : Math.max(1, bridge.heightMm);
    const rightH =
      tp && tp.length > 0 && Math.abs(tp[tp.length - 1]!.x - span) <= 0.5
        ? Math.max(1, tp[tp.length - 1]!.y)
        : Math.max(1, bridge.heightMm);

    const topLeft: Vec2 = { x: 0, y: -leftH };
    const topRight: Vec2 = { x: span, y: -rightH };

    const leftParams = computeParallelStageTabParams(leftH, requestedTabDepth);
    const rightParams = computeParallelStageTabParams(rightH, requestedTabDepth);

    const leftTabGeom = buildTabFromParams(bottomLeft, topLeft, { x: -1, y: 0 }, leftParams);
    const rightTabGeom = buildTabFromParams(bottomRight, topRight, { x: 1, y: 0 }, rightParams);

    const glueTabs: GlueTab2D[] = [
      {
        tabNumber: startTabNumber,
        objectId: bridge.id,
        targetPage: isFront ? 'front' : 'back',
        targetPieceId: `piece-${bridge.parentStageId!}`,
        polygon: leftTabGeom.polygon,
        hingeSegment: leftTabGeom.hingeSegment,
        labelPos: leftTabGeom.labelPos,
        slotSegment: leftTabGeom.hingeSegment,
        slotPolygon: leftTabGeom.polygon,
        slotLabelPos: leftTabGeom.labelPos,
      },
      {
        tabNumber: startTabNumber + 1,
        objectId: bridge.id,
        targetPage: isFront ? 'front' : 'back',
        targetPieceId: `piece-${bridge.rightStageId!}`,
        polygon: rightTabGeom.polygon,
        hingeSegment: rightTabGeom.hingeSegment,
        labelPos: rightTabGeom.labelPos,
        slotSegment: rightTabGeom.hingeSegment,
        slotPolygon: rightTabGeom.polygon,
        slotLabelPos: rightTabGeom.labelPos,
      },
    ];

    const bridgeFlags: boolean[] = bridgePoly.map((a, idx) => {
      const b = bridgePoly[(idx + 1) % bridgePoly.length]!;
      const isLeftEdge = Math.abs(a.x) <= 0.05 && Math.abs(b.x) <= 0.05;
      const isRightEdge = Math.abs(a.x - span) <= 0.05 && Math.abs(b.x - span) <= 0.05;
      return !(isLeftEdge || isRightEdge);
    });

    const fillPolygons: FlatFillPolygon2D[] = [
      {
        points: bridgePoly,
        bleedPoints: computeOuterCutBleedPolygon(bridgePoly, bridgeFlags, bleedMm),
        fill: bridge.color,
        layer: 'panel',
      },
    ];

    for (const decal of bridge.decals ?? []) {
      if (decal.panel !== 'cross-bridge') continue;
      fillPolygons.push(
        mapDecalToFillPolygon(
          decal,
          decal.points.map((pt) => ({ x: pt.x, y: -pt.y })),
        ),
      );
    }

    const perimeter = deduplicatePolygon2D([
      bottomLeft,
      ...rightTabGeom.outerCutPoints,
      ...topRightToLeft,
      ...leftTabGeom.outerCutPoints.slice().reverse(),
    ]);

    const paths: FlatPath2D[] = [
      { kind: 'cut', points: [bottomLeft, bottomRight], closed: false },
      {
        kind: 'cut',
        points: deduplicateOpenPolyline([topRight, ...topRightToLeft, topLeft]),
        closed: false,
      },
      { kind: 'tab-cut', points: leftTabGeom.outerCutPoints, closed: false },
      { kind: 'tab-cut', points: rightTabGeom.outerCutPoints, closed: false },
      { kind: 'guide', points: [bottomLeft, topLeft], closed: false },
      { kind: 'guide', points: [bottomRight, topRight], closed: false },
    ];

    return normalizePieceToOrigin(
      `piece-${bridge.id}`,
      bridge.id,
      'popup',
      bridge.name,
      bridge.nameDe,
      options.pieceCode ?? 'P1',
      [perimeter],
      paths,
      glueTabs,
      fillPolygons,
    );
  }

  // Standalone bottom-tabbed bridge
  const tabParams = computeParallelStageTabParams(span, requestedTabDepth);
  const bottomTabGeom = buildTabFromParams(bottomLeft, bottomRight, { x: 0, y: 1 }, tabParams);

  const slotY = isFront ? H / 2 + bridge.offsetMm : H / 2 - bridge.offsetMm;
  const slotStart: Vec2 = { x: W / 2 + bridge.xLeftMm, y: slotY };
  const slotEnd: Vec2 = { x: W / 2 + bridge.xRightMm, y: slotY };
  const slotNormal: Vec2 = { x: 0, y: isFront ? -1 : 1 };

  const slot = buildSlotPolygon(
    slotStart,
    slotEnd,
    slotNormal,
    bottomTabGeom.depthMm,
    bottomTabGeom.startBevelMm,
    bottomTabGeom.endBevelMm,
  );

  const glueTabs: GlueTab2D[] = [
    {
      tabNumber: startTabNumber,
      objectId: bridge.id,
      targetPage: isFront ? 'front' : 'back',
      targetPieceId: 'stage-base',
      polygon: bottomTabGeom.polygon,
      hingeSegment: bottomTabGeom.hingeSegment,
      labelPos: bottomTabGeom.labelPos,
      slotSegment: { start: slotStart, end: slotEnd },
      slotPolygon: slot.polygon,
      slotLabelPos: slot.labelPos,
    },
  ];

  const bridgeFlags: boolean[] = [
    false,
    ...Array.from({ length: Math.max(0, bridgePoly.length - 1) }, () => true),
  ];

  const fillPolygons: FlatFillPolygon2D[] = [
    {
      points: bridgePoly,
      bleedPoints: computeOuterCutBleedPolygon(bridgePoly, bridgeFlags, bleedMm),
      fill: bridge.color,
      layer: 'panel',
    },
  ];

  for (const decal of bridge.decals ?? []) {
    if (decal.panel !== 'cross-bridge') continue;
    fillPolygons.push(
      mapDecalToFillPolygon(
        decal,
        decal.points.map((pt) => ({ x: pt.x, y: -pt.y })),
      ),
    );
  }

  const perimeter = deduplicatePolygon2D([...bottomTabGeom.outerCutPoints, ...topRightToLeft]);
  const outerSilhouette = deduplicateOpenPolyline([bottomRight, ...topRightToLeft, bottomLeft]);

  const paths: FlatPath2D[] = [
    { kind: 'cut', points: outerSilhouette, closed: false },
    { kind: 'tab-cut', points: bottomTabGeom.outerCutPoints, closed: false },
    { kind: 'mountain', points: [bottomLeft, bottomRight], closed: false },
  ];

  return normalizePieceToOrigin(
    `piece-${bridge.id}`,
    bridge.id,
    'popup',
    bridge.name,
    bridge.nameDe,
    options.pieceCode ?? 'P1',
    [perimeter],
    paths,
    glueTabs,
    fillPolygons,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. One-Piece Closed-Base A-Frame Standee Unfolder (R2 Mandate)
//    [Floor Flap 14 mm] —(valley)— [Front Silhouette H]
//      —(mountain top bridge >= 12 mm)— [Back Silhouette H]
//      —(valley)— [Beveled Glue Tab 10 mm]
// ─────────────────────────────────────────────────────────────────────────────

function extractStandeeFlanks(
  silhouette: Polygon2D,
  widthMm: number,
  heightMm: number,
  minBridgeMm: number,
): {
  readonly baseLeftX: number;
  readonly baseRightX: number;
  readonly bridgeLeftX: number;
  readonly bridgeRightX: number;
  readonly leftFlank: readonly Vec2[];
  readonly rightFlank: readonly Vec2[];
} {
  const clean = deduplicatePolygon2D(silhouette, 1e-3);
  const clampedBridgeW = Math.min(widthMm, Math.max(minBridgeMm, SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM));

  if (clean.length < 3) {
    const bL = (widthMm - clampedBridgeW) * 0.5;
    const bR = widthMm - bL;
    return {
      baseLeftX: 0,
      baseRightX: widthMm,
      bridgeLeftX: bL,
      bridgeRightX: bR,
      leftFlank: [
        { x: 0, y: 0 },
        { x: bL, y: heightMm },
      ],
      rightFlank: [
        { x: widthMm, y: 0 },
        { x: bR, y: heightMm },
      ],
    };
  }

  // Ensure CCW winding in Y-up panel-local coords (x in [0..W], y in [0..H]).
  const ccw = signedArea2D(clean) >= 0 ? clean : clean.slice().reverse();
  const n = ccw.length;

  // Find bottom-most edge vertices (y <= tol) and top-most vertices (y >= H - tol).
  const yTol = 0.25;
  let blIdx = 0;
  let brIdx = 0;
  let tlIdx = 0;
  let trIdx = 0;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of ccw) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  let bestBlX = Infinity;
  let bestBrX = -Infinity;
  let bestTlX = Infinity;
  let bestTrX = -Infinity;
  for (let i = 0; i < n; i++) {
    const p = ccw[i]!;
    if (p.y <= minY + yTol) {
      if (p.x < bestBlX) {
        bestBlX = p.x;
        blIdx = i;
      }
      if (p.x > bestBrX) {
        bestBrX = p.x;
        brIdx = i;
      }
    }
    if (p.y >= maxY - yTol) {
      if (p.x < bestTlX) {
        bestTlX = p.x;
        tlIdx = i;
      }
      if (p.x > bestTrX) {
        bestTrX = p.x;
        trIdx = i;
      }
    }
  }

  // Trace CCW from brIdx -> trIdx for right flank (bottom to top)
  const rawRight: Vec2[] = [];
  for (let step = 0; step < n; step++) {
    const idx = (brIdx + step) % n;
    rawRight.push(ccw[idx]!);
    if (idx === trIdx) break;
  }

  // Trace CCW from tlIdx -> blIdx for left flank (top to bottom), then reverse to bottom -> top
  const rawLeftTopDown: Vec2[] = [];
  for (let step = 0; step < n; step++) {
    const idx = (tlIdx + step) % n;
    rawLeftTopDown.push(ccw[idx]!);
    if (idx === blIdx) break;
  }
  const rawLeft = rawLeftTopDown.slice().reverse();

  // Clamp base and top bridge endpoints to exact y = 0 and y = heightMm while guaranteeing >= 12 mm bridge
  const baseLeftX = Math.max(0, Math.min(widthMm, bestBlX));
  const baseRightX = Math.max(baseLeftX + 1, Math.min(widthMm, bestBrX));

  let bridgeLeftX = Math.max(0, Math.min(widthMm, bestTlX));
  let bridgeRightX = Math.max(bridgeLeftX, Math.min(widthMm, bestTrX));
  if (bridgeRightX - bridgeLeftX < clampedBridgeW) {
    const center = (bridgeLeftX + bridgeRightX) * 0.5;
    bridgeLeftX = Math.max(0, Math.min(widthMm - clampedBridgeW, center - clampedBridgeW * 0.5));
    bridgeRightX = Math.min(widthMm, bridgeLeftX + clampedBridgeW);
  }

  const normalizeFlank = (pts: readonly Vec2[], startX: number, endX: number): Vec2[] => {
    const interior = pts.filter((p) => p.y > yTol && p.y < heightMm - yTol);
    return deduplicateOpenPolyline([
      { x: startX, y: 0 },
      ...interior,
      { x: endX, y: heightMm },
    ]);
  };

  return {
    baseLeftX,
    baseRightX,
    bridgeLeftX,
    bridgeRightX,
    leftFlank: normalizeFlank(rawLeft, baseLeftX, bridgeLeftX),
    rightFlank: normalizeFlank(rawRight, baseRightX, bridgeRightX),
  };
}

export function unfoldAFrameStandeeInternal(
  standee: ResolvedStandee,
  startTabNumber: number,
  options: UnfoldPieceOptions = {},
  customAssets?: Readonly<Record<string, CustomAssetSpec>>,
): UnfoldedPieceInternal {
  const bleedMm = options.bleedMm ?? DEFAULT_BLEED_MM;
  const w = Math.max(12, standee.widthMm);
  const h = Math.max(16, standee.heightMm);
  const floorFlapMm = Math.max(10, standee.floorFlapMm || SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM);
  const glueTabMm = Math.max(6, standee.glueTabMm || SCISSORS_SAFE_CONSTANTS.STANDEE_GLUE_TAB_MM);
  const minBridgeMm = Math.max(
    SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM,
    standee.topBridgeWidthMm,
  );

  const flanks = extractStandeeFlanks(standee.silhouetteOutline, w, h, minBridgeMm);
  const { baseLeftX, baseRightX, bridgeLeftX, bridgeRightX, leftFlank, rightFlank } = flanks;

  // Strip vertical layout (top -> bottom):
  //   y = 0 .. floorFlapMm                      : Floor Flap (14 mm)
  //   y = floorFlapMm .. floorFlapMm + h        : Front Silhouette (feet at floorFlapMm, top bridge at floorFlapMm + h)
  //   y = floorFlapMm + h .. floorFlapMm + 2*h  : Back Silhouette  (top bridge at floorFlapMm + h, feet at floorFlapMm + 2*h)
  //   y = floorFlapMm + 2*h .. + glueTabMm      : Beveled Closing Glue Tab (10 mm)
  const yFrontBase = floorFlapMm;
  const yRidge = floorFlapMm + h;
  const yBackBase = floorFlapMm + 2 * h;

  const mapFront = (p: Vec2): Vec2 => ({ x: p.x, y: yFrontBase + p.y });
  const mapBack = (p: Vec2): Vec2 => ({ x: p.x, y: yBackBase - p.y });

  const floorTopLeft: Vec2 = { x: baseLeftX, y: 0 };
  const floorTopRight: Vec2 = { x: baseRightX, y: 0 };
  const frontBaseLeft: Vec2 = { x: baseLeftX, y: yFrontBase };
  const frontBaseRight: Vec2 = { x: baseRightX, y: yFrontBase };
  const ridgeLeft: Vec2 = { x: bridgeLeftX, y: yRidge };
  const ridgeRight: Vec2 = { x: bridgeRightX, y: yRidge };
  const backBaseLeft: Vec2 = { x: baseLeftX, y: yBackBase };
  const backBaseRight: Vec2 = { x: baseRightX, y: yBackBase };

  const frontRightPts = rightFlank.map(mapFront); // yFrontBase -> yRidge
  const frontLeftPts = leftFlank.map(mapFront); // yFrontBase -> yRidge
  const backRightPts = rightFlank.slice().reverse().map(mapBack); // yRidge -> yBackBase
  const backLeftPts = leftFlank.slice().reverse().map(mapBack); // yRidge -> yBackBase

  const baseSpan = Math.max(1, baseRightX - baseLeftX);
  const tabParams = computeParallelStageTabParams(baseSpan, glueTabMm);
  const closingTabGeom = buildTabFromParams(backBaseLeft, backBaseRight, { x: 0, y: 1 }, tabParams);

  // Target glue zone sits on the Floor Flap (closing tab overlaps the 14 mm floor flap)
  const zoneDepth = Math.min(closingTabGeom.depthMm, floorFlapMm);
  const zoneSlot = buildSlotPolygon(
    floorTopLeft,
    floorTopRight,
    { x: 0, y: 1 },
    zoneDepth,
    closingTabGeom.startBevelMm,
    closingTabGeom.endBevelMm,
  );

  const pieceId = `piece-${standee.id}`;

  const glueTabs: GlueTab2D[] = [
    {
      tabNumber: startTabNumber,
      objectId: standee.id,
      targetPage: 'self',
      targetPieceId: pieceId,
      polygon: closingTabGeom.polygon,
      hingeSegment: closingTabGeom.hingeSegment,
      labelPos: closingTabGeom.labelPos,
      slotSegment: { start: floorTopLeft, end: floorTopRight },
      slotPolygon: zoneSlot.polygon,
      slotLabelPos: zoneSlot.labelPos,
    },
  ];

  const glueZones: GlueZone2D[] = [
    {
      tabNumber: startTabNumber,
      objectId: standee.id,
      polygon: zoneSlot.polygon,
      hingeSegment: { start: floorTopLeft, end: floorTopRight },
      labelPos: zoneSlot.labelPos,
    },
  ];

  // Panel fill polygons & outer-cut-only 1.5 mm bleed
  const floorPoly: Vec2[] = [floorTopLeft, floorTopRight, frontBaseRight, frontBaseLeft];

  const frontPoly: Vec2[] = deduplicatePolygon2D([
    ...frontRightPts,
    ...frontLeftPts.slice().reverse(),
  ]);
  const frontBleedFlags: boolean[] = frontPoly.map((a, idx) => {
    const b = frontPoly[(idx + 1) % frontPoly.length]!;
    const isBaseHinge = Math.abs(a.y - yFrontBase) <= 0.1 && Math.abs(b.y - yFrontBase) <= 0.1;
    const isRidgeHinge = Math.abs(a.y - yRidge) <= 0.1 && Math.abs(b.y - yRidge) <= 0.1;
    return !(isBaseHinge || isRidgeHinge);
  });

  const backPoly: Vec2[] = deduplicatePolygon2D([
    ...backRightPts,
    ...backLeftPts.slice().reverse(),
  ]);
  const backBleedFlags: boolean[] = backPoly.map((a, idx) => {
    const b = backPoly[(idx + 1) % backPoly.length]!;
    const isRidgeHinge = Math.abs(a.y - yRidge) <= 0.1 && Math.abs(b.y - yRidge) <= 0.1;
    const isTabHinge = Math.abs(a.y - yBackBase) <= 0.1 && Math.abs(b.y - yBackBase) <= 0.1;
    return !(isRidgeHinge || isTabHinge);
  });

  const frontDecalFills: FlatFillPolygon2D[] = standee.frontDecals.map((d) =>
    mapDecalToFillPolygon(d, d.points.map(mapFront)),
  );
  const backDecalFills: FlatFillPolygon2D[] = standee.backDecals.map((d) =>
    mapDecalToFillPolygon(d, d.points.map(mapBack)),
  );

  const standeeBgColor = standee.backgroundColor?.trim() || DEFAULT_STANDEE_BACKGROUND_COLOR;

  const fillPolygons: FlatFillPolygon2D[] = [
    {
      points: floorPoly,
      fill: '#FFFFFF',
      layer: 'panel',
    },
    {
      points: frontPoly,
      bleedPoints: computeOuterCutBleedPolygon(frontPoly, frontBleedFlags, bleedMm),
      fill: standeeBgColor,
      layer: 'panel',
    },
    ...frontDecalFills,
    {
      points: backPoly,
      bleedPoints: computeOuterCutBleedPolygon(backPoly, backBleedFlags, bleedMm),
      fill: standeeBgColor,
      layer: 'panel',
    },
    ...backDecalFills,
  ];

  // Single closed outer perimeter (CW/CCW continuous loop)
  const perimeter = deduplicatePolygon2D([
    floorTopLeft,
    floorTopRight,
    ...frontRightPts,
    ...backRightPts,
    ...closingTabGeom.outerCutPoints.slice().reverse(),
    ...backLeftPts.slice().reverse(),
    ...frontLeftPts.slice().reverse(),
  ]);

  const rightOuterCut = deduplicateOpenPolyline([floorTopRight, ...frontRightPts, ...backRightPts]);
  const leftOuterCut = deduplicateOpenPolyline([
    ...backLeftPts.slice().reverse(),
    ...frontLeftPts.slice().reverse(),
    floorTopLeft,
  ]);

  const paths: FlatPath2D[] = [
    { kind: 'cut', points: [floorTopLeft, floorTopRight], closed: false },
    { kind: 'cut', points: rightOuterCut, closed: false },
    { kind: 'cut', points: leftOuterCut, closed: false },
    { kind: 'tab-cut', points: closingTabGeom.outerCutPoints, closed: false },
    { kind: 'valley', points: [frontBaseLeft, frontBaseRight], closed: false },
    { kind: 'mountain', points: [ridgeLeft, ridgeRight], closed: false },
    { kind: 'valley', points: [backBaseLeft, backBaseRight], closed: false },
    { kind: 'glue-slot', points: [floorTopLeft, floorTopRight], closed: false, label: String(startTabNumber) },
  ];

  let customArtworks: FlatCustomArtwork2D[] | undefined;
  if (standee.customAssetId) {
    const asset = customAssets?.[standee.customAssetId];
    if (asset) {
      const sharedFields = {
        assetId: asset.id,
        kind: asset.kind,
        widthMm: asset.widthMm,
        heightMm: asset.heightMm,
        ...(asset.colorImageDataUrl !== undefined
          ? { colorImageDataUrl: asset.colorImageDataUrl }
          : {}),
        ...(asset.bwOutlineDataUrl !== undefined
          ? { bwOutlineDataUrl: asset.bwOutlineDataUrl }
          : {}),
        ...(asset.vectorStrokes !== undefined ? { vectorStrokes: asset.vectorStrokes } : {}),
      };
      // Front silhouette has feet at yFrontBase (top) and head at yRidge (bottom) -> flipY: true
      // Back silhouette has head at yRidge (top) and feet at yBackBase (bottom) -> flipY: false
      customArtworks = [
        {
          ...sharedFields,
          rectMm: { minX: 0, minY: yFrontBase, maxX: w, maxY: yRidge },
          clipPolygonMm: frontPoly,
          flipX: false,
          flipY: true,
        },
        {
          ...sharedFields,
          rectMm: { minX: 0, minY: yRidge, maxX: w, maxY: yBackBase },
          clipPolygonMm: backPoly,
          flipX: false,
          flipY: false,
        },
      ];
    }
  }

  return normalizePieceToOrigin(
    pieceId,
    standee.id,
    'standee',
    standee.name,
    standee.nameDe,
    options.pieceCode ?? 'C1',
    [perimeter],
    paths,
    glueTabs,
    fillPolygons,
    glueZones,
    customArtworks,
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Stage Base Piece Builder (180x126 or 220x150 mm + Spine + Decals + Caption)
// ─────────────────────────────────────────────────────────────────────────────

export function buildStageBasePiece(
  scene: CompiledScene,
  allTabs: readonly GlueTab2D[],
  options: UnfoldPieceOptions = {},
): FlatPiece2D {
  const stage = scene.document.stage;
  const W = stage.widthMm;
  const H = stage.heightMm;
  const bleedMm = options.bleedMm ?? DEFAULT_BLEED_MM;

  const outline: Polygon2D = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H },
    { x: 0, y: H },
  ];

  const backdropPoly: Polygon2D = [
    { x: 0, y: 0 },
    { x: W, y: 0 },
    { x: W, y: H / 2 },
    { x: 0, y: H / 2 },
  ];
  const floorPoly: Polygon2D = [
    { x: 0, y: H / 2 },
    { x: W, y: H / 2 },
    { x: W, y: H },
    { x: 0, y: H },
  ];

  const fillPolygons: FlatFillPolygon2D[] = [
    {
      points: backdropPoly,
      bleedPoints: computeOuterCutBleedPolygon(backdropPoly, [true, true, false, true], bleedMm),
      fill: stage.backdropColor || '#FFFFFF',
      layer: 'panel',
    },
    {
      points: floorPoly,
      bleedPoints: computeOuterCutBleedPolygon(floorPoly, [false, true, true, true], bleedMm),
      fill: stage.floorColor || '#FFFFFF',
      layer: 'panel',
    },
  ];

  const stageDecalList: readonly PanelDecal[] =
    scene.stageDecals.length > 0
      ? scene.stageDecals
      : scene.decals.flatMap((d) => d.decals);

  for (const decal of stageDecalList) {
    if (decal.panel !== 'base-front' && decal.panel !== 'base-back') continue;
    const mappedPts =
      decal.panel === 'base-front'
        ? decal.points.map((pt) => ({ x: pt.x, y: H / 2 + pt.y }))
        : decal.points.map((pt) => ({ x: pt.x, y: H / 2 - pt.y }));
    fillPolygons.push(mapDecalToFillPolygon(decal, mappedPts));
  }

  let caption: FlatCaption2D | undefined;
  if (scene.caption) {
    const cap = scene.caption;
    const r = cap.rectLocalMm;
    const rectMm: AABB2D =
      cap.placement === 'front-apron'
        ? {
            minX: r.minX,
            maxX: r.maxX,
            minY: H / 2 + r.minY,
            maxY: H / 2 + r.maxY,
          }
        : {
            minX: r.minX,
            maxX: r.maxX,
            minY: H / 2 - r.maxY,
            maxY: H / 2 - r.minY,
          };
    caption = {
      title: cap.title,
      ...(cap.titleDe !== undefined ? { titleDe: cap.titleDe } : {}),
      ...(cap.author !== undefined ? { author: cap.author } : {}),
      ...(cap.authorDe !== undefined ? { authorDe: cap.authorDe } : {}),
      placement: cap.placement,
      style: cap.style,
      color: cap.color,
      ...(cap.xMm !== undefined ? { xMm: cap.xMm } : {}),
      ...(cap.yMm !== undefined ? { yMm: cap.yMm } : {}),
      ...(cap.widthMm !== undefined ? { widthMm: cap.widthMm } : {}),
      ...(cap.heightMm !== undefined ? { heightMm: cap.heightMm } : {}),
      ...(cap.fontSizePt !== undefined ? { fontSizePt: cap.fontSizePt } : {}),
      rectMm,
    };
  }

  const paths: FlatPath2D[] = [
    { kind: 'cut', points: outline, closed: true },
    {
      kind: 'valley',
      points: [
        { x: 0, y: H / 2 },
        { x: W, y: H / 2 },
      ],
      closed: false,
    },
  ];

  const glueZones: GlueZone2D[] = [];
  for (const tab of allTabs) {
    if (tab.targetPieceId !== 'stage-base') continue;
    paths.push({
      kind: 'glue-slot',
      points: [tab.slotSegment.start, tab.slotSegment.end],
      closed: false,
      label: String(tab.tabNumber),
    });
    if (tab.slotPolygon) {
      glueZones.push({
        tabNumber: tab.tabNumber,
        objectId: tab.objectId,
        polygon: tab.slotPolygon,
        hingeSegment: tab.slotSegment,
        labelPos: tab.slotLabelPos,
      });
    }
  }

  return {
    id: 'stage-base',
    objectId: 'stage-base',
    kind: 'stage-base',
    label: scene.document.title || 'Stage Base',
    ...(scene.document.titleDe !== undefined ? { labelDe: scene.document.titleDe } : {}),
    pieceCode: 'S0',
    widthMm: W,
    heightMm: H,
    cutOutlines: [outline],
    paths,
    glueTabs: [],
    fillPolygons,
    glueZones,
    ...(caption !== undefined ? { caption } : {}),
    bounds: {
      minX: 0,
      minY: 0,
      maxX: W,
      maxY: H,
    },
  };
}
