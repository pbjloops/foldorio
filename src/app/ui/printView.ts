/**
 * Print Sheet Tab Component:
 * Left/Center (70%): Paginated 1:1 true-scale SVG sheet preview (exportPreviewSvgPages).
 * Right (30%): Equal side-by-side Color Print vs. Coloring Page (B&W) cards,
 * Paper Size (A4/Letter), Paper Weight (160/250 gsm), live Print Budget + desk tools checklist,
 * Download Printable PDF & Print Now.
 */

import type * as SvgExportModule from '../../core/export/svg.ts';
import type { PageSizeId, PaperStockId, PrintColorMode } from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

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

export interface PrintViewCallbacks {
  readonly onSetColorMode: (mode: PrintColorMode) => void;
  readonly onSetPageSize: (size: PageSizeId) => void;
  readonly onSetPaperStock: (stock: PaperStockId) => void;
  readonly onDownloadPdf: () => void;
  readonly onDownloadBookPdf: (includeCoverSheet: boolean) => void;
  readonly onPrintNow: () => void;
  readonly onOpenBatchModal: () => void;
  readonly onOpenBuildGuide: () => void;
  readonly onSelectBookSpread?: (spreadIndex: number) => void;
}

export interface PrintViewComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
}

export function createPrintView(callbacks: PrintViewCallbacks): PrintViewComponent {
  const root = el('section', 'f-print-view hidden', {
    'data-testid': 'print-sheet-view',
  });

  // Left/Center (70%): Sheet Preview Area
  const previewPane = el('div', 'f-print-preview-pane');
  const previewToolbar = el('div', 'f-print-preview-toolbar');
  const spreadTabs = el('div', 'f-sheet-tabs hidden');
  const sheetTabs = el('div', 'f-sheet-tabs');
  const actualSizeNote = el('span', 'f-actual-size-note');
  previewToolbar.append(spreadTabs, sheetTabs, actualSizeNote);

  const previewContainer = el('div', 'f-print-preview-container', {
    'data-testid': 'print-preview-container',
  });
  previewPane.append(previewToolbar, previewContainer);

  // Right (30%): Controls Sidebar
  const controlsPane = el('aside', 'f-print-controls');

  // Wave 7: Finished World 3D Reference Preview Card (90° snapshot)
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
    alt: 'Finished 3D Pop-Up World Preview',
    'data-testid': 'print-3d-preview-img',
  });
  preview3dFrame.append(preview3dImg);
  const preview3dCaption = el('p', 'f-print-3d-caption');
  preview3dSection.append(preview3dHeader, preview3dFrame, preview3dCaption);

  // Print Style (equal side-by-side Color vs Coloring Page)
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

  // Paper Size (A4 / US Letter)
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
  sizeSection.append(sizeHeading, sizeRow);

  // Paper Weight (160 gsm / 250 gsm)
  const weightSection = el('div', 'f-print-section');
  const weightHeading = el('h3', 'f-section-label');
  const weightRow = el('div', 'f-choice-row');
  const btn160 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'print-weight-160',
  });
  const btn250 = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'print-weight-250',
  });
  btn160.addEventListener('click', () => callbacks.onSetPaperStock('school-160'));
  btn250.addEventListener('click', () => callbacks.onSetPaperStock('cardstock-250'));
  weightRow.append(btn160, btn250);
  weightSection.append(weightHeading, weightRow);

  // Budget & Desk Tools Checklist
  const toolsSection = el('div', 'f-print-section f-print-tools-card');
  const budgetSummary = el('div', 'f-print-budget-summary');
  const toolsHeading = el('h3', 'f-section-label');
  const toolsList = el('ul', 'f-tools-list');
  toolsSection.append(budgetSummary, toolsHeading, toolsList);

  // Pop-Up Book Print Card (visible in Book Mode)
  let includeCoverSheet = true;
  let lastBookState: StudioAppState | null = null;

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

  const btnDownloadBookPdf = el('button', 'f-btn f-btn-primary f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-download-book-pdf',
  });
  btnDownloadBookPdf.addEventListener('click', () =>
    callbacks.onDownloadBookPdf(includeCoverSheet),
  );
  bookSection.append(
    bookHeading,
    bookDesc,
    bookSummaryBadge,
    bookCoverToggleLabel,
    btnDownloadBookPdf,
  );

  // Primary Actions
  const actionsSection = el('div', 'f-print-actions');
  const btnDownloadPdf = el('button', 'f-btn f-btn-primary f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-download-pdf',
  });
  const btnPrintNow = el('button', 'f-btn f-btn-outline f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-print-now',
  });
  const btnBuildGuide = el('button', 'f-btn f-btn-guide f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-print-build-guide',
  });
  btnDownloadPdf.addEventListener('click', () => callbacks.onDownloadPdf());
  btnPrintNow.addEventListener('click', () => callbacks.onPrintNow());
  btnBuildGuide.addEventListener('click', () => callbacks.onOpenBuildGuide());
  actionsSection.append(btnDownloadPdf, btnPrintNow, btnBuildGuide);

  // Classroom Pack (Teachers) Card
  const batchSection = el('div', 'f-print-section f-batch-card');
  const batchHeading = el('h3', 'f-section-label');
  const batchDesc = el('p', 'f-batch-card-desc');
  const btnOpenBatch = el('button', 'f-btn f-btn-outline f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-open-batch-modal',
  });
  btnOpenBatch.addEventListener('click', () => callbacks.onOpenBatchModal());
  batchSection.append(batchHeading, batchDesc, btnOpenBatch);

  controlsPane.append(
    preview3dSection,
    bookSection,
    styleSection,
    sizeSection,
    weightSection,
    toolsSection,
    actionsSection,
    batchSection,
  );
  root.append(previewPane, controlsPane);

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
    const totalSheets = spreadSheets + (includeCoverSheet ? 1 : 0);
    const totalMinutes = state.bookBudget?.totalMinutes ?? state.budget.minutes * spreadCount;
    bookSummaryBadge.textContent = t(loc, 'bookSheetSummary')
      .replace('{spreads}', String(spreadCount))
      .replace('{sheets}', String(totalSheets))
      .replace('{minutes}', String(totalMinutes));
  }

  bookCoverCheckbox.addEventListener('change', () => {
    includeCoverSheet = bookCoverCheckbox.checked;
    if (lastBookState) {
      syncBookSummaryText(lastBookState);
    }
  });

  let lastPreviewSignature = '';
  let activeSheetIndex = 0;
  let previewRenderSeq = 0;

  function renderPreview(state: StudioAppState): void {
    const doc = state.document;
    const sig = [
      doc.id,
      state.locale,
      doc.print.colorMode,
      doc.print.pageSize,
      doc.print.marginMm,
      doc.print.foldGuideStyle,
      doc.stage.paperStockId,
      doc.stage.widthMm,
      doc.stage.heightMm,
      state.flatNet.sheets.length,
      state.flatNet.pieces.length,
      state.flatNet.totalTabs,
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
    const exportOpts = {
      pageSize: doc.print.pageSize,
      colorMode: doc.print.colorMode,
      marginMm: doc.print.marginMm,
      includeCalibrationRuler: doc.print.includeCalibrationRuler,
      includeGlueOrderStrip: doc.print.includeGlueOrderStrip,
      foldGuideStyle: doc.print.foldGuideStyle,
      locale,
    };

    void loadSvgExportModule().then(({ exportPreviewSvgPages }) => {
      if (seq !== previewRenderSeq) {
        return;
      }
      const pages = exportPreviewSvgPages(compiled, flatNet, exportOpts);

      if (activeSheetIndex >= pages.length) {
        activeSheetIndex = 0;
      }

      sheetTabs.innerHTML = '';
      previewContainer.innerHTML = '';

      pages.forEach((page, idx) => {
        if (pages.length > 1) {
          const tabBtn = el('button', 'f-chip-btn', {
            type: 'button',
            'aria-pressed': String(idx === activeSheetIndex),
          });
          tabBtn.textContent = `${t(locale, 'budgetSheetSingular')} ${idx + 1}`;
          tabBtn.classList.toggle('is-active', idx === activeSheetIndex);
          tabBtn.addEventListener('click', () => {
            activeSheetIndex = idx;
            const target = previewContainer.children[idx];
            if (target instanceof HTMLElement) {
              target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            sheetTabs.querySelectorAll('.f-chip-btn').forEach((b, i) => {
              b.classList.toggle('is-active', i === idx);
              b.setAttribute('aria-pressed', String(i === idx));
            });
          });
          sheetTabs.append(tabBtn);
        }

        const sheetCard = el('article', 'f-svg-sheet-card');
        const header = el('div', 'f-svg-sheet-label');
        const sheetLabel = t(locale, 'printSheetOf')
          .replace('{current}', String(idx + 1))
          .replace('{total}', String(pages.length));
        header.textContent = `${sheetLabel} · ${doc.print.pageSize}`;
        const frame = el('div', 'f-svg-sheet-frame');
        frame.innerHTML = page.svg;
        sheetCard.append(header, frame);
        previewContainer.append(sheetCard);
      });
    });
  }

  function update(state: StudioAppState): void {
    const visible = state.activeTab === 'print';
    root.classList.toggle('hidden', !visible);
    if (!visible) {
      return;
    }

    lastBookState = state;
    const loc = state.locale;
    const doc = state.document;

    // Wave 7: Finished World 3D Preview Card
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

    // Book Mode print section & spread preview switcher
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
      btnDownloadBookPdf.textContent = t(loc, 'bookDownloadPdf');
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

    // Demote single-spread PDF button to outline when Book PDF is primary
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

    weightHeading.textContent = t(loc, 'printPaperWeightLabel');
    btn160.textContent = t(loc, 'printPaper160Label');
    btn250.textContent = t(loc, 'printPaper250Label');
    btn160.classList.toggle('is-active', doc.stage.paperStockId === 'school-160');
    btn250.classList.toggle('is-active', doc.stage.paperStockId === 'cardstock-250');
    btn160.setAttribute('aria-pressed', String(doc.stage.paperStockId === 'school-160'));
    btn250.setAttribute('aria-pressed', String(doc.stage.paperStockId === 'cardstock-250'));

    // Budget summary & tools
    const b = state.budget;
    const sheetWord = b.sheets === 1 ? t(loc, 'budgetSheetSingular') : t(loc, 'budgetSheetPlural');
    const safetyText =
      b.scissorsSafe === 'scissors-safe'
        ? `${t(loc, 'budgetScissorsSafe')} ✓`
        : b.scissorsSafe === 'tricky-cuts'
          ? t(loc, 'budgetTrickyCuts')
          : t(loc, 'budgetMakerOnly');
    budgetSummary.innerHTML = `<strong>${b.sheets} ${sheetWord} · ${b.minutes} ${t(loc, 'budgetMinutesShort')}</strong><span>${safetyText}</span>`;

    toolsHeading.textContent = t(loc, 'printToolsHeading');
    const tools: string[] = [t(loc, 'printToolScissors'), t(loc, 'printToolGlueStick')];
    if (doc.stage.paperStockId === 'cardstock-250') {
      tools.push(t(loc, 'printToolRulerScore'));
    }
    if (doc.print.colorMode === 'coloring-page') {
      tools.push(t(loc, 'printToolMarkers'));
    }
    toolsList.innerHTML = tools.map((item) => `<li>${item}</li>`).join('');

    btnDownloadPdf.textContent = t(loc, 'printDownloadPdf');
    btnPrintNow.textContent = t(loc, 'printNow');
    btnBuildGuide.innerHTML = `${ICONS.guide}<span>${t(loc, 'guidePrintShortcut')}</span>`;

    batchHeading.textContent = t(loc, 'batchSectionTitle');
    batchDesc.textContent = t(loc, 'batchSectionDesc');
    btnOpenBatch.textContent = t(loc, 'batchOpenModal');

    renderPreview(state);
  }

  return { root, update };
}
