import type {
  CompiledScene,
  ExportOptions,
  FlatCustomArtwork2D,
  FlatNetResult,
  FlatPiece2D,
  FoldGuideStyle,
  LineKind,
  LocaleId,
  PageSheetLayout,
  Polygon2D,
  PrintColorMode,
  Vec2,
} from '../types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import {
  DEFAULT_MARGIN_MM,
  SHEET1_STRIP_RESERVE_MM,
  SHEET2_FOOTER_RESERVE_MM,
  transformPiecePointToSheet,
} from '../unfold/packer.ts';
import { decodeImageDataUrlForPdf, type DecodedPdfImage } from './imageCodec.ts';
import { renderFoldGuidePdfPages } from './foldGuide.ts';
import {
  CALIBRATION_RULER_MM,
  GLUE_HATCH_PITCH_MM,
  GLUE_HATCH_RGB,
  GLUE_HATCH_WIDTH_MM,
  HALO_WHITE_RGB,
  HALO_WIDTH_MM,
  MARGIN_TICK_WIDTH_MM,
  MM_TO_PT,
  PRINT_ATTRIBUTION_LABEL,
  TAB_BADGE_RADIUS_MM,
  WINANSI_EXTRA_MAP,
  computeDiagonalHatchSegments,
  computeOutsidePieceCodePos,
  computeSheetMarginTicks,
  fitTextFontSizePt,
  formatPieceCodeCaption,
  getExportCopy,
  getLineStyle,
  getPrintAttributionQr,
  parseHexRgb,
  resolveArtStroke,
  resolveCaptionColors,
  resolveCaptionFontSizes,
  resolveEffectiveFoldStyle,
  resolveLocalizedCaption,
  resolveSceneTitle,
  sanitizeWinAnsi,
  wrapGlueOrderLines,
} from './shared.ts';

export function fmtPt(value: number): string {
  const rounded = Math.round(value * 10000) / 10000;
  return String(rounded === 0 ? 0 : rounded);
}

export interface RegisteredPdfImage {
  readonly name: string;
  readonly image: DecodedPdfImage;
}

export class PdfImageRegistry {
  private readonly byUrl = new Map<string, RegisteredPdfImage>();
  private readonly entries: RegisteredPdfImage[] = [];

  register(dataUrl: string): RegisteredPdfImage | null {
    const hit = this.byUrl.get(dataUrl);
    if (hit) return hit;
    const decoded = decodeImageDataUrlForPdf(dataUrl);
    if (!decoded) return null;
    const entry: RegisteredPdfImage = {
      name: `Im${this.entries.length + 1}`,
      image: decoded,
    };
    this.byUrl.set(dataUrl, entry);
    this.entries.push(entry);
    return entry;
  }

  getAll(): readonly RegisteredPdfImage[] {
    return this.entries;
  }
}

export interface RegisteredPdfExtGState {
  readonly name: string;
  readonly alpha: number;
}

export class PdfExtGStateRegistry {
  private readonly byKey = new Map<string, RegisteredPdfExtGState>();
  private readonly entries: RegisteredPdfExtGState[] = [];

  register(alpha: number): RegisteredPdfExtGState | null {
    if (!Number.isFinite(alpha) || alpha >= 0.999) return null;
    const clamped = Math.max(0.01, Math.min(1, alpha));
    const rounded = Math.round(clamped * 1000) / 1000;
    if (rounded >= 0.999) return null;
    const key = fmtPt(rounded);
    const hit = this.byKey.get(key);
    if (hit) return hit;
    const entry: RegisteredPdfExtGState = {
      name: `GS${this.entries.length + 1}`,
      alpha: rounded,
    };
    this.byKey.set(key, entry);
    this.entries.push(entry);
    return entry;
  }

  getAll(): readonly RegisteredPdfExtGState[] {
    return this.entries;
  }
}

export interface PdfPageSpec {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly streamBytes: Uint8Array;
  readonly xObjectNames: readonly string[];
  readonly extGStateNames?: readonly string[];
}

export class ByteBuffer {
  private buf: Uint8Array;
  private len = 0;

  constructor(initialCapacity = 8192) {
    this.buf = new Uint8Array(initialCapacity);
  }

  get length(): number {
    return this.len;
  }

  private ensure(extra: number): void {
    const needed = this.len + extra;
    if (needed <= this.buf.length) return;
    let nextCap = this.buf.length * 2;
    while (nextCap < needed) nextCap *= 2;
    const next = new Uint8Array(nextCap);
    next.set(this.buf.subarray(0, this.len), 0);
    this.buf = next;
  }

  pushAscii(text: string): void {
    const n = text.length;
    this.ensure(n);
    const out = this.buf;
    let pos = this.len;
    for (let i = 0; i < n; i++) {
      out[pos++] = text.charCodeAt(i) & 0x7f;
    }
    this.len = pos;
  }

  pushAsciiLine(text: string): void {
    const n = text.length;
    this.ensure(n + 1);
    const out = this.buf;
    let pos = this.len;
    for (let i = 0; i < n; i++) {
      out[pos++] = text.charCodeAt(i) & 0x7f;
    }
    out[pos++] = 0x0a;
    this.len = pos;
  }

  pushRawBytes(src: Uint8Array | readonly number[]): void {
    const n = src.length;
    this.ensure(n);
    if (src instanceof Uint8Array) {
      this.buf.set(src, this.len);
      this.len += n;
      return;
    }
    const out = this.buf;
    let pos = this.len;
    for (let i = 0; i < n; i++) {
      out[pos++] = src[i]! & 0xff;
    }
    this.len = pos;
  }

  pushWinAnsiLiteral(rawText: string): void {
    const text = sanitizeWinAnsi(rawText);
    const n = text.length;
    this.ensure(n * 2 + 2);
    const out = this.buf;
    let pos = this.len;
    out[pos++] = 0x28; // '('
    for (let i = 0; i < n; i++) {
      const code = text.charCodeAt(i);
      const mapped = code <= 0xff ? code : (WINANSI_EXTRA_MAP[code] ?? 0x20);
      if (mapped === 0x28 || mapped === 0x29 || mapped === 0x5c) {
        out[pos++] = 0x5c; // '\\'
        out[pos++] = mapped;
      } else if (mapped < 0x20) {
        out[pos++] = 0x20;
      } else {
        out[pos++] = mapped;
      }
    }
    out[pos++] = 0x29; // ')'
    this.len = pos;
  }

  toUint8Array(): Uint8Array {
    return this.buf.subarray(0, this.len);
  }
}

export class PdfStreamBuilder {
  private readonly buf = new ByteBuffer(8192);

  line(cmd: string): void {
    this.buf.pushAsciiLine(cmd);
  }

  setStrokeStyle(kind: LineKind, colorMode: PrintColorMode): void {
    const style = getLineStyle(kind, colorMode);
    const [r, g, b] = style.rgb;
    this.line(`${fmtPt(r)} ${fmtPt(g)} ${fmtPt(b)} RG`);
    this.line(`${fmtPt(style.widthMm * MM_TO_PT)} w`);
    if (style.dashMm.length === 0) {
      this.line('[] 0 d');
    } else {
      const dashes = style.dashMm.map((d) => fmtPt(d * MM_TO_PT)).join(' ');
      this.line(`[${dashes}] 0 d`);
    }
  }

  setStrokeRgb(
    r: number,
    g: number,
    b: number,
    widthPt: number,
    dashPt: readonly number[] = [],
  ): void {
    this.line(`${fmtPt(r)} ${fmtPt(g)} ${fmtPt(b)} RG`);
    this.line(`${fmtPt(widthPt)} w`);
    if (dashPt.length === 0) {
      this.line('[] 0 d');
    } else {
      this.line(`[${dashPt.map(fmtPt).join(' ')}] 0 d`);
    }
  }

  setFillRgb(r: number, g: number, b: number): void {
    this.line(`${fmtPt(r)} ${fmtPt(g)} ${fmtPt(b)} rg`);
  }

  private emitPathPoints(pointsPt: readonly Vec2[], closed: boolean): void {
    const first = pointsPt[0]!;
    this.line(`${fmtPt(first.x)} ${fmtPt(first.y)} m`);
    for (let i = 1; i < pointsPt.length; i++) {
      const p = pointsPt[i]!;
      this.line(`${fmtPt(p.x)} ${fmtPt(p.y)} l`);
    }
    if (closed) {
      this.line('h');
    }
  }

