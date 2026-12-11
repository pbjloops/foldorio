/**
 * Low-Ink Fold-Guide Sheet Exporter (PDF 1.4 & SVG) (MIT License).
 * Zero Three.js, zero DOM, zero browser APIs, zero network, zero TTS.
 *
 * Produces a photocopier-sharp, low-ink reference sheet paired with Clean Cut-Out Sheets (R16):
 * - Zone 1: Header + bold "DO NOT CUT - FOLD & GLUE REFERENCE ONLY" banner + optional grayscale 3D preview
 * - Zone 2: Colorblind-safe vector legend (Cut, Vermilion Mountain #C83E2B ▲, Cobalt Valley #1D5FA7 ▼, Glue Tab (1))
 * - Zone 3: Scaled B&W linework piece diagrams (omitting Hero BASE so pieces scale ~0.70-0.85x;
 *           #FFFFFF fills + #6E6E6E 0.20 mm interior artwork strokes underneath colored Mountain/Valley
 *           creases, colored ▲/▼ cues on white halo, hatched tabs, circled tab badges & step pills)
 * - Zone 4: Readable 7.5-8.5 pt numbered back-to-front assembly steps from buildAssemblyGuide() + flat-fold tip
 *
 * Returns `[]` cleanly when a scene has 0 non-base pieces; fits <= 12 pieces on 1 compact page.
 */

import type {
  AssemblyGuidePlan,
  AssemblyGuideStep,
  CompiledScene,
  ExportOptions,
  FlatCustomArtwork2D,
  FlatNetResult,
  FlatPiece2D,
  LocaleId,
  PageSizeId,
  Polygon2D,
  SvgSheetPage,
  Vec2,
} from '../types.ts';
import { PAGE_SIZES_MM } from '../types.ts';
import { buildAssemblyGuide } from '../guide/index.ts';
import {
  PdfImageRegistry,
  PdfStreamBuilder,
  assemblePdfDocument,
  drawPdfAttributionFooter,
  drawReferencePreviewCard,
  drawVectorHatchedPolygon,
  fmtPt,
  sheetToPdfPoint,
  type PdfPageSpec,
} from './pdf.ts';
import {
  FOLD_GUIDE_ART_STROKE_HEX,
  FOLD_GUIDE_ART_STROKE_RGB,
  FOLD_GUIDE_ART_STROKE_WIDTH_MM,
  FOLD_GUIDE_CREASE_WIDTH_MM,
  FOLD_GUIDE_MOUNTAIN_DASH_MM,
  FOLD_GUIDE_MOUNTAIN_HEX,
  FOLD_GUIDE_MOUNTAIN_RGB,
  FOLD_GUIDE_VALLEY_DASH_MM,
  FOLD_GUIDE_VALLEY_HEX,
  FOLD_GUIDE_VALLEY_RGB,
  GLUE_HATCH_HEX,
  GLUE_HATCH_WIDTH_MM,
  MM_TO_PT,
  computeDiagonalHatchSegments,
  fitTextFontSizePt,
  getExportCopy,
  getFoldGuideCopy,
  parseHexRgb,
  renderSvgAttributionFooter,
  resolveSceneTitle,
  sanitizeWinAnsi,
} from './shared.ts';

const PAGE_MARGIN_MM = 10.0;
const MIN_PIECE_SCALE = 0.35;
const MAX_SINGLE_PAGE_PIECES = 12;
const FOLD_GUIDE_HATCH_PITCH_MM = 2.2;
const FOLD_GUIDE_GLUE_DASH_MM: readonly number[] = [1.8, 1.4];
const FOLD_GUIDE_HALO_WIDTH_MM = 0.8;

interface PieceCardLayout {
  readonly piece: FlatPiece2D;
  readonly xMm: number;
  readonly yMm: number;
  readonly wMm: number;
  readonly hMm: number;
  readonly scale: number;
  readonly rotated90: boolean;
  readonly originXMm: number;
  readonly originYMm: number;
  readonly stepNumber: number | null;
}

interface FoldGuidePagePlan {
  readonly pageIndex: number;
  readonly totalPages: number;
  readonly pageWidthMm: number;
  readonly pageHeightMm: number;
  readonly pageSize: PageSizeId;
  readonly headerTopMm: number;
  readonly headerHeightMm: number;
  readonly legendTopMm: number;
  readonly legendHeightMm: number;
  readonly pieceCards: readonly PieceCardLayout[];
  readonly stepsBox: {
    readonly topMm: number;
    readonly heightMm: number;
    readonly steps: readonly AssemblyGuideStep[];
    readonly twoColumn: boolean;
  } | null;
}

export interface FoldGuideInternalOptions {
  readonly pageSize?: PageSizeId;
  readonly locale?: LocaleId;
  readonly previewImageDataUrl?: string;
  readonly headerTag?: string;
  readonly includeAttributionFooter?: boolean;
}

function fmtSvg(value: number): string {
  const rounded = Math.round(value * 10000) / 10000;
  return String(rounded === 0 ? 0 : rounded);
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function sanitizeSlug(raw: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.length > 0 ? slug : 'foldorio';
}

function pointsToSvgPath(points: readonly Vec2[], closed: boolean): string {
  if (points.length === 0) return '';
  const first = points[0]!;
  const parts = [`M ${fmtSvg(first.x)} ${fmtSvg(first.y)}`];
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!;
    parts.push(`L ${fmtSvg(p.x)} ${fmtSvg(p.y)}`);
  }
  if (closed) parts.push('Z');
  return parts.join(' ');
}

function getPieceExtents(piece: FlatPiece2D): {
  readonly minX: number;
  readonly minY: number;
  readonly width: number;
  readonly height: number;
} {
  const minX = piece.bounds.minX;
  const minY = piece.bounds.minY;
  const width = Math.max(1, piece.bounds.maxX - piece.bounds.minX);
  const height = Math.max(1, piece.bounds.maxY - piece.bounds.minY);
  return { minX, minY, width, height };
}

function fitPieceInBox(
  piece: FlatPiece2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  allowRotate90: boolean,
  maxScale = 0.95,
): {
  readonly scale: number;
  readonly rotated90: boolean;
  readonly originXMm: number;
  readonly originYMm: number;
} {
  const ext = getPieceExtents(piece);
  const scale0 = Math.min(maxScale, boxW / ext.width, boxH / ext.height);
  let scale = scale0;
  let rotated90 = false;

  if (allowRotate90) {
    const scale90 = Math.min(maxScale, boxW / ext.height, boxH / ext.width);
    // Keep pop-up silhouettes upright when comfortable (>= 0.48x); rotate tall strips (e.g. standees) for legibility
    if (scale90 > scale0 * 1.18 || (scale0 < 0.45 && scale90 > scale0 * 1.05)) {
      scale = scale90;
      rotated90 = true;
    }
  }

  const drawnW = (rotated90 ? ext.height : ext.width) * scale;
  const drawnH = (rotated90 ? ext.width : ext.height) * scale;
  const originXMm = boxX + (boxW - drawnW) * 0.5;
  const originYMm = boxY + (boxH - drawnH) * 0.5;

  return { scale, rotated90, originXMm, originYMm };
}

function mapAssetPointToPiece(pt: Vec2, art: FlatCustomArtwork2D): Vec2 {
  const rw = Math.max(1e-4, art.rectMm.maxX - art.rectMm.minX);
  const rh = Math.max(1e-4, art.rectMm.maxY - art.rectMm.minY);
  const u = art.widthMm > 0 ? pt.x / art.widthMm : 0;
  const v = art.heightMm > 0 ? pt.y / art.heightMm : 0;
  const ux = art.flipX ? 1 - u : u;
  const vy = art.flipY ? v : 1 - v;
  return {
    x: art.rectMm.minX + ux * rw,
    y: art.rectMm.minY + vy * rh,
  };
}

function mapPiecePtToCard(pt: Vec2, card: PieceCardLayout): Vec2 {
  const ext = getPieceExtents(card.piece);
  const lx = pt.x - ext.minX;
  const ly = pt.y - ext.minY;
  if (card.rotated90) {
    // Rotate 90° clockwise into landscape: (lx, ly) -> (ext.height - ly, lx)
    return {
      x: card.originXMm + (ext.height - ly) * card.scale,
      y: card.originYMm + lx * card.scale,
    };
  }
  return {
    x: card.originXMm + lx * card.scale,
    y: card.originYMm + ly * card.scale,
  };
}

function buildStepLookup(guide: AssemblyGuidePlan): {
  readonly byObjectId: ReadonlyMap<string, number>;
  readonly standeeStep: number | null;
} {
  const byObjectId = new Map<string, number>();
  let standeeStep: number | null = null;
  for (const step of guide.steps) {
    if (step.kind === 'stage-base') {
      byObjectId.set('stage-base', step.stepNumber);
    } else if (step.kind === 'mechanism' && step.activeMechanismId) {
      byObjectId.set(step.activeMechanismId, step.stepNumber);
    } else if (step.kind === 'standees') {
      standeeStep = step.stepNumber;
      for (const sid of step.activeStandeeIds) {
        byObjectId.set(sid, step.stepNumber);
      }
    }
  }
  return { byObjectId, standeeStep };
}

function orderNonBasePieces(
  pieces: readonly FlatPiece2D[],
  stepByObjectId: ReadonlyMap<string, number>,
): readonly FlatPiece2D[] {
  const nonBase = pieces.filter((p) => p.kind !== 'stage-base');
  return [...nonBase].sort((a, b) => {
    const kindOrder = (k: FlatPiece2D['kind']): number => (k === 'popup' ? 0 : 1);
    const kd = kindOrder(a.kind) - kindOrder(b.kind);
    if (kd !== 0) return kd;
    const sa = stepByObjectId.get(a.objectId) ?? 999;
    const sb = stepByObjectId.get(b.objectId) ?? 999;
    if (sa !== sb) return sa - sb;
    return a.pieceCode.localeCompare(b.pieceCode);
  });
}

function computeStepsBoxSpec(
  steps: readonly AssemblyGuideStep[],
): { readonly heightMm: number; readonly twoColumn: boolean } {
  if (steps.length === 0) {
    return { heightMm: 16, twoColumn: false };
  }
  const twoColumn = steps.length >= 7;
  const rowCount = twoColumn ? Math.ceil(steps.length / 2) : steps.length;
  const rowH = twoColumn ? 4.3 : rowCount <= 5 ? 4.0 : 3.7;
  const heightMm = Math.min(36.0, Math.max(24.0, 10.8 + rowCount * rowH));
  return { heightMm, twoColumn };
}

