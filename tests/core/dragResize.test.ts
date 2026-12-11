import { describe, expect, it } from 'vitest';
import type { CatalogRecipe, FoldorioDocument } from '../../src/core/types.ts';
import {
  createBlankStageDocument,
  parseDocument,
  serializeDocument,
  validateDocumentSchema,
} from '../../src/core/model/index.ts';
import {
  decodeSceneFromShareHash,
  encodeSceneToShareHash,
} from '../../src/core/share/index.ts';
import {
  applyDragPreviewToDocument,
  applyResizeToDocument,
  compileScene,
  computeSafeResizeBounds,
  createDragSession,
  previewDrag,
} from '../../src/core/snap/index.ts';
import { verifyScene } from '../../src/core/verify/index.ts';
import {
  createSamplePlaysetDocument,
  TEST_BRIDGE_RECIPE,
  TEST_CATALOG,
  TEST_MOUNTED_TOPPER_RECIPE,
  TEST_PALETTE,
  TEST_STAGE_RECIPE,
  TEST_WIDE_STAGE_RECIPE,
} from './fixtures.ts';

const TEST_BACKDROP_DECAL_RECIPE: CatalogRecipe = {
  id: 'test-sun-backdrop-decal',
  world: 'storybook-castle',
  category: 'stamp',
  name: { en: 'Golden Sun', de: 'Goldene Sonne' },
  primitive: 'decal',
  allowedZones: ['surface-decal'],
  nominalSizeMm: { widthMm: 28, heightMm: 28, depthMm: 28 },
  safeScaleRange: [0.75, 1.3],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => ({
    primitive: 'decal',
    target: 'stage-backdrop',
    art: [
      {
        kind: 'circle',
        cx: sizeMm.widthMm * 0.5,
        cy: sizeMm.depthMm * 0.5,
        r: Math.min(sizeMm.widthMm, sizeMm.depthMm) * 0.42,
        role: 'accent',
        stroke: 'major',
      },
    ],
  }),
};

const EXTENDED_CATALOG = {
  ...TEST_CATALOG,
  [TEST_BACKDROP_DECAL_RECIPE.id]: TEST_BACKDROP_DECAL_RECIPE,
};

