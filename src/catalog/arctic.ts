/**
 * Foldorio CC0-1.0 Catalog — World 8: Arctic Ice Cove (Polarwelt)
 * 9 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  brickCourses,
  domeCrest,
  ovalPolygon,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  scallopWave,
  starPolygon,
  vFoldWingBowProfile,
  vFoldWingPt,
} from './primitives.ts';

const ARCTIC_GLACIER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a4cce0',   // Polar glacier ice blue
  secondary: '#cfe6f2', // Sunlit ice facet
  roof: '#c8bee2',      // Aurora twilight lavender
  foliage: '#9ed6c4',   // Shimmering aurora mint
  accent: '#f4df8a',    // Polar starlight gold
  trim: '#f7fafc',      // Crisp arctic snowdrift
};

const ARCTIC_IGLOO_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d4e6f2',   // Packed snow-block blue
  secondary: '#b4d2e6', // Ice block mortar shade
  roof: '#c8c0e0',      // Frost dome highlight
  foliage: '#a2d4c6',   // Aurora reflection mint
  accent: '#f5dc88',    // Warm hearth lantern glow
  trim: '#f8fafc',      // Bright igloo snow
};

const ARCTIC_FLOE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ecae0',   // Polar bay sea blue
  secondary: '#c8e2f0', // Drifting pack-ice edge
  roof: '#c8c0de',      // Twilight ice shimmer
  foliage: '#9ed4c4',   // Aurora water glint
  accent: '#f2dc8c',    // Sparkling ice crystal
  trim: '#f7fafc',      // Fresh snow floe shelf
};

const ARCTIC_CAVE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a8d0e4',   // Crystal cave glacier blue
  secondary: '#cde4f2', // Prismatic frost facet
  roof: '#c9c0e2',      // Lavender crystal glow
  foliage: '#9cd4c4',   // Sea-ice aurora mint
  accent: '#f4de8c',    // Glowing crystal star
  trim: '#f8fafc',      // Snow arch rim
};

const ARCTIC_BRIDGE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b6d6e8',   // Carved glacier ice span
  secondary: '#d4e8f4', // Frosted ice block sheen
  roof: '#c9c2e0',      // Arctic twilight rim
  foliage: '#a0d4c4',   // Aurora rail glow
  accent: '#f4dc8a',    // Ice crystal lantern posts
  trim: '#f8fafc',      // Snowdrift bridge trim
};

const ARCTIC_AURORA_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b4d0e6',   // Crisp polar sky
  secondary: '#d2e4f2', // Starlit mist
  roof: '#cabce2',      // Aurora violet ribbon
  foliage: '#9cd6c4',   // Aurora mint curtain
  accent: '#f6e08c',    // North Star gold
  trim: '#f8fafc',      // Sparkling frost white
};

const ARCTIC_SEA_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ecae0',   // Icy arctic cove water
  secondary: '#cde4f2', // Floating ice floe sheen
  roof: '#cabee0',      // Polar dusk reflection
  foliage: '#a2d6c6',   // Aurora bay shimmer
  accent: '#f4de8c',    // Frost star sparkle
  trim: '#f8fafc',      // Fresh coastal snowdrift
};

const ARCTIC_BEAR_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8e6f0',   // Soft polar snow shadow
  secondary: '#c2d8e8', // Cute bear paws & snout
  roof: '#e2a8b2',      // Cozy rose ear-tint
  foliage: '#9ed4c4',   // Knitted aurora-mint scarf
  accent: '#f4dc8a',    // Golden scarf star charm
  trim: '#f8fafc',      // Fluffy polar bear fur
};

const ARCTIC_PENGUIN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9cb0c6',   // Soft matte gouache slate coat
  secondary: '#b8cae0', // Waddling penguin flippers
  roof: '#e6a4a4',      // Cozy berry earmuffs
  foliage: '#a2d4c4',   // Polar ice patch base
  accent: '#f2c87e',    // Sunny golden beak & feet
  trim: '#f8fafc',      // Bright penguin belly
};

function buildGlacierWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  const starPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.17, 0.71);
  return [
    // Luminous polar aurora glow wash behind upper glacier ribbon
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.47),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.45),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.68),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.7),
      ],
      role: 'roof',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.3,
      smooth: true,
    },
    // Shimmering aurora mint ribbon across upper glacier slope
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.52),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.5),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.66),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.68),
      ],
      role: 'foliage',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Crystalline glacier facet terrace along lower wing
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.36),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.34),
      ],
      role: 'secondary',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Fresh snow ledge accent
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.24),
      ],
      role: 'trim',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Starlight soft glow behind polar star
    {
      kind: 'circle',
      cx: starPt.x,
      cy: starPt.y,
      r: round2(Math.min(3.0, wingLen * 0.11)),
      role: 'accent',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.2,
      opacity: 0.3,
    },
    // Polar starlight sparkle
    {
      kind: 'poly',
      points: starPolygon(starPt.x, starPt.y, 2.8, 1.3),
      role: 'accent',
      stroke: 'major',
      bwFill: 'white',
    },
  ];
}

export const ARCTIC_RECIPES: readonly CatalogRecipe[] = [
  // 1. Aurora Glacier Peak (Starter Centerpiece V-Fold)
  {
    id: 'arctic-glacier-vfold',
    world: 'arctic-cove',
    name: { en: 'Aurora Glacier Peak', de: 'Eisgipfel' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_GLACIER_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.06);
      const wingArt = buildGlacierWingArt(wingLen, ridgeLen, beta);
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

  // 2. Cozy Ice Igloo (Starter Parallel-Stage Prop)
  {
    id: 'arctic-igloo-stage',
    world: 'arctic-cove',
    name: { en: 'Cozy Ice Igloo', de: 'Iglu' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_IGLOO_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Sunlit frost dome highlight along upper igloo
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.84, W * 0.32, H * 0.09, 12),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.42,
          smooth: true,
        },
        // Packed snow-block courses across igloo dome
        ...brickCourses(1.5, 2, W - 3, H - 4, 5, 5, 'secondary'),
        // Outer snow-block doorway tunnel arch
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.44),
          h: round2(H * 0.54),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft warm hearth lantern halo spilling around doorway
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.38),
          h: round2(H * 0.46),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Warm glowing lantern entrance inside tunnel
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.28),
          h: round2(H * 0.38),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sparkling frost star above doorway
        {
          kind: 'poly',
          points: starPolygon(W * 0.5, H * 0.76, 3.0, 1.4),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.34, Math.max(2.8, D * 0.3), 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: domeCrest(W, H, crestH, 0.72, 6),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 3. Drifting Ice Ridge (Starter Parallel-Stage Prop, hosts children)
  {
    id: 'arctic-floe-ridge',
    world: 'arctic-cove',
    name: { en: 'Drifting Ice Ridge', de: 'Eisscholle' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 44, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_FLOE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Layered drifting glacier ice slab
        {
          kind: 'poly',
          points: [
            pt(W * 0.08, H * 0.16),
            pt(W * 0.28, H * 0.72),
            pt(W * 0.58, H * 0.54),
            pt(W * 0.92, H * 0.16),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Snow-crested right ice peak
        {
          kind: 'poly',
          points: [
            pt(W * 0.44, H * 0.24),
            pt(W * 0.72, H * 0.86),
            pt(W * 0.92, H * 0.24),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Polar water wave along floe waterline
        {
          kind: 'polyline',
          points: [
            pt(W * 0.06, H * 0.14),
            pt(W * 0.28, H * 0.22),
            pt(W * 0.5, H * 0.14),
            pt(W * 0.72, H * 0.22),
            pt(W * 0.94, H * 0.14),
          ],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        // Gleaming frost crystal gem
        {
          kind: 'poly',
          points: starPolygon(W * 0.34, H * 0.42, 3.0, 1.4),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.36, Math.max(2.8, D * 0.3), 10),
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

  // 4. Crystal Ice Arch (Mid-stage / Foreground V-Fold)
  {
    id: 'arctic-cave-vfold',
    world: 'arctic-cove',
    name: { en: 'Crystal Ice Arch', de: 'Eishöhle' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_CAVE_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const gemPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.34);
      const wingArt: ArtPrimitive[] = [
        // Crystalline arch facet rib
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.68, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.48),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Aurora-mint frost vein along arch crest
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.52),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.5),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.26),
          ],
          role: 'foliage',
          stroke: 'major',
        },
        // Sparkling ice crystal star inside cave
        {
          kind: 'poly',
          points: starPolygon(gemPt.x, gemPt.y, 3.2, 1.5),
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

  // 5. Glacier Crossing (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'arctic-ice-bridge',
    world: 'arctic-cove',
    name: { en: 'Glacier Crossing', de: 'Eisbrücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: ARCTIC_BRIDGE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        ...brickCourses(2, 2, W - 4, H - 6, 3, 5, 'secondary'),
        // Carved glacier arch opening
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.36),
          h: round2(H * 0.52),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Shimmering aurora-tinted ice top rail
        {
          kind: 'rect',
          x: 2,
          y: round2(H - 4.5),
          w: round2(W - 4),
          h: 3.0,
          rx: 1.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin starlit ice-crystal markers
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
      ];
      return {
        primitive: 'cross-bridge',
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Northern Lights Arc (Mounted Child Compact V-Fold Topper)
  {
    id: 'arctic-aurora-topper',
    world: 'arctic-cove',
    name: { en: 'Northern Lights Arc', de: 'Polarlicht' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 32, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: ARCTIC_AURORA_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const starPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.54);
      const wingArt: ArtPrimitive[] = [
        // Flowing aurora mint ribbon
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.14),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.34),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.36),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft lavender aurora companion arc
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.38),
          ],
          role: 'roof',
          stroke: 'major',
        },
        // North Star sparkle
        {
          kind: 'poly',
          points: starPolygon(starPt.x, starPt.y, 2.6, 1.2),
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

  // 7. Icy Bay & Snowdrift (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'arctic-sea-decal',
    world: 'arctic-cove',
    name: { en: 'Icy Bay & Snowdrift', de: 'Polarbucht & Schnee' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_SEA_PALETTE,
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
        // Wide icy polar bay oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.45, h * 0.42, 16),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Drifting snow-capped ice floe left
        {
          kind: 'poly',
          points: ovalPolygon(marginX + usableW * 0.2, yMin + h * 0.46, 14, h * 0.24, 10),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Drifting snow-capped ice floe right
        {
          kind: 'poly',
          points: ovalPolygon(stageW - marginX - usableW * 0.2, yMin + h * 0.56, 15, h * 0.24, 10),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Center floating ice stepping shelf
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.52, 16, h * 0.18, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Aurora water ripple shimmer
        {
          kind: 'polyline',
          points: [
            pt(cx - 22, yMin + h * 0.28),
            pt(cx, yMin + h * 0.22),
            pt(cx + 22, yMin + h * 0.28),
          ],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
        // Sparkling frost star on right floe
        {
          kind: 'poly',
          points: starPolygon(stageW - marginX - usableW * 0.2, yMin + h * 0.56, 4.4, 2.0),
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

  // 8. Polar Bear Cub (Closed-Base A-Frame Standee)
  {
    id: 'arctic-bear-standee',
    world: 'arctic-cove',
    name: { en: 'Polar Bear Cub', de: 'Eisbär' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_BEAR_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Sturdy polar bear paws at base
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.2, H * 0.14, W * 0.14, H * 0.08, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.2, H * 0.14, W * 0.14, H * 0.08, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy round polar bear cub body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.32, H * 0.24, 12),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft polar belly shadow wash
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.26, W * 0.22, H * 0.08, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.1,
          opacity: 0.34,
          smooth: true,
        },
        // Cozy knitted aurora-mint scarf
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.52),
          w: round2(W * 0.48),
          h: round2(H * 0.09),
          rx: 1.5,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Round bear ears with rosy inner tint
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.86),
          r: 2.4,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.86),
          r: 1.2,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.55,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.86),
          r: 2.4,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.86),
          r: 1.2,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.55,
        },
        // Friendly polar bear head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.23),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft rosy cub cheeks
        {
          kind: 'circle',
          cx: round2(cx - 3.4),
          cy: round2(H * 0.69),
          r: 1.2,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.45,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.4),
          cy: round2(H * 0.69),
          r: 1.2,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.45,
        },
        // Soft round snout & button nose
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.68, W * 0.11, H * 0.065, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.7),
          r: 0.85,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        // Cheerful eyes
        {
          kind: 'circle',
          cx: round2(cx - 2.2),
          cy: round2(H * 0.75),
          r: 0.9,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.2),
          cy: round2(H * 0.75),
          r: 0.9,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Golden star charm on scarf
        {
          kind: 'circle',
          cx: round2(cx + W * 0.12),
          cy: round2(H * 0.56),
          r: 1.5,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.32, H * 0.24, 12),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.24),
          r: 2.4,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.52),
          w: round2(W * 0.48),
          h: round2(H * 0.09),
          rx: 1.5,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.23),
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

  // 9. Waddling Penguin (Closed-Base A-Frame Standee)
  {
    id: 'arctic-penguin-standee',
    world: 'arctic-cove',
    name: { en: 'Waddling Penguin', de: 'Pinguin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_PENGUIN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Waddling golden webbed feet
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.18, H * 0.12, W * 0.14, H * 0.07, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.18, H * 0.12, W * 0.14, H * 0.07, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Outstretched penguin flippers
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.32, H * 0.44, W * 0.11, H * 0.16, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.32, H * 0.44, W * 0.11, H * 0.16, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft slate-blue penguin body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.44, W * 0.28, H * 0.3, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Snow-white belly oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.4, W * 0.18, H * 0.22, 12),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Round penguin head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.76),
          r: round2(W * 0.21),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cozy berry earmuffs
        {
          kind: 'circle',
          cx: round2(cx - W * 0.21),
          cy: round2(H * 0.77),
          r: 2.1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.21),
          cy: round2(H * 0.77),
          r: 2.1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rosy penguin cheeks
        {
          kind: 'circle',
          cx: round2(cx - 3.0),
          cy: round2(H * 0.73),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.46,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.0),
          cy: round2(H * 0.73),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.46,
        },
        // Friendly golden beak
        {
          kind: 'poly',
          points: [
            pt(cx - 2.4, H * 0.74),
            pt(cx + 2.4, H * 0.74),
            pt(cx, H * 0.67),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Bright friendly eyes
        {
          kind: 'circle',
          cx: round2(cx - 2.2),
          cy: round2(H * 0.79),
          r: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.2),
          cy: round2(H * 0.79),
          r: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.44, W * 0.28, H * 0.3, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.76),
          r: round2(W * 0.21),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.58),
          w: round2(W * 0.4),
          h: round2(H * 0.07),
          rx: 1.2,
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
];
