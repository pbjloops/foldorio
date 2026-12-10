/**
 * Classroom Pack Batch PDF Modal (Teachers, 100% Offline).
 *
 * Mode 1: Print 2–30 copies of the current world in one classroom PDF.
 * Mode 2: Bundle 1–30 student `.foldorio.json` files with editable student names & copy counts.
 * Optionally prepends a 1-page Teacher Prep Summary Sheet and downloads a single `.pdf`.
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
  open(doc: FoldorioDocument, budget: PrintBudget, locale: LocaleId): void;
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

export function createBatchPrintModal(
  callbacks: BatchPrintModalCallbacks = {},
): BatchPrintModalComponent {
  let locale: LocaleId = 'en';
  let openState = false;
  let currentDoc: FoldorioDocument | null = null;
  let currentBudget: PrintBudget | null = null;
  let mode: 'copies' | 'bundle' = 'copies';
  let classCopies = 10;
  let includeSummary = true;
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

  // Mode 1: Copies panel
  const copiesPanel = el('div', 'f-batch-panel');
  const copiesLabel = el('label', 'f-field-label');
  const copiesSpan = el('span');
  const copiesInput = el('input', 'f-input', {
    type: 'number',
    min: '2',
    max: String(MAX_ENTRIES),
    value: String(classCopies),
    'data-testid': 'batch-copies-input',
  });
  copiesLabel.append(copiesSpan, copiesInput);
  copiesPanel.append(copiesLabel);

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

  const rosterList = el('div', 'f-batch-roster');
  bundlePanel.append(filePickerLabel, rosterList);

  // Teacher summary checkbox
  const summaryLabel = el('label', 'f-pro-toggle-row');
  const summaryCheck = el('input', 'f-pro-checkbox', {
    type: 'checkbox',
    checked: 'checked',
    'data-testid': 'batch-include-summary',
  });
  const summarySpan = el('span');
  summaryLabel.append(summaryCheck, summarySpan);

  // Live stats & error banner
  const statsBox = el('div', 'f-batch-stats', { 'data-testid': 'batch-stats' });
  const errorEl = el('div', 'f-modal-error hidden');

  body.append(modeRow, metaGrid, copiesPanel, bundlePanel, summaryLabel, statsBox, errorEl);

  // Footer
  const footer = el('div', 'f-modal-footer');
  const btnCancel = el('button', 'f-btn f-btn-outline', { type: 'button' });
  const btnDownload = el('button', 'f-btn f-btn-primary', {
    type: 'button',
    'data-testid': 'batch-download-pdf',
  });
  footer.append(btnCancel, btnDownload);

  dialog.append(header, body, footer);
  root.append(dialog);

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

  function updateStats(): void {
    const summaryPages = includeSummary ? 1 : 0;
    const sheetsPerCurrent = currentBudget?.sheets ?? 1;
    let entriesCount = 0;
    let totalSheets = summaryPages;

    if (mode === 'copies') {
      const clamped = Math.max(2, Math.min(MAX_ENTRIES, classCopies));
      entriesCount = clamped;
      totalSheets += clamped * sheetsPerCurrent;
    } else {
      entriesCount = roster.length;
      const totalCopies = roster.reduce((acc, r) => acc + Math.max(1, r.copies), 0);
      totalSheets += totalCopies * Math.max(1, sheetsPerCurrent);
    }

    const status =
      currentBudget?.scissorsSafe === 'scissors-safe'
        ? `${t(locale, 'budgetScissorsSafe')} ✓`
        : currentBudget?.scissorsSafe === 'tricky-cuts'
          ? t(locale, 'budgetTrickyCuts')
          : t(locale, 'budgetMakerOnly');

    statsBox.textContent = t(locale, 'batchSummaryStats')
      .replace('{entries}', String(entriesCount))
      .replace('{sheets}', String(totalSheets))
      .replace('{status}', status);

    btnDownload.disabled = mode === 'bundle' && roster.length === 0;
  }

  function syncControls(): void {
    titleEl.textContent = t(locale, 'batchModalTitle');
    subtitleEl.textContent = t(locale, 'batchSectionDesc');

    btnModeCopies.textContent = t(locale, 'batchModeCopies');
    btnModeBundle.textContent = t(locale, 'batchModeBundle');
    btnModeCopies.classList.toggle('is-active', mode === 'copies');
    btnModeBundle.classList.toggle('is-active', mode === 'bundle');

    copiesPanel.classList.toggle('hidden', mode !== 'copies');
    bundlePanel.classList.toggle('hidden', mode !== 'bundle');

    classSpan.textContent = t(locale, 'batchClassNameLabel');
    classInput.placeholder = t(locale, 'batchClassNamePlaceholder');
    teacherSpan.textContent = t(locale, 'batchTeacherNameLabel');
    teacherInput.placeholder = t(locale, 'batchTeacherNamePlaceholder');

    copiesSpan.textContent = t(locale, 'batchCopiesLabel');
    fileBtnSpan.textContent = t(locale, 'batchAddFilesBtn');
    summarySpan.textContent = t(locale, 'batchIncludeSummaryLabel');
    summaryCheck.checked = includeSummary;

    btnCancel.textContent = t(locale, 'drawCancel');
    btnDownload.textContent = t(locale, 'batchDownloadPdf');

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

  copiesInput.addEventListener('input', () => {
    const v = Number(copiesInput.value);
    if (Number.isFinite(v)) {
      classCopies = Math.max(2, Math.min(MAX_ENTRIES, Math.round(v)));
    }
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

  btnDownload.addEventListener('click', () => {
    if (!currentDoc) {
      return;
    }
    errorEl.classList.add('hidden');

    const className = classInput.value.trim() || undefined;
    const teacherName = teacherInput.value.trim() || undefined;

    let entries: ClassroomBatchEntry[];
    if (mode === 'copies') {
      const copies = Math.max(2, Math.min(MAX_ENTRIES, Number(copiesInput.value) || classCopies));
      entries = [
        {
          studentName: className ?? (locale === 'de' ? 'Klasse' : 'Class'),
          classLabel: className,
          document: currentDoc,
          copies,
        },
      ];
    } else {
      if (roster.length === 0) {
        errorEl.textContent = t(locale, 'batchEmptyError');
        errorEl.classList.remove('hidden');
        return;
      }
      entries = roster.slice(0, MAX_ENTRIES).map((item) => ({
        studentName: item.studentName.trim() || item.document.title || 'Student',
        classLabel: className,
        document: item.document,
        copies: Math.max(1, Math.min(MAX_ENTRIES, item.copies)),
      }));
    }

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

  function open(doc: FoldorioDocument, budget: PrintBudget, nextLocale: LocaleId): void {
    currentDoc = doc;
    currentBudget = budget;
    locale = nextLocale;
    mode = 'copies';
    classCopies = 10;
    includeSummary = true;
    copiesInput.value = String(classCopies);
    errorEl.classList.add('hidden');
    openState = true;
    root.classList.remove('hidden');
    syncControls();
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
    close,
    isOpen: () => openState,
  };
}