function computeGridMinScale(
  pieces: readonly FlatPiece2D[],
  availW: number,
  availH: number,
): number {
  if (pieces.length === 0) return 1;
  const cols = pieces.length === 1 ? 1 : 2;
  const rows = Math.ceil(pieces.length / cols);
  const colGap = 3.5;
  const rowGap = 3.0;
  const cardW = cols === 1 ? availW : (availW - colGap) * 0.5;
  const cardH = (availH - rowGap * (rows - 1)) / rows;
  const innerW = Math.max(10, cardW - 5.0);
  const innerH = Math.max(8, cardH - 8.5);
  let minScale = Infinity;
  for (const p of pieces) {
    const fit = fitPieceInBox(p, 0, 0, innerW, innerH, true, 0.95);
    if (fit.scale < minScale) minScale = fit.scale;
  }
  return minScale;
}

function layoutGridCards(
  pieces: readonly FlatPiece2D[],
  startX: number,
  startY: number,
  availW: number,
  availH: number,
  stepByObjectId: ReadonlyMap<string, number>,
  standeeStep: number | null,
): readonly PieceCardLayout[] {
  if (pieces.length === 0) return [];
  const cols = pieces.length === 1 ? 1 : 2;
  const rows = Math.ceil(pieces.length / cols);
  const colGap = 3.5;
  const rowGap = 3.0;
  const cardW = cols === 1 ? availW : (availW - colGap) * 0.5;
  const cardH = Math.min(96.0, (availH - rowGap * (rows - 1)) / rows);
  const cards: PieceCardLayout[] = [];

  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i]!;
    const col = i % cols;
    const row = Math.floor(i / cols);
    const xMm = startX + col * (cardW + colGap);
    const yMm = startY + row * (cardH + rowGap);
    const headerH = 5.6;
    const padX = 2.6;
    const padBot = 2.4;
    const innerX = xMm + padX;
    const innerY = yMm + headerH + 1.0;
    const innerW = Math.max(10, cardW - padX * 2);
    const innerH = Math.max(8, cardH - headerH - padBot - 1.0);
    const fit = fitPieceInBox(piece, innerX, innerY, innerW, innerH, true, 0.95);
    const stepNum =
      stepByObjectId.get(piece.objectId) ??
      (piece.kind === 'standee' ? standeeStep : null);

    cards.push({
      piece,
      xMm,
      yMm,
      wMm: cardW,
      hMm: cardH,
      scale: fit.scale,
      rotated90: fit.rotated90,
      originXMm: fit.originXMm,
      originYMm: fit.originYMm,
      stepNumber: stepNum,
    });
  }
  return cards;
}

function planFoldGuidePages(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  pageSize: PageSizeId,
): {
  readonly pages: readonly FoldGuidePagePlan[];
  readonly guide: AssemblyGuidePlan;
} {
  const dims = PAGE_SIZES_MM[pageSize];
  const pageW = dims.widthMm;
  const pageH = dims.heightMm;
  const usableW = pageW - PAGE_MARGIN_MM * 2;
  const bottomLimitY = pageH - PAGE_MARGIN_MM - 3.5;

  const guide = buildAssemblyGuide(scene, flatNet);
  const { byObjectId: stepByObjectId, standeeStep } = buildStepLookup(guide);

  // R16: Omit Hero BASE diagram completely; return [] cleanly when scene has 0 non-base pieces
  const otherPieces = orderNonBasePieces(flatNet.pieces, stepByObjectId);
  if (otherPieces.length === 0) {
    return { pages: [], guide };
  }

  const headerTopMm = PAGE_MARGIN_MM;
  const headerHeightMm = 17.5;
  const legendTopMm = headerTopMm + headerHeightMm + 1.8;
  const legendHeightMm = 11.4;
  const zone3TopMm = legendTopMm + legendHeightMm + 2.2;

  const stepsSpec = computeStepsBoxSpec(guide.steps);
  const stepsTopMm = bottomLimitY - stepsSpec.heightMm;
  const grid1TopMm = zone3TopMm;
  const grid1AvailH = Math.max(60, stepsTopMm - 2.2 - grid1TopMm);

  // Check if all non-base pieces fit on 1 compact page (<= 12 pieces AND minScale >= 0.35)
  const allMinScale = computeGridMinScale(otherPieces, usableW, grid1AvailH);
  const fitsSinglePage =
    otherPieces.length <= MAX_SINGLE_PAGE_PIECES && allMinScale >= MIN_PIECE_SCALE;

  const rawPages: Array<{
    readonly pieceCards: readonly PieceCardLayout[];
    readonly stepsBox: FoldGuidePagePlan['stepsBox'];
  }> = [];

  if (fitsSinglePage) {
    rawPages.push({
      pieceCards: layoutGridCards(
        otherPieces,
        PAGE_MARGIN_MM,
        grid1TopMm,
        usableW,
        grid1AvailH,
        stepByObjectId,
        standeeStep,
      ),
      stepsBox: {
        topMm: stepsTopMm,
        heightMm: stepsSpec.heightMm,
        steps: guide.steps,
        twoColumn: stepsSpec.twoColumn,
      },
    });
  } else {
    // Auto-paginate cleanly: pick maximum even count per page keeping scale >= 0.35x
    let cursor = 0;

    // Page 1 slice (with Assembly Steps including Step 1 Base reminder at bottom)
    let page1Count = Math.min(otherPieces.length, MAX_SINGLE_PAGE_PIECES);
    while (page1Count > 2) {
      const slice = otherPieces.slice(0, page1Count);
      if (computeGridMinScale(slice, usableW, grid1AvailH) >= MIN_PIECE_SCALE) {
        break;
      }
      page1Count = Math.max(2, page1Count - 2);
    }
    const page1Slice = otherPieces.slice(0, page1Count);
    cursor += page1Slice.length;
    rawPages.push({
      pieceCards: layoutGridCards(
        page1Slice,
        PAGE_MARGIN_MM,
        grid1TopMm,
        usableW,
        grid1AvailH,
        stepByObjectId,
        standeeStep,
      ),
      stepsBox: {
        topMm: stepsTopMm,
        heightMm: stepsSpec.heightMm,
        steps: guide.steps,
        twoColumn: stepsSpec.twoColumn,
      },
    });

    // Continuation pages (Header + Legend + Full-Height 2-Column Piece Grid)
    const contAvailH = Math.max(60, bottomLimitY - zone3TopMm);
    while (cursor < otherPieces.length) {
      let take = Math.min(otherPieces.length - cursor, MAX_SINGLE_PAGE_PIECES);
      while (take > 2) {
        const slice = otherPieces.slice(cursor, cursor + take);
        if (computeGridMinScale(slice, usableW, contAvailH) >= MIN_PIECE_SCALE) {
          break;
        }
        take = Math.max(2, take - 2);
      }
      const slice = otherPieces.slice(cursor, cursor + take);
      cursor += slice.length;
      rawPages.push({
        pieceCards: layoutGridCards(
          slice,
          PAGE_MARGIN_MM,
          zone3TopMm,
          usableW,
          contAvailH,
          stepByObjectId,
          standeeStep,
        ),
        stepsBox: null,
      });
    }
  }

  const totalPages = rawPages.length;
  const pages: FoldGuidePagePlan[] = rawPages.map((p, idx) => ({
    pageIndex: idx,
    totalPages,
    pageWidthMm: pageW,
    pageHeightMm: pageH,
    pageSize,
    headerTopMm,
    headerHeightMm,
    legendTopMm,
    legendHeightMm,
    pieceCards: p.pieceCards,
    stepsBox: p.stepsBox,
  }));

  return { pages, guide };
}

function getInlineTrianglePoints(
  a: Vec2,
  b: Vec2,
  direction: 'up' | 'down',
  halfW = 1.05,
  halfH = 0.9,
): Polygon2D {
  const cx = (a.x + b.x) * 0.5;
  const cy = (a.y + b.y) * 0.5;
  if (direction === 'up') {
    return [
      { x: cx, y: cy - halfH },
      { x: cx + halfW, y: cy + halfH },
      { x: cx - halfW, y: cy + halfH },
    ];
  }
  return [
    { x: cx - halfW, y: cy - halfH },
    { x: cx + halfW, y: cy - halfH },
    { x: cx, y: cy + halfH },
  ];
}

function formatStepLine(step: AssemblyGuideStep, locale: LocaleId): string {
  const title = sanitizeWinAnsi(locale === 'de' ? step.titleDe : step.titleEn, 44);
  const cue = sanitizeWinAnsi(locale === 'de' ? step.cueDe : step.cueEn, 96);
  return sanitizeWinAnsi(`${step.stepNumber}. [${step.pieceLabel}] ${title}: ${cue}`, 144);
}

// ─────────────────────────────────────────────────────────────────────────────
// Low-Ink Colored M/V + B&W Linework PDF Renderer
// ─────────────────────────────────────────────────────────────────────────────

function drawPdfMonoRect(
  s: PdfStreamBuilder,
  xMm: number,
  yMm: number,
  wMm: number,
  hMm: number,
  pageH: number,
  fillGray: number | null,
  strokeGray: number | null,
  strokeMm = 0.24,
): void {
  const bl = sheetToPdfPoint({ x: xMm, y: yMm + hMm }, pageH);
  if (fillGray !== null && strokeGray !== null) {
    s.setFillRgb(fillGray, fillGray, fillGray);
    s.setStrokeRgb(strokeGray, strokeGray, strokeGray, strokeMm * MM_TO_PT, []);
    s.rect(bl.x, bl.y, wMm * MM_TO_PT, hMm * MM_TO_PT, true);
  } else if (fillGray !== null) {
    s.setFillRgb(fillGray, fillGray, fillGray);
    s.line(`${fmtPt(bl.x)} ${fmtPt(bl.y)} ${fmtPt(wMm * MM_TO_PT)} ${fmtPt(hMm * MM_TO_PT)} re`);
    s.line('f');
  } else if (strokeGray !== null) {
    s.setStrokeRgb(strokeGray, strokeGray, strokeGray, strokeMm * MM_TO_PT, []);
    s.rect(bl.x, bl.y, wMm * MM_TO_PT, hMm * MM_TO_PT, false);
  }
}

