/**
 * Kid-Safe Pointer & Touch Orbit / Pan / Zoom Controller
 *
 * Clamps (Play Mode):
 * - Polar angle phi in [14°, 78°] from +Y
 * - Azimuth theta in [-78°, +78°] (unlocked to 360° when Craft Pro unlockBackOrbit is true)
 * - Zoom radius in [150, aspect-aware max mm] (460 mm on landscape, smoothly expanded on narrow portrait viewports)
 * - Pan target x, z in [-90, +90 mm]
 *
 * Clean pointer priority so single-finger/pointer drags on items or snap ghosts
 * never fight camera orbiting.
 */

import * as THREE from 'three';
import type { CameraPresetId } from './types.ts';

export type PrimaryDownAction = 'resize' | 'item' | 'ghost' | 'orbit';

export interface OrbitInteractionHooks {
  readonly onPointerHover: (clientX: number, clientY: number) => void;
  readonly onPrimaryDown: (clientX: number, clientY: number) => PrimaryDownAction;
  readonly onItemDragMove: (clientX: number, clientY: number) => void;
  readonly onItemDragEnd: (
    clientX: number,
    clientY: number,
    moved: boolean,
    cancelled?: boolean,
  ) => void;
  readonly onResizeDragMove?: (clientX: number, clientY: number) => void;
  readonly onResizeDragEnd?: (
    clientX: number,
    clientY: number,
    moved: boolean,
    cancelled: boolean,
  ) => void;
  readonly onGhostCommit: (clientX: number, clientY: number) => void;
  readonly onBackgroundClick: (clientX: number, clientY: number) => void;
  readonly onCameraChange: () => void;
}

export interface CameraOrbitSnapshot {
  readonly phiDeg: number;
  readonly thetaDeg: number;
  readonly radius: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly targetZ: number;
}

export interface OrbitController {
  readonly setPreset: (preset: CameraPresetId, immediate?: boolean) => void;
  readonly focusTarget: (
    point: { readonly x: number; readonly y: number; readonly z: number } | null,
    immediate?: boolean,
  ) => void;
  readonly setUnlockBackOrbit: (unlocked: boolean) => void;
  readonly onViewportResize: (aspect: number) => void;
  readonly cancelActiveDrag: () => boolean;
  readonly getSnapshot: () => CameraOrbitSnapshot;
  readonly restoreSnapshot: (snapshot: CameraOrbitSnapshot) => void;
  readonly step: (nowMs: number) => boolean;
  readonly dispose: () => void;
}

export interface AspectFramingMetrics {
  readonly aspect: number;
  readonly distanceScale: number;
  readonly maxRadiusMm: number;
}

