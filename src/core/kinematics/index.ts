/**
 * Exact-mm Closed-Form 0°–180° Kinematics, A-Frame Standee, Caption & Glue-Tab 3D Solver (MIT License).
 *
 * Pure TypeScript — zero Three.js, zero DOM, zero WebAudio.
 */

import type {
  CompiledScene,
  CrossBridgeMechanism,
  CustomAssetSpec,
  DecalTargetPanel,
  MechanismPose3D,
  PanelDecal,
  ParallelStageMechanism,
  ParentMountSurface,
  PopUpMechanism,
  ResolvedCaption,
  ResolvedStandee,
  SolvedCaption3D,
  SolvedCrease3D,
  SolvedCustomArtwork3D,
  SolvedDecal3D,
  SolvedGlueTab3D,
  SolvedPanel3D,
  SolvedStandee3D,
  StagePose3D,
  StageTabPlacement,
  Vec2,
  Vec3,
  VFoldMechanism,
} from '../types.ts';
import { DEFAULT_STANDEE_BACKGROUND_COLOR, SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import {
  buildCrossBridgePolygon2D,
  buildTrapezoidTab2D,
  clamp,
  computeAABB3D,
  computeParallelStageTabParams,
  computeRiserTopperTabParams,
  computeSpineGuardedVFoldTabParams,
  DEG_TO_RAD,
  degToRad,
  deduplicatePolygon2D,
  radToDeg,
  vec2Add,
  vec2Scale,
  vec3,
  vec3Add,
  vec3Cross,
  vec3Dot,
  vec3Length,
  vec3Negate,
  vec3NormalizeSafe,
  vec3Scale,
  vec3Sub,
} from '../geometry/index.ts';
import { isMountCompatible } from '../model/index.ts';

/** Outward normal lift applied to 3D decals & overlays to prevent WebGL2 z-fighting. */
export const DECAL_NORMAL_OFFSET_MM = 0.06;

export interface BaseStageFrame {
  readonly angleDeg: number;
  readonly angleRad: number;
  readonly thicknessMm: number;
  readonly backOffsetY: number;
  readonly uF: Vec3;
  readonly nF: Vec3;
  readonly oF: Vec3;
  readonly uB: Vec3;
  readonly nB: Vec3;
  readonly oB: Vec3;
}

export interface HingeFrame {
  readonly origin: Vec3;
  readonly eX: Vec3;
  readonly uF: Vec3;
  readonly nF: Vec3;
  readonly uB: Vec3;
  readonly nB: Vec3;
  readonly backOffsetAlongN: number;
  readonly thicknessMm: number;
  readonly angleDeg: number;
}

interface SolvedStageInternal {
  readonly pose: MechanismPose3D;
  readonly pF: Vec3;
  readonly pA: Vec3;
  readonly pB: Vec3;
  readonly fL: Vec3;
  readonly bL: Vec3;
  readonly riserEY: Vec3;
  readonly deckEY: Vec3;
  readonly riserNormal: Vec3;
  readonly deckNormal: Vec3;
}

interface SolvedVFoldInternal {
  readonly pose: MechanismPose3D;
  readonly apex: Vec3;
  readonly aF: Vec3;
  readonly aB: Vec3;
  readonly e2F: Vec3;
  readonly e2B: Vec3;
  readonly frontNormal: Vec3;
  readonly backNormal: Vec3;
}

type SolvedParentAnchor =
  | {
      readonly kind: 'parallel-stage';
      readonly data: SolvedStageInternal;
      readonly mech: ParallelStageMechanism;
    }
  | {
      readonly kind: 'v-fold';
      readonly data: SolvedVFoldInternal;
      readonly mech: VFoldMechanism;
    };

/**
 * Computes the base stage half-page orthonormal frame at opening angle `theta in [0°, 180°]`,
 * including explicit paper thickness separation `O_B(theta) = (0, t * (1 + cos(theta)) / 2, 0)`.
 */
export function computeBaseStageFrame(scene: CompiledScene, angleDeg: number): BaseStageFrame {
  const safeDeg = Number.isFinite(angleDeg) ? clamp(angleDeg, 0, 180) : 90;
  const angleRad = degToRad(safeDeg);
  const sinT = Math.sin(angleRad);
  const cosT = Math.cos(angleRad);
  const rawT = scene.paperStock.thicknessMm;
  const thicknessMm = Number.isFinite(rawT) && rawT >= 0 ? rawT : 0.2;
  const backOffsetY = thicknessMm * (1 + cosT) * 0.5;

  return {
    angleDeg: safeDeg,
    angleRad,
    thicknessMm,
    backOffsetY,
    uF: vec3(0, 0, 1),
    nF: vec3(0, 1, 0),
    oF: vec3(0, 0, 0),
    uB: vec3(0, sinT, cosT),
    nB: vec3(0, -cosT, sinT),
    oB: vec3(0, backOffsetY, 0),
  };
}

export function baseStageToHingeFrame(base: BaseStageFrame): HingeFrame {
  return {
    origin: base.oF,
    eX: vec3(1, 0, 0),
    uF: base.uF,
    nF: base.nF,
    uB: base.uB,
    nB: base.nB,
    backOffsetAlongN: base.backOffsetY,
    thicknessMm: base.thicknessMm,
    angleDeg: base.angleDeg,
  };
}

/**
 * Computes standee craft-tray glide progress:
 * - `0` when `angleDeg >= 45°` (standing on stage floor)
 * - smooth cubic Hermite transition across `(15°, 45°)`
 * - `1` when `angleDeg <= 15°` (parked cleanly in front craft tray)
 */
export function solveStandeeTrayProgress(angleDeg: number): number {
  if (!Number.isFinite(angleDeg) || angleDeg >= 45) return 0;
  if (angleDeg <= 15) return 1;
  const u = (45 - angleDeg) / 30;
  return u * u * (3 - 2 * u);
}

function buildOrthonormalWingBasis(baseDir: Vec3, ridgeDir: Vec3): { e1: Vec3; e2: Vec3 } {
  const e1 = vec3NormalizeSafe(baseDir, vec3(1, 0, 0));
  const proj = vec3Dot(ridgeDir, e1);
  const perp = vec3Sub(ridgeDir, vec3Scale(e1, proj));
  const perpLen = vec3Length(perp);
  if (perpLen > 1e-9) {
    return { e1, e2: vec3Scale(perp, 1 / perpLen) };
  }
  const ref = Math.abs(e1.y) < 0.9 ? vec3(0, 1, 0) : vec3(1, 0, 0);
  const e2 = vec3NormalizeSafe(vec3Cross(e1, ref), vec3(0, 1, 0));
  return { e1, e2 };
}

function deduplicateVertices3D(pts: readonly Vec3[], eps = 1e-5): Vec3[] {
  const epsSq = eps * eps;
  const out: Vec3[] = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    const prev = out[out.length - 1];
    if (!prev) {
      out.push(p);
    } else {
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      const dz = p.z - prev.z;
      if (dx * dx + dy * dy + dz * dz > epsSq) {
        out.push(p);
      }
    }
  }
  if (out.length > 1) {
    const first = out[0]!;
    const last = out[out.length - 1]!;
    const dx = first.x - last.x;
    const dy = first.y - last.y;
    const dz = first.z - last.z;
    if (dx * dx + dy * dy + dz * dz <= epsSq) {
      out.pop();
    }
  }
  return out;
}

function clampCreaseNormalInward(raw: Vec3, base: BaseStageFrame): Vec3 {
  let x = raw.x;
  let y = raw.y;
  let z = raw.z;
  const len = Math.hypot(x, y, z);
  if (!Number.isFinite(len) || len <= 1e-12) {
    return vec3NormalizeSafe(vec3Add(base.nF, base.nB), base.uF);
  }
  x /= len;
  y /= len;
  z /= len;

  const nBy = base.nB.y;
  const nBz = base.nB.z;
  const dF0 = y;
  const dB0 = y * nBy + z * nBz;
  if (dF0 >= -1e-7 && dB0 >= -1e-7) {
    return { x, y, z };
  }

  if (base.angleDeg <= 0.5) {
    const cz = z < 0 ? 0 : z;
    const l = Math.hypot(x, cz);
    return l > 1e-6 ? { x: x / l, y: 0, z: cz / l } : base.uF;
  }

  let bestY = 0;
  let bestZ = 0;
  let bestDistSq = y * y + z * z;

  if (z >= 0) {
    const dSq = y * y;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestY = 0;
      bestZ = z;
    }
  }

  const b2y = y - dB0 * nBy;
  const b2z = z - dB0 * nBz;
  if (b2y >= -1e-9) {
    const cy = b2y < 0 ? 0 : b2y;
    const dSq = (y - cy) * (y - cy) + (z - b2z) * (z - b2z);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestY = cy;
      bestZ = b2z;
    }
  }

  const outLen = Math.hypot(x, bestY, bestZ);
  if (outLen > 1e-6) {
    return { x: x / outLen, y: bestY / outLen, z: bestZ / outLen };
  }
  return vec3NormalizeSafe(vec3Add(base.nF, base.nB), base.uF);
}

function mapProfileVertices(
  origin: Vec3,
  e1: Vec3,
  e2: Vec3,
  profile: readonly Vec2[] | undefined,
): Vec3[] {
  if (!profile || profile.length === 0) {
    return [];
  }
  const ox = origin.x;
  const oy = origin.y;
  const oz = origin.z;
  const e1x = e1.x;
  const e1y = e1.y;
  const e1z = e1.z;
  const e2x = e2.x;
  const e2y = e2.y;
  const e2z = e2.z;
  const len = profile.length;
  const mapped: Vec3[] = new Array(len);
  for (let i = 0; i < len; i++) {
    const pt = profile[i]!;
    const px = Number.isFinite(pt.x) ? pt.x : 0;
    const py = Number.isFinite(pt.y) ? pt.y : 0;
    mapped[i] = {
      x: ox + e1x * px + e2x * py,
      y: oy + e1y * px + e2y * py,
      z: oz + e1z * px + e2z * py,
    };
  }
  return mapped;
}

function solvePanelDecals(
  decals: readonly PanelDecal[] | undefined,
  targetPanel: DecalTargetPanel,
  origin: Vec3,
  e1: Vec3,
  e2: Vec3,
  normal: Vec3,
): SolvedDecal3D[] {
  if (!decals || decals.length === 0) {
    return [];
  }
  const ox = origin.x + normal.x * DECAL_NORMAL_OFFSET_MM;
  const oy = origin.y + normal.y * DECAL_NORMAL_OFFSET_MM;
  const oz = origin.z + normal.z * DECAL_NORMAL_OFFSET_MM;
  const e1x = e1.x;
  const e1y = e1.y;
  const e1z = e1.z;
  const e2x = e2.x;
  const e2y = e2.y;
  const e2z = e2.z;
  const basisMatchesNormal =
    (e1y * e2z - e1z * e2y) * normal.x +
      (e1z * e2x - e1x * e2z) * normal.y +
      (e1x * e2y - e1y * e2x) * normal.z >=
    0;
  const solved: SolvedDecal3D[] = [];

  for (let dIdx = 0; dIdx < decals.length; dIdx++) {
    const decal = decals[dIdx]!;
    const pts = decal.points;
    const n = pts.length;
    if (decal.panel !== targetPanel || n < (decal.isPolyline ? 2 : 3)) {
      continue;
    }

    let needReverse = false;
    if (!decal.isPolyline) {
      let signedArea2 = 0;
      for (let i = 0; i < n; i++) {
        const a = pts[i]!;
        const b = pts[(i + 1) % n]!;
        signedArea2 += a.x * b.y - b.x * a.y;
      }
      needReverse = basisMatchesNormal ? signedArea2 < 0 : signedArea2 > 0;
    }

    const vertices: Vec3[] = new Array(n);
    for (let i = 0; i < n; i++) {
      const pt = pts[needReverse ? n - 1 - i : i]!;
      const px = Number.isFinite(pt.x) ? pt.x : 0;
      const py = Number.isFinite(pt.y) ? pt.y : 0;
      vertices[i] = {
        x: ox + e1x * px + e2x * py,
        y: oy + e1y * px + e2y * py,
        z: oz + e1z * px + e2z * py,
      };
    }

    solved.push({
      id: decal.id,
      vertices,
      normal,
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
      ...(decal.doubleSided !== undefined ? { doubleSided: decal.doubleSided } : {}),
    });
  }
  return solved;
}

