import { describe, expect, it } from 'vitest';
import type {
  CatalogMap,
  CatalogRecipe,
  CompiledScene,
  FoldorioDocument,
  ParallelStageMechanism,
} from '../../src/core/types.ts';
import {
  applyDragPreviewToDocument,
  applyResizeToDocument,
  buildAssemblyGuide,
  compileScene,
  computeMechanismTabFootprints,
  computePrintBudget,
  computeSafeResizeBounds,
  createBlankStageDocument,
  createDragSession,
  exportPreviewSvgPages,
  exportPrintablePdf,
  previewDrag,
  solveSnapPlacement,
  solveStagePose,
  unfoldScene,
  vec3Distance,
  verifyScene,
} from '../../src/core/index.ts';
import {
  archWindow,
  brickCourses,
  pt,
  round2,
  taperedDeckPolygon,
  taperedShoulderProfile,
  windmillSailPrimitives,
} from '../../src/catalog/primitives.ts';
import { TEST_CATALOG, TEST_PALETTE, TEST_STAGE_RECIPE } from './fixtures.ts';

const TEST_TIERED_KEEP_RECIPE: CatalogRecipe = {
  id: 'test-tiered-keep',
  world: 'storybook-castle',
  name: { en: 'Grand Castle Keep', de: 'Großer Burgturm' },
  primitive: 'tiered-stage',
  allowedZones: ['mid-stage', 'backdrop-spine'],
  nominalSizeMm: { widthMm: 54, heightMm: 47, depthMm: 20 },
  safeScaleRange: [0.75, 1.35],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => {
    const w1 = sizeMm.widthMm;
    const hTotal = sizeMm.heightMm;
    const d1 = sizeMm.depthMm;
    const ratio = 23 / 47;
    const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
    const h2 = round2(Math.max(14, hTotal - h1));
    const w2 = round2(Math.min(w1, Math.max(14, w1 * (28 / 54))));
    const d2 = 8.0;
    return {
      primitive: 'tiered-stage',
      lower: {
        heightRatio: ratio,
        artByPanel: {
          'stage-riser': [
            ...brickCourses(2, 2, w1 - 4, h1 - 4, 3, 5, 'secondary'),
            ...archWindow(w1 * 0.5, 1.5, Math.min(12, w1 * 0.24), Math.min(14, h1 * 0.62), 'secondary', 'trim'),
          ],
          'stage-deck': [
            { kind: 'rect', x: 2, y: 2, w: w1 - 4, h: d1 - 4, role: 'secondary', stroke: 'detail', bwFill: 'white' },
          ],
        },
      },
      upper: {
        widthMm: w2,
        offsetXMm: 0,
        depthMm: d2,
        artByPanel: {
          'stage-riser': [
            ...brickCourses(1.5, 1.5, w2 - 3, h2 - 3, 3, 3, 'secondary'),
            ...archWindow(w2 * 0.5, h2 * 0.24, Math.min(8, w2 * 0.3), Math.min(11, h2 * 0.45), 'accent', 'trim'),
          ],
          'stage-deck': [
            { kind: 'rect', x: 2, y: 1.5, w: w2 - 4, h: d2 - 3, role: 'roof', stroke: 'detail', bwFill: 'white' },
          ],
        },
      },
    };
  },
};

const TEST_OFFSET_BARN_RECIPE: CatalogRecipe = {
  id: 'test-tiered-barn-windmill',
  world: 'autumn-meadow',
  name: { en: 'Red Barn & Windmill', de: 'Rote Scheune & Windmühle' },
  primitive: 'tiered-stage',
  allowedZones: ['mid-stage', 'backdrop-spine'],
  nominalSizeMm: { widthMm: 54, heightMm: 47, depthMm: 20 },
  safeScaleRange: [0.85, 1.3],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => {
    const w1 = sizeMm.widthMm;
    const hTotal = sizeMm.heightMm;
    const d1 = sizeMm.depthMm;
    const ratio = 22 / 47;
    const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
    const h2 = round2(Math.max(14, hTotal - h1));
    const sx = w1 / 54;
    const w2 = round2(Math.min(w1, Math.max(14, 24 * sx)));
    const offsetXMm = round2(12 * sx);
    const d2 = 8.0;
    const upperProfile = taperedShoulderProfile(w2, h2, 0.74, 0.74);
    const sailR = round2(Math.min(w2 * 0.4, h2 * 0.38));
    return {
      primitive: 'tiered-stage',
      lower: {
        heightRatio: ratio,
        artByPanel: {
          'stage-riser': [
            { kind: 'rect', x: 3, y: 1.5, w: w1 - 6, h: h1 - 3, role: 'roof', stroke: 'major', bwFill: 'white' },
          ],
          'stage-deck': [
            { kind: 'rect', x: 2, y: 2, w: w1 - 4, h: d1 - 4, role: 'secondary', stroke: 'detail', bwFill: 'white' },
          ],
        },
      },
      upper: {
        widthMm: w2,
        offsetXMm,
        depthMm: d2,
        ...upperProfile,
        artByPanel: {
          'stage-riser': [
            { kind: 'rect', x: 1.5, y: 1.5, w: w2 - 3, h: h2 * 0.7, role: 'primary', stroke: 'major', bwFill: 'white' },
            ...windmillSailPrimitives(w2 * 0.5, h2 * 0.52, sailR),
          ],
          'stage-deck': [
            { kind: 'poly', points: taperedDeckPolygon(w2, d2, upperProfile.ridgeWidthMm, 2, 1.5), role: 'roof', stroke: 'detail', bwFill: 'white' },
          ],
        },
      },
    };
  },
};

