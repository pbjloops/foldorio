import type {
  CompiledScene,
  CrossBridgeMechanism,
  ExportOptions,
  FlatNetResult,
  FlatPath2D,
  FlatPiece2D,
  GlueOrderStep,
  GlueTab2D,
  GlueZone2D,
  PopUpMechanism,
  Vec2,
} from '../types.ts';
import { degToRad } from '../geometry/index.ts';
import {
  add2,
  buildSlotPolygon,
  buildStageBasePiece,
  dist2,
  scale2,
  sub2,
  unfoldAFrameStandeeInternal,
  unfoldCrossBridgeInternal,
  unfoldParallelStageInternal,
  unfoldParallelStageTopperInternal,
  unfoldVFoldInternal,
  type UnfoldedPieceInternal,
} from './geometry.ts';
import {
  DEFAULT_MARGIN_MM,
  INTER_PIECE_GAP_MM,
  SHEET1_STRIP_RESERVE_MM,
  SHEET2_FOOTER_RESERVE_MM,
  getPageDimensionsMm,
  getPlacementSheetBounds,
  packPiecesToSheets,
  transformPiecePointToSheet,
} from './packer.ts';

export {
  DEFAULT_MARGIN_MM,
  INTER_PIECE_GAP_MM,
  SHEET1_STRIP_RESERVE_MM,
  SHEET2_FOOTER_RESERVE_MM,
  getPageDimensionsMm,
  getPlacementSheetBounds,
  packPiecesToSheets,
  transformPiecePointToSheet,
};

interface SurfaceFrame2D {
  readonly targetPieceId: string;
  readonly origin: Vec2;
  readonly eX: Vec2;
  readonly uHalf: Vec2;
}

function resolveTabSurfaceFrame(
  mech: PopUpMechanism,
  tabIndex: 0 | 1,
  scene: CompiledScene,
  mechMap: ReadonlyMap<string, PopUpMechanism>,
  normOffsetMap: ReadonlyMap<string, Vec2>,
): SurfaceFrame2D {
  const W = scene.document.stage.widthMm;
  const H = scene.document.stage.heightMm;

  const mount = mech.parentMount;
  if (!mount) {
    return {
      targetPieceId: 'stage-base',
      origin: { x: W / 2, y: H / 2 },
      eX: { x: 1, y: 0 },
      uHalf: { x: 0, y: tabIndex === 0 ? 1 : -1 },
    };
  }

  const parent = mechMap.get(mount.parentId);
  const parentNormOffset = normOffsetMap.get(mount.parentId);
  if (!parent || !parentNormOffset) {
    return {
      targetPieceId: 'stage-base',
      origin: { x: W / 2, y: H / 2 },
      eX: { x: 1, y: 0 },
      uHalf: { x: 0, y: tabIndex === 0 ? 1 : -1 },
    };
  }

  if (mount.surface === 'stage-back-hinge' && parent.kind === 'parallel-stage') {
    if (tabIndex === 0) {
      return {
        targetPieceId: `piece-${parent.id}`,
        origin: add2({ x: parent.widthMm / 2 - parent.xCenterMm, y: 0 }, parentNormOffset),
        eX: { x: 1, y: 0 },
        uHalf: { x: 0, y: 1 },
      };
    }
    return {
      targetPieceId: 'stage-base',
      origin: { x: W / 2, y: H / 2 - parent.backOffsetMm },
      eX: { x: 1, y: 0 },
      uHalf: { x: 0, y: -1 },
    };
  }

  if (mount.surface === 'stage-front-hinge' && parent.kind === 'parallel-stage') {
    if (tabIndex === 0) {
      return {
        targetPieceId: 'stage-base',
        origin: { x: W / 2, y: H / 2 + parent.frontOffsetMm },
        eX: { x: 1, y: 0 },
        uHalf: { x: 0, y: 1 },
      };
    }
    return {
      targetPieceId: `piece-${parent.id}`,
      origin: add2(
        {
          x: parent.widthMm / 2 - parent.xCenterMm,
          y: parent.deckLengthMm + parent.riserLengthMm,
        },
        parentNormOffset,
      ),
      eX: { x: 1, y: 0 },
      uHalf: { x: 0, y: -1 },
    };
  }

  if (
    (mount.surface === 'vfold-front-hinge' || mount.surface === 'vfold-back-hinge') &&
    parent.kind === 'v-fold'
  ) {
    const isFront = mount.surface === 'vfold-front-hinge';
    const alphaP = degToRad(isFront ? parent.frontAngleDeg : parent.backAngleDeg);
    const betaP = degToRad(isFront ? parent.frontWingAngleDeg : parent.backWingAngleDeg);
    const tuckSign = parent.foldDirection === 'outward' ? -1 : 1;

    if (tabIndex === 0) {
      const ySign = isFront ? 1 : -1;
      return {
        targetPieceId: 'stage-base',
        origin: { x: W / 2 + parent.apexXMm, y: H / 2 },
        eX: { x: parent.direction * Math.cos(alphaP), y: ySign * Math.sin(alphaP) },
        uHalf: {
          x: tuckSign * (-parent.direction * Math.sin(alphaP)),
          y: ySign * tuckSign * Math.cos(alphaP),
        },
      };
    }

    const eX = isFront
      ? { x: -Math.sin(betaP), y: Math.cos(betaP) }
      : { x: Math.sin(betaP), y: Math.cos(betaP) };
    const uHalf = isFront
      ? { x: Math.cos(betaP), y: Math.sin(betaP) }
      : { x: -Math.cos(betaP), y: Math.sin(betaP) };
    return {
      targetPieceId: `piece-${parent.id}`,
      origin: parentNormOffset,
      eX,
      uHalf,
    };
  }

  return {
    targetPieceId: 'stage-base',
    origin: { x: W / 2, y: H / 2 },
    eX: { x: 1, y: 0 },
    uHalf: { x: 0, y: tabIndex === 0 ? 1 : -1 },
  };
}

