/**
 * Foldorio Pure-Core Custom Cutout Contour Smoothing, Validation & Recipe Adapter (MIT License).
 * Zero Three.js, zero DOM, zero browser APIs, zero network, zero TTS.
 */

import type {
  CatalogRecipe,
  ContourSmoothingOptions,
  CustomAssetSpec,
  CustomAssetValidationResult,
  Polygon2D,
  SmoothedContourResult,
  Vec2,
} from '../types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import {
  clamp,
  countConcaveNotches2D,
  deduplicatePolygon2D,
  ensureCCW2D,
  measureMinConcaveOpeningMm,
  measureMinPolygonFeatureWidthMm,
  radToDeg,
  roundMm,
  segmentsIntersect2D,
  signedArea2D,
  stripCollinearPolygon2D,
  vec2Cross,
  vec2Distance,
  vec2Dot,
  vec2NormalizeSafe,
  vec2Sub,
} from '../geometry/index.ts';

const DATA_URL_PREFIX_RE = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/=\s]+)$/i;

/**
 * Checks whether a string is a valid PNG or JPEG base64 data URL within the R3 size cap.
 */
export function isValidCustomImageDataUrl(url: string): {
  readonly valid: boolean;
  readonly reason?: string;
} {
  if (typeof url !== 'string' || url.length === 0) {
    return { valid: false, reason: 'Image data URL must be a non-empty string.' };
  }
  if (url.length > SCISSORS_SAFE_CONSTANTS.CUSTOM_ASSET_MAX_DATA_URL_BYTES) {
    return {
      valid: false,
      reason: `Image data URL exceeds maximum size of ${SCISSORS_SAFE_CONSTANTS.CUSTOM_ASSET_MAX_DATA_URL_BYTES} bytes.`,
    };
  }
  const match = DATA_URL_PREFIX_RE.exec(url);
  if (!match) {
    return {
      valid: false,
      reason: 'Image data URL must use data:image/png;base64, or data:image/jpeg;base64, format.',
    };
  }
  const b64 = match[2]!.replace(/\s+/g, '');
  if (b64.length < 8 || b64.length % 4 === 1) {
    return { valid: false, reason: 'Image data URL contains invalid base64 payload.' };
  }
  return { valid: true };
}

function perpDistToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) return vec2Distance(p, a);
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function rdpSimplifyOpen(points: readonly Vec2[], epsilonMm: number): Vec2[] {
  if (points.length <= 2) return [...points];
  const first = points[0]!;
  const last = points[points.length - 1]!;
  let maxDist = -1;
  let splitIdx = 1;
  for (let i = 1; i < points.length - 1; i++) {
    const d = perpDistToSegment(points[i]!, first, last);
    if (d > maxDist) {
      maxDist = d;
      splitIdx = i;
    }
  }
  if (maxDist > epsilonMm) {
    const left = rdpSimplifyOpen(points.slice(0, splitIdx + 1), epsilonMm);
    const right = rdpSimplifyOpen(points.slice(splitIdx), epsilonMm);
    return [...left.slice(0, -1), ...right];
  }
  return [first, last];
}

