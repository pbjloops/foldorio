/**
 * Exact 3D Planar Panel Ear-Clipping Triangulation & Triangle-Triangle Intersection (MIT License).
 */

import type { Vec2, Vec3 } from '../types.ts';
import {
  vec3,
  vec3Add,
  vec3Cross,
  vec3Dot,
  vec3NormalizeSafe,
  vec3Scale,
  vec3Sub,
} from '../geometry/index.ts';

export type Triangle3D = readonly [Vec3, Vec3, Vec3];

function triangleAABBOverlap(
  a0: Vec3,
  a1: Vec3,
  a2: Vec3,
  b0: Vec3,
  b1: Vec3,
  b2: Vec3,
): boolean {
  const min1X = Math.min(a0.x, a1.x, a2.x);
  const max1X = Math.max(a0.x, a1.x, a2.x);
  const min2X = Math.min(b0.x, b1.x, b2.x);
  const max2X = Math.max(b0.x, b1.x, b2.x);
  if (max1X < min2X || min1X > max2X) return false;

  const min1Y = Math.min(a0.y, a1.y, a2.y);
  const max1Y = Math.max(a0.y, a1.y, a2.y);
  const min2Y = Math.min(b0.y, b1.y, b2.y);
  const max2Y = Math.max(b0.y, b1.y, b2.y);
  if (max1Y < min2Y || min1Y > max2Y) return false;

  const min1Z = Math.min(a0.z, a1.z, a2.z);
  const max1Z = Math.max(a0.z, a1.z, a2.z);
  const min2Z = Math.min(b0.z, b1.z, b2.z);
  const max2Z = Math.max(b0.z, b1.z, b2.z);
  return max1Z >= min2Z && min1Z <= max2Z;
}

function buildPlaneBasis(normal: Vec3): { u: Vec3; v: Vec3 } {
  const n = vec3NormalizeSafe(normal, vec3(0, 1, 0));
  const ref = Math.abs(n.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0);
  const u = vec3NormalizeSafe(vec3Cross(ref, n), vec3(1, 0, 0));
  const v = vec3Cross(n, u);
  return { u, v };
}

function cross2D(a: Vec2, b: Vec2, c: Vec2): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function pointInTri2D(p: Vec2, a: Vec2, b: Vec2, c: Vec2): boolean {
  const c1 = cross2D(a, b, p);
  const c2 = cross2D(b, c, p);
  const c3 = cross2D(c, a, p);
  return c1 >= -1e-9 && c2 >= -1e-9 && c3 >= -1e-9;
}

function polygonSignedArea2D(pts: readonly Vec2[]): number {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum * 0.5;
}

/**
 * Computes ear-clipping triangulation indices as a flat array `[i0, i1, i2, ...]`
 * for any planar 3D polygon (convex or concave).
 */
export function computePanelTriangulationIndices(
  vertices: readonly Vec3[],
  normal: Vec3,
): readonly number[] {
  const n = vertices.length;
  if (n < 3) return [];
  if (n === 3) return [0, 1, 2];
  if (n === 4) return [0, 1, 2, 0, 2, 3];

  const origin = vertices[0]!;
  const { u, v } = buildPlaneBasis(normal);
  const pts2D: Vec2[] = vertices.map((p) => {
    const rel = vec3Sub(p, origin);
    return { x: vec3Dot(rel, u), y: vec3Dot(rel, v) };
  });

  const indices: number[] = [];
  for (let i = 0; i < n; i++) indices.push(i);
  if (polygonSignedArea2D(pts2D) < 0) {
    indices.reverse();
  }

  const out: number[] = [];
  let guard = n * n;
  while (indices.length > 3 && guard-- > 0) {
    let earFound = false;
    const len = indices.length;
    for (let i = 0; i < len; i++) {
      const prevIdx = indices[(i + len - 1) % len]!;
      const currIdx = indices[i]!;
      const nextIdx = indices[(i + 1) % len]!;
      const a = pts2D[prevIdx]!;
      const b = pts2D[currIdx]!;
      const c = pts2D[nextIdx]!;

      if (cross2D(a, b, c) <= 1e-9) {
        continue;
      }

      let hasInside = false;
      for (let j = 0; j < len; j++) {
        const testIdx = indices[j]!;
        if (testIdx === prevIdx || testIdx === currIdx || testIdx === nextIdx) continue;
        if (pointInTri2D(pts2D[testIdx]!, a, b, c)) {
          hasInside = true;
          break;
        }
      }

      if (!hasInside) {
        out.push(prevIdx, currIdx, nextIdx);
        indices.splice(i, 1);
        earFound = true;
        break;
      }
    }
    if (!earFound) break;
  }

  if (indices.length === 3) {
    out.push(indices[0]!, indices[1]!, indices[2]!);
  } else if (indices.length > 3) {
    const anchor = indices[0]!;
    for (let i = 1; i < indices.length - 1; i++) {
      out.push(anchor, indices[i]!, indices[i + 1]!);
    }
  }

  return out;
}