function mapTabSlotOntoFrame(
  mech: PopUpMechanism,
  tab: GlueTab2D,
  tabIndex: 0 | 1,
  frame: SurfaceFrame2D,
): GlueTab2D {
  const hingeLen = dist2(tab.hingeSegment.start, tab.hingeSegment.end);
  const p0 = tab.polygon[0]!;
  const p1 = tab.polygon[1]!;
  const q1 = tab.polygon[2]!;
  const q0 = tab.polygon[3]!;
  const hingeVec = sub2(p1, p0);
  const hingeUnit = hingeLen > 1e-9 ? scale2(hingeVec, 1 / hingeLen) : { x: 1, y: 0 };

  const v0 = sub2(q0, p0);
  const startBevel = Math.max(0, v0.x * hingeUnit.x + v0.y * hingeUnit.y);
  const v1 = sub2(p1, q1);
  const endBevel = Math.max(0, v1.x * hingeUnit.x + v1.y * hingeUnit.y);
  const perpX = q0.x - (p0.x + hingeUnit.x * startBevel);
  const perpY = q0.y - (p0.y + hingeUnit.y * startBevel);
  const depthMm = Math.hypot(perpX, perpY);

  let slotStart: Vec2;
  let slotEnd: Vec2;
  let outwardNormal: Vec2;

  if (mech.kind === 'parallel-stage') {
    const offset = tabIndex === 0 ? mech.frontOffsetMm : mech.backOffsetMm;
    const xL = mech.xCenterMm - mech.widthMm / 2;
    const xR = mech.xCenterMm + mech.widthMm / 2;
    const base = add2(frame.origin, scale2(frame.uHalf, offset));
    slotStart = add2(base, scale2(frame.eX, xL));
    slotEnd = add2(base, scale2(frame.eX, xR));
    const fallbackPlacement = mech.tabPlacement === 'inward' ? 'inward' : 'outward';
    const sidePlacement =
      tabIndex === 0
        ? (mech.frontTabPlacement ?? fallbackPlacement)
        : (mech.backTabPlacement ?? fallbackPlacement);
    outwardNormal = sidePlacement === 'inward' ? scale2(frame.uHalf, -1) : frame.uHalf;
  } else if (mech.kind === 'v-fold') {
    const alpha = degToRad(tabIndex === 0 ? mech.frontAngleDeg : mech.backAngleDeg);
    const wingLen = tabIndex === 0 ? mech.frontWingLengthMm : mech.backWingLengthMm;
    const setbackMm = Math.max(0, wingLen - hingeLen);
    const childApex = add2(frame.origin, scale2(frame.eX, mech.apexXMm));
    const hingeDir = add2(
      scale2(frame.eX, mech.direction * Math.cos(alpha)),
      scale2(frame.uHalf, Math.sin(alpha)),
    );
    slotStart = add2(childApex, scale2(hingeDir, setbackMm));
    slotEnd = add2(childApex, scale2(hingeDir, wingLen));
    const nAlongEx = (mech.foldDirection === 'inward' ? 1 : -1) * mech.direction * Math.sin(alpha);
    const nAlongU = (mech.foldDirection === 'inward' ? -1 : 1) * Math.cos(alpha);
    outwardNormal = add2(scale2(frame.eX, nAlongEx), scale2(frame.uHalf, nAlongU));
  } else {
    const base = add2(frame.origin, scale2(frame.uHalf, mech.offsetMm));
    slotStart = add2(base, scale2(frame.eX, mech.xLeftMm));
    slotEnd = add2(base, scale2(frame.eX, mech.xRightMm));
    outwardNormal = scale2(frame.uHalf, -1);
  }

  const slot = buildSlotPolygon(
    slotStart,
    slotEnd,
    outwardNormal,
    depthMm,
    startBevel,
    endBevel,
  );

  return {
    ...tab,
    targetPieceId: frame.targetPieceId,
    slotSegment: { start: slotStart, end: slotEnd },
    slotPolygon: slot.polygon,
    slotLabelPos: slot.labelPos,
  };
}

