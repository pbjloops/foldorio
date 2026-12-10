/**
 * Multi-Spread Pop-Up Book 3D Stack & Spread-Flip Animator (WebGL2)
 *
 * Renders tactile stacked cardstock page leaves, warm linen hardcover boards,
 * and a bound cloth spine beneath baseFront (y <= 0) and behind baseBack
 * (tracking theta in [0°, 180°]) when in multi-spread book mode (spreadCount >= 2).
 *
 * Also drives a crisp ~220 ms tactile page-turn leaf animation when switching spreads
 * with flipDirection (-1 | 1), leaving zero residual transforms once settled.
 */

import * as THREE from 'three';
import type { CompiledScene, PrintColorMode, StagePose3D } from '../../core/types.ts';
import type { StageTextureCache } from './textures.ts';
import type { StageBookContext } from './types.ts';

export interface BookStackController {
  readonly root: THREE.Group;
  readonly setBookContext: (info: StageBookContext | null) => {
    readonly flipTriggered: boolean;
  };
  readonly update: (
    scene: CompiledScene | null,
    pose: StagePose3D | null,
    colorMode: PrintColorMode,
  ) => void;
  readonly getDeskDropMm: () => number;
  readonly stepAnimations: (nowMs: number, stageMeshRoot: THREE.Group) => boolean;
  readonly settleFlip: (stageMeshRoot: THREE.Group) => void;
  readonly dispose: () => void;
}

const LEAF_STEP_MM = 1.4;
const LEAF_SOLID_MM = 1.24;
const LEAF_CLEARANCE_MM = 0.08;
const COVER_THICKNESS_MM = 1.35;
const COVER_OVERHANG_MM = 1.6;
const COVER_SPINE_WRAP_MM = 0.7;
const FLIP_DURATION_MS = 220;
const TURN_LEAF_SEGMENTS = 8;

const LEAF_COLOR_LIGHT = '#f6f0e2';
const LEAF_COLOR_ALT = '#efe6d5';
const LEAF_EDGE_LINE_COLOR = '#c5b498';
const COVER_LINEN_COLOR = '#c3af91';
const COVER_LINEN_EDGE_COLOR = '#aa9577';
const SPINE_CLOTH_COLOR = '#a48f72';
const TURN_LEAF_COLOR = '#fbf6eb';

const BW_LEAF_LIGHT = '#f6f6f6';
const BW_LEAF_ALT = '#ececec';
const BW_EDGE_LINE_COLOR = '#c4c4c4';
const BW_COVER_COLOR = '#dedede';
const BW_COVER_EDGE_COLOR = '#c6c6c6';
const BW_SPINE_COLOR = '#bcbcbc';
const BW_TURN_LEAF_COLOR = '#ffffff';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

function normalizeBookContext(info: StageBookContext | null): StageBookContext | null {
  if (!info || info.spreadCount < 2) return null;
  const spreadCount = Math.max(2, Math.floor(info.spreadCount));
  const spreadIndex = clamp(Math.floor(info.spreadIndex), 0, spreadCount - 1);
  return {
    spreadIndex,
    spreadCount,
    flipDirection: info.flipDirection,
  };
}

/**
 * Builds a 2-segment smooth curved spine cloth strip connecting the front cover's
 * outer spine edge to the back cover's outer spine edge at any opening angle theta.
 */
