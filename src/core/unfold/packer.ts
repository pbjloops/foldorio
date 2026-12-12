import type {
  AABB2D,
  FlatPiece2D,
  PageSheetLayout,
  PageSizeId,
  SheetPlacement,
  Vec2,
} from '../types.ts';
import { PAGE_SIZES_MM, SCISSORS_SAFE_CONSTANTS } from '../types.ts';

export const DEFAULT_MARGIN_MM = SCISSORS_SAFE_CONSTANTS.DEFAULT_MARGIN_MM;
export const INTER_PIECE_GAP_MM = SCISSORS_SAFE_CONSTANTS.INTER_PIECE_GAP_MM;
export const SHEET1_STRIP_RESERVE_MM = SCISSORS_SAFE_CONSTANTS.SHEET1_STRIP_RESERVE_MM;
export const SHEET2_FOOTER_RESERVE_MM = SCISSORS_SAFE_CONSTANTS.SHEET2_FOOTER_RESERVE_MM;

export function getPageDimensionsMm(pageSize: PageSizeId): {
  readonly widthMm: number;
  readonly heightMm: number;
} {
  return PAGE_SIZES_MM[pageSize];
}

/**
 * Rigidly transforms a piece-local 2D point (mm) into sheet coordinates (mm, top-left origin).
 * rotationDeg === 90 performs a clockwise 90 deg rigid rotation: (x, y) -> (piece.heightMm - y, x).
 */
export function transformPiecePointToSheet(pt: Vec2, placement: SheetPlacement): Vec2 {
  if (placement.rotationDeg === 90) {
    return {
      x: placement.offsetMm.x + (placement.piece.heightMm - pt.y),
      y: placement.offsetMm.y + pt.x,
    };
  }
  return {
    x: placement.offsetMm.x + pt.x,
    y: placement.offsetMm.y + pt.y,
  };
}

export function getPlacementSheetBounds(placement: SheetPlacement): AABB2D {
  const placedW =
    placement.rotationDeg === 90 ? placement.piece.heightMm : placement.piece.widthMm;
  const placedH =
    placement.rotationDeg === 90 ? placement.piece.widthMm : placement.piece.heightMm;
  return {
    minX: placement.offsetMm.x,
    minY: placement.offsetMm.y,
    maxX: placement.offsetMm.x + placedW,
    maxY: placement.offsetMm.y + placedH,
  };
}

interface FreeRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly maxX: number;
  readonly maxY: number;
}

function makeFreeRect(x: number, y: number, w: number, h: number): FreeRect {
  return { x, y, w, h, maxX: x + w, maxY: y + h };
}

interface SheetBin {
  readonly pageIndex: number;
  readonly bottomReserveMm: number;
  readonly placements: SheetPlacement[];
  freeRects: FreeRect[];
}

const EPS = 1e-6;

function subtractExclusion(freeRects: readonly FreeRect[], excl: AABB2D): FreeRect[] {
  const untouched: FreeRect[] = [];
  const splitCandidates: FreeRect[] = [];

  for (let i = 0; i < freeRects.length; i++) {
    const r = freeRects[i]!;
    if (
      excl.minX >= r.maxX - EPS ||
      excl.maxX <= r.x + EPS ||
      excl.minY >= r.maxY - EPS ||
      excl.maxY <= r.y + EPS
    ) {
      untouched.push(r);
      continue;
    }

    if (excl.minX > r.x + EPS) {
      const w = excl.minX - r.x;
      if (w > 0.5 && r.h > 0.5) splitCandidates.push(makeFreeRect(r.x, r.y, w, r.h));
    }
    if (excl.maxX < r.maxX - EPS) {
      const w = r.maxX - excl.maxX;
      if (w > 0.5 && r.h > 0.5) splitCandidates.push(makeFreeRect(excl.maxX, r.y, w, r.h));
    }
    if (excl.minY > r.y + EPS) {
      const h = excl.minY - r.y;
      if (r.w > 0.5 && h > 0.5) splitCandidates.push(makeFreeRect(r.x, r.y, r.w, h));
    }
    if (excl.maxY < r.maxY - EPS) {
      const h = r.maxY - excl.maxY;
      if (r.w > 0.5 && h > 0.5) splitCandidates.push(makeFreeRect(r.x, excl.maxY, r.w, h));
    }
  }

  if (splitCandidates.length === 0) {
    return untouched;
  }

  for (let i = 0; i < splitCandidates.length; i++) {
    const a = splitCandidates[i]!;
    let contained = false;

    for (let j = 0; j < untouched.length; j++) {
      const b = untouched[j]!;
      if (
        a.x >= b.x - EPS &&
        a.y >= b.y - EPS &&
        a.maxX <= b.maxX + EPS &&
        a.maxY <= b.maxY + EPS
      ) {
        contained = true;
        break;
      }
    }
    if (contained) continue;

    for (let j = 0; j < splitCandidates.length; j++) {
      if (i === j) continue;
      const b = splitCandidates[j]!;
      if (
        a.x >= b.x - EPS &&
        a.y >= b.y - EPS &&
        a.maxX <= b.maxX + EPS &&
        a.maxY <= b.maxY + EPS
      ) {
        if (
          Math.abs(a.x - b.x) < EPS &&
          Math.abs(a.y - b.y) < EPS &&
          Math.abs(a.w - b.w) < EPS &&
          Math.abs(a.h - b.h) < EPS &&
          j > i
        ) {
          continue;
        }
        contained = true;
        break;
      }
    }

    if (!contained) {
      untouched.push(a);
    }
  }

  return untouched;
}

