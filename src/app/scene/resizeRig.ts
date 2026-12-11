/**
 * 3D Resize Handle Rig (R8 — Continuous 3D Mouse-Drag Resize)
 *
 * Renders screen-space-compensated tactile 3D resize handles around the selected item:
 * - Top-Right Corner Knob ('uniform'): Warm Marigold (#e6a23c) orb with #fffdf7 cream halo
 *   and #25292e outline (diagonal resize arrows).
 * - Top-Center Knob ('scaleY', when bounds.allowHeight): Sage (#2e8b6f) pill-orb 4 mm above
 *   apex with subtle dashed stem (vertical resize arrows).
 * - Right-Edge Mid Knob ('scaleX', when bounds.allowWidth): Sage (#2e8b6f) pill-orb with
 *   subtle dashed stem (horizontal resize arrows).
 *
 * Invisible screen-compensated hit spheres guarantee >= 44 CSS px touch/click targets at
 * every zoom level and are tested at Priority 0 ahead of body drag and camera orbit.
 */

import * as THREE from 'three';
import type { ResizeBoundsResult } from '../../core/types.ts';
import type { ItemWorldBoundsInfo } from './stageMesh.ts';
import type { ResizeHandleKind } from './types.ts';

export interface ResizeHandlePickResult {
  readonly handle: ResizeHandleKind;
  readonly worldPos: THREE.Vector3;
}

export interface ResizeRigController {
  readonly root: THREE.Group;
  readonly setState: (
    bounds: ResizeBoundsResult | null,
    worldBounds: ItemWorldBoundsInfo | null,
    angleDeg: number,
  ) => void;
  readonly updateWorldBounds: (worldBounds: ItemWorldBoundsInfo | null) => void;
  readonly setDraggingHidden: (hidden: boolean) => void;
  readonly setCleanCaptureMode: (clean: boolean) => void;
  readonly setHoveredHandle: (handle: ResizeHandleKind | null) => void;
  readonly setActiveHandle: (
    handle: ResizeHandleKind | null,
    atLimit?: 'min' | 'max' | null,
  ) => void;
  readonly getHandleWorldPos: (handle: ResizeHandleKind) => THREE.Vector3 | null;
  readonly updateScreenScale: (camera: THREE.PerspectiveCamera, viewportHeightPx: number) => void;
  readonly pickHandle: (
    raycaster: THREE.Raycaster,
    camera: THREE.PerspectiveCamera,
    viewportHeightPx: number,
  ) => ResizeHandlePickResult | null;
  readonly dispose: () => void;
}

const MARIGOLD_HEX = '#e6a23c';
const SAGE_HEX = '#2e8b6f';
const CORAL_HEX = '#df5545';
const CREAM_HEX = '#fffdf7';
const INK_HEX = '#25292e';

const MIN_OPEN_ANGLE_DEG = 25;
const HIT_DIAMETER_CSS_PX = 48; // Safely >= 44 CSS px requirement
const VISUAL_DIAMETER_CSS_PX = 28;

export function getCursorForResizeHandle(handle: ResizeHandleKind): string {
  if (handle === 'scaleY') return 'ns-resize';
  if (handle === 'scaleX') return 'ew-resize';
  return 'nwse-resize';
}

