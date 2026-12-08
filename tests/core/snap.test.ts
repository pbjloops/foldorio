import { describe, expect, it } from 'vitest';
import {
  autoTidyScene,
  compileScene,
  listSnapZones,
  snapSafeCraftProOverrides,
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
});
