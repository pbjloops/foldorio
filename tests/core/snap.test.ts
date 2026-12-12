import { describe, expect, it } from 'vitest';
import { CATALOG_BY_ID, getStarterScene } from '../../src/catalog/index.ts';
import {
  autoTidyScene,
  compileScene,
  createDragSession,
  listSnapZones,
  previewDrag,
  snapSafeCraftProOverrides,
  solveReplacePlacement,
  solveSnapPlacement,
} from '../../src/core/snap/index.ts';
import { verifyScene } from '../../src/core/verify/index.ts';
import {
  createSamplePlaysetDocument,
  TEST_BRIDGE_RECIPE,
  TEST_CATALOG,
  TEST_STAGE_RECIPE,
  TEST_STANDEE_RECIPE,
} from './fixtures.ts';

describe('core/snap', () => {
  it('lists legal snap zones and snaps around collisions in < 2 ms per query', () => {
    const fullDoc = createSamplePlaysetDocument();
    // Keep keep-1 and tower-left so the right half of the 180 mm stage is open for snapping
    const doc = {
      ...fullDoc,
      objects: fullDoc.objects.filter((o) => o.id !== 'tower-right'),
    };
    const zones = listSnapZones(doc, TEST_STAGE_RECIPE, TEST_CATALOG);
    expect(zones.length).toBeGreaterThan(0);

    // Dropping right on top of tower-left (-58) should deterministically spiral-snap to a valid green slot
    const t0 = performance.now();
    const res = solveSnapPlacement(doc, TEST_STAGE_RECIPE, { x: -58, z: 14 }, TEST_CATALOG);
    const elapsedMs = performance.now() - t0;

    expect(res.valid).toBe(true);
    expect(res.snapped).toBe(true);
    expect(res.placedObject).toBeDefined();
    expect(Math.abs(res.placedObject!.xMm - -58)).toBeGreaterThan(10);
    expect(elapsedMs).toBeLessThan(15);

    // Verify warm average < 2 ms/query for a free target
    const warmStart = performance.now();
    const runs = 10;
    for (let i = 0; i < runs; i++) {
      solveSnapPlacement(doc, TEST_STAGE_RECIPE, { x: 54, z: 14 }, TEST_CATALOG);
    }
    const avgMs = (performance.now() - warmStart) / runs;
    expect(avgMs).toBeLessThan(2.0);

    // Resulting document after committing snapped placement passes full verifyScene
    const updatedDoc = { ...doc, objects: [...doc.objects, res.placedObject!] };
    const report = verifyScene(compileScene(updatedDoc, TEST_CATALOG));
    expect(report.valid).toBe(true);
  });

  it('auto-anchors cross-bridges between matching parallel stages', () => {
    const doc = createSamplePlaysetDocument();
    const docWithBridge = {
      ...doc,
      objects: [
        ...doc.objects,
        {
          id: 'bridge-1',
          source: 'catalog' as const,
          recipeId: TEST_BRIDGE_RECIPE.id,
          zone: 'mid-stage' as const,
          xMm: 0,
          depthSlot: 'mid' as const,
          scale: 1,
          bridgeAnchorIds: ['tower-left', 'tower-right'] as const,
        },
      ],
    };
    const scene = compileScene(docWithBridge, TEST_CATALOG);
    const bridge = scene.mechanisms.find((m) => m.id === 'bridge-1');
    expect(bridge?.kind).toBe('cross-bridge');
    if (bridge?.kind === 'cross-bridge') {
      expect(bridge.parentStageId).toBe('tower-left');
      expect(bridge.rightStageId).toBe('tower-right');
      expect(bridge.offsetMm).toBe(14);
    }
  });

  it('repairs colliding standees and mechanisms via autoTidyScene and Craft Pro snapSafeCraftProOverrides', () => {
    const doc = createSamplePlaysetDocument();

    // Create a scene where tower-right overlaps tower-left AND standee 2 overlaps standee 1
    const messyDoc = {
      ...doc,
      objects: doc.objects.map((o) =>
        o.id === 'tower-right' ? { ...o, xMm: -52 } : o,
      ),
      standees: [
        doc.standees[0]!,
        { ...doc.standees[1]!, stagePosMm: { x: -39, z: 36 } },
      ],
    };
    expect(verifyScene(compileScene(messyDoc, TEST_CATALOG)).valid).toBe(false);

    const tidied = autoTidyScene(messyDoc, TEST_CATALOG);
    expect(verifyScene(compileScene(tidied, TEST_CATALOG)).valid).toBe(true);

    // Real Space Station backdrop decal dragged over the top-left edge must be repaired cleanly by autoTidyScene
    const spaceStarter = getStarterScene('space-station');
    const outOfBoundsDecalDoc = {
      ...spaceStarter,
      decals: spaceStarter.decals.map((d) =>
        d.id === 'space-sky-stars' ? { ...d, posMm: { x: -86, y: 60 } } : d,
      ),
    };
    expect(verifyScene(compileScene(outOfBoundsDecalDoc, CATALOG_BY_ID)).valid).toBe(false);
    const tidiedDecalDoc = autoTidyScene(outOfBoundsDecalDoc, CATALOG_BY_ID);
    expect(verifyScene(compileScene(tidiedDecalDoc, CATALOG_BY_ID)).valid).toBe(true);

    // Dragging a backdrop decal toward the outer corner must stay clamped strictly inside panel cutlines
    const dragSession = createDragSession(spaceStarter, 'space-sky-stars', CATALOG_BY_ID);
    expect(dragSession).not.toBeNull();
    if (dragSession) {
      const preview = previewDrag(dragSession, { x: -120, z: 90 });
      const draggedDoc = {
        ...spaceStarter,
        decals: spaceStarter.decals.map((d) =>
          d.id === 'space-sky-stars' ? { ...d, posMm: { x: preview.xMm, y: preview.zMm } } : d,
        ),
      };
      expect(verifyScene(compileScene(draggedDoc, CATALOG_BY_ID)).valid).toBe(true);
    }

    // Craft Pro broken override repair
    const brokenOverride = {
      ...doc,
      objects: doc.objects.map((o) =>
        o.id === 'tower-left'
          ? {
              ...o,
              mechanismOverrides: {
                widthMm: 120,
                frontOffsetMm: 12,
                riserLengthMm: 58,
                backOffsetMm: 20,
                deckLengthMm: 10,
              },
            }
          : o,
      ),
    };
    expect(verifyScene(compileScene(brokenOverride, TEST_CATALOG)).valid).toBe(false);

    const snapped = snapSafeCraftProOverrides(brokenOverride, 'tower-left', TEST_CATALOG);
    const snapReport = verifyScene(compileScene(snapped, TEST_CATALOG));
    expect(snapReport.valid).toBe(true);

    // Standee spiral snap avoids occupied standee slot
    const stRes = solveSnapPlacement(doc, TEST_STANDEE_RECIPE, { x: -40, z: 36 }, TEST_CATALOG);
    expect(stRes.valid).toBe(true);
    expect(stRes.snapped).toBe(true);
  });

  it('keeps L-scale (1.15) crest-bearing parallel-stage props inside 1-sheet bounds on 160 & 250 gsm', () => {
    const base = createSamplePlaysetDocument();
    for (const paperStockId of ['school-160', 'cardstock-250'] as const) {
      const blank = { ...base, objects: [], standees: [], stage: { ...base.stage, paperStockId } };
      const res = solveSnapPlacement(blank, TEST_STAGE_RECIPE, { x: 0, z: 14 }, TEST_CATALOG, {
        scale: 1.15,
      });
      expect(res.valid).toBe(true);
      expect(res.placedObject).toBeDefined();
      const report = verifyScene(
        compileScene({ ...blank, objects: [res.placedObject!] }, TEST_CATALOG),
      );
      expect(report.valid).toBe(true);
    }
  });

  it('annotates occupied snap spots as replaceable and swaps cleanly via solveReplacePlacement', () => {
    const doc = createSamplePlaysetDocument();
    const zones = listSnapZones(doc, TEST_STAGE_RECIPE, TEST_CATALOG);

    // Expect a centered replaceable candidate directly over tower-left (x = -58)
    const leftReplace = zones.find(
      (z) =>
        !z.valid &&
        Math.abs(z.xMm - -58) < 1 &&
        z.replaceableObjectIds !== undefined &&
        z.replaceableObjectIds.includes('tower-left'),
    );
    expect(leftReplace).toBeDefined();
    expect(leftReplace!.replaceableObjectIds).toEqual(['tower-left']);

    // Executing replace swaps out tower-left and yields a 100% fold-flat valid scene
    const res = solveReplacePlacement(doc, TEST_STAGE_RECIPE, leftReplace!, TEST_CATALOG);
    expect(res.valid).toBe(true);
    expect(res.placedObject).toBeDefined();
    expect(res.replacedObjectIds).toEqual(['tower-left']);
    expect(res.placedObject!.id).not.toBe('tower-left');
    expect(doc.objects.some((o) => o.id === res.placedObject!.id)).toBe(false);

    const removedSet = new Set(res.replacedObjectIds ?? []);
    const nextDoc = {
      ...doc,
      objects: [...doc.objects.filter((o) => !removedSet.has(o.id)), res.placedObject!],
    };
    const report = verifyScene(compileScene(nextDoc, TEST_CATALOG));
    expect(report.valid).toBe(true);
  });

  it('cascades dependent cross-bridges when replacing an anchor stage and rejects structurally OOB spots', () => {
    const base = createSamplePlaysetDocument();
    const docWithBridge = {
      ...base,
      objects: [
        ...base.objects,
        {
          id: 'bridge-1',
          source: 'catalog' as const,
          recipeId: TEST_BRIDGE_RECIPE.id,
          zone: 'mid-stage' as const,
          xMm: 0,
          depthSlot: 'mid' as const,
          scale: 1,
          bridgeAnchorIds: ['tower-left', 'tower-right'] as const,
        },
      ],
    };

    const zones = listSnapZones(docWithBridge, TEST_STAGE_RECIPE, TEST_CATALOG);
    const leftReplace = zones.find(
      (z) =>
        !z.valid &&
        Math.abs(z.xMm - -58) < 1 &&
        z.replaceableObjectIds?.includes('tower-left'),
    );
    expect(leftReplace).toBeDefined();
    // Dependent cross-bridge anchored to tower-left must also be scheduled for removal
    expect(leftReplace!.replaceableObjectIds).toContain('bridge-1');

    const res = solveReplacePlacement(docWithBridge, TEST_STAGE_RECIPE, leftReplace!, TEST_CATALOG);
    expect(res.valid).toBe(true);
    expect(res.replacedObjectIds).toContain('tower-left');
    expect(res.replacedObjectIds).toContain('bridge-1');

    const removed = new Set(res.replacedObjectIds ?? []);
    const nextDoc = {
      ...docWithBridge,
      objects: [...docWithBridge.objects.filter((o) => !removed.has(o.id)), res.placedObject!],
    };
    expect(verifyScene(compileScene(nextDoc, TEST_CATALOG)).valid).toBe(true);

    // Structurally out-of-bounds candidate cannot be fixed by removing existing objects
    const oobRes = solveReplacePlacement(
      base,
      TEST_STAGE_RECIPE,
      {
        zone: 'mid-stage',
        xMm: 140,
        zMm: 14,
        depthSlot: 'mid',
        valid: false,
        previewCenterWorldMm: { x: 140, y: 20, z: 14 },
        previewSizeMm: TEST_STAGE_RECIPE.nominalSizeMm,
      },
      TEST_CATALOG,
    );
    expect(oobRes.valid).toBe(false);
    expect(oobRes.replacedObjectIds).toBeUndefined();
  });
});
