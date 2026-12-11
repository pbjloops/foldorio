import { describe, expect, it } from 'vitest';
import { vec3Distance } from '../../src/core/geometry/index.ts';
import { solveStagePose, solveStandeeTrayProgress } from '../../src/core/kinematics/index.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import {
  createSamplePlaysetDocument,
  TEST_CATALOG,
  TEST_MOUNTED_TOPPER_RECIPE,
  TEST_WIDE_STAGE_RECIPE,
} from './fixtures.ts';

describe('core/kinematics', () => {
  it('enforces O_B(theta) = (0, t*(1+cos theta)/2, 0) for both 160 gsm and 250 gsm', () => {
    const doc160 = createSamplePlaysetDocument();
    const doc250 = { ...doc160, stage: { ...doc160.stage, paperStockId: 'cardstock-250' as const } };

    const s160 = compileScene(doc160, TEST_CATALOG);
    const s250 = compileScene(doc250, TEST_CATALOG);

    for (const [scene, t] of [
      [s160, 0.2],
      [s250, 0.3],
    ] as const) {
      for (const theta of [0, 45, 90, 135, 180]) {
        const pose = solveStagePose(scene, theta);
        const expectedY = (t * (1 + Math.cos((theta * Math.PI) / 180))) / 2;
        const spineVertexY = pose.baseBack.vertices[0]!.y;
        expect(spineVertexY).toBeCloseTo(expectedY, 6);
      }
    }
  });

  it('preserves exact rigid link lengths across 0°–180° for V-fold, parallel-stage, and mounted child', () => {
    const base = createSamplePlaysetDocument();
    const docWithMount = {
      ...base,
      objects: [
        ...base.objects,
        {
          id: 'wide-wall',
          source: 'catalog' as const,
          recipeId: TEST_WIDE_STAGE_RECIPE.id,
          zone: 'mid-stage' as const,
          xMm: 0,
          depthSlot: 'mid' as const,
          scale: 1,
        },
        {
          id: 'banner-top',
          source: 'catalog' as const,
          recipeId: TEST_MOUNTED_TOPPER_RECIPE.id,
          zone: 'mounted-child' as const,
          xMm: 0,
          depthSlot: 'mid' as const,
          scale: 1,
          parentObjectId: 'wide-wall',
          parentSurface: 'stage-back-hinge' as const,
        },
      ],
    };
    const scene = compileScene(docWithMount, TEST_CATALOG);
    const keepMech = scene.mechanisms.find((m) => m.id === 'keep-1')!;
    const towerMech = scene.mechanisms.find((m) => m.id === 'tower-left')!;
    expect(keepMech.kind).toBe('v-fold');
    expect(towerMech.kind).toBe('parallel-stage');

    for (const angle of [0, 30, 60, 90, 120, 150, 180]) {
      const pose = solveStagePose(scene, angle);
      for (const mPose of pose.mechanisms) {
        expect(mPose.valid).toBe(true);
      }

      // Check V-fold ridge crease length stays invariant
      const keepPose = pose.mechanisms.find((m) => m.mechanismId === 'keep-1')!;
      const ridgeCrease = keepPose.creases.find((c) => c.id === 'keep-1-ridge')!;
      if (keepMech.kind === 'v-fold') {
        expect(vec3Distance(ridgeCrease.start, ridgeCrease.end)).toBeCloseTo(keepMech.ridgeLengthMm, 4);
      }

      // Check parallel-stage riser height at 90°
      if (angle === 90 && towerMech.kind === 'parallel-stage') {
        const towerPose = pose.mechanisms.find((m) => m.mechanismId === 'tower-left')!;
        const frontHinge = towerPose.creases.find((c) => c.id === 'tower-left-front-hinge')!;
        const apexRidge = towerPose.creases.find((c) => c.id === 'tower-left-apex-ridge')!;
        expect(vec3Distance(frontHinge.start, apexRidge.start)).toBeCloseTo(towerMech.riserLengthMm, 4);
      }
    }

    // Check deterministic stackLayer assignment & Craft Pro glueTabs3D
    const pose90 = solveStagePose(scene, 90);
    expect(pose90.baseFront.stackLayer).toBe(0);
    expect(pose90.baseBack.stackLayer).toBe(0);
    for (const mPose of pose90.mechanisms) {
      for (const panel of mPose.panels) {
        expect(panel.stackLayer).toBeGreaterThanOrEqual(1);
      }
    }
    expect(pose90.glueTabs3D?.length).toBeGreaterThan(0);
    expect(pose90.caption?.placement).toBe('front-apron');
  });

  it('solves A-frame standee 3D geometry and glides smoothly to craft tray below 45°', () => {
    expect(solveStandeeTrayProgress(90)).toBe(0);
    expect(solveStandeeTrayProgress(45)).toBe(0);
    expect(solveStandeeTrayProgress(30)).toBeCloseTo(0.5, 6);
    expect(solveStandeeTrayProgress(15)).toBe(1);
    expect(solveStandeeTrayProgress(0)).toBe(1);

    const doc = createSamplePlaysetDocument();
    const scene = compileScene(doc, TEST_CATALOG);
    const pose90 = solveStagePose(scene, 90);
    const pose0 = solveStagePose(scene, 0);

    expect(pose90.standees).toHaveLength(2);
    const k90 = pose90.standees[0]!;
    expect(k90.trayProgress).toBe(0);
    expect(k90.footCenterWorldMm.z).toBeCloseTo(36, 4);
    expect(k90.frontPanel.vertices.length).toBeGreaterThanOrEqual(4);
    expect(k90.backPanel.vertices.length).toBeGreaterThanOrEqual(4);
    expect(k90.basePanel.vertices).toHaveLength(4);

    // At 0° closed, standee glides cleanly past front edge (z > halfH = 63 mm) into craft tray
    const k0 = pose0.standees[0]!;
    expect(k0.trayProgress).toBe(1);
    expect(k0.footCenterWorldMm.z).toBeGreaterThan(doc.stage.heightMm * 0.5 + 10);

    // R18: Standee backgroundColor defaults to Warm Cream '#FAF5E8' and propagates custom hex to front/back/base panels
    expect(k90.frontPanel.color).toBe('#FAF5E8');
    expect(k90.backPanel.color).toBe('#FAF5E8');
    expect(k90.basePanel.color).toBe('#FAF5E8');

    const customBgDoc = {
      ...doc,
      standees: doc.standees.map((st, idx) =>
        idx === 0 ? { ...st, backgroundColor: '#D9EEDF' } : st,
      ),
      caption: {
        ...doc.caption!,
        placement: 'backdrop-header' as const,
        xMm: 15,
        yMm: 40,
        widthMm: 90,
        heightMm: 18,
        fontSizePt: 15,
      },
    };
    const customPose = solveStagePose(compileScene(customBgDoc, TEST_CATALOG), 90);
    expect(customPose.standees[0]!.frontPanel.color).toBe('#D9EEDF');
    expect(customPose.standees[0]!.backPanel.color).toBe('#D9EEDF');
    expect(customPose.standees[0]!.basePanel.color).toBe('#D9EEDF');
    expect(customPose.standees[1]!.frontPanel.color).toBe('#FAF5E8');
    expect(customPose.caption?.xMm).toBe(15);
    expect(customPose.caption?.yMm).toBe(40);
    expect(customPose.caption?.widthMm).toBe(90);
    expect(customPose.caption?.heightMm).toBe(18);
    expect(customPose.caption?.fontSizePt).toBe(15);
  });
});
