/**
 * Multi-Spread Pop-Up Book PDF 1.4 Exporter (MIT License).
 * Zero Three.js, zero DOM, zero browser APIs, zero network, zero TTS.
 *
 * Prepends a printable Front/Back Book Cover & Back-to-Back Spine-Binding Guide Sheet
 * (with exact 50 mm calibration ruler, dynamic spine gusset, 45° vector-hatched glue zones,
 * and numbered spread binding order) followed by all linked spreads' print sheets.
 */

import type {
  BookExportOptions,
  BookExportResult,
  BookSpreadSummary,
  CatalogMap,
  FoldGuideStyle,
  FoldorioBookDocument,
  LocaleId,
  PageSizeId,
  Polygon2D,
  PrintColorMode,
  ScissorsSafetyLevel,
} from '../types.ts';
import { PAGE_SIZES_MM, SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import { getPaperStock } from '../model/index.ts';
import { compileScene } from '../snap/index.ts';
import { DEFAULT_MARGIN_MM, unfoldScene } from '../unfold/index.ts';
import { computePrintBudget, verifyScene } from '../verify/index.ts';
import {
  PdfExtGStateRegistry,
  PdfImageRegistry,
  PdfStreamBuilder,
  assemblePdfDocument,
  drawCalibrationRuler,
  drawPdfAttributionFooter,
  drawReferencePreviewCard,
  drawVectorHatchedPolygon,
  renderSheetContentStream,
  sheetToPdfPoint,
  type PdfPageSpec,
} from './pdf.ts';
import { renderFoldGuidePdfPages } from './foldGuide.ts';
import {
  HALO_WHITE_RGB,
  HALO_WIDTH_MM,
  MM_TO_PT,
  fitTextFontSizePt,
  getExportCopy,
  parseHexRgb,
  resolveSceneTitle,
  sanitizeWinAnsi,
} from './shared.ts';

interface BookPdfCopy {
  readonly coverSheetSubtitle: string;
  readonly frontCoverLabel: string;
  readonly backCoverLabel: string;
  readonly spineLabel: (thicknessMm: number, spreadCount: number) => string;
  readonly glueFrontZone: string;
  readonly glueBackZone: (lastSpread: number) => string;
  readonly bindingHeading: string;
  readonly bindingStepIntro: (spreadCount: number) => string;
  readonly bindingStepLink: (fromSpread: number, toSpread: number) => string;
  readonly bindingStepWrap: (thicknessMm: number, lastSpread: number) => string;
  readonly spreadTableHeading: string;
  readonly colNum: string;
  readonly colSpread: string;
  readonly colSheets: string;
  readonly colMinutes: string;
  readonly colSafety: string;
  readonly spreadTag: (idx: number, total: number, title: string) => string;
  readonly safetyLabel: (level: ScissorsSafetyLevel) => string;
  readonly actualSizeNote: (scale: number, coverW: number, panelH: number) => string;
  readonly footerBrand: string;
}

function getBookPdfCopy(locale: LocaleId): BookPdfCopy {
  if (locale === 'de') {
    return {
      coverSheetSubtitle: 'Pop-Up-Buch · Umschlag & Buchrücken-Anleitung',
      frontCoverLabel: 'TITELSEITE (AUSSEN)',
      backCoverLabel: 'RÜCKSEITE (AUSSEN)',
      spineLabel: (mm, count) => `BUCHRÜCKEN · ${mm.toFixed(1)} mm (${count} Doppelseiten)`,
      glueFrontZone: 'Klebezone: Doppelseite 1 Vorderseite hier einkleben',
      glueBackZone: (n) => `Klebezone: Doppelseite ${n} Rückseite hier einkleben`,
      bindingHeading: 'Rücken-an-Rücken Bindung (Klebe-Reihenfolge):',
      bindingStepIntro: (n) =>
        `1. Alle ${n} Doppelseiten mittig falzen (Talfalte) und Pop-Up-Elemente einkleben.`,
      bindingStepLink: (a, b) =>
        `Doppelseite ${a} Rückseite -> an Doppelseite ${b} Vorderseite kleben`,
      bindingStepWrap: (mm, n) =>
        `Umschlag um den Buchrücken (${mm.toFixed(1)} mm) falten: Doppelseite 1 vorn & Doppelseite ${n} hinten einkleben.`,
      spreadTableHeading: 'Doppelseiten-Übersicht:',
      colNum: '#',
      colSpread: 'Doppelseite',
      colSheets: 'Bogen',
      colMinutes: 'Min.',
      colSafety: 'Schnitt',
      spreadTag: (idx, total, title) => `Doppelseite ${idx}/${total} · ${title}`,
      safetyLabel: (level) =>
        level === 'scissors-safe'
          ? 'Scherensicher'
          : level === 'tricky-cuts'
            ? 'Knifflig'
            : 'Bastel-Profi',
      actualSizeNote: (scale, w, h) =>
        scale >= 0.999
          ? `1:1 Originalgröße (${Math.round(w)} x ${Math.round(h)} mm je Deckel)`
          : `Angepasster Umschlag (${Math.round(scale * 100)} % · Bühne ${Math.round(w)} x ${Math.round(h)} mm)`,
      footerBrand: 'Foldorio · 100 % Offline Pop-Up-Buch',
    };
  }
  return {
    coverSheetSubtitle: 'Pop-Up Book · Cover & Spine-Binding Sheet',
    frontCoverLabel: 'FRONT COVER (OUTSIDE)',
    backCoverLabel: 'BACK COVER (OUTSIDE)',
    spineLabel: (mm, count) => `SPINE GUSSET · ${mm.toFixed(1)} mm (${count} spreads)`,
    glueFrontZone: 'Glue Zone: Attach Spread 1 Front here',
    glueBackZone: (n) => `Glue Zone: Attach Spread ${n} Back here`,
    bindingHeading: 'Back-to-Back Spine-Binding Guide:',
    bindingStepIntro: (n) =>
      `1. Fold all ${n} spreads along their center valley fold and glue pop-ups.`,
    bindingStepLink: (a, b) => `Spread ${a} Back -> Glue to Spread ${b} Front`,
    bindingStepWrap: (mm, n) =>
      `Wrap cover around spine (${mm.toFixed(1)} mm gusset): glue Spread 1 Front & Spread ${n} Back.`,
    spreadTableHeading: 'Spread Order:',
    colNum: '#',
    colSpread: 'Spread Title',
    colSheets: 'Sheets',
    colMinutes: 'Min',
    colSafety: 'Scissors',
    spreadTag: (idx, total, title) => `Spread ${idx} of ${total} · ${title}`,
    safetyLabel: (level) =>
      level === 'scissors-safe'
        ? 'Scissors-Safe'
        : level === 'tricky-cuts'
          ? 'Tricky Cuts'
          : 'Maker Only',
    actualSizeNote: (scale, w, h) =>
      scale >= 0.999
        ? `1:1 Actual Size (${Math.round(w)} x ${Math.round(h)} mm per cover panel)`
        : `Fitted Cover (${Math.round(scale * 100)}% · Stage ${Math.round(w)} x ${Math.round(h)} mm)`,
    footerBrand: 'Foldorio · 100% Offline Pop-Up Book',
  };
}

function resolveBookTitle(book: FoldorioBookDocument, locale: LocaleId): string {
  const raw =
    locale === 'de' && book.titleDe && book.titleDe.trim().length > 0
      ? book.titleDe
      : book.title || 'Foldorio Pop-Up Book';
  return sanitizeWinAnsi(raw, SCISSORS_SAFE_CONSTANTS.BOOK_COVER_TITLE_MAX_CHARS);
}

function resolveBookAuthor(book: FoldorioBookDocument, locale: LocaleId): string {
  const raw =
    locale === 'de' && book.authorDe && book.authorDe.trim().length > 0
      ? book.authorDe
      : book.author ?? '';
  return sanitizeWinAnsi(raw, SCISSORS_SAFE_CONSTANTS.BOOK_COVER_AUTHOR_MAX_CHARS);
}

function buildBookCoverSheetStream(
  book: FoldorioBookDocument,
  spreadSummaries: readonly BookSpreadSummary[],
  options: {
    readonly pageSize: PageSizeId;
    readonly colorMode: PrintColorMode;
    readonly locale: LocaleId;
    readonly totalPages: number;
    readonly includeCalibrationRuler: boolean;
    readonly previewImageDataUrl?: string;
    readonly includeAttributionFooter: boolean;
  },
  imageRegistry: PdfImageRegistry = new PdfImageRegistry(),
): { readonly streamBytes: Uint8Array; readonly xObjectNames: readonly string[] } {
  const dims = PAGE_SIZES_MM[options.pageSize];
  const pageW = dims.widthMm;
  const pageH = dims.heightMm;
  const textInset = Math.max(10, SCISSORS_SAFE_CONSTANTS.TEXT_INSET_MM);
  const usableW = pageW - textInset * 2;
  const isBw = options.colorMode === 'coloring-page';
  const copy = getBookPdfCopy(options.locale);
  const exportCopy = getExportCopy(options.locale);

  const firstSpread = book.spreads[0]!;
  const paperStock = getPaperStock(firstSpread.stage.paperStockId);
  const spineThicknessMm = book.spreads.length * paperStock.thicknessMm * 2 + 2.0;

  const bookTitle = resolveBookTitle(book, options.locale);
  const bookAuthor = resolveBookAuthor(book, options.locale);
  const paperText = exportCopy.paperLabel(options.pageSize, paperStock.gsm);
  const modeTag = isBw ? exportCopy.coloringModeTag : exportCopy.colorModeTag;

  const s = new PdfStreamBuilder();
  s.line('1 J 1 j');

  const drawRectMm = (
    xMm: number,
    yMm: number,
    wMm: number,
    hMm: number,
    fillRgb: readonly [number, number, number],
    strokeRgb: readonly [number, number, number] | null,
    strokeMm = 0.25,
  ): void => {
    const bl = sheetToPdfPoint({ x: xMm, y: yMm + hMm }, pageH);
    s.setFillRgb(fillRgb[0], fillRgb[1], fillRgb[2]);
    if (strokeRgb) {
      s.setStrokeRgb(strokeRgb[0], strokeRgb[1], strokeRgb[2], strokeMm * MM_TO_PT, []);
      s.rect(bl.x, bl.y, wMm * MM_TO_PT, hMm * MM_TO_PT, true);
    } else {
      s.line(`${(bl.x).toFixed(4)} ${(bl.y).toFixed(4)} ${(wMm * MM_TO_PT).toFixed(4)} ${(hMm * MM_TO_PT).toFixed(4)} re`);
      s.line('f');
    }
  };

  // ── 1. Top Header Bar (y = 10..20.5 mm) ──
  const headerY = 10.0;
  const headerH = 10.5;
  drawRectMm(
    textInset,
    headerY,
    usableW,
    headerH,
    isBw ? [1, 1, 1] : [0.97, 0.96, 0.92],
    isBw ? [0.2, 0.2, 0.2] : [0.76, 0.7, 0.6],
    0.26,
  );

  const headTitlePt = sheetToPdfPoint({ x: textInset + 3.0, y: headerY + 4.4 }, pageH);
  s.setFillRgb(0.1, 0.12, 0.14);
  s.text(
    headTitlePt.x,
    headTitlePt.y,
    bookTitle,
    fitTextFontSizePt(bookTitle, 10.5, usableW - 44, 7.0),
    true,
    'left',
  );

  const headSubPt = sheetToPdfPoint({ x: textInset + 3.0, y: headerY + 8.4 }, pageH);
  s.setFillRgb(0.3, 0.32, 0.35);
  const subLine = `${copy.coverSheetSubtitle} · ${paperText} · ${modeTag}`;
  s.text(
    headSubPt.x,
    headSubPt.y,
    subLine,
    fitTextFontSizePt(subLine, 6.6, usableW - 44, 5.0),
    false,
    'left',
  );

  const pageNumPt = sheetToPdfPoint({ x: pageW - textInset - 3.0, y: headerY + 6.4 }, pageH);
  s.setFillRgb(0.25, 0.27, 0.3);
  s.text(pageNumPt.x, pageNumPt.y, exportCopy.pageLabel(1, options.totalPages), 7.0, true, 'right');

  // ── 2. Printable Front/Back Book Cover & Central Spine-Binding Fold Zone ──
  const naturalCoverW = firstSpread.stage.widthMm;
  const naturalPanelH = firstSpread.stage.heightMm * 0.5;
  const naturalTotalH = naturalPanelH * 2 + spineThicknessMm;

  const maxCoverW = pageW - 20.0;
  const maxCoverH = pageH - 134.0; // Leaves generous space for Binding Guide + Spread Table + 50 mm Ruler
  const coverScale = Math.min(1, maxCoverW / naturalCoverW, maxCoverH / naturalTotalH);

  const coverW = naturalCoverW * coverScale;
  const panelH = naturalPanelH * coverScale;
  const spineH = Math.max(2.6, spineThicknessMm * coverScale);
  const totalCoverH = panelH * 2 + spineH;

  const coverX = (pageW - coverW) * 0.5;
  const coverY = headerY + headerH + 3.5;
  const spineTopY = coverY + panelH;
  const spineBotY = spineTopY + spineH;
  const coverBotY = coverY + totalCoverH;

  const coverFillRgb: readonly [number, number, number] = isBw
    ? [1, 1, 1]
    : parseHexRgb(book.coverColor);
  const frameStrokeRgb: readonly [number, number, number] = isBw
    ? [0.13, 0.13, 0.13]
    : [0.22, 0.25, 0.28];

  // Fill Back Cover & Front Cover panels
  drawRectMm(coverX, coverY, coverW, panelH, coverFillRgb, null);
  drawRectMm(coverX, spineBotY, coverW, panelH, coverFillRgb, null);

  // Decorative inner border frames (crisp coloring outline in B&W mode, subtle accent frame in Color mode)
  const frameInset = 4.2;
  const glueBandH = Math.min(8.0, Math.max(5.5, panelH * 0.13));

  // Back Cover decorative frame (above its inner glue zone)
  const backFrameH = Math.max(12, panelH - glueBandH - frameInset * 2);
  drawRectMm(
    coverX + frameInset,
    coverY + frameInset,
    coverW - frameInset * 2,
    backFrameH,
    isBw ? [1, 1, 1] : coverFillRgb,
    frameStrokeRgb,
    isBw ? 0.36 : 0.22,
  );

  // Front Cover decorative frame (below its inner glue zone)
  const frontFrameY = spineBotY + glueBandH + frameInset;
  const frontFrameH = Math.max(12, panelH - glueBandH - frameInset * 2);
  drawRectMm(
    coverX + frameInset,
    frontFrameY,
    coverW - frameInset * 2,
    frontFrameH,
    isBw ? [1, 1, 1] : coverFillRgb,
    frameStrokeRgb,
    isBw ? 0.36 : 0.22,
  );

  // 45° vector-hatched Glue Zones (Back Cover inner band + Spine Gusset + Front Cover inner band)
  const backGluePoly: Polygon2D = [
    { x: coverX + 2.0, y: spineTopY - glueBandH },
    { x: coverX + coverW - 2.0, y: spineTopY - glueBandH },
    { x: coverX + coverW - 2.0, y: spineTopY },
    { x: coverX + 2.0, y: spineTopY },
  ];
  const spinePoly: Polygon2D = [
    { x: coverX, y: spineTopY },
    { x: coverX + coverW, y: spineTopY },
    { x: coverX + coverW, y: spineBotY },
    { x: coverX, y: spineBotY },
  ];
  const frontGluePoly: Polygon2D = [
    { x: coverX + 2.0, y: spineBotY },
    { x: coverX + coverW - 2.0, y: spineBotY },
    { x: coverX + coverW - 2.0, y: spineBotY + glueBandH },
    { x: coverX + 2.0, y: spineBotY + glueBandH },
  ];

  drawVectorHatchedPolygon(s, backGluePoly, pageH, options.colorMode, true);
  drawVectorHatchedPolygon(s, spinePoly, pageH, options.colorMode, false);
  drawVectorHatchedPolygon(s, frontGluePoly, pageH, options.colorMode, true);

  // Crisp white label pills over the glue bands so instructions remain legible over 45° hatch
  const drawCenteredPillLabel = (
    cxMm: number,
    cyMm: number,
    label: string,
    maxW: number,
    fontPt: number,
    bold = false,
  ): void => {
    const clean = sanitizeWinAnsi(label);
    const sz = fitTextFontSizePt(clean, fontPt, maxW - 4, 4.4);
    const pillW = Math.min(maxW, Math.max(24, (clean.length * sz * 0.54) / MM_TO_PT + 5.0));
    const pillH = Math.max(3.0, (sz / MM_TO_PT) * 1.45);
    drawRectMm(cxMm - pillW * 0.5, cyMm - pillH * 0.5, pillW, pillH, [1, 1, 1], [0.55, 0.55, 0.55], 0.16);
    const pt = sheetToPdfPoint({ x: cxMm, y: cyMm }, pageH);
    s.setFillRgb(0.15, 0.17, 0.2);
    s.text(pt.x, pt.y - sz * 0.33, clean, sz, bold, 'center');
  };

  const coverCenterX = coverX + coverW * 0.5;
  drawCenteredPillLabel(
    coverCenterX,
    spineTopY - glueBandH * 0.5,
    copy.glueBackZone(book.spreads.length),
    coverW - 14,
    5.4,
    false,
  );
  drawCenteredPillLabel(
    coverCenterX,
    spineBotY + glueBandH * 0.5,
    copy.glueFrontZone,
    coverW - 14,
    5.4,
    false,
  );

  // Back Cover Content (top panel)
  const backLabelPt = sheetToPdfPoint({ x: coverCenterX, y: coverY + frameInset + 5.2 }, pageH);
  s.setFillRgb(0.32, 0.34, 0.36);
  s.text(backLabelPt.x, backLabelPt.y, copy.backCoverLabel, 6.2, true, 'center');

  const backPlaqueW = Math.min(coverW - 24, 118);
  const backPlaqueH = 16.0;
  const backPlaqueY = coverY + frameInset + (backFrameH - backPlaqueH) * 0.5 + 1.5;
  drawRectMm(
    coverCenterX - backPlaqueW * 0.5,
    backPlaqueY,
    backPlaqueW,
    backPlaqueH,
    isBw ? [1, 1, 1] : [0.98, 0.96, 0.91],
    frameStrokeRgb,
    isBw ? 0.3 : 0.24,
  );
  const backBrandPt = sheetToPdfPoint({ x: coverCenterX, y: backPlaqueY + 6.4 }, pageH);
  s.setFillRgb(0.12, 0.14, 0.16);
  s.text(
    backBrandPt.x,
    backBrandPt.y,
    bookTitle,
    fitTextFontSizePt(bookTitle, 8.8, backPlaqueW - 8, 5.8),
    true,
    'center',
  );
  const backNote = copy.actualSizeNote(coverScale, naturalCoverW, naturalPanelH);
  const backNotePt = sheetToPdfPoint({ x: coverCenterX, y: backPlaqueY + 12.2 }, pageH);
  s.setFillRgb(0.32, 0.34, 0.36);
  s.text(
    backNotePt.x,
    backNotePt.y,
    backNote,
    fitTextFontSizePt(backNote, 5.8, backPlaqueW - 8, 4.6),
    false,
    'center',
  );

  // Front Cover Content (bottom panel — hero title plaque + optional 3D reference preview)
  const usedXObjectNames: string[] = [];
  const registeredPreview = options.previewImageDataUrl
    ? imageRegistry.register(options.previewImageDataUrl)
    : null;
  if (registeredPreview) {
    usedXObjectNames.push(registeredPreview.name);
  }

  const innerFrameW = coverW - frameInset * 2;
  const frontPlaqueH = Math.min(frontFrameH - 10, 26.0);
  const frontPlaqueY = frontFrameY + (frontFrameH - frontPlaqueH) * 0.44;
  let frontPlaqueX: number;
  let frontPlaqueW: number;

  if (registeredPreview) {
    const previewH = frontPlaqueH;
    const previewW = Math.min(previewH * 1.45, innerFrameW * 0.34);
    const sidePad = 5.5;
    const gap = 4.5;
    const previewX = coverX + coverW - frameInset - sidePad - previewW;
    frontPlaqueX = coverX + frameInset + sidePad;
    frontPlaqueW = Math.max(48, previewX - gap - frontPlaqueX);
    drawReferencePreviewCard(
      s,
      registeredPreview,
      previewX,
      frontPlaqueY,
      previewW,
      previewH,
      pageH,
      options.colorMode,
      exportCopy.preview3dLabel,
    );
  } else {
    frontPlaqueW = Math.min(coverW - 20, 134);
    frontPlaqueX = coverCenterX - frontPlaqueW * 0.5;
  }

  const plaqueCenterX = frontPlaqueX + frontPlaqueW * 0.5;
  drawRectMm(
    frontPlaqueX,
    frontPlaqueY,
    frontPlaqueW,
    frontPlaqueH,
    isBw ? [1, 1, 1] : [0.99, 0.97, 0.92],
    frameStrokeRgb,
    isBw ? 0.38 : 0.3,
  );

  if (bookAuthor) {
    const tPt = sheetToPdfPoint({ x: plaqueCenterX, y: frontPlaqueY + frontPlaqueH * 0.44 }, pageH);
    s.setFillRgb(0.1, 0.12, 0.14);
    s.text(
      tPt.x,
      tPt.y,
      bookTitle,
      fitTextFontSizePt(bookTitle, 14.0, frontPlaqueW - 10, 8.0),
      true,
      'center',
    );
    const aPt = sheetToPdfPoint({ x: plaqueCenterX, y: frontPlaqueY + frontPlaqueH * 0.78 }, pageH);
    s.setFillRgb(0.28, 0.3, 0.32);
    s.text(
      aPt.x,
      aPt.y,
      bookAuthor,
      fitTextFontSizePt(bookAuthor, 9.0, frontPlaqueW - 10, 6.0),
      false,
      'center',
    );
  } else {
    const tPt = sheetToPdfPoint({ x: plaqueCenterX, y: frontPlaqueY + frontPlaqueH * 0.58 }, pageH);
    s.setFillRgb(0.1, 0.12, 0.14);
    s.text(
      tPt.x,
      tPt.y,
      bookTitle,
      fitTextFontSizePt(bookTitle, 14.5, frontPlaqueW - 10, 8.0),
      true,
      'center',
    );
  }

  const frontTagPt = sheetToPdfPoint({ x: coverCenterX, y: coverBotY - frameInset - 2.2 }, pageH);
  s.setFillRgb(0.32, 0.34, 0.36);
  s.text(frontTagPt.x, frontTagPt.y, copy.frontCoverLabel, 6.2, true, 'center');

  // Spine Valley Fold Lines (top & bottom of spine gusset)
  for (const foldY of [spineTopY, spineBotY]) {
    const pts = [
      sheetToPdfPoint({ x: coverX, y: foldY }, pageH),
      sheetToPdfPoint({ x: coverX + coverW, y: foldY }, pageH),
    ];
    if (!isBw) {
      s.setStrokeRgb(
        HALO_WHITE_RGB[0],
        HALO_WHITE_RGB[1],
        HALO_WHITE_RGB[2],
        HALO_WIDTH_MM * MM_TO_PT,
        [],
      );
      s.polyline(pts, false);
    }
    s.setStrokeStyle('valley', options.colorMode);
    s.polyline(pts, false);
  }

  // Spine gusset label (placed cleanly centered along spine)
  drawCenteredPillLabel(
    coverCenterX,
    spineTopY + spineH * 0.5,
    copy.spineLabel(spineThicknessMm, book.spreads.length),
    coverW - 24,
    5.2,
    true,
  );

  // Outer solid cut outline around the complete unfolded book cover
  s.setStrokeStyle('cut', options.colorMode);
  s.polyline(
    [
      sheetToPdfPoint({ x: coverX, y: coverY }, pageH),
      sheetToPdfPoint({ x: coverX + coverW, y: coverY }, pageH),
      sheetToPdfPoint({ x: coverX + coverW, y: coverBotY }, pageH),
      sheetToPdfPoint({ x: coverX, y: coverBotY }, pageH),
    ],
    true,
  );

  // ── 3. Back-to-Back Spine-Binding Guide & Spread Order Strip ──
  const guideTopY = coverBotY + 5.5;
  const bindingSteps: string[] = [copy.bindingStepIntro(book.spreads.length)];
  for (let i = 1; i < book.spreads.length; i++) {
    bindingSteps.push(`${i + 1}. ${copy.bindingStepLink(i, i + 1)}`);
  }
  bindingSteps.push(
    `${book.spreads.length + 1}. ${copy.bindingStepWrap(spineThicknessMm, book.spreads.length)}`,
  );

  const stepLineH = 4.2;
  const bindingBoxH = 7.5 + bindingSteps.length * stepLineH;
  drawRectMm(
    textInset,
    guideTopY,
    usableW,
    bindingBoxH,
    isBw ? [1, 1, 1] : [0.98, 0.97, 0.95],
    [0.72, 0.72, 0.72],
    0.22,
  );

  const bhPt = sheetToPdfPoint({ x: textInset + 3.0, y: guideTopY + 4.4 }, pageH);
  s.setFillRgb(0.1, 0.12, 0.14);
  s.text(bhPt.x, bhPt.y, copy.bindingHeading, 7.2, true, 'left');

  s.setFillRgb(0.2, 0.22, 0.24);
  for (let i = 0; i < bindingSteps.length; i++) {
    const stepText = bindingSteps[i]!;
    const sp = sheetToPdfPoint(
      { x: textInset + 3.5, y: guideTopY + 8.8 + i * stepLineH },
      pageH,
    );
    s.text(sp.x, sp.y, stepText, fitTextFontSizePt(stepText, 6.5, usableW - 8, 5.0), false, 'left');
  }

  // Spread Order Table (2..4 rows)
  const tableTopY = guideTopY + bindingBoxH + 3.8;
  const tableHeadH = 5.6;
  const tableRowH = 5.4;

  const cNumW = 8;
  const cSheetsW = 18;
  const cMinW = 16;
  const cSafetyW = 30;
  const cSpreadW = Math.max(60, usableW - cNumW - cSheetsW - cMinW - cSafetyW);

  const xNum = textInset;
  const xSpread = xNum + cNumW;
  const xSheets = xSpread + cSpreadW;
  const xMin = xSheets + cSheetsW;
  const xSafety = xMin + cMinW;

  drawRectMm(
    textInset,
    tableTopY,
    usableW,
    tableHeadH,
    isBw ? [0.93, 0.93, 0.93] : [0.22, 0.26, 0.3],
    [0.2, 0.22, 0.25],
    0.22,
  );

  const drawCell = (
    xMm: number,
    yMm: number,
    text: string,
    maxW: number,
    fontPt: number,
    bold: boolean,
    align: 'left' | 'center' = 'left',
  ): void => {
    const clean = sanitizeWinAnsi(text);
    const drawX = align === 'center' ? xMm + maxW * 0.5 : xMm + 2.0;
    const p = sheetToPdfPoint({ x: drawX, y: yMm }, pageH);
    s.text(p.x, p.y, clean, fitTextFontSizePt(clean, fontPt, Math.max(8, maxW - 4), 4.8), bold, align);
  };

  const thY = tableTopY + tableHeadH * 0.68;
  if (isBw) {
    s.setFillRgb(0.1, 0.1, 0.1);
  } else {
    s.setFillRgb(1, 1, 1);
  }
  drawCell(xNum, thY, copy.colNum, cNumW, 6.4, true, 'center');
  drawCell(xSpread, thY, copy.colSpread, cSpreadW, 6.4, true, 'left');
  drawCell(xSheets, thY, copy.colSheets, cSheetsW, 6.4, true, 'center');
  drawCell(xMin, thY, copy.colMinutes, cMinW, 6.4, true, 'center');
  drawCell(xSafety, thY, copy.colSafety, cSafetyW, 6.4, true, 'center');

  for (let i = 0; i < spreadSummaries.length; i++) {
    const row = spreadSummaries[i]!;
    const ry = tableTopY + tableHeadH + i * tableRowH;
    const rowBg: readonly [number, number, number] =
      i % 2 === 1 ? (isBw ? [0.97, 0.97, 0.97] : [0.97, 0.96, 0.94]) : [1, 1, 1];
    drawRectMm(textInset, ry, usableW, tableRowH, rowBg, [0.82, 0.82, 0.82], 0.16);

    const ty = ry + tableRowH * 0.68;
    s.setFillRgb(0.14, 0.16, 0.18);
    drawCell(xNum, ty, String(i + 1), cNumW, 6.4, true, 'center');
    drawCell(xSpread, ty, row.title, cSpreadW, 6.4, false, 'left');
    drawCell(xSheets, ty, String(row.sheetCount), cSheetsW, 6.4, false, 'center');
    drawCell(xMin, ty, String(row.estimatedMinutes), cMinW, 6.4, false, 'center');

    if (!isBw) {
      if (row.scissorsSafe === 'scissors-safe') {
        s.setFillRgb(0.12, 0.48, 0.36);
      } else if (row.scissorsSafe === 'tricky-cuts') {
        s.setFillRgb(0.72, 0.4, 0.08);
      } else {
        s.setFillRgb(0.75, 0.18, 0.18);
      }
    }
    drawCell(xSafety, ty, copy.safetyLabel(row.scissorsSafe), cSafetyW, 6.4, true, 'center');
  }

  // ── 4. Bottom 50 mm Calibration Ruler & Line Key Strip ──
  const footerTopY = pageH - 22.0;
  s.setStrokeRgb(0.7, 0.7, 0.7, 0.45);
  s.polyline([
    sheetToPdfPoint({ x: textInset, y: footerTopY }, pageH),
    sheetToPdfPoint({ x: pageW - textInset, y: footerTopY }, pageH),
  ]);

  if (options.includeCalibrationRuler) {
    drawCalibrationRuler(s, textInset, footerTopY + 8.5, pageH, exportCopy.rulerNote);
  }

  // Compact Legend & Brand on right side of footer
  const legX = textInset + 64;
  const legY = footerTopY + 5.8;
  s.setStrokeStyle('cut', options.colorMode);
  s.polyline([
    sheetToPdfPoint({ x: legX, y: legY }, pageH),
    sheetToPdfPoint({ x: legX + 8.0, y: legY }, pageH),
  ]);
  s.setFillRgb(0.16, 0.16, 0.16);
  s.text(sheetToPdfPoint({ x: legX + 9.5, y: legY }, pageH).x, sheetToPdfPoint({ x: legX + 9.5, y: legY }, pageH).y - 1.6, exportCopy.legendCut, 5.4, false, 'left');

  const valX = legX + 28;
  s.setStrokeStyle('valley', options.colorMode);
  s.polyline([
    sheetToPdfPoint({ x: valX, y: legY }, pageH),
    sheetToPdfPoint({ x: valX + 8.0, y: legY }, pageH),
  ]);
  s.setFillRgb(0.16, 0.16, 0.16);
  s.text(sheetToPdfPoint({ x: valX + 9.5, y: legY }, pageH).x, sheetToPdfPoint({ x: valX + 9.5, y: legY }, pageH).y - 1.6, exportCopy.legendValley, 5.4, false, 'left');

  const glueX = valX + 34;
  const gzBox: Polygon2D = [
    { x: glueX, y: legY - 1.4 },
    { x: glueX + 8.0, y: legY - 1.4 },
    { x: glueX + 8.0, y: legY + 1.4 },
    { x: glueX, y: legY + 1.4 },
  ];
  drawVectorHatchedPolygon(s, gzBox, pageH, options.colorMode, true);
  s.setFillRgb(0.16, 0.16, 0.16);
  s.text(sheetToPdfPoint({ x: glueX + 9.5, y: legY }, pageH).x, sheetToPdfPoint({ x: glueX + 9.5, y: legY }, pageH).y - 1.6, exportCopy.legendGlue, 5.4, false, 'left');

  if (options.includeAttributionFooter) {
    drawPdfAttributionFooter(
      s,
      pageW - textInset,
      footerTopY + 3.2,
      8.0,
      pageH,
      options.colorMode,
      'stacked',
      14.5,
    );
  } else {
    const brandPt = sheetToPdfPoint({ x: pageW - textInset, y: footerTopY + 11.6 }, pageH);
    s.setFillRgb(0.34, 0.34, 0.34);
    s.text(brandPt.x, brandPt.y, copy.footerBrand, 5.6, false, 'right');
  }

  return {
    streamBytes: s.toBytes(),
    xObjectNames: usedXObjectNames,
  };
}

/**
 * Exports a Multi-Spread Pop-Up Book (2..4 spreads) into a single valid PDF 1.4 document.
 * When `includeCoverSheet !== false`, Page 1 is the printable Front/Back Cover &
 * Back-to-Back Spine-Binding Guide Sheet, followed by all spreads' print sheets.
 */
export function exportBookPdf(
  book: FoldorioBookDocument,
  catalog: CatalogMap,
  options: BookExportOptions = {},
): BookExportResult {
  if (
    book.spreads.length < SCISSORS_SAFE_CONSTANTS.BOOK_MIN_SPREADS ||
    book.spreads.length > SCISSORS_SAFE_CONSTANTS.BOOK_MAX_SPREADS
  ) {
    throw new Error(
      `Pop-Up Book PDF requires between ${SCISSORS_SAFE_CONSTANTS.BOOK_MIN_SPREADS} and ${SCISSORS_SAFE_CONSTANTS.BOOK_MAX_SPREADS} spreads (got ${book.spreads.length}).`,
    );
  }

  const locale: LocaleId = options.locale ?? book.print.locale ?? 'en';
  const pageSize: PageSizeId = options.pageSize ?? book.print.pageSize ?? 'A4';
  const colorMode: PrintColorMode = options.colorMode ?? book.print.colorMode ?? 'color';
  const marginMm = options.marginMm ?? book.print.marginMm ?? DEFAULT_MARGIN_MM;
  const foldGuideStyle: FoldGuideStyle =
    options.foldGuideStyle ?? book.print.foldGuideStyle ?? 'clean';
  const includeCalibrationRuler =
    options.includeCalibrationRuler ?? book.print.includeCalibrationRuler ?? true;
  const includeGlueOrderStrip =
    options.includeGlueOrderStrip ?? book.print.includeGlueOrderStrip ?? true;
  const includeAttributionFooter =
    options.includeAttributionFooter ?? book.print.includeAttributionFooter ?? true;
  const includeCoverSheet = options.includeCoverSheet !== false;
  const includeFoldGuide = Boolean(options.includeFoldGuide);

  const copy = getBookPdfCopy(locale);
  const imageRegistry = new PdfImageRegistry();
  const extGStateRegistry = new PdfExtGStateRegistry();
  const spreadPages: PdfPageSpec[] = [];
  const foldGuidePages: PdfPageSpec[] = [];
  const spreadSummaries: BookSpreadSummary[] = [];

  let totalSpreadSheets = 0;
  let spreadMinutes = 0;
  let allScissorsSafe = true;

  for (let i = 0; i < book.spreads.length; i++) {
    const spread = book.spreads[i]!;
    const compiled = compileScene(spread, catalog);
    const net = unfoldScene(compiled, {
      pageSize,
      marginMm,
      colorMode,
      locale,
      includeGlueOrderStrip,
    });
    const report = verifyScene(compiled);
    const budget = computePrintBudget(compiled, net, report);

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

    const spreadTitle = resolveSceneTitle(compiled, locale);
    const spreadTag = sanitizeWinAnsi(copy.spreadTag(i + 1, book.spreads.length, spreadTitle), 36);

    totalSpreadSheets += sheets.length;
    spreadMinutes += budget.minutes;
    if (budget.scissorsSafe !== 'scissors-safe') {
      allScissorsSafe = false;
    }

    spreadSummaries.push({
      spreadIndex: i,
      spreadId: spread.id,
      title: spreadTitle,
      sheetCount: sheets.length,
      estimatedMinutes: budget.minutes,
      scissorsSafe: budget.scissorsSafe,
    });

    for (const sheet of sheets) {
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
        spreadTag,
        extGStateRegistry,
        undefined,
        includeAttributionFooter,
      );
      spreadPages.push({
        widthMm: sheet.pageWidthMm,
        heightMm: sheet.pageHeightMm,
        streamBytes: rendered.streamBytes,
        xObjectNames: rendered.xObjectNames,
        extGStateNames: rendered.extGStateNames,
      });
    }

    if (includeFoldGuide) {
      const spreadGuidePages = renderFoldGuidePdfPages(compiled, net, imageRegistry, {
        pageSize,
        locale,
        headerTag: spreadTag,
        includeAttributionFooter,
      });
      for (const gp of spreadGuidePages) {
        foldGuidePages.push(gp);
      }
    }
  }

  const totalFoldGuidePages = foldGuidePages.length;
  const totalPages = totalSpreadSheets + totalFoldGuidePages + (includeCoverSheet ? 1 : 0);
  const allPages: PdfPageSpec[] = [];

  if (includeCoverSheet) {
    const dims = PAGE_SIZES_MM[pageSize];
    const coverRendered = buildBookCoverSheetStream(
      book,
      spreadSummaries,
      {
        pageSize,
        colorMode,
        locale,
        totalPages,
        includeCalibrationRuler,
        previewImageDataUrl: options.previewImageDataUrl,
        includeAttributionFooter,
      },
      imageRegistry,
    );
    allPages.push({
      widthMm: dims.widthMm,
      heightMm: dims.heightMm,
      streamBytes: coverRendered.streamBytes,
      xObjectNames: coverRendered.xObjectNames,
    });
  }

  for (const p of spreadPages) {
    allPages.push(p);
  }
  for (const gp of foldGuidePages) {
    allPages.push(gp);
  }

  const pdfBytes = assemblePdfDocument(allPages, imageRegistry, extGStateRegistry);
  const bindingMinutes = includeCoverSheet ? 2 + book.spreads.length : book.spreads.length;

  return {
    pdfBytes,
    totalPages,
    spreadCount: book.spreads.length,
    hasCoverSheet: includeCoverSheet,
    totalSpreadSheets,
    totalFoldGuidePages,
    totalEstimatedMinutes: spreadMinutes + bindingMinutes,
    allScissorsSafe,
    spreadSummaries,
  };
}
