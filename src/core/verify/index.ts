/**
 * Physical Verification, Hosted Tab Analysis, 3D Swept Collision & Unified Print Budget (MIT License).
 */

import type {
  AABB3D,
  CompiledScene,
  CrossBridgeMechanism,
  FlatNetResult,
  HostedTabFootprint,
  MechanismPose3D,
  PanelDecal,
  PanelRole,
  ParallelStageMechanism,
  ParentMountSurface,
  Polygon2D,
  PopUpMechanism,
  PrintBudget,
  ScissorsSafetyLevel,
  SolvedPanel3D,
  Vec2,
  VerificationDiagnostic,
  VerificationReport,
  VFoldMechanism,
} from '../types.ts';
import {
  CAPTION_STAGE_MARGIN_MM,
  SCENE_CAPTION_TARGET_ID,
  SCISSORS_SAFE_CONSTANTS,
} from '../types.ts';
import {
  aabbOverlap3D,
  buildCrossBridgePolygon2D,
  buildStagePanelPolygon2D,
  buildVFoldWingPolygon2D,
  checkInwardStageTabClearance,
  clamp,
  computeAABB2D,
  computeAABB3D,
  computeParallelStageTabParams,
  convexPolygonsOverlap2D,
  countConcaveNotches2D,
  degToRad,
  distPointToSegment2D,
  expandAABB3D,
  measureMinConcaveOpeningMm,
  measureMinPolygonFeatureWidthMm,
  minDistancePolygonEdges2D,
  pointInPolygon2D,
  polygonInsidePolygon2D,
  polygonPerimeter2D,
  polygonsOverlap2D,
  radToDeg,
  rotate2,
  stripCollinearPolygon2D,
  unionAABB3D,
  vec3Dot,
} from '../geometry/index.ts';
import { validateCustomAsset } from '../custom/index.ts';
import { isMountCompatible } from '../model/index.ts';
import {
  computeMechanismHingeFrame,
  solveMechanismPosesForVerify,
  solveSingleMechanismForVerify,
} from '../kinematics/index.ts';
import {
  computePanelTriangulationIndices,
  trianglesIntersect3D,
  type Triangle3D,
} from './collision.ts';
import { computeMechanismTabFootprints, computeVFoldTabStartSetbackMm } from './tabs.ts';

export {
  computeMechanismTabFootprints,
  computePanelTriangulationIndices,
  computeVFoldTabStartSetbackMm,
  trianglesIntersect3D,
};

const FLAT_CLOSURE_ANGLE_TOL_DEG = 0.5;
const FLAT_CLOSURE_MM_TOL = 0.25;
const BINDING_TOL = 1e-3;
const BOUNDS_TOL_MM = 1e-4;
const TOUCH_TOLERANCE_MM = 0.25;
const PARENT_PANEL_TOL_MM = 0.25;
const DECAL_BOUNDS_TOL_MM = 0.35;
const RIDGE_ON_LINE_TOL_MM = 0.25;
const DUAL_STAGE_OFFSET_TOL_MM = 0.5;
const TAB_STAGE_EDGE_MARGIN_MM = 1.0;
const TAB_OVERLAP_TOL_MM = 0.25;
const RIDGE_CREST_SIDE_SLIVER_MIN_MM = 1.5;
const RIDGE_CREST_EDGE_FLUSH_TOL_MM = 0.15;
const RIDGE_CREST_OUTSIDE_TOL_MM = 0.2;

const COARSE_ANGLES_DEG: readonly number[] = [
  0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 135, 140, 150, 160, 170, 180,
];

function getHostPanelRole(surface: ParentMountSurface): PanelRole {
  switch (surface) {
    case 'stage-back-hinge':
      return 'stage-deck';
    case 'stage-front-hinge':
      return 'stage-riser';
    case 'vfold-front-hinge':
      return 'v-front-wing';
    case 'vfold-back-hinge':
      return 'v-back-wing';
  }
}

function minDistanceToPolyline2D(pt: Vec2, chain: readonly Vec2[]): number {
  let minD = Infinity;
  for (let i = 0; i + 1 < chain.length; i++) {
    const d = distPointToSegment2D(pt, chain[i]!, chain[i + 1]!);
    if (d < minD) minD = d;
  }
  return minD;
}

function minDistanceToPolygonBoundary2D(pt: Vec2, poly: Polygon2D): number {
  let minD = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const d = distPointToSegment2D(pt, poly[i]!, poly[(i + 1) % poly.length]!);
    if (d < minD) minD = d;
  }
  return minD;
}

function measureRidgeCrestBridgesMm(stage: ParallelStageMechanism): {
  readonly totalBridgeMm: number;
  readonly maxSingleBridgeMm: number;
} {
  const w = stage.widthMm;
  const rw = stage.ridgeWidthMm ?? w;
  if (!stage.ridgeCrestProfile || stage.ridgeCrestProfile.length === 0) {
    return { totalBridgeMm: rw, maxSingleBridgeMm: rw };
  }

  const inset = (w - rw) * 0.5;
  const xMin = inset;
  const xMax = w - inset;
  const Lr = stage.riserLengthMm;

  const polyline: Vec2[] = [{ x: xMin, y: Lr }, ...stage.ridgeCrestProfile, { x: xMax, y: Lr }];

  const intervals: [number, number][] = [];
  for (let i = 0; i < polyline.length - 1; i++) {
    const a = polyline[i]!;
    const b = polyline[i + 1]!;
    if (Math.abs(a.y - Lr) <= RIDGE_ON_LINE_TOL_MM && Math.abs(b.y - Lr) <= RIDGE_ON_LINE_TOL_MM) {
      const lo = Math.max(xMin, Math.min(a.x, b.x));
      const hi = Math.min(xMax, Math.max(a.x, b.x));
      if (hi > lo + 1e-6) {
        intervals.push([lo, hi]);
      }
    }
  }

  if (intervals.length === 0) {
    return { totalBridgeMm: 0, maxSingleBridgeMm: 0 };
  }
  intervals.sort((a, b) => a[0] - b[0]);

  let totalBridgeMm = 0;
  let maxSingleBridgeMm = 0;
  let curLo = intervals[0]![0];
  let curHi = intervals[0]![1];
  for (let i = 1; i < intervals.length; i++) {
    const [lo, hi] = intervals[i]!;
    if (lo <= curHi + 1e-3) {
      curHi = Math.max(curHi, hi);
    } else {
      const span = curHi - curLo;
      totalBridgeMm += span;
      if (span > maxSingleBridgeMm) maxSingleBridgeMm = span;
      curLo = lo;
      curHi = hi;
    }
  }
  const lastSpan = curHi - curLo;
  totalBridgeMm += lastSpan;
  if (lastSpan > maxSingleBridgeMm) maxSingleBridgeMm = lastSpan;
  return { totalBridgeMm, maxSingleBridgeMm };
}

interface RidgeCrestDeckIntegrity {
  readonly maxOutsideDeckMm: number;
  readonly connectedRidgeMm: number;
  readonly maxConnectedBridgeMm: number;
  readonly minDeckNeckWidthMm: number;
  readonly minSideSliverMm: number;
  readonly valid: boolean;
}

function inspectRidgeCrestDeckIntegrity(stage: ParallelStageMechanism): RidgeCrestDeckIntegrity {
  const w = stage.widthMm;
  const rw = stage.ridgeWidthMm ?? w;
  const Lr = stage.riserLengthMm;
  const Ld = stage.deckLengthMm;

  if (!stage.ridgeCrestProfile || stage.ridgeCrestProfile.length === 0 || w <= 0 || Ld <= 0 || Lr <= 0) {
    return {
      maxOutsideDeckMm: 0,
      connectedRidgeMm: rw,
      maxConnectedBridgeMm: rw,
      minDeckNeckWidthMm: Math.min(w, rw),
      minSideSliverMm: Infinity,
      valid: true,
    };
  }

  const inset = (w - rw) * 0.5;
  const totalLen = Lr + Ld;
  const deckStripPoly = buildStagePanelPolygon2D(stage, 'deck', false);
  const riserStripPoly: Vec2[] = buildStagePanelPolygon2D(stage, 'riser', true).map((p) => ({
    x: p.x,
    y: totalLen - p.y,
  }));

  const ridgeLeft: Vec2 = { x: inset, y: Ld };
  const ridgeRight: Vec2 = { x: w - inset, y: Ld };
  const crestStripPts: Vec2[] = stage.ridgeCrestProfile.map((p) => ({
    x: p.x,
    y: totalLen - p.y,
  }));
  const crestChain: Vec2[] = [ridgeLeft, ...crestStripPts, ridgeRight];
  const leftDeckChain: Vec2[] = [{ x: 0, y: 0 }, ...(stage.deckLeftProfile ?? []), ridgeLeft];
  const rightDeckChain: Vec2[] = [{ x: w, y: 0 }, ...(stage.deckRightProfile ?? []), ridgeRight];

  let maxOutsideDeckMm = 0;
  for (let i = 0; i + 1 < crestChain.length; i++) {
    const a = crestChain[i]!;
    const b = crestChain[i + 1]!;
    if (a.y >= Ld - RIDGE_ON_LINE_TOL_MM && b.y >= Ld - RIDGE_ON_LINE_TOL_MM) continue;
    for (let s = 0; s <= 4; s++) {
      const t = s / 4;
      const pt: Vec2 = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (pt.y >= Ld - RIDGE_ON_LINE_TOL_MM) continue;
      if (!pointInPolygon2D(pt, deckStripPoly, 0.05)) {
        const d = minDistanceToPolygonBoundary2D(pt, deckStripPoly);
        if (d > maxOutsideDeckMm) maxOutsideDeckMm = d;
      }
    }
  }

  let minSideSliverMm = Infinity;
  for (let i = 1; i < crestChain.length - 1; i++) {
    const pt = crestChain[i]!;
    if (pt.y >= Ld - RIDGE_ON_LINE_TOL_MM) continue;
    const prev = crestChain[i - 1]!;
    const next = crestChain[i + 1]!;
    const risesFromRidge =
      Math.abs(prev.y - Ld) <= RIDGE_ON_LINE_TOL_MM ||
      Math.abs(next.y - Ld) <= RIDGE_ON_LINE_TOL_MM;
    if (!risesFromRidge) continue;
    const dEdge = Math.min(
      minDistanceToPolyline2D(pt, leftDeckChain),
      minDistanceToPolyline2D(pt, rightDeckChain),
    );
    if (dEdge > RIDGE_CREST_EDGE_FLUSH_TOL_MM && dEdge < minSideSliverMm) {
      minSideSliverMm = dEdge;
    }
  }

  const deckBounds = computeAABB2D(deckStripPoly);
  const deckSpanX = Math.max(1, deckBounds.maxX - deckBounds.minX);
  const step = Math.min(1.0, Math.max(0.5, Math.min(deckSpanX, Ld) / 24));
  const nx = Math.max(3, Math.ceil(deckSpanX / step) + 1);
  const ny = Math.max(3, Math.ceil(Ld / step) + 1);
  const solid = new Uint8Array(nx * ny);

  for (let iy = 0; iy < ny; iy++) {
    const y = iy * step;
    for (let ix = 0; ix < nx; ix++) {
      const p: Vec2 = { x: deckBounds.minX + ix * step, y };
      if (pointInPolygon2D(p, deckStripPoly, 0) && !pointInPolygon2D(p, riserStripPoly, 0)) {
        solid[iy * nx + ix] = 1;
      }
    }
  }

  const visited = new Uint8Array(nx * ny);
  const queue = new Int32Array(nx * ny);
  let qHead = 0;
  let qTail = 0;
  const startRow = Math.min(ny - 1, 1);
  for (let ix = 0; ix < nx; ix++) {
    const idx = startRow * nx + ix;
    if (solid[idx]) {
      visited[idx] = 1;
      queue[qTail++] = idx;
    }
  }

  while (qHead < qTail) {
    const cur = queue[qHead++]!;
    const cx = cur % nx;
    const cy = (cur - cx) / nx;
    if (cx > 0 && solid[cur - 1] && !visited[cur - 1]) {
      visited[cur - 1] = 1;
      queue[qTail++] = cur - 1;
    }
    if (cx + 1 < nx && solid[cur + 1] && !visited[cur + 1]) {
      visited[cur + 1] = 1;
      queue[qTail++] = cur + 1;
    }
    if (cy > 0 && solid[cur - nx] && !visited[cur - nx]) {
      visited[cur - nx] = 1;
      queue[qTail++] = cur - nx;
    }
    if (cy + 1 < ny && solid[cur + nx] && !visited[cur + nx]) {
      visited[cur + nx] = 1;
      queue[qTail++] = cur + nx;
    }
  }

  const ridgeRow = Math.max(
    startRow,
    Math.min(ny - 1, Math.floor((Ld - Math.max(0.35, step * 0.75)) / step)),
  );
  let totalRidgeCells = 0;
  let connectedRidgeCells = 0;
  let curBridgeRun = 0;
  let maxBridgeCells = 0;
  for (let ix = 0; ix < nx; ix++) {
    const idx = ridgeRow * nx + ix;
    if (solid[idx]) {
      totalRidgeCells++;
      if (visited[idx]) {
        connectedRidgeCells++;
        curBridgeRun++;
        if (curBridgeRun > maxBridgeCells) maxBridgeCells = curBridgeRun;
      } else {
        curBridgeRun = 0;
      }
    } else {
      curBridgeRun = 0;
    }
  }

  let minDeckNeckWidthMm = Infinity;
  for (let iy = startRow; iy <= ridgeRow; iy++) {
    let run = 0;
    let maxRun = 0;
    const rowOff = iy * nx;
    for (let ix = 0; ix < nx; ix++) {
      if (visited[rowOff + ix]) {
        run++;
        if (run > maxRun) maxRun = run;
      } else {
        run = 0;
      }
    }
    const rowMm = maxRun * step;
    if (rowMm < minDeckNeckWidthMm) minDeckNeckWidthMm = rowMm;
  }
  if (!Number.isFinite(minDeckNeckWidthMm)) minDeckNeckWidthMm = 0;

  const connectedRidgeMm = connectedRidgeCells * step;
  const totalRidgeSolidMm = totalRidgeCells * step;
  const maxConnectedBridgeMm = maxBridgeCells * step;

  const ridgeConnected =
    totalRidgeSolidMm > 0 &&
    connectedRidgeMm >= totalRidgeSolidMm * 0.85 &&
    connectedRidgeMm >=
      SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_RIDGE_CREST_BRIDGE_MM - Math.max(0.75, step * 1.5);
  const neckOk = minDeckNeckWidthMm >= SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_FEATURE_WIDTH_MM - step;
  const insideOk = maxOutsideDeckMm <= RIDGE_CREST_OUTSIDE_TOL_MM;
  const sliverOk = minSideSliverMm >= RIDGE_CREST_SIDE_SLIVER_MIN_MM;

  return {
    maxOutsideDeckMm,
    connectedRidgeMm,
    maxConnectedBridgeMm,
    minDeckNeckWidthMm,
    minSideSliverMm,
    valid: insideOk && ridgeConnected && neckOk && sliverOk,
  };
}

