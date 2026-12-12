/**
 * Foldorio v2.0 Calm, Phone-First Print Studio Component:
 * - Zero build-minute clutter and zero intimidating paper-weight decision in the primary flow
 *   (works out-of-the-box on regular 80 g/m² home printer paper through 250 g/m² cardstock;
 *    exact paper thickness lives in Craft Pro and inside the optional Book Spine Cover toggle).
 * - Phone (< 900px): Clean `Options | Preview` sub-tabs + sticky bottom `[Download PDF] [Print]` bar.
 * - Desktop (>= 900px): Spacious 65/35 live 1:1 Cut-Out & Fold-Guide preview + calm controls rail.
 * - Secondary / Classroom Pack tools tucked neatly into a collapsible "More & Classroom Tools" accordion.
 */

import type * as FoldGuideExportModule from '../../core/export/foldGuide.ts';
import type * as SvgExportModule from '../../core/export/svg.ts';
import type {
  ExportOptions,
  PageSizeId,
  PaperStockId,
  PrintColorMode,
  PrintSheetSelection,
} from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

type PreviewTabFilter = 'all' | 'cutouts' | 'fold-guide';
type PhonePrintPane = 'options' | 'preview';

let svgExportModulePromise: Promise<typeof SvgExportModule> | null = null;
function loadSvgExportModule(): Promise<typeof SvgExportModule> {
  if (!svgExportModulePromise) {
    svgExportModulePromise = import('../../core/export/svg.ts').catch((err) => {
      svgExportModulePromise = null;
      throw err;
    });
  }
  return svgExportModulePromise;
}

let foldGuideExportModulePromise: Promise<typeof FoldGuideExportModule> | null = null;
function loadFoldGuideExportModule(): Promise<typeof FoldGuideExportModule> {
  if (!foldGuideExportModulePromise) {
    foldGuideExportModulePromise = import('../../core/export/foldGuide.ts').catch((err) => {
      foldGuideExportModulePromise = null;
      throw err;
    });
  }
  return foldGuideExportModulePromise;
}

export interface PrintViewCallbacks {
  readonly onSetColorMode: (mode: PrintColorMode) => void;
  readonly onSetPageSize: (size: PageSizeId) => void;
  readonly onSetPaperStock: (stock: PaperStockId) => void;
  readonly onToggleAttributionFooter?: (enabled: boolean) => void;
  readonly onDownloadPdf: (selection: PrintSheetSelection) => void;
  readonly onDownloadBookPdf: (includeCoverSheet: boolean, includeFoldGuide: boolean) => void;
  readonly onPrintNow: (selection: PrintSheetSelection) => void;
  readonly onOpenBatchModal: () => void;
  readonly onSelectBookSpread?: (spreadIndex: number) => void;
}

export interface PrintViewComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
}