function drawPdfTriangle(
  s: PdfStreamBuilder,
  cxMm: number,
  cyMm: number,
  direction: 'up' | 'down',
  rgb: readonly [number, number, number],
  pageH: number,
  halfW = 1.05,
  halfH = 0.9,
): void {
  const pts = getInlineTrianglePoints(
    { x: cxMm, y: cyMm },
    { x: cxMm, y: cyMm },
    direction,
    halfW,
    halfH,
  );
  s.setFillRgb(rgb[0], rgb[1], rgb[2]);
  s.fillPolygon(
    pts.map((p) => sheetToPdfPoint(p, pageH)),
    false,
  );
}

function drawPdfFoldGuideTabBadge(
  s: PdfStreamBuilder,
  centerMm: Vec2,
  tabNumber: number,
  pageH: number,
  radiusMm = 2.15,
): void {
  const centerPdf = sheetToPdfPoint(centerMm, pageH);
  const textStr = String(tabNumber);
  const fontPt = textStr.length >= 2 ? 7.6 : 8.4;
  s.setFillRgb(1, 1, 1);
  s.setStrokeRgb(0, 0, 0, 0.28 * MM_TO_PT, []);
  s.circle(centerPdf.x, centerPdf.y, radiusMm * MM_TO_PT, true);
  s.setFillRgb(0, 0, 0);
  s.text(centerPdf.x, centerPdf.y - fontPt * 0.34, textStr, fontPt, true, 'center');
}

function drawPdfPieceCard(
  s: PdfStreamBuilder,
  card: PieceCardLayout,
  pageH: number,
  locale: LocaleId,
  imageRegistry: PdfImageRegistry,
  usedXObjects: Set<string>,
): void {
  const copy = getFoldGuideCopy(locale);
  const piece = card.piece;
  const headerH = 5.6;

  // Card outer box + monochrome header bar
  drawPdfMonoRect(s, card.xMm, card.yMm, card.wMm, card.hMm, pageH, 1, 0.25, 0.25);
  drawPdfMonoRect(s, card.xMm, card.yMm, card.wMm, headerH, pageH, 0.95, 0.25, 0.22);

  // Header left: piece code + localized title
  const rawName = sanitizeWinAnsi(
    locale === 'de' && piece.labelDe ? piece.labelDe : piece.label,
    34,
  );
  const cardTitle = sanitizeWinAnsi(`${piece.pieceCode} · ${rawName}`, 38);

  const badgeText = card.stepNumber !== null ? copy.stepBadge(card.stepNumber) : '';
  const badgeW = badgeText.length > 0 ? Math.max(15.5, badgeText.length * 1.45 + 4.5) : 0;
  const titleMaxW = Math.max(24, card.wMm - badgeW - 6.0);

  const titlePt = sheetToPdfPoint({ x: card.xMm + 2.4, y: card.yMm + 3.9 }, pageH);
  s.setFillRgb(0.06, 0.06, 0.06);
  s.text(
    titlePt.x,
    titlePt.y,
    cardTitle,
    fitTextFontSizePt(cardTitle, 7.2, titleMaxW, 5.2),
    true,
    'left',
  );

  // Right-aligned monochrome Step badge pill
  if (badgeText.length > 0) {
    const bx = card.xMm + card.wMm - badgeW - 1.6;
    const by = card.yMm + 0.9;
    const bh = headerH - 1.8;
    drawPdfMonoRect(s, bx, by, badgeW, bh, pageH, 0.14, 0.14, 0.15);
    const bp = sheetToPdfPoint({ x: bx + badgeW * 0.5, y: by + bh * 0.72 }, pageH);
    s.setFillRgb(1, 1, 1);
    s.text(bp.x, bp.y, badgeText, fitTextFontSizePt(badgeText, 6.0, badgeW - 2.0, 4.8), true, 'center');
  }

  // 1. Pure white uncolored silhouette fill
  for (const outline of piece.cutOutlines) {
    const sheetPoly = outline.map((pt) => mapPiecePtToCard(pt, card));
    s.setFillRgb(1, 1, 1);
    s.fillPolygon(
      sheetPoly.map((p) => sheetToPdfPoint(p, pageH)),
      false,
    );
  }

  // 1b. R16 B&W interior piece linework (#FFFFFF fills, crisp #6E6E6E 0.20 mm strokes; skips unstroked translucent washes)
  for (const fp of piece.fillPolygons) {
    if (fp.layer !== 'decal') continue;
    if (
      !fp.isPolyline &&
      fp.strokeTier === 'none' &&
      fp.opacity !== undefined &&
      fp.opacity < 0.999
    ) {
      continue;
    }
    if (fp.points.length < (fp.isPolyline ? 2 : 3)) continue;
    const ptsPdf = fp.points.map((pt) => sheetToPdfPoint(mapPiecePtToCard(pt, card), pageH));
    s.setStrokeRgb(
      FOLD_GUIDE_ART_STROKE_RGB[0],
      FOLD_GUIDE_ART_STROKE_RGB[1],
      FOLD_GUIDE_ART_STROKE_RGB[2],
      FOLD_GUIDE_ART_STROKE_WIDTH_MM * MM_TO_PT,
      [],
    );
    if (fp.isPolyline) {
      s.polyline(ptsPdf, false);
    } else {
      s.setFillRgb(1, 1, 1);
      s.fillPolygon(ptsPdf, true);
    }
  }

  if (piece.customArtworks && piece.customArtworks.length > 0) {
    for (const art of piece.customArtworks) {
      s.line('q');
      if (art.clipPolygonMm.length >= 3) {
        s.clipPolygon(
          art.clipPolygonMm.map((pt) => sheetToPdfPoint(mapPiecePtToCard(pt, card), pageH)),
        );
      }
      if (art.bwOutlineDataUrl) {
        const reg = imageRegistry.register(art.bwOutlineDataUrl);
        if (reg) {
          usedXObjects.add(reg.name);
          const blPt = sheetToPdfPoint(
            mapPiecePtToCard(mapAssetPointToPiece({ x: 0, y: 0 }, art), card),
            pageH,
          );
          const brPt = sheetToPdfPoint(
            mapPiecePtToCard(mapAssetPointToPiece({ x: art.widthMm, y: 0 }, art), card),
            pageH,
          );
          const tlPt = sheetToPdfPoint(
            mapPiecePtToCard(mapAssetPointToPiece({ x: 0, y: art.heightMm }, art), card),
            pageH,
          );
          s.drawImageXObject(reg.name, blPt, brPt, tlPt);
        }
      }
      if (art.vectorStrokes && art.vectorStrokes.length > 0) {
        for (const st of art.vectorStrokes) {
          if (st.points.length < 2) continue;
          const [sr, sg, sb] = parseHexRgb(st.color);
          const isWhiteEraser = sr > 0.94 && sg > 0.94 && sb > 0.94;
          const ptsPdf = st.points.map((pt) =>
            sheetToPdfPoint(mapPiecePtToCard(mapAssetPointToPiece(pt, art), card), pageH),
          );
          const rgb = isWhiteEraser ? ([1, 1, 1] as const) : FOLD_GUIDE_ART_STROKE_RGB;
          s.setStrokeRgb(rgb[0], rgb[1], rgb[2], FOLD_GUIDE_ART_STROKE_WIDTH_MM * MM_TO_PT, []);
          if (st.closed && st.fill && ptsPdf.length >= 3) {
            s.setFillRgb(1, 1, 1);
            s.fillPolygon(ptsPdf, true);
          } else {
            s.polyline(ptsPdf, Boolean(st.closed));
          }
        }
      }
      s.line('Q');
    }
  }

  // 2. 45°-hatched glue tabs (bare white + monochrome hatch)
  for (const tab of piece.glueTabs) {
    const sheetPoly = tab.polygon.map((pt) => mapPiecePtToCard(pt, card));
    const polyPt = sheetPoly.map((p) => sheetToPdfPoint(p, pageH));
    s.setFillRgb(1, 1, 1);
    s.fillPolygon(polyPt, false);
    const hatch = computeDiagonalHatchSegments(sheetPoly, FOLD_GUIDE_HATCH_PITCH_MM);
    if (hatch.length > 0) {
      s.setStrokeRgb(0.4, 0.4, 0.4, GLUE_HATCH_WIDTH_MM * MM_TO_PT, []);
      for (const seg of hatch) {
        s.polyline(
          [sheetToPdfPoint(seg.start, pageH), sheetToPdfPoint(seg.end, pageH)],
          false,
        );
      }
    }
  }

  // 3. 45°-hatched glue target zones (with dashed border)
  for (const zone of piece.glueZones) {
    const sheetPoly = zone.polygon.map((pt) => mapPiecePtToCard(pt, card));
    const polyPt = sheetPoly.map((p) => sheetToPdfPoint(p, pageH));
    s.setFillRgb(1, 1, 1);
    s.fillPolygon(polyPt, false);
    const hatch = computeDiagonalHatchSegments(sheetPoly, FOLD_GUIDE_HATCH_PITCH_MM);
    if (hatch.length > 0) {
      s.setStrokeRgb(0.4, 0.4, 0.4, GLUE_HATCH_WIDTH_MM * MM_TO_PT, []);
      for (const seg of hatch) {
        s.polyline(
          [sheetToPdfPoint(seg.start, pageH), sheetToPdfPoint(seg.end, pageH)],
          false,
        );
      }
    }
    s.setStrokeRgb(
      0.35,
      0.35,
      0.35,
      0.26 * MM_TO_PT,
      FOLD_GUIDE_GLUE_DASH_MM.map((d) => d * MM_TO_PT),
    );
    s.polyline(polyPt, true);
  }

  // 4. R16 Colorblind-safe low-ink Mountain (#C83E2B ▲) & Valley (#1D5FA7 ▼) creases on white halo
  const mDashPt = FOLD_GUIDE_MOUNTAIN_DASH_MM.map((d) => d * MM_TO_PT);
  const vDashPt = FOLD_GUIDE_VALLEY_DASH_MM.map((d) => d * MM_TO_PT);

  for (const path of piece.paths) {
    if (path.kind !== 'mountain' && path.kind !== 'valley') continue;
    if (path.points.length < 2) continue;
    const mapped = path.points.map((pt) => mapPiecePtToCard(pt, card));
    const ptsPdf = mapped.map((p) => sheetToPdfPoint(p, pageH));
    const isMountain = path.kind === 'mountain';
    const foldRgb = isMountain ? FOLD_GUIDE_MOUNTAIN_RGB : FOLD_GUIDE_VALLEY_RGB;

    // White halo underneath crease so colored fold lines pop crisply over B&W interior artwork
    s.setStrokeRgb(1, 1, 1, FOLD_GUIDE_HALO_WIDTH_MM * MM_TO_PT, []);
    s.polyline(ptsPdf, Boolean(path.closed));

    s.setStrokeRgb(
      foldRgb[0],
      foldRgb[1],
      foldRgb[2],
      FOLD_GUIDE_CREASE_WIDTH_MM * MM_TO_PT,
      isMountain ? mDashPt : vDashPt,
    );
    s.polyline(ptsPdf, Boolean(path.closed));

    const first = mapped[0]!;
    const last = mapped[mapped.length - 1]!;
    const segLen = Math.hypot(last.x - first.x, last.y - first.y);
    if (segLen >= 7.0) {
      const dir = isMountain ? 'up' : 'down';
      const midX = (first.x + last.x) * 0.5;
      const midY = (first.y + last.y) * 0.5;
      s.setFillRgb(1, 1, 1);
      s.setStrokeRgb(1, 1, 1, 0.1 * MM_TO_PT, []);
      const mPdf = sheetToPdfPoint({ x: midX, y: midY }, pageH);
      s.circle(mPdf.x, mPdf.y, 1.45 * MM_TO_PT, true);
      drawPdfTriangle(s, midX, midY, dir, foldRgb, pageH, 1.0, 0.85);
    }
  }

  // 5. Crisp solid outer cut outlines (zero interior slits)
  s.setStrokeRgb(0, 0, 0, 0.4 * MM_TO_PT, []);
  if (piece.cutOutlines.length > 0) {
    for (const outline of piece.cutOutlines) {
      s.polyline(
        outline.map((pt) => sheetToPdfPoint(mapPiecePtToCard(pt, card), pageH)),
        true,
      );
    }
  } else {
    for (const path of piece.paths) {
      if (path.kind !== 'cut' && path.kind !== 'tab-cut') continue;
      s.polyline(
        path.points.map((pt) => sheetToPdfPoint(mapPiecePtToCard(pt, card), pageH)),
        Boolean(path.closed),
      );
    }
  }

  // 6. Legible circled ASCII tab badges (1)..(N) on glue zones and glue tabs
  const badgeR = 2.05;
  for (const zone of piece.glueZones) {
    drawPdfFoldGuideTabBadge(s, mapPiecePtToCard(zone.labelPos, card), zone.tabNumber, pageH, badgeR);
  }
  for (const tab of piece.glueTabs) {
    drawPdfFoldGuideTabBadge(s, mapPiecePtToCard(tab.labelPos, card), tab.tabNumber, pageH, badgeR);
  }
}