function buildSpineClothGeometry(
  totalWidthMm: number,
  frontTotalDepthMm: number,
  backTotalDepthMm: number,
  thetaRad: number,
): THREE.BufferGeometry {
  const halfW = totalWidthMm * 0.5;
  const cosT = Math.cos(thetaRad);
  const sinT = Math.sin(thetaRad);

  // Front cover outer bottom spine edge
  const fy = -frontTotalDepthMm;
  const fz = -COVER_SPINE_WRAP_MM;

  // Back cover outer spine edge (local (0, +backTotalDepthMm, -COVER_SPINE_WRAP_MM) rotated by -thetaRad around X)
  const by = backTotalDepthMm * cosT + COVER_SPINE_WRAP_MM * sinT;
  const bz = -backTotalDepthMm * sinT - COVER_SPINE_WRAP_MM * cosT;

  // Midpoint with subtle outward bookcloth curve so spine stays strictly outside the inner crease
  let bowY = (cosT - 1) * 0.5;
  let bowZ = -sinT * 0.5;
  const bowLen = Math.hypot(bowY, bowZ);
  if (bowLen > 1e-4) {
    bowY = (bowY / bowLen) * 0.55;
    bowZ = (bowZ / bowLen) * 0.55;
  } else {
    bowY = 0;
    bowZ = -0.55;
  }

  const my = (fy + by) * 0.5 + bowY;
  const mz = (fz + bz) * 0.5 + bowZ;

  // 2 quads (4 triangles) across width [-halfW, +halfW]
  const positions = new Float32Array([
    // Quad 1: front -> mid
    -halfW, fy, fz,
    halfW, fy, fz,
    halfW, my, mz,

    -halfW, fy, fz,
    halfW, my, mz,
    -halfW, my, mz,

    // Quad 2: mid -> back
    -halfW, my, mz,
    halfW, my, mz,
    halfW, by, bz,

    -halfW, my, mz,
    halfW, by, bz,
    -halfW, by, bz,
  ]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds crisp hairline separator lines along the outer 3 edges (left, front/fore, right)
 * of a stacked paper leaf so each spread layer reads clearly without z-fighting.
 */
function appendLeafEdgeLines(
  outPositions: number[],
  widthMm: number,
  depthMm: number,
  yMm: number,
): void {
  const halfW = widthMm * 0.5 + 0.05;
  const zEnd = depthMm + 0.05;
  const zStart = 0.2;

  // Left edge (-X)
  outPositions.push(-halfW, yMm, zStart, -halfW, yMm, zEnd);
  // Fore-edge (+Z)
  outPositions.push(-halfW, yMm, zEnd, halfW, yMm, zEnd);
  // Right edge (+X)
  outPositions.push(halfW, yMm, zEnd, halfW, yMm, zStart);
}

/**
 * Builds a segmented turning page leaf geometry spanning x in [-halfW, +halfW],
 * z in [0, depthMm] with a dynamic mid-page paper bow (bowHeightMm).
 */
function updateTurningLeafGeometry(
  geo: THREE.BufferGeometry,
  widthMm: number,
  depthMm: number,
  bowHeightMm: number,
): void {
  const halfW = widthMm * 0.5;
  const posAttr = geo.getAttribute('position') as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;

  let idx = 0;
  for (let s = 0; s <= TURN_LEAF_SEGMENTS; s += 1) {
    const t = s / TURN_LEAF_SEGMENTS;
    const z = t * depthMm;
    // Parabolic arch peaking at mid-page, zero at spine and fore-edge
    const y = Math.sin(t * Math.PI) * bowHeightMm;

    // Left vertex
    arr[idx] = -halfW;
    arr[idx + 1] = y;
    arr[idx + 2] = z;
    idx += 3;

    // Right vertex
    arr[idx] = halfW;
    arr[idx + 1] = y;
    arr[idx + 2] = z;
    idx += 3;
  }

  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
}

function createTurningLeafGeometry(): THREE.BufferGeometry {
  const vertCount = (TURN_LEAF_SEGMENTS + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let s = 0; s <= TURN_LEAF_SEGMENTS; s += 1) {
    const v = s / TURN_LEAF_SEGMENTS;
    uvs[s * 4] = 0;
    uvs[s * 4 + 1] = v;
    uvs[s * 4 + 2] = 1;
    uvs[s * 4 + 3] = v;

    if (s < TURN_LEAF_SEGMENTS) {
      const a = s * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function createBookStackController(
  textureCache: StageTextureCache,
): BookStackController {
  const root = new THREE.Group();
  root.name = 'foldorio-book-stack';
  root.visible = false;

  const staticStackGroup = new THREE.Group();
  staticStackGroup.name = 'book-static-stack';
  root.add(staticStackGroup);

  // Turning page leaf (pooled, kept outside staticStackGroup so pose rebuilds never interrupt a flip)
  const turningPivot = new THREE.Group();
  turningPivot.name = 'book-turning-leaf-pivot';
  turningPivot.visible = false;
  const turningLeafGeo = createTurningLeafGeometry();
  const turningLeafMat = new THREE.MeshStandardMaterial({
    color: TURN_LEAF_COLOR,
    roughness: 0.88,
    metalness: 0.0,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.96,
    depthWrite: true,
  });
  const turningLeafMesh = new THREE.Mesh(turningLeafGeo, turningLeafMat);
  turningLeafMesh.castShadow = true;
  turningLeafMesh.receiveShadow = true;
  turningLeafMesh.renderOrder = 4;
  turningPivot.add(turningLeafMesh);
  root.add(turningPivot);

  let ownedGeometries: THREE.BufferGeometry[] = [];
  let ownedMaterials: THREE.Material[] = [];

  let bookContext: StageBookContext | null = null;
  let lastStageWidthMm = 180;
  let lastStageHeightMm = 126;
  let lastAngleDeg = 90;
  let lastBaseThicknessMm = 0.3;
  let lastColorMode: PrintColorMode = 'color';
  let deskDropMm = 0;

  // Active spread-flip animation state
  let flipStartMs: number | null = null;
  let flipDirection: -1 | 1 = 1;

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    ownedMaterials.push(m);
    return m;
  };

  const clearStaticStack = (): void => {
    while (staticStackGroup.children.length > 0) {
      const child = staticStackGroup.children[0];
      if (child) staticStackGroup.remove(child);
    }
    for (let i = 0; i < ownedGeometries.length; i += 1) {
      ownedGeometries[i]?.dispose();
    }
    for (let i = 0; i < ownedMaterials.length; i += 1) {
      ownedMaterials[i]?.dispose();
    }
    ownedGeometries = [];
    ownedMaterials = [];
  };

  const computeDeskDrop = (): number => {
    if (!bookContext || bookContext.spreadCount < 2) return 0;
    const frontLeaves = bookContext.spreadCount - 1 - bookContext.spreadIndex;
    const backLeaves = bookContext.spreadIndex;
    const frontTotalDepth =
      lastBaseThicknessMm + LEAF_CLEARANCE_MM + frontLeaves * LEAF_STEP_MM + COVER_THICKNESS_MM;
    const backTotalDepth =
      lastBaseThicknessMm + LEAF_CLEARANCE_MM + backLeaves * LEAF_STEP_MM + COVER_THICKNESS_MM;
    const thetaRad = (clamp(lastAngleDeg, 0, 180) * Math.PI) / 180;
    const frontBottomY = -frontTotalDepth;
    const backBottomY = Math.min(0, backTotalDepth * Math.cos(thetaRad));
    const lowestBookY = Math.min(frontBottomY, backBottomY);
    // Keep birch desk top (DESK_TOP_Y = -0.24) strictly ~0.06 mm below the lowest cover face
    return Math.max(0, -lowestBookY - 0.18);
  };

  const rebuildStaticStack = (): void => {
    clearStaticStack();

    if (!bookContext || bookContext.spreadCount < 2) {
      root.visible = false;
      deskDropMm = 0;
      return;
    }

    root.visible = true;
    deskDropMm = computeDeskDrop();

    const isColoring = lastColorMode === 'coloring-page';
    const paperBump = textureCache.getPaperBump(250);
    const W = lastStageWidthMm;
    const halfH = lastStageHeightMm * 0.5;
    const baseThickness = lastBaseThicknessMm;
    const thetaRad = (clamp(lastAngleDeg, 0, 180) * Math.PI) / 180;

    const frontLeaves = bookContext.spreadCount - 1 - bookContext.spreadIndex;
    const backLeaves = bookContext.spreadIndex;

    const leafMatA = trackMat(
      new THREE.MeshStandardMaterial({
        color: isColoring ? BW_LEAF_LIGHT : LEAF_COLOR_LIGHT,
        bumpMap: paperBump,
        bumpScale: 0.08,
        roughness: 0.9,
        metalness: 0.0,
      }),
    );
    const leafMatB = trackMat(
      new THREE.MeshStandardMaterial({
        color: isColoring ? BW_LEAF_ALT : LEAF_COLOR_ALT,
        bumpMap: paperBump,
        bumpScale: 0.08,
        roughness: 0.91,
        metalness: 0.0,
      }),
    );
    const edgeLineMat = trackMat(
      new THREE.LineBasicMaterial({
        color: isColoring ? BW_EDGE_LINE_COLOR : LEAF_EDGE_LINE_COLOR,
        transparent: true,
        opacity: isColoring ? 0.65 : 0.72,
      }),
    );
    const coverFaceMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isColoring ? BW_COVER_COLOR : COVER_LINEN_COLOR,
        bumpMap: paperBump,
        bumpScale: 0.18,
        roughness: 0.93,
        metalness: 0.0,
      }),
    );
    const coverEdgeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isColoring ? BW_COVER_EDGE_COLOR : COVER_LINEN_EDGE_COLOR,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );
    const coverMaterials: THREE.MeshStandardMaterial[] = [
      coverEdgeMat,
      coverEdgeMat,
      coverFaceMat,
      coverFaceMat,
      coverEdgeMat,
      coverEdgeMat,
    ];
    const spineMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isColoring ? BW_SPINE_COLOR : SPINE_CLOTH_COLOR,
        bumpMap: paperBump,
        bumpScale: 0.16,
        roughness: 0.94,
        metalness: 0.0,
        side: THREE.DoubleSide,
      }),
    );

    // ── 1. Front Stack (below active baseFront, y <= 0) ────────────────────────
    const frontGroup = new THREE.Group();
    frontGroup.name = 'book-front-stack';
    const frontEdgeLinePositions: number[] = [];

    for (let i = 0; i < frontLeaves; i += 1) {
      const stepOutFore = Math.min(i * 0.22, 0.85);
      const stepOutSide = Math.min(i * 0.14, 0.55);
      const leafW = W + stepOutSide * 2;
      const leafD = halfH + stepOutFore;
      const yTop = -baseThickness - LEAF_CLEARANCE_MM - i * LEAF_STEP_MM;
      const yCenter = yTop - LEAF_SOLID_MM * 0.5;

      const leafGeo = trackGeo(new THREE.BoxGeometry(leafW, LEAF_SOLID_MM, leafD));
      const leafMesh = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafMatA : leafMatB);
      leafMesh.position.set(0, yCenter, leafD * 0.5);
      leafMesh.castShadow = true;
      leafMesh.receiveShadow = true;
      frontGroup.add(leafMesh);

      appendLeafEdgeLines(frontEdgeLinePositions, leafW, leafD, yTop - LEAF_SOLID_MM);
    }

    if (frontEdgeLinePositions.length > 0) {
      const lineGeo = trackGeo(new THREE.BufferGeometry());
      lineGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(frontEdgeLinePositions, 3),
      );
      const lines = new THREE.LineSegments(lineGeo, edgeLineMat);
      frontGroup.add(lines);
    }

    // Front hardcover board peeking ~1.6 mm beyond outer edges
    const frontCoverYTop = -baseThickness - LEAF_CLEARANCE_MM - frontLeaves * LEAF_STEP_MM;
    const frontCoverW = W + COVER_OVERHANG_MM * 2;
    const frontCoverD = halfH + COVER_OVERHANG_MM + COVER_SPINE_WRAP_MM;
    const frontCoverGeo = trackGeo(
      new THREE.BoxGeometry(frontCoverW, COVER_THICKNESS_MM, frontCoverD),
    );
    const frontCoverMesh = new THREE.Mesh(frontCoverGeo, coverMaterials);
    frontCoverMesh.position.set(
      0,
      frontCoverYTop - COVER_THICKNESS_MM * 0.5,
      (halfH + COVER_OVERHANG_MM - COVER_SPINE_WRAP_MM) * 0.5,
    );
    frontCoverMesh.castShadow = true;
    frontCoverMesh.receiveShadow = true;
    frontGroup.add(frontCoverMesh);
    staticStackGroup.add(frontGroup);

    // ── 2. Back Stack (behind active baseBack, rotating cleanly with theta) ────
    // Rotation -thetaRad around +X maps local +Y to -n_B(theta) (behind baseBack)
    // and local +Z to +u_B(theta) (along baseBack away from spine).
    const backPivot = new THREE.Group();
    backPivot.name = 'book-back-stack';
    backPivot.rotation.x = -thetaRad;
    const backEdgeLinePositions: number[] = [];

    for (let j = 0; j < backLeaves; j += 1) {
      const stepOutFore = Math.min(j * 0.22, 0.85);
      const stepOutSide = Math.min(j * 0.14, 0.55);
      const leafW = W + stepOutSide * 2;
      const leafD = halfH + stepOutFore;
      const yInner = baseThickness + LEAF_CLEARANCE_MM + j * LEAF_STEP_MM;
      const yCenter = yInner + LEAF_SOLID_MM * 0.5;

      const leafGeo = trackGeo(new THREE.BoxGeometry(leafW, LEAF_SOLID_MM, leafD));
      const leafMesh = new THREE.Mesh(leafGeo, j % 2 === 0 ? leafMatA : leafMatB);
      leafMesh.position.set(0, yCenter, leafD * 0.5);
      leafMesh.castShadow = true;
      leafMesh.receiveShadow = true;
      backPivot.add(leafMesh);

      appendLeafEdgeLines(backEdgeLinePositions, leafW, leafD, yInner + LEAF_SOLID_MM);
    }

    if (backEdgeLinePositions.length > 0) {
      const lineGeo = trackGeo(new THREE.BufferGeometry());
      lineGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(backEdgeLinePositions, 3),
      );
      const lines = new THREE.LineSegments(lineGeo, edgeLineMat);
      backPivot.add(lines);
    }

    // Back hardcover board peeking ~1.6 mm beyond outer edges
    const backCoverYInner = baseThickness + LEAF_CLEARANCE_MM + backLeaves * LEAF_STEP_MM;
    const backCoverW = W + COVER_OVERHANG_MM * 2;
    const backCoverD = halfH + COVER_OVERHANG_MM + COVER_SPINE_WRAP_MM;
    const backCoverGeo = trackGeo(
      new THREE.BoxGeometry(backCoverW, COVER_THICKNESS_MM, backCoverD),
    );
    const backCoverMesh = new THREE.Mesh(backCoverGeo, coverMaterials);
    backCoverMesh.position.set(
      0,
      backCoverYInner + COVER_THICKNESS_MM * 0.5,
      (halfH + COVER_OVERHANG_MM - COVER_SPINE_WRAP_MM) * 0.5,
    );
    backCoverMesh.castShadow = true;
    backCoverMesh.receiveShadow = true;
    backPivot.add(backCoverMesh);
    staticStackGroup.add(backPivot);

    // ── 3. Bound Cloth Spine Strip ─────────────────────────────────────────────
    const frontTotalDepth = -frontCoverYTop + COVER_THICKNESS_MM;
    const backTotalDepth = backCoverYInner + COVER_THICKNESS_MM;
    const spineGeo = trackGeo(
      buildSpineClothGeometry(frontCoverW, frontTotalDepth, backTotalDepth, thetaRad),
    );
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spineMesh.castShadow = true;
    spineMesh.receiveShadow = true;
    staticStackGroup.add(spineMesh);
  };

  const setBookContext = (info: StageBookContext | null): { readonly flipTriggered: boolean } => {
    const prev = bookContext;
    const next = normalizeBookContext(info);
    bookContext = next;

    let flipTriggered = false;
    if (
      next &&
      prev &&
      prev.spreadIndex !== next.spreadIndex &&
      (next.flipDirection === -1 || next.flipDirection === 1)
    ) {
      flipStartMs = performance.now();
      flipDirection = next.flipDirection;
      flipTriggered = true;
    } else {
      flipStartMs = null;
      turningPivot.visible = false;
    }

    rebuildStaticStack();
    return { flipTriggered };
  };

  const update = (
    scene: CompiledScene | null,
    pose: StagePose3D | null,
    colorMode: PrintColorMode,
  ): void => {
    lastColorMode = colorMode;
    if (scene) {
      lastStageWidthMm = scene.document.stage.widthMm;
      lastStageHeightMm = scene.document.stage.heightMm;
    }
    if (pose) {
      lastAngleDeg = pose.angleDeg;
      lastBaseThicknessMm = Math.max(pose.baseFront.thicknessMm ?? 0.25, 0.3);
    }

    turningLeafMat.color.set(colorMode === 'coloring-page' ? BW_TURN_LEAF_COLOR : TURN_LEAF_COLOR);
    turningLeafMat.bumpMap = textureCache.getPaperBump(scene?.paperStock.gsm ?? 250);
    turningLeafMat.bumpScale = 0.1;

    rebuildStaticStack();
  };

  const getDeskDropMm = (): number => deskDropMm;

  const stepAnimations = (nowMs: number, stageMeshRoot: THREE.Group): boolean => {
    if (flipStartMs === null || !bookContext || bookContext.spreadCount < 2) {
      turningPivot.visible = false;
      stageMeshRoot.scale.set(1, 1, 1);
      stageMeshRoot.position.set(0, 0, 0);
      stageMeshRoot.rotation.set(0, 0, 0);
      return false;
    }

    const elapsed = nowMs - flipStartMs;
    if (elapsed >= FLIP_DURATION_MS) {
      flipStartMs = null;
      turningPivot.visible = false;
      stageMeshRoot.scale.set(1, 1, 1);
      stageMeshRoot.position.set(0, 0, 0);
      stageMeshRoot.rotation.set(0, 0, 0);
      return false;
    }

    const u = clamp(elapsed / FLIP_DURATION_MS, 0, 1);
    const e = easeOutCubic(u);
    const clampedTheta = clamp(lastAngleDeg, 0, 180);

    // Sweep turning leaf from front (0°) -> back (theta) when flipDirection === 1,
    // or from back (theta) -> front (0°) when flipDirection === -1.
    let sweepDeg =
      flipDirection === 1
        ? clampedTheta * e
        : clampedTheta * (1 - e);

    // Ensure a graceful lift even when the book is nearly closed (< 28°)
    if (clampedTheta < 28) {
      sweepDeg += Math.sin(u * Math.PI) * (28 - clampedTheta) * 0.55;
    }

    const sweepRad = (sweepDeg * Math.PI) / 180;
    // Offset slightly into the inner fold (+Y, +Z) so the turning leaf never z-fights
    // with baseFront (y = 0) or baseBack (z = 0 at 90°, y = 0 at 180°).
    turningPivot.visible = true;
    turningPivot.position.set(0, 0.35, 0.22);
    turningPivot.rotation.set(-sweepRad, 0, 0);

    // Tactile mid-page paper arch peaking at 50% of the turn (0 at start and end)
    const bowHeightMm = Math.sin(u * Math.PI) * 5.2 * (flipDirection === 1 ? 1 : -1);
    const leafWidthMm = Math.max(20, lastStageWidthMm - 1.4);
    const leafDepthMm = Math.max(12, lastStageHeightMm * 0.5 - 0.5);
    updateTurningLeafGeometry(turningLeafGeo, leafWidthMm, leafDepthMm, bowHeightMm);

    // Crisp fade-out in final 22% so the turning leaf settles onto the destination spread cleanly
    const fadeOpacity = u > 0.78 ? clamp(1 - (u - 0.78) / 0.22, 0, 1) * 0.96 : 0.96;
    turningLeafMat.opacity = fadeOpacity;

    // Subtle vertical pop-open settle on the newly revealed spread (strictly 1.0 when settled)
    const settleScaleY = 0.965 + 0.035 * e;
    stageMeshRoot.scale.set(1, settleScaleY, 1);
    stageMeshRoot.position.set(0, 0, 0);
    stageMeshRoot.rotation.set(0, 0, 0);

    return true;
  };

  const settleFlip = (stageMeshRoot: THREE.Group): void => {
    flipStartMs = null;
    turningPivot.visible = false;
    stageMeshRoot.scale.set(1, 1, 1);
    stageMeshRoot.position.set(0, 0, 0);
    stageMeshRoot.rotation.set(0, 0, 0);
  };

  const dispose = (): void => {
    clearStaticStack();
    turningLeafGeo.dispose();
    turningLeafMat.dispose();
    flipStartMs = null;
    bookContext = null;
  };

  return {
    root,
    setBookContext,
    update,
    getDeskDropMm,
    stepAnimations,
    settleFlip,
    dispose,
  };
}
