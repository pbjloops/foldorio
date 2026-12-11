/**
 * Foldorio CC0-1.0 Catalog — World 6: Coral Reef (Korallenriff)
 * 12 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  bridgeRailingCrest,
  characterFacePrimitives,
  fishPrimitives,
  kelpFrondRibbon,
  kelpWaveCrest,
  ovalPolygon,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  scallopWave,
  standeeStickerBacking,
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
  primary: '#b2dce4',   // Sunlit turquoise kelp-forest water
  secondary: '#aad8b8', // Sunlit serrated kelp leaf blades
  roof: '#ec9f86',      // Striped coral reef fish & holdfast coral
  foliage: '#88bc9e',   // Lush wavy kelp stalks
  accent: '#f4dc86',    // Golden air bladders & sunbeams
  trim: '#f9f8f3',      // Shimmering bubbles & fish stripes
};

const REEF_GARDEN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b6dce4',   // Sunlit coral garden lagoon water
  secondary: '#d8bfe2', // Lush sea anemone lavender fronds
  roof: '#f0a888',      // Brain coral apricot & peeking clownfish
  foliage: '#94c4aa',   // Swaying reef seagrass sprigs
  accent: '#f4dc86',    // Starfish & bulbous anemone tips gold
  trim: '#faf7f0',      // Shell, clownfish stripe & bubble cream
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

const REEF_DIVER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#98c4dc',   // Sunlit aqua diving wetsuit
  secondary: '#f2c87c', // Classic brass diving helmet & tanks
  roof: '#e8a28c',      // Coral suit stripes & swim flippers
  foliage: '#96c4ac',   // Reef gauge & kelp mint
  accent: '#f4dc86',    // Diving lamp & bubble shimmer gold
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const REEF_CLOWNFISH_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f2a878',   // Cheerful clownfish tangerine
  secondary: '#d8bfe2', // Swaying sea anemone lavender
  roof: '#ec9c88',      // Warm coral reef base
  foliage: '#96c6ac',   // Reef seagrass mint
  accent: '#f4dc86',    // Bulbous anemone tips & bubbles gold
  trim: '#faf7f0',      // Warm cream sticker halo & white stripes
};

const REEF_MERMAID_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#92c8be',   // Shimmering seafoam mermaid tail
  secondary: '#f4d4b8', // Warm sunlit skin peach
  roof: '#ec9e94',      // Flowing coral-rose hair & shell bodice
  foliage: '#b2dcd0',   // Scalloped tail fin & scale highlight
  accent: '#f4dc86',    // Golden starfish hair clip & pearls
  trim: '#faf7f0',      // Warm cream protective sticker halo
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

  // 2. Swaying Kelp Forest (Starter Parallel-Stage Prop — Flagship Tier A Redraw)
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
      const clampX: readonly [number, number] = [1.4, round2(W - 1.4)];
      const clampY: readonly [number, number] = [1.2, round2(H - 1.0)];

      const riserArt: ArtPrimitive[] = [
        // Sunlit underwater caustic sunbeam shafts (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: [
            pt(W * 0.14, H * 0.94),
            pt(W * 0.34, H * 0.94),
            pt(W * 0.48, H * 0.2),
            pt(W * 0.28, H * 0.2),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.22,
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.58, H * 0.94),
            pt(W * 0.78, H * 0.94),
            pt(W * 0.9, H * 0.24),
            pt(W * 0.72, H * 0.24),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.2,
          smooth: true,
        },
        // Soft seabed shadow behind holdfast rocks (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.08, W * 0.44, H * 0.07, 12),
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.24,
          smooth: true,
        },
        // 3 lush wavy kelp ribbon stalks with serrated leaf blades & golden air bladders
        ...kelpFrondRibbon(W * 0.2, H * 0.12, H * 0.79, {
          stalkWidthMm: round2(W * 0.052),
          swayMm: round2(W * 0.05),
          phaseDeg: 18,
          bladePairs: 3,
          bladeLengthMm: round2(W * 0.145),
          stalkRole: 'foliage',
          bladeRole: 'secondary',
          bladderRole: 'accent',
          includeBladders: true,
          clampX,
          clampY,
        }),
        ...kelpFrondRibbon(W * 0.48, H * 0.14, H * 0.81, {
          stalkWidthMm: round2(W * 0.048),
          swayMm: round2(W * 0.045),
          phaseDeg: 145,
          bladePairs: 3,
          bladeLengthMm: round2(W * 0.135),
          stalkRole: 'foliage',
          bladeRole: 'secondary',
          bladderRole: 'accent',
          includeBladders: true,
          clampX,
          clampY,
        }),
        ...kelpFrondRibbon(W * 0.79, H * 0.12, H * 0.77, {
          stalkWidthMm: round2(W * 0.052),
          swayMm: round2(W * 0.05),
          phaseDeg: 275,
          bladePairs: 3,
          bladeLengthMm: round2(W * 0.145),
          stalkRole: 'foliage',
          bladeRole: 'secondary',
          bladderRole: 'accent',
          includeBladders: true,
          clampX,
          clampY,
        }),
        // Anchored holdfast coral rock cluster along seabed floor
        {
          kind: 'poly',
          points: [
            pt(W * 0.05, 0.9),
            pt(W * 0.4, 0.9),
            pt(W * 0.36, H * 0.16),
            pt(W * 0.22, H * 0.21),
            pt(W * 0.08, H * 0.14),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.6, 0.9),
            pt(W * 0.95, 0.9),
            pt(W * 0.92, H * 0.15),
            pt(W * 0.78, H * 0.2),
            pt(W * 0.64, H * 0.14),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.11, W * 0.18, H * 0.09, 12),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Holdfast coral rock sunlit top highlight (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.22, H * 0.15, W * 0.09, H * 0.03, 8),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
          smooth: true,
        },
        // Unmistakable striped reef fish gliding through the kelp forest
        ...fishPrimitives(W * 0.58, H * 0.44, W * 0.34, H * 0.23, {
          facing: 'right',
          bodyRole: 'roof',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'foliage',
          cheekRole: 'roof',
          stripes: 2,
          tailStyle: 'forked',
          showSmile: true,
        }),
        // Playful smaller companion fish darting above left kelp
        ...fishPrimitives(W * 0.36, H * 0.69, W * 0.22, H * 0.15, {
          facing: 'left',
          bodyRole: 'accent',
          finRole: 'roof',
          stripeRole: 'trim',
          eyeRole: 'foliage',
          cheekRole: 'roof',
          stripes: 1,
          tailStyle: 'fan',
          showSmile: true,
        }),
        // Rising shimmering bubbles with translucent halos
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.65),
          r: round2(Math.min(2.6, W * 0.068)),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.12,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.65),
          r: round2(Math.min(1.85, W * 0.048)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.63),
          cy: round2(H * 0.8),
          r: round2(Math.min(2.1, W * 0.055)),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.12,
          opacity: 0.3,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.63),
          cy: round2(H * 0.8),
          r: round2(Math.min(1.4, W * 0.036)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.35),
          cy: round2(H * 0.86),
          r: round2(Math.min(1.15, W * 0.03)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        // Rippled sandy seabed terrace
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.44, W * 0.4, Math.max(2.6, D * 0.32), 14),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Coral pebble & starfish tucked on seabed deck
        {
          kind: 'poly',
          points: starPolygon(W * 0.28, D * 0.46, Math.min(3.0, D * 0.22), Math.min(1.3, D * 0.1)),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.7, D * 0.42, Math.min(4.2, W * 0.11), Math.min(2.4, D * 0.18), 10),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.38, D * 0.28), pt(W * 0.52, D * 0.36), pt(W * 0.64, D * 0.28)],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
      ];
      return {
        primitive: 'parallel-stage',
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: kelpWaveCrest(W, H, crestH),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 3. Coral Garden (Starter Parallel-Stage Prop, hosts children — Tier A Redraw)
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
      const anemX = W * 0.28;
      const anemBaseY = H * 0.24;

      // 6 radial bulbous-tipped sea anemone fronds
      const frondConfigs: readonly (readonly [number, number, number])[] = [
        [-64, 0.26, 0.36],
        [-36, 0.28, 0.42],
        [-10, 0.29, 0.45],
        [16, 0.28, 0.43],
        [42, 0.26, 0.39],
        [66, 0.23, 0.33],
      ];
      const anemoneFronds: ArtPrimitive[] = [];
      for (const [deg, rxFrac, ryFrac] of frondConfigs) {
        const rad = ((90 - deg) * Math.PI) / 180;
        const ux = Math.cos(rad);
        const uy = Math.sin(rad);
        const nx = -uy;
        const ny = ux;
        const len = Math.min(W * rxFrac, H * ryFrac);
        const halfBase = Math.max(1.1, W * 0.032);
        const midCurve = (deg >= 0 ? 1 : -1) * len * 0.14;
        const tipX = Math.max(2.0, Math.min(W - 2.0, anemX + ux * len));
        const tipY = Math.max(2.0, Math.min(H - 2.2, anemBaseY + uy * len));
        anemoneFronds.push({
          kind: 'poly',
          points: [
            pt(anemX + nx * halfBase, anemBaseY + ny * halfBase),
            pt(anemX + ux * len * 0.55 + nx * (halfBase * 0.72) + midCurve * 0.4, anemBaseY + uy * len * 0.55 + ny * (halfBase * 0.72)),
            pt(tipX, tipY),
            pt(anemX + ux * len * 0.55 - nx * (halfBase * 0.72) + midCurve * 0.4, anemBaseY + uy * len * 0.55 - ny * (halfBase * 0.72)),
            pt(anemX - nx * halfBase, anemBaseY - ny * halfBase),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        });
        anemoneFronds.push({
          kind: 'circle',
          cx: round2(tipX),
          cy: round2(tipY),
          r: round2(Math.max(1.1, W * 0.032)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        });
      }

      const riserArt: ArtPrimitive[] = [
        // Sunlit reef lagoon caustic glow wash (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: [
            pt(W * 0.18, H * 0.94),
            pt(W * 0.54, H * 0.94),
            pt(W * 0.7, H * 0.25),
            pt(W * 0.34, H * 0.25),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.22,
          smooth: true,
        },
        // Swaying reef seagrass tufts framing edges
        {
          kind: 'poly',
          points: [
            pt(W * 0.06, 1.0),
            pt(W * 0.14, 1.0),
            pt(W * 0.12, H * 0.46),
            pt(W * 0.05, H * 0.58),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.86, 1.0),
            pt(W * 0.94, 1.0),
            pt(W * 0.95, H * 0.56),
            pt(W * 0.87, H * 0.44),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Bulbous-tipped sea anemone fronds (left garden cluster)
        ...anemoneFronds,
        // Domed lavender sea anemone base mound
        {
          kind: 'arch',
          cx: round2(anemX),
          y: 1.0,
          w: round2(W * 0.38),
          h: round2(H * 0.32),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Apricot brain-coral dome (right garden cluster)
        {
          kind: 'arch',
          cx: round2(W * 0.72),
          y: 1.0,
          w: round2(W * 0.42),
          h: round2(H * 0.52),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit brain-coral dome sheen (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.69, H * 0.42, W * 0.12, H * 0.08, 10),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
          smooth: true,
        },
        // Sinuous brain-coral ridges across right coral dome
        {
          kind: 'polyline',
          points: [
            pt(W * 0.57, H * 0.18),
            pt(W * 0.65, H * 0.25),
            pt(W * 0.74, H * 0.18),
            pt(W * 0.84, H * 0.24),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(W * 0.59, H * 0.34),
            pt(W * 0.68, H * 0.4),
            pt(W * 0.76, H * 0.33),
            pt(W * 0.84, H * 0.38),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(W * 0.64, H * 0.46),
            pt(W * 0.72, H * 0.5),
            pt(W * 0.8, H * 0.45),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Peeking clownfish darting playfully over the anemone garden
        ...fishPrimitives(W * 0.54, H * 0.72, W * 0.3, H * 0.25, {
          facing: 'right',
          bodyRole: 'roof',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'secondary',
          cheekRole: 'roof',
          stripes: 2,
          tailStyle: 'fan',
          showSmile: true,
        }),
        // Foreground starfish & fluted scallop shell
        {
          kind: 'poly',
          points: starPolygon(W * 0.46, H * 0.19, Math.min(3.8, W * 0.086), Math.min(1.8, W * 0.041)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.58, H * 0.08),
            pt(W * 0.68, H * 0.08),
            pt(W * 0.7, H * 0.19),
            pt(W * 0.63, H * 0.24),
            pt(W * 0.56, H * 0.19),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.63, H * 0.09), pt(W * 0.63, H * 0.22)],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.63, H * 0.09), pt(W * 0.58, H * 0.19)],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.63, H * 0.09), pt(W * 0.68, H * 0.19)],
          role: 'roof',
          stroke: 'detail',
        },
        // Rising bubbles above clownfish
        {
          kind: 'circle',
          cx: round2(W * 0.76),
          cy: round2(H * 0.8),
          r: round2(Math.min(2.3, W * 0.052)),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.12,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.76),
          cy: round2(H * 0.8),
          r: round2(Math.min(1.6, W * 0.036)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.83),
          cy: round2(H * 0.88),
          r: round2(Math.min(1.1, W * 0.025)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.45, W * 0.36, Math.max(2.6, D * 0.32), 12),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.32, D * 0.46, Math.min(2.8, D * 0.22), Math.min(1.2, D * 0.1)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.68),
          cy: round2(D * 0.46),
          r: round2(Math.min(2.4, D * 0.19)),
          role: 'secondary',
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

  // 4. Giant Pearl Shell (Mid-stage / Foreground V-Fold — Tier B Polish)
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
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.08);
      const pearlPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.28);
      const pearlR = round2(Math.min(4.0, wingLen * 0.18));
      const wingArt: ArtPrimitive[] = [
        // Scalloped ribbed giant clam shell fan silhouette
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.78, 0.07),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.19),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.58, 0.34),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.5),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.66),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.76),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.72),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Iridescent coral inner mantle cushion
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.11, 0.11),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.64, 0.12),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.44),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.56),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.48),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Iridescent pearlescent mantle sheen (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.15, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.15, 0.46),
          ],
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
          smooth: true,
        },
        // Radiating fluted shell rib rays
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.18),
          ],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.34),
          ],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.52),
          ],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.68),
          ],
          role: 'primary',
          stroke: 'detail',
        },
        // Soft B&W-safe golden pearl glow halo
        {
          kind: 'circle',
          cx: pearlPt.x,
          cy: pearlPt.y,
          r: round2(pearlR * 1.48),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.32,
        },
        // Gleaming giant central pearl
        {
          kind: 'circle',
          cx: pearlPt.x,
          cy: pearlPt.y,
          r: pearlR,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft specular pearl catchlight (omitted cleanly in B&W)
        {
          kind: 'circle',
          cx: round2(pearlPt.x - pearlR * 0.3),
          cy: round2(pearlPt.y + pearlR * 0.3),
          r: round2(Math.max(0.7, pearlR * 0.32)),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.25,
          opacity: 0.88,
        },
        // Reef pebbles & seagrass tuft anchored at base
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.64, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.84, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.78, 0.11),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.66, 0.1),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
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

  // 5. Sunken Deck Bridge (Cross-Bridge, H=22mm — Tier C Polish)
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
      const crestH = round2(Math.min(4.4, H * 0.19));
      const portR = round2(Math.min(3.5, H * 0.16));
      const art: ArtPrimitive[] = [
        // Weathered sunken oak hull planks
        ...timberPlanks(1.6, 1.6, W - 3.2, H - 5.2, 4, 'secondary'),
        // Vertical hull timber ribs
        {
          kind: 'polyline',
          points: [pt(W * 0.14, 1.6), pt(W * 0.14, H - 3.6)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.86, 1.6), pt(W * 0.86, H - 3.6)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Twin sunken brass portholes with aqua glass & gleam
        {
          kind: 'circle',
          cx: round2(W * 0.28),
          cy: round2(H * 0.5),
          r: portR,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.28),
          cy: round2(H * 0.5),
          r: round2(portR * 0.6),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.5),
          r: portR,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.5),
          r: round2(portR * 0.6),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Encrusted coral fan cluster & starfish in center
        {
          kind: 'poly',
          points: [
            pt(W * 0.42, 1.4),
            pt(W * 0.58, 1.4),
            pt(W * 0.61, H * 0.34),
            pt(W * 0.54, H * 0.44),
            pt(W * 0.5, H * 0.35),
            pt(W * 0.46, H * 0.44),
            pt(W * 0.39, H * 0.34),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.5, H * 0.24, Math.min(2.6, H * 0.12), Math.min(1.2, H * 0.055)),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Wave-washed ship rail band & draped kelp garlands along top
        {
          kind: 'rect',
          x: 1.6,
          y: round2(H - 4.0),
          w: round2(W - 3.2),
          h: 2.8,
          rx: 0.9,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.16, H - 1.4),
            pt(W * 0.38, H - 1.4),
            pt(W * 0.32, H - 5.2),
            pt(W * 0.22, H - 4.6),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.64, H - 1.4),
            pt(W * 0.84, H - 1.4),
            pt(W * 0.78, H - 5.0),
            pt(W * 0.68, H - 4.4),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Tiny rising shipwreck bubbles
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.72),
          r: 1.25,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'cross-bridge',
        topProfile: bridgeRailingCrest(W, H, crestH, 'wave'),
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Bubble School (Mounted Child Compact V-Fold Topper — Tier A Redraw)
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
      const s = Math.min(wingLen, ridgeLen);
      const leadPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.45, 0.24);
      const upperPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.5);
      const lowerPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.18);
      const bub1 = vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.68);
      const bub2 = vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.44);
      const bub3 = vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.16);
      const wingArt: ArtPrimitive[] = [
        // Sunlit reef shimmer wash (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.34),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.3, 0.66),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.68),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.24,
          smooth: true,
        },
        // Swaying kelp sprig rising along left base
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.04),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.32),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.07, 0.38),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.06),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.32),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        // Lively reef school: 3 unmistakable fish in staggered sizes & directions
        ...fishPrimitives(leadPt.x, leadPt.y, s * 0.34, s * 0.21, {
          facing: 'right',
          bodyRole: 'secondary',
          finRole: 'roof',
          stripeRole: 'trim',
          eyeRole: 'primary',
          cheekRole: 'roof',
          stripes: 2,
          tailStyle: 'forked',
          showSmile: true,
        }),
        ...fishPrimitives(upperPt.x, upperPt.y, s * 0.26, s * 0.17, {
          facing: 'left',
          bodyRole: 'roof',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'primary',
          cheekRole: 'roof',
          stripes: 1,
          tailStyle: 'fan',
          showSmile: true,
        }),
        ...fishPrimitives(lowerPt.x, lowerPt.y, s * 0.23, s * 0.15, {
          facing: 'right',
          bodyRole: 'accent',
          finRole: 'roof',
          stripeRole: 'trim',
          eyeRole: 'primary',
          cheekRole: 'roof',
          stripes: 1,
          tailStyle: 'fan',
          showSmile: false,
        }),
        // Rising bubbles with soft translucent halos
        {
          kind: 'circle',
          cx: bub1.x,
          cy: bub1.y,
          r: round2(s * 0.095),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.15,
          opacity: 0.34,
        },
        {
          kind: 'circle',
          cx: bub1.x,
          cy: bub1.y,
          r: round2(s * 0.066),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: bub2.x,
          cy: bub2.y,
          r: round2(s * 0.078),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.15,
          opacity: 0.3,
        },
        {
          kind: 'circle',
          cx: bub2.x,
          cy: bub2.y,
          r: round2(s * 0.052),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: bub3.x,
          cy: bub3.y,
          r: round2(s * 0.05),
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

  // 10. Reef Diver (Core Standee +1 — Closed-Base A-Frame)
  {
    id: 'reef-diver-standee',
    world: 'coral-reef',
    name: { en: 'Reef Diver', de: 'Tiefseetaucher' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_DIVER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Swim flippers planted along base
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.2, H * 0.12, W * 0.14, H * 0.055, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.2, H * 0.12, W * 0.14, H * 0.055, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Wetsuit legs & torso
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.14),
          w: round2(W * 0.18),
          h: round2(H * 0.2),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.04),
          y: round2(H * 0.14),
          w: round2(W * 0.18),
          h: round2(H * 0.2),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Waving diver arms
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.31, H * 0.44, W * 0.1, H * 0.075, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.31, H * 0.48, W * 0.1, H * 0.075, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Wetsuit chest with coral stripes & brass weight belt
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.28),
          w: round2(W * 0.5),
          h: round2(H * 0.28),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.39),
          w: round2(W * 0.48),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.29),
          w: round2(W * 0.52),
          h: round2(H * 0.065),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.49),
          r: round2(W * 0.065),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Brass diving helmet collar & dome
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.54),
          w: round2(W * 0.44),
          h: round2(H * 0.06),
          rx: 1.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(Math.min(W * 0.27, H * 0.2)),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit helmet dome highlight (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.08, H * 0.84, W * 0.1, H * 0.04, 8),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.42,
          smooth: true,
        },
        // Helmet glass faceplate & friendly diver face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(Math.min(W * 0.2, H * 0.148)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        ...characterFacePrimitives(cx, H * 0.72, Math.min(W * 0.18, H * 0.135), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Rising diver bubbles
        {
          kind: 'circle',
          cx: round2(cx + W * 0.27),
          cy: round2(H * 0.82),
          r: 1.4,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Flippers & wetsuit back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.2, H * 0.12, W * 0.14, H * 0.055, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.2, H * 0.12, W * 0.14, H * 0.055, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.15),
          w: round2(W * 0.48),
          h: round2(H * 0.41),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin brass oxygen cylinders strapped to back
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.28),
          w: round2(W * 0.17),
          h: round2(H * 0.28),
          rx: 2.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.03),
          y: round2(H * 0.28),
          w: round2(W * 0.17),
          h: round2(H * 0.28),
          rx: 2.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Harness strap & valve bar
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.39),
          w: round2(W * 0.44),
          h: round2(H * 0.055),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.11, H * 0.56), pt(cx, H * 0.61), pt(cx + W * 0.11, H * 0.56)],
          role: 'foliage',
          stroke: 'major',
          smooth: true,
        },
        // Back of brass diving helmet with rivet band
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(Math.min(W * 0.27, H * 0.2)),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.72), pt(cx + W * 0.22, H * 0.72)],
          role: 'roof',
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

  // 11. Clownfish Pair (Core Standee +2 — Closed-Base A-Frame)
  {
    id: 'reef-clownfish-standee',
    world: 'coral-reef',
    name: { en: 'Clownfish Pair', de: 'Clownfisch-Paar' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 31, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_CLOWNFISH_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const anemoneBackdrop: ArtPrimitive[] = [
        // Swaying lavender sea anemone fronds framing both clownfish
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.28, H * 0.14),
            pt(cx - W * 0.34, H * 0.42),
            pt(cx - W * 0.22, H * 0.52),
            pt(cx - W * 0.16, H * 0.16),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.16),
            pt(cx + W * 0.24, H * 0.54),
            pt(cx + W * 0.34, H * 0.42),
            pt(cx + W * 0.28, H * 0.14),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.14),
            pt(cx - W * 0.06, H * 0.48),
            pt(cx + W * 0.08, H * 0.46),
            pt(cx + W * 0.1, H * 0.14),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Bulbous golden anemone frond tips
        {
          kind: 'circle',
          cx: round2(cx - W * 0.28),
          cy: round2(H * 0.47),
          r: 1.5,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.28),
          cy: round2(H * 0.47),
          r: 1.5,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Coral rock reef mound along bottom
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.14, W * 0.36, H * 0.09, 12),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.9 }),
        ...anemoneBackdrop,
        // Cheerful parent clownfish nestled in anemone
        ...fishPrimitives(cx + W * 0.02, H * 0.4, W * 0.62, H * 0.28, {
          facing: 'right',
          bodyRole: 'primary',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'roof',
          cheekRole: 'roof',
          stripes: 3,
          tailStyle: 'fan',
          showSmile: true,
        }),
        // Adorable baby clownfish swimming playfully above
        ...fishPrimitives(cx - W * 0.04, H * 0.72, W * 0.44, H * 0.21, {
          facing: 'left',
          bodyRole: 'primary',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'roof',
          cheekRole: 'roof',
          stripes: 2,
          tailStyle: 'fan',
          showSmile: true,
        }),
        // Shimmering bubbles
        {
          kind: 'circle',
          cx: round2(cx + W * 0.18),
          cy: round2(H * 0.86),
          r: 1.4,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.9 }),
        ...anemoneBackdrop,
        ...fishPrimitives(cx - W * 0.02, H * 0.4, W * 0.62, H * 0.28, {
          facing: 'left',
          bodyRole: 'primary',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'roof',
          cheekRole: 'roof',
          stripes: 3,
          tailStyle: 'fan',
          showSmile: true,
        }),
        ...fishPrimitives(cx + W * 0.04, H * 0.72, W * 0.44, H * 0.21, {
          facing: 'right',
          bodyRole: 'primary',
          finRole: 'accent',
          stripeRole: 'trim',
          eyeRole: 'roof',
          cheekRole: 'roof',
          stripes: 2,
          tailStyle: 'fan',
          showSmile: true,
        }),
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.86),
          r: 1.4,
          role: 'accent',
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

  // 12. Coral Mermaid (Bonus Standee +1 — Closed-Base A-Frame)
  {
    id: 'reef-mermaid-standee',
    world: 'coral-reef',
    name: { en: 'Coral Mermaid', de: 'Meerjungfrau' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 34, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: REEF_MERMAID_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.9, waistRatio: 0.9 }),
        // Flowing coral-rose mermaid hair behind shoulders
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.28, H * 0.5),
            pt(cx - W * 0.3, H * 0.78),
            pt(cx - W * 0.16, H * 0.92),
            pt(cx + W * 0.16, H * 0.92),
            pt(cx + W * 0.3, H * 0.78),
            pt(cx + W * 0.28, H * 0.5),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sweeping twin-lobed mermaid tail fluke resting along base
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.34, H * 0.14),
            pt(cx - W * 0.12, H * 0.08),
            pt(cx + W * 0.08, H * 0.18),
            pt(cx + W * 0.28, H * 0.09),
            pt(cx + W * 0.34, H * 0.2),
            pt(cx + W * 0.14, H * 0.26),
            pt(cx - W * 0.16, H * 0.24),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Scalloped seafoam mermaid tail body
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.18),
            pt(cx + W * 0.18, H * 0.18),
            pt(cx + W * 0.22, H * 0.44),
            pt(cx - W * 0.22, H * 0.44),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Delicate mermaid scale arcs on tail
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.34), pt(cx, H * 0.31), pt(cx + W * 0.14, H * 0.34)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.12, H * 0.25), pt(cx, H * 0.22), pt(cx + W * 0.12, H * 0.25)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
        // Upper torso & waving arms
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.24, H * 0.54, W * 0.09, H * 0.055, 8),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.24, H * 0.54, W * 0.09, H * 0.055, 8),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.43),
          w: round2(W * 0.34),
          h: round2(H * 0.19),
          rx: 2.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Scalloped shell bodice & pearl necklace
        {
          kind: 'circle',
          cx: round2(cx - W * 0.08),
          cy: round2(H * 0.51),
          r: round2(W * 0.085),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.08),
          cy: round2(H * 0.51),
          r: round2(W * 0.085),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.6), pt(cx, H * 0.57), pt(cx + W * 0.1, H * 0.6)],
          role: 'accent',
          stroke: 'detail',
          smooth: true,
        },
        // Smiling mermaid face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(Math.min(W * 0.2, H * 0.14)),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft curved bangs framing forehead
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.19, H * 0.77),
            pt(cx - W * 0.04, H * 0.8),
            pt(cx + W * 0.19, H * 0.76),
            pt(cx + W * 0.14, H * 0.86),
            pt(cx - W * 0.14, H * 0.86),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, H * 0.71, Math.min(W * 0.18, H * 0.125), {
          eyeRole: 'primary',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Golden starfish shell hair clip
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.15, H * 0.83, 2.3, 1.1),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.9, waistRatio: 0.9 }),
        // Back mermaid tail fluke & scalloped tail
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.34, H * 0.18),
            pt(cx - W * 0.14, H * 0.09),
            pt(cx, H * 0.19),
            pt(cx + W * 0.14, H * 0.09),
            pt(cx + W * 0.34, H * 0.18),
            pt(cx + W * 0.16, H * 0.25),
            pt(cx - W * 0.16, H * 0.25),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.18),
            pt(cx + W * 0.18, H * 0.18),
            pt(cx + W * 0.22, H * 0.48),
            pt(cx - W * 0.22, H * 0.48),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.34), pt(cx, H * 0.31), pt(cx + W * 0.14, H * 0.34)],
          role: 'foliage',
          stroke: 'detail',
          smooth: true,
        },
        // Cascading wavy mermaid hair covering upper back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.44),
            pt(cx, H * 0.4),
            pt(cx + W * 0.24, H * 0.44),
            pt(cx + W * 0.28, H * 0.76),
            pt(cx + W * 0.16, H * 0.9),
            pt(cx - W * 0.16, H * 0.9),
            pt(cx - W * 0.28, H * 0.76),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.8), pt(cx - W * 0.14, H * 0.62), pt(cx - W * 0.08, H * 0.46)],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.1, H * 0.8), pt(cx + W * 0.14, H * 0.62), pt(cx + W * 0.08, H * 0.46)],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Golden starfish hair clip at crown
        {
          kind: 'poly',
          points: starPolygon(cx, H * 0.82, 2.4, 1.15),
          role: 'accent',
          stroke: 'major',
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
];