interface CameraSphericalState {
  phiDeg: number;
  thetaDeg: number;
  radius: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

const MIN_PHI_DEG = 14;
const MAX_PHI_DEG = 78;
const LOCKED_THETA_LIMIT_DEG = 78;
const MIN_RADIUS_MM = 150;
const BASE_MAX_RADIUS_MM = 460;
const MAX_EXPANDED_RADIUS_MM = 1100;
const PAN_LIMIT_MM = 90;
const TARGET_Y_MIN = 0;
const TARGET_Y_MAX = 48;
const PRESET_TRANSITION_MS = 340;
const DRAG_THRESHOLD_PX = 4.5;
const TOUCH_DRAG_THRESHOLD_PX = 7.5;
const RESIZE_DRAG_THRESHOLD_PX = 1.5;
const TOUCH_RESIZE_DRAG_THRESHOLD_PX = 2.5;

const REFERENCE_LANDSCAPE_ASPECT = 1.0;
const NARROW_PORTRAIT_ASPECT = 0.9;
const NARROW_TARGET_EFFECTIVE_ASPECT = 1.25;
const MAX_ASPECT_DISTANCE_SCALE = 2.4;

const PRESET_STATES: Readonly<Record<CameraPresetId, CameraSphericalState>> = {
  play: {
    phiDeg: 56,
    thetaDeg: -18,
    radius: 295,
    targetX: 0,
    targetY: 18,
    targetZ: 12,
  },
  top: {
    phiDeg: 16,
    thetaDeg: 0,
    radius: 300,
    targetX: 0,
    targetY: 0,
    targetZ: 24,
  },
  side: {
    phiDeg: 75,
    thetaDeg: 68,
    radius: 280,
    targetX: 0,
    targetY: 20,
    targetZ: 16,
  },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes aspect-aware viewing distance scale & zoom ceiling so narrow portrait
 * viewports keep the full 180-220 mm pop-up stage framed with comfortable margins
 * while leaving Desktop and iPad Landscape (>= 1.0 aspect) completely unchanged.
 */
export function computeAspectFraming(aspect: number): AspectFramingMetrics {
  const safeAspect =
    Number.isFinite(aspect) && aspect > 0.15 ? aspect : REFERENCE_LANDSCAPE_ASPECT;
  if (safeAspect >= REFERENCE_LANDSCAPE_ASPECT) {
    return {
      aspect: safeAspect,
      distanceScale: 1,
      maxRadiusMm: BASE_MAX_RADIUS_MM,
    };
  }
  const blend = clamp(
    (REFERENCE_LANDSCAPE_ASPECT - safeAspect) /
      (REFERENCE_LANDSCAPE_ASPECT - NARROW_PORTRAIT_ASPECT),
    0,
    1,
  );
  const targetRefAspect = lerp(
    REFERENCE_LANDSCAPE_ASPECT,
    NARROW_TARGET_EFFECTIVE_ASPECT,
    blend,
  );
  const distanceScale = clamp(targetRefAspect / safeAspect, 1, MAX_ASPECT_DISTANCE_SCALE);
  const maxRadiusMm = Math.min(
    MAX_EXPANDED_RADIUS_MM,
    Math.max(BASE_MAX_RADIUS_MM, Math.round(BASE_MAX_RADIUS_MM * distanceScale)),
  );
  return {
    aspect: safeAspect,
    distanceScale,
    maxRadiusMm,
  };
}

function getScaledPresetState(
  preset: CameraPresetId,
  framing: AspectFramingMetrics,
): CameraSphericalState {
  const base = PRESET_STATES[preset];
  return {
    ...base,
    radius: clamp(base.radius * framing.distanceScale, MIN_RADIUS_MM, framing.maxRadiusMm),
  };
}

function shortestAngleLerpDeg(fromDeg: number, toDeg: number, t: number): number {
  let delta = ((toDeg - fromDeg + 540) % 360) - 180;
  if (delta < -180) delta += 360;
  return fromDeg + delta * t;
}

interface PointerEntry {
  x: number;
  y: number;
}

export function createOrbitController(
  domElement: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera,
  hooks: OrbitInteractionHooks,
): OrbitController {
  let framing = computeAspectFraming(camera.aspect);
  let activePreset: CameraPresetId = 'play';
  const state: CameraSphericalState = getScaledPresetState('play', framing);
  let unlockBackOrbit = false;

  let tweenStartMs = 0;
  let tweenFrom: CameraSphericalState | null = null;
  let tweenTo: CameraSphericalState | null = null;

  const activePointers = new Map<number, PointerEntry>();
  let mode: 'none' | 'orbit' | 'pan' | 'resize' | 'item' | 'ghost' | 'pinch' = 'none';
  let primaryPointerId: number | null = null;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let movedBeyondThreshold = false;

  let dragRafId: number | null = null;
  let pendingDragX = 0;
  let pendingDragY = 0;
  let hasPendingDrag = false;

  const cancelPendingDragRaf = (): void => {
    if (dragRafId !== null) {
      window.cancelAnimationFrame(dragRafId);
      dragRafId = null;
    }
    hasPendingDrag = false;
  };

  const flushPendingDragMove = (): void => {
    dragRafId = null;
    if (!hasPendingDrag) return;
    hasPendingDrag = false;
    const x = pendingDragX;
    const y = pendingDragY;
    if (mode === 'resize') {
      hooks.onResizeDragMove?.(x, y);
    } else if (mode === 'item') {
      hooks.onItemDragMove(x, y);
    }
  };

  const scheduleDragMove = (clientX: number, clientY: number): void => {
    pendingDragX = clientX;
    pendingDragY = clientY;
    hasPendingDrag = true;
    if (dragRafId === null) {
      dragRafId = window.requestAnimationFrame(flushPendingDragMove);
    }
  };

  const tmpTarget = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpForward = new THREE.Vector3();

  const applyCameraState = (): void => {
    state.phiDeg = clamp(state.phiDeg, MIN_PHI_DEG, MAX_PHI_DEG);
    if (!unlockBackOrbit) {
      state.thetaDeg = clamp(state.thetaDeg, -LOCKED_THETA_LIMIT_DEG, LOCKED_THETA_LIMIT_DEG);
    } else {
      // Keep theta normalized within [-180, 180]
      state.thetaDeg = ((state.thetaDeg + 540) % 360) - 180;
    }
    state.radius = clamp(state.radius, MIN_RADIUS_MM, framing.maxRadiusMm);
    state.targetX = clamp(state.targetX, -PAN_LIMIT_MM, PAN_LIMIT_MM);
    state.targetY = clamp(state.targetY, TARGET_Y_MIN, TARGET_Y_MAX);
    state.targetZ = clamp(state.targetZ, -PAN_LIMIT_MM, PAN_LIMIT_MM);

    const phi = THREE.MathUtils.degToRad(state.phiDeg);
    const theta = THREE.MathUtils.degToRad(state.thetaDeg);
    const sinPhi = Math.sin(phi);

    const camX = state.targetX + state.radius * sinPhi * Math.sin(theta);
    const camY = state.targetY + state.radius * Math.cos(phi);
    const camZ = state.targetZ + state.radius * sinPhi * Math.cos(theta);

    camera.position.set(camX, camY, camZ);
    tmpTarget.set(state.targetX, state.targetY, state.targetZ);
    camera.lookAt(tmpTarget);
    camera.updateMatrixWorld();
  };

  applyCameraState();

  const cancelTween = (): void => {
    tweenFrom = null;
    tweenTo = null;
  };

  const panByPixels = (dx: number, dy: number): void => {
    const height = Math.max(domElement.clientHeight, 1);
    const mmPerPx =
      (2 * state.radius * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5))) / height;

    // Project camera right & forward onto horizontal desk plane
    camera.getWorldDirection(tmpForward);
    tmpForward.y = 0;
    if (tmpForward.lengthSq() < 1e-6) {
      tmpForward.set(0, 0, -1);
    } else {
      tmpForward.normalize();
    }
    tmpRight.crossVectors(tmpForward, THREE.Object3D.DEFAULT_UP).normalize();

    state.targetX -= tmpRight.x * dx * mmPerPx;
    state.targetZ -= tmpRight.z * dx * mmPerPx;
    state.targetX += tmpForward.x * dy * mmPerPx;
    state.targetZ += tmpForward.z * dy * mmPerPx;
    applyCameraState();
    hooks.onCameraChange();
  };

