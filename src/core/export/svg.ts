import type {
  CompiledScene,
  ExportOptions,
  FlatCustomArtwork2D,
  FlatNetResult,
  FlatPiece2D,
  FoldGuideStyle,
  LocaleId,
  PageSheetLayout,
  Polygon2D,
  PrintColorMode,
  SvgSheetPage,
  Vec2,
} from '../types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../types.ts';
import {
  DEFAULT_MARGIN_MM,
  SHEET1_STRIP_RESERVE_MM,
  SHEET2_FOOTER_RESERVE_MM,
  transformPiecePointToSheet,
} from '../unfold/packer.ts';
import {
  CALIBRATION_RULER_MM,
  GLUE_HATCH_HEX,
  GLUE_HATCH_PITCH_MM,
  GLUE_HATCH_WIDTH_MM,
  HALO_WHITE_HEX,
  HALO_WIDTH_MM,
  MARGIN_TICK_WIDTH_MM,
  MM_TO_PT,
  MM_TO_PX_96,
  TAB_BADGE_RADIUS_MM,
  computeDiagonalHatchSegments,
  computeOutsidePieceCodePos,
  computeSheetMarginTicks,
  fitTextFontSizePt,
  formatPieceCodeCaption,
  getExportCopy,
  getLineStyle,
  parseHexRgb,
  renderSvgAttributionFooter,
  resolveArtStroke,
  resolveCaptionColors,
  resolveCaptionFontSizes,
  resolveEffectiveFoldStyle,
  resolveLocalizedCaption,
  resolveSceneTitle,
  wrapGlueOrderLines,
} from './shared.ts';