function solveVFoldInternal(
  vfold: VFoldMechanism,
  frame: HingeFrame,
  mountError?: string,
  skipVisuals = false,
  baseFrame?: BaseStageFrame,
): SolvedVFoldInternal {
  const s: 1 | -1 = vfold.direction === -1 ? -1 : 1;
  const dirSign: 1 | -1 = vfold.foldDirection === 'outward' ? -1 : 1;
  const h: 1 | -1 = vec3Dot(vec3Cross(frame.uF, frame.eX), frame.nF) >= 0 ? 1 : -1;

  const alphaF = degToRad(Number.isFinite(vfold.frontAngleDeg) ? vfold.frontAngleDeg : 45);
  const alphaB = degToRad(Number.isFinite(vfold.backAngleDeg) ? vfold.backAngleDeg : 45);
  const betaF = degToRad(Number.isFinite(vfold.frontWingAngleDeg) ? vfold.frontWingAngleDeg : 55);
  const betaB = degToRad(Number.isFinite(vfold.backWingAngleDeg) ? vfold.backWingAngleDeg : 55);

  const ridgeLen =
    Number.isFinite(vfold.ridgeLengthMm) && vfold.ridgeLengthMm > 0 ? vfold.ridgeLengthMm : 1;
  const frontLen =
    Number.isFinite(vfold.frontWingLengthMm) && vfold.frontWingLengthMm > 0
      ? vfold.frontWingLengthMm
      : 1;
  const backLen =
    Number.isFinite(vfold.backWingLengthMm) && vfold.backWingLengthMm > 0
      ? vfold.backWingLengthMm
      : 1;
  const apexCoord = Number.isFinite(vfold.apexXMm) ? vfold.apexXMm : 0;

  let valid =
    mountError === undefined &&
    Number.isFinite(vfold.ridgeLengthMm) &&
    vfold.ridgeLengthMm > 0 &&
    Number.isFinite(vfold.frontWingLengthMm) &&
    vfold.frontWingLengthMm > 0 &&
    Number.isFinite(vfold.backWingLengthMm) &&
    vfold.backWingLengthMm > 0 &&
    Number.isFinite(vfold.apexXMm);
  let bindReason: string | undefined =
    mountError ?? (valid ? undefined : 'Invalid non-positive V-fold dimensions');

  const sVec = vec3Scale(frame.eX, s);
  const aF = vec3Add(vec3Scale(sVec, Math.cos(alphaF)), vec3Scale(frame.uF, Math.sin(alphaF)));
  const aB = vec3Add(vec3Scale(sVec, Math.cos(alphaB)), vec3Scale(frame.uB, Math.sin(alphaB)));

  const cosFrame = clamp(-vec3Dot(frame.nF, frame.nB), -1, 1);
  const apexLift = frame.backOffsetAlongN * (1 - 0.5 * cosFrame);
  const apex: Vec3 = {
    x: frame.origin.x + frame.eX.x * apexCoord + frame.nF.x * apexLift,
    y: frame.origin.y + frame.eX.y * apexCoord + frame.nF.y * apexLift,
    z: frame.origin.z + frame.eX.z * apexCoord + frame.nF.z * apexLift,
  };

  const d = vec3Dot(aF, aB);
  const oneMinusD2 = 1 - d * d;
  const cosBF = Math.cos(betaF);
  const cosBB = Math.cos(betaB);

  const gamma0Fallback = alphaF + dirSign * betaF;
  const rFallback = vec3Add(
    vec3Scale(sVec, Math.cos(gamma0Fallback)),
    vec3Scale(frame.uF, Math.sin(gamma0Fallback)),
  );

  let r: Vec3;
  if (oneMinusD2 > 1e-10) {
    const c1 = (cosBF - d * cosBB) / oneMinusD2;
    const c2 = (cosBB - d * cosBF) / oneMinusD2;
    const delta = 1 - c1 * cosBF - c2 * cosBB;
    const p = vec3Add(vec3Scale(aF, c1), vec3Scale(aB, c2));

    if (delta < -1e-5) {
      valid = false;
      bindReason = bindReason ?? `V-fold binds at ${frame.angleDeg.toFixed(1)}°`;
      r = vec3NormalizeSafe(p, rFallback);
    } else {
      const w = vec3Cross(aF, aB);
      const wLen = Math.sqrt(oneMinusD2);
      const sqrtDelta = Math.sqrt(Math.max(0, delta));
      const c3 = (h * dirSign * s * sqrtDelta) / wLen;
      r = vec3NormalizeSafe(vec3Add(p, vec3Scale(w, c3)), rFallback);
    }
  } else if (d > 0) {
    r = rFallback;
    if (Math.abs(vfold.frontWingAngleDeg - vfold.backWingAngleDeg) > 0.5) {
      valid = false;
      bindReason = bindReason ?? 'V-fold violates 0° flat-closure condition';
    }
  } else {
    if (vfold.frontWingAngleDeg + vfold.backWingAngleDeg < 180 - 1e-3) {
      valid = false;
      bindReason = bindReason ?? `V-fold binds at ${frame.angleDeg.toFixed(1)}°`;
    }
    r = vec3NormalizeSafe(
      vec3Add(vec3Scale(aF, cosBF), vec3Scale(frame.nF, Math.sin(betaF))),
      frame.nF,
    );
  }

  const frontTip = vec3Add(apex, vec3Scale(aF, frontLen));
  const backTip = vec3Add(apex, vec3Scale(aB, backLen));
  const ridgeTip = vec3Add(apex, vec3Scale(r, ridgeLen));

  const frontBasis = buildOrthonormalWingBasis(aF, r);
  const backBasis = buildOrthonormalWingBasis(aB, r);
  const frontProfilePts = mapProfileVertices(
    apex,
    frontBasis.e1,
    frontBasis.e2,
    vfold.frontProfile,
  );
  const backProfilePts = mapProfileVertices(apex, backBasis.e1, backBasis.e2, vfold.backProfile);

  const rawFrontNormal = vec3NormalizeSafe(vec3Cross(aF, r), vec3Negate(frame.nF));
  const frontDotBack = vec3Dot(rawFrontNormal, aB);
  const flipFront =
    Math.abs(frontDotBack) > 1e-7 ? frontDotBack > 0 : vec3Dot(rawFrontNormal, frame.nF) > 0;
  const frontNormal = flipFront ? vec3Negate(rawFrontNormal) : rawFrontNormal;
  const frontVertices: Vec3[] = flipFront
    ? [apex, ridgeTip, ...[...frontProfilePts].reverse(), frontTip]
    : [apex, frontTip, ...frontProfilePts, ridgeTip];

  const rawBackNormal = vec3NormalizeSafe(vec3Cross(r, aB), frame.nF);
  const backDotFront = vec3Dot(rawBackNormal, aF);
  const flipBack =
    Math.abs(backDotFront) > 1e-7 ? backDotFront > 0 : vec3Dot(rawBackNormal, frame.nF) < 0;
  const backNormal = flipBack ? vec3Negate(rawBackNormal) : rawBackNormal;
  const backVertices: Vec3[] = flipBack
    ? [apex, backTip, ...backProfilePts, ridgeTip]
    : [apex, ridgeTip, ...[...backProfilePts].reverse(), backTip];

  const frontDecals = skipVisuals
    ? []
    : solvePanelDecals(
        vfold.decals,
        'v-front-wing',
        apex,
        frontBasis.e1,
        frontBasis.e2,
        frontNormal,
      );
  const backDecals = skipVisuals
    ? []
    : solvePanelDecals(vfold.decals, 'v-back-wing', apex, backBasis.e1, backBasis.e2, backNormal);

  const mountDepth: 0 | 1 = vfold.parentMount ? 1 : 0;
  const panels: SolvedPanel3D[] = [
    {
      id: `${vfold.id}-front-wing`,
      mechanismId: vfold.id,
      role: 'v-front-wing',
      vertices: frontVertices,
      normal: frontNormal,
      color: vfold.color,
      mountDepth,
      thicknessMm: frame.thicknessMm,
      ...(frontDecals.length > 0 ? { decals: frontDecals } : {}),
    },
    {
      id: `${vfold.id}-back-wing`,
      mechanismId: vfold.id,
      role: 'v-back-wing',
      vertices: backVertices,
      normal: backNormal,
      color: vfold.secondaryColor ?? vfold.color,
      mountDepth,
      thicknessMm: frame.thicknessMm,
      ...(backDecals.length > 0 ? { decals: backDecals } : {}),
    },
  ];

  const orientCrease = (raw: Vec3, fallback: Vec3): Vec3 => {
    const unit = vec3NormalizeSafe(raw, fallback);
    return baseFrame ? clampCreaseNormalInward(unit, baseFrame) : unit;
  };
  const creases: SolvedCrease3D[] = skipVisuals
    ? []
    : [
        {
          id: `${vfold.id}-ridge`,
          mechanismId: vfold.id,
          kind: 'mountain',
          start: apex,
          end: ridgeTip,
          normal: orientCrease(vec3Add(frontNormal, backNormal), frame.uF),
        },
        {
          id: `${vfold.id}-front-hinge`,
          mechanismId: vfold.id,
          kind: 'valley',
          start: apex,
          end: frontTip,
          normal: orientCrease(vec3Add(frame.nF, frontNormal), frame.uF),
        },
        {
          id: `${vfold.id}-back-hinge`,
          mechanismId: vfold.id,
          kind: 'valley',
          start: apex,
          end: backTip,
          normal: orientCrease(vec3Add(frame.nB, backNormal), frame.uB),
        },
      ];

  const pose: MechanismPose3D = {
    mechanismId: vfold.id,
    kind: 'v-fold',
    valid,
    ...(bindReason !== undefined ? { bindReason } : {}),
    panels,
    creases,
    boundingBox: computeAABB3D([...frontVertices, ...backVertices]),
  };

  return {
    pose,
    apex,
    aF,
    aB,
    e2F: frontBasis.e2,
    e2B: backBasis.e2,
    frontNormal,
    backNormal,
  };
}

function buildSolvedCustomArtwork3D(
  asset: CustomAssetSpec,
  quad: readonly [Vec3, Vec3, Vec3, Vec3],
  mirrorX: boolean,
): SolvedCustomArtwork3D {
  return {
    assetId: asset.id,
    kind: asset.kind,
    widthMm: asset.widthMm,
    heightMm: asset.heightMm,
    ...(asset.colorImageDataUrl !== undefined ? { colorImageDataUrl: asset.colorImageDataUrl } : {}),
    ...(asset.bwOutlineDataUrl !== undefined ? { bwOutlineDataUrl: asset.bwOutlineDataUrl } : {}),
    ...(asset.vectorStrokes !== undefined ? { vectorStrokes: asset.vectorStrokes } : {}),
    mirrorX,
    quad,
  };
}

