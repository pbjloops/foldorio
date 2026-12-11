/**
 * Procedural Canvas Textures & Paper-Grain Cache (WebGL2, Zero External Assets)
 *
 * Generates all surface textures offline via offscreen <canvas>:
 * - Warm birch plywood craft desk grain (#eadcc6 / #dfc9ab)
 * - Cotton-cream paper fiber bump maps (160 gsm vs 250 gsm)
 * - Crisp panel textures (~6-7.5 px/mm on stage base panels up to 1536 px for razor-sharp
 *   surface texture stamps, ~6.5 px/mm on custom drawings/photo cutouts) with live Color &
 *   B&W Coloring-Page parity and async data-URL image decoding
 * - Bilingual EN/DE 3D SceneCaption plaque textures
 * - Craft Pro 45°-hatched glue tab textures & circled WinAnsi tab badges
 */

import * as THREE from 'three';
import type {
  CustomVectorStroke,
  PrintColorMode,
  SolvedCaption3D,
  SolvedCustomArtwork3D,
  SolvedDecal3D,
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
const BASE_PANEL_PX_PER_MM = 6.5;
const BASE_PANEL_HIDPI_PX_PER_MM = 7.5;
const CUSTOM_PANEL_PX_PER_MM = 6.5;
const MIN_PANEL_TEX_PX = 32;
const MAX_PANEL_TEX_PX = 1024;
const MAX_BASE_PANEL_TEX_PX = 1536;
const PANEL_PAD_MM = 0.75;
const MAX_CACHED_TEXTURES = 180;
const MAX_CACHED_CUSTOM_IMAGES = 64;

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

/** Fast deterministic FNV-1a 32-bit hash for compact cache keys of data URLs. */
function hashDataUrl(url: string): string {
  let hash = 0x811c9dc5;
  const len = url.length;
  // Sample stride for very large data URLs while still hashing head, tail, and interior
  const stride = len > 4096 ? Math.max(1, Math.floor(len / 2048)) : 1;
  for (let i = 0; i < len; i += stride) {
    hash ^= url.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  if (stride > 1) {
    const tailStart = Math.max(0, len - 64);
    for (let i = tailStart; i < len; i += 1) {
      hash ^= url.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
  }
  return `${(hash >>> 0).toString(36)}:${len}`;
}

function isWhiteOrPaperStroke(color: string): boolean {
  const c = color.trim().toLowerCase();
  return (
    c === '#fff' ||
    c === '#ffffff' ||
    c === '#fffdf7' ||
    c === '#faf5eb' ||
    c === 'white' ||
    c === 'transparent'
  );
}

function resolveCustomArtworkImageTarget(
  artwork: SolvedCustomArtwork3D,
  colorMode: PrintColorMode,
): {
  readonly imageUrl: string | undefined;
  readonly useBwFallbackFilter: boolean;
} {
  if (colorMode === 'coloring-page') {
    if (artwork.bwOutlineDataUrl) {
      return { imageUrl: artwork.bwOutlineDataUrl, useBwFallbackFilter: false };
    }
    const hasStrokes = Boolean(artwork.vectorStrokes && artwork.vectorStrokes.length > 0);
    if (!hasStrokes && artwork.colorImageDataUrl) {
      return { imageUrl: artwork.colorImageDataUrl, useBwFallbackFilter: true };
    }
    return { imageUrl: undefined, useBwFallbackFilter: false };
  }
  return { imageUrl: artwork.colorImageDataUrl, useBwFallbackFilter: false };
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

  const art = panel.customArtwork;
  if (art) {
    const { imageUrl, useBwFallbackFilter } = resolveCustomArtworkImageTarget(art, colorMode);
    parts.push(
      `ca:${art.assetId}`,
      art.kind,
      String(roundKey(art.widthMm)),
      String(roundKey(art.heightMm)),
      art.mirrorX ? 'mx1' : 'mx0',
      useBwFallbackFilter ? 'bwf1' : 'bwf0',
      imageUrl ? hashDataUrl(imageUrl) : 'noimg',
    );
    for (let i = 0; i < art.quad.length; i += 1) {
      const q = art.quad[i];
      if (!q) continue;
      const pq = projectPointToBasis(q, basis);
      parts.push(`${roundKey(pq.x)},${roundKey(pq.y)}`);
    }
    const strokes = art.vectorStrokes;
    if (strokes && strokes.length > 0) {
      parts.push(`vs:${strokes.length}`);
      for (let i = 0; i < strokes.length; i += 1) {
        const s = strokes[i];
        if (!s) continue;
        const p0 = s.points[0];
        const pLast = s.points[s.points.length - 1];
        parts.push(
          colorMode === 'coloring-page' ? (isWhiteOrPaperStroke(s.color) ? 'w' : 'k') : s.color,
          String(roundKey(s.widthMm)),
          s.closed ? 'c' : 'o',
          s.fill ?? '',
          String(s.points.length),
          p0 ? `${roundKey(p0.x)},${roundKey(p0.y)}` : '',
          pLast ? `${roundKey(pLast.x)},${roundKey(pLast.y)}` : '',
        );
      }
    }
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
        d.colorStroke ?? '',
        d.strokeTier ?? '',
        d.strokeWidthMm !== undefined ? String(roundKey(d.strokeWidthMm)) : '',
        d.colorStrokeWidthMm !== undefined ? String(roundKey(d.colorStrokeWidthMm)) : '',
        d.opacity !== undefined ? String(Math.round(d.opacity * 1000)) : '',
        d.isPolyline ? 'L' : 'P',
        String(d.vertices.length),
      );
      const first = d.vertices[0];
      const mid = d.vertices[Math.floor(d.vertices.length / 2)];
      const last = d.vertices[d.vertices.length - 1];
      if (first) {
        const p0 = projectPointToBasis(first, basis);
        parts.push(`${roundKey(p0.x)},${roundKey(p0.y)}`);
      }
      if (mid && mid !== first) {
        const pm = projectPointToBasis(mid, basis);
        parts.push(`${roundKey(pm.x)},${roundKey(pm.y)}`);
      }
      if (last && last !== first && last !== mid) {
        const pl = projectPointToBasis(last, basis);
        parts.push(`${roundKey(pl.x)},${roundKey(pl.y)}`);
      }
    }
  }

  return parts.join('|');
}

function drawCustomVectorStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: readonly CustomVectorStroke[],
  artWidthMm: number,
  artHeightMm: number,
  effBL: Vec2,
  uVec: Vec2,
  vVec: Vec2,
  artPxPerMm: number,
  isColoring: boolean,
): void {
  const invW = 1 / Math.max(artWidthMm, 1e-3);
  const invH = 1 / Math.max(artHeightMm, 1e-3);

  const mapPt = (pt: Vec2): Vec2 => {
    const nx = pt.x * invW;
    const ny = pt.y * invH;
    return {
      x: effBL.x + nx * uVec.x + ny * vVec.x,
      y: effBL.y + nx * uVec.y + ny * vVec.y,
    };
  };

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < strokes.length; i += 1) {
    const stroke = strokes[i];
    if (!stroke || stroke.points.length === 0) continue;

    const lineWidth = Math.max(1.1, stroke.widthMm * artPxPerMm);
    const strokeColor = isColoring
      ? isWhiteOrPaperStroke(stroke.color)
        ? '#ffffff'
        : '#222222'
      : stroke.color || '#25292e';

    if (stroke.points.length === 1) {
      const only = stroke.points[0];
      if (!only) continue;
      const c = mapPt(only);
      ctx.beginPath();
      ctx.arc(c.x, c.y, lineWidth * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();
      continue;
    }

    ctx.beginPath();
    for (let j = 0; j < stroke.points.length; j += 1) {
      const pt = stroke.points[j];
      if (!pt) continue;
      const c = mapPt(pt);
      if (j === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    }

    if (stroke.closed) {
      ctx.closePath();
      if (stroke.fill) {
        ctx.fillStyle = isColoring ? '#ffffff' : stroke.fill;
        ctx.fill();
      }
    }

    if (stroke.widthMm > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    }
  }
}

function drawCustomArtworkToContext(
  ctx: CanvasRenderingContext2D,
  artwork: SolvedCustomArtwork3D,
  basis: PanelProjectionBasis,
  toX: (u: number) => number,
  toY: (v: number) => number,
  colorMode: PrintColorMode,
  decodedImg: HTMLImageElement | null,
  useBwFallbackFilter: boolean,
): void {
  const [qBL, qBR, qTR, qTL] = artwork.quad;
  const bBL = projectPointToBasis(qBL, basis);
  const bBR = projectPointToBasis(qBR, basis);
  const bTR = projectPointToBasis(qTR, basis);
  const bTL = projectPointToBasis(qTL, basis);

  const cBL: Vec2 = { x: toX(bBL.x), y: toY(bBL.y) };
  const cBR: Vec2 = { x: toX(bBR.x), y: toY(bBR.y) };
  const cTR: Vec2 = { x: toX(bTR.x), y: toY(bTR.y) };
  const cTL: Vec2 = { x: toX(bTL.x), y: toY(bTL.y) };

  const mirrorX = Boolean(artwork.mirrorX);
  const effBL = mirrorX ? cBR : cBL;
  const effBR = mirrorX ? cBL : cBR;
  const effTR = mirrorX ? cTL : cTR;
  const effTL = mirrorX ? cTR : cTL;

  const uVec: Vec2 = { x: effBR.x - effBL.x, y: effBR.y - effBL.y };
  const vVec: Vec2 = { x: effTL.x - effBL.x, y: effTL.y - effBL.y };
  const quadPxW = Math.hypot(uVec.x, uVec.y);
  const quadPxH = Math.hypot(vVec.x, vVec.y);
  if (quadPxW < 1e-3 || quadPxH < 1e-3) return;

  const hasDecodedImg = Boolean(
    decodedImg && decodedImg.naturalWidth > 0 && decodedImg.naturalHeight > 0,
  );

  if (hasDecodedImg && decodedImg) {
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (useBwFallbackFilter) {
      ctx.filter = 'grayscale(1) contrast(2.2) brightness(1.15)';
    }
    const a = effTR.x - effTL.x;
    const b = effTR.y - effTL.y;
    const c = effBL.x - effTL.x;
    const d = effBL.y - effTL.y;
    const e = effTL.x;
    const f = effTL.y;
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(decodedImg, 0, 0, 1, 1);
    ctx.restore();
  }

  const strokes = artwork.vectorStrokes;
  const shouldDrawStrokes =
    Boolean(strokes && strokes.length > 0) &&
    (!hasDecodedImg || artwork.kind === 'image');

  if (shouldDrawStrokes && strokes) {
    const artW = Math.max(artwork.widthMm, 1e-3);
    const artH = Math.max(artwork.heightMm, 1e-3);
    const artPxPerMm = 0.5 * (quadPxW / artW + quadPxH / artH);
    drawCustomVectorStrokes(
      ctx,
      strokes,
      artW,
      artH,
      effBL,
      uVec,
      vVec,
      artPxPerMm,
      colorMode === 'coloring-page',
    );
  }
}

function computePanelTextureDimensions(
  panel: SolvedPanel3D,
  basis: PanelProjectionBasis,
): { readonly widthPx: number; readonly heightPx: number } {
  const isBase = panel.role === 'base-front' || panel.role === 'base-back';
  const isHiDpi = typeof window !== 'undefined' && (window.devicePixelRatio || 1) > 1.25;
  const pxPerMm = isBase
    ? isHiDpi
      ? BASE_PANEL_HIDPI_PX_PER_MM
      : BASE_PANEL_PX_PER_MM
    : panel.customArtwork
      ? CUSTOM_PANEL_PX_PER_MM
      : DEFAULT_PX_PER_MM;
  const maxPx = isBase ? MAX_BASE_PANEL_TEX_PX : MAX_PANEL_TEX_PX;

  const widthPx = Math.max(
    MIN_PANEL_TEX_PX,
    Math.min(maxPx, Math.ceil(basis.uSpan * pxPerMm)),
  );
  const heightPx = Math.max(
    MIN_PANEL_TEX_PX,
    Math.min(maxPx, Math.ceil(basis.vSpan * pxPerMm)),
  );
  return { widthPx, heightPx };
}

let cachedGouacheGrainTile: HTMLCanvasElement | null = null;

/** Lazily creates a deterministic tileable 128x128 warm cotton-paper gouache grain tile (~3% tooth). */
function getGouacheGrainTile(): HTMLCanvasElement {
  if (cachedGouacheGrainTile) return cachedGouacheGrainTile;

  const size = 128;
  const tile = createOffscreenCanvas(size, size);
  const tCtx = tile.getContext('2d');
  if (tCtx) {
    const rng = mulberry32(73319);

    // Subtle warm paper highlights & umber paper-tooth speckles (~3% contrast)
    for (let i = 0; i < 320; i += 1) {
      const x = rng() * size;
      const y = rng() * size;
      const w = 1 + rng() * 1.4;
      const h = 1 + rng() * 1.4;
      tCtx.fillStyle =
        rng() > 0.5 ? 'rgba(255, 250, 238, 0.032)' : 'rgba(88, 70, 52, 0.032)';
      tCtx.fillRect(x, y, w, h);
    }

    // Fine organic cotton paper fibers
    tCtx.lineWidth = 0.7;
    for (let i = 0; i < 48; i += 1) {
      const x = rng() * size;
      const y = rng() * size;
      const angle = rng() * Math.PI * 2;
      const len = 3 + rng() * 6;
      tCtx.strokeStyle =
        rng() > 0.5 ? 'rgba(104, 84, 62, 0.024)' : 'rgba(255, 252, 244, 0.026)';
      tCtx.beginPath();
      tCtx.moveTo(x, y);
      tCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      tCtx.stroke();
    }
  }

  cachedGouacheGrainTile = tile;
  return tile;
}

function parseHexLuminance(hex: string): number {
  const clean = hex.trim().replace(/^#/, '');
  let r = 200;
  let g = 200;
  let b = 200;
  if (clean.length === 3) {
    r = parseInt(clean.charAt(0) + clean.charAt(0), 16);
    g = parseInt(clean.charAt(1) + clean.charAt(1), 16);
    b = parseInt(clean.charAt(2) + clean.charAt(2), 16);
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return 0.75;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function resolveColorModeStroke(
  colorStroke: string | undefined,
  stroke: string | undefined,
  fallback: string,
): string {
  if (colorStroke) return colorStroke;
  if (stroke) {
    if (stroke.trim().toLowerCase() === '#25292e') {
      return '#4a3d33';
    }
    return stroke;
  }
  return fallback;
}

function paintEdgeAOGradient(
  ctx: CanvasRenderingContext2D,
  pBase: Vec2,
  inwardDir: Vec2,
  depthMm: number,
  toX: (u: number) => number,
  toY: (v: number) => number,
  widthPx: number,
  heightPx: number,
): void {
  const x0 = toX(pBase.x);
  const y0 = toY(pBase.y);
  const x1 = toX(pBase.x + inwardDir.x * depthMm);
  const y1 = toY(pBase.y + inwardDir.y * depthMm);
  if (Math.hypot(x1 - x0, y1 - y0) < 0.5) return;

  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0.0, 'rgba(61, 48, 40, 0.14)');
  grad.addColorStop(0.45, 'rgba(61, 48, 40, 0.055)');
  grad.addColorStop(1.0, 'rgba(61, 48, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, widthPx, heightPx);
}

/**
 * Paints a soft warm hinge-crease ambient occlusion gradient (~6 mm deep) along
 * the physical bottom/hinge edge of standing pop-up panels and standees so pieces
 * feel grounded on the sunlit craft stage. Color mode only.
 */
function paintHingeCreaseAO(
  ctx: CanvasRenderingContext2D,
  panel: SolvedPanel3D,
  basis: PanelProjectionBasis,
  toX: (u: number) => number,
  toY: (v: number) => number,
  widthPx: number,
  heightPx: number,
): void {
  const role = panel.role;
  const lv = basis.localVertices;
  if (lv.length < 3) return;

  const AO_DEPTH_MM = 6.0;

  if (role === 'standee-front' || role === 'standee-back') {
    // Standees always lean upward in world +Y from the horizontal floor edge
    const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
    const nDotUp = dot3(worldUp, basis.normal);
    const inPlaneUp = normalize3(
      {
        x: worldUp.x - basis.normal.x * nDotUp,
        y: worldUp.y - basis.normal.y * nDotUp,
        z: worldUp.z - basis.normal.z * nDotUp,
      },
      basis.vAxis,
    );
    const up2D: Vec2 = {
      x: dot3(inPlaneUp, basis.uAxis),
      y: dot3(inPlaneUp, basis.vAxis),
    };
    const upLen = Math.hypot(up2D.x, up2D.y);
    if (upLen < 1e-4) return;
    const dir: Vec2 = { x: up2D.x / upLen, y: up2D.y / upLen };

    let minProj = Infinity;
    for (let i = 0; i < lv.length; i += 1) {
      const pt = lv[i];
      if (!pt) continue;
      const proj = pt.x * dir.x + pt.y * dir.y;
      if (proj < minProj) minProj = proj;
    }
    if (!Number.isFinite(minProj)) return;
    paintEdgeAOGradient(
      ctx,
      { x: dir.x * minProj, y: dir.y * minProj },
      dir,
      AO_DEPTH_MM,
      toX,
      toY,
      widthPx,
      heightPx,
    );
    return;
  }

  let edgeStartIdx = 0;
  let edgeEndIdx = 1;

  if (role === 'stage-riser') {
    edgeStartIdx = 0;
    edgeEndIdx = 1;
  } else if (role === 'v-front-wing' || role === 'v-back-wing') {
    const lastIdx = panel.vertices.length - 1;
    const v1 = panel.vertices[1];
    const vLast = panel.vertices[lastIdx];
    if (!v1 || !vLast) return;
    if (role === 'v-front-wing') {
      // Front hinge tip rests on base-front (smaller Y; tie-break larger Z at 180 deg)
      const useFirst =
        Math.abs(v1.y - vLast.y) > 0.25 ? v1.y < vLast.y : v1.z >= vLast.z;
      edgeEndIdx = useFirst ? 1 : lastIdx;
    } else {
      // Back hinge tip rests on base-back (smaller Z than forward-projecting ridge tip)
      edgeEndIdx = v1.z <= vLast.z ? 1 : lastIdx;
    }
  } else {
    return;
  }

  const pA = lv[edgeStartIdx];
  const pB = lv[edgeEndIdx];
  if (!pA || !pB) return;

  const ex = pB.x - pA.x;
  const ey = pB.y - pA.y;
  const eLen = Math.hypot(ex, ey);
  if (eLen < 1e-4) return;

  // Polygon centroid determines which side of the hinge edge is interior
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < lv.length; i += 1) {
    const pt = lv[i];
    if (!pt) continue;
    cx += pt.x;
    cy += pt.y;
  }
  cx /= lv.length;
  cy /= lv.length;

  let nx = -ey / eLen;
  let ny = ex / eLen;
  if ((cx - pA.x) * nx + (cy - pA.y) * ny < 0) {
    nx = -nx;
    ny = -ny;
  }

  paintEdgeAOGradient(
    ctx,
    pA,
    { x: nx, y: ny },
    AO_DEPTH_MM,
    toX,
    toY,
    widthPx,
    heightPx,
  );
}

function paintPanelCanvas(
  canvas: HTMLCanvasElement,
  panel: SolvedPanel3D,
  basis: PanelProjectionBasis,
  colorMode: PrintColorMode,
  decodedCustomImg: HTMLImageElement | null,
  useBwFallbackFilter: boolean,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const widthPx = canvas.width;
  const heightPx = canvas.height;
  const pxPerMmU = widthPx / basis.uSpan;
  const pxPerMmV = heightPx / basis.vSpan;
  const pxPerMm = Math.min(pxPerMmU, pxPerMmV);

  const toX = (u: number): number => ((u - basis.uMin) / basis.uSpan) * widthPx;
  const toY = (v: number): number => (1 - (v - basis.vMin) / basis.vSpan) * heightPx;

  const isColoring = colorMode === 'coloring-page';
  const isStandeePanel =
    panel.role === 'standee-front' ||
    panel.role === 'standee-back' ||
    panel.role === 'standee-base';

  const baseFill = isColoring
    ? '#ffffff'
    : isStandeePanel
      ? '#faf7f0'
      : panel.customArtwork
        ? '#fffdf7'
        : panel.color || '#fffdf7';

  // Base paper fill across full texture (provides seamless bleed at edges)
  ctx.fillStyle = baseFill;
  ctx.fillRect(0, 0, widthPx, heightPx);

  // Atmospheric horizon-to-zenith sky wash on base-back (Color mode only; horizon at spine/bottom)
  if (!isColoring && panel.role === 'base-back') {
    const lum = parseHexLuminance(baseFill);
    const skyGrad = ctx.createLinearGradient(0, 0, 0, heightPx);
    if (lum >= 0.45) {
      skyGrad.addColorStop(0.0, 'rgba(48, 74, 118, 0.10)');
      skyGrad.addColorStop(0.48, 'rgba(255, 255, 255, 0)');
      skyGrad.addColorStop(0.82, 'rgba(255, 249, 234, 0.16)');
      skyGrad.addColorStop(1.0, 'rgba(255, 246, 224, 0.28)');
    } else {
      skyGrad.addColorStop(0.0, 'rgba(10, 16, 36, 0.18)');
      skyGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
      skyGrad.addColorStop(1.0, 'rgba(185, 210, 238, 0.12)');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, widthPx, heightPx);
  }

  // Draw interior artwork & decals clipped cleanly to the panel silhouette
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

    // Clip custom artwork and decals cleanly to the panel silhouette (zero bleed)
    ctx.clip();

    if (panel.customArtwork) {
      drawCustomArtworkToContext(
        ctx,
        panel.customArtwork,
        basis,
        toX,
        toY,
        colorMode,
        decodedCustomImg,
        useBwFallbackFilter,
      );
    }

    const lightHatch = isColoring ? createLightBwHatchPattern(ctx) : null;
    const decals = panel.decals ?? [];

    for (let i = 0; i < decals.length; i += 1) {
      const decal = decals[i];
      if (!decal || decal.vertices.length < 2) continue;

      // Skip translucent unstroked Color-mode washes in B&W Coloring-Page mode so
      // glows/shadows/highlights never paint opaque #ffffff over underlying black outlines.
      if (
        isColoring &&
        !decal.isPolyline &&
        decal.strokeTier === 'none' &&
        decal.opacity !== undefined &&
        decal.opacity < 0.999 &&
        decal.bwFill !== 'light-hatch'
      ) {
        continue;
      }

      const hasColorAlpha =
        !isColoring &&
        decal.opacity !== undefined &&
        decal.opacity > 0 &&
        decal.opacity < 1;

      if (hasColorAlpha) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, decal.opacity!));
      }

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

      const strokeMm = isColoring
        ? (decal.strokeWidthMm ?? (decal.strokeTier === 'major' ? 0.38 : 0.3))
        : (decal.colorStrokeWidthMm ?? (decal.strokeTier === 'major' ? 0.34 : 0.22));
      const strokePx = Math.max(isColoring ? 1.0 : 0.85, strokeMm * pxPerMm);

      if (decal.isPolyline) {
        ctx.strokeStyle = isColoring
          ? '#222222'
          : resolveColorModeStroke(
              decal.colorStroke,
              decal.stroke,
              decal.fill || '#3d3028',
            );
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
            ctx.strokeStyle = resolveColorModeStroke(
              decal.colorStroke,
              decal.stroke,
              '#3d3028',
            );
            ctx.lineWidth = strokePx;
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        }
      }

      if (hasColorAlpha) {
        ctx.restore();
      }
    }

    // Baked matte cotton-paper gouache grain & hinge-crease AO (Color mode only; zero per-frame GPU cost)
    if (!isColoring) {
      const grainPattern = ctx.createPattern(getGouacheGrainTile(), 'repeat');
      if (grainPattern) {
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, widthPx, heightPx);
      }

      paintHingeCreaseAO(ctx, panel, basis, toX, toY, widthPx, heightPx);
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
    ctx.strokeStyle = isColoring
      ? '#1a1e22'
      : isStandeePanel
        ? 'rgba(61, 48, 40, 0.34)'
        : panel.customArtwork
          ? 'rgba(61, 48, 40, 0.46)'
          : 'rgba(61, 48, 40, 0.34)';
    ctx.lineWidth = Math.max(
      1.1,
      (isColoring ? 0.48 : panel.customArtwork ? 0.34 : isStandeePanel ? 0.3 : 0.28) * pxPerMm,
    );
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function createPanelCanvasTexture(
  panel: SolvedPanel3D,
  basis: PanelProjectionBasis,
  colorMode: PrintColorMode,
  maxAnisotropy: number,
  decodedCustomImg: HTMLImageElement | null,
  useBwFallbackFilter: boolean,
): { readonly canvas: HTMLCanvasElement; readonly texture: THREE.CanvasTexture } {
  const { widthPx, heightPx } = computePanelTextureDimensions(panel, basis);
  const canvas = createOffscreenCanvas(widthPx, heightPx);
  paintPanelCanvas(
    canvas,
    panel,
    basis,
    colorMode,
    decodedCustomImg,
    useBwFallbackFilter,
  );

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return { canvas, texture };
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

/**
 * Renders the non-printing empty 3D caption placeholder ghost texture
 * ("+ Add Title" in EN / "+ Titel hinzufügen" in DE) with a warm dotted craft frame.
 */
function renderCaptionPlaceholderCanvasTexture(
  locale: 'en' | 'de',
  colorMode: PrintColorMode,
  widthMm: number,
  heightMm: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const pxPerMm = 6;
  const widthPx = Math.max(256, Math.min(1024, Math.ceil(widthMm * pxPerMm)));
  const heightPx = Math.max(64, Math.min(256, Math.ceil(heightMm * pxPerMm)));
  const canvas = createOffscreenCanvas(widthPx, heightPx);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, widthPx, heightPx);
    const isColoring = colorMode === 'coloring-page';
    const pad = Math.max(4, Math.round(heightPx * 0.08));
    const rx = Math.round(heightPx * 0.22);
    const x = pad;
    const y = pad;
    const w = widthPx - pad * 2;
    const h = heightPx - pad * 2;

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

    ctx.fillStyle = isColoring ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 250, 240, 0.82)';
    ctx.fill();

    ctx.save();
    ctx.setLineDash([10, 7]);
    ctx.lineWidth = Math.max(2.5, Math.round(0.42 * pxPerMm));
    ctx.strokeStyle = isColoring ? '#333333' : '#2e8b6f';
    ctx.stroke();
    ctx.restore();

    const label = locale === 'de' ? '+ Titel hinzufügen' : '+ Add Title';
    const fontSize = Math.max(16, Math.round(heightPx * 0.42));
    ctx.fillStyle = isColoring ? '#222222' : '#246e57';
    ctx.font = `700 ${fontSize}px "Trebuchet MS", "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, widthPx / 2, heightPx * 0.52, widthPx * 0.88);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

export interface FloatingDecalTextureResult {
  readonly texture: THREE.CanvasTexture;
  readonly uMin: number;
  readonly uMax: number;
  readonly vMin: number;
  readonly vMax: number;
}

/**
 * Renders a single dragged decal's artwork into a lightweight transparent texture
 * so live 60fps decal dragging never repaints the 1536x1024 base stage texture.
 */
export function createFloatingDecalTexture(
  decals: readonly SolvedDecal3D[],
  basis: PanelProjectionBasis,
  colorMode: PrintColorMode,
  maxAnisotropy: number,
): FloatingDecalTextureResult | null {
  if (decals.length === 0) return null;

  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;

  for (let i = 0; i < decals.length; i += 1) {
    const d = decals[i];
    if (!d) continue;
    for (let j = 0; j < d.vertices.length; j += 1) {
      const v = d.vertices[j];
      if (!v) continue;
      const p2 = projectPointToBasis(v, basis);
      if (p2.x < minU) minU = p2.x;
      if (p2.x > maxU) maxU = p2.x;
      if (p2.y < minV) minV = p2.y;
      if (p2.y > maxV) maxV = p2.y;
    }
  }

  if (!Number.isFinite(minU)) return null;

  const pad = 1.6;
  const uMin = minU - pad;
  const uMax = maxU + pad;
  const vMin = minV - pad;
  const vMax = maxV + pad;
  const uSpan = Math.max(uMax - uMin, 2);
  const vSpan = Math.max(vMax - vMin, 2);

  const pxPerMm = 6;
  const widthPx = Math.max(64, Math.min(384, Math.ceil(uSpan * pxPerMm)));
  const heightPx = Math.max(64, Math.min(384, Math.ceil(vSpan * pxPerMm)));
  const canvas = createOffscreenCanvas(widthPx, heightPx);
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, widthPx, heightPx);
    const toX = (u: number): number => ((u - uMin) / uSpan) * widthPx;
    const toY = (v: number): number => (1 - (v - vMin) / vSpan) * heightPx;
    const effPxPerMm = Math.min(widthPx / uSpan, heightPx / vSpan);
    const isColoring = colorMode === 'coloring-page';
    const lightHatch = isColoring ? createLightBwHatchPattern(ctx) : null;

    for (let i = 0; i < decals.length; i += 1) {
      const decal = decals[i];
      if (!decal || decal.vertices.length < 2) continue;

      if (
        isColoring &&
        !decal.isPolyline &&
        decal.strokeTier === 'none' &&
        decal.opacity !== undefined &&
        decal.opacity < 0.999 &&
        decal.bwFill !== 'light-hatch'
      ) {
        continue;
      }

      const hasAlpha =
        !isColoring &&
        decal.opacity !== undefined &&
        decal.opacity > 0 &&
        decal.opacity < 1;

      if (hasAlpha) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, decal.opacity!));
      }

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

      const strokeMm = isColoring
        ? (decal.strokeWidthMm ?? (decal.strokeTier === 'major' ? 0.38 : 0.3))
        : (decal.colorStrokeWidthMm ?? (decal.strokeTier === 'major' ? 0.34 : 0.22));
      const strokePx = Math.max(1.0, strokeMm * effPxPerMm);

      if (decal.isPolyline) {
        ctx.strokeStyle = isColoring
          ? '#222222'
          : resolveColorModeStroke(
              decal.colorStroke,
              decal.stroke,
              decal.fill || '#3d3028',
            );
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
            ctx.strokeStyle = resolveColorModeStroke(
              decal.colorStroke,
              decal.stroke,
              '#3d3028',
            );
            ctx.lineWidth = strokePx;
            ctx.lineJoin = 'round';
            ctx.stroke();
          }
        }
      }

      if (hasAlpha) {
        ctx.restore();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;

  return { texture, uMin, uMax, vMin, vMax };
}

interface CachedCustomImage {
  readonly url: string;
  readonly img: HTMLImageElement;
  status: 'loading' | 'loaded' | 'error';
  readonly listeners: Set<() => void>;
}

/** Manages cached procedural paper bump maps, panel canvas textures, custom images, captions, and tab badges. */
export class StageTextureCache {
  private readonly maxAnisotropy: number;
  private readonly onAsyncTextureReady?: () => void;
  private readonly panelTextures = new Map<string, THREE.CanvasTexture>();
  private readonly captionTextures = new Map<string, THREE.CanvasTexture | null>();
  private readonly captionPlaceholderTextures = new Map<string, THREE.CanvasTexture>();
  private readonly tabBadgeTextures = new Map<number, THREE.CanvasTexture>();
  private readonly customImages = new Map<string, CachedCustomImage>();
  private paperBump160: THREE.CanvasTexture | null = null;
  private paperBump250: THREE.CanvasTexture | null = null;
  private glueTabHatch: THREE.CanvasTexture | null = null;
  private disposed = false;

  constructor(maxAnisotropy: number, onAsyncTextureReady?: () => void) {
    this.maxAnisotropy = maxAnisotropy;
    this.onAsyncTextureReady = onAsyncTextureReady;
  }

  private getOrLoadCustomImage(url: string): CachedCustomImage | null {
    if (!url || !url.startsWith('data:image/')) return null;

    const cacheKey = hashDataUrl(url);
    const existing = this.customImages.get(cacheKey);
    if (existing && existing.url === url) {
      // Refresh LRU insertion order
      this.customImages.delete(cacheKey);
      this.customImages.set(cacheKey, existing);
      return existing;
    }

    const img = new Image();
    const entry: CachedCustomImage = {
      url,
      img,
      status: 'loading',
      listeners: new Set(),
    };

    const flushListeners = (): void => {
      if (this.disposed) {
        entry.listeners.clear();
        return;
      }
      const callbacks = Array.from(entry.listeners);
      entry.listeners.clear();
      for (let i = 0; i < callbacks.length; i += 1) {
        callbacks[i]?.();
      }
    };

    img.onload = () => {
      entry.status = img.naturalWidth > 0 && img.naturalHeight > 0 ? 'loaded' : 'error';
      flushListeners();
    };
    img.onerror = () => {
      entry.status = 'error';
      flushListeners();
    };
    img.src = url;

    if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      entry.status = 'loaded';
    }

    this.customImages.set(cacheKey, entry);

    if (this.customImages.size > MAX_CACHED_CUSTOM_IMAGES) {
      const oldestKey = this.customImages.keys().next().value;
      if (oldestKey !== undefined) {
        const oldest = this.customImages.get(oldestKey);
        if (oldest) {
          oldest.listeners.clear();
          oldest.img.onload = null;
          oldest.img.onerror = null;
        }
        this.customImages.delete(oldestKey);
      }
    }

    return entry;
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

    let customImgEntry: CachedCustomImage | null = null;
    let useBwFallbackFilter = false;
    if (panel.customArtwork) {
      const resolved = resolveCustomArtworkImageTarget(panel.customArtwork, colorMode);
      useBwFallbackFilter = resolved.useBwFallbackFilter;
      if (resolved.imageUrl) {
        customImgEntry = this.getOrLoadCustomImage(resolved.imageUrl);
      }
    }

    const decodedImg =
      customImgEntry && customImgEntry.status === 'loaded' ? customImgEntry.img : null;

    const { canvas, texture } = createPanelCanvasTexture(
      panel,
      basis,
      colorMode,
      this.maxAnisotropy,
      decodedImg,
      useBwFallbackFilter,
    );
    this.panelTextures.set(key, texture);

    if (customImgEntry && customImgEntry.status === 'loading') {
      const entryRef = customImgEntry;
      entryRef.listeners.add(() => {
        if (this.disposed) return;
        if (this.panelTextures.get(key) !== texture) return;
        if (entryRef.status !== 'loaded') return;
        paintPanelCanvas(
          canvas,
          panel,
          basis,
          colorMode,
          entryRef.img,
          useBwFallbackFilter,
        );
        texture.needsUpdate = true;
        this.onAsyncTextureReady?.();
      });
    }

    if (this.panelTextures.size > MAX_CACHED_TEXTURES) {
      const oldestKey = this.panelTextures.keys().next().value;
      if (oldestKey !== undefined) {
        const oldest = this.panelTextures.get(oldestKey);
        oldest?.dispose();
        this.panelTextures.delete(oldestKey);
      }
    }

    return texture;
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

  getCaptionPlaceholderTexture(
    locale: 'en' | 'de',
    colorMode: PrintColorMode,
    widthMm: number,
    heightMm: number,
  ): THREE.CanvasTexture {
    const key = `${locale}|${colorMode}|${roundKey(widthMm)}|${roundKey(heightMm)}`;
    const existing = this.captionPlaceholderTextures.get(key);
    if (existing) return existing;

    const created = renderCaptionPlaceholderCanvasTexture(
      locale,
      colorMode,
      widthMm,
      heightMm,
      this.maxAnisotropy,
    );
    this.captionPlaceholderTextures.set(key, created);
    return created;
  }

  getMaxAnisotropy(): number {
    return this.maxAnisotropy;
  }

  dispose(): void {
    this.disposed = true;

    for (const tex of this.panelTextures.values()) tex.dispose();
    this.panelTextures.clear();

    for (const tex of this.captionTextures.values()) tex?.dispose();
    this.captionTextures.clear();

    for (const tex of this.captionPlaceholderTextures.values()) tex.dispose();
    this.captionPlaceholderTextures.clear();

    for (const tex of this.tabBadgeTextures.values()) tex.dispose();
    this.tabBadgeTextures.clear();

    for (const entry of this.customImages.values()) {
      entry.listeners.clear();
      entry.img.onload = null;
      entry.img.onerror = null;
    }
    this.customImages.clear();

    this.paperBump160?.dispose();
    this.paperBump160 = null;
    this.paperBump250?.dispose();
    this.paperBump250 = null;
    this.glueTabHatch?.dispose();
    this.glueTabHatch = null;
  }
}
