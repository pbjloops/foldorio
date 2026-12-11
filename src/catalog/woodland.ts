/**
 * Foldorio CC0-1.0 Catalog — World 2: Woodland Camp (Waldlager)
 * 12 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  bridgeRailingCrest,
  characterFacePrimitives,
  coniferTreePrimitives,
  gableHouse,
  layeredConifer,
  ovalPolygon,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  SKIN_HONEY,
  standeeStickerBacking,
  timberPlanks,
  vFoldWingBowProfile,
  vFoldWingPt,
} from './primitives.ts';

const WOODLAND_MOUNTAIN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b9cad6',   // Misty mountain granite
  secondary: '#d8e3ea', // Sunlit ridge facet
  roof: '#f5f2ea',      // Snow cap cream
  foliage: '#8fb896',   // Evergreen pine flank
  accent: '#e6c473',    // Morning sun glow
  trim: '#f7f4ec',      // Paper cream
};

const WOODLAND_CABIN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dcb68a',   // Honey cedar logs
  secondary: '#c8a074', // Warm timber shade
  roof: '#d69074',      // Shingle terracotta
  foliage: '#92ba91',   // Forest moss
  accent: '#ebd07e',    // Warm lantern window
  trim: '#f6f0e4',      // Birch shutter trim
};

const WOODLAND_PINE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#93bc94',   // Layered pine sage
  secondary: '#b4d1a8', // Sunlit needle tips
  roof: '#83ae8b',      // Upper bough shadow (L* >= 65)
  foliage: '#a3c79b',   // Mossy bough
  accent: '#e3b587',    // Cedar trunks & pinecones
  trim: '#f4f0e6',      // Cream outline
};

const WOODLAND_TENT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e8c486',   // Striped canvas ochre
  secondary: '#f5ebd6', // Cream canvas stripe
  roof: '#de9578',      // Camp pennant coral
  foliage: '#95ba94',   // Pine sprig
  accent: '#98c2cf',    // Sky blue door flap
  trim: '#f8f4ec',      // Tent rope cream
};

const WOODLAND_BROOK_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ec8d8',   // Babbling woodland brook
  secondary: '#b8d1a2', // Sunlit meadow grass
  roof: '#e6a478',      // Campfire glow
  foliage: '#98be94',   // Fern cluster
  accent: '#d8ccb8',    // Stepping stones
  trim: '#f5f0e6',      // Water shimmer
};

const WOODLAND_FOX_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e5a474',   // Warm russet fox fur
  secondary: '#f5e8d6', // Cream chest & tail tip
  roof: '#8fb896',      // Scout neckerchief sage
  foliage: '#a6c69e',   // Meadow base
  accent: '#ebd07c',    // Scout badge gold
  trim: '#f8f4ec',      // Inner ear cream
};

const WOODLAND_SCOUT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a5c29c',   // Trail jacket sage
  secondary: '#e2c494', // Sun hat & shorts tan
  roof: '#de9a7c',      // Explorer backpack coral
  foliage: '#93ba94',   // Pine patch
  accent: '#f0d47e',    // Glowing lantern gold
  trim: '#f8f3ea',      // Paper cream
};

const WOODLAND_BEAR_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d4ae8a',   // Warm honey-cinnamon bear fur
  secondary: '#e9d6bc', // Creamy muzzle, belly & inner ears
  roof: '#de968c',      // Cozy berry-red neckerchief & berries
  foliage: '#9cc09a',   // Woodland berry leaves
  accent: '#e8c682',    // Woven wicker berry basket
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const WOODLAND_DEER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dfba92',   // Warm golden-fawn coat
  secondary: '#f2e4ce', // Creamy fawn chest & dappled spots
  roof: '#e6a496',      // Soft rosy inner ears & cheeks
  foliage: '#9ec298',   // Leafy forest vine collar
  accent: '#ebd082',    // Meadow buttercup blossom
  trim: '#faf7f0',      // Warm cream sticker halo & tail tuft
};

const WOODLAND_RACCOON_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c2c6cc',   // Soft silver-ash raccoon fur
  secondary: '#9aa0aa', // Classic slate-gray bandit mask & rings
  roof: '#dc9e7e',      // Rustic copper camp lantern cap
  foliage: '#9ec09a',   // Woodland pine sprig
  accent: '#f4d87c',    // Warm glowing camp lantern light
  trim: '#faf7f0',      // Warm cream sticker halo & muzzle
};

function buildMountainWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  return [
    // Soft alpine morning sunlight wash on upper granite face
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.34),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.34),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.64),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.64),
      ],
      role: 'secondary',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.34,
      smooth: true,
    },
    // Snow-cap peak near the upper ridge
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.62),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.68),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.82),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.88),
      ],
      role: 'roof',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Soft forest shadow behind pine flank
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.05),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.76, 0.05),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.28),
      ],
      role: 'foliage',
      stroke: 'none',
      bwFill: 'white',
      shade: -0.2,
      opacity: 0.28,
      smooth: true,
    },
    // Evergreen flank triangle along lower wing
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.68, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.42),
      ],
      role: 'foliage',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Ridge contour line
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.18),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.48),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.66),
      ],
      role: 'secondary',
      stroke: 'detail',
      smooth: true,
    },
  ];
}

export const WOODLAND_RECIPES: readonly CatalogRecipe[] = [
  // 1. Sunlit Pine Ridge (Starter Centerpiece V-Fold)
  {
    id: 'woodland-mountain-vfold',
    world: 'woodland-camp',
    name: { en: 'Sunlit Pine Ridge', de: 'Tannenberg' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_MOUNTAIN_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.06);
      const wingArt = buildMountainWingArt(wingLen, ridgeLen, beta);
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

  // 2. Timber Cabin (Starter Parallel-Stage Prop)
  {
    id: 'woodland-cabin-stage',
    world: 'woodland-camp',
    name: { en: 'Timber Cabin', de: 'Waldhütte' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 40, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_CABIN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Roof overhang cast shadow along upper cabin wall
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 5.2),
          w: round2(W - 3),
          h: 3.8,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Horizontal honey-cedar log bands
        ...timberPlanks(1.5, 2, W - 3, H - 4, 6, 'secondary'),
        // Cozy arched timber door
        {
          kind: 'arch',
          cx: round2(W * 0.34),
          y: 0.5,
          w: round2(W * 0.28),
          h: round2(H * 0.52),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glowing lantern halo behind cabin window
        {
          kind: 'rect',
          x: round2(W * 0.52),
          y: round2(H * 0.26),
          w: round2(W * 0.38),
          h: round2(H * 0.4),
          rx: 3.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Warm glowing cabin window with shutters
        {
          kind: 'rect',
          x: round2(W * 0.58),
          y: round2(H * 0.32),
          w: round2(W * 0.26),
          h: round2(H * 0.28),
          rx: 1,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.71, H * 0.32), pt(W * 0.71, H * 0.6)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.58, H * 0.46), pt(W * 0.84, H * 0.46)],
          role: 'trim',
          stroke: 'detail',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, Math.max(4, D - 4), 3, 'roof'),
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

  // 3. Layered Pine Grove (Starter Parallel-Stage Prop)
  {
    id: 'woodland-pine-grove',
    world: 'woodland-camp',
    name: { en: 'Layered Pine Grove', de: 'Tannengruppe' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_PINE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Soft sunlit mossy forest floor wash (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.08, W * 0.44, H * 0.06, 12),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.14,
          opacity: 0.28,
          smooth: true,
        },
        // Left flanking woodland pine (staggered height & lighter shade)
        ...coniferTreePrimitives(W * 0.23, H * 0.05, W * 0.38, H * 0.67, {
          tiers: 3,
          foliageRole: 'secondary',
          shadeFoliageRole: 'foliage',
          trunkRole: 'accent',
          groundShadow: true,
        }),
        // Right flanking woodland pine (staggered height & deeper evergreen shade)
        ...coniferTreePrimitives(W * 0.77, H * 0.055, W * 0.39, H * 0.73, {
          tiers: 3,
          foliageRole: 'roof',
          shadeFoliageRole: 'primary',
          trunkRole: 'accent',
          groundShadow: true,
        }),
        // Tall central hero conifer rising proudly toward the die-cut ridge crest
        ...coniferTreePrimitives(W * 0.5, H * 0.04, W * 0.46, H * 0.91, {
          tiers: 4,
          foliageRole: 'foliage',
          shadeFoliageRole: 'secondary',
          trunkRole: 'accent',
          groundShadow: true,
        }),
        // Charming forest-floor toadstool mushroom pair left of center trunk
        {
          kind: 'rect',
          x: round2(W * 0.33),
          y: round2(H * 0.03),
          w: round2(W * 0.05),
          h: round2(H * 0.09),
          rx: 0.5,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(W * 0.355),
          y: round2(H * 0.1),
          w: round2(W * 0.12),
          h: round2(H * 0.085),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.355),
          cy: round2(H * 0.145),
          r: round2(Math.max(0.55, W * 0.016)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Smaller companion mushroom right of center trunk
        {
          kind: 'rect',
          x: round2(W * 0.635),
          y: round2(H * 0.03),
          w: round2(W * 0.042),
          h: round2(H * 0.075),
          rx: 0.4,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(W * 0.656),
          y: round2(H * 0.085),
          w: round2(W * 0.1),
          h: round2(H * 0.07),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Curving forest-floor fern tufts along grove edges
        {
          kind: 'polyline',
          points: [pt(W * 0.07, H * 0.05), pt(W * 0.11, H * 0.14), pt(W * 0.15, H * 0.17)],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.12, H * 0.04), pt(W * 0.14, H * 0.11), pt(W * 0.18, H * 0.13)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.93, H * 0.05), pt(W * 0.89, H * 0.14), pt(W * 0.85, H * 0.17)],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.88, H * 0.04), pt(W * 0.86, H * 0.11), pt(W * 0.82, H * 0.13)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
      ];
      const deckR = round2(Math.min(4.2, D * 0.31));
      const deckArt: ArtPrimitive[] = [
        // Top-down 3-tree pine canopy clusters across grove deck
        {
          kind: 'circle',
          cx: round2(W * 0.24),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.85),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.76),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.88),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(D * 0.5),
          r: deckR,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Radial pine bough whorls & sunlit treetop tips
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(D * 0.5),
          r: round2(deckR * 0.44),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.24),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.35),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.76),
          cy: round2(D * 0.52),
          r: round2(deckR * 0.35),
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

  // 4. Explorer Camp Tent (Mid-stage / Foreground V-Fold)
  {
    id: 'woodland-tent-vfold',
    world: 'woodland-camp',
    name: { en: 'Explorer Camp Tent', de: 'Abenteuerzelt' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_TENT_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const wingArt: ArtPrimitive[] = [
        // Striped canvas panels (wide and fun to color)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.62),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.68),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rolled tent doorway flap
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.44),
          ],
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

  // 5. Creek Footbridge (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'woodland-log-bridge',
    world: 'woodland-camp',
    name: { en: 'Creek Footbridge', de: 'Holzsteg' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 46, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: WOODLAND_CABIN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const crestH = round2(Math.min(4.4, H * 0.2));
      const topProfile = bridgeRailingCrest(W, H, crestH, 'timber');
      const postW = round2(Math.max(3.0, W * 0.075));
      const art: ArtPrimitive[] = [
        // Gentle shadowed creek arch beneath the log footbridge (omitted in B&W Coloring-Page)
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.5,
          w: round2(W * 0.54),
          h: round2(H * 0.3),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.24,
        },
        // Horizontal cedar log footbridge deck planks
        ...timberPlanks(1.8, 1.4, W - 3.6, H * 0.42, 3, 'secondary'),
        // Rustic cross-braced X-railings between timber log posts
        {
          kind: 'polyline',
          points: [pt(W * 0.16, H * 0.44), pt(W * 0.48, H - 3.6)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.16, H - 3.6), pt(W * 0.48, H * 0.44)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.52, H * 0.44), pt(W * 0.84, H - 3.6)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.52, H - 3.6), pt(W * 0.84, H * 0.44)],
          role: 'secondary',
          stroke: 'major',
        },
        // Gently arched rustic upper timber log handrail hugging crest contour
        {
          kind: 'poly',
          points: [
            pt(1.6, H - 4.0),
            pt(W * 0.22, H - 1.8),
            pt(W * 0.5, H + crestH * 0.58),
            pt(W * 0.78, H - 1.8),
            pt(W - 1.6, H - 4.0),
            pt(W - 1.6, H - 6.4),
            pt(W * 0.78, H - 4.2),
            pt(W * 0.5, H + crestH * 0.58 - 2.6),
            pt(W * 0.22, H - 4.2),
            pt(1.6, H - 6.4),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sturdy carved upright cedar log railing posts
        {
          kind: 'rect',
          x: round2(W * 0.14),
          y: 1.4,
          w: postW,
          h: round2(H - 2.8),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.5 - postW * 0.5),
          y: 1.4,
          w: postW,
          h: round2(H + crestH * 0.5 - 2.0),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.86 - postW),
          y: 1.4,
          w: postW,
          h: round2(H - 2.8),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cream rope lashings tying log posts to cross-railings
        ...[0.14 + postW / (2 * W), 0.5, 0.86 - postW / (2 * W)].map(
          (f): ArtPrimitive => ({
            kind: 'rect',
            x: round2(W * f - postW * 0.58),
            y: round2(H * 0.44),
            w: round2(postW * 1.16),
            h: 2.0,
            rx: 0.6,
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Cut cedar log-end circles along lower deck stringer
        ...[0.28, 0.39, 0.61, 0.72].map(
          (f): ArtPrimitive => ({
            kind: 'circle',
            cx: round2(W * f),
            cy: round2(H * 0.34),
            r: 1.25,
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Mossy creek-bank fern tufts hugging left & right bridge abutments
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.08, H * 0.14, W * 0.055, H * 0.11, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.92, H * 0.14, W * 0.055, H * 0.11, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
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

  // 6. Trail Sign & Owl (Mounted Child Compact V-Fold Topper)
  {
    id: 'woodland-owl-sign',
    world: 'woodland-camp',
    name: { en: 'Trail Sign & Owl', de: 'Wegweiser & Eule' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: WOODLAND_CABIN_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const s = Math.min(wingLen, ridgeLen) / 20;
      const owlBody = vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.41);
      const owlHead = vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.53);
      const lanternPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.14);
      const headR = round2(2.15 * s);

      const wingArt: ArtPrimitive[] = [
        // Fresh green woodland fern sprigs around signpost base
        {
          kind: 'poly',
          points: ovalPolygon(
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.08).x,
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.08).y,
            2.1 * s,
            1.1 * s,
            10,
          ),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.08).x,
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.08).y,
            1.9 * s,
            1.0 * s,
            10,
          ),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sturdy carved cedar trail signpost upright
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.38),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.38),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lower directional right-pointing wooden trail arrow plank
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.14),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.64, 0.14),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.6, 0.26),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.26),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Carved plank lettering grain line
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.2),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        // Upper shorter trail plank pointing back toward ridge
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.27),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.27),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.48, 0.35),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.31),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tiny warm camp lantern hanging beneath trail arrow (with B&W-safe soft glow)
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: round2(1.7 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.32,
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.19),
            pt(lanternPt.x, lanternPt.y + 0.9 * s),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: lanternPt.x,
          cy: lanternPt.y,
          r: round2(1.0 * s),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Perched storybook owl body + folded wings + cream feather belly
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x, owlBody.y, 2.35 * s, 2.0 * s, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(owlBody.x, owlBody.y - 0.15 * s, 1.35 * s, 1.35 * s, 10),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Owl feathered ear tufts flanking head
        {
          kind: 'poly',
          points: [
            pt(owlHead.x - headR * 0.78, owlHead.y + headR * 0.45),
            pt(owlHead.x - headR * 0.96, owlHead.y + headR * 1.18),
            pt(owlHead.x - headR * 0.2, owlHead.y + headR * 0.84),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(owlHead.x + headR * 0.2, owlHead.y + headR * 0.84),
            pt(owlHead.x + headR * 0.96, owlHead.y + headR * 1.18),
            pt(owlHead.x + headR * 0.78, owlHead.y + headR * 0.45),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Wide-eyed storybook owl head & expressive face
        {
          kind: 'circle',
          cx: owlHead.x,
          cy: owlHead.y,
          r: headR,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...characterFacePrimitives(owlHead.x, owlHead.y, Math.max(2.4, headR * 1.08), {
          eyeRole: 'roof',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'accent',
          mouthStyle: 'beak',
          eyeStyle: 'wide',
          eyeSpacingRatio: 0.42,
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

  // 7. Meadow & Brook (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'woodland-brook-decal',
    world: 'woodland-camp',
    name: { en: 'Meadow & Brook', de: 'Wiese & Waldbach' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_BROOK_PALETTE,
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
        // Winding woodland brook ribbon across meadow
        {
          kind: 'poly',
          points: [
            pt(marginX, yMin + h * 0.54),
            pt(marginX + usableW * 0.3, yMin + h * 0.36),
            pt(marginX + usableW * 0.68, yMin + h * 0.62),
            pt(marginX + usableW, yMin + h * 0.44),
            pt(marginX + usableW, yMin + h * 0.78),
            pt(marginX + usableW * 0.68, yMin + h * 0.94),
            pt(marginX + usableW * 0.3, yMin + h * 0.68),
            pt(marginX, yMin + h * 0.86),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm firelight glow around campfire ring
        {
          kind: 'circle',
          cx: round2(cx - usableW * 0.16),
          cy: round2(yMin + h * 0.24),
          r: 8.6,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.28,
        },
        // Cozy stone campfire ring in meadow clearing
        {
          kind: 'circle',
          cx: round2(cx - usableW * 0.16),
          cy: round2(yMin + h * 0.24),
          r: 6.5,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - usableW * 0.16),
          cy: round2(yMin + h * 0.24),
          r: 3.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Stepping stones across the brook
        {
          kind: 'circle',
          cx: round2(cx + usableW * 0.1),
          cy: round2(yMin + h * 0.64),
          r: 3.4,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + usableW * 0.16),
          cy: round2(yMin + h * 0.72),
          r: 3.0,
          role: 'accent',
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

  // 8. Curious Fox (Closed-Base A-Frame Standee)
  {
    id: 'woodland-fox-standee',
    world: 'woodland-camp',
    name: { en: 'Curious Fox', de: 'Schlauer Fuchs' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_FOX_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.23, H * 0.18));
      const headY = round2(H * 0.68);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Chunky curled bushy tail peeking out to the right with fluffy cream tip
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.1, H * 0.24),
            pt(cx + W * 0.34, H * 0.42),
            pt(cx + W * 0.41, H * 0.27),
            pt(cx + W * 0.32, H * 0.13),
            pt(cx + W * 0.14, H * 0.14),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.27, H * 0.37),
            pt(cx + W * 0.38, H * 0.41),
            pt(cx + W * 0.41, H * 0.28),
            pt(cx + W * 0.31, H * 0.29),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Russet fox body & fluffy cream chest
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.02, H * 0.33, W * 0.25, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.02, H * 0.35, W * 0.15, H * 0.15, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Attached front fox legs & dainty paws grounded on shadow
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.11),
          w: round2(W * 0.115),
          h: round2(H * 0.22),
          rx: 1.1,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.11),
          w: round2(W * 0.115),
          h: round2(H * 0.22),
          rx: 1.1,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cute front paws with warm darker tips
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.145, H * 0.11, W * 0.075, H * 0.042, 10),
          role: 'primary',
          shade: -0.22,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.105, H * 0.11, W * 0.075, H * 0.042, 10),
          role: 'primary',
          shade: -0.22,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Scout neckerchief with fluffy knot & golden scout badge
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.23, H * 0.53),
            pt(cx + W * 0.21, H * 0.53),
            pt(cx - W * 0.01, H * 0.38),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.01),
          cy: round2(H * 0.49),
          r: round2(W * 0.055),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.01),
          cy: round2(H * 0.44),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Pointy fox ears with cream inner ear tufts
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.75),
            pt(cx - W * 0.18, H * 0.94),
            pt(cx - W * 0.04, H * 0.79),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.21, H * 0.78),
            pt(cx - W * 0.17, H * 0.89),
            pt(cx - W * 0.09, H * 0.8),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.04, H * 0.79),
            pt(cx + W * 0.18, H * 0.94),
            pt(cx + W * 0.25, H * 0.75),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.09, H * 0.8),
            pt(cx + W * 0.17, H * 0.89),
            pt(cx + W * 0.21, H * 0.78),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Broad cozy fox head with fluffy cream cheek markings
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY, headR * 1.08, headR * 0.94, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - headR * 1.0, headY - headR * 0.06),
            pt(cx - headR * 0.32, headY - headR * 0.16),
            pt(cx, headY - headR * 0.78),
            pt(cx - headR * 0.75, headY - headR * 0.58),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + headR * 1.0, headY - headR * 0.06),
            pt(cx + headR * 0.75, headY - headR * 0.58),
            pt(cx, headY - headR * 0.78),
            pt(cx + headR * 0.32, headY - headR * 0.16),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Pupiled sparkling eyes, rosy cheeks & friendly fox snout/smile
        ...characterFacePrimitives(cx, headY - headR * 0.03, headR * 0.92, {
          eyeRole: 'roof',
          scleraRole: 'trim',
          cheekRole: 'primary',
          mouthRole: 'roof',
          snoutRole: 'secondary',
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Russet fox back torso
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.26, H * 0.23, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Pointy fox ears & back of head
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.75),
            pt(cx - W * 0.18, H * 0.94),
            pt(cx - W * 0.04, H * 0.79),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.04, H * 0.79),
            pt(cx + W * 0.18, H * 0.94),
            pt(cx + W * 0.25, H * 0.75),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY, headR * 1.05, headR * 0.92, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Neckerchief band & scarf knot at back of neck
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.49),
          w: round2(W * 0.4),
          h: round2(H * 0.06),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.52),
          r: round2(W * 0.055),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Sweeping bushy white-tipped fox tail across lower back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.34),
            pt(cx + W * 0.24, H * 0.38),
            pt(cx + W * 0.35, H * 0.22),
            pt(cx + W * 0.16, H * 0.1),
            pt(cx - W * 0.24, H * 0.12),
            pt(cx - W * 0.2, H * 0.24),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.12, H * 0.34),
            pt(cx + W * 0.28, H * 0.36),
            pt(cx + W * 0.35, H * 0.22),
            pt(cx + W * 0.22, H * 0.17),
          ],
          role: 'secondary',
          stroke: 'detail',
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

  // 9. Trail Scout (Closed-Base A-Frame Standee)
  {
    id: 'woodland-camper-standee',
    world: 'woodland-camp',
    name: { en: 'Trail Scout', de: 'Waldforscher' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_SCOUT_PALETTE,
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
        // Legs & sturdy hiking boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.14),
          w: round2(W * 0.11),
          h: round2(H * 0.12),
          rx: 0.8,
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.14),
          w: round2(W * 0.11),
          h: round2(H * 0.12),
          rx: 0.8,
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.09),
          w: round2(W * 0.15),
          h: round2(H * 0.075),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.15),
          h: round2(H * 0.075),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Khaki hiking shorts with center leg split
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.22),
          w: round2(W * 0.42),
          h: round2(H * 0.13),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.22), pt(cx, H * 0.31)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Backpack straps peeking behind trail jacket shoulders
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.34),
          w: round2(W * 0.48),
          h: round2(H * 0.21),
          rx: 1.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Trail jacket torso with pocket & scout badge
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.32),
          w: round2(W * 0.44),
          h: round2(H * 0.23),
          rx: 1.8,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.32), pt(cx, H * 0.54)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.1),
          cy: round2(H * 0.46),
          r: round2(W * 0.042),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Wooden walking stick planted on ground, gripped by left hand
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.33, H * 0.1), pt(cx - W * 0.33, H * 0.64)],
          role: 'roof',
          fixedHex: '#b8845e',
          stroke: 'major',
        },
        // Left jacket sleeve & hand gripping walking stick
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.52),
            pt(cx - W * 0.34, H * 0.44),
            pt(cx - W * 0.31, H * 0.35),
            pt(cx - W * 0.19, H * 0.41),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.33),
          cy: round2(H * 0.39),
          r: round2(W * 0.055),
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        // Right jacket sleeve & hand holding glowing camp lantern
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.52),
            pt(cx + W * 0.34, H * 0.45),
            pt(cx + W * 0.3, H * 0.37),
            pt(cx + W * 0.19, H * 0.41),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm glowing lantern halo (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: round2(cx + W * 0.31),
          cy: round2(H * 0.29),
          r: round2(W * 0.14),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Camp lantern hanging cleanly from right hand
        {
          kind: 'rect',
          x: round2(cx + W * 0.22),
          y: round2(H * 0.22),
          w: round2(W * 0.18),
          h: round2(H * 0.14),
          rx: 1.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.2),
          y: round2(H * 0.35),
          w: round2(W * 0.22),
          h: round2(H * 0.036),
          rx: 0.7,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.31),
          cy: round2(H * 0.4),
          r: round2(W * 0.055),
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm curly hair framing temples under sun hat (fixedHex!)
        {
          kind: 'circle',
          cx: round2(cx - headR * 0.88),
          cy: round2(headY + headR * 0.12),
          r: round2(headR * 0.42),
          role: 'roof',
          fixedHex: '#c69168',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + headR * 0.88),
          cy: round2(headY + headR * 0.12),
          r: round2(headR * 0.42),
          role: 'roof',
          fixedHex: '#c69168',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly warm face (fixedHex warm skin!)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        // Curly bangs peeking under sun hat brim
        {
          kind: 'poly',
          points: [
            pt(cx - headR * 0.88, headY + headR * 0.38),
            pt(cx - headR * 0.35, headY + headR * 0.8),
            pt(cx, headY + headR * 0.56),
            pt(cx + headR * 0.35, headY + headR * 0.8),
            pt(cx + headR * 0.88, headY + headR * 0.38),
            pt(cx + headR * 0.7, headY + headR * 0.92),
            pt(cx - headR * 0.7, headY + headR * 0.92),
          ],
          role: 'roof',
          fixedHex: '#c69168',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, headY - headR * 0.08, headR * 0.9, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'round',
        }),
        // Wide explorer sun hat with hatband safely inside top bridge
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.81, W * 0.33, H * 0.055, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.8),
          w: round2(W * 0.38),
          h: round2(H * 0.14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.81),
          w: round2(W * 0.36),
          h: round2(H * 0.036),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Back of legs & hiking boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.14),
          w: round2(W * 0.11),
          h: round2(H * 0.12),
          rx: 0.8,
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.14),
          w: round2(W * 0.11),
          h: round2(H * 0.12),
          rx: 0.8,
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.09),
          w: round2(W * 0.15),
          h: round2(H * 0.075),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.15),
          h: round2(H * 0.075),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of hiking shorts & trail jacket sleeves
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.22),
          w: round2(W * 0.42),
          h: round2(H * 0.13),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: round2(H * 0.36),
          w: round2(W * 0.56),
          h: round2(H * 0.17),
          rx: 1.6,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Explorer backpack with rolled bedroll & pocket
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.54),
          w: round2(W * 0.42),
          h: round2(H * 0.075),
          rx: 1.4,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.28),
          w: round2(W * 0.48),
          h: round2(H * 0.28),
          rx: 2.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.31),
          w: round2(W * 0.36),
          h: round2(H * 0.12),
          rx: 1.4,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Back of curly hair beneath explorer sun hat (fixedHex!)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: round2(headR * 1.04),
          role: 'roof',
          fixedHex: '#c69168',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of explorer sun hat & band
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.81, W * 0.33, H * 0.055, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.8),
          w: round2(W * 0.38),
          h: round2(H * 0.14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.81),
          w: round2(W * 0.36),
          h: round2(H * 0.036),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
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

  // 10. Berry Bear (Core Closed-Base A-Frame Standee)
  {
    id: 'woodland-bear-standee',
    world: 'woodland-camp',
    name: { en: 'Berry Bear', de: 'Beerenbär' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_BEAR_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.24, H * 0.2));
      const headY = round2(H * 0.71);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Chunky round bear torso & feet
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.32, H * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Creamy oval bear belly patch
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.32, W * 0.2, H * 0.16, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Sturdy rounded bear paws
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.16, H * 0.11, W * 0.1, H * 0.055, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.16, H * 0.11, W * 0.1, H * 0.055, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cozy berry-red woodland neckerchief tied at collar
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.54),
            pt(cx + W * 0.24, H * 0.54),
            pt(cx, H * 0.41),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Curved left bear arm & paw resting warmly on belly
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.28, H * 0.47),
            pt(cx - W * 0.18, H * 0.46),
            pt(cx - W * 0.14, H * 0.31),
            pt(cx - W * 0.27, H * 0.3),
            pt(cx - W * 0.35, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.33),
          r: round2(W * 0.06),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Woven wicker berry basket tucked on right hip with arched handle
        {
          kind: 'polyline',
          points: [
            pt(cx + W * 0.12, H * 0.36),
            pt(cx + W * 0.22, H * 0.46),
            pt(cx + W * 0.32, H * 0.36),
          ],
          role: 'accent',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.08, H * 0.36),
            pt(cx + W * 0.36, H * 0.36),
            pt(cx + W * 0.32, H * 0.21),
            pt(cx + W * 0.12, H * 0.21),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.1, H * 0.285), pt(cx + W * 0.34, H * 0.285)],
          role: 'primary',
          stroke: 'detail',
        },
        // Basket berries & forest leaves brimming over top
        {
          kind: 'circle',
          cx: round2(cx + W * 0.16),
          cy: round2(H * 0.39),
          r: round2(W * 0.05),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.25),
          cy: round2(H * 0.4),
          r: round2(W * 0.055),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.31, H * 0.39, W * 0.055, H * 0.03, 8),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Curved right bear arm & paw clasping the berry basket securely
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.49),
            pt(cx + W * 0.35, H * 0.46),
            pt(cx + W * 0.35, H * 0.32),
            pt(cx + W * 0.24, H * 0.31),
            pt(cx + W * 0.21, H * 0.41),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.26),
          cy: round2(H * 0.34),
          r: round2(W * 0.06),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Round woodland bear ears with creamy inner ear pads
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.87),
          r: round2(W * 0.095),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.87),
          r: round2(W * 0.05),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.87),
          r: round2(W * 0.095),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.87),
          r: round2(W * 0.05),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Friendly round bear head & snout face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...characterFacePrimitives(cx, headY, headR * 0.92, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'primary',
          snoutRole: 'secondary',
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Warm cinnamon bear back & round ears
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.35, W * 0.32, H * 0.25, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.87),
          r: round2(W * 0.09),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.87),
          r: round2(W * 0.09),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Neckerchief band & knot on back of neck
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.51),
          w: round2(W * 0.44),
          h: round2(H * 0.065),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.54),
          r: round2(W * 0.055),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Fluffy round bear pom-pom tail at lower back
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.22),
          r: round2(W * 0.115),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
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

  // 11. Spotted Fawn (Core Closed-Base A-Frame Standee)
  {
    id: 'woodland-deer-standee',
    world: 'woodland-camp',
    name: { en: 'Spotted Fawn', de: 'Rehkitz' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 27, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_DEER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.22, H * 0.18));
      const headY = round2(H * 0.69);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Gentle fawn torso & slender legs
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.26, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Slender fawn legs & dainty hooves (with subtle hind-leg hints)
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.115),
          w: round2(W * 0.09),
          h: round2(H * 0.15),
          rx: 0.9,
          role: 'primary',
          shade: -0.08,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.11),
          w: round2(W * 0.09),
          h: round2(H * 0.042),
          rx: 0.7,
          role: 'primary',
          shade: -0.26,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.17),
          y: round2(H * 0.115),
          w: round2(W * 0.09),
          h: round2(H * 0.15),
          rx: 0.9,
          role: 'primary',
          shade: -0.08,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.17),
          y: round2(H * 0.11),
          w: round2(W * 0.09),
          h: round2(H * 0.042),
          rx: 0.7,
          role: 'primary',
          shade: -0.26,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.095),
          w: round2(W * 0.11),
          h: round2(H * 0.19),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.07),
          y: round2(H * 0.095),
          w: round2(W * 0.11),
          h: round2(H * 0.19),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Dainty dark-amber fawn hooves
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.09),
          w: round2(W * 0.11),
          h: round2(H * 0.05),
          rx: 0.8,
          role: 'primary',
          shade: -0.28,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.07),
          y: round2(H * 0.09),
          w: round2(W * 0.11),
          h: round2(H * 0.05),
          rx: 0.8,
          role: 'primary',
          shade: -0.28,
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft creamy fawn chest patch
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.38, W * 0.15, H * 0.13, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Signature speckled cream fawn spots on sides
        ...[
          [-0.17, 0.35, 0.042],
          [0.17, 0.35, 0.042],
          [-0.14, 0.26, 0.036],
          [0.14, 0.26, 0.036],
        ].map(
          ([dx, yf, rf]): ArtPrimitive => ({
            kind: 'circle',
            cx: round2(cx + W * dx!),
            cy: round2(H * yf!),
            r: round2(W * rf!),
            role: 'secondary',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Leafy woodland vine collar with meadow blossom
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.11, H * 0.51, W * 0.095, H * 0.042, 8),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.11, H * 0.51, W * 0.095, H * 0.042, 8),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.5),
          r: round2(W * 0.055),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Leaf-shaped deer ears safely framed inside top warm-cream sticker halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.78),
            pt(cx - W * 0.28, H * 0.93),
            pt(cx - W * 0.29, H * 0.77),
            pt(cx - W * 0.14, H * 0.72),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.1, H * 0.78),
            pt(cx + W * 0.28, H * 0.93),
            pt(cx + W * 0.29, H * 0.77),
            pt(cx + W * 0.14, H * 0.72),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rosy inner deer ear pads
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.2, H * 0.82, W * 0.055, H * 0.032, 8),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.2, H * 0.82, W * 0.055, H * 0.032, 8),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Sweet fawn head with big warm eyes & dappled brow spots
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.06),
          cy: round2(H * 0.81),
          r: round2(W * 0.028),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.06),
          cy: round2(H * 0.81),
          r: round2(W * 0.028),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        ...characterFacePrimitives(cx, headY - headR * 0.06, headR * 0.92, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'primary',
          snoutRole: 'secondary',
          mouthStyle: 'snout',
          eyeStyle: 'wide',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Spotted fawn back & hindquarters
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.27, H * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Symmetrical dappled fawn spots down back
        ...[
          [-0.12, 0.45, 0.042],
          [0.12, 0.45, 0.042],
          [-0.15, 0.35, 0.044],
          [0.0, 0.39, 0.038],
          [0.15, 0.35, 0.044],
          [-0.1, 0.26, 0.038],
          [0.1, 0.26, 0.038],
        ].map(
          ([dx, yf, rf]): ArtPrimitive => ({
            kind: 'circle',
            cx: round2(cx + W * dx!),
            cy: round2(H * yf!),
            r: round2(W * rf!),
            role: 'secondary',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Back of big fawn ears & head
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.78),
            pt(cx - W * 0.28, H * 0.93),
            pt(cx - W * 0.28, H * 0.77),
            pt(cx - W * 0.14, H * 0.72),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.1, H * 0.78),
            pt(cx + W * 0.28, H * 0.93),
            pt(cx + W * 0.28, H * 0.77),
            pt(cx + W * 0.14, H * 0.72),
          ],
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
        // Leafy collar ribbon across back of neck
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.51),
          w: round2(W * 0.36),
          h: round2(H * 0.055),
          rx: 1.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy white-cream fawn tail tuft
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
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.92, 0.88),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },

  // 12. Lantern Raccoon (Bonus Closed-Base A-Frame Standee)
  {
    id: 'woodland-raccoon-standee',
    world: 'woodland-camp',
    name: { en: 'Lantern Raccoon', de: 'Waschbär' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: WOODLAND_RACCOON_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.24, H * 0.195));
      const headY = round2(H * 0.7);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Bushy striped raccoon tail curling around right side
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.27, H * 0.29, W * 0.16, H * 0.17, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Dark slate tail rings on side tail
        {
          kind: 'rect',
          x: round2(cx + W * 0.18),
          y: round2(H * 0.34),
          w: round2(W * 0.19),
          h: round2(H * 0.048),
          rx: 0.7,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.18),
          y: round2(H * 0.22),
          w: round2(W * 0.19),
          h: round2(H * 0.048),
          rx: 0.7,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Plump silver-ash raccoon torso & soft cream belly
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.03, H * 0.34, W * 0.27, H * 0.23, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.03, H * 0.32, W * 0.17, H * 0.15, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Seated raccoon feet grounded on shadow
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.12, W * 0.095, H * 0.052, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.11, H * 0.12, W * 0.095, H * 0.052, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Glowing camp lantern held cleanly by left raccoon arm & paw (with B&W-safe warm glow halo)
        {
          kind: 'circle',
          cx: round2(cx - W * 0.24),
          cy: round2(H * 0.34),
          r: round2(W * 0.135),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.3, H * 0.42),
            pt(cx - W * 0.24, H * 0.48),
            pt(cx - W * 0.18, H * 0.42),
          ],
          role: 'roof',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.33),
          y: round2(H * 0.26),
          w: round2(W * 0.18),
          h: round2(H * 0.16),
          rx: 1.3,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.35),
          y: round2(H * 0.41),
          w: round2(W * 0.22),
          h: round2(H * 0.04),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left raccoon arm & nimble paw gripping lantern bail handle
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.15, H * 0.51),
            pt(cx - W * 0.28, H * 0.51),
            pt(cx - W * 0.3, H * 0.43),
            pt(cx - W * 0.19, H * 0.43),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.24),
          cy: round2(H * 0.46),
          r: round2(W * 0.055),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Right raccoon arm & paw resting warmly across belly
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.12, H * 0.49),
            pt(cx + W * 0.24, H * 0.45),
            pt(cx + W * 0.2, H * 0.32),
            pt(cx + W * 0.09, H * 0.34),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.12),
          cy: round2(H * 0.34),
          r: round2(W * 0.052),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Pointed fur-trimmed raccoon ears safely inside top sticker halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.77),
            pt(cx - W * 0.18, H * 0.94),
            pt(cx - W * 0.05, H * 0.81),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.05, H * 0.81),
            pt(cx + W * 0.18, H * 0.94),
            pt(cx + W * 0.24, H * 0.77),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Broad cozy raccoon head
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY, headR * 1.08, headR * 0.94, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Classic two-lobed bandit eye-mask across cheeks & eyes
        {
          kind: 'poly',
          points: [
            pt(cx - headR * 0.98, headY + headR * 0.28),
            pt(cx - headR * 0.25, headY + headR * 0.36),
            pt(cx, headY + headR * 0.06),
            pt(cx + headR * 0.25, headY + headR * 0.36),
            pt(cx + headR * 0.98, headY + headR * 0.28),
            pt(cx + headR * 0.9, headY - headR * 0.24),
            pt(cx + headR * 0.22, headY - headR * 0.22),
            pt(cx, headY - headR * 0.04),
            pt(cx - headR * 0.22, headY - headR * 0.22),
            pt(cx - headR * 0.9, headY - headR * 0.24),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Expressive raccoon eyes, rosy cheeks & cream snout muzzle
        ...characterFacePrimitives(cx, headY - headR * 0.02, headR * 0.9, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'secondary',
          snoutRole: 'trim',
          snoutHex: '#f7f3eb',
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Raccoon silver-ash back & pointed ears
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.29, H * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.77),
            pt(cx - W * 0.18, H * 0.94),
            pt(cx - W * 0.05, H * 0.81),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.05, H * 0.81),
            pt(cx + W * 0.18, H * 0.94),
            pt(cx + W * 0.24, H * 0.77),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY, headR * 1.05, headR * 0.92, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sweeping signature ringed raccoon tail across back panel
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.34),
            pt(cx + W * 0.26, H * 0.38),
            pt(cx + W * 0.34, H * 0.2),
            pt(cx + W * 0.14, H * 0.1),
            pt(cx - W * 0.22, H * 0.12),
            pt(cx - W * 0.18, H * 0.24),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Classic alternating slate-gray raccoon tail rings
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.14, H * 0.27, W * 0.12, H * 0.045, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.02, H * 0.19, W * 0.13, H * 0.045, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.12, H * 0.16, W * 0.085, H * 0.04, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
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