function drawKnobCanvasTexture(
  kind: ResizeHandleKind,
  fillHex: string,
  ringHex: string,
  hovered: boolean,
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const cx = size * 0.5;
    const cy = size * 0.5;
    ctx.clearRect(0, 0, size, size);

    // Subtle soft drop shadow for lift over bright paper
    ctx.save();
    ctx.shadowColor = 'rgba(37, 41, 46, 0.28)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;

    if (kind === 'uniform') {
      const outerR = hovered ? 46 : 42;
      const innerR = hovered ? 36 : 33;

      // Cream halo ring
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.fillStyle = CREAM_HEX;
      ctx.fill();
      ctx.restore();

      // Outer dark craft outline
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2);
      ctx.lineWidth = hovered ? 5 : 4;
      ctx.strokeStyle = ringHex;
      ctx.stroke();

      // Marigold orb core
      ctx.beginPath();
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2);
      ctx.fillStyle = fillHex;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK_HEX;
      ctx.stroke();
    } else {
      // Pill-orb shape for scaleY (vertical pill) or scaleX (horizontal pill)
      const isVertical = kind === 'scaleY';
      const w = isVertical ? (hovered ? 72 : 66) : (hovered ? 92 : 84);
      const h = isVertical ? (hovered ? 92 : 84) : (hovered ? 72 : 66);
      const r = Math.min(w, h) * 0.5;
      const x = cx - w * 0.5;
      const y = cy - h * 0.5;

      const tracePill = (px: number, py: number, pw: number, ph: number, pr: number): void => {
        ctx.beginPath();
        ctx.moveTo(px + pr, py);
        ctx.lineTo(px + pw - pr, py);
        ctx.quadraticCurveTo(px + pw, py, px + pw, py + pr);
        ctx.lineTo(px + pw, py + ph - pr);
        ctx.quadraticCurveTo(px + pw, py + ph, px + pw - pr, py + ph);
        ctx.lineTo(px + pr, py + ph);
        ctx.quadraticCurveTo(px, py + ph, px, py + ph - pr);
        ctx.lineTo(px, py + pr);
        ctx.quadraticCurveTo(px, py, px + pr, py);
        ctx.closePath();
      };

      // Cream halo pill
      tracePill(x, y, w, h, r);
      ctx.fillStyle = CREAM_HEX;
      ctx.fill();
      ctx.restore();

      tracePill(x, y, w, h, r);
      ctx.lineWidth = hovered ? 5 : 4;
      ctx.strokeStyle = ringHex;
      ctx.stroke();

      // Inner Sage pill core
      const inset = 8;
      tracePill(x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(4, r - inset));
      ctx.fillStyle = fillHex;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK_HEX;
      ctx.stroke();
    }

    // Crisp vector resize arrows (never font-dependent)
    ctx.strokeStyle = CREAM_HEX;
    ctx.fillStyle = CREAM_HEX;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawArrowhead = (tipX: number, tipY: number, dirX: number, dirY: number, len: number): void => {
      const px = -dirY;
      const py = dirX;
      ctx.beginPath();
      ctx.moveTo(tipX - dirX * len + px * len * 0.72, tipY - dirY * len + py * len * 0.72);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(tipX - dirX * len - px * len * 0.72, tipY - dirY * len - py * len * 0.72);
      ctx.stroke();
    };

    if (kind === 'uniform') {
      // Diagonal double-headed arrow (bottom-left <-> top-right)
      const d = 14.5;
      ctx.beginPath();
      ctx.moveTo(cx - d, cy + d);
      ctx.lineTo(cx + d, cy - d);
      ctx.stroke();
      const invSqrt2 = Math.SQRT1_2;
      drawArrowhead(cx + d, cy - d, invSqrt2, -invSqrt2, 9.5);
      drawArrowhead(cx - d, cy + d, -invSqrt2, invSqrt2, 9.5);
    } else if (kind === 'scaleY') {
      const d = 18;
      ctx.beginPath();
      ctx.moveTo(cx, cy - d);
      ctx.lineTo(cx, cy + d);
      ctx.stroke();
      drawArrowhead(cx, cy - d, 0, -1, 9.5);
      drawArrowhead(cx, cy + d, 0, 1, 9.5);
    } else {
      const d = 18;
      ctx.beginPath();
      ctx.moveTo(cx - d, cy);
      ctx.lineTo(cx + d, cy);
      ctx.stroke();
      drawArrowhead(cx - d, cy, -1, 0, 9.5);
      drawArrowhead(cx + d, cy, 1, 0, 9.5);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface HandleVisualNode {
  readonly kind: ResizeHandleKind;
  readonly group: THREE.Group;
  readonly sprite: THREE.Sprite;
  readonly spriteMat: THREE.SpriteMaterial;
  readonly hitMesh: THREE.Mesh;
  readonly texNormal: THREE.CanvasTexture;
  readonly texHover: THREE.CanvasTexture;
  readonly texLimit: THREE.CanvasTexture;
  readonly stemLine: THREE.LineSegments;
  readonly stemPosAttr: THREE.BufferAttribute;
  readonly stemMat: THREE.LineBasicMaterial;
}

const STEM_DASH_COUNT = 4;

function updateDashedStemPositions(
  attr: THREE.BufferAttribute,
  from: THREE.Vector3,
  to: THREE.Vector3,
): void {
  const arr = attr.array as Float32Array;
  for (let i = 0; i < STEM_DASH_COUNT; i += 1) {
    const t0 = i / STEM_DASH_COUNT;
    const t1 = Math.min(1, t0 + 0.55 / STEM_DASH_COUNT);
    const idx = i * 6;
    arr[idx] = from.x + (to.x - from.x) * t0;
    arr[idx + 1] = from.y + (to.y - from.y) * t0;
    arr[idx + 2] = from.z + (to.z - from.z) * t0;
    arr[idx + 3] = from.x + (to.x - from.x) * t1;
    arr[idx + 4] = from.y + (to.y - from.y) * t1;
    arr[idx + 5] = from.z + (to.z - from.z) * t1;
  }
  attr.needsUpdate = true;
}

export function createResizeRig(): ResizeRigController {
  const root = new THREE.Group();
  root.name = 'foldorio-resize-rig';
  root.visible = false;

  const hitSphereGeo = new THREE.SphereGeometry(1, 12, 10);
  const hitSphereMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
  });

  const makeHandleNode = (kind: ResizeHandleKind): HandleVisualNode => {
    const baseHex = kind === 'uniform' ? MARIGOLD_HEX : SAGE_HEX;
    const texNormal = drawKnobCanvasTexture(kind, baseHex, INK_HEX, false);
    const texHover = drawKnobCanvasTexture(kind, baseHex, baseHex, true);
    const texLimit = drawKnobCanvasTexture(kind, CORAL_HEX, CORAL_HEX, true);

    const group = new THREE.Group();
    group.name = `resize-handle-${kind}`;

    const spriteMat = new THREE.SpriteMaterial({
      map: texNormal,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.renderOrder = 22;
    group.add(sprite);

    const hitMesh = new THREE.Mesh(hitSphereGeo, hitSphereMat);
    hitMesh.name = `resize-hit-${kind}`;
    hitMesh.userData.resizeHandle = kind;
    hitMesh.renderOrder = 21;
    group.add(hitMesh);

    const stemPositions = new Float32Array(STEM_DASH_COUNT * 6);
    const stemPosAttr = new THREE.BufferAttribute(stemPositions, 3);
    const stemGeo = new THREE.BufferGeometry();
    stemGeo.setAttribute('position', stemPosAttr);
    const stemMat = new THREE.LineBasicMaterial({
      color: baseHex,
      transparent: true,
      opacity: 0.78,
      depthTest: false,
    });
    const stemLine = new THREE.LineSegments(stemGeo, stemMat);
    stemLine.renderOrder = 19;
    root.add(stemLine);
    root.add(group);

    return {
      kind,
      group,
      sprite,
      spriteMat,
      hitMesh,
      texNormal,
      texHover,
      texLimit,
      stemLine,
      stemPosAttr,
      stemMat,
    };
  };

  const nodes: Record<ResizeHandleKind, HandleVisualNode> = {
    uniform: makeHandleNode('uniform'),
    scaleY: makeHandleNode('scaleY'),
    scaleX: makeHandleNode('scaleX'),
  };
  const allNodes: readonly HandleVisualNode[] = [nodes.uniform, nodes.scaleY, nodes.scaleX];

  let currentBounds: ResizeBoundsResult | null = null;
  let currentWorldBounds: ItemWorldBoundsInfo | null = null;
  let currentAngleDeg = 90;
  let draggingHidden = false;
  let cleanCaptureMode = false;
  let hoveredHandle: ResizeHandleKind | null = null;
  let activeHandle: ResizeHandleKind | null = null;
  let activeLimit: 'min' | 'max' | null = null;

  const tmpAnchor = new THREE.Vector3();
  const tmpKnobPos = new THREE.Vector3();

  const shouldShowRig = (): boolean => {
    if (!currentBounds || !currentWorldBounds) return false;
    if (draggingHidden || cleanCaptureMode) return false;
    if (currentAngleDeg < MIN_OPEN_ANGLE_DEG) return false;
    return true;
  };

  const syncVisualStyles = (): void => {
    for (let i = 0; i < allNodes.length; i += 1) {
      const node = allNodes[i];
      if (!node) continue;
      const isActive = activeHandle === node.kind;
      const isHovered = hoveredHandle === node.kind;
      const isDimmed = activeHandle !== null && !isActive;

      if (isActive && activeLimit !== null) {
        node.spriteMat.map = node.texLimit;
        node.stemMat.color.set(CORAL_HEX);
      } else if (isActive || isHovered) {
        node.spriteMat.map = node.texHover;
        node.stemMat.color.set(node.kind === 'uniform' ? MARIGOLD_HEX : SAGE_HEX);
      } else {
        node.spriteMat.map = node.texNormal;
        node.stemMat.color.set(node.kind === 'uniform' ? MARIGOLD_HEX : SAGE_HEX);
      }
      node.spriteMat.opacity = isDimmed ? 0.32 : 1.0;
      node.stemMat.opacity = isDimmed ? 0.24 : isActive || isHovered ? 0.95 : 0.72;
    }
  };

  const syncLayout = (): void => {
    const visible = shouldShowRig();
    root.visible = visible;
    if (!visible || !currentBounds || !currentWorldBounds) {
      return;
    }

    const { min, max, center, kind, decalTarget, uAxis, vAxis, normal, widthMm, heightMm } =
      currentWorldBounds;
    const cx = center.x;
    const cy = center.y;
    const cz = center.z;

    const showScaleY = currentBounds.allowHeight && kind !== 'decal';
    const showScaleX = currentBounds.allowWidth && kind !== 'decal';

    if (kind === 'caption' && uAxis && vAxis && normal) {
      // Free-placed Title Plate on floor or backdrop: all 3 handles (uniform, scaleY height, scaleX width)
      const halfW = (widthMm ?? Math.max(12, max.x - min.x)) * 0.5;
      const halfH = (heightMm ?? Math.max(8, currentBounds.current.heightMm)) * 0.5;
      const nLift = 2.0;

      // Top-Right Corner Knob (uniform)
      tmpAnchor.set(
        cx + uAxis.x * halfW + vAxis.x * halfH + normal.x * 0.3,
        cy + uAxis.y * halfW + vAxis.y * halfH + normal.y * 0.3,
        cz + uAxis.z * halfW + vAxis.z * halfH + normal.z * 0.3,
      );
      tmpKnobPos.set(
        tmpAnchor.x + uAxis.x * 3.4 + vAxis.x * 3.4 + normal.x * nLift,
        tmpAnchor.y + uAxis.y * 3.4 + vAxis.y * 3.4 + normal.y * nLift,
        tmpAnchor.z + uAxis.z * 3.4 + vAxis.z * 3.4 + normal.z * nLift,
      );
      nodes.uniform.group.position.copy(tmpKnobPos);
      nodes.uniform.group.visible = true;
      nodes.uniform.stemLine.visible = true;
      updateDashedStemPositions(nodes.uniform.stemPosAttr, tmpAnchor, tmpKnobPos);

      // Top-Center Knob (scaleY height)
      nodes.scaleY.group.visible = showScaleY;
      nodes.scaleY.stemLine.visible = showScaleY;
      if (showScaleY) {
        tmpAnchor.set(
          cx + vAxis.x * halfH + normal.x * 0.3,
          cy + vAxis.y * halfH + normal.y * 0.3,
          cz + vAxis.z * halfH + normal.z * 0.3,
        );
        tmpKnobPos.set(
          tmpAnchor.x + vAxis.x * 4.2 + normal.x * nLift,
          tmpAnchor.y + vAxis.y * 4.2 + normal.y * nLift,
          tmpAnchor.z + vAxis.z * 4.2 + normal.z * nLift,
        );
        nodes.scaleY.group.position.copy(tmpKnobPos);
        updateDashedStemPositions(nodes.scaleY.stemPosAttr, tmpAnchor, tmpKnobPos);
      }

      // Right-Edge Mid Knob (scaleX width)
      nodes.scaleX.group.visible = showScaleX;
      nodes.scaleX.stemLine.visible = showScaleX;
      if (showScaleX) {
        tmpAnchor.set(
          cx + uAxis.x * halfW + normal.x * 0.3,
          cy + uAxis.y * halfW + normal.y * 0.3,
          cz + uAxis.z * halfW + normal.z * 0.3,
        );
        tmpKnobPos.set(
          tmpAnchor.x + uAxis.x * 4.2 + normal.x * nLift,
          tmpAnchor.y + uAxis.y * 4.2 + normal.y * nLift,
          tmpAnchor.z + uAxis.z * 4.2 + normal.z * nLift,
        );
        nodes.scaleX.group.position.copy(tmpKnobPos);
        updateDashedStemPositions(nodes.scaleX.stemPosAttr, tmpAnchor, tmpKnobPos);
      }
    } else if (kind === 'decal' && decalTarget === 'stage-floor') {
      // Floor decal: uniform knob at top-right corner slightly above floor
      tmpAnchor.set(max.x, 0.4, min.z);
      tmpKnobPos.set(max.x + 3.2, 2.4, min.z - 3.2);
      nodes.uniform.group.position.copy(tmpKnobPos);
      nodes.uniform.group.visible = true;
      nodes.uniform.stemLine.visible = true;
      updateDashedStemPositions(nodes.uniform.stemPosAttr, tmpAnchor, tmpKnobPos);

      nodes.scaleY.group.visible = false;
      nodes.scaleY.stemLine.visible = false;
      nodes.scaleX.group.visible = false;
      nodes.scaleX.stemLine.visible = false;
    } else if (kind === 'decal' && decalTarget === 'stage-backdrop') {
      // Backdrop decal: uniform knob at top-right lifted slightly forward from backdrop
      tmpAnchor.set(max.x, max.y, cz);
      tmpKnobPos.set(max.x + 3.2, max.y + 3.2, cz + 2.2);
      nodes.uniform.group.position.copy(tmpKnobPos);
      nodes.uniform.group.visible = true;
      nodes.uniform.stemLine.visible = true;
      updateDashedStemPositions(nodes.uniform.stemPosAttr, tmpAnchor, tmpKnobPos);

      nodes.scaleY.group.visible = false;
      nodes.scaleY.stemLine.visible = false;
      nodes.scaleX.group.visible = false;
      nodes.scaleX.stemLine.visible = false;
    } else {
      // Standing pop-up object or standee
      const zAnchor = cz + (max.z - cz) * 0.25;

      // Top-Right Corner Knob (uniform scale)
      tmpAnchor.set(max.x, max.y, zAnchor);
      tmpKnobPos.set(max.x + 3.6, max.y + 3.6, zAnchor);
      nodes.uniform.group.position.copy(tmpKnobPos);
      nodes.uniform.group.visible = true;
      nodes.uniform.stemLine.visible = true;
      updateDashedStemPositions(nodes.uniform.stemPosAttr, tmpAnchor, tmpKnobPos);

      // Top-Center Knob (scaleY, 4 mm above apex)
      nodes.scaleY.group.visible = showScaleY;
      nodes.scaleY.stemLine.visible = showScaleY;
      if (showScaleY) {
        tmpAnchor.set(cx, max.y, zAnchor);
        tmpKnobPos.set(cx, max.y + 4.4, zAnchor);
        nodes.scaleY.group.position.copy(tmpKnobPos);
        updateDashedStemPositions(nodes.scaleY.stemPosAttr, tmpAnchor, tmpKnobPos);
      }

      // Right-Edge Mid Knob (scaleX)
      nodes.scaleX.group.visible = showScaleX;
      nodes.scaleX.stemLine.visible = showScaleX;
      if (showScaleX) {
        tmpAnchor.set(max.x, cy, zAnchor);
        tmpKnobPos.set(max.x + 4.4, cy, zAnchor);
        nodes.scaleX.group.position.copy(tmpKnobPos);
        updateDashedStemPositions(nodes.scaleX.stemPosAttr, tmpAnchor, tmpKnobPos);
      }
    }

    syncVisualStyles();
  };

  const setState = (
    bounds: ResizeBoundsResult | null,
    worldBounds: ItemWorldBoundsInfo | null,
    angleDeg: number,
  ): void => {
    currentBounds = bounds;
    currentWorldBounds = worldBounds;
    currentAngleDeg = angleDeg;
    if (!bounds) {
      hoveredHandle = null;
      activeHandle = null;
      activeLimit = null;
    }
    syncLayout();
  };

  const updateWorldBounds = (worldBounds: ItemWorldBoundsInfo | null): void => {
    currentWorldBounds = worldBounds;
    syncLayout();
  };

  const setDraggingHidden = (hidden: boolean): void => {
    if (draggingHidden === hidden) return;
    draggingHidden = hidden;
    syncLayout();
  };

  const setCleanCaptureMode = (clean: boolean): void => {
    if (cleanCaptureMode === clean) return;
    cleanCaptureMode = clean;
    syncLayout();
  };

  const setHoveredHandle = (handle: ResizeHandleKind | null): void => {
    if (hoveredHandle === handle) return;
    hoveredHandle = handle;
    syncVisualStyles();
  };

  const setActiveHandle = (
    handle: ResizeHandleKind | null,
    atLimit: 'min' | 'max' | null = null,
  ): void => {
    if (activeHandle === handle && activeLimit === atLimit) return;
    activeHandle = handle;
    activeLimit = atLimit;
    syncVisualStyles();
  };

  const getHandleWorldPos = (handle: ResizeHandleKind): THREE.Vector3 | null => {
    const node = nodes[handle];
    if (!root.visible || !node.group.visible) return null;
    return node.group.position.clone();
  };

  const updateScreenScale = (
    camera: THREE.PerspectiveCamera,
    viewportHeightPx: number,
  ): void => {
    if (!root.visible) return;
    const h = Math.max(viewportHeightPx, 1);
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));

    for (let i = 0; i < allNodes.length; i += 1) {
      const node = allNodes[i];
      if (!node || !node.group.visible) continue;
      const dist = Math.max(20, camera.position.distanceTo(node.group.position));
      const mmPerPx = (2 * dist * tanHalfFov) / h;

      // Screen-compensated invisible hit sphere >= 44 CSS px diameter
      const hitRadiusMm = Math.max(5.2, HIT_DIAMETER_CSS_PX * 0.5 * mmPerPx);
      node.hitMesh.scale.setScalar(hitRadiusMm);

      // Crisp visual knob size ~28 CSS px (slightly boosted on hover/active)
      const isEmphasized = hoveredHandle === node.kind || activeHandle === node.kind;
      const boost = isEmphasized ? 1.16 : 1.0;
      const visualSizeMm = Math.max(6.8, Math.min(13.5, VISUAL_DIAMETER_CSS_PX * mmPerPx)) * boost;
      node.sprite.scale.set(visualSizeMm, visualSizeMm, 1);
    }
  };

  const pickHandle = (
    raycaster: THREE.Raycaster,
    camera: THREE.PerspectiveCamera,
    viewportHeightPx: number,
  ): ResizeHandlePickResult | null => {
    if (!root.visible) return null;
    updateScreenScale(camera, viewportHeightPx);
    root.updateMatrixWorld(true);

    const targets: THREE.Object3D[] = [];
    for (let i = 0; i < allNodes.length; i += 1) {
      const node = allNodes[i];
      if (node && node.group.visible) {
        targets.push(node.hitMesh);
      }
    }
    if (targets.length === 0) return null;

    const hits = raycaster.intersectObjects(targets, false);
    const first = hits[0];
    if (!first) return null;
    const handle = first.object.userData.resizeHandle as ResizeHandleKind | undefined;
    if (!handle) return null;

    return {
      handle,
      worldPos: nodes[handle].group.position.clone(),
    };
  };

  const dispose = (): void => {
    hitSphereGeo.dispose();
    hitSphereMat.dispose();
    for (let i = 0; i < allNodes.length; i += 1) {
      const node = allNodes[i];
      if (!node) continue;
      node.texNormal.dispose();
      node.texHover.dispose();
      node.texLimit.dispose();
      node.spriteMat.dispose();
      node.stemLine.geometry.dispose();
      node.stemMat.dispose();
    }
  };

  return {
    root,
    setState,
    updateWorldBounds,
    setDraggingHidden,
    setCleanCaptureMode,
    setHoveredHandle,
    setActiveHandle,
    getHandleWorldPos,
    updateScreenScale,
    pickHandle,
    dispose,
  };
}