function solveParallelStageInternal(
  stage: ParallelStageMechanism,
  frame: HingeFrame,
  mountError?: string,
  skipVisuals = false,
  baseFrame?: BaseStageFrame,
  customAssets?: Readonly<Record<string, CustomAssetSpec>>,
): SolvedStageInternal {
  const f = stage.frontOffsetMm;
  const b = stage.backOffsetMm;
  const Lr = stage.riserLengthMm;
  const Ld = stage.deckLengthMm;
  const w = stage.widthMm;
  const rwRaw = stage.ridgeWidthMm ?? w;
  const xc = Number.isFinite(stage.xCenterMm) ? stage.xCenterMm : 0;

  const dimsValid =
    mountError === undefined &&
    Number.isFinite(f) &&
    f > 0 &&
    Number.isFinite(b) &&
    b > 0 &&
    Number.isFinite(Lr) &&
    Lr > 0 &&
    Number.isFinite(Ld) &&
    Ld > 0 &&
    Number.isFinite(w) &&
    w > 0 &&
    Number.isFinite(rwRaw) &&
    rwRaw > 0 &&
    Number.isFinite(stage.xCenterMm);

  const safeF = dimsValid ? f : Math.max(1, Number.isFinite(f) ? f : 14);
  const safeB = dimsValid ? b : Math.max(1, Number.isFinite(b) ? b : 14);
  const safeLr = dimsValid ? Lr : Math.max(1, Number.isFinite(Lr) ? Lr : 24);
  const safeLd = dimsValid ? Ld : Math.max(1, Number.isFinite(Ld) ? Ld : 14);
  const safeW = dimsValid ? w : Math.max(1, Number.isFinite(w) ? w : 32);
  const safeRw = dimsValid ? rwRaw : Math.max(1, Number.isFinite(rwRaw) ? rwRaw : safeW);

  const oF = frame.origin;
  const oB = vec3Add(frame.origin, vec3Scale(frame.nF, frame.backOffsetAlongN));
  const pF = vec3Add(oF, vec3Scale(frame.uF, safeF));
  const pB = vec3Add(oB, vec3Scale(frame.uB, safeB));
  const c = vec3Sub(pB, pF);
  const cU = vec3Dot(c, frame.uF);
  const cN = vec3Dot(c, frame.nF);
  const d = Math.hypot(cU, cN);

  let valid = dimsValid;
  let bindReason: string | undefined =
    mountError ?? (dimsValid ? undefined : 'Invalid non-positive parallel stage dimensions');

  const eps = 1e-4;
  if (valid) {
    if (d > safeLr + safeLd + eps) {
      valid = false;
      bindReason = `Parallel stage binds at ${frame.angleDeg.toFixed(1)}° (chord exceeds Lr + Ld)`;
    } else if (d < Math.abs(safeLr - safeLd) - eps) {
      valid = false;
      bindReason = `Parallel stage binds at ${frame.angleDeg.toFixed(1)}° (chord smaller than |Lr - Ld|)`;
    }
  }

  let pA: Vec3;
  if (d > 1e-9) {
    const a = (safeLr * safeLr - safeLd * safeLd + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, safeLr * safeLr - a * a));
    const ecU = cU / d;
    const ecN = cN / d;
    const outN = -ecU;
    const outU = ecN;
    pA = vec3Add(
      pF,
      vec3Add(
        vec3Scale(frame.uF, a * ecU + h * outU),
        vec3Scale(frame.nF, a * ecN + h * outN),
      ),
    );
  } else {
    pA = vec3Add(
      oF,
      vec3Add(vec3Scale(frame.nF, frame.backOffsetAlongN * 0.5), vec3Scale(frame.uF, safeF + safeLr)),
    );
  }

  const xL = xc - safeW * 0.5;
  const xR = xc + safeW * 0.5;
  const aXL = xc - safeRw * 0.5;
  const aXR = xc + safeRw * 0.5;

  const fL = vec3Add(pF, vec3Scale(frame.eX, xL));
  const fR = vec3Add(pF, vec3Scale(frame.eX, xR));
  const aL = vec3Add(pA, vec3Scale(frame.eX, aXL));
  const aR = vec3Add(pA, vec3Scale(frame.eX, aXR));
  const bL = vec3Add(pB, vec3Scale(frame.eX, xL));
  const bR = vec3Add(pB, vec3Scale(frame.eX, xR));

  const riserEY = vec3NormalizeSafe(vec3Sub(pA, pF), frame.nF);
  const deckEY = vec3NormalizeSafe(vec3Sub(pA, pB), frame.uF);

  const riserNormal = vec3NormalizeSafe(vec3Cross(frame.eX, riserEY), frame.uF);
  const deckNormal = vec3NormalizeSafe(vec3Cross(deckEY, frame.eX), frame.nF);

  const riserLeftPts = mapProfileVertices(fL, frame.eX, riserEY, stage.riserLeftProfile);
  const riserRightPts = mapProfileVertices(fL, frame.eX, riserEY, stage.riserRightProfile);
  const deckLeftPts = mapProfileVertices(bL, frame.eX, deckEY, stage.deckLeftProfile);
  const deckRightPts = mapProfileVertices(bL, frame.eX, deckEY, stage.deckRightProfile);

  const riserVertices: Vec3[] = deduplicateVertices3D([
    fL,
    fR,
    ...riserRightPts,
    aR,
    aL,
    ...[...riserLeftPts].reverse(),
  ]);

  const deckVertices: Vec3[] = deduplicateVertices3D([
    aL,
    aR,
    ...[...deckRightPts].reverse(),
    bR,
    bL,
    ...deckLeftPts,
  ]);

  const riserDecals = skipVisuals
    ? []
    : solvePanelDecals(stage.decals, 'stage-riser', fL, frame.eX, riserEY, riserNormal);
  const deckDecals = skipVisuals
    ? []
    : solvePanelDecals(stage.decals, 'stage-deck', bL, frame.eX, deckEY, deckNormal);

  let riserCustomArtwork: SolvedCustomArtwork3D | undefined;
  if (!skipVisuals && stage.customAssetId) {
    const asset = customAssets?.[stage.customAssetId];
    if (asset) {
      const totalH = safeLr;
      const lift = vec3Scale(riserNormal, DECAL_NORMAL_OFFSET_MM);
      const quad: readonly [Vec3, Vec3, Vec3, Vec3] = [
        vec3Add(fL, lift),
        vec3Add(fR, lift),
        vec3Add(vec3Add(fR, vec3Scale(riserEY, totalH)), lift),
        vec3Add(vec3Add(fL, vec3Scale(riserEY, totalH)), lift),
      ];
      riserCustomArtwork = buildSolvedCustomArtwork3D(asset, quad, Boolean(stage.flipX));
    }
  }

  const mountDepth: 0 | 1 = stage.parentMount ? 1 : 0;
  const riserPanel: SolvedPanel3D = {
    id: `${stage.id}-riser`,
    mechanismId: stage.id,
    role: 'stage-riser',
    vertices: riserVertices,
    normal: riserNormal,
    color: stage.color,
    mountDepth,
    thicknessMm: frame.thicknessMm,
    ...(riserDecals.length > 0 ? { decals: riserDecals } : {}),
    ...(riserCustomArtwork !== undefined ? { customArtwork: riserCustomArtwork } : {}),
  };

  const deckPanel: SolvedPanel3D = {
    id: `${stage.id}-deck`,
    mechanismId: stage.id,
    role: 'stage-deck',
    vertices: deckVertices,
    normal: deckNormal,
    color: stage.secondaryColor ?? stage.color,
    mountDepth,
    thicknessMm: frame.thicknessMm,
    ...(deckDecals.length > 0 ? { decals: deckDecals } : {}),
  };

  const panels: SolvedPanel3D[] = [riserPanel, deckPanel];
  let topperVertices: Vec3[] = [];
  if (stage.riserTopper && stage.riserTopper.outlineMm.length >= 3) {
    const topper = stage.riserTopper;
    const topperLeftX = topper.xCenterMm - topper.widthMm * 0.5;
    const topperOrigin = vec3Add(pA, vec3Scale(frame.eX, topperLeftX));
    topperVertices = deduplicateVertices3D(
      mapProfileVertices(topperOrigin, frame.eX, riserEY, topper.outlineMm),
    );
    if (topperVertices.length >= 3) {
      const topperDecals = skipVisuals
        ? []
        : solvePanelDecals(
            topper.decals,
            'stage-crest',
            topperOrigin,
            frame.eX,
            riserEY,
            riserNormal,
          );
      panels.push({
        id: `${stage.id}-crest`,
        mechanismId: stage.id,
        role: 'stage-crest',
        vertices: topperVertices,
        normal: riserNormal,
        color: topper.color,
        mountDepth,
        thicknessMm: frame.thicknessMm,
        ...(topperDecals.length > 0 ? { decals: topperDecals } : {}),
      });
    }
  }

  const orientCrease = (raw: Vec3, fallback: Vec3): Vec3 => {
    const unit = vec3NormalizeSafe(raw, fallback);
    return baseFrame ? clampCreaseNormalInward(unit, baseFrame) : unit;
  };
  const creases: SolvedCrease3D[] = skipVisuals
    ? []
    : [
        {
          id: `${stage.id}-front-hinge`,
          mechanismId: stage.id,
          kind: 'valley',
          start: fL,
          end: fR,
          normal: orientCrease(vec3Add(frame.nF, riserNormal), frame.uF),
        },
        {
          id: `${stage.id}-apex-ridge`,
          mechanismId: stage.id,
          kind: 'mountain',
          start: aL,
          end: aR,
          normal: orientCrease(vec3Add(riserNormal, deckNormal), frame.uF),
        },
        {
          id: `${stage.id}-back-hinge`,
          mechanismId: stage.id,
          kind: 'valley',
          start: bL,
          end: bR,
          normal: orientCrease(vec3Add(frame.nB, deckNormal), frame.uB),
        },
      ];

  const pose: MechanismPose3D = {
    mechanismId: stage.id,
    kind: 'parallel-stage',
    valid,
    ...(bindReason !== undefined ? { bindReason } : {}),
    panels,
    creases,
    boundingBox: computeAABB3D([...riserVertices, ...deckVertices, ...topperVertices]),
  };

  return { pose, pF, pA, pB, fL, bL, riserEY, deckEY, riserNormal, deckNormal };
}