function mapDualStageCrossBridgeSideTab(
  mech: CrossBridgeMechanism,
  tab: GlueTab2D,
  tabIndex: 0 | 1,
  mechMap: ReadonlyMap<string, PopUpMechanism>,
  normOffsetMap: ReadonlyMap<string, Vec2>,
): GlueTab2D {
  const hostId = tabIndex === 0 ? mech.parentStageId! : mech.rightStageId!;
  const host = mechMap.get(hostId);
  const hostNormOffset = normOffsetMap.get(hostId);

  if (!host || host.kind !== 'parallel-stage' || !hostNormOffset) {
    return tab;
  }

  const hingeLen = dist2(tab.hingeSegment.start, tab.hingeSegment.end);
  const p0 = tab.polygon[0]!;
  const p1 = tab.polygon[1]!;
  const q1 = tab.polygon[2]!;
  const q0 = tab.polygon[3]!;
  const hingeVec = sub2(p1, p0);
  const hingeUnit = hingeLen > 1e-9 ? scale2(hingeVec, 1 / hingeLen) : { x: 0, y: -1 };
  const v0 = sub2(q0, p0);
  const startBevel = Math.max(0, v0.x * hingeUnit.x + v0.y * hingeUnit.y);
  const v1 = sub2(p1, q1);
  const endBevel = Math.max(0, v1.x * hingeUnit.x + v1.y * hingeUnit.y);
  const depthMm = Math.hypot(
    q0.x - (p0.x + hingeUnit.x * startBevel),
    q0.y - (p0.y + hingeUnit.y * startBevel),
  );

  const worldX = tabIndex === 0 ? mech.xLeftMm : mech.xRightMm;
  const hostLeftWorldX = host.xCenterMm - host.widthMm * 0.5;
  const localX = worldX - hostLeftWorldX;
  const isFront = mech.targetPage !== 'back';

  const baseY = isFront ? host.deckLengthMm + host.riserLengthMm : 0;
  const dirY = isFront ? -1 : 1;
  const slotStart = add2({ x: localX, y: baseY }, hostNormOffset);
  const slotEnd = add2({ x: localX, y: baseY + dirY * hingeLen }, hostNormOffset);

  const inwardDirX = worldX >= host.xCenterMm ? -1 : 1;
  const outwardNormal: Vec2 = { x: inwardDirX, y: 0 };

  const slot = buildSlotPolygon(
    slotStart,
    slotEnd,
    outwardNormal,
    depthMm,
    startBevel,
    endBevel,
  );

  return {
    ...tab,
    targetPieceId: `piece-${host.id}`,
    slotSegment: { start: slotStart, end: slotEnd },
    slotPolygon: slot.polygon,
    slotLabelPos: slot.labelPos,
  };
}