  polyline(pointsPt: readonly Vec2[], closed = false): void {
    if (pointsPt.length < 2) return;
    this.emitPathPoints(pointsPt, closed);
    this.line('S');
  }

  fillPolygon(pointsPt: readonly Vec2[], alsoStroke = false): void {
    if (pointsPt.length < 3) return;
    this.emitPathPoints(pointsPt, true);
    this.line(alsoStroke ? 'B' : 'f');
  }

  clipPolygon(pointsPt: readonly Vec2[]): void {
    if (pointsPt.length < 3) return;
    this.emitPathPoints(pointsPt, true);
    this.line('W n');
  }

  drawImageXObject(
    imageName: string,
    blPt: Vec2,
    brPt: Vec2,
    tlPt: Vec2,
  ): void {
    const a = brPt.x - blPt.x;
    const b = brPt.y - blPt.y;
    const c = tlPt.x - blPt.x;
    const d = tlPt.y - blPt.y;
    const e = blPt.x;
    const f = blPt.y;
    this.line('q');
    this.line(`${fmtPt(a)} ${fmtPt(b)} ${fmtPt(c)} ${fmtPt(d)} ${fmtPt(e)} ${fmtPt(f)} cm`);
    this.line(`/${imageName} Do`);
    this.line('Q');
  }

  rect(xPt: number, yPt: number, wPt: number, hPt: number, fillAndStroke = false): void {
    this.line(`${fmtPt(xPt)} ${fmtPt(yPt)} ${fmtPt(wPt)} ${fmtPt(hPt)} re`);
    this.line(fillAndStroke ? 'B' : 'S');
  }

  circle(cxPt: number, cyPt: number, rPt: number, fillAndStroke = false): void {
    const k = 0.5522847498 * rPt;
    this.line(`${fmtPt(cxPt + rPt)} ${fmtPt(cyPt)} m`);
    this.line(
      `${fmtPt(cxPt + rPt)} ${fmtPt(cyPt + k)} ${fmtPt(cxPt + k)} ${fmtPt(cyPt + rPt)} ${fmtPt(cxPt)} ${fmtPt(cyPt + rPt)} c`,
    );
    this.line(
      `${fmtPt(cxPt - k)} ${fmtPt(cyPt + rPt)} ${fmtPt(cxPt - rPt)} ${fmtPt(cyPt + k)} ${fmtPt(cxPt - rPt)} ${fmtPt(cyPt)} c`,
    );
    this.line(
      `${fmtPt(cxPt - rPt)} ${fmtPt(cyPt - k)} ${fmtPt(cxPt - k)} ${fmtPt(cyPt - rPt)} ${fmtPt(cxPt)} ${fmtPt(cyPt - rPt)} c`,
    );
    this.line(
      `${fmtPt(cxPt + k)} ${fmtPt(cyPt - rPt)} ${fmtPt(cxPt + rPt)} ${fmtPt(cyPt - k)} ${fmtPt(cxPt + rPt)} ${fmtPt(cyPt)} c`,
    );
    this.line(fillAndStroke ? 'B' : 'S');
  }

  text(
    xPt: number,
    yPt: number,
    rawContent: string,
    fontSizePt: number,
    bold = false,
    align: 'left' | 'center' | 'right' = 'left',
    rotationDeg: 0 | -90 = 0,
  ): void {
    const content = sanitizeWinAnsi(rawContent);
    if (content.length === 0) return;
    const approxWidthPt = content.length * fontSizePt * 0.52;
    const fontKey = bold ? '/F2' : '/F1';
    this.line('BT');
    this.line(`${fontKey} ${fmtPt(fontSizePt)} Tf`);
    if (rotationDeg === -90) {
      const tx = xPt - fontSizePt * 0.32;
      let ty = yPt;
      if (align === 'center') {
        ty = yPt + approxWidthPt / 2;
      } else if (align === 'right') {
        ty = yPt + approxWidthPt;
      }
      this.line(`0 -1 1 0 ${fmtPt(tx)} ${fmtPt(ty)} Tm`);
    } else {
      let drawX = xPt;
      if (align === 'center') {
        drawX = xPt - approxWidthPt / 2;
      } else if (align === 'right') {
        drawX = xPt - approxWidthPt;
      }
      this.line(`${fmtPt(drawX)} ${fmtPt(yPt)} Td`);
    }
    this.buf.pushWinAnsiLiteral(content);
    this.buf.pushAscii(' Tj\n');
    this.line('ET');
  }

  toBytes(): Uint8Array {
    return this.buf.toUint8Array();
  }
}

export function sheetToPdfPoint(sheetPt: Vec2, pageHeightMm: number): Vec2 {
  return {
    x: sheetPt.x * MM_TO_PT,
    y: (pageHeightMm - sheetPt.y) * MM_TO_PT,
  };
}

function mapAssetPointToPiece(pt: Vec2, art: FlatCustomArtwork2D): Vec2 {
  const r = art.rectMm;
  const rectW = r.maxX - r.minX;
  const rectH = r.maxY - r.minY;
  const u = art.widthMm > 0 ? pt.x / art.widthMm : 0;
  const v = art.heightMm > 0 ? pt.y / art.heightMm : 0;
  const x = art.flipX ? r.maxX - u * rectW : r.minX + u * rectW;
  const y = art.flipY ? r.minY + v * rectH : r.maxY - v * rectH;
  return { x, y };
}

export function drawVectorHatchedPolygon(
  s: PdfStreamBuilder,
  sheetPoly: Polygon2D,
  pageH: number,
  colorMode: PrintColorMode,
  drawDashedBorder: boolean,
): void {
  const polyPt = sheetPoly.map((pt) => sheetToPdfPoint(pt, pageH));
  // Bare #FFFFFF fill under 45° diagonal hatch
  s.setFillRgb(1, 1, 1);
  s.fillPolygon(polyPt, false);

  // Vector-clipped 45° diagonal hatch (0.18 mm, 2.5 mm pitch, #666666)
  const hatchSegs = computeDiagonalHatchSegments(sheetPoly, GLUE_HATCH_PITCH_MM);
  if (hatchSegs.length > 0) {
    s.setStrokeRgb(
      GLUE_HATCH_RGB[0],
      GLUE_HATCH_RGB[1],
      GLUE_HATCH_RGB[2],
      GLUE_HATCH_WIDTH_MM * MM_TO_PT,
      [],
    );
    for (const seg of hatchSegs) {
      s.polyline(
        [sheetToPdfPoint(seg.start, pageH), sheetToPdfPoint(seg.end, pageH)],
        false,
      );
    }
  }

  if (drawDashedBorder) {
    s.setStrokeStyle('glue-slot', colorMode);
    s.polyline(polyPt, true);
  }
}

function drawTabBadge(
  s: PdfStreamBuilder,
  centerSheet: Vec2,
  tabNumber: number,
  pageH: number,
  colorMode: PrintColorMode,
): void {
  const centerPdf = sheetToPdfPoint(centerSheet, pageH);
  const rPt = TAB_BADGE_RADIUS_MM * MM_TO_PT;
  const textStr = String(tabNumber);
  const fontPt = textStr.length >= 2 ? 9.5 : 10.2;
  const borderRgb = colorMode === 'coloring-page' ? ([0, 0, 0] as const) : parseHexRgb('#1A1E22');

  s.setFillRgb(1, 1, 1);
  s.setStrokeRgb(borderRgb[0], borderRgb[1], borderRgb[2], 0.28 * MM_TO_PT, []);
  s.circle(centerPdf.x, centerPdf.y, rPt, true);
  s.setFillRgb(borderRgb[0], borderRgb[1], borderRgb[2]);
  s.text(centerPdf.x, centerPdf.y - fontPt * 0.34, textStr, fontPt, true, 'center');
}