function hasSelfIntersection(poly: Polygon2D): boolean {
  const n = poly.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a1 = poly[i]!;
    const a2 = poly[(i + 1) % n]!;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const b1 = poly[j]!;
      const b2 = poly[(j + 1) % n]!;
      if (segmentsIntersect2D(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  return false;
}

function computeConvexHullCCW(points: readonly Vec2[]): Vec2[] {
  const pts = [...points].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  if (pts.length <= 3) return ensureCCW2D(deduplicatePolygon2D(pts));

  const cross = (o: Vec2, a: Vec2, b: Vec2): number =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Vec2[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Vec2[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i]!;
    while (upper.length >= 2 && cross(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return deduplicatePolygon2D([...lower, ...upper], 1e-3);
}

/**
 * Measures the flat horizontal span along `y ≈ targetY` of a closed polygon.
 */
function measureHorizontalEdgeSpanAtY(poly: Polygon2D, targetY: number, tolMm = 0.5): {
  readonly minX: number;
  readonly maxX: number;
  readonly widthMm: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of poly) {
    if (Math.abs(p.y - targetY) <= tolMm) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
    }
  }
  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    return { minX: 0, maxX: 0, widthMm: 0 };
  }
  return { minX, maxX, widthMm: Math.max(0, maxX - minX) };
}

/**
 * Extracts left and right monotone flanks from a simple polygon in `[0..widthMm] x [0..heightMm]`.
 */
function extractHorizontalSpanSamples(
  rawPoly: readonly Vec2[],
  widthMm: number,
  heightMm: number,
  steps: number,
  marginMm: number,
): { readonly ys: number[]; readonly left: number[]; readonly right: number[] } {
  const ys: number[] = [];
  const left: number[] = new Array<number>(steps + 1).fill(NaN);
  const right: number[] = new Array<number>(steps + 1).fill(NaN);
  const stepY = heightMm / steps;
  const band = stepY * 0.45;
  const n = rawPoly.length;

  for (let k = 0; k <= steps; k++) {
    const y = (k / steps) * heightMm;
    ys.push(y);
    let minX = Infinity;
    let maxX = -Infinity;

    for (let i = 0; i < n; i++) {
      const a = rawPoly[i]!;
      const b = rawPoly[(i + 1) % n]!;

      if (Math.abs(a.y - y) <= band) {
        if (a.x < minX) minX = a.x;
        if (a.x > maxX) maxX = a.x;
      }

      const dy = b.y - a.y;
      if (Math.abs(dy) > 1e-9) {
        const t = (y - a.y) / dy;
        if (t >= -1e-6 && t <= 1 + 1e-6) {
          const ix = a.x + clamp(t, 0, 1) * (b.x - a.x);
          if (ix < minX) minX = ix;
          if (ix > maxX) maxX = ix;
        }
      }
    }

    if (Number.isFinite(minX) && Number.isFinite(maxX)) {
      left[k] = clamp(minX - marginMm, 0, widthMm);
      right[k] = clamp(maxX + marginMm, 0, widthMm);
    }
  }

  // Fill any missing rows by nearest-neighbor / linear interpolation
  let firstValid = -1;
  for (let k = 0; k <= steps; k++) {
    if (Number.isFinite(left[k]!)) {
      firstValid = k;
      break;
    }
  }
  if (firstValid === -1) {
    left.fill(0);
    right.fill(widthMm);
    return { ys, left, right };
  }
  for (let k = 0; k < firstValid; k++) {
    left[k] = left[firstValid]!;
    right[k] = right[firstValid]!;
  }
  let lastValid = firstValid;
  for (let k = firstValid + 1; k <= steps; k++) {
    if (Number.isFinite(left[k]!)) {
      if (k > lastValid + 1) {
        for (let m = lastValid + 1; m < k; m++) {
          const t = (m - lastValid) / (k - lastValid);
          left[m] = left[lastValid]! + t * (left[k]! - left[lastValid]!);
          right[m] = right[lastValid]! + t * (right[k]! - right[lastValid]!);
        }
      }
      lastValid = k;
    }
  }
  for (let k = lastValid + 1; k <= steps; k++) {
    left[k] = left[lastValid]!;
    right[k] = right[lastValid]!;
  }

  return { ys, left, right };
}

/**
 * Bridges narrow concave indentations along a 1D flank profile.
 * For the left flank (`isLeft = true`), inward dips are local maxima (larger x).
 * For the right flank (`isLeft = false`), inward dips are local minima (smaller x).
 */
function bridgeNarrowFlankNotches(
  ys: readonly number[],
  xs: number[],
  isLeft: boolean,
  bridgeSpanMm: number,
): void {
  const n = xs.length;
  for (let pass = 0; pass < 3; pass++) {
    const next = [...xs];
    for (let a = 0; a < n; a++) {
      for (let b = a + 2; b < n; b++) {
        const dy = ys[b]! - ys[a]!;
        if (dy > bridgeSpanMm) break;
        for (let k = a + 1; k < b; k++) {
          const t = (ys[k]! - ys[a]!) / dy;
          const chordX = xs[a]! + t * (xs[b]! - xs[a]!);
          if (isLeft) {
            if (next[k]! > chordX) next[k] = chordX;
          } else {
            if (next[k]! < chordX) next[k] = chordX;
          }
        }
      }
    }
    for (let i = 0; i < n; i++) xs[i] = next[i]!;
  }
}

/**
 * Checks whether a polygon meets all target scissors-safe criteria.
 */
function isPolygonScissorsSafe(
  poly: Polygon2D,
  minFeatureWidthMm: number,
  minConcaveOpeningMm: number,
  minConcaveAngleDeg: number,
): {
  readonly safe: boolean;
  readonly minFeatureMm: number;
  readonly minConcaveW: number;
  readonly minConcaveAngleDeg: number;
} {
  const clean = stripCollinearPolygon2D(ensureCCW2D(poly));
  if (clean.length < 3 || Math.abs(signedArea2D(clean)) < 1.0 || hasSelfIntersection(clean)) {
    return { safe: false, minFeatureMm: 0, minConcaveW: 0, minConcaveAngleDeg: 0 };
  }
  const minFeatureMm = measureMinPolygonFeatureWidthMm(clean);
  const concave = measureMinConcaveOpeningMm(clean);
  const safe =
    minFeatureMm >= minFeatureWidthMm - 0.05 &&
    concave.minWidthMm >= minConcaveOpeningMm - 0.05 &&
    concave.minAngleDeg >= minConcaveAngleDeg - 0.2;
  return {
    safe,
    minFeatureMm,
    minConcaveW: concave.minWidthMm,
    minConcaveAngleDeg: concave.minAngleDeg,
  };
}

/**
 * Iteratively removes reflex (concave) vertices whose notch opening is narrower than
 * `minConcaveOpeningMm` or sharper than `minConcaveAngleDeg`, preserving base and top anchors.
 */
function bridgeTightReflexVertices(
  poly: readonly Vec2[],
  widthMm: number,
  heightMm: number,
  minConcaveOpeningMm: number,
  minConcaveAngleDeg: number,
): Vec2[] {
  let current = ensureCCW2D(stripCollinearPolygon2D(poly));
  const isAnchor = (p: Vec2): boolean => p.y <= 0.15 || p.y >= heightMm - 0.15;

  for (let iter = 0; iter < 40; iter++) {
    const n = current.length;
    if (n <= 4) break;
    const concave = measureMinConcaveOpeningMm(current);
    if (
      concave.minWidthMm >= minConcaveOpeningMm - 0.05 &&
      concave.minAngleDeg >= minConcaveAngleDeg - 0.2
    ) {
      break;
    }

    // Find the worst non-anchor reflex vertex to bridge
    let worstIdx = -1;
    let worstScore = Infinity;
    for (let i = 0; i < n; i++) {
      const curr = current[i]!;
      if (isAnchor(curr)) continue;
      const prev = current[(i - 1 + n) % n]!;
      const next = current[(i + 1) % n]!;
      const d1 = vec2NormalizeSafe(vec2Sub(curr, prev));
      const d2 = vec2NormalizeSafe(vec2Sub(next, curr));
      if (vec2Cross(d1, d2) < -1e-6) {
        const turnDeg = radToDeg(Math.acos(clamp(vec2Dot(d1, d2), -1, 1)));
        const extAngle = 180 - turnDeg;
        const mouthW = vec2Distance(prev, next);
        const score = Math.min(mouthW / minConcaveOpeningMm, extAngle / minConcaveAngleDeg);
        if (score < worstScore) {
          worstScore = score;
          worstIdx = i;
        }
      }
    }

    if (worstIdx === -1) break;
    const candidate = current.filter((_, idx) => idx !== worstIdx);
    const cleaned = ensureCCW2D(stripCollinearPolygon2D(candidate));
    if (cleaned.length < 3 || hasSelfIntersection(cleaned)) break;
    // Keep x within [0..widthMm]
    current = cleaned.map((p) => ({
      x: roundMm(clamp(p.x, 0, widthMm)),
      y: roundMm(clamp(p.y, 0, heightMm)),
    }));
  }
  return current;
}

function polygonsNearlyEqual(a: Polygon2D, b: Polygon2D, epsMm = 0.08): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (vec2Distance(a[i]!, b[i]!) > epsMm) return false;
  }
  return true;
}