function renderFoldGuidePagePdfStream(
  scene: CompiledScene,
  page: FoldGuidePagePlan,
  locale: LocaleId,
  imageRegistry: PdfImageRegistry,
  previewImageDataUrl?: string,
  headerTag?: string,
  includeAttributionFooter = true,
): PdfPageSpec {
  const s = new PdfStreamBuilder();
  const usedXObjects = new Set<string>();
  const pageW = page.pageWidthMm;
  const pageH = page.pageHeightMm;
  const usableW = pageW - PAGE_MARGIN_MM * 2;
  const copy = getFoldGuideCopy(locale);
  const exportCopy = getExportCopy(locale);
  const title = resolveSceneTitle(scene, locale);
  const cleanTag = headerTag ? sanitizeWinAnsi(headerTag, 32) : '';

  s.line('1 J 1 j');
  s.line('% Foldorio Low-Ink Colored M/V Fold-Guide Sheet');

  // ── Zone 1: Header + DO NOT CUT Banner + Optional Grayscale 3D Thumbnail ──
  const registeredPreview =
    page.pageIndex === 0 && previewImageDataUrl
      ? imageRegistry.register(previewImageDataUrl)
      : null;
  if (registeredPreview) {
    usedXObjects.add(registeredPreview.name);
  }

  const previewW = registeredPreview ? 28.0 : 0;
  const previewGap = registeredPreview ? 3.0 : 0;
  const headerW = usableW - previewW - previewGap;

  const fullTitle = cleanTag
    ? `${copy.titlePrefix} · ${title} · ${cleanTag}`
    : `${copy.titlePrefix} · ${title}`;
  const titlePt = sheetToPdfPoint({ x: PAGE_MARGIN_MM, y: page.headerTopMm + 4.0 }, pageH);
  s.setFillRgb(0, 0, 0);
  s.text(
    titlePt.x,
    titlePt.y,
    fullTitle,
    fitTextFontSizePt(fullTitle, 10.6, headerW - 36, 7.2),
    true,
    'left',
  );

  const pageMeta = copy.pageLabel(page.pageIndex + 1, page.totalPages);
  const pageMetaPt = sheetToPdfPoint(
    { x: PAGE_MARGIN_MM + headerW, y: page.headerTopMm + 3.8 },
    pageH,
  );
  s.setFillRgb(0.25, 0.25, 0.25);
  s.text(pageMetaPt.x, pageMetaPt.y, pageMeta, 6.8, true, 'right');

  const specParts = [exportCopy.paperLabel(page.pageSize, scene.paperStock.gsm)];
  if (scene.paperStock.gsm >= 250) {
    specParts.push(copy.rulerScoreCue);
  }
  const specLine = specParts.join(' · ');
  const specPt = sheetToPdfPoint({ x: PAGE_MARGIN_MM, y: page.headerTopMm + 7.6 }, pageH);
  s.setFillRgb(0.28, 0.28, 0.28);
  s.text(
    specPt.x,
    specPt.y,
    specLine,
    fitTextFontSizePt(specLine, 6.8, headerW, 5.4),
    false,
    'left',
  );

  // Bold high-contrast monochrome DO NOT CUT banner
  const bannerY = page.headerTopMm + 9.4;
  const bannerH = 7.8;
  drawPdfMonoRect(s, PAGE_MARGIN_MM, bannerY, headerW, bannerH, pageH, 0.93, 0, 0.55);
  const bannerPt = sheetToPdfPoint(
    { x: PAGE_MARGIN_MM + headerW * 0.5, y: bannerY + 5.2 },
    pageH,
  );
  s.setFillRgb(0, 0, 0);
  s.text(
    bannerPt.x,
    bannerPt.y,
    copy.doNotCutBanner,
    fitTextFontSizePt(copy.doNotCutBanner, 8.2, headerW - 6, 6.0),
    true,
    'center',
  );

  if (registeredPreview) {
    drawReferencePreviewCard(
      s,
      registeredPreview,
      PAGE_MARGIN_MM + usableW - previewW,
      page.headerTopMm,
      previewW,
      page.headerHeightMm,
      pageH,
      'coloring-page',
      copy.preview3dLabel,
    );
  }

  // ── Zone 2: High-Contrast Monochrome Vector Legend ──
  drawPdfMonoRect(s, PAGE_MARGIN_MM, page.legendTopMm, usableW, page.legendHeightMm, pageH, 1, 0.2, 0.28);
  const colW = usableW / 4;
  const lineY = page.legendTopMm + 4.2;
  const subY = page.legendTopMm + 9.0;

  // Vertical subtle column separators
  s.setStrokeRgb(0.78, 0.78, 0.78, 0.16 * MM_TO_PT, []);
  for (let c = 1; c < 4; c++) {
    const sx = PAGE_MARGIN_MM + c * colW;
    s.polyline([
      sheetToPdfPoint({ x: sx, y: page.legendTopMm + 1.4 }, pageH),
      sheetToPdfPoint({ x: sx, y: page.legendTopMm + page.legendHeightMm - 1.4 }, pageH),
    ]);
  }

  // Col 1: Cut Outline (0.40 mm solid black)
  const c1x = PAGE_MARGIN_MM + 2.4;
  s.setStrokeRgb(0, 0, 0, 0.4 * MM_TO_PT, []);
  s.polyline([
    sheetToPdfPoint({ x: c1x, y: lineY }, pageH),
    sheetToPdfPoint({ x: c1x + 10.5, y: lineY }, pageH),
  ]);
  const c1TopPt = sheetToPdfPoint({ x: c1x + 12.2, y: lineY + 0.9 }, pageH);
  s.setFillRgb(0, 0, 0);
  s.text(c1TopPt.x, c1TopPt.y, copy.legendCut, fitTextFontSizePt(copy.legendCut, 6.8, colW - 15, 5.2), true, 'left');
  const c1SubPt = sheetToPdfPoint({ x: c1x, y: subY }, pageH);
  s.setFillRgb(0.32, 0.32, 0.32);
  s.text(
    c1SubPt.x,
    c1SubPt.y,
    exportCopy.legendCut,
    fitTextFontSizePt(exportCopy.legendCut, 5.8, colW - 4.5, 4.8),
    false,
    'left',
  );

  // Col 2: Mountain Dash-Dot (#C83E2B) + Vector ▲
  const c2x = PAGE_MARGIN_MM + colW + 2.4;
  s.setStrokeRgb(
    FOLD_GUIDE_MOUNTAIN_RGB[0],
    FOLD_GUIDE_MOUNTAIN_RGB[1],
    FOLD_GUIDE_MOUNTAIN_RGB[2],
    FOLD_GUIDE_CREASE_WIDTH_MM * MM_TO_PT,
    FOLD_GUIDE_MOUNTAIN_DASH_MM.map((d) => d * MM_TO_PT),
  );
  s.polyline([
    sheetToPdfPoint({ x: c2x, y: lineY }, pageH),
    sheetToPdfPoint({ x: c2x + 11.0, y: lineY }, pageH),
  ]);
  drawPdfTriangle(s, c2x + 13.0, lineY, 'up', FOLD_GUIDE_MOUNTAIN_RGB, pageH, 1.15, 0.95);
  const c2TopPt = sheetToPdfPoint({ x: c2x + 15.2, y: lineY + 0.9 }, pageH);
  s.setFillRgb(0, 0, 0);
  s.text(
    c2TopPt.x,
    c2TopPt.y,
    exportCopy.legendMountain,
    fitTextFontSizePt(exportCopy.legendMountain, 6.8, colW - 18, 5.2),
    true,
    'left',
  );
  const c2SubPt = sheetToPdfPoint({ x: c2x, y: subY }, pageH);
  s.setFillRgb(0.24, 0.24, 0.24);
  s.text(
    c2SubPt.x,
    c2SubPt.y,
    copy.legendMountain,
    fitTextFontSizePt(copy.legendMountain, 5.8, colW - 4.5, 4.6),
    false,
    'left',
  );

  // Col 3: Valley Short-Dash (#1D5FA7) + Vector ▼
  const c3x = PAGE_MARGIN_MM + colW * 2 + 2.4;
  s.setStrokeRgb(
    FOLD_GUIDE_VALLEY_RGB[0],
    FOLD_GUIDE_VALLEY_RGB[1],
    FOLD_GUIDE_VALLEY_RGB[2],
    FOLD_GUIDE_CREASE_WIDTH_MM * MM_TO_PT,
    FOLD_GUIDE_VALLEY_DASH_MM.map((d) => d * MM_TO_PT),
  );
  s.polyline([
    sheetToPdfPoint({ x: c3x, y: lineY }, pageH),
    sheetToPdfPoint({ x: c3x + 11.0, y: lineY }, pageH),
  ]);
  drawPdfTriangle(s, c3x + 13.0, lineY, 'down', FOLD_GUIDE_VALLEY_RGB, pageH, 1.15, 0.95);
  const c3TopPt = sheetToPdfPoint({ x: c3x + 15.2, y: lineY + 0.9 }, pageH);
  s.setFillRgb(0, 0, 0);
  s.text(
    c3TopPt.x,
    c3TopPt.y,
    exportCopy.legendValley,
    fitTextFontSizePt(exportCopy.legendValley, 6.8, colW - 18, 5.2),
    true,
    'left',
  );
  const c3SubPt = sheetToPdfPoint({ x: c3x, y: subY }, pageH);
  s.setFillRgb(0.24, 0.24, 0.24);
  s.text(
    c3SubPt.x,
    c3SubPt.y,
    copy.legendValley,
    fitTextFontSizePt(copy.legendValley, 5.8, colW - 4.5, 4.6),
    false,
    'left',
  );

  // Col 4: 45°-Hatched Glue Tab + Circled (1)
  const c4x = PAGE_MARGIN_MM + colW * 3 + 2.4;
  const gzBox: Polygon2D = [
    { x: c4x, y: lineY - 1.6 },
    { x: c4x + 8.0, y: lineY - 1.6 },
    { x: c4x + 8.0, y: lineY + 1.6 },
    { x: c4x, y: lineY + 1.6 },
  ];
  drawVectorHatchedPolygon(s, gzBox, pageH, 'coloring-page', true);
  drawPdfFoldGuideTabBadge(s, { x: c4x + 11.2, y: lineY }, 1, pageH, 1.8);
  const c4TopPt = sheetToPdfPoint({ x: c4x + 14.2, y: lineY + 0.9 }, pageH);
  s.setFillRgb(0, 0, 0);
  s.text(
    c4TopPt.x,
    c4TopPt.y,
    exportCopy.legendGlue,
    fitTextFontSizePt(exportCopy.legendGlue, 6.8, colW - 17, 5.2),
    true,
    'left',
  );
  const c4SubPt = sheetToPdfPoint({ x: c4x, y: subY }, pageH);
  s.setFillRgb(0.24, 0.24, 0.24);
  s.text(
    c4SubPt.x,
    c4SubPt.y,
    copy.legendGlue,
    fitTextFontSizePt(copy.legendGlue, 5.8, colW - 4.5, 4.6),
    false,
    'left',
  );

  // ── Zone 3: Scaled B&W Linework Piece Diagrams (Hero BASE omitted per R16) ──
  for (const card of page.pieceCards) {
    drawPdfPieceCard(s, card, pageH, locale, imageRegistry, usedXObjects);
  }

  // ── Zone 4: Assembly Steps + Flat-Fold Closing Tip ──
  if (page.stepsBox) {
    const sb = page.stepsBox;
    drawPdfMonoRect(s, PAGE_MARGIN_MM, sb.topMm, usableW, sb.heightMm, pageH, 0.98, 0.2, 0.28);

    const headPt = sheetToPdfPoint({ x: PAGE_MARGIN_MM + 3.0, y: sb.topMm + 4.2 }, pageH);
    s.setFillRgb(0, 0, 0);
    s.text(headPt.x, headPt.y, copy.stepsHeading, 8.0, true, 'left');

    const tipPt = sheetToPdfPoint(
      { x: PAGE_MARGIN_MM + usableW - 3.0, y: sb.topMm + sb.heightMm - 2.2 },
      pageH,
    );

    const stepLines = sb.steps.map((st) => formatStepLine(st, locale));
    const listTopY = sb.topMm + 8.0;
    const listAvailH = Math.max(8, sb.heightMm - 12.0);

    if (sb.twoColumn && stepLines.length > 1) {
      const half = Math.ceil(stepLines.length / 2);
      const colSpanW = (usableW - 9.0) * 0.5;
      const rowStep = Math.min(4.4, listAvailH / Math.max(1, half));
      s.setFillRgb(0.12, 0.12, 0.12);
      for (let i = 0; i < stepLines.length; i++) {
        const col = i < half ? 0 : 1;
        const row = i < half ? i : i - half;
        const tx = PAGE_MARGIN_MM + 3.0 + col * (colSpanW + 3.0);
        const ty = listTopY + row * rowStep;
        const pt = sheetToPdfPoint({ x: tx, y: ty }, pageH);
        const lineText = stepLines[i]!;
        s.text(pt.x, pt.y, lineText, fitTextFontSizePt(lineText, 7.6, colSpanW, 6.2), false, 'left');
      }
    } else {
      const rowStep = Math.min(4.2, listAvailH / Math.max(1, stepLines.length));
      s.setFillRgb(0.12, 0.12, 0.12);
      for (let i = 0; i < stepLines.length; i++) {
        const ty = listTopY + i * rowStep;
        const pt = sheetToPdfPoint({ x: PAGE_MARGIN_MM + 3.0, y: ty }, pageH);
        const lineText = stepLines[i]!;
        s.text(
          pt.x,
          pt.y,
          lineText,
          fitTextFontSizePt(lineText, 8.0, usableW - 6.0, 6.8),
          false,
          'left',
        );
      }
    }

    // Closing flat-fold test tip bar
    const tipRuleY = sb.topMm + sb.heightMm - 5.4;
    s.setStrokeRgb(0.72, 0.72, 0.72, 0.18 * MM_TO_PT, []);
    s.polyline([
      sheetToPdfPoint({ x: PAGE_MARGIN_MM + 2.5, y: tipRuleY }, pageH),
      sheetToPdfPoint({ x: PAGE_MARGIN_MM + usableW - 2.5, y: tipRuleY }, pageH),
    ]);
    s.setFillRgb(0, 0, 0);
    s.text(
      tipPt.x,
      tipPt.y,
      copy.closingTip,
      fitTextFontSizePt(copy.closingTip, 7.6, usableW - 6.0, 6.2),
      true,
      'right',
    );
  }

  // Subtle bottom monochrome footer
  const footPt = sheetToPdfPoint({ x: PAGE_MARGIN_MM, y: pageH - 6.5 }, pageH);
  s.setFillRgb(0.38, 0.38, 0.38);
  s.text(footPt.x, footPt.y, `Foldorio · ${copy.doNotCutBanner}`, 5.5, false, 'left');

  if (includeAttributionFooter) {
    drawPdfAttributionFooter(
      s,
      pageW - PAGE_MARGIN_MM,
      pageH - 9.0,
      6.4,
      pageH,
      'coloring-page',
      'inline',
    );
  }

  return {
    widthMm: pageW,
    heightMm: pageH,
    streamBytes: s.toBytes(),
    xObjectNames: Array.from(usedXObjects),
  };
}