  const orbitByPixels = (dx: number, dy: number): void => {
    const rotSpeed = 0.28;
    state.thetaDeg -= dx * rotSpeed;
    state.phiDeg -= dy * rotSpeed;
    applyCameraState();
    hooks.onCameraChange();
  };

  const beginPinchIfTwoPointers = (): boolean => {
    if (activePointers.size !== 2) return false;

    cancelPendingDragRaf();
    if (mode === 'item' && movedBeyondThreshold) {
      hooks.onItemDragEnd(lastX, lastY, true, true);
    } else if (mode === 'resize') {
      hooks.onResizeDragEnd?.(lastX, lastY, movedBeyondThreshold, true);
    }
    // Restrict accidental two-finger pinch zoom/pan on touch devices so camera framing stays predictable
    mode = 'pinch';
    cancelTween();
    return true;
  };

  const onPointerDown = (ev: PointerEvent): void => {
    if (ev.pointerType === 'mouse' && ev.button !== 0 && ev.button !== 2 && ev.button !== 1) {
      return;
    }

    try {
      domElement.setPointerCapture(ev.pointerId);
    } catch {
      // Ignore capture failure on synthetic test events
    }

    activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

    if (activePointers.size === 2) {
      beginPinchIfTwoPointers();
      return;
    }
    if (activePointers.size > 2) return;

    primaryPointerId = ev.pointerId;
    downX = ev.clientX;
    downY = ev.clientY;
    lastX = ev.clientX;
    lastY = ev.clientY;
    movedBeyondThreshold = false;

    // Right-click, middle-click, or Shift+drag -> pan camera directly
    if (ev.button === 2 || ev.button === 1 || (ev.button === 0 && ev.shiftKey)) {
      cancelTween();
      mode = 'pan';
      return;
    }

    const action = hooks.onPrimaryDown(ev.clientX, ev.clientY);
    if (action === 'resize') {
      cancelTween();
      mode = 'resize';
    } else if (action === 'ghost') {
      mode = 'ghost';
    } else if (action === 'item') {
      mode = 'item';
    } else {
      cancelTween();
      mode = 'orbit';
    }
  };

