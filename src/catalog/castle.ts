/**
 * Foldorio CC0-1.0 Catalog — World 1: Storybook Castle (Märchenburg)
 * 10 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  archWindow,
  brickCourses,
  crenellatedTop,
  ovalPolygon,
  pointedSpireCrest,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  shieldPolygon,
  starPolygon,
  steppedBattlementCrest,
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
      const crestH = safeCrestHeight(3.5, d2);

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
          ridgeCrestProfile: steppedBattlementCrest(w2, h2, crestH),
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 2. Corner Watchtower (Starter Tall Mixed-Tab Parallel-Stage Prop)
  {
    id: 'castle-watchtower',
    world: 'storybook-castle',
    name: { en: 'Corner Watchtower', de: 'Wachturm' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 32, heightMm: 36, depthMm: 11 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(5.5, D);
      const riserArt: ArtPrimitive[] = [
        // Roof overhang cast shadow beneath turret cornice
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 8.2),
          w: round2(W - 3),
          h: 2.8,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Terracotta turret cornice band
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 5.6),
          w: round2(W - 3),
          h: 4.4,
          rx: 1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit top cornice highlight
        {
          kind: 'rect',
          x: 2.2,
          y: round2(H - 2.8),
          w: round2(W - 4.4),
          h: 1.4,
          rx: 0.6,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Tall limestone watchtower masonry courses
        ...brickCourses(1.8, 3.8, W - 3.6, H - 10.2, 5, 3, 'secondary'),
        // Warm glowing lantern halo behind upper lookout window
        {
          kind: 'arch',
          cx: round2(W / 2),
          y: round2(H * 0.44),
          w: round2(W * 0.46),
          h: round2(H * 0.32),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        ...archWindow(W / 2, H * 0.46, W * 0.34, H * 0.27, 'accent', 'trim'),
        // Lower sentry timber doorway (printed, zero cutout)
        {
          kind: 'arch',
          cx: round2(W / 2),
          y: 0.8,
          w: round2(W * 0.34),
          h: round2(H * 0.28),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W / 2, 1.2), pt(W / 2, H * 0.26)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.36, H * 0.14), pt(W * 0.64, H * 0.14)],
          role: 'trim',
          stroke: 'detail',
        },
        // Base stone plinth ledges flanking doorway
        {
          kind: 'rect',
          x: 1.5,
          y: 0.8,
          w: round2(W * 0.18),
          h: 3.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          shade: -0.1,
        },
        {
          kind: 'rect',
          x: round2(W - 1.5 - W * 0.18),
          y: 0.8,
          w: round2(W * 0.18),
          h: 3.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          shade: -0.1,
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 2,
          y: 1.8,
          w: round2(W - 4),
          h: round2(Math.max(4, D - 3.6)),
          rx: 1.2,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        preferredTabPlacement: { front: 'outward', back: 'inward' },
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: steppedBattlementCrest(W, H, crestH),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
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
      const crestH = safeCrestHeight(7.5, D);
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
        ridgeCrestProfile: crenellatedTop(W, H, crestH, 3),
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
      const art: ArtPrimitive[] = [
        // Top timber rail
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 5),
          w: round2(W - 3),
          h: 3.8,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        ...timberPlanks(2, 2, W - 4, H - 7.5, 4, 'secondary'),
        // Left & right chain posts
        {
          kind: 'rect',
          x: 4,
          y: 2,
          w: 3.5,
          h: round2(H - 4),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W - 7.5),
          y: 2,
          w: 3.5,
          h: round2(H - 4),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Center bridge crest emblem
        {
          kind: 'circle',
          cx: round2(W / 2),
          cy: round2(H * 0.44),
          r: round2(Math.min(4.2, H * 0.2)),
          role: 'trim',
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
      const wingArt: ArtPrimitive[] = [
        // Blank pennant field for kids to color
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.12),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.12),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.62),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Heraldic stripe
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.34),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.22),
          ],
          role: 'accent',
          stroke: 'detail',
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
      const cloudCenter = vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.24);
      const moonCenter = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.52);
      const wingArt: ArtPrimitive[] = [
        // Moonbeam soft halo
        {
          kind: 'circle',
          cx: moonCenter.x,
          cy: moonCenter.y,
          r: 4.2,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.28,
        },
        // Puffy cloud puffs
        {
          kind: 'poly',
          points: ovalPolygon(cloudCenter.x, cloudCenter.y, 4.8, 2.8, 12),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Golden storybook moon
        {
          kind: 'circle',
          cx: moonCenter.x,
          cy: moonCenter.y,
          r: 3.1,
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
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Subtle grounding shadow beneath knight boots
        {
          kind: 'poly',
          points: ovalPolygon(cx, 2.4, W * 0.34, 1.4, 10),
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
          smooth: true,
        },
        // Tunic body
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: 2.5,
          w: round2(W * 0.56),
          h: round2(H * 0.44),
          rx: 2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tunic shoulder highlight
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.38),
          w: round2(W * 0.48),
          h: round2(H * 0.07),
          rx: 1.2,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
        },
        // Friendly helmet & visor
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.68),
          r: round2(W * 0.24),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Metallic cream sheen on top-left of helmet
        {
          kind: 'circle',
          cx: round2(cx - W * 0.08),
          cy: round2(H * 0.74),
          r: round2(W * 0.09),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.24,
          opacity: 0.45,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.65),
          w: round2(W * 0.32),
          h: 2.6,
          rx: 1,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Bright friendly eyes peeking through visor
        {
          kind: 'circle',
          cx: round2(cx - 1.8),
          cy: round2(H * 0.69),
          r: 0.7,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        {
          kind: 'circle',
          cx: round2(cx + 1.8),
          cy: round2(H * 0.69),
          r: 0.7,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.25,
        },
        // Plume crest
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.89, W * 0.18, 2.4, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Open heraldic coloring shield
        {
          kind: 'poly',
          points: shieldPolygon(cx + W * 0.16, H * 0.34, W * 0.34, H * 0.32),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.16, H * 0.35, 2.4, 1.1),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        // Flowing royal cape on back panel
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.62),
            pt(cx + W * 0.24, H * 0.62),
            pt(cx + W * 0.34, 3),
            pt(cx - W * 0.34, 3),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.21),
          role: 'primary',
          stroke: 'major',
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
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Wide scalloped wings
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.14, H * 0.48),
            pt(cx - W * 0.42, H * 0.64),
            pt(cx - W * 0.38, H * 0.32),
            pt(cx - W * 0.14, H * 0.28),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.14, H * 0.48),
            pt(cx + W * 0.42, H * 0.64),
            pt(cx + W * 0.38, H * 0.32),
            pt(cx + W * 0.14, H * 0.28),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly round dragon belly
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.24, H * 0.23, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm belly sheen
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.14, H * 0.12, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.38,
          smooth: true,
        },
        // Smiling dragon head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.68),
          r: round2(W * 0.23),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft rosy dragon cheeks
        {
          kind: 'circle',
          cx: round2(cx - 3.4),
          cy: round2(H * 0.64),
          r: 1.3,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.45,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.4),
          cy: round2(H * 0.64),
          r: 1.3,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.45,
        },
        // Cute eyes & happy smile
        {
          kind: 'circle',
          cx: round2(cx - 2.2),
          cy: round2(H * 0.72),
          r: 1.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.2),
          cy: round2(H * 0.72),
          r: 1.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - 2.0, H * 0.63), pt(cx, H * 0.6), pt(cx + 2.0, H * 0.63)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
        // Golden tiny crown
        {
          kind: 'poly',
          points: [
            pt(cx - 3.2, H * 0.87),
            pt(cx - 2.0, H * 0.94),
            pt(cx, H * 0.89),
            pt(cx + 2.0, H * 0.94),
            pt(cx + 3.2, H * 0.87),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.38, W * 0.26, H * 0.26, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Dorsal scale bumps down the back
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.62),
          r: 2.2,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.44),
          r: 2.2,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.26),
          r: 2.0,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'standee',
        silhouetteOutline: aFrameSilhouette(W, H, topBridge, 0.94, 0.88),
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
      const crestH = safeCrestHeight(3.5, d2);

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

      // Upper story: Clock & Terracotta Steeple (24 × 25 × 8 nominal, C2 = 3.5)
      const clockR = round2(Math.min(4.2, w2 * 0.19, h2 * 0.17));
      const clockY = round2(h2 * 0.52);
      const upperRiserArt: ArtPrimitive[] = [
        // Belfry stone courses
        ...brickCourses(1.6, 1.4, w2 - 3.2, h2 * 0.66, 3, 3, 'secondary'),
        // Steeple roof overhang shadow
        {
          kind: 'rect',
          x: 1.4,
          y: round2(h2 * 0.68),
          w: round2(w2 - 2.8),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Terracotta spire steeple roof spanning top 30%
        {
          kind: 'poly',
          points: [
            pt(1.2, h2 * 0.72),
            pt(w2 - 1.2, h2 * 0.72),
            pt(w2 * 0.74, h2 - 0.8),
            pt(w2 * 0.26, h2 - 0.8),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit left steeple slope highlight
        {
          kind: 'poly',
          points: [
            pt(2.4, h2 * 0.74),
            pt(w2 * 0.5, h2 * 0.74),
            pt(w2 * 0.48, h2 - 1.2),
            pt(w2 * 0.3, h2 - 1.2),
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
];
