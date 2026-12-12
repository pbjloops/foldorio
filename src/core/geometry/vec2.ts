/**
 * Pure 2D Vector, Polygon, Scissors-Safe Feature, Bleed & Glue-Tab Geometry (MIT License).
 * Exact millimeters (mm).
 */

import type {
  AABB2D,
  CrossBridgeMechanism,
  ParallelStageMechanism,
  Polygon2D,
  Vec2,
  VFoldMechanism,
} from '../types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import { clamp, DEG_TO_RAD, degToRad, radToDeg } from './vec3.ts';

export const BEVEL_ANGLE_DEG = SCISSORS_SAFE_CONSTANTS.TAB_BEVEL_DEG;
export const TAN_BEVEL = Math.tan(degToRad(BEVEL_ANGLE_DEG));
export const SQRT3 = Math.sqrt(3);

export interface SpineGuardedTabParams {
  readonly depthMm: number;
  readonly startBevelMm: number;
  readonly endBevelMm: number;
}

export interface InwardTabClearanceResult {
  readonly clear: boolean;
  readonly clearanceMm: number;
  readonly requiredOffsetMm: number;
}

export interface TrapezoidTab2D {
  readonly p0: Vec2;
  readonly p1: Vec2;
  readonly q0: Vec2;
  readonly q1: Vec2;
  readonly polygon: readonly [Vec2, Vec2, Vec2, Vec2];
  readonly labelPos: Vec2;
}

export function vec2Add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function vec2Sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function vec2Scale(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}

export function vec2Dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function vec2Cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

export function cross2(a: Vec2, b: Vec2, c: Vec2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

export function vec2Length(v: Vec2): number {
  return Math.hypot(v.x, v.y);
}

export function vec2Distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function midpoint2(a: Vec2, b: Vec2): Vec2 {
  return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
}

export function vec2Normalize(v: Vec2): Vec2 {
  const len = vec2Length(v);
  return len > 1e-9 ? { x: v.x / len, y: v.y / len } : { x: 1, y: 0 };
}

export function vec2NormalizeSafe(v: Vec2, fallback: Vec2 = { x: 1, y: 0 }): Vec2 {
  const len = vec2Length(v);
  return len > 1e-9 ? { x: v.x / len, y: v.y / len } : fallback;
}

export function rotate2(v: Vec2, rad: number): Vec2 {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

export function computeAABB2D(points: readonly Vec2[]): AABB2D {
  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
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

export function polygonArea2D(poly: Polygon2D): number {
  return Math.abs(signedArea2D(poly));
}

export function polygonPerimeter2D(poly: Polygon2D): number {
  const n = poly.length;
  if (n < 2) return 0;
  let perim = 0;
  for (let i = 0; i < n; i++) {
    perim += vec2Distance(poly[i]!, poly[(i + 1) % n]!);
  }
  return perim;
}

export function ensureCCW2D(poly: Polygon2D): Vec2[] {
  return signedArea2D(poly) < 0 ? [...poly].reverse() : [...poly];
}

export function deduplicatePolygon2D(pts: Polygon2D, eps = 1e-6): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const prev = out[out.length - 1];
    if (!prev || vec2Distance(prev, p) > eps) {
      out.push(p);
    }
  }
  if (out.length > 1 && vec2Distance(out[0]!, out[out.length - 1]!) <= eps) {
    out.pop();
  }
  return out;
}

/**
 * Removes forward-collinear seam vertices along straight outer edges before feature/notch inspection.
 */
export function stripCollinearPolygon2D(poly: Polygon2D): Vec2[] {
  const clean = deduplicatePolygon2D(poly, 1e-4);
  if (clean.length <= 3) return clean;
  const out: Vec2[] = [];
  const n = clean.length;
  for (let i = 0; i < n; i++) {
    const prev = clean[(i - 1 + n) % n]!;
    const curr = clean[i]!;
    const next = clean[(i + 1) % n]!;
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const l1 = Math.hypot(dx1, dy1);
    const l2 = Math.hypot(dx2, dy2);
    if (l1 <= 1e-6 || l2 <= 1e-6) continue;
    const dot = (dx1 * dx2 + dy1 * dy2) / (l1 * l2);
    const cross = Math.abs(dx1 * dy2 - dy1 * dx2) / (l1 * l2);
    if (dot > 0.9999 && cross < 1e-3) {
      continue;
    }
    out.push(curr);
  }
  return out.length >= 3 ? out : clean;
}

export function polygonCentroid2D(poly: Polygon2D): Vec2 {
  if (poly.length === 0) return { x: 0, y: 0 };
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const c = a.x * b.y - b.x * a.y;
    area2 += c;
    cx += (a.x + b.x) * c;
    cy += (a.y + b.y) * c;
  }
  if (Math.abs(area2) > 1e-9) {
    return { x: cx / (3 * area2), y: cy / (3 * area2) };
  }
  let sx = 0;
  let sy = 0;
  for (const p of poly) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / poly.length, y: sy / poly.length };
}