type PlacementHeuristic = 'top-left' | 'bssf' | 'blsf' | 'baf';

interface CandidateFit {
  readonly rect: FreeRect;
  readonly rotationDeg: 0 | 90;
  readonly placedW: number;
  readonly placedH: number;
  readonly score1: number;
  readonly score2: number;
}

function findBestFitOnBin(
  piece: FlatPiece2D,
  bin: SheetBin,
  heuristic: PlacementHeuristic,
  allowedRotations: readonly (0 | 90)[] = [0, 90],
): CandidateFit | null {
  let best: CandidateFit | null = null;

  for (const rect of bin.freeRects) {
    for (const rotationDeg of allowedRotations) {
      const placedW = rotationDeg === 90 ? piece.heightMm : piece.widthMm;
      const placedH = rotationDeg === 90 ? piece.widthMm : piece.heightMm;

      if (placedW <= rect.w + EPS && placedH <= rect.h + EPS) {
        const remW = rect.w - placedW;
        const remH = rect.h - placedH;
        let score1: number;
        let score2: number;

        if (heuristic === 'top-left') {
          score1 = rect.y;
          score2 = rect.x;
        } else if (heuristic === 'bssf') {
          score1 = Math.min(remW, remH);
          score2 = Math.max(remW, remH);
        } else if (heuristic === 'baf') {
          score1 = rect.w * rect.h - placedW * placedH;
          score2 = Math.min(remW, remH);
        } else {
          score1 = Math.max(remW, remH);
          score2 = Math.min(remW, remH);
        }

        if (
          best === null ||
          score1 < best.score1 - EPS ||
          (Math.abs(score1 - best.score1) <= EPS && score2 < best.score2 - EPS) ||
          (Math.abs(score1 - best.score1) <= EPS &&
            Math.abs(score2 - best.score2) <= EPS &&
            rect.y < best.rect.y - EPS) ||
          (Math.abs(score1 - best.score1) <= EPS &&
            Math.abs(score2 - best.score2) <= EPS &&
            Math.abs(rect.y - best.rect.y) <= EPS &&
            rect.x < best.rect.x - EPS) ||
          (Math.abs(score1 - best.score1) <= EPS &&
            Math.abs(score2 - best.score2) <= EPS &&
            Math.abs(rect.y - best.rect.y) <= EPS &&
            Math.abs(rect.x - best.rect.x) <= EPS &&
            rotationDeg < best.rotationDeg)
        ) {
          best = { rect, rotationDeg, placedW, placedH, score1, score2 };
        }
      }
    }
  }

  return best;
}

function placeIntoBin(piece: FlatPiece2D, fit: CandidateFit, bin: SheetBin, gapMm: number): void {
  const offsetMm: Vec2 = { x: fit.rect.x, y: fit.rect.y };
  bin.placements.push({
    pieceId: piece.id,
    piece,
    offsetMm,
    rotationDeg: fit.rotationDeg,
  });

  bin.freeRects = subtractExclusion(bin.freeRects, {
    minX: offsetMm.x - gapMm,
    minY: offsetMm.y - gapMm,
    maxX: offsetMm.x + fit.placedW + gapMm,
    maxY: offsetMm.y + fit.placedH + gapMm,
  });
}