  const onPointerMove = (ev: PointerEvent): void => {
    if (activePointers.has(ev.pointerId)) {
      activePointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    }

    if (mode === 'none') {
      if (ev.pointerType !== 'touch') {
        hooks.onPointerHover(ev.clientX, ev.clientY);
      }
      return;
    }

    if (mode === 'pinch') {
      // Manual pinch-zoom is intentionally disabled so users never get stuck zoomed-in on mobile
      return;
    }

    if (ev.pointerId !== primaryPointerId) return;

    const totalDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    const isTouch = ev.pointerType === 'touch';
    const threshold =
      mode === 'resize'
        ? isTouch
          ? TOUCH_RESIZE_DRAG_THRESHOLD_PX
          : RESIZE_DRAG_THRESHOLD_PX
        : isTouch
          ? TOUCH_DRAG_THRESHOLD_PX
          : DRAG_THRESHOLD_PX;
    if (!movedBeyondThreshold && totalDist >= threshold) {
      movedBeyondThreshold = true;
    }

    const dx = ev.clientX - lastX;
    const dy = ev.clientY - lastY;
    lastX = ev.clientX;
    lastY = ev.clientY;

    if (mode === 'resize') {
      if (movedBeyondThreshold) {
        cancelTween();
        scheduleDragMove(ev.clientX, ev.clientY);
      }
      return;
    }

    if (mode === 'item') {
      if (movedBeyondThreshold) {
        cancelTween();
        scheduleDragMove(ev.clientX, ev.clientY);
      }
      return;
    }

    if (mode === 'ghost') {
      hooks.onPointerHover(ev.clientX, ev.clientY);
      return;
    }

    if (mode === 'orbit') {
      if (!isTouch || movedBeyondThreshold) {
        orbitByPixels(dx, dy);
      }
      return;
    }

    if (mode === 'pan') {
      panByPixels(dx, dy);
    }
  };

