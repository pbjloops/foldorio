/**
 * Stage 3D Mesh Builder & Animator (Pooled / Cleanly Disposed)
 *
 * Renders StagePose3D:
 * - baseFront & baseBack with physical cardstock thickness, outer cover color, and decals
 * - Pop-up panels (v-fold, parallel-stage, stage-crest, cross-bridge) with deterministic
 *   stackLayer anti-z-fighting normal offsets
 * - Closed-base A-frame standees gliding smoothly to the front craft tray as trayProgress -> 1
 * - Bilingual 3D SceneCaption plaque
 * - Sage (#2e8b6f) selection highlight, pulsing coral (#df5545) collision halo + ±2 mm wobble,
 *   and 140 ms damped paper-pop spring animation on pulsePlacement()
 */

import * as THREE from 'three';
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
  createSoftEllipseShadowTexture,
  projectPointToBasis,
  type PanelProjectionBasis,
  type StageTextureCache,
} from './textures.ts';
import type { StageAssemblyGuideState, StageSelectionHit } from './types.ts';

interface AnimatedItemEntry {
  readonly id: string;
  readonly group: THREE.Group;
  readonly pivot: THREE.Vector3;
  readonly frontMaterials: THREE.MeshStandardMaterial[];
  readonly invalidOutlineMaterials: THREE.LineBasicMaterial[];
  readonly guideOutlineMaterials: THREE.LineBasicMaterial[];
  readonly isGuideActive: boolean;
}

export interface StageMeshBuilder {
  readonly root: THREE.Group;
  readonly update: (
    scene: CompiledScene,
    pose: StagePose3D,
    colorMode: PrintColorMode,
    locale: 'en' | 'de',
    selectedId: string | null,
    invalidIds: ReadonlySet<string>,
    guideState?: StageAssemblyGuideState | null,
  ) => void;
  readonly pulsePlacement: (objectId: string) => void;
  readonly stepAnimations: (nowMs: number) => boolean;
  readonly pickInteractive: (raycaster: THREE.Raycaster) => StageSelectionHit | null;
  readonly dispose: () => void;
}

const SELECTION_SAGE = '#2e8b6f';
const INVALID_CORAL = '#df5545';
const PAPER_BACK_COLOR = '#f7f2e6';
const BASE_EDGE_COLOR = '#e8dfd0';
const PULSE_DURATION_MS = 180;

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

  // Drop closing duplicate if last matches first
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

