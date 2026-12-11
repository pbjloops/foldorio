import { describe, expect, it } from 'vitest';
import {
  buildAssemblyGuide,
  compileScene,
  createBlankStageDocument,
  unfoldScene,
} from '../../src/core/index.ts';
import type { FoldorioDocument, UnfoldResult } from '../../src/core/types.ts';
import { CATALOG_BY_ID, STARTER_SCENES } from '../../src/catalog/index.ts';
import {
  TEST_BRIDGE_RECIPE,
  TEST_CATALOG,
  TEST_MOUNTED_TOPPER_RECIPE,
  TEST_STAGE_RECIPE,
  TEST_STANDEE_RECIPE,
  TEST_V_FOLD_RECIPE,
  TEST_WIDE_STAGE_RECIPE,
} from './fixtures.ts';

/**
 * Checks that every character is WinAnsi-safe (printable ASCII 0x20..0x7E
 * or standard Latin-1 printable 0xA0..0xFF like äöüß°; excludes emojis,
 * smart quotes, and en/em-dashes).
 */
function assertWinAnsiSafe(text: string): void {
  expect(text.length).toBeGreaterThan(0);
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    const isAsciiPrintable = code >= 0x20 && code <= 0x7e;
    const isLatin1Printable = code >= 0xa0 && code <= 0xff;
    if (!isAsciiPrintable && !isLatin1Printable) {
      throw new Error(`Non-WinAnsi character U+${code.toString(16).toUpperCase()} in "${text}"`);
    }
  }
}