/**
 * Computes a deterministic back-to-front topological ordering of pop-up mechanisms:
 * 1. Dependency order: parents before mounted children, host stages before dual-anchored bridges.
 * 2. Back-to-front depth order: spine V-folds first, then deeper stages, then foreground stages.
 * 3. Left-to-right X tie-break, then original index tie-break.
 */
function sortMechanismsBackToFront(mechanisms: readonly PopUpMechanism[]): PopUpMechanism[] {
  if (mechanisms.length <= 1) return [...mechanisms];

  const byId = new Map<string, PopUpMechanism>();
  const origIdx = new Map<string, number>();
  for (let i = 0; i < mechanisms.length; i++) {
    const m = mechanisms[i]!;
    byId.set(m.id, m);
    origIdx.set(m.id, i);
  }

  const getDeps = (m: PopUpMechanism): string[] => {
    const deps: string[] = [];
    if (m.parentMount && byId.has(m.parentMount.parentId)) {
      deps.push(m.parentMount.parentId);
    }
    if (m.kind === 'cross-bridge') {
      if (m.parentStageId && byId.has(m.parentStageId)) deps.push(m.parentStageId);
      if (m.rightStageId && byId.has(m.rightStageId)) deps.push(m.rightStageId);
    }
    return deps;
  };

  const isTieredUpper = (m: PopUpMechanism): boolean =>
    m.kind === 'parallel-stage' && m.tierRole === 'upper' && Boolean(m.parentMount);

  const depthScore = (m: PopUpMechanism): number => {
    if (m.kind === 'v-fold') return -1000; // Spine-anchored backdrop centerpiece first
    if (m.kind === 'parallel-stage') {
      if (isTieredUpper(m) && m.parentMount) {
        const parent = byId.get(m.parentMount.parentId);
        if (parent && parent.kind === 'parallel-stage') {
          return parent.frontOffsetMm + 1e-3;
        }
      }
      return m.frontOffsetMm; // Smaller front offset = closer to spine
    }
    return m.targetPage === 'back' ? -m.offsetMm : m.offsetMm;
  };

  const xScore = (m: PopUpMechanism): number => {
    if (m.kind === 'v-fold') return m.apexXMm;
    if (m.kind === 'parallel-stage') {
      if (isTieredUpper(m) && m.parentMount) {
        const parent = byId.get(m.parentMount.parentId);
        if (parent && parent.kind === 'parallel-stage') {
          return parent.xCenterMm;
        }
      }
      return m.xCenterMm;
    }
    return (m.xLeftMm + m.xRightMm) * 0.5;
  };

  const compareReady = (a: PopUpMechanism, b: PopUpMechanism): number => {
    const ma = a.parentMount && !isTieredUpper(a) ? 1 : 0;
    const mb = b.parentMount && !isTieredUpper(b) ? 1 : 0;
    if (ma !== mb) return ma - mb;
    const da = depthScore(a);
    const db = depthScore(b);
    if (Math.abs(da - db) > 1e-5) return da - db;
    const xa = xScore(a);
    const xb = xScore(b);
    if (Math.abs(xa - xb) > 1e-4) return xa - xb;
    return (origIdx.get(a.id) ?? 0) - (origIdx.get(b.id) ?? 0);
  };

  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const m of mechanisms) {
    const deps = [...new Set(getDeps(m))];
    inDegree.set(m.id, deps.length);
    for (const d of deps) {
      const list = dependents.get(d) ?? [];
      list.push(m.id);
      dependents.set(d, list);
    }
  }

  const ready: PopUpMechanism[] = [];
  for (const m of mechanisms) {
    if ((inDegree.get(m.id) ?? 0) === 0) {
      ready.push(m);
    }
  }
  ready.sort(compareReady);

  const ordered: PopUpMechanism[] = [];
  while (ready.length > 0) {
    const next = ready.shift()!;
    ordered.push(next);
    for (const depId of dependents.get(next.id) ?? []) {
      const rem = (inDegree.get(depId) ?? 1) - 1;
      inDegree.set(depId, rem);
      if (rem === 0) {
        const depMech = byId.get(depId);
        if (depMech) {
          ready.push(depMech);
          ready.sort(compareReady);
        }
      }
    }
  }

  // Fallback for any circular reference (never silently drop)
  if (ordered.length < mechanisms.length) {
    const placed = new Set(ordered.map((m) => m.id));
    for (const m of mechanisms) {
      if (!placed.has(m.id)) ordered.push(m);
    }
  }

  return ordered;
}