function buildMountedHingeFrameFromParent(
  parent: SolvedParentAnchor,
  surface: ParentMountSurface,
  base: BaseStageFrame,
): HingeFrame {
  if (parent.kind === 'parallel-stage') {
    const { pF, pA, pB } = parent.data;
    const eX = vec3(1, 0, 0);

    if (surface === 'stage-back-hinge') {
      const uF = vec3NormalizeSafe(vec3Sub(pA, pB), base.uF);
      const nF = vec3NormalizeSafe(vec3Cross(uF, eX), base.nF);
      const uB = base.uB;
      const nB = vec3NormalizeSafe(vec3Cross(eX, uB), base.nB);
      const cosPhi = clamp(vec3Dot(uF, uB), -1, 1);
      const sinPhi = Math.max(0, vec3Dot(uB, nF));
      const phiRad = Math.atan2(sinPhi, cosPhi);
      return {
        origin: vec3(0, pB.y, pB.z),
        eX,
        uF,
        nF,
        uB,
        nB,
        backOffsetAlongN: 0,
        thicknessMm: base.thicknessMm,
        angleDeg: radToDeg(phiRad),
      };
    }

    const uF = base.uF;
    const nF = base.nF;
    const uB = vec3NormalizeSafe(vec3Sub(pA, pF), base.uB);
    const nB = vec3NormalizeSafe(vec3Cross(eX, uB), base.nB);
    const cosPhi = clamp(vec3Dot(uF, uB), -1, 1);
    const sinPhi = Math.max(0, vec3Dot(uB, nF));
    const phiRad = Math.atan2(sinPhi, cosPhi);
    return {
      origin: vec3(0, pF.y, pF.z),
      eX,
      uF,
      nF,
      uB,
      nB,
      backOffsetAlongN: 0,
      thicknessMm: base.thicknessMm,
      angleDeg: radToDeg(phiRad),
    };
  }

  const { apex, aF, aB, e2F, e2B } = parent.data;
  const pMech = parent.mech;
  const s: 1 | -1 = pMech.direction === -1 ? -1 : 1;
  const dirSign: 1 | -1 = pMech.foldDirection === 'outward' ? -1 : 1;
  const sVec = vec3(s, 0, 0);

  if (surface === 'vfold-front-hinge') {
    const alphaF = degToRad(Number.isFinite(pMech.frontAngleDeg) ? pMech.frontAngleDeg : 45);
    const eX = aF;
    const uF = vec3NormalizeSafe(
      vec3Scale(vec3Add(vec3Scale(sVec, -Math.sin(alphaF)), vec3Scale(base.uF, Math.cos(alphaF))), dirSign),
      base.uF,
    );
    const nF = base.nF;
    const uB = e2F;
    const h: 1 | -1 = vec3Dot(vec3Cross(uF, eX), nF) >= 0 ? 1 : -1;
    const nB = vec3NormalizeSafe(vec3Scale(vec3Cross(eX, uB), h), base.nB);
    const cosPhi = clamp(vec3Dot(uF, uB), -1, 1);
    const sinPhi = Math.max(0, vec3Dot(uB, nF));
    const phiRad = Math.atan2(sinPhi, cosPhi);
    return {
      origin: apex,
      eX,
      uF,
      nF,
      uB,
      nB,
      backOffsetAlongN: 0,
      thicknessMm: base.thicknessMm,
      angleDeg: radToDeg(phiRad),
    };
  }

  const alphaB = degToRad(Number.isFinite(pMech.backAngleDeg) ? pMech.backAngleDeg : 45);
  const eX = aB;
  const uF = vec3NormalizeSafe(
    vec3Scale(vec3Add(vec3Scale(sVec, -Math.sin(alphaB)), vec3Scale(base.uB, Math.cos(alphaB))), dirSign),
    base.uB,
  );
  const nF = base.nB;
  const uB = e2B;
  const h: 1 | -1 = vec3Dot(vec3Cross(uF, eX), nF) >= 0 ? 1 : -1;
  const nB = vec3NormalizeSafe(vec3Scale(vec3Cross(eX, uB), h), base.nF);
  const cosPhi = clamp(vec3Dot(uF, uB), -1, 1);
  const sinPhi = Math.max(0, vec3Dot(uB, nF));
  const phiRad = Math.atan2(sinPhi, cosPhi);
  return {
    origin: apex,
    eX,
    uF,
    nF,
    uB,
    nB,
    backOffsetAlongN: 0,
    thicknessMm: base.thicknessMm,
    angleDeg: radToDeg(phiRad),
  };
}

function resolveHingeFrameForMechanism(
  mech: PopUpMechanism,
  scene: CompiledScene,
  base: BaseStageFrame,
  baseHinge: HingeFrame,
  parentCache?: ReadonlyMap<string, SolvedParentAnchor>,
  mechById?: ReadonlyMap<string, PopUpMechanism>,
): { readonly frame: HingeFrame; readonly mountError?: string } {
  if (!mech.parentMount) {
    return { frame: baseHinge };
  }

  const { parentId, surface } = mech.parentMount;
  if (parentId === mech.id) {
    return { frame: baseHinge, mountError: `Mechanism "${mech.id}" cannot mount onto itself` };
  }

  const parentMech = mechById
    ? mechById.get(parentId)
    : scene.mechanisms.find((m) => m.id === parentId);
  if (!parentMech) {
    return { frame: baseHinge, mountError: `Parent mechanism "${parentId}" not found` };
  }
  if (parentMech.parentMount) {
    return {
      frame: baseHinge,
      mountError: `Mount depth exceeds MAX_MOUNT_DEPTH (${SCISSORS_SAFE_CONSTANTS.MAX_MOUNT_DEPTH}): parent "${parentId}" is itself mounted`,
    };
  }
  if (!isMountCompatible(mech.kind, parentMech.kind, surface)) {
    return {
      frame: baseHinge,
      mountError: `${mech.kind} cannot mount on ${parentMech.kind} via "${surface}"`,
    };
  }

  let anchor = parentCache?.get(parentId);
  if (!anchor) {
    if (parentMech.kind === 'parallel-stage') {
      anchor = {
        kind: 'parallel-stage',
        mech: parentMech,
        data: solveParallelStageInternal(parentMech, baseHinge),
      };
    } else if (parentMech.kind === 'v-fold') {
      anchor = {
        kind: 'v-fold',
        mech: parentMech,
        data: solveVFoldInternal(parentMech, baseHinge),
      };
    } else {
      return {
        frame: baseHinge,
        mountError: `Cross-bridge "${parentId}" cannot host a mounted child`,
      };
    }
  }

  return { frame: buildMountedHingeFrameFromParent(anchor, surface, base) };
}

export function computeMechanismHingeFrame(
  mech: PopUpMechanism,
  scene: CompiledScene,
  angleDeg: number,
): HingeFrame {
  const base = computeBaseStageFrame(scene, angleDeg);
  const baseHinge = baseStageToHingeFrame(base);
  return resolveHingeFrameForMechanism(mech, scene, base, baseHinge).frame;
}

export function getCrossBridgeSideEdgeHeights(bridge: CrossBridgeMechanism): {
  readonly leftHeightMm: number;
  readonly rightHeightMm: number;
} {
  const span = Math.max(0, bridge.xRightMm - bridge.xLeftMm);
  const fallbackH = Math.max(0, Number.isFinite(bridge.heightMm) ? bridge.heightMm : 0);
  const top = bridge.topProfile;
  if (!top || top.length === 0) {
    return { leftHeightMm: fallbackH, rightHeightMm: fallbackH };
  }
  const first = top[0]!;
  const last = top[top.length - 1]!;
  const leftHeightMm =
    first.x <= 1e-4 && Number.isFinite(first.y) && first.y > 0 ? first.y : fallbackH;
  const rightHeightMm =
    last.x >= span - 1e-4 && Number.isFinite(last.y) && last.y > 0 ? last.y : fallbackH;
  return { leftHeightMm, rightHeightMm };
}

function solveCrossBridgeInternal(
  bridge: CrossBridgeMechanism,
  scene: CompiledScene,
  base: BaseStageFrame,
  baseHinge: HingeFrame,
  stageCache?: ReadonlyMap<string, SolvedStageInternal>,
  skipVisuals = false,
  mechById?: ReadonlyMap<string, PopUpMechanism>,
): MechanismPose3D {
  const xL = bridge.xLeftMm;
  const xR = bridge.xRightMm;
  const off = bridge.offsetMm;
  const h = bridge.heightMm;

  const dimsValid =
    Number.isFinite(xL) &&
    Number.isFinite(xR) &&
    xR > xL &&
    Number.isFinite(off) &&
    off > 0 &&
    Number.isFinite(h) &&
    h > 0;

  let valid = dimsValid;
  let bindReason: string | undefined = dimsValid
    ? undefined
    : 'Invalid non-positive or inverted cross-bridge dimensions';

  const safeXL = Number.isFinite(xL) ? xL : -20;
  const safeXR = Number.isFinite(xR) && xR > safeXL ? xR : safeXL + 20;
  const safeOff = Number.isFinite(off) && off > 0 ? off : 20;
  const safeH = Number.isFinite(h) && h > 0 ? h : 22;

  const eX = vec3(1, 0, 0);
  const isBack = bridge.targetPage === 'back';

  let basePt: Vec3 = isBack
    ? vec3Add(base.oB, vec3Scale(base.uB, safeOff))
    : vec3Add(base.oF, vec3Scale(base.uF, safeOff));
  let upDir: Vec3 = isBack ? base.uF : base.uB;

  let hasParentStage = false;
  if (bridge.parentStageId !== undefined) {
    const parentMech = mechById
      ? mechById.get(bridge.parentStageId)
      : scene.mechanisms.find((m) => m.id === bridge.parentStageId);
    if (!parentMech || parentMech.kind !== 'parallel-stage') {
      valid = false;
      bindReason =
        bindReason ??
        `Cross-bridge "${bridge.id}" parentStageId "${bridge.parentStageId}" must reference a parallel-stage`;
    } else {
      hasParentStage = true;
      let solvedStage = stageCache?.get(parentMech.id);
      if (!solvedStage) {
        const { frame: pFrame, mountError } = resolveHingeFrameForMechanism(
          parentMech,
          scene,
          base,
          baseHinge,
          undefined,
          mechById,
        );
        solvedStage = solveParallelStageInternal(parentMech, pFrame, mountError, skipVisuals, base);
      }
      if (!solvedStage.pose.valid) {
        valid = false;
        bindReason = bindReason ?? solvedStage.pose.bindReason ?? 'Parent stage binds';
      }
      if (isBack) {
        basePt = parentMech.parentMount
          ? vec3(0, solvedStage.pB.y, solvedStage.pB.z)
          : vec3Add(base.oB, vec3Scale(base.uB, safeOff));
        upDir = solvedStage.deckEY;
      } else {
        basePt = parentMech.parentMount
          ? vec3(0, solvedStage.pF.y, solvedStage.pF.z)
          : vec3Add(base.oF, vec3Scale(base.uF, safeOff));
        upDir = solvedStage.riserEY;
      }
    }
  }

  let hasDualStageTabs = false;
  if (bridge.rightStageId !== undefined) {
    const rightMech = mechById
      ? mechById.get(bridge.rightStageId)
      : scene.mechanisms.find((m) => m.id === bridge.rightStageId);
    if (!rightMech || rightMech.kind !== 'parallel-stage' || rightMech.id === bridge.parentStageId) {
      valid = false;
      bindReason =
        bindReason ??
        `Cross-bridge "${bridge.id}" rightStageId "${bridge.rightStageId}" must reference a distinct parallel-stage`;
    } else {
      let solvedRight = stageCache?.get(rightMech.id);
      if (!solvedRight) {
        const { frame: rFrame, mountError } = resolveHingeFrameForMechanism(
          rightMech,
          scene,
          base,
          baseHinge,
          undefined,
          mechById,
        );
        solvedRight = solveParallelStageInternal(rightMech, rFrame, mountError, skipVisuals, base);
      }
      if (!solvedRight.pose.valid) {
        valid = false;
        bindReason = bindReason ?? solvedRight.pose.bindReason ?? 'Right host stage binds';
      } else if (hasParentStage) {
        hasDualStageTabs = true;
      }
    }
  }

  const panelNormal = isBack
    ? vec3NormalizeSafe(vec3Cross(upDir, eX), base.nF)
    : vec3NormalizeSafe(vec3Cross(eX, upDir), base.uF);

  const bL: Vec3 = { x: basePt.x + safeXL, y: basePt.y, z: basePt.z };
  const bR: Vec3 = { x: basePt.x + safeXR, y: basePt.y, z: basePt.z };

  const safeBridge: CrossBridgeMechanism = {
    ...bridge,
    xLeftMm: safeXL,
    xRightMm: safeXR,
    offsetMm: safeOff,
    heightMm: safeH,
  };
  const localPoly = deduplicatePolygon2D(buildCrossBridgePolygon2D(safeBridge), 1e-5);
  const localLen = localPoly.length;
  const mappedVertices: Vec3[] = new Array(localLen);
  for (let i = 0; i < localLen; i++) {
    const pt = localPoly[isBack ? localLen - 1 - i : i]!;
    const px = Number.isFinite(pt.x) ? pt.x : 0;
    const py = Number.isFinite(pt.y) ? pt.y : 0;
    mappedVertices[i] = {
      x: bL.x + px + upDir.x * py,
      y: bL.y + upDir.y * py,
      z: bL.z + upDir.z * py,
    };
  }
  const vertices = deduplicateVertices3D(mappedVertices);
  const decals = skipVisuals
    ? []
    : solvePanelDecals(bridge.decals, 'cross-bridge', bL, eX, upDir, panelNormal);

  const panel: SolvedPanel3D = {
    id: `${bridge.id}-band`,
    mechanismId: bridge.id,
    role: 'cross-bridge',
    vertices,
    normal: panelNormal,
    color: bridge.color,
    mountDepth: bridge.parentMount || hasParentStage ? 1 : 0,
    thicknessMm: base.thicknessMm,
    ...(decals.length > 0 ? { decals } : {}),
  };

  const { leftHeightMm, rightHeightMm } = getCrossBridgeSideEdgeHeights(safeBridge);
  const tL = vec3Add(bL, vec3Scale(upDir, leftHeightMm));
  const tR = vec3Add(bR, vec3Scale(upDir, rightHeightMm));
  const creaseNormal = clampCreaseNormalInward(panelNormal, base);
  const creases: SolvedCrease3D[] = skipVisuals
    ? []
    : hasDualStageTabs
      ? [
          {
            id: `${bridge.id}-left-hinge`,
            mechanismId: bridge.id,
            kind: 'valley',
            start: bL,
            end: tL,
            normal: creaseNormal,
          },
          {
            id: `${bridge.id}-right-hinge`,
            mechanismId: bridge.id,
            kind: 'valley',
            start: bR,
            end: tR,
            normal: creaseNormal,
          },
        ]
      : [
          {
            id: `${bridge.id}-base-hinge`,
            mechanismId: bridge.id,
            kind: 'valley',
            start: bL,
            end: bR,
            normal: creaseNormal,
          },
        ];

  return {
    mechanismId: bridge.id,
    kind: 'cross-bridge',
    valid,
    ...(bindReason !== undefined ? { bindReason } : {}),
    panels: [panel],
    creases,
    boundingBox: computeAABB3D(vertices),
  };
}

