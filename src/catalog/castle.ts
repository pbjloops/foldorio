/**
 * Foldorio CC0-1.0 Catalog — World 1: Storybook Castle (Märchenburg)
 * 9 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  archWindow,
  brickCourses,
  crenellatedTop,
  domeCrest,
  ovalPolygon,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  shieldPolygon,
  starPolygon,
  timberPlanks,
  vFoldWingBowProfile,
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

function buildCastleKeepWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  const art: ArtPrimitive[] = [];
  // Stone masonry courses along the wing
  for (const v of [0.18, 0.34, 0.5, 0.66]) {
    const uMax = Math.max(0.12, 0.88 - v);
    art.push({
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, v),
        vFoldWingPt(wingLen, ridgeLen, beta, uMax, v),
      ],
      role: 'secondary',
      stroke: 'detail',
    });
  }
  // Tall pointed-arch castle window (printed, zero cutout)
  const wPoly = [
    vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.14),
    vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.14),
    vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.38),
    vFoldWingPt(wingLen, ridgeLen, beta, 0.31, 0.48),
    vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.38),
  ];
  art.push({
    kind: 'poly',
    points: wPoly,
    role: 'accent',
    stroke: 'major',
    bwFill: 'white',
  });
  // Decorative crenellation band near upper ridge
  const bandPoly = [
    vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.68),
    vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.68),
    vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.78),
    vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.78),
  ];
  art.push({
    kind: 'poly',
    points: bandPoly,
    role: 'roof',
    stroke: 'major',
    bwFill: 'white',
  });
  return art;
}

export const CASTLE_RECIPES: readonly CatalogRecipe[] = [
  // 1. Grand Castle Keep (Starter Centerpiece V-Fold)
  {
    id: 'castle-keep-vfold',
    world: 'storybook-castle',
    name: { en: 'Grand Castle Keep', de: 'Burgturm' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 54, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.07);
      const wingArt = buildCastleKeepWingArt(wingLen, ridgeLen, beta);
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

  // 2. Corner Watchtower (Starter Parallel-Stage Prop)
  {
    id: 'castle-watchtower',
    world: 'storybook-castle',
    name: { en: 'Corner Watchtower', de: 'Wachturm' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 34, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: CASTLE_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Roof cornice band
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 5.5),
          w: round2(W - 3),
          h: 4.5,
          rx: 1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        ...brickCourses(2, 2, W - 4, H - 8.5, 4, 3, 'secondary'),
        ...archWindow(W / 2, H * 0.34, W * 0.36, H * 0.34, 'accent', 'trim'),
        // Base plinth band
        {
          kind: 'rect',
          x: 1.5,
          y: 0.8,
          w: round2(W - 3),
          h: 3.5,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 2,
          y: 2,
          w: round2(W - 4),
          h: round2(Math.max(4, D - 4)),
          rx: 1.5,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: domeCrest(W, H, crestH, 0.74, 6),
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
        ...brickCourses(2, 2, W - 4, H - 4, 4, 4, 'secondary'),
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
        // Puffy cloud puffs
        {
          kind: 'poly',
          points: ovalPolygon(cloudCenter.x, cloudCenter.y, 4.8, 2.8, 12),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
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
        // Plume crest
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.89, W * 0.18, 2.4, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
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
        },
        // Friendly round dragon belly
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.24, H * 0.23, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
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
        // Cute eyes & cheek dots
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
];
