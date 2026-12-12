/**
 * Play-Mode Floating Selection Pill (Pop-ups, Standees with Backdrop Swatches & Default Reset,
 * Surface Decals, and Free-Placed Draggable/Resizable Title Plates),
 * Kid-Friendly Collision Banner & 4s Non-Blocking Toast.
 */

import { CURATED_SWATCH_PALETTES, getRecipeById } from '../../catalog/index.ts';
import { STANDEE_BACKDROP_SWATCHES } from '../../catalog/primitives.ts';
import {
  CAPTION_MAX_FONT_SIZE_PT,
  CAPTION_MIN_FONT_SIZE_PT,
  DEFAULT_CAPTION_FONT_SIZE_PT,
  DEFAULT_STANDEE_BACKGROUND_COLOR,
  SCISSORS_SAFE_CONSTANTS,
} from '../../core/types.ts';
import type { ColorRole, PaletteOverride, SceneCaption } from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface CaptionSelectionPatch {
  readonly title?: string;
  readonly author?: string;
  readonly style?: SceneCaption['style'];
  readonly color?: string;
  readonly fontSizePt?: number;
}

export interface SelectionBarCallbacks {
  readonly onApplyPalette: (palette: PaletteOverride) => void;
  readonly onResetPalette: () => void;
  readonly onSetStandeeBackgroundColor: (hex: string) => void;
  readonly onPatchCaption: (patch: CaptionSelectionPatch) => void;
  readonly onStepScale: (deltaRatio: number) => void;
  readonly onResetScale: () => void;
  readonly onFlip: () => void;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onDeselect?: () => void;
  readonly onAutoTidy: () => void;
  readonly onUndoFromToast: () => void;
}

export interface SelectionBarComponent {
  readonly pillRoot: HTMLElement;
  readonly warningRoot: HTMLElement;
  readonly toastRoot: HTMLElement;
  update(state: StudioAppState): void;
  focusCaptionTitleInput(): void;
  showToast(
    message: string,
    options?: { readonly undoable?: boolean; readonly tone?: 'info' | 'warn' | 'error' },
  ): void;
}

interface SwatchOption {
  readonly id: string;
  readonly labelEn: string;
  readonly labelDe: string;
  readonly colors: Readonly<Record<ColorRole, string>>;
}

interface CaptionSwatchOption {
  readonly id: string;
  readonly hex: string;
  readonly previewBg: string;
  readonly previewInk: string;
  readonly labelEn: string;
  readonly labelDe: string;
}

const CAPTION_SWATCHES: readonly CaptionSwatchOption[] = [
  {
    id: 'parchment',
    hex: '#faf5e8',
    previewBg: '#faf5e8',
    previewInk: '#25292e',
    labelEn: 'Warm Parchment',
    labelDe: 'Warmes Pergament',
  },
  {
    id: 'sky',
    hex: '#dcecf7',
    previewBg: '#dcecf7',
    previewInk: '#25292e',
    labelEn: 'Sky Ribbon',
    labelDe: 'Himmelblau',
  },
  {
    id: 'meadow',
    hex: '#dff0e2',
    previewBg: '#dff0e2',
    previewInk: '#25292e',
    labelEn: 'Meadow Mint',
    labelDe: 'Wiesenminze',
  },
  {
    id: 'blossom',
    hex: '#f8e0e6',
    previewBg: '#f8e0e6',
    previewInk: '#25292e',
    labelEn: 'Blossom Blush',
    labelDe: 'Blütenrosa',
  },
  {
    id: 'forest-ink',
    hex: '#2e6e58',
    previewBg: '#faf5e8',
    previewInk: '#2e6e58',
    labelEn: 'Forest Ink',
    labelDe: 'Waldgrün',
  },
  {
    id: 'berry-ink',
    hex: '#7d3f5c',
    previewBg: '#faf5e8',
    previewInk: '#7d3f5c',
    labelEn: 'Berry Ink',
    labelDe: 'Beerenrot',
  },
];