export function solveSingleMechanismForVerify(
  mech: PopUpMechanism,
  scene: CompiledScene,
  angleDeg: number,
): MechanismPose3D {
  const frame = computeBaseStageFrame(scene, angleDeg);
  const baseHinge = baseStageToHingeFrame(frame);
  if (mech.kind === 'cross-bridge') {
    return solveCrossBridgeInternal(mech, scene, frame, baseHinge, undefined, true);
  }
  const { frame: mechFrame, mountError } = resolveHingeFrameForMechanism(
    mech,
    scene,
    frame,
    baseHinge,
  );
  if (mech.kind === 'v-fold') {
    return solveVFoldInternal(mech, mechFrame, mountError, true).pose;
  }
  return solveParallelStageInternal(mech, mechFrame, mountError, true).pose;
}

export function solveMechanismPosesForVerify(
  scene: CompiledScene,
  angleDeg: number,
): readonly MechanismPose3D[] {
  const frame = computeBaseStageFrame(scene, angleDeg);
  const baseHinge = baseStageToHingeFrame(frame);

  const mechById = new Map<string, PopUpMechanism>();
  for (const m of scene.mechanisms) {
    mechById.set(m.id, m);
  }
  const parentCache = new Map<string, SolvedParentAnchor>();
  const stageCache = new Map<string, SolvedStageInternal>();
  const posesByIndex: (MechanismPose3D | undefined)[] = new Array(scene.mechanisms.length);

  for (let i = 0; i < scene.mechanisms.length; i++) {
    const mech = scene.mechanisms[i]!;
    if (mech.parentMount || mech.kind === 'cross-bridge') continue;
    if (mech.kind === 'v-fold') {
      const solved = solveVFoldInternal(mech, baseHinge, undefined, true, frame);
      parentCache.set(mech.id, { kind: 'v-fold', mech, data: solved });
      posesByIndex[i] = solved.pose;
    } else if (mech.kind === 'parallel-stage') {
      const solved = solveParallelStageInternal(mech, baseHinge, undefined, true, frame);
      parentCache.set(mech.id, { kind: 'parallel-stage', mech, data: solved });
      stageCache.set(mech.id, solved);
      posesByIndex[i] = solved.pose;
    }
  }

  for (let i = 0; i < scene.mechanisms.length; i++) {
    const mech = scene.mechanisms[i]!;
    if (!mech.parentMount || mech.kind === 'cross-bridge') continue;
    const { frame: childFrame, mountError } = resolveHingeFrameForMechanism(
      mech,
      scene,
      frame,
      baseHinge,
      parentCache,
      mechById,
    );
    if (mech.kind === 'v-fold') {
      posesByIndex[i] = solveVFoldInternal(mech, childFrame, mountError, true, frame).pose;
    } else if (mech.kind === 'parallel-stage') {
      const solved = solveParallelStageInternal(mech, childFrame, mountError, true, frame);
      stageCache.set(mech.id, solved);
      posesByIndex[i] = solved.pose;
    }
  }

  for (let i = 0; i < scene.mechanisms.length; i++) {
    const mech = scene.mechanisms[i]!;
    if (mech.kind !== 'cross-bridge') continue;
    posesByIndex[i] = solveCrossBridgeInternal(
      mech,
      scene,
      frame,
      baseHinge,
      stageCache,
      true,
      mechById,
    );
  }

  return posesByIndex.map((p) => p!);
}

interface FlatLayerCacheEntry {
  readonly sig: string;
  readonly layers: ReadonlyMap<string, number>;
}

const FLAT_LAYER_CACHE = new WeakMap<CompiledScene, FlatLayerCacheEntry>();

function buildFlatLayerSceneSignature(scene: CompiledScene): string {
  const parts: string[] = [String(scene.mechanisms.length)];
  for (const m of scene.mechanisms) {
    if (m.kind === 'parallel-stage') {
      parts.push(
        `s:${m.id}:${m.parentMount?.parentId ?? ''}:${m.xCenterMm}:${m.widthMm}:${m.frontOffsetMm}:${m.backOffsetMm}:${m.riserLengthMm}:${m.deckLengthMm}`,
      );
    } else if (m.kind === 'v-fold') {
      parts.push(
        `v:${m.id}:${m.parentMount?.parentId ?? ''}:${m.apexXMm}:${m.direction}:${m.frontAngleDeg}:${m.backAngleDeg}:${m.frontWingAngleDeg}:${m.backWingAngleDeg}:${m.ridgeLengthMm}`,
      );
    } else {
      parts.push(
        `b:${m.id}:${m.parentStageId ?? ''}:${m.rightStageId ?? ''}:${m.xLeftMm}:${m.xRightMm}:${m.offsetMm}:${m.targetPage}:${m.heightMm}`,
      );
    }
  }
  return parts.join('|');
}

function getPanelPriorityGroup(panel: SolvedPanel3D): number {
  const md = panel.mountDepth === 1 ? 1 : 0;
  let roleRank = 2;
  if (panel.role === 'stage-deck') roleRank = 0;
  else if (panel.role === 'stage-riser') roleRank = 1;
  else if (panel.role === 'v-front-wing' || panel.role === 'v-back-wing') roleRank = 2;
  else if (panel.role === 'cross-bridge') roleRank = 3;
  return md * 4 + roleRank;
}

function computeFlatLayStackLayers(scene: CompiledScene): ReadonlyMap<string, number> {
  if (scene.mechanisms.length === 0) {
    return new Map<string, number>();
  }

  const sig = buildFlatLayerSceneSignature(scene);
  const cached = FLAT_LAYER_CACHE.get(scene);
  if (cached && cached.sig === sig) {
    return cached.layers;
  }

  const poses180 = solveMechanismPosesForVerify(scene, 180);

  interface StackItem {
    readonly id: string;
    readonly mechanismId: string;
    readonly kind: MechanismPose3D['kind'];
    readonly group: number;
    readonly mechIdx: number;
    readonly panelIdx: number;
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly isFlat: boolean;
    layer: number;
  }

  const items: StackItem[] = [];
  for (let mIdx = 0; mIdx < poses180.length; mIdx++) {
    const pose = poses180[mIdx]!;
    for (let pIdx = 0; pIdx < pose.panels.length; pIdx++) {
      const panel = pose.panels[pIdx]!;
      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      let maxY = -Infinity;
      for (const v of panel.vertices) {
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.z < minZ) minZ = v.z;
        if (v.z > maxZ) maxZ = v.z;
        if (v.y > maxY) maxY = v.y;
      }
      if (!Number.isFinite(minX)) {
        minX = maxX = minZ = maxZ = maxY = 0;
      }
      items.push({
        id: panel.id,
        mechanismId: panel.mechanismId,
        kind: pose.kind,
        group: getPanelPriorityGroup(panel),
        mechIdx: mIdx,
        panelIdx: pIdx,
        minX,
        maxX,
        minZ,
        maxZ,
        isFlat: maxY <= 0.5,
        layer: 1,
      });
    }
  }

  items.sort((a, b) => {
    if (a.group !== b.group) return a.group - b.group;
    if (a.mechIdx !== b.mechIdx) return a.mechIdx - b.mechIdx;
    return a.panelIdx - b.panelIdx;
  });

  const OVERLAP_EPS_MM = 0.1;
  const footprintsOverlapXZ = (a: StackItem, b: StackItem): boolean =>
    Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX) > OVERLAP_EPS_MM &&
    Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ) > OVERLAP_EPS_MM;

  const placed: StackItem[] = [];
  for (let i = 0; i < items.length; i++) {
    const curr = items[i]!;

    if (curr.kind === 'v-fold' && !curr.isFlat && curr.panelIdx === 0) {
      const sibling = items.find(
        (other, idx) => idx > i && other.mechanismId === curr.mechanismId && !other.isFlat,
      );
      if (sibling) {
        let minLayer = 1;
        const used = new Set<number>();
        for (const prev of placed) {
          if (footprintsOverlapXZ(curr, prev) || footprintsOverlapXZ(sibling, prev)) {
            if (prev.group < curr.group && prev.layer + 1 > minLayer) {
              minLayer = prev.layer + 1;
            }
            used.add(prev.layer);
          }
        }
        let chosen = minLayer;
        while (used.has(chosen)) chosen++;
        curr.layer = chosen;
        sibling.layer = chosen;
        placed.push(curr);
        continue;
      }
    }

    if (curr.kind === 'v-fold' && !curr.isFlat && curr.panelIdx === 1) {
      const sibling = placed.find(
        (prev) => prev.mechanismId === curr.mechanismId && prev.panelIdx === 0 && !prev.isFlat,
      );
      if (sibling) {
        curr.layer = sibling.layer;
        placed.push(curr);
        continue;
      }
    }

    let minLayer = 1;
    const used = new Set<number>();
    for (const prev of placed) {
      if (!footprintsOverlapXZ(curr, prev)) continue;
      if (prev.group < curr.group && prev.layer + 1 > minLayer) {
        minLayer = prev.layer + 1;
      }
      used.add(prev.layer);
    }

    let chosen = minLayer;
    while (used.has(chosen)) chosen++;
    curr.layer = chosen;
    placed.push(curr);
  }

  const layers = new Map<string, number>();
  for (const item of items) {
    layers.set(item.id, item.layer);
  }
  FLAT_LAYER_CACHE.set(scene, { sig, layers });
  return layers;
}