function verifyCutPolygonScissorsSafety(
  poly: Polygon2D,
  objectId: string,
  ownerLabel: string,
  panelName: string,
  diagnostics: VerificationDiagnostic[],
): void {
  const clean = stripCollinearPolygon2D(poly);
  const minFeatureMm = measureMinPolygonFeatureWidthMm(clean);
  if (minFeatureMm < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_FEATURE_WIDTH_MM - BOUNDS_TOL_MM) {
    diagnostics.push({
      code: 'FRAGILE_CUT_FEATURE',
      severity: 'error',
      objectId,
      messageKey: 'diag.FRAGILE_CUT_FEATURE',
      message: `${ownerLabel} (${panelName}) has a fragile cut feature (${minFeatureMm.toFixed(2)} mm < ${SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_FEATURE_WIDTH_MM} mm floor).`,
      details: {
        minFeatureWidthMm: Number(minFeatureMm.toFixed(2)),
        minRequiredMm: SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_FEATURE_WIDTH_MM,
        panel: panelName,
      },
    });
  } else if (minFeatureMm < SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM - BOUNDS_TOL_MM) {
    diagnostics.push({
      code: 'FRAGILE_CUT_FEATURE',
      severity: 'warning',
      objectId,
      messageKey: 'diag.FRAGILE_CUT_FEATURE',
      message: `${ownerLabel} (${panelName}) has a tricky cut feature (${minFeatureMm.toFixed(2)} mm < ${SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM} mm scissors-safe target).`,
      details: {
        minFeatureWidthMm: Number(minFeatureMm.toFixed(2)),
        minRequiredMm: SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM,
        panel: panelName,
      },
    });
  }

  const concave = measureMinConcaveOpeningMm(clean);
  if (concave.minWidthMm < SCISSORS_SAFE_CONSTANTS.TRICKY_CONCAVE_OPENING_MM - BOUNDS_TOL_MM) {
    diagnostics.push({
      code: 'CONCAVE_NOTCH_TOO_NARROW',
      severity: 'error',
      objectId,
      messageKey: 'diag.CONCAVE_NOTCH_TOO_NARROW',
      message: `${ownerLabel} (${panelName}) has a concave notch narrower than ${SCISSORS_SAFE_CONSTANTS.TRICKY_CONCAVE_OPENING_MM} mm (${concave.minWidthMm.toFixed(1)} mm).`,
      details: {
        minOpeningMm: Number(concave.minWidthMm.toFixed(2)),
        minAngleDeg: Number(concave.minAngleDeg.toFixed(1)),
        panel: panelName,
      },
    });
  } else if (
    concave.minWidthMm < SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_OPENING_MM - BOUNDS_TOL_MM ||
    concave.minAngleDeg < SCISSORS_SAFE_CONSTANTS.MIN_CONCAVE_ANGLE_DEG - 1e-2
  ) {
    diagnostics.push({
      code: 'CONCAVE_NOTCH_TOO_NARROW',
      severity: 'warning',
      objectId,
      messageKey: 'diag.CONCAVE_NOTCH_TOO_NARROW',
      message: `${ownerLabel} (${panelName}) has a tight concave notch (${concave.minWidthMm.toFixed(1)} mm / ${concave.minAngleDeg.toFixed(0)}°).`,
      details: {
        minOpeningMm: Number(concave.minWidthMm.toFixed(2)),
        minAngleDeg: Number(concave.minAngleDeg.toFixed(1)),
        panel: panelName,
      },
    });
  }
}

function verifyDecalsInsideHost(
  decals: readonly PanelDecal[] | undefined,
  objectId: string,
  ownerLabel: string,
  getHostPolygon: (panel: PanelDecal['panel']) => Polygon2D | undefined,
  diagnostics: VerificationDiagnostic[],
): void {
  if (!decals || decals.length === 0) return;
  for (const decal of decals) {
    const hostPoly = getHostPolygon(decal.panel);
    if (!hostPoly) continue;
    if (decal.isPolyline) {
      const outside = decal.points.some((pt) => !pointInPolygon2D(pt, hostPoly, DECAL_BOUNDS_TOL_MM));
      if (outside) {
        diagnostics.push({
          code: 'DECAL_OUT_OF_BOUNDS',
          severity: 'error',
          objectId,
          messageKey: 'diag.DECAL_OUT_OF_BOUNDS',
          message: `Artwork polyline "${decal.id}" on ${ownerLabel} (${decal.panel}) extends outside its panel cutline.`,
          details: { decalId: decal.id, panel: decal.panel },
        });
      }
      continue;
    }
    if (!polygonInsidePolygon2D(decal.points, hostPoly, DECAL_BOUNDS_TOL_MM)) {
      diagnostics.push({
        code: 'DECAL_OUT_OF_BOUNDS',
        severity: 'error',
        objectId,
        messageKey: 'diag.DECAL_OUT_OF_BOUNDS',
        message: `Decal "${decal.id}" on ${ownerLabel} (${decal.panel}) extends outside its panel cutline.`,
        details: { decalId: decal.id, panel: decal.panel },
      });
    }
  }
}

function verifyParentMounts(
  scene: CompiledScene,
  byId: ReadonlyMap<string, PopUpMechanism>,
  diagnostics: VerificationDiagnostic[],
): Set<string> {
  const validMountIds = new Set<string>();

  for (const mech of scene.mechanisms) {
    if (mech.kind === 'cross-bridge') {
      if (mech.parentMount) {
        diagnostics.push({
          code: 'INVALID_PARENT_MOUNT',
          severity: 'error',
          objectId: mech.id,
          otherObjectId: mech.parentMount.parentId,
          messageKey: 'diag.INVALID_PARENT_MOUNT',
          message: `Cross-bridge "${mech.name}" cannot use parentMount; use parentStageId instead.`,
          details: { parentId: mech.parentMount.parentId, surface: mech.parentMount.surface },
        });
        continue;
      }
      if (mech.parentStageId !== undefined) {
        if (mech.parentStageId === mech.id) {
          diagnostics.push({
            code: 'CIRCULAR_PARENT',
            severity: 'error',
            objectId: mech.id,
            otherObjectId: mech.id,
            messageKey: 'diag.CIRCULAR_PARENT',
            message: `Cross-bridge "${mech.name}" cannot reference itself as parentStageId.`,
          });
          continue;
        }
        const stage = byId.get(mech.parentStageId);
        if (!stage || stage.kind !== 'parallel-stage') {
          diagnostics.push({
            code: 'INVALID_PARENT_MOUNT',
            severity: 'error',
            objectId: mech.id,
            messageKey: 'diag.INVALID_PARENT_MOUNT',
            message: `Cross-bridge "${mech.name}" parentStageId "${mech.parentStageId}" must reference a parallel stage.`,
          });
          continue;
        }
      }
      if (mech.rightStageId !== undefined) {
        if (mech.rightStageId === mech.id) {
          diagnostics.push({
            code: 'CIRCULAR_PARENT',
            severity: 'error',
            objectId: mech.id,
            otherObjectId: mech.id,
            messageKey: 'diag.CIRCULAR_PARENT',
            message: `Cross-bridge "${mech.name}" cannot reference itself as rightStageId.`,
          });
          continue;
        }
        if (mech.rightStageId === mech.parentStageId) {
          diagnostics.push({
            code: 'INVALID_PARENT_MOUNT',
            severity: 'error',
            objectId: mech.id,
            otherObjectId: mech.rightStageId,
            messageKey: 'diag.INVALID_PARENT_MOUNT',
            message: `Cross-bridge "${mech.name}" rightStageId must differ from parentStageId.`,
          });
          continue;
        }
        const rightStage = byId.get(mech.rightStageId);
        if (!rightStage || rightStage.kind !== 'parallel-stage') {
          diagnostics.push({
            code: 'INVALID_PARENT_MOUNT',
            severity: 'error',
            objectId: mech.id,
            messageKey: 'diag.INVALID_PARENT_MOUNT',
            message: `Cross-bridge "${mech.name}" rightStageId "${mech.rightStageId}" must reference a parallel stage.`,
          });
          continue;
        }
      }
      validMountIds.add(mech.id);
      continue;
    }

    if (!mech.parentMount) {
      validMountIds.add(mech.id);
      continue;
    }

    const { parentId, surface } = mech.parentMount;
    if (parentId === mech.id) {
      diagnostics.push({
        code: 'CIRCULAR_PARENT',
        severity: 'error',
        objectId: mech.id,
        otherObjectId: mech.id,
        messageKey: 'diag.CIRCULAR_PARENT',
        message: `Mechanism "${mech.name}" cannot mount onto itself.`,
      });
      continue;
    }

    const parent = byId.get(parentId);
    if (!parent) {
      diagnostics.push({
        code: 'INVALID_PARENT_MOUNT',
        severity: 'error',
        objectId: mech.id,
        messageKey: 'diag.INVALID_PARENT_MOUNT',
        message: `Mechanism "${mech.name}" references missing parent "${parentId}".`,
      });
      continue;
    }

    const visited = new Set<string>([mech.id]);
    let cursor: PopUpMechanism | undefined = parent;
    let depth = 0;
    let isCircular = false;
    while (cursor) {
      depth++;
      if (visited.has(cursor.id)) {
        isCircular = true;
        break;
      }
      visited.add(cursor.id);
      if (!cursor.parentMount) break;
      cursor = byId.get(cursor.parentMount.parentId);
    }

    if (isCircular) {
      diagnostics.push({
        code: 'CIRCULAR_PARENT',
        severity: 'error',
        objectId: mech.id,
        otherObjectId: parentId,
        messageKey: 'diag.CIRCULAR_PARENT',
        message: `Mechanism "${mech.name}" is part of a circular parent mount chain.`,
      });
      continue;
    }

    if (depth > SCISSORS_SAFE_CONSTANTS.MAX_MOUNT_DEPTH) {
      diagnostics.push({
        code: 'INVALID_PARENT_MOUNT',
        severity: 'error',
        objectId: mech.id,
        otherObjectId: parentId,
        messageKey: 'diag.INVALID_PARENT_MOUNT',
        message: `Mechanism "${mech.name}" exceeds maximum mount depth (${SCISSORS_SAFE_CONSTANTS.MAX_MOUNT_DEPTH}).`,
      });
      continue;
    }

    if (!isMountCompatible(mech.kind, parent.kind, surface)) {
      diagnostics.push({
        code: 'INVALID_PARENT_MOUNT',
        severity: 'error',
        objectId: mech.id,
        otherObjectId: parentId,
        messageKey: 'diag.INVALID_PARENT_MOUNT',
        message: `Mechanism "${mech.name}" (${mech.kind}) cannot mount on "${parent.name}" (${parent.kind}) via "${surface}".`,
      });
      continue;
    }

    validMountIds.add(mech.id);
  }

  return validMountIds;
}