export function distPointToSegment2D(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function closestPointOnSegment2D(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) return a;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1);
  return { x: a.x + t * dx, y: a.y + t * dy };
}

export function intersectLines2D(p1: Vec2, u1: Vec2, p2: Vec2, u2: Vec2): Vec2 | null {
  const det = u1.x * u2.y - u1.y * u2.x;
  if (Math.abs(det) < 1e-7) return null;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const t = (dx * u2.y - dy * u2.x) / det;
  return { x: p1.x + t * u1.x, y: p1.y + t * u1.y };
}

export function segmentsIntersect2D(
  a1: Vec2,
  a2: Vec2,
  b1: Vec2,
  b2: Vec2,
  eps = 1e-6,
): boolean {
  const d1 = cross2(b1, b2, a1);
  const d2 = cross2(b1, b2, a2);
  const d3 = cross2(a1, a2, b1);
  const d4 = cross2(a1, a2, b2);

  return (
    ((d1 > eps && d2 < -eps) || (d1 < -eps && d2 > eps)) &&
    ((d3 > eps && d4 < -eps) || (d3 < -eps && d4 > eps))
  );
}

export function distSegmentToSegment2D(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): number {
  if (segmentsIntersect2D(a1, a2, b1, b2)) {
    return 0;
  }
  return Math.min(
    distPointToSegment2D(a1, b1, b2),
    distPointToSegment2D(a2, b1, b2),
    distPointToSegment2D(b1, a1, a2),
    distPointToSegment2D(b2, a1, a2),
  );
}

export function minDistancePolygonEdges2D(polyA: Polygon2D, polyB: Polygon2D): number {
  const nA = polyA.length;
  const nB = polyB.length;
  if (nA < 2 || nB < 2) return Infinity;
  let minD = Infinity;
  for (let i = 0; i < nA; i++) {
    const a1 = polyA[i]!;
    const a2 = polyA[(i + 1) % nA]!;
    for (let j = 0; j < nB; j++) {
      const b1 = polyB[j]!;
      const b2 = polyB[(j + 1) % nB]!;
      const d = distSegmentToSegment2D(a1, a2, b1, b2);
      if (d < minD) {
        minD = d;
        if (minD <= 1e-6) return 0;
      }
    }
  }
  return minD;
}

/**
 * Tests whether a 2D point lies inside a simple polygon (convex or concave).
 * - `tol >= 0` (default `1e-6`): points on or within `tol` mm of the boundary return true.
 * - `tol < 0`: points must lie strictly inside by more than `|tol|` mm.
 */
export function pointInPolygon2D(point: Vec2, poly: Polygon2D, tol = 1e-6): boolean {
  const n = poly.length;
  if (n < 3) return false;

  let minEdgeDist = Infinity;
  for (let i = 0; i < n; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % n]!;
    const d = distPointToSegment2D(point, a, b);
    if (d < minEdgeDist) minEdgeDist = d;
  }

  if (tol >= 0 && minEdgeDist <= tol) {
    return true;
  }
  if (tol < 0 && minEdgeDist <= -tol) {
    return false;
  }

  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i]!.x;
    const yi = poly[i]!.y;
    const xj = poly[j]!.x;
    const yj = poly[j]!.y;
    const intersect =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Tests whether every vertex and edge midpoint of `inner` lies inside `outer` within `tol` mm.
 */
