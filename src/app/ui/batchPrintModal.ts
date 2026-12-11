/**
 * Classroom Pack Batch PDF Modal (Teachers, 100% Offline).
 *
 * Mode 1: Print independent Cut-Out Copies (0–30) and Fold-Guide Copies (0–30) of the current world,
 *         plus a quick "Download Fold-Guides Only" action.
 * Mode 2: Bundle 1–30 student `.foldorio.json` files with editable student names, copy counts,
 *         and optional 1 Fold-Guide per unique student world.
 * Outputs contiguous page blocks: [Teacher Summary Sheet -> All Fold-Guides -> All Cut-Out Sheets].
 */

import { CATALOG_BY_ID } from '../../catalog/index.ts';
import { exportClassroomBatchPdf } from '../../core/export/batchPdf.ts';
import { parseDocument } from '../../core/model/index.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../../core/types.ts';
import type {
  ClassroomBatchEntry,
  FoldorioDocument,
  LocaleId,
  PrintBudget,
} from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import { downloadBinaryFile, sanitizeFilename } from '../persistence.ts';
import { el, ICONS } from './types.ts';

export interface BatchPrintModalCallbacks {
  readonly onDownloaded?: (totalPages: number) => void;
  readonly onClose?: () => void;
}

export interface BatchPrintModalComponent {
  readonly root: HTMLElement;
  open(
    doc: FoldorioDocument,
    budget: PrintBudget,
    locale: LocaleId,
    previewImageDataUrl?: string,
  ): void;
  setPreviewImageDataUrl(previewImageDataUrl: string | undefined): void;
  close(): void;
  isOpen(): boolean;
}

interface RosterItem {
  readonly id: string;
  studentName: string;
  copies: number;
  readonly document: FoldorioDocument;
}

const MAX_ENTRIES = SCISSORS_SAFE_CONSTANTS.CLASSROOM_BATCH_MAX_ENTRIES;
const CUTOUT_QUICK_CHIPS = [10, 20, 25, 30] as const;
const FOLD_GUIDE_QUICK_CHIPS = [0, 1, 5, 10] as const;

function clampCopies(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(MAX_ENTRIES, Math.round(value)));
}

