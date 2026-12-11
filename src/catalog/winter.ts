/**
 * Foldorio CC0-1.0 Catalog — World 7: Snowy Alpine Village (Winterdorf)
 * 13 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  brickCourses,
  bridgeRailingCrest,
  characterFacePrimitives,
  coniferTreePrimitives,
  gableHouse,
  layeredCloudPrimitives,
  layeredConifer,
  ovalPolygon,
  pointedSpireCrest,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  SKIN_HONEY,
  SKIN_PEACH,
  standeeStickerBacking,
  starPolygon,
  timberPlanks,
  vFoldWingPt,
} from './primitives.ts';

const WINTER_HAIR_BROWN = '#a17f6a';
const WINTER_HAIR_CHESTNUT = '#a97d60';
const WINTER_COAL_DOT = '#3c2e26';
const WINTER_WHITE_GLINT = '#fffdf9';
const WINTER_CARROT_ORANGE = '#e8985e';
const WINTER_REINDEER_NOSE = '#e68c86';
const WINTER_TWIG_WOOD = '#b08662';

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

const WINTER_SKATER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ec6e0',   // Frosty ice-blue flared skating coat
  secondary: '#e8a8b4', // Cozy berry-rose knit scarf, mittens & hat
  roof: '#d4b28c',      // Warm chestnut-honey hair & back braid
  foliage: '#f5dec8',   // Warm peach face
  accent: '#f4dc86',    // Golden ice-skate blades & pom-pom
  trim: '#faf7f0',      // Warm cream sticker halo, fur trim & skate boots
};

const WINTER_REINDEER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d6b28c',   // Warm gingerbread-fawn reindeer coat
  secondary: '#c8a682', // Smooth branching antlers & hooves
  roof: '#e69a94',      // Festive berry-red knit scarf & rosy nose
  foliage: '#98c0a6',   // Alpine evergreen scarf stripe
  accent: '#f4da7e',    // Shiny golden jingle bell
  trim: '#faf7f0',      // Warm cream sticker halo, muzzle & tail tuft
};

const WINTER_HUSKY_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#aebbc8',   // Cool silver-slate Siberian husky coat
  secondary: '#dce4ec', // Snowy white husky face mask, chest & paws
  roof: '#e29a8c',      // Cozy alpine winter sled harness straps
  foliage: '#94c4d8',   // Bright icy-blue husky eyes
  accent: '#f2d67c',    // Brass sled harness ring & tag
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

function snowflake6Ray(
  cx: number,
  cy: number,
  radius: number,
  role: ColorRole,
  centerRole: ColorRole,
): ArtPrimitive[] {
  const r = Math.max(0.9, radius);
  const out: ArtPrimitive[] = [];
  for (let k = 0; k < 3; k += 1) {
    const a = (k * Math.PI) / 3;
    const dx = Math.cos(a) * r;
    const dy = Math.sin(a) * r;
    out.push({
      kind: 'polyline',
      points: [pt(cx - dx, cy - dy), pt(cx + dx, cy + dy)],
      role,
      stroke: 'detail',
    });
  }
  out.push({
    kind: 'circle',
    cx: round2(cx),
    cy: round2(cy),
    r: round2(Math.max(0.38, r * 0.28)),
    role: centerRole,
    stroke: 'detail',
    bwFill: 'white',
  });
  return out;
}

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
        // Soft frosted blue snow-bank shadow wash along grove base (omitted in B&W Coloring-Page)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.08, W * 0.45, H * 0.06, 12),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.14,
          opacity: 0.24,
          smooth: true,
        },
        // Left flanking snow-laden alpine spruce
        ...coniferTreePrimitives(W * 0.23, H * 0.06, W * 0.38, H * 0.68, {
          tiers: 3,
          foliageRole: 'foliage',
          shadeFoliageRole: 'primary',
          trunkRole: 'secondary',
          snowCap: true,
          snowRole: 'trim',
          groundShadow: true,
        }),
        // Right flanking snow-laden alpine spruce
        ...coniferTreePrimitives(W * 0.77, H * 0.06, W * 0.39, H * 0.73, {
          tiers: 3,
          foliageRole: 'primary',
          shadeFoliageRole: 'foliage',
          trunkRole: 'secondary',
          snowCap: true,
          snowRole: 'trim',
          groundShadow: true,
        }),
        // Tall central hero snow-laden spruce crowning the grove
        ...coniferTreePrimitives(W * 0.5, H * 0.045, W * 0.46, H * 0.9, {
          tiers: 4,
          foliageRole: 'primary',
          shadeFoliageRole: 'foliage',
          trunkRole: 'secondary',
          snowCap: true,
          snowRole: 'trim',
          groundShadow: true,
        }),
        // Pillowy foreground snowdrifts nestled around the tree trunks
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.17, H * 0.075, W * 0.13, H * 0.05, 10),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.83, H * 0.075, W * 0.13, H * 0.05, 10),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.06, W * 0.16, H * 0.045, 10),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Festive winter berries & pinecones tucked among spruce boughs
        {
          kind: 'circle',
          cx: round2(W * 0.4),
          cy: round2(H * 0.35),
          r: round2(Math.max(1.1, W * 0.032)),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.6),
          cy: round2(H * 0.35),
          r: round2(Math.max(1.1, W * 0.032)),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.24),
          cy: round2(H * 0.34),
          r: round2(Math.max(0.95, W * 0.026)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.76),
          cy: round2(H * 0.37),
          r: round2(Math.max(0.95, W * 0.026)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Golden winter star nestled on central spruce peak
        {
          kind: 'poly',
          points: starPolygon(W * 0.5, H * 0.86, Math.min(2.2, W * 0.055), Math.min(1.0, W * 0.025)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckR = round2(Math.min(4.2, D * 0.31));
      const deckArt: ArtPrimitive[] = [
        // Top-down 3 snow-dusted spruce crowns across grove deck
        {
          kind: 'circle',
          cx: round2(W * 0.24),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.84),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.76),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.88),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(D * 0.5),
          r: deckR,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Snow-dusted center tips & winter berry accents
        {
          kind: 'circle',
          cx: round2(W * 0.24),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.42),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.76),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.42),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.5, D * 0.5, Math.min(2.0, D * 0.16), Math.min(0.9, D * 0.075)),
          role: 'accent',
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
      const s = Math.min(wingLen, ridgeLen) / 21;
      const lanternPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.46);
      const wingArt: ArtPrimitive[] = [
        // Sweeping snow-draped sledding slope across wing
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.84, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.25),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.42),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft frost-blue snowdrift shadow ripple across lower hill (omitted in B&W Coloring-Page)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.07),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.07),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.18),
          ],
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.14,
          opacity: 0.26,
          smooth: true,
        },
        // Wind-blown snowdrift contour ripple lines
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.34),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.29),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.21),
          ],
          role: 'primary',
          stroke: 'detail',
          smooth: true,
        },
        // Twin sweeping parallel sled tracks carved down the snowy hill
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.18),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.7, 0.08),
          ],
          role: 'primary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.15, 0.24),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.41, 0.14),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.74, 0.06),
          ],
          role: 'primary',
          stroke: 'detail',
          smooth: true,
        },
        // Cozy hilltop cocoa booth striped awning & timber stall
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.52),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.52),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.51),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.35, 0.51),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.69),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm cocoa booth lantern halo & glowing lantern
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: round2(2.1 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
        },
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: round2(1.25 * s),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Curved wooden toboggan sled riding mid-slope (slatted deck + curled runners)
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.5, 0.12),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.16),
          ],
          role: 'roof',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.29, 0.23),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.5, 0.15),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.19),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.31, 0.27),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sled vertical struts connecting deck to runners
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.22),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.18),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.45, 0.17),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.45, 0.14),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        // Cozy mini snow-capped spruce sapling on upper slope flank
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.31),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.31),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.48),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.39, 0.41),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.41),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.48),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Second trackside snow-capped mini spruce near lower hill
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.22),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.13, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.19, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.22),
          ],
          role: 'trim',
          stroke: 'detail',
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
      const crestH = round2(Math.min(4.4, H * 0.2));
      const topProfile = bridgeRailingCrest(W, H, crestH, 'gable');
      const art: ArtPrimitive[] = [
        ...brickCourses(1.8, 1.6, W - 3.6, H - 6.8, 3, 5, 'secondary'),
        // Central vaulted frosted stone bridge arch
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.36),
          h: round2(H * 0.5),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Recessed shadow beneath snow-capped alpine parapet (omitted in B&W Coloring-Page)
        {
          kind: 'rect',
          x: 1.6,
          y: round2(H - 6.8),
          w: round2(W - 3.2),
          h: 2.0,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
        },
        // Pillowy snowdrift blanket hugging the gabled alpine bridge parapet
        {
          kind: 'poly',
          points: [
            pt(1.6, H - 4.4),
            pt(W * 0.5, H + crestH * 0.58 - 2.6),
            pt(W - 1.6, H - 4.4),
            pt(W - 1.6, H - 1.6),
            pt(W * 0.5, H + crestH * 0.62),
            pt(1.6, H - 1.6),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Festive alpine pine garlands swagged across left & right spans
        {
          kind: 'poly',
          points: [
            pt(W * 0.08, H * 0.72),
            pt(W * 0.22, H * 0.6),
            pt(W * 0.36, H * 0.72),
            pt(W * 0.22, H * 0.7),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.64, H * 0.72),
            pt(W * 0.78, H * 0.6),
            pt(W * 0.92, H * 0.72),
            pt(W * 0.78, H * 0.7),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Center festive wreath & berry ribbon bow under gable peak
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.74, 4.2, 2.1, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.74),
          r: 1.35,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm golden bridge lantern glow halos (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.45),
          r: 3.4,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.45),
          r: 3.4,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.32,
        },
        // Twin vintage village bridge lanterns with berry ribbons
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.45),
          r: 2.3,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.45),
          r: 2.3,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.6),
          r: 1.0,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.6),
          r: 1.0,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'cross-bridge',
        topProfile,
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
      const s = Math.min(wingLen, ridgeLen) / 20;
      const cloudCenter = vFoldWingPt(wingLen, ridgeLen, beta, 0.35, 0.36);
      const starPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.63);
      const flakeLeft = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.16);
      const flakeMid = vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.14);
      const flakeRight = vFoldWingPt(wingLen, ridgeLen, beta, 0.63, 0.15);
      const sparkleA = vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.28);
      const sparkleB = vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.24);
      const sparkleC = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.21);

      const wingArt: ArtPrimitive[] = [
        // Soft golden glow behind winter star (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: starPt.x,
          cy: starPt.y,
          r: round2(2.2 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.3,
        },
        // Twinkling golden winter star above snow cloud
        {
          kind: 'poly',
          points: starPolygon(starPt.x, starPt.y, 1.75 * s, 0.78 * s),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy layered storybook snow cloud
        ...layeredCloudPrimitives(cloudCenter.x, cloudCenter.y, 8.2 * s, 4.6 * s, {
          fillRole: 'trim',
          shadowRole: 'secondary',
          detailRole: 'primary',
        }),
        // Three crisp 6-ray falling snowflakes drifting beneath the snow cloud
        ...snowflake6Ray(flakeLeft.x, flakeLeft.y, 1.55 * s, 'trim', 'secondary'),
        ...snowflake6Ray(flakeMid.x, flakeMid.y, 1.45 * s, 'trim', 'accent'),
        ...snowflake6Ray(flakeRight.x, flakeRight.y, 1.35 * s, 'trim', 'secondary'),
        // Soft winter sparkle & snow-flurry dots (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: sparkleA.x,
          cy: sparkleA.y,
          r: round2(0.7 * s),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.72,
        },
        {
          kind: 'circle',
          cx: sparkleB.x,
          cy: sparkleB.y,
          r: round2(0.65 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.68,
        },
        {
          kind: 'circle',
          cx: sparkleC.x,
          cy: sparkleC.y,
          r: round2(0.6 * s),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.72,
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
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Wooden toboggan sled runner base & curved steel runners
        {
          kind: 'rect',
          x: round2(cx - W * 0.37),
          y: round2(H * 0.085),
          w: round2(W * 0.74),
          h: round2(H * 0.1),
          rx: 1.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.38, H * 0.14),
            pt(cx - W * 0.34, H * 0.07),
            pt(cx + W * 0.34, H * 0.07),
            pt(cx + W * 0.38, H * 0.14),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Sturdy snow boots planted on toboggan deck
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.16),
          w: round2(W * 0.17),
          h: round2(H * 0.1),
          rx: 1.4,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.18,
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.07),
          y: round2(H * 0.16),
          w: round2(W * 0.17),
          h: round2(H * 0.1),
          rx: 1.4,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.18,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.23),
          w: round2(W * 0.19),
          h: round2(H * 0.036),
          rx: 0.8,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.23),
          w: round2(W * 0.19),
          h: round2(H * 0.036),
          rx: 0.8,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Attached puffed parka sleeves connecting shoulders to mittens
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.54),
            pt(cx - W * 0.34, H * 0.44),
            pt(cx - W * 0.31, H * 0.34),
            pt(cx - W * 0.19, H * 0.4),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.54),
            pt(cx + W * 0.34, H * 0.44),
            pt(cx + W * 0.31, H * 0.34),
            pt(cx + W * 0.19, H * 0.4),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cozy puffy winter parka coat
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.24),
          w: round2(W * 0.54),
          h: round2(H * 0.37),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.24),
          w: round2(W * 0.52),
          h: round2(H * 0.045),
          rx: 0.9,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.285), pt(cx, H * 0.55)],
          role: 'trim',
          stroke: 'detail',
        },
        // Sled rope looped cleanly between both mittens down to toboggan front
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.29, H * 0.36),
            pt(cx - W * 0.35, H * 0.19),
            pt(cx - W * 0.31, H * 0.15),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx + W * 0.29, H * 0.36),
            pt(cx + W * 0.35, H * 0.19),
            pt(cx + W * 0.31, H * 0.15),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.28, H * 0.36),
            pt(cx, H * 0.3),
            pt(cx + W * 0.28, H * 0.36),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Warm mittens attached at sleeve cuffs holding the sled rope
        {
          kind: 'circle',
          cx: round2(cx - W * 0.31),
          cy: round2(H * 0.36),
          r: round2(W * 0.075),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.31),
          cy: round2(H * 0.36),
          r: round2(W * 0.075),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Knitted berry scarf collar & trailing scarf end
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.06, H * 0.56),
            pt(cx + W * 0.19, H * 0.56),
            pt(cx + W * 0.22, H * 0.4),
            pt(cx + W * 0.1, H * 0.41),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.54),
          w: round2(W * 0.48),
          h: round2(H * 0.085),
          rx: 1.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm hair peeking beneath beanie & friendly bundled face (locked skin + hair)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.215, H * 0.155, 12),
          role: 'secondary',
          fixedHex: WINTER_HAIR_BROWN,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(Math.min(W * 0.19, H * 0.145)),
          role: 'trim',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft curved hair bangs peeking out under beanie brim
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.17, H * 0.745),
            pt(cx - W * 0.04, H * 0.775),
            pt(cx + W * 0.17, H * 0.745),
            pt(cx + W * 0.13, H * 0.8),
            pt(cx - W * 0.13, H * 0.8),
          ],
          role: 'secondary',
          fixedHex: WINTER_HAIR_BROWN,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, H * 0.7, Math.min(W * 0.175, H * 0.135), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Knitted winter beanie cap, ribbed cuff & fluffy pom-pom
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.77),
          w: round2(W * 0.42),
          h: round2(H * 0.14),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.76),
          w: round2(W * 0.44),
          h: round2(H * 0.046),
          rx: 1.0,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: round2(W * 0.075),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        // Wooden toboggan sled back & boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.37),
          y: round2(H * 0.085),
          w: round2(W * 0.74),
          h: round2(H * 0.1),
          rx: 1.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.16),
          w: round2(W * 0.15),
          h: round2(H * 0.095),
          rx: 1.3,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.18,
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.07),
          y: round2(H * 0.16),
          w: round2(W * 0.15),
          h: round2(H * 0.095),
          rx: 1.3,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.18,
        },
        // Matching back parka sleeves & mittens
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.54),
            pt(cx - W * 0.34, H * 0.44),
            pt(cx - W * 0.31, H * 0.34),
            pt(cx - W * 0.19, H * 0.4),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.54),
            pt(cx + W * 0.34, H * 0.44),
            pt(cx + W * 0.31, H * 0.34),
            pt(cx + W * 0.19, H * 0.4),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.31),
          cy: round2(H * 0.36),
          r: round2(W * 0.075),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.31),
          cy: round2(H * 0.36),
          r: round2(W * 0.075),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Puffy parka back with fur hem & resting parka hood
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.24),
          w: round2(W * 0.54),
          h: round2(H * 0.37),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.24),
          w: round2(W * 0.52),
          h: round2(H * 0.045),
          rx: 0.9,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.49, W * 0.21, H * 0.085, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.08,
          smooth: true,
        },
        // Wrapped scarf collar & trailing scarf tail over back shoulder
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.19, H * 0.56),
            pt(cx - W * 0.06, H * 0.56),
            pt(cx - W * 0.1, H * 0.38),
            pt(cx - W * 0.22, H * 0.4),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.54),
          w: round2(W * 0.48),
          h: round2(H * 0.085),
          rx: 1.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of hair, knitted winter beanie & pom-pom
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(Math.min(W * 0.2, H * 0.15)),
          role: 'secondary',
          fixedHex: WINTER_HAIR_BROWN,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.77),
          w: round2(W * 0.42),
          h: round2(H * 0.14),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.76),
          w: round2(W * 0.44),
          h: round2(H * 0.046),
          rx: 1.0,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: round2(W * 0.075),
          role: 'accent',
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
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      // Sturdy forked twig arms with 3 splayed twig fingers each (warm wood fixedHex)
      const twigArms: ArtPrimitive[] = [
        // Left twig arm + 3 forked fingers
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.19, H * 0.48),
            pt(cx - W * 0.36, H * 0.55),
            pt(cx - W * 0.34, H * 0.585),
            pt(cx - W * 0.18, H * 0.515),
          ],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.35, H * 0.565), pt(cx - W * 0.42, H * 0.62)],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.35, H * 0.565), pt(cx - W * 0.43, H * 0.56)],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.35, H * 0.565), pt(cx - W * 0.39, H * 0.505)],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
        },
        // Right twig arm + 3 forked fingers
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.19, H * 0.48),
            pt(cx + W * 0.36, H * 0.55),
            pt(cx + W * 0.34, H * 0.585),
            pt(cx + W * 0.18, H * 0.515),
          ],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.35, H * 0.565), pt(cx + W * 0.42, H * 0.62)],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.35, H * 0.565), pt(cx + W * 0.43, H * 0.56)],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.35, H * 0.565), pt(cx + W * 0.39, H * 0.505)],
          role: 'foliage',
          fixedHex: WINTER_TWIG_WOOD,
          stroke: 'major',
        },
      ];
      const topHatAndHolly: ArtPrimitive[] = [
        // Jaunty winter top hat brim, crown & festive ribbon band
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.815),
          w: round2(W * 0.48),
          h: round2(H * 0.044),
          rx: 0.8,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.855),
          w: round2(W * 0.32),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.855),
          w: round2(W * 0.32),
          h: round2(H * 0.032),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Festive holly sprig (2 leaves + 2 berries) tucked on hatband
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.13, H * 0.88, W * 0.065, H * 0.025, 8),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.06, H * 0.895, W * 0.055, H * 0.024, 8),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.095),
          cy: round2(H * 0.87),
          r: 0.75,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.13),
          cy: round2(H * 0.865),
          r: 0.75,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...backing,
        ...twigArms,
        // Bottom snowball base
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.24),
          r: round2(W * 0.3),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft blue-snow crescent shade on lower snowball
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.17, W * 0.21, H * 0.055, 10),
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
          r: round2(W * 0.23),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cozy winter scarf & dangling fringed scarf tail
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.06, H * 0.56),
            pt(cx + W * 0.2, H * 0.56),
            pt(cx + W * 0.23, H * 0.38),
            pt(cx + W * 0.1, H * 0.39),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.55),
          w: round2(W * 0.46),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.12),
          y: round2(H * 0.55),
          w: round2(W * 0.06),
          h: round2(H * 0.08),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Top snowball head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(Math.min(W * 0.19, H * 0.15)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Pupiled sparkling snowman eyes & rosy winter cheeks
        ...characterFacePrimitives(cx, H * 0.72, Math.min(W * 0.175, H * 0.14), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthStyle: 'none',
          eyeYOffsetRatio: 0.22,
        }),
        // Cheerful 5-dot coal smile
        ...[-2, -1, 0, 1, 2].map(
          (i): ArtPrimitive => ({
            kind: 'circle',
            cx: round2(cx + i * W * 0.042),
            cy: round2(H * 0.655 + (i * i) * H * 0.0055),
            r: 0.48,
            role: 'primary',
            fixedHex: WINTER_COAL_DOT,
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Cheerful carrot nose
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.73),
            pt(cx + W * 0.18, H * 0.7),
            pt(cx, H * 0.68),
          ],
          role: 'accent',
          fixedHex: WINTER_CARROT_ORANGE,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Frosty stone buttons
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.48),
          r: 1.15,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.37),
          r: 1.15,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
        ...topHatAndHolly,
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        ...twigArms,
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.24),
          r: round2(W * 0.3),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.17, W * 0.21, H * 0.055, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.1,
          opacity: 0.3,
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.48),
          r: round2(W * 0.23),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Trailing scarf tail over back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.56),
            pt(cx - W * 0.05, H * 0.56),
            pt(cx - W * 0.1, H * 0.37),
            pt(cx - W * 0.22, H * 0.39),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.55),
          w: round2(W * 0.46),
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
          r: round2(Math.min(W * 0.19, H * 0.15)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        ...topHatAndHolly,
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

  // 11. Ice Skater (Core Closed-Base A-Frame Standee)
  {
    id: 'winter-skater-standee',
    world: 'winter-village',
    name: { en: 'Ice Skater', de: 'Eisläuferin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 27, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_SKATER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.2, H * 0.165));
      const headY = round2(H * 0.69);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Ice skate boots & curved golden skate blades
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.115),
          w: round2(W * 0.16),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.115),
          w: round2(W * 0.16),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.28, H * 0.105),
            pt(cx - W * 0.22, H * 0.095),
            pt(cx - W * 0.06, H * 0.095),
          ],
          role: 'accent',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx + W * 0.06, H * 0.095),
            pt(cx + W * 0.22, H * 0.095),
            pt(cx + W * 0.28, H * 0.105),
          ],
          role: 'accent',
          stroke: 'major',
          smooth: true,
        },
        // Solid tapered coat sleeves + fluffy fur cuffs connected to cozy mittens
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.15, H * 0.53),
            pt(cx - W * 0.33, H * 0.475),
            pt(cx - W * 0.3, H * 0.415),
            pt(cx - W * 0.15, H * 0.445),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.15, H * 0.53),
            pt(cx + W * 0.33, H * 0.475),
            pt(cx + W * 0.3, H * 0.415),
            pt(cx + W * 0.15, H * 0.445),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.315, H * 0.445, W * 0.045, H * 0.042, 8),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.315, H * 0.445, W * 0.045, H * 0.042, 8),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.365),
          cy: round2(H * 0.44),
          r: round2(W * 0.065),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.365),
          cy: round2(H * 0.44),
          r: round2(W * 0.065),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Flared ice-blue winter skating coat
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.17, H * 0.54),
            pt(cx + W * 0.17, H * 0.54),
            pt(cx + W * 0.33, H * 0.23),
            pt(cx, H * 0.21),
            pt(cx - W * 0.33, H * 0.23),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fluffy cream fur coat hem & center button placket
        {
          kind: 'rect',
          x: round2(cx - W * 0.3),
          y: round2(H * 0.215),
          w: round2(W * 0.6),
          h: round2(H * 0.048),
          rx: 1.0,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.5), pt(cx, H * 0.26)],
          role: 'trim',
          stroke: 'detail',
        },
        // Cozy berry-rose knit scarf & fluttering scarf end
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.08, H * 0.53),
            pt(cx + W * 0.22, H * 0.53),
            pt(cx + W * 0.26, H * 0.34),
            pt(cx + W * 0.14, H * 0.35),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.51),
          w: round2(W * 0.44),
          h: round2(H * 0.075),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm smiling skater face & chestnut hair framing cheeks (locked skin + hair)
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY, headR * 1.14, headR * 1.04, 12),
          role: 'roof',
          fixedHex: WINTER_HAIR_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'foliage',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft chestnut bangs framing forehead beneath beanie cuff
        {
          kind: 'poly',
          points: [
            pt(cx - headR * 0.88, headY + headR * 0.3),
            pt(cx - headR * 0.2, headY + headR * 0.48),
            pt(cx + headR * 0.88, headY + headR * 0.28),
            pt(cx + headR * 0.72, headY + headR * 0.82),
            pt(cx - headR * 0.72, headY + headR * 0.82),
          ],
          role: 'roof',
          fixedHex: WINTER_HAIR_CHESTNUT,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, headY - headR * 0.05, headR * 0.9, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'secondary',
          mouthRole: 'secondary',
          mouthStyle: 'smile',
          eyeStyle: 'round',
        }),
        // Knit pom-pom winter beanie safely inside top warm-cream sticker halo
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.74),
          w: round2(W * 0.44),
          h: round2(H * 0.15),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.73),
          w: round2(W * 0.46),
          h: round2(H * 0.052),
          rx: 1.0,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: round2(W * 0.08),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Ice skates back
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.115),
          w: round2(W * 0.14),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.115),
          w: round2(W * 0.14),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Matching solid tapered coat sleeves + fur cuffs + mittens on back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.15, H * 0.53),
            pt(cx - W * 0.33, H * 0.475),
            pt(cx - W * 0.3, H * 0.415),
            pt(cx - W * 0.15, H * 0.445),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.15, H * 0.53),
            pt(cx + W * 0.33, H * 0.475),
            pt(cx + W * 0.3, H * 0.415),
            pt(cx + W * 0.15, H * 0.445),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.315, H * 0.445, W * 0.045, H * 0.042, 8),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.315, H * 0.445, W * 0.045, H * 0.042, 8),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.365),
          cy: round2(H * 0.44),
          r: round2(W * 0.065),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.365),
          cy: round2(H * 0.44),
          r: round2(W * 0.065),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Flared winter skating coat back with fur hem
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.17, H * 0.54),
            pt(cx + W * 0.17, H * 0.54),
            pt(cx + W * 0.33, H * 0.23),
            pt(cx, H * 0.21),
            pt(cx - W * 0.33, H * 0.23),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.3),
          y: round2(H * 0.215),
          w: round2(W * 0.6),
          h: round2(H * 0.048),
          rx: 1.0,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Fluttering knit scarf tail over back shoulder
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.54),
            pt(cx - W * 0.06, H * 0.54),
            pt(cx - W * 0.14, H * 0.34),
            pt(cx - W * 0.26, H * 0.36),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.51),
          w: round2(W * 0.44),
          h: round2(H * 0.072),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of knit beanie, pom-pom & swinging chestnut hair braid (locked natural hair)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: round2(headR * 1.06),
          role: 'roof',
          fixedHex: WINTER_HAIR_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
        },
        ...[0.58, 0.51, 0.44, 0.37].map(
          (yf, idx): ArtPrimitive => ({
            kind: 'poly',
            points: ovalPolygon(cx + W * 0.03 * idx, H * yf, W * (0.09 - idx * 0.01), H * 0.044, 10),
            role: 'roof',
            fixedHex: WINTER_HAIR_CHESTNUT,
            stroke: 'major',
            bwFill: 'white',
            smooth: true,
          }),
        ),
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.74),
          w: round2(W * 0.44),
          h: round2(H * 0.15),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: round2(W * 0.08),
          role: 'accent',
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

  // 12. Scarf Reindeer (Core Closed-Base A-Frame Standee)
  {
    id: 'winter-reindeer-standee',
    world: 'winter-village',
    name: { en: 'Scarf Reindeer', de: 'Rentier' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_REINDEER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.21, H * 0.175));
      const headY = round2(H * 0.64);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const antlerArt: ArtPrimitive[] = [
        // Sturdy solid branching reindeer antlers safely inside top sticker bridge
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.76),
            pt(cx - W * 0.14, H * 0.84),
            pt(cx - W * 0.25, H * 0.855),
            pt(cx - W * 0.23, H * 0.885),
            pt(cx - W * 0.155, H * 0.875),
            pt(cx - W * 0.2, H * 0.935),
            pt(cx - W * 0.155, H * 0.94),
            pt(cx - W * 0.115, H * 0.88),
            pt(cx - W * 0.055, H * 0.92),
            pt(cx - W * 0.035, H * 0.895),
            pt(cx - W * 0.09, H * 0.845),
            pt(cx - W * 0.045, H * 0.765),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.08, H * 0.76),
            pt(cx + W * 0.14, H * 0.84),
            pt(cx + W * 0.25, H * 0.855),
            pt(cx + W * 0.23, H * 0.885),
            pt(cx + W * 0.155, H * 0.875),
            pt(cx + W * 0.2, H * 0.935),
            pt(cx + W * 0.155, H * 0.94),
            pt(cx + W * 0.115, H * 0.88),
            pt(cx + W * 0.055, H * 0.92),
            pt(cx + W * 0.035, H * 0.895),
            pt(cx + W * 0.09, H * 0.845),
            pt(cx + W * 0.045, H * 0.765),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];

      const frontArt: ArtPrimitive[] = [
        ...backing,
        ...antlerArt,
        // Cozy gingerbread-fawn reindeer torso & front legs
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.26, H * 0.2, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.095),
          w: round2(W * 0.12),
          h: round2(H * 0.18),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.095),
          w: round2(W * 0.12),
          h: round2(H * 0.18),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm cream belly & hooves
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.15, H * 0.13, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.095),
          w: round2(W * 0.12),
          h: round2(H * 0.05),
          rx: 0.8,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.095),
          w: round2(W * 0.12),
          h: round2(H * 0.05),
          rx: 0.8,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Festive striped knit scarf & dangling scarf end
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.1, H * 0.49),
            pt(cx + W * 0.24, H * 0.49),
            pt(cx + W * 0.27, H * 0.31),
            pt(cx + W * 0.14, H * 0.32),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.46),
          w: round2(W * 0.48),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Evergreen scarf stripe bands
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.46),
          w: round2(W * 0.075),
          h: round2(H * 0.08),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.065),
          y: round2(H * 0.46),
          w: round2(W * 0.075),
          h: round2(H * 0.08),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Shiny golden jingle bell hanging at front of scarf
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.44),
          r: round2(W * 0.072),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.038, H * 0.43), pt(cx + W * 0.038, H * 0.43)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Velvety reindeer ears
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.24, H * 0.72, W * 0.095, H * 0.045, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.24, H * 0.72, W * 0.095, H * 0.045, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sweet reindeer head with snout & bright rosy nose
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...characterFacePrimitives(cx, headY - headR * 0.04, headR * 0.92, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          snoutRole: 'trim',
          snoutHex: WINTER_WHITE_GLINT,
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
        // Cheerful locked rosy reindeer button nose + tiny sparkle glint
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(headY - headR * 0.18),
          r: round2(W * 0.052),
          role: 'roof',
          fixedHex: WINTER_REINDEER_NOSE,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.016),
          cy: round2(headY - headR * 0.145),
          r: round2(W * 0.016),
          role: 'trim',
          fixedHex: WINTER_WHITE_GLINT,
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.88,
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        ...antlerArt,
        // Warm reindeer back & hindquarters
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.35, W * 0.27, H * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Back of velvety ears & head
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.24, H * 0.72, W * 0.095, H * 0.045, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.24, H * 0.72, W * 0.095, H * 0.045, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: round2(headR * 0.96),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Striped knit scarf wrap & trailing back ends
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.46),
          w: round2(W * 0.48),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.05),
          y: round2(H * 0.46),
          w: round2(W * 0.1),
          h: round2(H * 0.08),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.47),
            pt(cx - W * 0.04, H * 0.47),
            pt(cx - W * 0.1, H * 0.32),
            pt(cx - W * 0.2, H * 0.34),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fluffy cream-tipped reindeer tail
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.23),
            pt(cx + W * 0.1, H * 0.23),
            pt(cx, H * 0.11),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];

      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.92, 0.9),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },

  // 13. Snow Husky (Bonus Closed-Base A-Frame Standee)
  {
    id: 'winter-husky-standee',
    world: 'winter-village',
    name: { en: 'Snow Husky', de: 'Schlittenhund' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WINTER_HUSKY_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.235, H * 0.195));
      const headY = round2(H * 0.69);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Fluffy curled husky tail peeking behind right flank
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.27, H * 0.34, W * 0.15, H * 0.17, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.3),
          cy: round2(H * 0.42),
          r: round2(W * 0.085),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Sturdy silver-slate husky torso & snowy chest ruff
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.02, H * 0.34, W * 0.28, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.02, H * 0.34, W * 0.18, H * 0.16, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Attached husky front legs & snowy paws
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.115),
          w: round2(W * 0.11),
          h: round2(H * 0.14),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.055),
          y: round2(H * 0.115),
          w: round2(W * 0.11),
          h: round2(H * 0.14),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.15, H * 0.11, W * 0.095, H * 0.055, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.11, H * 0.11, W * 0.095, H * 0.055, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Alpine winter sled harness straps & brass collar tag
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.46),
          w: round2(W * 0.44),
          h: round2(H * 0.065),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.18, H * 0.48), pt(cx + W * 0.14, H * 0.24)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.14, H * 0.48), pt(cx - W * 0.18, H * 0.24)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.02),
          cy: round2(H * 0.38),
          r: round2(W * 0.06),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Pointed upright Siberian husky ears safely framed inside top sticker halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.76),
            pt(cx - W * 0.18, H * 0.94),
            pt(cx - W * 0.05, H * 0.8),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.05, H * 0.8),
            pt(cx + W * 0.18, H * 0.94),
            pt(cx + W * 0.24, H * 0.76),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.79),
            pt(cx - W * 0.165, H * 0.89),
            pt(cx - W * 0.1, H * 0.81),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.1, H * 0.81),
            pt(cx + W * 0.165, H * 0.89),
            pt(cx + W * 0.2, H * 0.79),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Husky head with unmistakable widow's-peak coat mask
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Heart-shaped snowy white husky face mask framing eyes & muzzle
        {
          kind: 'poly',
          points: [
            pt(cx, headY + headR * 0.34),
            pt(cx + headR * 0.45, headY + headR * 0.64),
            pt(cx + headR * 0.86, headY + headR * 0.18),
            pt(cx + headR * 0.76, headY - headR * 0.56),
            pt(cx, headY - headR * 0.94),
            pt(cx - headR * 0.76, headY - headR * 0.56),
            pt(cx - headR * 0.86, headY + headR * 0.18),
            pt(cx - headR * 0.45, headY + headR * 0.64),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Locked high-contrast pupils, sparkling catchlights, cozy cheeks & snout
        ...characterFacePrimitives(cx, headY - headR * 0.04, headR * 0.9, {
          eyeRole: 'foliage',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'primary',
          snoutRole: 'trim',
          eyeHex: WINTER_COAL_DOT,
          scleraHex: WINTER_WHITE_GLINT,
          snoutHex: WINTER_WHITE_GLINT,
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Silver-slate husky back & pointed ears
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.35, W * 0.29, H * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.76),
            pt(cx - W * 0.18, H * 0.94),
            pt(cx - W * 0.05, H * 0.8),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.05, H * 0.8),
            pt(cx + W * 0.18, H * 0.94),
            pt(cx + W * 0.24, H * 0.76),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: round2(headR * 0.98),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Crossed winter sled harness straps & tow ring on back
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.2, H * 0.5), pt(cx + W * 0.2, H * 0.32)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.2, H * 0.5), pt(cx - W * 0.2, H * 0.32)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.42),
          r: round2(W * 0.06),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Big fluffy snow-tipped husky tail curled proudly over lower back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.32),
            pt(cx + W * 0.24, H * 0.36),
            pt(cx + W * 0.3, H * 0.18),
            pt(cx + W * 0.08, H * 0.1),
            pt(cx - W * 0.2, H * 0.14),
            pt(cx - W * 0.16, H * 0.25),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.04, H * 0.24), pt(cx + W * 0.14, H * 0.22), pt(cx + W * 0.04, H * 0.14)],
          role: 'primary',
          stroke: 'detail',
          smooth: true,
        },
      ];

      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.92, 0.9),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },
];
