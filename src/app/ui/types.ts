/**
 * Shared UI State, Callbacks & Inline SVG Craft Thumbnail Helpers.
 * Zero external assets or fonts; 100% offline-first.
 */

import {
  applyColorShade,
  BROAD_FILL_AREA_MM2,
  computeAABB2D,
  computeHarmonizedStrokeColor,
  degToRad,
  normalizeArtOpacity,
  polygonArea2D,
  PRINT_SAFE_MIN_L_ACCENT,
  PRINT_SAFE_MIN_L_FILL,
  smoothPolygonChaikin,
  smoothPolylineChaikin,
} from '../../core/geometry/index.ts';
import { DEFAULT_STANDEE_BACKGROUND_COLOR } from '../../core/types.ts';
import type {
  ArtPrimitive,
  BookBudgetSummary,
  CatalogRecipe,
  ColorRole,
  CompiledScene,
  FlatNetResult,
  FoldorioBookDocument,
  FoldorioDocument,
  LocaleId,
  Polygon2D,
  PrintBudget,
  PrintColorMode,
  ResizeBoundsResult,
  Vec2,
  VerificationReport,
} from '../../core/types.ts';
import type { SavedLibraryEntry } from '../persistence.ts';
import type { PwaStatusSnapshot } from '../pwa.ts';
import type { CameraPresetId, StageDebugOverlays, StageMoodId } from '../scene/index.ts';

export type StudioTab = 'build' | 'print';
export type PaletteTab = 'worlds' | 'buildings' | 'characters' | 'decor';

export interface SelectionState {
  readonly kind: 'object' | 'standee' | 'decal' | 'caption';
  readonly id: string;
}

export interface StudioAppState {
  readonly activeTab: StudioTab;
  readonly paletteTab: PaletteTab;
  readonly paletteCollapsed: boolean;
  readonly craftProOpen: boolean;
  readonly locale: LocaleId;
  readonly muted: boolean;
  readonly angleDeg: number;
  readonly foldTestRunning: boolean;
  readonly foldNudgeVisible: boolean;
  readonly cameraPreset: CameraPresetId;
  readonly document: FoldorioDocument;
  readonly compiled: CompiledScene;
  readonly report: VerificationReport;
  readonly flatNet: FlatNetResult;
  readonly budget: PrintBudget;
  readonly selection: SelectionState | null;
  readonly resizeBounds: ResizeBoundsResult | null;
  readonly pendingRecipeId: string | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly debugOverlays: StageDebugOverlays;
  readonly book: FoldorioBookDocument | null;
  readonly activeSpreadIndex: number;
  readonly bookBudget: BookBudgetSummary | null;
  readonly snowfallEnabled: boolean;
  readonly stageMood: StageMoodId;
  readonly savedLibrary: readonly SavedLibraryEntry[];
  readonly printPreviewDataUrl: string | null;
  readonly fullscreenSupported: boolean;
  readonly isFullscreen: boolean;
  readonly pwaStatus: PwaStatusSnapshot;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  attrs?: Record<string, string>,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, v);
    }
  }
  return node;
}

export function setTestId(node: HTMLElement, testId: string): void {
  node.setAttribute('data-testid', testId);
}

let thumbClipSeq = 0;

function buildRiserSilhouettePoly(
  w: number,
  h: number,
  options: {
    readonly ridgeWidthMm?: number;
    readonly riserLeftProfile?: readonly Vec2[];
    readonly riserRightProfile?: readonly Vec2[];
    readonly offsetX?: number;
    readonly offsetY?: number;
  },
): Vec2[] {
  const rw = options.ridgeWidthMm ?? w;
  const inset = (w - rw) * 0.5;
  const ox = options.offsetX ?? 0;
  const oy = options.offsetY ?? 0;
  const raw: Vec2[] = [
    { x: 0, y: 0 },
    { x: w, y: 0 },
    ...(options.riserRightProfile ?? []),
    { x: w - inset, y: h },
    { x: inset, y: h },
    ...[...(options.riserLeftProfile ?? [])].reverse(),
  ];
  return ox === 0 && oy === 0 ? raw : raw.map((pt) => ({ x: pt.x + ox, y: pt.y + oy }));
}

function formatSvgPoints(
  pts: readonly Vec2[],
  toSvgX: (x: number) => number,
  toSvgY: (y: number) => number,
): string {
  return pts.map((pt) => `${toSvgX(pt.x).toFixed(2)},${toSvgY(pt.y).toFixed(2)}`).join(' ');
}

