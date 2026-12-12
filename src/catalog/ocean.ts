/**
 * Foldorio CC0-1.0 Catalog — World 3: Ocean Island (Schatzinsel)
 * 13 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  brickCourses,
  bridgeRailingCrest,
  characterFacePrimitives,
  fishPrimitives,
  layeredCloudPrimitives,
  ovalPolygon,
  pt,
  round2,
  safeRidgeWidth,
  SKIN_CARAMEL,
  SKIN_CHESTNUT,
  standeeStickerBacking,
  starPolygon,
  taperedShoulderProfile,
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
  primary: '#c4e0ec',   // Bright sunlit coastal island sky
  secondary: '#d8b484', // Curved segmented coconut palm trunk
  roof: '#d89b74',      // Warm coconut cluster
  foliage: '#8ec092',   // Arched radial feathery palm fronds
  accent: '#f2d67c',    // Warm sand dune gold
  trim: '#f8f4ea',      // Shoreline seafoam cream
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

const OCEAN_HARBOR_BEACON_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f5f0e6',   // Whitewashed keeper cottage & lighthouse plaster
  secondary: '#d6c6ae', // Weathered harbor sandstone seawall
  roof: '#e29480',      // Classic coral lighthouse stripes & cottage roof
  foliage: '#94bd97',   // Coastal headland grass tuft
  accent: '#f4d87c',    // Sweeping golden beacon light beams
  trim: '#faf7f0',      // Crisp seafoam & lantern cream
};

const OCEAN_PARROT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#ec9c8a',   // Cheerful scarlet-coral pirate parrot
  secondary: '#96c4de', // Coastal sky-blue layered wing & tricorn hat
  roof: '#d4b48a',      // Weathered timber perch & hatband
  foliage: '#94c49a',   // Emerald wing & tail plumes
  accent: '#f4d87c',    // Curved golden parrot beak & hat star
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const OCEAN_SAILOR_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#94b8d8',   // Nautical sailor blue stripes & uniform
  secondary: '#f4d6b8', // Warm sunlit skin peach
  roof: '#e89e8c',      // Tied coral sailor neckerchief
  foliage: '#c8a682',   // Warm chestnut hair & boots
  accent: '#f2d67c',    // Brass spyglass & anchor badge
  trim: '#faf7f0',      // Warm cream sticker halo, white shirt & cap
};

const OCEAN_DOLPHIN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#96c2dc',   // Friendly leaping dolphin sky-blue
  secondary: '#c8e4f0', // Pale dolphin belly & surf highlight
  roof: '#ecaa96',      // Rosy dolphin cheek & coral accent
  foliage: '#94c6c2',   // Curling lagoon wave splash teal
  accent: '#f4dc86',    // Sparkling sunlit spray droplets
  trim: '#faf7f0',      // Warm cream protective sticker halo & seafoam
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

  // 2. Striped Lighthouse (2-Story Tiered-Stage: Striped Tower Shaft + Sky-Blended Lantern & Cupola)
  {
    id: 'ocean-lighthouse-stage',
    world: 'ocean-island',
    name: { en: 'Striped Lighthouse', de: 'Leuchtturm' },
    primitive: 'tiered-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 32, heightMm: 39, depthMm: 19.5 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_LIGHTHOUSE_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 24 / 39;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 32;
      const w2 = round2(Math.min(w1, Math.max(20.0, 20.0 * sx)));
      const d2 = 6.5;
      const cx1 = w1 * 0.5;
      const cx2 = w2 * 0.5;
      const cupolaProfile = taperedShoulderProfile(w2, h2, 0.72, 0.36);
      const cupolaInset = Math.max(0, (w2 - cupolaProfile.ridgeWidthMm) * 0.5);
      const cupolaShoulderY = cupolaProfile.riserLeftProfile?.[0]?.y ?? 0;
      const cupolaLeftBound = (y: number): number => {
        if (y <= cupolaShoulderY) return 0;
        const t = Math.min(1, Math.max(0, (y - cupolaShoulderY) / Math.max(1, h2 - cupolaShoulderY)));
        return cupolaInset * t;
      };
      const beamXAt = (y: number): number => round2(cupolaLeftBound(y) + 0.9);
      const shaftT = (y: number): number =>
        Math.min(1, Math.max(0, (y - h1 * 0.06) / Math.max(1, h1 * 0.82)));
      const shaftL = (y: number): number => w1 * (0.14 + 0.1 * shaftT(y));
      const shaftR = (y: number): number => w1 * (0.86 - 0.1 * shaftT(y));

      const lowerRiserArt: ArtPrimitive[] = [
        // Coastal headland rock & cliff grass mound
        {
          kind: 'poly',
          points: ovalPolygon(cx1, h1 * 0.08, w1 * 0.44, h1 * 0.075, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Tapered whitewashed lighthouse body rising flush to gallery deck
        {
          kind: 'poly',
          points: [
            pt(w1 * 0.14, h1 * 0.06),
            pt(w1 * 0.86, h1 * 0.06),
            pt(w1 * 0.76, h1 * 0.88),
            pt(w1 * 0.24, h1 * 0.88),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lower coral horizontal stripe matched to tower taper
        {
          kind: 'poly',
          points: [
            pt(shaftL(h1 * 0.26), h1 * 0.26),
            pt(shaftR(h1 * 0.26), h1 * 0.26),
            pt(shaftR(h1 * 0.44), h1 * 0.44),
            pt(shaftL(h1 * 0.44), h1 * 0.44),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Upper coral horizontal stripe matched to tower taper
        {
          kind: 'poly',
          points: [
            pt(shaftL(h1 * 0.6), h1 * 0.6),
            pt(shaftR(h1 * 0.6), h1 * 0.6),
            pt(shaftR(h1 * 0.78), h1 * 0.78),
            pt(shaftL(h1 * 0.78), h1 * 0.78),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Subtle cylindrical tower right-side shade
        {
          kind: 'poly',
          points: [
            pt(w1 * 0.64, h1 * 0.07),
            pt(w1 * 0.84, h1 * 0.07),
            pt(w1 * 0.75, h1 * 0.87),
            pt(w1 * 0.6, h1 * 0.87),
          ],
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.24,
        },
        // Cozy arched lighthouse doorway at base
        {
          kind: 'arch',
          cx: round2(cx1),
          y: round2(h1 * 0.06),
          w: round2(w1 * 0.28),
          h: round2(h1 * 0.21),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mid-tower circular porthole window
        {
          kind: 'circle',
          cx: round2(cx1),
          cy: round2(h1 * 0.52),
          r: round2(Math.min(2.1, w1 * 0.07, h1 * 0.075)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gallery deck & ironwork railing along upper rim
        {
          kind: 'rect',
          x: round2(w1 * 0.15),
          y: round2(h1 * 0.84),
          w: round2(w1 * 0.7),
          h: round2(h1 * 0.12),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.34, h1 * 0.84), pt(w1 * 0.34, h1 * 0.96)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.5, h1 * 0.84), pt(w1 * 0.5, h1 * 0.96)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.66, h1 * 0.84), pt(w1 * 0.66, h1 * 0.96)],
          role: 'trim',
          stroke: 'detail',
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 2.2,
          y: 2.0,
          w: round2(w1 - 4.4),
          h: round2(Math.max(4.0, d1 - 4.0)),
          rx: 1.0,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const upperRiserArt: ArtPrimitive[] = [
        // Glowing golden light beams fanning left & right (bounded strictly inside tapered upper tier)
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.24, h2 * 0.35),
            pt(beamXAt(h2 * 0.52), h2 * 0.52),
            pt(beamXAt(h2 * 0.2), h2 * 0.2),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.28,
        },
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.76, h2 * 0.35),
            pt(w2 - beamXAt(h2 * 0.52), h2 * 0.52),
            pt(w2 - beamXAt(h2 * 0.2), h2 * 0.2),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.28,
        },
        // Warm beacon glow halo radiating around glass lantern chamber
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.36),
          r: round2(Math.min(4.8, w2 * 0.26, h2 * 0.32)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Lantern room base plinth
        {
          kind: 'rect',
          x: round2(w2 * 0.18),
          y: 0.4,
          w: round2(w2 * 0.64),
          h: round2(h2 * 0.14),
          rx: 0.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Glowing glass lantern chamber
        {
          kind: 'rect',
          x: round2(w2 * 0.24),
          y: round2(h2 * 0.14),
          w: round2(w2 * 0.52),
          h: round2(h2 * 0.42),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Vertical lantern glazing mullions
        {
          kind: 'polyline',
          points: [pt(w2 * 0.38, h2 * 0.14), pt(w2 * 0.38, h2 * 0.56)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx2, h2 * 0.14), pt(cx2, h2 * 0.56)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w2 * 0.62, h2 * 0.14), pt(w2 * 0.62, h2 * 0.56)],
          role: 'secondary',
          stroke: 'detail',
        },
        // True pointed domed coral cupola cap rising to crisp finial apex
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.14, h2 * 0.54),
            pt(w2 * 0.86, h2 * 0.54),
            pt(w2 * 0.76, h2 * 0.72),
            pt(w2 * 0.62, h2 * 0.86),
            pt(cx2, h2 - 0.5),
            pt(w2 * 0.38, h2 * 0.86),
            pt(w2 * 0.24, h2 * 0.72),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit highlight strictly inside left cupola dome flank
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.24, h2 * 0.57),
            pt(w2 * 0.42, h2 * 0.57),
            pt(w2 * 0.46, h2 * 0.86),
            pt(w2 * 0.34, h2 * 0.73),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [];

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
          ...cupolaProfile,
          blendBackgroundWithStage: true,
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 3. Rolling Wave Crest (Starter Parallel-Stage Prop — Tier A Redraw)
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
      const riserArt: ArtPrimitive[] = [
        // Sunlit coastal wave highlight wash (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: [
            pt(2.0, H * 0.56),
            pt(W * 0.28, H * 0.88),
            pt(W * 0.56, H * 0.68),
            pt(W * 0.82, H * 0.9),
            pt(W - 2.0, H * 0.66),
            pt(W - 2.0, H * 0.42),
            pt(2.0, H * 0.42),
          ],
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.42,
          smooth: true,
        },
        // Rear rolling storybook ocean swell with curled seafoam crest
        {
          kind: 'poly',
          points: [
            pt(2.0, H * 0.36),
            pt(W * 0.16, H * 0.72),
            pt(W * 0.32, H * 0.86),
            pt(W * 0.44, H * 0.76),
            pt(W * 0.38, H * 0.64),
            pt(W * 0.54, H * 0.58),
            pt(W * 0.72, H * 0.84),
            pt(W * 0.88, H * 0.82),
            pt(W - 2.0, H * 0.58),
            pt(W - 2.0, H * 0.28),
            pt(2.0, H * 0.28),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Frothy white seafoam curl caps along upper crests
        {
          kind: 'poly',
          points: [
            pt(W * 0.18, H * 0.76),
            pt(W * 0.3, H * 0.9),
            pt(W * 0.42, H * 0.84),
            pt(W * 0.45, H * 0.72),
            pt(W * 0.36, H * 0.72),
            pt(W * 0.32, H * 0.8),
            pt(W * 0.24, H * 0.72),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.68, H * 0.78),
            pt(W * 0.78, H * 0.9),
            pt(W * 0.9, H * 0.86),
            pt(W * 0.93, H * 0.74),
            pt(W * 0.84, H * 0.74),
            pt(W * 0.78, H * 0.8),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Spray droplets tossed from wave curls
        {
          kind: 'circle',
          cx: round2(W * 0.49),
          cy: round2(H * 0.83),
          r: round2(Math.min(1.3, W * 0.028)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.6),
          cy: round2(H * 0.87),
          r: round2(Math.min(1.05, W * 0.023)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Peeking tropical reef fish gliding through sunlit wave trough
        ...fishPrimitives(W * 0.54, H * 0.48, W * 0.27, H * 0.26, {
          facing: 'right',
          bodyRole: 'roof',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'primary',
          cheekRole: 'roof',
          stripes: 2,
          tailStyle: 'forked',
          showSmile: true,
        }),
        // Foreground curling wave ribbon lines
        {
          kind: 'polyline',
          points: [
            pt(3.0, H * 0.38),
            pt(W * 0.24, H * 0.5),
            pt(W * 0.44, H * 0.34),
            pt(W * 0.7, H * 0.48),
            pt(W - 3.0, H * 0.36),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Tidepool coral tuft & kelp blades anchored along bottom
        {
          kind: 'poly',
          points: [
            pt(W * 0.08, 1.0),
            pt(W * 0.3, 1.0),
            pt(W * 0.32, H * 0.24),
            pt(W * 0.24, H * 0.34),
            pt(W * 0.19, H * 0.24),
            pt(W * 0.13, H * 0.32),
            pt(W * 0.07, H * 0.22),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.32, 1.0),
            pt(W * 0.41, 1.0),
            pt(W * 0.39, H * 0.28),
            pt(W * 0.33, H * 0.34),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Tidepool golden starfish & ribbed scallop shell on right
        {
          kind: 'poly',
          points: starPolygon(W * 0.65, H * 0.17, Math.min(3.5, W * 0.076), Math.min(1.6, W * 0.035)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.77, H * 0.07),
            pt(W * 0.9, H * 0.07),
            pt(W * 0.92, H * 0.2),
            pt(W * 0.835, H * 0.26),
            pt(W * 0.75, H * 0.2),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.835, H * 0.08), pt(W * 0.835, H * 0.24)],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.835, H * 0.08), pt(W * 0.78, H * 0.2)],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.835, H * 0.08), pt(W * 0.89, H * 0.2)],
          role: 'roof',
          stroke: 'detail',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'polyline',
          points: [pt(4, D * 0.42), pt(W * 0.34, D * 0.64), pt(W * 0.66, D * 0.38), pt(W - 4, D * 0.58)],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 4. Leaning Palm Pair (Mid-stage / Foreground V-Fold — Tier A Redraw)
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
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.08);
      const coco1 = vFoldWingPt(wingLen, ridgeLen, beta, 0.21, 0.55);
      const coco2 = vFoldWingPt(wingLen, ridgeLen, beta, 0.29, 0.51);
      const coco3 = vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.46);
      const cocoR = round2(Math.min(2.0, wingLen * 0.085));
      const wingArt: ArtPrimitive[] = [
        // Warm tropical sunlight wash behind palm crown (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.34),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.72),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.74),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.24,
          smooth: true,
        },
        // Warm golden sand dune mound anchoring palm trunk
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.14),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.3, 0.18),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.14),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Gentle foamy shoreline waves lapping the sandy cove
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.86, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.76, 0.12),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.1),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.07),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.7, 0.09),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.8, 0.06),
          ],
          role: 'primary',
          stroke: 'detail',
          smooth: true,
        },
        // Gracefully curved coconut palm trunk tapering upward
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.09),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.39, 0.09),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.24),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.33, 0.4),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.27, 0.56),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.56),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.4),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.27, 0.24),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Crisp horizontal palm trunk bark ring segments
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.27, 0.18),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.37, 0.16),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.35, 0.26),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.38),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.36),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.21, 0.47),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.46),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        // 5 Arched radial feathery palm fronds fanning from crown
        // Upper-left arching frond
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.58),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.72),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.84),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.15, 0.76),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.64),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Top-center cresting frond
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.21, 0.6),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.21, 0.75),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.15, 0.82),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.27, 0.7),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.58),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Upper-right sweeping frond
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.25, 0.58),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.56),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.44),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.48),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.25, 0.54),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Mid-right drooping frond
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.25, 0.54),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.44),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.5),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lower-left arching frond
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.21, 0.56),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.6),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.48),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.52),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.53),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Crisp palm frond central ribs
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.6),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.8),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.56),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.46),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.25, 0.53),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.5, 0.31),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        // Cluster of 3 coconuts nestled under the crown
        {
          kind: 'circle',
          cx: coco1.x,
          cy: coco1.y,
          r: cocoR,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: coco2.x,
          cy: coco2.y,
          r: cocoR,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: coco3.x,
          cy: coco3.y,
          r: round2(cocoR * 0.92),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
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

  // 5. Harbor Plank Pier (Cross-Bridge, H=22mm — Tier C Polish)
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
      const crestH = round2(Math.min(4.4, H * 0.19));
      const buoyR = round2(Math.min(4.0, H * 0.18));
      const art: ArtPrimitive[] = [
        // Weathered pier deck planks
        ...timberPlanks(1.6, 1.6, W - 3.2, H - 5.0, 4, 'secondary'),
        // Draped coastal seaweed along lower piling waterline
        {
          kind: 'poly',
          points: [
            pt(W * 0.08, 1.2),
            pt(W * 0.25, 1.2),
            pt(W * 0.22, H * 0.24),
            pt(W * 0.11, H * 0.2),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.75, 1.2),
            pt(W * 0.92, 1.2),
            pt(W * 0.89, H * 0.22),
            pt(W * 0.78, H * 0.25),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sturdy twin harbor dock pilings aligned under bollard crest caps
        {
          kind: 'rect',
          x: round2(W * 0.12),
          y: 1.5,
          w: round2(W * 0.11),
          h: round2(H - 2.6),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.77),
          y: 1.5,
          w: round2(W * 0.11),
          h: round2(H - 2.6),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rope mooring wraps around both pilings
        {
          kind: 'rect',
          x: round2(W * 0.11),
          y: round2(H * 0.68),
          w: round2(W * 0.13),
          h: round2(H * 0.12),
          rx: 0.7,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.76),
          y: round2(H * 0.68),
          w: round2(W * 0.13),
          h: round2(H * 0.12),
          rx: 0.7,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Swagging harbor safety rope between bollards
        {
          kind: 'polyline',
          points: [
            pt(W * 0.23, H * 0.78),
            pt(W * 0.36, H * 0.66),
            pt(W * 0.5, H * 0.63),
            pt(W * 0.64, H * 0.66),
            pt(W * 0.77, H * 0.78),
          ],
          role: 'accent',
          stroke: 'major',
          smooth: true,
        },
        // Striped harbor life-ring buoy hanging at center
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.4),
          r: buoyR,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.4),
          r: round2(buoyR * 0.5),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.5 - buoyR * 0.9, H * 0.4), pt(W * 0.5 - buoyR * 0.5, H * 0.4)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.5 + buoyR * 0.5, H * 0.4), pt(W * 0.5 + buoyR * 0.9, H * 0.4)],
          role: 'trim',
          stroke: 'detail',
        },
      ];
      return {
        primitive: 'cross-bridge',
        topProfile: bridgeRailingCrest(W, H, crestH, 'bollard'),
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Sun & Seagulls (Mounted Child Compact V-Fold Topper — Tier B Polish)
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
      const s = Math.min(wingLen, ridgeLen);
      const sunPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.29, 0.44);
      const sunR = round2(s * 0.115);
      const cloudPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.18);
      const gull1 = vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.18);
      const gull2 = vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.34);

      // 8 delicate sunbeam rays radiating cleanly around sun disk
      const sunRays: ArtPrimitive[] = [];
      for (let i = 0; i < 8; i += 1) {
        const ang = (i * Math.PI) / 4;
        const r0 = sunR * 1.18;
        const r1 = sunR * 1.48;
        sunRays.push({
          kind: 'polyline',
          points: [
            pt(sunPt.x + Math.cos(ang) * r0, sunPt.y + Math.sin(ang) * r0),
            pt(sunPt.x + Math.cos(ang) * r1, sunPt.y + Math.sin(ang) * r1),
          ],
          role: 'roof',
          stroke: 'detail',
        });
      }

      const wingArt: ArtPrimitive[] = [
        // Soft B&W-safe warm golden sun glow halo
        {
          kind: 'circle',
          cx: sunPt.x,
          cy: sunPt.y,
          r: round2(sunR * 1.62),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.3,
        },
        ...sunRays,
        // Warm radiant sun disk
        {
          kind: 'circle',
          cx: sunPt.x,
          cy: sunPt.y,
          r: sunR,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Layered puffy coastal cloud
        ...layeredCloudPrimitives(cloudPt.x, cloudPt.y, s * 0.34, s * 0.19, {
          fillRole: 'trim',
          shadowRole: 'secondary',
          detailRole: 'secondary',
          includeShadow: true,
          includeBaseWash: true,
          includeDetailArcs: true,
        }),
        // Two graceful soaring M-wing seagulls
        {
          kind: 'polyline',
          points: [
            pt(gull1.x - s * 0.14, gull1.y + s * 0.03),
            pt(gull1.x - s * 0.07, gull1.y + s * 0.08),
            pt(gull1.x, gull1.y),
            pt(gull1.x + s * 0.07, gull1.y + s * 0.08),
            pt(gull1.x + s * 0.14, gull1.y + s * 0.03),
          ],
          role: 'trim',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(gull2.x - s * 0.11, gull2.y + s * 0.02),
            pt(gull2.x - s * 0.055, gull2.y + s * 0.065),
            pt(gull2.x, gull2.y),
            pt(gull2.x + s * 0.055, gull2.y + s * 0.065),
            pt(gull2.x + s * 0.11, gull2.y + s * 0.02),
          ],
          role: 'trim',
          stroke: 'major',
          smooth: true,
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
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.2, H * 0.165));
      const headY = round2(H * 0.67);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Cuffed seafarer boots grounded on shadow
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.15),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.15),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Folded boot cuffs
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.18),
          w: round2(W * 0.18),
          h: round2(H * 0.045),
          rx: 0.7,
          role: 'secondary',
          shade: 0.12,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.04),
          y: round2(H * 0.18),
          w: round2(W * 0.18),
          h: round2(H * 0.045),
          rx: 0.7,
          role: 'secondary',
          shade: 0.12,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Flared explorer captain coat with gold buttons & waist sash
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.55),
            pt(cx + W * 0.22, H * 0.55),
            pt(cx + W * 0.28, H * 0.22),
            pt(cx - W * 0.28, H * 0.22),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Coral neckerchief & waist sash
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.56),
            pt(cx + W * 0.16, H * 0.56),
            pt(cx, H * 0.45),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.34),
          w: round2(W * 0.48),
          h: round2(H * 0.05),
          rx: 0.7,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Double-breasted gold buttons & shoulder epaulets
        {
          kind: 'circle',
          cx: round2(cx - W * 0.09),
          cy: round2(H * 0.43),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.09),
          cy: round2(H * 0.43),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.09),
          cy: round2(H * 0.28),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.09),
          cy: round2(H * 0.28),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Left coat sleeve & hand holding rolled treasure map
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.52),
            pt(cx - W * 0.35, H * 0.44),
            pt(cx - W * 0.32, H * 0.34),
            pt(cx - W * 0.19, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rolled parchment treasure map gripped in left hand
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.37, H * 0.32),
            pt(cx - W * 0.23, H * 0.51),
            pt(cx - W * 0.17, H * 0.47),
            pt(cx - W * 0.31, H * 0.28),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.3),
          cy: round2(H * 0.38),
          r: round2(W * 0.055),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Right coat sleeve & hand holding golden compass
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.52),
            pt(cx + W * 0.35, H * 0.44),
            pt(cx + W * 0.31, H * 0.34),
            pt(cx + W * 0.19, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.3),
          cy: round2(H * 0.38),
          r: round2(W * 0.055),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Gold compass held cleanly in right hand
        {
          kind: 'circle',
          cx: round2(cx + W * 0.3),
          cy: round2(H * 0.44),
          r: round2(W * 0.095),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.3),
          cy: round2(H * 0.44),
          r: round2(W * 0.058),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.28, H * 0.42), pt(cx + W * 0.32, H * 0.46)],
          role: 'roof',
          stroke: 'detail',
        },
        // Hair & sideburns framing warm captain face (fixedHex!)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(headY + headR * 0.04),
          r: round2(headR * 1.08),
          role: 'secondary',
          fixedHex: '#b48262',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly captain head (fixedHex warm skin!)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Neat trimmed storybook captain beard along lower jaw (fixedHex!)
        {
          kind: 'poly',
          points: [
            pt(cx - headR * 0.92, headY - headR * 0.08),
            pt(cx - headR * 0.52, headY - headR * 0.46),
            pt(cx, headY - headR * 0.52),
            pt(cx + headR * 0.52, headY - headR * 0.46),
            pt(cx + headR * 0.92, headY - headR * 0.08),
            pt(cx + headR * 0.72, headY - headR * 0.85),
            pt(cx, headY - headR * 1.15),
            pt(cx - headR * 0.72, headY - headR * 0.85),
          ],
          role: 'secondary',
          fixedHex: '#b48262',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Pupiled sparkling eyes, rosy cheeks & friendly captain smile
        ...characterFacePrimitives(cx, headY + headR * 0.04, headR * 0.86, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'round',
          showBrows: true,
        }),
        // Classic tricorn captain hat with golden emblem safely inside top bridge
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.34, H * 0.78),
            pt(cx + W * 0.34, H * 0.78),
            pt(cx + W * 0.21, H * 0.94),
            pt(cx, H * 0.96),
            pt(cx - W * 0.21, H * 0.94),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: starPolygon(cx, H * 0.86, W * 0.068, W * 0.032),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Back of cuffed boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.15),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.15),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back sleeves silhouette
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.52),
            pt(cx - W * 0.35, H * 0.44),
            pt(cx - W * 0.31, H * 0.34),
            pt(cx - W * 0.19, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.52),
            pt(cx + W * 0.35, H * 0.44),
            pt(cx + W * 0.31, H * 0.34),
            pt(cx + W * 0.19, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Flared explorer coat with split coat-tails & back belt
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.23, H * 0.55),
            pt(cx + W * 0.23, H * 0.55),
            pt(cx + W * 0.3, H * 0.21),
            pt(cx + W * 0.03, H * 0.21),
            pt(cx, H * 0.33),
            pt(cx - W * 0.03, H * 0.21),
            pt(cx - W * 0.3, H * 0.21),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.34),
          w: round2(W * 0.48),
          h: round2(H * 0.05),
          rx: 0.7,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.09),
          cy: round2(H * 0.365),
          r: round2(W * 0.032),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.09),
          cy: round2(H * 0.365),
          r: round2(W * 0.032),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Back of captain hair beneath tricorn hat (fixedHex!)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: round2(headR * 1.04),
          role: 'secondary',
          fixedHex: '#b48262',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of tricorn captain hat & golden trim band
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.34, H * 0.78),
            pt(cx + W * 0.34, H * 0.78),
            pt(cx + W * 0.21, H * 0.94),
            pt(cx - W * 0.21, H * 0.94),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.24, H * 0.82), pt(cx + W * 0.24, H * 0.82)],
          role: 'accent',
          stroke: 'detail',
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
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.92,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Banded oak treasure chest with timber planks, iron straps & brass rivets
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: round2(H * 0.095),
          w: round2(W * 0.72),
          h: round2(H * 0.33),
          rx: 1.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...timberPlanks(cx - W * 0.35, H * 0.11, W * 0.7, H * 0.3, 3, 'roof'),
        // Vertical corner reinforcement bands & rivets
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: round2(H * 0.095),
          w: round2(W * 0.085),
          h: round2(H * 0.42),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.195),
          y: round2(H * 0.095),
          w: round2(W * 0.085),
          h: round2(H * 0.42),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Spilling pile of sparkling gold coins gleaming along rim & base
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.44),
          r: round2(W * 0.2),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.3,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.14),
          cy: round2(H * 0.43),
          r: round2(W * 0.055),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.13),
          cy: round2(H * 0.43),
          r: round2(W * 0.055),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.32),
          cy: round2(H * 0.12),
          r: round2(W * 0.05),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.31),
          cy: round2(H * 0.12),
          r: round2(W * 0.048),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Arched oak chest lid
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: round2(H * 0.42),
          w: round2(W * 0.72),
          h: round2(H * 0.11),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gold lock plate & rivet dots
        {
          kind: 'rect',
          x: round2(cx - W * 0.095),
          y: round2(H * 0.35),
          w: round2(W * 0.19),
          h: round2(H * 0.13),
          rx: 1.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.415),
          r: round2(W * 0.03),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.24),
          cy: round2(H * 0.18),
          r: round2(W * 0.022),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.24),
          cy: round2(H * 0.18),
          r: round2(W * 0.022),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // 4 sturdy crab legs planted squarely onto chest lid
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.62),
            pt(cx - W * 0.31, H * 0.6),
            pt(cx - W * 0.33, H * 0.52),
            pt(cx - W * 0.24, H * 0.52),
            pt(cx - W * 0.16, H * 0.57),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.59),
            pt(cx - W * 0.21, H * 0.52),
            pt(cx - W * 0.13, H * 0.52),
            pt(cx - W * 0.06, H * 0.57),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.62),
            pt(cx + W * 0.31, H * 0.6),
            pt(cx + W * 0.33, H * 0.52),
            pt(cx + W * 0.24, H * 0.52),
            pt(cx + W * 0.16, H * 0.57),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.12, H * 0.59),
            pt(cx + W * 0.21, H * 0.52),
            pt(cx + W * 0.13, H * 0.52),
            pt(cx + W * 0.06, H * 0.57),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Connected raised claw arms & cute pincer claws (zero floating circles!)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.72),
            pt(cx - W * 0.31, H * 0.76),
            pt(cx - W * 0.33, H * 0.85),
            pt(cx - W * 0.25, H * 0.87),
            pt(cx - W * 0.22, H * 0.79),
            pt(cx - W * 0.13, H * 0.75),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.33, H * 0.84),
            pt(cx - W * 0.29, H * 0.92),
            pt(cx - W * 0.22, H * 0.88),
            pt(cx - W * 0.26, H * 0.86),
            pt(cx - W * 0.19, H * 0.83),
            pt(cx - W * 0.26, H * 0.8),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.72),
            pt(cx + W * 0.31, H * 0.76),
            pt(cx + W * 0.33, H * 0.85),
            pt(cx + W * 0.25, H * 0.87),
            pt(cx + W * 0.22, H * 0.79),
            pt(cx + W * 0.13, H * 0.75),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.33, H * 0.84),
            pt(cx + W * 0.29, H * 0.92),
            pt(cx + W * 0.22, H * 0.88),
            pt(cx + W * 0.26, H * 0.86),
            pt(cx + W * 0.19, H * 0.83),
            pt(cx + W * 0.26, H * 0.8),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Smiling coral crab shell body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.67, W * 0.24, H * 0.135, 14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit crab shell sheen (omitted in B&W Coloring-Page)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.73, W * 0.14, H * 0.045, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.4,
          smooth: true,
        },
        // Pupiled sparkling crab eyes, rosy cheeks & wide friendly grin
        ...characterFacePrimitives(cx, H * 0.66, Math.min(W * 0.2, H * 0.145), {
          eyeRole: 'roof',
          scleraRole: 'trim',
          cheekRole: 'secondary',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Back of banded oak treasure chest with hinges
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: round2(H * 0.095),
          w: round2(W * 0.72),
          h: round2(H * 0.43),
          rx: 1.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...timberPlanks(cx - W * 0.35, H * 0.11, W * 0.7, H * 0.39, 3, 'roof'),
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: round2(H * 0.095),
          w: round2(W * 0.09),
          h: round2(H * 0.43),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.19),
          y: round2(H * 0.095),
          w: round2(W * 0.09),
          h: round2(H * 0.43),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.29),
          y: round2(H * 0.39),
          w: round2(W * 0.11),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.18),
          y: round2(H * 0.39),
          w: round2(W * 0.11),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Back of crab legs, raised claw arms & carapace
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.62),
            pt(cx - W * 0.31, H * 0.6),
            pt(cx - W * 0.33, H * 0.52),
            pt(cx - W * 0.24, H * 0.52),
            pt(cx - W * 0.16, H * 0.57),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.62),
            pt(cx + W * 0.31, H * 0.6),
            pt(cx + W * 0.33, H * 0.52),
            pt(cx + W * 0.24, H * 0.52),
            pt(cx + W * 0.16, H * 0.57),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.72),
            pt(cx - W * 0.32, H * 0.8),
            pt(cx - W * 0.26, H * 0.9),
            pt(cx - W * 0.18, H * 0.82),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.72),
            pt(cx + W * 0.32, H * 0.8),
            pt(cx + W * 0.26, H * 0.9),
            pt(cx + W * 0.18, H * 0.82),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.67, W * 0.24, H * 0.135, 14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.13, H * 0.69),
            pt(cx, H * 0.73),
            pt(cx + W * 0.13, H * 0.69),
          ],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
      ];

      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.92, 0.92),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },

  // 10. Harbor Lighthouse Keep (Tall 2-Story Tiered-Stage: Keeper's Cottage + Offset Lighthouse Tower)
  {
    id: 'ocean-harbor-beacon',
    world: 'ocean-island',
    name: { en: 'Harbor Lighthouse Keep', de: 'Hafen-Leuchtturm' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 46, heightMm: 47, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_HARBOR_BEACON_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 20 / 47;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 46;
      const w2 = round2(Math.min(w1, Math.max(14, 24 * sx)));
      const offsetXMm = round2(8 * sx);
      const d2 = 8.0;
      const beaconUpperProfile = taperedShoulderProfile(w2, h2, 0.74, 0.74);
      const beaconInset = (w2 - beaconUpperProfile.ridgeWidthMm) * 0.5;
      const beaconBeamTopX = round2(Math.max(w2 * 0.04, beaconInset + 0.8));
      const beaconBeamLowX = round2(Math.max(w2 * 0.04, beaconInset * 0.3 + 0.7));
      const cx2 = w2 * 0.5;
      const towerBaseX = w1 * 0.5 + offsetXMm;

      const lowerRiserArt: ArtPrimitive[] = [
        // Weathered sandstone harbor seawall foundation
        {
          kind: 'rect',
          x: 1.5,
          y: 0.8,
          w: round2(w1 - 3.0),
          h: round2(h1 * 0.24),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...brickCourses(2.5, 1.2, w1 - 5.0, Math.max(3.0, h1 * 0.22), 2, 5, 'secondary'),
        // Keeper's whitewashed harbor cottage on left
        {
          kind: 'rect',
          x: round2(w1 * 0.07),
          y: round2(h1 * 0.24),
          w: round2(w1 * 0.48),
          h: round2(h1 * 0.54),
          rx: 0.8,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cottage eave cast shadow
        {
          kind: 'rect',
          x: round2(w1 * 0.07),
          y: round2(h1 * 0.68),
          w: round2(w1 * 0.48),
          h: round2(h1 * 0.1),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
        },
        // Coral pitched cottage roof cap
        {
          kind: 'poly',
          points: [
            pt(w1 * 0.04, h1 * 0.78),
            pt(w1 * 0.58, h1 * 0.78),
            pt(w1 * 0.5, h1 * 0.94),
            pt(w1 * 0.12, h1 * 0.94),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cozy arched cottage doorway
        {
          kind: 'arch',
          cx: round2(w1 * 0.21),
          y: round2(h1 * 0.24),
          w: round2(w1 * 0.14),
          h: round2(h1 * 0.38),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glow halo behind keeper cottage window
        {
          kind: 'circle',
          cx: round2(w1 * 0.41),
          cy: round2(h1 * 0.48),
          r: round2(Math.min(4.0, h1 * 0.2)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Keeper cottage window with mullions
        {
          kind: 'rect',
          x: round2(w1 * 0.34),
          y: round2(h1 * 0.38),
          w: round2(w1 * 0.14),
          h: round2(h1 * 0.22),
          rx: 0.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.41, h1 * 0.38), pt(w1 * 0.41, h1 * 0.6)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Anchored base of striped lighthouse tower aligned under offset upper story
        {
          kind: 'rect',
          x: round2(Math.min(w1 - 4.0, Math.max(w1 * 0.52, towerBaseX - w2 * 0.38))),
          y: round2(h1 * 0.24),
          w: round2(Math.min(w2 * 0.76, w1 * 0.4)),
          h: round2(h1 * 0.7),
          rx: 0.8,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(Math.min(w1 - 4.0, Math.max(w1 * 0.52, towerBaseX - w2 * 0.38))),
          y: round2(h1 * 0.52),
          w: round2(Math.min(w2 * 0.76, w1 * 0.4)),
          h: round2(h1 * 0.22),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Coastal cliff grass tufts flanking seawall
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.11, h1 * 0.16, w1 * 0.08, h1 * 0.1, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.89, h1 * 0.16, w1 * 0.08, h1 * 0.1, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        ...timberPlanks(2.5, 2.0, w1 - 5.0, Math.max(4.0, d1 - 4.0), 3, 'secondary'),
      ];

      const upperRiserArt: ArtPrimitive[] = [
        // Tapered whitewashed upper lighthouse shaft
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.14, 0.8),
            pt(w2 * 0.86, 0.8),
            pt(w2 * 0.78, h2 * 0.66),
            pt(w2 * 0.22, h2 * 0.66),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lower coral stripe band on upper tower
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.16, h2 * 0.14),
            pt(w2 * 0.84, h2 * 0.14),
            pt(w2 * 0.81, h2 * 0.31),
            pt(w2 * 0.19, h2 * 0.31),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Upper coral stripe band on upper tower
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.2, h2 * 0.45),
            pt(w2 * 0.8, h2 * 0.45),
            pt(w2 * 0.78, h2 * 0.62),
            pt(w2 * 0.22, h2 * 0.62),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Subtle cylindrical tower right-edge shading
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.64, 1.0),
            pt(w2 * 0.84, 1.0),
            pt(w2 * 0.76, h2 * 0.65),
            pt(w2 * 0.6, h2 * 0.65),
          ],
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.24,
        },
        // Mid-tower circular porthole
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.38),
          r: round2(Math.min(2.2, w2 * 0.09)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gallery balcony deck & rail
        {
          kind: 'rect',
          x: round2(w2 * 0.12),
          y: round2(h2 * 0.65),
          w: round2(w2 * 0.76),
          h: round2(h2 * 0.075),
          rx: 0.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w2 * 0.34, h2 * 0.65), pt(w2 * 0.34, h2 * 0.725)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w2 * 0.66, h2 * 0.65), pt(w2 * 0.66, h2 * 0.725)],
          role: 'trim',
          stroke: 'detail',
        },
        // Sweeping golden lighthouse light beams left & right (bounded cleanly inside tapered cupola)
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.24, h2 * 0.78),
            pt(beaconBeamTopX, h2 * 0.86),
            pt(beaconBeamLowX, h2 * 0.72),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.3,
        },
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.76, h2 * 0.78),
            pt(w2 - beaconBeamTopX, h2 * 0.86),
            pt(w2 - beaconBeamLowX, h2 * 0.72),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.3,
        },
        // Warm glow halo around beacon lantern
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.78),
          r: round2(Math.min(3.8, w2 * 0.19, h2 * 0.13)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
        },
        // Glowing beacon lantern room
        {
          kind: 'rect',
          x: round2(w2 * 0.24),
          y: round2(h2 * 0.72),
          w: round2(w2 * 0.52),
          h: round2(h2 * 0.12),
          rx: 0.7,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx2, h2 * 0.72), pt(cx2, h2 * 0.84)],
          role: 'secondary',
          stroke: 'detail',
        },
        // True pointed coral cupola dome crowning beacon lantern
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.19, h2 * 0.83),
            pt(w2 * 0.81, h2 * 0.83),
            pt(w2 * 0.71, h2 * 0.9),
            pt(cx2, h2 - 0.5),
            pt(w2 * 0.29, h2 * 0.9),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit cupola highlight along left slope
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.27, h2 * 0.845),
            pt(w2 * 0.43, h2 * 0.845),
            pt(w2 * 0.47, h2 * 0.94),
            pt(w2 * 0.34, h2 * 0.895),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.34,
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [];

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
          ...beaconUpperProfile,
          blendBackgroundWithStage: true,
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 11. Pirate Parrot (Core Standee +1 — Closed-Base A-Frame)
  {
    id: 'ocean-parrot-standee',
    world: 'ocean-island',
    name: { en: 'Pirate Parrot', de: 'Piratenpapagei' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 27, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_PARROT_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Tail feathers sweeping beneath wooden perch
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.14, H * 0.24),
            pt(cx + W * 0.14, H * 0.24),
            pt(cx + W * 0.08, H * 0.08),
            pt(cx - W * 0.08, H * 0.08),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Weathered timber perch bar
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: round2(H * 0.2),
          w: round2(W * 0.72),
          h: round2(H * 0.075),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Plump scarlet-coral parrot body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.45, W * 0.24, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Layered colorful blue & emerald parrot wings flanking body
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.56),
            pt(cx - W * 0.34, H * 0.44),
            pt(cx - W * 0.26, H * 0.28),
            pt(cx - W * 0.14, H * 0.36),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.56),
            pt(cx + W * 0.34, H * 0.44),
            pt(cx + W * 0.26, H * 0.28),
            pt(cx + W * 0.14, H * 0.36),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.24, H * 0.39, W * 0.06, H * 0.09, 8),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.24, H * 0.39, W * 0.06, H * 0.09, 8),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Crisp layered wing-feather lines on front wings
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.3, H * 0.46), pt(cx - W * 0.2, H * 0.43)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.29, H * 0.37), pt(cx - W * 0.19, H * 0.35)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.3, H * 0.46), pt(cx + W * 0.2, H * 0.43)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.29, H * 0.37), pt(cx + W * 0.19, H * 0.35)],
          role: 'primary',
          stroke: 'detail',
        },
        // Little parrot claws gripping perch
        {
          kind: 'circle',
          cx: round2(cx - W * 0.1),
          cy: round2(H * 0.26),
          r: 1.35,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.1),
          cy: round2(H * 0.26),
          r: 1.35,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Friendly parrot head & cream eye cheek ring
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.67),
          r: round2(Math.min(W * 0.23, H * 0.165)),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.67, W * 0.18, H * 0.1, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, H * 0.67, Math.min(W * 0.19, H * 0.14), {
          eyeRole: 'secondary',
          cheekRole: 'primary',
          mouthRole: 'accent',
          mouthStyle: 'beak',
        }),
        // Jaunty pirate tricorn hat with golden star emblem
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.3, H * 0.79),
            pt(cx + W * 0.3, H * 0.79),
            pt(cx + W * 0.2, H * 0.93),
            pt(cx, H * 0.95),
            pt(cx - W * 0.2, H * 0.93),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: starPolygon(cx, H * 0.86, 2.0, 0.95),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Perch bar behind parrot
        {
          kind: 'rect',
          x: round2(cx - W * 0.36),
          y: round2(H * 0.22),
          w: round2(W * 0.72),
          h: round2(H * 0.07),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cascading multi-colored back tail plumes
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.42),
            pt(cx - W * 0.04, H * 0.42),
            pt(cx - W * 0.08, H * 0.08),
            pt(cx - W * 0.2, H * 0.12),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.04, H * 0.42),
            pt(cx + W * 0.18, H * 0.42),
            pt(cx + W * 0.2, H * 0.12),
            pt(cx + W * 0.08, H * 0.08),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.44),
            pt(cx + W * 0.08, H * 0.44),
            pt(cx + W * 0.05, H * 0.07),
            pt(cx - W * 0.05, H * 0.07),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Layered back wings & back of pirate hat
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.52, W * 0.28, H * 0.2, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.34), pt(cx, H * 0.66)],
          role: 'foliage',
          stroke: 'detail',
        },
        // Crisp wing-feather scallop lines on back wings
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.56), pt(cx - W * 0.06, H * 0.52)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.2, H * 0.46), pt(cx - W * 0.05, H * 0.43)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.22, H * 0.56), pt(cx + W * 0.06, H * 0.52)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.2, H * 0.46), pt(cx + W * 0.05, H * 0.43)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.68),
          r: round2(Math.min(W * 0.22, H * 0.155)),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.28, H * 0.79),
            pt(cx + W * 0.28, H * 0.79),
            pt(cx + W * 0.19, H * 0.93),
            pt(cx - W * 0.19, H * 0.93),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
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

  // 12. First Mate (Core Standee +2 — Closed-Base A-Frame)
  {
    id: 'ocean-sailor-standee',
    world: 'ocean-island',
    name: { en: 'First Mate', de: 'Matrosin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 27, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_SAILOR_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Sturdy deck boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Nautical sailor-blue trousers
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.26, H * 0.18),
            pt(cx + W * 0.26, H * 0.18),
            pt(cx + W * 0.22, H * 0.36),
            pt(cx - W * 0.22, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Striped white-and-blue sailor shirt
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.34),
          w: round2(W * 0.48),
          h: round2(H * 0.25),
          rx: 2.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.4), pt(cx + W * 0.22, H * 0.4)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.46), pt(cx + W * 0.22, H * 0.46)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.52), pt(cx + W * 0.22, H * 0.52)],
          role: 'primary',
          stroke: 'detail',
        },
        // Tied coral neckerchief & golden anchor pin
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.58),
            pt(cx + W * 0.16, H * 0.58),
            pt(cx, H * 0.47),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.11),
          cy: round2(H * 0.39),
          r: 1.4,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Left striped sailor sleeve & hand resting cheerfully on hip
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.21, H * 0.56),
            pt(cx - W * 0.35, H * 0.48),
            pt(cx - W * 0.31, H * 0.37),
            pt(cx - W * 0.2, H * 0.43),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.31, H * 0.48), pt(cx - W * 0.23, H * 0.45)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.29),
          cy: round2(H * 0.37),
          r: round2(W * 0.052),
          role: 'secondary',
          fixedHex: SKIN_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
        },
        // Right striped sailor sleeve & hand firmly gripping brass spyglass
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.21, H * 0.56),
            pt(cx + W * 0.35, H * 0.5),
            pt(cx + W * 0.31, H * 0.41),
            pt(cx + W * 0.2, H * 0.44),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.23, H * 0.49), pt(cx + W * 0.32, H * 0.47)],
          role: 'primary',
          stroke: 'detail',
        },
        // Brass telescoping spyglass gripped cleanly in right hand
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.44),
            pt(cx + W * 0.36, H * 0.56),
            pt(cx + W * 0.32, H * 0.62),
            pt(cx + W * 0.12, H * 0.5),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.28),
          cy: round2(H * 0.49),
          r: round2(W * 0.052),
          role: 'secondary',
          fixedHex: SKIN_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
        },
        // Chestnut bob hair behind face (fixedHex natural hair!)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.26, H * 0.14, 12),
          role: 'foliage',
          fixedHex: '#b48262',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Neck & smiling sailor face (fixedHex warm skin!)
        {
          kind: 'rect',
          x: round2(cx - W * 0.055),
          y: round2(H * 0.57),
          w: round2(W * 0.11),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'secondary',
          fixedHex: SKIN_CHESTNUT,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(Math.min(W * 0.2, H * 0.14)),
          role: 'secondary',
          fixedHex: SKIN_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
        },
        // Chestnut bangs peeking under sailor cap (fixedHex!)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.19, H * 0.75),
            pt(cx - W * 0.04, H * 0.8),
            pt(cx + W * 0.18, H * 0.76),
            pt(cx + W * 0.14, H * 0.83),
            pt(cx - W * 0.15, H * 0.83),
          ],
          role: 'foliage',
          fixedHex: '#b48262',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, H * 0.7, Math.min(W * 0.18, H * 0.125), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Crisp white sailor cap with nautical blue ribbon band
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.82),
            pt(cx + W * 0.22, H * 0.82),
            pt(cx + W * 0.26, H * 0.92),
            pt(cx - W * 0.26, H * 0.92),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.8),
          w: round2(W * 0.4),
          h: round2(H * 0.045),
          rx: 0.6,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Boots & nautical blue trousers
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.12),
          rx: 1.2,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.26, H * 0.18),
            pt(cx + W * 0.26, H * 0.18),
            pt(cx + W * 0.22, H * 0.36),
            pt(cx - W * 0.22, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Striped back sleeves matching front silhouette
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.21, H * 0.56),
            pt(cx - W * 0.35, H * 0.48),
            pt(cx - W * 0.31, H * 0.38),
            pt(cx - W * 0.2, H * 0.43),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.21, H * 0.56),
            pt(cx + W * 0.35, H * 0.48),
            pt(cx + W * 0.31, H * 0.38),
            pt(cx + W * 0.2, H * 0.43),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Striped back shirt & classic square sailor collar flap
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.34),
          w: round2(W * 0.48),
          h: round2(H * 0.25),
          rx: 2.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.44),
          w: round2(W * 0.42),
          h: round2(H * 0.15),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.17, H * 0.48),
            pt(cx + W * 0.17, H * 0.48),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        // Back of chestnut bob hair (fixedHex!) & white sailor cap with ribbon tails
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.71, W * 0.24, H * 0.14, 12),
          role: 'foliage',
          fixedHex: '#b48262',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.82),
            pt(cx + W * 0.22, H * 0.82),
            pt(cx + W * 0.26, H * 0.92),
            pt(cx - W * 0.26, H * 0.92),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.8),
          w: round2(W * 0.4),
          h: round2(H * 0.045),
          rx: 0.6,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.04, H * 0.8), pt(cx - W * 0.1, H * 0.68)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.04, H * 0.8), pt(cx + W * 0.1, H * 0.68)],
          role: 'roof',
          stroke: 'major',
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

  // 13. Wave Dolphin (Bonus Standee +1 — Closed-Base A-Frame)
  {
    id: 'ocean-dolphin-standee',
    world: 'ocean-island',
    name: { en: 'Wave Dolphin', de: 'Delfin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: OCEAN_DOLPHIN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const waveSplash: ArtPrimitive[] = [
        // Curling lagoon wave splash cradling the base
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.38, H * 0.09),
            pt(cx + W * 0.38, H * 0.09),
            pt(cx + W * 0.36, H * 0.28),
            pt(cx + W * 0.2, H * 0.34),
            pt(cx, H * 0.24),
            pt(cx - W * 0.2, H * 0.34),
            pt(cx - W * 0.36, H * 0.26),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.28, H * 0.22),
            pt(cx - W * 0.1, H * 0.17),
            pt(cx + W * 0.1, H * 0.22),
            pt(cx + W * 0.28, H * 0.18),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.9 }),
        // Dorsal fin sweeping behind leaping arch
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.72),
            pt(cx - W * 0.26, H * 0.86),
            pt(cx - W * 0.22, H * 0.66),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sweeping twin-lobed tail fluke on left
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.26, H * 0.36),
            pt(cx - W * 0.36, H * 0.24),
            pt(cx - W * 0.2, H * 0.28),
            pt(cx - W * 0.1, H * 0.2),
            pt(cx - W * 0.14, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Gracefully leaping friendly dolphin body
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.34),
            pt(cx - W * 0.24, H * 0.62),
            pt(cx - W * 0.08, H * 0.84),
            pt(cx + W * 0.14, H * 0.84),
            pt(cx + W * 0.32, H * 0.64),
            pt(cx + W * 0.34, H * 0.52),
            pt(cx + W * 0.16, H * 0.44),
            pt(cx + W * 0.02, H * 0.56),
            pt(cx - W * 0.08, H * 0.46),
            pt(cx - W * 0.12, H * 0.3),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft pale dolphin belly crescent
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.24, H * 0.54),
            pt(cx + W * 0.12, H * 0.48),
            pt(cx - W * 0.04, H * 0.56),
            pt(cx - W * 0.12, H * 0.4),
            pt(cx - W * 0.02, H * 0.64),
            pt(cx + W * 0.16, H * 0.62),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Pectoral flipper
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.08, H * 0.52),
            pt(cx + W * 0.0, H * 0.36),
            pt(cx + W * 0.18, H * 0.42),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly dolphin face shifted forward onto the head & rostrum with locked contrast
        ...characterFacePrimitives(cx + W * 0.18, H * 0.64, Math.min(W * 0.14, H * 0.105), {
          eyeRole: 'foliage',
          cheekRole: 'roof',
          mouthRole: 'foliage',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
        }),
        ...waveSplash,
        // Sparkling sunlit water spray droplets arcing above leap
        {
          kind: 'circle',
          cx: round2(cx - W * 0.12),
          cy: round2(H * 0.92),
          r: 1.3,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.2),
          cy: round2(H * 0.89),
          r: 1.2,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.9 }),
        // Back arched dolphin silhouette with dorsal fin & twin tail flukes
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.06, H * 0.72),
            pt(cx + W * 0.24, H * 0.88),
            pt(cx + W * 0.2, H * 0.66),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.24, H * 0.34),
            pt(cx + W * 0.24, H * 0.64),
            pt(cx + W * 0.08, H * 0.84),
            pt(cx - W * 0.14, H * 0.84),
            pt(cx - W * 0.3, H * 0.62),
            pt(cx - W * 0.22, H * 0.44),
            pt(cx + W * 0.04, H * 0.56),
            pt(cx + W * 0.12, H * 0.32),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Twin tail fluke on back right
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.12, H * 0.36),
            pt(cx + W * 0.36, H * 0.24),
            pt(cx + W * 0.2, H * 0.28),
            pt(cx + W * 0.08, H * 0.2),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit dorsal sheen (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.02, H * 0.74, W * 0.14, H * 0.055, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.38,
          smooth: true,
        },
        ...waveSplash,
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