const TEST_MIXED_TAB_WATCHTOWER_RECIPE: CatalogRecipe = {
  id: 'test-tall-watchtower',
  world: 'storybook-castle',
  name: { en: 'Tall Watchtower', de: 'Hoher Wachturm' },
  primitive: 'parallel-stage',
  allowedZones: ['mid-stage', 'foreground'],
  nominalSizeMm: { widthMm: 32, heightMm: 36, depthMm: 11 },
  safeScaleRange: [0.75, 1.3],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => {
    const w = sizeMm.widthMm;
    const h = sizeMm.heightMm;
    const d = sizeMm.depthMm;
    return {
      primitive: 'parallel-stage',
      preferredTabPlacement: { front: 'outward', back: 'inward' },
      artByPanel: {
        'stage-riser': [
          ...brickCourses(2, 2, w - 4, h - 4, 4, 3, 'secondary'),
          ...archWindow(w * 0.5, h * 0.35, 8, 12, 'accent', 'trim'),
        ],
        'stage-deck': [
          { kind: 'rect', x: 2, y: 2, w: w - 4, h: d - 4, role: 'roof', stroke: 'detail', bwFill: 'white' },
        ],
      },
    };
  },
};

const TIERED_CATALOG: CatalogMap = {
  ...TEST_CATALOG,
  [TEST_TIERED_KEEP_RECIPE.id]: TEST_TIERED_KEEP_RECIPE,
  [TEST_OFFSET_BARN_RECIPE.id]: TEST_OFFSET_BARN_RECIPE,
  [TEST_MIXED_TAB_WATCHTOWER_RECIPE.id]: TEST_MIXED_TAB_WATCHTOWER_RECIPE,
};

function makeTieredDoc(
  recipeId: string,
  opts?: {
    readonly paperStockId?: 'school-160' | 'cardstock-250';
    readonly preset?: 'classroom-1sheet' | 'standard';
    readonly xMm?: number;
    readonly flipX?: boolean;
    readonly scale?: number;
    readonly scaleX?: number;
    readonly scaleY?: number;
  },
): FoldorioDocument {
  const base = createBlankStageDocument({
    preset: opts?.preset ?? 'classroom-1sheet',
    paperStockId: opts?.paperStockId ?? 'school-160',
  });
  return {
    ...base,
    id: `doc-${recipeId}`,
    objects: [
      {
        id: 'keep-tiered-1',
        source: 'catalog',
        recipeId,
        zone: 'mid-stage',
        xMm: opts?.xMm ?? 0,
        depthSlot: 'mid',
        scale: opts?.scale ?? 1,
        ...(opts?.scaleX !== undefined ? { scaleX: opts.scaleX } : {}),
        ...(opts?.scaleY !== undefined ? { scaleY: opts.scaleY } : {}),
        ...(opts?.flipX ? { flipX: true } : {}),
      },
    ],
  };
}