export function createPrintView(callbacks: PrintViewCallbacks): PrintViewComponent {
  let previewFilter: PreviewTabFilter = 'all';
  let phonePane: PhonePrintPane = 'options';
  let includeCutouts = true;
  let includeFoldGuide = true;
  let foldGuidePageCount = 1;
  let cutoutPageCount = 1;
  let includeCoverSheet = true;
  let includeBookFoldGuide = true;
  let lastState: StudioAppState | null = null;

  const root = el('section', 'f-print-view hidden', {
    'data-testid': 'print-sheet-view',
    'data-phone-pane': 'options',
  });

  // Phone-only top segmented switcher (Options | Preview) so users never scroll past 2 huge sheets
  const phoneSwitcherBar = el('div', 'f-print-phone-switcher-bar');
  const phoneSwitcher = el('div', 'f-print-phone-switcher', {
    role: 'tablist',
    'data-testid': 'print-phone-switcher',
  });
  const btnPhoneOptions = el('button', 'f-print-phone-tab is-active', {
    type: 'button',
    role: 'tab',
    'aria-selected': 'true',
    'data-testid': 'print-mobile-tab-options',
  });
  const btnPhonePreview = el('button', 'f-print-phone-tab', {
    type: 'button',
    role: 'tab',
    'aria-selected': 'false',
    'data-testid': 'print-mobile-tab-preview',
  });
  phoneSwitcher.append(btnPhoneOptions, btnPhonePreview);
  phoneSwitcherBar.append(phoneSwitcher);

  const setPhonePane = (pane: PhonePrintPane): void => {
    phonePane = pane;
    root.dataset.phonePane = pane;
    btnPhoneOptions.classList.toggle('is-active', pane === 'options');
    btnPhonePreview.classList.toggle('is-active', pane === 'preview');
    btnPhoneOptions.setAttribute('aria-selected', String(pane === 'options'));
    btnPhonePreview.setAttribute('aria-selected', String(pane === 'preview'));
  };

  btnPhoneOptions.addEventListener('click', () => setPhonePane('options'));
  btnPhonePreview.addEventListener('click', () => setPhonePane('preview'));

  // Main split container (Desktop: 65/35 row; Phone: active tab pane)
  const splitBody = el('div', 'f-print-split-body');

  // Left/Center: Sheet Preview Area
  const previewPane = el('div', 'f-print-preview-pane');
  const previewToolbar = el('div', 'f-print-preview-toolbar');

  const previewTypeSwitcher = el('div', 'f-print-preview-switcher', {
    role: 'tablist',
    'aria-label': 'Sheet preview filter',
    'data-testid': 'print-preview-switcher',
  });
  const btnPreviewAll = el('button', 'f-chip-btn f-preview-tab-btn', {
    type: 'button',
    role: 'tab',
    'data-testid': 'print-preview-tab-all',
  });
  const btnPreviewCutouts = el('button', 'f-chip-btn f-preview-tab-btn', {
    type: 'button',
    role: 'tab',
    'data-testid': 'print-preview-tab-cutouts',
  });
  const btnPreviewFoldGuide = el('button', 'f-chip-btn f-preview-tab-btn', {
    type: 'button',
    role: 'tab',
    'data-testid': 'print-preview-tab-fold-guide',
  });
  previewTypeSwitcher.append(btnPreviewAll, btnPreviewCutouts, btnPreviewFoldGuide);

  const spreadTabs = el('div', 'f-sheet-tabs hidden');
  const sheetTabs = el('div', 'f-sheet-tabs');
  const actualSizeNote = el('span', 'f-actual-size-note');
  previewToolbar.append(previewTypeSwitcher, spreadTabs, sheetTabs, actualSizeNote);

  const previewContainer = el('div', 'f-print-preview-container', {
    'data-testid': 'print-preview-container',
    'data-print-selection': 'combined',
  });
  previewPane.append(previewToolbar, previewContainer);

  // Right: Calm Controls Sidebar
  const controlsPane = el('aside', 'f-print-controls');
  const controlsScroll = el('div', 'f-print-controls-scroll');

  // Finished 90° 3D Preview Card
  const preview3dSection = el('div', 'f-print-section f-print-3d-card hidden', {
    'data-testid': 'print-3d-preview-card',
  });
  const preview3dHeader = el('div', 'f-print-3d-header');
  const preview3dHeading = el('h3', 'f-section-label');
  const preview3dBadge = el('span', 'f-print-3d-badge');
  preview3dBadge.textContent = '90°';
  preview3dHeader.append(preview3dHeading, preview3dBadge);
  const preview3dFrame = el('div', 'f-print-3d-frame');
  const preview3dImg = el('img', 'f-print-3d-img', {
    alt: 'Finished 3D Pop-Up Scene Preview',
    'data-testid': 'print-3d-preview-img',
  });
  preview3dFrame.append(preview3dImg);
  const preview3dCaption = el('p', 'f-print-3d-caption');
  preview3dSection.append(preview3dHeader, preview3dFrame, preview3dCaption);

  // Print Style (Color vs Coloring Page B&W)
  const styleSection = el('div', 'f-print-section');
  const styleHeading = el('h3', 'f-section-label');
  const modeGrid = el('div', 'f-print-mode-grid');

  const btnModeColor = el('button', 'f-mode-card', {
    type: 'button',
    'data-testid': 'print-mode-color',
  });
  btnModeColor.innerHTML = `
    <div class="f-mode-swatch f-mode-swatch-color" aria-hidden="true">
      <span></span><span></span><span></span>
    </div>
    <strong class="f-mode-title"></strong>
    <span class="f-mode-desc"></span>
  `;
  btnModeColor.addEventListener('click', () => callbacks.onSetColorMode('color'));

  const btnModeColoring = el('button', 'f-mode-card', {
    type: 'button',
    'data-testid': 'print-mode-coloring',
  });
  btnModeColoring.innerHTML = `
    <div class="f-mode-swatch f-mode-swatch-bw" aria-hidden="true">
      <svg viewBox="0 0 40 24" width="40" height="24"><rect x="2" y="2" width="36" height="20" rx="3" fill="#ffffff" stroke="#25292e" stroke-width="1.8"/><polygon points="8,18 20,6 32,18" fill="#ffffff" stroke="#25292e" stroke-width="1.5"/></svg>
    </div>
    <strong class="f-mode-title"></strong>
    <span class="f-mode-desc"></span>
  `;
  btnModeColoring.addEventListener('click', () => callbacks.onSetColorMode('coloring-page'));
  modeGrid.append(btnModeColor, btnModeColoring);
  styleSection.append(styleHeading, modeGrid);

  // Paper Size (A4 / US Letter) + calm home-printer reassurance note (ZERO intimidating weight picker!)
  const sizeSection = el('div', 'f-print-section');
  const sizeHeading = el('h3', 'f-section-label');
  const sizeRow = el('div', 'f-choice-row');
  const btnA4 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'print-size-a4',
  });
  btnA4.textContent = 'A4 (210 × 297 mm)';
  const btnLetter = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'print-size-letter',
  });
  btnLetter.textContent = 'US Letter (8.5 × 11 in)';
  btnA4.addEventListener('click', () => callbacks.onSetPageSize('A4'));
  btnLetter.addEventListener('click', () => callbacks.onSetPageSize('LETTER'));
  sizeRow.append(btnA4, btnLetter);
  const paperAnyTip = el('p', 'f-print-paper-tip', { 'data-testid': 'print-paper-any-tip' });
  sizeSection.append(sizeHeading, sizeRow, paperAnyTip);

  // Independent Cut-Out & Fold-Guide Sheet Toggle Rows + Quick [ PDF ]
  const sheetsSection = el('div', 'f-print-section f-print-sheets-card', {
    'data-testid': 'print-sheets-selection',
  });
  const sheetsHeading = el('h3', 'f-section-label');

  // Row 1: Cut-Out Sheets
  const cutoutsRow = el('div', 'f-print-sheet-toggle-row', {
    'data-testid': 'print-toggle-row-cutouts',
  });
  const cutoutsLabel = el('label', 'f-print-sheet-toggle-label');
  const cutoutsCheckbox = el('input', 'f-pro-checkbox f-print-sheet-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'print-toggle-cutouts',
  });
  const cutoutsTextWrap = el('span', 'f-print-sheet-toggle-text');
  const cutoutsTitleRow = el('span', 'f-print-sheet-title-row');
  const cutoutsTitle = el('strong', 'f-print-sheet-title');
  const cutoutsCountBadge = el('span', 'f-print-sheet-badge', {
    'data-testid': 'print-cutouts-sheet-badge',
  });
  cutoutsTitleRow.append(cutoutsTitle, cutoutsCountBadge);
  const cutoutsHint = el('span', 'f-print-sheet-hint');
  cutoutsTextWrap.append(cutoutsTitleRow, cutoutsHint);
  cutoutsLabel.append(cutoutsCheckbox, cutoutsTextWrap);

  const btnQuickCutoutsPdf = el('button', 'f-btn f-btn-outline f-print-quick-pdf-btn', {
    type: 'button',
    'data-testid': 'print-quick-cutouts-pdf',
  });
  btnQuickCutoutsPdf.addEventListener('click', () => callbacks.onDownloadPdf('cutouts-only'));
  cutoutsRow.append(cutoutsLabel, btnQuickCutoutsPdf);

  // Row 2: Fold-Guide Sheet
  const foldGuideRow = el('div', 'f-print-sheet-toggle-row', {
    'data-testid': 'print-toggle-row-fold-guide',
  });
  const foldGuideLabel = el('label', 'f-print-sheet-toggle-label');
  const foldGuideCheckbox = el('input', 'f-pro-checkbox f-print-sheet-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'print-toggle-fold-guide',
  });
  const foldGuideTextWrap = el('span', 'f-print-sheet-toggle-text');
  const foldGuideTitleRow = el('span', 'f-print-sheet-title-row');
  const foldGuideTitle = el('strong', 'f-print-sheet-title');
  const foldGuideCountBadge = el('span', 'f-print-sheet-badge f-print-sheet-badge-bw', {
    'data-testid': 'print-fold-guide-sheet-badge',
  });
  foldGuideTitleRow.append(foldGuideTitle, foldGuideCountBadge);
  const foldGuideHint = el('span', 'f-print-sheet-hint');
  foldGuideTextWrap.append(foldGuideTitleRow, foldGuideHint);
  foldGuideLabel.append(foldGuideCheckbox, foldGuideTextWrap);

  const btnQuickFoldGuidePdf = el('button', 'f-btn f-btn-outline f-print-quick-pdf-btn', {
    type: 'button',
    'data-testid': 'print-quick-fold-guide-pdf',
  });
  btnQuickFoldGuidePdf.addEventListener('click', () => {
    if (foldGuidePageCount > 0) {
      callbacks.onDownloadPdf('fold-guide-only');
    }
  });
  foldGuideRow.append(foldGuideLabel, btnQuickFoldGuidePdf);

  const noSheetsHint = el('p', 'f-print-no-sheets-hint hidden', {
    'data-testid': 'print-no-sheets-hint',
    role: 'status',
  });

  sheetsSection.append(sheetsHeading, cutoutsRow, foldGuideRow, noSheetsHint);

  // Multi-Scene Set & Optional Pop-Up Book Binding Card (only visible when >1 scene exists)
  const bookSection = el('div', 'f-print-section f-book-print-card hidden', {
    'data-testid': 'book-print-section',
  });
  const bookHeading = el('h3', 'f-section-label f-book-print-heading');
  const bookDesc = el('p', 'f-batch-card-desc');
  const bookSummaryBadge = el('div', 'f-book-print-summary', {
    'data-testid': 'book-print-summary',
  });
  const bookCoverToggleLabel = el('label', 'f-pro-toggle-row');
  const bookCoverCheckbox = el('input', 'f-pro-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'book-include-cover-checkbox',
  });
  const bookCoverToggleText = el('span');
  bookCoverToggleLabel.append(bookCoverCheckbox, bookCoverToggleText);

  // Optional Spine Paper Weight (ONLY shown when binding a Pop-Up Book cover, where spine gusset width changes!)
  const spineWeightBox = el('div', 'f-spine-weight-box');
  const spineWeightLabel = el('div', 'f-field-sublabel');
  const spineWeightRow = el('div', 'f-choice-row f-choice-row-3');
  const btnSpine80 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'book-spine-weight-80',
  });
  const btnSpine160 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'book-spine-weight-160',
  });
  const btnSpine250 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'book-spine-weight-250',
  });
  btnSpine80.addEventListener('click', () => callbacks.onSetPaperStock('office-80'));
  btnSpine160.addEventListener('click', () => callbacks.onSetPaperStock('school-160'));
  btnSpine250.addEventListener('click', () => callbacks.onSetPaperStock('cardstock-250'));
  spineWeightRow.append(btnSpine80, btnSpine160, btnSpine250);
  spineWeightBox.append(spineWeightLabel, spineWeightRow);

  const bookFoldGuideToggleLabel = el('label', 'f-pro-toggle-row');
  const bookFoldGuideCheckbox = el('input', 'f-pro-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'book-include-fold-guide',
  });
  const bookFoldGuideToggleText = el('span');
  bookFoldGuideToggleLabel.append(bookFoldGuideCheckbox, bookFoldGuideToggleText);

  const btnDownloadBookPdf = el('button', 'f-btn f-btn-primary f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-download-book-pdf',
  });
  btnDownloadBookPdf.addEventListener('click', () =>
    callbacks.onDownloadBookPdf(includeCoverSheet, includeBookFoldGuide),
  );
  bookSection.append(
    bookHeading,
    bookDesc,
    bookSummaryBadge,
    bookCoverToggleLabel,
    spineWeightBox,
    bookFoldGuideToggleLabel,
    btnDownloadBookPdf,
  );

  // Collapsible "More & Classroom Tools" Accordion (Desk Tools + QR Footer + Teacher Batch Pack)
  const moreDetails = el('details', 'f-print-more-details', {
    'data-testid': 'print-more-accordion',
  });
  const moreSummary = el('summary', 'f-print-more-summary');
  const moreBody = el('div', 'f-print-more-body');

  // Calm Sheet Summary & Desk Tools Checklist (zero build minutes!)
  const toolsSection = el('div', 'f-print-tools-card');
  const budgetSummary = el('div', 'f-print-budget-summary');
  const toolsHeading = el('h3', 'f-section-label');
  const toolsList = el('ul', 'f-tools-list');
  toolsSection.append(budgetSummary, toolsHeading, toolsList);

  // Subtle QR attribution footer toggle
  const attrRow = el('label', 'f-pro-toggle-row f-print-attr-row');
  const attrCheckbox = el('input', 'f-pro-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'print-toggle-attribution',
  });
  const attrTextWrap = el('span', 'f-print-sheet-toggle-text');
  const attrTitle = el('strong', 'f-print-sheet-title');
  const attrHint = el('span', 'f-print-sheet-hint');
  attrTextWrap.append(attrTitle, attrHint);
  attrRow.append(attrCheckbox, attrTextWrap);
  attrCheckbox.addEventListener('change', () => {
    callbacks.onToggleAttributionFooter?.(attrCheckbox.checked);
  });

  // Classroom Pack (Teachers) Card
  const batchSection = el('div', 'f-batch-card');
  const batchHeading = el('h3', 'f-section-label');
  const batchDesc = el('p', 'f-batch-card-desc');
  const btnOpenBatch = el('button', 'f-btn f-btn-outline f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-open-batch-modal',
  });
  btnOpenBatch.addEventListener('click', () => callbacks.onOpenBatchModal());
  batchSection.append(batchHeading, batchDesc, btnOpenBatch);

  moreBody.append(toolsSection, attrRow, batchSection);
  moreDetails.append(moreSummary, moreBody);

  controlsScroll.append(
    preview3dSection,
    bookSection,
    styleSection,
    sizeSection,
    sheetsSection,
    moreDetails,
  );

  // Sticky One-Thumb Primary Actions Footer (always reachable at bottom of controls on desktop AND fixed at bottom on phone!)
  const actionsSection = el('div', 'f-print-actions f-print-sticky-actions');
  const btnDownloadPdf = el('button', 'f-btn f-btn-primary f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-download-pdf',
  });
  const btnPrintNow = el('button', 'f-btn f-btn-outline f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-print-now',
  });
  btnDownloadPdf.addEventListener('click', () => {
    const selection = getSelectedSheetSelection();
    if (selection) {
      callbacks.onDownloadPdf(selection);
    }
  });
  btnPrintNow.addEventListener('click', () => {
    const selection = getSelectedSheetSelection();
    if (selection) {
      callbacks.onPrintNow(selection);
    }
  });
  actionsSection.append(btnDownloadPdf, btnPrintNow);

  controlsPane.append(controlsScroll);
  splitBody.append(previewPane, controlsPane);
  root.append(phoneSwitcherBar, splitBody, actionsSection);

  function getSelectedSheetSelection(): PrintSheetSelection | null {
    const effectiveFoldGuide = includeFoldGuide && foldGuidePageCount > 0;
    if (includeCutouts && effectiveFoldGuide) {
      return 'combined';
    }
    if (includeCutouts) {
      return 'cutouts-only';
    }
    if (effectiveFoldGuide) {
      return 'fold-guide-only';
    }
    return null;
  }

  function syncPreviewFilterUI(): void {
    const tabs: readonly [HTMLButtonElement, PreviewTabFilter][] = [
      [btnPreviewAll, 'all'],
      [btnPreviewCutouts, 'cutouts'],
      [btnPreviewFoldGuide, 'fold-guide'],
    ];
    for (const [btn, id] of tabs) {
      const active = previewFilter === id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    }

    const cards = Array.from(previewContainer.querySelectorAll<HTMLElement>('.f-svg-sheet-card'));
    for (const card of cards) {
      const kind = card.dataset.sheetKind;
      const hiddenOnScreen =
        (previewFilter === 'cutouts' && kind !== 'cutout') ||
        (previewFilter === 'fold-guide' && kind !== 'fold-guide');
      card.classList.toggle('is-preview-hidden', hiddenOnScreen);
    }

    const emptyNotice = previewContainer.querySelector<HTMLElement>('[data-testid="print-fold-guide-empty"]');
    if (emptyNotice) {
      emptyNotice.classList.toggle('is-preview-hidden', previewFilter !== 'fold-guide');
    }

    syncSheetJumpTabs();
  }

  function syncSheetJumpTabs(): void {
    sheetTabs.innerHTML = '';
    const loc = lastState?.locale ?? 'en';
    const visibleCards = Array.from(
      previewContainer.querySelectorAll<HTMLElement>('.f-svg-sheet-card:not(.is-preview-hidden)'),
    );
    if (visibleCards.length <= 1) {
      sheetTabs.classList.add('hidden');
      return;
    }
    sheetTabs.classList.remove('hidden');
    visibleCards.forEach((card, idx) => {
      const tabBtn = el('button', 'f-chip-btn', {
        type: 'button',
        'aria-pressed': String(idx === 0),
      });
      const kind = card.dataset.sheetKind;
      const num = card.dataset.sheetNumber ?? String(idx + 1);
      tabBtn.textContent =
        kind === 'fold-guide'
          ? `${t(loc, 'printToggleFoldGuideTitle')} ${num}`
          : `${t(loc, 'budgetSheetSingular')} ${num}`;
      tabBtn.classList.toggle('is-active', idx === 0);
      tabBtn.addEventListener('click', () => {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        sheetTabs.querySelectorAll('.f-chip-btn').forEach((b, i) => {
          b.classList.toggle('is-active', i === idx);
          b.setAttribute('aria-pressed', String(i === idx));
        });
      });
      sheetTabs.append(tabBtn);
    });
  }

  function syncSelectionControls(state: StudioAppState): void {
    const loc = state.locale;
    const hasFoldGuide = foldGuidePageCount > 0;
    const selection = getSelectedSheetSelection();
    previewContainer.dataset.printSelection = selection ?? 'none';

    const totalVisibleSheets = cutoutPageCount + foldGuidePageCount;
    btnPhoneOptions.textContent = t(loc, 'printPhoneTabOptions');
    btnPhonePreview.textContent = `${t(loc, 'printPhoneTabPreview')} (${totalVisibleSheets})`;

    cutoutsCheckbox.checked = includeCutouts;
    foldGuideCheckbox.checked = hasFoldGuide && includeFoldGuide;
    foldGuideCheckbox.disabled = !hasFoldGuide;
    btnQuickFoldGuidePdf.disabled = !hasFoldGuide;
    cutoutsRow.classList.toggle('is-selected', includeCutouts);
    foldGuideRow.classList.toggle('is-selected', hasFoldGuide && includeFoldGuide);
    foldGuideRow.classList.toggle('is-disabled', !hasFoldGuide);

    sheetsHeading.textContent = t(loc, 'printSheetsHeading');
    cutoutsTitle.textContent = t(loc, 'printToggleCutoutsTitle');
    cutoutsHint.textContent = t(loc, 'printToggleCutoutsHint');
    const cutoutWord =
      cutoutPageCount === 1 ? t(loc, 'budgetSheetSingular') : t(loc, 'budgetSheetPlural');
    cutoutsCountBadge.textContent = `${cutoutPageCount} ${cutoutWord}`;

    foldGuideTitle.textContent = t(loc, 'printToggleFoldGuideTitle');
    foldGuideHint.textContent = hasFoldGuide
      ? t(loc, 'printToggleFoldGuideHint')
      : t(loc, 'printFoldGuideEmptyHint');
    foldGuideCountBadge.textContent =
      foldGuidePageCount === 0
        ? t(loc, 'printFoldGuideZeroSheetBadge')
        : foldGuidePageCount === 1
          ? t(loc, 'printFoldGuideOneSheetBadge')
          : t(loc, 'printFoldGuideMultiSheetBadge').replace('{count}', String(foldGuidePageCount));

    btnQuickCutoutsPdf.textContent = t(loc, 'printQuickPdfBtn');
    btnQuickCutoutsPdf.setAttribute('aria-label', t(loc, 'printQuickCutoutsPdfAria'));
    btnQuickCutoutsPdf.title = t(loc, 'printQuickCutoutsPdfAria');

    btnQuickFoldGuidePdf.textContent = t(loc, 'printQuickPdfBtn');
    btnQuickFoldGuidePdf.setAttribute('aria-label', t(loc, 'printQuickFoldGuidePdfAria'));
    btnQuickFoldGuidePdf.title = t(loc, 'printQuickFoldGuidePdfAria');

    if (selection === 'combined') {
      btnDownloadPdf.textContent = t(loc, 'printDownloadPdfCombined');
      btnPrintNow.textContent = t(loc, 'printNowCombined');
      btnDownloadPdf.disabled = false;
      btnPrintNow.disabled = false;
      noSheetsHint.classList.add('hidden');
    } else if (selection === 'cutouts-only') {
      btnDownloadPdf.textContent = t(loc, 'printDownloadPdfCutoutsOnly');
      btnPrintNow.textContent = t(loc, 'printNowCutoutsOnly');
      btnDownloadPdf.disabled = false;
      btnPrintNow.disabled = false;
      noSheetsHint.classList.add('hidden');
    } else if (selection === 'fold-guide-only') {
      btnDownloadPdf.textContent = t(loc, 'printDownloadPdfFoldGuideOnly');
      btnPrintNow.textContent = t(loc, 'printNowFoldGuideOnly');
      btnDownloadPdf.disabled = false;
      btnPrintNow.disabled = false;
      noSheetsHint.classList.add('hidden');
    } else {
      btnDownloadPdf.textContent = t(loc, 'printDownloadPdfNone');
      btnPrintNow.textContent = t(loc, 'printNow');
      btnDownloadPdf.disabled = true;
      btnPrintNow.disabled = true;
      noSheetsHint.textContent = t(loc, 'printNoSheetsSelected');
      noSheetsHint.classList.remove('hidden');
    }
  }

  function syncBookSummaryText(state: StudioAppState): void {
    const book = state.book;
    if (!book) {
      return;
    }
    const loc = state.locale;
    const spreadCount = state.bookBudget?.spreadCount ?? book.spreads.length;
    const spreadSheets = state.bookBudget
      ? state.bookBudget.spreadBudgets.reduce((sum, b) => sum + b.sheets, 0)
      : book.spreads.length;
    const totalSheets =
      spreadSheets + (includeCoverSheet ? 1 : 0) + (includeBookFoldGuide ? spreadCount : 0);
    bookSummaryBadge.textContent = t(loc, 'bookSheetSummary')
      .replace('{spreads}', String(spreadCount))
      .replace('{sheets}', String(totalSheets));
    spineWeightBox.classList.toggle('hidden', !includeCoverSheet);
  }

  btnPreviewAll.addEventListener('click', () => {
    previewFilter = 'all';
    syncPreviewFilterUI();
  });
  btnPreviewCutouts.addEventListener('click', () => {
    previewFilter = 'cutouts';
    syncPreviewFilterUI();
  });
  btnPreviewFoldGuide.addEventListener('click', () => {
    previewFilter = 'fold-guide';
    syncPreviewFilterUI();
  });

  cutoutsCheckbox.addEventListener('change', () => {
    includeCutouts = cutoutsCheckbox.checked;
    if (lastState) {
      syncSelectionControls(lastState);
    }
  });
  foldGuideCheckbox.addEventListener('change', () => {
    includeFoldGuide = foldGuideCheckbox.checked;
    if (lastState) {
      syncSelectionControls(lastState);
    }
  });

  bookCoverCheckbox.addEventListener('change', () => {
    includeCoverSheet = bookCoverCheckbox.checked;
    if (lastState) {
      syncBookSummaryText(lastState);
    }
  });
  bookFoldGuideCheckbox.addEventListener('change', () => {
    includeBookFoldGuide = bookFoldGuideCheckbox.checked;
    if (lastState) {
      syncBookSummaryText(lastState);
    }
  });

  let lastPreviewSignature = '';
  let previewRenderSeq = 0;

  function renderPreview(state: StudioAppState): void {
    const doc = state.document;
    const previewSig = state.printPreviewDataUrl
      ? `${state.printPreviewDataUrl.length}:${state.printPreviewDataUrl.slice(-16)}`
      : '';
    const sig = [
      doc.id,
      state.locale,
      doc.print.colorMode,
      doc.print.pageSize,
      doc.print.marginMm,
      doc.print.foldGuideStyle,
      doc.print.includeAttributionFooter ?? true,
      doc.stage.paperStockId,
      doc.stage.widthMm,
      doc.stage.heightMm,
      state.flatNet.sheets.length,
      state.flatNet.pieces.length,
      state.flatNet.totalTabs,
      previewSig,
      JSON.stringify(doc.caption ?? null),
      JSON.stringify(doc.objects),
      JSON.stringify(doc.standees),
      JSON.stringify(doc.decals),
      JSON.stringify(doc.customAssets?.map((a) => a.id) ?? []),
    ].join('|');

    if (sig === lastPreviewSignature) {
      return;
    }
    lastPreviewSignature = sig;
    const seq = ++previewRenderSeq;
    const compiled = state.compiled;
    const flatNet = state.flatNet;
    const locale = state.locale;
    const exportOpts: ExportOptions = {
      pageSize: doc.print.pageSize,
      colorMode: doc.print.colorMode,
      marginMm: doc.print.marginMm,
      includeCalibrationRuler: doc.print.includeCalibrationRuler,
      includeGlueOrderStrip: doc.print.includeGlueOrderStrip,
      includeAttributionFooter: doc.print.includeAttributionFooter ?? true,
      foldGuideStyle: doc.print.foldGuideStyle,
      locale,
      ...(state.printPreviewDataUrl ? { previewImageDataUrl: state.printPreviewDataUrl } : {}),
    };

    void Promise.all([loadSvgExportModule(), loadFoldGuideExportModule()]).then(
      ([svgMod, foldGuideMod]) => {
        if (seq !== previewRenderSeq) {
          return;
        }
        const cutoutPages = svgMod.exportPreviewSvgPages(compiled, flatNet, exportOpts);
        const foldGuidePages = foldGuideMod.exportFoldGuideSvgPages(compiled, flatNet, exportOpts);

        cutoutPageCount = Math.max(1, cutoutPages.length);
        foldGuidePageCount = foldGuidePages.length;

        previewContainer.innerHTML = '';

        // 1. Cut-Out Sheets (1:1 true scale)
        cutoutPages.forEach((page, idx) => {
          const isLastCutout = idx === cutoutPages.length - 1;
          const sheetCard = el(
            'article',
            `f-svg-sheet-card f-svg-sheet-card--cutout${isLastCutout ? ' is-last-cutout' : ''}`,
            {
              'data-sheet-kind': 'cutout',
              'data-sheet-number': String(idx + 1),
              'data-testid': `print-sheet-cutout-${idx + 1}`,
            },
          );
          const header = el('div', 'f-svg-sheet-label');
          const labelMain = el('span', 'f-svg-sheet-label-main');
          const sheetLabel = t(locale, 'printCutoutSheetLabel')
            .replace('{current}', String(idx + 1))
            .replace('{total}', String(cutoutPages.length));
          labelMain.textContent = `${sheetLabel} · ${doc.print.pageSize}`;
          header.append(labelMain);
          if ((doc.print.foldGuideStyle ?? 'clean') === 'clean') {
            const cueBadge = el('span', 'f-svg-sheet-cue');
            cueBadge.textContent = t(locale, 'printCleanCutoutHint');
            header.append(cueBadge);
          }
          const frame = el('div', 'f-svg-sheet-frame');
          frame.innerHTML = page.svg;
          sheetCard.append(header, frame);
          previewContainer.append(sheetCard);
        });

        // 2. Low-Ink Colored M/V Fold-Guide Sheet(s)
        if (foldGuidePages.length === 0) {
          const emptyCard = el('div', 'f-print-empty-guide', {
            'data-testid': 'print-fold-guide-empty',
            role: 'status',
          });
          emptyCard.textContent = t(locale, 'printFoldGuideEmptyHint');
          previewContainer.append(emptyCard);
        } else {
          foldGuidePages.forEach((page, idx) => {
            const isLastFoldGuide = idx === foldGuidePages.length - 1;
            const sheetCard = el(
              'article',
              `f-svg-sheet-card f-svg-sheet-card--fold-guide${isLastFoldGuide ? ' is-last-fold-guide' : ''}`,
              {
                'data-sheet-kind': 'fold-guide',
                'data-sheet-number': String(idx + 1),
                'data-testid': `print-sheet-fold-guide-${idx + 1}`,
              },
            );
            const header = el('div', 'f-svg-sheet-label f-svg-sheet-label--fold-guide');
            const labelMain = el('span', 'f-svg-sheet-label-main');
            const sheetLabel = t(locale, 'printFoldGuideSheetLabel')
              .replace('{current}', String(idx + 1))
              .replace('{total}', String(foldGuidePages.length));
            labelMain.textContent = `${sheetLabel} · ${doc.print.pageSize}`;
            const doNotCutBadge = el('span', 'f-svg-sheet-cue f-svg-sheet-cue-bw');
            doNotCutBadge.textContent = t(locale, 'printDoNotCutHint');
            header.append(labelMain, doNotCutBadge);
            const frame = el('div', 'f-svg-sheet-frame f-svg-sheet-frame--fold-guide');
            frame.innerHTML = page.svg;
            sheetCard.append(header, frame);
            previewContainer.append(sheetCard);
          });
        }

        syncPreviewFilterUI();
        if (lastState) {
          syncSelectionControls(lastState);
        }
      },
    );
  }

  function update(state: StudioAppState): void {
    const visible = state.activeTab === 'print';
    root.classList.toggle('hidden', !visible);
    if (!visible) {
      return;
    }

    lastState = state;
    const loc = state.locale;
    const doc = state.document;
    cutoutPageCount = Math.max(1, state.flatNet.sheets.length);
    const hasNonBasePieces = state.flatNet.pieces.some((p) => p.kind !== 'stage-base');
    if (!hasNonBasePieces) {
      foldGuidePageCount = 0;
    } else if (foldGuidePageCount === 0) {
      foldGuidePageCount = 1;
    }

    setPhonePane(phonePane);

    // Preview toolbar switcher labels
    btnPreviewAll.textContent = t(loc, 'printPreviewTabAll');
    btnPreviewCutouts.textContent = t(loc, 'printPreviewTabCutouts');
    const foldGuideBadgeSuffix =
      foldGuidePageCount === 0
        ? t(loc, 'printFoldGuideZeroSheetBadge')
        : foldGuidePageCount === 1
          ? t(loc, 'printFoldGuideOneSheetBadge')
          : t(loc, 'printFoldGuideMultiSheetBadge').replace('{count}', String(foldGuidePageCount));
    btnPreviewFoldGuide.textContent = `${t(loc, 'printPreviewTabFoldGuide')} (${foldGuideBadgeSuffix})`;
    syncPreviewFilterUI();

    // Finished 90° 3D Preview Card
    const has3dPreview = Boolean(state.printPreviewDataUrl);
    preview3dSection.classList.toggle('hidden', !has3dPreview);
    if (has3dPreview && state.printPreviewDataUrl) {
      preview3dHeading.textContent = t(loc, 'printPreview3dTitle');
      preview3dImg.alt = t(loc, 'printPreview3dTitle');
      if (preview3dImg.src !== state.printPreviewDataUrl) {
        preview3dImg.src = state.printPreviewDataUrl;
      }
      preview3dCaption.textContent = state.book
        ? t(loc, 'printPreview3dBookCaption')
        : t(loc, 'printPreview3dCaption');
    }

    // Multi-Scene / Optional Book Binding Section
    const book = state.book;
    bookSection.classList.toggle('hidden', !book);
    spreadTabs.classList.toggle('hidden', !book);
    if (book) {
      bookHeading.innerHTML = `${ICONS.book}<span>${t(loc, 'bookPrintHeading')}</span>`;
      bookDesc.textContent = t(loc, 'bookPrintDesc').replace(
        '{count}',
        String(book.spreads.length),
      );
      bookCoverCheckbox.checked = includeCoverSheet;
      bookCoverToggleText.textContent = t(loc, 'bookIncludeCoverSheet');
      bookFoldGuideCheckbox.checked = includeBookFoldGuide;
      bookFoldGuideToggleText.textContent = t(loc, 'bookIncludeFoldGuide');
      btnDownloadBookPdf.textContent = t(loc, 'bookDownloadPdf');

      spineWeightLabel.textContent = t(loc, 'printPaperWeightLabel');
      btnSpine80.textContent = loc === 'de' ? '80 g/m²' : '80 gsm';
      btnSpine160.textContent = loc === 'de' ? '160 g/m²' : '160 gsm';
      btnSpine250.textContent = loc === 'de' ? '250 g/m²' : '250 gsm';
      btnSpine80.classList.toggle('is-active', doc.stage.paperStockId === 'office-80');
      btnSpine160.classList.toggle('is-active', doc.stage.paperStockId === 'school-160');
      btnSpine250.classList.toggle('is-active', doc.stage.paperStockId === 'cardstock-250');
      btnSpine80.setAttribute('aria-pressed', String(doc.stage.paperStockId === 'office-80'));
      btnSpine160.setAttribute('aria-pressed', String(doc.stage.paperStockId === 'school-160'));
      btnSpine250.setAttribute('aria-pressed', String(doc.stage.paperStockId === 'cardstock-250'));

      syncBookSummaryText(state);

      spreadTabs.innerHTML = '';
      book.spreads.forEach((sp, idx) => {
        const spBtn = el('button', 'f-chip-btn', {
          type: 'button',
          'aria-pressed': String(idx === state.activeSpreadIndex),
        });
        const spTitle = loc === 'de' && sp.titleDe ? sp.titleDe : sp.title;
        spBtn.textContent = `${idx + 1}. ${spTitle || t(loc, 'bookSpreadLabel').replace('{current}', String(idx + 1))}`;
        spBtn.classList.toggle('is-active', idx === state.activeSpreadIndex);
        spBtn.addEventListener('click', () => callbacks.onSelectBookSpread?.(idx));
        spreadTabs.append(spBtn);
      });
    }

    // Demote single-scene PDF button to outline when Multi-Scene PDF is primary
    btnDownloadPdf.className = book
      ? 'f-btn f-btn-outline f-btn-lg'
      : 'f-btn f-btn-primary f-btn-lg';

    actualSizeNote.textContent = t(loc, 'printActualSizeNote');
    styleHeading.textContent = t(loc, 'printStyleHeading');

    const colorTitle = btnModeColor.querySelector('.f-mode-title');
    const colorDesc = btnModeColor.querySelector('.f-mode-desc');
    if (colorTitle) colorTitle.textContent = t(loc, 'printModeColorTitle');
    if (colorDesc) colorDesc.textContent = t(loc, 'printModeColorDesc');
    btnModeColor.classList.toggle('is-active', doc.print.colorMode === 'color');
    btnModeColor.setAttribute('aria-pressed', String(doc.print.colorMode === 'color'));

    const bwTitle = btnModeColoring.querySelector('.f-mode-title');
    const bwDesc = btnModeColoring.querySelector('.f-mode-desc');
    if (bwTitle) bwTitle.textContent = t(loc, 'printModeColoringTitle');
    if (bwDesc) bwDesc.textContent = t(loc, 'printModeColoringDesc');
    btnModeColoring.classList.toggle('is-active', doc.print.colorMode === 'coloring-page');
    btnModeColoring.setAttribute('aria-pressed', String(doc.print.colorMode === 'coloring-page'));

    sizeHeading.textContent = t(loc, 'printPaperSizeLabel');
    btnA4.classList.toggle('is-active', doc.print.pageSize === 'A4');
    btnLetter.classList.toggle('is-active', doc.print.pageSize === 'LETTER');
    btnA4.setAttribute('aria-pressed', String(doc.print.pageSize === 'A4'));
    btnLetter.setAttribute('aria-pressed', String(doc.print.pageSize === 'LETTER'));
    paperAnyTip.textContent = t(loc, 'printPaperAnyTip');

    // Sheet toggles & More/Classroom Accordion
    moreSummary.textContent = t(loc, 'printMoreSectionTitle');
    attrCheckbox.checked = doc.print.includeAttributionFooter ?? true;
    attrTitle.textContent = t(loc, 'printAttributionToggle');
    attrHint.textContent = t(loc, 'printAttributionHint');
    syncSelectionControls(state);

    // Calm Summary & Desk Tools (ZERO minutes!)
    const b = state.budget;
    const sheetWord = b.sheets === 1 ? t(loc, 'budgetSheetSingular') : t(loc, 'budgetSheetPlural');
    const safetyText =
      b.scissorsSafe === 'scissors-safe'
        ? `${t(loc, 'budgetScissorsSafe')} ✓`
        : b.scissorsSafe === 'tricky-cuts'
          ? t(loc, 'budgetTrickyCuts')
          : t(loc, 'budgetMakerOnly');
    budgetSummary.innerHTML = `<strong>${b.sheets} ${sheetWord}</strong><span>${safetyText}</span>`;

    toolsHeading.textContent = t(loc, 'printToolsHeading');
    const tools: string[] = [t(loc, 'printToolScissors'), t(loc, 'printToolGlueStick')];
    if (doc.stage.paperStockId === 'cardstock-250') {
      tools.push(t(loc, 'printToolRulerScore'));
    }
    if (doc.print.colorMode === 'coloring-page') {
      tools.push(t(loc, 'printToolMarkers'));
    }
    toolsList.innerHTML = tools.map((item) => `<li>${item}</li>`).join('');

    batchHeading.textContent = t(loc, 'batchSectionTitle');
    batchDesc.textContent = t(loc, 'batchSectionDesc');
    btnOpenBatch.textContent = t(loc, 'batchOpenModal');

    renderPreview(state);
  }

  return { root, update };
}