const FALLBACK_SWATCHES: readonly SwatchOption[] = [
  {
    id: 'sandstone',
    labelEn: 'Sandstone',
    labelDe: 'Sandstein',
    colors: {
      primary: '#e8d8c3',
      secondary: '#c8a986',
      roof: '#c95b42',
      foliage: '#6d9b68',
      accent: '#e6a23c',
      trim: '#fffdf7',
    },
  },
  {
    id: 'sage',
    labelEn: 'Meadow Sage',
    labelDe: 'Wiesensalbei',
    colors: {
      primary: '#b6d1b0',
      secondary: '#86ad84',
      roof: '#4f7a58',
      foliage: '#5d9164',
      accent: '#e8b954',
      trim: '#fffdf7',
    },
  },
  {
    id: 'terracotta',
    labelEn: 'Terracotta',
    labelDe: 'Terrakotta',
    colors: {
      primary: '#e8a88a',
      secondary: '#cf7d5c',
      roof: '#a64d3b',
      foliage: '#6d9b68',
      accent: '#f0c869',
      trim: '#fffdf7',
    },
  },
  {
    id: 'sky',
    labelEn: 'Harbor Sky',
    labelDe: 'Himmelblau',
    colors: {
      primary: '#a8cfe0',
      secondary: '#72a8c2',
      roof: '#3f7394',
      foliage: '#6da378',
      accent: '#f0bd59',
      trim: '#fffdf7',
    },
  },
  {
    id: 'marigold',
    labelEn: 'Sunlit Gold',
    labelDe: 'Sonnengold',
    colors: {
      primary: '#f2d388',
      secondary: '#deb159',
      roof: '#c46c3b',
      foliage: '#6d9b68',
      accent: '#5c91ad',
      trim: '#fffdf7',
    },
  },
  {
    id: 'berry',
    labelEn: 'Plum Berry',
    labelDe: 'Beere',
    colors: {
      primary: '#d9b0c4',
      secondary: '#b8829d',
      roof: '#854e6b',
      foliage: '#6d9b68',
      accent: '#e8b954',
      trim: '#fffdf7',
    },
  },
];