function collectArtBoundsPoints(art: readonly ArtPrimitive[], offsetX = 0, offsetY = 0): Vec2[] {
  const out: Vec2[] = [];
  for (const prim of art) {
    if (prim.kind === 'rect') {
      out.push(
        { x: prim.x + offsetX, y: prim.y + offsetY },
        { x: prim.x + prim.w + offsetX, y: prim.y + prim.h + offsetY },
      );
    } else if (prim.kind === 'circle') {
      out.push(
        { x: prim.cx - prim.r + offsetX, y: prim.cy - prim.r + offsetY },
        { x: prim.cx + prim.r + offsetX, y: prim.cy + prim.r + offsetY },
      );
    } else if (prim.kind === 'arch') {
      const halfW = prim.w * 0.5;
      out.push(
        { x: prim.cx - halfW + offsetX, y: prim.y + offsetY },
        { x: prim.cx + halfW + offsetX, y: prim.y + prim.h + offsetY },
      );
    } else if (prim.kind === 'poly' || prim.kind === 'polyline') {
      for (const pt of prim.points) {
        out.push({ x: pt.x + offsetX, y: pt.y + offsetY });
      }
    }
  }
  return out;
}

function escapeSvgAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function renderArtPrimitivesSvg(
  art: readonly ArtPrimitive[],
  palette: Readonly<Record<ColorRole, string>>,
  toSvgX: (x: number) => number,
  toSvgY: (y: number) => number,
  majorStrokeW: number,
  detailStrokeW: number,
  offsetX = 0,
  offsetY = 0,
  colorMode: PrintColorMode = 'color',
): string {
  const out: string[] = [];
  const isBw = colorMode === 'coloring-page';

  for (const prim of art) {
    const roleColor = prim.fixedHex ?? palette[prim.role] ?? palette.accent ?? '#888888';
    const opacity = normalizeArtOpacity(prim.opacity);

    if (prim.kind === 'polyline') {
      if (prim.points.length < 2) {
        continue;
      }
      const smoothed = prim.smooth ? smoothPolylineChaikin(prim.points) : prim.points;
      const pts = smoothed
        .map((pt) => `${toSvgX(pt.x + offsetX).toFixed(2)},${toSvgY(pt.y + offsetY).toFixed(2)}`)
        .join(' ');
      const strokeHex = isBw ? '#222222' : applyColorShade(roleColor, prim.shade, 0);
      const sw = prim.stroke === 'major' ? majorStrokeW : detailStrokeW;
      const opAttr = !isBw && opacity !== undefined ? ` stroke-opacity="${opacity}"` : '';
      out.push(
        `<polyline points="${pts}" fill="none" stroke="${escapeSvgAttr(strokeHex)}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"${opAttr}/>`,
      );
      continue;
    }

    if (
      isBw &&
      prim.stroke === 'none' &&
      opacity !== undefined &&
      opacity < 0.999 &&
      prim.bwFill !== 'light-hatch'
    ) {
      continue;
    }

    let areaMm2 = 0;
    let smoothedPoly: readonly Vec2[] | null = null;
    if (prim.kind === 'poly') {
      if (prim.points.length < 3) {
        continue;
      }
      smoothedPoly = prim.smooth ? smoothPolygonChaikin(prim.points) : prim.points;
      areaMm2 = polygonArea2D(smoothedPoly);
    } else if (prim.kind === 'rect') {
      areaMm2 = Math.max(0, prim.w * prim.h);
    } else if (prim.kind === 'circle') {
      areaMm2 = Math.PI * prim.r * prim.r;
    } else if (prim.kind === 'arch') {
      areaMm2 = Math.max(0, prim.w * prim.h);
    }

    const isBroadFill =
      areaMm2 >= BROAD_FILL_AREA_MM2 && (opacity === undefined || opacity >= 0.85);
    const minL = isBroadFill ? PRINT_SAFE_MIN_L_FILL : PRINT_SAFE_MIN_L_ACCENT;
    const fillHex = isBw ? '#FFFFFF' : applyColorShade(roleColor, prim.shade, minL);
    const strokeTier = prim.stroke ?? 'detail';

    let strokeAttr: string;
    if (strokeTier === 'none') {
      strokeAttr = 'stroke="none"';
    } else {
      const strokeHex = isBw ? '#222222' : computeHarmonizedStrokeColor(fillHex, strokeTier);
      const sw = strokeTier === 'major' ? majorStrokeW : detailStrokeW;
      const strokeOp = !isBw && opacity !== undefined ? ` stroke-opacity="${opacity}"` : '';
      strokeAttr = `stroke="${escapeSvgAttr(strokeHex)}" stroke-width="${sw.toFixed(2)}" stroke-linejoin="round"${strokeOp}`;
    }
    const fillOpAttr = !isBw && opacity !== undefined ? ` fill-opacity="${opacity}"` : '';
    const safeFillHex = escapeSvgAttr(fillHex);

    if (prim.kind === 'rect') {
      const xSvg = toSvgX(prim.x + offsetX);
      const ySvg = toSvgY(prim.y + prim.h + offsetY);
      const rxAttr = prim.rx !== undefined && prim.rx > 0.05 ? ` rx="${prim.rx.toFixed(2)}"` : '';
      out.push(
        `<rect x="${xSvg.toFixed(2)}" y="${ySvg.toFixed(2)}" width="${prim.w.toFixed(2)}" height="${prim.h.toFixed(2)}"${rxAttr} fill="${safeFillHex}"${fillOpAttr} ${strokeAttr}/>`,
      );
    } else if (prim.kind === 'circle') {
      const cxSvg = toSvgX(prim.cx + offsetX);
      const cySvg = toSvgY(prim.cy + offsetY);
      out.push(
        `<circle cx="${cxSvg.toFixed(2)}" cy="${cySvg.toFixed(2)}" r="${Math.max(0.1, prim.r).toFixed(2)}" fill="${safeFillHex}"${fillOpAttr} ${strokeAttr}/>`,
      );
    } else if (prim.kind === 'poly' && smoothedPoly) {
      const pts = smoothedPoly
        .map((pt) => `${toSvgX(pt.x + offsetX).toFixed(2)},${toSvgY(pt.y + offsetY).toFixed(2)}`)
        .join(' ');
      out.push(
        `<polygon points="${pts}" fill="${safeFillHex}"${fillOpAttr} ${strokeAttr}/>`,
      );
    } else if (prim.kind === 'arch') {
      const halfW = Math.max(0.1, prim.w * 0.5);
      const safeH = Math.max(0.1, prim.h);
      const ry = Math.min(halfW, safeH);
      const springY = prim.y + safeH - ry;
      const xLeft = toSvgX(prim.cx - halfW + offsetX);
      const xRight = toSvgX(prim.cx + halfW + offsetX);
      const yBottom = toSvgY(prim.y + offsetY);
      const ySpring = toSvgY(springY + offsetY);
      const d = `M ${xLeft.toFixed(2)} ${yBottom.toFixed(2)} L ${xLeft.toFixed(2)} ${ySpring.toFixed(2)} A ${halfW.toFixed(2)} ${ry.toFixed(2)} 0 0 1 ${xRight.toFixed(2)} ${ySpring.toFixed(2)} L ${xRight.toFixed(2)} ${yBottom.toFixed(2)} Z`;
      out.push(`<path d="${d}" fill="${safeFillHex}"${fillOpAttr} ${strokeAttr}/>`);
    }
  }

  return out.join('');
}