export function polygonInsidePolygon2D(
  inner: Polygon2D,
  outer: Polygon2D,
  tol = 0.35,
): boolean {
  if (inner.length < 3 || outer.length < 3) return false;
  for (let i = 0; i < inner.length; i++) {
    const a = inner[i]!;
    const b = inner[(i + 1) % inner.length]!;
    if (!pointInPolygon2D(a, outer, tol)) return false;
    if (!pointInPolygon2D(midpoint2(a, b), outer, tol)) return false;
  }
  return true;
}

export function clipPolyByHalfPlane(
  poly: readonly Vec2[],
  edgeStart: Vec2,
  edgeEnd: Vec2,
): Vec2[] {
  const out: Vec2[] = [];
  const len = poly.length;
  if (len === 0) return out;

  for (let i = 0; i < len; i++) {
    const curr = poly[i]!;
    const prev = poly[(i + len - 1) % len]!;
    const dPrev = cross2(edgeStart, edgeEnd, prev);
    const dCurr = cross2(edgeStart, edgeEnd, curr);
    const prevIn = dPrev >= -1e-9;
    const currIn = dCurr >= -1e-9;

    if (prevIn !== currIn) {
      const denom = dPrev - dCurr;
      if (Math.abs(denom) > 1e-12) {
        const t = dPrev / denom;
        out.push({
          x: prev.x + t * (curr.x - prev.x),
          y: prev.y + t * (curr.y - prev.y),
        });
      }
    }
    if (currIn) {
      out.push(curr);
    }
  }
  return out;
}

/**
 * Exact 2D convex polygon overlap check (ignores benign edge/vertex touching <= tol mm).
 */
export function convexPolygonsOverlap2D(
  polyA: Polygon2D,
  polyB: Polygon2D,
  tol = 0.25,
): boolean {
  if (polyA.length < 3 || polyB.length < 3) return false;

  const boxA = computeAABB2D(polyA);
  const boxB = computeAABB2D(polyB);
  if (
    boxA.maxX < boxB.minX ||
    boxA.minX > boxB.maxX ||
    boxA.maxY < boxB.minY ||
    boxA.minY > boxB.maxY
  ) {
    return false;
  }

  let subject: Vec2[] = ensureCCW2D(polyA);
  const clipper: Vec2[] = ensureCCW2D(polyB);

  for (let i = 0; i < clipper.length; i++) {
    subject = clipPolyByHalfPlane(subject, clipper[i]!, clipper[(i + 1) % clipper.length]!);
    if (subject.length < 3) return false;
  }

  const area = Math.abs(signedArea2D(subject));
  if (area <= tol * tol) return false;

  const perimeter = polygonPerimeter2D(subject);
  if (perimeter <= 1e-9) return false;

  const thickness = (2 * area) / perimeter;
  return thickness > tol;
}

/**
 * General simple-polygon overlap check with optional clearance margin `marginMm`.
 * - `marginMm === 0`: returns true if the two polygons genuinely overlap (strict edge crossing or interior overlap).
 * - `marginMm > 0`: returns true if the two polygons overlap OR come closer than `marginMm` edge-to-edge.
 * - `marginMm < 0`: ignores shallow boundary grazing up to `|marginMm|`.
 */