function clipPolygonByHalfPlane(poly: readonly Vec2[], edgeStart: Vec2, edgeEnd: Vec2): Vec2[] {
  const result: Vec2[] = [];
  const len = poly.length;
  if (len === 0) return result;

  for (let i = 0; i < len; i++) {
    const curr = poly[i]!;
    const prev = poly[(i + len - 1) % len]!;
    const currInside = cross2D(edgeStart, edgeEnd, curr) >= -1e-9;
    const prevInside = cross2D(edgeStart, edgeEnd, prev) >= -1e-9;

    if (currInside !== prevInside) {
      const dPrev = cross2D(edgeStart, edgeEnd, prev);
      const dCurr = cross2D(edgeStart, edgeEnd, curr);
      const denom = dPrev - dCurr;
      if (Math.abs(denom) > 1e-12) {
        const t = dPrev / denom;
        result.push({
          x: prev.x + t * (curr.x - prev.x),
          y: prev.y + t * (curr.y - prev.y),
        });
      }
    }
    if (currInside) {
      result.push(curr);
    }
  }
  return result;
}

function coplanarTrianglesOverlap2D(
  a0: Vec3,
  a1: Vec3,
  a2: Vec3,
  b0: Vec3,
  b1: Vec3,
  b2: Vec3,
  normal: Vec3,
  touchTol: number,
): boolean {
  const origin = a0;
  const { u, v } = buildPlaneBasis(normal);
  const project = (p: Vec3): Vec2 => {
    const rel = vec3Sub(p, origin);
    return { x: vec3Dot(rel, u), y: vec3Dot(rel, v) };
  };

  let poly: Vec2[] = [project(a0), project(a1), project(a2)];
  const clipTri: Vec2[] = [project(b0), project(b1), project(b2)];
  if (polygonSignedArea2D(clipTri) < 0) {
    clipTri.reverse();
  }

  for (let i = 0; i < 3; i++) {
    poly = clipPolygonByHalfPlane(poly, clipTri[i]!, clipTri[(i + 1) % 3]!);
    if (poly.length < 3) return false;
  }

  const area = Math.abs(polygonSignedArea2D(poly));
  if (area <= touchTol * touchTol) {
    return false;
  }

  let perimeter = 0;
  for (let i = 0; i < poly.length; i++) {
    const p1 = poly[i]!;
    const p2 = poly[(i + 1) % poly.length]!;
    perimeter += Math.hypot(p2.x - p1.x, p2.y - p1.y);
  }
  if (perimeter <= 1e-9) return false;

  const thickness = (2 * area) / perimeter;
  return thickness > touchTol;
}

function planeIntersectionInterval(
  tri: Triangle3D,
  dists: readonly [number, number, number],
  lineDir: Vec3,
): { min: number; max: number } | null {
  let minT = Infinity;
  let maxT = -Infinity;
  let count = 0;

  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const di = dists[i]!;
    const dj = dists[j]!;
    const vi = tri[i]!;
    const vj = tri[j]!;

    if ((di >= 0 && dj <= 0) || (di <= 0 && dj >= 0)) {
      const denom = di - dj;
      if (Math.abs(denom) > 1e-12) {
        const frac = di / denom;
        const pt = vec3Add(vi, vec3Scale(vec3Sub(vj, vi), frac));
        const proj = vec3Dot(pt, lineDir);
        if (proj < minT) minT = proj;
        if (proj > maxT) maxT = proj;
        count++;
      } else {
        const p1 = vec3Dot(vi, lineDir);
        const p2 = vec3Dot(vj, lineDir);
        minT = Math.min(minT, p1, p2);
        maxT = Math.max(maxT, p1, p2);
        count += 2;
      }
    }
  }

  return count > 0 ? { min: minT, max: maxT } : null;
}

