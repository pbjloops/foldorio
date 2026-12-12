import { describe, expect, it } from 'vitest';
import type {
  CompiledScene,
  CrossBridgeMechanism,
  FlatPiece2D,
  FoldorioDocument,
  ParallelStageMechanism,
  ResolvedStandee,
  VFoldMechanism,
} from '../../src/core/types.ts';
import {
  FOLDORIO_SCHEMA_VERSION,
  PAPER_STOCK_PRESETS,
  SCISSORS_SAFE_CONSTANTS,
} from '../../src/core/types.ts';
import {
  INTER_PIECE_GAP_MM,
  SHEET1_STRIP_RESERVE_MM,
  SHEET2_FOOTER_RESERVE_MM,
  buildGlueOrderStrip,
  getPlacementSheetBounds,
  packPiecesToSheets,
  unfoldScene,
} from '../../src/core/unfold/index.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import { hasInteriorCutPath } from '../../src/core/verify/index.ts';
import { computePrintBudget, verifyScene } from '../../src/core/verify/index.ts';
import {
  exportCricutSvgPages,
  exportCricutZipBundle,
  exportPreviewSvgPages,
  exportPrintablePdf,
} from '../../src/core/export/index.ts';
import { CATALOG_BY_ID, STARTER_SCENES } from '../../src/catalog/index.ts';

