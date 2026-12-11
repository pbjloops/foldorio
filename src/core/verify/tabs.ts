/**
 * Exact 2D Hosted Glue-Tab Footprints & Spine-Relief Setback (MIT License).
 * Updated to R3 classroom craft constants: 10.0 mm tab depth, >= 3.0 mm spine & neighbor separation.
 */

import type {
  CompiledScene,
  HostedTabFootprint,
  PopUpMechanism,
  StageTabPlacement,
  Vec2,
} from '../types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import {
  buildTrapezoidTab2D,
  computeParallelStageTabParams,
  computeSpineGuardedVFoldTabParams,
  DEG_TO_RAD,
  vec2Add,
  vec2Scale,
  type SpineGuardedTabParams,
} from '../geometry/index.ts';
import { getCrossBridgeSideEdgeHeights } from '../kinematics/index.ts';

/**
 * Computes the hinge-start setback along a V-fold glue crease so inward-pointing glue tabs
 * stay cleanly at `minSpineSeparationMm` (R3 default `3.0 mm`) from the spine or parent hinge.
 */
export function computeVFoldTabStartSetbackMm(
  frontAngleDeg: number,
  backAngleDeg: number,
  tabDepthMm: number,
  minSpineSeparationMm: number = SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM,
): number {
  if (!Number.isFinite(tabDepthMm) || tabDepthMm <= 0 || minSpineSeparationMm <= 0) {
    return 0;
  }
  const minAlpha = Math.min(
    Number.isFinite(frontAngleDeg) ? frontAngleDeg : 45,
    Number.isFinite(backAngleDeg) ? backAngleDeg : 45,
  );
  const clampedAlpha = Math.max(10, Math.min(170, minAlpha));
  const alphaRad = clampedAlpha * DEG_TO_RAD;
  const sinA = Math.sin(alphaRad);
  const cosA = Math.cos(alphaRad);
  if (cosA <= 1e-6) {
    return 0;
  }
  return minSpineSeparationMm / Math.max(sinA, 0.2);
}

function buildVFoldTrapezoidWithSetback(
  origin: Vec2,
  tangent: Vec2,
  normal: Vec2,
  hingeLengthMm: number,
  baseAngleDeg: number,
  foldDirection: 'inward' | 'outward',
  params: SpineGuardedTabParams,
  spineClearanceMm: number,
): ReturnType<typeof buildTrapezoidTab2D> {
  const dirSign = foldDirection === 'outward' ? -1 : 1;
  const cosA = Math.cos(baseAngleDeg * DEG_TO_RAD);
  const nV = -dirSign * cosA;
  const rawSetback =
    nV < -1e-6
      ? computeVFoldTabStartSetbackMm(baseAngleDeg, baseAngleDeg, params.depthMm, spineClearanceMm)
      : 0;
  const setback =
    rawSetback > 1e-6
      ? Math.max(0, Math.min(rawSetback, params.startBevelMm * 0.9, hingeLengthMm * 0.28))
      : 0;

  if (setback <= 1e-6) {
    return buildTrapezoidTab2D(origin, tangent, normal, hingeLengthMm, params);
  }
  const shiftedOrigin = vec2Add(origin, vec2Scale(tangent, setback));
  return buildTrapezoidTab2D(shiftedOrigin, tangent, normal, hingeLengthMm - setback, {
    depthMm: params.depthMm,
    startBevelMm: Math.max(0, params.startBevelMm - setback),
    endBevelMm: params.endBevelMm,
  });
}

