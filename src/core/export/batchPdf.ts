/**
 * Foldorio Classroom Pack Batch PDF Exporter (MIT License).
 * Zero Three.js, zero DOM, zero browser APIs, zero network, zero TTS.
 *
 * Bundles 1–30 student Foldorio playsets (or N copies of one playset) into a single
 * printable PDF 1.4 document with an optional Page 1 Teacher Prep Summary Sheet.
 */

import type {
  CatalogMap,
  ClassroomBatchEntry,
  ClassroomBatchOptions,
  ClassroomBatchResult,
  ClassroomBatchSummaryRow,
  LocaleId,
  PageSizeId,
  PaperStockId,
  PrintColorMode,
  ScissorsSafetyLevel,
} from '../types.ts';
import { PAGE_SIZES_MM, SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import { compileScene } from '../snap/index.ts';
import { DEFAULT_MARGIN_MM, unfoldScene } from '../unfold/index.ts';
import { computePrintBudget, verifyScene } from '../verify/index.ts';
import {
  PdfExtGStateRegistry,
  PdfImageRegistry,
  PdfStreamBuilder,
  assemblePdfDocument,
  renderSheetContentStream,
  sheetToPdfPoint,
  type PdfPageSpec,
} from './pdf.ts';
import { renderFoldGuidePdfPages } from './foldGuide.ts';
import {
  MM_TO_PT,
  fitTextFontSizePt,
  getExportCopy,
  resolveSceneTitle,
  sanitizeWinAnsi,
} from './shared.ts';

interface BatchCopy {
  readonly defaultTitle: string;
  readonly subtitlePrefix: string;
  readonly classLabel: string;
  readonly teacherLabel: string;
  readonly kpiWorlds: string;
  readonly kpiSheets: string;
  readonly kpiPaperMode: string;
  readonly kpiSafety: string;
  readonly allSafe: string;
  readonly checkCuts: string;
  readonly toolsHeading: string;
  readonly toolScissorsGlue: string;
  readonly toolActualSize: string;
  readonly toolScoreRuler: string;
  readonly toolMarkers: string;
  readonly colNum: string;
  readonly colStudent: string;
  readonly colWorld: string;
  readonly colCopies: string;
  readonly colSheets: string;
  readonly colMinutes: string;
  readonly colSafety: string;
  readonly safetyLabel: (level: ScissorsSafetyLevel) => string;
  readonly pageRangesLabel: string;
  readonly foldGuidesRange: (range: readonly [number, number]) => string;
  readonly cutoutsRange: (range: readonly [number, number]) => string;
  readonly noneLabel: string;
  readonly footerNote: (totalPages: number) => string;
}

function formatPageRange(range: readonly [number, number], prefix: string): string {
  return range[0] === range[1] ? `${prefix} ${range[0]}` : `${prefix} ${range[0]}-${range[1]}`;
}

function getBatchCopy(locale: LocaleId): BatchCopy {
  if (locale === 'de') {
    return {
      defaultTitle: 'Foldorio Klassenpaket - Lehrer-Übersicht',
      subtitlePrefix: 'Vorbereitungsbogen',
      classLabel: 'Klasse',
      teacherLabel: 'Lehrkraft',
      kpiWorlds: 'Welten / Exemplare',
      kpiSheets: 'Druckbogen gesamt',
      kpiPaperMode: 'Papier & Druckmodus',
      kpiSafety: 'Scherensicherheit',
      allSafe: 'Alle scherensicher',
      checkCuts: 'Knifflige Schnitte prüfen',
      toolsHeading: 'Checkliste für den Basteltisch:',
      toolScissorsGlue: '[ ] Kinderscheren & Klebestifte für alle Kinder bereitlegen',
      toolActualSize: '[ ] Drucker auf 100 % Originalgröße stellen (50-mm-Lineal prüfen)',
      toolScoreRuler: '[ ] Lineal zum Vorfalzen (250 g/m² Karton enthalten)',
      toolMarkers: '[ ] Bunt- oder Filzstifte bereitlegen (Ausmal-Druck)',
      colNum: '#',
      colStudent: 'Schüler / Gruppe',
      colWorld: 'Pop-Up-Welt',
      colCopies: 'Anz.',
      colSheets: 'Bogen',
      colMinutes: 'Min.',
      colSafety: 'Schnitt',
      safetyLabel: (level) =>
        level === 'scissors-safe'
          ? 'Scherensicher'
          : level === 'tricky-cuts'
            ? 'Knifflig'
            : 'Bastel-Profi',
      pageRangesLabel: 'Druck-Reihenfolge:',
      foldGuidesRange: (range) => `Faltanleitungen: ${formatPageRange(range, 'S.')}`,
      cutoutsRange: (range) => `Ausschneidebogen: ${formatPageRange(range, 'S.')}`,
      noneLabel: 'keine',
      footerNote: (totalPages) => `Foldorio · 100 % Offline Klassenpaket · Bogen 1 / ${totalPages}`,
    };
  }
  return {
    defaultTitle: 'Foldorio Classroom Pack - Teacher Prep Summary',
    subtitlePrefix: 'Teacher Prep Sheet',
    classLabel: 'Class',
    teacherLabel: 'Teacher',
    kpiWorlds: 'Worlds / Copies',
    kpiSheets: 'Total Print Sheets',
    kpiPaperMode: 'Paper & Print Mode',
    kpiSafety: 'Scissors Safety',
    allSafe: 'All Scissors-Safe',
    checkCuts: 'Review Tricky Cuts',
    toolsHeading: 'Craft Table Prep Checklist:',
    toolScissorsGlue: '[ ] Round-tip scissors & glue sticks ready for every student',
    toolActualSize: '[ ] Print at 100% Actual Size (check 50 mm calibration ruler)',
    toolScoreRuler: '[ ] Rulers for scoring folds (250 gsm cardstock included)',
    toolMarkers: '[ ] Colored pencils or markers ready (Coloring-Page B&W mode)',
    colNum: '#',
    colStudent: 'Student / Group',
    colWorld: 'World Title',
    colCopies: 'Copies',
    colSheets: 'Sheets',
    colMinutes: 'Min',
    colSafety: 'Scissors',
    safetyLabel: (level) =>
      level === 'scissors-safe'
        ? 'Scissors-Safe'
        : level === 'tricky-cuts'
          ? 'Tricky Cuts'
          : 'Maker Only',
    pageRangesLabel: 'Print Order:',
    foldGuidesRange: (range) => `Fold-Guides: ${formatPageRange(range, 'pp.')}`,
    cutoutsRange: (range) => `Cut-Outs: ${formatPageRange(range, 'pp.')}`,
    noneLabel: 'none',
    footerNote: (totalPages) => `Foldorio · 100% Offline Classroom Pack · Sheet 1 / ${totalPages}`,
  };
}

function formatPaperStockSummary(stocks: ReadonlySet<PaperStockId>, locale: LocaleId): string {
  const parts: string[] = [];
  if (stocks.has('office-80')) {
    parts.push(locale === 'de' ? '80 g/m²' : '80 gsm');
  }
  if (stocks.has('school-160')) {
    parts.push(locale === 'de' ? '160 g/m²' : '160 gsm');
  }
  if (stocks.has('cardstock-250')) {
    parts.push(locale === 'de' ? '250 g/m²' : '250 gsm');
  }
  return parts.length > 0 ? parts.join(' + ') : locale === 'de' ? '160 g/m²' : '160 gsm';
}

function buildTeacherSummarySheetStream(
  rows: readonly ClassroomBatchSummaryRow[],
  options: {
    readonly batchTitle?: string;
    readonly className?: string;
    readonly teacherName?: string;
    readonly pageSize: PageSizeId;
    readonly colorMode: PrintColorMode;
    readonly locale: LocaleId;
    readonly totalStudentSheets: number;
    readonly totalFoldGuidePages: number;
    readonly foldGuidePageRange: readonly [number, number] | null;
    readonly cutoutPageRange: readonly [number, number] | null;
    readonly totalPages: number;
    readonly allScissorsSafe: boolean;
  },
): Uint8Array {
  const dims = PAGE_SIZES_MM[options.pageSize];
  const pageW = dims.widthMm;
  const pageH = dims.heightMm;
  const margin = 12.0;
  const usableW = pageW - margin * 2;
  const copy = getBatchCopy(options.locale);
  const exportCopy = getExportCopy(options.locale);
  const isBw = options.colorMode === 'coloring-page';

  const s = new PdfStreamBuilder();
  s.line('1 J 1 j');

  const drawBox = (
    xMm: number,
    yMm: number,
    wMm: number,
    hMm: number,
    fillRgb: readonly [number, number, number],
    strokeRgb: readonly [number, number, number],
    strokeMm = 0.25,
  ): void => {
    const bl = sheetToPdfPoint({ x: xMm, y: yMm + hMm }, pageH);
    s.setFillRgb(fillRgb[0], fillRgb[1], fillRgb[2]);
    s.setStrokeRgb(strokeRgb[0], strokeRgb[1], strokeRgb[2], strokeMm * MM_TO_PT, []);
    s.rect(bl.x, bl.y, wMm * MM_TO_PT, hMm * MM_TO_PT, true);
  };

  // ── 1. Header Banner (y = 12..28 mm) ──
  const headerTitle = sanitizeWinAnsi(options.batchTitle?.trim() || copy.defaultTitle, 64);
  const metaParts: string[] = [copy.subtitlePrefix];
  if (options.className?.trim()) {
    metaParts.push(`${copy.classLabel}: ${sanitizeWinAnsi(options.className, 24)}`);
  }
  if (options.teacherName?.trim()) {
    metaParts.push(`${copy.teacherLabel}: ${sanitizeWinAnsi(options.teacherName, 24)}`);
  }
  const metaLine = metaParts.join(' · ');

  drawBox(
    margin,
    12,
    usableW,
    16,
    isBw ? [1, 1, 1] : [0.97, 0.96, 0.92],
    isBw ? [0.2, 0.2, 0.2] : [0.78, 0.72, 0.62],
    0.3,
  );

  const titlePt = sheetToPdfPoint({ x: margin + 4, y: 18.5 }, pageH);
  s.setFillRgb(0.1, 0.12, 0.14);
  s.text(titlePt.x, titlePt.y, headerTitle, fitTextFontSizePt(headerTitle, 13.0, usableW - 10, 8.5), true, 'left');

  const metaPt = sheetToPdfPoint({ x: margin + 4, y: 24.5 }, pageH);
  s.setFillRgb(0.32, 0.34, 0.36);
  s.text(metaPt.x, metaPt.y, metaLine, fitTextFontSizePt(metaLine, 8.2, usableW - 10, 6.0), false, 'left');

  // ── 2. Totals KPI Strip (y = 31..48 mm) ──
  const stocks = new Set<PaperStockId>(rows.map((r) => r.paperStockId));
  const totalCopies = rows.reduce((sum, r) => sum + r.copies, 0);
  const paperSummary = `${options.pageSize} · ${formatPaperStockSummary(stocks, options.locale)}`;
  const modeLabel = isBw ? exportCopy.coloringModeTag : exportCopy.colorModeTag;

  const kpis = [
    {
      label: copy.kpiWorlds,
      value: `${rows.length} / ${totalCopies}`,
    },
    {
      label: copy.kpiSheets,
      value:
        options.totalFoldGuidePages > 0
          ? `${options.totalPages} (${options.totalFoldGuidePages} FG + ${options.totalStudentSheets} CO)`
          : `${options.totalStudentSheets} (+1)`,
    },
    {
      label: copy.kpiPaperMode,
      value: `${paperSummary} · ${modeLabel}`,
    },
    {
      label: copy.kpiSafety,
      value: options.allScissorsSafe ? copy.allSafe : copy.checkCuts,
    },
  ];

  const kpiGap = 3.0;
  const kpiW = (usableW - kpiGap * 3) / 4;
  for (let i = 0; i < kpis.length; i++) {
    const kpi = kpis[i]!;
    const kx = margin + i * (kpiW + kpiGap);
    const fillRgb: readonly [number, number, number] = isBw
      ? [1, 1, 1]
      : i === 3 && options.allScissorsSafe
        ? [0.92, 0.97, 0.94]
        : [0.98, 0.98, 0.97];
    const strokeRgb: readonly [number, number, number] =
      i === 3 && !isBw
        ? options.allScissorsSafe
          ? [0.18, 0.55, 0.44]
          : [0.8, 0.44, 0.2]
        : [0.75, 0.75, 0.75];
    drawBox(kx, 31, kpiW, 17, fillRgb, strokeRgb, 0.25);

    const lblPt = sheetToPdfPoint({ x: kx + 3, y: 36.2 }, pageH);
    s.setFillRgb(0.35, 0.35, 0.35);
    s.text(lblPt.x, lblPt.y, kpi.label, fitTextFontSizePt(kpi.label, 6.8, kpiW - 6, 5.2), false, 'left');

    const valPt = sheetToPdfPoint({ x: kx + 3, y: 43.4 }, pageH);
    s.setFillRgb(0.1, 0.12, 0.14);
    s.text(valPt.x, valPt.y, kpi.value, fitTextFontSizePt(kpi.value, 9.0, kpiW - 6, 5.5), true, 'left');
  }

  // ── 3. Contiguous Print Page-Range Banner & Desk Tool Checklist Box ──
  const rangeParts: string[] = [];
  if (options.foldGuidePageRange) {
    rangeParts.push(copy.foldGuidesRange(options.foldGuidePageRange));
  }
  if (options.cutoutPageRange) {
    rangeParts.push(copy.cutoutsRange(options.cutoutPageRange));
  }
  const rangeLine = `${copy.pageRangesLabel} ${rangeParts.length > 0 ? rangeParts.join(' · ') : copy.noneLabel}`;
  drawBox(
    margin,
    50.5,
    usableW,
    7.0,
    isBw ? [0.95, 0.95, 0.95] : [0.95, 0.96, 0.93],
    isBw ? [0.25, 0.25, 0.25] : [0.65, 0.68, 0.62],
    0.22,
  );
  const rpPt = sheetToPdfPoint({ x: margin + 3, y: 55.1 }, pageH);
  s.setFillRgb(0.1, 0.12, 0.14);
  s.text(rpPt.x, rpPt.y, rangeLine, fitTextFontSizePt(rangeLine, 7.2, usableW - 6, 5.2), true, 'left');

  const checkBoxTopY = 59.5;
  const toolItems: string[] = [copy.toolScissorsGlue, copy.toolActualSize];
  if (stocks.has('cardstock-250')) {
    toolItems.push(copy.toolScoreRuler);
  }
  if (isBw) {
    toolItems.push(copy.toolMarkers);
  }

  const checkBoxH = toolItems.length > 2 ? 16.5 : 12.5;
  drawBox(margin, checkBoxTopY, usableW, checkBoxH, [1, 1, 1], [0.72, 0.72, 0.72], 0.22);

  const thPt = sheetToPdfPoint({ x: margin + 3, y: checkBoxTopY + 4.1 }, pageH);
  s.setFillRgb(0.12, 0.14, 0.16);
  s.text(thPt.x, thPt.y, copy.toolsHeading, 7.2, true, 'left');

  const halfW = (usableW - 8) * 0.5;
  for (let i = 0; i < toolItems.length; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const tx = margin + 3 + col * (halfW + 3);
    const ty = checkBoxTopY + 8.6 + row * 4.3;
    const tp = sheetToPdfPoint({ x: tx, y: ty }, pageH);
    s.setFillRgb(0.22, 0.22, 0.22);
    s.text(tp.x, tp.y, toolItems[i]!, fitTextFontSizePt(toolItems[i]!, 6.6, halfW, 5.0), false, 'left');
  }

  // ── 4. Student Roster Table (up to 30 rows) ──
  const tableTopY = checkBoxTopY + checkBoxH + 3.5;
  const headerH = 6.2;
  const maxFooterY = pageH - 14;
  const availTableH = Math.max(40, maxFooterY - (tableTopY + headerH));
  const rowH = Math.min(6.4, availTableH / Math.max(1, rows.length));

  // Column x offsets (mm relative to margin, summing to usableW)
  const cNumW = 8;
  const cCopiesW = 14;
  const cSheetsW = 16;
  const cMinW = 14;
  const cSafetyW = 26;
  const flexW = Math.max(60, usableW - cNumW - cCopiesW - cSheetsW - cMinW - cSafetyW);
  const cStudentW = Math.round(flexW * 0.46);
  const cWorldW = flexW - cStudentW;

  const xNum = margin;
  const xStudent = xNum + cNumW;
  const xWorld = xStudent + cStudentW;
  const xCopies = xWorld + cWorldW;
  const xSheets = xCopies + cCopiesW;
  const xMin = xSheets + cSheetsW;
  const xSafety = xMin + cMinW;

  // Table header background
  drawBox(
    margin,
    tableTopY,
    usableW,
    headerH,
    isBw ? [0.93, 0.93, 0.93] : [0.22, 0.26, 0.3],
    [0.2, 0.22, 0.25],
    0.25,
  );
  const headerTextY = tableTopY + headerH * 0.68;
  if (isBw) {
    s.setFillRgb(0.1, 0.1, 0.1);
  } else {
    s.setFillRgb(1, 1, 1);
  }
  const drawCellText = (
    xMm: number,
    yMm: number,
    text: string,
    maxW: number,
    fontPt: number,
    bold: boolean,
    align: 'left' | 'center' | 'right' = 'left',
  ): void => {
    const clean = sanitizeWinAnsi(text);
    const drawX =
      align === 'center' ? xMm + maxW * 0.5 : align === 'right' ? xMm + maxW - 1.5 : xMm + 1.5;
    const p = sheetToPdfPoint({ x: drawX, y: yMm }, pageH);
    s.text(p.x, p.y, clean, fitTextFontSizePt(clean, fontPt, Math.max(8, maxW - 3), 4.8), bold, align);
  };

  drawCellText(xNum, headerTextY, copy.colNum, cNumW, 6.8, true, 'center');
  drawCellText(xStudent, headerTextY, copy.colStudent, cStudentW, 6.8, true, 'left');
  drawCellText(xWorld, headerTextY, copy.colWorld, cWorldW, 6.8, true, 'left');
  drawCellText(xCopies, headerTextY, copy.colCopies, cCopiesW, 6.8, true, 'center');
  drawCellText(xSheets, headerTextY, copy.colSheets, cSheetsW, 6.8, true, 'center');
  drawCellText(xMin, headerTextY, copy.colMinutes, cMinW, 6.8, true, 'center');
  drawCellText(xSafety, headerTextY, copy.colSafety, cSafetyW, 6.8, true, 'center');

  // Table rows
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    const ry = tableTopY + headerH + i * rowH;
    const bg: readonly [number, number, number] =
      i % 2 === 1 ? (isBw ? [0.97, 0.97, 0.97] : [0.97, 0.96, 0.94]) : [1, 1, 1];
    drawBox(margin, ry, usableW, rowH, bg, [0.84, 0.84, 0.84], 0.16);

    const textY = ry + rowH * 0.68;
    const basePt = rowH < 5.5 ? 6.0 : 6.8;
    s.setFillRgb(0.14, 0.16, 0.18);
    drawCellText(xNum, textY, String(i + 1), cNumW, basePt, false, 'center');
    drawCellText(xStudent, textY, r.studentName, cStudentW, basePt, true, 'left');
    drawCellText(xWorld, textY, r.sceneTitle, cWorldW, basePt, false, 'left');
    drawCellText(xCopies, textY, String(r.copies), cCopiesW, basePt, false, 'center');
    drawCellText(xSheets, textY, String(r.totalSheets), cSheetsW, basePt, false, 'center');
    drawCellText(xMin, textY, String(r.estimatedMinutes), cMinW, basePt, false, 'center');

    if (!isBw) {
      if (r.scissorsSafe === 'scissors-safe') {
        s.setFillRgb(0.12, 0.48, 0.36);
      } else if (r.scissorsSafe === 'tricky-cuts') {
        s.setFillRgb(0.72, 0.4, 0.08);
      } else {
        s.setFillRgb(0.75, 0.18, 0.18);
      }
    }
    drawCellText(xSafety, textY, copy.safetyLabel(r.scissorsSafe), cSafetyW, basePt, true, 'center');
  }

  // ── 5. Footer ──
  const footerLineY = pageH - 11.5;
  s.setStrokeRgb(0.7, 0.7, 0.7, 0.4);
  s.polyline([
    sheetToPdfPoint({ x: margin, y: footerLineY }, pageH),
    sheetToPdfPoint({ x: pageW - margin, y: footerLineY }, pageH),
  ]);
  const footerPt = sheetToPdfPoint({ x: margin, y: pageH - 8.2 }, pageH);
  s.setFillRgb(0.32, 0.32, 0.32);
  s.text(footerPt.x, footerPt.y, copy.footerNote(options.totalPages), 6.0, false, 'left');

  return s.toBytes();
}