export function drawCalibrationRuler(
  s: PdfStreamBuilder,
  leftMm: number,
  baselineYMm: number,
  pageH: number,
  label: string,
): void {
  const rulerX0Pt = leftMm * MM_TO_PT;
  const rulerSpanPt = CALIBRATION_RULER_MM * MM_TO_PT;
  const rulerX1Pt = rulerX0Pt + rulerSpanPt;
  const baseYPt = (pageH - baselineYMm) * MM_TO_PT;

  s.line(`% 50mm calibration ruler (${fmtPt(rulerSpanPt)} pt)`);
  s.setStrokeRgb(0.1, 0.12, 0.14, 0.75);
  s.polyline([
    { x: rulerX0Pt, y: baseYPt },
    { x: rulerX1Pt, y: baseYPt },
  ]);

  s.setFillRgb(0.1, 0.12, 0.14);
  for (let mm = 0; mm <= CALIBRATION_RULER_MM; mm++) {
    const tickXPt = rulerX0Pt + mm * MM_TO_PT;
    const tickHeightMm = mm % 10 === 0 ? 2.8 : mm % 5 === 0 ? 1.9 : 1.0;
    s.setStrokeRgb(0.1, 0.12, 0.14, mm % 10 === 0 ? 0.72 : 0.42);
    s.polyline([
      { x: tickXPt, y: baseYPt },
      { x: tickXPt, y: baseYPt + tickHeightMm * MM_TO_PT },
    ]);
    if (mm % 10 === 0) {
      const tickLabel = mm === CALIBRATION_RULER_MM ? `${mm} mm` : String(mm);
      s.text(tickXPt, baseYPt + 3.2 * MM_TO_PT, tickLabel, 4.9, mm === 0 || mm === 50, 'center');
    }
  }

  const notePt = sheetToPdfPoint({ x: leftMm, y: baselineYMm + 3.1 }, pageH);
  s.setFillRgb(0.28, 0.28, 0.28);
  s.text(notePt.x, notePt.y, label, 5.2, false, 'left');
}

function drawLegendTriangle(
  s: PdfStreamBuilder,
  cxMm: number,
  cyMm: number,
  direction: 'up' | 'down',
  rgb: readonly [number, number, number],
  pageH: number,
): void {
  const halfW = 1.15;
  const halfH = 1.0;
  const ptsSheet: readonly Vec2[] =
    direction === 'up'
      ? [
          { x: cxMm, y: cyMm - halfH },
          { x: cxMm + halfW, y: cyMm + halfH },
          { x: cxMm - halfW, y: cyMm + halfH },
        ]
      : [
          { x: cxMm - halfW, y: cyMm - halfH },
          { x: cxMm + halfW, y: cyMm - halfH },
          { x: cxMm, y: cyMm + halfH },
        ];
  s.setFillRgb(rgb[0], rgb[1], rgb[2]);
  s.fillPolygon(
    ptsSheet.map((pt) => sheetToPdfPoint(pt, pageH)),
    false,
  );
}

export function drawReferencePreviewCard(
  s: PdfStreamBuilder,
  registered: RegisteredPdfImage,
  boxXMm: number,
  boxYMm: number,
  boxWMm: number,
  boxHMm: number,
  pageH: number,
  colorMode: PrintColorMode,
  caption?: string,
): void {
  const isBw = colorMode === 'coloring-page';
  const blCard = sheetToPdfPoint({ x: boxXMm, y: boxYMm + boxHMm }, pageH);
  s.setFillRgb(isBw ? 1 : 0.99, isBw ? 1 : 0.98, isBw ? 1 : 0.95);
  s.setStrokeRgb(
    isBw ? 0.13 : 0.72,
    isBw ? 0.13 : 0.67,
    isBw ? 0.13 : 0.59,
    (isBw ? 0.28 : 0.22) * MM_TO_PT,
    [],
  );
  s.rect(blCard.x, blCard.y, boxWMm * MM_TO_PT, boxHMm * MM_TO_PT, true);

  const hasCaption = Boolean(caption && caption.trim().length > 0 && boxHMm >= 15);
  if (hasCaption && caption) {
    const clean = sanitizeWinAnsi(caption, 24);
    const lblPt = sheetToPdfPoint({ x: boxXMm + boxWMm * 0.5, y: boxYMm + 2.45 }, pageH);
    s.setFillRgb(isBw ? 0.12 : 0.26, isBw ? 0.12 : 0.28, isBw ? 0.12 : 0.3);
    s.text(lblPt.x, lblPt.y, clean, fitTextFontSizePt(clean, 4.6, boxWMm - 1.6, 3.8), true, 'center');
  }

  const pad = 0.7;
  const innerX = boxXMm + pad;
  const innerY = boxYMm + (hasCaption ? 3.3 : pad);
  const innerW = Math.max(2, boxWMm - pad * 2);
  const innerH = Math.max(2, boxHMm - (hasCaption ? 3.3 + pad : pad * 2));

  const aspect = registered.image.width / Math.max(1, registered.image.height);
  let drawW = innerW;
  let drawH = innerW / aspect;
  if (drawH > innerH) {
    drawH = innerH;
    drawW = innerH * aspect;
  }
  const imgX = innerX + (innerW - drawW) * 0.5;
  const imgY = innerY + (innerH - drawH) * 0.5;

  const blPt = sheetToPdfPoint({ x: imgX, y: imgY + drawH }, pageH);
  const brPt = sheetToPdfPoint({ x: imgX + drawW, y: imgY + drawH }, pageH);
  const tlPt = sheetToPdfPoint({ x: imgX, y: imgY }, pageH);
  s.line('% Embedded 3D finished-world reference preview');
  s.drawImageXObject(registered.name, blPt, brPt, tlPt);
}

/**
 * Renders a crisp vector static QR code (`https://pbjloops.org/f`) + human-readable `pbjloops.org/f`
 * footer attribution block using merged horizontal PDF rectangles. Zero raster assets.
 */
export function drawPdfAttributionFooter(
  s: PdfStreamBuilder,
  rightXMm: number,
  topYMm: number,
  qrSizeMm: number,
  pageH: number,
  colorMode: PrintColorMode,
  layout: 'stacked' | 'inline' = 'stacked',
  boxWidthMm = 14.5,
): void {
  const { matrix, runs } = getPrintAttributionQr();
  const quiet = 1;
  const totalModules = matrix.size + quiet * 2;
  const modMm = qrSizeMm / totalModules;
  const qrXMm =
    layout === 'stacked' ? rightXMm - boxWidthMm * 0.5 - qrSizeMm * 0.5 : rightXMm - qrSizeMm;
  const qrYMm = topYMm;

  const boxBl = sheetToPdfPoint({ x: qrXMm, y: qrYMm + qrSizeMm }, pageH);
  const boxSizePt = qrSizeMm * MM_TO_PT;
  s.line('% Print attribution QR (pbjloops.org/f)');
  s.setFillRgb(1, 1, 1);
  s.setStrokeRgb(0.8, 0.8, 0.8, 0.14 * MM_TO_PT, []);
  s.line(`${fmtPt(boxBl.x)} ${fmtPt(boxBl.y)} ${fmtPt(boxSizePt)} ${fmtPt(boxSizePt)} re B`);

  if (colorMode === 'coloring-page') {
    s.setFillRgb(0.1, 0.1, 0.1);
  } else {
    s.setFillRgb(0.145, 0.161, 0.18);
  }
  const modPt = modMm * MM_TO_PT;
  for (const run of runs) {
    const rxMm = qrXMm + (run.col + quiet) * modMm;
    const ryBotMm = qrYMm + (run.row + quiet + 1) * modMm;
    const pt = sheetToPdfPoint({ x: rxMm, y: ryBotMm }, pageH);
    s.line(`${fmtPt(pt.x)} ${fmtPt(pt.y)} ${fmtPt(run.len * modPt)} ${fmtPt(modPt)} re f`);
  }

  if (colorMode === 'coloring-page') {
    s.setFillRgb(0.2, 0.2, 0.2);
  } else {
    s.setFillRgb(0.32, 0.32, 0.32);
  }
  if (layout === 'stacked') {
    const cx = rightXMm - boxWidthMm * 0.5;
    const ty = qrYMm + qrSizeMm + 2.3;
    const txtPt = sheetToPdfPoint({ x: cx, y: ty }, pageH);
    s.text(txtPt.x, txtPt.y, PRINT_ATTRIBUTION_LABEL, 4.3, false, 'center');
  } else {
    const tx = qrXMm - 1.4;
    const ty = qrYMm + qrSizeMm * 0.5 + 0.7;
    const txtPt = sheetToPdfPoint({ x: tx, y: ty }, pageH);
    s.text(txtPt.x, txtPt.y, PRINT_ATTRIBUTION_LABEL, 4.6, false, 'right');
  }
}

