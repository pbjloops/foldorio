import { describe, expect, it } from 'vitest';
import type { CustomAssetSpec, FoldorioDocument, Polygon2D } from '../../src/core/types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../../src/core/types.ts';
import {
  customAssetToRecipe,
  smoothContourToScissorsSafe,
  validateCustomAsset,
} from '../../src/core/custom/index.ts';
import {
  createBlankStageDocument,
  parseDocument,
  serializeDocument,
  validateDocumentSchema,
} from '../../src/core/model/index.ts';
import {
  compileScene,
  listSnapZones,
  solveSnapPlacement,
} from '../../src/core/snap/index.ts';
import { solveStagePose } from '../../src/core/kinematics/index.ts';
import { computePrintBudget, verifyScene } from '../../src/core/verify/index.ts';
import { unfoldScene } from '../../src/core/unfold/index.ts';
import {
  measureMinConcaveOpeningMm,
  measureMinPolygonFeatureWidthMm,
  vec3Cross,
  vec3Dot,
  vec3Sub,
} from '../../src/core/geometry/index.ts';
import { TEST_CATALOG } from './fixtures.ts';

const SAMPLE_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const SAMPLE_JPEG_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAEBAQ==';

function makeSmoothedCustomStandeeAsset(id = 'custom-cat'): CustomAssetSpec {
  // Raw contour with a narrow 3 mm side notch and a skinny 2 mm top spike
  const rawOutline: Polygon2D = [
    { x: 0, y: 0 },
    { x: 28, y: 0 },
    { x: 28, y: 16 },
    { x: 20, y: 18 }, // narrow 3 mm notch
    { x: 28, y: 19 },
    { x: 26, y: 34 },
    { x: 15, y: 40 }, // 2 mm needle spike at top
    { x: 13, y: 40 },
    { x: 2, y: 34 },
    { x: 0, y: 16 },
  ];
  const smoothed = smoothContourToScissorsSafe(rawOutline, {
    targetPrimitive: 'standee',
    widthMm: 28,
    heightMm: 40,
  });
  return {
    id,
    name: 'Hero Cat',
    nameDe: 'Heldenkatze',
    kind: 'drawing',
    targetPrimitive: 'standee',
    outlineMm: smoothed.outlineMm,
    widthMm: smoothed.widthMm,
    heightMm: smoothed.heightMm,
    topBridgeWidthMm: smoothed.topBridgeWidthMm,
    colorImageDataUrl: SAMPLE_PNG_DATA_URL,
    bwOutlineDataUrl: SAMPLE_PNG_DATA_URL,
    vectorStrokes: [
      {
        points: [
          { x: 8, y: 10 },
          { x: 14, y: 28 },
          { x: 20, y: 10 },
        ],
        color: '#C84B31',
        widthMm: 1.2,
      },
    ],
  };
}

function makeSmoothedCustomStageAsset(id = 'custom-tree'): CustomAssetSpec {
  const rawOutline: Polygon2D = [
    { x: 0, y: 0 },
    { x: 36, y: 0 },
    { x: 34, y: 14 },
    { x: 26, y: 16 },
    { x: 34, y: 18 },
    { x: 30, y: 30 },
    { x: 19, y: 34 },
    { x: 17, y: 34 },
    { x: 6, y: 30 },
    { x: 2, y: 14 },
  ];
  const smoothed = smoothContourToScissorsSafe(rawOutline, {
    targetPrimitive: 'parallel-stage',
    widthMm: 36,
    heightMm: 34,
  });
  return {
    id,
    name: 'Magic Tree',
    nameDe: 'Zauberbaum',
    kind: 'image',
    targetPrimitive: 'parallel-stage',
    outlineMm: smoothed.outlineMm,
    widthMm: smoothed.widthMm,
    heightMm: smoothed.heightMm,
    depthMm: 14,
    colorImageDataUrl: SAMPLE_JPEG_DATA_URL,
    bwOutlineDataUrl: SAMPLE_PNG_DATA_URL,
  };
}

