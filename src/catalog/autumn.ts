/**
 * Foldorio CC0-1.0 Catalog — World 10: Autumn Harvest Meadow (Herbstwiese)
 * 9 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  gableHouse,
  ovalPolygon,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  scallopWave,
  timberPlanks,
  vFoldWingBowProfile,
  vFoldWingPt,
} from './primitives.ts';

const AUTUMN_BARN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e8dec8',   // Golden hour harvest sky
  secondary: '#dc9080', // Warm matte-gouache red barn siding
  roof: '#d29e80',      // Cinnamon gambrel shingle roof
  foliage: '#e8b878',   // Golden autumn maple flank
  accent: '#f2d682',    // Hayloft lantern & windmill gold
  trim: '#f8f4ec',      // Crisp white barn door trim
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

function buildBarnWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  const windowPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.24);
  const windmillPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.17, 0.72);
  return [
    // Gambrel barn roof slope near upper ridge
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.44),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.4),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.64),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.66),
      ],
      role: 'roof',
      stroke: 'major',
      bwFill: 'white',
    },
    // Sunlit autumn roof highlight
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.07, 0.56),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.52),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.62),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.07, 0.64),
      ],
      role: 'trim',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.36,
    },
    // Warm red barn wall facade along lower wing
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.4),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.42),
      ],
      role: 'secondary',
      stroke: 'major',
      bwFill: 'white',
    },
    // Roof overhang cast shadow onto barn wall
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.33),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.49, 0.31),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.4),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.42),
      ],
      role: 'secondary',
      stroke: 'none',
      bwFill: 'white',
      shade: -0.22,
      opacity: 0.28,
    },
    // Crisp white X-braced barn door trim lines
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.08),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.28),
      ],
      role: 'trim',
      stroke: 'detail',
    },
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.08),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.28),
      ],
      role: 'trim',
      stroke: 'detail',
    },
    // Golden maple foliage mound beside barn
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.85, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.68, 0.28),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.24),
      ],
      role: 'foliage',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Warm hayloft lantern glow halo
    {
      kind: 'circle',
      cx: windowPt.x,
      cy: windowPt.y,
      r: 3.8,
      role: 'accent',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.34,
    },
    // Glowing golden hayloft window
    {
      kind: 'circle',
      cx: windowPt.x,
      cy: windowPt.y,
      r: 2.4,
      role: 'accent',
      stroke: 'major',
      bwFill: 'white',
    },
    // Farm windmill wheel near upper barn ridge
    {
      kind: 'circle',
      cx: windmillPt.x,
      cy: windmillPt.y,
      r: 3.2,
      role: 'accent',
      stroke: 'major',
      bwFill: 'white',
    },
    {
      kind: 'polyline',
      points: [
        pt(windmillPt.x - 2.8, windmillPt.y),
        pt(windmillPt.x + 2.8, windmillPt.y),
      ],
      role: 'trim',
      stroke: 'detail',
    },
    {
      kind: 'polyline',
      points: [
        pt(windmillPt.x, windmillPt.y - 2.8),
        pt(windmillPt.x, windmillPt.y + 2.8),
      ],
      role: 'trim',
      stroke: 'detail',
    },
  ];
}

export const AUTUMN_RECIPES: readonly CatalogRecipe[] = [
  // 1. Red Barn & Windmill (Starter Centerpiece V-Fold)
  {
    id: 'autumn-barn-vfold',
    world: 'autumn-meadow',
    name: { en: 'Red Barn & Windmill', de: 'Rote Scheune' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_BARN_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.06);
      const wingArt = buildBarnWingArt(wingLen, ridgeLen, beta);
      return {
        primitive: 'v-fold',
        preferredWingAngleDeg: beta,
        frontProfile: profile,
        backProfile: profile,
        artByPanel: {
          'v-front-wing': wingArt,
          'v-back-wing': wingArt,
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

  // 3. Golden Maple Grove (Starter Parallel-Stage Prop, hosts children)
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
      const riserArt: ArtPrimitive[] = [
        // Twin maple trunks
        {
          kind: 'rect',
          x: round2(W * 0.23),
          y: 0.6,
          w: round2(W * 0.13),
          h: round2(H * 0.36),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.64),
          y: 0.6,
          w: round2(W * 0.13),
          h: round2(H * 0.34),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Autumn meadow turf mound along base
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.08, W * 0.44, H * 0.09, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lower terracotta-coral & golden side canopies
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.28, H * 0.54, W * 0.24, H * 0.24, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.72, H * 0.52, W * 0.24, H * 0.23, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Canopy shade wash beneath central crown
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.48, W * 0.26, H * 0.12, 10),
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
          points: ovalPolygon(W * 0.5, H * 0.72, W * 0.29, H * 0.23, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit marigold highlight along crown top
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.48, H * 0.8, W * 0.18, H * 0.09, 10),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.4,
          smooth: true,
        },
        // Drifting crimson & golden maple leaf medallions
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.62),
          r: 2.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.66),
          cy: round2(H * 0.58),
          r: 2.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(W * 0.32),
          cy: round2(D * 0.5),
          r: round2(Math.min(3.8, D * 0.28)),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.68),
          cy: round2(D * 0.5),
          r: round2(Math.min(3.8, D * 0.28)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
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

  // 4. Pumpkin Patch Cart (Mid-stage / Foreground V-Fold)
  {
    id: 'autumn-pumpkin-cart',
    world: 'autumn-meadow',
    name: { en: 'Pumpkin Patch Cart', de: 'Kürbiswagen' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: AUTUMN_PUMPKIN_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const wheelPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.14);
      const pumpkinA = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.34);
      const pumpkinB = vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.3);
      const lanternPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.54);
      const wingArt: ArtPrimitive[] = [
        // Wooden harvest cart bed
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.1),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.68, 0.1),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.3),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Plump harvest pumpkins stacked in wagon
        {
          kind: 'circle',
          cx: pumpkinA.x,
          cy: pumpkinA.y,
          r: 3.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: pumpkinB.x,
          cy: pumpkinB.y,
          r: 2.9,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Trailing green pumpkin vine
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.38),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.24),
          ],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        // Spoked wooden wagon wheel
        {
          kind: 'circle',
          cx: wheelPt.x,
          cy: wheelPt.y,
          r: 3.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glow halo & brass cart lantern
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: 3.2,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: 2.0,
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

  // 5. Covered Wooden Bridge (Cross-Bridge, H=22mm for >=20mm hinge)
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
      const art: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, H - 6, 4, 'secondary'),
        // Central arched timber bridge portal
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
        // Roof overhang cast shadow
        {
          kind: 'rect',
          x: 2,
          y: round2(H - 6.0),
          w: round2(W - 4),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Golden shingle covered bridge roof eave
        {
          kind: 'rect',
          x: 2,
          y: round2(H - 4.4),
          w: round2(W - 4),
          h: 3.0,
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin warm carriage lanterns
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.52),
          r: 2.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.52),
          r: 2.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Autumn leaf wreath center medallion
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.68, 4.4, 2.0, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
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

  // 6. Autumn Leaves & Owl (Mounted Child Compact V-Fold Topper)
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
      const owlPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.24);
      const leafPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.52);
      const wingArt: ArtPrimitive[] = [
        // Cozy round perched barn owl
        {
          kind: 'circle',
          cx: owlPt.x,
          cy: owlPt.y,
          r: 3.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: owlPt.x,
          cy: round2(owlPt.y - 0.5),
          r: 1.7,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Warm harvest moon glow behind drifting autumn leaf
        {
          kind: 'circle',
          cx: leafPt.x,
          cy: leafPt.y,
          r: 3.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Crimson autumn maple leaf
        {
          kind: 'circle',
          cx: leafPt.x,
          cy: leafPt.y,
          r: 2.1,
          role: 'roof',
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
      const frontArt: ArtPrimitive[] = [
        // Cozy flannel shirt arms outstretched with straw cuffs
        {
          kind: 'rect',
          x: round2(cx - W * 0.4),
          y: round2(H * 0.44),
          w: round2(W * 0.8),
          h: round2(H * 0.12),
          rx: 1.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Straw tuft cuffs at sleeve ends
        {
          kind: 'circle',
          cx: round2(cx - W * 0.36),
          cy: round2(H * 0.5),
          r: 2.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.36),
          cy: round2(H * 0.5),
          r: 2.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Denim farm overalls body
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.1),
          w: round2(W * 0.56),
          h: round2(H * 0.48),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft stitched patch pocket on overalls
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.24),
          w: round2(W * 0.28),
          h: round2(H * 0.14),
          rx: 1.0,
          role: 'primary',
          stroke: 'detail',
          bwFill: 'white',
          shade: -0.14,
          opacity: 0.72,
        },
        // Friendly round burlap scarecrow head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.69),
          r: round2(W * 0.2),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rosy autumn cheeks
        {
          kind: 'circle',
          cx: round2(cx - 2.6),
          cy: round2(H * 0.66),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.44,
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.6),
          cy: round2(H * 0.66),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.44,
        },
        // Cheerful button eyes & stitched smile
        {
          kind: 'circle',
          cx: round2(cx - 1.9),
          cy: round2(H * 0.71),
          r: 0.85,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
        {
          kind: 'circle',
          cx: round2(cx + 1.9),
          cy: round2(H * 0.71),
          r: 0.85,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
        {
          kind: 'polyline',
          points: [pt(cx - 1.7, H * 0.65), pt(cx, H * 0.63), pt(cx + 1.7, H * 0.65)],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
        // Wide-brimmed woven straw sunhat & sunflower badge
        {
          kind: 'rect',
          x: round2(cx - W * 0.34),
          y: round2(H * 0.78),
          w: round2(W * 0.68),
          h: round2(H * 0.05),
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
          h: round2(H * 0.14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.84),
          r: 2.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: round2(cx - W * 0.38),
          y: round2(H * 0.44),
          w: round2(W * 0.76),
          h: round2(H * 0.12),
          rx: 1.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.1),
          w: round2(W * 0.54),
          h: round2(H * 0.48),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.2),
          role: 'secondary',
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
      const frontArt: ArtPrimitive[] = [
        // Cozy chestnut-taupe quill coat backdrop
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.48, W * 0.38, H * 0.34, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rosy orchard apples perched on hedgehog's back
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.78),
          r: 2.7,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.78),
          r: 2.7,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Golden autumn maple leaf tucked between apples
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.84),
          r: 2.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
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
          points: ovalPolygon(cx, H * 0.24, W * 0.2, H * 0.07, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.12,
          opacity: 0.28,
          smooth: true,
        },
        // Tiny hedgehog feet at base
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.14),
          r: 2.1,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.14),
          r: 2.1,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cute round hedgehog face & cream snout
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.56),
          r: round2(W * 0.22),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rosy cheeks
        {
          kind: 'circle',
          cx: round2(cx - 3.0),
          cy: round2(H * 0.53),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.45,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.0),
          cy: round2(H * 0.53),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.45,
        },
        // Bright friendly eyes & button nose
        {
          kind: 'circle',
          cx: round2(cx - 2.0),
          cy: round2(H * 0.58),
          r: 0.9,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.24,
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.0),
          cy: round2(H * 0.58),
          r: 0.9,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.24,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.53),
          r: 1.15,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.26,
        },
        {
          kind: 'polyline',
          points: [pt(cx - 1.5, H * 0.49), pt(cx, H * 0.47), pt(cx + 1.5, H * 0.49)],
          role: 'primary',
          stroke: 'detail',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.46, W * 0.36, H * 0.34, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.14),
          cy: round2(H * 0.66),
          r: 2.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.66),
          r: 2.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.78),
          r: 2.2,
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
];