export function polygonsOverlap2D(a: Polygon2D, b: Polygon2D, marginMm = 0): boolean {
  if (a.length < 3 || b.length < 3) return false;
  const pad = Math.max(0, marginMm);
  const boxA = computeAABB2D(a);
  const boxB = computeAABB2D(b);
  if (
    boxA.maxX < boxB.minX - pad ||
    boxA.minX > boxB.maxX + pad ||
    boxA.maxY < boxB.minY - pad ||
    boxA.minY > boxB.maxY + pad
  ) {
    return false;
  }

  // Strict edge crossing
  for (let i = 0; i < a.length; i++) {
    const a1 = a[i]!;
    const a2 = a[(i + 1) % a.length]!;
    for (let j = 0; j < b.length; j++) {
      const b1 = b[j]!;
      const b2 = b[(j + 1) % b.length]!;
      if (segmentsIntersect2D(a1, a2, b1, b2)) {
        return true;
      }
    }
  }

  // Interior containment (strict, ignoring exact edge touch when marginMm <= 0)
  const interiorTol = marginMm < 0 ? marginMm : -1e-4;
  for (let i = 0; i < a.length; i++) {
    const p1 = a[i]!;
    const p2 = a[(i + 1) % a.length]!;
    if (pointInPolygon2D(p1, b, interiorTol) || pointInPolygon2D(midpoint2(p1, p2), b, interiorTol)) {
      return true;
    }
  }
  for (let i = 0; i < b.length; i++) {
    const p1 = b[i]!;
    const p2 = b[(i + 1) % b.length]!;
    if (pointInPolygon2D(p1, a, interiorTol) || pointInPolygon2D(midpoint2(p1, p2), a, interiorTol)) {
      return true;
    }
  }

  // Margin proximity check
  if (marginMm > 1e-6) {
    return minDistancePolygonEdges2D(a, b) < marginMm - 1e-6;
  }

  return false;
}

/**
 * Measures the narrowest scissor-cuttable physical feature width (in mm) of a simple 2D polygon:
 * 1. Acute protruding spikes / needle horns (convex interior angle < 38°).
 * 2. Sharp-cornered short teeth / notches (edges bounded by two turns > 50°).
 * 3. Vertex-to-non-adjacent-edge clearances (thin necks & narrow scissor slits).
 */
export function measureMinPolygonFeatureWidthMm(poly: Polygon2D): number {
  const clean = ensureCCW2D(stripCollinearPolygon2D(poly));
  const n = clean.length;
  if (n < 3) return 0;

  let minWidth = Infinity;
  const edges: Vec2[] = [];
  const edgeLens: number[] = [];

  for (let i = 0; i < n; i++) {
    const a = clean[i]!;
    const b = clean[(i + 1) % n]!;
    const v = vec2Sub(b, a);
    const len = vec2Length(v);
    edgeLens.push(len);
    edges.push(len > 1e-9 ? vec2Scale(v, 1 / len) : { x: 1, y: 0 });
  }

  const turnAnglesRad: number[] = [];
  for (let i = 0; i < n; i++) {
    const prevDir = edges[(i - 1 + n) % n]!;
    const nextDir = edges[i]!;
    const c = clamp(vec2Dot(prevDir, nextDir), -1, 1);
    const turn = Math.acos(c);
    turnAnglesRad.push(turn);

    const crossVal = vec2Cross(prevDir, nextDir);
    if (crossVal > 0) {
      const interiorRad = Math.PI - turn;
      if (interiorRad < 38 * DEG_TO_RAD) {
        const flankLen = Math.min(edgeLens[(i - 1 + n) % n]!, edgeLens[i]!);
        const probeDist = Math.min(flankLen, 6.0);
        const spikeWidth = 2 * probeDist * Math.sin(interiorRad * 0.5);
        if (spikeWidth < minWidth) minWidth = spikeWidth;
      }
    }
  }

  for (let i = 0; i < n; i++) {
    const tStart = turnAnglesRad[i]!;
    const tEnd = turnAnglesRad[(i + 1) % n]!;
    if (tStart > 50 * DEG_TO_RAD && tEnd > 50 * DEG_TO_RAD) {
      const len = edgeLens[i]!;
      if (len < minWidth) minWidth = len;
    }
  }

  // 3. Vertex to non-adjacent edge clearance (catches thin necks & narrow scissor slits
  //    without falsely measuring tessellated chord lengths along smooth curves)
  const MIN_OPPOSING_TURN_RAD = 80 * DEG_TO_RAD;
  for (let i = 0; i < n; i++) {
    const v = clean[i]!;
    const prevIdx = (i - 1 + n) % n;
    const nextEdgeIdx = (i + 1) % n;
    const prevPrevEdgeIdx = (i - 2 + n) % n;
    for (let j = 0; j < n; j++) {
      if (j === i || j === prevIdx) continue;

      let turnFwd = 0;
      for (let k = (i + 1) % n; ; k = (k + 1) % n) {
        turnFwd += turnAnglesRad[k]!;
        if (k === j) break;
      }
      if (turnFwd < MIN_OPPOSING_TURN_RAD) continue;

      let turnBwd = 0;
      for (let k = (j + 1) % n; ; k = (k + 1) % n) {
        turnBwd += turnAnglesRad[k]!;
        if (k === i) break;
      }
      if (turnBwd < MIN_OPPOSING_TURN_RAD) continue;

      const a = clean[j]!;
      const b = clean[(j + 1) % n]!;
      const closest = closestPointOnSegment2D(v, a, b);
      // Skip endpoint projections onto immediately neighboring edges (merely measures incident edge length)
      if (j === nextEdgeIdx && vec2Distance(closest, a) <= 1e-4) continue;
      if (j === prevPrevEdgeIdx && vec2Distance(closest, b) <= 1e-4) continue;

      const d = vec2Distance(v, closest);
      if (d < minWidth) minWidth = d;
    }
  }

  return minWidth;
}

