/**
 * Foldorio CC0-1.0 Catalog — World 9: Cherry Blossom Garden (Kirschblütengarten)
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

const SPRING_PAGODA_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d6e6f2',   // Soft morning garden sky
  secondary: '#e4c8a6', // Warm hinoki cedar timber
  roof: '#e49c8e',      // Soft vermilion pagoda eaves
  foliage: '#9ec8a4',   // Spring garden moss & willow
  accent: '#f4dc8c',    // Warm glowing paper lantern
  trim: '#faf4f5',      // Sakura petal cream
};

const SPRING_TEAHOUSE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#efe4d2',   // Sunlit plaster wall
  secondary: '#d8b892', // Hinoki cedar posts & beams
  roof: '#9ac4b0',      // Soft celadon tile roof
  foliage: '#efb8c6',   // Blooming sakura branch
  accent: '#f5de8e',    // Cozy shoji lantern glow
  trim: '#faf6ee',      // Crisp shoji screen paper
};

const SPRING_BLOSSOM_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f2c0cc',   // Pastel cherry blossom canopy
  secondary: '#cfa88c', // Warm cherry tree bark
  roof: '#e69cb0',      // Deeper rose blossom buds
  foliage: '#a2cc9c',   // Sunlit spring meadow moss
  accent: '#f4dc88',    // Golden blossom pollen dots
  trim: '#fbf5f6',      // Bright sakura petal highlights
};

const SPRING_GATE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d4e6ec',   // Soft morning garden mist
  secondary: '#e2c4a2', // Carved timber stone plinth
  roof: '#df9688',      // Vermilion arched garden gate
  foliage: '#9cc6a0',   // Trailing garden vine
  accent: '#f4da88',    // Hanging golden garden lantern
  trim: '#f8f2f3',      // Drifting cherry blossoms
};

const SPRING_BRIDGE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e49e8e',   // Warm arched vermilion footbridge
  secondary: '#dfb992', // Hinoki wood deck planks
  roof: '#f0bcc8',      // Sakura blossom rail accent
  foliage: '#9ac4a0',   // Floating pond lily pads
  accent: '#f4dc88',    // Golden bridge post finials
  trim: '#f7f5f0',      // Sunlit pond foam trim
};

const SPRING_LANTERN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8e8f0',   // Pastel spring sky mist
  secondary: '#f2c0ce', // Fluttering sakura butterfly wings
  roof: '#eb9e94',      // Warm glowing coral lantern
  foliage: '#a0c8a4',   // Tender spring leaf sprig
  accent: '#f6df8c',    // Golden butterfly & lantern light
  trim: '#fbf7f2',      // Soft cream paper sheen
};

const SPRING_KOI_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a8d4dc',   // Tranquil koi pond aqua
  secondary: '#cde8ee', // Gentle pond water ripples
  roof: '#eb9e84',      // Playful orange koi carp
  foliage: '#9ac49c',   // Floating green lily pads
  accent: '#e8dec8',    // Smooth garden stepping stones
  trim: '#f8f5f0',      // Sakura petals & lotus bloom
};

const SPRING_GARDENER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f0bac8',   // Pastel sakura silk kimono
  secondary: '#e4c8a8', // Woven bamboo flower basket
  roof: '#e69a94',      // Coral blossom hairpin & trim
  foliage: '#9cc4a8',   // Soft celadon obi sash
  accent: '#f2d688',    // Golden obi ribbon & watering can
  trim: '#f8ece2',      // Friendly warm porcelain face
};

const SPRING_SHIBA_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e6b888',   // Warm honey-apricot shiba coat
  secondary: '#d6a678', // Shaded fluffy ears & paws
  roof: '#ec9ea8',      // Sakura-pink garden bandana
  foliage: '#a0c89c',   // Spring meadow patch base
  accent: '#f4dc86',    // Shiny golden collar bell
  trim: '#faf4ea',      // Fluffy cream cheeks & belly
};

function buildPagodaWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  const lanternPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.22);
  const petalPtA = vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.72);
  const petalPtB = vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.64);
  return [
    // Upper pagoda spire roof tier near ridge
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.54),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.52),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.8),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.82),
      ],
      role: 'roof',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Sunlit upper pagoda roof rim highlight
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.07, 0.66),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.62),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.76),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.07, 0.78),
      ],
      role: 'trim',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.38,
      smooth: true,
    },
    // Warm hinoki timber pavilion terrace along lower wing
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.6, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.35),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.37),
      ],
      role: 'secondary',
      stroke: 'major',
      bwFill: 'white',
    },
    // Pagoda eave cast shadow onto timber pavilion wall
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.29),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.5, 0.27),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.35),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.37),
      ],
      role: 'secondary',
      stroke: 'none',
      bwFill: 'white',
      shade: -0.22,
      opacity: 0.28,
    },
    // Curved lower pagoda eave canopy
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.09, 0.35),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.33),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.46),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.09, 0.48),
      ],
      role: 'roof',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Blooming sakura bush & spring moss along outer garden wing
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.6, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.86, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.24),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.22),
      ],
      role: 'foliage',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Soft warm glow halo behind hanging pavilion lantern
    {
      kind: 'circle',
      cx: lanternPt.x,
      cy: lanternPt.y,
      r: 4.0,
      role: 'accent',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.34,
    },
    // Hanging golden pavilion paper lantern
    {
      kind: 'circle',
      cx: lanternPt.x,
      cy: lanternPt.y,
      r: 2.5,
      role: 'accent',
      stroke: 'major',
      bwFill: 'white',
    },
    // Drifting sakura blossoms near pagoda summit
    {
      kind: 'circle',
      cx: petalPtA.x,
      cy: petalPtA.y,
      r: 2.1,
      role: 'trim',
      stroke: 'detail',
      bwFill: 'white',
    },
    {
      kind: 'circle',
      cx: petalPtB.x,
      cy: petalPtB.y,
      r: 1.6,
      role: 'trim',
      stroke: 'detail',
      bwFill: 'white',
    },
  ];
}

export const SPRING_RECIPES: readonly CatalogRecipe[] = [
  // 1. Pagoda Pavilion (Starter Centerpiece V-Fold)
  {
    id: 'spring-pagoda-vfold',
    world: 'spring-garden',
    name: { en: 'Pagoda Pavilion', de: 'Gartenpagode' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_PAGODA_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.06);
      const wingArt = buildPagodaWingArt(wingLen, ridgeLen, beta);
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

  // 2. Garden Tea House (Starter Parallel-Stage Prop)
  {
    id: 'spring-teahouse-stage',
    world: 'spring-garden',
    name: { en: 'Garden Tea House', de: 'Teehaus' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_TEAHOUSE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Roof eave cast shadow onto tea house wall
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 6.8),
          w: round2(W - 3),
          h: 2.8,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Celadon curved roof eave trim
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 4.4),
          w: round2(W - 3),
          h: 3.2,
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Timber veranda step base
        {
          kind: 'rect',
          x: 2.0,
          y: 0.8,
          w: round2(W - 4),
          h: 3.2,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glowing halo behind sliding shoji doorway
        {
          kind: 'rect',
          x: round2(W * 0.14),
          y: 4.0,
          w: round2(W * 0.4),
          h: round2(H * 0.56),
          rx: 2.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Sliding shoji paper doorway screen
        {
          kind: 'rect',
          x: round2(W * 0.18),
          y: 4.2,
          w: round2(W * 0.32),
          h: round2(H * 0.52),
          rx: 0.8,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Shoji lattice grid lines
        {
          kind: 'polyline',
          points: [pt(W * 0.34, 4.2), pt(W * 0.34, 4.2 + H * 0.52)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.18, 4.2 + H * 0.26), pt(W * 0.5, 4.2 + H * 0.26)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Round storybook moon window on right wall
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.48),
          r: round2(Math.min(W, H) * 0.17),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Blossom sprig peeking over moon window
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.56),
          r: 2.2,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.67),
          cy: round2(H * 0.58),
          r: 1.7,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, Math.max(4, D - 4), 3, 'secondary'),
        // Tea tray with twin porcelain matcha cups
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.26, Math.max(2.6, D * 0.28), 12),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.44),
          cy: round2(D * 0.5),
          r: 1.6,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.56),
          cy: round2(D * 0.5),
          r: 1.6,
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

  // 3. Cherry Blossom Grove (Starter Parallel-Stage Prop, hosts children)
  {
    id: 'spring-blossom-grove',
    world: 'spring-garden',
    name: { en: 'Cherry Blossom Grove', de: 'Kirschblütenhain' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 42, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_BLOSSOM_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Twin cherry tree trunks rising from spring moss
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
        // Spring grass mound along base
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.08, W * 0.44, H * 0.09, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lower pastel sakura canopy cloud
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.28, H * 0.54, W * 0.24, H * 0.24, 12),
          role: 'primary',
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
          shade: -0.18,
          opacity: 0.26,
          smooth: true,
        },
        // Upper central sunlit cherry blossom crown
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.72, W * 0.29, H * 0.23, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit petal highlight puff on top crown
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.48, H * 0.8, W * 0.17, H * 0.09, 10),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.42,
          smooth: true,
        },
        // Cheerful cherry blossom flowers with golden centers
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.62),
          r: 2.3,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.62),
          r: 0.9,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.66),
          cy: round2(H * 0.58),
          r: 2.3,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.66),
          cy: round2(H * 0.58),
          r: 0.9,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(W * 0.3),
          cy: round2(D * 0.5),
          r: round2(Math.min(3.8, D * 0.28)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.54),
          cy: round2(D * 0.44),
          r: round2(Math.min(2.8, D * 0.22)),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(D * 0.56),
          r: round2(Math.min(3.6, D * 0.26)),
          role: 'trim',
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

  // 4. Arched Garden Gate (Mid-stage / Foreground V-Fold)
  {
    id: 'spring-garden-gate',
    world: 'spring-garden',
    name: { en: 'Arched Garden Gate', de: 'Gartentor' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_GATE_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const lanternPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.34);
      const blossomPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.46);
      const wingArt: ArtPrimitive[] = [
        // Vermilion gate pillar standing on stone plinth
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.44),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Upper curved garden gate crossbeam
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.44),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.4),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.56),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.58),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Spring vine & garden moss at gate base
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.82, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.26),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm glow halo behind hanging gate lantern
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: 3.4,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Hanging golden gate lantern
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: 2.1,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cherry blossom cluster draped on gate beam
        {
          kind: 'circle',
          cx: blossomPt.x,
          cy: blossomPt.y,
          r: 2.2,
          role: 'trim',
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

  // 5. Koi Pond Footbridge (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'spring-koi-bridge',
    world: 'spring-garden',
    name: { en: 'Koi Pond Footbridge', de: 'Koiteich-Brücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: SPRING_BRIDGE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, H - 6, 4, 'secondary'),
        // Arched koi pond opening beneath footbridge
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.38),
          h: round2(H * 0.52),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Top railing cast shadow
        {
          kind: 'rect',
          x: 2,
          y: round2(H - 6.0),
          w: round2(W - 4),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.26,
        },
        // Curved vermilion top handrail
        {
          kind: 'rect',
          x: 2,
          y: round2(H - 4.4),
          w: round2(W - 4),
          h: 3.0,
          rx: 1.1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin golden bridge post lanterns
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
        // Floating lily pad emblem on bridge arch
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.68, 4.4, 2.1, 10),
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

  // 6. Paper Lanterns & Butterflies (Mounted Child Compact V-Fold Topper)
  {
    id: 'spring-lantern-butterflies',
    world: 'spring-garden',
    name: { en: 'Lanterns & Butterflies', de: 'Laternen & Falter' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 30, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: SPRING_LANTERN_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const lanternPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.24);
      const bflyL = vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.54);
      const bflyR = vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.5);
      const wingArt: ArtPrimitive[] = [
        // Warm glow halo behind paper lantern
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: 3.8,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.32,
        },
        // Hanging round coral paper lantern
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: 2.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluttering sakura butterfly wings
        {
          kind: 'circle',
          cx: bflyL.x,
          cy: bflyL.y,
          r: 2.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: bflyR.x,
          cy: bflyR.y,
          r: 1.8,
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

  // 7. Koi Stepping-Stone Pond (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'spring-koi-decal',
    world: 'spring-garden',
    name: { en: 'Koi Stepping-Stone Pond', de: 'Koiteich & Trittsteine' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_KOI_PALETTE,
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
        // Wide tranquil koi garden pond oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.44, h * 0.42, 16),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Inner soft pond depth wash
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.3, h * 0.28, 14),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.14,
          opacity: 0.45,
          smooth: true,
        },
        // Graceful stepping stones winding across the pond
        {
          kind: 'poly',
          points: ovalPolygon(marginX + usableW * 0.15, yMin + h * 0.52, 6.2, 4.2, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - 14, yMin + h * 0.46, 5.8, 4.0, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + 14, yMin + h * 0.56, 5.8, 4.0, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(stageW - marginX - usableW * 0.15, yMin + h * 0.48, 6.2, 4.2, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Playful swimming orange koi fish left & right
        {
          kind: 'poly',
          points: ovalPolygon(cx - 28, yMin + h * 0.66, 6.0, 2.5, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + 28, yMin + h * 0.34, 6.0, 2.5, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Floating green lily pads with lotus blossom
        {
          kind: 'circle',
          cx: round2(marginX + usableW * 0.24),
          cy: round2(yMin + h * 0.26),
          r: 4.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(stageW - marginX - usableW * 0.24),
          cy: round2(yMin + h * 0.74),
          r: 4.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(stageW - marginX - usableW * 0.24),
          cy: round2(yMin + h * 0.74),
          r: 1.7,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Gentle water ripple wave
        {
          kind: 'polyline',
          points: [
            pt(cx - 10, yMin + h * 0.24),
            pt(cx, yMin + h * 0.2),
            pt(cx + 10, yMin + h * 0.24),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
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

  // 8. Kimono Gardener (Closed-Base A-Frame Standee)
  {
    id: 'spring-gardener-standee',
    world: 'spring-garden',
    name: { en: 'Kimono Gardener', de: 'Gärtnerin im Kimono' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_GARDENER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Flowing sakura silk kimono skirt
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.08),
          w: round2(W * 0.64),
          h: round2(H * 0.52),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft kimono fold shading
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.12),
          w: round2(W * 0.44),
          h: round2(H * 0.14),
          rx: 1.4,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.14,
          opacity: 0.28,
        },
        // Soft celadon obi sash & golden ribbon bow
        {
          kind: 'rect',
          x: round2(cx - W * 0.27),
          y: round2(H * 0.36),
          w: round2(W * 0.54),
          h: round2(H * 0.11),
          rx: 1.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.415),
          r: 1.7,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Woven bamboo blossom basket held at side
        {
          kind: 'circle',
          cx: round2(cx + W * 0.26),
          cy: round2(H * 0.32),
          r: 2.5,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly gardener face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.2),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rosy spring cheeks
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
        // Neat hair crown & coral cherry-blossom hair pin
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.77),
          w: round2(W * 0.42),
          h: round2(H * 0.15),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.87),
          r: 2.1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cheerful eyes & smile
        {
          kind: 'circle',
          cx: round2(cx - 1.9),
          cy: round2(H * 0.73),
          r: 0.85,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 1.9),
          cy: round2(H * 0.73),
          r: 0.85,
          role: 'secondary',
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
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.08),
          w: round2(W * 0.62),
          h: round2(H * 0.52),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Large back obi bow
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: round2(H * 0.35),
          w: round2(W * 0.56),
          h: round2(H * 0.14),
          rx: 1.8,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.74),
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

  // 9. Playful Shiba Pup (Closed-Base A-Frame Standee)
  {
    id: 'spring-shiba-standee',
    world: 'spring-garden',
    name: { en: 'Playful Shiba Pup', de: 'Shiba-Hündchen' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_SHIBA_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Seated honey-apricot shiba body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.32, H * 0.24, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fluffy cream shiba belly oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.31, W * 0.2, H * 0.16, 10),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Little seated paws at base
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.14),
          r: 2.4,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.14),
          r: 2.4,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sakura-pink garden bandana & golden collar bell
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.54),
            pt(cx + W * 0.24, H * 0.54),
            pt(cx, H * 0.42),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.49),
          r: 1.5,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Perky pointed shiba ears
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.78),
            pt(cx - W * 0.16, H * 0.94),
            pt(cx - W * 0.05, H * 0.82),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.24, H * 0.78),
            pt(cx + W * 0.16, H * 0.94),
            pt(cx + W * 0.05, H * 0.82),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Plump shiba head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(W * 0.23),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy cream shiba cheek mask
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.66, W * 0.18, H * 0.09, 10),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          smooth: true,
        },
        // Soft rosy pup cheeks
        {
          kind: 'circle',
          cx: round2(cx - 3.3),
          cy: round2(H * 0.67),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.45,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.3),
          cy: round2(H * 0.67),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.45,
        },
        // Bright playful eyes & little nose
        {
          kind: 'circle',
          cx: round2(cx - 2.1),
          cy: round2(H * 0.73),
          r: 0.9,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.1),
          cy: round2(H * 0.73),
          r: 0.9,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.22,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.68),
          r: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        {
          kind: 'polyline',
          points: [pt(cx - 1.6, H * 0.64), pt(cx, H * 0.62), pt(cx + 1.6, H * 0.64)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.31, H * 0.24, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Curly fluffy shiba tail on back
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.36),
          r: round2(W * 0.14),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(W * 0.22),
          role: 'primary',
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