function assignMechanismPieceCodes(orderedMechs: readonly PopUpMechanism[]): readonly string[] {
  const ownerCounts = new Map<string, number>();
  for (const mech of orderedMechs) {
    const ownerKey =
      mech.kind === 'parallel-stage' && mech.ownerObjectId ? mech.ownerObjectId : mech.id;
    const extraPieces = mech.kind === 'parallel-stage' && mech.riserTopper ? 1 : 0;
    ownerCounts.set(ownerKey, (ownerCounts.get(ownerKey) ?? 0) + 1 + extraPieces);
  }

  const ownerGroupIndex = new Map<string, number>();
  const ownerSeenCount = new Map<string, number>();
  let nextGroupNum = 1;

  return orderedMechs.map((mech) => {
    const ownerKey =
      mech.kind === 'parallel-stage' && mech.ownerObjectId ? mech.ownerObjectId : mech.id;
    const totalForOwner = ownerCounts.get(ownerKey) ?? 1;
    if (totalForOwner <= 1) {
      return `P${nextGroupNum++}`;
    }
    let groupNum = ownerGroupIndex.get(ownerKey);
    if (groupNum === undefined) {
      groupNum = nextGroupNum++;
      ownerGroupIndex.set(ownerKey, groupNum);
    }
    const subIdx = ownerSeenCount.get(ownerKey) ?? 0;
    ownerSeenCount.set(ownerKey, subIdx + 1);
    const suffix =
      mech.kind === 'parallel-stage' && mech.tierRole === 'lower'
        ? 'a'
        : mech.kind === 'parallel-stage' && mech.tierRole === 'upper'
          ? 'b'
          : String.fromCharCode(97 + subIdx);
    return `P${groupNum}${suffix}`;
  });
}

function formatMechanismLabelEn(mech: PopUpMechanism): string {
  if (mech.kind === 'parallel-stage' && mech.tierRole === 'lower') {
    return `${mech.name} (Lower)`;
  }
  if (mech.kind === 'parallel-stage' && mech.tierRole === 'upper') {
    return `${mech.name} (Upper)`;
  }
  return mech.name;
}

function formatMechanismLabelDe(mech: PopUpMechanism): string {
  const base = mech.nameDe && mech.nameDe.trim().length > 0 ? mech.nameDe : mech.name;
  if (mech.kind === 'parallel-stage' && mech.tierRole === 'lower') {
    return `${base} (Unten)`;
  }
  if (mech.kind === 'parallel-stage' && mech.tierRole === 'upper') {
    return `${base} (Oben)`;
  }
  return base;
}

/**
 * Builds the deterministic back-to-front topological Glue-Order Strip for Sheet 1's 24 mm band:
 * Step 1: Fold Stage Base
 * Steps 2..K: Glue pop-up mechanisms back-to-front (parents before children) with tab numbers
 * Final step (if standees exist): Fold & close A-frame standees
 */