describe('Wave 10 Stage 1: tiered-stage kinematics, 2*t clearance & mixed-tab parallel-stage', () => {
  it('solves 0°->180° rigid fold-flat kinematics for centered and offset (+12 mm) tiered-stage on 160 & 250 gsm', () => {
    const cases = [
      { label: 'centered 160gsm', doc: makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'school-160' }), expectedOffset: 0, t: 0.2 },
      { label: 'centered 250gsm', doc: makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'cardstock-250' }), expectedOffset: 0, t: 0.3 },
      { label: 'offset +12mm 160gsm', doc: makeTieredDoc(TEST_OFFSET_BARN_RECIPE.id, { paperStockId: 'school-160' }), expectedOffset: 12, t: 0.2 },
      { label: 'offset +12mm 250gsm', doc: makeTieredDoc(TEST_OFFSET_BARN_RECIPE.id, { paperStockId: 'cardstock-250' }), expectedOffset: 12, t: 0.3 },
      { label: 'flipped offset -12mm 250gsm', doc: makeTieredDoc(TEST_OFFSET_BARN_RECIPE.id, { paperStockId: 'cardstock-250', flipX: true }), expectedOffset: -12, t: 0.3 },
    ];

    const sweepAngles = [0, 1, 2, 5, 15, 30, 45, 60, 90, 120, 135, 150, 175, 178, 179, 180];

    for (const c of cases) {
      const compiled = compileScene(c.doc, TIERED_CATALOG);
      expect(compiled.mechanisms, c.label).toHaveLength(2);
      const lower = compiled.mechanisms[0]! as ParallelStageMechanism;
      const upper = compiled.mechanisms[1]! as ParallelStageMechanism;

      expect(lower.id).toBe('keep-tiered-1');
      expect(lower.ownerObjectId).toBe('keep-tiered-1');
      expect(lower.tierRole).toBe('lower');
      expect(lower.frontTabPlacement).toBe('inward');
      expect(lower.backTabPlacement).toBe('inward');

      expect(upper.id).toBe('keep-tiered-1__upper');
      expect(upper.ownerObjectId).toBe('keep-tiered-1');
      expect(upper.tierRole).toBe('upper');
      expect(upper.parentMount).toEqual({ parentId: 'keep-tiered-1', surface: 'stage-back-hinge' });
      expect(upper.xCenterMm).toBeCloseTo(lower.xCenterMm + c.expectedOffset, 2);
      expect(upper.frontTabPlacement).toBe('outward');
      expect(upper.backTabPlacement).toBe('inward');

      for (const angle of sweepAngles) {
        const pose = solveStagePose(compiled, angle);
        const lowerPose = pose.mechanisms.find((m) => m.mechanismId === lower.id)!;
        const upperPose = pose.mechanisms.find((m) => m.mechanismId === upper.id)!;
        expect(lowerPose.valid, `${c.label} lower @ ${angle}°`).toBe(true);
        expect(upperPose.valid, `${c.label} upper @ ${angle}°`).toBe(true);

        // Rigid link lengths preserved across 0°..180°
        const lf = lowerPose.creases.find((cr) => cr.id === `${lower.id}-front-hinge`)!;
        const la = lowerPose.creases.find((cr) => cr.id === `${lower.id}-apex-ridge`)!;
        const lb = lowerPose.creases.find((cr) => cr.id === `${lower.id}-back-hinge`)!;
        expect(vec3Distance(lf.start, la.start)).toBeCloseTo(lower.riserLengthMm, 3);
        expect(vec3Distance(lb.start, la.start)).toBeCloseTo(lower.deckLengthMm, 3);

        const uf = upperPose.creases.find((cr) => cr.id === `${upper.id}-front-hinge`)!;
        const ua = upperPose.creases.find((cr) => cr.id === `${upper.id}-apex-ridge`)!;
        const ub = upperPose.creases.find((cr) => cr.id === `${upper.id}-back-hinge`)!;
        const upperInset = (upper.widthMm - (upper.ridgeWidthMm ?? upper.widthMm)) * 0.5;
        expect(vec3Distance(uf.start, ua.start)).toBeCloseTo(
          Math.hypot(upper.riserLengthMm, upperInset),
          3,
        );
        expect(vec3Distance(ub.start, ua.start)).toBeCloseTo(
          Math.hypot(upper.deckLengthMm, upperInset),
          3,
        );
      }

      // 0° flat reach strictly inside halfDepth - edgeMargin - 2*t
      const pose0 = solveStagePose(compiled, 0);
      const zLimit2T = c.doc.stage.heightMm * 0.5 - c.doc.stage.edgeMarginMm - 2 * c.t;
      for (const mPose of pose0.mechanisms) {
        expect(mPose.boundingBox.maxZ, `${c.label} 0° maxZ`).toBeLessThanOrEqual(zLimit2T + 1e-3);
        expect(mPose.boundingBox.minZ, `${c.label} 0° minZ`).toBeGreaterThanOrEqual(-1e-3);
      }

      // 90° standing height ~47.0..48.0 mm (flat-ridge 2-tier total height + paper thickness)
      const pose90 = solveStagePose(compiled, 90);
      const upperPose90 = pose90.mechanisms.find((m) => m.mechanismId === upper.id)!;
      expect(upperPose90.boundingBox.maxY).toBeGreaterThanOrEqual(46.8);
      expect(upperPose90.boundingBox.maxY).toBeLessThanOrEqual(48.0);

      // 180° open flat closure
      const pose180 = solveStagePose(compiled, 180);
      const upperPose180 = pose180.mechanisms.find((m) => m.mechanismId === upper.id)!;
      expect(upperPose180.boundingBox.maxY).toBeLessThan(0.5);
      expect(upperPose180.boundingBox.minZ).toBeGreaterThanOrEqual(-(c.doc.stage.heightMm * 0.5 - c.doc.stage.edgeMarginMm));

      // Full verifyScene (including 0°..180° swept 3D collisions) passes with ZERO errors & ZERO warnings
      const report = verifyScene(compiled);
      expect(
        report.valid,
        `${c.label} diagnostics: ${report.diagnostics.map((d) => `${d.severity}:${d.code}:${d.message}`).join(' | ')}`,
      ).toBe(true);
      expect(report.diagnostics.filter((d) => d.severity === 'error')).toHaveLength(0);
      expect(report.diagnostics.filter((d) => d.severity === 'warning')).toHaveLength(0);
    }
  });

  it('enforces explicit 2*t clearance difference between 160 gsm (0.20 mm) and 250 gsm (0.30 mm) and maps invalidObjectIds to ownerObjectId', () => {
    const doc160 = makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'school-160' });
    const compiled160 = compileScene(doc160, TIERED_CATALOG);

    // Craft exact upper tier with 0° reach = H1(23) + H2(28.5) + D2(8.0) = 59.5 mm
    // classroom-1sheet zMax(2*t): 160gsm => 63 - 3 - 0.4 = 59.6 mm (PASS), 250gsm => 63 - 3 - 0.6 = 59.4 mm (FAIL!)
    const tweakUpper = (scene: CompiledScene): CompiledScene => ({
      ...scene,
      mechanisms: scene.mechanisms.map((m) =>
        m.id === 'keep-tiered-1__upper' && m.kind === 'parallel-stage'
          ? {
              ...m,
              backOffsetMm: 28.5,
              riserLengthMm: 28.5,
              frontOffsetMm: 8.0,
              deckLengthMm: 8.0,
              decals: undefined,
            }
          : m,
      ),
    });

    const rep160 = verifyScene(tweakUpper(compiled160));
    expect(rep160.valid).toBe(true);

    const doc250 = makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'cardstock-250' });
    const compiled250 = compileScene(doc250, TIERED_CATALOG);
    const rep250 = verifyScene(tweakUpper(compiled250));
    expect(rep250.valid).toBe(false);
    expect(rep250.diagnostics.some((d) => d.code === 'PAGE_OVERHANG' && d.objectId === 'keep-tiered-1__upper')).toBe(true);
    // invalidObjectIds MUST map back to ownerObjectId ('keep-tiered-1'), NOT 'keep-tiered-1__upper'
    expect(rep250.invalidObjectIds).toEqual(['keep-tiered-1']);
  });

  it('verifies mixed-tab separation (3.0 mm target / 2.0 mm floor), Tier 2 deck clearance (1.5 mm), and real 3D neighbor collisions', () => {
    const baseCompiled = compileScene(
      makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'cardstock-250' }),
      TIERED_CATALOG,
    );

    // 1. Tight back-tab separation: H2 = 12.5 mm => H2 - tabDepth(10) = 2.5 mm (warning, valid === true)
    const tightBack: CompiledScene = {
      ...baseCompiled,
      mechanisms: baseCompiled.mechanisms.map((m) =>
        m.id === 'keep-tiered-1__upper' && m.kind === 'parallel-stage'
          ? {
              ...m,
              backOffsetMm: 12.5,
              riserLengthMm: 12.5,
              decals: undefined,
            }
          : m,
      ),
    };
    const repTight = verifyScene(tightBack);
    expect(repTight.valid).toBe(true);
    expect(
      repTight.diagnostics.some(
        (d) => d.severity === 'warning' && (d.code === 'INWARD_TAB_SPINE_COLLISION' || d.code === 'TAB_OVERLAP_OR_OOB'),
      ),
    ).toBe(true);

    // 2. Violated back-tab floor: H2 = 11.5 mm => H2 - 10 = 1.5 mm < 2.0 mm (error, mapped to ownerObjectId)
    const badBack: CompiledScene = {
      ...baseCompiled,
      mechanisms: baseCompiled.mechanisms.map((m) =>
        m.id === 'keep-tiered-1__upper' && m.kind === 'parallel-stage'
          ? {
              ...m,
              backOffsetMm: 11.5,
              riserLengthMm: 11.5,
              decals: undefined,
            }
          : m,
      ),
    };
    const repBadBack = verifyScene(badBack);
    expect(repBadBack.valid).toBe(false);
    expect(repBadBack.invalidObjectIds).toEqual(['keep-tiered-1']);

    // 3. Violated Tier 2 front outward tab deck clearance: D1 = 19, D2 = 8.2 => margin = 0.8 mm < 1.5 mm
    const badDeckMargin: CompiledScene = {
      ...baseCompiled,
      mechanisms: baseCompiled.mechanisms.map((m) => {
        if (m.id === 'keep-tiered-1' && m.kind === 'parallel-stage') {
          return { ...m, frontOffsetMm: 19, deckLengthMm: 19, decals: undefined };
        }
        if (m.id === 'keep-tiered-1__upper' && m.kind === 'parallel-stage') {
          return { ...m, frontOffsetMm: 8.2, deckLengthMm: 8.2, decals: undefined };
        }
        return m;
      }),
    };
    const repBadDeck = verifyScene(badDeckMargin);
    expect(repBadDeck.valid).toBe(false);
    expect(repBadDeck.diagnostics.some((d) => d.code === 'TAB_OVERLAP_OR_OOB')).toBe(true);
    expect(repBadDeck.invalidObjectIds).toEqual(['keep-tiered-1']);

    // 4. Real 3D collision with an overlapping neighbor IS flagged
    const baseDoc = makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'school-160' });
    const collidingDoc: FoldorioDocument = {
      ...baseDoc,
      objects: [
        ...baseDoc.objects,
        {
          id: 'intruder-tower',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 10, // right inside keep-tiered-1 [-27, +27]
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };
    const repCollide = verifyScene(compileScene(collidingDoc, TIERED_CATALOG));
    expect(repCollide.valid).toBe(false);
    expect(repCollide.diagnostics.some((d) => d.code === 'SELF_INTERSECTION')).toBe(true);
    expect(repCollide.invalidObjectIds).toContain('keep-tiered-1');
    expect(repCollide.invalidObjectIds).toContain('intruder-tower');
  });

  it('compiles, verifies, and unfolds mixed-tab tall parallel-stage (front outward, back inward) cleanly', () => {
    const base = createBlankStageDocument({ paperStockId: 'cardstock-250' });
    const doc: FoldorioDocument = {
      ...base,
      objects: [
        {
          id: 'watchtower-1',
          source: 'catalog',
          recipeId: TEST_MIXED_TAB_WATCHTOWER_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };

    const compiled = compileScene(doc, TIERED_CATALOG);
    const tower = compiled.mechanisms[0]! as ParallelStageMechanism;
    expect(tower.widthMm).toBe(32);
    expect(tower.riserLengthMm).toBe(36);
    expect(tower.deckLengthMm).toBe(11);
    expect(tower.frontTabPlacement).toBe('outward');
    expect(tower.backTabPlacement).toBe('inward');

    const tabs = computeMechanismTabFootprints(compiled);
    expect(tabs).toHaveLength(2);
    expect(tabs[0]!.hostPage).toBe('front');
    expect(tabs[0]!.inwardTowardSpine).toBe(false);
    expect(tabs[1]!.hostPage).toBe('back');
    expect(tabs[1]!.inwardTowardSpine).toBe(true);

    const report = verifyScene(compiled);
    expect(report.valid, report.diagnostics.map((d) => d.message).join('; ')).toBe(true);
    expect(report.diagnostics.filter((d) => d.severity === 'error')).toHaveLength(0);

    // Unfold verifies independent hinge crease kinds: front=valley (outward), back=mountain (inward)
    const flat = unfoldScene(compiled);
    const piece = flat.pieces.find((p) => p.objectId === 'watchtower-1')!;
    expect(piece).toBeDefined();
    expect(piece.heightMm).toBeCloseTo(67.0, 1); // 10 + 11 + 36 + 10 = 67 mm <= 67.4 mm US Letter 1-sheet!

    // Find hinge creases at y = tabDepth (back hinge) and y = tabDepth + deck + riser (front hinge)
    const foldLines = piece.paths.filter((p) => p.kind === 'mountain' || p.kind === 'valley');
    const backCrease = foldLines.find((p) => Math.abs(p.points[0]!.y - 10) < 0.5 && Math.abs(p.points[1]!.y - 10) < 0.5);
    const frontCrease = foldLines.find((p) => Math.abs(p.points[0]!.y - 57) < 0.5 && Math.abs(p.points[1]!.y - 57) < 0.5);
    expect(backCrease?.kind).toBe('mountain');
    expect(frontCrease?.kind).toBe('valley');
  });

  it('unfolds tiered-stage with P1a/P1b piece codes, mixed creases, hosted deck glue zone, bilingual labels, and valid PDF/SVG export', () => {
    const base = createBlankStageDocument({ paperStockId: 'cardstock-250' });
    const doc: FoldorioDocument = {
      ...base,
      id: 'castle-tiered-combo',
      objects: [
        {
          id: 'keep-1',
          source: 'catalog',
          recipeId: TEST_TIERED_KEEP_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
        {
          id: 'tower-r',
          source: 'catalog',
          recipeId: TEST_MIXED_TAB_WATCHTOWER_RECIPE.id,
          zone: 'mid-stage',
          xMm: 52,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };

    const compiled = compileScene(doc, TIERED_CATALOG);
    expect(verifyScene(compiled).valid).toBe(true);

    const flat = unfoldScene(compiled, { pageSize: 'LETTER' });
    expect(flat.sheets.length).toBe(1);

    const towerPiece = flat.pieces.find((p) => p.objectId === 'tower-r')!;
    const lowerPiece = flat.pieces.find((p) => p.objectId === 'keep-1')!;
    const upperPiece = flat.pieces.find((p) => p.objectId === 'keep-1__upper')!;

    // Watchtower (D=11) comes first (P1), then Keep Lower (P2a) immediately followed by Keep Upper (P2b)
    expect(towerPiece.pieceCode).toBe('P1');
    expect(lowerPiece.pieceCode).toBe('P2a');
    expect(upperPiece.pieceCode).toBe('P2b');

    expect(lowerPiece.label).toBe('Grand Castle Keep (Lower)');
    expect(lowerPiece.labelDe).toBe('Großer Burgturm (Unten)');
    expect(upperPiece.label).toBe('Grand Castle Keep (Upper)');
    expect(upperPiece.labelDe).toBe('Großer Burgturm (Oben)');

    // Lower piece hosts Upper piece's front glue zone on its deck
    expect(lowerPiece.glueZones).toHaveLength(1);
    expect(lowerPiece.glueZones[0]!.objectId).toBe('keep-1__upper');

    // Upper piece has mixed hinge creases: back=mountain (inward), front=valley (outward)
    const upperFoldLines = upperPiece.paths.filter((p) => p.kind === 'mountain' || p.kind === 'valley');
    const uBack = upperFoldLines.find((p) => Math.abs(p.points[0]!.y - 10) < 0.5 && Math.abs(p.points[1]!.y - 10) < 0.5);
    const uFront = upperFoldLines.find((p) => Math.abs(p.points[0]!.y - 42) < 0.5 && Math.abs(p.points[1]!.y - 42) < 0.5);
    expect(uBack?.kind).toBe('mountain');
    expect(uFront?.kind).toBe('valley');

    // Glue-Order Strip orders Lower before Upper with bilingual EN + DE labels
    const popupStrip = flat.glueOrderStrip.filter((s) => s.kind === 'popup');
    const idxLower = popupStrip.findIndex((s) => s.objectId === 'keep-1');
    const idxUpper = popupStrip.findIndex((s) => s.objectId === 'keep-1__upper');
    expect(idxLower).toBeGreaterThanOrEqual(0);
    expect(idxUpper).toBe(idxLower + 1);
    expect(popupStrip[idxLower]!.labelEn).toBe('Grand Castle Keep (Lower)');
    expect(popupStrip[idxLower]!.labelDe).toBe('Großer Burgturm (Unten)');
    expect(popupStrip[idxUpper]!.labelEn).toBe('Grand Castle Keep (Upper)');
    expect(popupStrip[idxUpper]!.labelDe).toBe('Großer Burgturm (Oben)');

    // Build Guide aligns 1:1 with P2a/P2b, bilingual lower/upper titles, and sequential tabs
    const guide = buildAssemblyGuide(compiled, flat);
    const mechSteps = guide.steps.filter((s) => s.kind === 'mechanism');
    expect(mechSteps.map((s) => s.pieceLabel)).toEqual(['P1', 'P2a', 'P2b']);
    expect(mechSteps[1]!.titleEn).toBe('Grand Castle Keep (Lower)');
    expect(mechSteps[1]!.titleDe).toBe('Großer Burgturm (Unten)');
    expect(mechSteps[2]!.titleEn).toBe('Grand Castle Keep (Upper)');
    expect(mechSteps[2]!.titleDe).toBe('Großer Burgturm (Oben)');
    expect(mechSteps[2]!.builtMechanismIds).toContain('keep-1');

    // PrintBudget & SVG/PDF exports succeed cleanly
    const budget = computePrintBudget(compiled, flat);
    expect(budget.scissorsSafe).toBe('scissors-safe');
    const svgs = exportPreviewSvgPages(compiled, flat);
    expect(svgs).toHaveLength(1);
    expect(svgs[0]!.svg).toContain('P2a');
    expect(svgs[0]!.svg).toContain('P2b');
    const pdf = exportPrintablePdf(compiled, flat);
    expect(pdf.byteLength).toBeGreaterThan(500);
  });

  it('computes safe resize bounds, < 0.5 ms previewDrag, and multi-tier CachedProtoTier snap for tiered-stage', () => {
    const doc160 = makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'school-160' });
    const doc250 = makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'cardstock-250' });
    const docStd = makeTieredDoc(TEST_TIERED_KEEP_RECIPE.id, { paperStockId: 'cardstock-250', preset: 'standard' });

    const b160 = computeSafeResizeBounds(doc160, 'keep-tiered-1', TIERED_CATALOG)!;
    const b250 = computeSafeResizeBounds(doc250, 'keep-tiered-1', TIERED_CATALOG)!;
    const bStd = computeSafeResizeBounds(docStd, 'keep-tiered-1', TIERED_CATALOG)!;

    expect(b160.allowWidth).toBe(true);
    expect(b160.allowHeight).toBe(true);
    expect(b160.limitReasons.maxHeight).toBe('fold-flat-edge');
    // 250 gsm (2*0.30 mm) strictly tighter than 160 gsm (2*0.20 mm)
    expect(b250.safe.maxHeightMm).toBeLessThan(b160.safe.maxHeightMm);
    // Standard 2-sheet stage allows stretching to ~60 mm structural (~63.5 mm w/ crest)
    expect(bStd.safe.maxHeightMm).toBeGreaterThanOrEqual(58);
    // Play W2 >= 20 mm => minScaleX >= 20 / 28 = 0.715
    expect(b160.safe.minScaleX).toBeGreaterThanOrEqual(20 / 28 - 1e-3);
    // Pro W2 >= 14 mm => pro.minScaleX <= safe.minScaleX
    expect(b160.pro.minScaleX).toBeLessThanOrEqual(b160.safe.minScaleX);

    // Every Play safe bound extreme passes verifyScene on 160 & 250 gsm
    for (const [doc, bounds] of [
      [doc160, b160],
      [doc250, b250],
      [docStd, bStd],
    ] as const) {
      for (const patch of [
        { scale: bounds.safe.minScale },
        { scale: bounds.safe.maxScale },
        { scale: 1, scaleX: bounds.safe.minScaleX, scaleY: 1 },
        { scale: 1, scaleX: bounds.safe.maxScaleX, scaleY: 1 },
        { scale: 1, scaleX: 1, scaleY: bounds.safe.minScaleY },
        { scale: 1, scaleX: 1, scaleY: bounds.safe.maxScaleY },
      ]) {
        const resized = applyResizeToDocument(doc, 'keep-tiered-1', patch);
        const rep = verifyScene(compileScene(resized, TIERED_CATALOG));
        expect(
          rep.valid,
          `Resize failed for ${JSON.stringify(patch)}: ${rep.diagnostics.map((d) => d.message).join('; ')}`,
        ).toBe(true);
      }
    }

    // Drag session + previewDrag (< 0.5 ms) + neighbor collision
    const docWithTower: FoldorioDocument = {
      ...doc160,
      objects: [
        ...doc160.objects,
        {
          id: 'tower-r',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 56,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };
    const session = createDragSession(docWithTower, 'keep-tiered-1', TIERED_CATALOG)!;
    expect(session).not.toBeNull();
    expect(session.primitive).toBe('tiered-stage');

    const validMove = previewDrag(session, { x: -12, z: 20 });
    expect(validMove.valid).toBe(true);
    const committed = applyDragPreviewToDocument(docWithTower, 'keep-tiered-1', validMove);
    expect(verifyScene(compileScene(committed, TIERED_CATALOG)).valid).toBe(true);

    const blockedMove = previewDrag(session, { x: 40, z: 20 });
    expect(blockedMove.valid).toBe(false);

    // Performance check < 0.5 ms average
    for (let i = 0; i < 10; i++) previewDrag(session, { x: -20 + i * 2, z: 20 });
    const t0 = performance.now();
    for (let i = 0; i < 100; i++) previewDrag(session, { x: -50 + i, z: 20 });
    expect((performance.now() - t0) / 100).toBeLessThan(0.5);

    // solveSnapPlacement uses multi-tier CachedProtoTier.protoMechs[] to snap around existing tower
    const blankWithCenterTower: FoldorioDocument = {
      ...createBlankStageDocument({ paperStockId: 'cardstock-250' }),
      objects: [
        {
          id: 'center-tower',
          source: 'catalog',
          recipeId: TEST_STAGE_RECIPE.id,
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
        },
      ],
    };
    const snapRes = solveSnapPlacement(
      blankWithCenterTower,
      TEST_OFFSET_BARN_RECIPE,
      { x: 0, z: 20 },
      TIERED_CATALOG,
    );
    expect(snapRes.valid).toBe(true);
    expect(snapRes.snapped).toBe(true);
    expect(snapRes.placedObject).toBeDefined();
    const snappedDoc: FoldorioDocument = {
      ...blankWithCenterTower,
      objects: [...blankWithCenterTower.objects, snapRes.placedObject!],
    };
    expect(verifyScene(compileScene(snappedDoc, TIERED_CATALOG)).valid).toBe(true);
  });

  it('validates outer-edge taperedShoulderProfile, taperedDeckPolygon, and windmillSailPrimitives helpers', () => {
    for (const [w, d, ratio, shoulder] of [
      [23, 8, 0.72, 0.72],
      [24, 8, 0.68, 0.72],
      [28, 8, 0.7, 0.74],
      [32, 11, 0.68, 0.72],
      [44, 14, 0.74, 0.72],
    ] as const) {
      const recipe: CatalogRecipe = {
        id: `test-tapered-${w}`,
        world: 'storybook-castle',
        name: { en: 'Tapered Stage', de: 'Verjüngte Bühne' },
        primitive: 'parallel-stage',
        allowedZones: ['mid-stage'],
        nominalSizeMm: { widthMm: w, heightMm: 24, depthMm: d },
        safeScaleRange: [0.85, 1.2],
        defaultPalette: TEST_PALETTE,
        buildProfile: (sz) => {
          const prof = taperedShoulderProfile(sz.widthMm, sz.heightMm, ratio, shoulder);
          return {
            primitive: 'parallel-stage',
            preferredTabPlacement: { front: d >= 13.8 ? 'inward' : 'outward', back: 'inward' },
            ...prof,
            artByPanel: {
              'stage-riser': [
                {
                  kind: 'rect',
                  x: 2,
                  y: 2,
                  w: sz.widthMm - 4,
                  h: sz.heightMm * (shoulder - 0.04),
                  role: 'primary',
                  stroke: 'detail',
                  bwFill: 'white',
                },
              ],
              'stage-deck': [
                {
                  kind: 'poly',
                  points: taperedDeckPolygon(sz.widthMm, sz.depthMm, prof.ridgeWidthMm, 1.8, 1.4),
                  role: 'roof',
                  stroke: 'detail',
                  bwFill: 'white',
                },
              ],
            },
          };
        },
      };

      const base = createBlankStageDocument({ paperStockId: 'cardstock-250' });
      const doc: FoldorioDocument = {
        ...base,
        objects: [{ id: 'p1', source: 'catalog', recipeId: recipe.id, zone: 'mid-stage', xMm: 0, depthSlot: 'mid', scale: 1 }],
      };
      const compiled = compileScene(doc, { [recipe.id]: recipe });
      const rep = verifyScene(compiled);
      expect(
        rep.valid,
        `tapered(${w},${d},${ratio}) errors: ${rep.diagnostics.map((dg) => dg.message).join('; ')}`,
      ).toBe(true);
      expect(
        rep.diagnostics.filter((dg) => dg.severity === 'warning'),
        `tapered(${w},${d},${ratio}) warnings: ${rep.diagnostics.map((dg) => dg.message).join('; ')}`,
      ).toHaveLength(0);

      const flat = unfoldScene(compiled, { pageSize: 'A4' });
      for (const piece of flat.pieces) {
        expect(piece.cutOutlines).toHaveLength(1);
      }
    }

    // Validate windmillSailPrimitives B&W hygiene & strict bounding radius
    const cx = 12;
    const cy = 13;
    const radius = 9.0;
    const sails = windmillSailPrimitives(cx, cy, radius);
    expect(sails.length).toBeGreaterThanOrEqual(15);
    // Shadow primitive follows strict B&W hygiene: stroke:'none' & opacity < 0.999
    const shadow = sails.find((p) => p.stroke === 'none');
    expect(shadow).toBeDefined();
    expect(shadow!.opacity).toBeLessThan(0.999);
    // Every vertex/circle stays strictly within radiusMm of (cx, cy)
    for (const prim of sails) {
      if (prim.kind === 'poly' || prim.kind === 'polyline') {
        for (const v of prim.points) {
          expect(Math.hypot(v.x - cx, v.y - cy)).toBeLessThanOrEqual(radius + 0.05);
        }
      } else if (prim.kind === 'circle') {
        expect(Math.hypot(prim.cx - cx, prim.cy - cy) + prim.r).toBeLessThanOrEqual(radius + 0.05);
      }
    }
    // Sanity check pt helper imported cleanly
    expect(pt(1, 2)).toEqual({ x: 1, y: 2 });
  });
});