/**
 * Counts concave (reflex) vertices with exterior deflection angle >= `minReflexDeg` (default 20°).
 * Used by `computePrintBudget()` (R5) to estimate real scissor-pivot complexity.
 */
export function countConcaveNotches2D(poly: Polygon2D, minReflexDeg = 20): number {
  const clean = ensureCCW2D(stripCollinearPolygon2D(poly));
  const n = clean.length;
  if (n < 4) return 0;

  let count = 0;
  for (let i = 0; i < n; i++) {
    const prev = clean[(i - 1 + n) % n]!;
    const curr = clean[i]!;
    const next = clean[(i + 1) % n]!;
    const d1 = vec2NormalizeSafe(vec2Sub(curr, prev));
    const d2 = vec2NormalizeSafe(vec2Sub(next, curr));
    const crossVal = vec2Cross(d1, d2);
    if (crossVal < -1e-6) {
      const turnDeg = radToDeg(Math.acos(clamp(vec2Dot(d1, d2), -1, 1)));
      if (turnDeg >= minReflexDeg) {
        count++;
      }
    }
  }
  return count;
}

/**
 * Measures the narrowest concave notch opening width (mm) and sharpest concave exterior scissor
 * angle (deg) on a simple 2D polygon. Returns `{ minWidthMm: Infinity, minAngleDeg: 180 }`
 * when the polygon has no sharp concave notches.
 */
