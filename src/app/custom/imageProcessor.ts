/**
 * 100% Client-Side Photo / Image Cutout Processor (Zero Uploads, Offline-First).
 *
 * - Decodes local PNG/JPG files onto an offscreen canvas capped at <= 320 px max dim.
 * - Supports 3 cutout shapes: 'auto-trim' (corner flood-fill chroma background removal),
 *   'oval', and 'arch'.
 * - Extracts the outer boundary contour in mm and runs smoothContourToScissorsSafe().
 * - Produces both:
 *   1) colorImageDataUrl (clipped PNG data URL)
 *   2) bwOutlineDataUrl (Sobel edge-detected crisp black outlines on pure #FFFFFF white)
 */

import { smoothContourToScissorsSafe } from '../../core/custom/index.ts';
import type {
  CustomTargetPrimitive,
  Polygon2D,
  SmoothedContourResult,
  Vec2,
} from '../../core/types.ts';

export type PhotoFrameMode = 'auto-trim' | 'oval' | 'arch';

export interface DecodedPhotoSource {
  readonly width: number;
  readonly height: number;
  readonly imageData: ImageData;
  readonly canvas: HTMLCanvasElement;
}

export interface ProcessPhotoOptions {
  readonly frameMode: PhotoFrameMode;
  readonly targetPrimitive: CustomTargetPrimitive;
  /** Background removal tolerance in [0..100] (higher removes more near-background colors). */
  readonly bgThreshold: number;
  /** Coloring-page edge contrast sensitivity in [0..100] (higher = more lines / darker edges). */
  readonly bwContrast: number;
}

export interface ProcessedPhotoCutout {
  readonly smoothed: SmoothedContourResult;
  readonly colorImageDataUrl: string;
  readonly bwOutlineDataUrl: string;
  readonly widthMm: number;
  readonly heightMm: number;
}

const MAX_DIM_PX = 320;

/**
 * Decodes a local PNG/JPG File onto a capped <= 320 px offscreen canvas.
 * Never makes any network request.
 */
export async function decodeLocalImageFile(file: File): Promise<DecodedPhotoSource> {
  const validType =
    file.type === 'image/png' ||
    file.type === 'image/jpeg' ||
    /\.(png|jpe?g)$/i.test(file.name);
  if (!validType) {
    throw new Error('Unsupported image format');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = objectUrl;
    });

    const natW = Math.max(1, img.naturalWidth || img.width);
    const natH = Math.max(1, img.naturalHeight || img.height);
    const scale = Math.min(1, MAX_DIM_PX / Math.max(natW, natH));
    const width = Math.max(24, Math.round(natW * scale));
    const height = Math.max(24, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      throw new Error('2D canvas context unavailable');
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);

    return { width, height, imageData, canvas };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Computes target physical dimensions in mm based on aspect ratio and target primitive.
 */
function computeTargetSizeMm(
  srcW: number,
  srcH: number,
  targetPrimitive: CustomTargetPrimitive,
): { widthMm: number; heightMm: number } {
  const aspect = Math.max(0.45, Math.min(2.2, srcW / Math.max(1, srcH)));
  if (targetPrimitive === 'standee') {
    const maxH = 44;
    const maxW = 40;
    let heightMm = maxH;
    let widthMm = heightMm * aspect;
    if (widthMm > maxW) {
      widthMm = maxW;
      heightMm = widthMm / aspect;
    }
    return {
      widthMm: Math.max(22, Math.round(widthMm * 10) / 10),
      heightMm: Math.max(24, Math.round(heightMm * 10) / 10),
    };
  }
  const maxH = 46;
  const maxW = 54;
  let heightMm = maxH;
  let widthMm = heightMm * aspect;
  if (widthMm > maxW) {
    widthMm = maxW;
    heightMm = widthMm / aspect;
  }
  return {
    widthMm: Math.max(24, Math.round(widthMm * 10) / 10),
    heightMm: Math.max(22, Math.round(heightMm * 10) / 10),
  };
}