export function buildGlueOrderStrip(
  scene: CompiledScene,
  pieces: readonly FlatPiece2D[],
): readonly GlueOrderStep[] {
  const steps: GlueOrderStep[] = [];
  let stepNumber = 1;

  const pieceByObjectId = new Map<string, FlatPiece2D>();
  for (const p of pieces) {
    pieceByObjectId.set(p.objectId, p);
  }

  // Step 1: Stage Base
  if (pieceByObjectId.has('stage-base') || pieces.some((p) => p.kind === 'stage-base')) {
    steps.push({
      stepNumber: stepNumber++,
      objectId: 'stage-base',
      labelEn: 'Fold Stage',
      labelDe: 'Bühne falten',
      tabNumbers: [],
      kind: 'stage',
    });
  }

  // Steps 2..K: Pop-up mechanisms in deterministic back-to-front topological order
  const orderedMechs = sortMechanismsBackToFront(scene.mechanisms);
  for (const mech of orderedMechs) {
    const piece = pieceByObjectId.get(mech.id);
    const tabNumbers = piece ? piece.glueTabs.map((t) => t.tabNumber) : [];
    steps.push({
      stepNumber: stepNumber++,
      objectId: mech.id,
      labelEn: formatMechanismLabelEn(mech),
      labelDe: formatMechanismLabelDe(mech),
      tabNumbers,
      kind: 'popup',
    });
    if (mech.kind === 'parallel-stage' && mech.riserTopper) {
      const topper = mech.riserTopper;
      const topperPiece = pieceByObjectId.get(topper.id);
      const topperTabs = topperPiece ? topperPiece.glueTabs.map((t) => t.tabNumber) : [];
      steps.push({
        stepNumber: stepNumber++,
        objectId: topper.id,
        labelEn: topper.name,
        labelDe: topper.nameDe && topper.nameDe.trim().length > 0 ? topper.nameDe : topper.name,
        tabNumbers: topperTabs,
        kind: 'popup',
      });
    }
  }

  // Final Step: A-frame standees grouped concisely
  if (scene.standees.length > 0) {
    const namesEn = scene.standees.map((s) => s.name).join(', ');
    const namesDe = scene.standees
      .map((s) => (s.nameDe && s.nameDe.trim().length > 0 ? s.nameDe : s.name))
      .join(', ');
    const standeeTabs: number[] = [];
    for (const s of scene.standees) {
      const piece = pieceByObjectId.get(s.id);
      if (piece) {
        for (const t of piece.glueTabs) standeeTabs.push(t.tabNumber);
      }
    }
    steps.push({
      stepNumber: stepNumber++,
      objectId: scene.standees[0]!.id,
      labelEn: `Fold Standees: ${namesEn}`,
      labelDe: `Aufstellfiguren: ${namesDe}`,
      tabNumbers: standeeTabs,
      kind: 'standee-group',
    });
  }

  return steps;
}

/**
 * Unfolds a CompiledScene into exact 1:1 millimeter 2D flat pieces (`stage-base`, `v-fold`,
 * `parallel-stage`, `cross-bridge`, and one-piece closed-base `a-frame` standees), resolves
 * sequential numbered glue tabs (1..N) and hosted glue zones, runs the 3-tier maximal-rectangles
 * bin-packer, and emits the deterministic back-to-front Glue-Order Strip.
 */