function makeStarterScene(options?: {
  stagePreset?: 'classroom-1sheet' | 'standard';
  paperStockId?: 'school-160' | 'cardstock-250';
  extraMechs?: CompiledScene['mechanisms'];
}): CompiledScene {
  const isStandard = options?.stagePreset === 'standard';
  const stageW = isStandard ? 220 : 180;
  const stageH = isStandard ? 150 : 126;
  const stockId = options?.paperStockId ?? 'school-160';
  const paperStock = PAPER_STOCK_PRESETS.find((p) => p.id === stockId) ?? PAPER_STOCK_PRESETS[0]!;

  const keepVFold: VFoldMechanism = {
    id: 'obj-keep',
    kind: 'v-fold',
    recipeId: 'castle-keep-vfold',
    name: 'Grand Castle Keep',
    nameDe: 'Burgturm',
    color: '#D8C8B0',
    secondaryColor: '#C9B79C',
    apexXMm: 0,
    direction: 1,
    frontAngleDeg: 45,
    backAngleDeg: 45,
    frontWingAngleDeg: 56,
    backWingAngleDeg: 56,
    ridgeLengthMm: 42,
    frontWingLengthMm: 27,
    backWingLengthMm: 27,
    foldDirection: 'inward',
    frontProfile: [{ x: 27, y: 18 }],
    backProfile: [{ x: 27, y: 18 }],
  };

  const watchtowerStage: ParallelStageMechanism = {
    id: 'obj-tower',
    kind: 'parallel-stage',
    recipeId: 'castle-watchtower',
    name: 'Corner Watchtower',
    nameDe: 'Wachturm',
    color: '#D4B896',
    secondaryColor: '#C2A382',
    tabPlacement: 'inward',
    xCenterMm: -44,
    widthMm: 34,
    ridgeWidthMm: 24,
    frontOffsetMm: 14,
    backOffsetMm: 32,
    riserLengthMm: 32,
    deckLengthMm: 14,
    riserLeftProfile: [{ x: 0, y: 22 }],
    riserRightProfile: [{ x: 34, y: 22 }],
    decals: [
      {
        id: 'tower-door',
        panel: 'stage-riser',
        points: [
          { x: 11, y: 0 },
          { x: 23, y: 0 },
          { x: 23, y: 14 },
          { x: 11, y: 14 },
        ],
        fill: '#7A5B42',
        strokeTier: 'major',
      },
    ],
  };

  const wallGateStage: ParallelStageMechanism = {
    id: 'obj-wall',
    kind: 'parallel-stage',
    recipeId: 'castle-wall-gate',
    name: 'Courtyard Battlement',
    nameDe: 'Burgmauer',
    color: '#CFC2AE',
    secondaryColor: '#BFB19C',
    tabPlacement: 'inward',
    xCenterMm: 42,
    widthMm: 44,
    frontOffsetMm: 18,
    backOffsetMm: 32,
    riserLengthMm: 32,
    deckLengthMm: 14,
  };

  const knightStandee: ResolvedStandee = {
    id: 'standee-knight',
    recipeId: 'castle-knight-standee',
    name: 'Brave Knight',
    nameDe: 'Tapferer Ritter',
    baseKind: 'a-frame',
    stagePosMm: { x: -24, z: 42 },
    yawDeg: 0,
    widthMm: 26,
    heightMm: 32,
    floorFlapMm: 14,
    topBridgeWidthMm: 14,
    glueTabMm: 10,
    silhouetteOutline: [
      { x: 0, y: 0 },
      { x: 26, y: 0 },
      { x: 24, y: 18 },
      { x: 20, y: 32 },
      { x: 6, y: 32 },
      { x: 2, y: 18 },
    ],
    color: '#A6BED6',
    secondaryColor: '#8CA8C4',
    frontDecals: [
      {
        id: 'knight-shield',
        panel: 'standee-front',
        points: [
          { x: 6, y: 8 },
          { x: 18, y: 8 },
          { x: 18, y: 20 },
          { x: 6, y: 20 },
        ],
        fill: '#E8C56B',
        strokeTier: 'major',
      },
    ],
    backDecals: [],
  };

  const dragonStandee: ResolvedStandee = {
    id: 'standee-dragon',
    recipeId: 'castle-dragon-standee',
    name: 'Pocket Dragon',
    nameDe: 'Kleiner Drache',
    baseKind: 'a-frame',
    stagePosMm: { x: 24, z: 42 },
    yawDeg: 0,
    widthMm: 26,
    heightMm: 32,
    floorFlapMm: 14,
    topBridgeWidthMm: 14,
    glueTabMm: 10,
    silhouetteOutline: [
      { x: 0, y: 0 },
      { x: 26, y: 0 },
      { x: 26, y: 16 },
      { x: 20, y: 32 },
      { x: 6, y: 32 },
      { x: 0, y: 16 },
    ],
    color: '#88C49E',
    secondaryColor: '#6EB087',
    frontDecals: [],
    backDecals: [],
  };

  const doc: FoldorioDocument = {
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
    id: 'storybook-castle',
    title: 'Storybook Castle',
    titleDe: 'Märchenburg',
    worldThemeId: 'storybook-castle',
    defaultAngleDeg: 90,
    stage: {
      preset: isStandard ? 'standard' : 'classroom-1sheet',
      widthMm: stageW,
      heightMm: stageH,
      paperStockId: stockId,
      edgeMarginMm: 3.0,
      floorColor: '#DCE8C5',
      backdropColor: '#CFE4F5',
      outerCoverColor: '#FFFDF7',
    },
    objects: [],
    standees: [],
    decals: [],
    caption: {
      title: 'Storybook Castle',
      titleDe: 'Märchenburg',
      author: 'Class 3b',
      authorDe: 'von Mia · Klasse 3b',
      placement: 'front-apron',
      style: 'ribbon',
      color: '#25292E',
    },
    print: {
      pageSize: 'A4',
      colorMode: 'color',
      marginMm: 10,
      includeCalibrationRuler: true,
      includeGlueOrderStrip: true,
      foldGuideStyle: 'on-piece',
      cricutSvgEnabled: false,
      locale: 'en',
    },
  };

  const halfD = stageH / 2;
  return {
    document: doc,
    paperStock,
    mechanisms: [keepVFold, watchtowerStage, wallGateStage, ...(options?.extraMechs ?? [])],
    standees: [knightStandee, dragonStandee],
    decals: [],
    stageDecals: [
      {
        id: 'moat-floor',
        panel: 'base-front',
        points: [
          { x: 12, y: 4 },
          { x: stageW - 12, y: 4 },
          { x: stageW - 12, y: 38 },
          { x: 12, y: 38 },
        ],
        fill: '#9BC8DE',
        strokeTier: 'detail',
      },
    ],
    caption: {
      title: 'Storybook Castle',
      titleDe: 'Märchenburg',
      author: 'Class 3b',
      authorDe: 'von Mia · Klasse 3b',
      placement: 'front-apron',
      style: 'ribbon',
      color: '#25292E',
      rectLocalMm: {
        minX: stageW / 2 - 60,
        maxX: stageW / 2 + 60,
        minY: halfD - 18,
        maxY: halfD - 2,
      },
    },
  };
}

