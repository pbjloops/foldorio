/**
 * Kid-Safe Pointer & Touch Orbit / Pan / Zoom Controller
 *
 * Clamps (Play Mode):
 * - Polar angle phi in [14°, 78°] from +Y
 * - Azimuth theta in [-78°, +78°] (unlocked to 360° when Craft Pro unlockBackOrbit is true)
 * - Zoom radius in [150, 460 mm]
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
  readonly setUnlockBackOrbit: (unlocked: boolean) => void;
  readonly cancelActiveDrag: () => boolean;
  readonly getSnapshot: () => CameraOrbitSnapshot;
  readonly restoreSnapshot: (snapshot: CameraOrbitSnapshot) => void;
  readonly step: (nowMs: number) => boolean;
  readonly dispose: () => void;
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
const MAX_RADIUS_MM = 460;
const PAN_LIMIT_MM = 90;
const TARGET_Y_MIN = 0;
const TARGET_Y_MAX = 48;
const PRESET_TRANSITION_MS = 340;
const DRAG_THRESHOLD_PX = 4.5;
const RESIZE_DRAG_THRESHOLD_PX = 1.5;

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
  const state: CameraSphericalState = { ...PRESET_STATES.play };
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
  let lastPinchDist = 0;
  let lastPinchMidX = 0;
  let lastPinchMidY = 0;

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
    state.radius = clamp(state.radius, MIN_RADIUS_MM, MAX_RADIUS_MM);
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
    const entries = Array.from(activePointers.values());
    const p0 = entries[0];
    const p1 = entries[1];
    if (!p0 || !p1) return false;

    cancelPendingDragRaf();
    if (mode === 'item' && movedBeyondThreshold) {
      hooks.onItemDragEnd(lastX, lastY, true, true);
    } else if (mode === 'resize') {
      hooks.onResizeDragEnd?.(lastX, lastY, movedBeyondThreshold, true);
    }
    mode = 'pinch';
    cancelTween();
    lastPinchDist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    lastPinchMidX = (p0.x + p1.x) * 0.5;
    lastPinchMidY = (p0.y + p1.y) * 0.5;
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
      hooks.onPointerHover(ev.clientX, ev.clientY);
      return;
    }

    if (mode === 'pinch' && activePointers.size >= 2) {
      const entries = Array.from(activePointers.values());
      const p0 = entries[0];
      const p1 = entries[1];
      if (!p0 || !p1) return;

      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      const midX = (p0.x + p1.x) * 0.5;
      const midY = (p0.y + p1.y) * 0.5;

      if (lastPinchDist > 1) {
        const scale = lastPinchDist / Math.max(dist, 1);
        state.radius = clamp(state.radius * scale, MIN_RADIUS_MM, MAX_RADIUS_MM);
      }
      const dx = midX - lastPinchMidX;
      const dy = midY - lastPinchMidY;
      lastPinchDist = dist;
      lastPinchMidX = midX;
      lastPinchMidY = midY;

      panByPixels(dx, dy);
      return;
    }

    if (ev.pointerId !== primaryPointerId) return;

    const totalDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
    const threshold = mode === 'resize' ? RESIZE_DRAG_THRESHOLD_PX : DRAG_THRESHOLD_PX;
    if (!movedBeyondThreshold && totalDist >= threshold) {
      movedBeyondThreshold = true;
    }

    const dx = ev.clientX - lastX;
    const dy = ev.clientY - lastY;
    lastX = ev.clientX;
    lastY = ev.clientY;

    if (mode === 'resize') {
      if (movedBeyondThreshold) {
        scheduleDragMove(ev.clientX, ev.clientY);
      }
      return;
    }

    if (mode === 'item') {
      if (movedBeyondThreshold) {
        scheduleDragMove(ev.clientX, ev.clientY);
      }
      return;
    }

    if (mode === 'ghost') {
      hooks.onPointerHover(ev.clientX, ev.clientY);
      return;
    }

    if (mode === 'orbit') {
      orbitByPixels(dx, dy);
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
    ev.preventDefault();
    cancelTween();
    const zoomFactor = Math.exp(ev.deltaY * 0.0012);
    state.radius = clamp(state.radius * zoomFactor, MIN_RADIUS_MM, MAX_RADIUS_MM);
    applyCameraState();
    hooks.onCameraChange();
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
    const targetState = PRESET_STATES[preset];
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
    setUnlockBackOrbit,
    cancelActiveDrag,
    getSnapshot,
    restoreSnapshot,
    step,
    dispose,
  };
}
