/**
 * Foldorio Sunlit Birch & Sage Three.js WebGL2 Stage Controller
 *
 * Implements createStage3D() fulfilling every method in src/app/scene/types.ts.
 * Strictly Three.js WebGL2 (never WebGPU), zero external assets, zero TTS.
 */

import * as THREE from 'three';
import type {
  CompiledScene,
  DragPreviewResult,
  DragSession,
  PrintColorMode,
  ResizeBoundsResult,
  SnapZoneCandidate,
  StagePose3D,
  Vec3,
} from '../../core/types.ts';
import { createBookStackController } from './bookStack.ts';
import { createOrbitController, type PrimaryDownAction } from './orbit.ts';
import { createStageOverlays } from './overlays.ts';
import { createStudioRenderer } from './renderer.ts';
import { createResizeRig, getCursorForResizeHandle } from './resizeRig.ts';
import { createSnowfallController } from './snowfall.ts';
import { createStageMeshBuilder, type ItemWorldBoundsInfo } from './stageMesh.ts';
import { StageTextureCache } from './textures.ts';
import type {
  CameraPresetId,
  DragGhostState,
  LiveResizePreview,
  ResizeCommitPatch,
  ResizeHandleKind,
  Stage3DController,
  Stage3DOptions,
  StageAmbienceState,
  StageBookContext,
  StageCaptureOptions,
  StageDebugOverlays,
  StageMoodId,
  StageSelectionHit,
  StageSurfacePoint,
} from './types.ts';

export * from './types.ts';

const DEFAULT_DEBUG_OVERLAYS: StageDebugOverlays = {
  showGlueTabs: false,
  showFoldLines: false,
  showClearanceBoxes: false,
  showCuttingMatGrid: false,
  unlockBackOrbit: false,
};

const DETENT_100_THRESHOLD = 0.035;

interface ActiveDragState {
  readonly hit: StageSelectionHit;
  readonly session: DragSession;
  readonly mode: 'horizontal' | 'backdrop' | 'caption';
  readonly plane: THREE.Plane;
  readonly initialPlacement?: 'front-apron' | 'backdrop-header';
  readonly grabOffsetX: number;
  readonly grabOffsetZ: number;
  lastPreview: DragPreviewResult | null;
  hasMoved: boolean;
}

