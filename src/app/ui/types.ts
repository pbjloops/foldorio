/**
 * Shared UI State, Callbacks & Inline SVG Craft Thumbnail Helpers.
 * Zero external assets or fonts; 100% offline-first.
 */

import type {
  ArtPrimitive,
  AssemblyGuidePlan,
  BookBudgetSummary,
  CatalogRecipe,
  CompiledScene,
  FlatNetResult,
  FoldorioBookDocument,
  FoldorioDocument,
  LocaleId,
  PrintBudget,
  VerificationReport,
} from '../../core/types.ts';
import type { SavedLibraryEntry } from '../persistence.ts';
import type { CameraPresetId, StageDebugOverlays, StageMoodId } from '../scene/index.ts';

export type StudioTab = 'build' | 'print';
export type PaletteTab = 'worlds' | 'buildings' | 'characters' | 'decor';

export interface SelectionState {
  readonly kind: 'object' | 'standee' | 'decal';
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
  readonly pendingRecipeId: string | null;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly debugOverlays: StageDebugOverlays;
  readonly book: FoldorioBookDocument | null;
  readonly activeSpreadIndex: number;
  readonly bookBudget: BookBudgetSummary | null;
  readonly snowfallEnabled: boolean;
  readonly stageMood: StageMoodId;
  readonly buildGuideActive: boolean;
  readonly buildGuideStepIndex: number;
  readonly buildGuidePlan: AssemblyGuidePlan;
  readonly guideFoldAnimating: boolean;
  readonly savedLibrary: readonly SavedLibraryEntry[];
  readonly printPreviewDataUrl: string | null;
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

/**
 * Generates a crisp inline SVG story thumbnail directly from a CatalogRecipe's
 * geometry & color palette — zero external images, instant render.
 */
export function renderRecipeThumbnailSvg(recipe: CatalogRecipe): string {
  const p = recipe.defaultPalette;
  try {
    const spec = recipe.buildProfile(recipe.nominalSizeMm, p, {
      stageWidthMm: 180,
      stageHalfDepthMm: 63,
    });
    const w = Math.max(16, recipe.nominalSizeMm.widthMm);
    const h = Math.max(16, recipe.nominalSizeMm.heightMm);

    let art: readonly ArtPrimitive[] = [];
    let bgFill = p.primary;
    let clipPoly: string | null = null;

    if (spec.primitive === 'parallel-stage') {
      art = spec.artByPanel['stage-riser'] ?? [];
      bgFill = p.primary;
    } else if (spec.primitive === 'v-fold') {
      art = spec.artByPanel['v-front-wing'] ?? [];
      bgFill = p.primary;
    } else if (spec.primitive === 'cross-bridge') {
      art = spec.artByPanel['cross-bridge'] ?? [];
      bgFill = p.primary;
    } else if (spec.primitive === 'standee') {
      art = spec.frontArt;
      bgFill = p.primary;
      if (spec.silhouetteOutline.length >= 3) {
        clipPoly = spec.silhouetteOutline
          .map((pt) => `${pt.x.toFixed(1)},${(h - pt.y).toFixed(1)}`)
          .join(' ');
      }
    } else if (spec.primitive === 'decal') {
      art = spec.art;
      bgFill = 'none';
    }

    const pad = Math.max(w, h) * 0.14;
    const vbX = -pad;
    const vbY = -pad;
    const vbW = w + pad * 2;
    const vbH = h + pad * 2;

    const pieces: string[] = [];
    if (clipPoly) {
      pieces.push(
        `<polygon points="${clipPoly}" fill="${bgFill}" stroke="#25292e" stroke-width="${(vbW * 0.025).toFixed(2)}" stroke-linejoin="round"/>`,
      );
    } else if (bgFill !== 'none') {
      pieces.push(
        `<rect x="0" y="0" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${(Math.min(w, h) * 0.08).toFixed(1)}" fill="${bgFill}" stroke="#25292e" stroke-width="${(vbW * 0.025).toFixed(2)}"/>`,
      );
    }

    const strokeW = (vbW * 0.018).toFixed(2);
    for (const prim of art.slice(0, 18)) {
      const fill = p[prim.role] ?? p.accent;
      if (prim.kind === 'rect') {
        const yFlip = h - prim.y - prim.h;
        pieces.push(
          `<rect x="${prim.x.toFixed(1)}" y="${yFlip.toFixed(1)}" width="${prim.w.toFixed(1)}" height="${prim.h.toFixed(1)}" rx="${(prim.rx ?? 0).toFixed(1)}" fill="${fill}" stroke="#25292e" stroke-width="${strokeW}"/>`,
        );
      } else if (prim.kind === 'circle') {
        const cyFlip = h - prim.cy;
        pieces.push(
          `<circle cx="${prim.cx.toFixed(1)}" cy="${cyFlip.toFixed(1)}" r="${prim.r.toFixed(1)}" fill="${fill}" stroke="#25292e" stroke-width="${strokeW}"/>`,
        );
      } else if (prim.kind === 'poly' && prim.points.length >= 3) {
        const pts = prim.points
          .map((pt) => `${pt.x.toFixed(1)},${(h - pt.y).toFixed(1)}`)
          .join(' ');
        pieces.push(
          `<polygon points="${pts}" fill="${fill}" stroke="#25292e" stroke-width="${strokeW}" stroke-linejoin="round"/>`,
        );
      } else if (prim.kind === 'arch') {
        const rx = prim.w / 2;
        const x0 = prim.cx - rx;
        const yBottom = h - prim.y;
        const yTop = h - (prim.y + prim.h);
        const arcR = Math.min(rx, prim.h * 0.5);
        const yArc = yTop + arcR;
        const d = `M ${x0.toFixed(1)} ${yBottom.toFixed(1)} L ${x0.toFixed(1)} ${yArc.toFixed(1)} A ${rx.toFixed(1)} ${arcR.toFixed(1)} 0 0 1 ${(x0 + prim.w).toFixed(1)} ${yArc.toFixed(1)} L ${(x0 + prim.w).toFixed(1)} ${yBottom.toFixed(1)} Z`;
        pieces.push(`<path d="${d}" fill="${fill}" stroke="#25292e" stroke-width="${strokeW}"/>`);
      } else if (prim.kind === 'polyline' && prim.points.length >= 2) {
        const pts = prim.points
          .map((pt) => `${pt.x.toFixed(1)},${(h - pt.y).toFixed(1)}`)
          .join(' ');
        pieces.push(
          `<polyline points="${pts}" fill="none" stroke="${fill}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round"/>`,
        );
      }
    }

    return `<svg viewBox="${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}" class="f-recipe-thumb" aria-hidden="true">${pieces.join('')}</svg>`;
  } catch {
    // Fallback paper craft icon using recipe palette
    return `<svg viewBox="0 0 64 64" class="f-recipe-thumb" aria-hidden="true">
      <rect x="10" y="14" width="44" height="38" rx="6" fill="${p.primary}" stroke="#25292e" stroke-width="2.5"/>
      <polygon points="8,24 32,8 56,24" fill="${p.roof}" stroke="#25292e" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="25" y="34" width="14" height="18" rx="3" fill="${p.secondary}" stroke="#25292e" stroke-width="2"/>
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
  guide: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M9 7h6"/><path d="M9 11h4"/></svg>`,
} as const;
