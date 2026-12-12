/**
 * Foldorio CC0-1.0 Catalog — World 1: Storybook Castle (Märchenburg)
 * 13 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  archWindow,
  brickCourses,
  bridgeRailingCrest,
  characterFacePrimitives,
  crescentMoonPolygon,
  layeredCloudPrimitives,
  ovalPolygon,
  pt,
  round2,
  safeRidgeWidth,
  shieldPolygon,
  SKIN_CARAMEL,
  SKIN_HONEY,
  SKIN_PEACH,
  standeeStickerBacking,
  starPolygon,
  taperedShoulderProfile,
  timberPlanks,
  vFoldWingPt,
} from './primitives.ts';

const CASTLE_STONE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e5d8c5',   // Warm limestone
  secondary: '#d4c3aa', // Shaded stone
  roof: '#d98f76',      // Terracotta turret tile
  foliage: '#95ba94',   // Courtyard ivy & moss
  accent: '#e6c26e',    // Royal honey gold
  trim: '#f5efe4',      // Cream parchment
};

const CASTLE_SKY_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b6cde0',   // Storybook twilight sky
  secondary: '#d9e5f0', // Soft cloud mist
  roof: '#d98f76',      // Warm banner coral
  foliage: '#95ba94',   // Sage accent
  accent: '#f0d27a',    // Moonbeam gold
  trim: '#f7f3ea',      // Cloud cream
};

const CASTLE_TIMBER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8b48c',   // Honey oak
  secondary: '#c49d74', // Plank shadow
  roof: '#d98f76',      // Banner terracotta
  foliage: '#95ba94',   // Mossy shore
  accent: '#e6c26e',    // Brass rivets
  trim: '#f3eadb',      // Light rope cream
};

const CASTLE_MOAT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9bc6d8',   // Moat water blue
  secondary: '#dfd3be', // Courtyard cobblestones
  roof: '#d98f76',      // Bridge trim
  foliage: '#a6c49a',   // Grassy verge
  accent: '#c8dfea',    // Water ripple highlight
  trim: '#f4eee3',      // Stone mortar highlight
};

const CASTLE_KNIGHT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c9d4de',   // Soft silver armor
  secondary: '#9ab6cf', // Tunic blue
  roof: '#de927c',      // Helmet plume
  foliage: '#95ba94',   // Meadow base
  accent: '#ebd07c',    // Shield gold
  trim: '#f7f3eb',      // Open coloring shield face
};

const CASTLE_DRAGON_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9bc49a',   // Friendly sage scales
  secondary: '#c7dfb5', // Soft belly plates
  roof: '#e6a87c',      // Wing membrane peach
  foliage: '#8db88e',   // Tail ridge
  accent: '#f0d27a',    // Crown & cheek sparkle
  trim: '#f7f4ec',      // Paper outline cream
};

const CASTLE_PRINCESS_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#ecc0cc',   // Pastel rose storybook gown
  secondary: '#d4b8e0', // Soft lavender bodice ribbon & sash
  roof: '#e2be8a',      // Honey-gold royal hair & braid
  foliage: '#f5dec8',   // Warm peach face & hands
  accent: '#f2d47a',    // Golden crown & pendant
  trim: '#faf7f0',      // Warm cream sticker halo & lace trim
};

const CASTLE_WIZARD_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ab8dc',   // Twilight storybook wizard robe
  secondary: '#b8aad8', // Mystic lavender cloak trim & hatband
  roof: '#cca886',      // Carved oak magic wand
  foliage: '#f4dec8',   // Friendly warm face
  accent: '#f2d67c',    // Golden stars, crescent & wand sparkle
  trim: '#faf7f0',      // Warm cream sticker halo & snowy beard
};

const CASTLE_UNICORN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f2eef7',   // Pearly meadow-unicorn coat
  secondary: '#d4b8e6', // Pastel lilac flowing mane & tail
  roof: '#f0b8ca',      // Cotton-candy rose mane stripe & hooves
  foliage: '#b2d8cc',   // Mint-aqua mane accent
  accent: '#f2d478',    // Spiraled golden unicorn horn & stars
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

export const CASTLE_RECIPES: readonly CatalogRecipe[] = [
  // 1. Grand Castle Keep (Starter Centerpiece 2-Story Tiered-Stage)
  {
    id: 'castle-keep-vfold',
    world: 'storybook-castle',
    name: { en: 'Grand Castle Keep', de: 'Großer Burgturm' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 54, heightMm: 47, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 23 / 47;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 54;
      const w2 = round2(Math.min(w1, Math.max(14, 28 * sx)));
      const d2 = round2(Math.max(6.0, Math.min(8.0, d1 - 11.5)));

      // Lower story: Fortified Gatehouse (54 × 23 × 20 nominal)
      const lowerRiserArt: ArtPrimitive[] = [
        // Sunlit upper limestone facade wash
        {
          kind: 'rect',
          x: 1.5,
          y: round2(h1 * 0.44),
          w: round2(w1 - 3),
          h: round2(h1 * 0.36),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.3,
        },
        // Grounded foundation stone shadow
        {
          kind: 'rect',
          x: 1.2,
          y: 0.6,
          w: round2(w1 - 2.4),
          h: round2(Math.min(3.4, h1 * 0.16)),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.25,
        },
        // Gatehouse limestone masonry courses
        ...brickCourses(1.8, 1.8, w1 - 3.6, h1 - 5.6, 4, 6, 'secondary'),
        // Flanking fortified gatehouse corner towers
        {
          kind: 'rect',
          x: 1.5,
          y: 1.0,
          w: round2(w1 * 0.16),
          h: round2(h1 - 4.6),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(w1 - 1.5 - w1 * 0.16),
          y: 1.0,
          w: round2(w1 * 0.16),
          h: round2(h1 - 4.6),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Flanking candlelit arrow-slit windows
        {
          kind: 'arch',
          cx: round2(1.5 + w1 * 0.08),
          y: round2(h1 * 0.32),
          w: round2(Math.max(2.6, w1 * 0.07)),
          h: round2(h1 * 0.34),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(w1 - 1.5 - w1 * 0.08),
          y: round2(h1 * 0.32),
          w: round2(Math.max(2.6, w1 * 0.07)),
          h: round2(h1 * 0.34),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Overhang shadow beneath terracotta parapet cornice
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 5.8),
          w: round2(w1 - 2.4),
          h: 2.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Terracotta gatehouse parapet cornice band
        {
          kind: 'rect',
          x: 1.2,
          y: round2(h1 - 3.8),
          w: round2(w1 - 2.4),
          h: 3.0,
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit top parapet rim highlight
        {
          kind: 'rect',
          x: 2.0,
          y: round2(h1 - 2.1),
          w: round2(w1 - 4.0),
          h: 1.1,
          rx: 0.5,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Grand arched castle portcullis gate (printed, zero cutout)
        {
          kind: 'arch',
          cx: round2(w1 * 0.5),
          y: 0.8,
          w: round2(w1 * 0.3),
          h: round2(h1 * 0.62),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm oak highlight inside gate arch
        {
          kind: 'arch',
          cx: round2(w1 * 0.5),
          y: round2(h1 * 0.1),
          w: round2(w1 * 0.2),
          h: round2(h1 * 0.4),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.28,
        },
        // Portcullis iron grill bars
        {
          kind: 'polyline',
          points: [pt(w1 * 0.5, 1.2), pt(w1 * 0.5, h1 * 0.6)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.43, 1.2), pt(w1 * 0.43, h1 * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.57, 1.2), pt(w1 * 0.57, h1 * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.37, h1 * 0.24), pt(w1 * 0.63, h1 * 0.24)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.37, h1 * 0.42), pt(w1 * 0.63, h1 * 0.42)],
          role: 'trim',
          stroke: 'detail',
        },
        // Royal heraldic shield keystone above gatehouse arch
        {
          kind: 'poly',
          points: shieldPolygon(w1 * 0.5, h1 * 0.72, Math.min(7.5, w1 * 0.14), Math.min(5.2, h1 * 0.22)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft courtyard ivy clusters flanking gate base
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.25, h1 * 0.14, w1 * 0.065, h1 * 0.11, 10),
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.72,
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.75, h1 * 0.14, w1 * 0.065, h1 * 0.11, 10),
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.72,
          smooth: true,
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        // Courtyard battlement terrace flagstones
        ...brickCourses(2.0, 2.0, w1 - 4.0, Math.max(4, d1 - 4.0), 3, 6, 'secondary'),
        // Front parapet walkway border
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

      // Upper story: Crenellated Royal Keep (28 × 24 × 8 nominal, C2 = 3.5)
      const upperRiserArt: ArtPrimitive[] = [
        // Grounded shadow where keep meets gatehouse terrace
        {
          kind: 'rect',
          x: 1.4,
          y: 0.6,
          w: round2(w2 - 2.8),
          h: 2.4,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.26,
        },
        // Sunlit limestone keep tower masonry
        ...brickCourses(1.6, 1.8, w2 - 3.2, h2 - 6.4, 4, 3, 'secondary'),
        // Overhang shadow beneath keep battlement cornice
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h2 - 6.4),
          w: round2(w2 - 2.8),
          h: 2.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Terracotta turret cornice band
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h2 - 4.4),
          w: round2(w2 - 2.8),
          h: 3.4,
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit top cornice edge highlight
        {
          kind: 'rect',
          x: 2.0,
          y: round2(h2 - 2.4),
          w: round2(w2 - 4.0),
          h: 1.1,
          rx: 0.5,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Warm candlelit glow halo behind royal chamber window
        {
          kind: 'arch',
          cx: round2(w2 * 0.5),
          y: round2(h2 * 0.24),
          w: round2(w2 * 0.46),
          h: round2(h2 * 0.48),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Tall arched royal chamber window with mullions
        ...archWindow(w2 * 0.5, h2 * 0.28, w2 * 0.34, h2 * 0.4, 'accent', 'trim'),
        // Heraldic keep stone plinth band
        {
          kind: 'rect',
          x: 1.6,
          y: 1.0,
          w: round2(w2 - 3.2),
          h: 2.6,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          shade: -0.1,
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
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 2. Corner Watchtower (Starter 2-Story Tiered-Stage Tower with Sky-Blended Turret Spire)
  {
    id: 'castle-watchtower',
    world: 'storybook-castle',
    name: { en: 'Corner Watchtower', de: 'Wachturm' },
    primitive: 'tiered-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 32, heightMm: 39, depthMm: 19.5 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_STONE_PALETTE,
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
      const turretProfile = taperedShoulderProfile(w2, h2, 0.72, 0.34);

      // Lower story: Fortified Limestone Sentry Tower (32 × 24 × 19.5 nominal)
      const lowerRiserArt: ArtPrimitive[] = [
        // Limestone watchtower masonry courses
        ...brickCourses(1.8, 3.8, w1 - 3.6, h1 - 8.2, 4, 3, 'secondary'),
        // Cornice overhang cast shadow beneath terracotta battlement band
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h1 - 6.0),
          w: round2(w1 - 2.8),
          h: 2.4,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Terracotta battlement cornice band
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h1 - 3.8),
          w: round2(w1 - 2.8),
          h: 3.0,
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit top cornice highlight
        {
          kind: 'rect',
          x: 2.0,
          y: round2(h1 - 2.1),
          w: round2(w1 - 4.0),
          h: 1.1,
          rx: 0.5,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Lower arched timber sentry doorway (printed, zero cutout)
        {
          kind: 'arch',
          cx: round2(w1 * 0.5),
          y: 0.8,
          w: round2(w1 * 0.34),
          h: round2(h1 * 0.48),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.5, 1.2), pt(w1 * 0.5, h1 * 0.46)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.36, h1 * 0.22), pt(w1 * 0.64, h1 * 0.22)],
          role: 'trim',
          stroke: 'detail',
        },
        // Stone plinth ledges flanking sentry doorway
        {
          kind: 'rect',
          x: 1.5,
          y: 0.8,
          w: round2(w1 * 0.18),
          h: 3.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          shade: -0.1,
        },
        {
          kind: 'rect',
          x: round2(w1 - 1.5 - w1 * 0.18),
          y: 0.8,
          w: round2(w1 * 0.18),
          h: 3.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          shade: -0.1,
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

      // Upper story: Sky-Blended Lookout Chamber & Pointed Conical Terracotta Spire (20 × 15 × 6.5 nominal)
      const upperRiserArt: ArtPrimitive[] = [
        // Explicit limestone lookout chamber wall against sky-blended backdrop
        {
          kind: 'rect',
          x: 2.0,
          y: 0.4,
          w: round2(w2 - 4.0),
          h: round2(h2 * 0.42),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Subtle stone masonry courses on lookout wall
        ...brickCourses(2.2, 0.8, w2 - 4.4, h2 * 0.36, 2, 2, 'secondary'),
        // Warm glowing lantern halo behind arched lookout window
        {
          kind: 'arch',
          cx: round2(w2 * 0.5),
          y: round2(h2 * 0.07),
          w: round2(w2 * 0.38),
          h: round2(h2 * 0.31),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        ...archWindow(w2 * 0.5, h2 * 0.09, w2 * 0.26, h2 * 0.26, 'accent', 'trim'),
        // True pointed conical terracotta turret spire roof
        {
          kind: 'poly',
          points: [
            pt(0.8, h2 * 0.4),
            pt(w2 * 0.5, h2 - 0.5),
            pt(w2 - 0.8, h2 * 0.4),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit left-slope conical spire highlight
        {
          kind: 'poly',
          points: [
            pt(1.9, h2 * 0.42),
            pt(w2 * 0.5, h2 - 1.3),
            pt(w2 * 0.47, h2 * 0.42),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
        },
        // Golden finial dot crowning the spire apex
        {
          kind: 'circle',
          cx: round2(w2 * 0.5),
          cy: round2(h2 - 1.35),
          r: 0.75,
          role: 'accent',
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
          ...turretProfile,
          blendBackgroundWithStage: true,
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': [],
          },
        },
      };
    },
  },

  // 3. Courtyard Battlement (Starter Parallel-Stage Prop)
  {
    id: 'castle-wall-gate',
    world: 'storybook-castle',
    name: { en: 'Courtyard Battlement', de: 'Burgmauer' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 44, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const riserArt: ArtPrimitive[] = [
        // Soft shadow under battlement parapet
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 4.2),
          w: round2(W - 3),
          h: 3.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
        },
        ...brickCourses(2, 2, W - 4, H - 4, 4, 4, 'secondary'),
        // Soft courtyard ivy cluster along right base
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.84, H * 0.16, W * 0.1, H * 0.1, 10),
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.72,
          smooth: true,
        },
        // Arched wooden courtyard gate (printed, zero cutout)
        {
          kind: 'arch',
          cx: round2(W / 2),
          y: 0.5,
          w: round2(W * 0.42),
          h: round2(H * 0.54),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit warm oak gate highlight
        {
          kind: 'arch',
          cx: round2(W / 2),
          y: round2(H * 0.1),
          w: round2(W * 0.28),
          h: round2(H * 0.34),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.28,
        },
        // Iron gate crossbars
        {
          kind: 'polyline',
          points: [pt(W / 2, 1), pt(W / 2, H * 0.52)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.32, H * 0.24), pt(W * 0.68, H * 0.24)],
          role: 'trim',
          stroke: 'detail',
        },
        // Blank heraldic coloring shield above the gate
        {
          kind: 'poly',
          points: shieldPolygon(W / 2, H * 0.74, W * 0.24, H * 0.26),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        ...brickCourses(2, 2, W - 4, Math.max(4, D - 4), 2, 4, 'secondary'),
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

  // 4. Timber Drawbridge (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'castle-drawbridge',
    world: 'storybook-castle',
    name: { en: 'Timber Drawbridge', de: 'Zugbrücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: CASTLE_TIMBER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const crestH = round2(Math.min(4.4, H * 0.2));
      const topProfile = bridgeRailingCrest(W, H, crestH, 'battlement');
      const art: ArtPrimitive[] = [
        // Warm grounded under-deck arch shadow (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.5,
          w: round2(W * 0.56),
          h: round2(H * 0.34),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.24,
        },
        // Horizontal honey-oak bridge plank courses
        ...timberPlanks(1.6, 1.4, W - 3.2, H - 7.8, 4, 'secondary'),
        // Recessed stone/timber handrail shadow band
        {
          kind: 'rect',
          x: 1.6,
          y: round2(H - 7.6),
          w: round2(W - 3.2),
          h: 2.0,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.24,
        },
        // Carved stone & oak upper parapet rail
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 5.6),
          w: round2(W - 3.0),
          h: 3.6,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Carved parapet balusters along bridge railing
        ...[0.24, 0.34, 0.66, 0.76].map(
          (f): ArtPrimitive => ({
            kind: 'rect',
            x: round2(W * f - 1.1),
            y: round2(H - 11.4),
            w: 2.2,
            h: 5.8,
            rx: 0.5,
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Sturdy left & right chain-winch oak posts
        {
          kind: 'rect',
          x: round2(W * 0.08),
          y: 1.4,
          w: round2(Math.max(3.2, W * 0.085)),
          h: round2(H - 2.6),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.92 - Math.max(3.2, W * 0.085)),
          y: 1.4,
          w: round2(Math.max(3.2, W * 0.085)),
          h: round2(H - 2.6),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Brass winch rings at top of flanking posts
        {
          kind: 'circle',
          cx: round2(W * 0.08 + Math.max(3.2, W * 0.085) * 0.5),
          cy: round2(H - 3.6),
          r: 1.45,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.92 - Math.max(3.2, W * 0.085) * 0.5),
          cy: round2(H - 3.6),
          r: 1.45,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Diagonal drawbridge lifting chains from post rings to bridge deck
        {
          kind: 'polyline',
          points: [pt(W * 0.14, H - 3.6), pt(W * 0.28, H * 0.42), pt(W * 0.36, 2.6)],
          role: 'accent',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.86, H - 3.6), pt(W * 0.72, H * 0.42), pt(W * 0.64, 2.6)],
          role: 'accent',
          stroke: 'major',
        },
        // Chain link beads along diagonal lifting chains
        ...[0.3, 0.58, 0.82].flatMap((t): ArtPrimitive[] => [
          {
            kind: 'circle',
            cx: round2(W * (0.14 + 0.22 * t)),
            cy: round2((H - 3.6) * (1 - t) + 2.6 * t),
            r: 0.95,
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          },
          {
            kind: 'circle',
            cx: round2(W * (0.86 - 0.22 * t)),
            cy: round2((H - 3.6) * (1 - t) + 2.6 * t),
            r: 0.95,
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          },
        ]),
        // Central battlement arch trim rising gently into the crest
        {
          kind: 'rect',
          x: round2(W * 0.36),
          y: round2(H - 2.0),
          w: round2(W * 0.28),
          h: round2(crestH * 0.72 + 1.4),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Heraldic royal shield emblem centered on drawbridge span
        {
          kind: 'poly',
          points: shieldPolygon(W * 0.5, H * 0.46, Math.min(8.6, W * 0.2), Math.min(9.6, H * 0.44)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.5, H * 0.48, Math.min(2.4, H * 0.11), Math.min(1.1, H * 0.05)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Brass oak-plank rivets along bottom sill beam
        ...[0.2, 0.38, 0.62, 0.8].map(
          (f): ArtPrimitive => ({
            kind: 'circle',
            cx: round2(W * f),
            cy: 2.3,
            r: 0.75,
            role: 'accent',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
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

  // 5. Royal Pennant (Mounted Child Compact V-Fold Topper)
  {
    id: 'castle-banner-flag',
    world: 'storybook-castle',
    name: { en: 'Royal Pennant', de: 'Burgfahne' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: {
      ...CASTLE_STONE_PALETTE,
      primary: '#e8a48c',
      secondary: '#f2d388',
    },
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const s = Math.min(wingLen, ridgeLen) / 20;
      const finialPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.76);
      const emblemPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.3);
      const tasselPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.17, 0.13);

      const wingArt: ArtPrimitive[] = [
        // Soft sunlit fold shadow behind pennant fabric (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.14),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.1),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.26),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.58),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.24,
        },
        // Sturdy carved banner flagpole along the ridge edge
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.74),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.74),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Golden pole finial orb at flagpole top
        {
          kind: 'circle',
          cx: finialPt.x,
          cy: finialPt.y,
          r: round2(1.45 * s),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Regal swallowtail pennant banner (unmistakable forked fly notch)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.15, 0.6),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.43),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.48, 0.3),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.76, 0.13),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.15, 0.18),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Inner decorative gold heraldic border trim lines
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.53),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.49, 0.4),
          ],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.23),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.65, 0.16),
          ],
          role: 'accent',
          stroke: 'detail',
        },
        // Heraldic shield & 3-point crown emblem centered on the pennant
        {
          kind: 'poly',
          points: shieldPolygon(emblemPt.x, emblemPt.y - 0.45 * s, 3.3 * s, 3.6 * s),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(emblemPt.x - 1.55 * s, emblemPt.y + 1.45 * s),
            pt(emblemPt.x - 1.15 * s, emblemPt.y + 2.5 * s),
            pt(emblemPt.x - 0.35 * s, emblemPt.y + 1.85 * s),
            pt(emblemPt.x, emblemPt.y + 2.65 * s),
            pt(emblemPt.x + 0.35 * s, emblemPt.y + 1.85 * s),
            pt(emblemPt.x + 1.15 * s, emblemPt.y + 2.5 * s),
            pt(emblemPt.x + 1.55 * s, emblemPt.y + 1.45 * s),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Rope ties & dangling golden tassel near flagpole collar
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.11, 0.58),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.17, 0.58),
          ],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.11, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.17, 0.16),
            tasselPt,
          ],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: tasselPt.x,
          cy: tasselPt.y,
          r: round2(1.0 * s),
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

  // 6. Storybook Moon & Cloud (Mounted Child Compact V-Fold Topper)
  {
    id: 'castle-moon-cloud',
    world: 'storybook-castle',
    name: { en: 'Storybook Moon & Cloud', de: 'Mond & Wolke' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 34, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: CASTLE_SKY_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const s = Math.min(wingLen, ridgeLen) / 20;
      const cloudCenter = vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.24);
      const moonCenter = vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.52);
      const starLeft = vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.34);
      const starRight = vFoldWingPt(wingLen, ridgeLen, beta, 0.41, 0.44);
      const starTop = vFoldWingPt(wingLen, ridgeLen, beta, 0.13, 0.7);
      const sparkleDot = vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.41);

      const wingArt: ArtPrimitive[] = [
        // Soft B&W-safe twilight moonbeam glow halo (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: moonCenter.x,
          cy: moonCenter.y,
          r: round2(3.4 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.28,
        },
        // Unmistakable true concave crescent moon (no smooth:true so horns stay crisp!)
        {
          kind: 'poly',
          points: crescentMoonPolygon(moonCenter.x, moonCenter.y, 2.75 * s, 0.56, 26, 12),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twinkling storybook twilight stars flanking the crescent moon
        {
          kind: 'poly',
          points: starPolygon(starLeft.x, starLeft.y, 1.4 * s, 0.62 * s),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(starRight.x, starRight.y, 1.25 * s, 0.56 * s),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(starTop.x, starTop.y, 1.05 * s, 0.48 * s),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Soft translucent starlight dust mote (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: sparkleDot.x,
          cy: sparkleDot.y,
          r: round2(0.7 * s),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.72,
        },
        // Fluffy multi-puff storybook cloud resting below the moon
        ...layeredCloudPrimitives(cloudCenter.x, cloudCenter.y, 8.2 * s, 4.8 * s, {
          fillRole: 'trim',
          shadowRole: 'secondary',
          detailRole: 'secondary',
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

  // 7. Cobblestone & Moat (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'castle-moat-decal',
    world: 'storybook-castle',
    name: { en: 'Cobblestone & Moat', de: 'Burggraben & Hof' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_MOAT_PALETTE,
    buildProfile: (_sizeMm, _palette, stageContext) => {
      const stageW = stageContext?.stageWidthMm ?? 180;
      const halfD = stageContext?.stageHalfDepthMm ?? 63;
      const marginX = 10;
      const usableW = Math.max(80, stageW - marginX * 2);
      // Clear front-apron SceneCaption (y in [halfD - 18, halfD - 2])
      const yMin = 3;
      const yMax = Math.max(24, halfD - 20);
      const h = yMax - yMin;
      const cx = stageW / 2;

      const art: ArtPrimitive[] = [
        // Moat water band curving across courtyard
        {
          kind: 'rect',
          x: marginX,
          y: round2(yMin + h * 0.56),
          w: round2(usableW),
          h: round2(h * 0.42),
          rx: 4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Stone cobblestone courtyard patch
        {
          kind: 'rect',
          x: round2(cx - usableW * 0.34),
          y: round2(yMin + 1.5),
          w: round2(usableW * 0.68),
          h: round2(h * 0.52),
          rx: 4,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Drawbridge plank crossing over moat
        {
          kind: 'rect',
          x: round2(cx - 14),
          y: round2(yMin + h * 0.5),
          w: 28,
          h: round2(h * 0.5),
          rx: 1.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        ...timberPlanks(cx - 13, yMin + h * 0.52, 26, h * 0.46, 5, 'trim'),
        // Gentle water ripple strokes left & right of bridge
        {
          kind: 'polyline',
          points: [
            pt(marginX + 10, yMin + h * 0.72),
            pt(marginX + 24, yMin + h * 0.75),
            pt(marginX + 38, yMin + h * 0.72),
          ],
          role: 'accent',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(stageW - marginX - 38, yMin + h * 0.78),
            pt(stageW - marginX - 24, yMin + h * 0.75),
            pt(stageW - marginX - 10, yMin + h * 0.78),
          ],
          role: 'accent',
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

  // 8. Brave Knight (Closed-Base A-Frame Standee)
  {
    id: 'castle-knight-standee',
    world: 'storybook-castle',
    name: { en: 'Brave Knight', de: 'Tapferer Ritter' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_KNIGHT_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.22, H * 0.175));
      const headY = round2(H * 0.69);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Royal cape peeking behind armored shoulders & legs
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.54),
            pt(cx + W * 0.24, H * 0.54),
            pt(cx + W * 0.31, H * 0.13),
            pt(cx - W * 0.31, H * 0.13),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Armored greaves & boots grounded on shadow
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.095),
          w: round2(W * 0.15),
          h: round2(H * 0.17),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.095),
          w: round2(W * 0.15),
          h: round2(H * 0.17),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Armored boot cuffs / sabatons
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.055),
          rx: 0.9,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.055),
          rx: 0.9,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Knight tunic & breastplate torso
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.23),
          w: round2(W * 0.46),
          h: round2(H * 0.33),
          rx: 2.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tunic shoulder highlight (omitted in B&W Coloring-Page)
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.47),
          w: round2(W * 0.38),
          h: round2(H * 0.06),
          rx: 1.0,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Waist belt & golden heraldic buckle
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.32),
          w: round2(W * 0.46),
          h: round2(H * 0.05),
          rx: 0.6,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.06),
          y: round2(H * 0.315),
          w: round2(W * 0.12),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Pennant lance held cleanly by left armored arm
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.34, H * 0.16), pt(cx - W * 0.34, H * 0.72)],
          role: 'accent',
          stroke: 'major',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.34, H * 0.71),
            pt(cx - W * 0.19, H * 0.65),
            pt(cx - W * 0.34, H * 0.58),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left armored shoulder pauldron, arm & gauntlet gripping pennant staff
        {
          kind: 'circle',
          cx: round2(cx - W * 0.24),
          cy: round2(H * 0.5),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.27, H * 0.48),
            pt(cx - W * 0.19, H * 0.45),
            pt(cx - W * 0.29, H * 0.35),
            pt(cx - W * 0.36, H * 0.39),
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
          r: round2(W * 0.06),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Right armored shoulder pauldron & arm curving into shield grip
        {
          kind: 'circle',
          cx: round2(cx + W * 0.24),
          cy: round2(H * 0.5),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.47),
            pt(cx + W * 0.29, H * 0.47),
            pt(cx + W * 0.3, H * 0.36),
            pt(cx + W * 0.21, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Heraldic shield held by right armored gauntlet
        {
          kind: 'poly',
          points: shieldPolygon(cx + W * 0.21, H * 0.32, W * 0.32, H * 0.28),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.21, H * 0.33, W * 0.08, W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Right armored gauntlet thumb/knuckles gripping shield edge
        {
          kind: 'circle',
          cx: round2(cx + W * 0.06),
          cy: round2(H * 0.35),
          r: round2(W * 0.055),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Flowing helmet plume crest safely inside top bridge
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.14, H * 0.85),
            pt(cx - W * 0.06, H * 0.95),
            pt(cx + W * 0.1, H * 0.94),
            pt(cx + W * 0.18, H * 0.86),
            pt(cx + W * 0.04, H * 0.84),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rounded silver knight helmet shell
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Metallic sheen on top-left of helmet
        {
          kind: 'circle',
          cx: round2(cx - W * 0.07),
          cy: round2(H * 0.77),
          r: round2(W * 0.07),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.24,
          opacity: 0.44,
        },
        // Warm smiling face framed inside open helmet visor (fixedHex skin!)
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY - headR * 0.06, headR * 0.74, headR * 0.56, 12),
          role: 'trim',
          fixedHex: SKIN_HONEY,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Curved helmet visor brow ridge
        {
          kind: 'polyline',
          points: [
            pt(cx - headR * 0.82, headY + headR * 0.26),
            pt(cx, headY + headR * 0.42),
            pt(cx + headR * 0.82, headY + headR * 0.26),
          ],
          role: 'accent',
          stroke: 'major',
          smooth: true,
        },
        ...characterFacePrimitives(cx, headY - headR * 0.06, headR * 0.72, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'round',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Back of armored greaves & boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.095),
          w: round2(W * 0.14),
          h: round2(H * 0.16),
          rx: 1.1,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.095),
          w: round2(W * 0.14),
          h: round2(H * 0.16),
          rx: 1.1,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Pennant staff peeking behind right shoulder on back view
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.32, H * 0.2), pt(cx + W * 0.32, H * 0.7)],
          role: 'accent',
          stroke: 'major',
        },
        // Armored back pauldrons
        {
          kind: 'circle',
          cx: round2(cx - W * 0.24),
          cy: round2(H * 0.52),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.24),
          cy: round2(H * 0.52),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Full sweeping royal knight cape
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.56),
            pt(cx + W * 0.24, H * 0.56),
            pt(cx + W * 0.34, H * 0.14),
            pt(cx, H * 0.11),
            pt(cx - W * 0.34, H * 0.14),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cape fold drape lines & golden hem emblem
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.52), pt(cx - W * 0.17, H * 0.18)],
          role: 'roof',
          stroke: 'detail',
          shade: -0.22,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.1, H * 0.52), pt(cx + W * 0.17, H * 0.18)],
          role: 'roof',
          stroke: 'detail',
          shade: -0.22,
        },
        // Back belt strap & heraldic star emblem
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.34),
          w: round2(W * 0.5),
          h: round2(H * 0.045),
          rx: 0.6,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx, H * 0.23, W * 0.075, W * 0.034),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Back helmet plume crest & silver helmet shell
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.86),
            pt(cx - W * 0.08, H * 0.94),
            pt(cx + W * 0.08, H * 0.95),
            pt(cx + W * 0.15, H * 0.85),
            pt(cx, H * 0.82),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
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
        {
          kind: 'polyline',
          points: [pt(cx, headY + headR * 0.85), pt(cx, headY - headR * 0.85)],
          role: 'secondary',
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

  // 9. Pocket Dragon (Closed-Base A-Frame Standee)
  {
    id: 'castle-dragon-standee',
    world: 'storybook-castle',
    name: { en: 'Pocket Dragon', de: 'Kleiner Drache' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_DRAGON_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.22, H * 0.175));
      const headY = round2(H * 0.67);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.94,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Curled playful dragon tail sweeping out to the right
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.14, H * 0.24),
            pt(cx + W * 0.34, H * 0.2),
            pt(cx + W * 0.4, H * 0.3),
            pt(cx + W * 0.33, H * 0.34),
            pt(cx + W * 0.26, H * 0.26),
            pt(cx + W * 0.14, H * 0.16),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.35, H * 0.34),
            pt(cx + W * 0.41, H * 0.39),
            pt(cx + W * 0.4, H * 0.29),
          ],
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Wide scalloped storybook wings with rib lines
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.13, H * 0.48),
            pt(cx - W * 0.41, H * 0.63),
            pt(cx - W * 0.38, H * 0.38),
            pt(cx - W * 0.26, H * 0.41),
            pt(cx - W * 0.14, H * 0.32),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.16, H * 0.47), pt(cx - W * 0.35, H * 0.56)],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.13, H * 0.48),
            pt(cx + W * 0.41, H * 0.63),
            pt(cx + W * 0.38, H * 0.38),
            pt(cx + W * 0.26, H * 0.41),
            pt(cx + W * 0.14, H * 0.32),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.16, H * 0.47), pt(cx + W * 0.35, H * 0.56)],
          role: 'accent',
          stroke: 'detail',
        },
        // Stubby grounded dragon feet with cute toes
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.16, H * 0.14, W * 0.1, H * 0.065, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.16, H * 0.14, W * 0.1, H * 0.065, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.2, H * 0.11), pt(cx - W * 0.19, H * 0.15)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.13, H * 0.11), pt(cx - W * 0.13, H * 0.15)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.13, H * 0.11), pt(cx + W * 0.13, H * 0.15)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.2, H * 0.11), pt(cx + W * 0.19, H * 0.15)],
          role: 'trim',
          stroke: 'detail',
        },
        // Plump green dragon body & ribbed belly plates
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.25, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.16, H * 0.16, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.11, H * 0.38), pt(cx + W * 0.11, H * 0.38)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.12, H * 0.31), pt(cx + W * 0.12, H * 0.31)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.09, H * 0.24), pt(cx + W * 0.09, H * 0.24)],
          role: 'foliage',
          stroke: 'detail',
        },
        // Attached little front dragon arms & cute claws
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.23, H * 0.45),
            pt(cx - W * 0.14, H * 0.44),
            pt(cx - W * 0.12, H * 0.34),
            pt(cx - W * 0.24, H * 0.35),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.14, H * 0.44),
            pt(cx + W * 0.23, H * 0.45),
            pt(cx + W * 0.24, H * 0.35),
            pt(cx + W * 0.12, H * 0.34),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.17, H * 0.35), pt(cx - W * 0.14, H * 0.32)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.17, H * 0.35), pt(cx + W * 0.14, H * 0.32)],
          role: 'trim',
          stroke: 'detail',
        },
        // Horned brow horns & golden tiny crown
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.78),
            pt(cx - W * 0.22, H * 0.91),
            pt(cx - W * 0.09, H * 0.83),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.09, H * 0.83),
            pt(cx + W * 0.22, H * 0.91),
            pt(cx + W * 0.18, H * 0.78),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.85),
            pt(cx - W * 0.06, H * 0.94),
            pt(cx, H * 0.89),
            pt(cx + W * 0.06, H * 0.94),
            pt(cx + W * 0.1, H * 0.85),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly rounded dragon head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft sunlit forehead sheen (omitted in B&W Coloring-Page)
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY + headR * 0.45, headR * 0.45, headR * 0.2, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
          smooth: true,
        },
        // Pupiled sparkling eyes, rosy cheeks & friendly smile
        ...characterFacePrimitives(cx, headY - headR * 0.06, headR * 0.92, {
          eyeRole: 'foliage',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
          showBrows: true,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Full matching scalloped wings on back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.5),
            pt(cx - W * 0.41, H * 0.63),
            pt(cx - W * 0.38, H * 0.36),
            pt(cx - W * 0.14, H * 0.31),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.12, H * 0.5),
            pt(cx + W * 0.41, H * 0.63),
            pt(cx + W * 0.38, H * 0.36),
            pt(cx + W * 0.14, H * 0.31),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Back stubby feet
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.16, H * 0.14, W * 0.1, H * 0.065, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.16, H * 0.14, W * 0.1, H * 0.065, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Curled dragon tail on back (mirrored to left)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.24),
            pt(cx - W * 0.34, H * 0.2),
            pt(cx - W * 0.4, H * 0.3),
            pt(cx - W * 0.32, H * 0.34),
            pt(cx - W * 0.24, H * 0.26),
            pt(cx - W * 0.08, H * 0.16),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.35, H * 0.34),
            pt(cx - W * 0.41, H * 0.39),
            pt(cx - W * 0.4, H * 0.29),
          ],
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Dragon back torso & head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.35, W * 0.25, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Back horns & head
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.78),
            pt(cx - W * 0.21, H * 0.9),
            pt(cx - W * 0.09, H * 0.83),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.09, H * 0.83),
            pt(cx + W * 0.21, H * 0.9),
            pt(cx + W * 0.18, H * 0.78),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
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
        // Dorsal spine ridge diamonds running down back
        ...[0.72, 0.56, 0.42, 0.29].map(
          (yf, idx): ArtPrimitive => ({
            kind: 'poly',
            points: [
              pt(cx, H * (yf + 0.055)),
              pt(cx + W * (0.075 - idx * 0.008), H * yf),
              pt(cx, H * (yf - 0.045)),
              pt(cx - W * (0.075 - idx * 0.008), H * yf),
            ],
            role: 'accent',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
      ];

      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.94, 0.9),
        topBridgeWidthMm: topBridge,
        floorFlapMm: 14,
        frontArt,
        backArt,
      };
    },
  },

  // 10. Royal Bell Spire (Tall 2-Story Tiered-Stage Architectural Building)
  {
    id: 'castle-grand-spire',
    world: 'storybook-castle',
    name: { en: 'Royal Bell Spire', de: 'Hoher Schlossturm' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 47, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 22 / 47;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 44;
      const w2 = round2(Math.min(w1, Math.max(14, 24 * sx)));
      const d2 = round2(Math.max(6.0, Math.min(8.0, d1 - 11.5)));
      const spireProfile = taperedShoulderProfile(w2, h2, 0.64, 0.72);

      // Lower story: Vaulted Gate Hall (44 × 22 × 20 nominal)
      const lowerRiserArt: ArtPrimitive[] = [
        // Sunlit limestone facade wash
        {
          kind: 'rect',
          x: 1.5,
          y: round2(h1 * 0.42),
          w: round2(w1 - 3),
          h: round2(h1 * 0.38),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.3,
        },
        // Grounded masonry base shadow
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
        ...brickCourses(1.8, 1.8, w1 - 3.6, h1 - 5.4, 3, 5, 'secondary'),
        // Cornice overhang shadow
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
        // Terracotta vaulted hall cornice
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
        // Flanking candlelit Gothic lancet window halos
        {
          kind: 'arch',
          cx: round2(w1 * 0.18),
          y: round2(h1 * 0.2),
          w: round2(w1 * 0.18),
          h: round2(h1 * 0.52),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.3,
        },
        {
          kind: 'arch',
          cx: round2(w1 * 0.82),
          y: round2(h1 * 0.2),
          w: round2(w1 * 0.18),
          h: round2(h1 * 0.52),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.3,
        },
        ...archWindow(w1 * 0.18, h1 * 0.24, w1 * 0.13, h1 * 0.44, 'accent', 'trim'),
        ...archWindow(w1 * 0.82, h1 * 0.24, w1 * 0.13, h1 * 0.44, 'accent', 'trim'),
        // Central vaulted gate hall portal
        {
          kind: 'arch',
          cx: round2(w1 * 0.5),
          y: 0.8,
          w: round2(w1 * 0.34),
          h: round2(h1 * 0.64),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Vaulted doorway rib seams
        {
          kind: 'polyline',
          points: [pt(w1 * 0.5, 1.2), pt(w1 * 0.5, h1 * 0.62)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.36, h1 * 0.3), pt(w1 * 0.64, h1 * 0.3)],
          role: 'trim',
          stroke: 'detail',
        },
        // Royal crest medallion above vault
        {
          kind: 'poly',
          points: shieldPolygon(w1 * 0.5, h1 * 0.74, Math.min(6.4, w1 * 0.15), Math.min(4.6, h1 * 0.2)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        ...brickCourses(2.0, 2.0, w1 - 4.0, Math.max(4, d1 - 4.0), 3, 5, 'secondary'),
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

      // Upper story: Sky-Blended Belfry & Pointed Gothic Terracotta Spire (24 × 25 × 8 nominal, C2 = 3.5)
      const clockR = round2(Math.min(4.2, w2 * 0.19, h2 * 0.17));
      const clockY = round2(h2 * 0.52);
      const upperRiserArt: ArtPrimitive[] = [
        // Explicit limestone belfry tower wall against sky-blended backdrop
        {
          kind: 'rect',
          x: 1.4,
          y: 0.4,
          w: round2(w2 - 2.8),
          h: round2(h2 * 0.68),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Belfry stone courses
        ...brickCourses(1.6, 1.4, w2 - 3.2, h2 * 0.64, 3, 3, 'secondary'),
        // Steeple roof overhang shadow
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h2 * 0.62),
          w: round2(w2 - 2.8),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // True pointed Gothic terracotta spire roof converging to apex
        {
          kind: 'poly',
          points: [
            pt(1.0, h2 * 0.66),
            pt(w2 - 1.0, h2 * 0.66),
            pt(w2 * 0.5, h2 - 0.5),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit left Gothic spire slope highlight
        {
          kind: 'poly',
          points: [
            pt(2.4, h2 * 0.68),
            pt(w2 * 0.49, h2 * 0.68),
            pt(w2 * 0.5, h2 - 1.4),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Golden warm clock glow halo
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
        // Golden bezel & cream clock face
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
        // Clock hands (10:10 storybook pose)
        {
          kind: 'polyline',
          points: [
            pt(w2 * 0.5 - clockR * 0.4, clockY + clockR * 0.28),
            pt(w2 * 0.5, clockY),
            pt(w2 * 0.5 + clockR * 0.45, clockY + clockR * 0.42),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        // Arched belfry window below clock housing hanging brass bell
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
        // Hanging brass spire bell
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
          ...spireProfile,
          blendBackgroundWithStage: true,
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': [],
          },
        },
      };
    },
  },

  // 11. Crown Princess (Core Closed-Base A-Frame Standee)
  {
    id: 'castle-princess-standee',
    world: 'storybook-castle',
    name: { en: 'Crown Princess', de: 'Märchenprinzessin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_PRINCESS_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.2, H * 0.175));
      const headY = round2(H * 0.7);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Flowing honey-gold hair framing shoulders behind gown (fixedHex so swatches keep natural hair)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.67, W * 0.26, H * 0.18, 12),
          role: 'roof',
          fixedHex: '#e6c280',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Flared storybook ballgown skirt
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.15, H * 0.45),
            pt(cx + W * 0.15, H * 0.45),
            pt(cx + W * 0.36, H * 0.1),
            pt(cx, H * 0.08),
            pt(cx - W * 0.36, H * 0.1),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit ballgown skirt sheen (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.06, H * 0.26, W * 0.12, H * 0.11, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.34,
          smooth: true,
        },
        // Decorative skirt pleats & scalloped cream hem trim
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.08, H * 0.43), pt(cx - W * 0.18, H * 0.12)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.08, H * 0.43), pt(cx + W * 0.18, H * 0.12)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - W * 0.32, H * 0.13),
            pt(cx - W * 0.16, H * 0.15),
            pt(cx, H * 0.12),
            pt(cx + W * 0.16, H * 0.15),
            pt(cx + W * 0.32, H * 0.13),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Graceful left arm & hand resting naturally on ballgown skirt
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.48),
            pt(cx - W * 0.17, H * 0.46),
            pt(cx - W * 0.14, H * 0.36),
            pt(cx - W * 0.21, H * 0.35),
          ],
          role: 'foliage',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.17),
          cy: round2(H * 0.35),
          r: round2(W * 0.052),
          role: 'foliage',
          fixedHex: SKIN_PEACH,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Graceful right arm & hand holding a charming flower-star wand
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.17, H * 0.48),
            pt(cx + W * 0.25, H * 0.48),
            pt(cx + W * 0.33, H * 0.38),
            pt(cx + W * 0.25, H * 0.36),
          ],
          role: 'foliage',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Flower-star wand stem & radiant bloom held firmly in right hand
        {
          kind: 'circle',
          cx: round2(cx + W * 0.33),
          cy: round2(H * 0.56),
          r: round2(W * 0.09),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.3,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.29, H * 0.36), pt(cx + W * 0.33, H * 0.54)],
          role: 'accent',
          stroke: 'major',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.33, H * 0.56, W * 0.08, W * 0.036),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.29),
          cy: round2(H * 0.38),
          r: round2(W * 0.052),
          role: 'foliage',
          fixedHex: SKIN_PEACH,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Puffed royal gown sleeves
        {
          kind: 'circle',
          cx: round2(cx - W * 0.21),
          cy: round2(H * 0.51),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.21),
          cy: round2(H * 0.51),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fitted storybook bodice & lavender waist ribbon sash
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.56),
            pt(cx + W * 0.16, H * 0.56),
            pt(cx + W * 0.14, H * 0.43),
            pt(cx - W * 0.14, H * 0.43),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.42),
          w: round2(W * 0.34),
          h: round2(H * 0.045),
          rx: 0.7,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Golden heart/gem bodice brooch
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.5),
          r: round2(W * 0.045),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Neck & warm friendly face (locked warm skin via fixedHex!)
        {
          kind: 'rect',
          x: round2(cx - W * 0.05),
          y: round2(H * 0.54),
          w: round2(W * 0.1),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'foliage',
          fixedHex: SKIN_PEACH,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'foliage',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
        },
        // Parted honey-gold hair bangs framing forehead (fixedHex!)
        {
          kind: 'poly',
          points: [
            pt(cx - headR * 0.96, headY + headR * 0.22),
            pt(cx - headR * 0.3, headY + headR * 0.94),
            pt(cx, headY + headR * 0.52),
            pt(cx + headR * 0.3, headY + headR * 0.94),
            pt(cx + headR * 0.96, headY + headR * 0.22),
            pt(cx + headR * 0.72, headY + headR * 0.95),
            pt(cx, headY + headR * 1.06),
            pt(cx - headR * 0.72, headY + headR * 0.95),
          ],
          role: 'roof',
          fixedHex: '#e6c280',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, headY - headR * 0.06, headR * 0.9, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'primary',
          mouthRole: 'primary',
          mouthStyle: 'smile',
          eyeStyle: 'round',
        }),
        // Golden 3-point royal crown safely inside top sticker halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.84),
            pt(cx - W * 0.14, H * 0.93),
            pt(cx - W * 0.06, H * 0.88),
            pt(cx, H * 0.95),
            pt(cx + W * 0.06, H * 0.88),
            pt(cx + W * 0.14, H * 0.93),
            pt(cx + W * 0.16, H * 0.84),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.875),
          r: round2(W * 0.03),
          role: 'primary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Puffed sleeves visible from back
        {
          kind: 'circle',
          cx: round2(cx - W * 0.21),
          cy: round2(H * 0.51),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.21),
          cy: round2(H * 0.51),
          r: round2(W * 0.085),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of flared princess ballgown
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.56),
            pt(cx + W * 0.16, H * 0.56),
            pt(cx + W * 0.36, H * 0.1),
            pt(cx, H * 0.08),
            pt(cx - W * 0.36, H * 0.1),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lavender sash bow & trailing ribbons on back of waist
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.44),
            pt(cx - W * 0.18, H * 0.5),
            pt(cx - W * 0.16, H * 0.39),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.44),
            pt(cx + W * 0.18, H * 0.5),
            pt(cx + W * 0.16, H * 0.39),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.04, H * 0.41), pt(cx - W * 0.11, H * 0.22)],
          role: 'secondary',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.04, H * 0.41), pt(cx + W * 0.11, H * 0.22)],
          role: 'secondary',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.44),
          r: round2(W * 0.055),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of honey-gold hair crown & long braided plait (fixedHex!)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: round2(headR * 1.06),
          role: 'roof',
          fixedHex: '#e6c280',
          stroke: 'major',
          bwFill: 'white',
        },
        ...[0.58, 0.51, 0.44, 0.37].map(
          (yf, idx): ArtPrimitive => ({
            kind: 'poly',
            points: ovalPolygon(cx, H * yf, W * (0.095 - idx * 0.01), H * 0.045, 10),
            role: 'roof',
            fixedHex: '#e6c280',
            stroke: 'major',
            bwFill: 'white',
            smooth: true,
          }),
        ),
        // Ribbon tie at tip of princess braid
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.33),
          r: round2(W * 0.045),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Golden crown back band
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.15, H * 0.84),
            pt(cx - W * 0.12, H * 0.92),
            pt(cx, H * 0.94),
            pt(cx + W * 0.12, H * 0.92),
            pt(cx + W * 0.15, H * 0.84),
          ],
          role: 'accent',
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

  // 12. Star Wizard (Core Closed-Base A-Frame Standee)
  {
    id: 'castle-wizard-standee',
    world: 'storybook-castle',
    name: { en: 'Star Wizard', de: 'Sternenzauberer' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 34, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_WIZARD_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.18, H * 0.155));
      const headY = round2(H * 0.61);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Sweeping starry twilight wizard cloak & robe
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.52),
            pt(cx + W * 0.22, H * 0.52),
            pt(cx + W * 0.34, H * 0.1),
            pt(cx - W * 0.34, H * 0.1),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Mystic lavender cloak hem trim & center sash
        {
          kind: 'rect',
          x: round2(cx - W * 0.3),
          y: round2(H * 0.1),
          w: round2(W * 0.6),
          h: round2(H * 0.055),
          rx: 0.8,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Crescent moon & golden stars embroidered on wizard cloak
        {
          kind: 'poly',
          points: crescentMoonPolygon(cx - W * 0.12, H * 0.24, W * 0.085, 0.58, 22, 10),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.14, H * 0.23, W * 0.072, W * 0.032),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Left flared wizard robe sleeve + hand cradling a mini spellbook
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.5),
            pt(cx - W * 0.36, H * 0.42),
            pt(cx - W * 0.32, H * 0.31),
            pt(cx - W * 0.18, H * 0.37),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.37),
          y: round2(H * 0.34),
          w: round2(W * 0.14),
          h: round2(H * 0.14),
          rx: 0.9,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx - W * 0.3, H * 0.41, W * 0.045, W * 0.02),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.28),
          cy: round2(H * 0.35),
          r: round2(W * 0.052),
          role: 'foliage',
          fixedHex: SKIN_CARAMEL,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Right flared wizard robe sleeve + hand gripping carved magic wand
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.5),
            pt(cx + W * 0.36, H * 0.43),
            pt(cx + W * 0.32, H * 0.32),
            pt(cx + W * 0.18, H * 0.37),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Carved magic wand held on right side with soft golden magic glow
        {
          kind: 'circle',
          cx: round2(cx + W * 0.33),
          cy: round2(H * 0.56),
          r: round2(W * 0.1),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.26, H * 0.36), pt(cx + W * 0.33, H * 0.55)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.33, H * 0.56, W * 0.082, W * 0.036),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.29),
          cy: round2(H * 0.41),
          r: round2(W * 0.052),
          role: 'foliage',
          fixedHex: SKIN_CARAMEL,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Friendly warm wizard face (fixedHex skin!)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'foliage',
          fixedHex: SKIN_CARAMEL,
          stroke: 'major',
          bwFill: 'white',
        },
        // Long fluffy scalloped snowy wizard beard (fixedHex white beard!)
        {
          kind: 'poly',
          points: [
            pt(cx - headR * 0.88, headY - headR * 0.15),
            pt(cx + headR * 0.88, headY - headR * 0.15),
            pt(cx + headR * 0.72, H * 0.38),
            pt(cx, H * 0.31),
            pt(cx - headR * 0.72, H * 0.38),
          ],
          role: 'trim',
          fixedHex: '#f8f4ec',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - headR * 0.28, H * 0.48), pt(cx - headR * 0.16, H * 0.37)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + headR * 0.28, H * 0.48), pt(cx + headR * 0.16, H * 0.37)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        ...characterFacePrimitives(cx, headY + headR * 0.06, headR * 0.85, {
          eyeRole: 'primary',
          scleraRole: 'trim',
          cheekRole: 'secondary',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          showBrows: true,
        }),
        // Wide-brimmed pointed starry wizard hat safely framed inside top sticker halo
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.33, H * 0.05, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.72),
            pt(cx - W * 0.06, H * 0.94),
            pt(cx + W * 0.12, H * 0.93),
            pt(cx + W * 0.22, H * 0.72),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lavender hatband & twinkling hat star
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.72),
          w: round2(W * 0.38),
          h: round2(H * 0.045),
          rx: 0.7,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.02, H * 0.83, W * 0.075, W * 0.034),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Flared wizard sleeves visible on back silhouette
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.52),
            pt(cx - W * 0.36, H * 0.43),
            pt(cx - W * 0.32, H * 0.32),
            pt(cx - W * 0.2, H * 0.36),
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
            pt(cx + W * 0.36, H * 0.43),
            pt(cx + W * 0.32, H * 0.32),
            pt(cx + W * 0.2, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Flowing starry wizard cape on back panel
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.23, H * 0.64),
            pt(cx + W * 0.23, H * 0.64),
            pt(cx + W * 0.35, H * 0.1),
            pt(cx - W * 0.35, H * 0.1),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Snowy elder hair peeking under back brim of wizard hat
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.64, W * 0.2, H * 0.08, 10),
          role: 'trim',
          fixedHex: '#f8f4ec',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Large crescent moon & starry constellation on back cape
        {
          kind: 'poly',
          points: crescentMoonPolygon(cx, H * 0.38, W * 0.14, 0.56, 24, 12),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx - W * 0.17, H * 0.23, W * 0.065, W * 0.03),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.18, H * 0.5, W * 0.06, W * 0.028),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.15, H * 0.21, W * 0.055, W * 0.025),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Back of pointed wizard hat & brim
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.32, H * 0.048, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.72),
            pt(cx - W * 0.12, H * 0.93),
            pt(cx + W * 0.06, H * 0.94),
            pt(cx + W * 0.22, H * 0.72),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.72),
          w: round2(W * 0.38),
          h: round2(H * 0.045),
          rx: 0.7,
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

  // 13. Meadow Unicorn (Bonus Closed-Base A-Frame Standee)
  {
    id: 'castle-unicorn-standee',
    world: 'storybook-castle',
    name: { en: 'Meadow Unicorn', de: 'Einhorn' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_UNICORN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.21, H * 0.175));
      const headY = round2(H * 0.65);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Flowing pastel mane cascading behind neck & shoulder
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.08, H * 0.76),
            pt(cx + W * 0.34, H * 0.66),
            pt(cx + W * 0.36, H * 0.4),
            pt(cx + W * 0.2, H * 0.32),
            pt(cx + W * 0.12, H * 0.52),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.14, H * 0.64),
            pt(cx + W * 0.32, H * 0.54),
            pt(cx + W * 0.28, H * 0.36),
            pt(cx + W * 0.16, H * 0.44),
          ],
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.72),
            pt(cx - W * 0.32, H * 0.6),
            pt(cx - W * 0.28, H * 0.42),
            pt(cx - W * 0.14, H * 0.48),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Subtle hind-leg hints tucked behind front legs for 3D-grounded unicorn stance
        {
          kind: 'rect',
          x: round2(cx - W * 0.29),
          y: round2(H * 0.115),
          w: round2(W * 0.11),
          h: round2(H * 0.16),
          rx: 1.1,
          role: 'primary',
          shade: -0.08,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.29),
          y: round2(H * 0.11),
          w: round2(W * 0.11),
          h: round2(H * 0.048),
          rx: 0.8,
          role: 'roof',
          shade: -0.08,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.18),
          y: round2(H * 0.115),
          w: round2(W * 0.11),
          h: round2(H * 0.16),
          rx: 1.1,
          role: 'primary',
          shade: -0.08,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.18),
          y: round2(H * 0.11),
          w: round2(W * 0.11),
          h: round2(H * 0.048),
          rx: 0.8,
          role: 'roof',
          shade: -0.08,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Plump storybook unicorn torso & front legs
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.25, H * 0.2, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Front legs & dainty rose hooves
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.1),
          w: round2(W * 0.13),
          h: round2(H * 0.18),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.07),
          y: round2(H * 0.1),
          w: round2(W * 0.13),
          h: round2(H * 0.18),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.095),
          w: round2(W * 0.13),
          h: round2(H * 0.055),
          rx: 0.9,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.07),
          y: round2(H * 0.095),
          w: round2(W * 0.13),
          h: round2(H * 0.055),
          rx: 0.9,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Starry unicorn chest/flank emblem
        {
          kind: 'poly',
          points: starPolygon(cx - W * 0.12, H * 0.36, W * 0.075, W * 0.034),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.12, H * 0.32, W * 0.055, W * 0.025),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Soft golden shimmer behind spiraled horn (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.87),
          r: round2(W * 0.12),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.32,
        },
        // Pointy unicorn ears safely inside top sticker halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.74),
            pt(cx - W * 0.16, H * 0.9),
            pt(cx - W * 0.06, H * 0.78),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.06, H * 0.78),
            pt(cx + W * 0.16, H * 0.9),
            pt(cx + W * 0.22, H * 0.74),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Spiraled golden unicorn horn safely framed inside warm cream sticker halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.065, H * 0.78),
            pt(cx, H * 0.96),
            pt(cx + W * 0.065, H * 0.78),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.045, H * 0.83), pt(cx + W * 0.04, H * 0.86)],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.032, H * 0.88), pt(cx + W * 0.025, H * 0.91)],
          role: 'roof',
          stroke: 'detail',
        },
        // Rounded pearly unicorn head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Pastel forelock curl over forehead
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.11, H * 0.76),
            pt(cx + W * 0.04, H * 0.81),
            pt(cx + W * 0.14, H * 0.72),
            pt(cx, H * 0.71),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Warm storybook eyes, rosy cheeks & soft muzzle
        ...characterFacePrimitives(cx, headY - headR * 0.06, headR * 0.9, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          snoutRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Rounded unicorn back & hindquarters
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.27, H * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Starry flank markings on back
        {
          kind: 'poly',
          points: starPolygon(cx - W * 0.14, H * 0.44, W * 0.065, W * 0.03),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.14, H * 0.42, W * 0.055, W * 0.025),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Back of unicorn head, ears & horn
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.06, H * 0.78),
            pt(cx, H * 0.95),
            pt(cx + W * 0.06, H * 0.78),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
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
        // Sweeping pastel mane running down the back of the neck
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.78),
            pt(cx + W * 0.12, H * 0.78),
            pt(cx + W * 0.16, H * 0.5),
            pt(cx, H * 0.44),
            pt(cx - W * 0.16, H * 0.52),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lush curled pastel unicorn tail sweeping across lower back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.06, H * 0.34),
            pt(cx + W * 0.22, H * 0.34),
            pt(cx + W * 0.32, H * 0.16),
            pt(cx + W * 0.12, H * 0.1),
            pt(cx - W * 0.16, H * 0.14),
            pt(cx - W * 0.1, H * 0.26),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx, H * 0.28),
            pt(cx + W * 0.16, H * 0.22),
            pt(cx + W * 0.06, H * 0.14),
          ],
          role: 'foliage',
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