describe('Custom Cutout Contour Smoothing & Validation (Wave 2)', () => {
  it('smooths thin spikes and narrow <8mm notches into scissors-safe standee silhouette with flat base & >=12mm top bridge', () => {
    const rawWithSpikesAndNotch: Polygon2D = [
      { x: 3, y: 2 },
      { x: 25, y: 2 },
      { x: 28, y: 12 },
      { x: 18, y: 14 }, // narrow deep concave slot (< 8 mm)
      { x: 28, y: 16 },
      { x: 27, y: 30 },
      { x: 15, y: 42 }, // 2 mm razor spike at top
      { x: 13, y: 42 },
      { x: 1, y: 30 },
      { x: 0, y: 12 },
    ];

    const res = smoothContourToScissorsSafe(rawWithSpikesAndNotch, {
      targetPrimitive: 'standee',
      widthMm: 28,
      heightMm: 42,
    });

    expect(res.scissorsSafe).toBe(true);
    expect(res.wasSmoothed).toBe(true);
    expect(res.minFeatureWidthMm).toBeGreaterThanOrEqual(SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM - 0.05);
    expect(res.topBridgeWidthMm).toBeDefined();
    expect(res.topBridgeWidthMm!).toBeGreaterThanOrEqual(SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM);

    // Verify flat full-width base at y = 0
    const basePts = res.outlineMm.filter((p) => Math.abs(p.y) <= 0.1);
    expect(basePts.some((p) => Math.abs(p.x) <= 0.1)).toBe(true);
    expect(basePts.some((p) => Math.abs(p.x - 28) <= 0.1)).toBe(true);

    // Verify centered flat top bridge at y = 42
    const topPts = res.outlineMm.filter((p) => Math.abs(p.y - 42) <= 0.1);
    expect(topPts.length).toBeGreaterThanOrEqual(2);
    const minTopX = Math.min(...topPts.map((p) => p.x));
    const maxTopX = Math.max(...topPts.map((p) => p.x));
    expect(maxTopX - minTopX).toBeGreaterThanOrEqual(12 - 0.05);
    expect(Math.abs((minTopX + maxTopX) * 0.5 - 14)).toBeLessThanOrEqual(0.2);

    // Verify direct geometry measurements match R3
    expect(measureMinPolygonFeatureWidthMm(res.outlineMm)).toBeGreaterThanOrEqual(6.0 - 0.05);
    const concave = measureMinConcaveOpeningMm(res.outlineMm);
    expect(concave.minWidthMm).toBeGreaterThanOrEqual(8.0 - 0.05);
    expect(concave.minAngleDeg).toBeGreaterThanOrEqual(60 - 0.5);
  });

  it('smooths parallel-stage contour with flat base and >= 14 mm & >= 50% ridge bridge shoulders', () => {
    const rawTower: Polygon2D = [
      { x: 0, y: 0 },
      { x: 40, y: 0 },
      { x: 38, y: 20 },
      { x: 22, y: 36 },
      { x: 18, y: 36 },
      { x: 2, y: 20 },
    ];
    const res = smoothContourToScissorsSafe(rawTower, {
      targetPrimitive: 'parallel-stage',
      widthMm: 40,
      heightMm: 36,
    });

    expect(res.scissorsSafe).toBe(true);
    expect(res.minFeatureWidthMm).toBeGreaterThanOrEqual(6.0 - 0.05);
    const topPts = res.outlineMm.filter((p) => Math.abs(p.y - 36) <= 0.1);
    const topW = Math.max(...topPts.map((p) => p.x)) - Math.min(...topPts.map((p) => p.x));
    expect(topW).toBeGreaterThanOrEqual(20 - 0.05); // >= 50% of 40 mm AND >= 14 mm
  });

  it('validateCustomAsset accepts valid assets and rejects narrow standee bridges, bad URLs & oversized payloads', () => {
    const validStandee = makeSmoothedCustomStandeeAsset();
    const validRes = validateCustomAsset(validStandee);
    expect(validRes.valid).toBe(true);
    expect(validRes.scissorsSafe).toBe(true);
    expect(validRes.errors).toHaveLength(0);

    // Narrow standee top bridge (< 12 mm)
    const badBridge: CustomAssetSpec = {
      ...validStandee,
      topBridgeWidthMm: 6,
      outlineMm: [
        { x: 0, y: 0 },
        { x: 28, y: 0 },
        { x: 17, y: 40 },
        { x: 11, y: 40 },
      ],
    };
    const badBridgeRes = validateCustomAsset(badBridge);
    expect(badBridgeRes.valid).toBe(false);
    expect(badBridgeRes.errors.some((e) => e.toLowerCase().includes('bridge'))).toBe(true);

    // Invalid data URL scheme (no external URLs or SVG scripts)
    const badUrlRes = validateCustomAsset({
      ...validStandee,
      colorImageDataUrl: 'https://example.com/cat.png',
    });
    expect(badUrlRes.valid).toBe(false);

    // Oversized data URL (> CUSTOM_ASSET_MAX_DATA_URL_BYTES)
    const oversizedUrl = `data:image/png;base64,${'A'.repeat(SCISSORS_SAFE_CONSTANTS.CUSTOM_ASSET_MAX_DATA_URL_BYTES + 16)}`;
    const oversizedRes = validateCustomAsset({
      ...validStandee,
      colorImageDataUrl: oversizedUrl,
    });
    expect(oversizedRes.valid).toBe(false);
  });
});