export function renderSheetContentStream(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  sheet: PageSheetLayout,
  totalPages: number,
  locale: LocaleId,
  colorMode: PrintColorMode,
  foldGuideStyle: FoldGuideStyle,
  includeCalibrationRuler: boolean,
  includeGlueOrderStrip: boolean,
  imageRegistry: PdfImageRegistry = new PdfImageRegistry(),
  studentStampLabel?: string,
  extGStateRegistry: PdfExtGStateRegistry = new PdfExtGStateRegistry(),
  previewImageDataUrl?: string,
  includeAttributionFooter = true,
): {
  readonly streamBytes: Uint8Array;
  readonly xObjectNames: readonly string[];
  readonly extGStateNames: readonly string[];
} {
  const s = new PdfStreamBuilder();
  const usedXObjectNames = new Set<string>();
  const usedExtGStateNames = new Set<string>();
  const pageW = sheet.pageWidthMm;
  const pageH = sheet.pageHeightMm;
  const copy = getExportCopy(locale);
  const title = resolveSceneTitle(scene, locale);
  const sanitizedStudent = studentStampLabel ? sanitizeWinAnsi(studentStampLabel, 36) : '';
  const isColor = colorMode === 'color';
  const isColoring = colorMode === 'coloring-page';
  const effectiveFoldStyle = resolveEffectiveFoldStyle(colorMode, foldGuideStyle);
  const drawOnPieceFolds = effectiveFoldStyle === 'on-piece';
  const isCleanFoldStyle = effectiveFoldStyle === 'clean';

  const mapSheetPt = (pt: Vec2, placement: PageSheetLayout['placements'][number]): Vec2 =>
    transformPiecePointToSheet(pt, placement);
  const mapPt = (pt: Vec2, placement: PageSheetLayout['placements'][number]): Vec2 =>
    sheetToPdfPoint(mapSheetPt(pt, placement), pageH);

  s.line('1 J 1 j');

  for (const placement of sheet.placements) {
    const piece: FlatPiece2D = placement.piece;
    const fills = piece.fillPolygons;

    // 1. Panel fills (w/ 1.5 mm bleed in Color mode, 100% #FFFFFF in B&W Coloring-Page mode) & Interior Art
    for (const fp of fills) {
      if (fp.layer === 'panel') {
        const ptsPt = (isColor && fp.bleedPoints ? fp.bleedPoints : fp.points).map((pt) =>
          mapPt(pt, placement),
        );
        if (isColor) {
          const [r, g, b] = parseHexRgb(fp.fill);
          s.setFillRgb(r, g, b);
        } else {
          s.setFillRgb(1, 1, 1);
        }
        s.fillPolygon(ptsPt, false);
      } else {
        if (
          !isColor &&
          !fp.isPolyline &&
          fp.strokeTier === 'none' &&
          fp.opacity !== undefined &&
          fp.opacity < 0.999
        ) {
          // Omit translucent unstroked Color-mode shadow/glow/wash overlays in B&W Coloring-Page mode
          continue;
        }
        const ptsPt = fp.points.map((pt) => mapPt(pt, placement));
        const artStroke = resolveArtStroke(
          colorMode,
          fp.strokeTier,
          fp.stroke,
          fp.strokeWidthMm,
          Boolean(fp.isPolyline),
          fp.colorStroke,
          fp.colorStrokeWidthMm,
          fp.fill,
        );
        const gsEntry =
          isColor && fp.opacity !== undefined && fp.opacity < 0.999
            ? extGStateRegistry.register(fp.opacity)
            : null;
        if (gsEntry) {
          usedExtGStateNames.add(gsEntry.name);
        }

        if (fp.isPolyline) {
          if (artStroke) {
            if (gsEntry) {
              s.line('q');
              s.line(`/${gsEntry.name} gs`);
            }
            s.setStrokeRgb(
              artStroke.rgb[0],
              artStroke.rgb[1],
              artStroke.rgb[2],
              artStroke.widthMm * MM_TO_PT,
              [],
            );
            s.polyline(ptsPt, false);
            if (gsEntry) {
              s.line('Q');
            }
          }
          continue;
        }

        if (isColor) {
          if (gsEntry) {
            s.line('q');
            s.line(`/${gsEntry.name} gs`);
          }
          const [r, g, b] = parseHexRgb(fp.fill);
          s.setFillRgb(r, g, b);
          if (artStroke) {
            s.setStrokeRgb(
              artStroke.rgb[0],
              artStroke.rgb[1],
              artStroke.rgb[2],
              artStroke.widthMm * MM_TO_PT,
              [],
            );
            s.fillPolygon(ptsPt, true);
          } else {
            s.fillPolygon(ptsPt, false);
          }
          if (gsEntry) {
            s.line('Q');
          }
        } else {
          // B&W Coloring-Page: 100% #FFFFFF pure white fill + crisp 0.30/0.38 mm dark outline
          s.setFillRgb(1, 1, 1);
          if (artStroke) {
            s.setStrokeRgb(
              artStroke.rgb[0],
              artStroke.rgb[1],
              artStroke.rgb[2],
              artStroke.widthMm * MM_TO_PT,
              [],
            );
            s.fillPolygon(ptsPt, true);
          } else {
            s.fillPolygon(ptsPt, false);
          }
        }
      }
    }

    // 1b. Wave 2 Custom Artworks (clipped raster Image XObjects + crisp vector strokes)
    if (piece.customArtworks && piece.customArtworks.length > 0) {
      for (const art of piece.customArtworks) {
        s.line('q');
        if (art.clipPolygonMm.length >= 3) {
          s.clipPolygon(art.clipPolygonMm.map((pt) => mapPt(pt, placement)));
        }

        const rasterUrl = isColor
          ? art.colorImageDataUrl ?? art.bwOutlineDataUrl
          : art.bwOutlineDataUrl;
        if (rasterUrl) {
          const registered = imageRegistry.register(rasterUrl);
          if (registered) {
            usedXObjectNames.add(registered.name);
            const blPt = mapPt(mapAssetPointToPiece({ x: 0, y: 0 }, art), placement);
            const brPt = mapPt(mapAssetPointToPiece({ x: art.widthMm, y: 0 }, art), placement);
            const tlPt = mapPt(mapAssetPointToPiece({ x: 0, y: art.heightMm }, art), placement);
            s.drawImageXObject(registered.name, blPt, brPt, tlPt);
          }
        }

        if (art.vectorStrokes && art.vectorStrokes.length > 0) {
          const rectW = Math.max(1, art.rectMm.maxX - art.rectMm.minX);
          const strokeScale = art.widthMm > 0 ? rectW / art.widthMm : 1;
          for (const st of art.vectorStrokes) {
            if (st.points.length < 2) continue;
            const ptsPt = st.points.map((pt) => mapPt(mapAssetPointToPiece(pt, art), placement));
            const [sr, sg, sb] = parseHexRgb(st.color);
            const isWhiteEraser = sr > 0.94 && sg > 0.94 && sb > 0.94;
            const strokeRgb = isColor
              ? ([sr, sg, sb] as const)
              : isWhiteEraser
                ? ([1, 1, 1] as const)
                : parseHexRgb('#222222');
            const widthPt = Math.max(0.25, st.widthMm * strokeScale) * MM_TO_PT;
            s.setStrokeRgb(strokeRgb[0], strokeRgb[1], strokeRgb[2], widthPt, []);
            if (st.closed && st.fill && ptsPt.length >= 3) {
              const fillRgb = isColor ? parseHexRgb(st.fill) : ([1, 1, 1] as const);
              s.setFillRgb(fillRgb[0], fillRgb[1], fillRgb[2]);
              s.fillPolygon(ptsPt, true);
            } else {
              s.polyline(ptsPt, Boolean(st.closed));
            }
          }
        }

        s.line('Q');
      }
    }

    // 2. Bare white glue tabs with vector-clipped 45° diagonal hatch (overwrites bleed cleanly!)
    // R15: Clean Cut-Out mode omits tab-hinge lines so kids never accidentally snip tabs off.
    for (const tab of piece.glueTabs) {
      const sheetPoly = tab.polygon.map((pt) => mapSheetPt(pt, placement));
      drawVectorHatchedPolygon(s, sheetPoly, pageH, colorMode, false);
    }

    // 3. Hosted glue target zones (#FFFFFF + 45° diagonal hatch + [2.0, 1.5] dashed border)
    for (const zone of piece.glueZones) {
      const sheetPoly = zone.polygon.map((pt) => mapSheetPt(pt, placement));
      drawVectorHatchedPolygon(s, sheetPoly, pageH, colorMode, true);
    }

    if (piece.glueZones.length === 0) {
      for (const path of piece.paths) {
        if (path.kind !== 'glue-slot') continue;
        s.setStrokeStyle('glue-slot', colorMode);
        s.polyline(
          path.points.map((pt) => mapPt(pt, placement)),
          Boolean(path.closed),
        );
      }
    }

    // 4. SceneCaption plaque on stage-base (front-apron or backdrop-header)
    if (piece.caption) {
      const localized = resolveLocalizedCaption(piece.caption, locale);
      if (localized) {
        const r = piece.caption.rectMm;
        const cornersSheet: readonly Vec2[] = [
          mapSheetPt({ x: r.minX, y: r.minY }, placement),
          mapSheetPt({ x: r.maxX, y: r.minY }, placement),
          mapSheetPt({ x: r.maxX, y: r.maxY }, placement),
          mapSheetPt({ x: r.minX, y: r.maxY }, placement),
        ];
        const capColors = resolveCaptionColors(piece.caption.color, colorMode);
        if (piece.caption.style === 'ribbon') {
          s.setFillRgb(capColors.bgRgb[0], capColors.bgRgb[1], capColors.bgRgb[2]);
          s.setStrokeRgb(
            capColors.borderRgb[0],
            capColors.borderRgb[1],
            capColors.borderRgb[2],
            0.35 * MM_TO_PT,
            [],
          );
          s.fillPolygon(
            cornersSheet.map((pt) => sheetToPdfPoint(pt, pageH)),
            true,
          );
        }

        const boxW = Math.max(20, r.maxX - r.minX - 6);
        const boxH = Math.max(8, r.maxY - r.minY);
        const cxLocal = (r.minX + r.maxX) * 0.5;
        const cyLocal = (r.minY + r.maxY) * 0.5;
        const rotDeg: 0 | -90 = placement.rotationDeg === 90 ? -90 : 0;
        const fontSizes = resolveCaptionFontSizes(
          piece.caption,
          localized.title,
          localized.author,
          boxW,
          boxH,
        );
        s.setFillRgb(capColors.textRgb[0], capColors.textRgb[1], capColors.textRgb[2]);

        if (localized.title && localized.author) {
          const titlePos = mapPt({ x: cxLocal, y: cyLocal - fontSizes.titleOffsetMm }, placement);
          const authorPos = mapPt({ x: cxLocal, y: cyLocal + fontSizes.authorOffsetMm }, placement);
          s.text(
            titlePos.x,
            titlePos.y - (rotDeg === 0 ? fontSizes.titlePt * 0.32 : 0),
            localized.title,
            fontSizes.titlePt,
            true,
            'center',
            rotDeg,
          );
          s.text(
            authorPos.x,
            authorPos.y - (rotDeg === 0 ? fontSizes.authorPt * 0.32 : 0),
            localized.author,
            fontSizes.authorPt,
            false,
            'center',
            rotDeg,
          );
        } else {
          const single = localized.title || localized.author || '';
          const pos = mapPt({ x: cxLocal, y: cyLocal }, placement);
          s.text(
            pos.x,
            pos.y - (rotDeg === 0 ? fontSizes.titlePt * 0.32 : 0),
            single,
            fontSizes.titlePt,
            true,
            'center',
            rotDeg,
          );
        }
      }
    }

    // 5. Mountain & Valley score lines (R4 dash-dot & short-even-dash)
    if (drawOnPieceFolds) {
      for (const path of piece.paths) {
        if (path.kind !== 'mountain' && path.kind !== 'valley') continue;
        const ptsPt = path.points.map((pt) => mapPt(pt, placement));
        if (isColor) {
          s.setStrokeRgb(
            HALO_WHITE_RGB[0],
            HALO_WHITE_RGB[1],
            HALO_WHITE_RGB[2],
            HALO_WIDTH_MM * MM_TO_PT,
            [],
          );
          s.polyline(ptsPt, Boolean(path.closed));
        }
        s.setStrokeStyle(path.kind, colorMode);
        s.polyline(ptsPt, Boolean(path.closed));
      }
    }

    // R15: Strip guide paths in clean Cut-Out mode (keep only in on-piece / margin-ticks Craft Pro modes)
    if (!isCleanFoldStyle) {
      for (const path of piece.paths) {
        if (path.kind !== 'guide') continue;
        s.setStrokeStyle('guide', colorMode);
        s.polyline(
          path.points.map((pt) => mapPt(pt, placement)),
          Boolean(path.closed),
        );
      }
    }

    // 6. Outer cut outlines (0.50 mm solid, single outer loop, zero interior slits)
    s.setStrokeStyle('cut', colorMode);
    if (piece.cutOutlines.length > 0) {
      for (const outline of piece.cutOutlines) {
        s.polyline(
          outline.map((pt) => mapPt(pt, placement)),
          true,
        );
      }
    } else {
      for (const path of piece.paths) {
        if (path.kind !== 'cut' && path.kind !== 'tab-cut') continue;
        s.polyline(
          path.points.map((pt) => mapPt(pt, placement)),
          Boolean(path.closed),
        );
      }
    }

    // 7. Vector circled WinAnsi ASCII tab badges (r = 2.6 mm, white fill, bold ASCII 1, 2, 3)
    for (const zone of piece.glueZones) {
      drawTabBadge(s, mapSheetPt(zone.labelPos, placement), zone.tabNumber, pageH, colorMode);
    }
    for (const tab of piece.glueTabs) {
      drawTabBadge(s, mapSheetPt(tab.labelPos, placement), tab.tabNumber, pageH, colorMode);
    }

    // 8. Subtle outside-margin piece caption (never stamps over artwork or stage-base)
    const codePos = computeOutsidePieceCodePos(placement, sheet);
    if (codePos) {
      const codePdf = sheetToPdfPoint(codePos, pageH);
      s.setFillRgb(0.32, 0.32, 0.32);
      s.text(codePdf.x, codePdf.y - 1.5, formatPieceCodeCaption(piece, locale), 4.8, false, 'center');
    }
  }

  // 9. Outside-margin alignment ticks when foldGuideStyle === 'margin-ticks'
  if (effectiveFoldStyle === 'margin-ticks') {
    const marginTicks = computeSheetMarginTicks(sheet);
    for (const tick of marginTicks) {
      const style = getLineStyle(tick.kind, colorMode);
      s.setStrokeRgb(
        style.rgb[0],
        style.rgb[1],
        style.rgb[2],
        MARGIN_TICK_WIDTH_MM * MM_TO_PT,
        [],
      );
      s.polyline(
        [sheetToPdfPoint(tick.start, pageH), sheetToPdfPoint(tick.end, pageH)],
        false,
      );
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // Sheet 1: 24 mm Compact Glue-Order & Material Strip  |  Sheet 2+: 14 mm Footer
  // ───────────────────────────────────────────────────────────────────────────
  const isSheetOne = sheet.pageIndex === 0;
  const reserveMm =
    sheet.bottomReserveMm > 0
      ? sheet.bottomReserveMm
      : isSheetOne && includeGlueOrderStrip
        ? SHEET1_STRIP_RESERVE_MM
        : SHEET2_FOOTER_RESERVE_MM;
  const stripTopMm = pageH - sheet.marginMm - reserveMm;
  const textLeftMm = Math.max(sheet.marginMm, SCISSORS_SAFE_CONSTANTS.TEXT_INSET_MM);
  const textRightMm = pageW - textLeftMm;
  const usableW = textRightMm - textLeftMm;

  // Hairline divider
  s.setStrokeRgb(0.7, 0.7, 0.7, 0.45);
  s.polyline([
    sheetToPdfPoint({ x: textLeftMm, y: stripTopMm + 0.5 }, pageH),
    sheetToPdfPoint({ x: textRightMm, y: stripTopMm + 0.5 }, pageH),
  ]);

  const paperText = copy.paperLabel(sheet.pageSize, scene.paperStock.gsm);
  const modeTag = isColoring ? copy.coloringModeTag : copy.colorModeTag;
  const registeredPreview =
    isSheetOne && previewImageDataUrl ? imageRegistry.register(previewImageDataUrl) : null;
  if (registeredPreview) {
    usedXObjectNames.add(registeredPreview.name);
  }

  if (isSheetOne && includeGlueOrderStrip) {
    // ── Block 1 (~30-32%): Meta, Tool Notes & 50 mm Calibration Ruler ──
    const hasPreview = registeredPreview !== null;
    const previewW = hasPreview ? 28.0 : 0;
    const previewGap = hasPreview ? 3.0 : 0;
    const attrBoxW = includeAttributionFooter ? 14.5 : 0;
    const attrGap = includeAttributionFooter ? 2.0 : 0;
    const col1W = hasPreview ? Math.max(54, usableW * 0.29) : Math.max(54, usableW * 0.32);
    const col2Gap = hasPreview ? 2.5 : 3.0;
    const col2X = textLeftMm + col1W + col2Gap;
    const col2W = hasPreview ? Math.max(36.5, usableW * 0.2) : usableW * 0.25;
    const col3X = col2X + col2W + col2Gap;
    const attrRightX = hasPreview ? textRightMm - previewW - previewGap : textRightMm;
    const col3RightLimit = attrRightX - attrBoxW - attrGap;
    const col3W = Math.max(32, col3RightLimit - col3X);

    // Title + Paper spec
    const headerTitle = sanitizedStudent ? `${sanitizedStudent} · ${title}` : title;
    const titlePt = sheetToPdfPoint({ x: textLeftMm, y: stripTopMm + 3.8 }, pageH);
    const titleFontPt = fitTextFontSizePt(headerTitle, 7.5, col1W, 5.0);
    s.setFillRgb(0.1, 0.12, 0.14);
    s.text(titlePt.x, titlePt.y, headerTitle, titleFontPt, true, 'left');

    const metaPt = sheetToPdfPoint({ x: textLeftMm, y: stripTopMm + 6.9 }, pageH);
    s.setFillRgb(0.32, 0.32, 0.32);
    s.text(
      metaPt.x,
      metaPt.y,
      `${paperText} · ${modeTag} · ${copy.pageLabel(1, totalPages)}`,
      5.1,
      false,
      'left',
    );

    // Tool cues (including 250 gsm ruler scoring cue & B&W markers cue)
    const toolParts = [copy.toolsBase];
    if (scene.paperStock.gsm >= 250) {
      toolParts.push(copy.toolRulerScore);
    }
    if (isColoring) {
      toolParts.push(copy.toolMarkers);
    }
    const toolLine = toolParts.join(' · ');
    const toolPt = sheetToPdfPoint({ x: textLeftMm, y: stripTopMm + 9.9 }, pageH);
    s.setFillRgb(0.22, 0.22, 0.22);
    s.text(toolPt.x, toolPt.y, toolLine, fitTextFontSizePt(toolLine, 5.0, col1W + 6, 4.2), false, 'left');

    if (includeCalibrationRuler) {
      const rulerLabel = sanitizedStudent ? `${copy.rulerNote} · ${sanitizedStudent}` : copy.rulerNote;
      drawCalibrationRuler(s, textLeftMm, stripTopMm + 18.2, pageH, rulerLabel);
    }

    // ── Block 2 (~25%): Vector Line Key ──
    if (isCleanFoldStyle) {
      // Clean Cut-Out mode: Cut + Glue Tab key + concise Fold-Guide Sheet cue (zero mountain/valley strokes)
      const cutY = stripTopMm + 4.8;
      s.setStrokeStyle('cut', colorMode);
      s.polyline([
        sheetToPdfPoint({ x: col2X, y: cutY }, pageH),
        sheetToPdfPoint({ x: col2X + 10.0, y: cutY }, pageH),
      ]);
      const cutLblPt = sheetToPdfPoint({ x: col2X + 11.5, y: cutY }, pageH);
      s.setFillRgb(0.14, 0.14, 0.14);
      s.text(cutLblPt.x, cutLblPt.y - 1.7, copy.legendCut, 5.4, false, 'left');

      const gzY = stripTopMm + 11.0;
      const gzBox: Polygon2D = [
        { x: col2X, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY + 1.5 },
        { x: col2X, y: gzY + 1.5 },
      ];
      drawVectorHatchedPolygon(s, gzBox, pageH, colorMode, true);
      const gzLblPt = sheetToPdfPoint({ x: col2X + 11.5, y: gzY }, pageH);
      s.setFillRgb(0.14, 0.14, 0.14);
      s.text(gzLblPt.x, gzLblPt.y - 1.7, copy.legendGlue, 5.4, false, 'left');

      const notePt = sheetToPdfPoint({ x: col2X, y: stripTopMm + 18.2 }, pageH);
      s.setFillRgb(0.24, 0.24, 0.24);
      s.text(
        notePt.x,
        notePt.y,
        copy.cleanFoldGuideNote,
        fitTextFontSizePt(copy.cleanFoldGuideNote, 5.2, col2W + 1.5, 4.0),
        true,
        'left',
      );
    } else {
      const keyRows = [
        { y: stripTopMm + 4.4, kind: 'cut' as const, label: copy.legendCut },
        { y: stripTopMm + 9.4, kind: 'mountain' as const, label: copy.legendMountain },
        { y: stripTopMm + 14.4, kind: 'valley' as const, label: copy.legendValley },
      ];

      for (const row of keyRows) {
        const st = getLineStyle(row.kind, colorMode);
        s.setStrokeStyle(row.kind, colorMode);
        s.polyline([
          sheetToPdfPoint({ x: col2X, y: row.y }, pageH),
          sheetToPdfPoint({ x: col2X + 10.0, y: row.y }, pageH),
        ]);
        let labelX = col2X + 11.5;
        if (row.kind === 'mountain') {
          drawLegendTriangle(s, col2X + 12.2, row.y, 'up', st.rgb, pageH);
          labelX = col2X + 14.6;
        } else if (row.kind === 'valley') {
          drawLegendTriangle(s, col2X + 12.2, row.y, 'down', st.rgb, pageH);
          labelX = col2X + 14.6;
        }
        const lblPt = sheetToPdfPoint({ x: labelX, y: row.y }, pageH);
        s.setFillRgb(0.14, 0.14, 0.14);
        s.text(lblPt.x, lblPt.y - 1.7, row.label, 5.4, false, 'left');
      }

      // 45°-hatched Glue Tab legend swatch
      const gzY = stripTopMm + 19.4;
      const gzBox: Polygon2D = [
        { x: col2X, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY + 1.5 },
        { x: col2X, y: gzY + 1.5 },
      ];
      drawVectorHatchedPolygon(s, gzBox, pageH, colorMode, true);
      const gzLblPt = sheetToPdfPoint({ x: col2X + 11.5, y: gzY }, pageH);
      s.setFillRgb(0.14, 0.14, 0.14);
      s.text(gzLblPt.x, gzLblPt.y - 1.7, copy.legendGlue, 5.4, false, 'left');
    }

    // ── Block 3 (~40%): Deterministic Back-to-Front Numbered Glue Order ──
    const goHeadPt = sheetToPdfPoint({ x: col3X, y: stripTopMm + 3.8 }, pageH);
    s.setFillRgb(0.1, 0.12, 0.14);
    s.text(goHeadPt.x, goHeadPt.y, copy.glueOrderTitle, 5.6, true, 'left');

    const wrapped = wrapGlueOrderLines(flatNet.glueOrderStrip, locale, col3W, 4);
    s.setFillRgb(0.22, 0.22, 0.22);
    for (let i = 0; i < wrapped.lines.length; i++) {
      const linePt = sheetToPdfPoint({ x: col3X, y: stripTopMm + 7.6 + i * 3.5 }, pageH);
      s.text(linePt.x, linePt.y, wrapped.lines[i]!, wrapped.fontSizePt, false, 'left');
    }

    // ── Block 3b (Optional): Subtle static QR + pbjloops.org/f Attribution Badge ──
    if (includeAttributionFooter) {
      drawPdfAttributionFooter(
        s,
        attrRightX,
        stripTopMm + 2.2,
        8.6,
        pageH,
        colorMode,
        'stacked',
        attrBoxW,
      );
    }

    // ── Block 4 (Optional): Crisp 3D Finished-World Reference Preview Card (far right of strip) ──
    if (registeredPreview) {
      const cardX = textRightMm - previewW;
      const cardY = stripTopMm + 1.4;
      const cardH = Math.min(21.4, Math.max(15, reserveMm - 2.0));
      drawReferencePreviewCard(
        s,
        registeredPreview,
        cardX,
        cardY,
        previewW,
        cardH,
        pageH,
        colorMode,
        copy.preview3dLabel,
      );
    }
  } else {
    // Sheet 2+ (or Sheet 1 without glue-order strip) Compact 14 mm Footer
    const compactPreviewW = registeredPreview ? 17.5 : 0;
    const compactRightLimit = registeredPreview ? textRightMm - compactPreviewW - 2.5 : textRightMm;
    const compactAttrReserveW = includeAttributionFooter ? 14.5 : 0;
    const compactTextRight = compactRightLimit - (includeAttributionFooter ? compactAttrReserveW + 2.0 : 0);
    const row1Y = stripTopMm + 3.8;
    const footerTitle = sanitizedStudent
      ? `${sanitizedStudent} · ${title} · ${paperText} · ${modeTag}`
      : `${title} · ${paperText} · ${modeTag}`;
    const titlePt = sheetToPdfPoint({ x: textLeftMm, y: row1Y }, pageH);
    s.setFillRgb(0.1, 0.12, 0.14);
    s.text(
      titlePt.x,
      titlePt.y,
      footerTitle,
      fitTextFontSizePt(footerTitle, 6.4, Math.max(40, compactTextRight - textLeftMm - 24), 4.8),
      true,
      'left',
    );

    const pagePt = sheetToPdfPoint({ x: compactTextRight, y: row1Y }, pageH);
    s.setFillRgb(0.32, 0.32, 0.32);
    s.text(pagePt.x, pagePt.y, copy.pageLabel(sheet.pageIndex + 1, totalPages), 6.0, false, 'right');

    if (includeCalibrationRuler) {
      const rulerLabel = sanitizedStudent ? `${copy.rulerNote} · ${sanitizedStudent}` : copy.rulerNote;
      drawCalibrationRuler(s, textLeftMm, stripTopMm + 10.2, pageH, rulerLabel);
    }

    // Compact legend on right
    const legY = stripTopMm + 10.2;
    if (isCleanFoldStyle) {
      s.setStrokeStyle('cut', colorMode);
      s.polyline([
        sheetToPdfPoint({ x: textLeftMm + 64, y: legY }, pageH),
        sheetToPdfPoint({ x: textLeftMm + 70.5, y: legY }, pageH),
      ]);
      const cutLp = sheetToPdfPoint({ x: textLeftMm + 71.8, y: legY }, pageH);
      s.setFillRgb(0.18, 0.18, 0.18);
      s.text(cutLp.x, cutLp.y - 1.6, copy.legendCut, 5.2, false, 'left');

      const gzBox: Polygon2D = [
        { x: textLeftMm + 88, y: legY - 1.2 },
        { x: textLeftMm + 94.5, y: legY - 1.2 },
        { x: textLeftMm + 94.5, y: legY + 1.2 },
        { x: textLeftMm + 88, y: legY + 1.2 },
      ];
      drawVectorHatchedPolygon(s, gzBox, pageH, colorMode, true);
      const glueLp = sheetToPdfPoint({ x: textLeftMm + 95.8, y: legY }, pageH);
      s.setFillRgb(0.18, 0.18, 0.18);
      s.text(glueLp.x, glueLp.y - 1.6, copy.legendGlue, 5.2, false, 'left');

      const noteLp = sheetToPdfPoint({ x: textLeftMm + 120, y: legY }, pageH);
      s.setFillRgb(0.24, 0.24, 0.24);
      s.text(
        noteLp.x,
        noteLp.y - 1.6,
        copy.cleanFoldGuideNote,
        fitTextFontSizePt(
          copy.cleanFoldGuideNote,
          5.0,
          Math.max(26, compactTextRight - (textLeftMm + 120)),
          3.8,
        ),
        true,
        'left',
      );
    } else {
      const items = [
        { x: textLeftMm + 64, kind: 'cut' as const, label: copy.legendCut },
        { x: textLeftMm + 88, kind: 'mountain' as const, label: copy.legendMountain },
        { x: textLeftMm + 122, kind: 'valley' as const, label: copy.legendValley },
      ];
      for (const item of items) {
        const st = getLineStyle(item.kind, colorMode);
        s.setStrokeStyle(item.kind, colorMode);
        s.polyline([
          sheetToPdfPoint({ x: item.x, y: legY }, pageH),
          sheetToPdfPoint({ x: item.x + 6.5, y: legY }, pageH),
        ]);
        let lx = item.x + 7.8;
        if (item.kind === 'mountain') {
          drawLegendTriangle(s, item.x + 8.4, legY, 'up', st.rgb, pageH);
          lx = item.x + 10.4;
        } else if (item.kind === 'valley') {
          drawLegendTriangle(s, item.x + 8.4, legY, 'down', st.rgb, pageH);
          lx = item.x + 10.4;
        }
        const lp = sheetToPdfPoint({ x: lx, y: legY }, pageH);
        s.setFillRgb(0.18, 0.18, 0.18);
        s.text(lp.x, lp.y - 1.6, item.label, 5.2, false, 'left');
      }
    }

    if (includeAttributionFooter) {
      drawPdfAttributionFooter(
        s,
        compactRightLimit,
        stripTopMm + 1.6,
        7.8,
        pageH,
        colorMode,
        'stacked',
        compactAttrReserveW,
      );
    }

    if (registeredPreview) {
      const cardX = textRightMm - compactPreviewW;
      const cardY = stripTopMm + 1.4;
      const cardH = Math.min(11.8, Math.max(9.0, reserveMm - 2.0));
      drawReferencePreviewCard(
        s,
        registeredPreview,
        cardX,
        cardY,
        compactPreviewW,
        cardH,
        pageH,
        colorMode,
      );
    }
  }

  // Subtle top-right margin student badge for classroom batch handout sorting
  if (sanitizedStudent) {
    const badgeY = Math.max(4.5, sheet.marginMm - 3.5);
    const badgePt = sheetToPdfPoint({ x: textRightMm, y: badgeY }, pageH);
    s.setFillRgb(0.24, 0.28, 0.32);
    s.text(badgePt.x, badgePt.y, sanitizedStudent, 6.5, true, 'right');
  }

  return {
    streamBytes: s.toBytes(),
    xObjectNames: [...usedXObjectNames],
    extGStateNames: [...usedExtGStateNames],
  };
}

/**
 * Assembles an arbitrary sequence of rendered PDF pages, shared Image XObjects, and
 * translucent ExtGState alpha dictionaries into a standards-compliant binary PDF 1.4
 * (`%PDF-1.4` .. `%%EOF`).
 */
export function assemblePdfDocument(
  pages: readonly PdfPageSpec[],
  imageRegistry: PdfImageRegistry = new PdfImageRegistry(),
  extGStateRegistry: PdfExtGStateRegistry = new PdfExtGStateRegistry(),
): Uint8Array {
  const totalPages = pages.length;
  const images = imageRegistry.getAll();
  const extGStates = extGStateRegistry.getAll();
  const pdf = new ByteBuffer(24576 + totalPages * 4096);
  pdf.pushAscii('%PDF-1.4\n');
  pdf.pushRawBytes([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]);

  const offsets: number[] = [0];
  const recordObj = (objNum: number, writeBody: () => void): void => {
    offsets[objNum] = pdf.length;
    pdf.pushAscii(`${objNum} 0 obj\n`);
    writeBody();
    pdf.pushAscii('\nendobj\n');
  };

  // Objects: 1=Catalog, 2=Pages, 3=/F1 Helvetica, 4=/F2 Helvetica-Bold,
  // 5..(4+images.length)=Image XObjects, then ExtGState objects, then pairs (stream, page)
  const firstImageObj = 5;
  const imageObjByName = new Map<string, number>();
  for (let i = 0; i < images.length; i++) {
    imageObjByName.set(images[i]!.name, firstImageObj + i);
  }
  const firstExtGStateObj = firstImageObj + images.length;
  const extGStateObjByName = new Map<string, number>();
  for (let i = 0; i < extGStates.length; i++) {
    extGStateObjByName.set(extGStates[i]!.name, firstExtGStateObj + i);
  }
  const firstPagePairObj = firstExtGStateObj + extGStates.length;
  const pageObjNums = Array.from({ length: totalPages }, (_, i) => firstPagePairObj + 2 * i + 1);

  recordObj(1, () => {
    pdf.pushAscii('<< /Type /Catalog /Pages 2 0 R >>');
  });

  recordObj(2, () => {
    pdf.pushAscii(
      `<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(' ')}] /Count ${totalPages} >>`,
    );
  });

  recordObj(3, () => {
    pdf.pushAscii(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    );
  });

  recordObj(4, () => {
    pdf.pushAscii(
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    );
  });

  for (let i = 0; i < images.length; i++) {
    const img = images[i]!.image;
    const objNum = firstImageObj + i;
    recordObj(objNum, () => {
      pdf.pushAscii(
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace ${img.colorSpace} /BitsPerComponent ${img.bitsPerComponent} /Filter ${img.filter} /Length ${img.data.length} >>\nstream\n`,
      );
      pdf.pushRawBytes(img.data);
      pdf.pushAscii('\nendstream');
    });
  }

  for (let i = 0; i < extGStates.length; i++) {
    const gs = extGStates[i]!;
    const objNum = firstExtGStateObj + i;
    const alphaStr = fmtPt(gs.alpha);
    recordObj(objNum, () => {
      pdf.pushAscii(`<< /Type /ExtGState /ca ${alphaStr} /CA ${alphaStr} >>`);
    });
  }

  for (let i = 0; i < totalPages; i++) {
    const page = pages[i]!;
    const streamObjNum = firstPagePairObj + 2 * i;
    const pageObjNum = firstPagePairObj + 2 * i + 1;

    recordObj(streamObjNum, () => {
      pdf.pushAscii(`<< /Length ${page.streamBytes.length} >>\nstream\n`);
      pdf.pushRawBytes(page.streamBytes);
      pdf.pushAscii('\nendstream');
    });

    const mediaW = fmtPt(page.widthMm * MM_TO_PT);
    const mediaH = fmtPt(page.heightMm * MM_TO_PT);

    const xObjRefs = page.xObjectNames
      .map((name) => {
        const ref = imageObjByName.get(name);
        return ref !== undefined ? `/${name} ${ref} 0 R` : '';
      })
      .filter((entry) => entry.length > 0);
    const xObjDict = xObjRefs.length > 0 ? ` /XObject << ${xObjRefs.join(' ')} >>` : '';

    const gsRefs = (page.extGStateNames ?? [])
      .map((name) => {
        const ref = extGStateObjByName.get(name);
        return ref !== undefined ? `/${name} ${ref} 0 R` : '';
      })
      .filter((entry) => entry.length > 0);
    const extGStateDict = gsRefs.length > 0 ? ` /ExtGState << ${gsRefs.join(' ')} >>` : '';

    recordObj(pageObjNum, () => {
      pdf.pushAscii(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${mediaW} ${mediaH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xObjDict}${extGStateDict} >> /Contents ${streamObjNum} 0 R >>`,
      );
    });
  }

  const totalObjects = firstPagePairObj + 2 * totalPages;
  const xrefOffset = pdf.length;
  pdf.pushAscii(`xref\n0 ${totalObjects}\n`);
  pdf.pushAscii('0000000000 65535 f \n');
  for (let objNum = 1; objNum < totalObjects; objNum++) {
    const off = offsets[objNum] ?? 0;
    pdf.pushAscii(`${String(off).padStart(10, '0')} 00000 n \n`);
  }

  pdf.pushAscii(
    `trailer\n<< /Size ${totalObjects} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  return pdf.toUint8Array();
}

/**
 * Pure client-side PDF 1.4 binary writer (`MM_TO_PT = 72 / 25.4`).
 * Supports Color Print (matte fills + 1.5 mm bleed + ExtGState alpha washes) and Coloring-Page
 * B&W (100% #FFFFFF fills), custom raster/vector artwork XObjects, 24 mm Sheet 1 Glue-Order &
 * Material Strip, 50 mm actual-size calibration ruler (141.7323 pt), vector-clipped 45° diagonal
 * glue hatch, vector circled ASCII tab badges, and strict WinAnsi EN+DE.
 */
export function exportPrintablePdf(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  options?: ExportOptions,
): Uint8Array {
  const printOpts = scene.document.print;
  const locale = options?.locale ?? printOpts.locale ?? 'en';
  const colorMode = options?.colorMode ?? printOpts.colorMode ?? 'color';
  const foldGuideStyle = options?.foldGuideStyle ?? printOpts.foldGuideStyle ?? 'clean';
  const includeCalibrationRuler =
    options?.includeCalibrationRuler ?? printOpts.includeCalibrationRuler ?? true;
  const includeGlueOrderStrip =
    options?.includeGlueOrderStrip ?? printOpts.includeGlueOrderStrip ?? true;
  const includeAttributionFooter =
    options?.includeAttributionFooter ?? printOpts.includeAttributionFooter ?? true;
  const sheetSelection = options?.sheetSelection ?? 'cutouts-only';

  const includeCutouts = sheetSelection === 'cutouts-only' || sheetSelection === 'combined';
  const includeFoldGuide = sheetSelection === 'fold-guide-only' || sheetSelection === 'combined';
  const cutoutCopies = includeCutouts
    ? Math.max(0, Math.min(30, Math.round(options?.cutoutCopies ?? 1)))
    : 0;
  const foldGuideCopies = includeFoldGuide
    ? Math.max(0, Math.min(30, Math.round(options?.foldGuideCopies ?? 1)))
    : 0;

  const pageSize = options?.pageSize ?? printOpts.pageSize ?? 'A4';
  const fallbackDims = pageSize === 'LETTER' ? { w: 215.9, h: 279.4 } : { w: 210, h: 297 };
  const sheets =
    flatNet.sheets.length > 0
      ? flatNet.sheets
      : [
          {
            pageIndex: 0,
            pageSize,
            pageWidthMm: fallbackDims.w,
            pageHeightMm: fallbackDims.h,
            marginMm: options?.marginMm ?? printOpts.marginMm ?? DEFAULT_MARGIN_MM,
            bottomReserveMm: SHEET1_STRIP_RESERVE_MM,
            placements: [],
          },
        ];

  const totalCutoutPagesPerCopy = sheets.length;
  const imageRegistry = new PdfImageRegistry();
  const extGStateRegistry = new PdfExtGStateRegistry();
  const pages: PdfPageSpec[] = [];

  if (cutoutCopies > 0) {
    const renderedCutouts: PdfPageSpec[] = sheets.map((sheet) => {
      const rendered = renderSheetContentStream(
        scene,
        flatNet,
        sheet,
        totalCutoutPagesPerCopy,
        locale,
        colorMode,
        foldGuideStyle,
        includeCalibrationRuler,
        includeGlueOrderStrip,
        imageRegistry,
        undefined,
        extGStateRegistry,
        sheet.pageIndex === 0 ? options?.previewImageDataUrl : undefined,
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

    for (let c = 0; c < cutoutCopies; c++) {
      for (const page of renderedCutouts) {
        pages.push(page);
      }
    }
  }

  if (foldGuideCopies > 0) {
    const renderedGuides = renderFoldGuidePdfPages(scene, flatNet, imageRegistry, {
      pageSize,
      locale,
      previewImageDataUrl: options?.previewImageDataUrl,
      includeAttributionFooter,
    });
    for (let c = 0; c < foldGuideCopies; c++) {
      for (const page of renderedGuides) {
        pages.push(page);
      }
    }
  }

  // Fallback safeguard if caller passed 0 copies for both
  if (pages.length === 0) {
    const rendered = renderSheetContentStream(
      scene,
      flatNet,
      sheets[0]!,
      totalCutoutPagesPerCopy,
      locale,
      colorMode,
      foldGuideStyle,
      includeCalibrationRuler,
      includeGlueOrderStrip,
      imageRegistry,
      undefined,
      extGStateRegistry,
      options?.previewImageDataUrl,
      includeAttributionFooter,
    );
    pages.push({
      widthMm: sheets[0]!.pageWidthMm,
      heightMm: sheets[0]!.pageHeightMm,
      streamBytes: rendered.streamBytes,
      xObjectNames: rendered.xObjectNames,
      extGStateNames: rendered.extGStateNames,
    });
  }

  return assemblePdfDocument(pages, imageRegistry, extGStateRegistry);
}

/** Alias matching Wave 7 API naming (`exportPrintSheetsPdf` === `exportPrintablePdf`). */
export const exportPrintSheetsPdf = exportPrintablePdf;