/**
 * Internal helper reusable by `pdf.ts`, `batchPdf.ts`, and `bookPdf.ts` to render
 * compact monochrome B&W Fold-Guide PDF page(s) sharing the caller's PdfImageRegistry.
 */
export function renderFoldGuidePdfPages(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  imageRegistry: PdfImageRegistry,
  options?: FoldGuideInternalOptions,
): readonly PdfPageSpec[] {
  const printOpts = scene.document.print;
  const pageSize: PageSizeId = options?.pageSize ?? printOpts.pageSize ?? 'A4';
  const locale: LocaleId = options?.locale ?? printOpts.locale ?? 'en';
  const includeAttributionFooter =
    options?.includeAttributionFooter ?? printOpts.includeAttributionFooter ?? true;
  const { pages } = planFoldGuidePages(scene, flatNet, pageSize);

  return pages.map((page) =>
    renderFoldGuidePagePdfStream(
      scene,
      page,
      locale,
      imageRegistry,
      options?.previewImageDataUrl,
      options?.headerTag,
      includeAttributionFooter,
    ),
  );
}

/**
 * Exports a standalone compact monochrome B&W Fold-Guide PDF 1.4 document.
 * Always pure B&W (zero color ink), 100% WinAnsi-safe, 1 page for <= 12 pieces.
 */
export function exportFoldGuidePdf(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  options?: ExportOptions,
): Uint8Array {
  const imageRegistry = new PdfImageRegistry();
  const basePages = renderFoldGuidePdfPages(scene, flatNet, imageRegistry, {
    pageSize: options?.pageSize,
    locale: options?.locale,
    previewImageDataUrl: options?.previewImageDataUrl,
    includeAttributionFooter: options?.includeAttributionFooter,
  });

  const copies = Math.max(1, Math.min(30, Math.round(options?.foldGuideCopies ?? 1)));
  const allPages: PdfPageSpec[] = [];
  for (let c = 0; c < copies; c++) {
    for (const p of basePages) {
      allPages.push(p);
    }
  }
  return assemblePdfDocument(allPages, imageRegistry);
}

// ─────────────────────────────────────────────────────────────────────────────
// Low-Ink Colored M/V + B&W Linework SVG Renderer (1:1 Layout Parity with PDF)
// ─────────────────────────────────────────────────────────────────────────────

function renderSvgTriangle(
  out: string[],
  cxMm: number,
  cyMm: number,
  direction: 'up' | 'down',
  fillHex: string,
  halfW = 1.05,
  halfH = 0.9,
): void {
  const pts = getInlineTrianglePoints(
    { x: cxMm, y: cyMm },
    { x: cxMm, y: cyMm },
    direction,
    halfW,
    halfH,
  );
  const d = pointsToSvgPath(pts, true);
  out.push(
    `    <path d="${d}" fill="${escapeXml(fillHex)}" stroke="none" data-fold-arrow="${direction}" />`,
  );
}

