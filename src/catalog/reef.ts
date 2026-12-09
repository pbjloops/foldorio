/**
 * Foldorio CC0-1.0 Catalog — World 6: Coral Reef (Korallenriff)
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
  starPolygon,
  timberPlanks,
  vFoldWingBowProfile,
  vFoldWingPt,
} from './primitives.ts';

const REEF_ARCH_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e8a898',   // Sunlit pink-coral arch
  secondary: '#9fd0dc', // Clear reef lagoon teal
  roof: '#f0b88a',      // Sea fan peach
  foliage: '#94c4ab',   // Swaying sea grass mint
  accent: '#f4dc86',    // Sunbeam & starfish gold
  trim: '#f8f6f0',      // Pearl & bubble cream
};

const REEF_KELP_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#93c3a8',   // Lush kelp sea-green
  secondary: '#b4dac2', // Sunlit kelp leaf
  roof: '#e8a692',      // Friendly reef fish coral
  foliage: '#8abca2',   // Deep frond sage
  accent: '#f2d884',    // Shimmering bubbles gold
  trim: '#f7f8f4',      // Seafoam highlight
};

const REEF_GARDEN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#ebb09c',   // Coral garden salmon-pink
  secondary: '#d8c2de', // Sea anemone lavender
  roof: '#f0c488',      // Brain coral apricot
  foliage: '#96c4aa',   // Seaweed sprig
  accent: '#f4dc86',    // Starfish gold
  trim: '#f8f5ef',      // Shell cream
};

const REEF_CLAM_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e4c2d4',   // Pastel mother-of-pearl shell
  secondary: '#f2e0e8', // Scallop flute blush
  roof: '#e8a696',      // Coral rim
  foliage: '#98c4ae',   // Kelp bed mint
  accent: '#f6e49c',    // Gleaming giant pearl
  trim: '#f9f7f4',      // Sparkle cream
};

const REEF_SHIPWRECK_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d4ba96',   // Sunken oak deck plank
  secondary: '#c2a682', // Weathered timber shade
  roof: '#e6a492',      // Encrusted coral cluster
  foliage: '#94c2a8',   // Draped seaweed
  accent: '#edd284',    // Brass porthole ring
  trim: '#f6f2e8',      // Foam cream
};

const REEF_FISH_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b4dce6',   // Bright reef water
  secondary: '#f0b886', // Clownfish apricot
  roof: '#e89e8c',      // Coral fin pink
  foliage: '#96c4ae',   // Sea grass accent
  accent: '#f4dc86',    // Sunlit bubble gold
  trim: '#f9f8f4',      // White fish stripe
};

const REEF_SEABED_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9fd0dc',   // Turquoise reef swirl
  secondary: '#eddcb8', // Warm rippled seabed sand
  roof: '#e8a28e',      // Five-point coral starfish
  foliage: '#9ac6ae',   // Sea-grass tufts
  accent: '#f2d884',    // Golden scallop shells
  trim: '#f8f5ee',      // Sand ripple cream
};

const REEF_TURTLE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#94c4a2',   // Friendly sea turtle green
  secondary: '#b8d8b6', // Flipper sage
  roof: '#d8ba8c',      // Patterned carapace ochre
  foliage: '#8cb898',   // Seaweed base
  accent: '#f2d886',    // Shell highlight gold
  trim: '#f8f6f0',      // Paper cream
};

const REEF_OCTOPUS_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e8a49c',   // Playful coral-rose octopus
  secondary: '#f2c4bc', // Soft tentacle blush
  roof: '#d8b6d8',      // Mantle spot lavender
  foliage: '#96c4ac',   // Reef kelp base
  accent: '#f4dc86',    // Bubble & suction gold
  trim: '#f9f6f2',      // Eye highlight cream
};

function buildReefArchWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  const bubble1 = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.62);
  const bubble2 = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.52);
  return [
    // Soft shimmering sunbeam reef caustic wash
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.36),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.32),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.72),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.76),
      ],
      role: 'accent',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.2,
      opacity: 0.26,
      smooth: true,
    },
    // Layered coral fan terrace along lower wing
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.06),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.28),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.32),
      ],
      role: 'roof',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Swaying sea-grass frond ribbon
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.34),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.34),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.56),
      ],
      role: 'foliage',
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Soft translucent bubble shimmer halo
    {
      kind: 'circle',
      cx: bubble1.x,
      cy: bubble1.y,
      r: 3.6,
      role: 'trim',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.15,
      opacity: 0.32,
    },
    // Rising reef bubbles
    {
      kind: 'circle',
      cx: bubble1.x,
      cy: bubble1.y,
      r: 2.6,
      role: 'trim',
      stroke: 'major',
      bwFill: 'white',
    },
    {
      kind: 'circle',
      cx: bubble2.x,
      cy: bubble2.y,
      r: 1.9,
      role: 'accent',
      stroke: 'major',
      bwFill: 'white',
    },
  ];
}

export const REEF_RECIPES: readonly CatalogRecipe[] = [
  // 1. Sunlit Coral Arch (Starter Centerpiece V-Fold)
  {
    id: 'reef-arch-vfold',
    world: 'coral-reef',
    name: { en: 'Sunlit Coral Arch', de: 'Korallenbogen' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_ARCH_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.08);
      const wingArt = buildReefArchWingArt(wingLen, ridgeLen, beta);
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

  // 2. Swaying Kelp Forest (Starter Parallel-Stage Prop)
  {
    id: 'reef-kelp-forest',
    world: 'coral-reef',
    name: { en: 'Swaying Kelp Forest', de: 'Seetangwald' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_KELP_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Tall wavy kelp stems
        {
          kind: 'polyline',
          points: [pt(W * 0.24, 1), pt(W * 0.2, H * 0.45), pt(W * 0.28, H * 0.9)],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.72, 1), pt(W * 0.78, H * 0.48), pt(W * 0.7, H * 0.9)],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        // Broad swaying kelp leaf ovals
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.26, H * 0.34, 5.2, 2.8, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.22, H * 0.68, 4.8, 2.6, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.74, H * 0.56, 5.2, 2.8, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly little coral fish peeking in center
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.46, 5.0, 3.0, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rising bubbles
        {
          kind: 'circle',
          cx: round2(W * 0.52),
          cy: round2(H * 0.76),
          r: 2.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.0, D * 0.3)),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.68),
          cy: round2(D * 0.5),
          r: round2(Math.min(4.0, D * 0.3)),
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

  // 3. Coral Garden (Starter Parallel-Stage Prop, hosts children)
  {
    id: 'reef-anemone-mound',
    world: 'coral-reef',
    name: { en: 'Coral Garden', de: 'Korallengarten' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 44, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_GARDEN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const riserArt: ArtPrimitive[] = [
        // Domed lavender sea anemone mound
        {
          kind: 'arch',
          cx: round2(W * 0.34),
          y: 1.0,
          w: round2(W * 0.44),
          h: round2(H * 0.64),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit anemone crown highlight
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.32, H * 0.52, W * 0.12, H * 0.08, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.38,
          smooth: true,
        },
        // Apricot brain-coral dome
        {
          kind: 'arch',
          cx: round2(W * 0.7),
          y: 1.0,
          w: round2(W * 0.42),
          h: round2(H * 0.52),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit coral dome highlight
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.68, H * 0.42, W * 0.11, H * 0.07, 10),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
          smooth: true,
        },
        // Cheerful starfish perched in foreground
        {
          kind: 'poly',
          points: starPolygon(W * 0.5, H * 0.24, 4.2, 2.0),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rising bubbles above garden
        {
          kind: 'circle',
          cx: round2(W * 0.52),
          cy: round2(H * 0.78),
          r: 2.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.34, Math.max(3, D * 0.3), 12),
          role: 'roof',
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

  // 4. Giant Pearl Shell (Mid-stage / Foreground V-Fold)
  {
    id: 'reef-clam-vfold',
    world: 'coral-reef',
    name: { en: 'Giant Pearl Shell', de: 'Perlenmuschel' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_CLAM_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const pearlPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.26);
      const wingArt: ArtPrimitive[] = [
        // Fluted shell rib rays
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.66, 0.24),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.52),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        // Gleaming giant pearl circle
        {
          kind: 'circle',
          cx: pearlPt.x,
          cy: pearlPt.y,
          r: 4.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(pearlPt.x - 1.0),
          cy: round2(pearlPt.y + 1.0),
          r: 1.2,
          role: 'trim',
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

  // 5. Sunken Deck Bridge (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'reef-shipwreck-bridge',
    world: 'coral-reef',
    name: { en: 'Sunken Deck Bridge', de: 'Wrack-Steg' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: REEF_SHIPWRECK_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, H - 5, 4, 'secondary'),
        // Twin sunken brass portholes
        {
          kind: 'circle',
          cx: round2(W * 0.3),
          cy: round2(H * 0.5),
          r: 3.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.7),
          cy: round2(H * 0.5),
          r: 3.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Encrusted coral cluster in middle
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.28, 4.8, 2.8, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Draped sea-moss band along top rail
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
      ];
      return {
        primitive: 'cross-bridge',
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Bubble School (Mounted Child Compact V-Fold Topper)
  {
    id: 'reef-bubbles-fish',
    world: 'coral-reef',
    name: { en: 'Bubble School', de: 'Fischschwarm' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 30, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: REEF_FISH_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const fishPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.24);
      const bubPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.52);
      const wingArt: ArtPrimitive[] = [
        // Cheerful oval reef fish
        {
          kind: 'poly',
          points: ovalPolygon(fishPt.x, fishPt.y, 4.4, 2.5, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Floating water bubble
        {
          kind: 'circle',
          cx: bubPt.x,
          cy: bubPt.y,
          r: 2.6,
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

  // 7. Starfish Seabed (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'reef-seabed-decal',
    world: 'coral-reef',
    name: { en: 'Starfish Seabed', de: 'Seestern-Meeresboden' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_SEABED_PALETTE,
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
        // Sunlit sandy seabed oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.44, h * 0.42, 16),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Turquoise reef pool center
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.52, usableW * 0.22, h * 0.24, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Bold coral starfish left & right
        {
          kind: 'poly',
          points: starPolygon(marginX + usableW * 0.16, yMin + h * 0.44, 6.2, 2.8),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(stageW - marginX - usableW * 0.16, yMin + h * 0.62, 5.4, 2.4),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Smooth sea shells
        {
          kind: 'circle',
          cx: round2(marginX + usableW * 0.24),
          cy: round2(yMin + h * 0.78),
          r: 3.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gentle sand ripple strokes
        {
          kind: 'polyline',
          points: [
            pt(cx - 16, yMin + h * 0.54),
            pt(cx, yMin + h * 0.48),
            pt(cx + 16, yMin + h * 0.54),
          ],
          role: 'trim',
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

  // 8. Sea Turtle (Closed-Base A-Frame Standee)
  {
    id: 'reef-turtle-standee',
    world: 'coral-reef',
    name: { en: 'Sea Turtle', de: 'Meeresschildkröte' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_TURTLE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Wide swimming flippers
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.3, H * 0.44, W * 0.16, H * 0.12, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.3, H * 0.44, W * 0.16, H * 0.12, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Patterned oval turtle carapace
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.28, H * 0.26, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit carapace top sheen
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.06, H * 0.46, W * 0.14, H * 0.07, 10),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.36,
          smooth: true,
        },
        // Inner scute medallion
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.36, W * 0.15, H * 0.14, 6),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Cheerful sea turtle head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.22),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft rosy turtle cheeks & smile
        {
          kind: 'circle',
          cx: round2(cx - 3.2),
          cy: round2(H * 0.68),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.44,
        },
        {
          kind: 'circle',
          cx: round2(cx + 3.2),
          cy: round2(H * 0.68),
          r: 1.1,
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.08,
          opacity: 0.44,
        },
        // Friendly eyes
        {
          kind: 'circle',
          cx: round2(cx - 2.2),
          cy: round2(H * 0.75),
          r: 1.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.2),
          cy: round2(H * 0.75),
          r: 1.1,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - 1.8, H * 0.67), pt(cx, H * 0.64), pt(cx + 1.8, H * 0.67)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.4, W * 0.3, H * 0.28, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.4, W * 0.16, H * 0.15, 6),
          role: 'accent',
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

  // 9. Playful Octopus (Closed-Base A-Frame Standee)
  {
    id: 'reef-octopus-standee',
    world: 'coral-reef',
    name: { en: 'Playful Octopus', de: 'Krake' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_OCTOPUS_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Curling playful tentacle scallops along base
        {
          kind: 'circle',
          cx: round2(cx - W * 0.26),
          cy: round2(H * 0.22),
          r: 3.4,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.18),
          r: 3.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.26),
          cy: round2(H * 0.22),
          r: 3.4,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Bulbous smiling octopus dome head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.62, W * 0.32, H * 0.28, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit mantle highlight
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.08, H * 0.76, W * 0.14, H * 0.07, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.38,
          smooth: true,
        },
        // Cute lavender mantle spots
        {
          kind: 'circle',
          cx: round2(cx - W * 0.12),
          cy: round2(H * 0.78),
          r: 1.8,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.76),
          r: 1.5,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Rosy octopus cheeks
        {
          kind: 'circle',
          cx: round2(cx - 4.0),
          cy: round2(H * 0.51),
          r: 1.3,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.44,
        },
        {
          kind: 'circle',
          cx: round2(cx + 4.0),
          cy: round2(H * 0.51),
          r: 1.3,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.44,
        },
        // Big cheerful eyes & happy smile
        {
          kind: 'circle',
          cx: round2(cx - 2.6),
          cy: round2(H * 0.58),
          r: 1.7,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + 2.6),
          cy: round2(H * 0.58),
          r: 1.7,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - 2.0, H * 0.5), pt(cx, H * 0.47), pt(cx + 2.0, H * 0.5)],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.6, W * 0.32, H * 0.28, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: 2.2,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.2),
          cy: round2(H * 0.22),
          r: 3.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.2),
          cy: round2(H * 0.22),
          r: 3.2,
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