function computeSphericalSeparationDeg(
  alphaFDeg: number,
  alphaBDeg: number,
  hingeAngleDeg: number,
): number {
  const aF = degToRad(alphaFDeg);
  const aB = degToRad(alphaBDeg);
  const phi = degToRad(clamp(hingeAngleDeg, 0, 180));
  const cosPsi = clamp(
    Math.cos(aF) * Math.cos(aB) + Math.sin(aF) * Math.sin(aB) * Math.cos(phi),
    -1,
    1,
  );
  return radToDeg(Math.acos(cosPsi));
}

function verifyVFoldAnalytical(
  v: VFoldMechanism,
  scene: CompiledScene,
  byId: ReadonlyMap<string, PopUpMechanism>,
  diagnostics: VerificationDiagnostic[],
): boolean {
  const stage = scene.document.stage;
  const halfW = stage.widthMm * 0.5;
  const halfH = stage.heightMm * 0.5;
  const t = Math.max(0, scene.paperStock.thicknessMm);
  const margin = stage.edgeMarginMm;
  const xMin = -halfW + margin;
  const xMax = halfW - margin;
  const thicknessLayers = v.parentMount ? 2 : 1;
  const zMax = halfH - margin - thicknessLayers * t;

  if (
    !Number.isFinite(v.apexXMm) ||
    !Number.isFinite(v.ridgeLengthMm) ||
    v.ridgeLengthMm <= 0 ||
    !Number.isFinite(v.frontWingLengthMm) ||
    v.frontWingLengthMm <= 0 ||
    !Number.isFinite(v.backWingLengthMm) ||
    v.backWingLengthMm <= 0 ||
    (v.direction !== 1 && v.direction !== -1) ||
    !Number.isFinite(v.frontAngleDeg) ||
    v.frontAngleDeg < 12 ||
    v.frontAngleDeg > 168 ||
    !Number.isFinite(v.backAngleDeg) ||
    v.backAngleDeg < 12 ||
    v.backAngleDeg > 168 ||
    !Number.isFinite(v.frontWingAngleDeg) ||
    v.frontWingAngleDeg < 12 ||
    v.frontWingAngleDeg > 150 ||
    !Number.isFinite(v.backWingAngleDeg) ||
    v.backWingAngleDeg < 12 ||
    v.backWingAngleDeg > 150
  ) {
    diagnostics.push({
      code: 'INVALID_DIMENSIONS',
      severity: 'error',
      objectId: v.id,
      messageKey: 'diag.INVALID_DIMENSIONS',
      message: `V-fold "${v.name}" has out-of-range angles or non-positive dimensions.`,
    });
    return false;
  }

  // 1. 0° flat closure
  const dirSign = v.foldDirection === 'outward' ? -1 : 1;
  const gammaF = v.frontAngleDeg + dirSign * v.frontWingAngleDeg;
  const gammaB = v.backAngleDeg + dirSign * v.backWingAngleDeg;
  const mismatchDeg = Math.abs(gammaF - gammaB);

  if (
    mismatchDeg > FLAT_CLOSURE_ANGLE_TOL_DEG ||
    gammaF <= 2 ||
    gammaF >= 178 ||
    gammaB <= 2 ||
    gammaB >= 178
  ) {
    diagnostics.push({
      code: 'FLAT_CLOSURE_VIOLATION',
      severity: 'error',
      objectId: v.id,
      angleDeg: 0,
      messageKey: 'diag.FLAT_CLOSURE_VIOLATION',
      message: `V-fold "${v.name}" cannot close flat at 0° (${gammaF.toFixed(1)}° vs ${gammaB.toFixed(1)}°).`,
      details: { gammaFrontDeg: gammaF, gammaBackDeg: gammaB, mismatchDeg },
    });
  }

  // 2. Open clearance
  let maxPhiDeg = 180;
  if (v.parentMount) {
    const f90 = computeMechanismHingeFrame(v, scene, 90).angleDeg;
    const f135 = computeMechanismHingeFrame(v, scene, 135).angleDeg;
    const f180 = computeMechanismHingeFrame(v, scene, 180).angleDeg;
    maxPhiDeg = Math.max(f90, f135, f180);
  }
  const psiMax = computeSphericalSeparationDeg(v.frontAngleDeg, v.backAngleDeg, maxPhiDeg);
  const betaSum = v.frontWingAngleDeg + v.backWingAngleDeg;
  const betaDiff = Math.abs(v.frontWingAngleDeg - v.backWingAngleDeg);
  if (betaSum < psiMax - BINDING_TOL || betaDiff > psiMax + BINDING_TOL) {
    diagnostics.push({
      code: 'OPEN_BINDING',
      severity: 'error',
      objectId: v.id,
      angleDeg: 180,
      messageKey: 'diag.OPEN_BINDING',
      message: `V-fold "${v.name}" binds at 180° (wing sum ${betaSum.toFixed(1)}° < ${psiMax.toFixed(1)}°).`,
    });
  }

  // 3. Spine / parent hinge bounds
  if (!v.parentMount) {
    if (v.apexXMm < xMin - BOUNDS_TOL_MM || v.apexXMm > xMax + BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'SPINE_OUT_OF_BOUNDS',
        severity: 'error',
        objectId: v.id,
        messageKey: 'diag.SPINE_OUT_OF_BOUNDS',
        message: `V-fold "${v.name}" apex (${v.apexXMm.toFixed(1)} mm) lies outside spine bounds [${xMin.toFixed(1)}, ${xMax.toFixed(1)}] mm.`,
      });
    }
  } else {
    const parent = byId.get(v.parentMount.parentId)!;
    const surface = v.parentMount.surface;
    if (parent.kind === 'parallel-stage') {
      const pMinX = parent.xCenterMm - parent.widthMm * 0.5;
      const pMaxX = parent.xCenterMm + parent.widthMm * 0.5;
      if (v.apexXMm < pMinX - BOUNDS_TOL_MM || v.apexXMm > pMaxX + BOUNDS_TOL_MM) {
        diagnostics.push({
          code: 'SPINE_OUT_OF_BOUNDS',
          severity: 'error',
          objectId: v.id,
          otherObjectId: parent.id,
          messageKey: 'diag.SPINE_OUT_OF_BOUNDS',
          message: `Mounted V-fold "${v.name}" apex lies outside parent "${parent.name}" span.`,
        });
      }
      const s = v.direction === -1 ? -1 : 1;
      const isBack = surface === 'stage-back-hinge';
      const hostedAngle = degToRad(isBack ? v.frontAngleDeg : v.backAngleDeg);
      const hostedLen = isBack ? v.frontWingLengthMm : v.backWingLengthMm;
      const localTip = {
        x: v.apexXMm - pMinX + s * hostedLen * Math.cos(hostedAngle),
        y: hostedLen * Math.sin(hostedAngle),
      };
      const parentPoly = buildStagePanelPolygon2D(parent, isBack ? 'deck' : 'riser', false);
      if (!pointInPolygon2D(localTip, parentPoly, PARENT_PANEL_TOL_MM)) {
        diagnostics.push({
          code: 'PAGE_OVERHANG',
          severity: 'error',
          objectId: v.id,
          otherObjectId: parent.id,
          angleDeg: 0,
          messageKey: 'diag.PAGE_OVERHANG',
          message: `Mounted V-fold "${v.name}" extends outside parent "${parent.name}" panel boundaries.`,
        });
      }
    } else if (parent.kind === 'v-fold') {
      const isFront = surface === 'vfold-front-hinge';
      const maxSpan = isFront ? parent.frontWingLengthMm : parent.backWingLengthMm;
      if (v.apexXMm < -BOUNDS_TOL_MM || v.apexXMm > maxSpan + BOUNDS_TOL_MM) {
        diagnostics.push({
          code: 'SPINE_OUT_OF_BOUNDS',
          severity: 'error',
          objectId: v.id,
          otherObjectId: parent.id,
          messageKey: 'diag.SPINE_OUT_OF_BOUNDS',
          message: `Mounted V-fold "${v.name}" apex lies outside parent wing hinge.`,
        });
      }
      const s = v.direction === -1 ? -1 : 1;
      const aBRad = degToRad(v.backAngleDeg);
      const localTip = {
        x: v.apexXMm + s * v.backWingLengthMm * Math.cos(aBRad),
        y: v.backWingLengthMm * Math.sin(aBRad),
      };
      const parentWingPoly = buildVFoldWingPolygon2D(parent, isFront ? 'front' : 'back');
      if (!pointInPolygon2D(localTip, parentWingPoly, PARENT_PANEL_TOL_MM)) {
        diagnostics.push({
          code: 'PAGE_OVERHANG',
          severity: 'error',
          objectId: v.id,
          otherObjectId: parent.id,
          angleDeg: 0,
          messageKey: 'diag.PAGE_OVERHANG',
          message: `Mounted V-fold "${v.name}" extends outside parent "${parent.name}" wing boundaries.`,
        });
      }
    }
  }

  // 4. Closed 0° overhang
  const pose0 = solveSingleMechanismForVerify(v, scene, 0);
  const bb = pose0.boundingBox;
  if (
    bb.minX < xMin - BOUNDS_TOL_MM ||
    bb.maxX > xMax + BOUNDS_TOL_MM ||
    bb.minZ < -BOUNDS_TOL_MM ||
    bb.maxZ > zMax + BOUNDS_TOL_MM
  ) {
    diagnostics.push({
      code: 'PAGE_OVERHANG',
      severity: 'error',
      objectId: v.id,
      angleDeg: 0,
      messageKey: 'diag.PAGE_OVERHANG',
      message: `V-fold "${v.name}" protrudes past closed stage edges at 0° (Z max ${bb.maxZ.toFixed(1)} mm vs ${zMax.toFixed(1)} mm).`,
      details: { minXMm: bb.minX, maxXMm: bb.maxX, maxZMm: bb.maxZ, limitZMm: zMax },
    });
  }

  // 5. Scissors-safe feature width & concave notches on the joined two-wing flat cut outline
  const frontWingPoly = buildVFoldWingPolygon2D(v, 'front');
  const backWingPoly = buildVFoldWingPolygon2D(v, 'back');
  const betaFRad = degToRad(v.frontWingAngleDeg);
  const betaBRad = degToRad(v.backWingAngleDeg);
  const sinBF = Math.sin(betaFRad);
  const cosBF = Math.cos(betaFRad);
  const sinBB = Math.sin(betaBRad);
  const cosBB = Math.cos(betaBRad);
  const mapFrontToFlat = (p: Vec2): Vec2 => ({
    x: p.x * sinBF - p.y * cosBF,
    y: p.x * cosBF + p.y * sinBF,
  });
  const mapBackToFlat = (p: Vec2): Vec2 => ({
    x: -(p.x * sinBB - p.y * cosBB),
    y: p.x * cosBB + p.y * sinBB,
  });
  const joinedVFoldFlatPoly: Polygon2D = [
    { x: 0, y: 0 },
    mapFrontToFlat({ x: v.frontWingLengthMm, y: 0 }),
    ...(v.frontProfile ?? []).map(mapFrontToFlat),
    { x: 0, y: v.ridgeLengthMm },
    ...[...(v.backProfile ?? [])].reverse().map(mapBackToFlat),
    mapBackToFlat({ x: v.backWingLengthMm, y: 0 }),
  ];
  verifyCutPolygonScissorsSafety(
    joinedVFoldFlatPoly,
    v.id,
    `V-fold "${v.name}"`,
    'v-fold-flat',
    diagnostics,
  );

  // 6. Decal bounds
  verifyDecalsInsideHost(
    v.decals,
    v.id,
    `V-fold "${v.name}"`,
    (panel) =>
      panel === 'v-front-wing' ? frontWingPoly : panel === 'v-back-wing' ? backWingPoly : undefined,
    diagnostics,
  );

  return true;
}