export function measureMinConcaveOpeningMm(
  poly: Polygon2D,
): { readonly minWidthMm: number; readonly minAngleDeg: number } {
  const clean = ensureCCW2D(stripCollinearPolygon2D(poly));
  const n = clean.length;
  if (n < 4) {
    return { minWidthMm: Infinity, minAngleDeg: 180 };
  }

  const dirs: Vec2[] = [];
  for (let i = 0; i < n; i++) {
    dirs.push(vec2NormalizeSafe(vec2Sub(clean[(i + 1) % n]!, clean[i]!)));
  }

  const isSharpReflex: boolean[] = new Array(n).fill(false);
  const extAnglesDeg: number[] = new Array(n).fill(180);

  for (let i = 0; i < n; i++) {
    const d1 = dirs[(i - 1 + n) % n]!;
    const d2 = dirs[i]!;
    if (vec2Cross(d1, d2) < -1e-6) {
      const turnDeg = radToDeg(Math.acos(clamp(vec2Dot(d1, d2), -1, 1)));
      if (turnDeg > 20) {
        isSharpReflex[i] = true;
        extAnglesDeg[i] = 180 - turnDeg;
      }
    }
  }

  let minWidthMm = Infinity;
  let minAngleDeg = 180;

  for (let i = 0; i < n; i++) {
    if (!isSharpReflex[i]) continue;
    const extAngle = extAnglesDeg[i]!;
    if (extAngle < minAngleDeg) minAngleDeg = extAngle;

    const curr = clean[i]!;
    const nextIdx = (i + 1) % n;
    const prevIdx = (i - 1 + n) % n;

    if (isSharpReflex[nextIdx]) {
      // U-shaped / rectangular notch floor between consecutive reflex corners
      const floorW = vec2Distance(curr, clean[nextIdx]!);
      if (floorW < minWidthMm) minWidthMm = floorW;
    } else if (!isSharpReflex[prevIdx]) {
      // Single-vertex V-notch or L-step: measure mouth width between flank endpoints
      const mouthW = vec2Distance(clean[prevIdx]!, clean[nextIdx]!);
      if (mouthW < minWidthMm) minWidthMm = mouthW;
    }

    // Also measure clearance from reflex vertex across strict exterior air to non-adjacent edges
    for (let j = 0; j < n; j++) {
      if (j === i || j === prevIdx) continue;
      const a = clean[j]!;
      const b = clean[(j + 1) % n]!;
      const closest = closestPointOnSegment2D(curr, a, b);
      // Skip endpoints of incident edges (which measure notch depth along flank, not opening width)
      if (
        vec2Distance(closest, clean[prevIdx]!) <= 1e-3 ||
        vec2Distance(closest, clean[nextIdx]!) <= 1e-3
      ) {
        continue;
      }
      const d = vec2Distance(curr, closest);
      if (d < minWidthMm && d > 1e-4) {
        const mid = midpoint2(curr, closest);
        if (!pointInPolygon2D(mid, clean, 1e-3)) {
          minWidthMm = d;
        }
      }
    }
  }

  return { minWidthMm, minAngleDeg };
}

/**
 * Builds a beveled trapezoidal glue tab polygon `[hingeStart, hingeEnd, q1, q0]`.
 */
export function buildBeveledGlueTab(
  hingeStart: Vec2,
  hingeEnd: Vec2,
  outwardNormal: Vec2,
  depthMm: number,
  bevelDeg: number = SCISSORS_SAFE_CONSTANTS.TAB_BEVEL_DEG,
): Polygon2D {
  const diff = vec2Sub(hingeEnd, hingeStart);
  const len = vec2Length(diff);
  const tangent = len > 1e-9 ? vec2Scale(diff, 1 / len) : { x: 1, y: 0 };
  const normal = vec2NormalizeSafe(outwardNormal, { x: 0, y: 1 });
  const bevel = Math.min(depthMm * Math.tan(degToRad(bevelDeg)), len * 0.45);
  const q0 = vec2Add(vec2Add(hingeStart, vec2Scale(tangent, bevel)), vec2Scale(normal, depthMm));
  const q1 = vec2Add(vec2Add(hingeEnd, vec2Scale(tangent, -bevel)), vec2Scale(normal, depthMm));
  return [hingeStart, hingeEnd, q1, q0];
}

/**
 * Computes spine-guarded beveled glue-tab parameters for a V-fold hinge, enforcing
 * `spineClearanceMm` (R3 default 3.0 mm) while preserving full 10 mm depth on >= 20 mm wings.
 */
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
  const betaRad = wingAngleDeg * DEG_TO_RAD;
  const alphaRad = baseAngleDeg * DEG_TO_RAD;
  const sinB = Math.sin(betaRad);
  const cosB = Math.cos(betaRad);
  const sinA = Math.sin(alphaRad);
  const cosA = Math.cos(alphaRad);

  const nV = -dirSign * cosA;
  const minOuterFlatMm = Math.min(3.0, hingeLengthMm * 0.15);
  const idealEndBevel = Math.min(depth * TAN_BEVEL, hingeLengthMm * 0.3);
  const maxStartBevel = Math.max(hingeLengthMm * 0.44, hingeLengthMm - Math.min(idealEndBevel, 2.5) - minOuterFlatMm);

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
  const remainingForEnd = Math.max(0.5, hingeLengthMm - startBevelMm - minOuterFlatMm);
  const endBevelMm = Math.min(depth * TAN_BEVEL, hingeLengthMm * 0.45, remainingForEnd);

  return { depthMm: depth, startBevelMm, endBevelMm };
}