export interface RecipeThumbnailOptions {
  readonly backgroundColor?: string;
  readonly colorMode?: PrintColorMode;
}

/**
 * Generates a full-fidelity inline SVG story thumbnail directly from a CatalogRecipe's
 * silhouette geometry, crests, shaded palette, opacity, and Chaikin curves — zero external images.
 */
export function renderRecipeThumbnailSvg(
  recipe: CatalogRecipe,
  options?: RecipeThumbnailOptions,
): string {
  const p = recipe.defaultPalette;
  const colorMode: PrintColorMode = options?.colorMode ?? 'color';
  const isBw = colorMode === 'coloring-page';
  try {
    const spec = recipe.buildProfile(recipe.nominalSizeMm, p, {
      stageWidthMm: 180,
      stageHalfDepthMm: 63,
    });
    const w = Math.max(16, recipe.nominalSizeMm.widthMm);
    const h = Math.max(16, recipe.nominalSizeMm.heightMm);

    interface ThumbnailLayer {
      readonly clipPoly: Polygon2D | null;
      readonly backdropFill: string;
      readonly art: readonly ArtPrimitive[];
      readonly offsetX: number;
      readonly offsetY: number;
      readonly tierRole?: 'lower' | 'upper';
    }

    const layers: ThumbnailLayer[] = [];
    const boundsPts: Vec2[] = [];

    if (spec.primitive === 'tiered-stage') {
      const ratio = Math.max(0.25, Math.min(0.75, spec.lower.heightRatio));
      const h1 = Math.max(15, Math.min(Math.max(15, h - 14), h * ratio));
      const h2 = Math.max(14, h - h1);
      const lowerPoly = buildRiserSilhouettePoly(w, h1, {
        ridgeWidthMm: spec.lower.ridgeWidthMm,
        riserLeftProfile: spec.lower.riserLeftProfile,
        riserRightProfile: spec.lower.riserRightProfile,
      });
      const uW = Math.max(12, Math.min(w, spec.upper.widthMm));
      const maxOffsetX = Math.max(0, (w - uW) * 0.5);
      const rawOffsetX = spec.upper.offsetXMm ?? 0;
      const clampedOffsetX = Math.max(-maxOffsetX, Math.min(maxOffsetX, rawOffsetX));
      const uOffsetX = (w - uW) * 0.5 + clampedOffsetX;
      const upperPoly = buildRiserSilhouettePoly(uW, h2, {
        ridgeWidthMm: spec.upper.ridgeWidthMm,
        riserLeftProfile: spec.upper.riserLeftProfile,
        riserRightProfile: spec.upper.riserRightProfile,
        offsetX: uOffsetX,
        offsetY: h1,
      });
      layers.push({
        clipPoly: lowerPoly,
        backdropFill: p.primary,
        art: spec.lower.artByPanel['stage-riser'] ?? [],
        offsetX: 0,
        offsetY: 0,
        tierRole: 'lower',
      });
      layers.push({
        clipPoly: upperPoly,
        backdropFill: p.primary,
        art: spec.upper.artByPanel['stage-riser'] ?? [],
        offsetX: uOffsetX,
        offsetY: h1,
        tierRole: 'upper',
      });
      boundsPts.push(...lowerPoly, ...upperPoly);
    } else if (spec.primitive === 'parallel-stage') {
      const riserPoly = buildRiserSilhouettePoly(w, h, {
        ridgeWidthMm: spec.ridgeWidthMm,
        riserLeftProfile: spec.riserLeftProfile,
        riserRightProfile: spec.riserRightProfile,
      });
      layers.push({
        clipPoly: riserPoly,
        backdropFill: p.primary,
        art: spec.artByPanel['stage-riser'] ?? [],
        offsetX: 0,
        offsetY: 0,
      });
      boundsPts.push(...riserPoly);
      if (spec.riserTopper && spec.riserTopper.outlineMm.length >= 3) {
        const topper = spec.riserTopper;
        const effRidgeW = spec.ridgeWidthMm ?? w;
        const tW = Math.max(8, Math.min(effRidgeW, topper.widthMm));
        const maxTopOffsetX = Math.max(0, (effRidgeW - tW) * 0.5);
        const clampedOffset = Math.max(
          -maxTopOffsetX,
          Math.min(maxTopOffsetX, topper.offsetXMm ?? 0),
        );
        const tOffsetX = (w - tW) * 0.5 + clampedOffset;
        const topperPoly = topper.outlineMm.map((pt) => ({
          x: pt.x + tOffsetX,
          y: pt.y + h,
        }));
        layers.push({
          clipPoly: topperPoly,
          backdropFill: p[topper.colorRole ?? 'roof'],
          art: topper.art ?? [],
          offsetX: tOffsetX,
          offsetY: h,
        });
        boundsPts.push(...topperPoly);
      }
    } else if (spec.primitive === 'v-fold') {
      const betaRad = degToRad(spec.preferredWingAngleDeg ?? 55);
      const wingLen = Math.max(20, w * 0.5);
      const ridgeLen = h;
      const ridgePt: Vec2 = {
        x: ridgeLen * Math.cos(betaRad),
        y: ridgeLen * Math.sin(betaRad),
      };
      const wingPoly: Vec2[] = [
        { x: 0, y: 0 },
        { x: wingLen, y: 0 },
        ...(spec.frontProfile ?? []),
        ridgePt,
      ];
      layers.push({
        clipPoly: wingPoly,
        backdropFill: p.primary,
        art: spec.artByPanel['v-front-wing'] ?? [],
        offsetX: 0,
        offsetY: 0,
      });
      boundsPts.push(...wingPoly);
    } else if (spec.primitive === 'cross-bridge') {
      const topPts =
        spec.topProfile && spec.topProfile.length > 0
          ? [...spec.topProfile].reverse()
          : [
              { x: w, y: h },
              { x: 0, y: h },
            ];
      const bridgePoly: Vec2[] = [{ x: 0, y: 0 }, { x: w, y: 0 }, ...topPts];
      layers.push({
        clipPoly: bridgePoly,
        backdropFill: p.primary,
        art: spec.artByPanel['cross-bridge'] ?? [],
        offsetX: 0,
        offsetY: 0,
      });
      boundsPts.push(...bridgePoly);
    } else if (spec.primitive === 'standee') {
      const standeePoly: Polygon2D =
        spec.silhouetteOutline.length >= 3
          ? spec.silhouetteOutline
          : [
              { x: 0, y: 0 },
              { x: w, y: 0 },
              { x: w, y: h },
              { x: 0, y: h },
            ];
      const standeeBackdrop = isBw
        ? '#FFFFFF'
        : options?.backgroundColor || DEFAULT_STANDEE_BACKGROUND_COLOR;
      layers.push({
        clipPoly: standeePoly,
        backdropFill: standeeBackdrop,
        art: spec.frontArt,
        offsetX: 0,
        offsetY: 0,
      });
      boundsPts.push(...standeePoly);
    } else if (spec.primitive === 'decal') {
      layers.push({
        clipPoly: null,
        backdropFill: 'none',
        art: spec.art,
        offsetX: 0,
        offsetY: 0,
      });
      boundsPts.push(...collectArtBoundsPoints(spec.art));
      if (boundsPts.length === 0) {
        boundsPts.push({ x: 0, y: 0 }, { x: w, y: h });
      }
    }

    if (boundsPts.length === 0) {
      boundsPts.push({ x: 0, y: 0 }, { x: w, y: h });
    }

    const bb = computeAABB2D(boundsPts);
    const spanX = Math.max(8, bb.maxX - bb.minX);
    const spanY = Math.max(8, bb.maxY - bb.minY);
    const pad = Math.max(spanX, spanY) * 0.12;
    const vbX = bb.minX - pad;
    const vbY = -pad;
    const vbW = spanX + pad * 2;
    const vbH = spanY + pad * 2;
    const vbMax = Math.max(vbW, vbH);

    const toSvgX = (x: number): number => x;
    const toSvgY = (y: number): number => bb.maxY - y;

    const outlineStrokeW = vbMax * 0.02;
    const majorStrokeW = vbMax * 0.0145;
    const detailStrokeW = vbMax * 0.0085;
    const outlineColor = '#3b332c';

    const defs: string[] = [];
    const bodyParts: string[] = [];
    const safeIdBase = recipe.id.replace(/[^a-zA-Z0-9_-]/g, '_');

    for (let i = 0; i < layers.length; i += 1) {
      const layer = layers[i]!;
      const artSvg = renderArtPrimitivesSvg(
        layer.art,
        p,
        toSvgX,
        toSvgY,
        majorStrokeW,
        detailStrokeW,
        layer.offsetX,
        layer.offsetY,
        colorMode,
      );
      const resolvedBackdrop =
        layer.backdropFill === 'none'
          ? 'none'
          : isBw
            ? '#FFFFFF'
            : escapeSvgAttr(layer.backdropFill);

      if (layer.clipPoly && layer.clipPoly.length >= 3) {
        const clipId = `ftc-${safeIdBase}-${++thumbClipSeq}`;
        const polyPts = formatSvgPoints(layer.clipPoly, toSvgX, toSvgY);
        defs.push(`<clipPath id="${clipId}"><polygon points="${polyPts}"/></clipPath>`);
        const layerParts: string[] = [
          `<polygon points="${polyPts}" fill="${resolvedBackdrop}" stroke="none"/>`,
        ];
        if (artSvg) {
          layerParts.push(`<g clip-path="url(#${clipId})">${artSvg}</g>`);
        }
        layerParts.push(
          `<polygon points="${polyPts}" fill="none" stroke="${outlineColor}" stroke-width="${outlineStrokeW.toFixed(2)}" stroke-linejoin="round"/>`,
        );
        if (layer.tierRole) {
          bodyParts.push(`<g data-tier="${layer.tierRole}">${layerParts.join('')}</g>`);
        } else {
          bodyParts.push(...layerParts);
        }
      } else {
        if (resolvedBackdrop !== 'none') {
          bodyParts.push(
            `<rect x="${toSvgX(0).toFixed(2)}" y="${toSvgY(h).toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" rx="${(Math.min(w, h) * 0.06).toFixed(2)}" fill="${resolvedBackdrop}" stroke="${outlineColor}" stroke-width="${outlineStrokeW.toFixed(2)}"/>`,
          );
        }
        if (artSvg) {
          bodyParts.push(artSvg);
        }
      }
    }

    const defsTag = defs.length > 0 ? `<defs>${defs.join('')}</defs>` : '';
    return `<svg viewBox="${vbX.toFixed(2)} ${vbY.toFixed(2)} ${vbW.toFixed(2)} ${vbH.toFixed(2)}" class="f-recipe-thumb" aria-hidden="true">${defsTag}${bodyParts.join('')}</svg>`;
  } catch {
    // Fallback paper craft icon using recipe palette
    return `<svg viewBox="0 0 64 64" class="f-recipe-thumb" aria-hidden="true">
      <rect x="10" y="14" width="44" height="38" rx="6" fill="${escapeSvgAttr(p.primary)}" stroke="#3b332c" stroke-width="2.2"/>
      <polygon points="8,24 32,8 56,24" fill="${escapeSvgAttr(p.roof)}" stroke="#3b332c" stroke-width="2.2" stroke-linejoin="round"/>
      <rect x="25" y="34" width="14" height="18" rx="3" fill="${escapeSvgAttr(p.secondary)}" stroke="#3b332c" stroke-width="1.8"/>
    </svg>`;
  }
}