function runThreeTierTrial(
  anchors: readonly FlatPiece2D[],
  anchorRotation: 0 | 90,
  popups: readonly FlatPiece2D[],
  standees: readonly FlatPiece2D[],
  marginMm: number,
  gapMm: number,
  packW: number,
  packH0: number,
  packHNext: number,
  sheet1StripReserveMm: number,
  sheet2FooterReserveMm: number,
  popupHeuristic: PlacementHeuristic,
  standeeHeuristic: PlacementHeuristic,
): SheetBin[] | null {
  const createNewBin = (pageIndex: number): SheetBin => {
    const reserve = pageIndex === 0 ? sheet1StripReserveMm : sheet2FooterReserveMm;
    const packH = pageIndex === 0 ? packH0 : packHNext;
    return {
      pageIndex,
      bottomReserveMm: reserve,
      placements: [],
      freeRects: [makeFreeRect(marginMm, marginMm, packW, packH)],
    };
  };

  const bins: SheetBin[] = [createNewBin(0)];

  // Tier 0: Anchor stage-base on Sheet 1 with explicit 0° or 90° trial orientation
  for (const anchor of anchors) {
    const fit = findBestFitOnBin(anchor, bins[0]!, 'top-left', [anchorRotation]);
    if (fit !== null) {
      placeIntoBin(anchor, fit, bins[0]!, gapMm);
    } else {
      // Requested orientation doesn't fit on Sheet 1
      return null;
    }
  }

  const packTierPieces = (tierPieces: readonly FlatPiece2D[], heuristic: PlacementHeuristic): void => {
    for (const piece of tierPieces) {
      let placed = false;

      for (const bin of bins) {
        const fit = findBestFitOnBin(piece, bin, heuristic, [0, 90]);
        if (fit !== null) {
          placeIntoBin(piece, fit, bin, gapMm);
          placed = true;
          break;
        }
      }

      if (!placed) {
        const newBin = createNewBin(bins.length);
        bins.push(newBin);
        const fit = findBestFitOnBin(piece, newBin, heuristic, [0, 90]);
        if (fit !== null) {
          placeIntoBin(piece, fit, newBin, gapMm);
        } else {
          // Oversized custom fallback: place on its own sheet with minimum overflow
          const binH = newBin.pageIndex === 0 ? packH0 : packHNext;
          const fit0Overflow =
            Math.max(0, piece.widthMm - packW) + Math.max(0, piece.heightMm - binH);
          const fit90Overflow =
            Math.max(0, piece.heightMm - packW) + Math.max(0, piece.widthMm - binH);
          const rotationDeg: 0 | 90 = fit90Overflow < fit0Overflow ? 90 : 0;
          newBin.placements.push({
            pieceId: piece.id,
            piece,
            offsetMm: { x: marginMm, y: marginMm },
            rotationDeg,
          });
          newBin.freeRects = [];
        }
      }
    }
  };

  // Tier 1: Pop-up mechanisms
  packTierPieces(popups, popupHeuristic);

  // Tier 2: Opportunistically pack A-frame standees into leftover Sheet 1 free rects before opening Sheet 2
  packTierPieces(standees, standeeHeuristic);

  return bins;
}