export function computeParallelStageTabParams(
  hingeLengthMm: number,
  requestedDepthMm: number,
): SpineGuardedTabParams {
  const maxSafeDepth = hingeLengthMm > 0 ? Math.max(0.5, 0.35 * hingeLengthMm * SQRT3) : 0.5;
  const depthMm = Math.min(requestedDepthMm, maxSafeDepth);
  const bevel = Math.min(depthMm * TAN_BEVEL, hingeLengthMm * 0.45);
  return { depthMm, startBevelMm: bevel, endBevelMm: bevel };
}

/**
 * Computes scissors-safe beveled trapezoid parameters for a flat lap-joint glue tab on a
 * glue-on riser topper piece (e.g. pointed rocket nose cone), keeping the bottom edge >= 6.5 mm.
 */
export function computeRiserTopperTabParams(
  widthMm: number,
  requestedDepthMm: number,
): SpineGuardedTabParams {
  const safeW = Math.max(1, widthMm);
  const depthMm = Math.min(requestedDepthMm, Math.max(6.0, safeW * 0.72));
  const targetBottomEdge = Math.min(safeW * 0.65, 6.8);
  const maxBevel = Math.max(0, (safeW - targetBottomEdge) * 0.5);
  const bevel = Math.min(depthMm * TAN_BEVEL, maxBevel);
  return { depthMm, startBevelMm: bevel, endBevelMm: bevel };
}

export function checkInwardStageTabClearance(
  offsetMm: number,
  tabDepthMm: number,
  minMarginMm: number = SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM,
): InwardTabClearanceResult {
  const clearanceMm = offsetMm - tabDepthMm;
  const requiredOffsetMm = tabDepthMm + minMarginMm;
  return {
    clear: clearanceMm >= minMarginMm - 1e-4,
    clearanceMm,
    requiredOffsetMm,
  };
}

export function buildTrapezoidTab2D(
  origin: Vec2,
  tangent: Vec2,
  normal: Vec2,
  lengthMm: number,
  params: SpineGuardedTabParams,
): TrapezoidTab2D {
  const p0 = origin;
  const p1 = vec2Add(origin, vec2Scale(tangent, lengthMm));
  const q0 = vec2Add(vec2Add(origin, vec2Scale(tangent, params.startBevelMm)), vec2Scale(normal, params.depthMm));
  const q1 = vec2Add(
    vec2Add(origin, vec2Scale(tangent, lengthMm - params.endBevelMm)),
    vec2Scale(normal, params.depthMm),
  );
  const polygon: readonly [Vec2, Vec2, Vec2, Vec2] = [p0, p1, q1, q0];
  const labelPos = midpoint2(midpoint2(p0, p1), midpoint2(q0, q1));
  return { p0, p1, q0, q1, polygon, labelPos };
}

/**
 * Builds the exact 2D polygon of a parallel stage's riser or deck panel in panel-local mm coords
 * (`x in [0..widthMm]`, `y in [0..lengthMm]`, strictly outer-edge shaped with zero interior cutouts).
 */
export function buildStagePanelPolygon2D(
  stage: ParallelStageMechanism,
  panel: 'riser' | 'deck',
): Polygon2D {
  const w = stage.widthMm;
  const rw = stage.ridgeWidthMm ?? w;
  const inset = (w - rw) * 0.5;
  const len = panel === 'riser' ? stage.riserLengthMm : stage.deckLengthMm;
  const leftProfile = panel === 'riser' ? stage.riserLeftProfile : stage.deckLeftProfile;
  const rightProfile = panel === 'riser' ? stage.riserRightProfile : stage.deckRightProfile;

  return [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    ...(rightProfile ?? []),
    { x: w - inset, y: len },
    { x: inset, y: len },
    ...[...(leftProfile ?? [])].reverse(),
  ];
}

/**
 * Builds the exact 2D polygon of a V-fold's front or back wing in orthonormal wing-local mm coords.
 */
