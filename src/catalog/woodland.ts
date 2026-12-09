/**
 * Foldorio CC0-1.0 Catalog — World 2: Woodland Camp (Waldlager)
 * 9 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  gableHouse,
  layeredConifer,
  ovalPolygon,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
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
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Two sturdy cedar trunks at the base
        {
          kind: 'rect',
          x: round2(W * 0.22),
          y: 0.5,
          w: round2(W * 0.14),
          h: round2(H * 0.28),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.64),
          y: 0.5,
          w: round2(W * 0.14),
          h: round2(H * 0.28),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Broad scalloped pine tiers
        {
          kind: 'poly',
          points: [
            pt(W * 0.08, H * 0.24),
            pt(W * 0.5, H * 0.66),
            pt(W * 0.92, H * 0.24),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft bough cast shadow under upper tier
        {
          kind: 'poly',
          points: [
            pt(W * 0.2, H * 0.46),
            pt(W * 0.5, H * 0.54),
            pt(W * 0.8, H * 0.46),
            pt(W * 0.5, H * 0.4),
          ],
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.16, H * 0.52),
            pt(W * 0.5, H * 0.94),
            pt(W * 0.84, H * 0.52),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit upper pine crown glint
        {
          kind: 'poly',
          points: [
            pt(W * 0.34, H * 0.68),
            pt(W * 0.5, H * 0.88),
            pt(W * 0.62, H * 0.68),
          ],
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
          smooth: true,
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(W * 0.35),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.5, D * 0.32)),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.68),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.0, D * 0.28)),
          role: 'foliage',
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
      const art: ArtPrimitive[] = [
        // Rustic top handrail
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 4.8),
          w: round2(W - 3),
          h: 3.4,
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...timberPlanks(2, 2, W - 4, H - 7.5, 3, 'secondary'),
        // Vertical log railing posts
        {
          kind: 'rect',
          x: round2(W * 0.2),
          y: 2,
          w: 3.4,
          h: round2(H - 4),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.5 - 1.7),
          y: 2,
          w: 3.4,
          h: round2(H - 4),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.8 - 3.4),
          y: 2,
          w: 3.4,
          h: round2(H - 4),
          rx: 0.8,
          role: 'roof',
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
      const owlCenter = vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.44);
      const wingArt: ArtPrimitive[] = [
        // Writable wooden trail sign plaque
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.28),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly round woodland owl perched above
        {
          kind: 'circle',
          cx: owlCenter.x,
          cy: owlCenter.y,
          r: 3.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(owlCenter.x - 1.2),
          cy: round2(owlCenter.y + 0.6),
          r: 1.0,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(owlCenter.x + 1.2),
          cy: round2(owlCenter.y + 0.6),
          r: 1.0,
          role: 'accent',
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
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Chunky curled bushy tail peeking out to the right
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.26, H * 0.26, W * 0.19, H * 0.18, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fluffy cream tail tip
        {
          kind: 'circle',
          cx: round2(cx + W * 0.33),
          cy: round2(H * 0.31),
          r: round2(W * 0.08),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.85,
        },
        // Soft cream chest & body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.3, W * 0.25, H * 0.22, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Scout neckerchief
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.52),
            pt(cx + W * 0.22, H * 0.52),
            pt(cx, H * 0.36),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Pointy fox ears
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.26, H * 0.74),
            pt(cx - W * 0.18, H * 0.94),
            pt(cx - W * 0.04, H * 0.78),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.04, H * 0.78),
            pt(cx + W * 0.18, H * 0.94),
            pt(cx + W * 0.26, H * 0.74),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fox face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.67),
          r: round2(W * 0.24),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft cream cheek tufts & snout highlight
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.62, W * 0.16, H * 0.08, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.75,
          smooth: true,
        },
        // Warm rosy fox cheeks
        {
          kind: 'circle',
          cx: round2(cx - 3.2),
          cy: round2(H * 0.64),
          r: 1.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.42,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.2),
          cy: round2(H * 0.64),
          r: 1.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.42,
        },
        // Bright curious eyes & tiny button nose
        {
          kind: 'circle',
          cx: round2(cx - 2.2),
          cy: round2(H * 0.7),
          r: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.2),
          cy: round2(H * 0.7),
          r: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.63),
          r: 0.85,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.28, H * 0.25, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.24, W * 0.16, H * 0.12, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.9, 0.9),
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
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Trail jacket
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: 3,
          w: round2(W * 0.56),
          h: round2(H * 0.42),
          rx: 2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glowing lantern halo
        {
          kind: 'circle',
          cx: round2(cx + W * 0.26),
          cy: round2(H * 0.34),
          r: round2(W * 0.16),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Glowing camp lantern held on left side
        {
          kind: 'rect',
          x: round2(cx + W * 0.16),
          y: round2(H * 0.24),
          w: round2(W * 0.2),
          h: round2(H * 0.2),
          rx: 1.5,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.66),
          r: round2(W * 0.21),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft rosy scout cheeks & cheerful eyes
        {
          kind: 'circle',
          cx: round2(cx - 2.6),
          cy: round2(H * 0.62),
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
          cy: round2(H * 0.62),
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
        // Wide explorer sun hat
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.82, W * 0.34, 2.2, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.81),
          w: round2(W * 0.4),
          h: round2(H * 0.14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        // Explorer backpack on back panel
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.22),
          w: round2(W * 0.52),
          h: round2(H * 0.36),
          rx: 2.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.26),
          w: round2(W * 0.4),
          h: round2(H * 0.14),
          rx: 1.5,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.9, 0.88),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },
];