export function unfoldScene(scene: CompiledScene, options?: ExportOptions): FlatNetResult {
  const pageSize = options?.pageSize ?? scene.document.print.pageSize ?? 'A4';
  const marginMm = options?.marginMm ?? scene.document.print.marginMm ?? DEFAULT_MARGIN_MM;
  const locale = options?.locale ?? scene.document.print.locale ?? 'en';
  const bleedMm = options?.bleedMm ?? 1.5;

  const orderedMechs = sortMechanismsBackToFront(scene.mechanisms);
  const mechMap = new Map<string, PopUpMechanism>();
  for (const mech of orderedMechs) {
    mechMap.set(mech.id, mech);
  }

  // Pass 1: Build raw + normalized geometry for every pop-up mechanism in topological order
  const pieceCodes = assignMechanismPieceCodes(orderedMechs);
  const internalPieces: UnfoldedPieceInternal[] = [];
  const topperEntries: Array<{
    readonly stage: Extract<PopUpMechanism, { readonly kind: 'parallel-stage' }>;
    readonly built: UnfoldedPieceInternal;
    readonly afterMechIndex: number;
  }> = [];
  const normOffsetMap = new Map<string, Vec2>();
  let nextTabNumber = 1;

  for (let i = 0; i < orderedMechs.length; i++) {
    const mech = orderedMechs[i]!;
    const pieceCode = pieceCodes[i] ?? `P${i + 1}`;
    const pieceOpts = { locale, bleedMm, pieceCode };

    let built: UnfoldedPieceInternal;
    if (mech.kind === 'v-fold') {
      built = unfoldVFoldInternal(mech, scene, nextTabNumber, pieceOpts);
    } else if (mech.kind === 'parallel-stage') {
      built = unfoldParallelStageInternal(mech, scene, nextTabNumber, pieceOpts);
    } else {
      built = unfoldCrossBridgeInternal(mech, scene, nextTabNumber, pieceOpts);
    }

    internalPieces.push(built);
    normOffsetMap.set(mech.id, built.normOffset);
    nextTabNumber += built.piece.glueTabs.length;

    if (mech.kind === 'parallel-stage' && mech.riserTopper) {
      const topperCode = pieceCode.endsWith('a') ? `${pieceCode.slice(0, -1)}b` : `${pieceCode}b`;
      const builtTopper = unfoldParallelStageTopperInternal(mech, scene, nextTabNumber, {
        locale,
        bleedMm,
        pieceCode: topperCode,
      });
      topperEntries.push({ stage: mech, built: builtTopper, afterMechIndex: i });
      nextTabNumber += builtTopper.piece.glueTabs.length;
    }
  }

  // Pass 2: Resolve all pop-up tab target slots (stage-base or 1-level parent mount / dual-stage bridge)
  const resolvedPieces: FlatPiece2D[] = [];
  const allMechanismTabs: GlueTab2D[] = [];
  const hostZonesByPieceId = new Map<string, GlueZone2D[]>();
  const hostPathsByPieceId = new Map<string, FlatPath2D[]>();

  for (let i = 0; i < orderedMechs.length; i++) {
    const mech = orderedMechs[i]!;
    const rawPiece = internalPieces[i]!.piece;
    const mappedTabs: GlueTab2D[] = rawPiece.glueTabs.map((tab, tIdx) => {
      let mapped: GlueTab2D;
      if (mech.kind === 'cross-bridge' && mech.parentStageId && mech.rightStageId) {
        const sideIdx: 0 | 1 = tIdx === 0 ? 0 : 1;
        mapped = mapDualStageCrossBridgeSideTab(mech, tab, sideIdx, mechMap, normOffsetMap);
      } else {
        const idx: 0 | 1 =
          mech.kind === 'cross-bridge'
            ? mech.targetPage === 'back'
              ? 1
              : 0
            : tIdx === 0
              ? 0
              : 1;
        const frame = resolveTabSurfaceFrame(mech, idx, scene, mechMap, normOffsetMap);
        mapped = mapTabSlotOntoFrame(mech, tab, idx, frame);
      }
      allMechanismTabs.push(mapped);

      const targetId = mapped.targetPieceId;
      if (targetId !== 'stage-base') {
        const paths = hostPathsByPieceId.get(targetId) ?? [];
        paths.push({
          kind: 'glue-slot',
          points: [mapped.slotSegment.start, mapped.slotSegment.end],
          closed: false,
          label: String(mapped.tabNumber),
        });
        hostPathsByPieceId.set(targetId, paths);

        if (mapped.slotPolygon) {
          const zones = hostZonesByPieceId.get(targetId) ?? [];
          zones.push({
            tabNumber: mapped.tabNumber,
            objectId: mapped.objectId,
            polygon: mapped.slotPolygon,
            hingeSegment: mapped.slotSegment,
            labelPos: mapped.slotLabelPos,
          });
          hostZonesByPieceId.set(targetId, zones);
        }
      }

      return mapped;
    });

    resolvedPieces.push({
      ...rawPiece,
      glueTabs: mappedTabs,
    });

    // Emit any glue-on riser topper piece immediately after its host piece, adding a crisp
    // alignment slot line along the parent's top ridge without obscuring front artwork.
    for (const entry of topperEntries) {
      if (entry.afterMechIndex !== i) continue;
      const { stage, built: builtTopper } = entry;
      const topper = stage.riserTopper!;
      const parentNormOffset = normOffsetMap.get(stage.id) ?? { x: 0, y: 0 };
      const hostLeftWorldX = stage.xCenterMm - stage.widthMm * 0.5;
      const slotLeftX = topper.xCenterMm - topper.widthMm * 0.5 - hostLeftWorldX;
      const slotRightX = slotLeftX + topper.widthMm;
      const slotY = stage.deckLengthMm;
      const slotStart = add2({ x: slotLeftX, y: slotY }, parentNormOffset);
      const slotEnd = add2({ x: slotRightX, y: slotY }, parentNormOffset);
      const slotMid: Vec2 = { x: (slotStart.x + slotEnd.x) * 0.5, y: slotStart.y };
      const targetId = `piece-${stage.id}`;

      const mappedTopperTabs: GlueTab2D[] = builtTopper.piece.glueTabs.map((tab) => {
        const mapped: GlueTab2D = {
          ...tab,
          targetPieceId: targetId,
          slotSegment: { start: slotStart, end: slotEnd },
          slotLabelPos: slotMid,
        };
        const paths = hostPathsByPieceId.get(targetId) ?? [];
        paths.push({
          kind: 'glue-slot',
          points: [slotStart, slotEnd],
          closed: false,
          label: String(mapped.tabNumber),
        });
        hostPathsByPieceId.set(targetId, paths);
        return mapped;
      });

      resolvedPieces.push({
        ...builtTopper.piece,
        glueTabs: mappedTopperTabs,
      });
    }
  }

  // Attach hosted glue-slot paths & glueZones onto parent mechanism pieces
  const mechanismPieces: FlatPiece2D[] = resolvedPieces.map((piece) => {
    const extraPaths = hostPathsByPieceId.get(piece.id);
    const extraZones = hostZonesByPieceId.get(piece.id);
    if (!extraPaths && !extraZones) return piece;
    return {
      ...piece,
      paths: extraPaths ? [...piece.paths, ...extraPaths] : piece.paths,
      glueZones: extraZones ? [...piece.glueZones, ...extraZones] : piece.glueZones,
    };
  });

  // Pass 3: Unfold one-piece closed-base A-frame standees
  const standeePieces: FlatPiece2D[] = [];
  for (let i = 0; i < scene.standees.length; i++) {
    const standee = scene.standees[i]!;
    const built = unfoldAFrameStandeeInternal(
      standee,
      nextTabNumber,
      {
        locale,
        bleedMm,
        pieceCode: `C${i + 1}`,
      },
      scene.customAssets,
    );
    standeePieces.push(built.piece);
    nextTabNumber += built.piece.glueTabs.length;
  }

  // Pass 4: Build Stage Base piece with spine crease, decals, caption, and hosted glue zones
  const stageBasePiece = buildStageBasePiece(scene, allMechanismTabs, { locale, bleedMm });
  const allPieces: FlatPiece2D[] = [stageBasePiece, ...mechanismPieces, ...standeePieces];

  // Pass 5: 3-tier bin packing across A4 or US Letter sheets
  const sheet1Reserve =
    (options?.includeGlueOrderStrip ?? scene.document.print.includeGlueOrderStrip ?? true)
      ? SHEET1_STRIP_RESERVE_MM
      : SHEET2_FOOTER_RESERVE_MM;

  const sheets = packPiecesToSheets(allPieces, {
    pageSize,
    marginMm,
    gapMm: INTER_PIECE_GAP_MM,
    sheet1StripReserveMm: sheet1Reserve,
    sheet2FooterReserveMm: SHEET2_FOOTER_RESERVE_MM,
  });

  const totalTabs = nextTabNumber - 1;
  const glueOrderStrip = buildGlueOrderStrip(scene, allPieces);

  return {
    documentId: scene.document.id,
    pieces: allPieces,
    sheets,
    totalTabs,
    glueOrderStrip,
  };
}