  const finishPointer = (ev: PointerEvent, cancelled: boolean): void => {
    activePointers.delete(ev.pointerId);
    try {
      if (domElement.hasPointerCapture(ev.pointerId)) {
        domElement.releasePointerCapture(ev.pointerId);
      }
    } catch {
      // Ignore release errors on synthetic events
    }

    if (mode === 'pinch') {
      if (activePointers.size === 0) {
        mode = 'none';
        primaryPointerId = null;
      }
      return;
    }

    if (ev.pointerId !== primaryPointerId) return;

    const currentMode = mode;
    const wasMoved = movedBeyondThreshold;
    const hadPending = hasPendingDrag;
    cancelPendingDragRaf();

    if (!cancelled && wasMoved && hadPending) {
      if (currentMode === 'resize') {
        hooks.onResizeDragMove?.(ev.clientX, ev.clientY);
      } else if (currentMode === 'item') {
        hooks.onItemDragMove(ev.clientX, ev.clientY);
      }
    }

    mode = 'none';
    primaryPointerId = null;
    movedBeyondThreshold = false;

    if (cancelled) {
      if (currentMode === 'resize') {
        hooks.onResizeDragEnd?.(ev.clientX, ev.clientY, wasMoved, true);
      } else if (currentMode === 'item') {
        hooks.onItemDragEnd(ev.clientX, ev.clientY, wasMoved, true);
      }
      return;
    }

    if (currentMode === 'resize') {
      hooks.onResizeDragEnd?.(ev.clientX, ev.clientY, wasMoved, false);
    } else if (currentMode === 'ghost') {
      if (!wasMoved) {
        hooks.onGhostCommit(ev.clientX, ev.clientY);
      }
    } else if (currentMode === 'item') {
      hooks.onItemDragEnd(ev.clientX, ev.clientY, wasMoved, false);
    } else if (currentMode === 'orbit' && !wasMoved) {
      hooks.onBackgroundClick(ev.clientX, ev.clientY);
    }
  };

  const onPointerUp = (ev: PointerEvent): void => finishPointer(ev, false);
  const onPointerCancel = (ev: PointerEvent): void => finishPointer(ev, true);

  const onWheel = (ev: WheelEvent): void => {
    // Manual zoom is intentionally disabled — smart auto-focus handles closer inspection on selection
    ev.preventDefault();
  };

  const onContextMenu = (ev: MouseEvent): void => {
    ev.preventDefault();
  };

  domElement.addEventListener('pointerdown', onPointerDown);
  domElement.addEventListener('pointermove', onPointerMove);
  domElement.addEventListener('pointerup', onPointerUp);
  domElement.addEventListener('pointercancel', onPointerCancel);
  domElement.addEventListener('wheel', onWheel, { passive: false });
  domElement.addEventListener('contextmenu', onContextMenu);

  const setPreset = (preset: CameraPresetId, immediate = false): void => {
    activePreset = preset;
    const targetState = getScaledPresetState(preset, framing);
    if (immediate) {
      cancelTween();
      Object.assign(state, targetState);
      applyCameraState();
      hooks.onCameraChange();
      return;
    }
    tweenFrom = { ...state };
    tweenTo = { ...targetState };
    tweenStartMs = performance.now();
    hooks.onCameraChange();
  };

  const focusTarget = (
    point: { readonly x: number; readonly y: number; readonly z: number } | null,
    immediate = false,
  ): void => {
    const base = getScaledPresetState(activePreset, framing);
    const targetState: CameraSphericalState = point
      ? {
          phiDeg: activePreset === 'play' ? 54 : base.phiDeg,
          thetaDeg:
            activePreset === 'play'
              ? clamp(point.x * 0.16 - 6, -28, 22)
              : base.thetaDeg,
          radius: clamp(base.radius * 0.74, MIN_RADIUS_MM, framing.maxRadiusMm),
          targetX: clamp(point.x * 0.56, -56, 56),
          targetY: clamp(point.y * 0.65, 12, 42),
          targetZ: clamp(point.z * 0.48, -24, 40),
        }
      : base;

    if (immediate) {
      cancelTween();
      Object.assign(state, targetState);
      applyCameraState();
      hooks.onCameraChange();
      return;
    }
    tweenFrom = { ...state };
    tweenTo = { ...targetState };
    tweenStartMs = performance.now();
    hooks.onCameraChange();
  };

