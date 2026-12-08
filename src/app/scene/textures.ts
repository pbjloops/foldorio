/**
 * Procedural Canvas Textures & Paper-Grain Cache (WebGL2, Zero External Assets)
 *
 * Generates all surface textures offline via offscreen <canvas>:
 * - Warm birch plywood craft desk grain (#eadcc6 / #dfc9ab)
 * - Cotton-cream paper fiber bump maps (160 gsm vs 250 gsm)
 * - Crisp ~5 px/mm panel textures with live Color & B&W Coloring-Page parity
 * - Bilingual EN/DE 3D SceneCaption plaque textures
 * - Craft Pro 45°-hatched glue tab textures & circled WinAnsi tab badges
 */

import * as THREE from 'three';
import type {
  PrintColorMode,
  SolvedCaption3D,
  SolvedPanel3D,
  Vec2,
  Vec3,
} from '../../core/types.ts';

export interface PanelProjectionBasis {
  readonly origin: Vec3;
  readonly uAxis: Vec3;
  readonly vAxis: Vec3;
  readonly normal: Vec3;
  readonly localVertices: readonly Vec2[];
  readonly uMin: number;
  readonly uMax: number;
  readonly vMin: number;
  readonly vMax: number;
  readonly uSpan: number;
  readonly vSpan: number;
}

const DEFAULT_PX_PER_MM = 5;
const MIN_PANEL_TEX_PX = 32;
const MAX_PANEL_TEX_PX = 1024;
const PANEL_PAD_MM = 0.75;
const MAX_CACHED_TEXTURES = 180;

