/**
 * Snap-Zone Ghosts & Craft Pro 3D Overlays
 *
 * - Snap-Zone Ghosts: translucent sage (#2e8b6f, 0.55) for valid candidates,
 *   soft coral (#df5545) for invalid, bright active/hover highlight, raycastable.
 * - Craft Pro 3D Overlays:
 *   - showGlueTabs: 45°-hatched glue tabs (pose.glueTabs3D) + circled ASCII tab numbers
 *   - showFoldLines: terracotta dash-dot mountain & teal short-dash valley 3D crease lines
 *   - showClearanceBoxes: dashed cover-edge flat-closure boundary ghost box
 *   - showCuttingMatGrid: subtle 10 mm sage cutting-mat grid on the birch desk
 */

import * as THREE from 'three';
import type {
  CompiledScene,
  SnapZoneCandidate,
  SolvedCrease3D,
  SolvedGlueTab3D,
  SolvedStandee3D,
  StagePose3D,
  Vec3,
} from '../../core/types.ts';
import { computePanelBasis, type StageTextureCache } from './textures.ts';
import type {
  DragGhostState,
  StageAssemblyGuideState,
  StageDebugOverlays,
} from './types.ts';

export interface GhostPickHit {
  readonly index: number;
  readonly candidate: SnapZoneCandidate;
}

export interface LiveDragLandingPadOptions {
  readonly centerWorldMm: Vec3;
  readonly widthMm: number;
  readonly depthMm: number;
  readonly valid: boolean;
  readonly snapped: boolean;
  /** Optional plane basis for backdrop decals (defaults to stage floor y=0). */
  readonly uAxis?: Vec3;
  readonly vAxis?: Vec3;
  readonly normal?: Vec3;
}

export interface StageOverlaysController {
  readonly root: THREE.Group;
  readonly updatePoseOverlays: (
    scene: CompiledScene | null,
    pose: StagePose3D | null,
    overlays: StageDebugOverlays,
    bookDeskDropMm?: number,
    guideState?: StageAssemblyGuideState | null,
  ) => void;
  readonly setSnapGhosts: (state: DragGhostState | null) => void;
  readonly setLiveDragLandingPad: (opts: LiveDragLandingPadOptions | null) => void;
  readonly setHoveredGhostIndex: (index: number | null) => void;
  readonly pickSnapGhost: (raycaster: THREE.Raycaster) => GhostPickHit | null;
  readonly stepAnimations: (nowMs: number) => boolean;
  readonly dispose: () => void;
}

const SAGE_HEX = '#2e8b6f';
const SAGE_BRIGHT_HEX = '#3aa685';
const CORAL_HEX = '#df5545';
const MOUNTAIN_HEX = '#c84b31';
const VALLEY_HEX = '#1f7a63';
const HINGE_HEX = '#e6a23c';

const DESK_GRID_Y = -0.17;

/** Builds explicit dashed/dash-dot 3D segment vertices so dashes look identical across WebGL2/SwiftShader. */
function appendPatternedLineSegments(
  outPositions: number[],
  start: Vec3,
  end: Vec3,
  patternMm: readonly number[],
  offsetNormal?: Vec3,
  offsetMm = 0.25,
): void {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dz = end.z - start.z;
  const totalLen = Math.hypot(dx, dy, dz);
  if (totalLen < 1e-4) return;

  const ux = dx / totalLen;
  const uy = dy / totalLen;
  const uz = dz / totalLen;

  const nx = (offsetNormal?.x ?? 0) * offsetMm;
  const ny = (offsetNormal?.y ?? 1) * offsetMm;
  const nz = (offsetNormal?.z ?? 0) * offsetMm;

  let dist = 0;
  let patIdx = 0;
  while (dist < totalLen - 1e-4) {
    const segLen = patternMm[patIdx % patternMm.length] ?? 2;
    const isDash = patIdx % 2 === 0;
    const nextDist = Math.min(totalLen, dist + segLen);
    if (isDash && nextDist - dist > 0.05) {
      outPositions.push(
        start.x + ux * dist + nx,
        start.y + uy * dist + ny,
        start.z + uz * dist + nz,
        start.x + ux * nextDist + nx,
        start.y + uy * nextDist + ny,
        start.z + uz * nextDist + nz,
      );
    }
    dist = nextDist;
    patIdx += 1;
  }
}