/**
 * Solves a one-piece closed-base A-frame standee in 3D, smoothly gliding from its stage
 * floor placement (`trayProgress = 0`) to the front birch craft tray (`trayProgress = 1`)
 * as the stage folds below `45°`.
 */
function solveStandee3D(
  standee: ResolvedStandee,
  standeeIndex: number,
  totalStandees: number,
  stageWidthMm: number,
  stageHalfDepthMm: number,
  thicknessMm: number,
  trayProgress: number,
  customAssets?: Readonly<Record<string, CustomAssetSpec>>,
): SolvedStandee3D {
  const w = Math.max(8, standee.widthMm);
  const h = Math.max(10, standee.heightMm);
  const flap = Math.max(8, standee.floorFlapMm);
  const halfF = flap * 0.5;
  const hEff = Math.sqrt(Math.max(1, h * h - halfF * halfF));

  // Tray parking target in front of the stage front edge
  const traySpacing = Math.min(44, (stageWidthMm - 24) / Math.max(1, totalStandees));
  const traySlotX = (standeeIndex - (totalStandees - 1) * 0.5) * traySpacing;
  const trayZ = stageHalfDepthMm + 16 + halfF;

  const baseY = thicknessMm * 0.5 * (1 - trayProgress);
  const hopY = Math.sin(trayProgress * Math.PI) * 3.5;
  const cx = standee.stagePosMm.x + (traySlotX - standee.stagePosMm.x) * trayProgress;
  const cz = standee.stagePosMm.z + (trayZ - standee.stagePosMm.z) * trayProgress;
  const cy = baseY + hopY;

  // Smoothly align yaw toward 0° when parked in the tray
  const effYawRad = degToRad(standee.yawDeg * (1 - trayProgress));
  const cosY = Math.cos(effYawRad);
  const sinY = Math.sin(effYawRad);

  const rotateYaw = (v: Vec3): Vec3 => ({
    x: v.x * cosY + v.z * sinY,
    y: v.y,
    z: -v.x * sinY + v.z * cosY,
  });

  const toWorld = (local: Vec3): Vec3 => {
    const r = rotateYaw(local);
    return { x: cx + r.x, y: cy + r.y, z: cz + r.z };
  };

  // Orthonormal leaning front & back face frames (origin at x_local = -w/2, y_local = 0)
  const frontOrigin = toWorld(vec3(-w * 0.5, 0, halfF));
  const frontE1 = rotateYaw(vec3(1, 0, 0));
  const frontE2 = rotateYaw(vec3(0, hEff / h, -halfF / h));
  const frontNormal = vec3NormalizeSafe(vec3Cross(frontE1, frontE2), rotateYaw(vec3(0, 0, 1)));

  const backOrigin = toWorld(vec3(-w * 0.5, 0, -halfF));
  const backE1 = rotateYaw(vec3(1, 0, 0));
  const backE2 = rotateYaw(vec3(0, hEff / h, halfF / h));
  const backNormal = vec3NormalizeSafe(vec3Cross(backE2, backE1), rotateYaw(vec3(0, 0, -1)));

  const silhouette =
    standee.silhouetteOutline.length >= 3
      ? standee.silhouetteOutline
      : [
          { x: 0, y: 0 },
          { x: w, y: 0 },
          { x: w, y: h },
          { x: 0, y: h },
        ];

  const frontVerts = deduplicateVertices3D(
    silhouette.map((pt) =>
      vec3Add(frontOrigin, vec3Add(vec3Scale(frontE1, pt.x), vec3Scale(frontE2, pt.y))),
    ),
  );
  // Reverse winding on back panel so outward normal faces backNormal
  const backVerts = deduplicateVertices3D(
    [...silhouette]
      .reverse()
      .map((pt) => vec3Add(backOrigin, vec3Add(vec3Scale(backE1, pt.x), vec3Scale(backE2, pt.y)))),
  );

  // Closed A-frame base panel resting on floor
  const baseVerts: Vec3[] = [
    toWorld(vec3(-w * 0.5, 0, -halfF)),
    toWorld(vec3(-w * 0.5, 0, halfF)),
    toWorld(vec3(w * 0.5, 0, halfF)),
    toWorld(vec3(w * 0.5, 0, -halfF)),
  ];

  const frontDecals = solvePanelDecals(
    standee.frontDecals,
    'standee-front',
    frontOrigin,
    frontE1,
    frontE2,
    frontNormal,
  );
  const backDecals = solvePanelDecals(
    standee.backDecals,
    'standee-back',
    backOrigin,
    backE1,
    backE2,
    backNormal,
  );

  let frontCustomArtwork: SolvedCustomArtwork3D | undefined;
  let backCustomArtwork: SolvedCustomArtwork3D | undefined;
  if (standee.customAssetId) {
    const asset = customAssets?.[standee.customAssetId];
    if (asset) {
      const fLift = vec3Scale(frontNormal, DECAL_NORMAL_OFFSET_MM);
      const frontQuad: readonly [Vec3, Vec3, Vec3, Vec3] = [
        vec3Add(frontOrigin, fLift),
        vec3Add(vec3Add(frontOrigin, vec3Scale(frontE1, w)), fLift),
        vec3Add(vec3Add(frontOrigin, vec3Add(vec3Scale(frontE1, w), vec3Scale(frontE2, h))), fLift),
        vec3Add(vec3Add(frontOrigin, vec3Scale(frontE2, h)), fLift),
      ];
      frontCustomArtwork = buildSolvedCustomArtwork3D(asset, frontQuad, false);

      // Outward-facing CCW quad from viewer facing backNormal; mirrorX: true aligns asset x=0 with backOrigin (BR)
      const bLift = vec3Scale(backNormal, DECAL_NORMAL_OFFSET_MM);
      const backQuad: readonly [Vec3, Vec3, Vec3, Vec3] = [
        vec3Add(vec3Add(backOrigin, vec3Scale(backE1, w)), bLift),
        vec3Add(backOrigin, bLift),
        vec3Add(vec3Add(backOrigin, vec3Scale(backE2, h)), bLift),
        vec3Add(vec3Add(backOrigin, vec3Add(vec3Scale(backE1, w), vec3Scale(backE2, h))), bLift),
      ];
      backCustomArtwork = buildSolvedCustomArtwork3D(asset, backQuad, true);
    }
  }

  const standeeBgColor = standee.backgroundColor?.trim() || DEFAULT_STANDEE_BACKGROUND_COLOR;

  const frontPanel: SolvedPanel3D = {
    id: `${standee.id}-front`,
    mechanismId: standee.id,
    role: 'standee-front',
    vertices: frontVerts,
    normal: frontNormal,
    color: standeeBgColor,
    thicknessMm,
    ...(frontDecals.length > 0 ? { decals: frontDecals } : {}),
    ...(frontCustomArtwork !== undefined ? { customArtwork: frontCustomArtwork } : {}),
  };

  const backPanel: SolvedPanel3D = {
    id: `${standee.id}-back`,
    mechanismId: standee.id,
    role: 'standee-back',
    vertices: backVerts,
    normal: backNormal,
    color: standeeBgColor,
    thicknessMm,
    ...(backDecals.length > 0 ? { decals: backDecals } : {}),
    ...(backCustomArtwork !== undefined ? { customArtwork: backCustomArtwork } : {}),
  };

  const basePanel: SolvedPanel3D = {
    id: `${standee.id}-base`,
    mechanismId: standee.id,
    role: 'standee-base',
    vertices: baseVerts,
    normal: vec3(0, 1, 0),
    color: standeeBgColor,
    thicknessMm: thicknessMm * 2,
  };

  return {
    standeeId: standee.id,
    frontPanel,
    backPanel,
    basePanel,
    footCenterWorldMm: vec3(cx, cy, cz),
    trayProgress,
  };
}

function solveSceneCaption3D(
  caption: ResolvedCaption | undefined,
  stageWidthMm: number,
  frame: BaseStageFrame,
): SolvedCaption3D | undefined {
  if (!caption) return undefined;
  const halfW = stageWidthMm * 0.5;
  const r = caption.rectLocalMm;
  const x0 = -halfW + r.minX;
  const x1 = -halfW + r.maxX;

  if (caption.placement === 'backdrop-header') {
    const normal = frame.nB;
    const lift = vec3Scale(normal, DECAL_NORMAL_OFFSET_MM);
    const pBottom = vec3Add(vec3Add(frame.oB, vec3Scale(frame.uB, r.minY)), lift);
    const pTop = vec3Add(vec3Add(frame.oB, vec3Scale(frame.uB, r.maxY)), lift);
    const quad: readonly [Vec3, Vec3, Vec3, Vec3] = [
      vec3Add(pBottom, vec3(x0, 0, 0)),
      vec3Add(pBottom, vec3(x1, 0, 0)),
      vec3Add(pTop, vec3(x1, 0, 0)),
      vec3Add(pTop, vec3(x0, 0, 0)),
    ];
    return {
      title: caption.title,
      ...(caption.titleDe ? { titleDe: caption.titleDe } : {}),
      ...(caption.author ? { author: caption.author } : {}),
      ...(caption.authorDe ? { authorDe: caption.authorDe } : {}),
      placement: 'backdrop-header',
      style: caption.style,
      color: caption.color,
      ...(caption.xMm !== undefined ? { xMm: caption.xMm } : {}),
      ...(caption.yMm !== undefined ? { yMm: caption.yMm } : {}),
      ...(caption.widthMm !== undefined ? { widthMm: caption.widthMm } : {}),
      ...(caption.heightMm !== undefined ? { heightMm: caption.heightMm } : {}),
      ...(caption.fontSizePt !== undefined ? { fontSizePt: caption.fontSizePt } : {}),
      quad,
      normal,
    };
  }

  // 'front-apron': bottom of text sits toward viewer (+Z = r.maxY), top toward spine (r.minY)
  const normal = frame.nF;
  const lift = vec3Scale(normal, DECAL_NORMAL_OFFSET_MM);
  const pBottom = vec3Add(vec3Add(frame.oF, vec3Scale(frame.uF, r.maxY)), lift);
  const pTop = vec3Add(vec3Add(frame.oF, vec3Scale(frame.uF, r.minY)), lift);
  const quad: readonly [Vec3, Vec3, Vec3, Vec3] = [
    vec3Add(pBottom, vec3(x0, 0, 0)),
    vec3Add(pBottom, vec3(x1, 0, 0)),
    vec3Add(pTop, vec3(x1, 0, 0)),
    vec3Add(pTop, vec3(x0, 0, 0)),
  ];
  return {
    title: caption.title,
    ...(caption.titleDe ? { titleDe: caption.titleDe } : {}),
    ...(caption.author ? { author: caption.author } : {}),
    ...(caption.authorDe ? { authorDe: caption.authorDe } : {}),
    placement: 'front-apron',
    style: caption.style,
    color: caption.color,
    ...(caption.xMm !== undefined ? { xMm: caption.xMm } : {}),
    ...(caption.yMm !== undefined ? { yMm: caption.yMm } : {}),
    ...(caption.widthMm !== undefined ? { widthMm: caption.widthMm } : {}),
    ...(caption.heightMm !== undefined ? { heightMm: caption.heightMm } : {}),
    ...(caption.fontSizePt !== undefined ? { fontSizePt: caption.fontSizePt } : {}),
    quad,
    normal,
  };
}