export function createBatchPrintModal(
  callbacks: BatchPrintModalCallbacks = {},
): BatchPrintModalComponent {
  let locale: LocaleId = 'en';
  let openState = false;
  let currentDoc: FoldorioDocument | null = null;
  let currentBudget: PrintBudget | null = null;
  let currentPreviewImageDataUrl: string | undefined;
  let mode: 'copies' | 'bundle' = 'copies';
  let cutoutCopies = 10;
  let foldGuideCopies = 5;
  let includeSummary = true;
  let includeFoldGuidePerEntry = true;
  let roster: RosterItem[] = [];

  const root = el('div', 'f-modal-backdrop hidden', {
    role: 'dialog',
    'aria-modal': 'true',
    'data-testid': 'batch-modal',
  });
  const dialog = el('div', 'f-modal f-batch-modal');

  // Header
  const header = el('div', 'f-modal-header');
  const titleWrap = el('div', 'f-modal-title-wrap');
  const titleEl = el('h2', 'f-modal-title');
  const subtitleEl = el('p', 'f-modal-subtitle');
  titleWrap.append(titleEl, subtitleEl);
  const closeBtn = el('button', 'f-icon-btn', { type: 'button', 'aria-label': 'Close' });
  closeBtn.innerHTML = ICONS.close;
  header.append(titleWrap, closeBtn);

  // Body
  const body = el('div', 'f-modal-body f-batch-body');

  // Mode toggle
  const modeRow = el('div', 'f-choice-row');
  const btnModeCopies = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'batch-mode-copies',
  });
  const btnModeBundle = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'batch-mode-bundle',
  });
  modeRow.append(btnModeCopies, btnModeBundle);

  // Class & Teacher metadata
  const metaGrid = el('div', 'f-batch-meta-grid');
  const classLabel = el('label', 'f-field-label');
  const classSpan = el('span');
  const classInput = el('input', 'f-input', {
    type: 'text',
    maxlength: '32',
    'data-testid': 'batch-class-input',
  });
  classLabel.append(classSpan, classInput);

  const teacherLabel = el('label', 'f-field-label');
  const teacherSpan = el('span');
  const teacherInput = el('input', 'f-input', {
    type: 'text',
    maxlength: '32',
    'data-testid': 'batch-teacher-input',
  });
  teacherLabel.append(teacherSpan, teacherInput);
  metaGrid.append(classLabel, teacherLabel);

  // Mode 1: Independent Cut-Out Copies + Fold-Guide Copies
  const copiesPanel = el('div', 'f-batch-panel');
  const copiesGrid = el('div', 'f-batch-copies-grid');

  // Cut-Out Copies Card
  const cutoutCard = el('div', 'f-batch-copy-card');
  const cutoutCopiesLabel = el('label', 'f-field-label');
  const cutoutCopiesSpan = el('span');
  const cutoutCopiesInput = el('input', 'f-input', {
    type: 'number',
    min: '0',
    max: String(MAX_ENTRIES),
    value: String(cutoutCopies),
    'data-testid': 'batch-cutout-copies',
  });
  cutoutCopiesLabel.append(cutoutCopiesSpan, cutoutCopiesInput);
  const cutoutChipRow = el('div', 'f-batch-chip-row');
  const cutoutChipButtons = CUTOUT_QUICK_CHIPS.map((count) => {
    const chip = el('button', 'f-chip-btn f-batch-quick-chip', {
      type: 'button',
      'data-testid': `batch-cutout-chip-${count}`,
    });
    chip.textContent = String(count);
    chip.addEventListener('click', () => {
      cutoutCopies = count;
      cutoutCopiesInput.value = String(count);
      syncQuickChipStates();
      updateStats();
    });
    cutoutChipRow.append(chip);
    return { count, chip };
  });
  cutoutCard.append(cutoutCopiesLabel, cutoutChipRow);

  // Fold-Guide Copies Card
  const foldGuideCard = el('div', 'f-batch-copy-card f-batch-copy-card-bw');
  const foldGuideCopiesLabel = el('label', 'f-field-label');
  const foldGuideCopiesSpan = el('span');
  const foldGuideCopiesInput = el('input', 'f-input', {
    type: 'number',
    min: '0',
    max: String(MAX_ENTRIES),
    value: String(foldGuideCopies),
    'data-testid': 'batch-fold-guide-copies',
  });
  foldGuideCopiesLabel.append(foldGuideCopiesSpan, foldGuideCopiesInput);
  const foldGuideChipRow = el('div', 'f-batch-chip-row');
  const foldGuideChipButtons = FOLD_GUIDE_QUICK_CHIPS.map((count) => {
    const chip = el('button', 'f-chip-btn f-batch-quick-chip', {
      type: 'button',
      'data-testid': `batch-fold-guide-chip-${count}`,
    });
    chip.textContent = String(count);
    chip.addEventListener('click', () => {
      foldGuideCopies = count;
      foldGuideCopiesInput.value = String(count);
      syncQuickChipStates();
      updateStats();
    });
    foldGuideChipRow.append(chip);
    return { count, chip };
  });
  const foldGuideHintEl = el('p', 'f-batch-copy-hint', {
    'data-testid': 'batch-fold-guide-hint',
  });
  foldGuideCard.append(foldGuideCopiesLabel, foldGuideChipRow, foldGuideHintEl);

  copiesGrid.append(cutoutCard, foldGuideCard);
  copiesPanel.append(copiesGrid);

  // Mode 2: Student files panel
  const bundlePanel = el('div', 'f-batch-panel hidden');
  const filePickerLabel = el('label', 'f-btn f-btn-outline f-batch-file-btn');
  const fileInput = el('input', 'hidden', {
    type: 'file',
    accept: '.json,.foldorio.json,application/json',
    multiple: 'multiple',
    'data-testid': 'batch-files-input',
  });
  const fileBtnSpan = el('span');
  filePickerLabel.append(fileInput, fileBtnSpan);

  const includeGuidePerEntryLabel = el('label', 'f-pro-toggle-row');
  const includeGuidePerEntryCheck = el('input', 'f-pro-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'batch-include-fold-guide-per-entry',
  });
  const includeGuidePerEntrySpan = el('span');
  includeGuidePerEntryLabel.append(includeGuidePerEntryCheck, includeGuidePerEntrySpan);

  const rosterList = el('div', 'f-batch-roster');
  bundlePanel.append(filePickerLabel, includeGuidePerEntryLabel, rosterList);

  // Teacher summary checkbox
  const summaryLabel = el('label', 'f-pro-toggle-row');
  const summaryCheck = el('input', 'f-pro-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'batch-include-summary',
  });
  const summarySpan = el('span');
  summaryLabel.append(summaryCheck, summarySpan);

  // Live stats, contiguous page-order summary & error banner
  const statsWrap = el('div', 'f-batch-stats-wrap');
  const statsBox = el('div', 'f-batch-stats', { 'data-testid': 'batch-stats' });
  const pageOrderBox = el('div', 'f-batch-page-order', { 'data-testid': 'batch-page-order' });
  statsWrap.append(statsBox, pageOrderBox);

  const errorEl = el('div', 'f-modal-error hidden');

  body.append(modeRow, metaGrid, copiesPanel, bundlePanel, summaryLabel, statsWrap, errorEl);

  // Footer
  const footer = el('div', 'f-modal-footer f-batch-footer');
  const btnCancel = el('button', 'f-btn f-btn-outline', { type: 'button' });
  const btnDownloadGuidesOnly = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'batch-download-fold-guides-only',
  });
  const btnDownload = el('button', 'f-btn f-btn-primary', {
    type: 'button',
    'data-testid': 'batch-download-pdf',
  });
  footer.append(btnCancel, btnDownloadGuidesOnly, btnDownload);

  dialog.append(header, body, footer);
  root.append(dialog);

  function syncQuickChipStates(): void {
    for (const { count, chip } of cutoutChipButtons) {
      const active = cutoutCopies === count;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    }
    for (const { count, chip } of foldGuideChipButtons) {
      const active = foldGuideCopies === count;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    }
  }

  function renderRoster(): void {
    rosterList.innerHTML = '';
    if (roster.length === 0) {
      return;
    }
    for (const item of roster) {
      const row = el('div', 'f-batch-roster-row');

      const nameIn = el('input', 'f-input f-batch-roster-name', {
        type: 'text',
        value: item.studentName,
        maxlength: '32',
      });
      nameIn.addEventListener('input', () => {
        item.studentName = nameIn.value;
      });

      const titleBadge = el('span', 'f-batch-roster-title');
      titleBadge.textContent = item.document.title || item.document.id;

      const copiesIn = el('input', 'f-input f-batch-roster-copies', {
        type: 'number',
        min: '1',
        max: String(MAX_ENTRIES),
        value: String(item.copies),
      });
      copiesIn.addEventListener('input', () => {
        const parsed = Math.max(1, Math.min(MAX_ENTRIES, Number(copiesIn.value) || 1));
        item.copies = parsed;
        updateStats();
      });

      const removeBtn = el('button', 'f-btn f-btn-ghost f-btn-sm', { type: 'button' });
      removeBtn.textContent = t(locale, 'batchRemoveEntry');
      removeBtn.addEventListener('click', () => {
        roster = roster.filter((r) => r.id !== item.id);
        renderRoster();
        updateStats();
      });

      row.append(nameIn, titleBadge, copiesIn, removeBtn);
      rosterList.append(row);
    }
  }

  function docHasFoldGuidePieces(doc: FoldorioDocument | null): boolean {
    return Boolean(doc && (doc.objects.length > 0 || doc.standees.length > 0));
  }

  function updateStats(): void {
    const summaryPages = includeSummary ? 1 : 0;
    const sheetsPerCurrent = Math.max(1, currentBudget?.sheets ?? 1);
    const currentHasGuides = docHasFoldGuidePieces(currentDoc);
    let cutoutSheets = 0;
    let guidePages = 0;

    if (mode === 'copies') {
      const clampedCutouts = clampCopies(cutoutCopies);
      const clampedGuides = currentHasGuides ? clampCopies(foldGuideCopies) : 0;
      cutoutSheets = clampedCutouts * sheetsPerCurrent;
      guidePages = clampedGuides;
    } else {
      const totalCopies = roster.reduce((acc, r) => acc + Math.max(1, r.copies), 0);
      cutoutSheets = totalCopies * sheetsPerCurrent;
      guidePages = includeFoldGuidePerEntry
        ? roster.filter((r) => docHasFoldGuidePieces(r.document)).length
        : 0;
    }

    const totalPages = summaryPages + guidePages + cutoutSheets;

    const status =
      currentBudget?.scissorsSafe === 'scissors-safe'
        ? `${t(locale, 'budgetScissorsSafe')} ✓`
        : currentBudget?.scissorsSafe === 'tricky-cuts'
          ? t(locale, 'budgetTrickyCuts')
          : t(locale, 'budgetMakerOnly');

    statsBox.textContent = t(locale, 'batchSummaryStatsDetailed')
      .replace('{cutouts}', String(cutoutSheets))
      .replace('{guides}', String(guidePages))
      .replace('{total}', String(totalPages))
      .replace('{status}', status);

    const orderSegments: string[] = [];
    if (summaryPages > 0) {
      orderSegments.push(t(locale, 'batchPageOrderSummaryItem'));
    }
    if (guidePages > 0) {
      orderSegments.push(
        t(locale, 'batchPageOrderFoldGuidesItem').replace('{count}', String(guidePages)),
      );
    }
    if (cutoutSheets > 0) {
      orderSegments.push(
        t(locale, 'batchPageOrderCutoutsItem').replace('{count}', String(cutoutSheets)),
      );
    }

    if (orderSegments.length > 0) {
      pageOrderBox.textContent = t(locale, 'batchPageOrderSummary').replace(
        '{order}',
        orderSegments.join(' → '),
      );
      pageOrderBox.classList.remove('hidden');
    } else {
      pageOrderBox.textContent = '';
      pageOrderBox.classList.add('hidden');
    }

    const effectiveFoldGuideCopies = currentHasGuides ? foldGuideCopies : 0;
    const nothingSelectedMode1 =
      mode === 'copies' && cutoutCopies === 0 && effectiveFoldGuideCopies === 0;
    btnDownload.disabled =
      nothingSelectedMode1 || (mode === 'bundle' && roster.length === 0);
    btnDownloadGuidesOnly.disabled = !currentHasGuides;

    if (nothingSelectedMode1) {
      errorEl.textContent = t(locale, 'batchZeroCopiesError');
      errorEl.classList.remove('hidden');
    } else if (errorEl.textContent === t(locale, 'batchZeroCopiesError')) {
      errorEl.classList.add('hidden');
    }
  }

  function syncControls(): void {
    titleEl.textContent = t(locale, 'batchModalTitle');
    subtitleEl.textContent = t(locale, 'batchSectionDesc');

    btnModeCopies.textContent = t(locale, 'batchModeCopies');
    btnModeBundle.textContent = t(locale, 'batchModeBundle');
    btnModeCopies.classList.toggle('is-active', mode === 'copies');
    btnModeBundle.classList.toggle('is-active', mode === 'bundle');
    btnModeCopies.setAttribute('aria-pressed', String(mode === 'copies'));
    btnModeBundle.setAttribute('aria-pressed', String(mode === 'bundle'));

    copiesPanel.classList.toggle('hidden', mode !== 'copies');
    bundlePanel.classList.toggle('hidden', mode !== 'bundle');
    btnDownloadGuidesOnly.classList.toggle('hidden', mode !== 'copies');

    classSpan.textContent = t(locale, 'batchClassNameLabel');
    classInput.placeholder = t(locale, 'batchClassNamePlaceholder');
    teacherSpan.textContent = t(locale, 'batchTeacherNameLabel');
    teacherInput.placeholder = t(locale, 'batchTeacherNamePlaceholder');

    const currentHasGuides = docHasFoldGuidePieces(currentDoc);
    cutoutCopiesSpan.textContent = t(locale, 'batchCutoutCopiesLabel');
    foldGuideCopiesSpan.textContent = t(locale, 'batchFoldGuideCopiesLabel');
    foldGuideHintEl.textContent = currentHasGuides
      ? t(locale, 'batchFoldGuideHint')
      : t(locale, 'printFoldGuideEmptyHint');
    foldGuideCopiesInput.disabled = !currentHasGuides;
    for (const { chip } of foldGuideChipButtons) {
      chip.disabled = !currentHasGuides;
    }
    cutoutCopiesInput.value = String(cutoutCopies);
    foldGuideCopiesInput.value = String(currentHasGuides ? foldGuideCopies : 0);

    fileBtnSpan.textContent = t(locale, 'batchAddFilesBtn');
    includeGuidePerEntrySpan.textContent = t(locale, 'batchIncludeFoldGuidePerEntry');
    includeGuidePerEntryCheck.checked = includeFoldGuidePerEntry;

    summarySpan.textContent = t(locale, 'batchIncludeSummaryLabel');
    summaryCheck.checked = includeSummary;

    btnCancel.textContent = t(locale, 'drawCancel');
    btnDownloadGuidesOnly.textContent = t(locale, 'batchDownloadFoldGuidesOnly');
    btnDownload.textContent = t(locale, 'batchDownloadPdf');

    syncQuickChipStates();
    renderRoster();
    updateStats();
  }

  btnModeCopies.addEventListener('click', () => {
    mode = 'copies';
    errorEl.classList.add('hidden');
    syncControls();
  });

  btnModeBundle.addEventListener('click', () => {
    mode = 'bundle';
    errorEl.classList.add('hidden');
    syncControls();
  });

  cutoutCopiesInput.addEventListener('input', () => {
    const raw = cutoutCopiesInput.value.trim();
    const v = raw === '' ? 0 : Number(raw);
    if (Number.isFinite(v)) {
      cutoutCopies = clampCopies(v);
    }
    syncQuickChipStates();
    updateStats();
  });

  foldGuideCopiesInput.addEventListener('input', () => {
    const raw = foldGuideCopiesInput.value.trim();
    const v = raw === '' ? 0 : Number(raw);
    if (Number.isFinite(v)) {
      foldGuideCopies = clampCopies(v);
    }
    syncQuickChipStates();
    updateStats();
  });

  includeGuidePerEntryCheck.addEventListener('change', () => {
    includeFoldGuidePerEntry = includeGuidePerEntryCheck.checked;
    updateStats();
  });

  summaryCheck.addEventListener('change', () => {
    includeSummary = summaryCheck.checked;
    updateStats();
  });

  fileInput.addEventListener('change', () => {
    const files = Array.from(fileInput.files ?? []);
    if (files.length === 0) {
      return;
    }
    errorEl.classList.add('hidden');
    void Promise.all(
      files.map(async (file) => {
        try {
          const text = await file.text();
          const doc = parseDocument(text);
          const inferredName =
            doc.caption?.author?.trim() ||
            file.name.replace(/(\.foldorio)?\.json$/i, '').slice(0, 28) ||
            doc.title;
          return { ok: true as const, doc, name: inferredName };
        } catch {
          return { ok: false as const };
        }
      }),
    ).then((results) => {
      let hadError = false;
      for (const r of results) {
        if (!r.ok) {
          hadError = true;
          continue;
        }
        if (roster.length >= MAX_ENTRIES) {
          break;
        }
        roster.push({
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          studentName: r.name,
          copies: 1,
          document: r.doc,
        });
      }
      if (hadError) {
        errorEl.textContent = t(locale, 'batchImportError');
        errorEl.classList.remove('hidden');
      }
      fileInput.value = '';
      renderRoster();
      updateStats();
    });
  });

  function runMode1Export(overrideCutouts: number, overrideFoldGuides: number, filenameSuffix: string): void {
    if (!currentDoc) {
      return;
    }
    errorEl.classList.add('hidden');
    const clampedCutouts = clampCopies(overrideCutouts);
    const clampedGuides = docHasFoldGuidePieces(currentDoc) ? clampCopies(overrideFoldGuides) : 0;
    if (clampedCutouts === 0 && clampedGuides === 0) {
      errorEl.textContent = t(locale, 'batchZeroCopiesError');
      errorEl.classList.remove('hidden');
      return;
    }

    const className = classInput.value.trim() || undefined;
    const teacherName = teacherInput.value.trim() || undefined;

    const entries: ClassroomBatchEntry[] = [
      {
        studentName: className ?? (locale === 'de' ? 'Klasse' : 'Class'),
        classLabel: className,
        document: currentDoc,
        copies: clampedCutouts,
      },
    ];

    const result = exportClassroomBatchPdf(entries, CATALOG_BY_ID, {
      batchTitle: className ? `${className} — Foldorio` : undefined,
      className,
      teacherName,
      pageSize: currentDoc.print.pageSize,
      colorMode: currentDoc.print.colorMode,
      marginMm: currentDoc.print.marginMm,
      includeCalibrationRuler: currentDoc.print.includeCalibrationRuler,
      includeGlueOrderStrip: currentDoc.print.includeGlueOrderStrip,
      foldGuideStyle: currentDoc.print.foldGuideStyle,
      locale,
      includeTeacherSummarySheet: includeSummary,
      foldGuideCopies: clampedGuides,
      ...(currentPreviewImageDataUrl ? { previewImageDataUrl: currentPreviewImageDataUrl } : {}),
    });

    const baseName = sanitizeFilename(className || currentDoc.title || 'classroom-pack');
    downloadBinaryFile(result.pdfBytes, `${baseName}${filenameSuffix}.pdf`, 'application/pdf');
    callbacks.onDownloaded?.(result.totalPages);
    close();
  }

  btnDownloadGuidesOnly.addEventListener('click', () => {
    if (!docHasFoldGuidePieces(currentDoc)) {
      return;
    }
    const guidesCount = Math.max(1, clampCopies(foldGuideCopies));
    runMode1Export(0, guidesCount, '-fold-guides');
  });

  btnDownload.addEventListener('click', () => {
    if (!currentDoc) {
      return;
    }
    if (mode === 'copies') {
      const parsedCutouts =
        cutoutCopiesInput.value.trim() === ''
          ? 0
          : clampCopies(Number(cutoutCopiesInput.value));
      const parsedGuides =
        foldGuideCopiesInput.value.trim() === ''
          ? 0
          : clampCopies(Number(foldGuideCopiesInput.value));
      runMode1Export(parsedCutouts, parsedGuides, '-classroom-pack');
      return;
    }

    errorEl.classList.add('hidden');
    if (roster.length === 0) {
      errorEl.textContent = t(locale, 'batchEmptyError');
      errorEl.classList.remove('hidden');
      return;
    }

    const className = classInput.value.trim() || undefined;
    const teacherName = teacherInput.value.trim() || undefined;

    const entries: ClassroomBatchEntry[] = roster.slice(0, MAX_ENTRIES).map((item) => ({
      studentName: item.studentName.trim() || item.document.title || 'Student',
      classLabel: className,
      document: item.document,
      copies: Math.max(1, Math.min(MAX_ENTRIES, item.copies)),
    }));

    const result = exportClassroomBatchPdf(entries, CATALOG_BY_ID, {
      batchTitle: className ? `${className} — Foldorio` : undefined,
      className,
      teacherName,
      pageSize: currentDoc.print.pageSize,
      colorMode: currentDoc.print.colorMode,
      marginMm: currentDoc.print.marginMm,
      includeCalibrationRuler: currentDoc.print.includeCalibrationRuler,
      includeGlueOrderStrip: currentDoc.print.includeGlueOrderStrip,
      foldGuideStyle: currentDoc.print.foldGuideStyle,
      locale,
      includeTeacherSummarySheet: includeSummary,
      includeFoldGuidePerEntry,
      ...(currentPreviewImageDataUrl ? { previewImageDataUrl: currentPreviewImageDataUrl } : {}),
    });

    const baseName = sanitizeFilename(className || currentDoc.title || 'classroom-pack');
    downloadBinaryFile(result.pdfBytes, `${baseName}-classroom-pack.pdf`, 'application/pdf');
    callbacks.onDownloaded?.(result.totalPages);
    close();
  });

  btnCancel.addEventListener('click', () => close());
  closeBtn.addEventListener('click', () => close());
  root.addEventListener('click', (e) => {
    if (e.target === root) {
      close();
    }
  });

  function open(
    doc: FoldorioDocument,
    budget: PrintBudget,
    nextLocale: LocaleId,
    previewImageDataUrl?: string,
  ): void {
    currentDoc = doc;
    currentBudget = budget;
    locale = nextLocale;
    currentPreviewImageDataUrl = previewImageDataUrl;
    mode = 'copies';
    cutoutCopies = 10;
    foldGuideCopies = docHasFoldGuidePieces(doc) ? 5 : 0;
    includeSummary = true;
    includeFoldGuidePerEntry = true;
    cutoutCopiesInput.value = String(cutoutCopies);
    foldGuideCopiesInput.value = String(foldGuideCopies);
    errorEl.classList.add('hidden');
    openState = true;
    root.classList.remove('hidden');
    syncControls();
  }

  function setPreviewImageDataUrl(previewImageDataUrl: string | undefined): void {
    currentPreviewImageDataUrl = previewImageDataUrl;
  }

  function close(): void {
    if (!openState) {
      return;
    }
    openState = false;
    root.classList.add('hidden');
    callbacks.onClose?.();
  }

  return {
    root,
    open,
    setPreviewImageDataUrl,
    close,
    isOpen: () => openState,
  };
}
