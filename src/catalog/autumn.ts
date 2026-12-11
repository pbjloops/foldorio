/**
 * Foldorio CC0-1.0 Catalog — World 10: Autumn Harvest Meadow (Herbstwiese)
 * 13 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  brickCourses,
  bridgeRailingCrest,
  characterFacePrimitives,
  gableHouse,
  mapleLeafPrimitives,
  ovalPolygon,
  pointedSpireCrest,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  scallopWave,
  SKIN_CARAMEL,
  standeeStickerBacking,
  timberPlanks,
  vFoldWingPt,
  windmillSailPrimitives,
} from './primitives.ts';

const AUTUMN_HAIR_CHESTNUT = '#a97d60';
const AUTUMN_BURLAP_FACE = '#d9b88c';
const AUTUMN_WOOD_POST = '#b88b64';
const AUTUMN_OWL_DISC_CREAM = '#fdf9f2';
const AUTUMN_EYE_PUPIL = '#3c2e26';
const AUTUMN_EYE_SCLERA = '#fffdf9';
const AUTUMN_CHEEK_ROSY = '#f0a49e';
const AUTUMN_SMILE_WARM = '#6b3f36';

const AUTUMN_BARN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dc9080',   // Warm matte-gouache red barn siding
  secondary: '#e8dec8', // Warm harvest plaster & windmill timber
  roof: '#d29e80',      // Cinnamon gambrel shingle roof
  foliage: '#e8b878',   // Golden autumn maple flank
  accent: '#f2d682',    // Hayloft lantern & windmill gold
  trim: '#f8f4ec',      // Crisp white barn door & sail trim
};

const AUTUMN_WINDMILL_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dfd4be',   // Warm miller's limestone
  secondary: '#d2b898', // Weathered timber & stone mortar
  roof: '#d9947c',      // Terracotta-cinnamon mill cap & door
  foliage: '#a6c294',   // Harvest meadow ivy & wheat grass
  accent: '#f2d682',    // Golden grain sacks & lantern glow
  trim: '#f8f4ec',      // Canvas windmill sails & cream trim
};

const AUTUMN_CIDER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dfb990',   // Warm honey cedar planks
  secondary: '#cca67e', // Oak cider barrel timber
  roof: '#e09484',      // Orchard-apple striped awning
  foliage: '#a6c496',   // Autumn sage leaf garland
  accent: '#f2d480',    // Glowing apple cider jugs
  trim: '#f8f3ea',      // Cream harvest menu board
};

const AUTUMN_MAPLE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#edc67c',   // Sunlit golden maple canopy
  secondary: '#cfa984', // Warm autumn maple bark
  roof: '#e49a84',      // Terracotta-crimson maple crown
  foliage: '#b2c694',   // Soft autumn olive meadow grass
  accent: '#f5de8a',    // Bright marigold leaf highlights
  trim: '#f8f4ea',      // Soft cream birch highlight
};

const AUTUMN_PUMPKIN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#ead8b6',   // Warm harvest wheat backdrop
  secondary: '#d4af86', // Rustic wooden wagon cart
  roof: '#eaab7c',      // Plump harvest pumpkins
  foliage: '#a4c294',   // Curling pumpkin vines
  accent: '#f4d884',    // Brass farm wagon lantern
  trim: '#f8f3e8',      // Harvest farm sign cream
};

const AUTUMN_BRIDGE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#de9484',   // Covered red bridge planks
  secondary: '#d2ae8a', // Weathered timber truss beams
  roof: '#e6bc7c',      // Golden shingle roof strip
  foliage: '#a8c494',   // Harvest leaf rail wreath
  accent: '#f4da84',    // Glowing carriage bridge lanterns
  trim: '#f7f2e8',      // Cream timber portal trim
};

const AUTUMN_OWL_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e8ddc8',   // Soft autumn twilight mist
  secondary: '#d6ad88', // Warm cinnamon barn owl feathers
  roof: '#e29886',      // Crimson drifting maple leaf
  foliage: '#a6c296',   // Woodland oak perch branch
  accent: '#f4d884',    // Harvest moon & golden eyes
  trim: '#f8f3ea',      // Cream feathered owl belly
};

const AUTUMN_HAYBALE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dec29c',   // Warm sunlit farm trail
  secondary: '#ebd08c', // Rolled golden hay bales
  roof: '#e8a87c',      // Harvest patch pumpkins
  foliage: '#aec492',   // Autumn meadow grass tufts
  accent: '#f2d882',    // Scattered golden maple leaves
  trim: '#f6f0e4',      // Path pebbles & twine highlight
};

const AUTUMN_SCARECROW_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a2bdd4',   // Cozy denim farm overalls
  secondary: '#ecd086', // Sunlit woven straw hat & cuffs
  roof: '#e29a86',      // Warm autumn flannel shirt
  foliage: '#a8c494',   // Harvest meadow grass base
  accent: '#f4dc84',    // Golden sunflower hat badge
  trim: '#f4e4cc',      // Friendly stitched burlap face
};

const AUTUMN_HEDGEHOG_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#cbb094',   // Soft chestnut-taupe quills
  secondary: '#ead8be', // Cozy sandy hedgehog belly
  roof: '#e29284',      // Rosy orchard apples on back
  foliage: '#a8c494',   // Autumn meadow leaf patch
  accent: '#f2d480',    // Golden maple leaf treasure
  trim: '#f8f2e8',      // Bright cute hedgehog snout
};

const AUTUMN_FARMER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9cb8d4',   // Cozy denim farm overalls sky-blue
  secondary: '#ecd084', // Woven straw sunhat & wheat sheaf
  roof: '#e29684',      // Plaid flannel shirt & mini pumpkin
  foliage: '#a4c496',   // Hat ribbon & pumpkin leaf sage
  accent: '#dfb486',    // Braided chestnut hair & farm boots
  trim: '#faf7f0',      // Warm cream sticker halo & face
};

const AUTUMN_SQUIRREL_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#de9e78',   // Warm russet-cinnamon squirrel fur
  secondary: '#cfa680', // Acorn cap & striped tail accent
  roof: '#e6a0a4',      // Rosy squirrel cheeks
  foliage: '#a8c494',   // Autumn meadow moss base
  accent: '#f0cf82',    // Plump golden acorn & tail stripe
  trim: '#faf7f0',      // Warm cream sticker halo & belly
};

const AUTUMN_OWL_STANDEE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dfb888',   // Golden-tan barn owl wings & crown
  secondary: '#cfa278', // Speckled feathers & oak branch perch
  roof: '#e6a496',      // Rosy cheeks & autumn leaf accent
  foliage: '#a6c294',   // Woodland oak sprig sage
  accent: '#f2d482',    // Golden owl beak & gripping talons
  trim: '#faf7f0',      // Warm cream sticker halo, facial disc & belly
};

export const AUTUMN_RECIPES: readonly CatalogRecipe[] = [
  // 1. Red Barn & Windmill (Starter Centerpiece 2-Story Tiered-Stage with Offset Windmill)
  {
    id: 'autumn-barn-vfold',
    world: 'autumn-meadow',
    name: { en: 'Red Barn & Windmill', de: 'Rote Scheune & Windmühle' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 54, heightMm: 47, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_BARN_PALETTE,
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
      const d2 = round2(Math.max(6.0, Math.min(8.0, d1 - 11.5)));
      const crestH = safeCrestHeight(3.0, d2);

      // Lower story: Red Gambrel Barn (54 × 22 × 20 nominal)
      const doorX = round2(w1 * 0.14);
      const doorW = round2(w1 * 0.34);
      const doorH = round2(h1 * 0.64);
      const lowerRiserArt: ArtPrimitive[] = [
        // Warm sunlit red siding wash
        {
          kind: 'rect',
          x: 1.5,
          y: round2(h1 * 0.34),
          w: round2(w1 - 3),
          h: round2(h1 * 0.42),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.14,
          opacity: 0.28,
        },
        // Barn horizontal timber siding
        ...timberPlanks(1.6, 1.6, w1 - 3.2, h1 - 5.2, 5, 'roof'),
        // Gambrel roof overhang shadow
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 5.6),
          w: round2(w1 - 2.4),
          h: 2.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Cinnamon gambrel roof eave trim
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 3.6),
          w: round2(w1 - 2.4),
          h: 2.8,
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Crisp white-trimmed double X-braced barn doors
        {
          kind: 'rect',
          x: doorX,
          y: 0.8,
          w: doorW,
          h: doorH,
          rx: 0.8,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(doorX + 1.4),
          y: 1.6,
          w: round2(doorW - 2.8),
          h: round2(doorH - 2.2),
          role: 'primary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(doorX + doorW * 0.5, 1.4), pt(doorX + doorW * 0.5, doorH)],
          role: 'trim',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(doorX + 1.6, 1.8), pt(doorX + doorW * 0.48, doorH - 0.8)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(doorX + doorW * 0.48, 1.8), pt(doorX + 1.6, doorH - 0.8)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(doorX + doorW * 0.52, 1.8), pt(doorX + doorW - 1.6, doorH - 0.8)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(doorX + doorW - 1.6, 1.8), pt(doorX + doorW * 0.52, doorH - 0.8)],
          role: 'trim',
          stroke: 'detail',
        },
        // Warm glowing hayloft lantern halo on right side of barn
        {
          kind: 'circle',
          cx: round2(w1 * 0.7),
          cy: round2(h1 * 0.52),
          r: round2(Math.min(4.6, h1 * 0.22)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Glowing round hayloft window
        {
          kind: 'circle',
          cx: round2(w1 * 0.7),
          cy: round2(h1 * 0.52),
          r: round2(Math.min(3.1, h1 * 0.15)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.7 - 2.4, h1 * 0.52), pt(w1 * 0.7 + 2.4, h1 * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.7, h1 * 0.52 - 2.4), pt(w1 * 0.7, h1 * 0.52 + 2.4)],
          role: 'trim',
          stroke: 'detail',
        },
        // Golden rolled hay bale & autumn foliage cluster at right base
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.84, h1 * 0.17, w1 * 0.09, h1 * 0.14, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(w1 * 0.61),
          cy: round2(h1 * 0.16),
          r: round2(Math.min(2.8, h1 * 0.14)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        ...timberPlanks(2.0, 2.0, w1 - 4.0, Math.max(4, d1 - 4.0), 4, 'roof'),
        {
          kind: 'rect',
          x: 2.0,
          y: 1.5,
          w: round2(w1 - 4.0),
          h: 2.4,
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      // Upper story: Offset 4-Blade Farm Windmill (24 × 25 × 8 nominal, offsetX = +12, C2 = 3.0)
      const sailR = round2(Math.min(w2 * 0.41, h2 * 0.36));
      const upperRiserArt: ArtPrimitive[] = [
        // Tapered cream-timber windmill tower body
        {
          kind: 'poly',
          points: [
            pt(1.6, 0.8),
            pt(w2 - 1.6, 0.8),
            pt(w2 - 3.0, h2 - 4.2),
            pt(3.0, h2 - 4.2),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cinnamon shingle windmill cap
        {
          kind: 'poly',
          points: [
            pt(2.4, h2 - 4.4),
            pt(w2 - 2.4, h2 - 4.4),
            pt(w2 * 0.72, h2 - 0.8),
            pt(w2 * 0.28, h2 - 0.8),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Small warm miller's window at base of tower
        {
          kind: 'rect',
          x: round2(w2 * 0.36),
          y: round2(h2 * 0.08),
          w: round2(w2 * 0.28),
          h: round2(h2 * 0.16),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // 4-blade storybook windmill sails with wooden spars & cloth lattice
        ...windmillSailPrimitives(w2 * 0.5, h2 * 0.56, sailR, {
          bladeRole: 'trim',
          hubRole: 'roof',
          latticeRole: 'primary',
          angleOffsetDeg: 40,
        }),
      ];

      const upperDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 1.8,
          y: 1.4,
          w: round2(w2 - 3.6),
          h: round2(Math.max(3.2, d2 - 2.8)),
          rx: 1.0,
          role: 'roof',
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
          offsetXMm,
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

  // 2. Apple Cider Stand (Starter Parallel-Stage Prop)
  {
    id: 'autumn-cider-stage',
    world: 'autumn-meadow',
    name: { en: 'Apple Cider Stand', de: 'Apfelmost-Stand' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_CIDER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Awning cast shadow onto cider stall timber
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 7.6),
          w: round2(W - 3),
          h: 2.8,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Horizontal wooden farm stand planks
        ...timberPlanks(1.5, 2, W - 3, H - 6, 5, 'secondary'),
        // Striped orchard-apple awning across top
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 5.0),
          w: round2(W - 3),
          h: 3.8,
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm lantern glow behind stall serving window
        {
          kind: 'rect',
          x: round2(W * 0.14),
          y: round2(H * 0.34),
          w: round2(W * 0.72),
          h: round2(H * 0.38),
          rx: 2.2,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Stall serving counter opening
        {
          kind: 'rect',
          x: round2(W * 0.18),
          y: round2(H * 0.38),
          w: round2(W * 0.64),
          h: round2(H * 0.3),
          rx: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Glowing golden apple cider jug on counter
        {
          kind: 'circle',
          cx: round2(W * 0.36),
          cy: round2(H * 0.49),
          r: 2.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rosy orchard apples stacked beside jug
        {
          kind: 'circle',
          cx: round2(W * 0.6),
          cy: round2(H * 0.47),
          r: 2.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.69),
          cy: round2(H * 0.47),
          r: 2.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Wooden oak cider barrel in front of lower counter
        {
          kind: 'rect',
          x: round2(W * 0.64),
          y: 1.2,
          w: round2(W * 0.22),
          h: round2(H * 0.24),
          rx: 1.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sage leaf wreath on front counter
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.18),
          r: 2.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, Math.max(4, D - 4), 3, 'secondary'),
        {
          kind: 'circle',
          cx: round2(W * 0.38),
          cy: round2(D * 0.5),
          r: 2.2,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.56),
          cy: round2(D * 0.5),
          r: 2.2,
          role: 'accent',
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

  // 3. Golden Maple Grove (Tier B Polish — Starter Parallel-Stage Prop, hosts children)
  {
    id: 'autumn-maple-grove',
    world: 'autumn-meadow',
    name: { en: 'Golden Maple Grove', de: 'Herbstahorn-Hain' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 42, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_MAPLE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const s = Math.min(W / 42, H / 30);

      const riserArt: ArtPrimitive[] = [
        // Soft ground shadow beneath meadow turf mound (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.06, W * 0.44, H * 0.05, 12),
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
          smooth: true,
        },
        // Lush terracotta-crimson & golden maple side canopies behind trunks
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.27, H * 0.59, W * 0.24, H * 0.23, 14),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.73, H * 0.57, W * 0.24, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Canopy shade wash beneath central crown (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.52, W * 0.28, H * 0.12, 12),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.28,
          smooth: true,
        },
        // Upper central golden maple crown
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.74, W * 0.3, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit marigold highlight along crown summit (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.49, H * 0.82, W * 0.18, H * 0.08, 10),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.4,
          smooth: true,
        },
        // Graceful forked left maple trunk & spreading boughs
        {
          kind: 'poly',
          points: [
            pt(W * 0.21, H * 0.08),
            pt(W * 0.35, H * 0.08),
            pt(W * 0.33, H * 0.35),
            pt(W * 0.45, H * 0.52),
            pt(W * 0.41, H * 0.56),
            pt(W * 0.29, H * 0.4),
            pt(W * 0.18, H * 0.54),
            pt(W * 0.14, H * 0.5),
            pt(W * 0.24, H * 0.33),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.28, H * 0.14), pt(W * 0.28, H * 0.34), pt(W * 0.38, H * 0.48)],
          role: 'roof',
          stroke: 'detail',
        },
        // Graceful forked right maple trunk & spreading boughs
        {
          kind: 'poly',
          points: [
            pt(W * 0.65, H * 0.08),
            pt(W * 0.79, H * 0.08),
            pt(W * 0.76, H * 0.32),
            pt(W * 0.86, H * 0.49),
            pt(W * 0.82, H * 0.53),
            pt(W * 0.71, H * 0.39),
            pt(W * 0.58, H * 0.54),
            pt(W * 0.54, H * 0.5),
            pt(W * 0.67, H * 0.33),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.72, H * 0.14), pt(W * 0.71, H * 0.34), pt(W * 0.61, H * 0.47)],
          role: 'roof',
          stroke: 'detail',
        },
        // Autumn olive meadow mound at base
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.095, W * 0.44, H * 0.09, 14),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Unmistakable 5-lobed autumn maple leaves crowning the forked branches
        ...mapleLeafPrimitives(W * 0.24, H * 0.63, 3.6 * s, {
          role: 'accent',
          veinRole: 'secondary',
          rotationDeg: -16,
          includeVeins: true,
          includeShadow: true,
        }),
        ...mapleLeafPrimitives(W * 0.5, H * 0.78, 3.8 * s, {
          role: 'roof',
          veinRole: 'secondary',
          rotationDeg: 6,
          includeVeins: true,
          includeShadow: true,
        }),
        ...mapleLeafPrimitives(W * 0.76, H * 0.62, 3.5 * s, {
          role: 'roof',
          veinRole: 'secondary',
          rotationDeg: 22,
          includeVeins: true,
          includeShadow: true,
        }),
        ...mapleLeafPrimitives(W * 0.39, H * 0.6, 2.9 * s, {
          role: 'accent',
          veinRole: 'secondary',
          rotationDeg: -28,
          includeVeins: true,
          includeShadow: false,
        }),
        ...mapleLeafPrimitives(W * 0.62, H * 0.59, 2.9 * s, {
          role: 'accent',
          veinRole: 'secondary',
          rotationDeg: 30,
          includeVeins: true,
          includeShadow: false,
        }),
        // Fallen maple leaf carpet scattered along meadow base
        ...mapleLeafPrimitives(W * 0.16, H * 0.13, 2.2 * s, {
          role: 'roof',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: -38,
          includeVeins: false,
        }),
        ...mapleLeafPrimitives(W * 0.48, H * 0.14, 2.4 * s, {
          role: 'accent',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: 18,
          includeVeins: false,
        }),
        ...mapleLeafPrimitives(W * 0.84, H * 0.13, 2.2 * s, {
          role: 'roof',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: 42,
          includeVeins: false,
        }),
      ];
      const deckArt: ArtPrimitive[] = [
        // Fallen autumn maple leaf carpet across meadow deck
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.4, Math.max(3.2, D * 0.34), 14),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...mapleLeafPrimitives(W * 0.3, D * 0.5, Math.min(3.4, D * 0.27), {
          role: 'roof',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: -18,
          includeVeins: true,
        }),
        ...mapleLeafPrimitives(W * 0.52, D * 0.52, Math.min(3.2, D * 0.25), {
          role: 'accent',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: 12,
          includeVeins: true,
        }),
        ...mapleLeafPrimitives(W * 0.72, D * 0.48, Math.min(3.3, D * 0.26), {
          role: 'roof',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: 32,
          includeVeins: true,
        }),
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: scallopWave(W, H, crestH, 2),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 4. Pumpkin Patch Cart (Mid-Stage / Foreground Parallel-Stage Prop)
  {
    id: 'autumn-pumpkin-cart',
    world: 'autumn-meadow',
    name: { en: 'Pumpkin Patch Cart', de: 'Kürbiswagen' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 28, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_PUMPKIN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(5.2, D);
      const wheelR = round2(Math.min(4.6, H * 0.17, W * 0.12));
      const wheelY = round2(wheelR + 1.1);
      const wheelL = round2(W * 0.27);
      const wheelRgt = round2(W * 0.71);
      const wheelSpokes = (wx: number): ArtPrimitive[] => {
        const s = round2(wheelR * 0.72);
        const d = round2(wheelR * 0.52);
        return [
          {
            kind: 'circle',
            cx: wx,
            cy: wheelY,
            r: wheelR,
            role: 'trim',
            stroke: 'major',
            bwFill: 'white',
          },
          {
            kind: 'polyline',
            points: [pt(wx - s, wheelY), pt(wx + s, wheelY)],
            role: 'secondary',
            stroke: 'detail',
          },
          {
            kind: 'polyline',
            points: [pt(wx, wheelY - s), pt(wx, wheelY + s)],
            role: 'secondary',
            stroke: 'detail',
          },
          {
            kind: 'polyline',
            points: [pt(wx - d, wheelY - d), pt(wx + d, wheelY + d)],
            role: 'secondary',
            stroke: 'detail',
          },
          {
            kind: 'polyline',
            points: [pt(wx - d, wheelY + d), pt(wx + d, wheelY - d)],
            role: 'secondary',
            stroke: 'detail',
          },
          {
            kind: 'circle',
            cx: wx,
            cy: wheelY,
            r: round2(Math.max(1.1, wheelR * 0.28)),
            role: 'secondary',
            stroke: 'major',
            bwFill: 'white',
          },
        ];
      };

      const riserArt: ArtPrimitive[] = [
        // Grounded cart shadow under wheels
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, 1.6, W * 0.42, 1.2, 12),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
          smooth: true,
        },
        // Piled ribbed harvest pumpkins mounded inside wagon
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.3, H * 0.62, W * 0.14, H * 0.16, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.3, H * 0.48), pt(W * 0.3, H * 0.77)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.66, H * 0.62, W * 0.14, H * 0.16, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.66, H * 0.48), pt(W * 0.66, H * 0.77)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Hero center ribbed harvest pumpkin
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.48, H * 0.69, W * 0.17, H * 0.19, 14),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Pumpkin rib contours & green curling stem
        {
          kind: 'polyline',
          points: [pt(W * 0.43, H * 0.52), pt(W * 0.44, H * 0.86)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.53, H * 0.52), pt(W * 0.52, H * 0.86)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.48, H * 0.87), pt(W * 0.51, H * 0.94), pt(W * 0.56, H * 0.91)],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        // Trailing pumpkin vine draping across cart side
        {
          kind: 'polyline',
          points: [pt(W * 0.2, H * 0.54), pt(W * 0.36, H * 0.5), pt(W * 0.58, H * 0.54), pt(W * 0.74, H * 0.48)],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        // Flat wooden harvest wagon bed
        {
          kind: 'rect',
          x: round2(W * 0.1),
          y: round2(H * 0.24),
          w: round2(W * 0.76),
          h: round2(H * 0.28),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...timberPlanks(W * 0.11, H * 0.25, W * 0.74, H * 0.26, 3, 'trim'),
        // Vertical wooden wagon side-stakes
        {
          kind: 'polyline',
          points: [pt(W * 0.26, H * 0.25), pt(W * 0.26, H * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.48, H * 0.25), pt(W * 0.48, H * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.7, H * 0.25), pt(W * 0.7, H * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        // Wooden cart pull handle on left
        {
          kind: 'polyline',
          points: [pt(W * 0.1, H * 0.4), pt(W * 0.03, H * 0.48)],
          role: 'secondary',
          stroke: 'major',
        },
        // Lantern post & glowing brass farm lantern on right end of cart
        {
          kind: 'polyline',
          points: [pt(W * 0.85, H * 0.52), pt(W * 0.85, H * 0.76), pt(W * 0.89, H * 0.76)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.88),
          cy: round2(H * 0.67),
          r: 3.1,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.88),
          cy: round2(H * 0.67),
          r: 1.9,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin spoked wooden wagon wheels
        ...wheelSpokes(wheelL),
        ...wheelSpokes(wheelRgt),
      ];

      const deckArt: ArtPrimitive[] = [
        ...timberPlanks(2.0, 2.0, W - 4.0, Math.max(4, D - 4.0), 3, 'secondary'),
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.34, D * 0.52, Math.min(4.8, W * 0.12), Math.min(3.4, D * 0.28), 10),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.64, D * 0.48, Math.min(4.8, W * 0.12), Math.min(3.4, D * 0.28), 10),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
      ];

      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: scallopWave(W, H, crestH, 2),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 5. Covered Wooden Bridge (Tier C Cross-Bridge Upgrade, H=22mm for >=20mm hinge)
  {
    id: 'autumn-covered-bridge',
    world: 'autumn-meadow',
    name: { en: 'Covered Wooden Bridge', de: 'Holzbrücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: AUTUMN_BRIDGE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const crestH = round2(Math.min(4.8, H * 0.22));
      const lanternXs = [W * 0.2, W * 0.8];

      const art: ArtPrimitive[] = [
        // Horizontal wooden barn-bridge siding planks
        ...timberPlanks(1.8, 1.6, W - 3.6, H - 5.6, 4, 'secondary'),
        // Wooden cross-truss diagonal timber braces on left & right walls
        {
          kind: 'polyline',
          points: [pt(3.0, 2.0), pt(W * 0.3, H - 4.8)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.3, 2.0), pt(3.0, H - 4.8)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.7, 2.0), pt(W - 3.0, H - 4.8)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W - 3.0, 2.0), pt(W * 0.7, H - 4.8)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Central arched timber covered-bridge portal
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.36),
          h: round2(H * 0.54),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Timber plank road seams receding into bridge portal
        {
          kind: 'polyline',
          points: [pt(W * 0.44, 1.2), pt(W * 0.47, H * 0.44)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.56, 1.2), pt(W * 0.53, H * 0.44)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Roof overhang cast shadow (B&W-safe)
        {
          kind: 'rect',
          x: 2.0,
          y: round2(H - 6.0),
          w: round2(W - 4.0),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Golden shingle covered-bridge gable roof rising into 'gable' topProfile crest
        {
          kind: 'poly',
          points: [
            pt(1.8, H - 4.2),
            pt(W - 1.8, H - 4.2),
            pt(W - 2.6, H - 0.8),
            pt(W * 0.57, H + crestH * 0.82),
            pt(W * 0.43, H + crestH * 0.82),
            pt(2.6, H - 0.8),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gable roof shingle ridge detail lines
        {
          kind: 'polyline',
          points: [pt(W * 0.16, H - 1.8), pt(W * 0.84, H - 1.8)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.34, H + crestH * 0.35), pt(W * 0.66, H + crestH * 0.35)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Twin warm glowing carriage lanterns flanking bridge portal
        ...lanternXs.flatMap((lx): ArtPrimitive[] => [
          {
            kind: 'circle',
            cx: round2(lx),
            cy: round2(H * 0.52),
            r: 3.5,
            role: 'accent',
            stroke: 'none',
            bwFill: 'white',
            shade: 0.2,
            opacity: 0.34,
          },
          {
            kind: 'rect',
            x: round2(lx - 2.1),
            y: round2(H * 0.41),
            w: 4.2,
            h: 4.4,
            rx: 0.9,
            role: 'accent',
            stroke: 'major',
            bwFill: 'white',
          },
          {
            kind: 'rect',
            x: round2(lx - 2.5),
            y: round2(H * 0.6),
            w: 5.0,
            h: 1.2,
            rx: 0.4,
            role: 'secondary',
            stroke: 'detail',
            bwFill: 'white',
          },
        ]),
        // Unmistakable 5-lobed autumn maple leaf harvest garland over bridge portal
        ...mapleLeafPrimitives(W * 0.5, H * 0.72, 2.75, {
          role: 'foliage',
          veinRole: 'secondary',
          rotationDeg: 0,
          includeVeins: true,
        }),
        ...mapleLeafPrimitives(W * 0.36, H * 0.7, 2.0, {
          role: 'accent',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: -26,
          includeVeins: false,
        }),
        ...mapleLeafPrimitives(W * 0.64, H * 0.7, 2.0, {
          role: 'accent',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: 26,
          includeVeins: false,
        }),
      ];
      return {
        primitive: 'cross-bridge',
        topProfile: bridgeRailingCrest(W, H, crestH, 'gable'),
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Autumn Leaves & Owl (Tier A Full Redraw — Mounted Child Compact V-Fold Topper)
  {
    id: 'autumn-leaves-owl',
    world: 'autumn-meadow',
    name: { en: 'Autumn Leaves & Owl', de: 'Herbstlaub & Eule' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 30, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: AUTUMN_OWL_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const s = Math.min(wingLen, ridgeLen) / 20;
      const wpt = (u: number, v: number) => vFoldWingPt(wingLen, ridgeLen, beta, u, v);

      const owlBody = wpt(0.37, 0.3);
      const owlHeadY = owlBody.y + 1.85 * s;
      const leafTop = wpt(0.19, 0.56);
      const leafRight = wpt(0.61, 0.21);
      const leafLeft = wpt(0.15, 0.22);

      const wingArt: ArtPrimitive[] = [
        // Warm harvest moon glow softly illuminating upper maple leaf & owl (B&W-safe)
        {
          kind: 'circle',
          cx: wpt(0.24, 0.5).x,
          cy: wpt(0.24, 0.5).y,
          r: round2(3.1 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Sloping rustic woodland oak perch branch across lower wing
        {
          kind: 'poly',
          points: [
            wpt(0.11, 0.12),
            wpt(0.42, 0.13),
            wpt(0.76, 0.09),
            wpt(0.75, 0.14),
            wpt(0.43, 0.18),
            wpt(0.11, 0.17),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [wpt(0.16, 0.145), wpt(0.42, 0.155), wpt(0.69, 0.115)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Folded cinnamon owl wing flanks
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x - 1.95 * s, owlBody.y - 0.15 * s, 0.85 * s, 1.65 * s, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.14,
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x + 1.95 * s, owlBody.y - 0.15 * s, 0.85 * s, 1.65 * s, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.14,
          smooth: true,
        },
        // Plump perched cinnamon autumn owl body
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x, owlBody.y - 0.15 * s, 2.25 * s, 2.15 * s, 14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cream owl belly oval with scalloped belly feather arcs
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x, owlBody.y - 0.45 * s, 1.55 * s, 1.55 * s, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(owlBody.x - 0.95 * s, owlBody.y - 0.15 * s),
            pt(owlBody.x - 0.45 * s, owlBody.y - 0.45 * s),
            pt(owlBody.x, owlBody.y - 0.15 * s),
            pt(owlBody.x + 0.45 * s, owlBody.y - 0.45 * s),
            pt(owlBody.x + 0.95 * s, owlBody.y - 0.15 * s),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(owlBody.x - 0.75 * s, owlBody.y - 0.85 * s),
            pt(owlBody.x - 0.28 * s, owlBody.y - 1.15 * s),
            pt(owlBody.x + 0.28 * s, owlBody.y - 0.85 * s),
            pt(owlBody.x + 0.75 * s, owlBody.y - 1.12 * s),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Tiny golden talons perched snugly on branch
        {
          kind: 'circle',
          cx: round2(owlBody.x - 0.85 * s),
          cy: round2(owlBody.y - 2.15 * s),
          r: round2(0.45 * s),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(owlBody.x + 0.85 * s),
          cy: round2(owlBody.y - 2.15 * s),
          r: round2(0.45 * s),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Twin feathered owl ear tufts
        {
          kind: 'poly',
          points: [
            pt(owlBody.x - 1.65 * s, owlHeadY + 0.9 * s),
            pt(owlBody.x - 1.85 * s, owlHeadY + 2.3 * s),
            pt(owlBody.x - 0.55 * s, owlHeadY + 1.45 * s),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(owlBody.x + 1.65 * s, owlHeadY + 0.9 * s),
            pt(owlBody.x + 1.85 * s, owlHeadY + 2.3 * s),
            pt(owlBody.x + 0.55 * s, owlHeadY + 1.45 * s),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Round owl head & soft cream facial disc
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x, owlHeadY, 1.95 * s, 1.65 * s, 14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x, owlHeadY - 0.1 * s, 1.55 * s, 1.25 * s, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Expressive storybook owl eyes & golden beak
        ...characterFacePrimitives(owlBody.x, owlHeadY - 0.05 * s, 1.75 * s, {
          eyeStyle: 'wide',
          mouthStyle: 'beak',
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'accent',
          eyeSpacingRatio: 0.46,
          eyeYOffsetRatio: 0.12,
          showCheeks: true,
          showSparkle: true,
        }),
        // Three unmistakable 5-lobed autumn maple leaves framing the perched owl
        ...mapleLeafPrimitives(leafTop.x, leafTop.y, 2.25 * s, {
          role: 'roof',
          veinRole: 'secondary',
          rotationDeg: -22,
          includeVeins: true,
          includeShadow: true,
        }),
        ...mapleLeafPrimitives(leafRight.x, leafRight.y, 2.05 * s, {
          role: 'accent',
          veinRole: 'secondary',
          rotationDeg: 28,
          includeVeins: true,
          includeShadow: false,
        }),
        ...mapleLeafPrimitives(leafLeft.x, leafLeft.y, 1.65 * s, {
          role: 'roof',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: -36,
          includeVeins: true,
          includeShadow: false,
        }),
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

  // 7. Hay-Bale Harvest Trail (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'autumn-haybale-decal',
    world: 'autumn-meadow',
    name: { en: 'Hay-Bale Harvest Trail', de: 'Heuballen-Pfad' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_HAYBALE_PALETTE,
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
        // Wide sunlit harvest meadow clearing oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.44, h * 0.42, 16),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Gentle curving harvest wagon tracks
        {
          kind: 'polyline',
          points: [
            pt(marginX + usableW * 0.08, yMin + h * 0.58),
            pt(cx - 18, yMin + h * 0.42),
            pt(cx + 18, yMin + h * 0.58),
            pt(stageW - marginX - usableW * 0.08, yMin + h * 0.44),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Rolled golden hay bale left
        {
          kind: 'poly',
          points: ovalPolygon(marginX + usableW * 0.2, yMin + h * 0.34, 8.2, 5.2, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rolled golden hay bale right
        {
          kind: 'poly',
          points: ovalPolygon(stageW - marginX - usableW * 0.2, yMin + h * 0.66, 8.2, 5.2, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Harvest pumpkins nestled beside trail
        {
          kind: 'circle',
          cx: round2(cx - 16),
          cy: round2(yMin + h * 0.68),
          r: 4.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 18),
          cy: round2(yMin + h * 0.32),
          r: 3.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Scattered autumn meadow grass & golden leaves
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, 6.4, 3.0, 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - 32),
          cy: round2(yMin + h * 0.56),
          r: 2.4,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 32),
          cy: round2(yMin + h * 0.44),
          r: 2.4,
          role: 'accent',
          stroke: 'detail',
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

  // 8. Friendly Scarecrow (Closed-Base A-Frame Standee)
  {
    id: 'autumn-scarecrow-standee',
    world: 'autumn-meadow',
    name: { en: 'Friendly Scarecrow', de: 'Vogelscheuche' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_SCARECROW_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      // Splayed golden straw hand tufts emerging cleanly from flannel cuffs
      const strawArmsAndTufts: ArtPrimitive[] = [
        // Left splayed straw hand tuft
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.31, H * 0.53),
            pt(cx - W * 0.42, H * 0.55),
            pt(cx - W * 0.38, H * 0.5),
            pt(cx - W * 0.43, H * 0.46),
            pt(cx - W * 0.37, H * 0.44),
            pt(cx - W * 0.41, H * 0.41),
            pt(cx - W * 0.31, H * 0.44),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Right splayed straw hand tuft
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.31, H * 0.53),
            pt(cx + W * 0.42, H * 0.55),
            pt(cx + W * 0.38, H * 0.5),
            pt(cx + W * 0.43, H * 0.46),
            pt(cx + W * 0.37, H * 0.44),
            pt(cx + W * 0.41, H * 0.41),
            pt(cx + W * 0.31, H * 0.44),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Outstretched plaid flannel sleeves
        {
          kind: 'rect',
          x: round2(cx - W * 0.34),
          y: round2(H * 0.43),
          w: round2(W * 0.68),
          h: round2(H * 0.12),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.32, H * 0.49), pt(cx + W * 0.32, H * 0.49)],
          role: 'secondary',
          stroke: 'detail',
        },
      ];
      const postAndBoots: ArtPrimitive[] = [
        // Sturdy wooden scarecrow post anchored at base
        {
          kind: 'rect',
          x: round2(cx - W * 0.065),
          y: round2(H * 0.075),
          w: round2(W * 0.13),
          h: round2(H * 0.14),
          rx: 0.7,
          role: 'secondary',
          fixedHex: AUTUMN_WOOD_POST,
          stroke: 'major',
          bwFill: 'white',
        },
        // Sturdy farm boots dangling beside post
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.09),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.09),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.09),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
      ];
      const strawHat: ArtPrimitive[] = [
        // Wide-brimmed woven straw sunhat with sage band & sunflower badge
        {
          kind: 'rect',
          x: round2(cx - W * 0.34),
          y: round2(H * 0.78),
          w: round2(W * 0.68),
          h: round2(H * 0.048),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.82),
          w: round2(W * 0.38),
          h: round2(H * 0.135),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.82),
          w: round2(W * 0.38),
          h: round2(H * 0.032),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...backing,
        ...postAndBoots,
        ...strawArmsAndTufts,
        // Denim farm overalls body & trouser cuffs
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.17),
          w: round2(W * 0.48),
          h: round2(H * 0.31),
          rx: 1.8,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Overall straps & golden brass buttons
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.44),
          w: round2(W * 0.085),
          h: round2(H * 0.11),
          rx: 0.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.105),
          y: round2(H * 0.44),
          w: round2(W * 0.085),
          h: round2(H * 0.11),
          rx: 0.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.148),
          cy: round2(H * 0.455),
          r: round2(W * 0.03),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.148),
          cy: round2(H * 0.455),
          r: round2(W * 0.03),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Stitched patch pocket on overalls
        {
          kind: 'rect',
          x: round2(cx - W * 0.13),
          y: round2(H * 0.27),
          w: round2(W * 0.26),
          h: round2(H * 0.13),
          rx: 1.0,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          shade: 0.12,
        },
        // Golden straw collar & cheek tufts peeking beneath hat
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.55),
            pt(cx - W * 0.12, H * 0.51),
            pt(cx, H * 0.54),
            pt(cx + W * 0.12, H * 0.51),
            pt(cx + W * 0.16, H * 0.55),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.78),
            pt(cx - W * 0.28, H * 0.72),
            pt(cx - W * 0.22, H * 0.67),
            pt(cx - W * 0.15, H * 0.71),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.78),
            pt(cx + W * 0.28, H * 0.72),
            pt(cx + W * 0.22, H * 0.67),
            pt(cx + W * 0.15, H * 0.71),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm stitched burlap scarecrow head (locked burlap hex)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.69),
          r: round2(Math.min(W * 0.2, H * 0.155)),
          role: 'trim',
          fixedHex: AUTUMN_BURLAP_FACE,
          stroke: 'major',
          bwFill: 'white',
        },
        // Pupiled sparkling button eyes, rosy cheeks & warm smile
        ...characterFacePrimitives(cx, H * 0.69, Math.min(W * 0.185, H * 0.14), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Cute stitched burlap triangle patch nose & smile stitches
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.695),
            pt(cx + W * 0.045, H * 0.66),
            pt(cx - W * 0.045, H * 0.66),
          ],
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.04, H * 0.635), pt(cx - W * 0.04, H * 0.615)],
          role: 'roof',
          fixedHex: AUTUMN_SMILE_WARM,
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.04, H * 0.635), pt(cx + W * 0.04, H * 0.615)],
          role: 'roof',
          fixedHex: AUTUMN_SMILE_WARM,
          stroke: 'detail',
        },
        ...strawHat,
        // Golden sunflower badge on hat
        {
          kind: 'circle',
          cx: round2(cx + W * 0.13),
          cy: round2(H * 0.85),
          r: 2.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.13),
          cy: round2(H * 0.85),
          r: 0.85,
          role: 'secondary',
          fixedHex: AUTUMN_WOOD_POST,
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        ...postAndBoots,
        ...strawArmsAndTufts,
        // Denim overalls back with crisscrossed straps & stitched patch
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.17),
          w: round2(W * 0.48),
          h: round2(H * 0.26),
          rx: 1.8,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.19, H * 0.55),
            pt(cx - W * 0.11, H * 0.55),
            pt(cx + W * 0.16, H * 0.39),
            pt(cx + W * 0.08, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.19, H * 0.55),
            pt(cx + W * 0.11, H * 0.55),
            pt(cx - W * 0.16, H * 0.39),
            pt(cx - W * 0.08, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.22),
          w: round2(W * 0.14),
          h: round2(H * 0.1),
          rx: 0.8,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Straw hair tufts & burlap head back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.78),
            pt(cx - W * 0.28, H * 0.72),
            pt(cx - W * 0.22, H * 0.67),
            pt(cx - W * 0.15, H * 0.71),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.78),
            pt(cx + W * 0.28, H * 0.72),
            pt(cx + W * 0.22, H * 0.67),
            pt(cx + W * 0.15, H * 0.71),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.69),
          r: round2(Math.min(W * 0.2, H * 0.155)),
          role: 'trim',
          fixedHex: AUTUMN_BURLAP_FACE,
          stroke: 'major',
          bwFill: 'white',
        },
        ...strawHat,
        // Stitched straw hat patch on back crown
        {
          kind: 'rect',
          x: round2(cx - W * 0.09),
          y: round2(H * 0.86),
          w: round2(W * 0.12),
          h: round2(H * 0.055),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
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

  // 9. Hedgehog with Apples (Closed-Base A-Frame Standee)
  {
    id: 'autumn-hedgehog-standee',
    world: 'autumn-meadow',
    name: { en: 'Hedgehog with Apples', de: 'Igel mit Äpfeln' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_HEDGEHOG_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      const orchardApplesAndLeaf = (appleY: number, leafY: number): ArtPrimitive[] => [
        // Two rosy orchard apples with stems & green leaves perched on quills
        {
          kind: 'circle',
          cx: round2(cx - W * 0.17),
          cy: round2(H * appleY),
          r: round2(W * 0.105),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.17, H * (appleY + 0.08)), pt(cx - W * 0.19, H * (appleY + 0.13))],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.13, H * (appleY + 0.1), W * 0.055, H * 0.025, 8),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.17),
          cy: round2(H * appleY),
          r: round2(W * 0.105),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.17, H * (appleY + 0.08)), pt(cx + W * 0.19, H * (appleY + 0.13))],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.13, H * (appleY + 0.1), W * 0.055, H * 0.025, 8),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Golden autumn maple leaf tucked between apples
        ...mapleLeafPrimitives(cx, H * leafY, W * 0.16, {
          role: 'accent',
          veinRole: 'primary',
          stroke: 'major',
          rotationDeg: 10,
          includeVeins: true,
        }),
      ];
      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Cozy chestnut-taupe quill coat backdrop
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.48, W * 0.37, H * 0.33, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Jagged quill texture arcs along upper quill rim
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.31, H * 0.56),
            pt(cx - W * 0.26, H * 0.65),
            pt(cx - W * 0.18, H * 0.62),
            pt(cx - W * 0.11, H * 0.72),
            pt(cx, H * 0.69),
            pt(cx + W * 0.11, H * 0.72),
            pt(cx + W * 0.18, H * 0.62),
            pt(cx + W * 0.26, H * 0.65),
            pt(cx + W * 0.31, H * 0.56),
          ],
          role: 'primary',
          stroke: 'detail',
          shade: -0.24,
        },
        ...orchardApplesAndLeaf(0.75, 0.84),
        // Plump sandy hedgehog belly & chest
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.28, H * 0.22, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft belly shadow wash
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.24, W * 0.19, H * 0.065, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.12,
          opacity: 0.28,
          smooth: true,
        },
        // Tiny hedgehog hind feet at base
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.14, W * 0.09, H * 0.052, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.14, W * 0.09, H * 0.052, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Plump golden acorn held snugly by tiny hedgehog front paws
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.295, W * 0.105, H * 0.082, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.32),
          w: round2(W * 0.22),
          h: round2(H * 0.07),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Attached tiny front paws gripping the acorn
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.38),
            pt(cx - W * 0.12, H * 0.34),
            pt(cx - W * 0.1, H * 0.28),
            pt(cx - W * 0.21, H * 0.31),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.22, H * 0.38),
            pt(cx + W * 0.12, H * 0.34),
            pt(cx + W * 0.1, H * 0.28),
            pt(cx + W * 0.21, H * 0.31),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rounded hedgehog ears peeking beside head
        {
          kind: 'circle',
          cx: round2(cx - W * 0.2),
          cy: round2(H * 0.64),
          r: round2(W * 0.072),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.2),
          cy: round2(H * 0.64),
          r: round2(W * 0.036),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.45,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.2),
          cy: round2(H * 0.64),
          r: round2(W * 0.072),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.2),
          cy: round2(H * 0.64),
          r: round2(W * 0.036),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.45,
        },
        // Cute round hedgehog face & cream snout
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.56),
          r: round2(Math.min(W * 0.215, H * 0.165)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Pupiled sparkling eyes, rosy cheeks & friendly snout
        ...characterFacePrimitives(cx, H * 0.56, Math.min(W * 0.19, H * 0.145), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'primary',
          snoutRole: 'trim',
          snoutHex: AUTUMN_OWL_DISC_CREAM,
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        // Hind feet peeking at bottom
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.14, W * 0.09, H * 0.052, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.14, W * 0.09, H * 0.052, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Full textured quill coat back
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.46, W * 0.36, H * 0.33, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rich layered jagged quill texture arcs across back
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.27, H * 0.52),
            pt(cx - W * 0.18, H * 0.58),
            pt(cx - W * 0.09, H * 0.52),
            pt(cx, H * 0.59),
            pt(cx + W * 0.09, H * 0.52),
            pt(cx + W * 0.18, H * 0.58),
            pt(cx + W * 0.27, H * 0.52),
          ],
          role: 'primary',
          stroke: 'detail',
          shade: -0.24,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.28, H * 0.38),
            pt(cx - W * 0.18, H * 0.44),
            pt(cx - W * 0.08, H * 0.38),
            pt(cx, H * 0.45),
            pt(cx + W * 0.08, H * 0.38),
            pt(cx + W * 0.18, H * 0.44),
            pt(cx + W * 0.28, H * 0.38),
          ],
          role: 'primary',
          stroke: 'detail',
          shade: -0.24,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.22, H * 0.25),
            pt(cx - W * 0.11, H * 0.31),
            pt(cx, H * 0.25),
            pt(cx + W * 0.11, H * 0.31),
            pt(cx + W * 0.22, H * 0.25),
          ],
          role: 'primary',
          stroke: 'detail',
          shade: -0.24,
        },
        ...orchardApplesAndLeaf(0.68, 0.8),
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

  // 10. Country Windmill Tower (Tall 2-Story Tiered-Stage Architectural Building)
  {
    id: 'autumn-windmill-tower',
    world: 'autumn-meadow',
    name: { en: 'Country Windmill Tower', de: 'Große Windmühle' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 47, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_WINDMILL_PALETTE,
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

      // Lower story: Stone Miller's Base (42 × 22 × 20 nominal)
      const lowerRiserArt: ArtPrimitive[] = [
        // Grounded stone base shadow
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
        // Limestone miller's masonry
        ...brickCourses(1.8, 1.8, w1 - 3.6, h1 - 5.6, 4, 5, 'secondary'),
        // Wooden gallery overhang shadow
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 5.6),
          w: round2(w1 - 2.4),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Wooden miller's gallery balcony rail
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 3.8),
          w: round2(w1 - 2.4),
          h: 3.0,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Balustrade pickets
        ...[0.16, 0.3, 0.44, 0.56, 0.7, 0.84].map(
          (f): ArtPrimitive => ({
            kind: 'polyline',
            points: [pt(w1 * f, h1 - 3.6), pt(w1 * f, h1 - 1.0)],
            role: 'trim',
            stroke: 'detail',
          }),
        ),
        // Central arched timber miller's doorway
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
        // Flanking warm glowing miller's windows
        {
          kind: 'circle',
          cx: round2(w1 * 0.2),
          cy: round2(h1 * 0.48),
          r: 3.4,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: round2(w1 * 0.2),
          cy: round2(h1 * 0.48),
          r: 2.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(w1 * 0.8),
          cy: round2(h1 * 0.48),
          r: 3.4,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: round2(w1 * 0.8),
          cy: round2(h1 * 0.48),
          r: 2.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Stacked golden flour/grain sacks & meadow ivy beside door
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.22, h1 * 0.15, w1 * 0.08, h1 * 0.12, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.8, h1 * 0.15, w1 * 0.08, h1 * 0.12, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        ...timberPlanks(2.0, 2.0, w1 - 4.0, Math.max(4, d1 - 4.0), 4, 'secondary'),
        {
          kind: 'rect',
          x: 2.0,
          y: 1.5,
          w: round2(w1 - 4.0),
          h: 2.2,
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      // Upper story: Tapered Mill & 4-Blade Sails (24 × 25 × 8 nominal, C2 = 3.5)
      const sailR = round2(Math.min(w2 * 0.42, h2 * 0.37));
      const upperRiserArt: ArtPrimitive[] = [
        // Tapered whitewashed stone mill tower shaft
        {
          kind: 'poly',
          points: [
            pt(1.6, 0.8),
            pt(w2 - 1.6, 0.8),
            pt(w2 - 3.2, h2 - 4.8),
            pt(3.2, h2 - 4.8),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Horizontal timber bracing bands on mill shaft
        {
          kind: 'polyline',
          points: [pt(2.4, h2 * 0.3), pt(w2 - 2.4, h2 * 0.3)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(2.8, h2 * 0.58), pt(w2 - 2.8, h2 * 0.58)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Cinnamon-terracotta conical mill cap
        {
          kind: 'poly',
          points: [
            pt(2.4, h2 - 4.8),
            pt(w2 - 2.4, h2 - 4.8),
            pt(w2 * 0.72, h2 - 0.8),
            pt(w2 * 0.28, h2 - 0.8),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit mill cap highlight
        {
          kind: 'poly',
          points: [
            pt(3.4, h2 - 4.4),
            pt(w2 * 0.52, h2 - 4.4),
            pt(w2 * 0.48, h2 - 1.2),
            pt(w2 * 0.34, h2 - 1.2),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Small miller's loft window near bottom of shaft
        {
          kind: 'rect',
          x: round2(w2 * 0.36),
          y: round2(h2 * 0.08),
          w: round2(w2 * 0.28),
          h: round2(h2 * 0.16),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Prominent 4-blade windmill sails
        ...windmillSailPrimitives(w2 * 0.5, h2 * 0.56, sailR, {
          bladeRole: 'trim',
          hubRole: 'roof',
          latticeRole: 'secondary',
          angleOffsetDeg: 45,
        }),
      ];

      const upperDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 1.8,
          y: 1.4,
          w: round2(w2 - 3.6),
          h: round2(Math.max(3.2, d2 - 2.8)),
          rx: 1.0,
          role: 'roof',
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

  // 11. Harvest Farmer (Core Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'autumn-farmer-standee',
    world: 'autumn-meadow',
    name: { en: 'Harvest Farmer', de: 'Bäuerin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_FARMER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Sturdy harvest farm boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.07),
          w: round2(W * 0.16),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.07),
          w: round2(W * 0.16),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Bent attached flannel shirt sleeves curving to cradle pumpkin & wheat
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.19, H * 0.51),
            pt(cx - W * 0.36, H * 0.44),
            pt(cx - W * 0.34, H * 0.32),
            pt(cx - W * 0.21, H * 0.33),
            pt(cx - W * 0.23, H * 0.43),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.19, H * 0.51),
            pt(cx + W * 0.36, H * 0.44),
            pt(cx + W * 0.34, H * 0.32),
            pt(cx + W * 0.21, H * 0.33),
            pt(cx + W * 0.23, H * 0.43),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Plaid autumn flannel shirt torso
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.34),
          w: round2(W * 0.48),
          h: round2(H * 0.17),
          rx: 1.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Subtle flannel plaid check stripes
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.42), pt(cx + W * 0.22, H * 0.42)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.18, H * 0.35), pt(cx - W * 0.18, H * 0.5)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.18, H * 0.35), pt(cx + W * 0.18, H * 0.5)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Cozy denim farm overalls body & straps
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.15),
          w: round2(W * 0.46),
          h: round2(H * 0.33),
          rx: 1.6,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.43),
          w: round2(W * 0.08),
          h: round2(H * 0.09),
          rx: 0.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.1),
          y: round2(H * 0.43),
          w: round2(W * 0.08),
          h: round2(H * 0.09),
          rx: 0.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Overalls chest bib pocket & golden brass buttons
        {
          kind: 'rect',
          x: round2(cx - W * 0.12),
          y: round2(H * 0.31),
          w: round2(W * 0.24),
          h: round2(H * 0.11),
          rx: 0.9,
          role: 'primary',
          stroke: 'detail',
          bwFill: 'white',
          shade: -0.14,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.14),
          cy: round2(H * 0.44),
          r: round2(W * 0.026),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.44),
          r: round2(W * 0.026),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Mini ribbed harvest pumpkin cradled cleanly by warm left hand
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.24, H * 0.33, W * 0.105, H * 0.072, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.24, H * 0.27), pt(cx - W * 0.24, H * 0.39)],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.24, H * 0.4), pt(cx - W * 0.22, H * 0.44)],
          role: 'foliage',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.26),
          cy: round2(H * 0.3),
          r: round2(W * 0.055),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Tied golden wheat sheaf cradled cleanly by warm right hand
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.21, H * 0.25),
            pt(cx + W * 0.3, H * 0.25),
            pt(cx + W * 0.34, H * 0.47),
            pt(cx + W * 0.2, H * 0.47),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.255, H * 0.27), pt(cx + W * 0.27, H * 0.46)],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.21),
          y: round2(H * 0.33),
          w: round2(W * 0.11),
          h: round2(H * 0.035),
          rx: 0.4,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.25),
          cy: round2(H * 0.34),
          r: round2(W * 0.055),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm chestnut hair braids framing cheeks (locked natural chestnut hair)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.6, W * 0.068, H * 0.11, 10),
          role: 'accent',
          fixedHex: AUTUMN_HAIR_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.6, W * 0.068, H * 0.11, 10),
          role: 'accent',
          fixedHex: AUTUMN_HAIR_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.17),
          cy: round2(H * 0.51),
          r: round2(W * 0.03),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.17),
          cy: round2(H * 0.51),
          r: round2(W * 0.03),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Friendly smiling farmer face (locked warm caramel skin)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.66),
          r: round2(W * 0.195),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Chestnut bangs peeking beneath sunhat brim
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.7),
            pt(cx - W * 0.04, H * 0.73),
            pt(cx + W * 0.18, H * 0.7),
            pt(cx + W * 0.14, H * 0.77),
            pt(cx - W * 0.14, H * 0.77),
          ],
          role: 'accent',
          fixedHex: AUTUMN_HAIR_CHESTNUT,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, H * 0.655, W * 0.165, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'round',
          showBrows: true,
          showCheeks: true,
          showSparkle: true,
        }),
        // Wide-brimmed woven straw sunhat with sage ribbon band
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.77, W * 0.33, H * 0.042, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.78),
          w: round2(W * 0.38),
          h: round2(H * 0.14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.785),
          w: round2(W * 0.38),
          h: round2(H * 0.036),
          rx: 0.6,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.12, H * 0.85), pt(cx + W * 0.12, H * 0.85)],
          role: 'accent',
          stroke: 'detail',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Farm boots back
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.07),
          w: round2(W * 0.16),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.07),
          w: round2(W * 0.16),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Matching bent flannel sleeves & warm hands on back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.19, H * 0.51),
            pt(cx - W * 0.36, H * 0.44),
            pt(cx - W * 0.34, H * 0.33),
            pt(cx - W * 0.22, H * 0.34),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.19, H * 0.51),
            pt(cx + W * 0.36, H * 0.44),
            pt(cx + W * 0.34, H * 0.33),
            pt(cx + W * 0.22, H * 0.34),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.3),
          cy: round2(H * 0.33),
          r: round2(W * 0.05),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.3),
          cy: round2(H * 0.33),
          r: round2(W * 0.05),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Plaid shirt back
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.34),
          w: round2(W * 0.48),
          h: round2(H * 0.17),
          rx: 1.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Denim overalls back & crisscrossed shoulder straps
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.15),
          w: round2(W * 0.46),
          h: round2(H * 0.23),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.51),
            pt(cx - W * 0.1, H * 0.51),
            pt(cx + W * 0.16, H * 0.35),
            pt(cx + W * 0.08, H * 0.35),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.51),
            pt(cx + W * 0.1, H * 0.51),
            pt(cx - W * 0.16, H * 0.35),
            pt(cx - W * 0.08, H * 0.35),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of head & twin braided chestnut hair pigtails with sage ribbons (locked natural hair)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.66),
          r: round2(W * 0.195),
          role: 'accent',
          fixedHex: AUTUMN_HAIR_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.14, H * 0.49, W * 0.058, H * 0.11, 10),
          role: 'accent',
          fixedHex: AUTUMN_HAIR_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.14, H * 0.49, W * 0.058, H * 0.11, 10),
          role: 'accent',
          fixedHex: AUTUMN_HAIR_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.14),
          cy: round2(H * 0.41),
          r: round2(W * 0.036),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.41),
          r: round2(W * 0.036),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Woven straw sunhat back
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.77, W * 0.33, H * 0.042, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.78),
          w: round2(W * 0.38),
          h: round2(H * 0.14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.785),
          w: round2(W * 0.38),
          h: round2(H * 0.036),
          rx: 0.6,
          role: 'foliage',
          stroke: 'detail',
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

  // 12. Acorn Squirrel (Core Standee +2 — Closed-Base A-Frame Standee)
  {
    id: 'autumn-squirrel-standee',
    world: 'autumn-meadow',
    name: { en: 'Acorn Squirrel', de: 'Eichhörnchen' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 31, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_SQUIRREL_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Autumn meadow leaf patch at base
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.1, W * 0.34, H * 0.052, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fluffy curled squirrel tail arching gracefully behind right flank inside halo
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.08, H * 0.18),
            pt(cx + W * 0.33, H * 0.25),
            pt(cx + W * 0.39, H * 0.5),
            pt(cx + W * 0.32, H * 0.78),
            pt(cx + W * 0.16, H * 0.84),
            pt(cx + W * 0.11, H * 0.68),
            pt(cx + W * 0.21, H * 0.52),
            pt(cx + W * 0.16, H * 0.32),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Golden tail highlight stripe
        {
          kind: 'polyline',
          points: [
            pt(cx + W * 0.24, H * 0.28),
            pt(cx + W * 0.31, H * 0.52),
            pt(cx + W * 0.24, H * 0.75),
          ],
          role: 'accent',
          stroke: 'detail',
          smooth: true,
        },
        // Seated plump squirrel body
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.04, H * 0.35, W * 0.25, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cream squirrel belly
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.04, H * 0.33, W * 0.16, H * 0.15, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Little squirrel feet
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.13, W * 0.095, H * 0.048, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.08, H * 0.13, W * 0.095, H * 0.048, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Plump golden acorn held snugly in front paws
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.04, H * 0.33, W * 0.115, H * 0.095, 12),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Crosshatched acorn cap & stem
        {
          kind: 'arch',
          cx: round2(cx - W * 0.04),
          y: round2(H * 0.36),
          w: round2(W * 0.24),
          h: round2(H * 0.085),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.04, H * 0.44), pt(cx - W * 0.02, H * 0.49)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Attached curving squirrel forelegs connected smoothly to front paws gripping acorn
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.45),
            pt(cx - W * 0.24, H * 0.34),
            pt(cx - W * 0.14, H * 0.3),
            pt(cx - W * 0.12, H * 0.37),
            pt(cx - W * 0.18, H * 0.43),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.17, H * 0.45),
            pt(cx + W * 0.16, H * 0.34),
            pt(cx + W * 0.06, H * 0.3),
            pt(cx + W * 0.04, H * 0.37),
            pt(cx + W * 0.1, H * 0.43),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.15),
          cy: round2(H * 0.34),
          r: round2(W * 0.052),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.07),
          cy: round2(H * 0.34),
          r: round2(W * 0.052),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tufted squirrel ears framed safely inside warm cream halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.21, H * 0.74),
            pt(cx - W * 0.16, H * 0.91),
            pt(cx - W * 0.06, H * 0.79),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.13, H * 0.74),
            pt(cx + W * 0.08, H * 0.91),
            pt(cx - W * 0.01, H * 0.79),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Plump squirrel head
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.04, H * 0.67, W * 0.225, H * 0.15, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Expressive squirrel face with locked rosy cheeks, pupils & sparkles
        ...characterFacePrimitives(cx - W * 0.04, H * 0.665, W * 0.175, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          eyeHex: AUTUMN_EYE_PUPIL,
          scleraHex: AUTUMN_EYE_SCLERA,
          cheekHex: AUTUMN_CHEEK_ROSY,
          mouthHex: AUTUMN_SMILE_WARM,
          mouthStyle: 'cat',
          eyeStyle: 'round',
          showCheeks: true,
          showSparkle: true,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Meadow leaf base
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.1, W * 0.34, H * 0.052, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Squirrel back torso & ears
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.35, W * 0.25, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.74),
            pt(cx - W * 0.13, H * 0.91),
            pt(cx - W * 0.04, H * 0.79),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.74),
            pt(cx + W * 0.13, H * 0.91),
            pt(cx + W * 0.04, H * 0.79),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.67, W * 0.225, H * 0.15, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Big lush striped curled squirrel tail sweeping prominently across back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.17),
            pt(cx + W * 0.18, H * 0.23),
            pt(cx + W * 0.28, H * 0.47),
            pt(cx + W * 0.16, H * 0.69),
            pt(cx - W * 0.06, H * 0.67),
            pt(cx - W * 0.14, H * 0.5),
            pt(cx - W * 0.04, H * 0.33),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Signature golden-cream squirrel back tail stripe
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.07, H * 0.47, W * 0.085, H * 0.15, 12),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.02, H * 0.27), pt(cx + W * 0.08, H * 0.46), pt(cx + W * 0.04, H * 0.62)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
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

  // 13. Barn Owl (Bonus Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'autumn-owl-standee',
    world: 'autumn-meadow',
    name: { en: 'Barn Owl', de: 'Schleiereule' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_OWL_STANDEE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const branchArt: ArtPrimitive[] = [
        // Rustic woodland oak perch branch across base
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.37, H * 0.1),
            pt(cx + W * 0.37, H * 0.12),
            pt(cx + W * 0.36, H * 0.175),
            pt(cx - W * 0.36, H * 0.155),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.28, H * 0.13), pt(cx + W * 0.28, H * 0.145)],
          role: 'trim',
          stroke: 'detail',
        },
      ];

      const frontArt: ArtPrimitive[] = [
        ...backing,
        ...branchArt,
        // Small autumn maple leaf accent tucked on branch end
        ...mapleLeafPrimitives(cx + W * 0.26, H * 0.19, W * 0.09, {
          role: 'roof',
          veinRole: 'secondary',
          stroke: 'detail',
          rotationDeg: 28,
          includeVeins: false,
        }),
        // Golden-tan speckled folded owl wings flanking body
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.24, H * 0.42, W * 0.12, H * 0.22, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.24, H * 0.42, W * 0.12, H * 0.22, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Plump barn-owl body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.43, W * 0.25, H * 0.26, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft snowy-cream scalloped barn-owl breast
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.4, W * 0.19, H * 0.2, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Delicate speckled feather flecks & scallops on belly and wings
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.12, H * 0.45),
            pt(cx - W * 0.06, H * 0.42),
            pt(cx, H * 0.45),
            pt(cx + W * 0.06, H * 0.42),
            pt(cx + W * 0.12, H * 0.45),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.1, H * 0.35),
            pt(cx - W * 0.04, H * 0.32),
            pt(cx + W * 0.04, H * 0.35),
            pt(cx + W * 0.1, H * 0.32),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.24),
          cy: round2(H * 0.46),
          r: round2(W * 0.028),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.24),
          cy: round2(H * 0.46),
          r: round2(W * 0.028),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Golden gripping barn-owl talons perched on branch
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.1, H * 0.17, W * 0.068, H * 0.036, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.1, H * 0.17, W * 0.068, H * 0.036, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rounded golden-tan barn owl head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.245, H * 0.18, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Unmistakable locked snowy-cream heart-shaped barn-owl facial disc
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.8),
            pt(cx + W * 0.11, H * 0.855),
            pt(cx + W * 0.21, H * 0.78),
            pt(cx + W * 0.18, H * 0.65),
            pt(cx, H * 0.58),
            pt(cx - W * 0.18, H * 0.65),
            pt(cx - W * 0.21, H * 0.78),
            pt(cx - W * 0.11, H * 0.855),
          ],
          role: 'trim',
          fixedHex: AUTUMN_OWL_DISC_CREAM,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Expressive barn-owl wide eyes & golden beak with locked eye/cheek contrast
        ...characterFacePrimitives(cx, H * 0.715, W * 0.175, {
          eyeStyle: 'wide',
          mouthStyle: 'beak',
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'accent',
          eyeHex: AUTUMN_EYE_PUPIL,
          scleraHex: AUTUMN_EYE_SCLERA,
          cheekHex: AUTUMN_CHEEK_ROSY,
          eyeSpacingRatio: 0.45,
          eyeYOffsetRatio: 0.14,
          showCheeks: true,
          showSparkle: true,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        ...branchArt,
        // Fanned feathered barn-owl tail beneath folded back wings
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.13, H * 0.26),
            pt(cx + W * 0.13, H * 0.26),
            pt(cx + W * 0.16, H * 0.16),
            pt(cx, H * 0.14),
            pt(cx - W * 0.16, H * 0.16),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Golden-tan speckled back mantle & overlapping folded wings
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.44, W * 0.28, H * 0.26, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.22), pt(cx, H * 0.58)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Layered wing feather scallops & golden-tan back speckles
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.2, H * 0.48),
            pt(cx - W * 0.1, H * 0.43),
            pt(cx, H * 0.48),
            pt(cx + W * 0.1, H * 0.43),
            pt(cx + W * 0.2, H * 0.48),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.18, H * 0.36),
            pt(cx - W * 0.08, H * 0.31),
            pt(cx, H * 0.36),
            pt(cx + W * 0.08, H * 0.31),
            pt(cx + W * 0.18, H * 0.36),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.12),
          cy: round2(H * 0.54),
          r: round2(W * 0.03),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.12),
          cy: round2(H * 0.54),
          r: round2(W * 0.03),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Golden-tan speckled back of owl head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.245, H * 0.18, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.08),
          cy: round2(H * 0.75),
          r: round2(W * 0.028),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.08),
          cy: round2(H * 0.75),
          r: round2(W * 0.028),
          role: 'trim',
          stroke: 'detail',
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
];