/**
 * Projects 2D glue-tab trapezoids onto 3D host panels for Craft Pro overlay inspection.
 */
function buildGlueTabs3D(
  scene: CompiledScene,
  frame: BaseStageFrame,
  parentCache: ReadonlyMap<string, SolvedParentAnchor>,
  stageCache: ReadonlyMap<string, SolvedStageInternal>,
): SolvedGlueTab3D[] {
  const tabs: SolvedGlueTab3D[] = [];
  const requestedDepth = Math.max(
    SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM,
    scene.paperStock.minTabWidthMm,
  );
  const spineClearance = SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM;
  const liftMm = DECAL_NORMAL_OFFSET_MM * 1.5;
  let tabNumber = 1;

  const projectToSurface = (
    poly2D: readonly Vec2[],
    label2D: Vec2,
    origin: Vec3,
    e1: Vec3,
    e2: Vec3,
    normal: Vec3,
    mechanismId: string,
    hostPanelId: string,
  ): void => {
    const liftedOrigin = vec3Add(origin, vec3Scale(normal, liftMm));
    const verts3D = poly2D.map((p) =>
      vec3Add(liftedOrigin, vec3Add(vec3Scale(e1, p.x), vec3Scale(e2, p.y))),
    );
    const labelWorld = vec3Add(
      liftedOrigin,
      vec3Add(vec3Scale(e1, label2D.x), vec3Scale(e2, label2D.y)),
    );
    tabs.push({
      tabNumber: tabNumber++,
      mechanismId,
      hostPanelId,
      vertices: verts3D,
      normal,
      labelPosWorldMm: labelWorld,
    });
  };

  for (const mech of scene.mechanisms) {
    if (mech.kind === 'parallel-stage') {
      const params = computeParallelStageTabParams(mech.widthMm, requestedDepth);
      const fallbackPlacement: StageTabPlacement = mech.tabPlacement === 'inward' ? 'inward' : 'outward';
      const frontPlacement: StageTabPlacement = mech.frontTabPlacement ?? fallbackPlacement;
      const backPlacement: StageTabPlacement = mech.backTabPlacement ?? fallbackPlacement;
      const frontTabNormal: Vec2 = frontPlacement === 'inward' ? { x: 0, y: -1 } : { x: 0, y: 1 };
      const backTabNormal: Vec2 = backPlacement === 'inward' ? { x: 0, y: -1 } : { x: 0, y: 1 };
      const leftX = mech.xCenterMm - mech.widthMm * 0.5;

      if (!mech.parentMount) {
        const fTrap = buildTrapezoidTab2D(
          { x: leftX, y: mech.frontOffsetMm },
          { x: 1, y: 0 },
          frontTabNormal,
          mech.widthMm,
          params,
        );
        const bTrap = buildTrapezoidTab2D(
          { x: leftX, y: mech.backOffsetMm },
          { x: 1, y: 0 },
          backTabNormal,
          mech.widthMm,
          params,
        );
        projectToSurface(
          fTrap.polygon,
          fTrap.labelPos,
          frame.oF,
          vec3(1, 0, 0),
          frame.uF,
          frame.nF,
          mech.id,
          'base-front',
        );
        projectToSurface(
          bTrap.polygon,
          bTrap.labelPos,
          frame.oB,
          vec3(1, 0, 0),
          frame.uB,
          frame.nB,
          mech.id,
          'base-back',
        );
        if (mech.riserTopper) {
          const solvedSelf = stageCache.get(mech.id);
          if (solvedSelf) {
            const topTabDepth = Math.min(requestedDepth, Math.max(6.0, mech.riserLengthMm - 3.0));
            const topParams = computeRiserTopperTabParams(mech.riserTopper.widthMm, topTabDepth);
            const topLocalX = mech.riserTopper.xCenterMm - mech.riserTopper.widthMm * 0.5 - leftX;
            const topTrap = buildTrapezoidTab2D(
              { x: topLocalX, y: mech.riserLengthMm },
              { x: 1, y: 0 },
              { x: 0, y: -1 },
              mech.riserTopper.widthMm,
              topParams,
            );
            projectToSurface(
              topTrap.polygon,
              topTrap.labelPos,
              solvedSelf.fL,
              vec3(1, 0, 0),
              solvedSelf.riserEY,
              vec3Negate(solvedSelf.riserNormal),
              mech.riserTopper.id,
              `${mech.id}-riser`,
            );
          }
        }
      } else {
        const parent = stageCache.get(mech.parentMount.parentId);
        const parentAnchor = parentCache.get(mech.parentMount.parentId);
        if (parent && parentAnchor?.kind === 'parallel-stage') {
          const pLeftX = parentAnchor.mech.xCenterMm - parentAnchor.mech.widthMm * 0.5;
          const localX = leftX - pLeftX;
          if (mech.parentMount.surface === 'stage-back-hinge') {
            const fTrap = buildTrapezoidTab2D(
              { x: localX, y: mech.frontOffsetMm },
              { x: 1, y: 0 },
              frontTabNormal,
              mech.widthMm,
              params,
            );
            const bTrap = buildTrapezoidTab2D(
              { x: leftX, y: parentAnchor.mech.backOffsetMm + mech.backOffsetMm },
              { x: 1, y: 0 },
              backTabNormal,
              mech.widthMm,
              params,
            );
            projectToSurface(
              fTrap.polygon,
              fTrap.labelPos,
              parent.bL,
              vec3(1, 0, 0),
              parent.deckEY,
              parent.deckNormal,
              mech.id,
              `${parentAnchor.mech.id}-deck`,
            );
            projectToSurface(
              bTrap.polygon,
              bTrap.labelPos,
              frame.oB,
              vec3(1, 0, 0),
              frame.uB,
              frame.nB,
              mech.id,
              'base-back',
            );
          } else {
            const fTrap = buildTrapezoidTab2D(
              { x: leftX, y: parentAnchor.mech.frontOffsetMm + mech.frontOffsetMm },
              { x: 1, y: 0 },
              frontTabNormal,
              mech.widthMm,
              params,
            );
            const bTrap = buildTrapezoidTab2D(
              { x: localX, y: mech.backOffsetMm },
              { x: 1, y: 0 },
              backTabNormal,
              mech.widthMm,
              params,
            );
            projectToSurface(
              fTrap.polygon,
              fTrap.labelPos,
              frame.oF,
              vec3(1, 0, 0),
              frame.uF,
              frame.nF,
              mech.id,
              'base-front',
            );
            projectToSurface(
              bTrap.polygon,
              bTrap.labelPos,
              parent.fL,
              vec3(1, 0, 0),
              parent.riserEY,
              parent.riserNormal,
              mech.id,
              `${parentAnchor.mech.id}-riser`,
            );
          }
        }
      }
    } else if (mech.kind === 'v-fold') {
      const s: 1 | -1 = mech.direction === -1 ? -1 : 1;
      const dirSign: 1 | -1 = mech.foldDirection === 'outward' ? -1 : 1;
      const aFRad = mech.frontAngleDeg * DEG_TO_RAD;
      const aBRad = mech.backAngleDeg * DEG_TO_RAD;
      const fParams = computeSpineGuardedVFoldTabParams(
        mech.frontWingLengthMm,
        mech.frontWingAngleDeg,
        mech.frontAngleDeg,
        mech.foldDirection,
        requestedDepth,
        spineClearance,
      );
      const bParams = computeSpineGuardedVFoldTabParams(
        mech.backWingLengthMm,
        mech.backWingAngleDeg,
        mech.backAngleDeg,
        mech.foldDirection,
        requestedDepth,
        spineClearance,
      );
      const tF: Vec2 = { x: s * Math.cos(aFRad), y: Math.sin(aFRad) };
      const nF: Vec2 = { x: dirSign * s * Math.sin(aFRad), y: -dirSign * Math.cos(aFRad) };
      const tB: Vec2 = { x: s * Math.cos(aBRad), y: Math.sin(aBRad) };
      const nB: Vec2 = { x: dirSign * s * Math.sin(aBRad), y: -dirSign * Math.cos(aBRad) };

      const makeVTrap = (origin: Vec2, tangent: Vec2, normal: Vec2, len: number, baseDeg: number, params: ReturnType<typeof computeSpineGuardedVFoldTabParams>) => {
        const sinA = Math.sin(baseDeg * DEG_TO_RAD);
        const cosA = Math.cos(baseDeg * DEG_TO_RAD);
        const nV = -dirSign * cosA;
        const setback =
          nV < -1e-6
            ? Math.max(0, Math.min(spineClearance / Math.max(sinA, 0.2), params.startBevelMm * 0.9, len * 0.28))
            : 0;
        const shifted = setback > 1e-6 ? vec2Add(origin, vec2Scale(tangent, setback)) : origin;
        return buildTrapezoidTab2D(shifted, tangent, normal, len - setback, {
          depthMm: params.depthMm,
          startBevelMm: Math.max(0, params.startBevelMm - setback),
          endBevelMm: params.endBevelMm,
        });
      };

      if (!mech.parentMount) {
        const fTrap = makeVTrap({ x: mech.apexXMm, y: 0 }, tF, nF, mech.frontWingLengthMm, mech.frontAngleDeg, fParams);
        const bTrap = makeVTrap({ x: mech.apexXMm, y: 0 }, tB, nB, mech.backWingLengthMm, mech.backAngleDeg, bParams);
        projectToSurface(
          fTrap.polygon,
          fTrap.labelPos,
          frame.oF,
          vec3(1, 0, 0),
          frame.uF,
          frame.nF,
          mech.id,
          'base-front',
        );
        projectToSurface(
          bTrap.polygon,
          bTrap.labelPos,
          frame.oB,
          vec3(1, 0, 0),
          frame.uB,
          frame.nB,
          mech.id,
          'base-back',
        );
      } else {
        const parentAnchor = parentCache.get(mech.parentMount.parentId);
        if (parentAnchor?.kind === 'parallel-stage') {
          const pLeftX = parentAnchor.mech.xCenterMm - parentAnchor.mech.widthMm * 0.5;
          if (mech.parentMount.surface === 'stage-back-hinge') {
            const fTrap = makeVTrap(
              { x: mech.apexXMm - pLeftX, y: 0 },
              tF,
              nF,
              mech.frontWingLengthMm,
              mech.frontAngleDeg,
              fParams,
            );
            const bTrap = makeVTrap(
              { x: mech.apexXMm, y: parentAnchor.mech.backOffsetMm },
              tB,
              nB,
              mech.backWingLengthMm,
              mech.backAngleDeg,
              bParams,
            );
            projectToSurface(
              fTrap.polygon,
              fTrap.labelPos,
              parentAnchor.data.bL,
              vec3(1, 0, 0),
              parentAnchor.data.deckEY,
              parentAnchor.data.deckNormal,
              mech.id,
              `${parentAnchor.mech.id}-deck`,
            );
            projectToSurface(
              bTrap.polygon,
              bTrap.labelPos,
              frame.oB,
              vec3(1, 0, 0),
              frame.uB,
              frame.nB,
              mech.id,
              'base-back',
            );
          } else {
            const fTrap = makeVTrap(
              { x: mech.apexXMm, y: parentAnchor.mech.frontOffsetMm },
              tF,
              nF,
              mech.frontWingLengthMm,
              mech.frontAngleDeg,
              fParams,
            );
            const bTrap = makeVTrap(
              { x: mech.apexXMm - pLeftX, y: 0 },
              tB,
              nB,
              mech.backWingLengthMm,
              mech.backAngleDeg,
              bParams,
            );
            projectToSurface(
              fTrap.polygon,
              fTrap.labelPos,
              frame.oF,
              vec3(1, 0, 0),
              frame.uF,
              frame.nF,
              mech.id,
              'base-front',
            );
            projectToSurface(
              bTrap.polygon,
              bTrap.labelPos,
              parentAnchor.data.fL,
              vec3(1, 0, 0),
              parentAnchor.data.riserEY,
              parentAnchor.data.riserNormal,
              mech.id,
              `${parentAnchor.mech.id}-riser`,
            );
          }
        }
      }
    } else if (mech.kind === 'cross-bridge') {
      const span = mech.xRightMm - mech.xLeftMm;
      if (span <= 0) continue;
      if (mech.parentStageId && mech.rightStageId) {
        const leftSolved = stageCache.get(mech.parentStageId);
        const rightSolved = stageCache.get(mech.rightStageId);
        const leftAnchor = parentCache.get(mech.parentStageId);
        const rightAnchor = parentCache.get(mech.rightStageId);
        if (
          leftSolved &&
          rightSolved &&
          leftAnchor?.kind === 'parallel-stage' &&
          rightAnchor?.kind === 'parallel-stage'
        ) {
          const isBack = mech.targetPage === 'back';
          const { leftHeightMm, rightHeightMm } = getCrossBridgeSideEdgeHeights(mech);
          const lParams = computeParallelStageTabParams(leftHeightMm, requestedDepth);
          const rParams = computeParallelStageTabParams(rightHeightMm, requestedDepth);
          const lMinX = leftAnchor.mech.xCenterMm - leftAnchor.mech.widthMm * 0.5;
          const rMinX = rightAnchor.mech.xCenterMm - rightAnchor.mech.widthMm * 0.5;
          const lInward = mech.xLeftMm >= leftAnchor.mech.xCenterMm ? -1 : 1;
          const rInward = mech.xRightMm >= rightAnchor.mech.xCenterMm ? -1 : 1;
          const lTrap = buildTrapezoidTab2D(
            { x: mech.xLeftMm - lMinX, y: 0 },
            { x: 0, y: 1 },
            { x: lInward, y: 0 },
            leftHeightMm,
            lParams,
          );
          const rTrap = buildTrapezoidTab2D(
            { x: mech.xRightMm - rMinX, y: 0 },
            { x: 0, y: 1 },
            { x: rInward, y: 0 },
            rightHeightMm,
            rParams,
          );
          projectToSurface(
            lTrap.polygon,
            lTrap.labelPos,
            isBack ? leftSolved.bL : leftSolved.fL,
            vec3(1, 0, 0),
            isBack ? leftSolved.deckEY : leftSolved.riserEY,
            isBack ? leftSolved.deckNormal : leftSolved.riserNormal,
            mech.id,
            `${leftAnchor.mech.id}-${isBack ? 'deck' : 'riser'}`,
          );
          projectToSurface(
            rTrap.polygon,
            rTrap.labelPos,
            isBack ? rightSolved.bL : rightSolved.fL,
            vec3(1, 0, 0),
            isBack ? rightSolved.deckEY : rightSolved.riserEY,
            isBack ? rightSolved.deckNormal : rightSolved.riserNormal,
            mech.id,
            `${rightAnchor.mech.id}-${isBack ? 'deck' : 'riser'}`,
          );
          continue;
        }
      }
      const params = computeParallelStageTabParams(span, requestedDepth);
      const trap = buildTrapezoidTab2D(
        { x: mech.xLeftMm, y: mech.offsetMm },
        { x: 1, y: 0 },
        { x: 0, y: -1 },
        span,
        params,
      );
      const isBack = mech.targetPage === 'back';
      projectToSurface(
        trap.polygon,
        trap.labelPos,
        isBack ? frame.oB : frame.oF,
        vec3(1, 0, 0),
        isBack ? frame.uB : frame.uF,
        isBack ? frame.nB : frame.nF,
        mech.id,
        isBack ? 'base-back' : 'base-front',
      );
    }
  }

  return tabs;
}