function renderSvgFoldGuideTabBadge(
  out: string[],
  centerMm: Vec2,
  tabNumber: number,
  radiusMm = 2.15,
): void {
  const textStr = String(tabNumber);
  const fontPt = textStr.length >= 2 ? 7.6 : 8.4;
  const fontMm = fontPt / MM_TO_PT;
  out.push(
    `    <circle cx="${fmtSvg(centerMm.x)}" cy="${fmtSvg(centerMm.y)}" r="${fmtSvg(radiusMm)}" fill="#FFFFFF" stroke="#000000" stroke-width="0.28" />`,
  );
  out.push(
    `    <text x="${fmtSvg(centerMm.x)}" y="${fmtSvg(centerMm.y + fontMm * 0.34)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fontMm)}" font-weight="bold" fill="#000000">${escapeXml(textStr)}</text>`,
  );
}

function renderSvgPieceCard(
  out: string[],
  defsOut: string[],
  card: PieceCardLayout,
  locale: LocaleId,
  clipCounter: { value: number },
): void {
  const copy = getFoldGuideCopy(locale);
  const piece = card.piece;
  const headerH = 5.6;

  out.push(`  <g class="fold-guide-card" data-piece-code="${escapeXml(piece.pieceCode)}">`);
  out.push(
    `    <rect x="${fmtSvg(card.xMm)}" y="${fmtSvg(card.yMm)}" width="${fmtSvg(card.wMm)}" height="${fmtSvg(card.hMm)}" fill="#FFFFFF" stroke="#404040" stroke-width="0.25" />`,
  );
  out.push(
    `    <rect x="${fmtSvg(card.xMm)}" y="${fmtSvg(card.yMm)}" width="${fmtSvg(card.wMm)}" height="${fmtSvg(headerH)}" fill="#F2F2F2" stroke="#404040" stroke-width="0.22" />`,
  );

  const rawName = sanitizeWinAnsi(
    locale === 'de' && piece.labelDe ? piece.labelDe : piece.label,
    34,
  );
  const cardTitle = sanitizeWinAnsi(`${piece.pieceCode} · ${rawName}`, 38);

  const badgeText = card.stepNumber !== null ? copy.stepBadge(card.stepNumber) : '';
  const badgeW = badgeText.length > 0 ? Math.max(15.5, badgeText.length * 1.45 + 4.5) : 0;
  const titleMaxW = Math.max(24, card.wMm - badgeW - 6.0);
  const titleFontPt = fitTextFontSizePt(cardTitle, 7.2, titleMaxW, 5.2);

  out.push(
    `    <text x="${fmtSvg(card.xMm + 2.4)}" y="${fmtSvg(card.yMm + 3.9)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(titleFontPt / MM_TO_PT)}" font-weight="bold" fill="#111111">${escapeXml(cardTitle)}</text>`,
  );

  if (badgeText.length > 0) {
    const bx = card.xMm + card.wMm - badgeW - 1.6;
    const by = card.yMm + 0.9;
    const bh = headerH - 1.8;
    const badgeFontPt = fitTextFontSizePt(badgeText, 6.0, badgeW - 2.0, 4.8);
    out.push(
      `    <rect x="${fmtSvg(bx)}" y="${fmtSvg(by)}" width="${fmtSvg(badgeW)}" height="${fmtSvg(bh)}" rx="0.8" fill="#222222" stroke="none" />`,
    );
    out.push(
      `    <text x="${fmtSvg(bx + badgeW * 0.5)}" y="${fmtSvg(by + bh * 0.72)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(badgeFontPt / MM_TO_PT)}" font-weight="bold" fill="#FFFFFF">${escapeXml(badgeText)}</text>`,
    );
  }

  // 1. Pure white uncolored silhouette
  for (const outline of piece.cutOutlines) {
    const d = pointsToSvgPath(
      outline.map((pt) => mapPiecePtToCard(pt, card)),
      true,
    );
    if (d) {
      out.push(`    <path d="${d}" fill="#FFFFFF" stroke="none" />`);
    }
  }

  // 1b. R16 B&W interior piece linework (#FFFFFF fills, #6E6E6E 0.20 mm strokes; skips unstroked translucent washes)
  for (const fp of piece.fillPolygons) {
    if (fp.layer !== 'decal') continue;
    if (
      !fp.isPolyline &&
      fp.strokeTier === 'none' &&
      fp.opacity !== undefined &&
      fp.opacity < 0.999
    ) {
      continue;
    }
    if (fp.points.length < (fp.isPolyline ? 2 : 3)) continue;
    const d = pointsToSvgPath(
      fp.points.map((pt) => mapPiecePtToCard(pt, card)),
      !fp.isPolyline,
    );
    if (!d) continue;
    if (fp.isPolyline) {
      out.push(
        `    <path d="${d}" fill="none" stroke="${FOLD_GUIDE_ART_STROKE_HEX}" stroke-width="${fmtSvg(FOLD_GUIDE_ART_STROKE_WIDTH_MM)}" stroke-linecap="round" stroke-linejoin="round" data-kind="fg-art" />`,
      );
    } else {
      out.push(
        `    <path d="${d}" fill="#FFFFFF" stroke="${FOLD_GUIDE_ART_STROKE_HEX}" stroke-width="${fmtSvg(FOLD_GUIDE_ART_STROKE_WIDTH_MM)}" stroke-linejoin="round" data-kind="fg-art" />`,
      );
    }
  }

  if (piece.customArtworks && piece.customArtworks.length > 0) {
    for (const art of piece.customArtworks) {
      const clipId = `fg-custom-clip-${++clipCounter.value}`;
      const clipD =
        art.clipPolygonMm.length >= 3
          ? pointsToSvgPath(
              art.clipPolygonMm.map((pt) => mapPiecePtToCard(pt, card)),
              true,
            )
          : '';
      if (clipD) {
        defsOut.push(`    <clipPath id="${clipId}"><path d="${clipD}" /></clipPath>`);
      }

      const innerEls: string[] = [];
      if (art.bwOutlineDataUrl) {
        const tl = mapPiecePtToCard(mapAssetPointToPiece({ x: 0, y: art.heightMm }, art), card);
        const tr = mapPiecePtToCard(
          mapAssetPointToPiece({ x: art.widthMm, y: art.heightMm }, art),
          card,
        );
        const bl = mapPiecePtToCard(mapAssetPointToPiece({ x: 0, y: 0 }, art), card);
        const a = tr.x - tl.x;
        const b = tr.y - tl.y;
        const c = bl.x - tl.x;
        const d = bl.y - tl.y;
        innerEls.push(
          `      <image x="0" y="0" width="1" height="1" preserveAspectRatio="none" href="${escapeXml(art.bwOutlineDataUrl)}" filter="url(#fg-grayscale)" transform="matrix(${fmtSvg(a)} ${fmtSvg(b)} ${fmtSvg(c)} ${fmtSvg(d)} ${fmtSvg(tl.x)} ${fmtSvg(tl.y)})" />`,
        );
      }

      if (art.vectorStrokes && art.vectorStrokes.length > 0) {
        for (const st of art.vectorStrokes) {
          if (st.points.length < 2) continue;
          const [sr, sg, sb] = parseHexRgb(st.color);
          const isWhiteEraser = sr > 0.94 && sg > 0.94 && sb > 0.94;
          const strokeD = pointsToSvgPath(
            st.points.map((pt) => mapPiecePtToCard(mapAssetPointToPiece(pt, art), card)),
            Boolean(st.closed),
          );
          if (!strokeD) continue;
          const strokeHex = isWhiteEraser ? '#FFFFFF' : FOLD_GUIDE_ART_STROKE_HEX;
          const fillHex = st.closed && st.fill ? '#FFFFFF' : 'none';
          innerEls.push(
            `      <path d="${strokeD}" fill="${fillHex}" stroke="${strokeHex}" stroke-width="${fmtSvg(FOLD_GUIDE_ART_STROKE_WIDTH_MM)}" stroke-linecap="round" stroke-linejoin="round" data-kind="fg-art" />`,
          );
        }
      }

      if (innerEls.length > 0) {
        const clipAttr = clipD ? ` clip-path="url(#${clipId})"` : '';
        out.push(
          `    <g data-custom-asset="${escapeXml(art.assetId)}"${clipAttr}>`,
          ...innerEls,
          `    </g>`,
        );
      }
    }
  }

  // 2. 45°-hatched glue tabs
  for (const tab of piece.glueTabs) {
    const sheetPoly = tab.polygon.map((pt) => mapPiecePtToCard(pt, card));
    const d = pointsToSvgPath(sheetPoly, true);
    if (d) out.push(`    <path d="${d}" fill="#FFFFFF" stroke="none" />`);
    const hatch = computeDiagonalHatchSegments(sheetPoly, FOLD_GUIDE_HATCH_PITCH_MM);
    if (hatch.length > 0) {
      const segD = hatch
        .map(
          (seg) =>
            `M ${fmtSvg(seg.start.x)} ${fmtSvg(seg.start.y)} L ${fmtSvg(seg.end.x)} ${fmtSvg(seg.end.y)}`,
        )
        .join(' ');
      out.push(
        `    <path d="${segD}" fill="none" stroke="${GLUE_HATCH_HEX}" stroke-width="${fmtSvg(GLUE_HATCH_WIDTH_MM)}" data-kind="glue-hatch" />`,
      );
    }
  }

  // 3. 45°-hatched glue target zones
  const glueDash = FOLD_GUIDE_GLUE_DASH_MM.map(fmtSvg).join(' ');
  for (const zone of piece.glueZones) {
    const sheetPoly = zone.polygon.map((pt) => mapPiecePtToCard(pt, card));
    const d = pointsToSvgPath(sheetPoly, true);
    if (d) out.push(`    <path d="${d}" fill="#FFFFFF" stroke="none" />`);
    const hatch = computeDiagonalHatchSegments(sheetPoly, FOLD_GUIDE_HATCH_PITCH_MM);
    if (hatch.length > 0) {
      const segD = hatch
        .map(
          (seg) =>
            `M ${fmtSvg(seg.start.x)} ${fmtSvg(seg.start.y)} L ${fmtSvg(seg.end.x)} ${fmtSvg(seg.end.y)}`,
        )
        .join(' ');
      out.push(
        `    <path d="${segD}" fill="none" stroke="${GLUE_HATCH_HEX}" stroke-width="${fmtSvg(GLUE_HATCH_WIDTH_MM)}" data-kind="glue-hatch" />`,
      );
    }
    if (d) {
      out.push(
        `    <path d="${d}" fill="none" stroke="#595959" stroke-width="0.26" stroke-dasharray="${glueDash}" />`,
      );
    }
  }

  // 4. R16 Colorblind-safe low-ink Mountain (#C83E2B ▲) & Valley (#1D5FA7 ▼) creases on white halo
  const mDash = FOLD_GUIDE_MOUNTAIN_DASH_MM.map(fmtSvg).join(' ');
  const vDash = FOLD_GUIDE_VALLEY_DASH_MM.map(fmtSvg).join(' ');
  for (const path of piece.paths) {
    if (path.kind !== 'mountain' && path.kind !== 'valley') continue;
    if (path.points.length < 2) continue;
    const mapped = path.points.map((pt) => mapPiecePtToCard(pt, card));
    const d = pointsToSvgPath(mapped, Boolean(path.closed));
    if (!d) continue;
    const isMountain = path.kind === 'mountain';
    const foldHex = isMountain ? FOLD_GUIDE_MOUNTAIN_HEX : FOLD_GUIDE_VALLEY_HEX;
    const dash = isMountain ? mDash : vDash;

    out.push(
      `    <path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${fmtSvg(FOLD_GUIDE_HALO_WIDTH_MM)}" stroke-linecap="round" />`,
    );
    out.push(
      `    <path d="${d}" fill="none" stroke="${foldHex}" stroke-width="${fmtSvg(FOLD_GUIDE_CREASE_WIDTH_MM)}" stroke-dasharray="${dash}" stroke-linecap="round" data-fold-kind="${path.kind}" />`,
    );

    const first = mapped[0]!;
    const last = mapped[mapped.length - 1]!;
    const segLen = Math.hypot(last.x - first.x, last.y - first.y);
    if (segLen >= 7.0) {
      const dir = isMountain ? 'up' : 'down';
      const midX = (first.x + last.x) * 0.5;
      const midY = (first.y + last.y) * 0.5;
      out.push(
        `    <circle cx="${fmtSvg(midX)}" cy="${fmtSvg(midY)}" r="1.45" fill="#FFFFFF" stroke="none" />`,
      );
      renderSvgTriangle(out, midX, midY, dir, foldHex, 1.0, 0.85);
    }
  }

  // 5. Crisp solid outer cut outlines (zero interior slits)
  if (piece.cutOutlines.length > 0) {
    for (const outline of piece.cutOutlines) {
      const d = pointsToSvgPath(
        outline.map((pt) => mapPiecePtToCard(pt, card)),
        true,
      );
      if (d) {
        out.push(
          `    <path d="${d}" fill="none" stroke="#000000" stroke-width="0.4" stroke-linejoin="round" />`,
        );
      }
    }
  } else {
    for (const path of piece.paths) {
      if (path.kind !== 'cut' && path.kind !== 'tab-cut') continue;
      const d = pointsToSvgPath(
        path.points.map((pt) => mapPiecePtToCard(pt, card)),
        Boolean(path.closed),
      );
      if (d) {
        out.push(
          `    <path d="${d}" fill="none" stroke="#000000" stroke-width="0.4" stroke-linejoin="round" />`,
        );
      }
    }
  }

  // 6. Legible circled ASCII tab badges
  const badgeR = 2.05;
  for (const zone of piece.glueZones) {
    renderSvgFoldGuideTabBadge(out, mapPiecePtToCard(zone.labelPos, card), zone.tabNumber, badgeR);
  }
  for (const tab of piece.glueTabs) {
    renderSvgFoldGuideTabBadge(out, mapPiecePtToCard(tab.labelPos, card), tab.tabNumber, badgeR);
  }

  out.push(`  </g>`);
}