function assertSheetLayoutValid(sheets: ReturnType<typeof packPiecesToSheets>, gapMm = INTER_PIECE_GAP_MM): void {
  const eps = 1e-4;
  for (const sheet of sheets) {
    const usableMaxX = sheet.pageWidthMm - sheet.marginMm;
    const usableMaxY = sheet.pageHeightMm - sheet.marginMm - sheet.bottomReserveMm;

    for (let i = 0; i < sheet.placements.length; i++) {
      const a = getPlacementSheetBounds(sheet.placements[i]!);
      expect(a.minX).toBeGreaterThanOrEqual(sheet.marginMm - eps);
      expect(a.minY).toBeGreaterThanOrEqual(sheet.marginMm - eps);
      expect(a.maxX).toBeLessThanOrEqual(usableMaxX + eps);
      expect(a.maxY).toBeLessThanOrEqual(usableMaxY + eps);

      for (let j = i + 1; j < sheet.placements.length; j++) {
        const b = getPlacementSheetBounds(sheet.placements[j]!);
        const separatedX = a.maxX + gapMm <= b.minX + eps || b.maxX + gapMm <= a.minX + eps;
        const separatedY = a.maxY + gapMm <= b.minY + eps || b.maxY + gapMm <= a.minY + eps;
        expect(separatedX || separatedY).toBe(true);
      }
    }
  }
}

describe('R1 3-Tier Bin-Packer & 1-Sheet Classroom Proof', () => {
  it('packs a 180x126 stage + 1 V-fold + 2 parallel-stage props + 2 A-frame standees into 1 sheet on BOTH A4 and US Letter with zero overlap or overflow', () => {
    const scene = makeStarterScene();

    const flatA4 = unfoldScene(scene, { pageSize: 'A4', marginMm: 10 });
    expect(flatA4.pieces).toHaveLength(6);
    expect(flatA4.sheets).toHaveLength(1);
    expect(flatA4.sheets[0]!.bottomReserveMm).toBe(SHEET1_STRIP_RESERVE_MM);
    assertSheetLayoutValid(flatA4.sheets);

    const flatLetter = unfoldScene(scene, { pageSize: 'LETTER', marginMm: 10 });
    expect(flatLetter.pieces).toHaveLength(6);
    expect(flatLetter.sheets).toHaveLength(1);
    expect(flatLetter.sheets[0]!.bottomReserveMm).toBe(SHEET1_STRIP_RESERVE_MM);
    assertSheetLayoutValid(flatLetter.sheets);
  });

  it('packs the exact R1 worst-case dimensions (180x126 + 58x58 + 46x66 + 46x66 + 2x 88x26) onto 1 sheet on BOTH A4 and US Letter', () => {
    const mkPiece = (
      id: string,
      kind: FlatPiece2D['kind'],
      widthMm: number,
      heightMm: number,
    ): FlatPiece2D => ({
      id,
      objectId: id,
      kind,
      label: id,
      pieceCode: id,
      widthMm,
      heightMm,
      cutOutlines: [],
      paths: [],
      glueTabs: [],
      fillPolygons: [],
      glueZones: [],
      bounds: { minX: 0, minY: 0, maxX: widthMm, maxY: heightMm },
    });

    const pieces: FlatPiece2D[] = [
      mkPiece('stage-base', 'stage-base', 180, 126),
      mkPiece('vfold', 'popup', 58, 58),
      mkPiece('prop-1', 'popup', 46, 66),
      mkPiece('prop-2', 'popup', 46, 66),
      mkPiece('standee-1', 'standee', 26, 88),
      mkPiece('standee-2', 'standee', 26, 88),
    ];

    for (const pageSize of ['A4', 'LETTER'] as const) {
      const sheets = packPiecesToSheets(pieces, {
        pageSize,
        marginMm: 10,
        gapMm: INTER_PIECE_GAP_MM,
        sheet1StripReserveMm: SHEET1_STRIP_RESERVE_MM,
        sheet2FooterReserveMm: SHEET2_FOOTER_RESERVE_MM,
      });
      expect(sheets).toHaveLength(1);
      assertSheetLayoutValid(sheets);
    }
  });

  it('rotates 220x150 standard stage to 90 deg on Sheet 1, packs standees in side lane, and uses 14 mm footer on Sheet 2+', () => {
    const scene = makeStarterScene({ stagePreset: 'standard' });
    const flat = unfoldScene(scene, { pageSize: 'A4', marginMm: 10 });
    expect(flat.sheets.length).toBeGreaterThanOrEqual(2);
    const stagePlacement = flat.sheets[0]!.placements.find((p) => p.pieceId === 'stage-base');
    expect(stagePlacement?.rotationDeg).toBe(90);
    // At least one standee fits opportunistically into Sheet 1's 32 mm side lane!
    const sheet1Standees = flat.sheets[0]!.placements.filter((p) => p.piece.kind === 'standee');
    expect(sheet1Standees.length).toBeGreaterThanOrEqual(1);
    expect(flat.sheets[1]!.bottomReserveMm).toBe(SHEET2_FOOTER_RESERVE_MM);
    assertSheetLayoutValid(flat.sheets);
  });
});