interface ActiveResizeState {
  readonly objectId: string;
  readonly handle: ResizeHandleKind;
  readonly bounds: ResizeBoundsResult;
  readonly startWorldBounds: ItemWorldBoundsInfo;
  readonly dragPlane: THREE.Plane;
  readonly startPlanePt: THREE.Vector3;
  readonly anchorPt: THREE.Vector3;
  readonly startDir: THREE.Vector3;
  readonly startDist: number;
  lastPatch: ResizeCommitPatch | null;
  lastPreview: LiveResizePreview | null;
  hasMoved: boolean;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function round3(v: number): number {
  return Math.round(v * 1000) / 1000;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function createStage3D(options: Stage3DOptions): Stage3DController {
  const { container, callbacks } = options;

  const studio = createStudioRenderer(container);
  let scheduleRenderRef = (): void => {};
  const textureCache = new StageTextureCache(studio.maxAnisotropy, () => {
    scheduleRenderRef();
  });
  const stageMesh = createStageMeshBuilder(textureCache);
  const bookStack = createBookStackController(textureCache);
  const overlays = createStageOverlays(textureCache);
  const resizeRig = createResizeRig();
  const snowfall = createSnowfallController();

  studio.scene.add(stageMesh.root);
  studio.scene.add(bookStack.root);
  studio.scene.add(overlays.root);
  studio.scene.add(resizeRig.root);
  studio.scene.add(snowfall.root);

  let currentScene: CompiledScene | null = null;
  let currentPose: StagePose3D | null = null;
  let colorMode: PrintColorMode = 'color';
  let locale: 'en' | 'de' = 'en';
  let selectedId: string | null = null;
  let invalidIds = new Set<string>();
  let debugOverlays: StageDebugOverlays = { ...DEFAULT_DEBUG_OVERLAYS };
  let ambience: StageAmbienceState = {
    snowfall: false,
    mood: 'morning',
    winterLight: false,
    reducedMotion: false,
  };
  let resizeBounds: ResizeBoundsResult | null = null;
  let craftProMode = false;

  let activeDrag: ActiveDragState | null = null;
  let activeResize: ActiveResizeState | null = null;
  let legacyDraggingHit: StageSelectionHit | null = null;
  let pendingGhostCandidate: SnapZoneCandidate | null = null;
  let lastHoveredGhostIndex: number | null = null;
  let lastHoveredHandle: ResizeHandleKind | null = null;

  let disposed = false;
  let rafId: number | null = null;
  let needsRender = true;

  const INSET_TRANSITION_MS = 260;
  let currentBottomInsetPx = 0;
  let insetFromPx = 0;
  let insetToPx = 0;
  let insetStartMs = 0;
  let insetAnimating = false;

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const backPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const tmpBackNormal = new THREE.Vector3();
  const tmpBackOrigin = new THREE.Vector3();
  const tmpIntersect = new THREE.Vector3();
  const tmpProject = new THREE.Vector3();
  const tmpCamDir = new THREE.Vector3();
  const tmpPlaneNormal = new THREE.Vector3();
  const tmpVec = new THREE.Vector3();

  const isReducedMotion = (): boolean => {
    if (ambience.reducedMotion) return true;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  };

  const getViewportHeightPx = (): number => {
    return studio.renderer.domElement.clientHeight || container.clientHeight || 600;
  };

  const syncResizeRig = (): void => {
    const worldBounds = resizeBounds
      ? stageMesh.getItemWorldBounds(resizeBounds.objectId)
      : null;
    resizeRig.setState(
      resizeBounds,
      worldBounds,
      currentPose?.angleDeg ?? 90,
    );
  };

  const stepBottomInset = (nowMs: number): boolean => {
    if (!insetAnimating) return false;
    const t = clamp((nowMs - insetStartMs) / INSET_TRANSITION_MS, 0, 1);
    const inv = 1 - t;
    const eased = 1 - inv * inv * inv;
    currentBottomInsetPx = insetFromPx + (insetToPx - insetFromPx) * eased;
    studio.setViewOffsetY(currentBottomInsetPx * 0.5);
    if (t >= 1) {
      currentBottomInsetPx = insetToPx;
      studio.setViewOffsetY(currentBottomInsetPx * 0.5);
      insetAnimating = false;
      return false;
    }
    return true;
  };

  const renderNow = (nowMs: number): boolean => {
    const camAnimating = orbit.step(nowMs);
    const viewInsetAnimating = stepBottomInset(nowMs);
    const meshAnimating = stageMesh.stepAnimations(nowMs);
    const bookAnimating = bookStack.stepAnimations(nowMs, stageMesh.root);
    const ghostAnimating = overlays.stepAnimations(nowMs);
    const lightAnimating = studio.stepLighting(nowMs);
    const thetaDeg = currentPose ? currentPose.angleDeg : 90;
    const snowAnimating = snowfall.step(nowMs, thetaDeg, colorMode);

    if (resizeRig.root.visible) {
      if (meshAnimating && resizeBounds) {
        resizeRig.updateWorldBounds(stageMesh.getItemWorldBounds(resizeBounds.objectId));
      }
      resizeRig.updateScreenScale(studio.camera, getViewportHeightPx());
    }

    studio.renderer.render(studio.scene, studio.camera);
    needsRender = false;
    return (
      camAnimating ||
      viewInsetAnimating ||
      meshAnimating ||
      bookAnimating ||
      ghostAnimating ||
      lightAnimating ||
      snowAnimating
    );
  };

  const tick = (nowMs: number): void => {
    rafId = null;
    if (disposed) return;
    const keepAnimating = renderNow(nowMs);
    if (keepAnimating || needsRender) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const scheduleRender = (): void => {
    if (disposed) return;
    needsRender = true;
    if (rafId === null) {
      rafId = window.requestAnimationFrame(tick);
    }
  };
  scheduleRenderRef = scheduleRender;

  const setRayFromClient = (clientX: number, clientY: number): boolean => {
    const rect = studio.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, studio.camera);
    return true;
  };

  const getBackdropBasis = (): {
    readonly origin: Vec3;
    readonly uAxis: Vec3;
    readonly vAxis: Vec3;
    readonly normal: Vec3;
    readonly plane: THREE.Plane;
  } | null => {
    if (!currentPose) return null;
    const verts = currentPose.baseBack.vertices;
    const v0 = verts[0];
    const v1 = verts[1];
    const v3 = verts[3];
    if (!v0 || !v1 || !v3) return null;

    const n = currentPose.baseBack.normal;
    tmpBackNormal.set(n.x, n.y, n.z).normalize();
    tmpBackOrigin.set(v0.x, v0.y, v0.z);
    backPlane.setFromNormalAndCoplanarPoint(tmpBackNormal, tmpBackOrigin);

    const ux = v1.x - v0.x;
    const uy = v1.y - v0.y;
    const uz = v1.z - v0.z;
    const uLen = Math.hypot(ux, uy, uz);

    const vx = v3.x - v0.x;
    const vy = v3.y - v0.y;
    const vz = v3.z - v0.z;
    const vLen = Math.hypot(vx, vy, vz);
    if (uLen < 1e-5 || vLen < 1e-5) return null;

    return {
      origin: v0,
      uAxis: { x: ux / uLen, y: uy / uLen, z: uz / uLen },
      vAxis: { x: vx / vLen, y: vy / vLen, z: vz / vLen },
      normal: { x: tmpBackNormal.x, y: tmpBackNormal.y, z: tmpBackNormal.z },
      plane: backPlane.clone(),
    };
  };

  const projectWorldPointOnBackdrop = (
    pt: THREE.Vector3,
  ): { readonly x: number; readonly z: number } | null => {
    const basis = getBackdropBasis();
    if (!basis) return null;
    const distFromSpine =
      (pt.x - basis.origin.x) * basis.vAxis.x +
      (pt.y - basis.origin.y) * basis.vAxis.y +
      (pt.z - basis.origin.z) * basis.vAxis.z;
    return { x: pt.x, z: distFromSpine };
  };

  const projectPointerToStageMm = (
    clientX: number,
    clientY: number,
  ): { readonly x: number; readonly z: number } | null => {
    if (!setRayFromClient(clientX, clientY)) return null;
    const hit = raycaster.ray.intersectPlane(floorPlane, tmpIntersect);
    if (!hit) return null;
    return { x: tmpIntersect.x, z: tmpIntersect.z };
  };

  const computeCaptionSurfaceFrame = (
    placement: 'front-apron' | 'backdrop-header',
    xMm: number,
    yMm: number,
  ): {
    readonly centerWorldMm: Vec3;
    readonly uAxis: Vec3;
    readonly vAxis: Vec3;
    readonly normal: Vec3;
  } => {
    if (placement === 'backdrop-header') {
      const basis = getBackdropBasis();
      if (basis) {
        return {
          centerWorldMm: {
            x: xMm,
            y: basis.origin.y + basis.vAxis.y * yMm,
            z: basis.origin.z + basis.vAxis.z * yMm,
          },
          uAxis: basis.uAxis,
          vAxis: basis.vAxis,
          normal: basis.normal,
        };
      }
    }
    return {
      centerWorldMm: { x: xMm, y: 0, z: yMm },
      uAxis: { x: 1, y: 0, z: 0 },
      vAxis: { x: 0, y: 0, z: -1 },
      normal: { x: 0, y: 1, z: 0 },
    };
  };

  const projectRayToStageSurface = (): StageSurfacePoint | null => {
    const stageHalfD = (currentScene?.document.stage.heightMm ?? 126) * 0.5;
    const angleDeg = currentPose?.angleDeg ?? 90;

    const floorHit = raycaster.ray.intersectPlane(floorPlane, new THREE.Vector3());
    const basis = angleDeg > 12 ? getBackdropBasis() : null;
    const backHit = basis
      ? raycaster.ray.intersectPlane(basis.plane, new THREE.Vector3())
      : null;
    const backProj = backHit ? projectWorldPointOnBackdrop(backHit) : null;

    const backValid =
      backHit !== null &&
      backProj !== null &&
      backProj.z >= 0 &&
      backProj.z <= stageHalfD + 24;
    const floorValid = floorHit !== null && floorHit.z >= 0;

    if (backValid && floorValid && backHit && floorHit && backProj) {
      // Pick whichever plane is closer to the camera along the ray
      const distBack = backHit.distanceToSquared(studio.camera.position);
      const distFloor = floorHit.distanceToSquared(studio.camera.position);
      if (distBack < distFloor) {
        return { surface: 'backdrop-header', xMm: backProj.x, yMm: backProj.z };
      }
      return { surface: 'front-apron', xMm: floorHit.x, yMm: floorHit.z };
    }
    if (backValid && backProj) {
      return { surface: 'backdrop-header', xMm: backProj.x, yMm: backProj.z };
    }
    if (floorValid && floorHit) {
      return { surface: 'front-apron', xMm: floorHit.x, yMm: floorHit.z };
    }
    if (backProj && backProj.z >= -10 && angleDeg > 12) {
      return { surface: 'backdrop-header', xMm: backProj.x, yMm: Math.max(0, backProj.z) };
    }
    if (floorHit) {
      return { surface: 'front-apron', xMm: floorHit.x, yMm: Math.max(0, floorHit.z) };
    }
    return null;
  };

  const projectPointerToStageSurface = (
    clientX: number,
    clientY: number,
  ): StageSurfacePoint | null => {
    if (!setRayFromClient(clientX, clientY)) return null;
    return projectRayToStageSurface();
  };

  const setCaptionDropGhost = (
    opts: {
      readonly placement: 'front-apron' | 'backdrop-header';
      readonly xMm: number;
      readonly yMm: number;
      readonly widthMm: number;
      readonly heightMm: number;
      readonly overlapsGlueZone?: boolean;
    } | null,
  ): void => {
    if (!opts) {
      overlays.setLiveDragLandingPad(null);
      scheduleRender();
      return;
    }
    const frame = computeCaptionSurfaceFrame(opts.placement, opts.xMm, opts.yMm);
    overlays.setLiveDragLandingPad({
      centerWorldMm: frame.centerWorldMm,
      widthMm: opts.widthMm,
      depthMm: opts.heightMm,
      valid: !opts.overlapsGlueZone,
      snapped: false,
      uAxis: frame.uAxis,
      vAxis: frame.vAxis,
      normal: frame.normal,
    });
    scheduleRender();
  };

  const projectPointerForSelection = (
    hit: StageSelectionHit,
    clientX: number,
    clientY: number,
  ): { readonly x: number; readonly z: number } | null => {
    if (hit.kind === 'decal' && currentScene && currentPose) {
      const dec = currentScene.document.decals.find((d) => d.id === hit.id);
      if (dec && dec.target === 'stage-backdrop') {
        if (!setRayFromClient(clientX, clientY)) return null;
        const basis = getBackdropBasis();
        if (basis) {
          const backHit = raycaster.ray.intersectPlane(basis.plane, tmpIntersect);
          if (backHit) {
            return projectWorldPointOnBackdrop(backHit);
          }
        }
      }
    }
    return projectPointerToStageMm(clientX, clientY);
  };

  const projectWorldMmToClient = (
    worldMm: Vec3,
  ): { readonly x: number; readonly y: number } | null => {
    const width = studio.renderer.domElement.clientWidth || container.clientWidth;
    const height = studio.renderer.domElement.clientHeight || container.clientHeight;
    if (width <= 0 || height <= 0) return null;

    tmpProject.set(worldMm.x, worldMm.y, worldMm.z);
    tmpProject.project(studio.camera);
    if (tmpProject.z < -1 || tmpProject.z > 1) return null;

    return {
      x: (tmpProject.x * 0.5 + 0.5) * width,
      y: (-tmpProject.y * 0.5 + 0.5) * height,
    };
  };

  const beginResizeDrag = (
    handle: ResizeHandleKind,
    handleWorldPos: THREE.Vector3,
  ): boolean => {
    if (!resizeBounds) return false;
    const startWorldBounds = stageMesh.getItemWorldBounds(resizeBounds.objectId);
    if (!startWorldBounds) return false;

    const dragPlane = new THREE.Plane();
    studio.camera.getWorldDirection(tmpCamDir);

    if (startWorldBounds.kind === 'caption' && startWorldBounds.normal) {
      dragPlane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(
          startWorldBounds.normal.x,
          startWorldBounds.normal.y,
          startWorldBounds.normal.z,
        ),
        handleWorldPos,
      );
    } else if (startWorldBounds.kind === 'decal' && startWorldBounds.decalTarget === 'stage-floor') {
      dragPlane.setFromNormalAndCoplanarPoint(
        new THREE.Vector3(0, 1, 0),
        handleWorldPos,
      );
    } else if (
      startWorldBounds.kind === 'decal' &&
      startWorldBounds.decalTarget === 'stage-backdrop'
    ) {
      const basis = getBackdropBasis();
      if (basis) {
        dragPlane.setFromNormalAndCoplanarPoint(
          new THREE.Vector3(basis.normal.x, basis.normal.y, basis.normal.z),
          handleWorldPos,
        );
      } else {
        tmpPlaneNormal.copy(tmpCamDir).negate().normalize();
        dragPlane.setFromNormalAndCoplanarPoint(tmpPlaneNormal, handleWorldPos);
      }
    } else if (handle === 'scaleY') {
      // Vertical plane containing +Y facing the camera horizontally
      tmpPlaneNormal.set(tmpCamDir.x, 0, tmpCamDir.z);
      if (tmpPlaneNormal.lengthSq() < 1e-4) {
        tmpPlaneNormal.set(0, 0, 1);
      } else {
        tmpPlaneNormal.normalize();
      }
      dragPlane.setFromNormalAndCoplanarPoint(tmpPlaneNormal, handleWorldPos);
    } else if (handle === 'scaleX') {
      // Plane containing +X facing the camera most directly
      tmpPlaneNormal.set(0, tmpCamDir.y, tmpCamDir.z);
      if (tmpPlaneNormal.lengthSq() < 1e-4) {
        tmpPlaneNormal.set(0, 0, 1);
      } else {
        tmpPlaneNormal.normalize();
      }
      dragPlane.setFromNormalAndCoplanarPoint(tmpPlaneNormal, handleWorldPos);
    } else {
      // Camera-facing plane through handle anchor for uniform corner resize
      tmpPlaneNormal.copy(tmpCamDir).negate().normalize();
      dragPlane.setFromNormalAndCoplanarPoint(tmpPlaneNormal, handleWorldPos);
    }

    const startPlanePt = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(dragPlane, startPlanePt)) {
      startPlanePt.copy(handleWorldPos);
    }

    const anchorPt =
      startWorldBounds.kind === 'decal' || startWorldBounds.kind === 'caption'
        ? new THREE.Vector3(
            startWorldBounds.center.x,
            startWorldBounds.center.y,
            startWorldBounds.center.z,
          )
        : new THREE.Vector3(
            startWorldBounds.center.x,
            startWorldBounds.min.y,
            handleWorldPos.z,
          );

    const startDir = new THREE.Vector3().subVectors(startPlanePt, anchorPt);
    // Project startDir onto dragPlane for uniform radial measurement
    const nDot = startDir.dot(dragPlane.normal);
    startDir.addScaledVector(dragPlane.normal, -nDot);
    const startDist = Math.max(startDir.length(), 8);
    if (startDir.lengthSq() > 1e-6) {
      startDir.normalize();
    } else {
      startDir.set(Math.SQRT1_2, Math.SQRT1_2, 0);
    }

    activeResize = {
      objectId: resizeBounds.objectId,
      handle,
      bounds: resizeBounds,
      startWorldBounds,
      dragPlane,
      startPlanePt,
      anchorPt,
      startDir,
      startDist,
      lastPatch: null,
      lastPreview: null,
      hasMoved: false,
    };

    resizeRig.setActiveHandle(handle, null);
    studio.renderer.domElement.style.cursor = getCursorForResizeHandle(handle);
    callbacks?.onResizeStart?.(resizeBounds.objectId, handle);
    scheduleRender();
    return true;
  };

