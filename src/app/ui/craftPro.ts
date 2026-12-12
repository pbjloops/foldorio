/**
 * Collapsible Right-Side Craft Pro Drawer (Strictly Collapsed by Default).
 * Holds all maker/engineering controls: exact-mm/deg mechanism parameters,
 * tabPlacement override, wider scale [0.65, 1.35], 1-click Snap Safe,
 * 3D debug overlays, Print Pro options (margin-ticks, 12 mm copier margin),
 * and 96-DPI Cricut SVG / ZIP exports.
 */

import { SCISSORS_SAFE_CONSTANTS } from '../../core/types.ts';
import type {
  CraftProMechanismOverrides,
  FoldGuideStyle,
  PaperStockId,
  ParallelStageMechanism,
  PopUpMechanism,
  StageTabPlacement,
  VFoldMechanism,
} from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import type { StageDebugOverlays } from '../scene/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface CraftProCallbacks {
  readonly onClose: () => void;
  readonly onPatchOverrides: (objectId: string, patch: Partial<CraftProMechanismOverrides>) => void;
  readonly onSetProScale: (scale: number) => void;
  readonly onSnapSafe: (objectId: string) => void;
  readonly onToggleOverlay: (key: keyof StageDebugOverlays, enabled: boolean) => void;
  readonly onSetFoldGuideStyle: (style: FoldGuideStyle) => void;
  readonly onSetPaperStock?: (stock: PaperStockId) => void;
  readonly onToggleCopierMargin: (enabled: boolean) => void;
  readonly onDownloadCricutSvg: () => void;
  readonly onDownloadCricutZip: () => void;
}

export interface CraftProComponent {
  readonly root: HTMLElement;
  readonly backdropRoot: HTMLElement;
  update(state: StudioAppState): void;
}