function dot3(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function length3(v: Vec3): number {
  return Math.hypot(v.x, v.y, v.z);
}

function normalize3(v: Vec3, fallback: Vec3 = { x: 0, y: 1, z: 0 }): Vec3 {
  const len = length3(v);
  if (len < 1e-6) return fallback;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/** Deterministic PRNG for procedural wood grain and paper fibers. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createOffscreenCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

/**
 * Computes a rigid-motion-invariant orthonormal 2D basis (uAxis, vAxis, normal)
 * for any planar SolvedPanel3D so UVs and cached canvas textures stay stable
 * across 0° -> 180° fold angles.
 */
export function computePanelBasis(
  vertices: readonly Vec3[],
  normal: Vec3,
): PanelProjectionBasis {
  const n = normalize3(normal, { x: 0, y: 1, z: 0 });
  const origin: Vec3 = vertices[0] ?? { x: 0, y: 0, z: 0 };

  let uCandidate: Vec3 | null = null;
  for (let i = 1; i < vertices.length; i += 1) {
    const v = vertices[i];
    if (!v) continue;
    const edge = sub3(v, origin);
    const projLen = dot3(edge, n);
    const planar: Vec3 = {
      x: edge.x - n.x * projLen,
      y: edge.y - n.y * projLen,
      z: edge.z - n.z * projLen,
    };
    if (length3(planar) > 1e-4) {
      uCandidate = normalize3(planar);
      break;
    }
  }

  if (!uCandidate) {
    const ref: Vec3 = Math.abs(n.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    uCandidate = normalize3(cross3(ref, n), { x: 1, y: 0, z: 0 });
  }

  const uAxis = uCandidate;
  const vAxis = normalize3(cross3(n, uAxis), { x: 0, y: 0, z: 1 });

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;

  const localVertices: Vec2[] = [];
  for (let i = 0; i < vertices.length; i += 1) {
    const p = vertices[i];
    if (!p) continue;
    const rel = sub3(p, origin);
    const u = dot3(rel, uAxis);
    const v = dot3(rel, vAxis);
    localVertices.push({ x: u, y: v });
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }

  if (!Number.isFinite(minU)) {
    minU = 0;
    maxU = 1;
    minV = 0;
    maxV = 1;
  }

  const uMin = minU - PANEL_PAD_MM;
  const uMax = maxU + PANEL_PAD_MM;
  const vMin = minV - PANEL_PAD_MM;
  const vMax = maxV + PANEL_PAD_MM;
  const uSpan = Math.max(uMax - uMin, 1);
  const vSpan = Math.max(vMax - vMin, 1);

  return {
    origin,
    uAxis,
    vAxis,
    normal: n,
    localVertices,
    uMin,
    uMax,
    vMin,
    vMax,
    uSpan,
    vSpan,
  };
}

export function projectPointToBasis(point: Vec3, basis: PanelProjectionBasis): Vec2 {
  const rel = sub3(point, basis.origin);
  return {
    x: dot3(rel, basis.uAxis),
    y: dot3(rel, basis.vAxis),
  };
}

/** Creates procedural sunlit birch plywood color & subtle bump textures. */
export function createBirchDeskTextures(maxAnisotropy: number): {
  readonly colorMap: THREE.CanvasTexture;
  readonly bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = createOffscreenCanvas(size, size);
  const ctx = colorCanvas.getContext('2d');
  const rng = mulberry32(41093);

  if (ctx) {
    // Warm birch base (#eadcc6)
    ctx.fillStyle = '#eadcc6';
    ctx.fillRect(0, 0, size, size);

    // Soft horizontal birch veneer bands
    for (let i = 0; i < 42; i += 1) {
      const y = rng() * size;
      const h = 4 + rng() * 18;
      const warm = rng() > 0.5 ? 'rgba(223, 201, 171, 0.28)' : 'rgba(244, 234, 216, 0.24)';
      ctx.fillStyle = warm;
      ctx.fillRect(0, y, size, h);
    }

    // Fine organic wood grain streaks (tileable horizontally)
    for (let i = 0; i < 160; i += 1) {
      const baseY = rng() * size;
      const amp = 1.2 + rng() * 3.8;
      const freq = (1 + Math.floor(rng() * 3)) * ((Math.PI * 2) / size);
      const phase = rng() * Math.PI * 2;
      ctx.strokeStyle =
        rng() > 0.35 ? 'rgba(213, 187, 152, 0.26)' : 'rgba(196, 168, 132, 0.16)';
      ctx.lineWidth = 0.7 + rng() * 1.4;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const y = baseY + Math.sin(x * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Subtle tiny birch flecks / pores
    for (let i = 0; i < 450; i += 1) {
      const x = rng() * size;
      const y = rng() * size;
      const w = 3 + rng() * 10;
      ctx.fillStyle = 'rgba(182, 154, 118, 0.11)';
      ctx.fillRect(x, y, w, 1);
    }
  }

  const bumpCanvas = createOffscreenCanvas(256, 256);
  const bCtx = bumpCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 140; i += 1) {
      const y = rng() * 256;
      const shade = Math.round(114 + rng() * 28);
      bCtx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      bCtx.fillRect(0, y, 256, 1 + rng() * 2);
    }
  }

  const anisotropy = Math.min(4, Math.max(1, maxAnisotropy));

  const colorMap = new THREE.CanvasTexture(colorCanvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(2.2, 1.6);
  colorMap.anisotropy = anisotropy;
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 1.6);
  bumpMap.anisotropy = anisotropy;
  bumpMap.needsUpdate = true;

  return { colorMap, bumpMap };
}

/** Creates a subtle cotton-cream paper fiber bump map varying between 160 gsm and 250 gsm. */
export function createPaperFiberBumpTexture(gsm: 160 | 250): THREE.CanvasTexture {
  const size = 256;
  const canvas = createOffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const rng = mulberry32(gsm === 250 ? 92817 : 54121);

  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    const fiberCount = gsm === 250 ? 950 : 620;
    const contrast = gsm === 250 ? 22 : 14;

    // Micro-speckle tooth
    for (let i = 0; i < fiberCount; i += 1) {
      const x = rng() * size;
      const y = rng() * size;
      const v = Math.round(128 + (rng() - 0.5) * contrast * 2);
      ctx.fillStyle = `rgb(${v}, ${v}, ${v})`;
      ctx.fillRect(x, y, 1.5, 1.5);
    }

    // Subtle cotton fibers
    const strandCount = gsm === 250 ? 180 : 120;
    ctx.lineWidth = 0.7;
    for (let i = 0; i < strandCount; i += 1) {
      const x = rng() * size;
      const y = rng() * size;
      const angle = rng() * Math.PI * 2;
      const len = 4 + rng() * 10;
      const v = Math.round(128 + (rng() - 0.5) * contrast * 1.6);
      ctx.strokeStyle = `rgba(${v}, ${v}, ${v}, 0.55)`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.needsUpdate = true;
  return texture;
}

/** Creates a soft alpha-gradient texture for dynamic spine crease contact shading. */
export function createCreaseShadowTexture(): THREE.CanvasTexture {
  const canvas = createOffscreenCanvas(64, 128);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, 'rgba(72, 54, 38, 0)');
    grad.addColorStop(0.35, 'rgba(72, 54, 38, 0.22)');
    grad.addColorStop(0.5, 'rgba(58, 42, 28, 0.65)');
    grad.addColorStop(0.65, 'rgba(72, 54, 38, 0.22)');
    grad.addColorStop(1.0, 'rgba(72, 54, 38, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Creates a soft elliptical ground shadow texture for standees and stage contact. */
export function createSoftEllipseShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = createOffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
    grad.addColorStop(0, 'rgba(68, 52, 36, 0.36)');
    grad.addColorStop(0.55, 'rgba(68, 52, 36, 0.16)');
    grad.addColorStop(1, 'rgba(68, 52, 36, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Creates a 45°-hatched glue tab texture for Craft Pro 3D overlays. */
export function createGlueTabHatchTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = createOffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(255, 253, 247, 0.78)';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(46, 139, 111, 0.68)';
    ctx.lineWidth = 2.2;
    const step = 16;
    ctx.beginPath();
    for (let offset = -size; offset <= size * 2; offset += step) {
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset - size, size);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1.5);
  tex.needsUpdate = true;
  return tex;
}

/** Creates a circled ASCII number badge sprite texture for Craft Pro glue tabs. */
export function createTabNumberBadgeTexture(tabNumber: number): THREE.CanvasTexture {
  const size = 96;
  const canvas = createOffscreenCanvas(size, size);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const r = size * 0.4;

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdf7';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#25292e';
    ctx.stroke();

    ctx.fillStyle = '#25292e';
    ctx.font = '700 44px "Trebuchet MS", "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(tabNumber), cx, cy + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLightBwHatchPattern(
  ctx: CanvasRenderingContext2D,
): CanvasPattern | null {
  const tile = createOffscreenCanvas(12, 12);
  const tCtx = tile.getContext('2d');
  if (!tCtx) return null;
  tCtx.fillStyle = '#ffffff';
  tCtx.fillRect(0, 0, 12, 12);
  tCtx.strokeStyle = 'rgba(34, 34, 34, 0.22)';
  tCtx.lineWidth = 1;
  tCtx.beginPath();
  tCtx.moveTo(0, 12);
  tCtx.lineTo(12, 0);
  tCtx.moveTo(-6, 6);
  tCtx.lineTo(6, -6);
  tCtx.moveTo(6, 18);
  tCtx.lineTo(18, 6);
  tCtx.stroke();
  return ctx.createPattern(tile, 'repeat');
}

function roundKey(n: number): number {
  return Math.round(n * 10);
}

function buildPanelTextureKey(
  panel: SolvedPanel3D,
  basis: PanelProjectionBasis,
  colorMode: PrintColorMode,
): string {
  const parts: string[] = [
    panel.id,
    panel.role,
    colorMode,
    colorMode === 'coloring-page' ? '#fff' : panel.color,
    String(roundKey(basis.uSpan)),
    String(roundKey(basis.vSpan)),
  ];

  for (let i = 0; i < basis.localVertices.length; i += 1) {
    const v = basis.localVertices[i];
    if (!v) continue;
    parts.push(`${roundKey(v.x)},${roundKey(v.y)}`);
  }

  const decals = panel.decals;
  if (decals && decals.length > 0) {
    parts.push(`d:${decals.length}`);
    for (let i = 0; i < decals.length; i += 1) {
      const d = decals[i];
      if (!d) continue;
      parts.push(
        d.id,
        colorMode === 'coloring-page' ? (d.bwFill ?? 'w') : d.fill,
        d.stroke ?? '',
        d.strokeTier ?? '',
        d.isPolyline ? 'L' : 'P',
        String(d.vertices.length),
      );
      const first = d.vertices[0];
      const mid = d.vertices[Math.floor(d.vertices.length / 2)];
      if (first) {
        const p0 = projectPointToBasis(first, basis);
        parts.push(`${roundKey(p0.x)},${roundKey(p0.y)}`);
      }
      if (mid && mid !== first) {
        const pm = projectPointToBasis(mid, basis);
        parts.push(`${roundKey(pm.x)},${roundKey(pm.y)}`);
      }
    }
  }

  return parts.join('|');
}

function renderPanelCanvasTexture(
  panel: SolvedPanel3D,
  basis: PanelProjectionBasis,
  colorMode: PrintColorMode,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const widthPx = Math.max(
    MIN_PANEL_TEX_PX,
    Math.min(MAX_PANEL_TEX_PX, Math.ceil(basis.uSpan * DEFAULT_PX_PER_MM)),
  );
  const heightPx = Math.max(
    MIN_PANEL_TEX_PX,
    Math.min(MAX_PANEL_TEX_PX, Math.ceil(basis.vSpan * DEFAULT_PX_PER_MM)),
  );

  const canvas = createOffscreenCanvas(widthPx, heightPx);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const pxPerMmU = widthPx / basis.uSpan;
    const pxPerMmV = heightPx / basis.vSpan;
    const pxPerMm = Math.min(pxPerMmU, pxPerMmV);

    const toX = (u: number): number => ((u - basis.uMin) / basis.uSpan) * widthPx;
    const toY = (v: number): number => (1 - (v - basis.vMin) / basis.vSpan) * heightPx;

    const isColoring = colorMode === 'coloring-page';
    const baseFill = isColoring ? '#ffffff' : panel.color || '#fffdf7';

    // Base paper fill across full texture (provides seamless bleed at edges)
    ctx.fillStyle = baseFill;
    ctx.fillRect(0, 0, widthPx, heightPx);

    // Draw subtle matte paper edge outline along panel contour
    if (basis.localVertices.length >= 3) {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < basis.localVertices.length; i += 1) {
        const pt = basis.localVertices[i];
        if (!pt) continue;
        const cx = toX(pt.x);
        const cy = toY(pt.y);
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.closePath();

      // Clip interior decals cleanly to the panel silhouette
      ctx.clip();

      const lightHatch = isColoring ? createLightBwHatchPattern(ctx) : null;
      const decals = panel.decals ?? [];

      for (let i = 0; i < decals.length; i += 1) {
        const decal = decals[i];
        if (!decal || decal.vertices.length < 2) continue;

        ctx.beginPath();
        for (let j = 0; j < decal.vertices.length; j += 1) {
          const dv = decal.vertices[j];
          if (!dv) continue;
          const local = projectPointToBasis(dv, basis);
          const cx = toX(local.x);
          const cy = toY(local.y);
          if (j === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        }

        const strokeMm =
          decal.strokeWidthMm ??
          (decal.strokeTier === 'major' ? 0.38 : 0.3);
        const strokePx = Math.max(1.0, strokeMm * pxPerMm);

        if (decal.isPolyline) {
          ctx.strokeStyle = isColoring
            ? '#222222'
            : (decal.stroke ?? decal.fill ?? '#25292e');
          ctx.lineWidth = strokePx;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();
        } else {
          ctx.closePath();
          if (isColoring) {
            ctx.fillStyle =
              decal.bwFill === 'light-hatch' && lightHatch ? lightHatch : '#ffffff';
            ctx.fill();
            if (decal.strokeTier !== 'none') {
              ctx.strokeStyle = '#222222';
              ctx.lineWidth = strokePx;
              ctx.lineJoin = 'round';
              ctx.stroke();
            }
          } else {
            ctx.fillStyle = decal.fill;
            ctx.fill();
            if (decal.strokeTier !== 'none') {
              ctx.strokeStyle = decal.stroke ?? '#25292e';
              ctx.lineWidth = strokePx;
              ctx.lineJoin = 'round';
              ctx.stroke();
            }
          }
        }
      }

      ctx.restore();

      // Crisp silhouette border stroke
      ctx.beginPath();
      for (let i = 0; i < basis.localVertices.length; i += 1) {
        const pt = basis.localVertices[i];
        if (!pt) continue;
        const cx = toX(pt.x);
        const cy = toY(pt.y);
        if (i === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      }
      ctx.closePath();
      ctx.strokeStyle = isColoring ? '#1a1a1a' : 'rgba(37, 41, 46, 0.42)';
      ctx.lineWidth = Math.max(1.1, (isColoring ? 0.48 : 0.28) * pxPerMm);
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function renderCaptionCanvasTexture(
  caption: SolvedCaption3D,
  locale: 'en' | 'de',
  colorMode: PrintColorMode,
  widthMm: number,
  heightMm: number,
  maxAnisotropy: number,
): THREE.CanvasTexture | null {
  const title = (locale === 'de' ? (caption.titleDe || caption.title) : caption.title).trim();
  const author = (
    locale === 'de' ? (caption.authorDe || caption.author || '') : (caption.author || '')
  ).trim();

  if (!title && !author) return null;

  const pxPerMm = 6;
  const widthPx = Math.max(128, Math.min(1024, Math.ceil(widthMm * pxPerMm)));
  const heightPx = Math.max(48, Math.min(256, Math.ceil(heightMm * pxPerMm)));
  const canvas = createOffscreenCanvas(widthPx, heightPx);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, widthPx, heightPx);
    const isColoring = colorMode === 'coloring-page';
    const accent = isColoring ? '#222222' : (caption.color || '#2e8b6f');
    const ink = isColoring ? '#1a1a1a' : '#25292e';
    const subInk = isColoring ? '#333333' : '#4b5259';

    if (caption.style === 'ribbon') {
      const pad = Math.max(4, Math.round(heightPx * 0.08));
      const rx = Math.round(heightPx * 0.16);
      const x = pad;
      const y = pad;
      const w = widthPx - pad * 2;
      const h = heightPx - pad * 2;

      // Rounded parchment plaque
      ctx.beginPath();
      ctx.moveTo(x + rx, y);
      ctx.lineTo(x + w - rx, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rx);
      ctx.lineTo(x + w, y + h - rx);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rx, y + h);
      ctx.lineTo(x + rx, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rx);
      ctx.lineTo(x, y + rx);
      ctx.quadraticCurveTo(x, y, x + rx, y);
      ctx.closePath();

      ctx.fillStyle = isColoring ? '#ffffff' : '#fffaf0';
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round(0.38 * pxPerMm));
      ctx.strokeStyle = accent;
      ctx.stroke();

      // Delicate inner rule
      const inset = Math.max(5, Math.round(heightPx * 0.11));
      ctx.strokeStyle = isColoring ? 'rgba(34,34,34,0.35)' : 'rgba(37,41,46,0.18)';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const maxTextWidth = widthPx * 0.86;

    if (title && author) {
      const titleSize = Math.max(14, Math.round(heightPx * 0.36));
      const authorSize = Math.max(11, Math.round(heightPx * 0.24));
      ctx.fillStyle = ink;
      ctx.font = `700 ${titleSize}px "Trebuchet MS", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(title, widthPx / 2, heightPx * 0.38, maxTextWidth);

      ctx.fillStyle = subInk;
      ctx.font = `600 ${authorSize}px "Trebuchet MS", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(author, widthPx / 2, heightPx * 0.72, maxTextWidth);
    } else {
      const single = title || author;
      const singleSize = Math.max(16, Math.round(heightPx * 0.44));
      ctx.fillStyle = ink;
      ctx.font = `700 ${singleSize}px "Trebuchet MS", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(single, widthPx / 2, heightPx * 0.52, maxTextWidth);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

/** Manages cached procedural paper bump maps, panel canvas textures, captions, and tab badges. */
export class StageTextureCache {
  private readonly maxAnisotropy: number;
  private readonly panelTextures = new Map<string, THREE.CanvasTexture>();
  private readonly captionTextures = new Map<string, THREE.CanvasTexture | null>();
  private readonly tabBadgeTextures = new Map<number, THREE.CanvasTexture>();
  private paperBump160: THREE.CanvasTexture | null = null;
  private paperBump250: THREE.CanvasTexture | null = null;
  private glueTabHatch: THREE.CanvasTexture | null = null;

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = maxAnisotropy;
  }

  getPaperBump(gsm: 160 | 250): THREE.CanvasTexture {
    if (gsm === 250) {
      if (!this.paperBump250) {
        this.paperBump250 = createPaperFiberBumpTexture(250);
      }
      return this.paperBump250;
    }
    if (!this.paperBump160) {
      this.paperBump160 = createPaperFiberBumpTexture(160);
    }
    return this.paperBump160;
  }

  getGlueTabHatch(): THREE.CanvasTexture {
    if (!this.glueTabHatch) {
      this.glueTabHatch = createGlueTabHatchTexture();
    }
    return this.glueTabHatch;
  }

  getTabBadge(tabNumber: number): THREE.CanvasTexture {
    const existing = this.tabBadgeTextures.get(tabNumber);
    if (existing) return existing;
    const created = createTabNumberBadgeTexture(tabNumber);
    this.tabBadgeTextures.set(tabNumber, created);
    return created;
  }

  getPanelTexture(
    panel: SolvedPanel3D,
    basis: PanelProjectionBasis,
    colorMode: PrintColorMode,
  ): THREE.CanvasTexture {
    const key = buildPanelTextureKey(panel, basis, colorMode);
    const existing = this.panelTextures.get(key);
    if (existing) {
      // Refresh LRU insertion order
      this.panelTextures.delete(key);
      this.panelTextures.set(key, existing);
      return existing;
    }

    const created = renderPanelCanvasTexture(panel, basis, colorMode, this.maxAnisotropy);
    this.panelTextures.set(key, created);

    if (this.panelTextures.size > MAX_CACHED_TEXTURES) {
      const oldestKey = this.panelTextures.keys().next().value;
      if (oldestKey !== undefined) {
        const oldest = this.panelTextures.get(oldestKey);
        oldest?.dispose();
        this.panelTextures.delete(oldestKey);
      }
    }

    return created;
  }

  getCaptionTexture(
    caption: SolvedCaption3D,
    locale: 'en' | 'de',
    colorMode: PrintColorMode,
    widthMm: number,
    heightMm: number,
  ): THREE.CanvasTexture | null {
    const key = [
      locale,
      colorMode,
      caption.style,
      caption.color,
      caption.title,
      caption.titleDe ?? '',
      caption.author ?? '',
      caption.authorDe ?? '',
      roundKey(widthMm),
      roundKey(heightMm),
    ].join('|');

    if (this.captionTextures.has(key)) {
      return this.captionTextures.get(key) ?? null;
    }

    const created = renderCaptionCanvasTexture(
      caption,
      locale,
      colorMode,
      widthMm,
      heightMm,
      this.maxAnisotropy,
    );
    this.captionTextures.set(key, created);

    if (this.captionTextures.size > 24) {
      const oldestKey = this.captionTextures.keys().next().value;
      if (oldestKey !== undefined) {
        const oldest = this.captionTextures.get(oldestKey);
        oldest?.dispose();
        this.captionTextures.delete(oldestKey);
      }
    }

    return created;
  }

  dispose(): void {
    for (const tex of this.panelTextures.values()) tex.dispose();
    this.panelTextures.clear();

    for (const tex of this.captionTextures.values()) tex?.dispose();
    this.captionTextures.clear();

    for (const tex of this.tabBadgeTextures.values()) tex.dispose();
    this.tabBadgeTextures.clear();

    this.paperBump160?.dispose();
    this.paperBump160 = null;
    this.paperBump250?.dispose();
    this.paperBump250 = null;
    this.glueTabHatch?.dispose();
    this.glueTabHatch = null;
  }
}
