/**
 * Foldorio CC0-1.0 Catalog — World 5: Dino Valley (Dinotal)
 * 9 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  domeCrest,
  ovalPolygon,
  palmCrown,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  timberPlanks,
  vFoldWingBowProfile,
  vFoldWingPt,
} from './primitives.ts';

const DINO_VOLCANO_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#cbb49c',   // Warm basalt ridge
  secondary: '#dfd0bc', // Sunlit slope ash
  roof: '#e89b74',      // Friendly warm lava glow
  foliage: '#95be92',   // Prehistoric valley ferns
  accent: '#f0cc7c',    // Ember & sun highlight
  trim: '#f6f2ea',      // Puff cloud cream
};

const DINO_FERN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#97c294',   // Lush giant fern green
  secondary: '#b9d6a6', // Sunlit frond tips
  roof: '#d8b48a',      // Cycad bark tan
  foliage: '#8db88e',   // Mossy leaf canopy
  accent: '#e8c480',    // Warm valley spore gold
  trim: '#f5f1e6',      // Cream outline
};

const DINO_ROCK_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dfc29c',   // Canyon sandstone ochre
  secondary: '#cca982', // Layered cliff shadow
  roof: '#de9a78',      // Sunbaked mesa terracotta
  foliage: '#98bf92',   // Canyon sage shrub
  accent: '#edd28e',    // Sunlit ridge cream
  trim: '#f6f0e4',      // Paper cream
};

const DINO_NEST_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8b68c',   // Woven twig nest tan
  secondary: '#f2ead8', // Speckled cream eggshell
  roof: '#e4a284',      // Warm egg spots coral
  foliage: '#96bf93',   // Nesting fern leaves
  accent: '#a2c6d4',    // Blue speckled egg
  trim: '#f8f4ec',      // Bright shell highlight
};

const DINO_BRIDGE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d6b288',   // Fallen ancient cedar log
  secondary: '#c29c72', // Bark groove shadow
  roof: '#98bf92',      // Soft moss cushion
  foliage: '#8fb88e',   // Sprouting fern fronds
  accent: '#ebd082',    // Amber resin highlight
  trim: '#f5efe4',      // Cream trim
};

const DINO_PTERO_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c4dce6',   // Prehistoric valley sky
  secondary: '#e8a882', // Soaring pterosaur wings
  roof: '#df9476',      // Wing crest terracotta
  foliage: '#9ac296',   // Valley accent
  accent: '#f2d682',    // Warm valley sun
  trim: '#f8f5ee',      // Fluffy cloud cream
};

const DINO_TRACKS_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ec8d4',   // Prehistoric watering pond
  secondary: '#dfd0b4', // Soft muddy riverbank
  roof: '#cfa882',      // Bold dino footprints
  foliage: '#a4c798',   // Fern verge
  accent: '#c4e0e8',    // Pond ripple highlight
  trim: '#f6f1e6',      // Pebble cream
};

const DINO_TREX_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ec494',   // Friendly leafy T-Rex green
  secondary: '#d8e4b6', // Soft striped belly cream
  roof: '#e6a47e',      // Playful back spots coral
  foliage: '#8fb88d',   // Tail ridge green
  accent: '#f0d47e',    // Cheek & sparkle gold
  trim: '#f8f5ec',      // Paper cream
};

const DINO_TRIKE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e2a882',   // Warm terracotta Triceratops
  secondary: '#f0cfa8', // Scalloped frill apricot
  roof: '#9ac294',      // Tasty fern leaf green
  foliage: '#94bd92',   // Meadow base
  accent: '#f2d888',    // Stubby cream horns
  trim: '#f8f4ec',      // Highlight cream
};

function buildVolcanoWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  const puffPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.56);
  const puffRx = round2(Math.min(3.4, wingLen * 0.11));
  const puffRy = round2(Math.min(2.2, wingLen * 0.07));
  return [
    // Warm sunlit canyon slope wash
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.28),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.5, 0.24),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.54),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.54),
      ],
      role: 'secondary',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.16,
      opacity: 0.34,
      smooth: true,
    },
    // Volcanic rock slope strata lines
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.24),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.64, 0.18),
      ],
      role: 'secondary',
      stroke: 'detail',
      smooth: true,
    },
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.44),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.36),
      ],
      role: 'secondary',
      stroke: 'detail',
      smooth: true,
    },
    // Soft ember glow wash around lava ribbon
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.5),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.25, 0.46),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.17, 0.75),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.8),
      ],
      role: 'accent',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.32,
      smooth: true,
    },
    // Warm flowing lava ribbon near upper summit
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.56),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.52),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.72),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.04, 0.78),
      ],
      role: 'roof',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Puffy volcanic steam cloud near peak
    {
      kind: 'poly',
      points: ovalPolygon(puffPt.x, puffPt.y, puffRx, puffRy, 10),
      role: 'trim',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Prehistoric fern tuft along base
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.05),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.05),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.24),
      ],
      role: 'foliage',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
  ];
}

export const DINO_RECIPES: readonly CatalogRecipe[] = [
  // 1. Rumble Volcano (Starter Centerpiece V-Fold)
  {
    id: 'dino-volcano-vfold',
    world: 'dino-valley',
    name: { en: 'Rumble Volcano', de: 'Urzeit-Vulkan' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_VOLCANO_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.06);
      const wingArt = buildVolcanoWingArt(wingLen, ridgeLen, beta);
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

  // 2. Giant Fern Grove (Starter Parallel-Stage Prop)
  {
    id: 'dino-fern-grove',
    world: 'dino-valley',
    name: { en: 'Giant Fern Grove', de: 'Riesenfarn-Hain' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_FERN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Twin prehistoric cycad trunks
        {
          kind: 'rect',
          x: round2(W * 0.22),
          y: 0.8,
          w: round2(W * 0.14),
          h: round2(H * 0.36),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.64),
          y: 0.8,
          w: round2(W * 0.14),
          h: round2(H * 0.34),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Broad arching fern fronds
        {
          kind: 'poly',
          points: [
            pt(W * 0.06, H * 0.42),
            pt(W * 0.32, H * 0.86),
            pt(W * 0.56, H * 0.44),
            pt(W * 0.28, H * 0.32),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.44, H * 0.4),
            pt(W * 0.72, H * 0.88),
            pt(W * 0.94, H * 0.42),
            pt(W * 0.7, H * 0.32),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit frond highlight wash
        {
          kind: 'poly',
          points: [
            pt(W * 0.56, H * 0.58),
            pt(W * 0.72, H * 0.82),
            pt(W * 0.84, H * 0.56),
          ],
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
          smooth: true,
        },
        // Central frond veins
        {
          kind: 'polyline',
          points: [pt(W * 0.28, H * 0.36), pt(W * 0.32, H * 0.78)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.7, H * 0.36), pt(W * 0.72, H * 0.8)],
          role: 'trim',
          stroke: 'detail',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.2, D * 0.32)),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.68),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.2, D * 0.32)),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: palmCrown(W, H, crestH),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 3. Canyon Boulders (Starter Parallel-Stage Prop, hosts children)
  {
    id: 'dino-rock-arch',
    world: 'dino-valley',
    name: { en: 'Canyon Boulders', de: 'Felsbogen' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 42, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_ROCK_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Sandstone canyon strata
        {
          kind: 'polyline',
          points: [pt(2, H * 0.76), pt(W - 2, H * 0.72)],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(2, H * 0.54), pt(W - 2, H * 0.58)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Soft mesa shadow under upper canyon ledge
        {
          kind: 'rect',
          x: 2,
          y: round2(H * 0.7),
          w: round2(W - 4),
          h: 2.6,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.24,
        },
        // Printed sunlit canyon arch cave opening (zero cutout!)
        {
          kind: 'arch',
          cx: round2(W / 2),
          y: 0.5,
          w: round2(W * 0.46),
          h: round2(H * 0.56),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rounded boulders flanking arch
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.18, H * 0.22, W * 0.14, H * 0.16, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.82, H * 0.22, W * 0.14, H * 0.16, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Prehistoric moss shrub on right ledge
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.76, H * 0.72, 4.6, 2.8, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.34, Math.max(3, D * 0.3), 12),
          role: 'secondary',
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

  // 4. Dino Egg Nest (Mid-stage / Foreground V-Fold)
  {
    id: 'dino-nest-vfold',
    world: 'dino-valley',
    name: { en: 'Dino Egg Nest', de: 'Dino-Eiernest' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_NEST_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const egg1 = vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.3);
      const egg2 = vFoldWingPt(wingLen, ridgeLen, beta, 0.48, 0.24);
      const wingArt: ArtPrimitive[] = [
        // Woven twig nest base bowl
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.22),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Two oversized spotted dino eggs nestled inside
        {
          kind: 'poly',
          points: ovalPolygon(egg1.x, egg1.y, 3.2, 4.4, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(egg2.x, egg2.y, 2.8, 3.8, 12),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cute egg spot
        {
          kind: 'circle',
          cx: round2(egg1.x + 0.6),
          cy: round2(egg1.y + 0.8),
          r: 1.2,
          role: 'roof',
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

  // 5. Fallen Tree Bridge (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'dino-bone-bridge',
    world: 'dino-valley',
    name: { en: 'Fallen Tree Bridge', de: 'Baumstamm-Brücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 46, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: DINO_BRIDGE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Mossy top bark rim
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 5.2),
          w: round2(W - 3),
          h: 3.8,
          rx: 1.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Ancient bark grain ridges
        ...timberPlanks(2, 2.5, W - 4, H - 8.5, 4, 'secondary'),
        // Left & right gnarled trunk knot rings
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.42),
          r: 3.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.42),
          r: 3.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Center prehistoric moss tuft
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.46, 5.2, 2.8, 10),
          role: 'foliage',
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

  // 6. Soaring Pterosaur (Mounted Child Compact V-Fold Topper)
  {
    id: 'dino-ptero-cloud',
    world: 'dino-valley',
    name: { en: 'Soaring Pterosaur', de: 'Flugsaurier' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 32, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: DINO_PTERO_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const cloudPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.2);
      const wingArt: ArtPrimitive[] = [
        // Soaring pterosaur broad wings (strictly inside u + v <= 0.86)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.46),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.5),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.64),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Puffy valley cloud below
        {
          kind: 'poly',
          points: ovalPolygon(cloudPt.x, cloudPt.y, 4.0, 2.3, 10),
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

  // 7. Muddy Tracks & Pond (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'dino-tracks-decal',
    world: 'dino-valley',
    name: { en: 'Muddy Tracks & Pond', de: 'Dino-Spuren & Teich' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_TRACKS_PALETTE,
    buildProfile: (_sizeMm, _palette, stageContext) => {
      const stageW = stageContext?.stageWidthMm ?? 180;
      const halfD = stageContext?.stageHalfDepthMm ?? 63;
      const marginX = 10;
      const usableW = Math.max(80, stageW - marginX * 2);
      const yMin = 3;
      const yMax = Math.max(24, halfD - 20);
      const h = yMax - yMin;
      const cx = stageW / 2;

      const makeFootprint = (fx: number, fy: number): ArtPrimitive[] => [
        {
          kind: 'circle',
          cx: round2(fx),
          cy: round2(fy),
          r: 2.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(fx - 2.6),
          cy: round2(fy - 2.6),
          r: 1.3,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(fx),
          cy: round2(fy - 3.4),
          r: 1.4,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(fx + 2.6),
          cy: round2(fy - 2.6),
          r: 1.3,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const art: ArtPrimitive[] = [
        // Muddy valley bank patch
        {
          kind: 'poly',
          points: ovalPolygon(cx + usableW * 0.14, yMin + h * 0.56, usableW * 0.34, h * 0.38, 16),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Prehistoric watering pond
        {
          kind: 'poly',
          points: ovalPolygon(cx + usableW * 0.16, yMin + h * 0.58, usableW * 0.24, h * 0.26, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Marching 3-toed dino tracks across the left meadow
        ...makeFootprint(marginX + usableW * 0.12, yMin + h * 0.72),
        ...makeFootprint(marginX + usableW * 0.24, yMin + h * 0.52),
        ...makeFootprint(marginX + usableW * 0.36, yMin + h * 0.36),
        // Pond ripple line
        {
          kind: 'polyline',
          points: [
            pt(cx + usableW * 0.08, yMin + h * 0.58),
            pt(cx + usableW * 0.18, yMin + h * 0.62),
            pt(cx + usableW * 0.26, yMin + h * 0.56),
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

  // 8. Friendly T-Rex (Closed-Base A-Frame Standee)
  {
    id: 'dino-trex-standee',
    world: 'dino-valley',
    name: { en: 'Friendly T-Rex', de: 'Kleiner T-Rex' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_TREX_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Sturdy T-Rex body & tail curve
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.04, H * 0.34, W * 0.3, H * 0.25, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft cream belly patch
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.02, H * 0.31, W * 0.18, H * 0.18, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Playful back spots
        {
          kind: 'circle',
          cx: round2(cx - W * 0.22),
          cy: round2(H * 0.42),
          r: 1.5,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.72,
        },
        // Big cheerful rounded T-Rex head
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.58),
          w: round2(W * 0.56),
          h: round2(H * 0.28),
          rx: 3.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit brow highlight
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.79),
          w: round2(W * 0.38),
          h: 1.8,
          rx: 0.8,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.4,
        },
        // Warm rosy cheek glow
        {
          kind: 'circle',
          cx: round2(cx + W * 0.16),
          cy: round2(H * 0.67),
          r: 1.6,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.45,
        },
        // Friendly eye & happy smile
        {
          kind: 'circle',
          cx: round2(cx + W * 0.06),
          cy: round2(H * 0.74),
          r: 1.5,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.04, H * 0.64), pt(cx + W * 0.14, H * 0.62), pt(cx + W * 0.24, H * 0.65)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
        // Cute tiny T-Rex waving arm
        {
          kind: 'rect',
          x: round2(cx + W * 0.18),
          y: round2(H * 0.42),
          w: round2(W * 0.18),
          h: 3.0,
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.42, W * 0.28, H * 0.32, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.62),
          r: 2.2,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.4),
          r: 2.4,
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

  // 9. Leaf Triceratops (Closed-Base A-Frame Standee)
  {
    id: 'dino-trike-standee',
    world: 'dino-valley',
    name: { en: 'Leaf Triceratops', de: 'Triceratops' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_TRIKE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Sturdy Triceratops body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.3, W * 0.32, H * 0.22, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Broad scalloped crest frill behind head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.66),
          r: round2(W * 0.34),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit frill rim highlight
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.82, W * 0.22, H * 0.06, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.4,
          smooth: true,
        },
        // Cheerful Triceratops face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.6),
          r: round2(W * 0.22),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft rosy cheeks on Triceratops
        {
          kind: 'circle',
          cx: round2(cx - 3.4),
          cy: round2(H * 0.56),
          r: 1.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.42,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.4),
          cy: round2(H * 0.56),
          r: 1.2,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.42,
        },
        // Three cute stubby horns
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.72),
            pt(cx - W * 0.22, H * 0.9),
            pt(cx - W * 0.06, H * 0.76),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.06, H * 0.76),
            pt(cx + W * 0.22, H * 0.9),
            pt(cx + W * 0.16, H * 0.72),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly eyes
        {
          kind: 'circle',
          cx: round2(cx - 2.4),
          cy: round2(H * 0.62),
          r: 1.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.4),
          cy: round2(H * 0.62),
          r: 1.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tasty green fern leaf snack
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.24, H * 0.44, 3.4, 2.0, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.3, H * 0.24, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.68),
          r: round2(W * 0.3),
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
];
