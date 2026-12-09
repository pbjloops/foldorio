/**
 * Foldorio WebGL2 Procedural Snowfall Particle System
 *
 * Lightweight Three.js WebGL2 THREE.Points snowfall over the craft-table stage
 * in exact millimeter (mm) world coordinates.
 *
 * - 156 drifting flakes with zero per-frame allocations (in-place Float32Array updates)
 * - Procedural 2D canvas feathered snowflake sprite (zero external assets)
 * - Never blocks pointer raycasting (no-op raycast)
 * - Smoothly fades & pauses when snowfall is off, theta < 15°, or B&W coloring mode is active
 * - Respects reducedMotion with a calm, static frost sparkle (zero continuous motion)
 */

import * as THREE from 'three';
import type { PrintColorMode } from '../../core/types.ts';
import type { StageAmbienceState } from './types.ts';

export interface SnowfallController {
  readonly root: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  setStageDimensions(stageWidthMm: number, stageHeightMm: number): void;
  setAmbience(ambience: StageAmbienceState): void;
  /** Advances particles & fade; returns true while animation should continue. */
  step(nowMs: number, thetaDeg: number, colorMode: PrintColorMode): boolean;
  dispose(): void;
}

const FLAKE_COUNT = 156;
const FADE_SPEED = 3.2;
const MAX_DT_SEC = 0.05;
const ANGLE_FADE_MIN_DEG = 15;
const ANGLE_FADE_MAX_DEG = 22;
const ACTIVE_OPACITY = 0.82;
const REDUCED_MOTION_OPACITY = 0.34;

/** Deterministic PRNG (Mulberry32) for clean, reproducible flake placement. */
function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a soft feathered snowflake / snow-puff sprite on an offscreen 2D canvas.
 * Zero external assets; clean disposal via texture.dispose().
 */