export const ICONS = {
  undo: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>`,
  redo: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>`,
  soundOn: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  soundOff: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`,
  wrench: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>`,
  save: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
  open: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  play: `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  flip: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h3"/><path d="M16 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M12 20v2"/><path d="M12 14v2"/><path d="M12 8v2"/><path d="M12 2v2"/></svg>`,
  copy: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
  sparkle: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>`,
  book: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v17H4.5A2.5 2.5 0 0 0 2 22V5.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v17h7.5a2.5 2.5 0 0 1 2.5 2V5.5z"/></svg>`,
  share: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><path d="M14 14h3v3h-3z"/><path d="M19 14h2v2"/><path d="M14 19h2v2"/><path d="M19 19h2v2"/></svg>`,
  plus: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>`,
  arrowRight: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
  snowflake: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="2" x2="12" y2="22"/><line x1="4.93" y1="6.5" x2="19.07" y2="17.5"/><line x1="19.07" y1="6.5" x2="4.93" y2="17.5"/><polyline points="9.5 4.5 12 7 14.5 4.5"/><polyline points="9.5 19.5 12 17 14.5 19.5"/><polyline points="5.2 9.8 8.3 9.2 7.5 6.2"/><polyline points="18.8 14.2 15.7 14.8 16.5 17.8"/><polyline points="16.5 6.2 15.7 9.2 18.8 9.8"/><polyline points="7.5 17.8 8.3 14.8 5.2 14.2"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="5.3" y1="5.3" x2="7.1" y2="7.1"/><line x1="16.9" y1="16.9" x2="18.7" y2="18.7"/><line x1="18.7" y1="5.3" x2="16.9" y2="7.1"/><line x1="7.1" y1="16.9" x2="5.3" y2="18.7"/></svg>`,
  sunset: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v3"/><path d="m5.6 6.6 2.1 2.1"/><path d="m18.4 6.6-2.1 2.1"/><path d="M7 15a5 5 0 0 1 10 0"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="6" y1="19" x2="18" y2="19"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.2 8.2 0 1 1 9.8 3.5a6.6 6.6 0 0 0 10.7 10.7Z"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`,
  chevronDown: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>`,
  star: `<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2.6l2.85 5.77 6.37.93-4.61 4.49 1.09 6.34L12 17.13l-5.7 3 1.09-6.34-4.61-4.49 6.37-.93L12 2.6z"/></svg>`,
  grid: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  fullscreenEnter: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  fullscreenExit: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
  installApp: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><polyline points="7 11 12 16 17 11"/><path d="M5 20h14"/></svg>`,
  info: `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><line x1="12" y1="11" x2="12" y2="16.5"/><circle cx="12" cy="7.5" r="0.8" fill="currentColor" stroke="none"/></svg>`,
  more: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>`,
} as const;