/**
 * Solves the complete 3D pop-up stage pose (base pages + all mechanisms + A-frame standees +
 * bilingual SceneCaption + Craft Pro 3D glue tabs) at opening angle `angleDeg in [0°, 180°]`.
 */
export function solveStagePose(scene: CompiledScene, angleDeg: number): StagePose3D {
  const frame = computeBaseStageFrame(scene, angleDeg);
  const baseHinge = baseStageToHingeFrame(frame);
  const stageCfg = scene.document.stage;
  const stageW = Number.isFinite(stageCfg.widthMm) && stageCfg.widthMm > 0 ? stageCfg.widthMm : 180;
  const stageH =
    Number.isFinite(stageCfg.heightMm) && stageCfg.heightMm > 0 ? stageCfg.heightMm : 126;
  const halfW = stageW * 0.5;
  const halfH = stageH * 0.5;

  const baseFrontDecals = solvePanelDecals(
    scene.stageDecals,
    'base-front',
    vec3(-halfW, 0, 0),
    vec3(1, 0, 0),
    frame.uF,
    frame.nF,
  );
  const baseBackDecals = solvePanelDecals(
    scene.stageDecals,
    'base-back',
    vec3(-halfW, frame.backOffsetY, 0),
    vec3(1, 0, 0),
    frame.uB,
    frame.nB,
  );

  const baseFront: SolvedPanel3D = {
    id: 'base-front',
    mechanismId: 'stage-base',
    role: 'base-front',
    vertices: [
      vec3(-halfW, 0, 0),
      vec3(-halfW, 0, halfH),
      vec3(halfW, 0, halfH),
      vec3(halfW, 0, 0),
    ],
    normal: frame.nF,
    color: stageCfg.floorColor,
    backColor: stageCfg.outerCoverColor,
    thicknessMm: frame.thicknessMm,
    stackLayer: 0,
    ...(baseFrontDecals.length > 0 ? { decals: baseFrontDecals } : {}),
  };

  const backOuterY = frame.backOffsetY + halfH * frame.uB.y;
  const backOuterZ = halfH * frame.uB.z;
  const baseBack: SolvedPanel3D = {
    id: 'base-back',
    mechanismId: 'stage-base',
    role: 'base-back',
    vertices: [
      vec3(-halfW, frame.backOffsetY, 0),
      vec3(halfW, frame.backOffsetY, 0),
      vec3(halfW, backOuterY, backOuterZ),
      vec3(-halfW, backOuterY, backOuterZ),
    ],
    normal: frame.nB,
    color: stageCfg.backdropColor,
    backColor: stageCfg.outerCoverColor,
    thicknessMm: frame.thicknessMm,
    stackLayer: 0,
    ...(baseBackDecals.length > 0 ? { decals: baseBackDecals } : {}),
  };

  const spineLift = frame.backOffsetY * (1 - 0.5 * Math.cos(frame.angleRad));
  const spineCrease: SolvedCrease3D = {
    id: 'stage-spine',
    mechanismId: 'stage-base',
    kind: 'hinge',
    start: vec3(-halfW, spineLift, 0),
    end: vec3(halfW, spineLift, 0),
    normal: clampCreaseNormalInward(vec3Add(frame.nF, frame.nB), frame),
  };

  const mechById = new Map<string, PopUpMechanism>();
  for (const m of scene.mechanisms) {
    mechById.set(m.id, m);
  }

  const parentCache = new Map<string, SolvedParentAnchor>();
  const stageCache = new Map<string, SolvedStageInternal>();
  const posesByIndex: (MechanismPose3D | undefined)[] = new Array(scene.mechanisms.length);

  // Pass 1: base mechanisms
  for (let i = 0; i < scene.mechanisms.length; i++) {
    const mech = scene.mechanisms[i]!;
    if (mech.parentMount || mech.kind === 'cross-bridge') continue;
    if (mech.kind === 'v-fold') {
      const solved = solveVFoldInternal(mech, baseHinge, undefined, false, frame);
      parentCache.set(mech.id, { kind: 'v-fold', mech, data: solved });
      posesByIndex[i] = solved.pose;
    } else if (mech.kind === 'parallel-stage') {
      const solved = solveParallelStageInternal(
        mech,
        baseHinge,
        undefined,
        false,
        frame,
        scene.customAssets,
      );
      parentCache.set(mech.id, { kind: 'parallel-stage', mech, data: solved });
      stageCache.set(mech.id, solved);
      posesByIndex[i] = solved.pose;
    }
  }

  // Pass 2: 1-level mounted children
  for (let i = 0; i < scene.mechanisms.length; i++) {
    const mech = scene.mechanisms[i]!;
    if (!mech.parentMount || mech.kind === 'cross-bridge') continue;
    const { frame: childFrame, mountError } = resolveHingeFrameForMechanism(
      mech,
      scene,
      frame,
      baseHinge,
      parentCache,
      mechById,
    );
    if (mech.kind === 'v-fold') {
      posesByIndex[i] = solveVFoldInternal(mech, childFrame, mountError, false, frame).pose;
    } else if (mech.kind === 'parallel-stage') {
      const solved = solveParallelStageInternal(
        mech,
        childFrame,
        mountError,
        false,
        frame,
        scene.customAssets,
      );
      stageCache.set(mech.id, solved);
      posesByIndex[i] = solved.pose;
    }
  }

  // Pass 3: cross-bridges
  for (let i = 0; i < scene.mechanisms.length; i++) {
    const mech = scene.mechanisms[i]!;
    if (mech.kind !== 'cross-bridge') continue;
    posesByIndex[i] = solveCrossBridgeInternal(
      mech,
      scene,
      frame,
      baseHinge,
      stageCache,
      false,
      mechById,
    );
  }

  const stackLayers = computeFlatLayStackLayers(scene);
  const mechanisms: MechanismPose3D[] = posesByIndex.map((p) => {
    const pose = p!;
    const layeredPanels = pose.panels.map((panel) => ({
      ...panel,
      stackLayer: stackLayers.get(panel.id) ?? 1,
    }));
    return { ...pose, panels: layeredPanels };
  });

  const allPanels: SolvedPanel3D[] = [baseFront, baseBack];
  const allCreases: SolvedCrease3D[] = [spineCrease];
  for (const pose of mechanisms) {
    allPanels.push(...pose.panels);
    allCreases.push(...pose.creases);
  }

  const trayProgress = solveStandeeTrayProgress(frame.angleDeg);
  const standees: SolvedStandee3D[] = scene.standees.map((st, idx) =>
    solveStandee3D(
      st,
      idx,
      scene.standees.length,
      stageW,
      halfH,
      frame.thicknessMm,
      trayProgress,
      scene.customAssets,
    ),
  );

  const caption = solveSceneCaption3D(scene.caption, stageW, frame);
  const glueTabs3D = buildGlueTabs3D(scene, frame, parentCache, stageCache);

  return {
    angleDeg: frame.angleDeg,
    baseFront,
    baseBack,
    mechanisms,
    allPanels,
    allCreases,
    standees,
    ...(caption !== undefined ? { caption } : {}),
    ...(glueTabs3D.length > 0 ? { glueTabs3D } : {}),
  };
}