describe('Wave 9 core: schema scaleX/scaleY & QR wire round-trip', () => {
  it('validates scale, scaleX, and scaleY in [0.5, 2.0] and preserves v1.0 backward compatibility', () => {
    const base = createSamplePlaysetDocument();

    // v1.0 doc omitting scaleX/scaleY remains valid
    expect(validateDocumentSchema(base).valid).toBe(true);

    // Valid non-uniform scaleX/scaleY and widened scale up to 2.0
    const scaledDoc: FoldorioDocument = {
      ...base,
      objects: base.objects.map((o, idx) =>
        idx === 1 ? { ...o, scale: 1.25, scaleX: 1.85, scaleY: 0.72 } : o,
      ),
      standees: base.standees.map((s, idx) => (idx === 0 ? { ...s, scale: 1.6 } : s)),
      decals: base.decals.map((d) => ({ ...d, scale: 1.9 })),
    };
    expect(validateDocumentSchema(scaledDoc).valid).toBe(true);

    // Canonical serialization rounds scaleX/scaleY deterministically
    const noisy = {
      ...scaledDoc,
      objects: scaledDoc.objects.map((o, idx) =>
        idx === 1 ? { ...o, scaleX: 1.23456, scaleY: 0.87654 } : o,
      ),
    };
    const parsed = parseDocument(serializeDocument(noisy));
    expect(parsed.objects[1]!.scaleX).toBe(1.235);
    expect(parsed.objects[1]!.scaleY).toBe(0.877);

    // Out-of-range values rejected
    const badScaleX = {
      ...base,
      objects: [{ ...base.objects[0]!, scaleX: 2.05 }],
    };
    expect(validateDocumentSchema(badScaleX).valid).toBe(false);

    const badScaleY = {
      ...base,
      objects: [{ ...base.objects[0]!, scaleY: 0.45 }],
    };
    expect(validateDocumentSchema(badScaleY).valid).toBe(false);

    const badStandeeScale = {
      ...base,
      standees: [{ ...base.standees[0]!, scale: 2.1 }],
    };
    expect(validateDocumentSchema(badStandeeScale).valid).toBe(false);

    const badDecalScale = {
      ...base,
      decals: [{ ...base.decals[0]!, scale: 0.3 }],
    };
    expect(validateDocumentSchema(badDecalScale).valid).toBe(false);
  });

  it('round-trips scaleX/scaleY via compact QR wire format and omits sx/sy when uniform', () => {
    const base = createSamplePlaysetDocument();
    const nonUniformDoc: FoldorioDocument = {
      ...base,
      objects: base.objects.map((o) =>
        o.id === 'tower-right' ? { ...o, scale: 1.1, scaleX: 1.35, scaleY: 0.92 } : o,
      ),
    };

    const encoded = encodeSceneToShareHash(nonUniformDoc);
    const decoded = decodeSceneFromShareHash(encoded.hash);
    const decodedTower = decoded.document.objects.find((o) => o.id === 'tower-right')!;
    expect(decodedTower.scale).toBe(1.1);
    expect(decodedTower.scaleX).toBe(1.35);
    expect(decodedTower.scaleY).toBe(0.92);

    // When scaleX/scaleY equal scale within 1e-4, encoder omits sx/sy to save QR bytes
    const redundantUniformDoc: FoldorioDocument = {
      ...base,
      objects: base.objects.map((o) =>
        o.id === 'tower-right' ? { ...o, scale: 1.15, scaleX: 1.15002, scaleY: 1.14998 } : o,
      ),
    };
    const cleanUniformDoc: FoldorioDocument = {
      ...base,
      objects: base.objects.map((o) =>
        o.id === 'tower-right' ? { ...o, scale: 1.15 } : o,
      ),
    };
    const encRedundant = encodeSceneToShareHash(redundantUniformDoc);
    const encClean = encodeSceneToShareHash(cleanUniformDoc);
    expect(encRedundant.hash).toBe(encClean.hash);
    const decRedundant = decodeSceneFromShareHash(encRedundant.hash);
    const decTower = decRedundant.document.objects.find((o) => o.id === 'tower-right')!;
    expect(decTower.scaleX).toBeUndefined();
    expect(decTower.scaleY).toBeUndefined();
  });

  it('compiles independent scaleX/scaleY for parallel-stage and v-fold with ownerObjectId', () => {
    const base = createSamplePlaysetDocument();
    const doc: FoldorioDocument = {
      ...base,
      objects: base.objects.map((o) =>
        o.id === 'tower-right' ? { ...o, scale: 1, scaleX: 1.2, scaleY: 0.9 } : o,
      ),
    };
    const compiled = compileScene(doc, TEST_CATALOG);
    const tower = compiled.mechanisms.find((m) => m.id === 'tower-right');
    expect(tower?.kind).toBe('parallel-stage');
    if (tower?.kind === 'parallel-stage') {
      expect(tower.ownerObjectId).toBe('tower-right');
      expect(tower.widthMm).toBeCloseTo(TEST_STAGE_RECIPE.nominalSizeMm.widthMm * 1.2, 1);
      expect(tower.riserLengthMm).toBeCloseTo(TEST_STAGE_RECIPE.nominalSizeMm.heightMm * 0.9, 1);
    }
    expect(verifyScene(compiled).valid).toBe(true);
  });
});