  const handleResizeDragMove = (clientX: number, clientY: number): void => {
    if (!activeResize) return;
    if (!setRayFromClient(clientX, clientY)) return;
    const hitPt = raycaster.ray.intersectPlane(activeResize.dragPlane, tmpIntersect);
    if (!hitPt) return;

    const { bounds, handle, startWorldBounds } = activeResize;
    const lim = craftProMode ? bounds.pro : bounds.safe;
    const curScale = Math.max(bounds.current.scale, 1e-3);
    const curScaleX = Math.max(bounds.current.scaleX, 1e-3);
    const curScaleY = Math.max(bounds.current.scaleY, 1e-3);
    const curW = Math.max(bounds.current.widthMm, 1);
    const curH = Math.max(bounds.current.heightMm, 1);

    let nextScale = curScale;
    let nextScaleX = curScaleX;
    let nextScaleY = curScaleY;
    let atLimit: 'min' | 'max' | null = null;
    let limitReason: string | undefined;
    let patch: ResizeCommitPatch;

    if (handle === 'scaleY') {
      const deltaY =
        startWorldBounds.kind === 'caption' && startWorldBounds.vAxis
          ? 2 *
            ((hitPt.x - activeResize.startPlanePt.x) * startWorldBounds.vAxis.x +
              (hitPt.y - activeResize.startPlanePt.y) * startWorldBounds.vAxis.y +
              (hitPt.z - activeResize.startPlanePt.z) * startWorldBounds.vAxis.z)
          : hitPt.y - activeResize.startPlanePt.y;
      let rawScaleY = curScaleY * ((curH + deltaY) / curH);
      if (
        Math.abs(rawScaleY - 1.0) < DETENT_100_THRESHOLD &&
        lim.minScaleY <= 1.0 &&
        lim.maxScaleY >= 1.0
      ) {
        rawScaleY = 1.0;
      }
      if (rawScaleY <= lim.minScaleY + 1e-4) {
        atLimit = 'min';
        limitReason = bounds.limitReasons.minSize;
      } else if (rawScaleY >= lim.maxScaleY - 1e-4) {
        atLimit = 'max';
        limitReason = bounds.limitReasons.maxHeight;
      }
      nextScaleY = round3(clamp(rawScaleY, lim.minScaleY, lim.maxScaleY));
      nextScaleX = round3(curScaleX);
      nextScale = round3(curScale);
      patch = { scale: nextScale, scaleX: nextScaleX, scaleY: nextScaleY };
    } else if (handle === 'scaleX') {
      const deltaX =
        startWorldBounds.kind === 'caption' && startWorldBounds.uAxis
          ? (hitPt.x - activeResize.startPlanePt.x) * startWorldBounds.uAxis.x +
            (hitPt.y - activeResize.startPlanePt.y) * startWorldBounds.uAxis.y +
            (hitPt.z - activeResize.startPlanePt.z) * startWorldBounds.uAxis.z
          : hitPt.x - activeResize.startPlanePt.x;
      let rawScaleX = curScaleX * ((curW + 2 * deltaX) / curW);
      if (
        Math.abs(rawScaleX - 1.0) < DETENT_100_THRESHOLD &&
        lim.minScaleX <= 1.0 &&
        lim.maxScaleX >= 1.0
      ) {
        rawScaleX = 1.0;
      }
      if (rawScaleX <= lim.minScaleX + 1e-4) {
        atLimit = 'min';
        limitReason = bounds.limitReasons.minSize;
      } else if (rawScaleX >= lim.maxScaleX - 1e-4) {
        atLimit = 'max';
        limitReason = bounds.limitReasons.maxWidth;
      }
      nextScaleX = round3(clamp(rawScaleX, lim.minScaleX, lim.maxScaleX));
      nextScaleY = round3(curScaleY);
      nextScale = round3(curScale);
      patch = { scale: nextScale, scaleX: nextScaleX, scaleY: nextScaleY };
    } else {
      // Uniform top-right corner knob
      tmpVec.subVectors(hitPt, activeResize.anchorPt);
      const nDot = tmpVec.dot(activeResize.dragPlane.normal);
      tmpVec.addScaledVector(activeResize.dragPlane.normal, -nDot);
      const ratio = tmpVec.dot(activeResize.startDir) / activeResize.startDist;
      let rawScale = curScale * ratio;
      if (
        Math.abs(rawScale - 1.0) < DETENT_100_THRESHOLD &&
        lim.minScale <= 1.0 &&
        lim.maxScale >= 1.0
      ) {
        rawScale = 1.0;
      }
      if (rawScale <= lim.minScale + 1e-4) {
        atLimit = 'min';
        limitReason = bounds.limitReasons.minSize;
      } else if (rawScale >= lim.maxScale - 1e-4) {
        atLimit = 'max';
        const maxHFactor = lim.maxHeightMm / curH;
        const maxWFactor = lim.maxWidthMm / curW;
        limitReason =
          maxHFactor <= maxWFactor
            ? bounds.limitReasons.maxHeight
            : bounds.limitReasons.maxWidth;
      }
      const clampedScale = clamp(rawScale, lim.minScale, lim.maxScale);
      const wasUniform =
        Math.abs(curScaleX - curScale) < 1e-3 && Math.abs(curScaleY - curScale) < 1e-3;
      if (wasUniform) {
        nextScale = round3(clampedScale);
        nextScaleX = nextScale;
        nextScaleY = nextScale;
        patch = { scale: nextScale };
      } else {
        const effRatio = clampedScale / curScale;
        nextScale = round3(clampedScale);
        nextScaleX = round3(clamp(curScaleX * effRatio, lim.minScaleX, lim.maxScaleX));
        nextScaleY = round3(clamp(curScaleY * effRatio, lim.minScaleY, lim.maxScaleY));
        patch = { scale: nextScale, scaleX: nextScaleX, scaleY: nextScaleY };
      }
    }

    const sxRatio = nextScaleX / curScaleX;
    const syRatio = nextScaleY / curScaleY;
    const szRatio = handle === 'uniform' ? nextScale / curScale : 1;

    stageMesh.setLiveResizeScale(
      activeResize.objectId,
      sxRatio,
      syRatio,
      startWorldBounds.baseAnchor,
      szRatio,
    );

    const liveBounds = stageMesh.getItemWorldBounds(activeResize.objectId);
    resizeRig.updateWorldBounds(liveBounds);
    resizeRig.setActiveHandle(handle, atLimit);

    const handlePos = resizeRig.getHandleWorldPos(handle);
    const rect = studio.renderer.domElement.getBoundingClientRect();
    const fallbackClientPos = {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
    const clientPos =
      (handlePos
        ? projectWorldMmToClient({ x: handlePos.x, y: handlePos.y, z: handlePos.z })
        : null) ?? fallbackClientPos;

    const preview: LiveResizePreview = {
      objectId: activeResize.objectId,
      handle,
      scale: nextScale,
      scaleX: nextScaleX,
      scaleY: nextScaleY,
      widthMm: round1(curW * sxRatio),
      heightMm: round1(curH * syRatio),
      atLimit,
      ...(limitReason ? { limitReason } : {}),
      clientPos,
    };

    activeResize.hasMoved = true;
    activeResize.lastPatch = patch;
    activeResize.lastPreview = preview;
    callbacks?.onResizePreview?.(preview);
    scheduleRender();
  };

  const handleResizeDragEnd = (moved: boolean, cancelled: boolean): void => {
    studio.renderer.domElement.style.cursor = 'default';
    resizeRig.setActiveHandle(null, null);
    callbacks?.onResizePreview?.(null);

    const current = activeResize;
    activeResize = null;
    if (!current) return;

    if (cancelled || !moved || !current.lastPatch) {
      stageMesh.clearLiveResizeScale(
        current.objectId,
        cancelled && current.hasMoved,
        isReducedMotion(),
      );
      resizeRig.updateWorldBounds(stageMesh.getItemWorldBounds(current.objectId));
      callbacks?.onResizeCommit?.(current.objectId, null, cancelled);
      scheduleRender();
      return;
    }

    stageMesh.clearLiveResizeScale(current.objectId, false);
    callbacks?.onResizeCommit?.(current.objectId, current.lastPatch, false);
    scheduleRender();
  };

  const orbit = createOrbitController(studio.renderer.domElement, studio.camera, {
    onPointerHover: (clientX, clientY) => {
      if (!setRayFromClient(clientX, clientY)) return;

      // Priority 0: 3D Resize Handle Rig
      const handleHit = resizeRig.pickHandle(
        raycaster,
        studio.camera,
        getViewportHeightPx(),
      );
      if (handleHit) {
        if (lastHoveredHandle !== handleHit.handle) {
          lastHoveredHandle = handleHit.handle;
          resizeRig.setHoveredHandle(handleHit.handle);
          scheduleRender();
        }
        stageMesh.setCaptionHovered(false);
        studio.renderer.domElement.style.cursor = getCursorForResizeHandle(handleHit.handle);
        return;
      }

      if (lastHoveredHandle !== null) {
        lastHoveredHandle = null;
        resizeRig.setHoveredHandle(null);
        scheduleRender();
      }

      // Priority 1: Active snap-zone ghost (or direct hover on an existing replaceable object)
      let ghostHit = overlays.pickSnapGhost(raycaster);
      if (!ghostHit && overlays.hasActiveSnapGhosts()) {
        const directObj = stageMesh.pickInteractive(raycaster);
        if (directObj && directObj.kind === 'object') {
          ghostHit = overlays.findReplaceGhostForObject(directObj.id);
        }
      }
      if (ghostHit) {
        if (lastHoveredGhostIndex !== ghostHit.index) {
          lastHoveredGhostIndex = ghostHit.index;
          overlays.setHoveredGhostIndex(ghostHit.index);
          callbacks?.onHoverZone?.(ghostHit.candidate);
          scheduleRender();
        }
        stageMesh.setCaptionHovered(false);
        const canAct =
          ghostHit.candidate.valid ||
          Boolean(
            ghostHit.candidate.replaceableObjectIds &&
              ghostHit.candidate.replaceableObjectIds.length > 0,
          );
        studio.renderer.domElement.style.cursor = canAct ? 'pointer' : 'not-allowed';
        return;
      }

      if (lastHoveredGhostIndex !== null) {
        lastHoveredGhostIndex = null;
        overlays.setHoveredGhostIndex(null);
        callbacks?.onHoverZone?.(null);
        scheduleRender();
      }

      // Priority 2: Pop-up objects, standees, decals, caption plaque / placeholder
      const stageHit = stageMesh.pickInteractive(raycaster);
      if (
        stageHit &&
        (stageHit.kind === 'object' ||
          stageHit.kind === 'standee' ||
          stageHit.kind === 'decal')
      ) {
        stageMesh.setCaptionHovered(false);
        studio.renderer.domElement.style.cursor = 'grab';
      } else if (stageHit && stageHit.kind === 'caption') {
        stageMesh.setCaptionHovered(true);
        studio.renderer.domElement.style.cursor = 'grab';
        scheduleRender();
      } else {
        stageMesh.setCaptionHovered(false);
        studio.renderer.domElement.style.cursor = 'default';
      }
    },

    onPrimaryDown: (clientX, clientY): PrimaryDownAction => {
      activeDrag = null;
      activeResize = null;
      legacyDraggingHit = null;
      pendingGhostCandidate = null;
      if (!setRayFromClient(clientX, clientY)) return 'orbit';

      // Priority 0: 3D Resize Handle Rig (ahead of body drag & camera orbit)
      const handleHit = resizeRig.pickHandle(
        raycaster,
        studio.camera,
        getViewportHeightPx(),
      );
      if (handleHit && beginResizeDrag(handleHit.handle, handleHit.worldPos)) {
        return 'resize';
      }

      // Priority 1: Active snap-zone ghost (or direct click on an existing replaceable object)
      let ghostHit = overlays.pickSnapGhost(raycaster);
      if (!ghostHit && overlays.hasActiveSnapGhosts()) {
        const directObj = stageMesh.pickInteractive(raycaster);
        if (directObj && directObj.kind === 'object') {
          ghostHit = overlays.findReplaceGhostForObject(directObj.id);
        }
      }
      if (ghostHit) {
        pendingGhostCandidate = ghostHit.candidate;
        overlays.setHoveredGhostIndex(ghostHit.index);
        scheduleRender();
        return 'ghost';
      }

      // Priority 2: Selectable pop-up object, standee, decal, or free-placed caption plaque
      const detailed = stageMesh.pickInteractiveDetailed(raycaster);
      if (detailed && detailed.hit.kind !== 'stage') {
        const { hit: stageHit, point: hitPoint } = detailed;
        callbacks?.onSelect?.(stageHit);

        if (
          stageHit.kind === 'object' ||
          stageHit.kind === 'standee' ||
          stageHit.kind === 'decal' ||
          stageHit.kind === 'caption'
        ) {
          if (callbacks?.onDragStart) {
            const session = callbacks.onDragStart(stageHit);
            if (session) {
              if (stageHit.kind === 'caption' && session.kind === 'caption') {
                const initPlacement = session.captionPlacement ?? 'front-apron';
                const initProj =
                  initPlacement === 'backdrop-header'
                    ? projectWorldPointOnBackdrop(hitPoint)
                    : { x: hitPoint.x, z: hitPoint.z };
                const grabX = initProj ? initProj.x - session.initialXMm : 0;
                const grabZ = initProj ? initProj.z - session.initialZMm : 0;
                activeDrag = {
                  hit: stageHit,
                  session,
                  mode: 'caption',
                  plane: floorPlane.clone(),
                  initialPlacement: initPlacement,
                  grabOffsetX: grabX,
                  grabOffsetZ: grabZ,
                  lastPreview: null,
                  hasMoved: false,
                };
                studio.renderer.domElement.style.cursor = 'grabbing';
              } else if (stageHit.kind === 'decal' && session.decalTarget === 'stage-backdrop') {
                const basis = getBackdropBasis();
                const hitBack = projectWorldPointOnBackdrop(hitPoint);
                if (basis && hitBack) {
                  activeDrag = {
                    hit: stageHit,
                    session,
                    mode: 'backdrop',
                    plane: basis.plane,
                    grabOffsetX: hitBack.x - session.initialXMm,
                    grabOffsetZ: hitBack.z - session.initialZMm,
                    lastPreview: null,
                    hasMoved: false,
                  };
                  studio.renderer.domElement.style.cursor = 'grabbing';
                }
              } else {
                // Horizontal grab plane at y = hitPoint.y for pop-ups & standees (fixes Bug B2)
                // or y = 0 for floor decals
                const planeY = stageHit.kind === 'decal' ? 0 : hitPoint.y;
                const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
                activeDrag = {
                  hit: stageHit,
                  session,
                  mode: 'horizontal',
                  plane,
                  grabOffsetX: hitPoint.x - session.initialXMm,
                  grabOffsetZ: hitPoint.z - session.initialZMm,
                  lastPreview: null,
                  hasMoved: false,
                };
                studio.renderer.domElement.style.cursor = 'grabbing';
              }
            }
          } else {
            // Backwards-compatible fallback if onDragStart is not wired
            legacyDraggingHit = stageHit;
            studio.renderer.domElement.style.cursor = 'grabbing';
          }
        }
        return 'item';
      }

      // Priority 3: Empty stage/desk -> orbit
      return 'orbit';
    },

    onResizeDragMove: (clientX, clientY) => {
      handleResizeDragMove(clientX, clientY);
    },

    onResizeDragEnd: (_clientX, _clientY, moved, cancelled) => {
      handleResizeDragEnd(moved, cancelled);
    },

    onItemDragMove: (clientX, clientY) => {
      if (activeDrag) {
        if (!setRayFromClient(clientX, clientY)) return;
        let rawPosMm: {
          readonly x: number;
          readonly z: number;
          readonly captionPlacement?: 'front-apron' | 'backdrop-header';
        } | null = null;

        if (activeDrag.mode === 'caption') {
          const surfaceHit = projectRayToStageSurface();
          if (surfaceHit) {
            const samePlane = surfaceHit.surface === activeDrag.initialPlacement;
            rawPosMm = {
              x: surfaceHit.xMm - (samePlane ? activeDrag.grabOffsetX : 0),
              z: surfaceHit.yMm - (samePlane ? activeDrag.grabOffsetZ : 0),
              captionPlacement: surfaceHit.surface,
            };
          }
        } else if (activeDrag.mode === 'backdrop') {
          const hitPt = raycaster.ray.intersectPlane(activeDrag.plane, tmpIntersect);
          if (hitPt) {
            const proj = projectWorldPointOnBackdrop(hitPt);
            if (proj) {
              rawPosMm = {
                x: proj.x - activeDrag.grabOffsetX,
                z: proj.z - activeDrag.grabOffsetZ,
              };
            }
          }
        } else {
          const hitPt = raycaster.ray.intersectPlane(activeDrag.plane, tmpIntersect);
          if (hitPt) {
            rawPosMm = {
              x: hitPt.x - activeDrag.grabOffsetX,
              z: hitPt.z - activeDrag.grabOffsetZ,
            };
          }
        }

        if (!rawPosMm) return;

        resizeRig.setDraggingHidden(true);
        const preview = callbacks?.onDragPreview?.(activeDrag.hit, rawPosMm) ?? null;
        if (!preview) return;

        activeDrag.lastPreview = preview;
        activeDrag.hasMoved = true;

        const s = activeDrag.session;
        if (activeDrag.mode === 'caption') {
          const targetPlacement = preview.captionPlacement ?? s.captionPlacement ?? 'front-apron';
          const frame = computeCaptionSurfaceFrame(targetPlacement, preview.xMm, preview.zMm);
          stageMesh.setLiveCaptionDragPose(
            frame.centerWorldMm,
            frame.uAxis,
            frame.vAxis,
            frame.normal,
            0.8,
          );
          overlays.setLiveDragLandingPad({
            centerWorldMm: frame.centerWorldMm,
            widthMm: s.footprintWidthMm,
            depthMm: s.footprintDepthMm,
            valid: !preview.overlapsGlueZone,
            snapped: preview.snapped,
            uAxis: frame.uAxis,
            vAxis: frame.vAxis,
            normal: frame.normal,
          });
          scheduleRender();
          return;
        }

        stageMesh.setLiveDragTransform(activeDrag.hit.id, preview.deltaWorldMm, 0.8);

        const padCenter: Vec3 = {
          x: s.initialPosWorldMm.x + preview.deltaWorldMm.x,
          y: s.initialPosWorldMm.y + preview.deltaWorldMm.y,
          z: s.initialPosWorldMm.z + preview.deltaWorldMm.z,
        };

        if (activeDrag.mode === 'backdrop') {
          const basis = getBackdropBasis();
          if (basis) {
            overlays.setLiveDragLandingPad({
              centerWorldMm: padCenter,
              widthMm: s.footprintWidthMm,
              depthMm: s.footprintDepthMm,
              valid: preview.valid,
              snapped: preview.snapped,
              uAxis: basis.uAxis,
              vAxis: basis.vAxis,
              normal: basis.normal,
            });
          }
        } else {
          overlays.setLiveDragLandingPad({
            centerWorldMm: { x: padCenter.x, y: 0, z: padCenter.z },
            widthMm: s.footprintWidthMm,
            depthMm: s.footprintDepthMm,
            valid: preview.valid,
            snapped: preview.snapped,
          });
        }

        scheduleRender();
        return;
      }

      if (!legacyDraggingHit) return;
      const pt = projectPointerForSelection(legacyDraggingHit, clientX, clientY);
      if (pt) {
        callbacks?.onMoveSelection?.(legacyDraggingHit, pt, false);
      }
    },

    onItemDragEnd: (clientX, clientY, moved, cancelled = false) => {
      studio.renderer.domElement.style.cursor = 'default';
      overlays.setLiveDragLandingPad(null);
      resizeRig.setDraggingHidden(false);

      if (activeDrag) {
        const drag = activeDrag;
        activeDrag = null;

        if (!moved && !cancelled) {
          stageMesh.clearLiveDragTransform(drag.hit.id, false);
          callbacks?.onDragCommit?.(drag.hit, null, false);
          scheduleRender();
          return;
        }

        const isInvalidOrCancelled =
          cancelled || !drag.lastPreview || !drag.lastPreview.valid;

        if (isInvalidOrCancelled) {
          stageMesh.clearLiveDragTransform(
            drag.hit.id,
            drag.hasMoved,
            isReducedMotion(),
          );
          callbacks?.onDragCommit?.(drag.hit, drag.lastPreview, true);
          scheduleRender();
        } else {
          stageMesh.clearLiveDragTransform(drag.hit.id, false);
          callbacks?.onDragCommit?.(drag.hit, drag.lastPreview, false);
          scheduleRender();
        }
        return;
      }

      if (legacyDraggingHit && moved && !cancelled) {
        const pt = projectPointerForSelection(legacyDraggingHit, clientX, clientY);
        if (pt) {
          callbacks?.onMoveSelection?.(legacyDraggingHit, pt, true);
        }
      }
      legacyDraggingHit = null;
    },

    onGhostCommit: (clientX, clientY) => {
      let chosen = pendingGhostCandidate;
      if (setRayFromClient(clientX, clientY)) {
        let currentHit = overlays.pickSnapGhost(raycaster);
        if (!currentHit && overlays.hasActiveSnapGhosts()) {
          const directObj = stageMesh.pickInteractive(raycaster);
          if (directObj && directObj.kind === 'object') {
            currentHit = overlays.findReplaceGhostForObject(directObj.id);
          }
        }
        if (currentHit) chosen = currentHit.candidate;
      }
      pendingGhostCandidate = null;
      if (chosen) {
        callbacks?.onCommitZone?.(chosen);
      }
    },

    onBackgroundClick: () => {
      callbacks?.onSelect?.(null);
    },

    onCameraChange: () => {
      scheduleRender();
    },
  });

  const syncBookAndEnvironment = (): void => {
    if (!currentScene || !currentPose) return;

    let maxTrayProgress = 0;
    for (let i = 0; i < currentPose.standees.length; i += 1) {
      const st = currentPose.standees[i];
      if (st && st.trayProgress > maxTrayProgress) {
        maxTrayProgress = st.trayProgress;
      }
    }

    bookStack.update(currentScene, currentPose, colorMode);
    const deskDropMm = bookStack.getDeskDropMm();

    studio.updateStageEnvironment(
      currentScene.document.stage.widthMm,
      currentScene.document.stage.heightMm,
      currentPose.angleDeg,
      maxTrayProgress,
      deskDropMm,
    );

    snowfall.setStageDimensions(
      currentScene.document.stage.widthMm,
      currentScene.document.stage.heightMm,
    );

    overlays.updatePoseOverlays(
      currentScene,
      currentPose,
      debugOverlays,
      deskDropMm,
    );
  };

  const rebuildStage = (): void => {
    if (!currentScene || !currentPose) return;

    syncBookAndEnvironment();

    stageMesh.update(
      currentScene,
      currentPose,
      colorMode,
      locale,
      selectedId,
      invalidIds,
    );
    syncResizeRig();
    scheduleRender();
  };

  const setPose = (scene: CompiledScene, pose: StagePose3D): void => {
    currentScene = scene;
    currentPose = pose;
    rebuildStage();
  };

  const resolveActiveMood = (): StageMoodId => {
    if (colorMode === 'coloring-page') {
      return 'morning';
    }
    return ambience.mood ?? (ambience.winterLight ? 'winter' : 'morning');
  };

  const syncAmbienceTargets = (): void => {
    studio.setLightingMood(resolveActiveMood(), Boolean(ambience.reducedMotion));
    snowfall.setAmbience(ambience);
  };

  const setColorMode = (mode: PrintColorMode): void => {
    if (colorMode === mode) return;
    colorMode = mode;
    syncAmbienceTargets();
    rebuildStage();
  };

  const setLocale = (nextLocale: 'en' | 'de'): void => {
    if (locale === nextLocale) return;
    locale = nextLocale;
    rebuildStage();
  };

  const setSelectedId = (id: string | null): void => {
    if (selectedId === id) return;
    selectedId = id;
    // Fast <0.2 ms in-place selection highlight without rebuilding scene geometry/textures
    stageMesh.setSelectedId(id);
    if (!id) {
      resizeBounds = null;
      syncResizeRig();
    } else if (resizeBounds && resizeBounds.objectId !== id) {
      resizeBounds = null;
      syncResizeRig();
    }
    scheduleRender();
  };

  const setResizeBounds = (
    bounds: ResizeBoundsResult | null,
    proMode = false,
  ): void => {
    resizeBounds = bounds;
    craftProMode = Boolean(proMode);
    syncResizeRig();
    scheduleRender();
  };

  const cancelActiveInteraction = (): void => {
    orbit.cancelActiveDrag();
  };

  const setInvalidObjectIds = (ids: readonly string[]): void => {
    const next = new Set(ids);
    let changed = next.size !== invalidIds.size;
    if (!changed) {
      for (const id of next) {
        if (!invalidIds.has(id)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return;
    invalidIds = next;
    rebuildStage();
  };

  const setReplaceTargetIds = (ids: readonly string[]): void => {
    stageMesh.setReplaceTargetIds(ids);
    scheduleRender();
  };

  const setSnapGhosts = (state: DragGhostState | null): void => {
    lastHoveredGhostIndex = null;
    pendingGhostCandidate = null;
    overlays.setSnapGhosts(state);
    if (!state) {
      stageMesh.setReplaceTargetIds([]);
    }
    scheduleRender();
  };

  const setActiveSnapGhostIndex = (index: number | null): void => {
    overlays.setActiveCandidateIndex(index);
    scheduleRender();
  };

  const pickObjectAtClient = (clientX: number, clientY: number): StageSelectionHit | null => {
    if (!setRayFromClient(clientX, clientY)) return null;
    const hit = stageMesh.pickInteractive(raycaster);
    return hit && hit.kind === 'object' ? hit : null;
  };

  const pulsePlacement = (objectId: string): void => {
    stageMesh.pulsePlacement(objectId);
    scheduleRender();
  };

  const setBookContext = (info: StageBookContext | null): void => {
    bookStack.setBookContext(info);
    if (currentScene && currentPose) {
      syncBookAndEnvironment();
    }
    scheduleRender();
  };

  const setAmbience = (nextAmbience: StageAmbienceState): void => {
    const resolvedMood: StageMoodId =
      nextAmbience.mood ?? (nextAmbience.winterLight ? 'winter' : 'morning');
    ambience = {
      snowfall: Boolean(nextAmbience.snowfall),
      mood: resolvedMood,
      winterLight: nextAmbience.winterLight ?? resolvedMood === 'winter',
      reducedMotion: Boolean(nextAmbience.reducedMotion),
    };
    syncAmbienceTargets();
    scheduleRender();
  };

  const setDebugOverlays = (nextOverlays: StageDebugOverlays): void => {
    debugOverlays = { ...nextOverlays };
    orbit.setUnlockBackOrbit(debugOverlays.unlockBackOrbit);
    overlays.updatePoseOverlays(
      currentScene,
      currentPose,
      debugOverlays,
      bookStack.getDeskDropMm(),
    );
    scheduleRender();
  };

  const setCameraPreset = (preset: CameraPresetId): void => {
    orbit.setPreset(preset, false);
    scheduleRender();
  };

  const setViewportBottomInsetPx = (insetPx: number, immediate = false): void => {
    const clamped = Math.max(0, insetPx);
    if (Math.abs(clamped - insetToPx) < 1 && !immediate) return;
    if (immediate || isReducedMotion()) {
      insetAnimating = false;
      currentBottomInsetPx = clamped;
      insetFromPx = clamped;
      insetToPx = clamped;
      studio.setViewOffsetY(currentBottomInsetPx * 0.5);
      scheduleRender();
      return;
    }
    insetFromPx = currentBottomInsetPx;
    insetToPx = clamped;
    insetStartMs = performance.now();
    insetAnimating = true;
    scheduleRender();
  };

  const focusSelection = (id: string | null, immediate = false): void => {
    const instant = immediate || isReducedMotion();
    if (!id) {
      orbit.focusTarget(null, instant);
      scheduleRender();
      return;
    }
    const bounds = stageMesh.getItemWorldBounds(id);
    if (!bounds) {
      orbit.focusTarget(null, instant);
      scheduleRender();
      return;
    }
    orbit.focusTarget(bounds.center, instant);
    scheduleRender();
  };

  const captureDataUrl = (captureOptions?: StageCaptureOptions): string => {
    if (disposed) {
      return studio.renderer.domElement.toDataURL('image/png');
    }
    const savedCam = captureOptions?.preset ? orbit.getSnapshot() : null;
    if (captureOptions?.preset) {
      orbit.setPreset(captureOptions.preset, true);
    }
    if (captureOptions?.settleAnimations) {
      bookStack.settleFlip(stageMesh.root);
      studio.settleLighting();
    }
    // Exclude non-printing empty caption placeholder & resize handles from clean snapshots
    const prevOffsetUpPx = currentBottomInsetPx * 0.5;
    studio.setViewOffsetY(0);
    stageMesh.setCleanCaptureMode(true);
    resizeRig.setCleanCaptureMode(true);
    try {
      renderNow(performance.now());
      return studio.renderer.domElement.toDataURL('image/png');
    } finally {
      studio.setViewOffsetY(prevOffsetUpPx);
      stageMesh.setCleanCaptureMode(false);
      resizeRig.setCleanCaptureMode(false);
      if (savedCam) {
        orbit.restoreSnapshot(savedCam);
      }
    }
  };

  const resize = (): void => {
    if (disposed) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width > 0 && height > 0) {
      studio.resize(width, height);
      orbit.onViewportResize(studio.camera.aspect);
      scheduleRender();
    }
  };

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(container);
  }

  const onWindowResize = (): void => resize();
  window.addEventListener('resize', onWindowResize);

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
    window.removeEventListener('resize', onWindowResize);

    orbit.dispose();
    stageMesh.dispose();
    bookStack.dispose();
    overlays.dispose();
    resizeRig.dispose();
    snowfall.dispose();
    textureCache.dispose();
    studio.dispose();
  };

  // Render initial sunlit birch studio frame cleanly
  scheduleRender();

  return {
    setPose,
    setColorMode,
    setLocale,
    setSelectedId,
    setInvalidObjectIds,
    setReplaceTargetIds,
    setSnapGhosts,
    setActiveSnapGhostIndex,
    pickObjectAtClient,
    setResizeBounds,
    cancelActiveInteraction,
    pulsePlacement,
    setBookContext,
    setAmbience,
    setDebugOverlays,
    setCameraPreset,
    setViewportBottomInsetPx,
    focusSelection,
    projectPointerToStageMm,
    projectPointerToStageSurface,
    setCaptionDropGhost,
    projectWorldMmToClient,
    captureDataUrl,
    resize,
    dispose,
  };
}
