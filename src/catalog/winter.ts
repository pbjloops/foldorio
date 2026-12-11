/**
 * Foldorio CC0-1.0 Catalog — World 7: Snowy Alpine Village (Winterdorf)
 * 10 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  brickCourses,
  gableHouse,
  layeredConifer,
  ovalPolygon,
  pointedSpireCrest,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  starPolygon,
  timberPlanks,
  vFoldWingPt,
} from './primitives.ts';

const WINTER_CHALET_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8be9e',   // Warm chalet spruce timber
  secondary: '#c9d9e6', // Frosted alpine stone foundation
  roof: '#d99882',      // Cozy terracotta chalet roof
  foliage: '#8eb8a2',   // Frosted alpine spruce
  accent: '#f2d682',    // Warm hearth window glow
  trim: '#f6f8fa',      // Fresh alpine snow
};

const WINTER_CLOCK_TOWER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dfd6c8',   // Warm alpine village plaster & stone
  secondary: '#c8b092', // Carved timber framing & beams
  roof: '#d99888',      // Snow-dusted alpine terracotta steeple
  foliage: '#90baa6',   // Evergreen holiday pine garlands
  accent: '#f4dc84',    // Golden village clock face & brass bell
  trim: '#f7f9fb',      // Fresh powder snow drifts
};

const WINTER_LODGE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dbb994',   // Honey cedar lodge logs
  secondary: '#c8a582', // Shaded timber beams
  roof: '#d6927c',      // Cinnamon shingle roof
  foliage: '#92baa4',   // Evergreen wreath sage
  accent: '#f4d984',    // Cozy lantern window gold
  trim: '#f7f8fa',      // Snow-dusted trim
};

const WINTER_SPRUCE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#90baa6',   // Frosted mountain spruce
  secondary: '#d4b490', // Cedar tree trunks
  roof: '#e6a89c',      // Winter berry garland
  foliage: '#a6ccb8',   // Sunlit frosted needles
  accent: '#f4dc88',    // Golden treetop stars
  trim: '#f7f9fb',      // Fluffy snow-laden boughs
};

const WINTER_SLED_HILL_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c8dceb',   // Winter hill frost blue
  secondary: '#d8bfa0', // Wooden cocoa booth timber
  roof: '#e49e94',      // Striped berry awning
  foliage: '#92baa4',   // Trackside pine sapling
  accent: '#f2d884',    // Warm cocoa booth lantern
  trim: '#f8fafc',      // Fresh powder snow slope
};

const WINTER_BRIDGE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8d4cc',   // Frosted granite stone
  secondary: '#c4c0b8', // Cut bridge ashlar mortar
  roof: '#dca296',      // Winter ribbon bow
  foliage: '#92baa4',   // Pine-bough rail garland
  accent: '#f2d884',    // Glowing bridge lanterns
  trim: '#f7f9fb',      // Snow-capped parapet
};

const WINTER_CLOUD_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c2d8ea',   // Soft winter twilight blue
  secondary: '#dceaf4', // Frosted snowflake mist
  roof: '#e2b6c8',      // Rosy dusk tint
  foliage: '#a0c8be',   // Frost mint highlight
  accent: '#f5de8a',    // Twinkling winter star gold
  trim: '#f8fafc',      // Fluffy snow cloud white
};

const WINTER_POND_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#add4e6',   // Frozen skating pond ice
  secondary: '#d6e9f2', // Skate-blade frost swirl
  roof: '#e4a69a',      // Cozy pond marker flag
  foliage: '#94bca8',   // Snow-rimmed evergreen edge
  accent: '#e2d0b4',    // Village stepping stones
  trim: '#f7f9fb',      // Snowy pond bank
};

const WINTER_SLEDDER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ec4dc',   // Cozy sky-blue winter parka
  secondary: '#d8b68e', // Wooden toboggan sled
  roof: '#e49c96',      // Knitted berry scarf & beanie
  foliage: '#94bca6',   // Pine patch base
  accent: '#f4d884',    // Warm mittens & pom-pom
  trim: '#f8f6f2',      // Rosy cheek & snow trim
};

const WINTER_SNOWMAN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a2c2d8',   // Winter top hat frost blue
  secondary: '#c8d8e6', // Frosty buttons & shadow
  roof: '#e69e94',      // Cozy striped winter scarf
  foliage: '#94bca4',   // Holly leaf & twig arms
  accent: '#f0b882',    // Cheerful carrot nose
  trim: '#f8fafc',      // Round snowball body
};

export const WINTER_RECIPES: readonly CatalogRecipe[] = [
  // 1. Snowy Mountain Chalet (Starter Centerpiece 2-Story Tiered-Stage)
  {
    id: 'winter-chalet-vfold',
    world: 'winter-village',
    name: { en: 'Snowy Mountain Chalet', de: 'Schneechalet' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 54, heightMm: 46, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_CHALET_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 22 / 46;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 54;
      const w2 = round2(Math.min(w1, Math.max(14, 30 * sx)));
      const d2 = round2(Math.max(6.0, Math.min(8.0, d1 - 11.5)));
      const crestH = safeCrestHeight(3.5, d2);

      // Lower story: Stone & Timber Alpine Lodge (54 × 22 × 20 nominal)
      const lowerRiserArt: ArtPrimitive[] = [
        // Frosted alpine stone foundation band along lower 36%
        {
          kind: 'rect',
          x: 1.4,
          y: 0.8,
          w: round2(w1 - 2.8),
          h: round2(h1 * 0.36),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...brickCourses(1.8, 1.0, w1 - 3.6, h1 * 0.34, 2, 6, 'trim'),
        // Warm chalet timber log courses above stone base
        ...timberPlanks(1.6, h1 * 0.38, w1 - 3.2, h1 * 0.44, 4, 'roof'),
        // Snowy eaves cast shadow onto timber wall
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 5.4),
          w: round2(w1 - 2.4),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Thick fresh snow blanket along lodge eaves
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 3.6),
          w: round2(w1 - 2.4),
          h: 2.8,
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Arched cozy chalet timber entrance door
        {
          kind: 'arch',
          cx: round2(w1 * 0.5),
          y: 0.8,
          w: round2(w1 * 0.21),
          h: round2(h1 * 0.56),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Festive alpine pine wreath on lodge door
        {
          kind: 'circle',
          cx: round2(w1 * 0.5),
          cy: round2(h1 * 0.38),
          r: round2(Math.min(2.2, h1 * 0.11)),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glowing hearth window halos left & right
        {
          kind: 'rect',
          x: round2(w1 * 0.14),
          y: round2(h1 * 0.34),
          w: round2(w1 * 0.2),
          h: round2(h1 * 0.38),
          rx: 2.2,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.66),
          y: round2(h1 * 0.34),
          w: round2(w1 * 0.2),
          h: round2(h1 * 0.38),
          rx: 2.2,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Mullioned chalet hearth windows
        {
          kind: 'rect',
          x: round2(w1 * 0.17),
          y: round2(h1 * 0.38),
          w: round2(w1 * 0.14),
          h: round2(h1 * 0.28),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.24, h1 * 0.38), pt(w1 * 0.24, h1 * 0.66)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.17, h1 * 0.52), pt(w1 * 0.31, h1 * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.69),
          y: round2(h1 * 0.38),
          w: round2(w1 * 0.14),
          h: round2(h1 * 0.28),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.76, h1 * 0.38), pt(w1 * 0.76, h1 * 0.66)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.69, h1 * 0.52), pt(w1 * 0.83, h1 * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        // Frosted alpine spruce bushes flanking the stone lodge corners
        {
          kind: 'poly',
          points: [pt(w1 * 0.04, 1.0), pt(w1 * 0.13, 1.0), pt(w1 * 0.085, h1 * 0.4)],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [pt(w1 * 0.87, 1.0), pt(w1 * 0.96, 1.0), pt(w1 * 0.915, h1 * 0.4)],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        // Snow-dusted chalet veranda deck
        {
          kind: 'rect',
          x: 1.8,
          y: 1.6,
          w: round2(w1 - 3.6),
          h: round2(Math.max(4, d1 - 3.2)),
          rx: 1.5,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        ...timberPlanks(2.5, 2.4, w1 - 5.0, Math.max(3, d1 - 4.8), 3, 'secondary'),
      ];

      // Upper story: Balcony & Alpine Gable (30 × 24 × 8 nominal, C2 = 3.5)
      const upperRiserArt: ArtPrimitive[] = [
        // Chalet upper spruce timber planks
        ...timberPlanks(1.6, 1.4, w2 - 3.2, h2 * 0.66, 4, 'roof'),
        // Gable roof overhang cast shadow
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h2 * 0.64),
          w: round2(w2 - 2.8),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Terracotta alpine gable roof eaves
        {
          kind: 'poly',
          points: [
            pt(1.0, h2 * 0.68),
            pt(w2 - 1.0, h2 * 0.68),
            pt(w2 * 0.72, h2 - 1.2),
            pt(w2 * 0.28, h2 - 1.2),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Thick fresh snow blanket crowning the alpine gable
        {
          kind: 'poly',
          points: [
            pt(1.6, h2 * 0.76),
            pt(w2 * 0.5, h2 - 0.8),
            pt(w2 - 1.6, h2 * 0.76),
            pt(w2 - 2.4, h2 * 0.7),
            pt(w2 * 0.5, h2 * 0.88),
            pt(2.4, h2 * 0.7),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm candlelit attic balcony window glow halo
        {
          kind: 'rect',
          x: round2(w2 * 0.24),
          y: round2(h2 * 0.3),
          w: round2(w2 * 0.52),
          h: round2(h2 * 0.34),
          rx: 2.2,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Double alpine balcony french doors / window
        {
          kind: 'rect',
          x: round2(w2 * 0.3),
          y: round2(h2 * 0.32),
          w: round2(w2 * 0.4),
          h: round2(h2 * 0.3),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w2 * 0.5, h2 * 0.32), pt(w2 * 0.5, h2 * 0.62)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w2 * 0.3, h2 * 0.47), pt(w2 * 0.7, h2 * 0.47)],
          role: 'trim',
          stroke: 'detail',
        },
        // Carved wooden alpine balcony railing across lower tier
        {
          kind: 'rect',
          x: 1.6,
          y: 1.0,
          w: round2(w2 - 3.2),
          h: round2(h2 * 0.24),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Vertical carved balcony balusters
        ...[0.2, 0.35, 0.5, 0.65, 0.8].map(
          (f): ArtPrimitive => ({
            kind: 'polyline',
            points: [pt(w2 * f, 1.4), pt(w2 * f, h2 * 0.26)],
            role: 'trim',
            stroke: 'detail',
          }),
        ),
        // Fluffy snow drift along balcony top rail
        {
          kind: 'rect',
          x: 1.6,
          y: round2(h2 * 0.25),
          w: round2(w2 - 3.2),
          h: 1.8,
          rx: 0.9,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twinkling golden alpine star in gable peak
        {
          kind: 'circle',
          cx: round2(w2 * 0.5),
          cy: round2(h2 * 0.77),
          r: 1.5,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 1.8,
          y: 1.4,
          w: round2(w2 - 3.6),
          h: round2(Math.max(3.2, d2 - 2.8)),
          rx: 1.0,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      return {
        primitive: 'tiered-stage',
        lower: {
          heightRatio: ratio,
          ridgeWidthMm: safeRidgeWidth(w1, 1.0),
          artByPanel: {
            'stage-riser': lowerRiserArt,
            'stage-deck': lowerDeckArt,
          },
        },
        upper: {
          widthMm: w2,
          offsetXMm: 0,
          depthMm: d2,
          ridgeWidthMm: safeRidgeWidth(w2, 1.0),
          ridgeCrestProfile: pointedSpireCrest(w2, h2, crestH),
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 2. Cozy Timber Lodge (Starter Parallel-Stage Prop)
  {
    id: 'winter-lodge-stage',
    world: 'winter-village',
    name: { en: 'Cozy Timber Lodge', de: 'Winterhütte' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_LODGE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Roof eave cast shadow onto lodge timber logs
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 6.8),
          w: round2(W - 3),
          h: 2.8,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Horizontal honey-cedar log courses
        ...timberPlanks(1.5, 2, W - 3, H - 5, 6, 'secondary'),
        // Snow-dusted eave trim along top
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 4.2),
          w: round2(W - 3),
          h: 3.0,
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Arched wooden lodge doorway
        {
          kind: 'arch',
          cx: round2(W * 0.34),
          y: 0.8,
          w: round2(W * 0.28),
          h: round2(H * 0.52),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Evergreen wreath hanging on lodge door
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.34),
          r: 2.3,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm cozy hearth halo behind lodge window
        {
          kind: 'rect',
          x: round2(W * 0.52),
          y: round2(H * 0.24),
          w: round2(W * 0.38),
          h: round2(H * 0.42),
          rx: 3.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Warm glowing mullioned window
        {
          kind: 'rect',
          x: round2(W * 0.58),
          y: round2(H * 0.3),
          w: round2(W * 0.26),
          h: round2(H * 0.3),
          rx: 1.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.71, H * 0.3), pt(W * 0.71, H * 0.6)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.58, H * 0.45), pt(W * 0.84, H * 0.45)],
          role: 'trim',
          stroke: 'detail',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, Math.max(4, D - 4), 3, 'roof'),
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.3, Math.max(2.6, D * 0.28), 10),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: gableHouse(W, H, crestH, 10),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 3. Snow-Laden Pines (Starter Parallel-Stage Prop, hosts children)
  {
    id: 'winter-spruce-grove',
    world: 'winter-village',
    name: { en: 'Snow-Laden Pines', de: 'Schneetannen' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 42, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_SPRUCE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Twin cedar tree trunks
        {
          kind: 'rect',
          x: round2(W * 0.24),
          y: 0.6,
          w: round2(W * 0.14),
          h: round2(H * 0.26),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.62),
          y: 0.6,
          w: round2(W * 0.14),
          h: round2(H * 0.26),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lower spruce bough tier
        {
          kind: 'poly',
          points: [pt(W * 0.08, H * 0.22), pt(W * 0.5, H * 0.64), pt(W * 0.92, H * 0.22)],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Bough cast shadow beneath upper frosted tier
        {
          kind: 'poly',
          points: [pt(W * 0.2, H * 0.44), pt(W * 0.5, H * 0.5), pt(W * 0.8, H * 0.44), pt(W * 0.5, H * 0.38)],
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
          smooth: true,
        },
        // Upper frosted spruce tier
        {
          kind: 'poly',
          points: [pt(W * 0.16, H * 0.48), pt(W * 0.5, H * 0.92), pt(W * 0.84, H * 0.48)],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fresh snow cap resting on upper spruce peak
        {
          kind: 'poly',
          points: [pt(W * 0.34, H * 0.72), pt(W * 0.5, H * 0.92), pt(W * 0.66, H * 0.72)],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cheerful golden star & winter berries
        {
          kind: 'circle',
          cx: round2(W * 0.36),
          cy: round2(H * 0.4),
          r: 2.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.64),
          cy: round2(H * 0.4),
          r: 2.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.2, D * 0.32)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.66),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.2, D * 0.32)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: layeredConifer(W, H, crestH),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 4. Sledding Hill & Booth (Mid-stage / Foreground V-Fold)
  {
    id: 'winter-sled-hill',
    world: 'winter-village',
    name: { en: 'Sledding Hill & Booth', de: 'Rodelhügel' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_SLED_HILL_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const lanternPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.42);
      const wingArt: ArtPrimitive[] = [
        // Sweeping snowy sledding slope
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.78, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.34),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cozy cocoa booth awning near ridge
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.62),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin curving sled runner tracks
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.26),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.68, 0.08),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        // Warm cocoa booth lantern glow
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: 2.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'v-fold',
        preferredWingAngleDeg: beta,
        artByPanel: {
          'v-front-wing': wingArt,
          'v-back-wing': wingArt,
        },
      };
    },
  },

  // 5. Frosted Stone Bridge (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'winter-stone-bridge',
    world: 'winter-village',
    name: { en: 'Frosted Stone Bridge', de: 'Winterbrücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: WINTER_BRIDGE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        ...brickCourses(2, 2, W - 4, H - 6, 3, 5, 'secondary'),
        // Central stone span arch
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.34),
          h: round2(H * 0.5),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fresh snow blanket along top parapet
        {
          kind: 'rect',
          x: 2,
          y: round2(H - 4.6),
          w: round2(W - 4),
          h: 3.2,
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin warm bridge lanterns
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.54),
          r: 2.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.54),
          r: 2.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Frosted pine bough center medallion
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.68, 4.4, 2.0, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'cross-bridge',
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Snow Cloud & Stars (Mounted Child Compact V-Fold Topper)
  {
    id: 'winter-snow-cloud',
    world: 'winter-village',
    name: { en: 'Snow Cloud & Stars', de: 'Schneewolke & Sterne' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 30, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: WINTER_CLOUD_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const cloudA = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.24);
      const cloudB = vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.22);
      const starPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.54);
      const wingArt: ArtPrimitive[] = [
        // Fluffy snow cloud puffs
        {
          kind: 'circle',
          cx: cloudA.x,
          cy: cloudA.y,
          r: 3.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: cloudB.x,
          cy: cloudB.y,
          r: 2.6,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twinkling winter star
        {
          kind: 'poly',
          points: starPolygon(starPt.x, starPt.y, 2.8, 1.3),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'v-fold',
        preferredWingAngleDeg: beta,
        artByPanel: {
          'v-front-wing': wingArt,
          'v-back-wing': wingArt,
        },
      };
    },
  },

  // 7. Frozen Skating Pond (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'winter-pond-decal',
    world: 'winter-village',
    name: { en: 'Frozen Skating Pond', de: 'Eisteich & Schneepfad' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_POND_PALETTE,
    buildProfile: (_sizeMm, _palette, stageContext) => {
      const stageW = stageContext?.stageWidthMm ?? 180;
      const halfD = stageContext?.stageHalfDepthMm ?? 63;
      const marginX = 10;
      const usableW = Math.max(80, stageW - marginX * 2);
      const yMin = 3;
      const yMax = Math.max(24, halfD - 20);
      const h = yMax - yMin;
      const cx = stageW / 2;

      const art: ArtPrimitive[] = [
        // Soft snowy pond embankment oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.44, h * 0.42, 16),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Crystalline frozen skating pond center
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.28, h * 0.3, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Graceful skate-blade figure-eight swirl lines
        {
          kind: 'polyline',
          points: [
            pt(cx - 18, yMin + h * 0.52),
            pt(cx - 8, yMin + h * 0.4),
            pt(cx + 8, yMin + h * 0.6),
            pt(cx + 18, yMin + h * 0.48),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Snowy footpath stepping stones left & right
        {
          kind: 'circle',
          cx: round2(marginX + usableW * 0.14),
          cy: round2(yMin + h * 0.5),
          r: 4.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(stageW - marginX - usableW * 0.14),
          cy: round2(yMin + h * 0.52),
          r: 4.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Frosted spruce clusters along pond edge
        {
          kind: 'poly',
          points: ovalPolygon(marginX + usableW * 0.22, yMin + h * 0.24, 6.2, 3.2, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(stageW - marginX - usableW * 0.22, yMin + h * 0.76, 6.2, 3.2, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: true,
        art,
      };
    },
  },

  // 8. Bundled Sledder (Closed-Base A-Frame Standee)
  {
    id: 'winter-sledder-standee',
    world: 'winter-village',
    name: { en: 'Bundled Sledder', de: 'Schlittenkind' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_SLEDDER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Wooden toboggan sled runner base
        {
          kind: 'rect',
          x: round2(cx - W * 0.38),
          y: round2(H * 0.08),
          w: round2(W * 0.76),
          h: round2(H * 0.12),
          rx: 1.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cozy puffy winter parka coat
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.2),
          w: round2(W * 0.58),
          h: round2(H * 0.42),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm mittens holding sled rope
        {
          kind: 'circle',
          cx: round2(cx - W * 0.28),
          cy: round2(H * 0.4),
          r: 2.4,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.28),
          cy: round2(H * 0.4),
          r: 2.4,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Knitted berry scarf collar
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.56),
          w: round2(W * 0.48),
          h: round2(H * 0.09),
          rx: 1.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly bundled face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.19),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rosy winter-chilled cheeks
        {
          kind: 'circle',
          cx: round2(cx - 2.6),
          cy: round2(H * 0.68),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.46,
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.6),
          cy: round2(H * 0.68),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.46,
        },
        // Knitted winter beanie cap
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.76),
          w: round2(W * 0.42),
          h: round2(H * 0.16),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy beanie pom-pom
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: 2.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cheerful eyes & warm smile
        {
          kind: 'circle',
          cx: round2(cx - 2.0),
          cy: round2(H * 0.72),
          r: 0.9,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.0),
          cy: round2(H * 0.72),
          r: 0.9,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - 1.5, H * 0.67), pt(cx, H * 0.65), pt(cx + 1.5, H * 0.67)],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: round2(H * 0.08),
          w: round2(W * 0.72),
          h: round2(H * 0.12),
          rx: 1.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.2),
          w: round2(W * 0.56),
          h: round2(H * 0.44),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.74),
          r: round2(W * 0.2),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.92, 0.88),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },

  // 9. Friendly Snowman (Closed-Base A-Frame Standee)
  {
    id: 'winter-snowman-standee',
    world: 'winter-village',
    name: { en: 'Friendly Snowman', de: 'Schneemann' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_SNOWMAN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Bottom snowball base
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.24),
          r: round2(W * 0.31),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft blue-snow crescent shade on lower snowball
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.17, W * 0.22, H * 0.06, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.1,
          opacity: 0.34,
          smooth: true,
        },
        // Middle snowball torso
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.48),
          r: round2(W * 0.24),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twig arms outstretched
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.5), pt(cx - W * 0.4, H * 0.58)],
          role: 'foliage',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.22, H * 0.5), pt(cx + W * 0.4, H * 0.58)],
          role: 'foliage',
          stroke: 'major',
        },
        // Cozy winter scarf
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.56),
          w: round2(W * 0.48),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Top snowball head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.19),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rosy winter snowman cheeks & bright eyes
        {
          kind: 'circle',
          cx: round2(cx - 2.6),
          cy: round2(H * 0.69),
          r: 1.0,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.44,
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.6),
          cy: round2(H * 0.69),
          r: 1.0,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.44,
        },
        {
          kind: 'circle',
          cx: round2(cx - 1.7),
          cy: round2(H * 0.75),
          r: 0.75,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        {
          kind: 'circle',
          cx: round2(cx + 1.7),
          cy: round2(H * 0.75),
          r: 0.75,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        // Cheerful carrot nose
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.73),
            pt(cx + W * 0.18, H * 0.7),
            pt(cx, H * 0.67),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Frosty stone buttons
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.49),
          r: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.38),
          r: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Jaunty winter top hat
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.82),
          w: round2(W * 0.48),
          h: round2(H * 0.045),
          rx: 0.8,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.86),
          w: round2(W * 0.32),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.24),
          r: round2(W * 0.31),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.48),
          r: round2(W * 0.24),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.56),
          w: round2(W * 0.48),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.19),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.92, 0.88),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },

  // 10. Alpine Bell Tower (Tall 2-Story Tiered-Stage Architectural Building)
  {
    id: 'winter-clock-tower',
    world: 'winter-village',
    name: { en: 'Alpine Bell Tower', de: 'Winter-Glockenturm' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 47, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_CLOCK_TOWER_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 22 / 47;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 42;
      const w2 = round2(Math.min(w1, Math.max(14, 24 * sx)));
      const d2 = round2(Math.max(6.0, Math.min(8.0, d1 - 11.5)));
      const crestH = safeCrestHeight(3.5, d2);

      // Lower story: Timber Village Hall (42 × 22 × 20 nominal)
      const lowerRiserArt: ArtPrimitive[] = [
        // Grounded snow-stone shadow
        {
          kind: 'rect',
          x: 1.2,
          y: 0.6,
          w: round2(w1 - 2.4),
          h: 2.6,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.25,
        },
        // Half-timbered alpine village framing posts & cross-beams
        {
          kind: 'polyline',
          points: [pt(w1 * 0.08, 1.0), pt(w1 * 0.08, h1 - 3.6)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.92, 1.0), pt(w1 * 0.92, h1 - 3.6)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.33, 1.0), pt(w1 * 0.33, h1 - 3.6)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.67, 1.0), pt(w1 * 0.67, h1 - 3.6)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.08, h1 * 0.24), pt(w1 * 0.33, h1 * 0.24)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.67, h1 * 0.24), pt(w1 * 0.92, h1 * 0.24)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Snow eaves cast shadow
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 5.4),
          w: round2(w1 - 2.4),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Fresh snow-capped village hall cornice
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 3.6),
          w: round2(w1 - 2.4),
          h: 2.8,
          rx: 1.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Central arched timber hall portal
        {
          kind: 'arch',
          cx: round2(w1 * 0.5),
          y: 0.8,
          w: round2(w1 * 0.28),
          h: round2(h1 * 0.58),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.5, 1.2), pt(w1 * 0.5, h1 * 0.56)],
          role: 'trim',
          stroke: 'detail',
        },
        // Festive alpine pine garland over portal
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.5, h1 * 0.68, w1 * 0.14, h1 * 0.08, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Twin glowing village hall windows
        {
          kind: 'rect',
          x: round2(w1 * 0.12),
          y: round2(h1 * 0.32),
          w: round2(w1 * 0.18),
          h: round2(h1 * 0.36),
          rx: 2.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.15),
          y: round2(h1 * 0.36),
          w: round2(w1 * 0.12),
          h: round2(h1 * 0.28),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.7),
          y: round2(h1 * 0.32),
          w: round2(w1 * 0.18),
          h: round2(h1 * 0.36),
          rx: 2.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.73),
          y: round2(h1 * 0.36),
          w: round2(w1 * 0.12),
          h: round2(h1 * 0.28),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 1.8,
          y: 1.6,
          w: round2(w1 - 3.6),
          h: round2(Math.max(4, d1 - 3.2)),
          rx: 1.5,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        ...timberPlanks(2.4, 2.4, w1 - 4.8, Math.max(3, d1 - 4.8), 3, 'secondary'),
      ];

      // Upper story: Snowy Clock & Bell Steeple (24 × 25 × 8 nominal, C2 = 3.5)
      const clockR = round2(Math.min(4.2, w2 * 0.19, h2 * 0.17));
      const clockY = round2(h2 * 0.54);
      const upperRiserArt: ArtPrimitive[] = [
        // Half-timbered corner posts on alpine belfry
        {
          kind: 'polyline',
          points: [pt(w2 * 0.14, 1.0), pt(w2 * 0.14, h2 * 0.7)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(w2 * 0.86, 1.0), pt(w2 * 0.86, h2 * 0.7)],
          role: 'secondary',
          stroke: 'major',
        },
        // Steeple overhang shadow
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h2 * 0.68),
          w: round2(w2 - 2.8),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Terracotta alpine steeple roof
        {
          kind: 'poly',
          points: [
            pt(1.2, h2 * 0.72),
            pt(w2 - 1.2, h2 * 0.72),
            pt(w2 * 0.72, h2 - 0.8),
            pt(w2 * 0.28, h2 - 0.8),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Snow drift crowning the steeple eaves
        {
          kind: 'poly',
          points: [
            pt(1.6, h2 * 0.78),
            pt(w2 * 0.5, h2 - 0.8),
            pt(w2 - 1.6, h2 * 0.78),
            pt(w2 - 2.4, h2 * 0.73),
            pt(w2 * 0.5, h2 * 0.88),
            pt(2.4, h2 * 0.73),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm golden alpine clock glow halo
        {
          kind: 'circle',
          cx: round2(w2 * 0.5),
          cy: clockY,
          r: round2(clockR * 1.28),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Golden bezel & fresh white clock dial
        {
          kind: 'circle',
          cx: round2(w2 * 0.5),
          cy: clockY,
          r: clockR,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(w2 * 0.5),
          cy: clockY,
          r: round2(clockR * 0.74),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Clock hands
        {
          kind: 'polyline',
          points: [
            pt(w2 * 0.5 - clockR * 0.36, clockY + clockR * 0.3),
            pt(w2 * 0.5, clockY),
            pt(w2 * 0.5 + clockR * 0.44, clockY + clockR * 0.4),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        // Arched belfry alcove with hanging brass alpine bell
        {
          kind: 'arch',
          cx: round2(w2 * 0.5),
          y: round2(h2 * 0.08),
          w: round2(w2 * 0.36),
          h: round2(h2 * 0.26),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(w2 * 0.5),
          cy: round2(h2 * 0.19),
          r: round2(Math.min(2.1, w2 * 0.095)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 1.8,
          y: 1.4,
          w: round2(w2 - 3.6),
          h: round2(Math.max(3.2, d2 - 2.8)),
          rx: 1.0,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      return {
        primitive: 'tiered-stage',
        lower: {
          heightRatio: ratio,
          ridgeWidthMm: safeRidgeWidth(w1, 1.0),
          artByPanel: {
            'stage-riser': lowerRiserArt,
            'stage-deck': lowerDeckArt,
          },
        },
        upper: {
          widthMm: w2,
          offsetXMm: 0,
          depthMm: d2,
          ridgeWidthMm: safeRidgeWidth(w2, 1.0),
          ridgeCrestProfile: pointedSpireCrest(w2, h2, crestH),
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },
];