describe('core/guide — buildAssemblyGuide', () => {
  it('plans all 10 catalog starter scenes aligned 1:1 with glueOrderStrip, piece codes, and tabs', () => {
    const starterDocs = Object.values(STARTER_SCENES);
    expect(starterDocs.length).toBe(10);

    for (const doc of starterDocs) {
      const compiled = compileScene(doc, CATALOG_BY_ID);
      const unfold = unfoldScene(compiled);
      const plan = buildAssemblyGuide(compiled, unfold);

      expect(plan.documentId).toBe(doc.id);
      expect(plan.totalSteps).toBe(plan.steps.length);
      expect(plan.totalTabs).toBe(unfold.totalTabs);

      // Step numbering and totalSteps consistency
      for (let i = 0; i < plan.steps.length; i++) {
        const step = plan.steps[i]!;
        expect(step.stepIndex).toBe(i);
        expect(step.stepNumber).toBe(i + 1);
        expect(step.totalSteps).toBe(plan.totalSteps);
        assertWinAnsiSafe(step.pieceLabel);
        assertWinAnsiSafe(step.titleEn);
        assertWinAnsiSafe(step.titleDe);
        assertWinAnsiSafe(step.cueEn);
        assertWinAnsiSafe(step.cueDe);
      }

      // Step 1: Stage Base
      const baseStep = plan.steps[0]!;
      expect(baseStep.kind).toBe('stage-base');
      expect(baseStep.pieceLabel).toBe('S0');
      expect(baseStep.titleEn).toBe('Fold the Stage Base');
      expect(baseStep.titleDe).toBe('Bühne in der Mitte falten');
      expect(baseStep.activeMechanismId).toBeNull();
      expect(baseStep.activeStandeeIds).toEqual([]);
      expect(baseStep.tabNumbers).toEqual([]);
      expect(baseStep.builtMechanismIds).toEqual([]);
      expect(baseStep.recommendedAngleDeg).toBe(90);
      expect(baseStep.demoAngleFromDeg).toBe(180);
      expect(baseStep.demoAngleToDeg).toBe(90);

      // Steps 2..K: Pop-up mechanisms match glueOrderStrip identically
      const popupStripSteps = unfold.glueOrderStrip.filter((s) => s.kind === 'popup');
      const mechSteps = plan.steps.filter((s) => s.kind === 'mechanism');
      expect(mechSteps.length).toBe(popupStripSteps.length);
      expect(mechSteps.map((s) => s.activeMechanismId)).toEqual(
        popupStripSteps.map((s) => s.objectId),
      );
      expect(baseStep.upcomingMechanismIds).toEqual(popupStripSteps.map((s) => s.objectId));

      const popupPieceByObjectId = new Map(
        unfold.pieces.filter((p) => p.kind === 'popup').map((p) => [p.objectId, p]),
      );
      for (let i = 0; i < mechSteps.length; i++) {
        const step = mechSteps[i]!;
        const stripStep = popupStripSteps[i]!;
        const piece = popupPieceByObjectId.get(stripStep.objectId)!;
        expect(piece).toBeDefined();
        expect(step.pieceLabel).toBe(piece.pieceCode);
        expect(step.pieceLabel).toMatch(/^P\d+[ab]?$/);
        expect(step.tabNumbers).toEqual(stripStep.tabNumbers);
        expect(step.activeStandeeIds).toEqual([]);
        expect(step.builtMechanismIds).toEqual(
          popupStripSteps.slice(0, i).map((s) => s.objectId),
        );
        expect(step.upcomingMechanismIds).toEqual(
          popupStripSteps.slice(i + 1).map((s) => s.objectId),
        );
        expect(step.recommendedAngleDeg).toBe(90);
        expect(step.demoAngleFromDeg).toBe(0);
        expect(step.demoAngleToDeg).toBe(90);
        for (const tabNum of step.tabNumbers) {
          expect(step.cueEn).toContain(String(tabNum));
          expect(step.cueDe).toContain(String(tabNum));
        }
      }

      // Final Step: Standees
      const finalStep = plan.steps[plan.steps.length - 1]!;
      expect(finalStep.kind).toBe('standees');
      expect(finalStep.activeMechanismId).toBeNull();
      expect(finalStep.activeStandeeIds).toEqual(compiled.standees.map((s) => s.id));
      expect(finalStep.builtMechanismIds).toEqual(popupStripSteps.map((s) => s.objectId));
      expect(finalStep.upcomingMechanismIds).toEqual([]);
      expect(finalStep.pieceLabel).toBe(
        compiled.standees.length === 1 ? 'C1' : `C1-C${compiled.standees.length}`,
      );
      expect(finalStep.recommendedAngleDeg).toBe(90);
      expect(finalStep.demoAngleFromDeg).toBe(0);
      expect(finalStep.demoAngleToDeg).toBe(90);

      // All tab numbers across all steps form exact sequential 1..unfold.totalTabs
      const allTabNumbers = plan.steps.flatMap((s) => [...s.tabNumbers]);
      const expectedTabs = Array.from({ length: unfold.totalTabs }, (_, idx) => idx + 1);
      expect(allTabNumbers).toEqual(expectedTabs);
    }
  });

  it('produces a valid 1-step stage-base plan for an empty stage', () => {
    const blank = createBlankStageDocument({ title: 'Blank World', titleDe: 'Leere Welt' });
    const compiled = compileScene(blank, TEST_CATALOG);
    const unfold = unfoldScene(compiled);
    const plan = buildAssemblyGuide(compiled, unfold);

    expect(plan.documentId).toBe(blank.id);
    expect(plan.totalSteps).toBe(1);
    expect(plan.steps).toHaveLength(1);
    expect(plan.totalTabs).toBe(0);

    const step = plan.steps[0]!;
    expect(step.stepIndex).toBe(0);
    expect(step.stepNumber).toBe(1);
    expect(step.totalSteps).toBe(1);
    expect(step.kind).toBe('stage-base');
    expect(step.pieceLabel).toBe('S0');
    expect(step.upcomingMechanismIds).toEqual([]);
    expect(step.builtMechanismIds).toEqual([]);
    expect(step.activeMechanismId).toBeNull();
    expect(step.activeStandeeIds).toEqual([]);
    expect(step.tabNumbers).toEqual([]);
    expect(step.demoAngleFromDeg).toBe(180);
    expect(step.demoAngleToDeg).toBe(90);

    // Fallback pieceLabel 'BASE' if unfold.pieces omits stage-base
    const strippedUnfold: UnfoldResult = { ...unfold, pieces: [] };
    const fallbackPlan = buildAssemblyGuide(compiled, strippedUnfold);
    expect(fallbackPlan.steps[0]!.pieceLabel).toBe('BASE');
  });

  it('omits standees step for a single mechanism without standees', () => {
    const blank = createBlankStageDocument();
    const doc: FoldorioDocument = {
      ...blank,
      id: 'single-mech-doc',
      objects: [
        {
          id: 'solo-keep',
          source: 'catalog',
          recipeId: TEST_V_FOLD_RECIPE.id,
          zone: 'backdrop-spine',
          xMm: 0,
          depthSlot: 'far',
          scale: 1,
        },
      ],
      standees: [],
    };
    const compiled = compileScene(doc, TEST_CATALOG);
    const unfold = unfoldScene(compiled);
    const plan = buildAssemblyGuide(compiled, unfold);

    expect(plan.totalSteps).toBe(2);
    expect(plan.steps.map((s) => s.kind)).toEqual(['stage-base', 'mechanism']);

    const mechStep = plan.steps[1]!;
    expect(mechStep.stepIndex).toBe(1);
    expect(mechStep.stepNumber).toBe(2);
    expect(mechStep.pieceLabel).toBe('P1');
    expect(mechStep.titleEn).toBe('Test Keep');
    expect(mechStep.titleDe).toBe('Testburg');
    expect(mechStep.tabNumbers).toEqual([1, 2]);
    expect(mechStep.cueEn).toBe('Fold the dashed lines, then glue Tabs 1 & 2.');
    expect(mechStep.cueDe).toBe('Falte die gestrichelten Linien und klebe Laschen 1 & 2.');
    expect(mechStep.builtMechanismIds).toEqual([]);
    expect(mechStep.upcomingMechanismIds).toEqual([]);
  });

  it('orders parent mechanisms before mounted children and progresses builtMechanismIds accurately', () => {
    const blank = createBlankStageDocument();
    const doc: FoldorioDocument = {
      ...blank,
      id: 'mounted-child-doc',
      // Deliberately list mounted child BEFORE its parent in document order
      objects: [
        {
          id: 'child-pennant',
          source: 'catalog',
          recipeId: TEST_MOUNTED_TOPPER_RECIPE.id,
          zone: 'mounted-child',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
          parentObjectId: 'parent-wall',
          parentSurface: 'stage-back-hinge',
        },
        {
          id: 'parent-wall',
          source: 'catalog',
          recipeId: TEST_WIDE_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
      standees: [],
    };

    const compiled = compileScene(doc, TEST_CATALOG);
    const unfold = unfoldScene(compiled);
    const plan = buildAssemblyGuide(compiled, unfold);

    expect(plan.totalSteps).toBe(3);
    const stepParent = plan.steps[1]!;
    const stepChild = plan.steps[2]!;

    expect(stepParent.activeMechanismId).toBe('parent-wall');
    expect(stepParent.pieceLabel).toBe('P1');
    expect(stepParent.builtMechanismIds).toEqual([]);
    expect(stepParent.upcomingMechanismIds).toEqual(['child-pennant']);

    expect(stepChild.activeMechanismId).toBe('child-pennant');
    expect(stepChild.pieceLabel).toBe('P2');
    expect(stepChild.builtMechanismIds).toEqual(['parent-wall']);
    expect(stepChild.upcomingMechanismIds).toEqual([]);
  });

  it('orders host stages before dual-anchored cross-bridges and handles 1-tab single-anchored bridges', () => {
    const blank = createBlankStageDocument();
    const doc: FoldorioDocument = {
      ...blank,
      id: 'dual-bridge-doc',
      // Put bridge first in document order to verify topological dependency ordering
      objects: [
        {
          id: 'bridge-1',
          source: 'catalog',
          recipeId: TEST_BRIDGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
          bridgeAnchorIds: ['tower-l', 'tower-r'],
        },
        {
          id: 'tower-r',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 42,
          depthSlot: 'mid',
          scale: 1,
        },
        {
          id: 'tower-l',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: -42,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
      standees: [],
    };

    const compiled = compileScene(doc, TEST_CATALOG);
    const unfold = unfoldScene(compiled);
    const plan = buildAssemblyGuide(compiled, unfold);

    const mechSteps = plan.steps.filter((s) => s.kind === 'mechanism');
    expect(mechSteps.map((s) => s.activeMechanismId)).toEqual(['tower-l', 'tower-r', 'bridge-1']);

    const bridgeStep = mechSteps[2]!;
    expect(bridgeStep.activeMechanismId).toBe('bridge-1');
    expect(bridgeStep.pieceLabel).toBe('P3');
    expect(bridgeStep.builtMechanismIds).toEqual(['tower-l', 'tower-r']);
    expect(bridgeStep.upcomingMechanismIds).toEqual([]);
    expect(bridgeStep.titleEn).toBe('Timber Bridge');
    expect(bridgeStep.titleDe).toBe('Holzbrücke');

    // Single-anchored cross-bridge has 1 glue tab -> singular Tab / Lasche copy
    const singleBridgeDoc: FoldorioDocument = {
      ...blank,
      id: 'single-bridge-doc',
      objects: [
        {
          id: 'solo-bridge',
          source: 'catalog',
          recipeId: TEST_BRIDGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
      standees: [],
    };
    const singleCompiled = compileScene(singleBridgeDoc, TEST_CATALOG);
    const singleUnfold = unfoldScene(singleCompiled);
    const singlePlan = buildAssemblyGuide(singleCompiled, singleUnfold);
    const soloStep = singlePlan.steps[1]!;
    expect(soloStep.tabNumbers).toEqual([1]);
    expect(soloStep.cueEn).toBe('Fold the dashed lines, then glue Tab 1.');
    expect(soloStep.cueDe).toBe('Falte die gestrichelten Linien und klebe Lasche 1.');
  });

  it('formats standees step for 1, 2, and 3 standees and handles 0/3+ tabs and missing glueOrderStrip fallback', () => {
    const blank = createBlankStageDocument();
    const makeStandee = (id: string, x: number) => ({
      id,
      source: 'catalog' as const,
      recipeId: TEST_STANDEE_RECIPE.id,
      baseKind: 'a-frame' as const,
      stagePosMm: { x, z: 36 },
      yawDeg: 0,
      scale: 1,
    });

    // 1 standee -> pieceLabel 'C1', singular Tab / Lasche
    const doc1: FoldorioDocument = {
      ...blank,
      id: 'one-standee',
      objects: [],
      standees: [makeStandee('k1', 0)],
    };
    const c1 = compileScene(doc1, TEST_CATALOG);
    const u1 = unfoldScene(c1);
    const p1 = buildAssemblyGuide(c1, u1);
    expect(p1.totalSteps).toBe(2);
    const s1 = p1.steps[1]!;
    expect(s1.kind).toBe('standees');
    expect(s1.pieceLabel).toBe('C1');
    expect(s1.tabNumbers).toEqual([1]);
    expect(s1.cueEn).toBe('Fold each character in half, glue Tab 1, and open the stage!');
    expect(s1.cueDe).toBe('Falte jede Figur mittig, klebe Lasche 1 und klappe die Welt auf!');
    expect(s1.activeStandeeIds).toEqual(['k1']);

    // 3 standees -> pieceLabel 'C1-C3', "Tabs 1, 2 & 3" / "Laschen 1, 2 & 3"
    const doc3: FoldorioDocument = {
      ...blank,
      id: 'three-standees',
      objects: [],
      standees: [makeStandee('k1', -40), makeStandee('k2', 0), makeStandee('k3', 40)],
    };
    const c3 = compileScene(doc3, TEST_CATALOG);
    const u3 = unfoldScene(c3);
    const p3 = buildAssemblyGuide(c3, u3);
    const s3 = p3.steps[1]!;
    expect(s3.pieceLabel).toBe('C1-C3');
    expect(s3.tabNumbers).toEqual([1, 2, 3]);
    expect(s3.cueEn).toBe('Fold each character in half, glue Tabs 1, 2 & 3, and open the stage!');
    expect(s3.cueDe).toBe(
      'Falte jede Figur mittig, klebe Laschen 1, 2 & 3 und klappe die Welt auf!',
    );

    // 0-tab standee fallback cue when standee pieces have no tabs
    const u1NoTabs: UnfoldResult = {
      ...u1,
      pieces: u1.pieces.map((piece) => ({ ...piece, glueTabs: [] })),
      glueOrderStrip: u1.glueOrderStrip.map((g) => ({ ...g, tabNumbers: [] })),
      totalTabs: 0,
    };
    const p1NoTabs = buildAssemblyGuide(c1, u1NoTabs);
    expect(p1NoTabs.steps[1]!.cueEn).toBe(
      'Fold each character in half, stand them up, and open the stage!',
    );
    expect(p1NoTabs.steps[1]!.cueDe).toBe(
      'Falte jede Figur mittig, stelle sie auf und klappe die Welt auf!',
    );

    // Mechanism missing from glueOrderStrip is appended deterministically + 0-tab and 3-tab mechanism cues
    const mechDoc: FoldorioDocument = {
      ...blank,
      id: 'fallback-mech',
      objects: [
        {
          id: 'm-zero',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: -40,
          depthSlot: 'mid',
          scale: 1,
        },
        {
          id: 'm-three',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 40,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
      standees: [],
    };
    const cm = compileScene(mechDoc, TEST_CATALOG);
    const um = unfoldScene(cm);
    const syntheticUnfold: UnfoldResult = {
      ...um,
      glueOrderStrip: um.glueOrderStrip.filter((g) => g.objectId !== 'm-three'),
      pieces: um.pieces.map((piece) => {
        if (piece.objectId === 'm-zero') {
          return { ...piece, glueTabs: [] };
        }
        if (piece.objectId === 'm-three') {
          const baseTab = piece.glueTabs[0]!;
          return {
            ...piece,
            glueTabs: [
              { ...baseTab, tabNumber: 1 },
              { ...baseTab, tabNumber: 2 },
              { ...baseTab, tabNumber: 3 },
            ],
          };
        }
        return piece;
      }),
    };
    const pm = buildAssemblyGuide(cm, syntheticUnfold);
    expect(pm.totalSteps).toBe(3);
    expect(pm.steps[1]!.activeMechanismId).toBe('m-zero');
    expect(pm.steps[1]!.cueEn).toBe('Fold the dashed lines and place on the stage.');
    expect(pm.steps[1]!.cueDe).toBe('Falte die gestrichelten Linien und setze das Teil auf die Bühne.');
    expect(pm.steps[2]!.activeMechanismId).toBe('m-three');
    expect(pm.steps[2]!.cueEn).toBe('Fold the dashed lines, then glue Tabs 1, 2 & 3.');
    expect(pm.steps[2]!.cueDe).toBe(
      'Falte die gestrichelten Linien und klebe Laschen 1, 2 & 3.',
    );
  });
});