describe('R2/R3 Unfold Geometry (A-Frame Standees, Ridge Crests, Cross-Bridges, Bleed, Glue Order)', () => {
  it('unfolds one-piece closed-base A-frame standees into 26x88 mm strip with valley-mountain-valley creases and >= 12 mm top bridge', () => {
    const scene = makeStarterScene();
    const flat = unfoldScene(scene, { pageSize: 'A4' });

    const knight = flat.pieces.find((p) => p.objectId === 'standee-knight')!;
    expect(knight).toBeDefined();
    expect(knight.kind).toBe('standee');
    expect(knight.widthMm).toBeCloseTo(26, 2);
    expect(knight.heightMm).toBeCloseTo(88, 2); // 14 floor + 32 front + 32 back + 10 glue tab

    const valleys = knight.paths.filter((p) => p.kind === 'valley');
    const mountains = knight.paths.filter((p) => p.kind === 'mountain');
    expect(valleys).toHaveLength(2);
    expect(mountains).toHaveLength(1);

    const bridge = mountains[0]!;
    const bridgeLen = Math.hypot(
      bridge.points[1]!.x - bridge.points[0]!.x,
      bridge.points[1]!.y - bridge.points[0]!.y,
    );
    expect(bridgeLen).toBeGreaterThanOrEqual(SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM);

    // Self-closing glue tab & matching floor-flap glue zone
    expect(knight.glueTabs).toHaveLength(1);
    expect(knight.glueTabs[0]!.targetPage).toBe('self');
    expect(knight.glueZones).toHaveLength(1);
    expect(knight.glueZones[0]!.tabNumber).toBe(knight.glueTabs[0]!.tabNumber);

    // Bleed computed on front & back panels
    const panelFills = knight.fillPolygons.filter((f) => f.layer === 'panel');
    expect(panelFills.some((f) => (f.bleedPoints?.length ?? 0) >= 3)).toBe(true);
  });

  it('unfolds tapered parallel-stage with single closed outer perimeter, zero interior slits, continuous mountain ridge + 1.5 mm bleed', () => {
    const scene = makeStarterScene();
    const flat = unfoldScene(scene, { pageSize: 'A4' });
    const tower = flat.pieces.find((p) => p.objectId === 'obj-tower')!;
    expect(tower).toBeDefined();
    expect(tower.widthMm).toBeCloseTo(34, 2);
    expect(tower.heightMm).toBeCloseTo(66, 2); // 10 + 14 + 32 + 10

    // Strictly 1 closed outer cut perimeter and 0 interior slits
    expect(tower.cutOutlines).toHaveLength(1);
    expect(hasInteriorCutPath(tower)).toBe(false);

    // Inward tabs fold with mountain hinges + 1 continuous mountain ridge -> 3 mountain paths
    const mountainPaths = tower.paths.filter((p) => p.kind === 'mountain');
    expect(mountainPaths).toHaveLength(3);

    // Panel fills carry outer-cut bleedPoints
    const panelFills = tower.fillPolygons.filter((f) => f.layer === 'panel');
    expect(panelFills).toHaveLength(2);
    for (const pf of panelFills) {
      expect(pf.bleedPoints).toBeDefined();
      expect(pf.bleedPoints!.length).toBeGreaterThanOrEqual(3);
    }

    // Regression: hasInteriorCutPath flags any piece with an open interior slit path
    const tampered = {
      ...tower,
      paths: [
        ...tower.paths,
        {
          kind: 'cut' as const,
          points: [
            { x: 10, y: 20 },
            { x: 24, y: 20 },
          ],
          closed: false,
        },
      ],
    };
    expect(hasInteriorCutPath(tampered)).toBe(true);
  });

  it('unfolds dual-stage cross-bridges with side tabs targeting host stage pieces and orders glue strip topologically', () => {
    const drawbridge: CrossBridgeMechanism = {
      id: 'obj-bridge',
      kind: 'cross-bridge',
      recipeId: 'castle-drawbridge',
      name: 'Timber Drawbridge',
      nameDe: 'Zugbrücke',
      color: '#B5895A',
      xLeftMm: -27,
      xRightMm: 20,
      offsetMm: 14,
      targetPage: 'front',
      parentStageId: 'obj-tower',
      rightStageId: 'obj-wall',
      heightMm: 22,
    };

    const bannerTopper: VFoldMechanism = {
      id: 'obj-banner',
      kind: 'v-fold',
      recipeId: 'castle-banner-flag',
      name: 'Royal Pennant',
      nameDe: 'Burgfahne',
      color: '#D96B52',
      parentMount: {
        parentId: 'obj-wall',
        surface: 'stage-back-hinge',
      },
      apexXMm: 0,
      direction: 1,
      frontAngleDeg: 45,
      backAngleDeg: 45,
      frontWingAngleDeg: 55,
      backWingAngleDeg: 55,
      ridgeLengthMm: 22,
      frontWingLengthMm: 16,
      backWingLengthMm: 16,
      foldDirection: 'inward',
    };

    const scene = makeStarterScene({ extraMechs: [drawbridge, bannerTopper] });
    const flat = unfoldScene(scene, { pageSize: 'A4' });

    const bridgePiece = flat.pieces.find((p) => p.objectId === 'obj-bridge')!;
    expect(bridgePiece.glueTabs).toHaveLength(2);
    expect(bridgePiece.glueTabs[0]!.targetPieceId).toBe('piece-obj-tower');
    expect(bridgePiece.glueTabs[1]!.targetPieceId).toBe('piece-obj-wall');

    // Host stages receive hosted glue zones
    const towerPiece = flat.pieces.find((p) => p.objectId === 'obj-tower')!;
    const wallPiece = flat.pieces.find((p) => p.objectId === 'obj-wall')!;
    expect(towerPiece.glueZones.some((z) => z.objectId === 'obj-bridge')).toBe(true);
    expect(wallPiece.glueZones.some((z) => z.objectId === 'obj-bridge')).toBe(true);
    expect(wallPiece.glueZones.some((z) => z.objectId === 'obj-banner')).toBe(true);

    // Deterministic back-to-front topological glue order
    const strip = buildGlueOrderStrip(scene, flat.pieces);
    const ids = strip.map((s) => s.objectId);
    expect(strip[0]!.kind).toBe('stage');
    expect(ids.indexOf('obj-keep')).toBeLessThan(ids.indexOf('obj-tower'));
    expect(ids.indexOf('obj-tower')).toBeLessThan(ids.indexOf('obj-wall'));
    expect(ids.indexOf('obj-wall')).toBeLessThan(ids.indexOf('obj-bridge'));
    expect(ids.indexOf('obj-wall')).toBeLessThan(ids.indexOf('obj-banner'));
    expect(strip[strip.length - 1]!.kind).toBe('standee-group');
  });
});