function computeSingleMechanismTabs(
  mech: PopUpMechanism,
  requestedDepth: number,
  spineClearanceMm: number,
  byId: ReadonlyMap<string, PopUpMechanism>,
): HostedTabFootprint[] {
  if (mech.kind === 'cross-bridge') {
    const span = mech.xRightMm - mech.xLeftMm;
    if (!Number.isFinite(span) || span <= 0 || !Number.isFinite(mech.offsetMm)) {
      return [];
    }
    if (mech.parentStageId && mech.rightStageId) {
      const leftStage = byId.get(mech.parentStageId);
      const rightStage = byId.get(mech.rightStageId);
      if (
        leftStage &&
        leftStage.kind === 'parallel-stage' &&
        rightStage &&
        rightStage.kind === 'parallel-stage'
      ) {
        const isBack = mech.targetPage === 'back';
        const panelRole = isBack ? 'stage-deck' : 'stage-riser';
        const { leftHeightMm, rightHeightMm } = getCrossBridgeSideEdgeHeights(mech);
        if (leftHeightMm <= 0 || rightHeightMm <= 0) return [];

        const leftMinX = leftStage.xCenterMm - leftStage.widthMm * 0.5;
        const leftLocalX = mech.xLeftMm - leftMinX;
        const leftInwardX = mech.xLeftMm >= leftStage.xCenterMm ? -1 : 1;
        const leftParams = computeParallelStageTabParams(leftHeightMm, requestedDepth);
        const leftTrap = buildTrapezoidTab2D(
          { x: leftLocalX, y: 0 },
          { x: 0, y: 1 },
          { x: leftInwardX, y: 0 },
          leftHeightMm,
          leftParams,
        );

        const rightMinX = rightStage.xCenterMm - rightStage.widthMm * 0.5;
        const rightLocalX = mech.xRightMm - rightMinX;
        const rightInwardX = mech.xRightMm >= rightStage.xCenterMm ? -1 : 1;
        const rightParams = computeParallelStageTabParams(rightHeightMm, requestedDepth);
        const rightTrap = buildTrapezoidTab2D(
          { x: rightLocalX, y: 0 },
          { x: 0, y: 1 },
          { x: rightInwardX, y: 0 },
          rightHeightMm,
          rightParams,
        );

        return [
          {
            mechanismId: mech.id,
            hostPieceId: `${leftStage.id}:${panelRole}`,
            hostPage: 'panel',
            hingeSegment: { start: leftTrap.p0, end: leftTrap.p1 },
            polygon: leftTrap.polygon,
            tabDepthMm: leftParams.depthMm,
            hingeLengthMm: leftHeightMm,
            inwardTowardSpine: false,
          },
          {
            mechanismId: mech.id,
            hostPieceId: `${rightStage.id}:${panelRole}`,
            hostPage: 'panel',
            hingeSegment: { start: rightTrap.p0, end: rightTrap.p1 },
            polygon: rightTrap.polygon,
            tabDepthMm: rightParams.depthMm,
            hingeLengthMm: rightHeightMm,
            inwardTowardSpine: false,
          },
        ];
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
    return [
      {
        mechanismId: mech.id,
        hostPieceId: 'stage-base',
        hostPage: mech.targetPage,
        hingeSegment: { start: trap.p0, end: trap.p1 },
        polygon: trap.polygon,
        tabDepthMm: params.depthMm,
        hingeLengthMm: span,
        inwardTowardSpine: true,
      },
    ];
  }

  if (!mech.parentMount) {
    if (mech.kind === 'v-fold') {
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
        spineClearanceMm,
      );
      const bParams = computeSpineGuardedVFoldTabParams(
        mech.backWingLengthMm,
        mech.backWingAngleDeg,
        mech.backAngleDeg,
        mech.foldDirection,
        requestedDepth,
        spineClearanceMm,
      );

      const o: Vec2 = { x: mech.apexXMm, y: 0 };
      const tF: Vec2 = { x: s * Math.cos(aFRad), y: Math.sin(aFRad) };
      const nF: Vec2 = { x: dirSign * s * Math.sin(aFRad), y: -dirSign * Math.cos(aFRad) };
      const fTrap = buildVFoldTrapezoidWithSetback(
        o,
        tF,
        nF,
        mech.frontWingLengthMm,
        mech.frontAngleDeg,
        mech.foldDirection,
        fParams,
        spineClearanceMm,
      );

      const tB: Vec2 = { x: s * Math.cos(aBRad), y: Math.sin(aBRad) };
      const nB: Vec2 = { x: dirSign * s * Math.sin(aBRad), y: -dirSign * Math.cos(aBRad) };
      const bTrap = buildVFoldTrapezoidWithSetback(
        o,
        tB,
        nB,
        mech.backWingLengthMm,
        mech.backAngleDeg,
        mech.foldDirection,
        bParams,
        spineClearanceMm,
      );

      return [
        {
          mechanismId: mech.id,
          hostPieceId: 'stage-base',
          hostPage: 'front',
          hingeSegment: { start: fTrap.p0, end: fTrap.p1 },
          polygon: fTrap.polygon,
          tabDepthMm: fParams.depthMm,
          hingeLengthMm: mech.frontWingLengthMm,
          inwardTowardSpine: nF.y < -1e-6,
        },
        {
          mechanismId: mech.id,
          hostPieceId: 'stage-base',
          hostPage: 'back',
          hingeSegment: { start: bTrap.p0, end: bTrap.p1 },
          polygon: bTrap.polygon,
          tabDepthMm: bParams.depthMm,
          hingeLengthMm: mech.backWingLengthMm,
          inwardTowardSpine: nB.y < -1e-6,
        },
      ];
    }

    // Base parallel-stage
    const params = computeParallelStageTabParams(mech.widthMm, requestedDepth);
    const leftX = mech.xCenterMm - mech.widthMm * 0.5;
    const fallbackPlacement: StageTabPlacement = mech.tabPlacement === 'inward' ? 'inward' : 'outward';
    const frontPlacement: StageTabPlacement = mech.frontTabPlacement ?? fallbackPlacement;
    const backPlacement: StageTabPlacement = mech.backTabPlacement ?? fallbackPlacement;
    const frontNormal: Vec2 = frontPlacement === 'inward' ? { x: 0, y: -1 } : { x: 0, y: 1 };
    const backNormal: Vec2 = backPlacement === 'inward' ? { x: 0, y: -1 } : { x: 0, y: 1 };

    const fTrap = buildTrapezoidTab2D(
      { x: leftX, y: mech.frontOffsetMm },
      { x: 1, y: 0 },
      frontNormal,
      mech.widthMm,
      params,
    );
    const bTrap = buildTrapezoidTab2D(
      { x: leftX, y: mech.backOffsetMm },
      { x: 1, y: 0 },
      backNormal,
      mech.widthMm,
      params,
    );

    return [
      {
        mechanismId: mech.id,
        hostPieceId: 'stage-base',
        hostPage: 'front',
        hingeSegment: { start: fTrap.p0, end: fTrap.p1 },
        polygon: fTrap.polygon,
        tabDepthMm: params.depthMm,
        hingeLengthMm: mech.widthMm,
        inwardTowardSpine: frontPlacement === 'inward',
      },
      {
        mechanismId: mech.id,
        hostPieceId: 'stage-base',
        hostPage: 'back',
        hingeSegment: { start: bTrap.p0, end: bTrap.p1 },
        polygon: bTrap.polygon,
        tabDepthMm: params.depthMm,
        hingeLengthMm: mech.widthMm,
        inwardTowardSpine: backPlacement === 'inward',
      },
    ];
  }

  // 1-level mounted child
  const parent = byId.get(mech.parentMount.parentId);
  if (!parent) return [];
  const { parentId, surface } = mech.parentMount;

  if (
    parent.kind === 'parallel-stage' &&
    (surface === 'stage-back-hinge' || surface === 'stage-front-hinge')
  ) {
    const parentLeftX = parent.xCenterMm - parent.widthMm * 0.5;

    if (mech.kind === 'v-fold') {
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
        spineClearanceMm,
      );
      const bParams = computeSpineGuardedVFoldTabParams(
        mech.backWingLengthMm,
        mech.backWingAngleDeg,
        mech.backAngleDeg,
        mech.foldDirection,
        requestedDepth,
        spineClearanceMm,
      );

      const tF: Vec2 = { x: s * Math.cos(aFRad), y: Math.sin(aFRad) };
      const nF: Vec2 = { x: dirSign * s * Math.sin(aFRad), y: -dirSign * Math.cos(aFRad) };
      const tB: Vec2 = { x: s * Math.cos(aBRad), y: Math.sin(aBRad) };
      const nB: Vec2 = { x: dirSign * s * Math.sin(aBRad), y: -dirSign * Math.cos(aBRad) };

      if (surface === 'stage-back-hinge') {
        const fTrap = buildVFoldTrapezoidWithSetback(
          { x: mech.apexXMm - parentLeftX, y: 0 },
          tF,
          nF,
          mech.frontWingLengthMm,
          mech.frontAngleDeg,
          mech.foldDirection,
          fParams,
          spineClearanceMm,
        );
        const bTrap = buildVFoldTrapezoidWithSetback(
          { x: mech.apexXMm, y: parent.backOffsetMm },
          tB,
          nB,
          mech.backWingLengthMm,
          mech.backAngleDeg,
          mech.foldDirection,
          bParams,
          spineClearanceMm,
        );
        return [
          {
            mechanismId: mech.id,
            hostPieceId: `${parentId}:stage-deck`,
            hostPage: 'panel',
            hingeSegment: { start: fTrap.p0, end: fTrap.p1 },
            polygon: fTrap.polygon,
            tabDepthMm: fParams.depthMm,
            hingeLengthMm: mech.frontWingLengthMm,
            inwardTowardSpine: nF.y < -1e-6,
          },
          {
            mechanismId: mech.id,
            hostPieceId: 'stage-base',
            hostPage: 'back',
            hingeSegment: { start: bTrap.p0, end: bTrap.p1 },
            polygon: bTrap.polygon,
            tabDepthMm: bParams.depthMm,
            hingeLengthMm: mech.backWingLengthMm,
            inwardTowardSpine: nB.y < -1e-6,
          },
        ];
      }

      // stage-front-hinge
      const fTrap = buildVFoldTrapezoidWithSetback(
        { x: mech.apexXMm, y: parent.frontOffsetMm },
        tF,
        nF,
        mech.frontWingLengthMm,
        mech.frontAngleDeg,
        mech.foldDirection,
        fParams,
        spineClearanceMm,
      );
      const bTrap = buildVFoldTrapezoidWithSetback(
        { x: mech.apexXMm - parentLeftX, y: 0 },
        tB,
        nB,
        mech.backWingLengthMm,
        mech.backAngleDeg,
        mech.foldDirection,
        bParams,
        spineClearanceMm,
      );
      return [
        {
          mechanismId: mech.id,
          hostPieceId: 'stage-base',
          hostPage: 'front',
          hingeSegment: { start: fTrap.p0, end: fTrap.p1 },
          polygon: fTrap.polygon,
          tabDepthMm: fParams.depthMm,
          hingeLengthMm: mech.frontWingLengthMm,
          inwardTowardSpine: nF.y < -1e-6,
        },
        {
          mechanismId: mech.id,
          hostPieceId: `${parentId}:stage-riser`,
          hostPage: 'panel',
          hingeSegment: { start: bTrap.p0, end: bTrap.p1 },
          polygon: bTrap.polygon,
          tabDepthMm: bParams.depthMm,
          hingeLengthMm: mech.backWingLengthMm,
          inwardTowardSpine: nB.y < -1e-6,
        },
      ];
    }

    // Mounted child parallel-stage
    const params = computeParallelStageTabParams(mech.widthMm, requestedDepth);
    const leftGlobalX = mech.xCenterMm - mech.widthMm * 0.5;
    const leftLocalX = leftGlobalX - parentLeftX;
    const fallbackPlacement: StageTabPlacement = mech.tabPlacement === 'inward' ? 'inward' : 'outward';
    const frontPlacement: StageTabPlacement = mech.frontTabPlacement ?? fallbackPlacement;
    const backPlacement: StageTabPlacement = mech.backTabPlacement ?? fallbackPlacement;
    const frontNormal: Vec2 = frontPlacement === 'inward' ? { x: 0, y: -1 } : { x: 0, y: 1 };
    const backNormal: Vec2 = backPlacement === 'inward' ? { x: 0, y: -1 } : { x: 0, y: 1 };

    if (surface === 'stage-back-hinge') {
      const fTrap = buildTrapezoidTab2D(
        { x: leftLocalX, y: mech.frontOffsetMm },
        { x: 1, y: 0 },
        frontNormal,
        mech.widthMm,
        params,
      );
      const bTrap = buildTrapezoidTab2D(
        { x: leftGlobalX, y: parent.backOffsetMm + mech.backOffsetMm },
        { x: 1, y: 0 },
        backNormal,
        mech.widthMm,
        params,
      );
      return [
        {
          mechanismId: mech.id,
          hostPieceId: `${parentId}:stage-deck`,
          hostPage: 'panel',
          hingeSegment: { start: fTrap.p0, end: fTrap.p1 },
          polygon: fTrap.polygon,
          tabDepthMm: params.depthMm,
          hingeLengthMm: mech.widthMm,
          inwardTowardSpine: frontPlacement === 'inward',
        },
        {
          mechanismId: mech.id,
          hostPieceId: 'stage-base',
          hostPage: 'back',
          hingeSegment: { start: bTrap.p0, end: bTrap.p1 },
          polygon: bTrap.polygon,
          tabDepthMm: params.depthMm,
          hingeLengthMm: mech.widthMm,
          inwardTowardSpine: backPlacement === 'inward',
        },
      ];
    }

    const fTrap = buildTrapezoidTab2D(
      { x: leftGlobalX, y: parent.frontOffsetMm + mech.frontOffsetMm },
      { x: 1, y: 0 },
      frontNormal,
      mech.widthMm,
      params,
    );
    const bTrap = buildTrapezoidTab2D(
      { x: leftLocalX, y: mech.backOffsetMm },
      { x: 1, y: 0 },
      backNormal,
      mech.widthMm,
      params,
    );
    return [
      {
        mechanismId: mech.id,
        hostPieceId: 'stage-base',
        hostPage: 'front',
        hingeSegment: { start: fTrap.p0, end: fTrap.p1 },
        polygon: fTrap.polygon,
        tabDepthMm: params.depthMm,
        hingeLengthMm: mech.widthMm,
        inwardTowardSpine: frontPlacement === 'inward',
      },
      {
        mechanismId: mech.id,
        hostPieceId: `${parentId}:stage-riser`,
        hostPage: 'panel',
        hingeSegment: { start: bTrap.p0, end: bTrap.p1 },
        polygon: bTrap.polygon,
        tabDepthMm: params.depthMm,
        hingeLengthMm: mech.widthMm,
        inwardTowardSpine: backPlacement === 'inward',
      },
    ];
  }

  // Child V-fold mounted on parent V-fold
  if (
    parent.kind === 'v-fold' &&
    mech.kind === 'v-fold' &&
    (surface === 'vfold-front-hinge' || surface === 'vfold-back-hinge')
  ) {
    const isFront = surface === 'vfold-front-hinge';
    const ps: 1 | -1 = parent.direction === -1 ? -1 : 1;
    const pDirSign: 1 | -1 = parent.foldDirection === 'outward' ? -1 : 1;
    const pAlpha = (isFront ? parent.frontAngleDeg : parent.backAngleDeg) * DEG_TO_RAD;

    const eX2d: Vec2 = { x: ps * Math.cos(pAlpha), y: Math.sin(pAlpha) };
    const uF2d: Vec2 = {
      x: pDirSign * -ps * Math.sin(pAlpha),
      y: pDirSign * Math.cos(pAlpha),
    };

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
      spineClearanceMm,
    );
    const bParams = computeSpineGuardedVFoldTabParams(
      mech.backWingLengthMm,
      mech.backWingAngleDeg,
      mech.backAngleDeg,
      mech.foldDirection,
      requestedDepth,
      spineClearanceMm,
    );

    const oBaseParent: Vec2 = { x: parent.apexXMm, y: 0 };
    const oChildBase = vec2Add(oBaseParent, vec2Scale(eX2d, mech.apexXMm));
    const tFBase = vec2Add(vec2Scale(eX2d, s * Math.cos(aFRad)), vec2Scale(uF2d, Math.sin(aFRad)));
    const nFBase = vec2Add(
      vec2Scale(eX2d, dirSign * s * Math.sin(aFRad)),
      vec2Scale(uF2d, -dirSign * Math.cos(aFRad)),
    );
    const fTrap = buildVFoldTrapezoidWithSetback(
      oChildBase,
      tFBase,
      nFBase,
      mech.frontWingLengthMm,
      mech.frontAngleDeg,
      mech.foldDirection,
      fParams,
      spineClearanceMm,
    );

    const tBWing: Vec2 = { x: s * Math.cos(aBRad), y: Math.sin(aBRad) };
    const nBWing: Vec2 = { x: dirSign * s * Math.sin(aBRad), y: -dirSign * Math.cos(aBRad) };
    const bTrap = buildVFoldTrapezoidWithSetback(
      { x: mech.apexXMm, y: 0 },
      tBWing,
      nBWing,
      mech.backWingLengthMm,
      mech.backAngleDeg,
      mech.foldDirection,
      bParams,
      spineClearanceMm,
    );

    return [
      {
        mechanismId: mech.id,
        hostPieceId: 'stage-base',
        hostPage: isFront ? 'front' : 'back',
        hingeSegment: { start: fTrap.p0, end: fTrap.p1 },
        polygon: fTrap.polygon,
        tabDepthMm: fParams.depthMm,
        hingeLengthMm: mech.frontWingLengthMm,
        inwardTowardSpine: nFBase.y < -1e-6,
      },
      {
        mechanismId: mech.id,
        hostPieceId: `${parentId}:${isFront ? 'v-front-wing' : 'v-back-wing'}`,
        hostPage: 'panel',
        hingeSegment: { start: bTrap.p0, end: bTrap.p1 },
        polygon: bTrap.polygon,
        tabDepthMm: bParams.depthMm,
        hingeLengthMm: mech.backWingLengthMm,
        inwardTowardSpine: nBWing.y < -1e-6,
      },
    ];
  }

  return [];
}

/**
 * Computes all 2D hosted glue-tab footprints for every mechanism in a `CompiledScene`.
 */
export function computeMechanismTabFootprints(scene: CompiledScene): readonly HostedTabFootprint[] {
  const requestedDepth = Math.max(
    SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM,
    Number.isFinite(scene.paperStock.minTabWidthMm)
      ? scene.paperStock.minTabWidthMm
      : SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM,
  );
  const spineClearanceMm = SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM;

  const byId = new Map<string, PopUpMechanism>();
  for (const m of scene.mechanisms) {
    byId.set(m.id, m);
  }

  const allTabs: HostedTabFootprint[] = [];
  for (const mech of scene.mechanisms) {
    allTabs.push(...computeSingleMechanismTabs(mech, requestedDepth, spineClearanceMm, byId));
  }
  return allTabs;
}
