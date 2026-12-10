/**
 * Play-Mode Floating Selection Pill, Kid-Friendly Collision Banner & 4s Non-Blocking Toast.
 */

import { CURATED_SWATCH_PALETTES, getRecipeById } from '../../catalog/index.ts';
import type { ColorRole, PaletteOverride } from '../../core/index.ts';
import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface SelectionBarCallbacks {
  readonly onApplyPalette: (palette: PaletteOverride) => void;
  readonly onSetScaleTier: (tier: 's' | 'm' | 'l') => void;
  readonly onFlip: () => void;
  readonly onDuplicate: () => void;
  readonly onDelete: () => void;
  readonly onAutoTidy: () => void;
  readonly onUndoFromToast: () => void;
}

export interface SelectionBarComponent {
  readonly pillRoot: HTMLElement;
  readonly warningRoot: HTMLElement;
  readonly toastRoot: HTMLElement;
  update(state: StudioAppState): void;
  showToast(message: string, options?: { readonly undoable?: boolean; readonly tone?: 'info' | 'warn' | 'error' }): void;
}

interface SwatchOption {
  readonly id: string;
  readonly labelEn: string;
  readonly labelDe: string;
  readonly colors: Readonly<Record<ColorRole, string>>;
}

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

export function createSelectionBar(callbacks: SelectionBarCallbacks): SelectionBarComponent {
  // 1. Floating Selection Pill
  const pillRoot = el('div', 'f-selection-pill hidden', {
    role: 'toolbar',
    'aria-label': 'Selection',
    'data-testid': 'selection-pill',
  });
  const titleEl = el('div', 'f-sel-title');
  const swatchesRow = el('div', 'f-sel-swatches');

  const scaleGroup = el('div', 'f-sel-group');
  const btnS = el('button', 'f-sel-btn', { type: 'button', 'data-testid': 'btn-scale-s' });
  const btnM = el('button', 'f-sel-btn', { type: 'button', 'data-testid': 'btn-scale-m' });
  const btnL = el('button', 'f-sel-btn', { type: 'button', 'data-testid': 'btn-scale-l' });
  btnS.addEventListener('click', () => callbacks.onSetScaleTier('s'));
  btnM.addEventListener('click', () => callbacks.onSetScaleTier('m'));
  btnL.addEventListener('click', () => callbacks.onSetScaleTier('l'));
  scaleGroup.append(btnS, btnM, btnL);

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

  pillRoot.append(titleEl, swatchesRow, scaleGroup, actionsGroup);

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
        toastRoot.classList.add('hidden');
        callbacks.onUndoFromToast();
      });
      toastRoot.append(undoBtn);
    }

    toastRoot.classList.remove('hidden');
    toastTimer = window.setTimeout(() => {
      toastRoot.classList.add('hidden');
      toastTimer = null;
    }, 4000);
  }

  let swatchesBuilt = false;
  function ensureSwatches(): readonly SwatchOption[] {
    const list: readonly SwatchOption[] =
      CURATED_SWATCH_PALETTES.length > 0 ? CURATED_SWATCH_PALETTES : FALLBACK_SWATCHES;
    if (swatchesBuilt && swatchesRow.childElementCount === Math.min(6, list.length)) {
      return list;
    }
    swatchesBuilt = true;
    swatchesRow.innerHTML = '';
    for (const sw of list.slice(0, 6)) {
      const btn = el('button', 'f-swatch-btn', {
        type: 'button',
        title: sw.labelEn,
        'aria-label': sw.labelEn,
      });
      btn.style.background = `linear-gradient(135deg, ${sw.colors.primary} 55%, ${sw.colors.roof} 55%)`;
      btn.dataset.swatchId = sw.id;
      btn.addEventListener('click', () => callbacks.onApplyPalette(sw.colors));
      swatchesRow.append(btn);
    }
    return list;
  }

  function update(state: StudioAppState): void {
    const loc = state.locale;
    lastLocale = loc;
    const swatches = ensureSwatches();

    // Update swatch tooltips for locale
    const swBtns = swatchesRow.querySelectorAll<HTMLButtonElement>('.f-swatch-btn');
    swBtns.forEach((btn, idx) => {
      const sw = swatches[idx];
      if (sw) {
        const lbl = loc === 'de' ? sw.labelDe : sw.labelEn;
        btn.title = lbl;
        btn.setAttribute('aria-label', lbl);
      }
    });

    // Warning banner
    const hasCollisionOrError = !state.report.valid;
    warningRoot.classList.toggle('hidden', !hasCollisionOrError);
    warningMsg.textContent = t(loc, 'warningNeedsRoom');
    btnAutoTidy.innerHTML = `${ICONS.sparkle}<span>${t(loc, 'warningAutoTidy')}</span>`;

    // Selection pill
    const sel = state.selection;
    if (!sel) {
      pillRoot.classList.add('hidden');
      return;
    }

    let recipeId: string | undefined;
    let currentScale = 1;
    let currentPrimary: string | undefined;
    let canFlip = true;

    if (sel.kind === 'object') {
      const obj = state.document.objects.find((o) => o.id === sel.id);
      if (!obj) {
        pillRoot.classList.add('hidden');
        return;
      }
      recipeId = obj.recipeId;
      currentScale = obj.scale;
      currentPrimary = obj.customColors?.primary;
    } else if (sel.kind === 'standee') {
      const st = state.document.standees.find((s) => s.id === sel.id);
      if (!st) {
        pillRoot.classList.add('hidden');
        return;
      }
      recipeId = st.recipeId;
      currentScale = st.scale;
      currentPrimary = st.customColors?.primary;
    } else {
      const dec = state.document.decals.find((d) => d.id === sel.id);
      if (!dec) {
        pillRoot.classList.add('hidden');
        return;
      }
      recipeId = dec.recipeId;
      currentScale = dec.scale;
      currentPrimary = dec.customColors?.primary;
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

    const minS = recipe ? recipe.safeScaleRange[0] : 0.85;
    const maxS = recipe ? recipe.safeScaleRange[1] : 1.15;
    const midS = 1.0;

    btnS.textContent = t(loc, 'actionScaleSmall');
    btnM.textContent = t(loc, 'actionScaleMedium');
    btnL.textContent = t(loc, 'actionScaleLarge');

    const distS = Math.abs(currentScale - minS);
    const distM = Math.abs(currentScale - midS);
    const distL = Math.abs(currentScale - maxS);
    const isS = distS <= distM && distS <= distL;
    const isM = distM < distS && distM <= distL;
    const isL = distL < distS && distL < distM;
    btnS.classList.toggle('is-active', isS);
    btnM.classList.toggle('is-active', isM);
    btnL.classList.toggle('is-active', isL);
    btnS.setAttribute('aria-pressed', String(isS));
    btnM.setAttribute('aria-pressed', String(isM));
    btnL.setAttribute('aria-pressed', String(isL));

    swBtns.forEach((btn, idx) => {
      const sw = swatches[idx];
      const activeSw = Boolean(sw && currentPrimary === sw.colors.primary);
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

  return { pillRoot, warningRoot, toastRoot, update, showToast };
}
