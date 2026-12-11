/**
 * Foldorio CC0-1.0 Catalog — World 8: Arctic Ice Cove (Polarwelt)
 * 12 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  brickCourses,
  bridgeRailingCrest,
  characterFacePrimitives,
  ovalPolygon,
  pt,
  round2,
  safeRidgeWidth,
  SKIN_CHESTNUT,
  standeeStickerBacking,
  starPolygon,
  taperedShoulderProfile,
  vFoldWingBowProfile,
  vFoldWingPt,
} from './primitives.ts';

const ARCTIC_HAIR_DARK = '#8d8582';
const ARCTIC_EYE_PUPIL = '#3c2e26';
const ARCTIC_EYE_SCLERA = '#fffdf9';
const ARCTIC_CHEEK_ROSY = '#f0a49e';
const ARCTIC_SMILE_WARM = '#6b3f36';
const ARCTIC_BEAR_SNOUT = '#e6eff5';
const ARCTIC_WHISKER_INK = '#6b5c52';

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

const ARCTIC_SEAL_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a8c2d6',   // Harbor seal silver-blue coat
  secondary: '#c8dce8', // Dappled seal belly & spots
  roof: '#e6a8b2',      // Rosy happy seal cheeks
  foliage: '#9ed6c4',   // Sparkling sea-ice patch base
  accent: '#f4dc8a',    // Frost starlight glint
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const ARCTIC_EXPLORER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e49c82',   // Warm expedition parka coral
  secondary: '#9ab8d4', // Insulated snow pants & goggles sky
  roof: '#e8a8b2',      // Rosy cheeks & scarf accent
  foliage: '#9cc8b6',   // Expedition pack & mittens mint
  accent: '#f4d680',    // Brass compass & field notebook gold
  trim: '#faf7f0',      // Warm cream sticker halo, fur & face
};

const ARCTIC_NARWHAL_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a2c4dc',   // Cheerful baby narwhal glacier-blue
  secondary: '#cce2f0', // Arctic dappled spots & sea spray
  roof: '#e8a8b6',      // Rosy narwhal cheeks
  foliage: '#9cd6c4',   // Polar aurora wave base
  accent: '#f4d47c',    // Spiraled golden narwhal tusk
  trim: '#faf7f0',      // Warm cream sticker halo & belly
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
      const iglooProfile = taperedShoulderProfile(W, H, 0.7, 0.58);
      const iglooInset = (W - iglooProfile.ridgeWidthMm) * 0.5;
      const riserArt: ArtPrimitive[] = [
        // Sunlit frost dome highlight along upper igloo
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.84, Math.min(W * 0.28, iglooProfile.ridgeWidthMm * 0.36), H * 0.08, 12),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.42,
          smooth: true,
        },
        // Packed snow-block courses across lower igloo wall + tapered upper dome courses
        ...brickCourses(1.5, 2, W - 3, H * 0.54, 3, 5, 'secondary'),
        ...brickCourses(iglooInset + 1.4, H * 0.58, W - 2 * (iglooInset + 1.4), H * 0.36, 2, 3, 'secondary'),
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
        ...iglooProfile,
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 3. Drifting Ice Ridge (Tier B Polish — Starter Parallel-Stage Prop, hosts children)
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
      const riserArt: ArtPrimitive[] = [
        // Deep icy polar sea reflection band beneath ice floe (B&W-safe)
        {
          kind: 'rect',
          x: 1.5,
          y: 0.8,
          w: round2(W - 3.0),
          h: round2(H * 0.16),
          rx: 0.8,
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.14,
          opacity: 0.26,
        },
        // Left faceted crystalline glacier peak (sunlit left plane + shaded right plane)
        {
          kind: 'poly',
          points: [
            pt(W * 0.06, H * 0.18),
            pt(W * 0.25, H * 0.78),
            pt(W * 0.44, H * 0.42),
            pt(W * 0.44, H * 0.18),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.25, H * 0.78),
            pt(W * 0.44, H * 0.42),
            pt(W * 0.34, H * 0.18),
            pt(W * 0.22, H * 0.46),
          ],
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Central tall geometric glacial crystal ridge spire
        {
          kind: 'poly',
          points: [
            pt(W * 0.3, H * 0.18),
            pt(W * 0.54, H * 0.92),
            pt(W * 0.76, H * 0.52),
            pt(W * 0.72, H * 0.18),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Shaded geometric right facet plane of central spire
        {
          kind: 'poly',
          points: [
            pt(W * 0.54, H * 0.92),
            pt(W * 0.76, H * 0.52),
            pt(W * 0.64, H * 0.18),
            pt(W * 0.5, H * 0.48),
          ],
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Crisp sunlit crystal facet edge line
        {
          kind: 'polyline',
          points: [pt(W * 0.54, H * 0.92), pt(W * 0.5, H * 0.48), pt(W * 0.38, H * 0.24)],
          role: 'trim',
          stroke: 'detail',
        },
        // Right terraced sea-ice ridge crystal
        {
          kind: 'poly',
          points: [
            pt(W * 0.64, H * 0.18),
            pt(W * 0.8, H * 0.7),
            pt(W * 0.94, H * 0.24),
            pt(W * 0.92, H * 0.18),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.8, H * 0.7), pt(W * 0.77, H * 0.24)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Soft translucent glacial crystal sheen wash across sunlit facets (B&W-safe)
        {
          kind: 'poly',
          points: [
            pt(W * 0.18, H * 0.54),
            pt(W * 0.52, H * 0.84),
            pt(W * 0.6, H * 0.68),
            pt(W * 0.26, H * 0.38),
          ],
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.42,
        },
        // Layered snowy sea-ice shelf ledges overhanging waterline
        {
          kind: 'poly',
          points: [
            pt(W * 0.05, H * 0.17),
            pt(W * 0.28, H * 0.27),
            pt(W * 0.54, H * 0.22),
            pt(W * 0.78, H * 0.29),
            pt(W * 0.95, H * 0.17),
            pt(W * 0.91, H * 0.11),
            pt(W * 0.09, H * 0.11),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft shadow along underside of snowdrift shelf (B&W-safe)
        {
          kind: 'polyline',
          points: [
            pt(W * 0.07, H * 0.12),
            pt(W * 0.3, H * 0.15),
            pt(W * 0.54, H * 0.11),
            pt(W * 0.78, H * 0.15),
            pt(W * 0.93, H * 0.12),
          ],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        // Polar sea water ripples below floe shelf
        {
          kind: 'polyline',
          points: [
            pt(W * 0.14, H * 0.06),
            pt(W * 0.34, H * 0.09),
            pt(W * 0.52, H * 0.05),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(W * 0.62, H * 0.08),
            pt(W * 0.78, H * 0.05),
            pt(W * 0.88, H * 0.08),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Soft crystalline glint halo & sparkling frost star (B&W-safe)
        {
          kind: 'circle',
          cx: round2(W * 0.47),
          cy: round2(H * 0.54),
          r: 3.4,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.32,
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.47, H * 0.54, 2.6, 1.15),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        // Faceted angular floating sea-ice floe deck
        {
          kind: 'poly',
          points: [
            pt(W * 0.08, D * 0.46),
            pt(W * 0.26, D * 0.84),
            pt(W * 0.68, D * 0.86),
            pt(W * 0.92, D * 0.54),
            pt(W * 0.78, D * 0.18),
            pt(W * 0.24, D * 0.16),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Glacial ice-shelf facet seam lines
        {
          kind: 'polyline',
          points: [pt(W * 0.26, D * 0.84), pt(W * 0.46, D * 0.46), pt(W * 0.78, D * 0.18)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.46, D * 0.46), pt(W * 0.92, D * 0.54)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Sparkling frost star on ice deck
        {
          kind: 'poly',
          points: starPolygon(W * 0.64, D * 0.56, 2.1, 0.95),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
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

  // 4. Crystal Ice Arch (Tier B Polish — Mid-stage / Foreground V-Fold)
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
      const s = Math.min(wingLen, ridgeLen) / 21;
      const wpt = (u: number, v: number) => vFoldWingPt(wingLen, ridgeLen, beta, u, v);
      const gemPt = wpt(0.19, 0.27);
      const upperStarPt = wpt(0.15, 0.68);
      const wingArt: ArtPrimitive[] = [
        // Soft aurora shimmer wash curving across upper glacier cave vault (B&W-safe)
        {
          kind: 'poly',
          points: [
            wpt(0.05, 0.5),
            wpt(0.4, 0.44),
            wpt(0.28, 0.64),
            wpt(0.05, 0.72),
          ],
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.34,
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            wpt(0.06, 0.62),
            wpt(0.28, 0.58),
            wpt(0.18, 0.76),
            wpt(0.05, 0.79),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.14,
          opacity: 0.28,
          smooth: true,
        },
        // Outer carved snow-and-ice cave arch keystone rim hugging the center fold
        {
          kind: 'poly',
          points: [
            wpt(0.05, 0.07),
            wpt(0.5, 0.07),
            wpt(0.42, 0.32),
            wpt(0.26, 0.48),
            wpt(0.05, 0.54),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Recessed prismatic glacial ice-cave chamber interior
        {
          kind: 'poly',
          points: [
            wpt(0.06, 0.08),
            wpt(0.38, 0.08),
            wpt(0.32, 0.28),
            wpt(0.19, 0.41),
            wpt(0.06, 0.45),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft glowing inner crystal luminescence inside cave entrance (B&W-safe)
        {
          kind: 'circle',
          cx: gemPt.x,
          cy: gemPt.y,
          r: round2(3.1 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Hanging crystal stalactite icicles under upper cave arch
        {
          kind: 'poly',
          points: [
            wpt(0.09, 0.44),
            wpt(0.16, 0.41),
            wpt(0.12, 0.34),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            wpt(0.19, 0.39),
            wpt(0.25, 0.35),
            wpt(0.21, 0.29),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Faceted crystal cluster jutting beside right cave flank
        {
          kind: 'poly',
          points: [
            wpt(0.46, 0.09),
            wpt(0.62, 0.09),
            wpt(0.56, 0.33),
            wpt(0.46, 0.38),
            wpt(0.41, 0.24),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [wpt(0.46, 0.38), wpt(0.51, 0.2), wpt(0.54, 0.09)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: [
            wpt(0.59, 0.09),
            wpt(0.75, 0.09),
            wpt(0.68, 0.23),
            wpt(0.57, 0.21),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Upper crystal crown facet above cave arch
        {
          kind: 'poly',
          points: [
            wpt(0.08, 0.56),
            wpt(0.26, 0.52),
            wpt(0.19, 0.66),
            wpt(0.08, 0.68),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Drifted snowy ledge along cave floor & snowy cornice over arch rim
        {
          kind: 'poly',
          points: [
            wpt(0.06, 0.05),
            wpt(0.76, 0.05),
            wpt(0.7, 0.11),
            wpt(0.38, 0.09),
            wpt(0.06, 0.11),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            wpt(0.06, 0.49),
            wpt(0.25, 0.44),
            wpt(0.4, 0.3),
            wpt(0.44, 0.35),
            wpt(0.27, 0.51),
            wpt(0.06, 0.56),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Glowing frost crystal star inside cave + polar sparkle above arch
        {
          kind: 'poly',
          points: starPolygon(gemPt.x, gemPt.y, 2.5 * s, 1.15 * s),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(upperStarPt.x, upperStarPt.y, 1.6 * s, 0.72 * s),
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

  // 5. Glacier Crossing (Tier C Cross-Bridge Upgrade, H=22mm for >=20mm hinge)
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
      const crestH = round2(Math.min(4.8, H * 0.22));
      const postXs = [W * 0.22, W * 0.78];

      const art: ArtPrimitive[] = [
        // Carved glacial ice-block courses
        ...brickCourses(1.8, 1.6, W - 3.6, H - 5.8, 3, 5, 'secondary'),
        // Translucent glacial crystal sheen across bridge span (B&W-safe)
        {
          kind: 'poly',
          points: [
            pt(W * 0.14, H * 0.24),
            pt(W * 0.44, H * 0.76),
            pt(W * 0.56, H * 0.76),
            pt(W * 0.26, H * 0.24),
          ],
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Faceted ice buttress wedges flanking bridge arch
        {
          kind: 'poly',
          points: [pt(2.0, 1.2), pt(W * 0.24, 1.2), pt(W * 0.18, H * 0.68), pt(2.0, H * 0.62)],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [pt(W - 2.0, 1.2), pt(W * 0.76, 1.2), pt(W * 0.82, H * 0.68), pt(W - 2.0, H * 0.62)],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Carved glacier ice-cave arch opening
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.38),
          h: round2(H * 0.54),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Inner frost arch keystone highlight line
        {
          kind: 'polyline',
          points: [
            pt(W * 0.36, H * 0.34),
            pt(W * 0.5, H * 0.52),
            pt(W * 0.64, H * 0.34),
          ],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
        // Aurora-mint frost railing cast shadow (B&W-safe)
        {
          kind: 'rect',
          x: 2.0,
          y: round2(H - 6.0),
          w: round2(W - 4.0),
          h: 2.0,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.26,
        },
        // Shimmering aurora-mint ice bridge handrail
        {
          kind: 'rect',
          x: 1.8,
          y: round2(H - 4.2),
          w: round2(W - 3.6),
          h: 2.9,
          rx: 0.9,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Crystalline snow-ridge cap echoing the 'crystal' topProfile crest
        {
          kind: 'poly',
          points: [
            pt(W * 0.14, H - 1.2),
            pt(W * 0.24, H + crestH * 0.46),
            pt(W * 0.46, H + crestH * 0.76),
            pt(W * 0.72, H + crestH * 0.54),
            pt(W * 0.86, H - 1.2),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.46, H + crestH * 0.76), pt(W * 0.48, H - 1.0)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Twin glowing faceted ice-crystal lantern posts
        ...postXs.flatMap((px): ArtPrimitive[] => [
          {
            kind: 'circle',
            cx: round2(px),
            cy: round2(H * 0.52),
            r: 3.4,
            role: 'accent',
            stroke: 'none',
            bwFill: 'white',
            shade: 0.2,
            opacity: 0.32,
          },
          {
            kind: 'poly',
            points: [
              pt(px, H * 0.52 + 2.8),
              pt(px + 2.2, H * 0.52),
              pt(px, H * 0.52 - 2.8),
              pt(px - 2.2, H * 0.52),
            ],
            role: 'accent',
            stroke: 'major',
            bwFill: 'white',
          },
          {
            kind: 'polyline',
            points: [pt(px, H * 0.52 - 2.2), pt(px, H * 0.52 + 2.2)],
            role: 'trim',
            stroke: 'detail',
          },
        ]),
      ];
      return {
        primitive: 'cross-bridge',
        topProfile: bridgeRailingCrest(W, H, crestH, 'crystal'),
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
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Sturdy polar bear hind paws at base with rosy paw pads
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.21, H * 0.14, W * 0.135, H * 0.072, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.21, H * 0.14, W * 0.135, H * 0.072, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.21),
          cy: round2(H * 0.135),
          r: round2(W * 0.045),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.21),
          cy: round2(H * 0.135),
          r: round2(W * 0.045),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Fluffy round polar bear cub body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.31, H * 0.23, 14),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft polar belly shadow wash
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.26, W * 0.21, H * 0.075, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.1,
          opacity: 0.34,
          smooth: true,
        },
        // Cozy hugging bear arms & front paws curving across belly
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.23, H * 0.51),
            pt(cx - W * 0.36, H * 0.41),
            pt(cx - W * 0.28, H * 0.3),
            pt(cx - W * 0.14, H * 0.34),
            pt(cx - W * 0.19, H * 0.44),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.23, H * 0.51),
            pt(cx + W * 0.36, H * 0.41),
            pt(cx + W * 0.28, H * 0.3),
            pt(cx + W * 0.14, H * 0.34),
            pt(cx + W * 0.19, H * 0.44),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.33, W * 0.075, H * 0.048, 8),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.33, W * 0.075, H * 0.048, 8),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cozy knitted aurora-mint scarf collar + dangling scarf end
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.06, H * 0.54),
            pt(cx + W * 0.2, H * 0.54),
            pt(cx + W * 0.22, H * 0.36),
            pt(cx + W * 0.1, H * 0.38),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.52),
          w: round2(W * 0.48),
          h: round2(H * 0.088),
          rx: 1.5,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Golden star charm pinned to scarf
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.13, H * 0.55, 2.0, 0.95),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Round bear ears with rosy inner tint
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.86),
          r: round2(W * 0.092),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.86),
          r: round2(W * 0.048),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.55,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.86),
          r: round2(W * 0.092),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.86),
          r: round2(W * 0.048),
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
          r: round2(Math.min(W * 0.23, H * 0.18)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Snout + pupiled sparkling eyes + rosy cheeks + warm smile
        ...characterFacePrimitives(cx, H * 0.72, Math.min(W * 0.21, H * 0.165), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'roof',
          snoutRole: 'secondary',
          snoutHex: ARCTIC_BEAR_SNOUT,
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        // Seated hind paws peeking at bottom
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.2, H * 0.14, W * 0.12, H * 0.065, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.2, H * 0.14, W * 0.12, H * 0.065, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Hugging arms peeking neatly at sides
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.3, H * 0.41, W * 0.07, H * 0.09, 8),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.3, H * 0.41, W * 0.07, H * 0.09, 8),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Round fluffy bear back body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.31, H * 0.23, 14),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cute round polar bear tail
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.22),
          r: round2(W * 0.1),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.21),
          r: round2(W * 0.055),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.4,
        },
        // Back scarf knot + dangling scarf tail
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.54),
            pt(cx - W * 0.03, H * 0.54),
            pt(cx - W * 0.09, H * 0.36),
            pt(cx - W * 0.2, H * 0.38),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.52),
          w: round2(W * 0.48),
          h: round2(H * 0.088),
          rx: 1.5,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.09),
          cy: round2(H * 0.56),
          r: round2(W * 0.068),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Round bear ears & back of head
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.86),
          r: round2(W * 0.092),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.86),
          r: round2(W * 0.092),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(Math.min(W * 0.23, H * 0.18)),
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
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      const penguinFlippers: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.21, H * 0.58),
            pt(cx - W * 0.4, H * 0.46),
            pt(cx - W * 0.36, H * 0.31),
            pt(cx - W * 0.22, H * 0.37),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.21, H * 0.58),
            pt(cx + W * 0.4, H * 0.46),
            pt(cx + W * 0.36, H * 0.31),
            pt(cx + W * 0.22, H * 0.37),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const earmuffsAndBand: ArtPrimitive[] = [
        // Curved earmuff headband arc over crown
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.21, H * 0.78),
            pt(cx - W * 0.14, H * 0.915),
            pt(cx, H * 0.94),
            pt(cx + W * 0.14, H * 0.915),
            pt(cx + W * 0.21, H * 0.78),
          ],
          role: 'roof',
          stroke: 'major',
          smooth: true,
        },
        // Fluffy berry earmuffs
        {
          kind: 'circle',
          cx: round2(cx - W * 0.22),
          cy: round2(H * 0.76),
          r: round2(W * 0.088),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.22),
          cy: round2(H * 0.76),
          r: round2(W * 0.088),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Waddling golden webbed feet
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.18, H * 0.12, W * 0.135, H * 0.065, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.18, H * 0.12, W * 0.135, H * 0.065, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.18, H * 0.15), pt(cx - W * 0.22, H * 0.08)],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.18, H * 0.15), pt(cx + W * 0.22, H * 0.08)],
          role: 'accent',
          stroke: 'detail',
        },
        ...penguinFlippers,
        // Soft slate-blue penguin body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.44, W * 0.28, H * 0.29, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Snow-white belly oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.4, W * 0.185, H * 0.22, 12),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Round penguin head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.75),
          r: round2(Math.min(W * 0.215, H * 0.175)),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Classic heart-shaped white penguin facial mask
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.79),
            pt(cx + W * 0.1, H * 0.85),
            pt(cx + W * 0.17, H * 0.77),
            pt(cx + W * 0.14, H * 0.65),
            pt(cx, H * 0.6),
            pt(cx - W * 0.14, H * 0.65),
            pt(cx - W * 0.17, H * 0.77),
            pt(cx - W * 0.1, H * 0.85),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Pupiled sparkling penguin eyes, rosy cheeks & sunny golden beak
        ...characterFacePrimitives(cx, H * 0.735, Math.min(W * 0.19, H * 0.145), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'accent',
          mouthStyle: 'beak',
          eyeYOffsetRatio: 0.18,
        }),
        ...earmuffsAndBand,
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        // Golden webbed feet peeking at base
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.12, W * 0.12, H * 0.06, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.12, W * 0.12, H * 0.06, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        ...penguinFlippers,
        // Slate-blue penguin back & cute pointed tail
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.44, W * 0.28, H * 0.29, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.09, H * 0.23),
            pt(cx + W * 0.09, H * 0.23),
            pt(cx, H * 0.11),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Back of penguin head & cozy earmuffs with headband arc
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.75),
          r: round2(Math.min(W * 0.215, H * 0.175)),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...earmuffsAndBand,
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

  // 10. Happy Seal (Core Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'arctic-seal-standee',
    world: 'arctic-cove',
    name: { en: 'Happy Seal', de: 'Robbe' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_SEAL_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Sparkling sea-ice floe patch under seal
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.13, W * 0.36, H * 0.07, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Outstretched playful front harbor-seal flippers
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.34),
            pt(cx - W * 0.37, H * 0.24),
            pt(cx - W * 0.33, H * 0.15),
            pt(cx - W * 0.14, H * 0.2),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.34),
            pt(cx + W * 0.37, H * 0.24),
            pt(cx + W * 0.33, H * 0.15),
            pt(cx + W * 0.14, H * 0.2),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Flipper web crease lines
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.24, H * 0.24), pt(cx - W * 0.32, H * 0.2)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.24, H * 0.24), pt(cx + W * 0.32, H * 0.2)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Plump upright harbor seal body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.38, W * 0.27, H * 0.25, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lighter dappled silver-white seal chest & belly
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.17, H * 0.18, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Charming harbor-seal spots along flanks
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.42),
          r: round2(W * 0.042),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.19),
          cy: round2(H * 0.38),
          r: round2(W * 0.045),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.15),
          cy: round2(H * 0.48),
          r: round2(W * 0.032),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Round cheerful seal head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.68),
          r: round2(W * 0.225),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Happy harbor seal face with locked warm nose, eyes & snout contrast
        ...characterFacePrimitives(cx, H * 0.68, W * 0.185, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          snoutRole: 'trim',
          eyeHex: ARCTIC_EYE_PUPIL,
          scleraHex: ARCTIC_EYE_SCLERA,
          cheekHex: ARCTIC_CHEEK_ROSY,
          mouthHex: ARCTIC_SMILE_WARM,
          snoutHex: ARCTIC_EYE_SCLERA,
          mouthStyle: 'snout',
          eyeStyle: 'round',
          showCheeks: true,
          showSparkle: true,
        }),
        // Crisp locked curved seal whiskers (left & right)
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.64), pt(cx - W * 0.24, H * 0.65)],
          role: 'secondary',
          fixedHex: ARCTIC_WHISKER_INK,
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.61), pt(cx - W * 0.23, H * 0.59)],
          role: 'secondary',
          fixedHex: ARCTIC_WHISKER_INK,
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.1, H * 0.64), pt(cx + W * 0.24, H * 0.65)],
          role: 'secondary',
          fixedHex: ARCTIC_WHISKER_INK,
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.1, H * 0.61), pt(cx + W * 0.23, H * 0.59)],
          role: 'secondary',
          fixedHex: ARCTIC_WHISKER_INK,
          stroke: 'detail',
        },
        // Tiny twinkling polar frost star beside head
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.16, H * 0.87, W * 0.06, W * 0.028),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Sea-ice floe patch
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.13, W * 0.36, H * 0.07, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Paired curving hind tail flippers
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.05, H * 0.2),
            pt(cx - W * 0.24, H * 0.13),
            pt(cx - W * 0.12, H * 0.09),
            pt(cx, H * 0.16),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.05, H * 0.2),
            pt(cx + W * 0.24, H * 0.13),
            pt(cx + W * 0.12, H * 0.09),
            pt(cx, H * 0.16),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Side flippers back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.29, H * 0.26, W * 0.08, H * 0.06, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.29, H * 0.26, W * 0.08, H * 0.06, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Plump seal back body & head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.39, W * 0.27, H * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.68),
          r: round2(W * 0.225),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Dappled harbor-seal spots across back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.09, H * 0.45, W * 0.06, H * 0.04, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.1, H * 0.39, W * 0.065, H * 0.042, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.04, H * 0.3, W * 0.055, H * 0.036, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.06),
          cy: round2(H * 0.52),
          r: round2(W * 0.04),
          role: 'secondary',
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

  // 11. Polar Researcher (Core Standee +2 — Closed-Base A-Frame Standee)
  {
    id: 'arctic-explorer-standee',
    world: 'arctic-cove',
    name: { en: 'Polar Researcher', de: 'Polarforscherin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_EXPLORER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Sturdy polar snow boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.07),
          w: round2(W * 0.17),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.07),
          w: round2(W * 0.17),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Insulated expedition snow pants
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.15),
          w: round2(W * 0.42),
          h: round2(H * 0.14),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Bent attached parka sleeves curving toward hands holding notebook & compass
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.21, H * 0.52),
            pt(cx - W * 0.36, H * 0.44),
            pt(cx - W * 0.33, H * 0.32),
            pt(cx - W * 0.2, H * 0.33),
            pt(cx - W * 0.24, H * 0.42),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.21, H * 0.52),
            pt(cx + W * 0.37, H * 0.45),
            pt(cx + W * 0.34, H * 0.33),
            pt(cx + W * 0.21, H * 0.34),
            pt(cx + W * 0.25, H * 0.42),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm quilted coral expedition parka coat
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.24),
          w: round2(W * 0.48),
          h: round2(H * 0.32),
          rx: 2.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cream fur hem trim along bottom of parka
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.23),
          w: round2(W * 0.5),
          h: round2(H * 0.055),
          rx: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Center parka zipper & quilted seams
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.28), pt(cx, H * 0.55)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.42), pt(cx + W * 0.22, H * 0.42)],
          role: 'roof',
          stroke: 'detail',
        },
        // Field notebook cradled cleanly by left mitten + brass compass held cleanly by right mitten
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.31),
          w: round2(W * 0.14),
          h: round2(H * 0.13),
          rx: 0.7,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.26),
          cy: round2(H * 0.34),
          r: round2(W * 0.062),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.25),
          cy: round2(H * 0.38),
          r: round2(W * 0.074),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.25, H * 0.345), pt(cx + W * 0.25, H * 0.415)],
          role: 'primary',
          fixedHex: ARCTIC_EYE_PUPIL,
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.27),
          cy: round2(H * 0.34),
          r: round2(W * 0.062),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Outer coral expedition parka hood
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.27),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy cream fur-trimmed hood ruff framing warm chestnut skin & dark hair fringe
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(W * 0.228),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.7),
          r: round2(W * 0.18),
          role: 'secondary',
          fixedHex: SKIN_CHESTNUT,
          stroke: 'major',
          bwFill: 'white',
        },
        // Dark hair fringe contrasting cleanly against cream fur ruff & warm skin
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.165, H * 0.735),
            pt(cx - W * 0.04, H * 0.765),
            pt(cx + W * 0.165, H * 0.735),
            pt(cx + W * 0.13, H * 0.8),
            pt(cx - W * 0.13, H * 0.8),
          ],
          role: 'secondary',
          fixedHex: ARCTIC_HAIR_DARK,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly researcher face inside fur hood
        ...characterFacePrimitives(cx, H * 0.695, W * 0.165, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'round',
          showBrows: true,
          showCheeks: true,
          showSparkle: true,
        }),
        // Snow goggles resting up on forehead
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.795),
          w: round2(W * 0.38),
          h: round2(H * 0.045),
          rx: 0.8,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.09, H * 0.82, W * 0.08, H * 0.042, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.09, H * 0.82, W * 0.08, H * 0.042, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Boots & snow pants back
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.07),
          w: round2(W * 0.17),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.07),
          w: round2(W * 0.17),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.15),
          w: round2(W * 0.42),
          h: round2(H * 0.14),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Matching parka sleeves & mittens on back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.21, H * 0.52),
            pt(cx - W * 0.36, H * 0.44),
            pt(cx - W * 0.33, H * 0.33),
            pt(cx - W * 0.22, H * 0.34),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.21, H * 0.52),
            pt(cx + W * 0.36, H * 0.44),
            pt(cx + W * 0.33, H * 0.33),
            pt(cx + W * 0.22, H * 0.34),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.31),
          cy: round2(H * 0.33),
          r: round2(W * 0.058),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.31),
          cy: round2(H * 0.33),
          r: round2(W * 0.058),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Parka back & cream fur hem
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.24),
          w: round2(W * 0.5),
          h: round2(H * 0.32),
          rx: 2.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.23),
          w: round2(W * 0.52),
          h: round2(H * 0.055),
          rx: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Polar expedition backpack with rolled sleeping mat & gear pocket
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.29),
          w: round2(W * 0.42),
          h: round2(H * 0.24),
          rx: 1.8,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.51),
          w: round2(W * 0.44),
          h: round2(H * 0.07),
          rx: 1.5,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.32),
          w: round2(W * 0.28),
          h: round2(H * 0.1),
          rx: 1.0,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Back of fur-trimmed parka hood
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.265),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.56), pt(cx, H * 0.89)],
          role: 'trim',
          stroke: 'detail',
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

  // 12. Baby Narwhal (Bonus Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'arctic-narwhal-standee',
    world: 'arctic-cove',
    name: { en: 'Baby Narwhal', de: 'Narwal' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: ARCTIC_NARWHAL_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const tuskArt: ArtPrimitive[] = [
        // Soft golden shimmer halo around spiraled tusk (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.81, W * 0.08, H * 0.11, 10),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.3,
          smooth: true,
        },
        // Spiraled golden narwhal tusk safely framed inside warm cream halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.068, H * 0.67),
            pt(cx + W * 0.068, H * 0.67),
            pt(cx + W * 0.02, H * 0.925),
            pt(cx - W * 0.02, H * 0.925),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Diagonal ivory spiral twist grooves along narwhal tusk
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.055, H * 0.72), pt(cx + W * 0.05, H * 0.75)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.045, H * 0.78), pt(cx + W * 0.04, H * 0.81)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.032, H * 0.84), pt(cx + W * 0.028, H * 0.87)],
          role: 'trim',
          stroke: 'detail',
        },
      ];

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Sparkling polar sea wave splash beneath narwhal
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.36, H * 0.1),
            pt(cx - W * 0.22, H * 0.19),
            pt(cx, H * 0.15),
            pt(cx + W * 0.22, H * 0.19),
            pt(cx + W * 0.36, H * 0.1),
            pt(cx + W * 0.3, H * 0.07),
            pt(cx - W * 0.3, H * 0.07),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Playful curving narwhal tail fluke peeking behind right flank on front
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.26),
            pt(cx + W * 0.35, H * 0.32),
            pt(cx + W * 0.41, H * 0.25),
            pt(cx + W * 0.33, H * 0.21),
            pt(cx + W * 0.39, H * 0.15),
            pt(cx + W * 0.28, H * 0.14),
            pt(cx + W * 0.15, H * 0.2),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.06,
          smooth: true,
        },
        // Playful stubby side narwhal flippers
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.31, H * 0.38, W * 0.095, H * 0.055, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.31, H * 0.38, W * 0.095, H * 0.055, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Spiraled golden tusk rising cleanly from forehead
        ...tuskArt,
        // Plump bouncy baby narwhal body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.44, W * 0.285, H * 0.285, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft cream whale belly oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.19, H * 0.17, 12),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Cute dappled arctic spots on crown
        {
          kind: 'circle',
          cx: round2(cx - W * 0.13),
          cy: round2(H * 0.62),
          r: round2(W * 0.038),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.61),
          r: round2(W * 0.042),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Cheerful baby narwhal face with locked facial contrast
        ...characterFacePrimitives(cx, H * 0.5, W * 0.19, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          eyeHex: ARCTIC_EYE_PUPIL,
          scleraHex: ARCTIC_EYE_SCLERA,
          cheekHex: ARCTIC_CHEEK_ROSY,
          mouthHex: ARCTIC_SMILE_WARM,
          mouthStyle: 'smile',
          eyeStyle: 'round',
          eyeSpacingRatio: 0.48,
          showCheeks: true,
          showSparkle: true,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Wave base
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.11, W * 0.34, H * 0.055, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Graceful twin-lobed narwhal tail fluke flaring at base
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.22),
            pt(cx - W * 0.28, H * 0.25),
            pt(cx - W * 0.32, H * 0.14),
            pt(cx - W * 0.1, H * 0.12),
            pt(cx, H * 0.17),
            pt(cx + W * 0.1, H * 0.12),
            pt(cx + W * 0.32, H * 0.14),
            pt(cx + W * 0.28, H * 0.25),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Side flippers back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.3, H * 0.39, W * 0.09, H * 0.055, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.3, H * 0.39, W * 0.09, H * 0.055, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Spiraled tusk back view
        ...tuskArt,
        // Plump narwhal back body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.45, W * 0.28, H * 0.275, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Dappled spotted narwhal back pattern
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.1, H * 0.56, W * 0.06, H * 0.04, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.09, H * 0.48, W * 0.068, H * 0.044, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.08, H * 0.38, W * 0.062, H * 0.038, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.04),
          cy: round2(H * 0.62),
          r: round2(W * 0.042),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.08),
          cy: round2(H * 0.32),
          r: round2(W * 0.038),
          role: 'secondary',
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