function sortOrderings(pieces: readonly FlatPiece2D[]): readonly (readonly FlatPiece2D[])[] {
  if (pieces.length <= 1) return [pieces];
  const indexed = pieces.map((piece, idx) => ({ piece, idx }));

  const byMaxSide = [...indexed]
    .sort((a, b) => {
      const maxA = Math.max(a.piece.widthMm, a.piece.heightMm);
      const maxB = Math.max(b.piece.widthMm, b.piece.heightMm);
      if (Math.abs(maxB - maxA) > EPS) return maxB - maxA;
      const areaA = a.piece.widthMm * a.piece.heightMm;
      const areaB = b.piece.widthMm * b.piece.heightMm;
      if (Math.abs(areaB - areaA) > EPS) return areaB - areaA;
      return a.idx - b.idx;
    })
    .map((e) => e.piece);

  const byArea = [...indexed]
    .sort((a, b) => {
      const areaA = a.piece.widthMm * a.piece.heightMm;
      const areaB = b.piece.widthMm * b.piece.heightMm;
      if (Math.abs(areaB - areaA) > EPS) return areaB - areaA;
      const maxA = Math.max(a.piece.widthMm, a.piece.heightMm);
      const maxB = Math.max(b.piece.widthMm, b.piece.heightMm);
      if (Math.abs(maxB - maxA) > EPS) return maxB - maxA;
      return a.idx - b.idx;
    })
    .map((e) => e.piece);

  const byPerimeter = [...indexed]
    .sort((a, b) => {
      const pA = a.piece.widthMm + a.piece.heightMm;
      const pB = b.piece.widthMm + b.piece.heightMm;
      if (Math.abs(pB - pA) > EPS) return pB - pA;
      return a.idx - b.idx;
    })
    .map((e) => e.piece);

  const byHeight = [...indexed]
    .sort((a, b) => {
      if (Math.abs(b.piece.heightMm - a.piece.heightMm) > EPS) {
        return b.piece.heightMm - a.piece.heightMm;
      }
      if (Math.abs(b.piece.widthMm - a.piece.widthMm) > EPS) {
        return b.piece.widthMm - a.piece.widthMm;
      }
      return a.idx - b.idx;
    })
    .map((e) => e.piece);

  return [byMaxSide, byArea, byPerimeter, byHeight];
}

function measureBinsMaxY(bins: readonly SheetBin[]): number {
  const last = bins[bins.length - 1];
  if (!last || last.placements.length === 0) return 0;
  let maxY = 0;
  for (const p of last.placements) {
    const b = getPlacementSheetBounds(p);
    if (b.maxY > maxY) maxY = b.maxY;
  }
  return maxY;
}

/**
 * 3-Tier Maximal-Rectangles 0°/90° Bin-Packer:
 * - Tier 0: Anchors `stage-base` on Sheet 1 (testing both 0° and 90°).
 * - Tier 1: Packs pop-up pieces across multi-heuristic trials (`top-left`, `bssf`, `blsf`).
 * - Tier 2: Opportunistically packs A-frame standees into leftover Sheet 1 free rectangles
 *   before opening Sheet 2.
 */
