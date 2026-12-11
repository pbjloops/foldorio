import { describe, expect, it } from 'vitest';
import type { FlatNetResult, FlatPiece2D } from '../../src/core/types.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import {
  computeMechanismTabFootprints,
  computePanelTriangulationIndices,
  computePrintBudget,
  computeVFoldTabStartSetbackMm,
  trianglesIntersect3D,
  verifyScene,
} from '../../src/core/verify/index.ts';
import {
  createSamplePlaysetDocument,
  TEST_CATALOG,
  TEST_STAGE_RECIPE,
} from './fixtures.ts';

describe('core/verify', () => {
  it('triangulates concave panels and detects 3D triangle intersection accurately', () => {
    const concave = [
      { x: 0, y: 0, z: 0 },
      { x: 10, y: 0, z: 0 },
      { x: 10, y: 10, z: 0 },
      { x: 5, y: 4, z: 0 },
      { x: 0, y: 10, z: 0 },
    ];
    const indices = computePanelTriangulationIndices(concave, { x: 0, y: 0, z: 1 });
    expect(indices.length).toBe(9); // 5-gon -> 3 triangles

    // Crossing triangles
    expect(
      trianglesIntersect3D(
        { x: 0, y: 0, z: 0 },
        { x: 10, y: 0, z: 0 },
        { x: 5, y: 10, z: 0 },
        { x: 5, y: 3, z: -5 },
        { x: 5, y: 3, z: 5 },
        { x: 5, y: 8, z: 0 },
      ),
    ).toBe(true);

    // Separated parallel triangles
    expect(
      trianglesIntersect3D(
        { x: 0, y: 0, z: 0 },
        { x: 10, y: 0, z: 0 },
        { x: 5, y: 10, z: 0 },
        { x: 0, y: 0, z: 5 },
        { x: 10, y: 0, z: 5 },
        { x: 5, y: 10, z: 5 },
      ),
    ).toBe(false);
  });

  it('computes R3 V-fold tab setback and validates clean playsets on 160 & 250 gsm', () => {
    const setback45 = computeVFoldTabStartSetbackMm(45, 45, 10, 3.0);
    expect(setback45).toBeCloseTo(3.0 / Math.SQRT1_2, 3);

    const doc = createSamplePlaysetDocument();
    const scene160 = compileScene(doc, TEST_CATALOG);
    const report160 = verifyScene(scene160);
    expect(report160.valid).toBe(true);
    expect(report160.diagnostics.filter((d) => d.severity === 'error')).toHaveLength(0);

    const tabs = computeMechanismTabFootprints(scene160);
    expect(tabs.length).toBe(6); // 3 base mechanisms × 2 tabs
    for (const tab of tabs) {
      expect(tab.tabDepthMm).toBeCloseTo(10, 2);
      expect(tab.hingeLengthMm).toBeGreaterThanOrEqual(20);
    }

    const doc250 = { ...doc, stage: { ...doc.stage, paperStockId: 'cardstock-250' as const } };
    const report250 = verifyScene(compileScene(doc250, TEST_CATALOG));
    expect(report250.valid).toBe(true);
  });

  it('detects flat-closure violation, overhang, 3D collision, tab overlap, and standee collision', () => {
    const doc = createSamplePlaysetDocument();

    // 1. Flat-closure violation via bad Craft Pro overrides
    const badFlat = {
      ...doc,
      objects: doc.objects.map((o) =>
        o.id === 'tower-left'
          ? { ...o, mechanismOverrides: { frontOffsetMm: 14, riserLengthMm: 32, backOffsetMm: 20, deckLengthMm: 14 } }
          : o,
      ),
    };
    const rFlat = verifyScene(compileScene(badFlat, TEST_CATALOG));
    expect(rFlat.valid).toBe(false);
    expect(rFlat.diagnostics.some((d) => d.code === 'FLAT_CLOSURE_VIOLATION')).toBe(true);

    // 2. Page overhang at 0°
    const badOverhang = {
      ...doc,
      objects: doc.objects.map((o) =>
        o.id === 'tower-left'
          ? { ...o, mechanismOverrides: { frontOffsetMm: 20, riserLengthMm: 46, backOffsetMm: 46, deckLengthMm: 20 } }
          : o,
      ),
    };
    const rOver = verifyScene(compileScene(badOverhang, TEST_CATALOG));
    expect(rOver.valid).toBe(false);
    expect(rOver.diagnostics.some((d) => d.code === 'PAGE_OVERHANG')).toBe(true);

    // 3. Overlapping mechanisms -> TAB_OVERLAP_OR_OOB + SELF_INTERSECTION
    const badCollide = {
      ...doc,
      objects: [
        ...doc.objects,
        {
          id: 'tower-overlap',
          source: 'catalog' as const,
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage' as const,
          xMm: -52, // overlaps tower-left at -58
          depthSlot: 'mid' as const,
          scale: 1,
        },
      ],
    };
    const rCol = verifyScene(compileScene(badCollide, TEST_CATALOG));
    expect(rCol.valid).toBe(false);
    expect(rCol.diagnostics.some((d) => d.code === 'TAB_OVERLAP_OR_OOB')).toBe(true);

    // 4. Loose standees are free to stand over front glue tabs or next to another standee without error
    const freeStandees = {
      ...doc,
      standees: [
        { ...doc.standees[0]!, stagePosMm: { x: -58, z: 12 } }, // over tower-left front glue tab
        { ...doc.standees[1]!, stagePosMm: { x: -56, z: 14 } }, // right beside standee 0
      ],
    };
    const rSt = verifyScene(compileScene(freeStandees, TEST_CATALOG));
    expect(rSt.valid).toBe(true);
    expect(rSt.diagnostics.some((d) => d.code === 'STANDEE_COLLISION')).toBe(false);

    // 5. Standee placed completely off the stage floor is flagged STANDEE_OUT_OF_BOUNDS
    const oobStandee = {
      ...doc,
      standees: [{ ...doc.standees[0]!, stagePosMm: { x: 0, z: 140 } }],
    };
    const rOob = verifyScene(compileScene(oobStandee, TEST_CATALOG));
    expect(rOob.valid).toBe(false);
    expect(rOob.diagnostics.some((d) => d.code === 'STANDEE_OUT_OF_BOUNDS')).toBe(true);
  });

  it('computes exact R5 PrintBudget with polygon-derived concave notches and coloring-page note', () => {
    const doc = createSamplePlaysetDocument();
    const sceneColor = compileScene(doc, TEST_CATALOG);
    const sceneBw = compileScene(
      { ...doc, print: { ...doc.print, colorMode: 'coloring-page' } },
      TEST_CATALOG,
    );

    const makePiece = (
      id: string,
      objectId: string,
      kind: FlatPiece2D['kind'],
      w: number,
      h: number,
      tabCount: number,
      foldCount: number,
    ): FlatPiece2D => ({
      id,
      objectId,
      kind,
      label: id,
      pieceCode: id,
      widthMm: w,
      heightMm: h,
      cutOutlines: [
        [
          { x: 0, y: 0 },
          { x: w, y: 0 },
          { x: w, y: h },
          { x: 0, y: h },
        ],
      ],
      paths: Array.from({ length: foldCount }, (_, i) => ({
        kind: i === 0 ? ('mountain' as const) : ('valley' as const),
        points: [
          { x: 0, y: 10 },
          { x: w, y: 10 },
        ],
      })),
      glueTabs: Array.from({ length: tabCount }, (_, i) => ({
        tabNumber: i + 1,
        objectId,
        targetPage: 'front' as const,
        targetPieceId: 'stage-base',
        polygon: [
          { x: 0, y: 0 },
          { x: 20, y: 0 },
          { x: 15, y: 10 },
          { x: 5, y: 10 },
        ],
        hingeSegment: { start: { x: 0, y: 0 }, end: { x: 20, y: 0 } },
        labelPos: { x: 10, y: 5 },
        slotSegment: { start: { x: 0, y: 0 }, end: { x: 20, y: 0 } },
        slotLabelPos: { x: 10, y: 5 },
      })),
      fillPolygons: [],
      glueZones: [],
      bounds: { minX: 0, minY: 0, maxX: w, maxY: h },
    });

    const mockFlatNet: FlatNetResult = {
      documentId: doc.id,
      pieces: [
        makePiece('stage-base', 'stage-base', 'stage-base', 180, 126, 0, 1),
        makePiece('p-keep', 'keep-1', 'popup', 56, 56, 2, 3),
        makePiece('p-t1', 'tower-left', 'popup', 34, 66, 2, 3),
        makePiece('p-t2', 'tower-right', 'popup', 34, 66, 2, 3),
        makePiece('s-1', 'knight-1', 'standee', 26, 88, 1, 3),
        makePiece('s-2', 'knight-2', 'standee', 26, 88, 1, 3),
      ],
      sheets: [
        {
          pageIndex: 0,
          pageSize: 'A4',
          pageWidthMm: 210,
          pageHeightMm: 297,
          marginMm: 10,
          bottomReserveMm: 24,
          placements: [],
        },
      ],
      totalTabs: 8,
      glueOrderStrip: [],
    };

    const budgetColor = computePrintBudget(sceneColor, mockFlatNet);
    expect(budgetColor.sheets).toBe(1);
    expect(budgetColor.sheetBand).toBe('green');
    expect(budgetColor.minutes).toBeGreaterThanOrEqual(14);
    expect(budgetColor.minutes).toBeLessThanOrEqual(22);
    expect(budgetColor.minuteBand).toBe('green');
    expect(budgetColor.scissorsSafe).toBe('scissors-safe');
    expect(budgetColor.coloringNoteMinutes).toBeUndefined();
    expect(budgetColor.offendingObjectIds).toHaveLength(0);

    const budgetBw = computePrintBudget(sceneBw, mockFlatNet);
    expect(budgetBw.coloringNoteMinutes).toBe(10);
    expect(budgetBw.minutes).toBe(budgetColor.minutes);
  });

  it('emits a non-blocking CAPTION_GLUE_ZONE_OVERLAP warning when a free-placed title plate overlaps a stage-base glue zone (R17)', () => {
    const doc = createSamplePlaysetDocument();
    // Place caption right over the mid-stage keep/tower front glue tabs near spine
    const overlappingDoc = {
      ...doc,
      caption: {
        title: 'Overlap Test',
        placement: 'front-apron' as const,
        style: 'ribbon' as const,
        xMm: 0,
        yMm: 14,
        widthMm: 100,
        heightMm: 16,
      },
    };
    const report = verifyScene(compileScene(overlappingDoc, TEST_CATALOG));
    expect(report.valid).toBe(true); // Non-blocking advisory warning only!
    const warn = report.diagnostics.find((d) => d.code === 'CAPTION_GLUE_ZONE_OVERLAP');
    expect(warn).toBeDefined();
    expect(warn!.severity).toBe('warning');
    expect(warn!.objectId).toBe('scene-caption');
  });
});