function formatPtLabel(pt: number): string {
  const rounded = Math.round(pt * 2) / 2;
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)} pt`;
}

export function createSelectionBar(callbacks: SelectionBarCallbacks): SelectionBarComponent {
  // 1. Floating Selection Pill
  const pillRoot = el('div', 'f-selection-pill hidden', {
    role: 'toolbar',
    'aria-label': 'Selection',
    'data-testid': 'selection-pill',
  });

  const mainRow = el('div', 'f-sel-main-row');
  const headerGroup = el('div', 'f-sel-header-group');
  const titleEl = el('div', 'f-sel-title');

  // Outfit / color swatches row (+ Standee Default reset dot)
  const swatchesRow = el('div', 'f-sel-swatches');
  const btnSwatchReset = el('button', 'f-swatch-btn f-swatch-reset hidden', {
    type: 'button',
    'data-testid': 'btn-swatch-reset',
  });
  btnSwatchReset.innerHTML = `<span class="f-swatch-reset-dot" aria-hidden="true">↺</span>`;
  btnSwatchReset.addEventListener('click', () => callbacks.onResetPalette());
  const outfitSwatchesHost = el('div', 'f-sel-swatches-inner');
  swatchesRow.append(btnSwatchReset, outfitSwatchesHost);

  const btnCloseSelection = el('button', 'f-sel-btn f-sel-close-btn', {
    type: 'button',
    'data-testid': 'btn-selection-close',
  });
  btnCloseSelection.innerHTML = ICONS.close;
  btnCloseSelection.addEventListener('click', () => callbacks.onDeselect?.());

  headerGroup.append(titleEl, swatchesRow, btnCloseSelection);

  const controlsGroup = el('div', 'f-sel-controls-group');

  // Plate Size / Item Size Stepper
  const scaleGroup = el('div', 'f-sel-group f-scale-stepper', {
    role: 'group',
    'aria-label': 'Size',
  });
  const btnScaleDown = el('button', 'f-sel-btn f-scale-step-btn', {
    type: 'button',
    'data-testid': 'btn-scale-down',
  });
  btnScaleDown.textContent = '\u2212';
  const btnScaleReset = el('button', 'f-sel-btn f-scale-pct-btn', {
    type: 'button',
    'data-testid': 'btn-scale-reset',
  });
  btnScaleReset.textContent = '100%';
  const btnScaleUp = el('button', 'f-sel-btn f-scale-step-btn', {
    type: 'button',
    'data-testid': 'btn-scale-up',
  });
  btnScaleUp.textContent = '+';
  btnScaleDown.addEventListener('click', () => callbacks.onStepScale(-0.1));
  btnScaleReset.addEventListener('click', () => callbacks.onResetScale());
  btnScaleUp.addEventListener('click', () => callbacks.onStepScale(0.1));
  scaleGroup.append(btnScaleDown, btnScaleReset, btnScaleUp);

  // Item Actions
  const actionsGroup = el('div', 'f-sel-group');
  const btnFlip = el('button', 'f-sel-btn', { type: 'button', 'data-testid': 'btn-flip' });
  btnFlip.innerHTML = ICONS.flip;
  btnFlip.addEventListener('click', () => callbacks.onFlip());

  const btnDup = el('button', 'f-sel-btn', { type: 'button', 'data-testid': 'btn-duplicate' });
  btnDup.innerHTML = ICONS.copy;
  btnDup.addEventListener('click', () => callbacks.onDuplicate());

  const btnDel = el('button', 'f-sel-btn f-sel-danger', {
    type: 'button',
    'data-testid': 'btn-delete',
  });
  btnDel.innerHTML = ICONS.trash;
  btnDel.addEventListener('click', () => callbacks.onDelete());
  actionsGroup.append(btnFlip, btnDup, btnDel);

  controlsGroup.append(scaleGroup, actionsGroup);
  mainRow.append(headerGroup, controlsGroup);

  // R18: Standee Backdrop Row (7 L* >= 78 pastels + custom native <input type="color">)
  const backdropRow = el('div', 'f-sel-backdrop-row hidden', {
    'data-testid': 'standee-backdrop-row',
  });
  const backdropLabel = el('span', 'f-sel-backdrop-label');
  const backdropSwatchesWrap = el('div', 'f-sel-backdrop-swatches');
  const backdropBtns: { readonly id: string; readonly hex: string; readonly btn: HTMLButtonElement }[] = [];
  for (const sw of STANDEE_BACKDROP_SWATCHES) {
    const btn = el('button', 'f-backdrop-swatch-btn', {
      type: 'button',
      'data-testid': `standee-backdrop-${sw.id}`,
      'aria-label': sw.labelEn,
      title: sw.labelEn,
    });
    const dot = el('span', 'f-backdrop-swatch-dot', { 'aria-hidden': 'true' });
    dot.style.backgroundColor = sw.hex;
    btn.append(dot);
    btn.addEventListener('click', () => callbacks.onSetStandeeBackgroundColor(sw.hex));
    backdropBtns.push({ id: sw.id, hex: sw.hex, btn });
    backdropSwatchesWrap.append(btn);
  }
  const customBackdropWrap = el('label', 'f-backdrop-swatch-btn f-backdrop-custom-wrap', {
    'data-testid': 'standee-backdrop-custom-wrap',
  });
  const customBackdropDot = el('span', 'f-backdrop-swatch-dot f-backdrop-custom-dot', {
    'aria-hidden': 'true',
  });
  customBackdropDot.textContent = '+';
  const customBackdropInput = el('input', 'f-backdrop-color-input', {
    type: 'color',
    value: DEFAULT_STANDEE_BACKGROUND_COLOR,
    'data-testid': 'standee-backdrop-custom',
  });
  customBackdropInput.addEventListener('input', () => {
    const hex = customBackdropInput.value;
    if (/^#[0-9a-f]{6}$/i.test(hex)) {
      customBackdropDot.style.background = hex;
      callbacks.onSetStandeeBackgroundColor(hex);
    }
  });
  customBackdropWrap.append(customBackdropDot, customBackdropInput);
  backdropSwatchesWrap.append(customBackdropWrap);
  backdropRow.append(backdropLabel, backdropSwatchesWrap);

  // R17: Caption Selection Pill Controls (Inline edit + Font Size + Style + Color Swatches)
  const captionControls = el('div', 'f-sel-caption-controls hidden', {
    'data-testid': 'caption-selection-controls',
  });

  const captionInputsRow = el('div', 'f-sel-caption-inputs');
  const captionTitleInput = el('input', 'f-input f-sel-caption-input', {
    type: 'text',
    maxlength: String(SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS),
    'data-testid': 'caption-title-input',
  });
  const captionAuthorInput = el('input', 'f-input f-sel-caption-input', {
    type: 'text',
    maxlength: String(SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS),
    'data-testid': 'caption-author-input',
  });
  captionInputsRow.append(captionTitleInput, captionAuthorInput);

  const captionToolsRow = el('div', 'f-sel-caption-tools');

  // Font Size stepper (A- / pt / A+)
  const fontGroup = el('div', 'f-sel-group f-caption-font-stepper', {
    role: 'group',
    'data-testid': 'caption-font-stepper',
  });
  const btnFontDown = el('button', 'f-sel-btn f-font-step-btn', {
    type: 'button',
    'data-testid': 'btn-caption-font-down',
  });
  btnFontDown.textContent = 'A\u2212';
  const fontReadout = el('span', 'f-font-readout', {
    'data-testid': 'caption-font-readout',
  });
  fontReadout.textContent = formatPtLabel(DEFAULT_CAPTION_FONT_SIZE_PT);
  const btnFontUp = el('button', 'f-sel-btn f-font-step-btn', {
    type: 'button',
    'data-testid': 'btn-caption-font-up',
  });
  btnFontUp.textContent = 'A+';
  fontGroup.append(btnFontDown, fontReadout, btnFontUp);

  // Style toggle (Ribbon / Text Only)
  const styleGroup = el('div', 'f-sel-group', {
    role: 'group',
  });
  const btnStyleRibbon = el('button', 'f-sel-btn f-sel-text-btn', {
    type: 'button',
    'data-testid': 'caption-style-ribbon',
  });
  const btnStyleMinimal = el('button', 'f-sel-btn f-sel-text-btn', {
    type: 'button',
    'data-testid': 'caption-style-minimal',
  });
  styleGroup.append(btnStyleRibbon, btnStyleMinimal);

  // Caption color swatches
  const captionSwatchesRow = el('div', 'f-sel-caption-swatches');
  const captionSwatchBtns: { readonly opt: CaptionSwatchOption; readonly btn: HTMLButtonElement }[] = [];
  for (const opt of CAPTION_SWATCHES) {
    const btn = el('button', 'f-backdrop-swatch-btn', {
      type: 'button',
      'data-testid': `caption-swatch-${opt.id}`,
      title: opt.labelEn,
      'aria-label': opt.labelEn,
    });
    const dot = el('span', 'f-backdrop-swatch-dot', { 'aria-hidden': 'true' });
    dot.style.background = `linear-gradient(135deg, ${opt.previewBg} 60%, ${opt.previewInk} 60%)`;
    btn.append(dot);
    btn.addEventListener('click', () => callbacks.onPatchCaption({ color: opt.hex }));
    captionSwatchBtns.push({ opt, btn });
    captionSwatchesRow.append(btn);
  }

  captionToolsRow.append(fontGroup, styleGroup, captionSwatchesRow);
  captionControls.append(captionInputsRow, captionToolsRow);

  let currentCaptionFontPt = DEFAULT_CAPTION_FONT_SIZE_PT;

  captionTitleInput.addEventListener('input', () => {
    callbacks.onPatchCaption({ title: captionTitleInput.value });
  });
  captionAuthorInput.addEventListener('input', () => {
    callbacks.onPatchCaption({ author: captionAuthorInput.value });
  });
  btnFontDown.addEventListener('click', () => {
    const nextPt = Math.max(
      CAPTION_MIN_FONT_SIZE_PT,
      Math.round((currentCaptionFontPt - 1) * 2) / 2,
    );
    callbacks.onPatchCaption({ fontSizePt: nextPt });
  });
  btnFontUp.addEventListener('click', () => {
    const nextPt = Math.min(
      CAPTION_MAX_FONT_SIZE_PT,
      Math.round((currentCaptionFontPt + 1) * 2) / 2,
    );
    callbacks.onPatchCaption({ fontSizePt: nextPt });
  });
  btnStyleRibbon.addEventListener('click', () => callbacks.onPatchCaption({ style: 'ribbon' }));
  btnStyleMinimal.addEventListener('click', () => callbacks.onPatchCaption({ style: 'minimal' }));

  pillRoot.append(mainRow, backdropRow, captionControls);

  // 2. Kid-Friendly Collision Banner
  const warningRoot = el('div', 'f-warning-banner hidden', { role: 'status' });
  const warningMsg = el('span', 'f-warning-text');
  const btnAutoTidy = el('button', 'f-btn f-btn-warning', {
    type: 'button',
    'data-testid': 'btn-auto-tidy',
  });
  btnAutoTidy.addEventListener('click', () => callbacks.onAutoTidy());
  warningRoot.append(warningMsg, btnAutoTidy);

  // 3. Non-blocking 4s Toast
  const toastRoot = el('div', 'f-toast hidden', { role: 'status', 'aria-live': 'polite' });
  let toastTimer: number | null = null;
  let lastLocale: 'en' | 'de' = 'en';

  function hideToast(): void {
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastRoot.classList.add('hidden');
  }

  function showToast(
    message: string,
    options?: { readonly undoable?: boolean; readonly tone?: 'info' | 'warn' | 'error' },
  ): void {
    if (toastTimer !== null) {
      window.clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastRoot.innerHTML = '';
    toastRoot.dataset.tone = options?.tone ?? 'info';
    const text = el('span', 'f-toast-msg');
    text.textContent = message;
    toastRoot.append(text);

    if (options?.undoable) {
      const undoBtn = el('button', 'f-btn f-btn-ghost f-btn-sm', { type: 'button' });
      undoBtn.textContent = t(lastLocale, 'btnUndo');
      undoBtn.addEventListener('click', () => {
        hideToast();
        callbacks.onUndoFromToast();
      });
      toastRoot.append(undoBtn);
    }

    const dismissBtn = el('button', 'f-toast-close', {
      type: 'button',
      'aria-label': t(lastLocale, 'btnClose'),
      'data-testid': 'btn-toast-dismiss',
    });
    dismissBtn.innerHTML = ICONS.close;
    dismissBtn.addEventListener('click', () => hideToast());
    toastRoot.append(dismissBtn);

    toastRoot.classList.remove('hidden');
    toastTimer = window.setTimeout(() => {
      hideToast();
    }, 4000);
  }

  let swatchesBuilt = false;
  function ensureSwatches(): readonly SwatchOption[] {
    const list: readonly SwatchOption[] =
      CURATED_SWATCH_PALETTES.length > 0 ? CURATED_SWATCH_PALETTES : FALLBACK_SWATCHES;
    if (swatchesBuilt && outfitSwatchesHost.childElementCount === Math.min(6, list.length)) {
      return list;
    }
    swatchesBuilt = true;
    outfitSwatchesHost.innerHTML = '';
    for (const sw of list.slice(0, 6)) {
      const btn = el('button', 'f-swatch-btn', {
        type: 'button',
        title: sw.labelEn,
        'aria-label': sw.labelEn,
      });
      const dot = el('span', 'f-swatch-dot', { 'aria-hidden': 'true' });
      dot.style.background = `linear-gradient(135deg, ${sw.colors.primary} 55%, ${sw.colors.roof} 55%)`;
      btn.append(dot);
      btn.dataset.swatchId = sw.id;
      btn.addEventListener('click', () => callbacks.onApplyPalette(sw.colors));
      outfitSwatchesHost.append(btn);
    }
    return list;
  }

  function focusCaptionTitleInput(): void {
    captionTitleInput.focus();
    captionTitleInput.select();
    window.requestAnimationFrame(() => {
      captionTitleInput.focus();
      captionTitleInput.select();
    });
  }

  function update(state: StudioAppState): void {
    const loc = state.locale;
    lastLocale = loc;
    const swatches = ensureSwatches();

    // Update swatch tooltips for locale
    const swBtns = outfitSwatchesHost.querySelectorAll<HTMLButtonElement>('.f-swatch-btn');
    swBtns.forEach((btn, idx) => {
      const sw = swatches[idx];
      if (sw) {
        const lbl = loc === 'de' ? sw.labelDe : sw.labelEn;
        btn.title = lbl;
        btn.setAttribute('aria-label', lbl);
      }
    });

    btnCloseSelection.title = t(loc, 'btnDone');
    btnCloseSelection.setAttribute('aria-label', t(loc, 'btnDone'));

    // Warning banner
    const hasCollisionOrError = !state.report.valid;
    warningRoot.classList.toggle('hidden', !hasCollisionOrError);
    warningMsg.textContent = t(loc, 'warningNeedsRoom');
    btnAutoTidy.innerHTML = `${ICONS.sparkle}<span>${t(loc, 'warningAutoTidy')}</span>`;

    // Selection pill
    const sel = state.selection;
    if (!sel) {
      pillRoot.classList.add('hidden');
      pillRoot.dataset.selectionKind = '';
      return;
    }

    pillRoot.dataset.selectionKind = sel.kind;

    // Caption selection mode (R17)
    if (sel.kind === 'caption') {
      const cap = state.document.caption;
      if (!cap) {
        pillRoot.classList.add('hidden');
        return;
      }

      titleEl.textContent = t(loc, 'captionSectionTitle');
      swatchesRow.classList.add('hidden');
      backdropRow.classList.add('hidden');
      captionControls.classList.remove('hidden');
      btnFlip.classList.add('hidden');
      btnDup.classList.add('hidden');

      // Inline title / subtitle inputs
      captionTitleInput.placeholder = t(loc, 'captionTitlePlaceholder');
      captionTitleInput.setAttribute('aria-label', t(loc, 'captionTitleLabel'));
      captionAuthorInput.placeholder = t(loc, 'captionAuthorPlaceholder');
      captionAuthorInput.setAttribute('aria-label', t(loc, 'captionAuthorLabel'));

      const capTitle = loc === 'de' && cap.titleDe !== undefined ? cap.titleDe : cap.title;
      const capAuthor =
        (loc === 'de' && cap.authorDe !== undefined ? cap.authorDe : cap.author) ?? '';
      if (document.activeElement !== captionTitleInput && captionTitleInput.value !== capTitle) {
        captionTitleInput.value = capTitle;
      }
      if (document.activeElement !== captionAuthorInput && captionAuthorInput.value !== capAuthor) {
        captionAuthorInput.value = capAuthor;
      }

      // Plate Size stepper (via ResizeBoundsResult)
      const bounds =
        state.resizeBounds && state.resizeBounds.objectId === sel.id ? state.resizeBounds : null;
      const limits = bounds
        ? state.craftProOpen
          ? bounds.pro
          : bounds.safe
        : { minScale: 0.4, maxScale: 1.8 };
      const effectiveScale = bounds
        ? (bounds.current.scaleX + bounds.current.scaleY) * 0.5
        : 1;
      const isNonUniform = bounds
        ? Math.abs(bounds.current.scaleX - bounds.current.scaleY) > 0.015
        : false;
      const pct = Math.round(effectiveScale * 100);
      const atMin = effectiveScale <= limits.minScale + 0.005;
      const atMax = effectiveScale >= limits.maxScale - 0.005;
      const isDefault = Math.abs(effectiveScale - 1) < 0.005 && !isNonUniform;

      scaleGroup.setAttribute('aria-label', t(loc, 'captionPlateSizeLabel'));
      btnScaleDown.disabled = atMin;
      btnScaleDown.title = `${t(loc, 'captionPlateSizeLabel')}: ${t(loc, 'resizeShrink')}`;
      btnScaleDown.setAttribute('aria-label', btnScaleDown.title);

      btnScaleReset.textContent = `${pct}%`;
      btnScaleReset.title = t(loc, 'resizeReset');
      btnScaleReset.setAttribute('aria-label', `${pct}% — ${t(loc, 'resizeReset')}`);
      btnScaleReset.classList.toggle('is-default', isDefault);

      btnScaleUp.disabled = atMax;
      btnScaleUp.title = `${t(loc, 'captionPlateSizeLabel')}: ${t(loc, 'resizeGrow')}`;
      btnScaleUp.setAttribute('aria-label', btnScaleUp.title);

      // Font Size stepper
      currentCaptionFontPt =
        cap.fontSizePt !== undefined && Number.isFinite(cap.fontSizePt)
          ? cap.fontSizePt
          : DEFAULT_CAPTION_FONT_SIZE_PT;
      fontGroup.setAttribute('aria-label', t(loc, 'captionFontSizeLabel'));
      fontReadout.textContent = formatPtLabel(currentCaptionFontPt);
      btnFontDown.disabled = currentCaptionFontPt <= CAPTION_MIN_FONT_SIZE_PT + 0.05;
      btnFontUp.disabled = currentCaptionFontPt >= CAPTION_MAX_FONT_SIZE_PT - 0.05;
      btnFontDown.title = t(loc, 'captionFontSmaller');
      btnFontDown.setAttribute('aria-label', t(loc, 'captionFontSmaller'));
      btnFontUp.title = t(loc, 'captionFontLarger');
      btnFontUp.setAttribute('aria-label', t(loc, 'captionFontLarger'));

      // Style buttons
      btnStyleRibbon.textContent = t(loc, 'captionStyleRibbon');
      btnStyleMinimal.textContent = t(loc, 'captionStyleMinimal');
      btnStyleRibbon.classList.toggle('is-active', cap.style === 'ribbon');
      btnStyleMinimal.classList.toggle('is-active', cap.style === 'minimal');
      btnStyleRibbon.setAttribute('aria-pressed', String(cap.style === 'ribbon'));
      btnStyleMinimal.setAttribute('aria-pressed', String(cap.style === 'minimal'));

      // Color swatches
      const activeColor = (cap.color ?? '#faf5e8').toLowerCase();
      for (const { opt, btn } of captionSwatchBtns) {
        const lbl = loc === 'de' ? opt.labelDe : opt.labelEn;
        btn.title = lbl;
        btn.setAttribute('aria-label', lbl);
        const isActive = activeColor === opt.hex.toLowerCase();
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      }

      btnDel.title = t(loc, 'actionDelete');
      btnDel.setAttribute('aria-label', t(loc, 'actionDelete'));

      pillRoot.classList.remove('hidden');
      return;
    }

    // Standard object / standee / decal selection mode
    swatchesRow.classList.remove('hidden');
    captionControls.classList.add('hidden');
    btnFlip.classList.remove('hidden');
    btnDup.classList.remove('hidden');

    let recipeId: string | undefined;
    let currentScale = 1;
    let currentScaleX = 1;
    let currentScaleY = 1;
    let currentPrimary: string | undefined;
    let hasCustomColors = false;
    let canFlip = true;
    let standeeBgHex: string | undefined;

    if (sel.kind === 'object') {
      const obj = state.document.objects.find((o) => o.id === sel.id);
      if (!obj) {
        pillRoot.classList.add('hidden');
        return;
      }
      recipeId = obj.recipeId;
      currentScale = obj.scale;
      currentScaleX = obj.scaleX ?? obj.scale;
      currentScaleY = obj.scaleY ?? obj.scale;
      currentPrimary = obj.customColors?.primary;
      hasCustomColors = Boolean(obj.customColors && Object.keys(obj.customColors).length > 0);
    } else if (sel.kind === 'standee') {
      const st = state.document.standees.find((s) => s.id === sel.id);
      if (!st) {
        pillRoot.classList.add('hidden');
        return;
      }
      recipeId = st.recipeId;
      currentScale = st.scale;
      currentScaleX = st.scale;
      currentScaleY = st.scale;
      currentPrimary = st.customColors?.primary;
      hasCustomColors = Boolean(st.customColors && Object.keys(st.customColors).length > 0);
      standeeBgHex = (st.backgroundColor || DEFAULT_STANDEE_BACKGROUND_COLOR).toLowerCase();
    } else {
      const dec = state.document.decals.find((d) => d.id === sel.id);
      if (!dec) {
        pillRoot.classList.add('hidden');
        return;
      }
      recipeId = dec.recipeId;
      currentScale = dec.scale;
      currentScaleX = dec.scale;
      currentScaleY = dec.scale;
      currentPrimary = dec.customColors?.primary;
      hasCustomColors = Boolean(dec.customColors && Object.keys(dec.customColors).length > 0);
      canFlip = false;
    }

    const recipe = recipeId ? getRecipeById(recipeId) : undefined;
    const customAsset =
      !recipe && recipeId
        ? state.document.customAssets?.find((a) => a.id === recipeId)
        : undefined;
    const name = recipe
      ? loc === 'de'
        ? recipe.name.de
        : recipe.name.en
      : customAsset
        ? loc === 'de' && customAsset.nameDe
          ? customAsset.nameDe
          : customAsset.name
        : sel.id;
    titleEl.textContent = name;

    // Show outfit "Default" reset dot + dedicated Backdrop row when a Standee is selected (R18)
    const isStandee = sel.kind === 'standee';
    btnSwatchReset.classList.toggle('hidden', !isStandee);
    if (isStandee) {
      const resetLbl = t(loc, 'swatchDefaultReset');
      btnSwatchReset.title = resetLbl;
      btnSwatchReset.setAttribute('aria-label', resetLbl);
      btnSwatchReset.classList.toggle('is-active', !hasCustomColors);
      btnSwatchReset.setAttribute('aria-pressed', String(!hasCustomColors));
    }

    backdropRow.classList.toggle('hidden', !isStandee);
    if (isStandee && standeeBgHex) {
      backdropLabel.textContent = t(loc, 'standeeBackdropLabel');
      let matchedPreset = false;
      for (const entry of backdropBtns) {
        const sw = STANDEE_BACKDROP_SWATCHES.find((s) => s.id === entry.id);
        if (sw) {
          const lbl = loc === 'de' ? sw.labelDe : sw.labelEn;
          entry.btn.title = lbl;
          entry.btn.setAttribute('aria-label', lbl);
        }
        const active = entry.hex.toLowerCase() === standeeBgHex;
        if (active) matchedPreset = true;
        entry.btn.classList.toggle('is-active', active);
        entry.btn.setAttribute('aria-pressed', String(active));
      }
      const customLbl = t(loc, 'standeeBackdropCustom');
      customBackdropWrap.title = customLbl;
      customBackdropInput.setAttribute('aria-label', customLbl);
      customBackdropDot.style.background = matchedPreset ? '' : standeeBgHex;
      if (document.activeElement !== customBackdropInput) {
        customBackdropInput.value = /^#[0-9a-f]{6}$/i.test(standeeBgHex)
          ? standeeBgHex
          : DEFAULT_STANDEE_BACKGROUND_COLOR;
      }
      customBackdropWrap.classList.toggle('is-active', !matchedPreset);
    }

    const bounds =
      state.resizeBounds && state.resizeBounds.objectId === sel.id ? state.resizeBounds : null;
    const limits = bounds
      ? state.craftProOpen
        ? bounds.pro
        : bounds.safe
      : {
          minScale: recipe ? recipe.safeScaleRange[0] : 0.78,
          maxScale: recipe ? recipe.safeScaleRange[1] : 1.4,
        };
    const effectiveScale = bounds
      ? (bounds.current.scaleX + bounds.current.scaleY) * 0.5
      : (currentScaleX + currentScaleY) * 0.5;
    const isNonUniform = bounds
      ? Math.abs(bounds.current.scaleX - bounds.current.scaleY) > 0.015
      : Math.abs(currentScaleX - currentScaleY) > 0.015;
    const pct = Math.round(effectiveScale * 100);
    const atMin = effectiveScale <= limits.minScale + 0.005;
    const atMax = effectiveScale >= limits.maxScale - 0.005;
    const isDefault = Math.abs(currentScale - 1) < 0.005 && !isNonUniform;

    scaleGroup.setAttribute('aria-label', 'Size');
    btnScaleDown.disabled = atMin;
    btnScaleDown.title = t(loc, 'resizeShrink');
    btnScaleDown.setAttribute('aria-label', t(loc, 'resizeShrink'));

    btnScaleReset.textContent = `${pct}%`;
    btnScaleReset.title = t(loc, 'resizeReset');
    btnScaleReset.setAttribute('aria-label', `${pct}% — ${t(loc, 'resizeReset')}`);
    btnScaleReset.classList.toggle('is-default', isDefault);

    btnScaleUp.disabled = atMax;
    btnScaleUp.title = t(loc, 'resizeGrow');
    btnScaleUp.setAttribute('aria-label', t(loc, 'resizeGrow'));

    swBtns.forEach((btn, idx) => {
      const sw = swatches[idx];
      const activeSw = Boolean(sw && hasCustomColors && currentPrimary === sw.colors.primary);
      btn.classList.toggle('is-active', activeSw);
      btn.setAttribute('aria-pressed', String(activeSw));
    });

    btnFlip.disabled = !canFlip;
    btnFlip.title = t(loc, 'actionFlip');
    btnFlip.setAttribute('aria-label', t(loc, 'actionFlip'));
    btnDup.title = t(loc, 'actionDuplicate');
    btnDup.setAttribute('aria-label', t(loc, 'actionDuplicate'));
    btnDel.title = t(loc, 'actionDelete');
    btnDel.setAttribute('aria-label', t(loc, 'actionDelete'));

    pillRoot.classList.remove('hidden');
  }

  return { pillRoot, warningRoot, toastRoot, update, focusCaptionTitleInput, showToast };
}
