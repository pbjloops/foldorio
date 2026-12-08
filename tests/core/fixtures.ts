import type { CatalogMap, CatalogRecipe, ColorRole, FoldorioDocument } from '../../src/core/types.ts';
import { createBlankStageDocument } from '../../src/core/model/index.ts';

export const TEST_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8c9b0',
  secondary: '#c4b196',
  roof: '#c96f53',
  foliage: '#6a9b68',
  accent: '#e6b85c',
  trim: '#6e5c4b',
};

export const TEST_V_FOLD_RECIPE: CatalogRecipe = {
  id: 'test-keep-vfold',
  world: 'storybook-castle',
  name: { en: 'Test Keep', de: 'Testburg' },
  primitive: 'v-fold',
  allowedZones: ['backdrop-spine'],
  nominalSizeMm: { widthMm: 54, heightMm: 46, depthMm: 24 },
  safeScaleRange: [0.85, 1.15],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => {
    const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
    return {
      primitive: 'v-fold',
      preferredWingAngleDeg: 55,
      artByPanel: {
        'v-front-wing': [
          { kind: 'rect', x: 10, y: 2, w: Math.max(6, wingLen * 0.35), h: 8, role: 'accent', stroke: 'detail' },
        ],
        'v-back-wing': [
          { kind: 'arch', cx: wingLen * 0.55, y: 2, w: 8, h: 10, role: 'trim', stroke: 'major' },
        ],
      },
    };
  },
};

export const TEST_STAGE_RECIPE: CatalogRecipe = {
  id: 'test-watchtower',
  world: 'storybook-castle',
  name: { en: 'Test Watchtower', de: 'Testturm' },
  primitive: 'parallel-stage',
  allowedZones: ['mid-stage', 'foreground'],
  canHostChildren: true,
  nominalSizeMm: { widthMm: 34, heightMm: 32, depthMm: 14 },
  safeScaleRange: [0.85, 1.15],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => {
    const w = sizeMm.widthMm;
    const h = sizeMm.heightMm;
    const d = sizeMm.depthMm;
    const crestH = Math.min(8, Math.max(4, d - 5));
    const bridgeHalf = Math.max(8, w * 0.28);
    const mid = w * 0.5;
    return {
      primitive: 'parallel-stage',
      ridgeCrestProfile: [
        { x: mid - bridgeHalf * 0.4, y: h },
        { x: mid - bridgeHalf * 0.4, y: h + crestH },
        { x: mid + bridgeHalf * 0.4, y: h + crestH },
        { x: mid + bridgeHalf * 0.4, y: h },
      ],
      artByPanel: {
        'stage-riser': [
          { kind: 'arch', cx: mid, y: 2, w: 10, h: 14, role: 'trim', stroke: 'major' },
          { kind: 'circle', cx: mid, cy: h - 7, r: 3, role: 'accent', stroke: 'detail' },
        ],
        'stage-deck': [
          { kind: 'rect', x: 3, y: 2, w: Math.max(6, w - 6), h: Math.max(4, d - 4), rx: 1, role: 'secondary' },
        ],
      },
    };
  },
};

export const TEST_WIDE_STAGE_RECIPE: CatalogRecipe = {
  id: 'test-wide-wall',
  world: 'storybook-castle',
  name: { en: 'Wide Wall', de: 'Breite Mauer' },
  primitive: 'parallel-stage',
  allowedZones: ['mid-stage', 'foreground'],
  canHostChildren: true,
  nominalSizeMm: { widthMm: 50, heightMm: 28, depthMm: 26 },
  safeScaleRange: [0.85, 1.15],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => ({
    primitive: 'parallel-stage',
    artByPanel: {
      'stage-riser': [{ kind: 'rect', x: 4, y: 4, w: sizeMm.widthMm - 8, h: sizeMm.heightMm - 8, role: 'primary' }],
    },
  }),
};

export const TEST_MOUNTED_TOPPER_RECIPE: CatalogRecipe = {
  id: 'test-banner-topper',
  world: 'storybook-castle',
  name: { en: 'Royal Pennant', de: 'Burgfahne' },
  primitive: 'v-fold',
  allowedZones: ['mounted-child'],
  nominalSizeMm: { widthMm: 28, heightMm: 22, depthMm: 16 },
  safeScaleRange: [0.9, 1.1],
  defaultPalette: TEST_PALETTE,
  buildProfile: () => ({
    primitive: 'v-fold',
    preferredWingAngleDeg: 55,
    artByPanel: {
      'v-front-wing': [{ kind: 'rect', x: 4, y: 3, w: 8, h: 6, role: 'accent' }],
    },
  }),
};

export const TEST_BRIDGE_RECIPE: CatalogRecipe = {
  id: 'test-bridge',
  world: 'storybook-castle',
  name: { en: 'Timber Bridge', de: 'Holzbrücke' },
  primitive: 'cross-bridge',
  allowedZones: ['mid-stage'],
  nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
  safeScaleRange: [0.85, 1.15],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => ({
    primitive: 'cross-bridge',
    artByPanel: {
      'cross-bridge': [
        { kind: 'rect', x: 2, y: 2, w: Math.max(4, sizeMm.widthMm - 4), h: Math.max(4, sizeMm.heightMm - 4), role: 'trim' },
      ],
    },
  }),
};