function verifyParallelStageAnalytical(
  s: ParallelStageMechanism,
  scene: CompiledScene,
  byId: ReadonlyMap<string, PopUpMechanism>,
  diagnostics: VerificationDiagnostic[],
): boolean {
  const stage = scene.document.stage;
  const halfW = stage.widthMm * 0.5;
  const halfH = stage.heightMm * 0.5;
  const t = Math.max(0, scene.paperStock.thicknessMm);
  const margin = stage.edgeMarginMm;
  const xMin = -halfW + margin;
  const xMax = halfW - margin;
  const thicknessLayers = s.parentMount ? 2 : 1;
  const zMax = halfH - margin - thicknessLayers * t;
  const ridgeW = s.ridgeWidthMm ?? s.widthMm;

  if (
    !Number.isFinite(s.xCenterMm) ||
    !Number.isFinite(s.widthMm) ||
    s.widthMm <= 0 ||
    !Number.isFinite(ridgeW) ||
    ridgeW <= 0 ||
    !Number.isFinite(s.frontOffsetMm) ||
    s.frontOffsetMm <= 0 ||
    !Number.isFinite(s.backOffsetMm) ||
    s.backOffsetMm <= 0 ||
    !Number.isFinite(s.riserLengthMm) ||
    s.riserLengthMm <= 0 ||
    !Number.isFinite(s.deckLengthMm) ||
    s.deckLengthMm <= 0
  ) {
    diagnostics.push({
      code: 'INVALID_DIMENSIONS',
      severity: 'error',
      objectId: s.id,
      messageKey: 'diag.INVALID_DIMENSIONS',
      message: `Parallel stage "${s.name}" has non-positive or non-finite dimensions.`,
    });
    return false;
  }

  // 1. 0° flat closure
  const flatMismatchMm = Math.abs(
    s.frontOffsetMm + s.riserLengthMm - (s.backOffsetMm + s.deckLengthMm),
  );
  if (flatMismatchMm > FLAT_CLOSURE_MM_TOL) {
    diagnostics.push({
      code: 'FLAT_CLOSURE_VIOLATION',
      severity: 'error',
      objectId: s.id,
      angleDeg: 0,
      messageKey: 'diag.FLAT_CLOSURE_VIOLATION',
      message: `Parallel stage "${s.name}" violates 0° flat closure by ${flatMismatchMm.toFixed(2)} mm.`,
      details: { mismatchMm: flatMismatchMm },
    });
  }

  // 2. 180° open binding
  let span180 = s.backOffsetMm + s.frontOffsetMm;
  if (s.parentMount) {
    const phi180 = degToRad(computeMechanismHingeFrame(s, scene, 180).angleDeg);
    span180 = Math.sqrt(
      Math.max(
        0,
        s.frontOffsetMm * s.frontOffsetMm +
          s.backOffsetMm * s.backOffsetMm -
          2 * s.frontOffsetMm * s.backOffsetMm * Math.cos(phi180),
      ),
    );
  }
  const linkSum = s.riserLengthMm + s.deckLengthMm;
  const linkDiff = Math.abs(s.riserLengthMm - s.deckLengthMm);
  if (linkSum < span180 - BINDING_TOL || linkDiff > span180 + BINDING_TOL) {
    diagnostics.push({
      code: 'OPEN_BINDING',
      severity: 'error',
      objectId: s.id,
      angleDeg: 180,
      messageKey: 'diag.OPEN_BINDING',
      message: `Parallel stage "${s.name}" binds at 180° (${linkSum.toFixed(1)} mm vs ${span180.toFixed(1)} mm).`,
    });
  }

  // 3. Lateral bounds
  const leftEdge = s.xCenterMm - s.widthMm * 0.5;
  const rightEdge = s.xCenterMm + s.widthMm * 0.5;
  const ridgeLeft = s.xCenterMm - ridgeW * 0.5;
  const ridgeRight = s.xCenterMm + ridgeW * 0.5;

  if (!s.parentMount) {
    if (
      leftEdge < xMin - BOUNDS_TOL_MM ||
      rightEdge > xMax + BOUNDS_TOL_MM ||
      ridgeLeft < xMin - BOUNDS_TOL_MM ||
      ridgeRight > xMax + BOUNDS_TOL_MM
    ) {
      diagnostics.push({
        code: 'SPINE_OUT_OF_BOUNDS',
        severity: 'error',
        objectId: s.id,
        messageKey: 'diag.SPINE_OUT_OF_BOUNDS',
        message: `Parallel stage "${s.name}" extends past stage width bounds.`,
      });
    }
  } else {
    const parent = byId.get(s.parentMount.parentId)!;
    if (parent.kind === 'parallel-stage') {
      const pMinX = parent.xCenterMm - parent.widthMm * 0.5;
      const pMaxX = parent.xCenterMm + parent.widthMm * 0.5;
      if (leftEdge < pMinX - BOUNDS_TOL_MM || rightEdge > pMaxX + BOUNDS_TOL_MM) {
        diagnostics.push({
          code: 'SPINE_OUT_OF_BOUNDS',
          severity: 'error',
          objectId: s.id,
          otherObjectId: parent.id,
          messageKey: 'diag.SPINE_OUT_OF_BOUNDS',
          message: `Mounted stage "${s.name}" extends past parent hinge span.`,
        });
      }
      const isBack = s.parentMount.surface === 'stage-back-hinge';
      const parentPanelOffset = isBack ? s.frontOffsetMm : s.backOffsetMm;
      const parentPanelPoly = buildStagePanelPolygon2D(parent, isBack ? 'deck' : 'riser', false);
      const localHingeL = { x: leftEdge - pMinX, y: parentPanelOffset };
      const localHingeR = { x: rightEdge - pMinX, y: parentPanelOffset };
      if (
        !pointInPolygon2D(localHingeL, parentPanelPoly, PARENT_PANEL_TOL_MM) ||
        !pointInPolygon2D(localHingeR, parentPanelPoly, PARENT_PANEL_TOL_MM)
      ) {
        diagnostics.push({
          code: 'PAGE_OVERHANG',
          severity: 'error',
          objectId: s.id,
          otherObjectId: parent.id,
          angleDeg: 0,
          messageKey: 'diag.PAGE_OVERHANG',
          message: `Mounted stage "${s.name}" hinge lies outside parent panel bounds.`,
        });
      }
    }
  }

  // 4. Closed 0° overhang
  const pose0 = solveSingleMechanismForVerify(s, scene, 0);
  const bb = pose0.boundingBox;
  const closedReach = s.parentMount
    ? bb.maxZ
    : Math.max(s.frontOffsetMm + s.riserLengthMm, s.backOffsetMm + s.deckLengthMm, bb.maxZ);
  if (
    bb.minX < xMin - BOUNDS_TOL_MM ||
    bb.maxX > xMax + BOUNDS_TOL_MM ||
    closedReach > zMax + BOUNDS_TOL_MM ||
    bb.minZ < -BOUNDS_TOL_MM
  ) {
    diagnostics.push({
      code: 'PAGE_OVERHANG',
      severity: 'error',
      objectId: s.id,
      angleDeg: 0,
      messageKey: 'diag.PAGE_OVERHANG',
      message: `Parallel stage "${s.name}" overhangs closed stage at 0° (${closedReach.toFixed(1)} mm > ${zMax.toFixed(1)} mm).`,
      details: { closedReachMm: closedReach, limitZMm: zMax },
    });
  }

  // 5. Independent front/back inward tab spine clearance & tiered-stage deck clearance (R3/R11)
  const fallbackPlacement = s.tabPlacement === 'inward' ? 'inward' : 'outward';
  const frontPlacement = s.frontTabPlacement ?? fallbackPlacement;
  const backPlacement = s.backTabPlacement ?? fallbackPlacement;
  const requestedDepth = Math.max(
    SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM,
    scene.paperStock.minTabWidthMm,
  );
  const tabParams = computeParallelStageTabParams(s.widthMm, requestedDepth);

  const checkInwardSide = (side: 'front' | 'back', offsetMm: number): void => {
    const clearance = offsetMm - tabParams.depthMm;
    if (clearance < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM - BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'INWARD_TAB_SPINE_COLLISION',
        severity: 'error',
        objectId: s.id,
        messageKey: 'diag.INWARD_TAB_SPINE_COLLISION',
        message: `Inward ${side} glue tab on "${s.name}" collides with fold crease (${clearance.toFixed(1)} mm < ${SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM} mm floor).`,
        details: { side, clearanceMm: Number(clearance.toFixed(2)), tabDepthMm: tabParams.depthMm },
      });
    } else if (clearance < SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM - BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'INWARD_TAB_SPINE_COLLISION',
        severity: 'warning',
        objectId: s.id,
        messageKey: 'diag.INWARD_TAB_SPINE_COLLISION',
        message: `Inward ${side} glue tab on "${s.name}" has tight crease clearance (${clearance.toFixed(1)} mm < ${SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM} mm target).`,
        details: { side, clearanceMm: Number(clearance.toFixed(2)), tabDepthMm: tabParams.depthMm },
      });
    }
  };

  if (frontPlacement === 'inward') {
    checkInwardSide('front', s.frontOffsetMm);
  }
  if (backPlacement === 'inward') {
    checkInwardSide('back', s.backOffsetMm);
  }

  // Tier 2 front outward tab clearance on Tier 1's deck: D2 + tabDepth <= D1 - 1.5 mm
  if (s.parentMount?.surface === 'stage-back-hinge' && frontPlacement === 'outward') {
    const parent = byId.get(s.parentMount.parentId);
    if (parent && parent.kind === 'parallel-stage') {
      const deckMarginMm = parent.deckLengthMm - (s.frontOffsetMm + tabParams.depthMm);
      if (deckMarginMm < 1.5 - BOUNDS_TOL_MM) {
        diagnostics.push({
          code: 'TAB_OVERLAP_OR_OOB',
          severity: 'error',
          objectId: s.id,
          otherObjectId: parent.id,
          messageKey: 'diag.TAB_OVERLAP_OR_OOB',
          message: `Mounted stage "${s.name}" front outward tab leaves only ${deckMarginMm.toFixed(1)} mm margin on parent deck (requires >= 1.5 mm).`,
          details: {
            deckMarginMm: Number(deckMarginMm.toFixed(2)),
            frontOffsetMm: s.frontOffsetMm,
            tabDepthMm: tabParams.depthMm,
            parentDeckLengthMm: parent.deckLengthMm,
          },
        });
      }
    }
  }

  // 6. Die-cut ridge crest bridge & max unbraced height (R3)
  if (s.ridgeCrestProfile && s.ridgeCrestProfile.length > 0) {
    const { totalBridgeMm, maxSingleBridgeMm } = measureRidgeCrestBridgesMm(s);
    const dipsBelowRidge = s.ridgeCrestProfile.some(
      (pt) => pt.y < s.riserLengthMm - RIDGE_ON_LINE_TOL_MM,
    );
    const minRatioBridge = ridgeW * SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_RATIO;
    const hardFloorBridge = Math.min(
      ridgeW,
      Math.max(SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_RIDGE_CREST_BRIDGE_MM, minRatioBridge * 0.8),
    );
    const safeBridge = Math.min(
      ridgeW,
      Math.max(SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM, minRatioBridge),
    );

    if (
      dipsBelowRidge ||
      totalBridgeMm < hardFloorBridge - BOUNDS_TOL_MM ||
      maxSingleBridgeMm < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_FEATURE_WIDTH_MM - BOUNDS_TOL_MM
    ) {
      diagnostics.push({
        code: 'RIDGE_CREST_BRIDGE_TOO_NARROW',
        severity: 'error',
        objectId: s.id,
        messageKey: 'diag.RIDGE_CREST_BRIDGE_TOO_NARROW',
        message: `Ridge crest on "${s.name}" leaves only ${totalBridgeMm.toFixed(1)} mm total ridge bridge (< ${hardFloorBridge.toFixed(1)} mm floor).`,
        details: { totalBridgeMm, maxSingleBridgeMm, minRequiredMm: hardFloorBridge },
      });
    } else if (totalBridgeMm < safeBridge - BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'RIDGE_CREST_BRIDGE_TOO_NARROW',
        severity: 'warning',
        objectId: s.id,
        messageKey: 'diag.RIDGE_CREST_BRIDGE_TOO_NARROW',
        message: `Ridge crest on "${s.name}" leaves ${totalBridgeMm.toFixed(1)} mm ridge bridge (< ${safeBridge.toFixed(1)} mm target).`,
        details: { totalBridgeMm, maxSingleBridgeMm, minRequiredMm: safeBridge },
      });
    }

    const maxCrestY = Math.max(...s.ridgeCrestProfile.map((pt) => pt.y));
    const crestHeightMm = maxCrestY - s.riserLengthMm;
    const hardMaxCrestMm = Math.min(
      SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_UNBRACED_CREST_MM,
      s.deckLengthMm - 2.5,
    );
    const safeMaxCrestMm = Math.min(
      SCISSORS_SAFE_CONSTANTS.MAX_UNBRACED_CREST_MM,
      s.deckLengthMm - 4.0,
    );
    if (crestHeightMm > hardMaxCrestMm + BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'RIDGE_CREST_TOO_TALL',
        severity: 'error',
        objectId: s.id,
        messageKey: 'diag.RIDGE_CREST_TOO_TALL',
        message: `Unbraced ridge crest on "${s.name}" (${crestHeightMm.toFixed(1)} mm) exceeds maximum ${hardMaxCrestMm.toFixed(1)} mm.`,
        details: { crestHeightMm: Number(crestHeightMm.toFixed(2)), maxAllowedMm: hardMaxCrestMm },
      });
    } else if (crestHeightMm > safeMaxCrestMm + BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'RIDGE_CREST_TOO_TALL',
        severity: 'warning',
        objectId: s.id,
        messageKey: 'diag.RIDGE_CREST_TOO_TALL',
        message: `Unbraced ridge crest on "${s.name}" (${crestHeightMm.toFixed(1)} mm) exceeds scissors-safe ${safeMaxCrestMm.toFixed(1)} mm.`,
        details: { crestHeightMm: Number(crestHeightMm.toFixed(2)), maxAllowedMm: safeMaxCrestMm },
      });
    }

    const integrity = inspectRidgeCrestDeckIntegrity(s);
    if (!integrity.valid) {
      diagnostics.push({
        code: 'RIDGE_CREST_BRIDGE_TOO_NARROW',
        severity: 'error',
        objectId: s.id,
        messageKey: 'diag.RIDGE_CREST_BRIDGE_TOO_NARROW',
        message: `Die-cut ridge crest on "${s.name}" compromises unfolded deck integrity.`,
        details: {
          maxOutsideDeckMm: Number(integrity.maxOutsideDeckMm.toFixed(2)),
          connectedRidgeMm: Number(integrity.connectedRidgeMm.toFixed(2)),
          minDeckNeckWidthMm: Number(integrity.minDeckNeckWidthMm.toFixed(2)),
        },
      });
    }
  }

  // 7. Side-profile panel self-overlap + R3 scissors safety
  const riserPoly = buildStagePanelPolygon2D(s, 'riser', true);
  const deckPoly = buildStagePanelPolygon2D(s, 'deck', false);
  const totalStripLen = s.riserLengthMm + s.deckLengthMm;
  const riserBaseStripPoly: Vec2[] = buildStagePanelPolygon2D(s, 'riser', false).map((p) => ({
    x: p.x,
    y: totalStripLen - p.y,
  }));
  const riserSideOverlapsDeck = [...(s.riserLeftProfile ?? []), ...(s.riserRightProfile ?? [])].some(
    (p) => {
      if (p.y <= s.riserLengthMm + RIDGE_ON_LINE_TOL_MM) return false;
      return pointInPolygon2D({ x: p.x, y: totalStripLen - p.y }, deckPoly, -0.15);
    },
  );
  const deckSideOverlapsRiser = [...(s.deckLeftProfile ?? []), ...(s.deckRightProfile ?? [])].some(
    (p) => {
      if (p.y <= s.deckLengthMm + RIDGE_ON_LINE_TOL_MM) return false;
      return pointInPolygon2D(p, riserBaseStripPoly, -0.15);
    },
  );
  if (riserSideOverlapsDeck || deckSideOverlapsRiser) {
    diagnostics.push({
      code: 'FRAGILE_CUT_FEATURE',
      severity: 'error',
      objectId: s.id,
      messageKey: 'diag.FRAGILE_CUT_FEATURE',
      message: `Parallel stage "${s.name}" side profile intrudes into adjacent panel on flat sheet.`,
    });
  }

  verifyCutPolygonScissorsSafety(riserPoly, s.id, `Parallel stage "${s.name}"`, 'stage-riser', diagnostics);
  verifyCutPolygonScissorsSafety(deckPoly, s.id, `Parallel stage "${s.name}"`, 'stage-deck', diagnostics);

  // 8. Decals
  verifyDecalsInsideHost(
    s.decals,
    s.id,
    `parallel stage "${s.name}"`,
    (panel) => (panel === 'stage-riser' ? riserPoly : panel === 'stage-deck' ? deckPoly : undefined),
    diagnostics,
  );

  // 9. Thickness clearance advisory
  const minHingeClearance = Math.max(thicknessLayers * t, scene.paperStock.minClearanceMm);
  if (s.frontOffsetMm < minHingeClearance || s.backOffsetMm < minHingeClearance) {
    diagnostics.push({
      code: 'THICKNESS_CLEARANCE',
      severity: 'warning',
      objectId: s.id,
      messageKey: 'diag.THICKNESS_CLEARANCE',
      message: `Parallel stage "${s.name}" hinge sits closer than ${minHingeClearance.toFixed(1)} mm to its fold crease.`,
    });
  }

  return true;
}