function fmt(value: number): string {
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

function mapAssetPointToPieceSvg(pt: Vec2, art: FlatCustomArtwork2D): Vec2 {
  const r = art.rectMm;
  const rectW = r.maxX - r.minX;
  const rectH = r.maxY - r.minY;
  const u = art.widthMm > 0 ? pt.x / art.widthMm : 0;
  const v = art.heightMm > 0 ? pt.y / art.heightMm : 0;
  const x = art.flipX ? r.maxX - u * rectW : r.minX + u * rectW;
  const y = art.flipY ? r.minY + v * rectH : r.maxY - v * rectH;
  return { x, y };
}

function pointsToSvgPath(points: readonly Vec2[], closed: boolean, scale: number): string {
  if (points.length === 0) return '';
  const first = points[0]!;
  const parts = [`M ${fmt(first.x * scale)} ${fmt(first.y * scale)}`];
  for (let i = 1; i < points.length; i++) {
    const p = points[i]!;
    parts.push(`L ${fmt(p.x * scale)} ${fmt(p.y * scale)}`);
  }
  if (closed) parts.push('Z');
  return parts.join(' ');
}

function renderSvgHatchedPolygon(
  out: string[],
  sheetPoly: Polygon2D,
  scale: number,
  colorMode: PrintColorMode,
  drawDashedBorder: boolean,
): void {
  const s = (v: number): string => fmt(v * scale);
  const d = pointsToSvgPath(sheetPoly, true, scale);
  if (!d) return;

  out.push(`    <path d="${d}" fill="#FFFFFF" stroke="none" />`);

  const hatchSegs = computeDiagonalHatchSegments(sheetPoly, GLUE_HATCH_PITCH_MM);
  if (hatchSegs.length > 0) {
    const segD = hatchSegs
      .map(
        (seg) =>
          `M ${s(seg.start.x)} ${s(seg.start.y)} L ${s(seg.end.x)} ${s(seg.end.y)}`,
      )
      .join(' ');
    out.push(
      `    <path d="${segD}" fill="none" stroke="${GLUE_HATCH_HEX}" stroke-width="${s(GLUE_HATCH_WIDTH_MM)}" data-kind="glue-hatch" />`,
    );
  }

  if (drawDashedBorder) {
    const style = getLineStyle('glue-slot', colorMode);
    const dash = style.dashMm.map((v) => s(v)).join(' ');
    out.push(
      `    <path d="${d}" fill="none" stroke="${style.hex}" stroke-width="${s(style.widthMm)}" stroke-dasharray="${dash}" />`,
    );
  }
}

function renderSvgTabBadge(
  out: string[],
  centerSheet: Vec2,
  tabNumber: number,
  scale: number,
  colorMode: PrintColorMode,
): void {
  const s = (v: number): string => fmt(v * scale);
  const strokeHex = colorMode === 'coloring-page' ? '#000000' : '#1A1E22';
  const textStr = String(tabNumber);
  const fontPt = textStr.length >= 2 ? 9.5 : 10.2;
  const fontMm = fontPt / MM_TO_PT;
  out.push(
    `    <circle cx="${s(centerSheet.x)}" cy="${s(centerSheet.y)}" r="${s(TAB_BADGE_RADIUS_MM)}" fill="#FFFFFF" stroke="${strokeHex}" stroke-width="${s(0.28)}" />`,
  );
  out.push(
    `    <text x="${s(centerSheet.x)}" y="${s(centerSheet.y + fontMm * 0.34)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${s(fontMm)}" font-weight="bold" fill="${strokeHex}">${escapeXml(textStr)}</text>`,
  );
}

function renderSvgLegendTriangle(
  out: string[],
  cxMm: number,
  cyMm: number,
  direction: 'up' | 'down',
  fillHex: string,
  scale: number,
): void {
  const halfW = 1.15;
  const halfH = 1.0;
  const pts: readonly Vec2[] =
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
  const d = pointsToSvgPath(pts, true, scale);
  out.push(`    <path d="${d}" fill="${escapeXml(fillHex)}" stroke="none" />`);
}

function renderSvgCalibrationRuler(
  out: string[],
  leftMm: number,
  baselineYMm: number,
  label: string,
  scale: number,
): void {
  const s = (v: number): string => fmt(v * scale);
  const x0 = leftMm;
  const x1 = leftMm + CALIBRATION_RULER_MM;
  out.push(`    <g class="calibration-ruler" data-length-mm="${CALIBRATION_RULER_MM}">`);
  out.push(
    `      <line x1="${s(x0)}" y1="${s(baselineYMm)}" x2="${s(x1)}" y2="${s(baselineYMm)}" stroke="#1A1E22" stroke-width="${s(0.26)}" />`,
  );
  for (let mm = 0; mm <= CALIBRATION_RULER_MM; mm++) {
    const tx = x0 + mm;
    const h = mm % 10 === 0 ? 2.8 : mm % 5 === 0 ? 1.9 : 1.0;
    const sw = mm % 10 === 0 ? 0.25 : 0.15;
    out.push(
      `      <line x1="${s(tx)}" y1="${s(baselineYMm)}" x2="${s(tx)}" y2="${s(baselineYMm - h)}" stroke="#1A1E22" stroke-width="${s(sw)}" />`,
    );
    if (mm % 10 === 0) {
      const tickLabel = mm === CALIBRATION_RULER_MM ? `${mm} mm` : String(mm);
      const weightAttr = mm === 0 || mm === 50 ? ' font-weight="bold"' : '';
      out.push(
        `      <text x="${s(tx)}" y="${s(baselineYMm - 3.3)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${s(4.9 / MM_TO_PT)}"${weightAttr} fill="#1A1E22">${escapeXml(tickLabel)}</text>`,
      );
    }
  }
  out.push(
    `      <text x="${s(leftMm)}" y="${s(baselineYMm + 3.1)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.2 / MM_TO_PT)}" fill="#474747">${escapeXml(label)}</text>`,
  );
  out.push(`    </g>`);
}

function renderSheetSvg(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  sheet: PageSheetLayout,
  totalPages: number,
  locale: LocaleId,
  colorMode: PrintColorMode,
  foldGuideStyle: FoldGuideStyle,
  includeCalibrationRuler: boolean,
  includeGlueOrderStrip: boolean,
  mode: 'preview' | 'cricut',
  includeAttributionFooter = true,
): string {
  const isCricut = mode === 'cricut';
  const scale = isCricut ? MM_TO_PX_96 : 1;
  const s = (v: number): string => fmt(v * scale);

  const pageW = sheet.pageWidthMm;
  const pageH = sheet.pageHeightMm;
  const copy = getExportCopy(locale);
  const title = resolveSceneTitle(scene, locale);
  const isColor = colorMode === 'color';
  const isColoring = colorMode === 'coloring-page';
  const effectiveFoldStyle = isCricut
    ? 'on-piece'
    : resolveEffectiveFoldStyle(colorMode, foldGuideStyle);
  const drawOnPieceFolds = isCricut || effectiveFoldStyle === 'on-piece';
  const isCleanFoldStyle = !isCricut && effectiveFoldStyle === 'clean';

  const defEls: string[] = [];
  const artworkEls: string[] = [];
  const cutEls: string[] = [];
  const scoreHaloEls: string[] = [];
  const mountainEls: string[] = [];
  const valleyEls: string[] = [];
  const annotationEls: string[] = [];
  let clipCounter = 0;

  const cutStyle = getLineStyle('cut', colorMode);
  const mountainStyle = getLineStyle('mountain', colorMode);
  const valleyStyle = getLineStyle('valley', colorMode);

  for (const placement of sheet.placements) {
    const piece: FlatPiece2D = placement.piece;
    const mapPt = (pt: Vec2): Vec2 => transformPiecePointToSheet(pt, placement);

    // 1. Panel fills & Interior artwork -> #artwork
    for (const fp of piece.fillPolygons) {
      if (fp.layer === 'panel') {
        const pts = (isColor && fp.bleedPoints ? fp.bleedPoints : fp.points).map(mapPt);
        const d = pointsToSvgPath(pts, true, scale);
        if (!d) continue;
        const fillHex = isColor ? fp.fill : '#FFFFFF';
        artworkEls.push(`    <path d="${d}" fill="${escapeXml(fillHex)}" stroke="none" />`);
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
        const pts = fp.points.map(mapPt);
        const d = pointsToSvgPath(pts, !fp.isPolyline, scale);
        if (!d) continue;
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
        const hasAlpha =
          isColor &&
          fp.opacity !== undefined &&
          Number.isFinite(fp.opacity) &&
          fp.opacity < 0.999;
        const alphaStr = hasAlpha ? fmt(Math.max(0.01, Math.min(1, fp.opacity!))) : '';

        if (fp.isPolyline) {
          if (artStroke) {
            const strokeOpAttr = hasAlpha ? ` stroke-opacity="${alphaStr}"` : '';
            artworkEls.push(
              `    <path d="${d}" fill="none" stroke="${escapeXml(artStroke.hex)}" stroke-width="${s(artStroke.widthMm)}"${strokeOpAttr} stroke-linecap="round" stroke-linejoin="round" />`,
            );
          }
          continue;
        }

        const fillHex = isColor ? fp.fill : '#FFFFFF';
        const fillOpAttr = hasAlpha ? ` fill-opacity="${alphaStr}"` : '';
        const strokeOpAttr = hasAlpha && artStroke ? ` stroke-opacity="${alphaStr}"` : '';
        const strokeAttr = artStroke
          ? ` stroke="${escapeXml(artStroke.hex)}" stroke-width="${s(artStroke.widthMm)}"${strokeOpAttr} stroke-linejoin="round"`
          : ' stroke="none"';
        artworkEls.push(
          `    <path d="${d}" fill="${escapeXml(fillHex)}"${fillOpAttr}${strokeAttr} />`,
        );
      }
    }

    // 1b. Wave 2 Custom Artworks (clipped <image> + crisp vector strokes -> #artwork)
    if (piece.customArtworks && piece.customArtworks.length > 0) {
      for (const art of piece.customArtworks) {
        const clipId = `custom-clip-${sheet.pageIndex}-${++clipCounter}`;
        const clipD =
          art.clipPolygonMm.length >= 3
            ? pointsToSvgPath(art.clipPolygonMm.map(mapPt), true, scale)
            : '';
        if (clipD) {
          defEls.push(`    <clipPath id="${clipId}"><path d="${clipD}" /></clipPath>`);
        }

        const innerEls: string[] = [];
        const rasterUrl = isColor
          ? art.colorImageDataUrl ?? art.bwOutlineDataUrl
          : art.bwOutlineDataUrl;
        if (rasterUrl) {
          // SVG <image x="0" y="0" width="1" height="1"> maps (0,0)->TL, (1,0)->TR, (0,1)->BL
          const tl = mapPt(mapAssetPointToPieceSvg({ x: 0, y: art.heightMm }, art));
          const tr = mapPt(mapAssetPointToPieceSvg({ x: art.widthMm, y: art.heightMm }, art));
          const bl = mapPt(mapAssetPointToPieceSvg({ x: 0, y: 0 }, art));
          const a = (tr.x - tl.x) * scale;
          const b = (tr.y - tl.y) * scale;
          const c = (bl.x - tl.x) * scale;
          const d = (bl.y - tl.y) * scale;
          const e = tl.x * scale;
          const f = tl.y * scale;
          innerEls.push(
            `      <image x="0" y="0" width="1" height="1" preserveAspectRatio="none" href="${escapeXml(rasterUrl)}" transform="matrix(${fmt(a)} ${fmt(b)} ${fmt(c)} ${fmt(d)} ${fmt(e)} ${fmt(f)})" />`,
          );
        }

        if (art.vectorStrokes && art.vectorStrokes.length > 0) {
          const rectW = Math.max(1, art.rectMm.maxX - art.rectMm.minX);
          const strokeScale = art.widthMm > 0 ? rectW / art.widthMm : 1;
          for (const st of art.vectorStrokes) {
            if (st.points.length < 2) continue;
            const sheetPts = st.points.map((pt) => mapPt(mapAssetPointToPieceSvg(pt, art)));
            const strokeD = pointsToSvgPath(sheetPts, Boolean(st.closed), scale);
            if (!strokeD) continue;
            const [sr, sg, sb] = parseHexRgb(st.color);
            const isWhiteEraser = sr > 0.94 && sg > 0.94 && sb > 0.94;
            const strokeHex = isColor ? st.color : isWhiteEraser ? '#FFFFFF' : '#222222';
            const fillHex =
              st.closed && st.fill ? (isColor ? st.fill : '#FFFFFF') : 'none';
            const strokeWidthMm = Math.max(0.25, st.widthMm * strokeScale);
            innerEls.push(
              `      <path d="${strokeD}" fill="${escapeXml(fillHex)}" stroke="${escapeXml(strokeHex)}" stroke-width="${s(strokeWidthMm)}" stroke-linecap="round" stroke-linejoin="round" />`,
            );
          }
        }

        if (innerEls.length > 0) {
          const clipAttr = clipD ? ` clip-path="url(#${clipId})"` : '';
          artworkEls.push(
            `    <g data-custom-asset="${escapeXml(art.assetId)}"${clipAttr}>`,
            ...innerEls,
            `    </g>`,
          );
        }
      }
    }

    // 2. Bare white glue tabs under artwork (stops bleed at hinges) + 45° vector hatch in #annotations
    // R15: Clean Cut-Out mode omits tab-hinge lines so kids never accidentally snip tabs off.
    for (const tab of piece.glueTabs) {
      const sheetPoly = tab.polygon.map(mapPt);
      const tabD = pointsToSvgPath(sheetPoly, true, scale);
      if (tabD) {
        artworkEls.push(`    <path d="${tabD}" fill="#FFFFFF" stroke="none" />`);
      }
      renderSvgHatchedPolygon(annotationEls, sheetPoly, scale, colorMode, false);
    }

    // 3. Hosted glue target zones (#FFFFFF + 45° hatch + dashed border) -> #annotations
    for (const zone of piece.glueZones) {
      const sheetPoly = zone.polygon.map(mapPt);
      renderSvgHatchedPolygon(annotationEls, sheetPoly, scale, colorMode, true);
    }

    if (piece.glueZones.length === 0) {
      for (const path of piece.paths) {
        if (path.kind !== 'glue-slot') continue;
        const d = pointsToSvgPath(path.points.map(mapPt), Boolean(path.closed), scale);
        if (!d) continue;
        const st = getLineStyle('glue-slot', colorMode);
        const dash = st.dashMm.map((v) => s(v)).join(' ');
        annotationEls.push(
          `    <path d="${d}" fill="none" stroke="${st.hex}" stroke-width="${s(st.widthMm)}" stroke-dasharray="${dash}" />`,
        );
      }
    }

    // 4. SceneCaption plaque on stage-base -> #artwork
    if (piece.caption) {
      const localized = resolveLocalizedCaption(piece.caption, locale);
      if (localized) {
        const r = piece.caption.rectMm;
        const corners = [
          mapPt({ x: r.minX, y: r.minY }),
          mapPt({ x: r.maxX, y: r.minY }),
          mapPt({ x: r.maxX, y: r.maxY }),
          mapPt({ x: r.minX, y: r.maxY }),
        ];
        const capColors = resolveCaptionColors(piece.caption.color, colorMode);
        if (piece.caption.style === 'ribbon') {
          const boxD = pointsToSvgPath(corners, true, scale);
          artworkEls.push(
            `    <path d="${boxD}" fill="${escapeXml(capColors.bgHex)}" stroke="${escapeXml(capColors.borderHex)}" stroke-width="${s(0.35)}" stroke-linejoin="round" />`,
          );
        }

        const boxW = Math.max(20, r.maxX - r.minX - 6);
        const boxH = Math.max(8, r.maxY - r.minY);
        const cxLocal = (r.minX + r.maxX) * 0.5;
        const cyLocal = (r.minY + r.maxY) * 0.5;
        const isRot90 = placement.rotationDeg === 90;
        const textFill = capColors.textHex;
        const fontSizes = resolveCaptionFontSizes(
          piece.caption,
          localized.title,
          localized.author,
          boxW,
          boxH,
        );

        const emitCaptionLine = (
          localPt: Vec2,
          content: string,
          fontPtSize: number,
          bold: boolean,
        ): void => {
          const p = mapPt(localPt);
          const fontMm = fontPtSize / MM_TO_PT;
          const rotAttr = isRot90 ? ` transform="rotate(90 ${s(p.x)} ${s(p.y)})"` : '';
          const weightAttr = bold ? ' font-weight="bold"' : '';
          artworkEls.push(
            `    <text class="scene-caption" x="${s(p.x)}" y="${s(p.y + fontMm * 0.34)}" text-anchor="middle"${rotAttr} font-family="Helvetica, Arial, sans-serif" font-size="${s(fontMm)}"${weightAttr} fill="${escapeXml(textFill)}">${escapeXml(content)}</text>`,
          );
        };

        if (localized.title && localized.author) {
          emitCaptionLine(
            { x: cxLocal, y: cyLocal - fontSizes.titleOffsetMm },
            localized.title,
            fontSizes.titlePt,
            true,
          );
          emitCaptionLine(
            { x: cxLocal, y: cyLocal + fontSizes.authorOffsetMm },
            localized.author,
            fontSizes.authorPt,
            false,
          );
        } else {
          const single = localized.title || localized.author || '';
          emitCaptionLine({ x: cxLocal, y: cyLocal }, single, fontSizes.titlePt, true);
        }
      }
    }

    // 5. Mountain, Valley, and Guide paths
    for (const path of piece.paths) {
      if (path.kind === 'mountain') {
        if (!drawOnPieceFolds) continue;
        const d = pointsToSvgPath(path.points.map(mapPt), Boolean(path.closed), scale);
        if (!d) continue;
        if (!isCricut && isColor) {
          scoreHaloEls.push(`    <path d="${d}" />`);
        }
        mountainEls.push(`    <path d="${d}" />`);
      } else if (path.kind === 'valley') {
        if (!drawOnPieceFolds) continue;
        const d = pointsToSvgPath(path.points.map(mapPt), Boolean(path.closed), scale);
        if (!d) continue;
        if (!isCricut && isColor) {
          scoreHaloEls.push(`    <path d="${d}" />`);
        }
        valleyEls.push(`    <path d="${d}" />`);
      } else if (path.kind === 'guide') {
        // R15: Strip guide paths in clean Cut-Out mode
        if (isCleanFoldStyle) continue;
        const d = pointsToSvgPath(path.points.map(mapPt), Boolean(path.closed), scale);
        if (!d) continue;
        const st = getLineStyle('guide', colorMode);
        const dash = st.dashMm.map((v) => s(v)).join(' ');
        annotationEls.push(
          `    <path d="${d}" fill="none" stroke="${st.hex}" stroke-width="${s(st.widthMm)}" stroke-dasharray="${dash}" />`,
        );
      }
    }

    // 6. Outer cut outlines (single closed outer loop, zero interior slits) -> #cut
    if (piece.cutOutlines.length > 0) {
      for (const outline of piece.cutOutlines) {
        const d = pointsToSvgPath(outline.map(mapPt), true, scale);
        if (d) {
          cutEls.push(`    <path d="${d}" />`);
        }
      }
    } else {
      for (const path of piece.paths) {
        if (path.kind !== 'cut' && path.kind !== 'tab-cut') continue;
        const d = pointsToSvgPath(path.points.map(mapPt), Boolean(path.closed), scale);
        if (d) {
          cutEls.push(`    <path d="${d}" />`);
        }
      }
    }

    // 7. Vector circled ASCII tab badges -> #annotations
    for (const zone of piece.glueZones) {
      renderSvgTabBadge(annotationEls, mapPt(zone.labelPos), zone.tabNumber, scale, colorMode);
    }
    for (const tab of piece.glueTabs) {
      renderSvgTabBadge(annotationEls, mapPt(tab.labelPos), tab.tabNumber, scale, colorMode);
    }

    // 8. Outside-margin piece code caption -> #annotations
    const codePos = computeOutsidePieceCodePos(placement, sheet);
    if (codePos) {
      annotationEls.push(
        `    <text x="${s(codePos.x)}" y="${s(codePos.y)}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="${s(4.8 / MM_TO_PT)}" fill="#525252">${escapeXml(formatPieceCodeCaption(piece, locale))}</text>`,
      );
    }
  }

  // 9. Outside-margin alignment ticks ('margin-ticks' preview mode)
  if (!isCricut && effectiveFoldStyle === 'margin-ticks') {
    const marginTicks = computeSheetMarginTicks(sheet);
    if (marginTicks.length > 0) {
      annotationEls.push(`    <g class="margin-score-ticks">`);
      for (const tick of marginTicks) {
        const st = getLineStyle(tick.kind, colorMode);
        annotationEls.push(
          `      <line x1="${s(tick.start.x)}" y1="${s(tick.start.y)}" x2="${s(tick.end.x)}" y2="${s(tick.end.y)}" stroke="${st.hex}" stroke-width="${s(MARGIN_TICK_WIDTH_MM)}" stroke-linecap="round" data-fold-kind="${tick.kind}" />`,
        );
      }
      annotationEls.push(`    </g>`);
    }
  }

  // 10. Sheet 1 24 mm Glue-Order & Material Strip / Sheet 2+ 14 mm Footer -> #annotations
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
  const paperText = copy.paperLabel(sheet.pageSize, scene.paperStock.gsm);
  const modeTag = isColoring ? copy.coloringModeTag : copy.colorModeTag;

  annotationEls.push(
    `    <line x1="${s(textLeftMm)}" y1="${s(stripTopMm + 0.5)}" x2="${s(textRightMm)}" y2="${s(stripTopMm + 0.5)}" stroke="#B3B3B3" stroke-width="${s(0.16)}" />`,
  );

  if (isSheetOne && includeGlueOrderStrip) {
    const attrBoxW = includeAttributionFooter ? 14.5 : 0;
    const attrGap = includeAttributionFooter ? 2.0 : 0;
    const col1W = Math.max(54, usableW * 0.32);
    const col2X = textLeftMm + col1W + 3.0;
    const col2W = usableW * 0.25;
    const col3X = col2X + col2W + 3.0;
    const col3W = Math.max(32, textRightMm - attrBoxW - attrGap - col3X);

    const titleFontPt = fitTextFontSizePt(title, 7.5, col1W, 5.5);
    annotationEls.push(
      `    <text x="${s(textLeftMm)}" y="${s(stripTopMm + 3.8)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(titleFontPt / MM_TO_PT)}" font-weight="bold" fill="#1A1E22">${escapeXml(title)}</text>`,
    );
    annotationEls.push(
      `    <text x="${s(textLeftMm)}" y="${s(stripTopMm + 6.9)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.1 / MM_TO_PT)}" fill="#525252">${escapeXml(`${paperText} · ${modeTag} · ${copy.pageLabel(1, totalPages)}`)}</text>`,
    );

    const toolParts = [copy.toolsBase];
    if (scene.paperStock.gsm >= 250) toolParts.push(copy.toolRulerScore);
    if (isColoring) toolParts.push(copy.toolMarkers);
    const toolLine = toolParts.join(' · ');
    const toolPt = fitTextFontSizePt(toolLine, 5.0, col1W + 6, 4.2);
    annotationEls.push(
      `    <text x="${s(textLeftMm)}" y="${s(stripTopMm + 9.9)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(toolPt / MM_TO_PT)}" fill="#383838">${escapeXml(toolLine)}</text>`,
    );

    if (includeCalibrationRuler) {
      renderSvgCalibrationRuler(annotationEls, textLeftMm, stripTopMm + 18.2, copy.rulerNote, scale);
    }

    // Vector Line Key
    if (isCleanFoldStyle) {
      const cutY = stripTopMm + 4.8;
      annotationEls.push(
        `    <line x1="${s(col2X)}" y1="${s(cutY)}" x2="${s(col2X + 10.0)}" y2="${s(cutY)}" stroke="${cutStyle.hex}" stroke-width="${s(cutStyle.widthMm)}" />`,
      );
      annotationEls.push(
        `    <text x="${s(col2X + 11.5)}" y="${s(cutY + 0.65)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.4 / MM_TO_PT)}" fill="#242424">${escapeXml(copy.legendCut)}</text>`,
      );

      const gzY = stripTopMm + 11.0;
      const gzBox: Polygon2D = [
        { x: col2X, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY + 1.5 },
        { x: col2X, y: gzY + 1.5 },
      ];
      renderSvgHatchedPolygon(annotationEls, gzBox, scale, colorMode, true);
      annotationEls.push(
        `    <text x="${s(col2X + 11.5)}" y="${s(gzY + 0.65)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.4 / MM_TO_PT)}" fill="#242424">${escapeXml(copy.legendGlue)}</text>`,
      );

      const notePt = fitTextFontSizePt(copy.cleanFoldGuideNote, 5.2, col2W + 1.5, 4.0);
      annotationEls.push(
        `    <text x="${s(col2X)}" y="${s(stripTopMm + 18.2)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(notePt / MM_TO_PT)}" font-weight="bold" fill="#3D3D3D">${escapeXml(copy.cleanFoldGuideNote)}</text>`,
      );
    } else {
      const keyRows = [
        { y: stripTopMm + 4.4, kind: 'cut' as const, label: copy.legendCut },
        { y: stripTopMm + 9.4, kind: 'mountain' as const, label: copy.legendMountain },
        { y: stripTopMm + 14.4, kind: 'valley' as const, label: copy.legendValley },
      ];
      for (const row of keyRows) {
        const st = getLineStyle(row.kind, colorMode);
        const dashAttr =
          st.dashMm.length > 0 ? ` stroke-dasharray="${st.dashMm.map((v) => s(v)).join(' ')}"` : '';
        annotationEls.push(
          `    <line x1="${s(col2X)}" y1="${s(row.y)}" x2="${s(col2X + 10.0)}" y2="${s(row.y)}" stroke="${st.hex}" stroke-width="${s(st.widthMm)}"${dashAttr} />`,
        );
        let labelX = col2X + 11.5;
        if (row.kind === 'mountain') {
          renderSvgLegendTriangle(annotationEls, col2X + 12.2, row.y, 'up', st.hex, scale);
          labelX = col2X + 14.6;
        } else if (row.kind === 'valley') {
          renderSvgLegendTriangle(annotationEls, col2X + 12.2, row.y, 'down', st.hex, scale);
          labelX = col2X + 14.6;
        }
        annotationEls.push(
          `    <text x="${s(labelX)}" y="${s(row.y + 0.65)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.4 / MM_TO_PT)}" fill="#242424">${escapeXml(row.label)}</text>`,
        );
      }

      const gzY = stripTopMm + 19.4;
      const gzBox: Polygon2D = [
        { x: col2X, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY - 1.5 },
        { x: col2X + 10.0, y: gzY + 1.5 },
        { x: col2X, y: gzY + 1.5 },
      ];
      renderSvgHatchedPolygon(annotationEls, gzBox, scale, colorMode, true);
      annotationEls.push(
        `    <text x="${s(col2X + 11.5)}" y="${s(gzY + 0.65)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.4 / MM_TO_PT)}" fill="#242424">${escapeXml(copy.legendGlue)}</text>`,
      );
    }

    // Back-to-Front Glue Order
    annotationEls.push(
      `    <text x="${s(col3X)}" y="${s(stripTopMm + 3.8)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.6 / MM_TO_PT)}" font-weight="bold" fill="#1A1E22">${escapeXml(copy.glueOrderTitle)}</text>`,
    );
    const wrapped = wrapGlueOrderLines(flatNet.glueOrderStrip, locale, col3W, 4);
    for (let i = 0; i < wrapped.lines.length; i++) {
      annotationEls.push(
        `    <text x="${s(col3X)}" y="${s(stripTopMm + 7.6 + i * 3.5)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(wrapped.fontSizePt / MM_TO_PT)}" fill="#383838">${escapeXml(wrapped.lines[i]!)}</text>`,
      );
    }
    if (includeAttributionFooter) {
      renderSvgAttributionFooter(
        annotationEls,
        textRightMm,
        stripTopMm + 2.2,
        8.6,
        scale,
        colorMode,
        'stacked',
        attrBoxW,
      );
    }
  } else {
    // Sheet 2+ 14 mm Footer
    const attrBoxW = includeAttributionFooter ? 14.5 : 0;
    const footerTextRightMm = textRightMm - (includeAttributionFooter ? attrBoxW + 2.0 : 0);
    const row1Y = stripTopMm + 3.8;
    annotationEls.push(
      `    <text x="${s(textLeftMm)}" y="${s(row1Y)}" font-family="Helvetica, Arial, sans-serif" font-size="${s(6.4 / MM_TO_PT)}" font-weight="bold" fill="#1A1E22">${escapeXml(`${title} · ${paperText} · ${modeTag}`)}</text>`,
    );
    annotationEls.push(
      `    <text x="${s(footerTextRightMm)}" y="${s(row1Y)}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="${s(6.0 / MM_TO_PT)}" fill="#525252">${escapeXml(copy.pageLabel(sheet.pageIndex + 1, totalPages))}</text>`,
    );
    if (includeCalibrationRuler) {
      renderSvgCalibrationRuler(annotationEls, textLeftMm, stripTopMm + 10.2, copy.rulerNote, scale);
    }
    if (isCleanFoldStyle) {
      annotationEls.push(
        `    <text x="${s(footerTextRightMm)}" y="${s(stripTopMm + 10.2)}" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="${s(5.0 / MM_TO_PT)}" font-weight="bold" fill="#3D3D3D">${escapeXml(copy.cleanFoldGuideNote)}</text>`,
      );
    }
    if (includeAttributionFooter) {
      renderSvgAttributionFooter(
        annotationEls,
        textRightMm,
        stripTopMm + 1.6,
        7.8,
        scale,
        colorMode,
        'stacked',
        attrBoxW,
      );
    }
  }

  // Assemble final SVG root
  const widthAttr = isCricut ? `${s(pageW)}px` : `${fmt(pageW)}mm`;
  const heightAttr = isCricut ? `${s(pageH)}px` : `${fmt(pageH)}mm`;
  const viewBox = `0 0 ${s(pageW)} ${s(pageH)}`;
  const dpiAttrs = isCricut
    ? ` data-dpi="96" data-width-mm="${fmt(pageW)}" data-height-mm="${fmt(pageH)}"`
    : ` data-width-mm="${fmt(pageW)}" data-height-mm="${fmt(pageH)}"`;

  // CRITICAL R4/Cricut rule: Cricut score layers MUST have ZERO stroke-dasharray (solid continuous score paths)!
  const mountainDashAttr =
    isCricut || mountainEls.length === 0
      ? ''
      : ` stroke-dasharray="${mountainStyle.dashMm.map((v) => s(v)).join(' ')}"`;
  const valleyDashAttr =
    isCricut || valleyEls.length === 0
      ? ''
      : ` stroke-dasharray="${valleyStyle.dashMm.map((v) => s(v)).join(' ')}"`;

  const lines: string[] = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" width="${widthAttr}" height="${heightAttr}" viewBox="${viewBox}"${dpiAttrs}>`,
  ];

  if (defEls.length > 0) {
    lines.push(`  <defs>`, ...defEls, `  </defs>`);
  }

  lines.push(
    `  <rect x="0" y="0" width="${s(pageW)}" height="${s(pageH)}" fill="#FFFFFF" />`,
    `  <g id="artwork">`,
    ...artworkEls,
    `  </g>`,
  );

  if (scoreHaloEls.length > 0) {
    lines.push(
      `  <g id="score-halo" fill="none" stroke="${HALO_WHITE_HEX}" stroke-width="${s(HALO_WIDTH_MM)}" stroke-linecap="round" stroke-linejoin="round">`,
      ...scoreHaloEls,
      `  </g>`,
    );
  }

  lines.push(
    `  <g id="score-mountain" fill="none" stroke="${mountainStyle.hex}" stroke-width="${s(mountainStyle.widthMm)}"${mountainDashAttr} stroke-linecap="round" stroke-linejoin="round">`,
    ...mountainEls,
    `  </g>`,
    `  <g id="score-valley" fill="none" stroke="${valleyStyle.hex}" stroke-width="${s(valleyStyle.widthMm)}"${valleyDashAttr} stroke-linecap="round" stroke-linejoin="round">`,
    ...valleyEls,
    `  </g>`,
    `  <g id="cut" fill="none" stroke="${cutStyle.hex}" stroke-width="${s(cutStyle.widthMm)}" stroke-linecap="round" stroke-linejoin="round">`,
    ...cutEls,
    `  </g>`,
    `  <g id="annotations">`,
    ...annotationEls,
    `  </g>`,
    `</svg>`,
  );

  return lines.join('\n');
}