export function buildVFoldWingPolygon2D(vfold: VFoldMechanism, wing: 'front' | 'back'): Polygon2D {
  const baseLen = wing === 'front' ? vfold.frontWingLengthMm : vfold.backWingLengthMm;
  const betaRad =
    (wing === 'front' ? vfold.frontWingAngleDeg : vfold.backWingAngleDeg) * DEG_TO_RAD;
  const profile = wing === 'front' ? vfold.frontProfile : vfold.backProfile;
  const ridgePt: Vec2 = {
    x: vfold.ridgeLengthMm * Math.cos(betaRad),
    y: vfold.ridgeLengthMm * Math.sin(betaRad),
  };
  return [{ x: 0, y: 0 }, { x: baseLen, y: 0 }, ...(profile ?? []), ridgePt];
}

/**
 * Builds the exact 2D polygon of a CrossBridgeMechanism in bridge-local mm coords
 * (`x in [0..span]`, `y in [0..heightMm]`).
 */
export function buildCrossBridgePolygon2D(bridge: CrossBridgeMechanism): Polygon2D {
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

/**
 * Expands outer cut edges of a simple polygon outward by `bleedMm`, leaving edges marked
 * `nonBleedEdges[i] === true` (e.g. valley hinges or internal mountain creases) unexpanded.
 */
export function computePanelBleedPolygon(
  poly: Polygon2D,
  bleedMm: number,
  nonBleedEdges?: readonly boolean[],
): Polygon2D {
  if (bleedMm <= 1e-6 || poly.length < 3) {
    return poly;
  }

  const cleanVerts: Vec2[] = [];
  const isBleedEdge: boolean[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    if (vec2Distance(a, b) > 1e-6) {
      cleanVerts.push(a);
      isBleedEdge.push(!(nonBleedEdges?.[i] === true));
    }
  }

  const n = cleanVerts.length;
  if (n < 3) return poly;

  const area = signedArea2D(cleanVerts);
  if (Math.abs(area) < 1e-6) return poly;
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
    const u = vec2NormalizeSafe(vec2Sub(b, a));
    const normal: Vec2 = { x: outwardSign * u.y, y: -outwardSign * u.x };
    const offset = isBleedEdge[i]! ? bleedMm : 0;
    edges.push({
      p: vec2Add(a, vec2Scale(normal, offset)),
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
        result.push(vec2Add(v, vec2Scale(curr.normal, curr.offset)));
      } else {
        result.push(vec2Add(v, vec2Scale(prev.normal, prev.offset)));
        result.push(vec2Add(v, vec2Scale(curr.normal, curr.offset)));
      }
      continue;
    }

    const d = vec2Distance(inter, v);
    if (d <= maxMiterDist) {
      result.push(inter);
    } else if (prev.offset > 0 && curr.offset > 0) {
      const bisector = vec2NormalizeSafe(vec2Add(prev.normal, curr.normal), prev.normal);
      const capOrigin = vec2Add(v, vec2Scale(bisector, bleedMm * 1.8));
      const capTangent: Vec2 = { x: -bisector.y, y: bisector.x };
      const c1 = intersectLines2D(prev.p, prev.u, capOrigin, capTangent);
      const c2 = intersectLines2D(curr.p, curr.u, capOrigin, capTangent);
      result.push(c1 ?? vec2Add(v, vec2Scale(prev.normal, prev.offset)));
      result.push(c2 ?? vec2Add(v, vec2Scale(curr.normal, curr.offset)));
    } else {
      const zeroEdge = prev.offset === 0 ? prev : curr;
      const cutEdge = prev.offset > 0 ? prev : curr;
      const dir = prev.offset === 0 ? zeroEdge.u : vec2Scale(zeroEdge.u, -1);
      const along = vec2Dot(vec2Sub(inter, v), dir);
      if (along > maxMiterDist) {
        const clampedOnZero = vec2Add(v, vec2Scale(dir, maxMiterDist));
        const cutCorner = vec2Add(clampedOnZero, vec2Scale(cutEdge.normal, cutEdge.offset));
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