/**
 * Converts a raw user contour polygon (in mm) into a scissors-safe closed silhouette:
 * - >= 6.0 mm minimum feature width
 * - >= 8.0 mm / >= 60 deg concave openings (no narrow trapped notches)
 * - 0 interior cutouts
 * - Flat full-width base at y = 0 and centered >= 12.0 mm flat top mountain bridge at y = heightMm for standees
 * - Flat full-width base at y = 0 and scissors-safe riser/crest silhouette with >= 14 mm & >= 50% ridge bridge shoulders for parallel-stage targets
 */
export function smoothContourToScissorsSafe(
  rawOutlineMm: Polygon2D,
  options: ContourSmoothingOptions,
): SmoothedContourResult {
  const widthMm = Math.max(18, roundMm(options.widthMm));
  const heightMm = Math.max(20, roundMm(options.heightMm));
  const minFeatureTarget = Math.max(
    SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM,
    options.minFeatureWidthMm ?? SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM,
  );
  const minConcaveOpeningTarget = Math.max(
    SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_OPENING_MM,
    options.minConcaveOpeningMm ?? SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_OPENING_MM,
  );
  const minConcaveAngleTarget = Math.max(
    SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_ANGLE_DEG,
    options.minConcaveAngleDeg ?? SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_ANGLE_DEG,
  );
  const marginMm = Math.max(0, options.marginMm ?? 0);
  const isStandee = options.targetPrimitive === 'standee';

  const minTopBridgeTarget = isStandee
    ? Math.min(
        widthMm,
        Math.max(
          SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM,
          options.minTopBridgeWidthMm ?? SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM,
        ),
      )
    : Math.min(
        widthMm,
        Math.max(
          SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM,
          widthMm * SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_RATIO,
        ),
      );

  const fallbackRect: Vec2[] = [
    { x: 0, y: 0 },
    { x: widthMm, y: 0 },
    { x: widthMm, y: heightMm },
    { x: 0, y: heightMm },
  ];

  const finiteRaw = rawOutlineMm
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({
      x: clamp(p.x, 0, widthMm),
      y: clamp(p.y, 0, heightMm),
    }));

  if (finiteRaw.length < 3 || Math.abs(signedArea2D(finiteRaw)) < 1.0) {
    return {
      outlineMm: fallbackRect,
      widthMm,
      heightMm,
      ...(isStandee ? { topBridgeWidthMm: widthMm } : {}),
      minFeatureWidthMm: roundMm(Math.min(widthMm, heightMm)),
      concaveNotchCount: 0,
      wasSmoothed: true,
      scissorsSafe: true,
    };
  }

  // 1. Sample horizontal spans across heightMm (eliminates self-intersections, holes & trapped caves)
  const steps = clamp(Math.round(heightMm / 2.2), 10, 28);
  const { ys, left, right } = extractHorizontalSpanSamples(
    finiteRaw,
    widthMm,
    heightMm,
    steps,
    marginMm,
  );

  // 2. Enforce flat full-width base at y = 0
  left[0] = 0;
  right[0] = widthMm;

  // 3. Enforce top bridge constraint
  const rawTopSpan = Math.max(0, right[steps]! - left[steps]!);
  let resolvedTopBridgeW: number;
  if (isStandee) {
    resolvedTopBridgeW = roundMm(clamp(Math.max(minTopBridgeTarget, rawTopSpan), minTopBridgeTarget, widthMm));
    left[steps] = roundMm((widthMm - resolvedTopBridgeW) * 0.5);
    right[steps] = roundMm(widthMm - left[steps]!);
  } else {
    // For parallel-stage: symmetric top edge >= max(14 mm, 50% width) guarantees safe ridge shoulders
    resolvedTopBridgeW = roundMm(
      clamp(Math.max(minTopBridgeTarget, rawTopSpan), minTopBridgeTarget, widthMm),
    );
    left[steps] = roundMm((widthMm - resolvedTopBridgeW) * 0.5);
    right[steps] = roundMm(widthMm - left[steps]!);
  }

  // 4. Bridge narrow concave notches (< minConcaveOpeningTarget + 1.5 mm safety pad)
  const bridgeSpanMm = minConcaveOpeningTarget + 1.5;
  bridgeNarrowFlankNotches(ys, left, true, bridgeSpanMm);
  bridgeNarrowFlankNotches(ys, right, false, bridgeSpanMm);

  // 5. Enforce minimum horizontal feature width (>= minFeatureTarget + 0.6 mm safety pad) at every height
  const paddedMinWidth = Math.min(widthMm, minFeatureTarget + 0.6);
  for (let k = 1; k < steps; k++) {
    const span = right[k]! - left[k]!;
    if (span < paddedMinWidth) {
      const mid = (left[k]! + right[k]!) * 0.5;
      let newL = mid - paddedMinWidth * 0.5;
      let newR = mid + paddedMinWidth * 0.5;
      if (newL < 0) {
        newR = Math.min(widthMm, newR - newL);
        newL = 0;
      }
      if (newR > widthMm) {
        newL = Math.max(0, newL - (newR - widthMm));
        newR = widthMm;
      }
      left[k] = newL;
      right[k] = newR;
    }
  }

  // Re-pin base and top anchors after padding
  left[0] = 0;
  right[0] = widthMm;
  left[steps] = roundMm((widthMm - resolvedTopBridgeW) * 0.5);
  right[steps] = roundMm(widthMm - left[steps]!);

  // 6. Simplify left & right flanks cleanly with RDP so jagged hand strokes become smooth scissor cuts
  const rawLeftFlank: Vec2[] = ys.map((y, idx) => ({
    x: roundMm(clamp(left[idx]!, 0, widthMm)),
    y: roundMm(y),
  }));
  const rawRightFlank: Vec2[] = ys.map((y, idx) => ({
    x: roundMm(clamp(right[idx]!, 0, widthMm)),
    y: roundMm(y),
  }));

  const buildCandidatePolygon = (rdpEps: number): Vec2[] => {
    const simpLeft = rdpSimplifyOpen(rawLeftFlank, rdpEps);
    const simpRight = rdpSimplifyOpen(rawRightFlank, rdpEps);
    const assembled: Vec2[] = [
      { x: 0, y: 0 },
      { x: widthMm, y: 0 },
      ...simpRight.slice(1, -1),
      { x: roundMm(right[steps]!), y: heightMm },
      { x: roundMm(left[steps]!), y: heightMm },
      ...simpLeft.slice(1, -1).reverse(),
    ];
    return ensureCCW2D(stripCollinearPolygon2D(deduplicatePolygon2D(assembled, 0.1)));
  };

  let bestPoly = buildCandidatePolygon(0.8);
  bestPoly = bridgeTightReflexVertices(
    bestPoly,
    widthMm,
    heightMm,
    minConcaveOpeningTarget,
    minConcaveAngleTarget,
  );

  let check = isPolygonScissorsSafe(
    bestPoly,
    minFeatureTarget,
    minConcaveOpeningTarget,
    minConcaveAngleTarget,
  );

  // Progressive simplification fallback if micro-teeth or tight corners remain
  if (!check.safe) {
    for (const eps of [1.4, 2.2, 3.5]) {
      let cand = buildCandidatePolygon(eps);
      cand = bridgeTightReflexVertices(
        cand,
        widthMm,
        heightMm,
        minConcaveOpeningTarget,
        minConcaveAngleTarget,
      );
      const candCheck = isPolygonScissorsSafe(
        cand,
        minFeatureTarget,
        minConcaveOpeningTarget,
        minConcaveAngleTarget,
      );
      if (candCheck.safe) {
        bestPoly = cand;
        check = candCheck;
        break;
      }
    }
  }

  // Convex-hull fallback (guaranteed 0 concave notches, preserving flat base & top bridge)
  if (!check.safe) {
    const hull = computeConvexHullCCW([
      ...bestPoly,
      { x: 0, y: 0 },
      { x: widthMm, y: 0 },
      { x: roundMm(left[steps]!), y: heightMm },
      { x: roundMm(right[steps]!), y: heightMm },
    ]);
    const hullCheck = isPolygonScissorsSafe(
      hull,
      minFeatureTarget,
      minConcaveOpeningTarget,
      minConcaveAngleTarget,
    );
    if (hullCheck.safe) {
      bestPoly = hull.map((p) => ({ x: roundMm(p.x), y: roundMm(p.y) }));
      check = hullCheck;
    } else {
      bestPoly = fallbackRect;
      check = isPolygonScissorsSafe(
        bestPoly,
        minFeatureTarget,
        minConcaveOpeningTarget,
        minConcaveAngleTarget,
      );
    }
  }

  const finalOutline = ensureCCW2D(
    stripCollinearPolygon2D(
      bestPoly.map((p) => ({
        x: roundMm(clamp(p.x, 0, widthMm)),
        y: roundMm(clamp(p.y, 0, heightMm)),
      })),
    ),
  );

  const measuredTop = measureHorizontalEdgeSpanAtY(finalOutline, heightMm, 0.25);
  const finalMinFeature = Number.isFinite(check.minFeatureMm)
    ? roundMm(Math.min(check.minFeatureMm, Math.min(widthMm, heightMm)))
    : roundMm(Math.min(widthMm, heightMm));
  const notchCount = countConcaveNotches2D(finalOutline, 20);
  const normalizedInput = ensureCCW2D(stripCollinearPolygon2D(finiteRaw));
  const wasSmoothed = !polygonsNearlyEqual(normalizedInput, finalOutline);

  return {
    outlineMm: finalOutline,
    widthMm,
    heightMm,
    ...(isStandee ? { topBridgeWidthMm: roundMm(Math.max(minTopBridgeTarget, measuredTop.widthMm)) } : {}),
    minFeatureWidthMm: finalMinFeature,
    concaveNotchCount: notchCount,
    wasSmoothed,
    scissorsSafe: check.safe,
  };
}