/**
 * Bundles 1–30 student Foldorio playsets (or N copies of one playset) into a single
 * printable PDF 1.4 document with an optional 1-page Teacher Prep Summary Sheet.
 */
export function exportClassroomBatchPdf(
  entries: readonly ClassroomBatchEntry[],
  catalog: CatalogMap,
  options: ClassroomBatchOptions = {},
): ClassroomBatchResult {
  if (entries.length === 0) {
    throw new Error('Classroom batch requires at least one entry.');
  }

  const cappedEntries = entries.slice(0, SCISSORS_SAFE_CONSTANTS.CLASSROOM_BATCH_MAX_ENTRIES);
  const firstDoc = cappedEntries[0]!.document;
  const locale: LocaleId = options.locale ?? firstDoc.print.locale ?? 'en';
  const pageSize: PageSizeId = options.pageSize ?? firstDoc.print.pageSize ?? 'A4';
  const colorMode: PrintColorMode = options.colorMode ?? firstDoc.print.colorMode ?? 'color';
  const marginMm = options.marginMm ?? firstDoc.print.marginMm ?? DEFAULT_MARGIN_MM;
  const foldGuideStyle = options.foldGuideStyle ?? firstDoc.print.foldGuideStyle ?? 'clean';
  const includeCalibrationRuler =
    options.includeCalibrationRuler ?? firstDoc.print.includeCalibrationRuler ?? true;
  const includeGlueOrderStrip =
    options.includeGlueOrderStrip ?? firstDoc.print.includeGlueOrderStrip ?? true;
  const includeAttributionFooter =
    options.includeAttributionFooter ?? firstDoc.print.includeAttributionFooter ?? true;
  const includeSummary = options.includeTeacherSummarySheet !== false;
  const isSingleEntryMode = cappedEntries.length === 1;
  const clampCount = (v: number): number => Math.max(0, Math.min(30, Math.round(v)));

  const imageRegistry = new PdfImageRegistry();
  const extGStateRegistry = new PdfExtGStateRegistry();
  const rows: ClassroomBatchSummaryRow[] = [];
  const foldGuidePages: PdfPageSpec[] = [];
  const studentPages: PdfPageSpec[] = [];
  let totalStudentSheets = 0;
  let allScissorsSafe = true;

  for (let i = 0; i < cappedEntries.length; i++) {
    const entry = cappedEntries[i]!;
    let entryFoldGuideCopies: number;
    if (isSingleEntryMode) {
      if (options.foldGuideCopies !== undefined) {
        entryFoldGuideCopies = clampCount(options.foldGuideCopies);
      } else if (entry.foldGuideCopies !== undefined) {
        entryFoldGuideCopies = clampCount(entry.foldGuideCopies);
      } else if (options.includeFoldGuidePerEntry === true) {
        entryFoldGuideCopies = 1;
      } else {
        entryFoldGuideCopies = 0;
      }
    } else {
      if (entry.foldGuideCopies !== undefined) {
        entryFoldGuideCopies = clampCount(entry.foldGuideCopies);
      } else if (options.includeFoldGuidePerEntry !== false) {
        entryFoldGuideCopies = 1;
      } else {
        entryFoldGuideCopies = 0;
      }
    }

    let copies = clampCount(entry.copies ?? 1);
    if (isSingleEntryMode && copies === 0 && entryFoldGuideCopies === 0) {
      // Safeguard against empty 0-page batch when neither Cut-Outs nor Fold-Guides were requested
      copies = 1;
    }

    const compiled = compileScene(entry.document, catalog);
    const net = unfoldScene(compiled, {
      pageSize,
      marginMm,
      colorMode,
      locale,
      includeGlueOrderStrip,
    });
    const report = verifyScene(compiled);
    const budget = computePrintBudget(compiled, net, report);

    const rawName = entry.studentName?.trim()
      ? entry.studentName
      : locale === 'de'
        ? `Kind ${i + 1}`
        : `Student ${i + 1}`;
    const studentName = sanitizeWinAnsi(
      entry.classLabel?.trim() ? `${rawName} (${entry.classLabel.trim()})` : rawName,
      36,
    );
    const sceneTitle = resolveSceneTitle(compiled, locale);

    const dims = PAGE_SIZES_MM[pageSize];
    const sheets =
      net.sheets.length > 0
        ? net.sheets
        : [
            {
              pageIndex: 0,
              pageSize,
              pageWidthMm: dims.widthMm,
              pageHeightMm: dims.heightMm,
              marginMm,
              bottomReserveMm: includeGlueOrderStrip ? 24 : 14,
              placements: [],
            },
          ];

    const sheetsPerCopy = sheets.length;
    const entryTotalSheets = sheetsPerCopy * copies;
    totalStudentSheets += entryTotalSheets;
    if (budget.scissorsSafe !== 'scissors-safe') {
      allScissorsSafe = false;
    }

    rows.push({
      studentName,
      sceneTitle,
      copies,
      sheetsPerCopy,
      totalSheets: entryTotalSheets,
      estimatedMinutes: budget.minutes,
      paperStockId: entry.document.stage.paperStockId,
      scissorsSafe: budget.scissorsSafe,
    });

    // Render B&W Fold-Guide sheet(s) once per entry, then repeat into the contiguous Fold-Guides block
    if (entryFoldGuideCopies > 0) {
      const renderedGuidePages = renderFoldGuidePdfPages(compiled, net, imageRegistry, {
        pageSize,
        locale,
        previewImageDataUrl: isSingleEntryMode ? options.previewImageDataUrl : undefined,
        headerTag: isSingleEntryMode ? undefined : studentName,
        includeAttributionFooter,
      });
      for (let g = 0; g < entryFoldGuideCopies; g++) {
        for (const page of renderedGuidePages) {
          foldGuidePages.push(page);
        }
      }
    }

    // Render Cut-Out sheet(s) once per entry, then repeat into the contiguous Cut-Outs block
    if (copies > 0) {
      const renderedCopyPages: PdfPageSpec[] = sheets.map((sheet) => {
        const rendered = renderSheetContentStream(
          compiled,
          net,
          sheet,
          sheets.length,
          locale,
          colorMode,
          foldGuideStyle,
          includeCalibrationRuler,
          includeGlueOrderStrip,
          imageRegistry,
          studentName,
          extGStateRegistry,
          isSingleEntryMode && sheet.pageIndex === 0 ? options.previewImageDataUrl : undefined,
          includeAttributionFooter,
        );
        return {
          widthMm: sheet.pageWidthMm,
          heightMm: sheet.pageHeightMm,
          streamBytes: rendered.streamBytes,
          xObjectNames: rendered.xObjectNames,
          extGStateNames: rendered.extGStateNames,
        };
      });

      for (let c = 0; c < copies; c++) {
        for (const page of renderedCopyPages) {
          studentPages.push(page);
        }
      }
    }
  }

  const totalFoldGuidePages = foldGuidePages.length;
  const totalPages = (includeSummary ? 1 : 0) + totalFoldGuidePages + totalStudentSheets;

  let pageCursor = includeSummary ? 2 : 1;
  const foldGuidePageRange: readonly [number, number] | null =
    totalFoldGuidePages > 0 ? [pageCursor, pageCursor + totalFoldGuidePages - 1] : null;
  pageCursor += totalFoldGuidePages;
  const cutoutPageRange: readonly [number, number] | null =
    totalStudentSheets > 0 ? [pageCursor, pageCursor + totalStudentSheets - 1] : null;

  // Contiguous page order: [Teacher Summary Sheet] -> [All B&W Fold-Guides] -> [All Cut-Out Sheets]
  const allPages: PdfPageSpec[] = [];

  if (includeSummary) {
    const dims = PAGE_SIZES_MM[pageSize];
    const summaryBytes = buildTeacherSummarySheetStream(rows, {
      batchTitle: options.batchTitle,
      className: options.className,
      teacherName: options.teacherName,
      pageSize,
      colorMode,
      locale,
      totalStudentSheets,
      totalFoldGuidePages,
      foldGuidePageRange,
      cutoutPageRange,
      totalPages,
      allScissorsSafe,
    });
    allPages.push({
      widthMm: dims.widthMm,
      heightMm: dims.heightMm,
      streamBytes: summaryBytes,
      xObjectNames: [],
    });
  }

  for (const page of foldGuidePages) {
    allPages.push(page);
  }
  for (const page of studentPages) {
    allPages.push(page);
  }

  const pdfBytes = assemblePdfDocument(allPages, imageRegistry, extGStateRegistry);

  return {
    pdfBytes,
    totalPages,
    totalStudentSheets,
    totalFoldGuidePages,
    foldGuidePageRange,
    cutoutPageRange,
    hasSummarySheet: includeSummary,
    entriesCount: cappedEntries.length,
    allScissorsSafe,
    rows,
  };
}
