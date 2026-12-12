/**
 * Stage 3D Mesh Builder & Animator (Pooled / Cleanly Disposed)
 *
 * Renders StagePose3D:
 * - baseFront & baseBack with physical cardstock thickness, outer cover color, and decals
 * - Pop-up panels (v-fold, parallel-stage, stage-crest, cross-bridge) grouped in persistent
 *   `itemGroupsById` keyed by `ownerObjectId ?? mechanismId` (zero rebuild on select/drag/resize)
 * - Closed-base A-frame standees gliding smoothly to the front craft tray as trayProgress -> 1
 * - Free-placed, selectable, draggable, resizable bilingual 3D SceneCaption plaque (R17)
 * - 60fps live drag transform (`y + 0.8 mm` lift, floating decal quad) & live resize scale
 *   with 140 ms ease-out spring-back on cancel/invalid drop (R7, R8)
 * - Sage (#2e8b6f) selection highlight, pulsing coral (#df5545) collision halo + ±2 mm wobble,
 *   and 140 ms damped paper-pop spring animation on pulsePlacement()
 */

import * as THREE from 'three';
import { SCENE_CAPTION_TARGET_ID } from '../../core/types.ts';
import type {
  CompiledScene,
  PrintColorMode,
  SolvedCaption3D,
  SolvedDecal3D,
  SolvedPanel3D,
  StagePose3D,
  Vec2,
  Vec3,
} from '../../core/types.ts';
import {
  computePanelBasis,
  createFloatingDecalTexture,
  createSoftEllipseShadowTexture,
  projectPointToBasis,
  type PanelProjectionBasis,
  type StageTextureCache,
} from './textures.ts';
import type { StageSelectionHit } from './types.ts';

interface ItemGroupEntry {
  readonly id: string;
  readonly kind: 'object' | 'standee';
  readonly group: THREE.Group;
  readonly pivot: THREE.Vector3;
  readonly localBounds: THREE.Box3;
  readonly frontMaterials: THREE.MeshStandardMaterial[];
  readonly selectionOutlines: THREE.LineLoop[];
  readonly selectionOutlineMat: THREE.LineBasicMaterial;
  readonly invalidOutlineMaterials: THREE.LineBasicMaterial[];
}

interface CaptionVisualState {
  readonly group: THREE.Group;
  readonly mesh: THREE.Mesh;
  readonly outline: THREE.LineLoop;
  readonly placement: 'front-apron' | 'backdrop-header';
  readonly restCenterWorld: THREE.Vector3;
  readonly restQuat: THREE.Quaternion;
  readonly restUAxis: Vec3;
  readonly restVAxis: Vec3;
  readonly restNormal: Vec3;
  readonly widthMm: number;
  readonly heightMm: number;
}

interface LiveDragTransform {
  readonly id: string;
  dx: number;
  dy: number;
  dz: number;
}

interface LiveResizeTransform {
  readonly id: string;
  sx: number;
  sy: number;
  sz: number;
  pivotWorld: THREE.Vector3;
}

interface DragSpringBack {
  readonly id: string;
  readonly startMs: number;
  readonly fromDx: number;
  readonly fromDy: number;
  readonly fromDz: number;
}

interface ResizeSpringBack {
  readonly id: string;
  readonly startMs: number;
  readonly fromSx: number;
  readonly fromSy: number;
  readonly fromSz: number;
  readonly pivotWorld: THREE.Vector3;
}

interface FloatingDecalOverlay {
  readonly decalId: string;
  readonly target: 'stage-floor' | 'stage-backdrop';
  readonly group: THREE.Group;
  readonly centerWorld: THREE.Vector3;
  readonly normal: THREE.Vector3;
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.MeshBasicMaterial;
  readonly texture: THREE.CanvasTexture;
  readonly borderGeo: THREE.BufferGeometry;
  readonly borderMat: THREE.LineBasicMaterial;
}

export interface ItemWorldBoundsInfo {
  readonly min: Vec3;
  readonly max: Vec3;
  readonly center: Vec3;
  readonly baseAnchor: Vec3;
  readonly kind: 'object' | 'standee' | 'decal' | 'caption';
  readonly decalTarget?: 'stage-floor' | 'stage-backdrop';
  readonly captionPlacement?: 'front-apron' | 'backdrop-header';
  readonly uAxis?: Vec3;
  readonly vAxis?: Vec3;
  readonly normal?: Vec3;
  readonly widthMm?: number;
  readonly heightMm?: number;
}

export interface DetailedPickResult {
  readonly hit: StageSelectionHit;
  readonly point: THREE.Vector3;
}

export interface StageMeshBuilder {
  readonly root: THREE.Group;
  readonly itemGroupsById: ReadonlyMap<string, THREE.Group>;
  readonly update: (
    scene: CompiledScene,
    pose: StagePose3D,
    colorMode: PrintColorMode,
    locale: 'en' | 'de',
    selectedId: string | null,
    invalidIds: ReadonlySet<string>,
  ) => void;
  readonly setSelectedId: (id: string | null) => void;
  readonly setReplaceTargetIds: (ids: readonly string[]) => void;
  readonly setCaptionHovered: (hovered: boolean) => void;
  readonly setCleanCaptureMode: (clean: boolean) => void;
  readonly setLiveDragTransform: (
    id: string,
    deltaWorldMm: Vec3,
    liftYmm: number,
  ) => void;
  readonly setLiveCaptionDragPose: (
    centerWorldMm: Vec3,
    uAxis: Vec3,
    vAxis: Vec3,
    normal: Vec3,
    liftMm?: number,
  ) => void;
  readonly clearLiveDragTransform: (
    id: string,
    animateSpringBack?: boolean,
    reducedMotion?: boolean,
  ) => void;
  readonly setLiveResizeScale: (
    id: string,
    scaleXRatio: number,
    scaleYRatio: number,
    pivotWorldMm?: Vec3,
    scaleZRatio?: number,
  ) => void;
  readonly clearLiveResizeScale: (
    id: string,
    animateSpringBack?: boolean,
    reducedMotion?: boolean,
  ) => void;
  readonly getItemWorldBounds: (id: string) => ItemWorldBoundsInfo | null;
  readonly pulsePlacement: (objectId: string) => void;
  readonly stepAnimations: (nowMs: number) => boolean;
  readonly pickInteractive: (raycaster: THREE.Raycaster) => StageSelectionHit | null;
  readonly pickInteractiveDetailed: (raycaster: THREE.Raycaster) => DetailedPickResult | null;
  readonly dispose: () => void;
}

const SELECTION_SAGE = '#2e8b6f';
const INVALID_CORAL = '#df5545';
const PAPER_BACK_COLOR = '#f7f2e6';
const BASE_EDGE_COLOR = '#e8dfd0';
const PULSE_DURATION_MS = 180;
const SPRING_BACK_DURATION_MS = 140;

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  const inv = 1 - clamped;
  return 1 - inv * inv * inv;
}

function length3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function pointInPolygon2D(pt: Vec2, poly: readonly Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
    const pi = poly[i];
    const pj = poly[j];
    if (!pi || !pj) continue;
    const intersects =
      pi.y > pt.y !== pj.y > pt.y &&
      pt.x < ((pj.x - pi.x) * (pt.y - pi.y)) / (pj.y - pi.y + 1e-9) + pi.x;
    if (intersects) inside = !inside;
  }
  return inside;
}

function pointToSegmentDistSq2D(pt: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-9) {
    return (pt.x - a.x) * (pt.x - a.x) + (pt.y - a.y) * (pt.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq));
  const px = a.x + t * dx;
  const py = a.y + t * dy;
  return (pt.x - px) * (pt.x - px) + (pt.y - py) * (pt.y - py);
}

function pointNearPolyline2D(pt: Vec2, line: readonly Vec2[], maxDistMm: number): boolean {
  const maxDistSq = maxDistMm * maxDistMm;
  for (let i = 0; i < line.length - 1; i += 1) {
    const a = line[i];
    const b = line[i + 1];
    if (!a || !b) continue;
    if (pointToSegmentDistSq2D(pt, a, b) <= maxDistSq) return true;
  }
  return false;
}