/**
 * Validates a CustomAssetSpec against all Foldorio R3 classroom scissors-safe constraints:
 * - >= 6.0 mm min feature width (error < 4.0 mm floor, warning < 6.0 mm target)
 * - >= 8.0 mm / >= 60 deg concave openings (error < 5.0 mm floor, warning < 8.0 mm or < 60 deg)
 * - Standee flat base & top mountain bridge >= 12.0 mm
 * - Parallel-stage flat base & ridge bridge >= 14.0 mm & >= 50% width
 * - Valid PNG/JPEG data URLs within CUSTOM_ASSET_MAX_DATA_URL_BYTES
 * - Valid vector strokes
 */
export function validateCustomAsset(asset: CustomAssetSpec): CustomAssetValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!asset.id || !asset.id.trim()) {
    errors.push('Custom asset id is required.');
  }
  if (!asset.name || !asset.name.trim()) {
    errors.push('Custom asset name is required.');
  }
  if (asset.kind !== 'drawing' && asset.kind !== 'image') {
    errors.push('Custom asset kind must be "drawing" or "image".');
  }
  if (asset.targetPrimitive !== 'standee' && asset.targetPrimitive !== 'parallel-stage') {
    errors.push('Custom asset targetPrimitive must be "standee" or "parallel-stage".');
  }
  if (!Number.isFinite(asset.widthMm) || asset.widthMm < SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM) {
    errors.push('Custom asset width is below minimum feature width.');
  }
  if (!Number.isFinite(asset.heightMm) || asset.heightMm < SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM) {
    errors.push('Custom asset height is below minimum feature width.');
  }
  if (asset.depthMm !== undefined && (!Number.isFinite(asset.depthMm) || asset.depthMm < 6 || asset.depthMm > 60)) {
    errors.push('Custom asset depthMm must be a finite number in [6, 60] mm.');
  }

  // Validate optional raster image data URLs
  if (asset.colorImageDataUrl !== undefined) {
    const check = isValidCustomImageDataUrl(asset.colorImageDataUrl);
    if (!check.valid) errors.push(`colorImageDataUrl: ${check.reason}`);
  }
  if (asset.bwOutlineDataUrl !== undefined) {
    const check = isValidCustomImageDataUrl(asset.bwOutlineDataUrl);
    if (!check.valid) errors.push(`bwOutlineDataUrl: ${check.reason}`);
  }

  // Validate optional vector strokes
  if (asset.vectorStrokes !== undefined) {
    for (let i = 0; i < asset.vectorStrokes.length; i++) {
      const st = asset.vectorStrokes[i]!;
      if (!Array.isArray(st.points) || st.points.length < 2) {
        errors.push(`vectorStrokes[${i}] must have at least 2 points.`);
      } else if (st.points.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
        errors.push(`vectorStrokes[${i}] contains non-finite coordinates.`);
      }
      if (!Number.isFinite(st.widthMm) || st.widthMm <= 0) {
        errors.push(`vectorStrokes[${i}].widthMm must be a positive finite number.`);
      }
      if (typeof st.color !== 'string' || st.color.trim().length === 0) {
        errors.push(`vectorStrokes[${i}].color must be a non-empty color string.`);
      }
    }
  }

  // Validate outline polygon
  let minFeatureWidthMm = 0;
  let concaveNotchCount = 0;
  let measuredTopBridgeMm: number | undefined = asset.topBridgeWidthMm;

  if (!Array.isArray(asset.outlineMm) || asset.outlineMm.length < 3) {
    errors.push('Custom asset outline needs at least 3 points.');
  } else if (asset.outlineMm.some((p) => !Number.isFinite(p.x) || !Number.isFinite(p.y))) {
    errors.push('Custom asset outline contains non-finite coordinates.');
  } else {
    const clean = ensureCCW2D(stripCollinearPolygon2D(deduplicatePolygon2D(asset.outlineMm, 1e-3)));
    if (clean.length < 3 || Math.abs(signedArea2D(clean)) < 1.0) {
      errors.push('Custom asset outline has degenerate zero area.');
    } else if (hasSelfIntersection(clean)) {
      errors.push('Custom asset outline is self-intersecting.');
    } else {
      const rawMinFeat = measureMinPolygonFeatureWidthMm(clean);
      minFeatureWidthMm = Number.isFinite(rawMinFeat)
        ? roundMm(Math.min(rawMinFeat, Math.min(asset.widthMm, asset.heightMm)))
        : roundMm(Math.min(asset.widthMm, asset.heightMm));
      concaveNotchCount = countConcaveNotches2D(clean, 20);

      if (minFeatureWidthMm < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_FEATURE_WIDTH_MM - 0.01) {
        errors.push(
          `Custom asset feature width (${minFeatureWidthMm.toFixed(1)} mm) is below ${SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_FEATURE_WIDTH_MM} mm hard floor.`,
        );
      } else if (minFeatureWidthMm < SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM - 0.01) {
        warnings.push(
          `Custom asset feature width (${minFeatureWidthMm.toFixed(1)} mm) is below ${SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM} mm scissors-safe target.`,
        );
      }

      const concave = measureMinConcaveOpeningMm(clean);
      if (concave.minWidthMm < SCISSORS_SAFE_CONSTANTS.TRICKY_CONCAVE_OPENING_MM - 0.01) {
        errors.push(
          `Custom asset has a concave notch narrower than ${SCISSORS_SAFE_CONSTANTS.TRICKY_CONCAVE_OPENING_MM} mm (${concave.minWidthMm.toFixed(1)} mm).`,
        );
      } else if (
        concave.minWidthMm < SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_OPENING_MM - 0.01 ||
        concave.minAngleDeg < SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_ANGLE_DEG - 0.1
      ) {
        warnings.push(
          `Custom asset has a tight concave notch (${concave.minWidthMm.toFixed(1)} mm / ${concave.minAngleDeg.toFixed(0)} deg).`,
        );
      }

      const baseSpan = measureHorizontalEdgeSpanAtY(clean, 0, 0.5);
      if (baseSpan.widthMm < SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM) {
        errors.push('Custom asset must have a flat base along y = 0.');
      }

      if (asset.targetPrimitive === 'standee') {
        const topSpan = measureHorizontalEdgeSpanAtY(clean, asset.heightMm, 0.5);
        const effectiveTopBridge =
          asset.topBridgeWidthMm !== undefined
            ? Math.min(asset.topBridgeWidthMm, topSpan.widthMm)
            : topSpan.widthMm;
        measuredTopBridgeMm = roundMm(effectiveTopBridge);
        if (effectiveTopBridge < SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM - 0.05) {
          errors.push(
            `Standee top mountain bridge (${effectiveTopBridge.toFixed(1)} mm) must be at least ${SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM} mm.`,
          );
        }
      } else {
        const topSpan = measureHorizontalEdgeSpanAtY(clean, asset.heightMm, 0.5);
        const minRidgeBridge = Math.min(
          asset.widthMm,
          Math.max(
            SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM,
            asset.widthMm * SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_RATIO,
          ),
        );
        if (topSpan.widthMm < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_RIDGE_CREST_BRIDGE_MM - 0.05) {
          // Allow crest-shaped outlines only if width at upper shoulder is >= minRidgeBridge
          const shoulderY = Math.max(asset.heightMm * 0.72, asset.heightMm - 10);
          const shoulderSamples = extractHorizontalSpanSamples(clean, asset.widthMm, asset.heightMm, 12, 0);
          const shoulderIdx = clamp(Math.round((shoulderY / asset.heightMm) * 12), 1, 11);
          const shoulderW = shoulderSamples.right[shoulderIdx]! - shoulderSamples.left[shoulderIdx]!;
          if (shoulderW < minRidgeBridge - 0.1) {
            warnings.push(
              `Parallel-stage ridge bridge (${topSpan.widthMm.toFixed(1)} mm) is narrower than ${minRidgeBridge.toFixed(1)} mm scissors-safe target.`,
            );
          }
        } else if (topSpan.widthMm < minRidgeBridge - 0.1) {
          warnings.push(
            `Parallel-stage ridge bridge (${topSpan.widthMm.toFixed(1)} mm) is narrower than ${minRidgeBridge.toFixed(1)} mm target.`,
          );
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    scissorsSafe: errors.length === 0 && warnings.length === 0,
    errors,
    warnings,
    minFeatureWidthMm,
    concaveNotchCount,
    ...(measuredTopBridgeMm !== undefined ? { topBridgeWidthMm: measuredTopBridgeMm } : {}),
  };
}

/**
 * Extracts left/right interior side profiles from a closed silhouette polygon for a parallel-stage riser.
 */
function extractParallelStageRiserProfiles(
  outlineMm: Polygon2D,
  assetWidthMm: number,
  assetHeightMm: number,
  targetWidthMm: number,
  targetRiserHeightMm: number,
): {
  readonly ridgeWidthMm: number;
  readonly riserLeftProfile?: readonly Vec2[];
  readonly riserRightProfile?: readonly Vec2[];
} {
  const clean = ensureCCW2D(stripCollinearPolygon2D(deduplicatePolygon2D(outlineMm, 1e-3)));
  const sx = assetWidthMm > 0 ? targetWidthMm / assetWidthMm : 1;
  const sy = assetHeightMm > 0 ? targetRiserHeightMm / assetHeightMm : 1;

  if (clean.length < 3) {
    return { ridgeWidthMm: targetWidthMm };
  }

  const scaled = clean.map((p) => ({
    x: roundMm(clamp(p.x * sx, 0, targetWidthMm)),
    y: roundMm(clamp(p.y * sy, 0, targetRiserHeightMm)),
  }));

  const yTol = 0.35;
  let blIdx = 0;
  let brIdx = 0;
  let tlIdx = 0;
  let trIdx = 0;
  let bestBlX = Infinity;
  let bestBrX = -Infinity;
  let bestTlX = Infinity;
  let bestTrX = -Infinity;

  for (let i = 0; i < scaled.length; i++) {
    const p = scaled[i]!;
    if (p.y <= yTol) {
      if (p.x < bestBlX) {
        bestBlX = p.x;
        blIdx = i;
      }
      if (p.x > bestBrX) {
        bestBrX = p.x;
        brIdx = i;
      }
    }
    if (p.y >= targetRiserHeightMm - yTol) {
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

  // Symmetric ridge width matching buildStagePanelPolygon2D's centered `inset = (w - rw) / 2`
  const minSafeRidgeW = Math.min(
    targetWidthMm,
    Math.max(
      SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM,
      targetWidthMm * SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_RATIO,
    ),
  );
  const rawTopW =
    Number.isFinite(bestTlX) && Number.isFinite(bestTrX) && bestTrX > bestTlX
      ? bestTrX - bestTlX
      : targetWidthMm;
  const maxSymmetricInset = Math.max(0, (targetWidthMm - minSafeRidgeW) * 0.5);
  const topInset =
    Number.isFinite(bestTlX) && Number.isFinite(bestTrX)
      ? clamp(Math.min(bestTlX, targetWidthMm - bestTrX), 0, maxSymmetricInset)
      : 0;
  const ridgeWidthMm = roundMm(
    clamp(Math.min(targetWidthMm - 2 * topInset, Math.max(minSafeRidgeW, rawTopW)), minSafeRidgeW, targetWidthMm),
  );

  // Trace right flank CCW from brIdx -> trIdx (interior points only, strictly inside (0, targetRiserHeightMm))
  const rightPts: Vec2[] = [];
  if (Number.isFinite(bestBrX) && Number.isFinite(bestTrX)) {
    for (let step = 0; step < scaled.length; step++) {
      const idx = (brIdx + step) % scaled.length;
      const p = scaled[idx]!;
      if (p.y > yTol && p.y < targetRiserHeightMm - yTol) {
        rightPts.push(p);
      }
      if (idx === trIdx) break;
    }
  }

  // Trace left flank CCW from tlIdx -> blIdx, then reverse to go bottom -> top
  const leftTopDown: Vec2[] = [];
  if (Number.isFinite(bestTlX) && Number.isFinite(bestBlX)) {
    for (let step = 0; step < scaled.length; step++) {
      const idx = (tlIdx + step) % scaled.length;
      const p = scaled[idx]!;
      if (p.y > yTol && p.y < targetRiserHeightMm - yTol) {
        leftTopDown.push(p);
      }
      if (idx === blIdx) break;
    }
  }
  const leftPts = leftTopDown.reverse();

  return {
    ridgeWidthMm,
    ...(leftPts.length > 0 ? { riserLeftProfile: leftPts } : {}),
    ...(rightPts.length > 0 ? { riserRightProfile: rightPts } : {}),
  };
}

/**
 * Adapts a CustomAssetSpec into a CatalogRecipe so Snap-Zone Solver, 3D drag ghosts,
 * and scene compilation handle custom standees and pop-ups through the exact same pipeline.
 */
export function customAssetToRecipe(asset: CustomAssetSpec): CatalogRecipe {
  const isStandee = asset.targetPrimitive === 'standee';
  const depthMm = isStandee
    ? SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM
    : Math.max(12, Math.min(28, asset.depthMm ?? 14));

  return {
    id: asset.id,
    world: 'storybook-castle',
    category: 'world-item',
    name: { en: asset.name, de: asset.nameDe ?? asset.name },
    primitive: isStandee ? 'standee' : 'parallel-stage',
    allowedZones: isStandee ? ['floor-standee'] : ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: {
      widthMm: asset.widthMm,
      heightMm: asset.heightMm,
      depthMm,
    },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: {
      primary: '#fffdf7',
      secondary: '#f2eadc',
      roof: '#e4d8c3',
      foliage: '#95ba94',
      accent: '#e6c26e',
      trim: '#25292e',
    },
    buildProfile: (sizeMm) => {
      if (isStandee) {
        const sx = asset.widthMm > 0 ? sizeMm.widthMm / asset.widthMm : 1;
        const sy = asset.heightMm > 0 ? sizeMm.heightMm / asset.heightMm : 1;
        const scaledOutline = asset.outlineMm.map((p) => ({
          x: roundMm(clamp(p.x * sx, 0, sizeMm.widthMm)),
          y: roundMm(clamp(p.y * sy, 0, sizeMm.heightMm)),
        }));
        const topSpan = measureHorizontalEdgeSpanAtY(scaledOutline, sizeMm.heightMm, 0.5);
        const topBridgeWidthMm = roundMm(
          Math.min(
            sizeMm.widthMm,
            Math.max(
              SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM,
              (asset.topBridgeWidthMm ?? topSpan.widthMm) * sx,
            ),
          ),
        );
        return {
          primitive: 'standee',
          silhouetteOutline: scaledOutline,
          topBridgeWidthMm,
          floorFlapMm: SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM,
          frontArt: [],
        };
      }

      const stageProfiles = extractParallelStageRiserProfiles(
        asset.outlineMm,
        asset.widthMm,
        asset.heightMm,
        sizeMm.widthMm,
        sizeMm.heightMm,
      );

      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: stageProfiles.ridgeWidthMm,
        ...(stageProfiles.riserLeftProfile ? { riserLeftProfile: stageProfiles.riserLeftProfile } : {}),
        ...(stageProfiles.riserRightProfile ? { riserRightProfile: stageProfiles.riserRightProfile } : {}),
        artByPanel: {
          'stage-riser': [],
          'stage-deck': [],
        },
      };
    },
  };
}