function verifyCrossBridgeAnalytical(
  b: CrossBridgeMechanism,
  scene: CompiledScene,
  byId: ReadonlyMap<string, PopUpMechanism>,
  diagnostics: VerificationDiagnostic[],
): boolean {
  const stage = scene.document.stage;
  const halfW = stage.widthMm * 0.5;
  const halfH = stage.heightMm * 0.5;
  const t = Math.max(0, scene.paperStock.thicknessMm);
  const margin = stage.edgeMarginMm;
  const xMin = -halfW + margin;
  const xMax = halfW - margin;
  const zMax = halfH - margin - t;

  if (
    !Number.isFinite(b.xLeftMm) ||
    !Number.isFinite(b.xRightMm) ||
    b.xRightMm <= b.xLeftMm ||
    !Number.isFinite(b.offsetMm) ||
    b.offsetMm <= 0 ||
    !Number.isFinite(b.heightMm) ||
    b.heightMm <= 0
  ) {
    diagnostics.push({
      code: 'INVALID_DIMENSIONS',
      severity: 'error',
      objectId: b.id,
      messageKey: 'diag.INVALID_DIMENSIONS',
      message: `Cross-bridge "${b.name}" has invalid dimensions.`,
    });
    return false;
  }

  if (b.xLeftMm < xMin - BOUNDS_TOL_MM || b.xRightMm > xMax + BOUNDS_TOL_MM) {
    diagnostics.push({
      code: 'SPINE_OUT_OF_BOUNDS',
      severity: 'error',
      objectId: b.id,
      messageKey: 'diag.SPINE_OUT_OF_BOUNDS',
      message: `Cross-bridge "${b.name}" extends outside stage width bounds.`,
    });
  }

  const leftStageRaw = b.parentStageId ? byId.get(b.parentStageId) : undefined;
  const rightStageRaw = b.rightStageId ? byId.get(b.rightStageId) : undefined;
  const leftStage = leftStageRaw?.kind === 'parallel-stage' ? leftStageRaw : undefined;
  const rightStage = rightStageRaw?.kind === 'parallel-stage' ? rightStageRaw : undefined;
  const isDualStageAnchored = leftStage !== undefined && rightStage !== undefined;

  if (isDualStageAnchored) {
    const isBack = b.targetPage === 'back';
    const leftHostOff = isBack ? leftStage.backOffsetMm : leftStage.frontOffsetMm;
    const rightHostOff = isBack ? rightStage.backOffsetMm : rightStage.frontOffsetMm;
    const sameMount =
      leftStage.parentMount?.parentId === rightStage.parentMount?.parentId &&
      leftStage.parentMount?.surface === rightStage.parentMount?.surface;
    const offsetMismatch = Math.max(
      Math.abs(leftHostOff - b.offsetMm),
      Math.abs(rightHostOff - b.offsetMm),
      Math.abs(leftHostOff - rightHostOff),
    );
    const panelIdx = isBack ? 1 : 0;
    const leftPose90 = solveSingleMechanismForVerify(leftStage, scene, 90);
    const rightPose90 = solveSingleMechanismForVerify(rightStage, scene, 90);
    const leftN = leftPose90.panels[panelIdx]?.normal;
    const rightN = rightPose90.panels[panelIdx]?.normal;
    const normalDot = leftN && rightN ? vec3Dot(leftN, rightN) : 0;

    if (!sameMount || offsetMismatch > DUAL_STAGE_OFFSET_TOL_MM || normalDot < 0.999) {
      diagnostics.push({
        code: 'FLAT_CLOSURE_VIOLATION',
        severity: 'error',
        objectId: b.id,
        otherObjectId: rightStage.id,
        angleDeg: 90,
        messageKey: 'diag.FLAT_CLOSURE_VIOLATION',
        message: `Cross-bridge "${b.name}" host stages are not co-moving/coplanar.`,
      });
    }
  } else {
    const requestedDepth = Math.max(
      SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM,
      scene.paperStock.minTabWidthMm,
    );
    const tabParams = computeParallelStageTabParams(b.xRightMm - b.xLeftMm, requestedDepth);
    const inwardClear = checkInwardStageTabClearance(
      b.offsetMm,
      tabParams.depthMm,
      SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM,
    );
    if (!inwardClear.clear) {
      diagnostics.push({
        code: 'INWARD_TAB_SPINE_COLLISION',
        severity: 'error',
        objectId: b.id,
        messageKey: 'diag.INWARD_TAB_SPINE_COLLISION',
        message: `Cross-bridge "${b.name}" inward tab collides with spine.`,
      });
    } else if (inwardClear.clearanceMm < SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM - BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'INWARD_TAB_SPINE_COLLISION',
        severity: 'warning',
        objectId: b.id,
        messageKey: 'diag.INWARD_TAB_SPINE_COLLISION',
        message: `Cross-bridge "${b.name}" inward tab has tight spine clearance (${inwardClear.clearanceMm.toFixed(1)} mm).`,
      });
    }
  }

  const pose0 = solveSingleMechanismForVerify(b, scene, 0);
  const pose180 = solveSingleMechanismForVerify(b, scene, 180);
  const bb0 = pose0.boundingBox;
  const bb180 = pose180.boundingBox;
  const overhangs0 =
    bb0.minX < xMin - BOUNDS_TOL_MM ||
    bb0.maxX > xMax + BOUNDS_TOL_MM ||
    bb0.minZ < -BOUNDS_TOL_MM ||
    bb0.maxZ > zMax + BOUNDS_TOL_MM;
  const overhangs180 =
    bb180.minZ < -halfH + margin - BOUNDS_TOL_MM || bb180.maxZ > halfH - margin + BOUNDS_TOL_MM;
  if (overhangs0 || overhangs180) {
    diagnostics.push({
      code: 'PAGE_OVERHANG',
      severity: 'error',
      objectId: b.id,
      angleDeg: overhangs0 ? 0 : 180,
      messageKey: 'diag.PAGE_OVERHANG',
      message: `Cross-bridge "${b.name}" protrudes past stage edges.`,
    });
  }

  const bridgePoly = buildCrossBridgePolygon2D(b);
  verifyCutPolygonScissorsSafety(bridgePoly, b.id, `Cross-bridge "${b.name}"`, 'cross-bridge', diagnostics);
  verifyDecalsInsideHost(
    b.decals,
    b.id,
    `cross-bridge "${b.name}"`,
    (panel) => (panel === 'cross-bridge' ? bridgePoly : undefined),
    diagnostics,
  );

  return true;
}