describe('Live Integration Gate: All 10 Real Catalog Starter Scenes (compileScene -> verifyScene -> unfold -> PDF/SVG/ZIP)', () => {
  it('packs ALL 10 real starter worlds into 1 single sheet on BOTH A4 and US Letter with zero overlap, valid verification, and valid PDF/SVG/ZIP', () => {
    expect(STARTER_SCENES).toHaveLength(10);
    const starterIds = STARTER_SCENES.map((s) => s.id);
    expect(starterIds).toContain('starter-winter-village');
    expect(starterIds).toContain('starter-arctic-cove');
    expect(starterIds).toContain('starter-spring-garden');
    expect(starterIds).toContain('starter-autumn-meadow');

    for (const starterDoc of STARTER_SCENES) {
      const compiled = compileScene(starterDoc, CATALOG_BY_ID);
      const report = verifyScene(compiled);
      expect(report.valid, `${starterDoc.id} verifyScene failed`).toBe(true);

      const hasTiered = compiled.mechanisms.some(
        (m) => m.kind === 'parallel-stage' && m.tierRole === 'upper',
      );
      const topperCount = compiled.mechanisms.filter(
        (m) => m.kind === 'parallel-stage' && Boolean(m.riserTopper),
      ).length;
      const expectedPieceCount =
        1 + compiled.mechanisms.length + topperCount + compiled.standees.length;
      expect(expectedPieceCount).toBe((hasTiered ? 7 : 6) + topperCount);

      for (const pageSize of ['A4', 'LETTER'] as const) {
        const flat = unfoldScene(compiled, { pageSize, marginMm: 10 });
        expect(flat.sheets, `${starterDoc.id} (${pageSize}) must fit on 1 sheet`).toHaveLength(1);
        expect(flat.pieces).toHaveLength(expectedPieceCount);
        assertSheetLayoutValid(flat.sheets);

        const budget = computePrintBudget(compiled, flat, report);
        expect(budget.sheets).toBe(1);
        expect(budget.scissorsSafe).toBe('scissors-safe');

        // Verify live PDF (Color & B&W), Preview SVG, 96-DPI Cricut SVG, and PKZIP
        const pdfColor = exportPrintablePdf(compiled, flat, { pageSize, colorMode: 'color', locale: 'en' });
        const pdfBw = exportPrintablePdf(compiled, flat, { pageSize, colorMode: 'coloring-page', locale: 'de' });
        expect(pdfColor.byteLength).toBeGreaterThan(2000);
        expect(pdfBw.byteLength).toBeGreaterThan(2000);

        const previewPages = exportPreviewSvgPages(compiled, flat, { pageSize, colorMode: 'color' });
        expect(previewPages).toHaveLength(1);
        expect(previewPages[0]!.svg).toContain('<svg'); // R17: Starters render cleanly without fixed default caption ribbons

        const cricutPages = exportCricutSvgPages(compiled, flat, { pageSize });
        expect(cricutPages).toHaveLength(1);
        expect(cricutPages[0]!.svg).toContain('data-dpi="96"');

        const zipBytes = exportCricutZipBundle(compiled, flat, { pageSize });
        expect(zipBytes[0]).toBe(0x50);
        expect(zipBytes[1]).toBe(0x4b);
      }
    }
  });
});