function resolveSheets(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  options?: ExportOptions,
): readonly PageSheetLayout[] {
  if (flatNet.sheets.length > 0) return flatNet.sheets;
  const pageSize = options?.pageSize ?? scene.document.print.pageSize ?? 'A4';
  return [
    {
      pageIndex: 0,
      pageSize,
      pageWidthMm: pageSize === 'LETTER' ? 215.9 : 210.0,
      pageHeightMm: pageSize === 'LETTER' ? 279.4 : 297.0,
      marginMm: options?.marginMm ?? scene.document.print.marginMm ?? DEFAULT_MARGIN_MM,
      bottomReserveMm: SHEET1_STRIP_RESERVE_MM,
      placements: [],
    },
  ];
}

/**
 * Exports exact-mm 1:1 SVG pages for the in-app Print Sheet Preview, matching the PDF
 * Color & B&W Coloring-Page styling (including 24 mm Sheet 1 strip, 45° glue hatch, and dash keys).
 */
export function exportPreviewSvgPages(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  options?: ExportOptions,
): readonly SvgSheetPage[] {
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

  const sheets = resolveSheets(scene, flatNet, options);
  const slug = sanitizeSlug(scene.document.id);

  return sheets.map((sheet, idx) => ({
    pageIndex: sheet.pageIndex,
    filename: `${slug}-preview-${idx + 1}.svg`,
    svg: renderSheetSvg(
      scene,
      flatNet,
      sheet,
      sheets.length,
      locale,
      colorMode,
      foldGuideStyle,
      includeCalibrationRuler,
      includeGlueOrderStrip,
      'preview',
      includeAttributionFooter,
    ),
    widthMm: sheet.pageWidthMm,
    heightMm: sheet.pageHeightMm,
  }));
}