function verifyTabFootprints(
  scene: CompiledScene,
  validMechIds: ReadonlySet<string>,
  byId: ReadonlyMap<string, PopUpMechanism>,
  diagnostics: VerificationDiagnostic[],
): Map<string, HostedTabFootprint[]> {
  const stage = scene.document.stage;
  const halfW = stage.widthMm * 0.5;
  const halfH = stage.heightMm * 0.5;
  const cardXMin = -halfW + TAB_STAGE_EDGE_MARGIN_MM;
  const cardXMax = halfW - TAB_STAGE_EDGE_MARGIN_MM;
  const cardYMax = halfH - TAB_STAGE_EDGE_MARGIN_MM;

  const allTabs = computeMechanismTabFootprints(scene).filter((t) =>
    validMechIds.has(t.mechanismId),
  );
  const bySurface = new Map<string, HostedTabFootprint[]>();
  const parentPanelCache = new Map<string, Polygon2D>();

  const getParentPanelPoly = (hostPieceId: string): Polygon2D | undefined => {
    const cached = parentPanelCache.get(hostPieceId);
    if (cached) return cached;
    const colon = hostPieceId.indexOf(':');
    if (colon < 0) return undefined;
    const parentId = hostPieceId.slice(0, colon);
    const panelRole = hostPieceId.slice(colon + 1);
    const parent = byId.get(parentId);
    if (!parent) return undefined;

    let poly: Polygon2D | undefined;
    if (panelRole === 'stage-deck' && parent.kind === 'parallel-stage') {
      poly = buildStagePanelPolygon2D(parent, 'deck', false);
    } else if (panelRole === 'stage-riser' && parent.kind === 'parallel-stage') {
      poly = buildStagePanelPolygon2D(parent, 'riser', false);
    } else if (panelRole === 'v-front-wing' && parent.kind === 'v-fold') {
      poly = buildVFoldWingPolygon2D(parent, 'front');
    } else if (panelRole === 'v-back-wing' && parent.kind === 'v-fold') {
      poly = buildVFoldWingPolygon2D(parent, 'back');
    }
    if (poly) parentPanelCache.set(hostPieceId, poly);
    return poly;
  };

  const reportedSizeMech = new Set<string>();
  const reportedOobMech = new Set<string>();

  for (const tab of allTabs) {
    const surfaceKey = `${tab.hostPieceId}::${tab.hostPage}`;
    let list = bySurface.get(surfaceKey);
    if (!list) {
      list = [];
      bySurface.set(surfaceKey, list);
    }
    list.push(tab);

    // R3 Tab dimensions check (TAB_TOO_SMALL)
    if (!reportedSizeMech.has(tab.mechanismId)) {
      if (
        tab.tabDepthMm < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_DEPTH_MM - BOUNDS_TOL_MM ||
        tab.hingeLengthMm < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_HINGE_MIN_MM - BOUNDS_TOL_MM
      ) {
        reportedSizeMech.add(tab.mechanismId);
        diagnostics.push({
          code: 'TAB_TOO_SMALL',
          severity: 'error',
          objectId: tab.mechanismId,
          messageKey: 'diag.TAB_TOO_SMALL',
          message: `Glue tab on "${tab.mechanismId}" (${tab.tabDepthMm.toFixed(1)}×${tab.hingeLengthMm.toFixed(1)} mm) is below hard floor.`,
          details: { tabDepthMm: tab.tabDepthMm, hingeLengthMm: tab.hingeLengthMm },
        });
      } else if (
        tab.tabDepthMm < SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM - 0.1 ||
        tab.hingeLengthMm < SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM - 0.1
      ) {
        reportedSizeMech.add(tab.mechanismId);
        diagnostics.push({
          code: 'TAB_TOO_SMALL',
          severity: 'warning',
          objectId: tab.mechanismId,
          messageKey: 'diag.TAB_TOO_SMALL',
          message: `Glue tab on "${tab.mechanismId}" (${tab.tabDepthMm.toFixed(1)}×${tab.hingeLengthMm.toFixed(1)} mm) is smaller than 10×20 mm classroom target.`,
          details: { tabDepthMm: tab.tabDepthMm, hingeLengthMm: tab.hingeLengthMm },
        });
      }
    }

    if (reportedOobMech.has(tab.mechanismId)) continue;

    if (tab.hostPage === 'front' || tab.hostPage === 'back') {
      const oob = tab.polygon.some(
        (pt) =>
          pt.x < cardXMin - BOUNDS_TOL_MM ||
          pt.x > cardXMax + BOUNDS_TOL_MM ||
          pt.y < -BOUNDS_TOL_MM ||
          pt.y > cardYMax + BOUNDS_TOL_MM,
      );
      const minY = Math.min(...tab.polygon.map((p) => p.y));
      const crossesSpine =
        !tab.inwardTowardSpine &&
        minY < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM - BOUNDS_TOL_MM;
      if (oob || crossesSpine) {
        reportedOobMech.add(tab.mechanismId);
        diagnostics.push({
          code: 'TAB_OVERLAP_OR_OOB',
          severity: 'error',
          objectId: tab.mechanismId,
          messageKey: 'diag.TAB_OVERLAP_OR_OOB',
          message: `Glue tab on "${tab.mechanismId}" (${tab.hostPage}) extends outside stage bounds or crosses spine.`,
          details: { surface: surfaceKey },
        });
      }
    } else {
      const poly = getParentPanelPoly(tab.hostPieceId);
      if (poly) {
        const outside = tab.polygon.some((pt) => !pointInPolygon2D(pt, poly, PARENT_PANEL_TOL_MM));
        if (outside) {
          reportedOobMech.add(tab.mechanismId);
          diagnostics.push({
            code: 'TAB_OVERLAP_OR_OOB',
            severity: 'error',
            objectId: tab.mechanismId,
            messageKey: 'diag.TAB_OVERLAP_OR_OOB',
            message: `Glue tab on "${tab.mechanismId}" extends outside parent panel "${tab.hostPieceId}".`,
            details: { surface: surfaceKey },
          });
        }
      }
    }
  }

  // Pairwise tab overlap & R3 separation on every shared surface
  const reportedPairs = new Set<string>();
  for (const [surfaceKey, tabs] of bySurface.entries()) {
    if (tabs.length < 2) continue;
    for (let i = 0; i < tabs.length; i++) {
      const a = tabs[i]!;
      for (let j = i + 1; j < tabs.length; j++) {
        const b = tabs[j]!;
        if (a.mechanismId === b.mechanismId) continue;
        const pairKey =
          a.mechanismId < b.mechanismId
            ? `${a.mechanismId}::${b.mechanismId}`
            : `${b.mechanismId}::${a.mechanismId}`;
        if (reportedPairs.has(pairKey)) continue;

        const overlaps = convexPolygonsOverlap2D(a.polygon, b.polygon, TAB_OVERLAP_TOL_MM);
        const gapMm = overlaps ? 0 : minDistancePolygonEdges2D(a.polygon, b.polygon);
        if (overlaps || gapMm < SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM - BOUNDS_TOL_MM) {
          reportedPairs.add(pairKey);
          diagnostics.push({
            code: 'TAB_OVERLAP_OR_OOB',
            severity: 'error',
            objectId: a.mechanismId,
            otherObjectId: b.mechanismId,
            messageKey: 'diag.TAB_OVERLAP_OR_OOB',
            message: `Glue zones of "${a.mechanismId}" and "${b.mechanismId}" overlap or sit closer than ${SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM} mm on ${surfaceKey}.`,
            details: { surface: surfaceKey, gapMm: Number(gapMm.toFixed(2)) },
          });
        } else if (gapMm < SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM - BOUNDS_TOL_MM) {
          reportedPairs.add(pairKey);
          diagnostics.push({
            code: 'TAB_OVERLAP_OR_OOB',
            severity: 'warning',
            objectId: a.mechanismId,
            otherObjectId: b.mechanismId,
            messageKey: 'diag.TAB_OVERLAP_OR_OOB',
            message: `Glue zones of "${a.mechanismId}" and "${b.mechanismId}" have tight separation (${gapMm.toFixed(1)} mm < ${SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM} mm target).`,
            details: { surface: surfaceKey, gapMm: Number(gapMm.toFixed(2)) },
          });
        }
      }
    }
  }

  return bySurface;
}

function buildStandeeFloorFootprint(
  x: number,
  z: number,
  widthMm: number,
  floorFlapMm: number,
  yawDeg: number,
): Polygon2D {
  const hw = widthMm * 0.5;
  const hd = floorFlapMm * 0.5;
  const rad = degToRad(-yawDeg);
  const corners: Vec2[] = [
    { x: -hw, y: -hd },
    { x: hw, y: -hd },
    { x: hw, y: hd },
    { x: -hw, y: hd },
  ];
  return corners.map((c) => {
    const r = rotate2(c, rad);
    return { x: x + r.x, y: z + r.y };
  });
}

function verifyStandeesAndCaption(
  scene: CompiledScene,
  tabsBySurface: ReadonlyMap<string, readonly HostedTabFootprint[]>,
  diagnostics: VerificationDiagnostic[],
): void {
  const stage = scene.document.stage;
  const halfW = stage.widthMm * 0.5;
  const halfH = stage.heightMm * 0.5;
  const margin = stage.edgeMarginMm;

  const frontTabs = tabsBySurface.get('stage-base::front') ?? [];
  const standeeFootprints: { readonly id: string; readonly poly: Polygon2D }[] = [];

  for (const st of scene.standees) {
    if (st.topBridgeWidthMm < SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM - BOUNDS_TOL_MM) {
      diagnostics.push({
        code: 'FRAGILE_CUT_FEATURE',
        severity: 'error',
        objectId: st.id,
        messageKey: 'diag.FRAGILE_CUT_FEATURE',
        message: `Standee "${st.name}" top mountain bridge (${st.topBridgeWidthMm.toFixed(1)} mm) is below ${SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM} mm minimum.`,
      });
    }

    verifyCutPolygonScissorsSafety(
      st.silhouetteOutline,
      st.id,
      `Standee "${st.name}"`,
      'standee-front',
      diagnostics,
    );

    const fp = buildStandeeFloorFootprint(
      st.stagePosMm.x,
      st.stagePosMm.z,
      st.widthMm,
      st.floorFlapMm,
      st.yawDeg,
    );
    standeeFootprints.push({ id: st.id, poly: fp });

    const oob = fp.some(
      (pt) =>
        pt.x < -halfW + margin - BOUNDS_TOL_MM ||
        pt.x > halfW - margin + BOUNDS_TOL_MM ||
        pt.y < margin - BOUNDS_TOL_MM ||
        pt.y > halfH - margin + BOUNDS_TOL_MM,
    );
    if (oob) {
      diagnostics.push({
        code: 'STANDEE_OUT_OF_BOUNDS',
        severity: 'error',
        objectId: st.id,
        messageKey: 'diag.STANDEE_OUT_OF_BOUNDS',
        message: `Standee "${st.name}" footprint extends outside the stage floor.`,
      });
    }

    // Check against front base glue tabs
    for (const tab of frontTabs) {
      if (polygonsOverlap2D(fp, tab.polygon, 0)) {
        diagnostics.push({
          code: 'STANDEE_COLLISION',
          severity: 'error',
          objectId: st.id,
          otherObjectId: tab.mechanismId,
          messageKey: 'diag.STANDEE_COLLISION',
          message: `Standee "${st.name}" overlaps glue zone of "${tab.mechanismId}".`,
        });
        break;
      }
    }
  }

  // Pairwise standee collision
  for (let i = 0; i < standeeFootprints.length; i++) {
    const a = standeeFootprints[i]!;
    for (let j = i + 1; j < standeeFootprints.length; j++) {
      const b = standeeFootprints[j]!;
      if (polygonsOverlap2D(a.poly, b.poly, 0)) {
        diagnostics.push({
          code: 'STANDEE_COLLISION',
          severity: 'error',
          objectId: a.id,
          otherObjectId: b.id,
          messageKey: 'diag.STANDEE_COLLISION',
          message: `Standees "${a.id}" and "${b.id}" overlap on the stage floor.`,
        });
      }
    }
  }

  // Caption bounds & non-blocking glue-zone overlap advisory warning
  if (scene.caption) {
    const r = scene.caption.rectLocalMm;
    const capMargin = CAPTION_STAGE_MARGIN_MM;
    if (
      r.minX < capMargin - BOUNDS_TOL_MM ||
      r.maxX > stage.widthMm - capMargin + BOUNDS_TOL_MM ||
      r.minY < capMargin - BOUNDS_TOL_MM ||
      r.maxY > halfH - capMargin + BOUNDS_TOL_MM ||
      r.maxX <= r.minX ||
      r.maxY <= r.minY
    ) {
      diagnostics.push({
        code: 'CAPTION_OUT_OF_BOUNDS',
        severity: 'error',
        objectId: SCENE_CAPTION_TARGET_ID,
        messageKey: 'diag.CAPTION_OUT_OF_BOUNDS',
        message: `Scene caption extends outside the stage ${scene.caption.placement} area.`,
      });
    }

    const hostTabs =
      scene.caption.placement === 'backdrop-header'
        ? (tabsBySurface.get('stage-base::back') ?? [])
        : frontTabs;
    const capPoly: Polygon2D = [
      { x: r.minX - halfW, y: r.minY },
      { x: r.maxX - halfW, y: r.minY },
      { x: r.maxX - halfW, y: r.maxY },
      { x: r.minX - halfW, y: r.maxY },
    ];
    for (const tab of hostTabs) {
      if (polygonsOverlap2D(capPoly, tab.polygon, 0)) {
        diagnostics.push({
          code: 'CAPTION_GLUE_ZONE_OVERLAP',
          severity: 'warning',
          objectId: SCENE_CAPTION_TARGET_ID,
          otherObjectId: tab.mechanismId,
          messageKey: 'diag.CAPTION_GLUE_ZONE_OVERLAP',
          message: `Title plate overlaps glue zone of "${tab.mechanismId}" on stage ${scene.caption.placement === 'backdrop-header' ? 'backdrop' : 'floor'}.`,
        });
        break;
      }
    }
  }
}

function getPanelTriangles(
  panel: SolvedPanel3D,
  triCache: Map<string, Triangle3D[]>,
  triIndexCache: Map<string, readonly number[]>,
): Triangle3D[] {
  let tris = triCache.get(panel.id);
  if (!tris) {
    let indices = triIndexCache.get(panel.id);
    if (!indices || indices.some((idx) => idx >= panel.vertices.length)) {
      indices = computePanelTriangulationIndices(panel.vertices, panel.normal);
      triIndexCache.set(panel.id, indices);
    }
    const verts = panel.vertices;
    tris = [];
    for (let i = 0; i + 2 < indices.length; i += 3) {
      tris.push([verts[indices[i]!]!, verts[indices[i + 1]!]!, verts[indices[i + 2]!]!]);
    }
    triCache.set(panel.id, tris);
  }
  return tris;
}