function createSnowflakeSpriteTexture(): THREE.Texture {
  const size = 64;
  if (typeof document === 'undefined') {
    const data = new Uint8Array([255, 255, 255, 255]);
    const fallback = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    fallback.colorSpace = THREE.SRGBColorSpace;
    fallback.needsUpdate = true;
    return fallback;
  }

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const half = size * 0.5;
    ctx.clearRect(0, 0, size, size);

    // 1. Soft radial snow-puff glow with subtle cool-frost outer edge for paper contrast
    const glow = ctx.createRadialGradient(half, half, 1, half, half, half - 2);
    glow.addColorStop(0.0, 'rgba(255, 255, 255, 0.98)');
    glow.addColorStop(0.32, 'rgba(244, 250, 255, 0.85)');
    glow.addColorStop(0.65, 'rgba(212, 232, 252, 0.38)');
    glow.addColorStop(1.0, 'rgba(196, 222, 248, 0.0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(half, half, half - 2, 0, Math.PI * 2);
    ctx.fill();

    // 2. Delicate 6-fold feathered crystal arms
    ctx.save();
    ctx.translate(half, half);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineCap = 'round';

    const armLen = half * 0.66;
    for (let i = 0; i < 6; i += 1) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);

      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -armLen);
      ctx.stroke();

      // Tiny crystalline chevron branches
      ctx.lineWidth = 1.3;
      const bY = -armLen * 0.58;
      const bLen = armLen * 0.28;
      ctx.beginPath();
      ctx.moveTo(0, bY);
      ctx.lineTo(-bLen * 0.75, bY - bLen * 0.7);
      ctx.moveTo(0, bY);
      ctx.lineTo(bLen * 0.75, bY - bLen * 0.7);
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createSnowfallController(): SnowfallController {
  // Stage volume bounds in exact millimeters (updated when stage size changes)
  let volumeHalfX = 135;
  const volumeMinY = 2;
  let volumeMaxY = 132;
  let volumeMinZ = -84;
  let volumeMaxZ = 102;

  let ambience: StageAmbienceState = {
    snowfall: false,
    winterLight: false,
    reducedMotion: false,
  };

  let currentOpacity = 0;
  let elapsedSec = 0;
  let lastNowMs: number | null = null;
  let disposed = false;

  // Pre-allocated typed arrays (zero per-frame allocations)
  const positions = new Float32Array(FLAKE_COUNT * 3);
  const colors = new Float32Array(FLAKE_COUNT * 3);
  const baseX = new Float32Array(FLAKE_COUNT);
  const baseZ = new Float32Array(FLAKE_COUNT);
  const fallSpeedMmPerSec = new Float32Array(FLAKE_COUNT);
  const swayAmpMm = new Float32Array(FLAKE_COUNT);
  const swayFreqRadPerSec = new Float32Array(FLAKE_COUNT);
  const swayPhaseRad = new Float32Array(FLAKE_COUNT);
  const zSwayAmpMm = new Float32Array(FLAKE_COUNT);

  const rand = createMulberry32(20261209);

  const seedFlakes = (): void => {
    const spanX = volumeHalfX * 2;
    const spanY = volumeMaxY - volumeMinY;
    const spanZ = volumeMaxZ - volumeMinZ;

    for (let i = 0; i < FLAKE_COUNT; i += 1) {
      const x = (rand() - 0.5) * spanX;
      const y = volumeMinY + rand() * spanY;
      const z = volumeMinZ + rand() * spanZ;

      baseX[i] = x;
      baseZ[i] = z;
      fallSpeedMmPerSec[i] = 10 + rand() * 14; // 10–24 mm/s gentle craft-table drift
      swayAmpMm[i] = 3.5 + rand() * 7.5;
      swayFreqRadPerSec[i] = 0.55 + rand() * 0.95;
      swayPhaseRad[i] = rand() * Math.PI * 2;
      zSwayAmpMm[i] = 1.5 + rand() * 3.5;

      const i3 = i * 3;
      positions[i3] = x;
      positions[i3 + 1] = y;
      positions[i3 + 2] = z;

      // Subtle cool-frost to crisp-white per-flake tint so flakes stay delicate yet readable
      const tint = rand();
      colors[i3] = 0.86 + tint * 0.14;
      colors[i3 + 1] = 0.93 + tint * 0.07;
      colors[i3 + 2] = 0.99 + tint * 0.01;
    }
  };

  seedFlakes();

  const geometry = new THREE.BufferGeometry();
  const positionAttr = new THREE.BufferAttribute(positions, 3);
  positionAttr.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positionAttr);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const spriteTexture = createSnowflakeSpriteTexture();
  const material = new THREE.PointsMaterial({
    size: 5.2,
    sizeAttenuation: true,
    map: spriteTexture,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    alphaTest: 0.01,
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'stage-snowfall';
  points.visible = false;
  points.frustumCulled = false;
  points.renderOrder = 6;
  // Never intercept pointer raycasting on stage objects, standees, or snap ghosts
  points.raycast = () => {};

  const setStageDimensions = (stageWidthMm: number, stageHeightMm: number): void => {
    const nextHalfX = Math.max(125, stageWidthMm * 0.74);
    const nextMaxY = Math.max(128, stageHeightMm * 0.98);
    const nextMinZ = -Math.max(78, stageHeightMm * 0.66);
    const nextMaxZ = Math.max(96, stageHeightMm * 0.8);

    if (
      Math.abs(nextHalfX - volumeHalfX) < 1 &&
      Math.abs(nextMaxY - volumeMaxY) < 1 &&
      Math.abs(nextMinZ - volumeMinZ) < 1 &&
      Math.abs(nextMaxZ - volumeMaxZ) < 1
    ) {
      return;
    }

    const scaleX = nextHalfX / volumeHalfX;
    const prevSpanY = Math.max(1, volumeMaxY - volumeMinY);
    const nextSpanY = Math.max(1, nextMaxY - volumeMinY);
    const prevSpanZ = Math.max(1, volumeMaxZ - volumeMinZ);
    const nextSpanZ = Math.max(1, nextMaxZ - nextMinZ);

    for (let i = 0; i < FLAKE_COUNT; i += 1) {
      const i3 = i * 3;
      const bx = (baseX[i] ?? 0) * scaleX;
      const bz = nextMinZ + (((baseZ[i] ?? 0) - volumeMinZ) / prevSpanZ) * nextSpanZ;
      const py = volumeMinY + (((positions[i3 + 1] ?? volumeMinY) - volumeMinY) / prevSpanY) * nextSpanY;

      baseX[i] = bx;
      baseZ[i] = bz;
      positions[i3] = bx;
      positions[i3 + 1] = py;
      positions[i3 + 2] = bz;
    }

    volumeHalfX = nextHalfX;
    volumeMaxY = nextMaxY;
    volumeMinZ = nextMinZ;
    volumeMaxZ = nextMaxZ;
    positionAttr.needsUpdate = true;
  };

  const setAmbience = (nextAmbience: StageAmbienceState): void => {
    ambience = {
      snowfall: Boolean(nextAmbience.snowfall),
      winterLight: Boolean(nextAmbience.winterLight),
      reducedMotion: Boolean(nextAmbience.reducedMotion),
    };
  };

  const step = (nowMs: number, thetaDeg: number, colorMode: PrintColorMode): boolean => {
    if (disposed) return false;

    const dt =
      lastNowMs === null
        ? 1 / 60
        : Math.min(MAX_DT_SEC, Math.max(0, (nowMs - lastNowMs) * 0.001));
    lastNowMs = nowMs;

    const angleFactor =
      thetaDeg <= ANGLE_FADE_MIN_DEG
        ? 0
        : thetaDeg >= ANGLE_FADE_MAX_DEG
          ? 1
          : (thetaDeg - ANGLE_FADE_MIN_DEG) / (ANGLE_FADE_MAX_DEG - ANGLE_FADE_MIN_DEG);

    const isActive = ambience.snowfall && colorMode === 'color';
    const peakOpacity = ambience.reducedMotion ? REDUCED_MOTION_OPACITY : ACTIVE_OPACITY;
    const targetOpacity = isActive ? peakOpacity * angleFactor : 0;

    // Smoothly blend opacity toward target
    const diff = targetOpacity - currentOpacity;
    if (Math.abs(diff) <= 0.003) {
      currentOpacity = targetOpacity;
    } else {
      const stepAlpha = Math.min(1, dt * FADE_SPEED);
      currentOpacity += diff * stepAlpha;
      if (Math.abs(targetOpacity - currentOpacity) <= 0.003) {
        currentOpacity = targetOpacity;
      }
    }

    material.opacity = currentOpacity;
    const isVisible = currentOpacity > 0.002;
    points.visible = isVisible;

    const shouldDrift = !ambience.reducedMotion && isVisible && angleFactor > 0;
    if (shouldDrift && dt > 0) {
      elapsedSec += dt;
      const spanY = volumeMaxY - volumeMinY;

      for (let i = 0; i < FLAKE_COUNT; i += 1) {
        const i3 = i * 3;
        let y = (positions[i3 + 1] ?? volumeMaxY) - (fallSpeedMmPerSec[i] ?? 15) * dt;
        if (y < volumeMinY) {
          y += spanY;
        }

        const phase = elapsedSec * (swayFreqRadPerSec[i] ?? 0.8) + (swayPhaseRad[i] ?? 0);
        const x = (baseX[i] ?? 0) + Math.sin(phase) * (swayAmpMm[i] ?? 5);
        const z = (baseZ[i] ?? 0) + Math.cos(phase * 0.7) * (zSwayAmpMm[i] ?? 2);

        positions[i3] = x;
        positions[i3 + 1] = y;
        positions[i3 + 2] = z;
      }

      positionAttr.needsUpdate = true;
    }

    const isFading = Math.abs(targetOpacity - currentOpacity) > 0.001;
    const keepAnimating = isFading || (shouldDrift && targetOpacity > 0.002);
    if (!keepAnimating) {
      lastNowMs = null;
    }
    return keepAnimating;
  };

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    points.visible = false;
    geometry.dispose();
    material.dispose();
    spriteTexture.dispose();
  };

  return {
    root: points,
    setStageDimensions,
    setAmbience,
    step,
    dispose,
  };
}