/**
 * Exports 96-DPI Cricut / Plotter SVG pages (`MM_TO_PX_96 = 96 / 25.4`, exact `px` dimensions,
 * `data-dpi="96"`, semantic `<g>` layers `#artwork`, `#cut`, `#score-mountain`, `#score-valley`,
 * `#annotations`, and solid un-dashed score paths so scoring wheels/styli never micro-cut).
 */
export function exportCricutSvgPages(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  options?: ExportOptions,
): readonly SvgSheetPage[] {
  const printOpts = scene.document.print;
  const locale = options?.locale ?? printOpts.locale ?? 'en';
  const colorMode = options?.colorMode ?? printOpts.colorMode ?? 'color';
  const includeCalibrationRuler =
    options?.includeCalibrationRuler ?? printOpts.includeCalibrationRuler ?? true;
  const includeGlueOrderStrip =
    options?.includeGlueOrderStrip ?? printOpts.includeGlueOrderStrip ?? true;
  const includeAttributionFooter =
    options?.includeAttributionFooter ?? printOpts.includeAttributionFooter ?? true;

  const sheets = resolveSheets(scene, flatNet, options);
  const slug = sanitizeSlug(scene.document.id);

  return sheets.map((sheet, idx) => ({
    pageIndex: sheet.pageIndex,
    filename: `${slug}-sheet-${idx + 1}.svg`,
    svg: renderSheetSvg(
      scene,
      flatNet,
      sheet,
      sheets.length,
      locale,
      colorMode,
      'on-piece',
      includeCalibrationRuler,
      includeGlueOrderStrip,
      'cricut',
      includeAttributionFooter,
    ),
    widthMm: sheet.pageWidthMm,
    heightMm: sheet.pageHeightMm,
  }));
}