function posesIntersect(
  a: MechanismPose3D,
  b: MechanismPose3D,
  angleDeg: number,
  triCache: Map<string, Triangle3D[]>,
  triIndexCache: Map<string, readonly number[]>,
  parentChildHost?: { readonly parentId: string; readonly hostRole: PanelRole },
): boolean {
  if (!aabbOverlap3D(a.boundingBox, b.boundingBox, 0)) return false;

  const isFlatLayerAngle = angleDeg <= 2 || angleDeg >= 178;
  const isParallelStackPair =
    (a.kind === 'parallel-stage' || a.kind === 'cross-bridge') &&
    (b.kind === 'parallel-stage' || b.kind === 'cross-bridge');

  for (const panelA of a.panels) {
    const trisA = getPanelTriangles(panelA, triCache, triIndexCache);
    for (const panelB of b.panels) {
      const trisB = getPanelTriangles(panelB, triCache, triIndexCache);
      let ignoreCoplanar = isParallelStackPair && isFlatLayerAngle;
      if (parentChildHost) {
        const aIsHost =
          a.mechanismId === parentChildHost.parentId && panelA.role === parentChildHost.hostRole;
        const bIsHost =
          b.mechanismId === parentChildHost.parentId && panelB.role === parentChildHost.hostRole;
        ignoreCoplanar = ignoreCoplanar || aIsHost || bIsHost || isFlatLayerAngle;
      }

      for (const ta of trisA) {
        for (const tb of trisB) {
          if (
            trianglesIntersect3D(
              ta[0],
              ta[1],
              ta[2],
              tb[0],
              tb[1],
              tb[2],
              TOUCH_TOLERANCE_MM,
              ignoreCoplanar,
            )
          ) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

function getParentChildHost(
  mechA: PopUpMechanism,
  mechB: PopUpMechanism,
): { readonly parentId: string; readonly hostRole: PanelRole } | undefined {
  if (mechA.parentMount?.parentId === mechB.id) {
    return { parentId: mechB.id, hostRole: getHostPanelRole(mechA.parentMount.surface) };
  }
  if (mechB.parentMount?.parentId === mechA.id) {
    return { parentId: mechA.id, hostRole: getHostPanelRole(mechB.parentMount.surface) };
  }
  return undefined;
}

function isConstantXMechanism(mech: PopUpMechanism): boolean {
  return mech.kind === 'parallel-stage' || mech.kind === 'cross-bridge';
}

function estimateOwnRadiusMm(mech: PopUpMechanism): number {
  if (mech.kind === 'v-fold') {
    return Math.max(mech.ridgeLengthMm, mech.frontWingLengthMm, mech.backWingLengthMm);
  }
  if (mech.kind === 'parallel-stage') {
    const crestMax =
      mech.ridgeCrestProfile && mech.ridgeCrestProfile.length > 0
        ? Math.max(...mech.ridgeCrestProfile.map((p) => p.y))
        : mech.riserLengthMm;
    return Math.max(crestMax, mech.deckLengthMm);
  }
  return mech.topProfile && mech.topProfile.length > 0
    ? Math.max(mech.heightMm, ...mech.topProfile.map((p) => p.y))
    : mech.heightMm;
}

function estimateMechanismMaxRadiusMm(
  mech: PopUpMechanism,
  byId: ReadonlyMap<string, PopUpMechanism>,
): number {
  const own = estimateOwnRadiusMm(mech);
  if (mech.parentMount) {
    const parent = byId.get(mech.parentMount.parentId);
    if (parent) return own + estimateOwnRadiusMm(parent);
  }
  return own;
}

function panelsSeparatedByPlane(
  planePanel: SolvedPanel3D,
  otherPanel: SolvedPanel3D,
  padMm: number,
): boolean {
  const p0 = planePanel.vertices[0];
  if (!p0) return false;
  const nx = planePanel.normal.x;
  const ny = planePanel.normal.y;
  const nz = planePanel.normal.z;
  let minD = Infinity;
  let maxD = -Infinity;
  for (const v of otherPanel.vertices) {
    const d = (v.x - p0.x) * nx + (v.y - p0.y) * ny + (v.z - p0.z) * nz;
    if (d < minD) minD = d;
    if (d > maxD) maxD = d;
  }
  return minD > padMm || maxD < -padMm;
}

function sweptMechanismBox(
  boxLo: AABB3D,
  boxHi: AABB3D,
  mech: PopUpMechanism,
  radiusMm: number,
  lo: number,
  hi: number,
): AABB3D {
  const dRad = degToRad(hi - lo);
  const factor = lo <= 1 || hi >= 179 ? 0.9 : 0.4;
  const sagYZ = factor * radiusMm * dRad * dRad + TOUCH_TOLERANCE_MM;
  const sagX = isConstantXMechanism(mech) ? 0 : sagYZ;
  return expandAABB3D(unionAABB3D(boxLo, boxHi), sagX, sagYZ);
}

function bracketNeedsRefinement(
  poseLoA: MechanismPose3D,
  poseLoB: MechanismPose3D,
  poseHiA: MechanismPose3D,
  poseHiB: MechanismPose3D,
  mechA: PopUpMechanism,
  mechB: PopUpMechanism,
  radA: number,
  radB: number,
  relRadiusMm: number,
  lo: number,
  hi: number,
  parentChildHost?: { readonly parentId: string; readonly hostRole: PanelRole },
): boolean {
  if (isConstantXMechanism(mechA) && isConstantXMechanism(mechB)) {
    const overlapX =
      Math.min(poseLoA.boundingBox.maxX, poseLoB.boundingBox.maxX) -
      Math.max(poseLoA.boundingBox.minX, poseLoB.boundingBox.minX);
    if (overlapX <= TOUCH_TOLERANCE_MM) return false;
  }

  const sweptA = sweptMechanismBox(poseLoA.boundingBox, poseHiA.boundingBox, mechA, radA, lo, hi);
  const sweptB = sweptMechanismBox(poseLoB.boundingBox, poseHiB.boundingBox, mechB, radB, lo, hi);
  if (!aabbOverlap3D(sweptA, sweptB, 0)) return false;

  const rotPad = Math.max(0.5, relRadiusMm * degToRad((hi - lo) * 0.5 + 0.5) + TOUCH_TOLERANCE_MM);

  for (let i = 0; i < poseLoA.panels.length; i++) {
    const pLoA = poseLoA.panels[i]!;
    const pHiA = poseHiA.panels[i];
    if (!pHiA) continue;
    if (
      parentChildHost &&
      poseLoA.mechanismId === parentChildHost.parentId &&
      pLoA.role === parentChildHost.hostRole
    ) {
      continue;
    }
    const pSweptA =
      poseLoA.panels.length === 1
        ? sweptA
        : sweptMechanismBox(
            computeAABB3D(pLoA.vertices),
            computeAABB3D(pHiA.vertices),
            mechA,
            radA,
            lo,
            hi,
          );

    for (let j = 0; j < poseLoB.panels.length; j++) {
      const pLoB = poseLoB.panels[j]!;
      const pHiB = poseHiB.panels[j];
      if (!pHiB) continue;
      if (
        parentChildHost &&
        poseLoB.mechanismId === parentChildHost.parentId &&
        pLoB.role === parentChildHost.hostRole
      ) {
        continue;
      }
      const pSweptB =
        poseLoB.panels.length === 1
          ? sweptB
          : sweptMechanismBox(
              computeAABB3D(pLoB.vertices),
              computeAABB3D(pHiB.vertices),
              mechB,
              radB,
              lo,
              hi,
            );
      if (!aabbOverlap3D(pSweptA, pSweptB, 0)) continue;

      const sepLo =
        panelsSeparatedByPlane(pLoA, pLoB, rotPad) || panelsSeparatedByPlane(pLoB, pLoA, rotPad);
      const sepHi =
        panelsSeparatedByPlane(pHiA, pHiB, rotPad) || panelsSeparatedByPlane(pHiB, pHiA, rotPad);
      if (sepLo && sepHi) continue;

      return true;
    }
  }
  return false;
}

/**
 * Verifies a `CompiledScene` across all R1–R4 physical, kinematic, scissors-safety,
 * glue-tab, standee, caption, and 0°–180° 3D collision invariants.
 */
export function verifyScene(
  scene: CompiledScene,
  options?: { readonly anglesDeg?: readonly number[] },
): VerificationReport {
  const diagnostics: VerificationDiagnostic[] = [];
  const stage = scene.document.stage;

  const stageDimsOk =
    Number.isFinite(stage.widthMm) &&
    stage.widthMm > 0 &&
    Number.isFinite(stage.heightMm) &&
    stage.heightMm > 0 &&
    Number.isFinite(scene.paperStock.thicknessMm) &&
    scene.paperStock.thicknessMm >= 0;

  if (!stageDimsOk) {
    diagnostics.push({
      code: 'INVALID_DIMENSIONS',
      severity: 'error',
      objectId: 'stage-base',
      messageKey: 'diag.INVALID_DIMENSIONS',
      message: 'Stage or paper stock has invalid non-positive dimensions.',
    });
  } else if (scene.stageDecals.length > 0) {
    const baseHalfPoly: Polygon2D = [
      { x: 0, y: 0 },
      { x: stage.widthMm, y: 0 },
      { x: stage.widthMm, y: stage.heightMm * 0.5 },
      { x: 0, y: stage.heightMm * 0.5 },
    ];
    verifyDecalsInsideHost(
      scene.stageDecals,
      'stage-base',
      'stage base',
      (panel) => (panel === 'base-front' || panel === 'base-back' ? baseHalfPoly : undefined),
      diagnostics,
    );
  }

  const byId = new Map<string, PopUpMechanism>();
  for (const mech of scene.mechanisms) {
    byId.set(mech.id, mech);
  }

  // 0. Custom asset presence & R3 scissors-safe validation
  const customAssetsById = new Map<string, NonNullable<CompiledScene['customAssets']>[string]>();
  if (scene.customAssets) {
    for (const [id, asset] of Object.entries(scene.customAssets)) {
      customAssetsById.set(id, asset);
    }
  }
  if (scene.document.customAssets) {
    for (const asset of scene.document.customAssets) {
      if (!customAssetsById.has(asset.id)) {
        customAssetsById.set(asset.id, asset);
      }
    }
  }

  const verifyCustomRef = (objectId: string, recipeId: string, kindLabel: string): void => {
    const asset = customAssetsById.get(recipeId);
    if (!asset) {
      diagnostics.push({
        code: 'CUSTOM_ASSET_MISSING',
        severity: 'error',
        objectId,
        messageKey: 'diag.CUSTOM_ASSET_MISSING',
        message: `Custom ${kindLabel} "${objectId}" references missing custom asset "${recipeId}".`,
        details: { assetId: recipeId },
      });
      return;
    }
    const validation = validateCustomAsset(asset);
    if (!validation.valid) {
      diagnostics.push({
        code: 'CUSTOM_ASSET_INVALID',
        severity: 'error',
        objectId,
        messageKey: 'diag.CUSTOM_ASSET_INVALID',
        message: `Custom ${kindLabel} "${asset.name}" is invalid: ${validation.errors.join(' ')}`,
        details: {
          assetId: asset.id,
          minFeatureWidthMm: validation.minFeatureWidthMm,
          concaveNotchCount: validation.concaveNotchCount,
        },
      });
    } else if (!validation.scissorsSafe) {
      diagnostics.push({
        code: 'CUSTOM_ASSET_INVALID',
        severity: 'warning',
        objectId,
        messageKey: 'diag.CUSTOM_ASSET_INVALID',
        message: `Custom ${kindLabel} "${asset.name}" has tricky cuts: ${validation.warnings.join(' ')}`,
        details: {
          assetId: asset.id,
          minFeatureWidthMm: validation.minFeatureWidthMm,
          concaveNotchCount: validation.concaveNotchCount,
        },
      });
    }
  };

  for (const obj of scene.document.objects) {
    if (obj.source === 'custom') {
      verifyCustomRef(obj.id, obj.recipeId, 'pop-up');
    }
  }
  for (const st of scene.document.standees) {
    if (st.source === 'custom') {
      verifyCustomRef(st.id, st.recipeId, 'standee');
    }
  }

  // 1. Parent mounts
  const validMountIds = verifyParentMounts(scene, byId, diagnostics);

  // 2. Analytical checks
  const validDimIndices: number[] = [];
  const validMechIds = new Set<string>();
  for (let i = 0; i < scene.mechanisms.length; i++) {
    const mech = scene.mechanisms[i]!;
    if (!validMountIds.has(mech.id)) continue;
    let ok = true;
    if (mech.kind === 'v-fold') {
      ok = verifyVFoldAnalytical(mech, scene, byId, diagnostics);
    } else if (mech.kind === 'parallel-stage') {
      ok = verifyParallelStageAnalytical(mech, scene, byId, diagnostics);
    } else {
      ok = verifyCrossBridgeAnalytical(mech, scene, byId, diagnostics);
    }
    if (ok) {
      validDimIndices.push(i);
      validMechIds.add(mech.id);
    }
  }

  // 3. Hosted tabs + standees + caption
  if (stageDimsOk) {
    const tabsBySurface = verifyTabFootprints(scene, validMechIds, byId, diagnostics);
    verifyStandeesAndCaption(scene, tabsBySurface, diagnostics);
  }

  // 4. Swept 3D collision check
  const useCustomAngles = options?.anglesDeg !== undefined && options.anglesDeg.length > 0;
  const sweepAngles = useCustomAngles ? options.anglesDeg! : COARSE_ANGLES_DEG;
  const enableFineRefinement = !useCustomAngles;
  const checkedAnglesSet = new Set<number>(sweepAngles);

  if (validDimIndices.length >= 2 && stageDimsOk) {
    interface PairRef {
      readonly idxA: number;
      readonly idxB: number;
      readonly mechA: PopUpMechanism;
      readonly mechB: PopUpMechanism;
      readonly radA: number;
      readonly radB: number;
      readonly relRadiusMm: number;
      readonly idA: string;
      readonly idB: string;
      readonly key: string;
      readonly parentChildHost?: { readonly parentId: string; readonly hostRole: PanelRole };
    }

    const pairs: PairRef[] = [];
    for (let a = 0; a < validDimIndices.length; a++) {
      const idxA = validDimIndices[a]!;
      const mechA = scene.mechanisms[idxA]!;
      const ownRadA = estimateOwnRadiusMm(mechA);
      const radA = estimateMechanismMaxRadiusMm(mechA, byId);
      for (let b = a + 1; b < validDimIndices.length; b++) {
        const idxB = validDimIndices[b]!;
        const mechB = scene.mechanisms[idxB]!;
        const ownRadB = estimateOwnRadiusMm(mechB);
        const radB = estimateMechanismMaxRadiusMm(mechB, byId);
        const parentChildHost = getParentChildHost(mechA, mechB);
        const relRadiusMm = parentChildHost ? Math.min(ownRadA, ownRadB) * 1.5 : radA + radB;
        pairs.push({
          idxA,
          idxB,
          mechA,
          mechB,
          radA,
          radB,
          relRadiusMm,
          idA: mechA.id,
          idB: mechB.id,
          key: `${mechA.id}::${mechB.id}`,
          ...(parentChildHost ? { parentChildHost } : {}),
        });
      }
    }

    const earliestHitByPair = new Map<string, number>();
    const triIndexCache = new Map<string, readonly number[]>();
    const coarsePosesByIndex: (readonly MechanismPose3D[])[] = new Array(sweepAngles.length);
    const finePoseCache = new Map<number, Map<number, MechanismPose3D>>();
    const fineTriCache = new Map<number, Map<string, Triangle3D[]>>();

    const getFinePose = (angleDeg: number, mechIdx: number): MechanismPose3D => {
      let byMech = finePoseCache.get(angleDeg);
      if (!byMech) {
        byMech = new Map<number, MechanismPose3D>();
        finePoseCache.set(angleDeg, byMech);
      }
      let pose = byMech.get(mechIdx);
      if (!pose) {
        pose = solveSingleMechanismForVerify(scene.mechanisms[mechIdx]!, scene, angleDeg);
        byMech.set(mechIdx, pose);
      }
      return pose;
    };

    const getFineTriCache = (angleDeg: number): Map<string, Triangle3D[]> => {
      let tc = fineTriCache.get(angleDeg);
      if (!tc) {
        tc = new Map<string, Triangle3D[]>();
        fineTriCache.set(angleDeg, tc);
      }
      return tc;
    };

    const refineBracket = (
      pair: PairRef,
      lo: number,
      hi: number,
      poseLoA: MechanismPose3D,
      poseLoB: MechanismPose3D,
      poseHiA: MechanismPose3D,
      poseHiB: MechanismPose3D,
      hiIsHit: boolean,
    ): void => {
      const minSpan = hiIsHit || lo < 15 || hi > 165 ? 1 : 3;
      if (hi - lo <= minSpan) return;
      const existingHit = earliestHitByPair.get(pair.key);
      if (existingHit !== undefined && existingHit <= lo + 1) return;

      const mid = (lo + hi) >> 1;
      checkedAnglesSet.add(mid);
      const poseMidA = getFinePose(mid, pair.idxA);
      const poseMidB = getFinePose(mid, pair.idxB);
      const midHit = posesIntersect(
        poseMidA,
        poseMidB,
        mid,
        getFineTriCache(mid),
        triIndexCache,
        pair.parentChildHost,
      );

      if (midHit) {
        const cur = earliestHitByPair.get(pair.key);
        if (cur === undefined || mid < cur) earliestHitByPair.set(pair.key, mid);
        refineBracket(pair, lo, mid, poseLoA, poseLoB, poseMidA, poseMidB, true);
        return;
      }

      if (
        mid - lo > minSpan &&
        bracketNeedsRefinement(
          poseLoA,
          poseLoB,
          poseMidA,
          poseMidB,
          pair.mechA,
          pair.mechB,
          pair.radA,
          pair.radB,
          pair.relRadiusMm,
          lo,
          mid,
          pair.parentChildHost,
        )
      ) {
        refineBracket(pair, lo, mid, poseLoA, poseLoB, poseMidA, poseMidB, false);
      }

      const hitAfterLeft = earliestHitByPair.get(pair.key);
      if (hitAfterLeft !== undefined && hitAfterLeft < mid) return;

      if (hi - mid > (hiIsHit ? 1 : minSpan)) {
        if (
          hiIsHit ||
          bracketNeedsRefinement(
            poseMidA,
            poseMidB,
            poseHiA,
            poseHiB,
            pair.mechA,
            pair.mechB,
            pair.radA,
            pair.radB,
            pair.relRadiusMm,
            mid,
            hi,
            pair.parentChildHost,
          )
        ) {
          refineBracket(pair, mid, hi, poseMidA, poseMidB, poseHiA, poseHiB, hiIsHit);
        }
      }
    };

    for (let ci = 0; ci < sweepAngles.length; ci++) {
      const angleDeg = sweepAngles[ci]!;
      const prevAngle = ci > 0 ? sweepAngles[ci - 1]! : angleDeg;
      const poses = solveMechanismPosesForVerify(scene, angleDeg);
      coarsePosesByIndex[ci] = poses;
      const triCache = new Map<string, Triangle3D[]>();

      for (const pair of pairs) {
        if (earliestHitByPair.has(pair.key)) continue;
        const poseA = poses[pair.idxA]!;
        const poseB = poses[pair.idxB]!;

        if (posesIntersect(poseA, poseB, angleDeg, triCache, triIndexCache, pair.parentChildHost)) {
          earliestHitByPair.set(pair.key, angleDeg);
          if (enableFineRefinement && ci > 0 && angleDeg - prevAngle > 1) {
            const prevPoses = coarsePosesByIndex[ci - 1]!;
            refineBracket(
              pair,
              prevAngle,
              angleDeg,
              prevPoses[pair.idxA]!,
              prevPoses[pair.idxB]!,
              poseA,
              poseB,
              true,
            );
          }
          continue;
        }

        if (!enableFineRefinement || ci === 0 || angleDeg - prevAngle <= 1) continue;
        const prevPoses = coarsePosesByIndex[ci - 1]!;
        const prevA = prevPoses[pair.idxA]!;
        const prevB = prevPoses[pair.idxB]!;
        if (
          bracketNeedsRefinement(
            prevA,
            prevB,
            poseA,
            poseB,
            pair.mechA,
            pair.mechB,
            pair.radA,
            pair.radB,
            pair.relRadiusMm,
            prevAngle,
            angleDeg,
            pair.parentChildHost,
          )
        ) {
          refineBracket(pair, prevAngle, angleDeg, prevA, prevB, poseA, poseB, false);
        }
      }
    }

    for (const pair of pairs) {
      const hitAngle = earliestHitByPair.get(pair.key);
      if (hitAngle !== undefined) {
        diagnostics.push({
          code: 'SELF_INTERSECTION',
          severity: 'error',
          objectId: pair.idA,
          otherObjectId: pair.idB,
          angleDeg: hitAngle,
          messageKey: 'diag.SELF_INTERSECTION',
          message: `Objects "${pair.idA}" and "${pair.idB}" intersect at ${hitAngle}°.`,
          details: { angleDeg: hitAngle },
        });
      }
    }
  }

  const resolveOwnerId = (mechOrObjId: string): string => {
    const m = byId.get(mechOrObjId);
    if (m && m.kind === 'parallel-stage' && m.ownerObjectId) {
      return m.ownerObjectId;
    }
    return mechOrObjId;
  };

  const invalidSet = new Set<string>();
  for (const diag of diagnostics) {
    if (diag.severity === 'error') {
      invalidSet.add(resolveOwnerId(diag.objectId));
      if (diag.otherObjectId) invalidSet.add(resolveOwnerId(diag.otherObjectId));
    }
  }

  const checkedAnglesDeg = [...checkedAnglesSet].sort((a, b) => a - b);

  return {
    valid: invalidSet.size === 0,
    checkedAnglesDeg,
    diagnostics,
    invalidObjectIds: [...invalidSet],
  };
}

const SCISSORS_ERROR_CODES = new Set<VerificationDiagnostic['code']>([
  'FRAGILE_CUT_FEATURE',
  'CONCAVE_NOTCH_TOO_NARROW',
  'TAB_TOO_SMALL',
  'RIDGE_CREST_BRIDGE_TOO_NARROW',
  'RIDGE_CREST_TOO_TALL',
  'INWARD_TAB_SPINE_COLLISION',
  'TAB_OVERLAP_OR_OOB',
  'INVALID_PARENT_MOUNT',
  'CUSTOM_ASSET_MISSING',
  'CUSTOM_ASSET_INVALID',
]);

/**
 * Exact R5 Unified Live Print Budget Formula (`Sheets · Minutes · Scissors-Safe`).
 */
export function computePrintBudget(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  report?: VerificationReport,
): PrintBudget {
  const effectiveReport = report ?? verifyScene(scene);
  const sheets = Math.max(1, flatNet.sheets.length);
  const sheetBand: PrintBudget['sheetBand'] =
    sheets <= 1 ? 'green' : sheets === 2 ? 'amber' : 'coral';

  let rawMinutes = 2.5 + (sheets - 1) * 1.0;
  let totalTabsFromPieces = 0;
  const offendingSet = new Set<string>();
  let hasInteriorCutout = false;

  for (const piece of flatNet.pieces) {
    totalTabsFromPieces += piece.glueTabs.length;
    if (piece.cutOutlines.length > 1) {
      hasInteriorCutout = true;
      offendingSet.add(piece.objectId);
    }

    if (piece.kind === 'standee') {
      rawMinutes += 1.6;
    } else if (piece.kind === 'popup') {
      let outerPerimeterMm = 0;
      let concaveNotchCount = 0;
      if (piece.cutOutlines.length > 0) {
        for (const outline of piece.cutOutlines) {
          outerPerimeterMm += polygonPerimeter2D(outline);
          concaveNotchCount += countConcaveNotches2D(outline, 20);
        }
      } else {
        outerPerimeterMm = 2 * (piece.widthMm + piece.heightMm);
      }

      let foldLineCount = 0;
      for (const path of piece.paths) {
        if (path.kind === 'mountain' || path.kind === 'valley') {
          foldLineCount++;
        }
      }

      const pieceTabCount = piece.glueTabs.length;
      rawMinutes +=
        0.6 +
        0.006 * outerPerimeterMm +
        0.25 * concaveNotchCount +
        0.35 * foldLineCount +
        0.55 * pieceTabCount;
    }
  }

  const minutes = Math.round(rawMinutes);
  const minuteBand: PrintBudget['minuteBand'] =
    minutes <= 22 ? 'green' : minutes <= 35 ? 'amber' : 'coral';

  const cutPieceCount = flatNet.pieces.length;
  const glueTabCount = flatNet.totalTabs > 0 ? flatNet.totalTabs : totalTabsFromPieces;

  let scissorsSafe: ScissorsSafetyLevel = 'scissors-safe';
  if (hasInteriorCutout) {
    scissorsSafe = 'maker-only';
  }
  if (cutPieceCount > SCISSORS_SAFE_CONSTANTS.MAX_SCISSORS_SAFE_PIECES) {
    if (scissorsSafe === 'scissors-safe') {
      scissorsSafe = cutPieceCount > 14 ? 'maker-only' : 'tricky-cuts';
    }
  }

  const ownerByMechId = new Map<string, string>();
  for (const mech of scene.mechanisms) {
    if (mech.kind === 'parallel-stage' && mech.ownerObjectId) {
      ownerByMechId.set(mech.id, mech.ownerObjectId);
    }
  }

  for (const diag of effectiveReport.diagnostics) {
    if (!SCISSORS_ERROR_CODES.has(diag.code)) continue;
    offendingSet.add(ownerByMechId.get(diag.objectId) ?? diag.objectId);
    if (diag.otherObjectId) offendingSet.add(ownerByMechId.get(diag.otherObjectId) ?? diag.otherObjectId);
    if (diag.severity === 'error') {
      scissorsSafe = 'maker-only';
    } else if (scissorsSafe === 'scissors-safe') {
      scissorsSafe = 'tricky-cuts';
    }
  }

  const coloringNoteMinutes =
    scene.document.print.colorMode === 'coloring-page' ? 10 : undefined;

  return {
    sheets,
    sheetBand,
    minutes,
    minuteBand,
    scissorsSafe,
    cutPieceCount,
    glueTabCount,
    ...(coloringNoteMinutes !== undefined ? { coloringNoteMinutes } : {}),
    offendingObjectIds: [...offendingSet],
  };
}
