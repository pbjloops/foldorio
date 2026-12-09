/**
 * Foldorio CC0-1.0 Catalog — World 3: Ocean Island (Schatzinsel)
 * 9 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  domeCrest,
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

const OCEAN_COVE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e6cfa8',   // Warm sandstone cliff
  secondary: '#d6ba8e', // Layered cove ledge
  roof: '#de9a7c',      // Sunlit coral rock
  foliage: '#91bd96',   // Broad palm fronds
  accent: '#98c7d4',    // Lagoon splash
  trim: '#f7f3ea',      // Shell cream
};

const OCEAN_LIGHTHOUSE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f6f2ea',   // Whitewashed tower
  secondary: '#e29482', // Classic coral stripes
  roof: '#e29482',      // Lantern dome coral
  foliage: '#94bd97',   // Cliff grass tuft
  accent: '#f2d67c',    // Beacon glow gold
  trim: '#f8f5ee',      // Cream trim
};

const OCEAN_WAVE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#93c3d4',   // Seafoam wave teal
  secondary: '#b8dce6', // Rolling surf crest
  roof: '#e6a08c',      // Coral reef tuft
  foliage: '#96c2a8',   // Kelp ribbon
  accent: '#f0d68a',    // Starfish gold
  trim: '#f8f6f0',      // Seafoam white
};

const OCEAN_PALM_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dbb98c',   // Warm palm trunk
  secondary: '#c8a374', // Trunk rings
  roof: '#e6a67c',      // Coconut cluster
  foliage: '#93be95',   // Ribbed palm fronds
  accent: '#f0d27a',    // Sun highlight
  trim: '#f7f3ea',      // Sand cream
};

const OCEAN_DOCK_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8be98',   // Weathered driftwood
  secondary: '#c4a882', // Plank shadow
  roof: '#de967e',      // Harbor buoy coral
  foliage: '#94bd9a',   // Seaweed wrap
  accent: '#ebd082',    // Coiled rope gold
  trim: '#f6f1e6',      // Salt spray cream
};

const OCEAN_SUN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c2dce8',   // Bright coastal sky
  secondary: '#e2eff5', // Soft horizon mist
  roof: '#f0c678',      // Sunbeam apricot
  foliage: '#95bd96',   // Island accent
  accent: '#f5dc82',    // Warm sun disk
  trim: '#f9f7f1',      // Seagull & cloud cream
};

const OCEAN_LAGOON_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#97c8d8',   // Turquoise lagoon
  secondary: '#edd9b2', // Warm sandy cove beach
  roof: '#e0927c',      // Dotted treasure X mark
  foliage: '#9ac29a',   // Island shrubs
  accent: '#c4e2ec',    // Lagoon ripple highlight
  trim: '#f8f4ea',      // Foam edge
};

const OCEAN_CAPTAIN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#96b4cf',   // Captain coat slate-blue
  secondary: '#d4b892', // Tricorn hat & boots tan
  roof: '#e29680',      // Neckerchief coral
  foliage: '#94bd98',   // Island base
  accent: '#f0d27a',    // Gold compass & buttons
  trim: '#f8f4ec',      // Paper cream
};

const OCEAN_CHEST_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dbb282',   // Oak treasure chest
  secondary: '#e89b84', // Smiling red-coral crab
  roof: '#c89c6c',      // Chest bands
  foliage: '#9ac29a',   // Seaweed tuft
  accent: '#f2d67c',    // Sparkling gold coins
  trim: '#f8f4ec',      // Pearl cream
};

function buildCoveWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  return [
    // Warm coastal sunlight highlight on upper cliff
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.38),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.34),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.6),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.6),
      ],
      role: 'primary',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.2,
      opacity: 0.34,
      smooth: true,
    },
    // Layered sandstone cliff strata
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.22),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.66, 0.16),
      ],
      role: 'secondary',
      stroke: 'detail',
      smooth: true,
    },
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.42),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.48, 0.34),
      ],
      role: 'secondary',
      stroke: 'detail',
      smooth: true,
    },
    // Soft palm canopy overhang shadow
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.54),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.3, 0.5),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.58),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.62),
      ],
      role: 'primary',
      stroke: 'none',
      bwFill: 'white',
      shade: -0.22,
      opacity: 0.26,
      smooth: true,
    },
    // Broad ribbed palm canopy perched on cliff crown
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.62),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.56),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.74),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.84),
      ],
      role: 'foliage',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Turquoise cove water splash at base
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.04),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.74, 0.04),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.14),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.14),
      ],
      role: 'accent',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
  ];
}

export const OCEAN_RECIPES: readonly CatalogRecipe[] = [
  // 1. Palm Cliff Cove (Starter Centerpiece V-Fold)
  {
    id: 'ocean-cove-vfold',
    world: 'ocean-island',
    name: { en: 'Palm Cliff Cove', de: 'Palmenfelsen' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_COVE_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.07);
      const wingArt = buildCoveWingArt(wingLen, ridgeLen, beta);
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

  // 2. Striped Lighthouse (Starter Parallel-Stage Prop)
  {
    id: 'ocean-lighthouse-stage',
    world: 'ocean-island',
    name: { en: 'Striped Lighthouse', de: 'Leuchtturm' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 34, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_LIGHTHOUSE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      // R3: lantern dome crest <= 9 mm, leaving >= 5 mm solid deck neck on D=14 mm
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Classic alternating coral stripes
        {
          kind: 'rect',
          x: 2,
          y: round2(H * 0.2),
          w: round2(W - 4),
          h: round2(H * 0.18),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: 2,
          y: round2(H * 0.54),
          w: round2(W - 4),
          h: round2(H * 0.18),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm beacon glow halo radiating around lantern room
        {
          kind: 'rect',
          x: round2(W * 0.12),
          y: round2(H * 0.72),
          w: round2(W * 0.76),
          h: round2(H * 0.26),
          rx: 3.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Glowing lantern room window at top of riser
        {
          kind: 'rect',
          x: round2(W * 0.24),
          y: round2(H * 0.76),
          w: round2(W * 0.52),
          h: round2(H * 0.2),
          rx: 1.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Subtle cylindrical tower side shade
        {
          kind: 'rect',
          x: round2(W - 6.5),
          y: 1.5,
          w: 4.5,
          h: round2(H * 0.72),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.24,
        },
        // Cozy arched lighthouse doorway
        {
          kind: 'arch',
          cx: round2(W / 2),
          y: 0.5,
          w: round2(W * 0.32),
          h: round2(H * 0.26),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(W / 2),
          cy: round2(D / 2),
          r: round2(Math.min(5.0, D * 0.36)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: domeCrest(W, H, crestH, 0.7, 6),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 3. Rolling Wave Crest (Starter Parallel-Stage Prop)
  {
    id: 'ocean-wave-reef',
    world: 'ocean-island',
    name: { en: 'Rolling Wave Crest', de: 'Meereswelle' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 46, heightMm: 28, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_WAVE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Sunlit aqua wave swell wash
        {
          kind: 'poly',
          points: [
            pt(3, H * 0.62),
            pt(W * 0.26, H * 0.84),
            pt(W * 0.5, H * 0.64),
            pt(W * 0.76, H * 0.84),
            pt(W - 3, H * 0.62),
            pt(W - 3, H * 0.44),
            pt(3, H * 0.44),
          ],
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.45,
          smooth: true,
        },
        // Layered woodblock wave swell arcs
        {
          kind: 'polyline',
          points: [
            pt(3, H * 0.62),
            pt(W * 0.24, H * 0.8),
            pt(W * 0.48, H * 0.6),
            pt(W * 0.74, H * 0.82),
            pt(W - 3, H * 0.64),
          ],
          role: 'trim',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(4, H * 0.36),
            pt(W * 0.3, H * 0.5),
            pt(W * 0.62, H * 0.34),
            pt(W - 4, H * 0.48),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Friendly coral tufts along sea floor
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.24, H * 0.16, 6.2, 3.6, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.76, H * 0.16, 5.5, 3.2, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'polyline',
          points: [pt(4, D * 0.5), pt(W * 0.5, D * 0.7), pt(W - 4, D * 0.5)],
          role: 'trim',
          stroke: 'detail',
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

  // 4. Leaning Palm Pair (Mid-stage / Foreground V-Fold)
  {
    id: 'ocean-palm-vfold',
    world: 'ocean-island',
    name: { en: 'Leaning Palm Pair', de: 'Palmenpaar' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 38, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_PALM_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const cocoPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.52);
      const wingArt: ArtPrimitive[] = [
        // Curved trunk band
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.3, 0.52),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.52),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lush palm crown
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.58),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.5),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.72),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.84),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Coconut cluster
        {
          kind: 'circle',
          cx: cocoPt.x,
          cy: cocoPt.y,
          r: 2.3,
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

  // 5. Harbor Plank Pier (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'ocean-dock-bridge',
    world: 'ocean-island',
    name: { en: 'Harbor Plank Pier', de: 'Hafensteg' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: OCEAN_DOCK_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, H - 5, 4, 'secondary'),
        // Left & right dock pilings
        {
          kind: 'rect',
          x: 4.5,
          y: 1.5,
          w: 4.2,
          h: round2(H - 3),
          rx: 1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W - 8.7),
          y: 1.5,
          w: 4.2,
          h: round2(H - 3),
          rx: 1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Coiled harbor rope ring in center
        {
          kind: 'circle',
          cx: round2(W / 2),
          cy: round2(H * 0.5),
          r: 4.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W / 2),
          cy: round2(H * 0.5),
          r: 2.0,
          role: 'trim',
          stroke: 'detail',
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

  // 6. Sun & Seagulls (Mounted Child Compact V-Fold Topper)
  {
    id: 'ocean-sun-gulls',
    world: 'ocean-island',
    name: { en: 'Sun & Seagulls', de: 'Sonne & Möwen' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 30, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: OCEAN_SUN_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const sunPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.44);
      const gullPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.2);
      const wingArt: ArtPrimitive[] = [
        // Bright smiling sun disk
        {
          kind: 'circle',
          cx: sunPt.x,
          cy: sunPt.y,
          r: 3.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Simple soaring seagull V-stroke (printed, zero fragile wire cuts)
        {
          kind: 'polyline',
          points: [
            pt(gullPt.x - 3.2, gullPt.y + 1.4),
            pt(gullPt.x, gullPt.y),
            pt(gullPt.x + 3.2, gullPt.y + 1.4),
          ],
          role: 'trim',
          stroke: 'major',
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

  // 7. Sandy Cove & Lagoon (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'ocean-lagoon-decal',
    world: 'ocean-island',
    name: { en: 'Sandy Cove & Lagoon', de: 'Sandbucht & Lagune' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_LAGOON_PALETTE,
    buildProfile: (_sizeMm, _palette, stageContext) => {
      const stageW = stageContext?.stageWidthMm ?? 180;
      const halfD = stageContext?.stageHalfDepthMm ?? 63;
      const marginX = 10;
      const usableW = Math.max(80, stageW - marginX * 2);
      const yMin = 3;
      const yMax = Math.max(24, halfD - 20);
      const h = yMax - yMin;
      const cx = stageW / 2;
      const xMarkX = round2(cx + usableW * 0.24);
      const xMarkY = round2(yMin + h * 0.34);

      const art: ArtPrimitive[] = [
        // Turquoise lagoon water along front half
        {
          kind: 'rect',
          x: marginX,
          y: round2(yMin + h * 0.48),
          w: round2(usableW),
          h: round2(h * 0.5),
          rx: 5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm curved sandy island beach
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.34, usableW * 0.42, h * 0.32, 16),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Dotted treasure map trail leading to X marks the spot
        {
          kind: 'polyline',
          points: [
            pt(cx - usableW * 0.16, yMin + h * 0.42),
            pt(cx, yMin + h * 0.26),
            pt(xMarkX - 5, xMarkY),
          ],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
        // Bold Treasure X mark
        {
          kind: 'polyline',
          points: [pt(xMarkX - 3.5, xMarkY - 3.5), pt(xMarkX + 3.5, xMarkY + 3.5)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(xMarkX - 3.5, xMarkY + 3.5), pt(xMarkX + 3.5, xMarkY - 3.5)],
          role: 'roof',
          stroke: 'major',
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

  // 8. Captain Compass (Closed-Base A-Frame Standee)
  {
    id: 'ocean-captain-standee',
    world: 'ocean-island',
    name: { en: 'Captain Compass', de: 'Kapitän Kompass' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_CAPTAIN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Explorer coat with gold buttons
        {
          kind: 'rect',
          x: round2(cx - W * 0.3),
          y: 2.5,
          w: round2(W * 0.6),
          h: round2(H * 0.44),
          rx: 2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - 2.2),
          cy: round2(H * 0.34),
          r: 1.2,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.2),
          cy: round2(H * 0.34),
          r: 1.2,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Gold compass held in front
        {
          kind: 'circle',
          cx: round2(cx + W * 0.2),
          cy: round2(H * 0.24),
          r: 2.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly captain head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.66),
          r: round2(W * 0.2),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm rosy cheeks & cheerful captain eyes
        {
          kind: 'circle',
          cx: round2(cx - 2.6),
          cy: round2(H * 0.63),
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
          cy: round2(H * 0.63),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.44,
        },
        {
          kind: 'circle',
          cx: round2(cx - 1.8),
          cy: round2(H * 0.68),
          r: 0.8,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        {
          kind: 'circle',
          cx: round2(cx + 1.8),
          cy: round2(H * 0.68),
          r: 0.8,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        // Classic tricorn captain hat
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.36, H * 0.78),
            pt(cx + W * 0.36, H * 0.78),
            pt(cx + W * 0.22, H * 0.94),
            pt(cx - W * 0.22, H * 0.94),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: round2(cx - W * 0.3),
          y: 3,
          w: round2(W * 0.6),
          h: round2(H * 0.46),
          rx: 2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.32, H * 0.78),
            pt(cx + W * 0.32, H * 0.78),
            pt(cx + W * 0.2, H * 0.92),
            pt(cx - W * 0.2, H * 0.92),
          ],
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

  // 9. Treasure Chest & Crab (Closed-Base A-Frame Standee)
  {
    id: 'ocean-chest-standee',
    world: 'ocean-island',
    name: { en: 'Treasure Chest & Crab', de: 'Schatztruhe & Krabbe' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_CHEST_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Banded oak treasure chest
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: 2.5,
          w: round2(W * 0.72),
          h: round2(H * 0.38),
          rx: 1.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Chest lid & gold lock clasp
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: round2(H * 0.38),
          w: round2(W * 0.72),
          h: round2(H * 0.14),
          rx: 1.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Golden treasure gleam behind lock
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.42),
          r: round2(W * 0.2),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.3,
        },
        {
          kind: 'rect',
          x: round2(cx - 2.6),
          y: round2(H * 0.32),
          w: 5.2,
          h: 5.2,
          rx: 1,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Smiling coral crab perched playfully on top of the chest
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.68, W * 0.25, H * 0.14, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rosy crab shell highlight & bright eyes
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.73, W * 0.15, H * 0.06, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.42,
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - 2.0),
          cy: round2(H * 0.71),
          r: 0.9,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.0),
          cy: round2(H * 0.71),
          r: 0.9,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cute raised crab claws
        {
          kind: 'circle',
          cx: round2(cx - W * 0.28),
          cy: round2(H * 0.8),
          r: 2.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.28),
          cy: round2(H * 0.8),
          r: 2.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: 2.5,
          w: round2(W * 0.72),
          h: round2(H * 0.48),
          rx: 2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...timberPlanks(cx - W * 0.34, 4, W * 0.68, H * 0.42, 3, 'roof'),
      ];
      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.9, 0.92),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },
];