function buildSelectedDecalFrameGeometry(
  panel: SolvedPanel3D,
  basis: PanelProjectionBasis,
  decalToParentId: ReadonlyMap<string, string>,
  selectedDecalId: string,
): THREE.BufferGeometry | null {
  const decals = panel.decals;
  if (!decals || decals.length === 0) return null;

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  let found = false;

  for (let i = 0; i < decals.length; i += 1) {
    const d = decals[i];
    if (!d) continue;
    const parentId = decalToParentId.get(d.id) ?? d.id;
    if (parentId !== selectedDecalId) continue;
    for (let j = 0; j < d.vertices.length; j += 1) {
      const v = d.vertices[j];
      if (!v) continue;
      const p2 = projectPointToBasis(v, basis);
      if (p2.x < minU) minU = p2.x;
      if (p2.x > maxU) maxU = p2.x;
      if (p2.y < minV) minV = p2.y;
      if (p2.y > maxV) maxV = p2.y;
      found = true;
    }
  }

  if (!found || !Number.isFinite(minU)) return null;

  const pad = 1.5;
  const u0 = minU - pad;
  const u1 = maxU + pad;
  const v0 = minV - pad;
  const v1 = maxV + pad;
  const off = 0.18;

  const toWorld = (u: number, v: number): Vec3 => ({
    x: basis.origin.x + basis.uAxis.x * u + basis.vAxis.x * v + basis.normal.x * off,
    y: basis.origin.y + basis.uAxis.y * u + basis.vAxis.y * v + basis.normal.y * off,
    z: basis.origin.z + basis.uAxis.z * u + basis.vAxis.z * v + basis.normal.z * off,
  });

  const c0 = toWorld(u0, v0);
  const c1 = toWorld(u1, v0);
  const c2 = toWorld(u1, v1);
  const c3 = toWorld(u0, v1);

  const positions = new Float32Array([
    c0.x, c0.y, c0.z,
    c1.x, c1.y, c1.z,
    c2.x, c2.y, c2.z,
    c3.x, c3.y, c3.z,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeBoundingSphere();
  return geo;
}

/** Triangulates a planar polygon in its right-handed local 2D basis, guaranteeing +normal winding. */
function triangulateBasisPolygon(basis: PanelProjectionBasis): {
  readonly contourIndices: readonly number[];
  readonly triangles: readonly [number, number, number][];
} {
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

  if (contour.length > 2) {
    const first = contour[0];
    const last = contour[contour.length - 1];
    if (first && last && Math.hypot(first.x - last.x, first.y - last.y) < 1e-4) {
      contour.pop();
      contourIndices.pop();
    }
  }

  if (contour.length < 3) {
    return { contourIndices: [], triangles: [] };
  }

  const rawTris = THREE.ShapeUtils.triangulateShape(contour, []);
  const triangles: [number, number, number][] = [];

  for (let i = 0; i < rawTris.length; i += 1) {
    const tri = rawTris[i];
    if (!tri) continue;
    const aIdx = tri[0];
    const bIdx = tri[1];
    const cIdx = tri[2];
    if (aIdx === undefined || bIdx === undefined || cIdx === undefined) continue;

    const pa = contour[aIdx];
    const pb = contour[bIdx];
    const pc = contour[cIdx];
    const origA = contourIndices[aIdx];
    const origB = contourIndices[bIdx];
    const origC = contourIndices[cIdx];
    if (!pa || !pb || !pc || origA === undefined || origB === undefined || origC === undefined) {
      continue;
    }

    const cross2 = (pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x);
    if (Math.abs(cross2) < 1e-8) continue;
    if (cross2 >= 0) {
      triangles.push([origA, origB, origC]);
    } else {
      triangles.push([origA, origC, origB]);
    }
  }

  return { contourIndices, triangles };
}

function buildPlanarFaceGeometry(
  vertices: readonly Vec3[],
  basis: PanelProjectionBasis,
  triangles: readonly [number, number, number][],
  normalOffsetMm: number,
  flipWinding: boolean,
): THREE.BufferGeometry {
  const n = basis.normal;
  const triCount = triangles.length;
  const positions = new Float32Array(triCount * 9);
  const normals = new Float32Array(triCount * 9);
  const uvs = new Float32Array(triCount * 6);

  const nx = flipWinding ? -n.x : n.x;
  const ny = flipWinding ? -n.y : n.y;
  const nz = flipWinding ? -n.z : n.z;

  let pIdx = 0;
  let uvIdx = 0;

  for (let i = 0; i < triCount; i += 1) {
    const tri = triangles[i];
    if (!tri) continue;
    const order: readonly [number, number, number] = flipWinding
      ? [tri[0], tri[2], tri[1]]
      : [tri[0], tri[1], tri[2]];

    for (let k = 0; k < 3; k += 1) {
      const vi = order[k];
      if (vi === undefined) continue;
      const v = vertices[vi];
      const lv = basis.localVertices[vi];
      if (!v || !lv) continue;

      positions[pIdx] = v.x + n.x * normalOffsetMm;
      positions[pIdx + 1] = v.y + n.y * normalOffsetMm;
      positions[pIdx + 2] = v.z + n.z * normalOffsetMm;

      normals[pIdx] = nx;
      normals[pIdx + 1] = ny;
      normals[pIdx + 2] = nz;
      pIdx += 3;

      uvs[uvIdx] = (lv.x - basis.uMin) / basis.uSpan;
      uvs[uvIdx + 1] = (lv.y - basis.vMin) / basis.vSpan;
      uvIdx += 2;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeBoundingSphere();
  return geometry;
}

function buildEdgeRimGeometry(
  vertices: readonly Vec3[],
  contourIndices: readonly number[],
  normal: Vec3,
  frontOffsetMm: number,
  backOffsetMm: number,
): THREE.BufferGeometry {
  const count = contourIndices.length;
  const positions: number[] = [];

  for (let i = 0; i < count; i += 1) {
    const idxA = contourIndices[i];
    const idxB = contourIndices[(i + 1) % count];
    if (idxA === undefined || idxB === undefined) continue;
    const va = vertices[idxA];
    const vb = vertices[idxB];
    if (!va || !vb) continue;

    const afx = va.x + normal.x * frontOffsetMm;
    const afy = va.y + normal.y * frontOffsetMm;
    const afz = va.z + normal.z * frontOffsetMm;

    const bfx = vb.x + normal.x * frontOffsetMm;
    const bfy = vb.y + normal.y * frontOffsetMm;
    const bfz = vb.z + normal.z * frontOffsetMm;

    const abx = va.x + normal.x * backOffsetMm;
    const aby = va.y + normal.y * backOffsetMm;
    const abz = va.z + normal.z * backOffsetMm;

    const bbx = vb.x + normal.x * backOffsetMm;
    const bby = vb.y + normal.y * backOffsetMm;
    const bbz = vb.z + normal.z * backOffsetMm;

    positions.push(afx, afy, afz, abx, aby, abz, bfx, bfy, bfz);
    positions.push(bfx, bfy, bfz, abx, aby, abz, bbx, bby, bbz);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

function buildOutlineLoopGeometry(
  vertices: readonly Vec3[],
  contourIndices: readonly number[],
  normal: Vec3,
  offsetMm: number,
): THREE.BufferGeometry {
  const positions = new Float32Array(contourIndices.length * 3);
  for (let i = 0; i < contourIndices.length; i += 1) {
    const vi = contourIndices[i];
    if (vi === undefined) continue;
    const v = vertices[vi];
    if (!v) continue;
    positions[i * 3] = v.x + normal.x * offsetMm;
    positions[i * 3 + 1] = v.y + normal.y * offsetMm;
    positions[i * 3 + 2] = v.z + normal.z * offsetMm;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeBoundingSphere();
  return geo;
}

function buildQuadGeometryFromCorners(
  bl: Vec3,
  br: Vec3,
  tr: Vec3,
  tl: Vec3,
  n: Vec3,
  off: number,
): {
  readonly geometry: THREE.BufferGeometry;
  readonly outlineGeometry: THREE.BufferGeometry;
  readonly widthMm: number;
  readonly heightMm: number;
} {
  const widthMm = Math.max(length3(sub3(br, bl)), 4);
  const heightMm = Math.max(length3(sub3(tl, bl)), 4);

  const p0x = bl.x + n.x * off;
  const p0y = bl.y + n.y * off;
  const p0z = bl.z + n.z * off;
  const p1x = br.x + n.x * off;
  const p1y = br.y + n.y * off;
  const p1z = br.z + n.z * off;
  const p2x = tr.x + n.x * off;
  const p2y = tr.y + n.y * off;
  const p2z = tr.z + n.z * off;
  const p3x = tl.x + n.x * off;
  const p3y = tl.y + n.y * off;
  const p3z = tl.z + n.z * off;

  const positions = new Float32Array([
    p0x, p0y, p0z,
    p1x, p1y, p1z,
    p2x, p2y, p2z,

    p0x, p0y, p0z,
    p2x, p2y, p2z,
    p3x, p3y, p3z,
  ]);

  const normals = new Float32Array([
    n.x, n.y, n.z,
    n.x, n.y, n.z,
    n.x, n.y, n.z,
    n.x, n.y, n.z,
    n.x, n.y, n.z,
    n.x, n.y, n.z,
  ]);

  const uvs = new Float32Array([
    0, 0,
    1, 0,
    1, 1,
    0, 0,
    1, 1,
    0, 1,
  ]);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeBoundingSphere();

  const outlineOff = off + 0.08;
  const outlinePositions = new Float32Array([
    bl.x + n.x * outlineOff, bl.y + n.y * outlineOff, bl.z + n.z * outlineOff,
    br.x + n.x * outlineOff, br.y + n.y * outlineOff, br.z + n.z * outlineOff,
    tr.x + n.x * outlineOff, tr.y + n.y * outlineOff, tr.z + n.z * outlineOff,
    tl.x + n.x * outlineOff, tl.y + n.y * outlineOff, tl.z + n.z * outlineOff,
  ]);
  const outlineGeometry = new THREE.BufferGeometry();
  outlineGeometry.setAttribute('position', new THREE.BufferAttribute(outlinePositions, 3));
  outlineGeometry.computeBoundingSphere();

  return { geometry, outlineGeometry, widthMm, heightMm };
}

function buildCaptionLocalQuad(caption: SolvedCaption3D): {
  readonly geometry: THREE.BufferGeometry;
  readonly outlineGeometry: THREE.BufferGeometry;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly centerWorld: THREE.Vector3;
  readonly quat: THREE.Quaternion;
  readonly uAxis: Vec3;
  readonly vAxis: Vec3;
  readonly normal: Vec3;
} {
  const [bl, br, tr, tl] = caption.quad;
  const uRaw = new THREE.Vector3(br.x - bl.x, br.y - bl.y, br.z - bl.z);
  const vRaw = new THREE.Vector3(tl.x - bl.x, tl.y - bl.y, tl.z - bl.z);
  const widthMm = Math.max(uRaw.length(), 1);
  const heightMm = Math.max(vRaw.length(), 1);
  const uVec = uRaw.clone().normalize();
  const vVec = vRaw.clone().normalize();
  const nVec = new THREE.Vector3(caption.normal.x, caption.normal.y, caption.normal.z).normalize();

  const centerWorld = new THREE.Vector3(
    (bl.x + br.x + tr.x + tl.x) * 0.25,
    (bl.y + br.y + tr.y + tl.y) * 0.25,
    (bl.z + br.z + tr.z + tl.z) * 0.25,
  );
  const basisMat = new THREE.Matrix4().makeBasis(uVec, vVec, nVec);
  const quat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

  const hw = widthMm * 0.5;
  const hh = heightMm * 0.5;
  const { geometry, outlineGeometry } = buildQuadGeometryFromCorners(
    { x: -hw, y: -hh, z: 0 },
    { x: hw, y: -hh, z: 0 },
    { x: hw, y: hh, z: 0 },
    { x: -hw, y: hh, z: 0 },
    { x: 0, y: 0, z: 1 },
    0.1,
  );

  return {
    geometry,
    outlineGeometry,
    widthMm,
    heightMm,
    centerWorld,
    quat,
    uAxis: { x: uVec.x, y: uVec.y, z: uVec.z },
    vAxis: { x: vVec.x, y: vVec.y, z: vVec.z },
    normal: { x: nVec.x, y: nVec.y, z: nVec.z },
  };
}

interface BasePanelHitMeta {
  readonly panel: SolvedPanel3D;
  readonly basis: PanelProjectionBasis;
}

export function createStageMeshBuilder(
  textureCache: StageTextureCache,
): StageMeshBuilder {
  const root = new THREE.Group();
  root.name = 'foldorio-stage-root';

  const standeeShadowTex = createSoftEllipseShadowTexture();

  let ownedGeometries: THREE.BufferGeometry[] = [];
  let ownedMaterials: THREE.Material[] = [];
  let interactiveMeshes: THREE.Object3D[] = [];
  let baseMeshes: THREE.Object3D[] = [];

  const itemEntriesById = new Map<string, ItemGroupEntry>();
  const itemGroupsById = new Map<string, THREE.Group>();
  const mechToOwnerId = new Map<string, string>();
  const resolveOwnerId = (id: string): string => mechToOwnerId.get(id) ?? id;

  let currentColorMode: PrintColorMode = 'color';
  let currentSelectedId: string | null = null;
  let currentAngleDeg = 90;
  let activeInvalidIds: ReadonlySet<string> = new Set();
  let activeReplaceTargetIds: Set<string> = new Set();

  let decalSelectionLoop: THREE.LineLoop | null = null;
  let decalSelectionGeo: THREE.BufferGeometry | null = null;
  let decalSelectionMat: THREE.LineBasicMaterial | null = null;

  let captionState: CaptionVisualState | null = null;
  let captionHovered = false;
  let captionLiveDragActive = false;
  let cleanCaptureMode = false;
  const tmpCapBasisMat = new THREE.Matrix4();
  const tmpCapU = new THREE.Vector3();
  const tmpCapV = new THREE.Vector3();
  const tmpCapN = new THREE.Vector3();

  let liveDrag: LiveDragTransform | null = null;
  let liveResize: LiveResizeTransform | null = null;
  const dragSpringBacks = new Map<string, DragSpringBack>();
  const resizeSpringBacks = new Map<string, ResizeSpringBack>();
  let floatingDecal: FloatingDecalOverlay | null = null;

  const basePanelMeta = new Map<string, BasePanelHitMeta>();
  const decalToParentId = new Map<string, string>();
  const placementPulses = new Map<string, number>();

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  const disposeDecalSelectionLoop = (): void => {
    if (decalSelectionLoop) {
      root.remove(decalSelectionLoop);
      decalSelectionLoop = null;
    }
    decalSelectionGeo?.dispose();
    decalSelectionGeo = null;
    decalSelectionMat?.dispose();
    decalSelectionMat = null;
  };

  const disposeFloatingDecal = (): void => {
    if (!floatingDecal) return;
    root.remove(floatingDecal.group);
    floatingDecal.geometry.dispose();
    floatingDecal.material.dispose();
    floatingDecal.texture.dispose();
    floatingDecal.borderGeo.dispose();
    floatingDecal.borderMat.dispose();
    floatingDecal = null;
  };

  const clearDynamicMeshes = (): void => {
    disposeDecalSelectionLoop();
    disposeFloatingDecal();
    while (root.children.length > 0) {
      const child = root.children[0];
      if (child) root.remove(child);
    }
    for (let i = 0; i < ownedGeometries.length; i += 1) {
      ownedGeometries[i]?.dispose();
    }
    for (let i = 0; i < ownedMaterials.length; i += 1) {
      ownedMaterials[i]?.dispose();
    }
    ownedGeometries = [];
    ownedMaterials = [];
    interactiveMeshes = [];
    baseMeshes = [];
    itemEntriesById.clear();
    itemGroupsById.clear();
    mechToOwnerId.clear();
    basePanelMeta.clear();
    captionState = null;
    captionLiveDragActive = false;
    liveDrag = null;
    liveResize = null;
    dragSpringBacks.clear();
    resizeSpringBacks.clear();
  };

  const applyItemVisualHighlight = (entry: ItemGroupEntry): void => {
    const isSelected = currentSelectedId === entry.id;
    const isInvalid = activeInvalidIds.has(entry.id);
    const isReplaceTarget = activeReplaceTargetIds.has(entry.id);
    const useSageEmissive = !isInvalid && !isReplaceTarget && isSelected;

    const emissiveHex = isReplaceTarget
      ? INVALID_CORAL
      : isInvalid
        ? INVALID_CORAL
        : useSageEmissive
          ? SELECTION_SAGE
          : '#000000';
    const emissiveIntensity = isReplaceTarget
      ? 0.28
      : isInvalid
        ? 0.18
        : useSageEmissive
          ? 0.12
          : 0.0;

    for (let i = 0; i < entry.frontMaterials.length; i += 1) {
      const mat = entry.frontMaterials[i];
      if (!mat) continue;
      mat.emissive.set(emissiveHex);
      mat.emissiveIntensity = emissiveIntensity;
    }

    const showSelectionOutline = isSelected && !isInvalid && !isReplaceTarget && currentAngleDeg > 3;
    for (let i = 0; i < entry.selectionOutlines.length; i += 1) {
      const loop = entry.selectionOutlines[i];
      if (loop) loop.visible = showSelectionOutline;
    }
  };

  const rebuildDecalSelectionFrame = (): void => {
    disposeDecalSelectionLoop();
    if (!currentSelectedId || currentAngleDeg <= 3) return;
    if (currentSelectedId === SCENE_CAPTION_TARGET_ID) return;
    if (itemEntriesById.has(currentSelectedId)) return;

    for (const meta of basePanelMeta.values()) {
      const frameGeo = buildSelectedDecalFrameGeometry(
        meta.panel,
        meta.basis,
        decalToParentId,
        currentSelectedId,
      );
      if (frameGeo) {
        const frameMat = new THREE.LineBasicMaterial({
          color: SELECTION_SAGE,
          transparent: true,
          opacity: 0.92,
          depthTest: true,
        });
        const frameLoop = new THREE.LineLoop(frameGeo, frameMat);
        frameLoop.name = `decal-selection-${currentSelectedId}`;
        frameLoop.renderOrder = 6;
        root.add(frameLoop);
        decalSelectionGeo = frameGeo;
        decalSelectionMat = frameMat;
        decalSelectionLoop = frameLoop;
        break;
      }
    }
  };

  const setSelectedId = (id: string | null): void => {
    const resolvedId = id ? resolveOwnerId(id) : null;
    if (currentSelectedId === resolvedId) return;
    const prevId = currentSelectedId;
    currentSelectedId = resolvedId;

    if (prevId) {
      const prevEntry = itemEntriesById.get(prevId);
      if (prevEntry) applyItemVisualHighlight(prevEntry);
    }
    if (resolvedId) {
      const nextEntry = itemEntriesById.get(resolvedId);
      if (nextEntry) applyItemVisualHighlight(nextEntry);
    }
    applyCaptionHoverVisuals();
    rebuildDecalSelectionFrame();
  };

  const setReplaceTargetIds = (ids: readonly string[]): void => {
    const next = new Set<string>();
    for (let i = 0; i < ids.length; i += 1) {
      const raw = ids[i];
      if (raw) next.add(resolveOwnerId(raw));
    }
    let changed = next.size !== activeReplaceTargetIds.size;
    if (!changed) {
      for (const id of next) {
        if (!activeReplaceTargetIds.has(id)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return;
    const touched = new Set<string>([...activeReplaceTargetIds, ...next]);
    activeReplaceTargetIds = next;
    for (const id of touched) {
      const entry = itemEntriesById.get(id);
      if (entry) applyItemVisualHighlight(entry);
    }
  };

  const applyCaptionHoverVisuals = (): void => {
    if (captionState) {
      const isSelected = currentSelectedId === SCENE_CAPTION_TARGET_ID;
      captionState.outline.visible = (captionHovered || isSelected) && !cleanCaptureMode;
    }
  };

  const setCaptionHovered = (hovered: boolean): void => {
    if (captionHovered === hovered) return;
    captionHovered = hovered;
    applyCaptionHoverVisuals();
  };

  const setCleanCaptureMode = (clean: boolean): void => {
    cleanCaptureMode = clean;
    applyCaptionHoverVisuals();
    if (decalSelectionLoop) {
      decalSelectionLoop.visible = !clean;
    }
  };

  const ensureFloatingDecal = (decalId: string): FloatingDecalOverlay | null => {
    if (floatingDecal && floatingDecal.decalId === decalId) {
      return floatingDecal;
    }
    disposeFloatingDecal();

    for (const meta of basePanelMeta.values()) {
      const allDecals = meta.panel.decals;
      if (!allDecals || allDecals.length === 0) continue;

      const matching: SolvedDecal3D[] = [];
      for (let i = 0; i < allDecals.length; i += 1) {
        const d = allDecals[i];
        if (!d) continue;
        const parentId = decalToParentId.get(d.id) ?? d.id;
        if (parentId === decalId) matching.push(d);
      }
      if (matching.length === 0) continue;

      const texResult = createFloatingDecalTexture(
        matching,
        meta.basis,
        currentColorMode,
        textureCache.getMaxAnisotropy(),
      );
      if (!texResult) return null;

      const { texture, uMin, uMax, vMin, vMax } = texResult;
      const b = meta.basis;
      const uMid = (uMin + uMax) * 0.5;
      const vMid = (vMin + vMax) * 0.5;
      const halfU = (uMax - uMin) * 0.5;
      const halfV = (vMax - vMin) * 0.5;

      const centerWorld = new THREE.Vector3(
        b.origin.x + b.uAxis.x * uMid + b.vAxis.x * vMid,
        b.origin.y + b.uAxis.y * uMid + b.vAxis.y * vMid,
        b.origin.z + b.uAxis.z * uMid + b.vAxis.z * vMid,
      );
      const normal = new THREE.Vector3(b.normal.x, b.normal.y, b.normal.z).normalize();

      const localPt = (du: number, dv: number): Vec3 => ({
        x: b.uAxis.x * du + b.vAxis.x * dv,
        y: b.uAxis.y * du + b.vAxis.y * dv,
        z: b.uAxis.z * du + b.vAxis.z * dv,
      });

      const bl = localPt(-halfU, -halfV);
      const br = localPt(halfU, -halfV);
      const tr = localPt(halfU, halfV);
      const tl = localPt(-halfU, halfV);

      const { geometry, outlineGeometry } = buildQuadGeometryFromCorners(
        bl,
        br,
        tr,
        tl,
        b.normal,
        0,
      );
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const borderMat = new THREE.LineBasicMaterial({
        color: SELECTION_SAGE,
        transparent: true,
        opacity: 0.92,
      });

      const group = new THREE.Group();
      group.name = `floating-decal-${decalId}`;
      group.position.copy(centerWorld);

      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 14;
      group.add(mesh);

      const border = new THREE.LineLoop(outlineGeometry, borderMat);
      border.renderOrder = 15;
      group.add(border);

      root.add(group);
      floatingDecal = {
        decalId,
        target: meta.panel.role === 'base-back' ? 'stage-backdrop' : 'stage-floor',
        group,
        centerWorld,
        normal,
        geometry,
        material,
        texture,
        borderGeo: outlineGeometry,
        borderMat,
      };
      return floatingDecal;
    }

    return null;
  };

  const applyItemLiveTransformNow = (id: string): void => {
    const entry = itemEntriesById.get(id);
    if (entry) {
      let tx = entry.pivot.x;
      let ty = entry.pivot.y;
      let tz = entry.pivot.z;
      let sx = 1;
      let sy = 1;
      let sz = 1;

      if (liveResize && liveResize.id === id) {
        sx = liveResize.sx;
        sy = liveResize.sy;
        sz = liveResize.sz;
        const lpx = liveResize.pivotWorld.x - entry.pivot.x;
        const lpy = liveResize.pivotWorld.y - entry.pivot.y;
        const lpz = liveResize.pivotWorld.z - entry.pivot.z;
        tx += lpx * (1 - sx);
        ty += lpy * (1 - sy);
        tz += lpz * (1 - sz);
      }

      if (liveDrag && liveDrag.id === id) {
        tx += liveDrag.dx;
        ty += liveDrag.dy;
        tz += liveDrag.dz;
      }

      entry.group.position.set(tx, ty, tz);
      entry.group.scale.set(sx, sy, sz);
      return;
    }

    if (floatingDecal && floatingDecal.decalId === id) {
      const lift = liveDrag && liveDrag.id === id ? 0.8 : 0.45;
      let tx = floatingDecal.centerWorld.x + floatingDecal.normal.x * lift;
      let ty = floatingDecal.centerWorld.y + floatingDecal.normal.y * lift;
      let tz = floatingDecal.centerWorld.z + floatingDecal.normal.z * lift;
      if (liveDrag && liveDrag.id === id) {
        tx += liveDrag.dx;
        ty += liveDrag.dy;
        tz += liveDrag.dz;
      }
      floatingDecal.group.position.set(tx, ty, tz);
      if (liveResize && liveResize.id === id) {
        floatingDecal.group.scale.set(liveResize.sx, liveResize.sy, liveResize.sz);
      } else {
        floatingDecal.group.scale.set(1, 1, 1);
      }
      return;
    }

    if (captionState && id === SCENE_CAPTION_TARGET_ID) {
      if (!captionLiveDragActive) {
        captionState.group.position.copy(captionState.restCenterWorld);
        captionState.group.quaternion.copy(captionState.restQuat);
      }
      if (liveResize && liveResize.id === SCENE_CAPTION_TARGET_ID) {
        captionState.group.scale.set(liveResize.sx, liveResize.sy, 1);
      } else {
        captionState.group.scale.set(1, 1, 1);
      }
    }
  };

  const setLiveCaptionDragPose = (
    centerWorldMm: Vec3,
    uAxis: Vec3,
    vAxis: Vec3,
    normal: Vec3,
    liftMm = 0.8,
  ): void => {
    if (!captionState) return;
    captionLiveDragActive = true;
    tmpCapU.set(uAxis.x, uAxis.y, uAxis.z).normalize();
    tmpCapV.set(vAxis.x, vAxis.y, vAxis.z).normalize();
    tmpCapN.set(normal.x, normal.y, normal.z).normalize();
    tmpCapBasisMat.makeBasis(tmpCapU, tmpCapV, tmpCapN);
    captionState.group.quaternion.setFromRotationMatrix(tmpCapBasisMat);
    captionState.group.position.set(
      centerWorldMm.x + tmpCapN.x * liftMm,
      centerWorldMm.y + tmpCapN.y * liftMm,
      centerWorldMm.z + tmpCapN.z * liftMm,
    );
  };

  const setLiveDragTransform = (
    id: string,
    deltaWorldMm: Vec3,
    liftYmm: number,
  ): void => {
    const ownerId = resolveOwnerId(id);
    if (ownerId === SCENE_CAPTION_TARGET_ID && captionState) {
      captionLiveDragActive = true;
      const n = captionState.restNormal;
      captionState.group.position.set(
        captionState.restCenterWorld.x + deltaWorldMm.x + n.x * liftYmm,
        captionState.restCenterWorld.y + deltaWorldMm.y + n.y * liftYmm,
        captionState.restCenterWorld.z + deltaWorldMm.z + n.z * liftYmm,
      );
      return;
    }
    dragSpringBacks.delete(ownerId);
    const isItemGroup = itemEntriesById.has(ownerId);
    if (!isItemGroup) {
      const fd = ensureFloatingDecal(ownerId);
      if (!fd) return;
      liveDrag = {
        id: ownerId,
        dx: deltaWorldMm.x,
        dy: deltaWorldMm.y,
        dz: deltaWorldMm.z,
      };
      if (decalSelectionLoop) decalSelectionLoop.visible = false;
      applyItemLiveTransformNow(ownerId);
      return;
    }

    liveDrag = {
      id: ownerId,
      dx: deltaWorldMm.x,
      dy: deltaWorldMm.y + liftYmm,
      dz: deltaWorldMm.z,
    };
    applyItemLiveTransformNow(ownerId);
  };

  const clearLiveDragTransform = (
    id: string,
    animateSpringBack = false,
    reducedMotion = false,
  ): void => {
    const ownerId = resolveOwnerId(id);
    if (ownerId === SCENE_CAPTION_TARGET_ID && captionState) {
      captionLiveDragActive = false;
      captionState.group.position.copy(captionState.restCenterWorld);
      captionState.group.quaternion.copy(captionState.restQuat);
      return;
    }
    const active = liveDrag && liveDrag.id === ownerId ? liveDrag : null;
    if (active) {
      liveDrag = null;
    }

    if (
      active &&
      animateSpringBack &&
      !reducedMotion &&
      Math.hypot(active.dx, active.dy, active.dz) > 0.05
    ) {
      dragSpringBacks.set(ownerId, {
        id: ownerId,
        startMs: performance.now(),
        fromDx: active.dx,
        fromDy: active.dy,
        fromDz: active.dz,
      });
      return;
    }

    dragSpringBacks.delete(ownerId);
    if (floatingDecal && floatingDecal.decalId === ownerId && !(liveResize && liveResize.id === ownerId)) {
      disposeFloatingDecal();
      if (decalSelectionLoop && !cleanCaptureMode) {
        decalSelectionLoop.visible = true;
      }
    }
    applyItemLiveTransformNow(ownerId);
  };

  const setLiveResizeScale = (
    id: string,
    scaleXRatio: number,
    scaleYRatio: number,
    pivotWorldMm?: Vec3,
    scaleZRatio?: number,
  ): void => {
    const ownerId = resolveOwnerId(id);
    resizeSpringBacks.delete(ownerId);
    if (ownerId === SCENE_CAPTION_TARGET_ID && captionState) {
      liveResize = {
        id: SCENE_CAPTION_TARGET_ID,
        sx: scaleXRatio,
        sy: scaleYRatio,
        sz: 1,
        pivotWorld: captionState.restCenterWorld.clone(),
      };
      applyItemLiveTransformNow(SCENE_CAPTION_TARGET_ID);
      return;
    }
    const entry = itemEntriesById.get(ownerId);
    if (entry) {
      const pivotWorld = pivotWorldMm
        ? new THREE.Vector3(pivotWorldMm.x, pivotWorldMm.y, pivotWorldMm.z)
        : entry.pivot.clone();
      const sz =
        scaleZRatio !== undefined
          ? scaleZRatio
          : Math.abs(scaleXRatio - scaleYRatio) < 1e-3
            ? scaleXRatio
            : 1;
      liveResize = {
        id: ownerId,
        sx: scaleXRatio,
        sy: scaleYRatio,
        sz,
        pivotWorld,
      };
      applyItemLiveTransformNow(ownerId);
      return;
    }

    const fd = ensureFloatingDecal(ownerId);
    if (!fd) return;
    liveResize = {
      id: ownerId,
      sx: scaleXRatio,
      sy: scaleYRatio,
      sz: scaleZRatio ?? scaleXRatio,
      pivotWorld: fd.centerWorld.clone(),
    };
    if (decalSelectionLoop) decalSelectionLoop.visible = false;
    applyItemLiveTransformNow(ownerId);
  };

  const clearLiveResizeScale = (
    id: string,
    animateSpringBack = false,
    reducedMotion = false,
  ): void => {
    const ownerId = resolveOwnerId(id);
    const active = liveResize && liveResize.id === ownerId ? liveResize : null;
    if (active) {
      liveResize = null;
    }

    if (
      active &&
      animateSpringBack &&
      !reducedMotion &&
      (Math.abs(active.sx - 1) > 0.005 ||
        Math.abs(active.sy - 1) > 0.005 ||
        Math.abs(active.sz - 1) > 0.005)
    ) {
      resizeSpringBacks.set(ownerId, {
        id: ownerId,
        startMs: performance.now(),
        fromSx: active.sx,
        fromSy: active.sy,
        fromSz: active.sz,
        pivotWorld: active.pivotWorld.clone(),
      });
      return;
    }

    resizeSpringBacks.delete(ownerId);
    if (floatingDecal && floatingDecal.decalId === ownerId && !(liveDrag && liveDrag.id === ownerId)) {
      disposeFloatingDecal();
      if (decalSelectionLoop && !cleanCaptureMode) {
        decalSelectionLoop.visible = true;
      }
    }
    applyItemLiveTransformNow(ownerId);
  };

  const getItemWorldBounds = (id: string): ItemWorldBoundsInfo | null => {
    const ownerId = resolveOwnerId(id);
    if (ownerId === SCENE_CAPTION_TARGET_ID && captionState) {
      const sx =
        liveResize && liveResize.id === SCENE_CAPTION_TARGET_ID ? liveResize.sx : 1;
      const sy =
        liveResize && liveResize.id === SCENE_CAPTION_TARGET_ID ? liveResize.sy : 1;
      const w = captionState.widthMm * sx;
      const h = captionState.heightMm * sy;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const c = captionState.group.position;
      const u = captionState.restUAxis;
      const v = captionState.restVAxis;
      const corners = [
        { x: c.x - u.x * hw - v.x * hh, y: c.y - u.y * hw - v.y * hh, z: c.z - u.z * hw - v.z * hh },
        { x: c.x + u.x * hw - v.x * hh, y: c.y + u.y * hw - v.y * hh, z: c.z + u.z * hw - v.z * hh },
        { x: c.x + u.x * hw + v.x * hh, y: c.y + u.y * hw + v.y * hh, z: c.z + u.z * hw + v.z * hh },
        { x: c.x - u.x * hw + v.x * hh, y: c.y - u.y * hw + v.y * hh, z: c.z - u.z * hw + v.z * hh },
      ];
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const pt of corners) {
        if (pt.x < minX) minX = pt.x;
        if (pt.x > maxX) maxX = pt.x;
        if (pt.y < minY) minY = pt.y;
        if (pt.y > maxY) maxY = pt.y;
        if (pt.z < minZ) minZ = pt.z;
        if (pt.z > maxZ) maxZ = pt.z;
      }
      return {
        min: { x: minX, y: minY, z: minZ },
        max: { x: maxX, y: maxY, z: maxZ },
        center: { x: c.x, y: c.y, z: c.z },
        baseAnchor: { x: c.x, y: c.y, z: c.z },
        kind: 'caption',
        captionPlacement: captionState.placement,
        uAxis: captionState.restUAxis,
        vAxis: captionState.restVAxis,
        normal: captionState.restNormal,
        widthMm: w,
        heightMm: h,
      };
    }

    const entry = itemEntriesById.get(ownerId);
    if (entry && !entry.localBounds.isEmpty()) {
      const gx = entry.group.position.x;
      const gy = entry.group.position.y;
      const gz = entry.group.position.z;
      const sx = entry.group.scale.x;
      const sy = entry.group.scale.y;
      const sz = entry.group.scale.z;

      const minX = gx + entry.localBounds.min.x * sx;
      const maxX = gx + entry.localBounds.max.x * sx;
      const minY = gy + entry.localBounds.min.y * sy;
      const maxY = gy + entry.localBounds.max.y * sy;
      const minZ = gz + entry.localBounds.min.z * sz;
      const maxZ = gz + entry.localBounds.max.z * sz;

      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const anchorZ = entry.kind === 'object' && minZ <= 1.0 ? minZ : cz;

      return {
        min: { x: minX, y: minY, z: minZ },
        max: { x: maxX, y: maxY, z: maxZ },
        center: { x: cx, y: cy, z: cz },
        baseAnchor: { x: cx, y: minY, z: anchorZ },
        kind: entry.kind,
      };
    }

    // Check decals on baseFront / baseBack
    for (const meta of basePanelMeta.values()) {
      const decals = meta.panel.decals;
      if (!decals || decals.length === 0) continue;

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      let found = false;

      for (let i = 0; i < decals.length; i += 1) {
        const d = decals[i];
        if (!d) continue;
        const parentId = decalToParentId.get(d.id) ?? d.id;
        if (parentId !== id) continue;
        for (let j = 0; j < d.vertices.length; j += 1) {
          const v = d.vertices[j];
          if (!v) continue;
          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
          if (v.y < minY) minY = v.y;
          if (v.y > maxY) maxY = v.y;
          if (v.z < minZ) minZ = v.z;
          if (v.z > maxZ) maxZ = v.z;
          found = true;
        }
      }

      if (found && Number.isFinite(minX)) {
        const cx = (minX + maxX) * 0.5;
        const cy = (minY + maxY) * 0.5;
        const cz = (minZ + maxZ) * 0.5;
        const s = liveResize && liveResize.id === id ? liveResize.sx : 1;
        const halfX = (maxX - minX) * 0.5 * s;
        const halfY = (maxY - minY) * 0.5 * s;
        const halfZ = (maxZ - minZ) * 0.5 * s;

        return {
          min: { x: cx - halfX, y: cy - halfY, z: cz - halfZ },
          max: { x: cx + halfX, y: cy + halfY, z: cz + halfZ },
          center: { x: cx, y: cy, z: cz },
          baseAnchor: { x: cx, y: cy, z: cz },
          kind: 'decal',
          decalTarget: meta.panel.role === 'base-back' ? 'stage-backdrop' : 'stage-floor',
        };
      }
    }

    return null;
  };

  const addPanelToGroup = (
    targetGroup: THREE.Group,
    panel: SolvedPanel3D,
    colorMode: PrintColorMode,
    gsm: 80 | 160 | 250,
    hit: StageSelectionHit,
    isBase: boolean,
    isSelected: boolean,
    isInvalid: boolean,
    pivotOffset: THREE.Vector3,
    outFrontMats?: THREE.MeshStandardMaterial[],
    outSelectionLoops?: THREE.LineLoop[],
    selectionOutlineMat?: THREE.LineBasicMaterial,
    outInvalidLineMats?: THREE.LineBasicMaterial[],
  ): void => {
    if (panel.vertices.length < 3) return;

    const shiftedVertices: Vec3[] =
      pivotOffset.lengthSq() > 0
        ? panel.vertices.map((v) => ({
            x: v.x - pivotOffset.x,
            y: v.y - pivotOffset.y,
            z: v.z - pivotOffset.z,
          }))
        : [...panel.vertices];

    const basis = computePanelBasis(panel.vertices, panel.normal);
    const { contourIndices, triangles } = triangulateBasisPolygon(basis);
    if (triangles.length === 0) return;

    const isColoring = colorMode === 'coloring-page';
    const paperBump = textureCache.getPaperBump(gsm);
    const bumpScale = gsm === 250 ? 0.16 : gsm === 80 ? 0.045 : 0.09;
    const frontTexture = textureCache.getPanelTexture(panel, basis, colorMode);

    const stackLayer = panel.stackLayer ?? 0;
    const crestBoost = panel.role === 'stage-crest' ? 0.03 : 0;
    // Compress pop-up layer offsets cleanly near 0° so multi-tier stacks remain
    // strictly separated (>= 0.025 mm) while staying tucked inside the closed cover.
    const flatCloseFactor =
      !isBase && currentAngleDeg < 8 ? 0.45 + 0.55 * (Math.max(0, currentAngleDeg) / 8) : 1;
    const frontOffsetMm = isBase ? 0 : (stackLayer * 0.055 + crestBoost) * flatCloseFactor;
    const thicknessMm = isBase
      ? Math.max(panel.thicknessMm ?? 0.25, 0.3)
      : Math.max(panel.thicknessMm ?? 0.2, 0.14) * 0.55 * flatCloseFactor;
    const backOffsetMm = frontOffsetMm - thicknessMm;

    const shiftedBasis: PanelProjectionBasis =
      pivotOffset.lengthSq() > 0
        ? {
            ...basis,
            origin: {
              x: basis.origin.x - pivotOffset.x,
              y: basis.origin.y - pivotOffset.y,
              z: basis.origin.z - pivotOffset.z,
            },
          }
        : basis;

    const useSageEmissive = !isInvalid && isSelected;
    const frontEmissiveHex = isInvalid
      ? INVALID_CORAL
      : useSageEmissive
        ? SELECTION_SAGE
        : '#000000';
    const frontEmissiveIntensity = isInvalid ? 0.18 : useSageEmissive ? 0.12 : 0.0;

    const frontGeo = trackGeo(
      buildPlanarFaceGeometry(shiftedVertices, shiftedBasis, triangles, frontOffsetMm, false),
    );
    const frontMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: frontTexture,
        bumpMap: paperBump,
        bumpScale,
        roughness: isColoring ? 0.88 : 0.92,
        metalness: 0.0,
        side: THREE.FrontSide,
        emissive: new THREE.Color(frontEmissiveHex),
        emissiveIntensity: frontEmissiveIntensity,
      }),
    );

    const frontMesh = new THREE.Mesh(frontGeo, frontMat);
    frontMesh.castShadow = !isBase;
    frontMesh.receiveShadow = true;
    frontMesh.userData.stageHit = hit;
    targetGroup.add(frontMesh);
    outFrontMats?.push(frontMat);

    if (isBase) {
      baseMeshes.push(frontMesh);
      basePanelMeta.set(panel.id, { panel, basis });
    } else {
      interactiveMeshes.push(frontMesh);
    }

    const isDoublePrintedWing =
      panel.role === 'v-front-wing' || panel.role === 'v-back-wing';
    const backColorHex = isColoring
      ? '#ffffff'
      : (panel.backColor ?? (isBase ? '#dce6dd' : PAPER_BACK_COLOR));

    const backGeo = trackGeo(
      buildPlanarFaceGeometry(shiftedVertices, shiftedBasis, triangles, backOffsetMm, true),
    );
    const backMat = trackMat(
      isDoublePrintedWing
        ? new THREE.MeshStandardMaterial({
            map: frontTexture,
            bumpMap: paperBump,
            bumpScale: bumpScale * 0.85,
            roughness: isColoring ? 0.88 : 0.92,
            metalness: 0.0,
            side: THREE.FrontSide,
            emissive: new THREE.Color(frontEmissiveHex),
            emissiveIntensity: frontEmissiveIntensity,
          })
        : new THREE.MeshStandardMaterial({
            color: backColorHex,
            bumpMap: paperBump,
            bumpScale: bumpScale * 0.8,
            roughness: 0.9,
            metalness: 0.0,
            side: THREE.FrontSide,
          }),
    );
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.castShadow = isBase;
    backMesh.receiveShadow = true;
    backMesh.userData.stageHit = hit;
    targetGroup.add(backMesh);
    if (isDoublePrintedWing) {
      outFrontMats?.push(backMat);
    }

    if (!isBase) {
      interactiveMeshes.push(backMesh);
    }

    // Physical cardstock side rim on base panels
    if (isBase && contourIndices.length >= 3) {
      const rimGeo = trackGeo(
        buildEdgeRimGeometry(
          shiftedVertices,
          contourIndices,
          basis.normal,
          frontOffsetMm,
          backOffsetMm,
        ),
      );
      const rimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isColoring ? '#ececec' : BASE_EDGE_COLOR,
          roughness: 0.92,
          metalness: 0.0,
          side: THREE.DoubleSide,
        }),
      );
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.receiveShadow = true;
      targetGroup.add(rimMesh);
    }

    // Pre-built selection outline loops for instant <0.2ms selection toggle (non-base interactive items)
    if (!isBase && contourIndices.length >= 3 && selectionOutlineMat && outSelectionLoops) {
      const selGeoF = trackGeo(
        buildOutlineLoopGeometry(
          shiftedVertices,
          contourIndices,
          basis.normal,
          frontOffsetMm + 0.16,
        ),
      );
      const selGeoB = trackGeo(
        buildOutlineLoopGeometry(
          shiftedVertices,
          contourIndices,
          basis.normal,
          backOffsetMm - 0.16,
        ),
      );
      const loopF = new THREE.LineLoop(selGeoF, selectionOutlineMat);
      const loopB = new THREE.LineLoop(selGeoB, selectionOutlineMat);
      loopF.renderOrder = 6;
      loopB.renderOrder = 6;
      const showNow = isSelected && !isInvalid && currentAngleDeg > 3;
      loopF.visible = showNow;
      loopB.visible = showNow;
      targetGroup.add(loopF, loopB);
      outSelectionLoops.push(loopF, loopB);
    }

    // Invalid collision perimeter outline highlight
    if (contourIndices.length >= 3 && isInvalid) {
      const lineGeoF = trackGeo(
        buildOutlineLoopGeometry(
          shiftedVertices,
          contourIndices,
          basis.normal,
          frontOffsetMm + 0.18,
        ),
      );
      const lineGeoB = trackGeo(
        buildOutlineLoopGeometry(
          shiftedVertices,
          contourIndices,
          basis.normal,
          backOffsetMm - 0.18,
        ),
      );
      const lineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: INVALID_CORAL,
          transparent: true,
          opacity: 0.95,
          depthTest: true,
        }),
      );
      const loopF = new THREE.LineLoop(lineGeoF, lineMat);
      const loopB = new THREE.LineLoop(lineGeoB, lineMat);
      loopF.renderOrder = 6;
      loopB.renderOrder = 6;
      targetGroup.add(loopF, loopB);
      outInvalidLineMats?.push(lineMat);
    }
  };

  const update = (
    scene: CompiledScene,
    pose: StagePose3D,
    colorMode: PrintColorMode,
    locale: 'en' | 'de',
    selectedId: string | null,
    invalidIds: ReadonlySet<string>,
  ): void => {
    clearDynamicMeshes();
    currentColorMode = colorMode;
    currentAngleDeg = pose.angleDeg;

    // Map mechanismId -> ownerObjectId ?? mechanismId for composite/tiered mechanisms
    for (let i = 0; i < scene.mechanisms.length; i += 1) {
      const m = scene.mechanisms[i];
      if (!m) continue;
      if (m.kind === 'parallel-stage' && m.ownerObjectId) {
        mechToOwnerId.set(m.id, m.ownerObjectId);
      } else {
        mechToOwnerId.set(m.id, m.id);
      }
    }

    currentSelectedId = selectedId ? resolveOwnerId(selectedId) : null;
    const normalizedInvalidIds = new Set<string>();
    for (const invId of invalidIds) {
      normalizedInvalidIds.add(invId);
      normalizedInvalidIds.add(resolveOwnerId(invId));
    }
    activeInvalidIds = normalizedInvalidIds;

    decalToParentId.clear();
    for (let i = 0; i < scene.decals.length; i += 1) {
      const resolved = scene.decals[i];
      if (!resolved) continue;
      for (let j = 0; j < resolved.decals.length; j += 1) {
        const pd = resolved.decals[j];
        if (pd) decalToParentId.set(pd.id, resolved.id);
      }
    }

    const gsm = scene.paperStock.gsm;
    const zeroPivot = new THREE.Vector3(0, 0, 0);

    // 1. Base Front & Base Back Stage Panels
    const baseGroup = new THREE.Group();
    baseGroup.name = 'stage-base-panels';
    addPanelToGroup(
      baseGroup,
      pose.baseFront,
      colorMode,
      gsm,
      { kind: 'stage', id: pose.baseFront.id },
      true,
      false,
      false,
      zeroPivot,
    );
    addPanelToGroup(
      baseGroup,
      pose.baseBack,
      colorMode,
      gsm,
      { kind: 'stage', id: pose.baseBack.id },
      true,
      false,
      false,
      zeroPivot,
    );
    root.add(baseGroup);

    // 2. Pop-up Mechanism Panels (grouped in persistent itemGroupsById by ownerObjectId ?? mechanismId)
    const panelsByOwner = new Map<string, SolvedPanel3D[]>();
    const mechIdsByOwner = new Map<string, Set<string>>();
    for (let i = 0; i < pose.allPanels.length; i += 1) {
      const p = pose.allPanels[i];
      if (!p) continue;
      if (
        p.role === 'base-front' ||
        p.role === 'base-back' ||
        p.role === 'standee-front' ||
        p.role === 'standee-back' ||
        p.role === 'standee-base'
      ) {
        continue;
      }
      const ownerId = mechToOwnerId.get(p.mechanismId) ?? p.mechanismId;
      const list = panelsByOwner.get(ownerId);
      if (list) list.push(p);
      else panelsByOwner.set(ownerId, [p]);

      let idSet = mechIdsByOwner.get(ownerId);
      if (!idSet) {
        idSet = new Set<string>();
        mechIdsByOwner.set(ownerId, idSet);
      }
      idSet.add(p.mechanismId);
    }

    for (const [ownerId, ownerPanels] of panelsByOwner.entries()) {
      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let i = 0; i < ownerPanels.length; i += 1) {
        const mp = ownerPanels[i];
        if (!mp) continue;
        for (let j = 0; j < mp.vertices.length; j += 1) {
          const v = mp.vertices[j];
          if (!v) continue;
          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
          if (v.y < minY) minY = v.y;
          if (v.y > maxY) maxY = v.y;
          if (v.z < minZ) minZ = v.z;
          if (v.z > maxZ) maxZ = v.z;
        }
      }
      const pivot = new THREE.Vector3(
        Number.isFinite(minX) ? (minX + maxX) * 0.5 : 0,
        Number.isFinite(minY) ? Math.max(0, minY) : 0,
        Number.isFinite(minZ) ? (minZ + maxZ) * 0.5 : 0,
      );
      const localBounds = Number.isFinite(minX)
        ? new THREE.Box3(
            new THREE.Vector3(minX - pivot.x, minY - pivot.y, minZ - pivot.z),
            new THREE.Vector3(maxX - pivot.x, maxY - pivot.y, maxZ - pivot.z),
          )
        : new THREE.Box3();

      const mechGroup = new THREE.Group();
      mechGroup.name = `mechanism-${ownerId}`;
      mechGroup.position.copy(pivot);

      const mechIdSet = mechIdsByOwner.get(ownerId);
      const isSelected = currentSelectedId === ownerId;
      const isInvalid =
        activeInvalidIds.has(ownerId) ||
        (mechIdSet !== undefined &&
          Array.from(mechIdSet).some((mid) => activeInvalidIds.has(mid)));

      const frontMats: THREE.MeshStandardMaterial[] = [];
      const selectionLoops: THREE.LineLoop[] = [];
      const selectionOutlineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: SELECTION_SAGE,
          transparent: true,
          opacity: 0.95,
          depthTest: true,
        }),
      );
      const invalidLineMats: THREE.LineBasicMaterial[] = [];

      for (let i = 0; i < ownerPanels.length; i += 1) {
        const mp = ownerPanels[i];
        if (!mp) continue;
        addPanelToGroup(
          mechGroup,
          mp,
          colorMode,
          gsm,
          { kind: 'object', id: ownerId },
          false,
          isSelected,
          isInvalid,
          pivot,
          frontMats,
          selectionLoops,
          selectionOutlineMat,
          invalidLineMats,
        );
      }

      root.add(mechGroup);
      itemGroupsById.set(ownerId, mechGroup);
      itemEntriesById.set(ownerId, {
        id: ownerId,
        kind: 'object',
        group: mechGroup,
        pivot,
        localBounds,
        frontMaterials: frontMats,
        selectionOutlines: selectionLoops,
        selectionOutlineMat,
        invalidOutlineMaterials: invalidLineMats,
      });
    }

    // 3. Loose A-Frame Standees
    for (let i = 0; i < pose.standees.length; i += 1) {
      const st = pose.standees[i];
      if (!st) continue;
      const pivot = new THREE.Vector3(
        st.footCenterWorldMm.x,
        st.footCenterWorldMm.y,
        st.footCenterWorldMm.z,
      );

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const panel of [st.frontPanel, st.backPanel, st.basePanel]) {
        for (let j = 0; j < panel.vertices.length; j += 1) {
          const v = panel.vertices[j];
          if (!v) continue;
          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
          if (v.y < minY) minY = v.y;
          if (v.y > maxY) maxY = v.y;
          if (v.z < minZ) minZ = v.z;
          if (v.z > maxZ) maxZ = v.z;
        }
      }
      const localBounds = Number.isFinite(minX)
        ? new THREE.Box3(
            new THREE.Vector3(minX - pivot.x, minY - pivot.y, minZ - pivot.z),
            new THREE.Vector3(maxX - pivot.x, maxY - pivot.y, maxZ - pivot.z),
          )
        : new THREE.Box3();

      const standeeGroup = new THREE.Group();
      standeeGroup.name = `standee-${st.standeeId}`;
      standeeGroup.position.copy(pivot);

      const isSelected = selectedId === st.standeeId;
      const isInvalid = activeInvalidIds.has(st.standeeId);
      const hit: StageSelectionHit = { kind: 'standee', id: st.standeeId };
      const frontMats: THREE.MeshStandardMaterial[] = [];
      const selectionLoops: THREE.LineLoop[] = [];
      const selectionOutlineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: SELECTION_SAGE,
          transparent: true,
          opacity: 0.95,
          depthTest: true,
        }),
      );
      const invalidLineMats: THREE.LineBasicMaterial[] = [];

      addPanelToGroup(
        standeeGroup,
        st.frontPanel,
        colorMode,
        gsm,
        hit,
        false,
        isSelected,
        isInvalid,
        pivot,
        frontMats,
        selectionLoops,
        selectionOutlineMat,
        invalidLineMats,
      );
      addPanelToGroup(
        standeeGroup,
        st.backPanel,
        colorMode,
        gsm,
        hit,
        false,
        isSelected,
        isInvalid,
        pivot,
        frontMats,
        selectionLoops,
        selectionOutlineMat,
        invalidLineMats,
      );
      addPanelToGroup(
        standeeGroup,
        st.basePanel,
        colorMode,
        gsm,
        hit,
        false,
        isSelected,
        isInvalid,
        pivot,
        frontMats,
        selectionLoops,
        selectionOutlineMat,
        invalidLineMats,
      );

      const shadowGeo = trackGeo(new THREE.PlaneGeometry(28, 18));
      const shadowMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: standeeShadowTex,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.set(0, -0.06, 0);
      shadowMesh.renderOrder = 2;
      standeeGroup.add(shadowMesh);

      root.add(standeeGroup);
      itemGroupsById.set(st.standeeId, standeeGroup);
      itemEntriesById.set(st.standeeId, {
        id: st.standeeId,
        kind: 'standee',
        group: standeeGroup,
        pivot,
        localBounds,
        frontMaterials: frontMats,
        selectionOutlines: selectionLoops,
        selectionOutlineMat,
        invalidOutlineMaterials: invalidLineMats,
      });
    }

    // 4. Free-Placed, Selectable, Draggable, Resizable 3D SceneCaption Plaque (R17)
    if (pose.caption && pose.angleDeg > 3) {
      const capGeom = buildCaptionLocalQuad(pose.caption);
      const captionTex = textureCache.getCaptionTexture(
        pose.caption,
        locale,
        colorMode,
        capGeom.widthMm,
        capGeom.heightMm,
      );
      if (captionTex) {
        trackGeo(capGeom.geometry);
        trackGeo(capGeom.outlineGeometry);

        const captionGroup = new THREE.Group();
        captionGroup.name = 'scene-caption-group';
        captionGroup.position.copy(capGeom.centerWorld);
        captionGroup.quaternion.copy(capGeom.quat);

        const captionMat = trackMat(
          new THREE.MeshBasicMaterial({
            map: captionTex,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -1,
            polygonOffsetUnits: -1,
          }),
        );
        const captionMesh = new THREE.Mesh(capGeom.geometry, captionMat);
        captionMesh.name = 'scene-caption-plaque';
        captionMesh.renderOrder = 5;
        const captionHit: StageSelectionHit = { kind: 'caption', id: SCENE_CAPTION_TARGET_ID };
        captionMesh.userData.stageHit = captionHit;
        captionMesh.userData.hitKind = 'caption';
        captionMesh.userData.hitId = SCENE_CAPTION_TARGET_ID;
        captionGroup.add(captionMesh);
        interactiveMeshes.push(captionMesh);

        const hoverOutlineMat = trackMat(
          new THREE.LineBasicMaterial({
            color: SELECTION_SAGE,
            transparent: true,
            opacity: 0.94,
            depthTest: true,
          }),
        );
        const outlineLoop = new THREE.LineLoop(capGeom.outlineGeometry, hoverOutlineMat);
        outlineLoop.name = 'scene-caption-hover-outline';
        outlineLoop.renderOrder = 6;
        outlineLoop.visible =
          (captionHovered || currentSelectedId === SCENE_CAPTION_TARGET_ID) && !cleanCaptureMode;
        captionGroup.add(outlineLoop);

        root.add(captionGroup);
        captionState = {
          group: captionGroup,
          mesh: captionMesh,
          outline: outlineLoop,
          placement: pose.caption.placement,
          restCenterWorld: capGeom.centerWorld.clone(),
          restQuat: capGeom.quat.clone(),
          restUAxis: capGeom.uAxis,
          restVAxis: capGeom.vAxis,
          restNormal: capGeom.normal,
          widthMm: capGeom.widthMm,
          heightMm: capGeom.heightMm,
        };
      } else {
        capGeom.geometry.dispose();
        capGeom.outlineGeometry.dispose();
      }
    }

    // 4.5. Selection frame for a selected floor/backdrop surface stamp or decal
    rebuildDecalSelectionFrame();

    // Apply current animation state immediately so freshly built meshes never jump
    stepAnimations(performance.now());
  };

  const pulsePlacement = (objectId: string): void => {
    placementPulses.set(resolveOwnerId(objectId), performance.now());
  };

  const stepAnimations = (nowMs: number): boolean => {
    let anyActive = false;

    // Step item group animations (pulse, invalid wobble, live drag/resize, spring-backs)
    for (const item of itemEntriesById.values()) {
      let tx = item.pivot.x;
      let ty = item.pivot.y;
      let tz = item.pivot.z;
      let sx = 1;
      let sy = 1;
      let sz = 1;

      // Live resize scale
      if (liveResize && liveResize.id === item.id) {
        sx = liveResize.sx;
        sy = liveResize.sy;
        sz = liveResize.sz;
        const lpx = liveResize.pivotWorld.x - item.pivot.x;
        const lpy = liveResize.pivotWorld.y - item.pivot.y;
        const lpz = liveResize.pivotWorld.z - item.pivot.z;
        tx += lpx * (1 - sx);
        ty += lpy * (1 - sy);
        tz += lpz * (1 - sz);
      } else {
        const resizeSpring = resizeSpringBacks.get(item.id);
        if (resizeSpring) {
          const elapsed = nowMs - resizeSpring.startMs;
          if (elapsed >= SPRING_BACK_DURATION_MS) {
            resizeSpringBacks.delete(item.id);
          } else {
            anyActive = true;
            const e = easeOutCubic(elapsed / SPRING_BACK_DURATION_MS);
            sx = resizeSpring.fromSx + (1 - resizeSpring.fromSx) * e;
            sy = resizeSpring.fromSy + (1 - resizeSpring.fromSy) * e;
            sz = resizeSpring.fromSz + (1 - resizeSpring.fromSz) * e;
            const lpx = resizeSpring.pivotWorld.x - item.pivot.x;
            const lpy = resizeSpring.pivotWorld.y - item.pivot.y;
            const lpz = resizeSpring.pivotWorld.z - item.pivot.z;
            tx += lpx * (1 - sx);
            ty += lpy * (1 - sy);
            tz += lpz * (1 - sz);
          }
        }
      }

      // Live drag transform or 140 ms spring-back
      if (liveDrag && liveDrag.id === item.id) {
        tx += liveDrag.dx;
        ty += liveDrag.dy;
        tz += liveDrag.dz;
      } else {
        const dragSpring = dragSpringBacks.get(item.id);
        if (dragSpring) {
          const elapsed = nowMs - dragSpring.startMs;
          if (elapsed >= SPRING_BACK_DURATION_MS) {
            dragSpringBacks.delete(item.id);
          } else {
            anyActive = true;
            const invE = 1 - easeOutCubic(elapsed / SPRING_BACK_DURATION_MS);
            tx += dragSpring.fromDx * invE;
            ty += dragSpring.fromDy * invE;
            tz += dragSpring.fromDz * invE;
          }
        }
      }

      // 140 ms damped paper-pop spring
      const pulseStart = placementPulses.get(item.id);
      if (pulseStart !== undefined) {
        const elapsed = nowMs - pulseStart;
        if (elapsed >= PULSE_DURATION_MS) {
          placementPulses.delete(item.id);
        } else {
          anyActive = true;
          const t = Math.max(0, elapsed) / 140;
          const pop = 1 + 0.16 * Math.exp(-t * 4.0) * Math.sin(t * Math.PI * 2.15);
          sx *= pop;
          sy *= pop;
          sz *= pop;
        }
      }

      // Pulsing coral rim halo + gentle ±2 mm wobble for invalid/colliding objects
      if (activeInvalidIds.has(item.id)) {
        anyActive = true;
        const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.0085);
        const wobbleX = Math.sin(nowMs * 0.022) * 2.0;
        tx += wobbleX;

        const emissiveIntensity = 0.1 + pulse * 0.2;
        for (let j = 0; j < item.frontMaterials.length; j += 1) {
          const mat = item.frontMaterials[j];
          if (mat) mat.emissiveIntensity = emissiveIntensity;
        }
        const outlineOpacity = 0.55 + pulse * 0.45;
        for (let j = 0; j < item.invalidOutlineMaterials.length; j += 1) {
          const lMat = item.invalidOutlineMaterials[j];
          if (lMat) lMat.opacity = outlineOpacity;
        }
      }

      item.group.position.set(tx, ty, tz);
      item.group.scale.set(sx, sy, sz);
    }

    // Step caption placement pulse / resize spring-back
    if (captionState) {
      let capSx = liveResize && liveResize.id === SCENE_CAPTION_TARGET_ID ? liveResize.sx : 1;
      let capSy = liveResize && liveResize.id === SCENE_CAPTION_TARGET_ID ? liveResize.sy : 1;
      const capR = resizeSpringBacks.get(SCENE_CAPTION_TARGET_ID);
      if (capR) {
        const elapsed = nowMs - capR.startMs;
        if (elapsed >= SPRING_BACK_DURATION_MS) {
          resizeSpringBacks.delete(SCENE_CAPTION_TARGET_ID);
        } else {
          anyActive = true;
          const e = easeOutCubic(elapsed / SPRING_BACK_DURATION_MS);
          capSx = capR.fromSx + (1 - capR.fromSx) * e;
          capSy = capR.fromSy + (1 - capR.fromSy) * e;
        }
      }
      const capPulse = placementPulses.get(SCENE_CAPTION_TARGET_ID);
      if (capPulse !== undefined) {
        const elapsed = nowMs - capPulse;
        if (elapsed >= PULSE_DURATION_MS) {
          placementPulses.delete(SCENE_CAPTION_TARGET_ID);
        } else {
          anyActive = true;
          const t = Math.max(0, elapsed) / 140;
          const pop = 1 + 0.14 * Math.exp(-t * 4.0) * Math.sin(t * Math.PI * 2.15);
          capSx *= pop;
          capSy *= pop;
        }
      }
      captionState.group.scale.set(capSx, capSy, 1);
    }

    // Step floating decal spring-back if active
    if (floatingDecal) {
      const id = floatingDecal.decalId;
      const dSpring = dragSpringBacks.get(id);
      const rSpring = resizeSpringBacks.get(id);
      let finishedBoth = true;

      let dx = liveDrag && liveDrag.id === id ? liveDrag.dx : 0;
      let dy = liveDrag && liveDrag.id === id ? liveDrag.dy : 0;
      let dz = liveDrag && liveDrag.id === id ? liveDrag.dz : 0;
      let lift = liveDrag && liveDrag.id === id ? 0.8 : 0.45;

      if (dSpring) {
        const elapsed = nowMs - dSpring.startMs;
        if (elapsed >= SPRING_BACK_DURATION_MS) {
          dragSpringBacks.delete(id);
        } else {
          finishedBoth = false;
          anyActive = true;
          const invE = 1 - easeOutCubic(elapsed / SPRING_BACK_DURATION_MS);
          dx = dSpring.fromDx * invE;
          dy = dSpring.fromDy * invE;
          dz = dSpring.fromDz * invE;
          lift = 0.8 * invE;
        }
      }

      let sx = liveResize && liveResize.id === id ? liveResize.sx : 1;
      let sy = liveResize && liveResize.id === id ? liveResize.sy : 1;
      let sz = liveResize && liveResize.id === id ? liveResize.sz : 1;
      if (rSpring) {
        const elapsed = nowMs - rSpring.startMs;
        if (elapsed >= SPRING_BACK_DURATION_MS) {
          resizeSpringBacks.delete(id);
        } else {
          finishedBoth = false;
          anyActive = true;
          const e = easeOutCubic(elapsed / SPRING_BACK_DURATION_MS);
          sx = rSpring.fromSx + (1 - rSpring.fromSx) * e;
          sy = rSpring.fromSy + (1 - rSpring.fromSy) * e;
          sz = rSpring.fromSz + (1 - rSpring.fromSz) * e;
        }
      }

      const stillLive =
        (liveDrag && liveDrag.id === id) || (liveResize && liveResize.id === id);

      if (!stillLive && finishedBoth) {
        disposeFloatingDecal();
        if (decalSelectionLoop && !cleanCaptureMode) {
          decalSelectionLoop.visible = true;
        }
      } else {
        floatingDecal.group.position.set(
          floatingDecal.centerWorld.x + floatingDecal.normal.x * lift + dx,
          floatingDecal.centerWorld.y + floatingDecal.normal.y * lift + dy,
          floatingDecal.centerWorld.z + floatingDecal.normal.z * lift + dz,
        );
        floatingDecal.group.scale.set(sx, sy, sz);
      }
    }

    return anyActive;
  };

  const pickInteractiveDetailed = (
    raycaster: THREE.Raycaster,
  ): DetailedPickResult | null => {
    // 1. Check pop-up objects, standees, and caption plaque / placeholder first
    if (interactiveMeshes.length > 0) {
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      for (let i = 0; i < hits.length; i += 1) {
        const first = hits[i];
        if (!first || !first.object.visible) continue;
        const hitData = first.object.userData.stageHit as StageSelectionHit | undefined;
        if (hitData) {
          return { hit: hitData, point: first.point.clone() };
        }
      }
    }

    // 2. Check base stage panels (and detect decal clicks on floor/backdrop)
    if (baseMeshes.length > 0) {
      const baseHits = raycaster.intersectObjects(baseMeshes, false);
      const firstBase = baseHits[0];
      if (firstBase) {
        const hitData = firstBase.object.userData.stageHit as StageSelectionHit | undefined;
        if (hitData) {
          const meta = basePanelMeta.get(hitData.id);
          if (meta && meta.panel.decals && meta.panel.decals.length > 0) {
            const pt2 = projectPointToBasis(
              { x: firstBase.point.x, y: firstBase.point.y, z: firstBase.point.z },
              meta.basis,
            );
            const parentOrder: string[] = [];
            const parentGroups = new Map<string, SolvedDecal3D[]>();
            for (let i = 0; i < meta.panel.decals.length; i += 1) {
              const decal: SolvedDecal3D | undefined = meta.panel.decals[i];
              if (!decal || decal.vertices.length < 2) continue;
              const parentId = decalToParentId.get(decal.id) ?? decal.id;
              const group = parentGroups.get(parentId);
              if (group) group.push(decal);
              else {
                parentOrder.push(parentId);
                parentGroups.set(parentId, [decal]);
              }
            }

            for (let gIdx = parentOrder.length - 1; gIdx >= 0; gIdx -= 1) {
              const parentId = parentOrder[gIdx];
              if (!parentId) continue;
              const group = parentGroups.get(parentId);
              if (!group) continue;

              let minU = Infinity;
              let maxU = -Infinity;
              let minV = Infinity;
              let maxV = -Infinity;

              for (let i = group.length - 1; i >= 0; i -= 1) {
                const decal = group[i];
                if (!decal || decal.vertices.length < 2) continue;
                const poly2 = decal.vertices.map((v) => projectPointToBasis(v, meta.basis));
                for (let j = 0; j < poly2.length; j += 1) {
                  const p = poly2[j];
                  if (!p) continue;
                  if (p.x < minU) minU = p.x;
                  if (p.x > maxU) maxU = p.x;
                  if (p.y < minV) minV = p.y;
                  if (p.y > maxV) maxV = p.y;
                }
                if (decal.isPolyline) {
                  if (pointNearPolyline2D(pt2, poly2, 2.5)) {
                    return {
                      hit: { kind: 'decal', id: parentId },
                      point: firstBase.point.clone(),
                    };
                  }
                } else if (poly2.length >= 3 && pointInPolygon2D(pt2, poly2)) {
                  return {
                    hit: { kind: 'decal', id: parentId },
                    point: firstBase.point.clone(),
                  };
                }
              }

              const spanU = maxU - minU;
              const spanV = maxV - minV;
              if (
                Number.isFinite(minU) &&
                spanU <= 62 &&
                spanV <= 46 &&
                pt2.x >= minU - 1.5 &&
                pt2.x <= maxU + 1.5 &&
                pt2.y >= minV - 1.5 &&
                pt2.y <= maxV + 1.5
              ) {
                return {
                  hit: { kind: 'decal', id: parentId },
                  point: firstBase.point.clone(),
                };
              }
            }
          }
          return { hit: hitData, point: firstBase.point.clone() };
        }
      }
    }

    return null;
  };

  const pickInteractive = (raycaster: THREE.Raycaster): StageSelectionHit | null => {
    return pickInteractiveDetailed(raycaster)?.hit ?? null;
  };

  const dispose = (): void => {
    clearDynamicMeshes();
    standeeShadowTex.dispose();
  };

  return {
    root,
    itemGroupsById,
    update,
    setSelectedId,
    setReplaceTargetIds,
    setCaptionHovered,
    setCleanCaptureMode,
    setLiveDragTransform,
    setLiveCaptionDragPose,
    clearLiveDragTransform,
    setLiveResizeScale,
    clearLiveResizeScale,
    getItemWorldBounds,
    pulsePlacement,
    stepAnimations,
    pickInteractive,
    pickInteractiveDetailed,
    dispose,
  };
}