/**
 * Corner flood-fill background removal for 'auto-trim'.
 * Returns a Uint8Array mask (1 = foreground, 0 = background).
 */
function buildAutoTrimMask(imageData: ImageData, threshold0to100: number): Uint8Array {
  const { width, height, data } = imageData;
  const total = width * height;
  const bgMask = new Uint8Array(total); // 1 = background

  // Sample 4 corners for background reference colors
  const cornerCoords = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ];
  const cornerColors: [number, number, number, number][] = cornerCoords.map(([cx, cy]) => {
    const idx = (cy! * width + cx!) * 4;
    return [data[idx]!, data[idx + 1]!, data[idx + 2]!, data[idx + 3]!];
  });

  // Map 0..100 slider to Euclidean RGB distance [12..135]
  const distLimit = 12 + (Math.max(0, Math.min(100, threshold0to100)) / 100) * 123;
  const distLimitSq = distLimit * distLimit;

  const isNearCornerColor = (idx4: number): boolean => {
    const a = data[idx4 + 3]!;
    if (a < 28) {
      return true;
    }
    const r = data[idx4]!;
    const g = data[idx4 + 1]!;
    const b = data[idx4 + 2]!;
    for (const [cr, cg, cb, ca] of cornerColors) {
      if (ca < 28) {
        continue;
      }
      const dr = r - cr;
      const dg = g - cg;
      const db = b - cb;
      if (dr * dr + dg * dg + db * db <= distLimitSq) {
        return true;
      }
    }
    return false;
  };

  // BFS flood-fill from image border pixels
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const trySeed = (x: number, y: number): void => {
    const pos = y * width + x;
    if (bgMask[pos] === 1) {
      return;
    }
    if (isNearCornerColor(pos * 4)) {
      bgMask[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < width; x++) {
    trySeed(x, 0);
    trySeed(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    trySeed(0, y);
    trySeed(width - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++]!;
    const x = pos % width;
    const y = (pos - x) / width;

    if (x > 0) {
      const n = pos - 1;
      if (bgMask[n] === 0 && isNearCornerColor(n * 4)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x < width - 1) {
      const n = pos + 1;
      if (bgMask[n] === 0 && isNearCornerColor(n * 4)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > 0) {
      const n = pos - width;
      if (bgMask[n] === 0 && isNearCornerColor(n * 4)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y < height - 1) {
      const n = pos + width;
      if (bgMask[n] === 0 && isNearCornerColor(n * 4)) {
        bgMask[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  // Invert to foreground mask
  const fgMask = new Uint8Array(total);
  let fgCount = 0;
  for (let i = 0; i < total; i++) {
    if (bgMask[i] === 0) {
      fgMask[i] = 1;
      fgCount++;
    }
  }

  // Fallback: if background removal erased > 94% of image, keep whole frame
  if (fgCount < total * 0.06) {
    fgMask.fill(1);
  }

  return fgMask;
}

/**
 * Builds a smooth oval contour polygon in local mm ([0..widthMm] x [0..heightMm], y=0 bottom).
 */
function buildOvalOutlineMm(widthMm: number, heightMm: number): Polygon2D {
  const cx = widthMm / 2;
  const cy = heightMm / 2;
  const rx = widthMm * 0.48;
  const ry = heightMm * 0.49;
  const steps = 28;
  const pts: Vec2[] = [];
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    pts.push({
      x: Math.max(0, Math.min(widthMm, cx + Math.cos(theta) * rx)),
      y: Math.max(0, Math.min(heightMm, cy + Math.sin(theta) * ry)),
    });
  }
  return pts;
}

/**
 * Builds a storybook arch contour polygon in local mm (flat base y=0, rounded top arch).
 */
function buildArchOutlineMm(widthMm: number, heightMm: number): Polygon2D {
  const cx = widthMm / 2;
  const rx = widthMm * 0.48;
  const archR = Math.min(rx, heightMm * 0.45);
  const archCenterY = heightMm - archR;
  const pts: Vec2[] = [
    { x: cx - rx, y: 0 },
    { x: cx + rx, y: 0 },
  ];
  const arcSteps = 16;
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    pts.push({
      x: Math.max(0, Math.min(widthMm, cx + Math.cos(theta) * rx)),
      y: Math.max(0, Math.min(heightMm, archCenterY + Math.sin(theta) * archR)),
    });
  }
  return pts;
}

/**
 * Extracts a clean outer silhouette polygon in local mm from a binary foreground mask
 * by scanning horizontal row spans (leftmost & rightmost foreground pixels per row slice).
 */
function extractContourFromMaskMm(
  fgMask: Uint8Array,
  width: number,
  height: number,
  widthMm: number,
  heightMm: number,
): Polygon2D {
  const slices = 20;
  const leftEdge: Vec2[] = [];
  const rightEdge: Vec2[] = [];

  for (let s = 0; s <= slices; s++) {
    const yPx = Math.min(height - 1, Math.max(0, Math.round((s / slices) * (height - 1))));
    let minX = width;
    let maxX = -1;
    const rowStart = yPx * width;
    for (let x = 0; x < width; x++) {
      if (fgMask[rowStart + x] === 1) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
    if (maxX >= minX) {
      // Canvas y=0 is top; Foldorio local mm y=0 is bottom
      const yMm = ((height - 1 - yPx) / Math.max(1, height - 1)) * heightMm;
      const xLeftMm = (minX / Math.max(1, width - 1)) * widthMm;
      const xRightMm = (maxX / Math.max(1, width - 1)) * widthMm;
      leftEdge.push({ x: xLeftMm, y: yMm });
      rightEdge.push({ x: xRightMm, y: yMm });
    }
  }

  if (leftEdge.length < 3) {
    return buildArchOutlineMm(widthMm, heightMm);
  }

  // Order CCW: bottom-left -> bottom-right -> up right edge -> down left edge
  const poly: Vec2[] = [];
  for (let i = rightEdge.length - 1; i >= 0; i--) {
    poly.push(rightEdge[i]!);
  }
  for (let i = 0; i < leftEdge.length; i++) {
    poly.push(leftEdge[i]!);
  }
  return poly;
}

/**
 * Generates a Sobel B&W Coloring-Page canvas (crisp #25292e ink lines on pure #FFFFFF white).
 */
function renderSobelBwCanvas(
  source: DecodedPhotoSource,
  clipPolyMm: Polygon2D,
  widthMm: number,
  heightMm: number,
  bwContrast: number,
): HTMLCanvasElement {
  const { width, height, imageData } = source;
  const { data } = imageData;
  const gray = new Float32Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    const a = data[idx + 3]! / 255;
    // Composite against white so transparent edges stay clean
    const r = data[idx]! * a + 255 * (1 - a);
    const g = data[idx + 1]! * a + 255 * (1 - a);
    const b = data[idx + 2]! * a + 255 * (1 - a);
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    return outCanvas;
  }

  const outData = ctx.createImageData(width, height);
  const out = outData.data;

  // Higher bwContrast => lower edge threshold (more interior lines)
  const clampedContrast = Math.max(0, Math.min(100, bwContrast));
  const edgeThreshold = 145 - clampedContrast * 1.05; // [40..145]

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pos = y * width + x;
      const idx = pos * 4;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        out[idx] = 255;
        out[idx + 1] = 255;
        out[idx + 2] = 255;
        out[idx + 3] = 255;
        continue;
      }

      const tl = gray[pos - width - 1]!;
      const tc = gray[pos - width]!;
      const tr = gray[pos - width + 1]!;
      const ml = gray[pos - 1]!;
      const mr = gray[pos + 1]!;
      const bl = gray[pos + width - 1]!;
      const bc = gray[pos + width]!;
      const br = gray[pos + width + 1]!;

      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.hypot(gx, gy);

      if (mag >= edgeThreshold) {
        // Ink dark #25292e
        out[idx] = 37;
        out[idx + 1] = 41;
        out[idx + 2] = 46;
        out[idx + 3] = 255;
      } else {
        out[idx] = 255;
        out[idx + 1] = 255;
        out[idx + 2] = 255;
        out[idx + 3] = 255;
      }
    }
  }

  // Apply clipped polygon mask onto pure white background
  const temp = document.createElement('canvas');
  temp.width = width;
  temp.height = height;
  const tempCtx = temp.getContext('2d');
  if (tempCtx) {
    tempCtx.putImageData(outData, 0, 0);
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  tracePolyOnCanvas(ctx, clipPolyMm, widthMm, heightMm, width, height);
  ctx.clip();
  ctx.drawImage(temp, 0, 0);
  ctx.restore();

  // Draw crisp outer cutout outline
  ctx.save();
  tracePolyOnCanvas(ctx, clipPolyMm, widthMm, heightMm, width, height);
  ctx.strokeStyle = '#25292e';
  ctx.lineWidth = Math.max(2, Math.round(Math.min(width, height) * 0.014));
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();

  return outCanvas;
}

/**
 * Renders the clipped color PNG canvas (transparent outside silhouette, clean white paper backing inside).
 */
function renderClippedColorCanvas(
  source: DecodedPhotoSource,
  clipPolyMm: Polygon2D,
  widthMm: number,
  heightMm: number,
): HTMLCanvasElement {
  const { width, height } = source;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) {
    return outCanvas;
  }

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  tracePolyOnCanvas(ctx, clipPolyMm, widthMm, heightMm, width, height);
  ctx.clip();
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source.canvas, 0, 0);
  ctx.restore();

  return outCanvas;
}

export function tracePolyOnCanvas(
  ctx: CanvasRenderingContext2D,
  polyMm: Polygon2D,
  widthMm: number,
  heightMm: number,
  canvasW: number,
  canvasH: number,
): void {
  if (polyMm.length < 3) {
    return;
  }
  ctx.beginPath();
  polyMm.forEach((pt, idx) => {
    const x = (pt.x / Math.max(1, widthMm)) * canvasW;
    const y = canvasH - (pt.y / Math.max(1, heightMm)) * canvasH;
    if (idx === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.closePath();
}

/**
 * Runs the complete local cutout pipeline for a decoded photo.
 */
export function processDecodedPhoto(
  source: DecodedPhotoSource,
  options: ProcessPhotoOptions,
): ProcessedPhotoCutout {
  const { widthMm, heightMm } = computeTargetSizeMm(
    source.width,
    source.height,
    options.targetPrimitive,
  );

  let rawOutline: Polygon2D;
  if (options.frameMode === 'oval') {
    rawOutline = buildOvalOutlineMm(widthMm, heightMm);
  } else if (options.frameMode === 'arch') {
    rawOutline = buildArchOutlineMm(widthMm, heightMm);
  } else {
    const fgMask = buildAutoTrimMask(source.imageData, options.bgThreshold);
    rawOutline = extractContourFromMaskMm(
      fgMask,
      source.width,
      source.height,
      widthMm,
      heightMm,
    );
  }

  const smoothed = smoothContourToScissorsSafe(rawOutline, {
    targetPrimitive: options.targetPrimitive,
    widthMm,
    heightMm,
  });

  const colorCanvas = renderClippedColorCanvas(
    source,
    smoothed.outlineMm,
    smoothed.widthMm,
    smoothed.heightMm,
  );
  const bwCanvas = renderSobelBwCanvas(
    source,
    smoothed.outlineMm,
    smoothed.widthMm,
    smoothed.heightMm,
    options.bwContrast,
  );

  // Use PNG for clipped color (preserves transparent corners cleanly) and compact PNG for B&W
  const colorImageDataUrl = colorCanvas.toDataURL('image/png');
  const bwOutlineDataUrl = bwCanvas.toDataURL('image/png');

  return {
    smoothed,
    colorImageDataUrl,
    bwOutlineDataUrl,
    widthMm: smoothed.widthMm,
    heightMm: smoothed.heightMm,
  };
}