function renderFoldGuidePageSvg(
  scene: CompiledScene,
  page: FoldGuidePagePlan,
  locale: LocaleId,
  previewImageDataUrl?: string,
  includeAttributionFooter = true,
): string {
  const pageW = page.pageWidthMm;
  const pageH = page.pageHeightMm;
  const usableW = pageW - PAGE_MARGIN_MM * 2;
  const copy = getFoldGuideCopy(locale);
  const exportCopy = getExportCopy(locale);
  const title = resolveSceneTitle(scene, locale);
  const hasPreview = Boolean(page.pageIndex === 0 && previewImageDataUrl);
  const hasCustomRaster = page.pieceCards.some(
    (card) => card.piece.customArtworks?.some((art) => Boolean(art.bwOutlineDataUrl)) ?? false,
  );
  const defsOut: string[] = [];
  if (hasPreview || hasCustomRaster) {
    defsOut.push(`    <filter id="fg-grayscale"><feColorMatrix type="saturate" values="0" /></filter>`);
  }

  const bodyOut: string[] = [];
  bodyOut.push(`  <rect x="0" y="0" width="${fmtSvg(pageW)}" height="${fmtSvg(pageH)}" fill="#FFFFFF" />`);
  const out = bodyOut;

  // ── Zone 1: Header + DO NOT CUT Banner + Optional Grayscale 3D Preview ──
  const previewW = hasPreview ? 28.0 : 0;
  const previewGap = hasPreview ? 3.0 : 0;
  const headerW = usableW - previewW - previewGap;
  const fullTitle = `${copy.titlePrefix} · ${title}`;
  const titlePt = fitTextFontSizePt(fullTitle, 10.6, headerW - 36, 7.2);

  out.push(`  <g id="fold-guide-header">`);
  out.push(
    `    <text x="${fmtSvg(PAGE_MARGIN_MM)}" y="${fmtSvg(page.headerTopMm + 4.0)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(titlePt / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(fullTitle)}</text>`,
  );
  out.push(
    `    <text x="${fmtSvg(PAGE_MARGIN_MM + headerW)}" y="${fmtSvg(page.headerTopMm + 3.8)}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(6.8 / MM_TO_PT)}" font-weight="bold" fill="#404040">${escapeXml(copy.pageLabel(page.pageIndex + 1, page.totalPages))}</text>`,
  );

  const specParts = [exportCopy.paperLabel(page.pageSize, scene.paperStock.gsm)];
  if (scene.paperStock.gsm >= 250) {
    specParts.push(copy.rulerScoreCue);
  }
  const specLine = specParts.join(' · ');
  const specPt = fitTextFontSizePt(specLine, 6.8, headerW, 5.4);
  out.push(
    `    <text x="${fmtSvg(PAGE_MARGIN_MM)}" y="${fmtSvg(page.headerTopMm + 7.6)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(specPt / MM_TO_PT)}" fill="#474747">${escapeXml(specLine)}</text>`,
  );

  const bannerY = page.headerTopMm + 9.4;
  const bannerH = 7.8;
  const bannerPt = fitTextFontSizePt(copy.doNotCutBanner, 8.2, headerW - 6, 6.0);
  out.push(
    `    <rect x="${fmtSvg(PAGE_MARGIN_MM)}" y="${fmtSvg(bannerY)}" width="${fmtSvg(headerW)}" height="${fmtSvg(bannerH)}" fill="#EDEDED" stroke="#000000" stroke-width="0.55" />`,
  );
  out.push(
    `    <text x="${fmtSvg(PAGE_MARGIN_MM + headerW * 0.5)}" y="${fmtSvg(bannerY + 5.2)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(bannerPt / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(copy.doNotCutBanner)}</text>`,
  );

  if (hasPreview && previewImageDataUrl) {
    const px = PAGE_MARGIN_MM + usableW - previewW;
    const py = page.headerTopMm;
    const ph = page.headerHeightMm;
    out.push(
      `    <rect x="${fmtSvg(px)}" y="${fmtSvg(py)}" width="${fmtSvg(previewW)}" height="${fmtSvg(ph)}" fill="#FFFFFF" stroke="#222222" stroke-width="0.28" />`,
    );
    out.push(
      `    <text x="${fmtSvg(px + previewW * 0.5)}" y="${fmtSvg(py + 2.6)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(4.6 / MM_TO_PT)}" font-weight="bold" fill="#1F1F1F">${escapeXml(copy.preview3dLabel)}</text>`,
    );
    out.push(
      `    <image x="${fmtSvg(px + 0.8)}" y="${fmtSvg(py + 3.4)}" width="${fmtSvg(previewW - 1.6)}" height="${fmtSvg(ph - 4.2)}" preserveAspectRatio="xMidYMid meet" href="${escapeXml(previewImageDataUrl)}" filter="url(#fg-grayscale)" />`,
    );
  }
  out.push(`  </g>`);

  // ── Zone 2: High-Contrast Monochrome Vector Legend ──
  const colW = usableW / 4;
  const lineY = page.legendTopMm + 4.2;
  const subY = page.legendTopMm + 9.0;

  out.push(`  <g id="fold-guide-legend">`);
  out.push(
    `    <rect x="${fmtSvg(PAGE_MARGIN_MM)}" y="${fmtSvg(page.legendTopMm)}" width="${fmtSvg(usableW)}" height="${fmtSvg(page.legendHeightMm)}" fill="#FFFFFF" stroke="#333333" stroke-width="0.28" />`,
  );
  for (let c = 1; c < 4; c++) {
    const sx = PAGE_MARGIN_MM + c * colW;
    out.push(
      `    <line x1="${fmtSvg(sx)}" y1="${fmtSvg(page.legendTopMm + 1.4)}" x2="${fmtSvg(sx)}" y2="${fmtSvg(page.legendTopMm + page.legendHeightMm - 1.4)}" stroke="#C7C7C7" stroke-width="0.16" />`,
    );
  }

  // Col 1: Cut Outline
  const c1x = PAGE_MARGIN_MM + 2.4;
  out.push(
    `    <line x1="${fmtSvg(c1x)}" y1="${fmtSvg(lineY)}" x2="${fmtSvg(c1x + 10.5)}" y2="${fmtSvg(lineY)}" stroke="#000000" stroke-width="0.4" />`,
  );
  out.push(
    `    <text x="${fmtSvg(c1x + 12.2)}" y="${fmtSvg(lineY + 0.9)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(copy.legendCut, 6.8, colW - 15, 5.2) / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(copy.legendCut)}</text>`,
  );
  out.push(
    `    <text x="${fmtSvg(c1x)}" y="${fmtSvg(subY)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(exportCopy.legendCut, 5.8, colW - 4.5, 4.8) / MM_TO_PT)}" fill="#525252">${escapeXml(exportCopy.legendCut)}</text>`,
  );

  // Col 2: Mountain Dash-Dot (#C83E2B) + Vector ▲
  const c2x = PAGE_MARGIN_MM + colW + 2.4;
  out.push(
    `    <line x1="${fmtSvg(c2x)}" y1="${fmtSvg(lineY)}" x2="${fmtSvg(c2x + 11.0)}" y2="${fmtSvg(lineY)}" stroke="${FOLD_GUIDE_MOUNTAIN_HEX}" stroke-width="${fmtSvg(FOLD_GUIDE_CREASE_WIDTH_MM)}" stroke-dasharray="${FOLD_GUIDE_MOUNTAIN_DASH_MM.map(fmtSvg).join(' ')}" />`,
  );
  renderSvgTriangle(out, c2x + 13.0, lineY, 'up', FOLD_GUIDE_MOUNTAIN_HEX, 1.15, 0.95);
  out.push(
    `    <text x="${fmtSvg(c2x + 15.2)}" y="${fmtSvg(lineY + 0.9)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(exportCopy.legendMountain, 6.8, colW - 18, 5.2) / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(exportCopy.legendMountain)}</text>`,
  );
  out.push(
    `    <text x="${fmtSvg(c2x)}" y="${fmtSvg(subY)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(copy.legendMountain, 5.8, colW - 4.5, 4.6) / MM_TO_PT)}" fill="#3D3D3D">${escapeXml(copy.legendMountain)}</text>`,
  );

  // Col 3: Valley Short-Dash (#1D5FA7) + Vector ▼
  const c3x = PAGE_MARGIN_MM + colW * 2 + 2.4;
  out.push(
    `    <line x1="${fmtSvg(c3x)}" y1="${fmtSvg(lineY)}" x2="${fmtSvg(c3x + 11.0)}" y2="${fmtSvg(lineY)}" stroke="${FOLD_GUIDE_VALLEY_HEX}" stroke-width="${fmtSvg(FOLD_GUIDE_CREASE_WIDTH_MM)}" stroke-dasharray="${FOLD_GUIDE_VALLEY_DASH_MM.map(fmtSvg).join(' ')}" />`,
  );
  renderSvgTriangle(out, c3x + 13.0, lineY, 'down', FOLD_GUIDE_VALLEY_HEX, 1.15, 0.95);
  out.push(
    `    <text x="${fmtSvg(c3x + 15.2)}" y="${fmtSvg(lineY + 0.9)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(exportCopy.legendValley, 6.8, colW - 18, 5.2) / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(exportCopy.legendValley)}</text>`,
  );
  out.push(
    `    <text x="${fmtSvg(c3x)}" y="${fmtSvg(subY)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(copy.legendValley, 5.8, colW - 4.5, 4.6) / MM_TO_PT)}" fill="#3D3D3D">${escapeXml(copy.legendValley)}</text>`,
  );

  // Col 4: 45°-Hatched Glue Tab + Circled (1)
  const c4x = PAGE_MARGIN_MM + colW * 3 + 2.4;
  const gzBox: Polygon2D = [
    { x: c4x, y: lineY - 1.6 },
    { x: c4x + 8.0, y: lineY - 1.6 },
    { x: c4x + 8.0, y: lineY + 1.6 },
    { x: c4x, y: lineY + 1.6 },
  ];
  const gzD = pointsToSvgPath(gzBox, true);
  out.push(`    <path d="${gzD}" fill="#FFFFFF" stroke="none" />`);
  const gzHatch = computeDiagonalHatchSegments(gzBox, FOLD_GUIDE_HATCH_PITCH_MM);
  if (gzHatch.length > 0) {
    const segD = gzHatch
      .map(
        (seg) =>
          `M ${fmtSvg(seg.start.x)} ${fmtSvg(seg.start.y)} L ${fmtSvg(seg.end.x)} ${fmtSvg(seg.end.y)}`,
      )
      .join(' ');
    out.push(
      `    <path d="${segD}" fill="none" stroke="${GLUE_HATCH_HEX}" stroke-width="${fmtSvg(GLUE_HATCH_WIDTH_MM)}" data-kind="glue-hatch" />`,
    );
  }
  out.push(
    `    <path d="${gzD}" fill="none" stroke="#595959" stroke-width="0.26" stroke-dasharray="${FOLD_GUIDE_GLUE_DASH_MM.map(fmtSvg).join(' ')}" />`,
  );
  renderSvgFoldGuideTabBadge(out, { x: c4x + 11.2, y: lineY }, 1, 1.8);
  out.push(
    `    <text x="${fmtSvg(c4x + 14.2)}" y="${fmtSvg(lineY + 0.9)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(exportCopy.legendGlue, 6.8, colW - 17, 5.2) / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(exportCopy.legendGlue)}</text>`,
  );
  out.push(
    `    <text x="${fmtSvg(c4x)}" y="${fmtSvg(subY)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fitTextFontSizePt(copy.legendGlue, 5.8, colW - 4.5, 4.6) / MM_TO_PT)}" fill="#3D3D3D">${escapeXml(copy.legendGlue)}</text>`,
  );
  out.push(`  </g>`);

  // ── Zone 3: Scaled B&W Linework Piece Diagrams (Hero BASE omitted per R16) ──
  const clipCounter = { value: 0 };
  for (const card of page.pieceCards) {
    renderSvgPieceCard(out, defsOut, card, locale, clipCounter);
  }

  // ── Zone 4: Assembly Steps + Closing Flat-Fold Tip ──
  if (page.stepsBox) {
    const sb = page.stepsBox;
    out.push(`  <g id="fold-guide-steps">`);
    out.push(
      `    <rect x="${fmtSvg(PAGE_MARGIN_MM)}" y="${fmtSvg(sb.topMm)}" width="${fmtSvg(usableW)}" height="${fmtSvg(sb.heightMm)}" fill="#FAFAFA" stroke="#333333" stroke-width="0.28" />`,
    );
    out.push(
      `    <text x="${fmtSvg(PAGE_MARGIN_MM + 3.0)}" y="${fmtSvg(sb.topMm + 4.2)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(8.0 / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(copy.stepsHeading)}</text>`,
    );

    const stepLines = sb.steps.map((st) => formatStepLine(st, locale));
    const listTopY = sb.topMm + 8.0;
    const listAvailH = Math.max(8, sb.heightMm - 12.0);

    if (sb.twoColumn && stepLines.length > 1) {
      const half = Math.ceil(stepLines.length / 2);
      const colSpanW = (usableW - 9.0) * 0.5;
      const rowStep = Math.min(4.4, listAvailH / Math.max(1, half));
      for (let i = 0; i < stepLines.length; i++) {
        const col = i < half ? 0 : 1;
        const row = i < half ? i : i - half;
        const tx = PAGE_MARGIN_MM + 3.0 + col * (colSpanW + 3.0);
        const ty = listTopY + row * rowStep;
        const lineText = stepLines[i]!;
        const fpt = fitTextFontSizePt(lineText, 7.6, colSpanW, 6.2);
        out.push(
          `    <text x="${fmtSvg(tx)}" y="${fmtSvg(ty)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fpt / MM_TO_PT)}" fill="#1F1F1F">${escapeXml(lineText)}</text>`,
        );
      }
    } else {
      const rowStep = Math.min(4.2, listAvailH / Math.max(1, stepLines.length));
      for (let i = 0; i < stepLines.length; i++) {
        const ty = listTopY + i * rowStep;
        const lineText = stepLines[i]!;
        const fpt = fitTextFontSizePt(lineText, 8.0, usableW - 6.0, 6.8);
        out.push(
          `    <text x="${fmtSvg(PAGE_MARGIN_MM + 3.0)}" y="${fmtSvg(ty)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(fpt / MM_TO_PT)}" fill="#1F1F1F">${escapeXml(lineText)}</text>`,
        );
      }
    }

    const tipRuleY = sb.topMm + sb.heightMm - 5.4;
    out.push(
      `    <line x1="${fmtSvg(PAGE_MARGIN_MM + 2.5)}" y1="${fmtSvg(tipRuleY)}" x2="${fmtSvg(PAGE_MARGIN_MM + usableW - 2.5)}" y2="${fmtSvg(tipRuleY)}" stroke="#B8B8B8" stroke-width="0.18" />`,
    );
    const tipPt = fitTextFontSizePt(copy.closingTip, 7.6, usableW - 6.0, 6.2);
    out.push(
      `    <text x="${fmtSvg(PAGE_MARGIN_MM + usableW - 3.0)}" y="${fmtSvg(sb.topMm + sb.heightMm - 2.2)}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(tipPt / MM_TO_PT)}" font-weight="bold" fill="#000000">${escapeXml(copy.closingTip)}</text>`,
    );
    out.push(`  </g>`);
  }

  out.push(
    `  <text x="${fmtSvg(PAGE_MARGIN_MM)}" y="${fmtSvg(pageH - 6.5)}" font-family="Helvetica, Arial, sans-serif" font-size="${fmtSvg(5.5 / MM_TO_PT)}" fill="#616161">${escapeXml(`Foldorio · ${copy.doNotCutBanner}`)}</text>`,
  );
  if (includeAttributionFooter) {
    renderSvgAttributionFooter(
      out,
      pageW - PAGE_MARGIN_MM,
      pageH - 9.0,
      6.4,
      1,
      'coloring-page',
      'inline',
    );
  }

  const finalLines: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fmtSvg(pageW)}mm" height="${fmtSvg(pageH)}mm" viewBox="0 0 ${fmtSvg(pageW)} ${fmtSvg(pageH)}" data-sheet-kind="fold-guide" data-width-mm="${fmtSvg(pageW)}" data-height-mm="${fmtSvg(pageH)}">`,
  ];
  if (defsOut.length > 0) {
    finalLines.push(`  <defs>`, ...defsOut, `  </defs>`);
  }
  finalLines.push(...bodyOut, `</svg>`);
  return finalLines.join('\n');
}

/**
 * Exports exact-mm pure monochrome B&W Fold-Guide SVG page(s) for the Print Sheet Preview
 * and scoped `@media print` printing.
 */
export function exportFoldGuideSvgPages(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  options?: ExportOptions,
): readonly SvgSheetPage[] {
  const printOpts = scene.document.print;
  const pageSize: PageSizeId = options?.pageSize ?? printOpts.pageSize ?? 'A4';
  const locale: LocaleId = options?.locale ?? printOpts.locale ?? 'en';
  const includeAttributionFooter =
    options?.includeAttributionFooter ?? printOpts.includeAttributionFooter ?? true;
  const { pages } = planFoldGuidePages(scene, flatNet, pageSize);
  const slug = sanitizeSlug(scene.document.id);

  return pages.map((page, idx) => ({
    pageIndex: page.pageIndex,
    filename: `${slug}-fold-guide-${idx + 1}.svg`,
    svg: renderFoldGuidePageSvg(
      scene,
      page,
      locale,
      options?.previewImageDataUrl,
      includeAttributionFooter,
    ),
    widthMm: page.pageWidthMm,
    heightMm: page.pageHeightMm,
  }));
}