export function createCraftProDrawer(callbacks: CraftProCallbacks): CraftProComponent {
  const backdropRoot = el('div', 'f-pro-backdrop hidden', {
    'aria-hidden': 'true',
    'data-testid': 'craft-pro-backdrop',
  });
  backdropRoot.addEventListener('click', () => callbacks.onClose());

  const root = el('aside', 'f-pro-drawer hidden', {
    'data-testid': 'craft-pro-drawer',
    'aria-label': 'Craft Pro',
  });

  // Header
  const header = el('div', 'f-pro-header');
  const titleWrap = el('div', 'f-pro-title-wrap');
  const titleEl = el('h2', 'f-pro-title');
  const subtitleEl = el('p', 'f-pro-subtitle');
  titleWrap.append(titleEl, subtitleEl);
  const closeBtn = el('button', 'f-icon-btn', { type: 'button', 'aria-label': 'Close' });
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => callbacks.onClose());
  header.append(titleWrap, closeBtn);

  const body = el('div', 'f-pro-body');

  // Section 1: Selected Mechanism Geometry
  const geomSection = el('section', 'f-pro-section');
  const geomHeading = el('h3', 'f-section-label');
  const geomContent = el('div', 'f-pro-geom-content');
  const btnSnapSafe = el('button', 'f-btn f-btn-pro-action', {
    type: 'button',
    'data-testid': 'craft-pro-btn-snap-safe',
  });
  geomSection.append(geomHeading, geomContent, btnSnapSafe);

  // Section 2: 3D Debug Overlays
  const overlaysSection = el('section', 'f-pro-section');
  const overlaysHeading = el('h3', 'f-section-label');
  const overlaysList = el('div', 'f-pro-toggles');

  function makeToggle(
    key: keyof StageDebugOverlays,
    testId: string,
  ): { label: HTMLLabelElement; span: HTMLSpanElement; input: HTMLInputElement } {
    const label = el('label', 'f-pro-toggle-row');
    const input = el('input', 'f-pro-checkbox', { type: 'checkbox', 'data-testid': testId });
    const span = el('span');
    input.addEventListener('change', () => callbacks.onToggleOverlay(key, input.checked));
    label.append(input, span);
    return { label, span, input };
  }

  const tTabs = makeToggle('showGlueTabs', 'craft-pro-toggle-tabs');
  const tFolds = makeToggle('showFoldLines', 'craft-pro-toggle-folds');
  const tClear = makeToggle('showClearanceBoxes', 'craft-pro-toggle-clearance');
  const tGrid = makeToggle('showCuttingMatGrid', 'craft-pro-toggle-grid');
  const tOrbit = makeToggle('unlockBackOrbit', 'craft-pro-toggle-back-orbit');
  overlaysList.append(tTabs.label, tFolds.label, tClear.label, tGrid.label, tOrbit.label);
  overlaysSection.append(overlaysHeading, overlaysList);

  // Section 3: Print Pro & 96-DPI Cricut Export
  const exportSection = el('section', 'f-pro-section');
  const exportHeading = el('h3', 'f-section-label');

  const foldGuideLabel = el('div', 'f-field-sublabel');
  const foldGuideRow = el('div', 'f-choice-row f-choice-row-3');
  const btnGuidesClean = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'craft-pro-fold-guide-clean',
  });
  const btnGuidesMargin = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'craft-pro-fold-guide-margin-ticks',
  });
  const btnGuidesOnPiece = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'craft-pro-fold-guide-on-piece',
  });
  btnGuidesClean.addEventListener('click', () => callbacks.onSetFoldGuideStyle('clean'));
  btnGuidesMargin.addEventListener('click', () => callbacks.onSetFoldGuideStyle('margin-ticks'));
  btnGuidesOnPiece.addEventListener('click', () => callbacks.onSetFoldGuideStyle('on-piece'));
  foldGuideRow.append(btnGuidesClean, btnGuidesMargin, btnGuidesOnPiece);
  const foldGuideHelper = el('p', 'f-pro-helper');

  // Exact Paper Thickness (80 / 160 / 250 gsm) for makers & cardstock book spines
  const paperWeightLabel = el('div', 'f-field-sublabel');
  const paperWeightRow = el('div', 'f-choice-row f-choice-row-3');
  const btnPaper80 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'print-weight-80',
  });
  const btnPaper160 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'print-weight-160',
  });
  const btnPaper250 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'print-weight-250',
  });
  btnPaper80.addEventListener('click', () => callbacks.onSetPaperStock?.('office-80'));
  btnPaper160.addEventListener('click', () => callbacks.onSetPaperStock?.('school-160'));
  btnPaper250.addEventListener('click', () => callbacks.onSetPaperStock?.('cardstock-250'));
  paperWeightRow.append(btnPaper80, btnPaper160, btnPaper250);

  const copierLabel = el('label', 'f-pro-toggle-row');
  const copierInput = el('input', 'f-pro-checkbox', { type: 'checkbox' });
  const copierSpan = el('span');
  copierInput.addEventListener('change', () => callbacks.onToggleCopierMargin(copierInput.checked));
  copierLabel.append(copierInput, copierSpan);

  const cricutRow = el('div', 'f-pro-export-btns');
  const btnCricutSvg = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'craft-pro-btn-cricut-svg',
  });
  const btnCricutZip = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'craft-pro-btn-cricut-zip',
  });
  btnCricutSvg.addEventListener('click', () => callbacks.onDownloadCricutSvg());
  btnCricutZip.addEventListener('click', () => callbacks.onDownloadCricutZip());
  cricutRow.append(btnCricutSvg, btnCricutZip);

  exportSection.append(
    exportHeading,
    foldGuideLabel,
    foldGuideRow,
    foldGuideHelper,
    paperWeightLabel,
    paperWeightRow,
    copierLabel,
    cricutRow,
  );

  body.append(geomSection, overlaysSection, exportSection);
  root.append(header, body);

  let currentObjectId: string | null = null;
  let lastGeomSignature = '';

  btnSnapSafe.addEventListener('click', () => {
    if (currentObjectId) {
      callbacks.onSnapSafe(currentObjectId);
    }
  });

  function createNumberRow(
    label: string,
    unit: string,
    value: number,
    min: number,
    max: number,
    step: number,
    onChange: (next: number) => void,
  ): HTMLElement {
    const row = el('label', 'f-pro-num-row');
    const top = el('div', 'f-pro-num-top');
    const nameEl = el('span');
    nameEl.textContent = label;
    const valEl = el('strong');
    valEl.textContent = `${Number(value.toFixed(1))} ${unit}`;
    top.append(nameEl, valEl);

    const input = el('input', 'f-pro-range', {
      type: 'range',
      min: String(min),
      max: String(max),
      step: String(step),
      value: String(value),
    });
    input.addEventListener('input', () => {
      const next = Number(input.value);
      valEl.textContent = `${Number(next.toFixed(1))} ${unit}`;
      onChange(next);
    });
    row.append(top, input);
    return row;
  }

  function renderGeometryControls(state: StudioAppState): void {
    const loc = state.locale;
    const sel = state.selection;
    const placedObj =
      sel?.kind === 'object' ? state.document.objects.find((o) => o.id === sel.id) : undefined;
    const mech: PopUpMechanism | undefined = placedObj
      ? state.compiled.mechanisms.find((m) => m.id === placedObj.id)
      : undefined;
    const standee =
      sel?.kind === 'standee' ? state.document.standees.find((s) => s.id === sel.id) : undefined;

    currentObjectId = placedObj?.id ?? null;
    btnSnapSafe.disabled = !placedObj;

    const sig = [
      loc,
      sel?.kind ?? 'none',
      sel?.id ?? 'none',
      placedObj?.scale ?? standee?.scale ?? 1,
      JSON.stringify(placedObj?.mechanismOverrides ?? null),
      mech?.kind ?? 'none',
    ].join('|');

    if (sig === lastGeomSignature) {
      return;
    }
    lastGeomSignature = sig;
    geomContent.innerHTML = '';

    if (!placedObj && !standee) {
      const empty = el('p', 'f-pro-empty');
      empty.textContent = t(loc, 'craftProNoSelection');
      geomContent.append(empty);
      return;
    }

    if (standee) {
      const badge = el('div', 'f-pro-badge');
      badge.textContent = 'a-frame standee';
      geomContent.append(badge);
      geomContent.append(
        createNumberRow('Scale', '×', standee.scale, 0.65, 1.35, 0.05, (v) =>
          callbacks.onSetProScale(v),
        ),
      );
      return;
    }

    if (!placedObj || !mech) {
      return;
    }

    const badge = el('div', 'f-pro-badge');
    badge.textContent = mech.kind;
    geomContent.append(badge);

    // Wider Craft Pro scale [0.65, 1.35]
    geomContent.append(
      createNumberRow('Scale', '×', placedObj.scale, 0.65, 1.35, 0.05, (v) =>
        callbacks.onSetProScale(v),
      ),
    );

    const ov = placedObj.mechanismOverrides ?? {};

    if (mech.kind === 'parallel-stage') {
      const ps: ParallelStageMechanism = mech;
      const halfD = state.document.stage.heightMm / 2;
      geomContent.append(
        createNumberRow('widthMm', 'mm', ov.widthMm ?? ps.widthMm, 20, 140, 1, (v) =>
          callbacks.onPatchOverrides(placedObj.id, { widthMm: v }),
        ),
        createNumberRow(
          'frontOffsetMm',
          'mm',
          ov.frontOffsetMm ?? ps.frontOffsetMm,
          8,
          Math.max(20, halfD - 12),
          1,
          (v) => callbacks.onPatchOverrides(placedObj.id, { frontOffsetMm: v }),
        ),
        createNumberRow(
          'backOffsetMm',
          'mm',
          ov.backOffsetMm ?? ps.backOffsetMm,
          8,
          Math.max(20, halfD - 12),
          1,
          (v) => callbacks.onPatchOverrides(placedObj.id, { backOffsetMm: v }),
        ),
        createNumberRow(
          'riserLengthMm',
          'mm',
          ov.riserLengthMm ?? ps.riserLengthMm,
          14,
          Math.max(28, halfD - 8),
          1,
          (v) => callbacks.onPatchOverrides(placedObj.id, { riserLengthMm: v }),
        ),
        createNumberRow(
          'deckLengthMm',
          'mm',
          ov.deckLengthMm ?? ps.deckLengthMm,
          10,
          Math.max(24, halfD - 10),
          1,
          (v) => callbacks.onPatchOverrides(placedObj.id, { deckLengthMm: v }),
        ),
      );

      // tabPlacement toggle
      const tabLbl = el('div', 'f-field-sublabel');
      tabLbl.textContent = t(loc, 'craftProTabPlacementLabel');
      const tabRow = el('div', 'f-choice-row');
      const currentPlacement: StageTabPlacement = ov.tabPlacement ?? ps.tabPlacement ?? 'inward';
      const btnIn = el('button', 'f-choice-btn', {
        type: 'button',
        'aria-pressed': String(currentPlacement === 'inward'),
      });
      btnIn.textContent = t(loc, 'craftProTabInward');
      btnIn.classList.toggle('is-active', currentPlacement === 'inward');
      btnIn.addEventListener('click', () =>
        callbacks.onPatchOverrides(placedObj.id, { tabPlacement: 'inward' }),
      );
      const btnOut = el('button', 'f-choice-btn', {
        type: 'button',
        'aria-pressed': String(currentPlacement === 'outward'),
      });
      btnOut.textContent = t(loc, 'craftProTabOutward');
      btnOut.classList.toggle('is-active', currentPlacement === 'outward');
      btnOut.addEventListener('click', () =>
        callbacks.onPatchOverrides(placedObj.id, { tabPlacement: 'outward' }),
      );
      tabRow.append(btnIn, btnOut);
      geomContent.append(tabLbl, tabRow);
    } else if (mech.kind === 'v-fold') {
      const vf: VFoldMechanism = mech;
      geomContent.append(
        createNumberRow('frontAngleDeg', '°', ov.frontAngleDeg ?? vf.frontAngleDeg, 25, 70, 1, (v) =>
          callbacks.onPatchOverrides(placedObj.id, { frontAngleDeg: v, backAngleDeg: v }),
        ),
        createNumberRow('ridgeLengthMm', 'mm', ov.ridgeLengthMm ?? vf.ridgeLengthMm, 18, 62, 1, (v) =>
          callbacks.onPatchOverrides(placedObj.id, { ridgeLengthMm: v }),
        ),
      );
    } else if (mech.kind === 'cross-bridge') {
      geomContent.append(
        createNumberRow('riserLengthMm', 'mm', ov.riserLengthMm ?? mech.heightMm, 18, 48, 1, (v) =>
          callbacks.onPatchOverrides(placedObj.id, { riserLengthMm: v }),
        ),
      );
    }
  }

  function update(state: StudioAppState): void {
    root.classList.toggle('hidden', !state.craftProOpen);
    backdropRoot.classList.toggle('hidden', !state.craftProOpen);
    if (!state.craftProOpen) {
      return;
    }

    const loc = state.locale;
    titleEl.textContent = t(loc, 'craftProTitle');
    subtitleEl.textContent = t(loc, 'craftProSubtitle');
    geomHeading.textContent = t(loc, 'craftProGeometryHeading');
    btnSnapSafe.textContent = t(loc, 'craftProSnapSafeAction');

    overlaysHeading.textContent = t(loc, 'craftProOverlaysHeading');
    tTabs.span.textContent = t(loc, 'craftProOverlayTabs');
    tFolds.span.textContent = t(loc, 'craftProOverlayFolds');
    tClear.span.textContent = t(loc, 'craftProOverlayClearance');
    tGrid.span.textContent = t(loc, 'craftProOverlayGrid');
    tOrbit.span.textContent = t(loc, 'craftProOverlayBackOrbit');

    tTabs.input.checked = state.debugOverlays.showGlueTabs;
    tFolds.input.checked = state.debugOverlays.showFoldLines;
    tClear.input.checked = state.debugOverlays.showClearanceBoxes;
    tGrid.input.checked = state.debugOverlays.showCuttingMatGrid;
    tOrbit.input.checked = state.debugOverlays.unlockBackOrbit;

    exportHeading.textContent = t(loc, 'craftProExportHeading');
    foldGuideLabel.textContent = t(loc, 'craftProFoldGuidesLabel');
    const activeFoldGuideStyle: FoldGuideStyle = state.document.print.foldGuideStyle ?? 'clean';
    btnGuidesClean.textContent = t(loc, 'craftProFoldGuidesClean');
    btnGuidesMargin.textContent = t(loc, 'craftProFoldGuidesMarginTicks');
    btnGuidesOnPiece.textContent = t(loc, 'craftProFoldGuidesOnPiece');
    foldGuideHelper.textContent = t(loc, 'craftProFoldGuidesHelper');

    btnGuidesClean.classList.toggle('is-active', activeFoldGuideStyle === 'clean');
    btnGuidesMargin.classList.toggle('is-active', activeFoldGuideStyle === 'margin-ticks');
    btnGuidesOnPiece.classList.toggle('is-active', activeFoldGuideStyle === 'on-piece');
    btnGuidesClean.setAttribute('aria-pressed', String(activeFoldGuideStyle === 'clean'));
    btnGuidesMargin.setAttribute('aria-pressed', String(activeFoldGuideStyle === 'margin-ticks'));
    btnGuidesOnPiece.setAttribute('aria-pressed', String(activeFoldGuideStyle === 'on-piece'));

    paperWeightLabel.textContent = t(loc, 'printPaperWeightLabel');
    btnPaper80.textContent = loc === 'de' ? '80 g/m²' : '80 gsm';
    btnPaper160.textContent = loc === 'de' ? '160 g/m²' : '160 gsm';
    btnPaper250.textContent = loc === 'de' ? '250 g/m²' : '250 gsm';
    const curPaper = state.document.stage.paperStockId;
    btnPaper80.classList.toggle('is-active', curPaper === 'office-80');
    btnPaper160.classList.toggle('is-active', curPaper === 'school-160');
    btnPaper250.classList.toggle('is-active', curPaper === 'cardstock-250');
    btnPaper80.setAttribute('aria-pressed', String(curPaper === 'office-80'));
    btnPaper160.setAttribute('aria-pressed', String(curPaper === 'school-160'));
    btnPaper250.setAttribute('aria-pressed', String(curPaper === 'cardstock-250'));

    copierSpan.textContent = t(loc, 'craftProCopierMarginLabel');
    copierInput.checked = state.document.print.marginMm >= SCISSORS_SAFE_CONSTANTS.COPIER_SAFE_MARGIN_MM;

    btnCricutSvg.textContent = t(loc, 'craftProDownloadCricutSvg');
    btnCricutZip.textContent = t(loc, 'craftProDownloadCricutZip');

    renderGeometryControls(state);
  }

  return { root, backdropRoot, update };
}