export function packPiecesToSheets(
  pieces: readonly FlatPiece2D[],
  options: {
    readonly pageSize: PageSizeId;
    readonly marginMm: number;
    readonly gapMm?: number;
    readonly sheet1StripReserveMm?: number;
    readonly sheet2FooterReserveMm?: number;
  },
): readonly PageSheetLayout[] {
  const { widthMm: pageWidthMm, heightMm: pageHeightMm } = getPageDimensionsMm(options.pageSize);
  const marginMm = options.marginMm;
  const gapMm = options.gapMm ?? INTER_PIECE_GAP_MM;
  const sheet1StripReserveMm = options.sheet1StripReserveMm ?? SHEET1_STRIP_RESERVE_MM;
  const sheet2FooterReserveMm = options.sheet2FooterReserveMm ?? SHEET2_FOOTER_RESERVE_MM;

  const packW = Math.max(10, pageWidthMm - 2 * marginMm);
  const packH0 = Math.max(10, pageHeightMm - 2 * marginMm - sheet1StripReserveMm);
  const packHNext = Math.max(10, pageHeightMm - 2 * marginMm - sheet2FooterReserveMm);

  if (pieces.length === 0) {
    return [
      {
        pageIndex: 0,
        pageSize: options.pageSize,
        pageWidthMm,
        pageHeightMm,
        marginMm,
        bottomReserveMm: sheet1StripReserveMm,
        placements: [],
      },
    ];
  }

  const anchors = pieces.filter((p) => p.kind === 'stage-base');
  const popups = pieces.filter((p) => p.kind === 'popup');
  const standees = pieces.filter((p) => p.kind === 'standee');

  const popupOrders = sortOrderings(popups);
  const standeeOrders = sortOrderings(standees);
  const standeePrimary = standeeOrders[0] ?? standees;

  const anchorRotations: readonly (0 | 90)[] = anchors.length > 0 ? [0, 90] : [0];
  const heuristics: readonly PlacementHeuristic[] = ['top-left', 'bssf', 'blsf'];

  let bestBins: SheetBin[] | null = null;
  let bestAnchorRot: 0 | 90 = 0;

  const isBetter = (cand: SheetBin[], candRot: 0 | 90): boolean => {
    if (bestBins === null) return true;
    if (cand.length !== bestBins.length) return cand.length < bestBins.length;
    const candSheet1Count = cand[0]?.placements.length ?? 0;
    const bestSheet1Count = bestBins[0]?.placements.length ?? 0;
    if (candSheet1Count !== bestSheet1Count) return candSheet1Count > bestSheet1Count;
    if (candRot !== bestAnchorRot) return candRot < bestAnchorRot;
    return measureBinsMaxY(cand) < measureBinsMaxY(bestBins) - EPS;
  };

  for (const anchorRot of anchorRotations) {
    for (const order of popupOrders) {
      for (const heuristic of heuristics) {
        const cand = runThreeTierTrial(
          anchors,
          anchorRot,
          order,
          standeePrimary,
          marginMm,
          gapMm,
          packW,
          packH0,
          packHNext,
          sheet1StripReserveMm,
          sheet2FooterReserveMm,
          heuristic,
          heuristic,
        );
        if (cand !== null && isBetter(cand, anchorRot)) {
          bestBins = cand;
          bestAnchorRot = anchorRot;
        }
        // Also try pairing popup heuristic with bssf for standees (great for tight strips!)
        if (standees.length > 0 && heuristic !== 'bssf') {
          const candBssf = runThreeTierTrial(
            anchors,
            anchorRot,
            order,
            standeePrimary,
            marginMm,
            gapMm,
            packW,
            packH0,
            packHNext,
            sheet1StripReserveMm,
            sheet2FooterReserveMm,
            heuristic,
            'bssf',
          );
          if (candBssf !== null && isBetter(candBssf, anchorRot)) {
            bestBins = candBssf;
            bestAnchorRot = anchorRot;
          }
        }
      }
    }
  }

  // If strict popup-before-standee tiers spilled past 1 sheet, also try unified largest-first
  // and standees-first packing with Best Area Fit so tiny topper pieces never fragment tight
  // US Letter sheets.
  if (standees.length > 0 && popups.length > 0 && (bestBins === null || bestBins.length > 1)) {
    const extraHeuristics: readonly PlacementHeuristic[] = ['bssf', 'baf', 'blsf', 'top-left'];
    const unifiedOrders = [
      ...sortOrderings([...popups, ...standees]),
      ...popupOrders.map((po) => [...standeePrimary, ...po]),
    ];
    for (const anchorRot of anchorRotations) {
      for (const order of unifiedOrders) {
        for (const heuristic of extraHeuristics) {
          const cand = runThreeTierTrial(
            anchors,
            anchorRot,
            order,
            [],
            marginMm,
            gapMm,
            packW,
            packH0,
            packHNext,
            sheet1StripReserveMm,
            sheet2FooterReserveMm,
            heuristic,
            heuristic,
          );
          if (cand !== null && isBetter(cand, anchorRot)) {
            bestBins = cand;
            bestAnchorRot = anchorRot;
          }
        }
      }
    }
  }

  // If greedy heuristics spilled past 1 sheet on a compact scene (<= 12 non-base pieces),
  // run a fast deterministic bounded DFS (<= 600 nodes, < 2 ms) to find an exact 1-sheet fit.
  if (bestBins === null || bestBins.length > 1) {
    const nonAnchors = [...popups, ...standees];
    if (nonAnchors.length > 0 && nonAnchors.length <= 12) {
      const searchOrders = sortOrderings(nonAnchors);
      const trySingleSheetDfs = (
        anchorRot: 0 | 90,
        ordered: readonly FlatPiece2D[],
      ): SheetBin | null => {
        const rootBin: SheetBin = {
          pageIndex: 0,
          bottomReserveMm: sheet1StripReserveMm,
          placements: [],
          freeRects: [makeFreeRect(marginMm, marginMm, packW, packH0)],
        };
        for (const anchor of anchors) {
          const fit = findBestFitOnBin(anchor, rootBin, 'top-left', [anchorRotationOr(anchorRot)]);
          if (!fit) return null;
          placeIntoBin(anchor, fit, rootBin, gapMm);
        }

        let nodesLeft = 600;
        const dfs = (bin: SheetBin, idx: number): SheetBin | null => {
          if (idx >= ordered.length) return bin;
          if (nodesLeft <= 0) return null;
          nodesLeft -= 1;

          const piece = ordered[idx]!;
          const cands: CandidateFit[] = [];
          const seenPos = new Set<string>();
          for (const rect of bin.freeRects) {
            for (const rotationDeg of [0, 90] as const) {
              const placedW = rotationDeg === 90 ? piece.heightMm : piece.widthMm;
              const placedH = rotationDeg === 90 ? piece.widthMm : piece.heightMm;
              if (placedW <= rect.w + EPS && placedH <= rect.h + EPS) {
                const key = `${Math.round(rect.x * 10)}:${Math.round(rect.y * 10)}:${rotationDeg}`;
                if (seenPos.has(key)) continue;
                seenPos.add(key);
                const remW = rect.w - placedW;
                const remH = rect.h - placedH;
                cands.push({
                  rect,
                  rotationDeg,
                  placedW,
                  placedH,
                  score1: Math.min(remW, remH),
                  score2: Math.max(remW, remH),
                });
              }
            }
          }
          if (cands.length === 0) return null;
          cands.sort((a, b) =>
            Math.abs(a.score1 - b.score1) > EPS
              ? a.score1 - b.score1
              : Math.abs(a.score2 - b.score2) > EPS
                ? a.score2 - b.score2
                : Math.abs(a.rect.y - b.rect.y) > EPS
                  ? a.rect.y - b.rect.y
                  : a.rect.x - b.rect.x,
          );

          const branchLimit = Math.min(4, cands.length);
          for (let b = 0; b < branchLimit; b += 1) {
            const fit = cands[b]!;
            const nextBin: SheetBin = {
              pageIndex: 0,
              bottomReserveMm: sheet1StripReserveMm,
              placements: [...bin.placements],
              freeRects: bin.freeRects,
            };
            placeIntoBin(piece, fit, nextBin, gapMm);
            const solved = dfs(nextBin, idx + 1);
            if (solved) return solved;
          }
          return null;
        };

        return dfs(rootBin, 0);
      };

      const anchorRotationOr = (r: 0 | 90): 0 | 90 => r;
      for (const anchorRot of anchorRotations) {
        for (const order of searchOrders) {
          const solved = trySingleSheetDfs(anchorRot, order);
          if (solved !== null && isBetter([solved], anchorRot)) {
            bestBins = [solved];
            bestAnchorRot = anchorRot;
            break;
          }
        }
        if (bestBins !== null && bestBins.length === 1) break;
      }
    }
  }

  // Fallback if oversized stage-base didn't fit in either 0° or 90° on Sheet 1
  if (bestBins === null) {
    const fallbackBin: SheetBin = {
      pageIndex: 0,
      bottomReserveMm: sheet1StripReserveMm,
      placements: [],
      freeRects: [],
    };
    const restBins: SheetBin[] = [fallbackBin];
    for (const anchor of anchors) {
      const fit0Overflow =
        Math.max(0, anchor.widthMm - packW) + Math.max(0, anchor.heightMm - packH0);
      const fit90Overflow =
        Math.max(0, anchor.heightMm - packW) + Math.max(0, anchor.widthMm - packH0);
      const rot: 0 | 90 = fit90Overflow < fit0Overflow ? 90 : 0;
      fallbackBin.placements.push({
        pieceId: anchor.id,
        piece: anchor,
        offsetMm: { x: marginMm, y: marginMm },
        rotationDeg: rot,
      });
    }
    const restLayout = packPiecesToSheets([...popups, ...standees], {
      pageSize: options.pageSize,
      marginMm,
      gapMm,
      sheet1StripReserveMm: sheet2FooterReserveMm,
      sheet2FooterReserveMm,
    });
    for (const s of restLayout) {
      if (s.placements.length > 0) {
        restBins.push({
          pageIndex: restBins.length,
          bottomReserveMm: sheet2FooterReserveMm,
          placements: [...s.placements],
          freeRects: [],
        });
      }
    }
    bestBins = restBins;
  }

  return bestBins.map((bin) => ({
    pageIndex: bin.pageIndex,
    pageSize: options.pageSize,
    pageWidthMm,
    pageHeightMm,
    marginMm,
    bottomReserveMm: bin.bottomReserveMm,
    placements: bin.placements,
  }));
}