/**
 * Exact 3D triangle-triangle intersection test ignoring benign edge/vertex touching
 * within `touchTol` (default 0.25 mm) while reliably catching true panel penetrations.
 */
export function trianglesIntersect3D(
  a0: Vec3,
  a1: Vec3,
  a2: Vec3,
  b0: Vec3,
  b1: Vec3,
  b2: Vec3,
  touchTol = 0.25,
  ignoreCoplanar = false,
): boolean {
  if (!triangleAABBOverlap(a0, a1, a2, b0, b1, b2)) {
    return false;
  }

  const e1x = a1.x - a0.x;
  const e1y = a1.y - a0.y;
  const e1z = a1.z - a0.z;
  const e2x = a2.x - a0.x;
  const e2y = a2.y - a0.y;
  const e2z = a2.z - a0.z;
  const n1rx = e1y * e2z - e1z * e2y;
  const n1ry = e1z * e2x - e1x * e2z;
  const n1rz = e1x * e2y - e1y * e2x;
  const len1 = Math.hypot(n1rx, n1ry, n1rz);
  if (len1 < 1e-8) return false;

  const f1x = b1.x - b0.x;
  const f1y = b1.y - b0.y;
  const f1z = b1.z - b0.z;
  const f2x = b2.x - b0.x;
  const f2y = b2.y - b0.y;
  const f2z = b2.z - b0.z;
  const n2rx = f1y * f2z - f1z * f2y;
  const n2ry = f1z * f2x - f1x * f2z;
  const n2rz = f1x * f2y - f1y * f2x;
  const len2 = Math.hypot(n2rx, n2ry, n2rz);
  if (len2 < 1e-8) return false;

  const inv1 = 1 / len1;
  const n1x = n1rx * inv1;
  const n1y = n1ry * inv1;
  const n1z = n1rz * inv1;

  const inv2 = 1 / len2;
  const n2x = n2rx * inv2;
  const n2y = n2ry * inv2;
  const n2z = n2rz * inv2;

  const ldx = n1y * n2z - n1z * n2y;
  const ldy = n1z * n2x - n1x * n2z;
  const ldz = n1x * n2y - n1y * n2x;
  const lineDirLen = Math.hypot(ldx, ldy, ldz);

  if (lineDirLen <= (ignoreCoplanar ? 1e-3 : 1e-4)) {
    if (ignoreCoplanar) return false;
    const planeDist = Math.abs(
      (b0.x - a0.x) * n1x + (b0.y - a0.y) * n1y + (b0.z - a0.z) * n1z,
    );
    if (planeDist > touchTol) return false;
    return coplanarTrianglesOverlap2D(a0, a1, a2, b0, b1, b2, { x: n1x, y: n1y, z: n1z }, touchTol);
  }

  const d10 = (a0.x - b0.x) * n2x + (a0.y - b0.y) * n2y + (a0.z - b0.z) * n2z;
  const d11 = (a1.x - b0.x) * n2x + (a1.y - b0.y) * n2y + (a1.z - b0.z) * n2z;
  const d12 = (a2.x - b0.x) * n2x + (a2.y - b0.y) * n2y + (a2.z - b0.z) * n2z;
  if (Math.max(d10, d11, d12) <= touchTol || Math.min(d10, d11, d12) >= -touchTol) {
    return false;
  }

  const d20 = (b0.x - a0.x) * n1x + (b0.y - a0.y) * n1y + (b0.z - a0.z) * n1z;
  const d21 = (b1.x - a0.x) * n1x + (b1.y - a0.y) * n1y + (b1.z - a0.z) * n1z;
  const d22 = (b2.x - a0.x) * n1x + (b2.y - a0.y) * n1y + (b2.z - a0.z) * n1z;
  if (Math.max(d20, d21, d22) <= touchTol || Math.min(d20, d21, d22) >= -touchTol) {
    return false;
  }

  const invL = 1 / lineDirLen;
  const lineDir = { x: ldx * invL, y: ldy * invL, z: ldz * invL };
  const interval1 = planeIntersectionInterval([a0, a1, a2], [d10, d11, d12], lineDir);
  const interval2 = planeIntersectionInterval([b0, b1, b2], [d20, d21, d22], lineDir);
  if (!interval1 || !interval2) return false;

  const overlap = Math.min(interval1.max, interval2.max) - Math.max(interval1.min, interval2.min);
  return overlap > touchTol;
}