describe('Wave 9 core: 60fps drag session & previewDrag', () => {
  it('handles parallel-stage drag clamping, sibling collision, depth snapping, and atomic commit', () => {
    const doc = createSamplePlaysetDocument();
    const session = createDragSession(doc, 'tower-right', EXTENDED_CATALOG);
    expect(session).not.toBeNull();
    expect(session!.kind).toBe('object');
    expect(session!.siblingIntervals.length).toBeGreaterThanOrEqual(2);

    // Valid move slightly left (still clear of keep-1)
    const validPreview = previewDrag(session!, { x: 46, z: 14 });
    expect(validPreview.valid).toBe(true);
    expect(validPreview.xMm).toBe(46);
    expect(validPreview.deltaWorldMm.x).toBe(-8);

    // Clamps cleanly at stage right edge (halfW=90, edgeMargin=3, halfWidth=17 -> maxX=70)
    const clampedPreview = previewDrag(session!, { x: 140, z: 14 });
    expect(clampedPreview.valid).toBe(true);
    expect(clampedPreview.snapped).toBe(true);
    expect(clampedPreview.xMm).toBe(70);

    // Invalid when overlapping sibling keep-1 near x = 0
    const blockedPreview = previewDrag(session!, { x: 5, z: 14 });
    expect(blockedPreview.valid).toBe(false);
    expect(blockedPreview.reason).toBe('TAB_OVERLAP_OR_OOB');

    // Invalid preview does not mutate document on commit
    const unchanged = applyDragPreviewToDocument(doc, 'tower-right', blockedPreview);
    expect(unchanged).toBe(doc);

    // Valid preview commits cleanly and passes full verifyScene
    const committed = applyDragPreviewToDocument(doc, 'tower-right', validPreview);
    expect(committed.objects.find((o) => o.id === 'tower-right')!.xMm).toBe(46);
    expect(verifyScene(compileScene(committed, EXTENDED_CATALOG)).valid).toBe(true);
  });

  it('handles free standee floor drag (never blocked by glue tabs or siblings) and floor/backdrop decal drag', () => {
    const base = createSamplePlaysetDocument();
    const doc: FoldorioDocument = {
      ...base,
      defaultAngleDeg: 120,
      decals: [
        ...base.decals,
        {
          id: 'sun-1',
          recipeId: TEST_BACKDROP_DECAL_RECIPE.id,
          target: 'stage-backdrop',
          posMm: { x: 0, y: 30 },
          rotationDeg: 0,
          scale: 1,
        },
      ],
    };

    // Standee drag
    const stSession = createDragSession(doc, 'knight-1', EXTENDED_CATALOG);
    expect(stSession).not.toBeNull();
    expect(stSession!.kind).toBe('standee');

    // Free open spot on front floor
    const stValid = previewDrag(stSession!, { x: -10, z: 42 });
    expect(stValid.valid).toBe(true);
    const stDoc = applyDragPreviewToDocument(doc, 'knight-1', stValid);
    expect(verifyScene(compileScene(stDoc, EXTENDED_CATALOG)).valid).toBe(true);

    // Standing right beside knight-2 at (40, 36) is freely allowed for loose standees
    const stNearSibling = previewDrag(stSession!, { x: 38, z: 36 });
    expect(stNearSibling.valid).toBe(true);
    const stNearSiblingDoc = applyDragPreviewToDocument(doc, 'knight-1', stNearSibling);
    expect(verifyScene(compileScene(stNearSiblingDoc, EXTENDED_CATALOG)).valid).toBe(true);

    // Standing over tower-left front glue tab near (-58, 12) is freely allowed (standees don't fold in the inlay)
    const stOverTab = previewDrag(stSession!, { x: -58, z: 12 });
    expect(stOverTab.valid).toBe(true);
    const stOverTabDoc = applyDragPreviewToDocument(doc, 'knight-1', stOverTab);
    expect(verifyScene(compileScene(stOverTabDoc, EXTENDED_CATALOG)).valid).toBe(true);

    // Floor decal drag
    const floorDecalSession = createDragSession(doc, 'moat-1', EXTENDED_CATALOG);
    expect(floorDecalSession!.kind).toBe('decal');
    expect(floorDecalSession!.decalTarget).toBe('stage-floor');
    const floorMove = previewDrag(floorDecalSession!, { x: 12, z: 26 });
    expect(floorMove.valid).toBe(true);
    expect(floorMove.deltaWorldMm.y).toBe(0);
    expect(floorMove.deltaWorldMm.z).toBe(6);

    // Backdrop decal drag projects along hinged u_B(120°)
    const backDecalSession = createDragSession(doc, 'sun-1', EXTENDED_CATALOG);
    expect(backDecalSession!.kind).toBe('decal');
    expect(backDecalSession!.decalTarget).toBe('stage-backdrop');
    const backMove = previewDrag(backDecalSession!, { x: 15, z: 40 });
    expect(backMove.valid).toBe(true);
    expect(backMove.deltaWorldMm.x).toBe(15);
    expect(backMove.deltaWorldMm.y).toBeCloseTo(10 * Math.sin((120 * Math.PI) / 180), 1);
    expect(backMove.deltaWorldMm.z).toBeCloseTo(10 * Math.cos((120 * Math.PI) / 180), 1);
    const committedDecal = applyDragPreviewToDocument(doc, 'sun-1', backMove);
    expect(committedDecal.decals.find((d) => d.id === 'sun-1')!.posMm).toEqual({ x: 15, y: 40 });
  });

  it('shifts mounted-child objects when parent stage moves via applyDragPreviewToDocument', () => {
    const blank = createBlankStageDocument();
    const doc: FoldorioDocument = {
      ...blank,
      objects: [
        {
          id: 'wall-1',
          source: 'catalog',
          recipeId: TEST_WIDE_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
        {
          id: 'topper-1',
          source: 'catalog',
          recipeId: TEST_MOUNTED_TOPPER_RECIPE.id,
          zone: 'mounted-child',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
          parentObjectId: 'wall-1',
          parentSurface: 'stage-back-hinge',
        },
      ],
    };
    const session = createDragSession(doc, 'wall-1', EXTENDED_CATALOG)!;
    const prev = previewDrag(session, { x: 15, z: 26 });
    expect(prev.valid).toBe(true);
    const moved = applyDragPreviewToDocument(doc, 'wall-1', prev);
    expect(moved.objects.find((o) => o.id === 'wall-1')!.xMm).toBe(15);
    expect(moved.objects.find((o) => o.id === 'topper-1')!.xMm).toBe(15);
  });

  it('executes previewDrag in < 0.5 ms average over 100 calls', () => {
    const doc = createSamplePlaysetDocument();
    const session = createDragSession(doc, 'tower-right', EXTENDED_CATALOG)!;

    // Warm-up
    for (let i = 0; i < 10; i++) {
      previewDrag(session, { x: 40 + i, z: 14 });
    }

    const runs = 100;
    const t0 = performance.now();
    for (let i = 0; i < runs; i++) {
      previewDrag(session, { x: -70 + (i * 1.4), z: 10 + (i % 15) });
    }
    const avgMs = (performance.now() - t0) / runs;
    expect(avgMs).toBeLessThan(0.5);
  });
});

describe('Wave 9 core: computeSafeResizeBounds & verified safe resize commits', () => {
  it('computes exact Play vs Pro bounds for parallel-stage on 160 gsm and 250 gsm and passes verifyScene', () => {
    const base = createSamplePlaysetDocument();
    const doc160: FoldorioDocument = {
      ...base,
      stage: { ...base.stage, paperStockId: 'school-160' },
    };
    const doc250: FoldorioDocument = {
      ...base,
      stage: { ...base.stage, paperStockId: 'cardstock-250' },
    };

    const b160 = computeSafeResizeBounds(doc160, 'tower-right', EXTENDED_CATALOG)!;
    const b250 = computeSafeResizeBounds(doc250, 'tower-right', EXTENDED_CATALOG)!;

    expect(b160.kind).toBe('popup');
    expect(b160.allowWidth).toBe(true);
    expect(b160.allowHeight).toBe(true);
    expect(b160.limitReasons.maxHeight).toBe('fold-flat-edge');

    // 250 gsm (0.30 mm) must have strictly tighter 0° fold-flat height cap than 160 gsm (0.20 mm)
    expect(b250.safe.maxHeightMm).toBeLessThan(b160.safe.maxHeightMm);

    // Pro bounds are at least as wide as Play safe bounds
    expect(b160.pro.minScale).toBeLessThanOrEqual(b160.safe.minScale);
    expect(b160.pro.minScaleX).toBeLessThanOrEqual(b160.safe.minScaleX);
    expect(b160.pro.maxScaleX).toBeGreaterThanOrEqual(b160.safe.maxScaleX);

    // Every extreme within Play safe bounds must verify with 0 errors on BOTH paper stocks
    for (const [doc, bounds] of [
      [doc160, b160],
      [doc250, b250],
    ] as const) {
      const patches = [
        { scale: bounds.safe.minScale },
        { scale: bounds.safe.maxScale },
        { scale: 1, scaleX: bounds.safe.minScaleX, scaleY: 1 },
        { scale: 1, scaleX: bounds.safe.maxScaleX, scaleY: 1 },
        { scale: 1, scaleX: 1, scaleY: bounds.safe.minScaleY },
        { scale: 1, scaleX: 1, scaleY: bounds.safe.maxScaleY },
      ];
      for (const patch of patches) {
        const resized = applyResizeToDocument(doc, 'tower-right', patch);
        const report = verifyScene(compileScene(resized, EXTENDED_CATALOG));
        expect(report.valid, `Failed for patch ${JSON.stringify(patch)}: ${report.diagnostics.map((d) => d.message).join('; ')}`).toBe(true);
      }
    }

    // Standard 2-sheet stage (220x150) allows significantly taller safe height than classroom 1-sheet
    const standardDoc: FoldorioDocument = {
      ...doc160,
      stage: { ...doc160.stage, preset: 'standard', widthMm: 220, heightMm: 150 },
    };
    const bStd = computeSafeResizeBounds(standardDoc, 'tower-right', EXTENDED_CATALOG)!;
    expect(bStd.safe.maxHeightMm).toBeGreaterThan(b160.safe.maxHeightMm + 10);
  });

  it('detects neighbor-clearance vs stage-edge maxWidth limits accurately', () => {
    const blank = createBlankStageDocument();
    // Place two towers closely side-by-side so neighbor-clearance binds before stage-edge
    const crowdedDoc: FoldorioDocument = {
      ...blank,
      objects: [
        {
          id: 't1',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
        {
          id: 't2',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 42,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };
    const bCrowded = computeSafeResizeBounds(crowdedDoc, 't1', EXTENDED_CATALOG)!;
    expect(bCrowded.limitReasons.maxWidth).toBe('neighbor-clearance');
    // Pro allows 2.0 mm clearance vs Play 3.0 mm -> wider maxWidthMm
    expect(bCrowded.pro.maxWidthMm).toBeGreaterThan(bCrowded.safe.maxWidthMm);

    // Resizing t1 to safe.maxScaleX passes verifyScene with 0 errors
    const resized = applyResizeToDocument(crowdedDoc, 't1', {
      scale: 1,
      scaleX: bCrowded.safe.maxScaleX,
      scaleY: 1,
    });
    expect(verifyScene(compileScene(resized, EXTENDED_CATALOG)).valid).toBe(true);

    // Solo tower near right stage edge -> stage-edge binds
    const edgeDoc: FoldorioDocument = {
      ...blank,
      objects: [
        {
          id: 't-edge',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 64,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };
    const bEdge = computeSafeResizeBounds(edgeDoc, 't-edge', EXTENDED_CATALOG)!;
    expect(bEdge.limitReasons.maxWidth).toBe('stage-edge');
  });

  it('computes safe resize bounds for v-fold on 160 & 250 gsm and passes verifyScene', () => {
    const base = createSamplePlaysetDocument();
    const b160 = computeSafeResizeBounds(base, 'keep-1', EXTENDED_CATALOG)!;
    const doc250: FoldorioDocument = {
      ...base,
      stage: { ...base.stage, paperStockId: 'cardstock-250' },
    };
    const b250 = computeSafeResizeBounds(doc250, 'keep-1', EXTENDED_CATALOG)!;

    expect(b160.kind).toBe('popup');
    expect(b160.allowWidth).toBe(true);
    expect(b160.allowHeight).toBe(true);
    expect(b160.limitReasons.maxHeight).toBe('fold-flat-edge');
    expect(b250.safe.maxHeightMm).toBeLessThan(b160.safe.maxHeightMm);
    // Play wing >= 20 mm (width >= 40 mm), Pro wing >= 14 mm (width >= 28 mm)
    expect(b160.safe.minWidthMm).toBeGreaterThanOrEqual(40);
    expect(b160.pro.minWidthMm).toBeGreaterThanOrEqual(28);

    for (const patch of [
      { scale: b160.safe.minScale },
      { scale: b160.safe.maxScale },
      { scale: 1, scaleX: b160.safe.maxScaleX, scaleY: 1 },
      { scale: 1, scaleX: 1, scaleY: b160.safe.maxScaleY },
    ]) {
      const resized = applyResizeToDocument(base, 'keep-1', patch);
      const report = verifyScene(compileScene(resized, EXTENDED_CATALOG));
      expect(report.valid, `V-fold failed for ${JSON.stringify(patch)}: ${report.diagnostics.map((d) => d.message).join('; ')}`).toBe(true);
    }
  });

  it('computes safe resize bounds for cross-bridge, standee, and decal', () => {
    const base = createSamplePlaysetDocument();
    const docWithBridge: FoldorioDocument = {
      ...base,
      objects: [
        ...base.objects.filter((o) => o.id !== 'keep-1'),
        {
          id: 'bridge-1',
          source: 'catalog',
          recipeId: TEST_BRIDGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
          bridgeAnchorIds: ['tower-left', 'tower-right'],
        },
      ],
      decals: [
        ...base.decals,
        {
          id: 'sun-1',
          recipeId: TEST_BACKDROP_DECAL_RECIPE.id,
          target: 'stage-backdrop',
          posMm: { x: 0, y: 30 },
          rotationDeg: 0,
          scale: 1,
        },
      ],
    };

    // Anchored cross-bridge: allowHeight = true, allowWidth = false
    const bBridge = computeSafeResizeBounds(docWithBridge, 'bridge-1', EXTENDED_CATALOG)!;
    expect(bBridge.kind).toBe('popup');
    expect(bBridge.allowWidth).toBe(false);
    expect(bBridge.allowHeight).toBe(true);
    const resizedBridge = applyResizeToDocument(docWithBridge, 'bridge-1', {
      scale: 1,
      scaleY: bBridge.safe.maxScaleY,
    });
    expect(verifyScene(compileScene(resizedBridge, EXTENDED_CATALOG)).valid).toBe(true);

    // Standee: allowWidth = false, allowHeight = false, Play [max(recipeMin, 0.78), 1.4], Pro [0.65, 1.6]
    const bStandee = computeSafeResizeBounds(base, 'knight-1', EXTENDED_CATALOG)!;
    expect(bStandee.kind).toBe('standee');
    expect(bStandee.allowWidth).toBe(false);
    expect(bStandee.allowHeight).toBe(false);
    expect(bStandee.safe.minScale).toBeGreaterThanOrEqual(0.78);
    expect(bStandee.safe.maxScale).toBeLessThanOrEqual(1.4);
    expect(bStandee.pro.minScale).toBe(0.65);
    expect(bStandee.pro.maxScale).toBeLessThanOrEqual(1.6);

    for (const s of [bStandee.safe.minScale, bStandee.safe.maxScale]) {
      const resizedSt = applyResizeToDocument(base, 'knight-1', { scale: s });
      const report = verifyScene(compileScene(resizedSt, EXTENDED_CATALOG));
      expect(report.valid, `Standee failed at scale=${s}: ${report.diagnostics.map((d) => d.message).join('; ')}`).toBe(true);
    }

    // Decal: allowWidth = false, allowHeight = false
    const bDecal = computeSafeResizeBounds(docWithBridge, 'sun-1', EXTENDED_CATALOG)!;
    expect(bDecal.kind).toBe('decal');
    expect(bDecal.allowWidth).toBe(false);
    expect(bDecal.allowHeight).toBe(false);
    expect(bDecal.safe.minScale).toBeGreaterThanOrEqual(0.78);
    expect(bDecal.safe.maxScale).toBeLessThanOrEqual(1.4);
    expect(bDecal.pro.minScale).toBe(0.65);
    expect(bDecal.pro.maxScale).toBeLessThanOrEqual(1.6);

    // Unknown ID returns null
    expect(computeSafeResizeBounds(base, 'non-existent', EXTENDED_CATALOG)).toBeNull();
    expect(createDragSession(base, 'non-existent', EXTENDED_CATALOG)).toBeNull();
  });

  it('executes computeSafeResizeBounds in < 0.5 ms average over 100 calls', () => {
    const doc = createSamplePlaysetDocument();
    const ids = ['tower-right', 'keep-1', 'knight-1', 'moat-1'];

    // Warm-up
    for (let i = 0; i < 12; i++) {
      computeSafeResizeBounds(doc, ids[i % ids.length]!, EXTENDED_CATALOG);
    }

    const runs = 100;
    const t0 = performance.now();
    for (let i = 0; i < runs; i++) {
      computeSafeResizeBounds(doc, ids[i % ids.length]!, EXTENDED_CATALOG);
    }
    const avgMs = (performance.now() - t0) / runs;
    expect(avgMs).toBeLessThan(0.5);
  });

  it('supports free SceneCaption dragging across base-front & base-back with spine/edge clamping, glue-zone cue, and independent resize bounds (R17)', () => {
    const doc = createSamplePlaysetDocument();
    const session = createDragSession(doc, 'scene-caption', EXTENDED_CATALOG);
    expect(session).not.toBeNull();
    expect(session!.kind).toBe('caption');
    expect(session!.captionPlacement).toBe('front-apron');

    // Attempt to drag past the center spine (z = 0) & past right edge -> strictly clamped >= 1.5 mm from spine & edges
    const spineClamp = previewDrag(session!, { x: 200, z: 0.2, captionPlacement: 'front-apron' });
    expect(spineClamp.valid).toBe(true);
    expect(spineClamp.snapped).toBe(true);
    expect(spineClamp.captionPlacement).toBe('front-apron');
    expect(spineClamp.zMm - session!.footprintDepthMm * 0.5).toBeGreaterThanOrEqual(1.5 - 1e-3);
    expect(spineClamp.xMm + session!.footprintWidthMm * 0.5).toBeLessThanOrEqual(
      doc.stage.widthMm * 0.5 - 1.5 + 1e-3,
    );

    // Drag onto backdrop-header (both via explicit captionPlacement and via negative signed z)
    const backPreview = previewDrag(session!, { x: -12, z: 42, captionPlacement: 'backdrop-header' });
    expect(backPreview.valid).toBe(true);
    expect(backPreview.captionPlacement).toBe('backdrop-header');
    expect(backPreview.xMm).toBe(-12);
    expect(backPreview.zMm).toBe(42);

    const signedBackPreview = previewDrag(session!, { x: 8, z: -38 });
    expect(signedBackPreview.valid).toBe(true);
    expect(signedBackPreview.captionPlacement).toBe('backdrop-header');
    expect(signedBackPreview.xMm).toBe(8);
    expect(signedBackPreview.zMm).toBe(38);

    // Drag over stage-base front glue zone -> non-blocking valid=true + overlapsGlueZone=true
    const overGlue = previewDrag(session!, { x: 0, z: 14, captionPlacement: 'front-apron' });
    expect(overGlue.valid).toBe(true);
    expect(overGlue.overlapsGlueZone).toBe(true);

    // Commit drag to backdrop-header
    const movedDoc = applyDragPreviewToDocument(doc, 'scene-caption', backPreview);
    expect(movedDoc.caption?.placement).toBe('backdrop-header');
    expect(movedDoc.caption?.xMm).toBe(-12);
    expect(movedDoc.caption?.yMm).toBe(42);
    expect(verifyScene(compileScene(movedDoc, EXTENDED_CATALOG)).valid).toBe(true);

    // Independent width + height resize bounds (allowWidth: true, allowHeight: true)
    const bounds = computeSafeResizeBounds(movedDoc, 'scene-caption', EXTENDED_CATALOG);
    expect(bounds).not.toBeNull();
    expect(bounds!.kind).toBe('caption');
    expect(bounds!.allowWidth).toBe(true);
    expect(bounds!.allowHeight).toBe(true);
    expect(bounds!.safe.minWidthMm).toBe(36);
    expect(bounds!.safe.maxWidthMm).toBe(doc.stage.widthMm - 4);
    expect(bounds!.safe.minHeightMm).toBe(10);
    expect(bounds!.safe.maxHeightMm).toBe(doc.stage.heightMm * 0.5 - 4);

    // Apply min/max width & height resize patches and confirm verifyScene passes cleanly
    const wideResized = applyResizeToDocument(movedDoc, 'scene-caption', {
      scale: 1,
      scaleX: bounds!.safe.maxScaleX,
      scaleY: bounds!.safe.maxScaleY,
    });
    expect(wideResized.caption?.widthMm).toBeGreaterThanOrEqual(170);
    expect(wideResized.caption?.heightMm).toBeGreaterThanOrEqual(55);
    expect(verifyScene(compileScene(wideResized, EXTENDED_CATALOG)).valid).toBe(true);

    const narrowResized = applyResizeToDocument(movedDoc, 'scene-caption', {
      scale: 1,
      scaleX: bounds!.safe.minScaleX,
      scaleY: bounds!.safe.minScaleY,
    });
    expect(narrowResized.caption?.widthMm).toBeCloseTo(36, 0);
    expect(narrowResized.caption?.heightMm).toBeCloseTo(10, 0);
    expect(verifyScene(compileScene(narrowResized, EXTENDED_CATALOG)).valid).toBe(true);
  });
});