  const onViewportResize = (nextAspect: number): void => {
    const nextFraming = computeAspectFraming(nextAspect);
    const prevScale = framing.distanceScale;
    framing = nextFraming;
    if (Math.abs(nextFraming.distanceScale - prevScale) > 1e-4) {
      const ratio = nextFraming.distanceScale / prevScale;
      state.radius = clamp(state.radius * ratio, MIN_RADIUS_MM, framing.maxRadiusMm);
      if (tweenFrom && tweenTo) {
        tweenFrom.radius = clamp(tweenFrom.radius * ratio, MIN_RADIUS_MM, framing.maxRadiusMm);
        tweenTo.radius = clamp(tweenTo.radius * ratio, MIN_RADIUS_MM, framing.maxRadiusMm);
      }
      applyCameraState();
    } else if (state.radius > framing.maxRadiusMm) {
      applyCameraState();
    }
  };

  const setUnlockBackOrbit = (unlocked: boolean): void => {
    unlockBackOrbit = unlocked;
    if (!unlocked) {
      const clamped = clamp(state.thetaDeg, -LOCKED_THETA_LIMIT_DEG, LOCKED_THETA_LIMIT_DEG);
      if (Math.abs(clamped - state.thetaDeg) > 0.01) {
        tweenFrom = { ...state };
        tweenTo = { ...state, thetaDeg: clamped };
        tweenStartMs = performance.now();
        hooks.onCameraChange();
      }
    }
  };

  const step = (nowMs: number): boolean => {
    if (!tweenFrom || !tweenTo) return false;
    const elapsed = nowMs - tweenStartMs;
    const t = clamp(elapsed / PRESET_TRANSITION_MS, 0, 1);
    const e = easeOutCubic(t);

    state.phiDeg = lerp(tweenFrom.phiDeg, tweenTo.phiDeg, e);
    state.thetaDeg = shortestAngleLerpDeg(tweenFrom.thetaDeg, tweenTo.thetaDeg, e);
    state.radius = lerp(tweenFrom.radius, tweenTo.radius, e);
    state.targetX = lerp(tweenFrom.targetX, tweenTo.targetX, e);
    state.targetY = lerp(tweenFrom.targetY, tweenTo.targetY, e);
    state.targetZ = lerp(tweenFrom.targetZ, tweenTo.targetZ, e);

    applyCameraState();

    if (t >= 1) {
      cancelTween();
    }
    return true;
  };

  const cancelActiveDrag = (): boolean => {
    if (mode !== 'item' && mode !== 'resize') return false;
    const currentMode = mode;
    const wasMoved = movedBeyondThreshold;
    const pid = primaryPointerId;

    cancelPendingDragRaf();
    mode = 'none';
    primaryPointerId = null;
    movedBeyondThreshold = false;
    activePointers.clear();

    if (pid !== null) {
      try {
        if (domElement.hasPointerCapture(pid)) {
          domElement.releasePointerCapture(pid);
        }
      } catch {
        // Ignore release errors
      }
    }

    if (currentMode === 'resize') {
      hooks.onResizeDragEnd?.(lastX, lastY, wasMoved, true);
    } else {
      hooks.onItemDragEnd(lastX, lastY, wasMoved, true);
    }
    return true;
  };

  const dispose = (): void => {
    cancelPendingDragRaf();
    domElement.removeEventListener('pointerdown', onPointerDown);
    domElement.removeEventListener('pointermove', onPointerMove);
    domElement.removeEventListener('pointerup', onPointerUp);
    domElement.removeEventListener('pointercancel', onPointerCancel);
    domElement.removeEventListener('wheel', onWheel);
    domElement.removeEventListener('contextmenu', onContextMenu);
  };

  const getSnapshot = (): CameraOrbitSnapshot => ({ ...state });

  const restoreSnapshot = (snapshot: CameraOrbitSnapshot): void => {
    cancelTween();
    Object.assign(state, snapshot);
    applyCameraState();
    hooks.onCameraChange();
  };

  return {
    setPreset,
    focusTarget,
    setUnlockBackOrbit,
    onViewportResize,
    cancelActiveDrag,
    getSnapshot,
    restoreSnapshot,
    step,
    dispose,
  };
}