export const TEST_STANDEE_RECIPE: CatalogRecipe = {
  id: 'test-knight-standee',
  world: 'storybook-castle',
  name: { en: 'Brave Knight', de: 'Tapferer Ritter' },
  primitive: 'standee',
  allowedZones: ['floor-standee'],
  nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
  safeScaleRange: [0.85, 1.15],
  defaultPalette: TEST_PALETTE,
  buildProfile: (sizeMm) => {
    const w = sizeMm.widthMm;
    const h = sizeMm.heightMm;
    return {
      primitive: 'standee',
      silhouetteOutline: [
        { x: 0, y: 0 },
        { x: w, y: 0 },
        { x: w, y: h * 0.72 },
        { x: w * 0.75, y: h },
        { x: w * 0.25, y: h },
        { x: 0, y: h * 0.72 },
      ],
      topBridgeWidthMm: Math.max(12, w * 0.5),
      floorFlapMm: 14,
      frontArt: [
        { kind: 'circle', cx: w * 0.5, cy: h * 0.72, r: 5, role: 'accent', stroke: 'major' },
        { kind: 'rect', x: w * 0.3, y: 4, w: w * 0.4, h: 12, rx: 2, role: 'primary', stroke: 'detail' },
      ],
    };
  },
};

export const TEST_DECAL_RECIPE: CatalogRecipe = {
  id: 'test-moat-decal',
  world: 'storybook-castle',
  name: { en: 'Courtyard Moat', de: 'Burggraben' },
  primitive: 'decal',
  allowedZones: ['surface-decal'],
  nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
  safeScaleRange: [1, 1],
  defaultPalette: TEST_PALETTE,
  buildProfile: (_sizeMm, _palette, ctx) => {
    const sw = ctx?.stageWidthMm ?? 180;
    const sh = ctx?.stageHalfDepthMm ?? 63;
    return {
      primitive: 'decal',
      target: 'stage-floor',
      stageParametric: true,
      art: [
        { kind: 'rect', x: 10, y: 4, w: sw - 20, h: Math.max(12, sh - 24), rx: 4, role: 'secondary', stroke: 'detail' },
      ],
    };
  },
};

export const TEST_CATALOG: CatalogMap = {
  [TEST_V_FOLD_RECIPE.id]: TEST_V_FOLD_RECIPE,
  [TEST_STAGE_RECIPE.id]: TEST_STAGE_RECIPE,
  [TEST_WIDE_STAGE_RECIPE.id]: TEST_WIDE_STAGE_RECIPE,
  [TEST_MOUNTED_TOPPER_RECIPE.id]: TEST_MOUNTED_TOPPER_RECIPE,
  [TEST_BRIDGE_RECIPE.id]: TEST_BRIDGE_RECIPE,
  [TEST_STANDEE_RECIPE.id]: TEST_STANDEE_RECIPE,
  [TEST_DECAL_RECIPE.id]: TEST_DECAL_RECIPE,
};

export function createSamplePlaysetDocument(): FoldorioDocument {
  const blank = createBlankStageDocument({ title: 'Storybook Castle', titleDe: 'Märchenburg' });
  return {
    ...blank,
    id: 'sample-castle',
    worldThemeId: 'storybook-castle',
    objects: [
      {
        id: 'keep-1',
        source: 'catalog',
        recipeId: TEST_V_FOLD_RECIPE.id,
        zone: 'backdrop-spine',
        xMm: -15,
        depthSlot: 'far',
        scale: 1,
      },
      {
        id: 'tower-left',
        source: 'catalog',
        recipeId: TEST_STAGE_RECIPE.id,
        zone: 'mid-stage',
        xMm: -58,
        depthSlot: 'mid',
        scale: 1,
      },
      {
        id: 'tower-right',
        source: 'catalog',
        recipeId: TEST_STAGE_RECIPE.id,
        zone: 'mid-stage',
        xMm: 54,
        depthSlot: 'mid',
        scale: 1,
      },
    ],
    standees: [
      {
        id: 'knight-1',
        source: 'catalog',
        recipeId: TEST_STANDEE_RECIPE.id,
        baseKind: 'a-frame',
        stagePosMm: { x: -40, z: 36 },
        yawDeg: 10,
        scale: 1,
      },
      {
        id: 'knight-2',
        source: 'catalog',
        recipeId: TEST_STANDEE_RECIPE.id,
        baseKind: 'a-frame',
        stagePosMm: { x: 40, z: 36 },
        yawDeg: -10,
        scale: 1,
      },
    ],
    decals: [
      {
        id: 'moat-1',
        recipeId: TEST_DECAL_RECIPE.id,
        target: 'stage-floor',
        posMm: { x: 0, y: 20 },
        rotationDeg: 0,
        scale: 1,
      },
    ],
    caption: {
      title: 'Storybook Castle',
      titleDe: 'Märchenburg',
      author: 'Class 3b',
      authorDe: 'Klasse 3b',
      placement: 'front-apron',
      style: 'ribbon',
    },
  };
}