function buildCaptionQuadGeometry(caption: SolvedCaption3D): {
  readonly geometry: THREE.BufferGeometry;
  readonly widthMm: number;
  readonly heightMm: number;
} {
  const [bl, br, tr, tl] = caption.quad;
  const n = caption.normal;
  const off = 0.1;

  const widthMm = Math.max(length3(sub3(br, bl)), 4);
  const heightMm = Math.max(length3(sub3(tl, bl)), 4);

  const positions = new Float32Array([
    bl.x + n.x * off, bl.y + n.y * off, bl.z + n.z * off,
    br.x + n.x * off, br.y + n.y * off, br.z + n.z * off,
    tr.x + n.x * off, tr.y + n.y * off, tr.z + n.z * off,

    bl.x + n.x * off, bl.y + n.y * off, bl.z + n.z * off,
    tr.x + n.x * off, tr.y + n.y * off, tr.z + n.z * off,
    tl.x + n.x * off, tl.y + n.y * off, tl.z + n.z * off,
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
  return { geometry, widthMm, heightMm };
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
  let animatedItems: AnimatedItemEntry[] = [];
  let activeInvalidIds: ReadonlySet<string> = new Set();
  let activeGuideState: StageAssemblyGuideState | null = null;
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

  const clearDynamicMeshes = (): void => {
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
    animatedItems = [];
    basePanelMeta.clear();
  };

  interface PanelGuideRenderOptions {
    readonly isGuideActive?: boolean;
    readonly isGhosted?: boolean;
    readonly isStageBaseFocus?: boolean;
    readonly outGuideLineMats?: THREE.LineBasicMaterial[];
  }

  const addPanelToGroup = (
    targetGroup: THREE.Group,
    panel: SolvedPanel3D,
    colorMode: PrintColorMode,
    gsm: 160 | 250,
    hit: StageSelectionHit,
    isBase: boolean,
    isSelected: boolean,
    isInvalid: boolean,
    pivotOffset: THREE.Vector3,
    outFrontMats?: THREE.MeshStandardMaterial[],
    outInvalidLineMats?: THREE.LineBasicMaterial[],
    guideOpts?: PanelGuideRenderOptions,
  ): void => {
    if (panel.vertices.length < 3) return;

    const isGuideActive = Boolean(guideOpts?.isGuideActive);
    const isGhosted = Boolean(guideOpts?.isGhosted);
    const isStageBaseFocus = Boolean(guideOpts?.isStageBaseFocus);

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
    const bumpScale = gsm === 250 ? 0.16 : 0.09;
    const frontTexture = textureCache.getPanelTexture(panel, basis, colorMode);

    const stackLayer = panel.stackLayer ?? 0;
    const crestBoost = panel.role === 'stage-crest' ? 0.03 : 0;
    const frontOffsetMm = isBase ? 0 : stackLayer * 0.055 + crestBoost;
    const thicknessMm = isBase
      ? Math.max(panel.thicknessMm ?? 0.25, 0.3)
      : Math.max(panel.thicknessMm ?? 0.2, 0.14) * 0.55;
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

    const useSageEmissive = !isGhosted && !isInvalid && (isSelected || isGuideActive);
    const frontEmissiveHex = isGhosted
      ? '#000000'
      : isInvalid
        ? INVALID_CORAL
        : useSageEmissive
          ? SELECTION_SAGE
          : '#000000';
    const frontEmissiveIntensity = isGhosted
      ? 0.0
      : isInvalid
        ? 0.18
        : useSageEmissive
          ? 0.12
          : 0.0;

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
        ...(isGhosted
          ? {
              transparent: true,
              opacity: 0.14,
              depthWrite: false,
            }
          : {}),
      }),
    );

    const frontMesh = new THREE.Mesh(frontGeo, frontMat);
    frontMesh.castShadow = !isBase && !isGhosted;
    frontMesh.receiveShadow = !isGhosted;
    if (isGhosted) {
      frontMesh.renderOrder = 3;
    }
    frontMesh.userData.stageHit = hit;
    targetGroup.add(frontMesh);
    outFrontMats?.push(frontMat);

    if (isBase) {
      baseMeshes.push(frontMesh);
      basePanelMeta.set(panel.id, { panel, basis });
    } else if (!isGhosted) {
      interactiveMeshes.push(frontMesh);
    }

    // Back face:
    // - V-fold wings are viewed from both sides across normal play orbit, so render
    //   crisp panel artwork/outlines on both faces (never a blank/dark triangle).
    // - Base panels show outer cover color (or white in B&W mode); other pop-ups show warm paper back.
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
            ...(isGhosted
              ? {
                  transparent: true,
                  opacity: 0.14,
                  depthWrite: false,
                }
              : {}),
          })
        : new THREE.MeshStandardMaterial({
            color: backColorHex,
            bumpMap: paperBump,
            bumpScale: bumpScale * 0.8,
            roughness: 0.9,
            metalness: 0.0,
            side: THREE.FrontSide,
            ...(isGhosted
              ? {
                  transparent: true,
                  opacity: 0.14,
                  depthWrite: false,
                }
              : {}),
          }),
    );
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.castShadow = isBase && !isGhosted;
    backMesh.receiveShadow = !isGhosted;
    if (isGhosted) {
      backMesh.renderOrder = 3;
    }
    backMesh.userData.stageHit = hit;
    targetGroup.add(backMesh);
    if (isDoublePrintedWing) {
      outFrontMats?.push(backMat);
    }

    if (!isBase && !isGhosted) {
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

    // Selection, invalid, or Build Guide perimeter outline highlight
    const showOutline =
      !isGhosted &&
      contourIndices.length >= 3 &&
      (isSelected || isInvalid || isGuideActive || isStageBaseFocus);
    if (showOutline) {
      const outlineColor = isInvalid ? INVALID_CORAL : SELECTION_SAGE;
      const lineGeoF = trackGeo(
        buildOutlineLoopGeometry(
          shiftedVertices,
          contourIndices,
          basis.normal,
          frontOffsetMm + 0.16,
        ),
      );
      const lineGeoB = trackGeo(
        buildOutlineLoopGeometry(
          shiftedVertices,
          contourIndices,
          basis.normal,
          backOffsetMm - 0.16,
        ),
      );
      const lineMat = trackMat(
        new THREE.LineBasicMaterial({
          color: outlineColor,
          transparent: true,
          opacity: isStageBaseFocus ? 0.55 : 0.95,
          depthTest: true,
        }),
      );
      const loopF = new THREE.LineLoop(lineGeoF, lineMat);
      const loopB = new THREE.LineLoop(lineGeoB, lineMat);
      loopF.renderOrder = 6;
      loopB.renderOrder = 6;
      targetGroup.add(loopF, loopB);
      if (isInvalid) {
        outInvalidLineMats?.push(lineMat);
      } else if (isGuideActive) {
        guideOpts?.outGuideLineMats?.push(lineMat);
      }
    }
  };

  const update = (
    scene: CompiledScene,
    pose: StagePose3D,
    colorMode: PrintColorMode,
    locale: 'en' | 'de',
    selectedId: string | null,
    invalidIds: ReadonlySet<string>,
    guideState: StageAssemblyGuideState | null = null,
  ): void => {
    clearDynamicMeshes();
    activeInvalidIds = new Set(invalidIds);
    activeGuideState = guideState;

    const guideKind = guideState?.kind ?? null;
    const guideUpcomingSet =
      guideState && guideState.upcomingMechanismIds.length > 0
        ? new Set(guideState.upcomingMechanismIds)
        : null;
    const guideActiveStandeeSet =
      guideState && guideState.activeStandeeIds.length > 0
        ? new Set(guideState.activeStandeeIds)
        : null;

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
    const isStageBaseStep = guideKind === 'stage-base';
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
      undefined,
      undefined,
      isStageBaseStep ? { isStageBaseFocus: true } : undefined,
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
      undefined,
      undefined,
      isStageBaseStep ? { isStageBaseFocus: true } : undefined,
    );
    root.add(baseGroup);

    // 2. Pop-up Mechanism Panels (grouped per mechanismId for animation & selection)
    // Hidden completely on Build Guide Step 1 ('stage-base') so kids focus on the base fold.
    if (!isStageBaseStep) {
      const panelsByMech = new Map<string, SolvedPanel3D[]>();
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
        const list = panelsByMech.get(p.mechanismId);
        if (list) list.push(p);
        else panelsByMech.set(p.mechanismId, [p]);
      }

      for (const [mechId, mechPanels] of panelsByMech.entries()) {
        // Compute floor anchor pivot for crisp placement pop & collision wobble
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let minZ = Infinity;
        let maxZ = -Infinity;
        for (let i = 0; i < mechPanels.length; i += 1) {
          const mp = mechPanels[i];
          if (!mp) continue;
          for (let j = 0; j < mp.vertices.length; j += 1) {
            const v = mp.vertices[j];
            if (!v) continue;
            if (v.x < minX) minX = v.x;
            if (v.x > maxX) maxX = v.x;
            if (v.y < minY) minY = v.y;
            if (v.z < minZ) minZ = v.z;
            if (v.z > maxZ) maxZ = v.z;
          }
        }
        const pivot = new THREE.Vector3(
          Number.isFinite(minX) ? (minX + maxX) * 0.5 : 0,
          Number.isFinite(minY) ? Math.max(0, minY) : 0,
          Number.isFinite(minZ) ? (minZ + maxZ) * 0.5 : 0,
        );

        const mechGroup = new THREE.Group();
        mechGroup.name = `mechanism-${mechId}`;
        mechGroup.position.copy(pivot);

        const isGuideActive =
          guideKind === 'mechanism' && guideState?.activeMechanismId === mechId;
        const isGhosted =
          guideKind === 'mechanism' &&
          !isGuideActive &&
          Boolean(guideUpcomingSet?.has(mechId));
        const isSelected = !guideState && selectedId === mechId;
        const isInvalid = !isGhosted && activeInvalidIds.has(mechId);
        const frontMats: THREE.MeshStandardMaterial[] = [];
        const invalidLineMats: THREE.LineBasicMaterial[] = [];
        const guideLineMats: THREE.LineBasicMaterial[] = [];

        for (let i = 0; i < mechPanels.length; i += 1) {
          const mp = mechPanels[i];
          if (!mp) continue;
          addPanelToGroup(
            mechGroup,
            mp,
            colorMode,
            gsm,
            { kind: 'object', id: mechId },
            false,
            isSelected,
            isInvalid,
            pivot,
            frontMats,
            invalidLineMats,
            {
              isGuideActive,
              isGhosted,
              outGuideLineMats: guideLineMats,
            },
          );
        }

        root.add(mechGroup);
        animatedItems.push({
          id: mechId,
          group: mechGroup,
          pivot,
          frontMaterials: frontMats,
          invalidOutlineMaterials: invalidLineMats,
          guideOutlineMaterials: guideLineMats,
          isGuideActive,
        });
      }
    }

    // 3. Loose A-Frame Standees
    // Hidden during Build Guide 'stage-base' and 'mechanism' steps; highlighted on 'standees' step.
    const showStandees = !guideState || guideKind === 'standees';
    if (showStandees) {
      for (let i = 0; i < pose.standees.length; i += 1) {
        const st = pose.standees[i];
        if (!st) continue;
        const pivot = new THREE.Vector3(
          st.footCenterWorldMm.x,
          st.footCenterWorldMm.y,
          st.footCenterWorldMm.z,
        );
        const standeeGroup = new THREE.Group();
        standeeGroup.name = `standee-${st.standeeId}`;
        standeeGroup.position.copy(pivot);

        const isGuideActive =
          guideKind === 'standees' &&
          Boolean(guideActiveStandeeSet?.has(st.standeeId));
        const isSelected = !guideState && selectedId === st.standeeId;
        const isInvalid = activeInvalidIds.has(st.standeeId);
        const hit: StageSelectionHit = { kind: 'standee', id: st.standeeId };
        const frontMats: THREE.MeshStandardMaterial[] = [];
        const invalidLineMats: THREE.LineBasicMaterial[] = [];
        const guideLineMats: THREE.LineBasicMaterial[] = [];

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
          invalidLineMats,
          { isGuideActive, outGuideLineMats: guideLineMats },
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
          invalidLineMats,
          { isGuideActive, outGuideLineMats: guideLineMats },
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
          invalidLineMats,
          { isGuideActive, outGuideLineMats: guideLineMats },
        );

        // Subtle grounded elliptical contact shadow underneath standee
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
        animatedItems.push({
          id: st.standeeId,
          group: standeeGroup,
          pivot,
          frontMaterials: frontMats,
          invalidOutlineMaterials: invalidLineMats,
          guideOutlineMaterials: guideLineMats,
          isGuideActive,
        });
      }
    }

    // 4. 3D SceneCaption Plaque (hidden when closed flat <= 3° so it never pokes through baseBack)
    if (pose.caption && pose.angleDeg > 3) {
      const { geometry, widthMm, heightMm } = buildCaptionQuadGeometry(pose.caption);
      const captionTex = textureCache.getCaptionTexture(
        pose.caption,
        locale,
        colorMode,
        widthMm,
        heightMm,
      );
      if (captionTex) {
        trackGeo(geometry);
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
        const captionMesh = new THREE.Mesh(geometry, captionMat);
        captionMesh.name = 'scene-caption-plaque';
        captionMesh.renderOrder = 5;
        captionMesh.userData.stageHit = { kind: 'caption', id: 'scene-caption' } satisfies StageSelectionHit;
        root.add(captionMesh);
        interactiveMeshes.push(captionMesh);
      } else {
        geometry.dispose();
      }
    }

    // 4.5. Selection frame for a selected floor/backdrop surface stamp or decal
    if (!guideState && selectedId && pose.angleDeg > 3) {
      for (const meta of basePanelMeta.values()) {
        const frameGeo = buildSelectedDecalFrameGeometry(
          meta.panel,
          meta.basis,
          decalToParentId,
          selectedId,
        );
        if (frameGeo) {
          trackGeo(frameGeo);
          const frameMat = trackMat(
            new THREE.LineBasicMaterial({
              color: SELECTION_SAGE,
              transparent: true,
              opacity: 0.92,
              depthTest: true,
            }),
          );
          const frameLoop = new THREE.LineLoop(frameGeo, frameMat);
          frameLoop.name = `decal-selection-${selectedId}`;
          frameLoop.renderOrder = 6;
          root.add(frameLoop);
          break;
        }
      }
    }

    // Apply current animation state immediately so freshly built meshes never jump
    stepAnimations(performance.now());
  };

  const pulsePlacement = (objectId: string): void => {
    placementPulses.set(objectId, performance.now());
  };

  const stepAnimations = (nowMs: number): boolean => {
    let anyActive = false;
    const guideReducedMotion = Boolean(activeGuideState?.reducedMotion);

    for (let i = 0; i < animatedItems.length; i += 1) {
      const item = animatedItems[i];
      if (!item) continue;

      // Reset transform to base pivot before applying offsets
      item.group.position.copy(item.pivot);
      item.group.scale.set(1, 1, 1);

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
          item.group.scale.set(pop, pop, pop);
        }
      }

      // Pulsing coral rim halo + gentle ±2 mm wobble for invalid/colliding objects
      if (activeInvalidIds.has(item.id)) {
        anyActive = true;
        const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.0085);
        const wobbleX = Math.sin(nowMs * 0.022) * 2.0;
        item.group.position.x = item.pivot.x + wobbleX;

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
      } else if (item.isGuideActive) {
        // Soft pulsing sage rim & emissive glow for active Build Guide piece
        if (guideReducedMotion) {
          for (let j = 0; j < item.frontMaterials.length; j += 1) {
            const mat = item.frontMaterials[j];
            if (mat) mat.emissiveIntensity = 0.12;
          }
          for (let j = 0; j < item.guideOutlineMaterials.length; j += 1) {
            const lMat = item.guideOutlineMaterials[j];
            if (lMat) lMat.opacity = 0.9;
          }
        } else {
          anyActive = true;
          const pulse = 0.5 + 0.5 * Math.sin(nowMs * 0.0045);
          const emissiveIntensity = 0.06 + pulse * 0.12;
          for (let j = 0; j < item.frontMaterials.length; j += 1) {
            const mat = item.frontMaterials[j];
            if (mat) mat.emissiveIntensity = emissiveIntensity;
          }
          const outlineOpacity = 0.55 + pulse * 0.45;
          for (let j = 0; j < item.guideOutlineMaterials.length; j += 1) {
            const lMat = item.guideOutlineMaterials[j];
            if (lMat) lMat.opacity = outlineOpacity;
          }
        }
      }
    }

    return anyActive;
  };

  const pickInteractive = (raycaster: THREE.Raycaster): StageSelectionHit | null => {
    // 1. Check pop-up objects, standees, and caption plaque first
    if (interactiveMeshes.length > 0) {
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const first = hits[0];
      if (first) {
        const hitData = first.object.userData.stageHit as StageSelectionHit | undefined;
        if (hitData) return hitData;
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
            // Group decals by parent ID preserving paint order, then test topmost first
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

            // Check decals in reverse paint order (user-placed stamps sit above world decals)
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
                    return { kind: 'decal', id: parentId };
                  }
                } else if (poly2.length >= 3 && pointInPolygon2D(pt2, poly2)) {
                  return { kind: 'decal', id: parentId };
                }
              }

              // Compact multi-primitive surface stamps (flowers, stars, footprints, etc.):
              // allow crisp padded bounding-box selection so clicking between tiny petals still hits.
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
                return { kind: 'decal', id: parentId };
              }
            }
          }
          return hitData;
        }
      }
    }

    return null;
  };

  const dispose = (): void => {
    clearDynamicMeshes();
    standeeShadowTex.dispose();
  };

  return {
    root,
    update,
    pulsePlacement,
    stepAnimations,
    pickInteractive,
    dispose,
  };
}