describe('Document Schema, Snap, Kinematics & Verification with Custom Assets', () => {
  it('round-trips FoldorioDocument with customAssets deterministically and stays backward-compatible with Wave 1', () => {
    const wave1Doc = createBlankStageDocument({ title: 'Wave 1 World' });
    expect(validateDocumentSchema(wave1Doc).valid).toBe(true);
    expect(parseDocument(serializeDocument(wave1Doc)).customAssets).toBeUndefined();

    const standeeAsset = makeSmoothedCustomStandeeAsset();
    const stageAsset = makeSmoothedCustomStageAsset();
    const wave2Doc: FoldorioDocument = {
      ...wave1Doc,
      customAssets: [standeeAsset, stageAsset],
      objects: [
        {
          id: 'obj-custom-tree',
          source: 'custom',
          recipeId: stageAsset.id,
          zone: 'mid-stage',
          xMm: -30,
          depthSlot: 'mid',
          scale: 1,
          flipX: true,
        },
      ],
      standees: [
        {
          id: 'st-custom-cat',
          source: 'custom',
          recipeId: standeeAsset.id,
          baseKind: 'a-frame',
          stagePosMm: { x: 25, z: 40 },
          yawDeg: 0,
          scale: 1,
        },
      ],
    };

    const schemaCheck = validateDocumentSchema(wave2Doc);
    expect(schemaCheck.errors).toEqual([]);
    expect(schemaCheck.valid).toBe(true);

    const json1 = serializeDocument(wave2Doc);
    const parsed = parseDocument(json1);
    const json2 = serializeDocument(parsed);
    expect(json2).toBe(json1);
    expect(parsed.customAssets).toHaveLength(2);
    expect(parsed.customAssets![0]!.vectorStrokes).toHaveLength(1);
  });

  it('compiles, snap-places, solves 3D SolvedCustomArtwork3D quads, and verifies custom standees & parallel stages', () => {
    const standeeAsset = makeSmoothedCustomStandeeAsset();
    const stageAsset = makeSmoothedCustomStageAsset();
    const blank = createBlankStageDocument({ title: 'Custom World' });
    const docWithAssets: FoldorioDocument = {
      ...blank,
      customAssets: [standeeAsset, stageAsset],
    };

    // Snap solver & listSnapZones with custom recipes
    const stageRecipe = customAssetToRecipe(stageAsset);
    const standeeRecipe = customAssetToRecipe(standeeAsset);

    const stageZones = listSnapZones(docWithAssets, stageRecipe, TEST_CATALOG);
    expect(stageZones.some((z) => z.valid)).toBe(true);

    const stageSnap = solveSnapPlacement(docWithAssets, stageRecipe, { x: -30, z: 16 }, TEST_CATALOG);
    expect(stageSnap.valid).toBe(true);
    expect(stageSnap.placedObject).toBeDefined();
    expect(stageSnap.placedObject!.source).toBe('custom');

    const docWithStage: FoldorioDocument = {
      ...docWithAssets,
      objects: [{ ...stageSnap.placedObject!, flipX: true }],
    };

    const standeeSnap = solveSnapPlacement(docWithStage, standeeRecipe, { x: 28, z: 42 }, TEST_CATALOG);
    expect(standeeSnap.valid).toBe(true);
    expect(standeeSnap.standee).toBeDefined();
    expect(standeeSnap.standee!.source).toBe('custom');

    const fullDoc: FoldorioDocument = {
      ...docWithStage,
      standees: [standeeSnap.standee!],
    };

    const compiled = compileScene(fullDoc, TEST_CATALOG);
    expect(compiled.customAssets?.[stageAsset.id]).toBeDefined();
    expect(compiled.customAssets?.[standeeAsset.id]).toBeDefined();
    expect(compiled.mechanisms).toHaveLength(1);
    expect(compiled.mechanisms[0]!.kind).toBe('parallel-stage');
    if (compiled.mechanisms[0]!.kind === 'parallel-stage') {
      expect(compiled.mechanisms[0]!.customAssetId).toBe(stageAsset.id);
      expect(compiled.mechanisms[0]!.flipX).toBe(true);
    }
    expect(compiled.standees).toHaveLength(1);
    expect(compiled.standees[0]!.customAssetId).toBe(standeeAsset.id);

    // 3D Kinematics: check SolvedCustomArtwork3D quads and normals
    const pose90 = solveStagePose(compiled, 90);
    const riserPanel = pose90.mechanisms[0]!.panels.find((p) => p.role === 'stage-riser');
    expect(riserPanel?.customArtwork).toBeDefined();
    expect(riserPanel!.customArtwork!.assetId).toBe(stageAsset.id);
    expect(riserPanel!.customArtwork!.mirrorX).toBe(true);
    expect(riserPanel!.customArtwork!.quad).toHaveLength(4);

    const solvedStandee = pose90.standees[0]!;
    expect(solvedStandee.frontPanel.customArtwork).toBeDefined();
    expect(solvedStandee.frontPanel.customArtwork!.mirrorX).toBe(false);
    expect(solvedStandee.backPanel.customArtwork).toBeDefined();
    expect(solvedStandee.backPanel.customArtwork!.mirrorX).toBe(true);

    // Verify backPanel customArtwork quad is outward-facing CCW aligned with backNormal
    const [bBL, bBR, , bTL] = solvedStandee.backPanel.customArtwork!.quad;
    const backQuadCross = vec3Cross(vec3Sub(bBR, bBL), vec3Sub(bTL, bBL));
    expect(vec3Dot(backQuadCross, solvedStandee.backPanel.normal)).toBeGreaterThan(0);

    // Verification & Print Budget
    const report = verifyScene(compiled);
    expect(report.diagnostics.filter((d) => d.severity === 'error')).toEqual([]);
    expect(report.valid).toBe(true);

    const flatNet = unfoldScene(compiled);
    const budget = computePrintBudget(compiled, flatNet, report);
    expect(budget.cutPieceCount).toBe(3); // stage-base + custom stage + custom standee
    expect(budget.scissorsSafe).toBe('scissors-safe');
    expect(budget.sheets).toBe(1);
  });

  it('flags CUSTOM_ASSET_MISSING and CUSTOM_ASSET_INVALID in verifyScene', () => {
    const blank = createBlankStageDocument();
    const missingDoc: FoldorioDocument = {
      ...blank,
      standees: [
        {
          id: 'st-missing',
          source: 'custom',
          recipeId: 'non-existent-asset',
          baseKind: 'a-frame',
          stagePosMm: { x: 0, z: 36 },
          yawDeg: 0,
          scale: 1,
        },
      ],
    };
    const missingReport = verifyScene(compileScene(missingDoc, TEST_CATALOG));
    expect(missingReport.valid).toBe(false);
    expect(missingReport.diagnostics.some((d) => d.code === 'CUSTOM_ASSET_MISSING')).toBe(true);

    const invalidAsset: CustomAssetSpec = {
      id: 'bad-asset',
      name: 'Too Thin',
      kind: 'drawing',
      targetPrimitive: 'standee',
      widthMm: 24,
      heightMm: 36,
      topBridgeWidthMm: 4,
      outlineMm: [
        { x: 0, y: 0 },
        { x: 24, y: 0 },
        { x: 14, y: 36 },
        { x: 10, y: 36 },
      ],
    };
    const invalidDoc: FoldorioDocument = {
      ...blank,
      customAssets: [invalidAsset],
      standees: [
        {
          id: 'st-invalid',
          source: 'custom',
          recipeId: 'bad-asset',
          baseKind: 'a-frame',
          stagePosMm: { x: 0, z: 36 },
          yawDeg: 0,
          scale: 1,
        },
      ],
    };
    const invalidReport = verifyScene(compileScene(invalidDoc, TEST_CATALOG));
    expect(invalidReport.valid).toBe(false);
    expect(invalidReport.diagnostics.some((d) => d.code === 'CUSTOM_ASSET_INVALID')).toBe(true);
  });
});