function buildGlueTabPolygonGeometry(tab: SolvedGlueTab3D): THREE.BufferGeometry | null {
  if (tab.vertices.length < 3) return null;
  const basis = computePanelBasis(tab.vertices, tab.normal);
  const contour: THREE.Vector2[] = [];
  const contourIndices: number[] = [];

  for (let i = 0; i < basis.localVertices.length; i += 1) {
    const v = basis.localVertices[i];
    if (!v) continue;
    const prev = contour[contour.length - 1];
    if (prev && Math.hypot(v.x - prev.x, v.y - prev.y) < 1e-4) continue;
    contour.push(new THREE.Vector2(v.x, v.y));
    contourIndices.push(i);
  }
  if (contour.length < 3) return null;

  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  if (tris.length === 0) return null;

  const positions: number[] = [];
  const uvs: number[] = [];
  const n = basis.normal;
  const off = 0.24;

  for (let i = 0; i < tris.length; i += 1) {
    const tri = tris[i];
    if (!tri) continue;
    const ia = tri[0];
    const ib = tri[1];
    const ic = tri[2];
    if (ia === undefined || ib === undefined || ic === undefined) continue;

    const oa = contourIndices[ia];
    const ob = contourIndices[ib];
    const oc = contourIndices[ic];
    if (oa === undefined || ob === undefined || oc === undefined) continue;

    for (const origIdx of [oa, ob, oc]) {
      const v = tab.vertices[origIdx];
      const lv = basis.localVertices[origIdx];
      if (!v || !lv) continue;
      positions.push(v.x + n.x * off, v.y + n.y * off, v.z + n.z * off);
      uvs.push(lv.x / 16, lv.y / 16);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a translucent two-wing sage highlight ribbon hugging both baseFront and baseBack
 * along the stage center spine so Step 1's valley fold reads clearly at any angle (0°..180°).
 */
function buildStageSpineHighlightBandGeometry(
  pose: StagePose3D,
  start: Vec3,
  end: Vec3,
): THREE.BufferGeometry {
  const halfBandMm = 3.8;
  const liftMm = 0.26;

  const nF = pose.baseFront.normal;
  const x0 = Math.min(start.x, end.x);
  const x1 = Math.max(start.x, end.x);

  // Front strip along uF = (0, 0, +1)
  const fY = liftMm * nF.y;
  const f0: Vec3 = { x: x0, y: fY, z: 0 };
  const f1: Vec3 = { x: x1, y: fY, z: 0 };
  const f2: Vec3 = { x: x1, y: fY, z: halfBandMm };
  const f3: Vec3 = { x: x0, y: fY, z: halfBandMm };

  // Back strip along baseBack uB direction lifted along baseBack.normal
  const backVerts = pose.baseBack.vertices;
  const bv0 = backVerts[0];
  const bv3 = backVerts[3];
  let uBx = 0;
  let uBy = 1;
  let uBz = 0;
  if (bv0 && bv3) {
    const dx = bv3.x - bv0.x;
    const dy = bv3.y - bv0.y;
    const dz = bv3.z - bv0.z;
    const len = Math.hypot(dx, dy, dz);
    if (len > 1e-5) {
      uBx = dx / len;
      uBy = dy / len;
      uBz = dz / len;
    }
  }
  const nB = pose.baseBack.normal;
  const backOriginY = bv0?.y ?? start.y;
  const bBaseY = backOriginY + nB.y * liftMm;
  const bBaseZ = nB.z * liftMm;

  const b0: Vec3 = { x: x0, y: bBaseY, z: bBaseZ };
  const b1: Vec3 = { x: x1, y: bBaseY, z: bBaseZ };
  const b2: Vec3 = {
    x: x1 + uBx * halfBandMm,
    y: bBaseY + uBy * halfBandMm,
    z: bBaseZ + uBz * halfBandMm,
  };
  const b3: Vec3 = {
    x: x0 + uBx * halfBandMm,
    y: bBaseY + uBy * halfBandMm,
    z: bBaseZ + uBz * halfBandMm,
  };

  const positions = new Float32Array([
    f0.x, f0.y, f0.z,
    f1.x, f1.y, f1.z,
    f2.x, f2.y, f2.z,
    f0.x, f0.y, f0.z,
    f2.x, f2.y, f2.z,
    f3.x, f3.y, f3.z,

    b0.x, b0.y, b0.z,
    b1.x, b1.y, b1.z,
    b2.x, b2.y, b2.z,
    b0.x, b0.y, b0.z,
    b2.x, b2.y, b2.z,
    b3.x, b3.y, b3.z,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Derives A-frame top mountain fold and front/back floor valley folds directly from
 * SolvedStandee3D panels when standees do not emit entries into pose.allCreases.
 */
function appendStandeeFallbackCreases(
  standee: SolvedStandee3D,
  mountainPos: number[],
  valleyPos: number[],
): void {
  const upNormal: Vec3 = { x: 0, y: 1, z: 0 };
  const baseVerts = standee.basePanel.vertices;

  // Base horizontal axis eX from front base edge (v1 -> v2)
  let eXx = 1;
  let eXy = 0;
  let eXz = 0;
  if (baseVerts.length >= 4) {
    const v0 = baseVerts[0];
    const v1 = baseVerts[1];
    const v2 = baseVerts[2];
    const v3 = baseVerts[3];
    if (v1 && v2) {
      appendPatternedLineSegments(valleyPos, v1, v2, [2.2, 2.2], upNormal, 0.35);
      const dx = v2.x - v1.x;
      const dy = v2.y - v1.y;
      const dz = v2.z - v1.z;
      const len = Math.hypot(dx, dy, dz);
      if (len > 1e-4) {
        eXx = dx / len;
        eXy = dy / len;
        eXz = dz / len;
      }
    }
    if (v0 && v3) {
      appendPatternedLineSegments(valleyPos, v0, v3, [2.2, 2.2], upNormal, 0.35);
    }
  }

  // Top mountain fold across the highest bridge vertices of frontPanel
  const frontVerts = standee.frontPanel.vertices;
  if (frontVerts.length < 2) return;

  let maxY = -Infinity;
  for (let i = 0; i < frontVerts.length; i += 1) {
    const v = frontVerts[i];
    if (v && v.y > maxY) maxY = v.y;
  }
  if (!Number.isFinite(maxY)) return;

  let minProj = Infinity;
  let maxProj = -Infinity;
  let topA: Vec3 | null = null;
  let topB: Vec3 | null = null;

  for (let i = 0; i < frontVerts.length; i += 1) {
    const v = frontVerts[i];
    if (!v || v.y < maxY - 0.6) continue;
    const proj = v.x * eXx + v.y * eXy + v.z * eXz;
    if (proj < minProj) {
      minProj = proj;
      topA = v;
    }
    if (proj > maxProj) {
      maxProj = proj;
      topB = v;
    }
  }

  if (!topA || !topB) return;

  const span = Math.hypot(topB.x - topA.x, topB.y - topA.y, topB.z - topA.z);
  if (span >= 2.0) {
    appendPatternedLineSegments(mountainPos, topA, topB, [4.5, 1.6, 1.1, 1.6], upNormal, 0.45);
  } else {
    const halfFallback = 5.0;
    const pStart: Vec3 = {
      x: topA.x - eXx * halfFallback,
      y: topA.y - eXy * halfFallback,
      z: topA.z - eXz * halfFallback,
    };
    const pEnd: Vec3 = {
      x: topA.x + eXx * halfFallback,
      y: topA.y + eXy * halfFallback,
      z: topA.z + eXz * halfFallback,
    };
    appendPatternedLineSegments(mountainPos, pStart, pEnd, [4.5, 1.6, 1.1, 1.6], upNormal, 0.45);
  }
}

interface GhostEntry {
  readonly index: number;
  readonly candidate: SnapZoneCandidate;
  readonly group: THREE.Group;
  readonly baseY: number;
  readonly bodyMat: THREE.MeshStandardMaterial;
  readonly padMat: THREE.MeshBasicMaterial;
  readonly ringMat: THREE.LineBasicMaterial;
}

export function createStageOverlays(
  textureCache: StageTextureCache,
): StageOverlaysController {
  const root = new THREE.Group();
  root.name = 'foldorio-overlays-root';

  const ghostsGroup = new THREE.Group();
  ghostsGroup.name = 'snap-zone-ghosts';
  root.add(ghostsGroup);

  const debugGroup = new THREE.Group();
  debugGroup.name = 'craft-pro-overlays';
  root.add(debugGroup);

  const gridGroup = new THREE.Group();
  gridGroup.name = 'cutting-mat-grid';
  root.add(gridGroup);

  // Reusable zero-allocation Live Drag Landing Pad Ghost (R7)
  const dragPadGroup = new THREE.Group();
  dragPadGroup.name = 'live-drag-landing-pad';
  dragPadGroup.visible = false;
  root.add(dragPadGroup);

  const dragPadGeo = new THREE.PlaneGeometry(1, 1);
  const dragPadMat = new THREE.MeshBasicMaterial({
    color: SAGE_HEX,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const dragPadMesh = new THREE.Mesh(dragPadGeo, dragPadMat);
  dragPadMesh.renderOrder = 8;
  dragPadGroup.add(dragPadMesh);

  const dragPadRingGeo = new THREE.BufferGeometry();
  dragPadRingGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [-0.5, -0.5, 0.05, 0.5, -0.5, 0.05, 0.5, 0.5, 0.05, -0.5, 0.5, 0.05],
      3,
    ),
  );
  const dragPadRingMat = new THREE.LineBasicMaterial({
    color: SAGE_HEX,
    transparent: true,
    opacity: 0.94,
    depthTest: true,
  });
  const dragPadRing = new THREE.LineLoop(dragPadRingGeo, dragPadRingMat);
  dragPadRing.renderOrder = 9;
  dragPadGroup.add(dragPadRing);

  const tmpPadBasisMatrix = new THREE.Matrix4();
  const tmpPadU = new THREE.Vector3();
  const tmpPadV = new THREE.Vector3();
  const tmpPadN = new THREE.Vector3();

  let ghostState: DragGhostState | null = null;
  let hoveredGhostIndex: number | null = null;
  let ghostEntries: GhostEntry[] = [];
  let ghostPickMeshes: THREE.Object3D[] = [];
  let ghostGeos: THREE.BufferGeometry[] = [];
  let ghostMats: THREE.Material[] = [];

  let debugGeos: THREE.BufferGeometry[] = [];
  let debugMats: THREE.Material[] = [];

  let gridBuiltKey = '';
  let gridGeos: THREE.BufferGeometry[] = [];
  let gridMats: THREE.Material[] = [];

  const clearGhosts = (): void => {
    while (ghostsGroup.children.length > 0) {
      const ch = ghostsGroup.children[0];
      if (ch) ghostsGroup.remove(ch);
    }
    for (let i = 0; i < ghostGeos.length; i += 1) ghostGeos[i]?.dispose();
    for (let i = 0; i < ghostMats.length; i += 1) ghostMats[i]?.dispose();
    ghostGeos = [];
    ghostMats = [];
    ghostEntries = [];
    ghostPickMeshes = [];
  };

  const clearDebug = (): void => {
    while (debugGroup.children.length > 0) {
      const ch = debugGroup.children[0];
      if (ch) debugGroup.remove(ch);
    }
    for (let i = 0; i < debugGeos.length; i += 1) debugGeos[i]?.dispose();
    for (let i = 0; i < debugMats.length; i += 1) debugMats[i]?.dispose();
    debugGeos = [];
    debugMats = [];
  };

  const clearGrid = (): void => {
    while (gridGroup.children.length > 0) {
      const ch = gridGroup.children[0];
      if (ch) gridGroup.remove(ch);
    }
    for (let i = 0; i < gridGeos.length; i += 1) gridGeos[i]?.dispose();
    for (let i = 0; i < gridMats.length; i += 1) gridMats[i]?.dispose();
    gridGeos = [];
    gridMats = [];
    gridBuiltKey = '';
  };

  const applyGhostHighlightStyles = (): void => {
    const activeIdx = hoveredGhostIndex ?? ghostState?.activeCandidateIndex ?? null;
    for (let i = 0; i < ghostEntries.length; i += 1) {
      const entry = ghostEntries[i];
      if (!entry) continue;
      const isHighlighted = activeIdx === entry.index;
      if (entry.candidate.valid) {
        entry.bodyMat.color.set(isHighlighted ? SAGE_BRIGHT_HEX : SAGE_HEX);
        entry.bodyMat.opacity = isHighlighted ? 0.72 : 0.55;
        entry.padMat.color.set(isHighlighted ? SAGE_BRIGHT_HEX : SAGE_HEX);
        entry.padMat.opacity = isHighlighted ? 0.45 : 0.24;
        entry.ringMat.color.set(isHighlighted ? '#ffffff' : SAGE_HEX);
        entry.ringMat.opacity = isHighlighted ? 1.0 : 0.85;
      } else {
        entry.bodyMat.color.set(CORAL_HEX);
        entry.bodyMat.opacity = isHighlighted ? 0.58 : 0.38;
        entry.padMat.color.set(CORAL_HEX);
        entry.padMat.opacity = isHighlighted ? 0.36 : 0.2;
        entry.ringMat.color.set(CORAL_HEX);
        entry.ringMat.opacity = isHighlighted ? 0.95 : 0.7;
      }
    }
  };

  const setSnapGhosts = (state: DragGhostState | null): void => {
    ghostState = state;
    hoveredGhostIndex = null;
    clearGhosts();
    if (!state || state.candidates.length === 0) return;

    for (let i = 0; i < state.candidates.length; i += 1) {
      const candidate = state.candidates[i];
      if (!candidate) continue;

      const w = Math.max(candidate.previewSizeMm.widthMm, 10);
      const h = Math.max(candidate.previewSizeMm.heightMm, 4);
      const d = Math.max(candidate.previewSizeMm.depthMm, 6);
      const center = candidate.previewCenterWorldMm;

      const group = new THREE.Group();
      const baseY = center.y;
      group.position.set(center.x, baseY, center.z);

      // Translucent ghost silhouette volume
      const bodyGeo = new THREE.BoxGeometry(w, h, d);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: candidate.valid ? SAGE_HEX : CORAL_HEX,
        transparent: true,
        opacity: candidate.valid ? 0.55 : 0.38,
        roughness: 0.7,
        metalness: 0.0,
        depthWrite: false,
      });
      ghostGeos.push(bodyGeo);
      ghostMats.push(bodyMat);

      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.position.set(0, h * 0.5 + 0.4, 0);
      bodyMesh.renderOrder = 8;
      bodyMesh.userData.snapCandidateIndex = i;
      group.add(bodyMesh);
      ghostPickMeshes.push(bodyMesh);

      // Floor landing pad + crisp perimeter ring
      const padGeo = new THREE.PlaneGeometry(w + 3, d + 3);
      const padMat = new THREE.MeshBasicMaterial({
        color: candidate.valid ? SAGE_HEX : CORAL_HEX,
        transparent: true,
        opacity: candidate.valid ? 0.24 : 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      ghostGeos.push(padGeo);
      ghostMats.push(padMat);

      const padMesh = new THREE.Mesh(padGeo, padMat);
      padMesh.rotation.x = -Math.PI / 2;
      padMesh.position.set(0, 0.32, 0);
      padMesh.renderOrder = 7;
      padMesh.userData.snapCandidateIndex = i;
      group.add(padMesh);
      ghostPickMeshes.push(padMesh);

      const ringGeo = new THREE.EdgesGeometry(bodyGeo);
      const ringMat = new THREE.LineBasicMaterial({
        color: candidate.valid ? SAGE_HEX : CORAL_HEX,
        transparent: true,
        opacity: 0.85,
      });
      ghostGeos.push(ringGeo);
      ghostMats.push(ringMat);

      const ringLine = new THREE.LineSegments(ringGeo, ringMat);
      ringLine.position.set(0, h * 0.5 + 0.4, 0);
      ringLine.renderOrder = 9;
      group.add(ringLine);

      ghostsGroup.add(group);
      ghostEntries.push({
        index: i,
        candidate,
        group,
        baseY,
        bodyMat,
        padMat,
        ringMat,
      });
    }

    applyGhostHighlightStyles();
  };

  const setHoveredGhostIndex = (index: number | null): void => {
    if (hoveredGhostIndex === index) return;
    hoveredGhostIndex = index;
    applyGhostHighlightStyles();
  };

  const setLiveDragLandingPad = (opts: LiveDragLandingPadOptions | null): void => {
    if (!opts) {
      dragPadGroup.visible = false;
      return;
    }

    const w = Math.max(opts.widthMm + 3, 10);
    const d = Math.max(opts.depthMm + 3, 8);
    const lift = 0.28;

    if (opts.uAxis && opts.vAxis && opts.normal) {
      tmpPadU.set(opts.uAxis.x, opts.uAxis.y, opts.uAxis.z).normalize();
      tmpPadV.set(opts.vAxis.x, opts.vAxis.y, opts.vAxis.z).normalize();
      tmpPadN.set(opts.normal.x, opts.normal.y, opts.normal.z).normalize();
      tmpPadBasisMatrix.makeBasis(tmpPadU, tmpPadV, tmpPadN);
      dragPadGroup.quaternion.setFromRotationMatrix(tmpPadBasisMatrix);
      dragPadGroup.position.set(
        opts.centerWorldMm.x + tmpPadN.x * lift,
        opts.centerWorldMm.y + tmpPadN.y * lift,
        opts.centerWorldMm.z + tmpPadN.z * lift,
      );
    } else {
      // Horizontal floor plane (normal = +Y)
      dragPadGroup.rotation.set(-Math.PI / 2, 0, 0);
      dragPadGroup.position.set(opts.centerWorldMm.x, lift, opts.centerWorldMm.z);
    }

    dragPadMesh.scale.set(w, d, 1);
    dragPadRing.scale.set(w, d, 1);

    if (opts.valid) {
      dragPadMat.color.set(opts.snapped ? SAGE_BRIGHT_HEX : SAGE_HEX);
      dragPadMat.opacity = opts.snapped ? 0.36 : 0.26;
      dragPadRingMat.color.set(opts.snapped ? SAGE_BRIGHT_HEX : SAGE_HEX);
      dragPadRingMat.opacity = 0.94;
    } else {
      dragPadMat.color.set(CORAL_HEX);
      dragPadMat.opacity = 0.34;
      dragPadRingMat.color.set(CORAL_HEX);
      dragPadRingMat.opacity = 0.96;
    }

    dragPadGroup.visible = true;
  };

  const pickSnapGhost = (raycaster: THREE.Raycaster): GhostPickHit | null => {
    if (!ghostState || ghostPickMeshes.length === 0) return null;
    const hits = raycaster.intersectObjects(ghostPickMeshes, false);
    const first = hits[0];
    if (!first) return null;
    const idx = first.object.userData.snapCandidateIndex as number | undefined;
    if (idx === undefined) return null;
    const candidate = ghostState.candidates[idx];
    if (!candidate) return null;
    return { index: idx, candidate };
  };

  const ensureCuttingMatGrid = (visible: boolean, stageWidthMm: number, stageHeightMm: number): void => {
    gridGroup.visible = visible;
    if (!visible) return;

    const halfW = Math.ceil((stageWidthMm * 0.5 + 70) / 10) * 10;
    const halfD = Math.ceil((stageHeightMm * 0.5 + 60) / 10) * 10;
    const key = `${halfW}x${halfD}`;
    if (gridBuiltKey === key) return;

    clearGrid();
    gridBuiltKey = key;

    const minorPos: number[] = [];
    const majorPos: number[] = [];

    for (let x = -halfW; x <= halfW; x += 10) {
      const target = x % 50 === 0 ? majorPos : minorPos;
      target.push(x, DESK_GRID_Y, -halfD + 20, x, DESK_GRID_Y, halfD + 40);
    }
    for (let z = -halfD + 20; z <= halfD + 40; z += 10) {
      const target = z % 50 === 0 ? majorPos : minorPos;
      target.push(-halfW, DESK_GRID_Y, z, halfW, DESK_GRID_Y, z);
    }

    if (minorPos.length > 0) {
      const minorGeo = new THREE.BufferGeometry();
      minorGeo.setAttribute('position', new THREE.Float32BufferAttribute(minorPos, 3));
      const minorMat = new THREE.LineBasicMaterial({
        color: SAGE_HEX,
        transparent: true,
        opacity: 0.16,
      });
      gridGeos.push(minorGeo);
      gridMats.push(minorMat);
      gridGroup.add(new THREE.LineSegments(minorGeo, minorMat));
    }

    if (majorPos.length > 0) {
      const majorGeo = new THREE.BufferGeometry();
      majorGeo.setAttribute('position', new THREE.Float32BufferAttribute(majorPos, 3));
      const majorMat = new THREE.LineBasicMaterial({
        color: SAGE_HEX,
        transparent: true,
        opacity: 0.34,
      });
      gridGeos.push(majorGeo);
      gridMats.push(majorMat);
      gridGroup.add(new THREE.LineSegments(majorGeo, majorMat));
    }
  };

  const updatePoseOverlays = (
    scene: CompiledScene | null,
    pose: StagePose3D | null,
    overlays: StageDebugOverlays,
    bookDeskDropMm = 0,
    guideState: StageAssemblyGuideState | null = null,
  ): void => {
    clearDebug();

    const stageW = scene?.document.stage.widthMm ?? 180;
    const stageH = scene?.document.stage.heightMm ?? 126;
    ensureCuttingMatGrid(overlays.showCuttingMatGrid, stageW, stageH);
    gridGroup.position.y = -Math.max(0, bookDeskDropMm);

    if (!pose) return;

    const renderGlueTabs = (
      tabs: readonly SolvedGlueTab3D[],
      badgeScale: number,
      badgeRenderOrder: number,
    ): void => {
      if (tabs.length === 0) return;
      const hatchTex = textureCache.getGlueTabHatch();
      const tabMat = new THREE.MeshBasicMaterial({
        map: hatchTex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      debugMats.push(tabMat);

      const borderPositions: number[] = [];

      for (let i = 0; i < tabs.length; i += 1) {
        const tab = tabs[i];
        if (!tab) continue;
        const geo = buildGlueTabPolygonGeometry(tab);
        if (geo) {
          debugGeos.push(geo);
          const mesh = new THREE.Mesh(geo, tabMat);
          mesh.renderOrder = 10;
          debugGroup.add(mesh);
        }

        // Dashed tab outline
        for (let j = 0; j < tab.vertices.length; j += 1) {
          const a = tab.vertices[j];
          const b = tab.vertices[(j + 1) % tab.vertices.length];
          if (!a || !b) continue;
          appendPatternedLineSegments(borderPositions, a, b, [2.0, 1.5], tab.normal, 0.28);
        }

        // Circled ASCII tab number sprite badge
        const badgeTex = textureCache.getTabBadge(tab.tabNumber);
        const spriteMat = new THREE.SpriteMaterial({
          map: badgeTex,
          transparent: true,
          depthTest: false,
        });
        debugMats.push(spriteMat);
        const sprite = new THREE.Sprite(spriteMat);
        sprite.position.set(
          tab.labelPosWorldMm.x + tab.normal.x * 1.4,
          tab.labelPosWorldMm.y + tab.normal.y * 1.4,
          tab.labelPosWorldMm.z + tab.normal.z * 1.4,
        );
        sprite.scale.set(badgeScale, badgeScale, 1);
        sprite.renderOrder = badgeRenderOrder;
        debugGroup.add(sprite);
      }

      if (borderPositions.length > 0) {
        const borderGeo = new THREE.BufferGeometry();
        borderGeo.setAttribute('position', new THREE.Float32BufferAttribute(borderPositions, 3));
        const borderMat = new THREE.LineBasicMaterial({
          color: SAGE_HEX,
          transparent: true,
          opacity: 0.85,
        });
        debugGeos.push(borderGeo);
        debugMats.push(borderMat);
        const lines = new THREE.LineSegments(borderGeo, borderMat);
        lines.renderOrder = 11;
        debugGroup.add(lines);
      }
    };

    const addCreaseSet = (positions: number[], color: string, renderOrder = 12): void => {
      if (positions.length === 0) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.96,
        depthTest: false,
      });
      debugGeos.push(geo);
      debugMats.push(mat);
      const segs = new THREE.LineSegments(geo, mat);
      segs.renderOrder = renderOrder;
      debugGroup.add(segs);
    };

    const appendCreaseList = (
      creases: readonly SolvedCrease3D[],
      mountainPos: number[],
      valleyPos: number[],
      hingePos: number[],
    ): void => {
      for (let i = 0; i < creases.length; i += 1) {
        const c = creases[i];
        if (!c) continue;
        if (c.kind === 'mountain') {
          appendPatternedLineSegments(mountainPos, c.start, c.end, [5.0, 1.8, 1.2, 1.8], c.normal, 0.35);
        } else if (c.kind === 'valley') {
          appendPatternedLineSegments(valleyPos, c.start, c.end, [2.2, 2.2], c.normal, 0.35);
        } else {
          appendPatternedLineSegments(hingePos, c.start, c.end, [3.2, 2.0], c.normal, 0.35);
        }
      }
    };

    if (guideState !== null) {
      // Interactive 3D Build Guide Overlays (always active regardless of Craft Pro toggles)
      if (guideState.kind === 'stage-base') {
        const spineCrease = pose.allCreases.find(
          (c) => c.mechanismId === 'stage-base' || c.id === 'stage-spine',
        );
        const start: Vec3 = spineCrease
          ? spineCrease.start
          : { x: -stageW * 0.5, y: 0.38, z: 0 };
        const end: Vec3 = spineCrease
          ? spineCrease.end
          : { x: stageW * 0.5, y: 0.38, z: 0 };
        const normal: Vec3 = spineCrease?.normal ?? { x: 0, y: 1, z: 0 };
        const offsetMm = spineCrease ? 0.38 : 0;

        // Soft translucent sage highlight band along the spine
        const bandGeo = buildStageSpineHighlightBandGeometry(pose, start, end);
        const bandMat = new THREE.MeshBasicMaterial({
          color: SAGE_HEX,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        });
        debugGeos.push(bandGeo);
        debugMats.push(bandMat);
        const bandMesh = new THREE.Mesh(bandGeo, bandMat);
        bandMesh.renderOrder = 10;
        debugGroup.add(bandMesh);

        // Crisp teal dashed valley fold line along the spine
        const spineValleyPos: number[] = [];
        appendPatternedLineSegments(spineValleyPos, start, end, [2.8, 2.0], normal, offsetMm);
        addCreaseSet(spineValleyPos, VALLEY_HEX, 13);
      } else if (guideState.kind === 'mechanism') {
        const activeId = guideState.activeMechanismId;
        if (pose.glueTabs3D && pose.glueTabs3D.length > 0) {
          const activeTabs = pose.glueTabs3D.filter(
            (tab) =>
              (activeId !== null && tab.mechanismId === activeId) ||
              guideState.activeTabNumbers.includes(tab.tabNumber),
          );
          renderGlueTabs(activeTabs, 7.4, 15);
        }

        if (activeId !== null && pose.allCreases.length > 0) {
          const activeCreases = pose.allCreases.filter((c) => c.mechanismId === activeId);
          const mountainPos: number[] = [];
          const valleyPos: number[] = [];
          const hingePos: number[] = [];
          appendCreaseList(activeCreases, mountainPos, valleyPos, hingePos);
          addCreaseSet(mountainPos, MOUNTAIN_HEX, 12);
          addCreaseSet(valleyPos, VALLEY_HEX, 12);
          addCreaseSet(hingePos, HINGE_HEX, 12);
        }
      } else if (guideState.kind === 'standees') {
        const activeStandeeSet = new Set(guideState.activeStandeeIds);

        if (pose.glueTabs3D && pose.glueTabs3D.length > 0) {
          const standeeTabs = pose.glueTabs3D.filter(
            (tab) =>
              activeStandeeSet.has(tab.mechanismId) ||
              guideState.activeTabNumbers.includes(tab.tabNumber),
          );
          renderGlueTabs(standeeTabs, 7.4, 15);
        }

        const mountainPos: number[] = [];
        const valleyPos: number[] = [];
        const hingePos: number[] = [];
        const standeesWithCreases = new Set<string>();

        for (let i = 0; i < pose.allCreases.length; i += 1) {
          const c = pose.allCreases[i];
          if (!c || !activeStandeeSet.has(c.mechanismId)) continue;
          standeesWithCreases.add(c.mechanismId);
          appendCreaseList([c], mountainPos, valleyPos, hingePos);
        }

        for (let i = 0; i < pose.standees.length; i += 1) {
          const st = pose.standees[i];
          if (!st || !activeStandeeSet.has(st.standeeId)) continue;
          if (!standeesWithCreases.has(st.standeeId)) {
            appendStandeeFallbackCreases(st, mountainPos, valleyPos);
          }
        }

        addCreaseSet(mountainPos, MOUNTAIN_HEX, 12);
        addCreaseSet(valleyPos, VALLEY_HEX, 12);
        addCreaseSet(hingePos, HINGE_HEX, 12);
      }
    } else {
      // 1. Craft Pro: 45°-hatched Glue Tabs + Circled WinAnsi ASCII Numbers
      if (overlays.showGlueTabs && pose.glueTabs3D && pose.glueTabs3D.length > 0) {
        renderGlueTabs(pose.glueTabs3D, 6.2, 14);
      }

      // 2. Craft Pro: Color-Coded 3D Mountain (Dash-Dot) & Valley (Short-Dash) Crease Lines
      if (overlays.showFoldLines && pose.allCreases.length > 0) {
        const mountainPos: number[] = [];
        const valleyPos: number[] = [];
        const hingePos: number[] = [];
        appendCreaseList(pose.allCreases, mountainPos, valleyPos, hingePos);
        addCreaseSet(mountainPos, MOUNTAIN_HEX, 12);
        addCreaseSet(valleyPos, VALLEY_HEX, 12);
        addCreaseSet(hingePos, HINGE_HEX, 12);
      }
    }

    // 3. Craft Pro: Flat-Closure Cover-Edge Clearance Envelope Ghost Box
    if (overlays.showClearanceBoxes && scene) {
      const halfW = stageW * 0.5;
      const halfD = stageH * 0.5;
      const margin = scene.document.stage.edgeMarginMm;
      const safeHalfW = Math.max(halfW - margin, 10);
      const safeMaxZ = Math.max(halfD - margin, 10);

      // Compute highest mechanism point for visual enclosure height
      let envelopeHeight = Math.max(halfD * 0.85, 42);
      let protrudes = false;

      for (let i = 0; i < pose.mechanisms.length; i += 1) {
        const m = pose.mechanisms[i];
        if (!m) continue;
        const bb = m.boundingBox;
        if (bb.maxY > envelopeHeight) envelopeHeight = bb.maxY + 2;
        if (
          bb.minX < -halfW - 0.1 ||
          bb.maxX > halfW + 0.1 ||
          (pose.angleDeg <= 5 && (bb.minZ < -0.5 || bb.maxZ > halfD + 0.1))
        ) {
          protrudes = true;
        }
      }

      const corners: readonly Vec3[] = [
        { x: -halfW, y: 0.2, z: 0 },
        { x: halfW, y: 0.2, z: 0 },
        { x: halfW, y: 0.2, z: halfD },
        { x: -halfW, y: 0.2, z: halfD },
        { x: -halfW, y: envelopeHeight, z: 0 },
        { x: halfW, y: envelopeHeight, z: 0 },
        { x: halfW, y: envelopeHeight, z: halfD },
        { x: -halfW, y: envelopeHeight, z: halfD },
      ];

      const edges: readonly [number, number][] = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];

      const boxPos: number[] = [];
      for (let i = 0; i < edges.length; i += 1) {
        const e = edges[i];
        if (!e) continue;
        const a = corners[e[0]];
        const b = corners[e[1]];
        if (!a || !b) continue;
        appendPatternedLineSegments(boxPos, a, b, [4.0, 2.5], { x: 0, y: 0, z: 0 }, 0);
      }

      const boxGeo = new THREE.BufferGeometry();
      boxGeo.setAttribute('position', new THREE.Float32BufferAttribute(boxPos, 3));
      const boxMat = new THREE.LineBasicMaterial({
        color: protrudes ? CORAL_HEX : SAGE_HEX,
        transparent: true,
        opacity: protrudes ? 0.92 : 0.65,
      });
      debugGeos.push(boxGeo);
      debugMats.push(boxMat);
      const boxLines = new THREE.LineSegments(boxGeo, boxMat);
      boxLines.renderOrder = 11;
      debugGroup.add(boxLines);

      // Inner safe-margin floor rectangle
      const safeCorners: readonly Vec3[] = [
        { x: -safeHalfW, y: 0.35, z: margin },
        { x: safeHalfW, y: 0.35, z: margin },
        { x: safeHalfW, y: 0.35, z: safeMaxZ },
        { x: -safeHalfW, y: 0.35, z: safeMaxZ },
      ];
      const safePos: number[] = [];
      for (let i = 0; i < 4; i += 1) {
        const a = safeCorners[i];
        const b = safeCorners[(i + 1) % 4];
        if (!a || !b) continue;
        appendPatternedLineSegments(safePos, a, b, [2.5, 2.5], { x: 0, y: 0, z: 0 }, 0);
      }
      const safeGeo = new THREE.BufferGeometry();
      safeGeo.setAttribute('position', new THREE.Float32BufferAttribute(safePos, 3));
      const safeMat = new THREE.LineBasicMaterial({
        color: protrudes ? CORAL_HEX : '#e6a23c',
        transparent: true,
        opacity: 0.72,
      });
      debugGeos.push(safeGeo);
      debugMats.push(safeMat);
      const safeLines = new THREE.LineSegments(safeGeo, safeMat);
      safeLines.renderOrder = 11;
      debugGroup.add(safeLines);
    }
  };

  const stepAnimations = (nowMs: number): boolean => {
    if (ghostEntries.length === 0) return false;
    const activeIdx = hoveredGhostIndex ?? ghostState?.activeCandidateIndex ?? null;
    for (let i = 0; i < ghostEntries.length; i += 1) {
      const entry = ghostEntries[i];
      if (!entry) continue;
      if (entry.index === activeIdx) {
        const bob = Math.sin(nowMs * 0.006) * 0.9;
        entry.group.position.y = entry.baseY + 0.9 + bob;
      } else {
        entry.group.position.y = entry.baseY;
      }
    }
    return true;
  };

  const dispose = (): void => {
    clearGhosts();
    clearDebug();
    clearGrid();
    dragPadGeo.dispose();
    dragPadMat.dispose();
    dragPadRingGeo.dispose();
    dragPadRingMat.dispose();
  };

  return {
    root,
    updatePoseOverlays,
    setSnapGhosts,
    setLiveDragLandingPad,
    setHoveredGhostIndex,
    pickSnapGhost,
    stepAnimations,
    dispose,
  };
}
