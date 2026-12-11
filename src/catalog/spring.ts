/**
 * Foldorio CC0-1.0 Catalog — World 9: Cherry Blossom Garden (Kirschblütengarten)
 * 12 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  blossomFlowerPrimitives,
  bridgeRailingCrest,
  characterFacePrimitives,
  gableHouse,
  ovalPolygon,
  pagodaEaveCrest,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  scallopWave,
  SKIN_PEACH,
  standeeStickerBacking,
  timberPlanks,
  vFoldWingPt,
} from './primitives.ts';

const SPRING_HAIR_DARK = '#858790';
const SPRING_SHIBA_CREAM = '#faf4ea';
const SPRING_EYE_PUPIL = '#3c2e26';
const SPRING_EYE_SCLERA = '#fffdf9';
const SPRING_CHEEK_ROSY = '#f0a49e';
const SPRING_SMILE_WARM = '#6b3f36';
const SPRING_WHISKER_INK = '#5c4d44';
const SPRING_CRANE_CROWN = '#e07872';

const SPRING_PAGODA_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d6e6f2',   // Soft morning garden sky
  secondary: '#e4c8a6', // Warm hinoki cedar timber
  roof: '#e49c8e',      // Soft vermilion pagoda eaves
  foliage: '#9ec8a4',   // Spring garden moss & willow
  accent: '#f4dc8c',    // Warm glowing paper lantern
  trim: '#faf4f5',      // Sakura petal cream
};

const SPRING_TEAHOUSE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#efe4d2',   // Sunlit plaster wall
  secondary: '#d8b892', // Hinoki cedar posts & beams
  roof: '#9ac4b0',      // Soft celadon tile roof
  foliage: '#efb8c6',   // Blooming sakura branch
  accent: '#f5de8e',    // Cozy shoji lantern glow
  trim: '#faf6ee',      // Crisp shoji screen paper
};

const SPRING_BLOSSOM_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f2c0cc',   // Pastel cherry blossom canopy
  secondary: '#cfa88c', // Warm cherry tree bark
  roof: '#e69cb0',      // Deeper rose blossom buds
  foliage: '#a2cc9c',   // Sunlit spring meadow moss
  accent: '#f4dc88',    // Golden blossom pollen dots
  trim: '#fbf5f6',      // Bright sakura petal highlights
};

const SPRING_GATE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d4e6ec',   // Soft morning garden mist
  secondary: '#e2c4a2', // Carved timber stone plinth
  roof: '#df9688',      // Vermilion arched garden gate
  foliage: '#9cc6a0',   // Trailing garden vine
  accent: '#f4da88',    // Hanging golden garden lantern
  trim: '#f8f2f3',      // Drifting cherry blossoms
};

const SPRING_BRIDGE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e49e8e',   // Warm arched vermilion footbridge
  secondary: '#dfb992', // Hinoki wood deck planks
  roof: '#f0bcc8',      // Sakura blossom rail accent
  foliage: '#9ac4a0',   // Floating pond lily pads
  accent: '#f4dc88',    // Golden bridge post finials
  trim: '#f7f5f0',      // Sunlit pond foam trim
};

const SPRING_LANTERN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8e8f0',   // Pastel spring sky mist
  secondary: '#f2c0ce', // Fluttering sakura butterfly wings
  roof: '#eb9e94',      // Warm glowing coral lantern
  foliage: '#a0c8a4',   // Tender spring leaf sprig
  accent: '#f6df8c',    // Golden butterfly & lantern light
  trim: '#fbf7f2',      // Soft cream paper sheen
};

const SPRING_KOI_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a8d4dc',   // Tranquil koi pond aqua
  secondary: '#cde8ee', // Gentle pond water ripples
  roof: '#eb9e84',      // Playful orange koi carp
  foliage: '#9ac49c',   // Floating green lily pads
  accent: '#e8dec8',    // Smooth garden stepping stones
  trim: '#f8f5f0',      // Sakura petals & lotus bloom
};

const SPRING_GARDENER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f0bac8',   // Pastel sakura silk kimono
  secondary: '#e4c8a8', // Woven bamboo flower basket
  roof: '#e69a94',      // Coral blossom hairpin & trim
  foliage: '#9cc4a8',   // Soft celadon obi sash
  accent: '#f2d688',    // Golden obi ribbon & watering can
  trim: '#f8ece2',      // Friendly warm porcelain face
};

const SPRING_SHIBA_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e6b888',   // Warm honey-apricot shiba coat
  secondary: '#d6a678', // Shaded fluffy ears & paws
  roof: '#ec9ea8',      // Sakura-pink garden bandana
  foliage: '#a0c89c',   // Spring meadow patch base
  accent: '#f4dc86',    // Shiny golden collar bell
  trim: '#faf4ea',      // Fluffy cream cheeks & belly
};

const SPRING_BUNNY_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f4ebe2',   // Warm ivory-cream bunny fur
  secondary: '#f0bcc8', // Sakura pink pinafore dress & inner ears
  roof: '#e698a6',      // Blossom petals & rosy cheeks
  foliage: '#9ec8a4',   // Spring meadow sash & bow sage
  accent: '#f4dc88',    // Blossom pollen & apron buttons gold
  trim: '#faf7f0',      // Warm cream sticker halo & apron
};

const SPRING_CAT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f6f0e6',   // Lucky calico cream-white fur
  secondary: '#e8b482', // Apricot-ginger calico patches
  roof: '#e4968c',      // Lucky coral-red collar & cheeks
  foliage: '#98a6b6',   // Soft slate-charcoal calico patches
  accent: '#f4d67c',    // Shiny golden collar bell
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const SPRING_CRANE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#f4f2ec',   // Snowy garden crane plumage
  secondary: '#96a4b4', // Ink-slate wingtip feathers
  roof: '#e4928a',      // Red-crowned crane crest patch
  foliage: '#9cc8a4',   // Spring pond reeds & moss base
  accent: '#f0ce7c',    // Slender golden beak & legs
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

export const SPRING_RECIPES: readonly CatalogRecipe[] = [
  // 1. Pagoda Pavilion (Starter Centerpiece Tiered-Stage: 2-Story Shoji Pavilion & Spire)
  {
    id: 'spring-pagoda-vfold',
    world: 'spring-garden',
    name: { en: 'Pagoda Pavilion', de: 'Gartenpagode' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 54, heightMm: 46, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_PAGODA_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 22 / 46;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 54;
      const w2 = round2(Math.min(w1, Math.max(14, 28 * sx)));
      const d2 = 8.0;
      const crestH = safeCrestHeight(3.5, d2);
      const cx1 = w1 * 0.5;
      const cx2 = w2 * 0.5;

      const lowerRiserArt: ArtPrimitive[] = [
        // Warm hinoki timber veranda base platform
        {
          kind: 'rect',
          x: 2.0,
          y: 0.8,
          w: round2(w1 - 4.0),
          h: round2(h1 * 0.16),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Main cedar pavilion hall body
        {
          kind: 'rect',
          x: round2(w1 * 0.08),
          y: round2(h1 * 0.16),
          w: round2(w1 * 0.84),
          h: round2(h1 * 0.64),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Flanking vermilion pavilion corner pillars
        {
          kind: 'rect',
          x: round2(w1 * 0.1),
          y: round2(h1 * 0.16),
          w: round2(w1 * 0.07),
          h: round2(h1 * 0.64),
          rx: 0.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.83),
          y: round2(h1 * 0.16),
          w: round2(w1 * 0.07),
          h: round2(h1 * 0.64),
          rx: 0.5,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm lantern glow halo behind central shoji doors
        {
          kind: 'rect',
          x: round2(cx1 - w1 * 0.18),
          y: round2(h1 * 0.18),
          w: round2(w1 * 0.36),
          h: round2(h1 * 0.56),
          rx: 2.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Central sliding shoji screen panels
        {
          kind: 'rect',
          x: round2(cx1 - w1 * 0.15),
          y: round2(h1 * 0.18),
          w: round2(w1 * 0.3),
          h: round2(h1 * 0.52),
          rx: 0.8,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Shoji screen wooden lattice grid
        {
          kind: 'polyline',
          points: [pt(cx1, h1 * 0.18), pt(cx1, h1 * 0.7)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx1 - w1 * 0.15, h1 * 0.36), pt(cx1 + w1 * 0.15, h1 * 0.36)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx1 - w1 * 0.15, h1 * 0.53), pt(cx1 + w1 * 0.15, h1 * 0.53)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Left & right circular garden lattice windows
        {
          kind: 'circle',
          cx: round2(w1 * 0.25),
          cy: round2(h1 * 0.46),
          r: round2(Math.min(3.0, h1 * 0.14)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(w1 * 0.75),
          cy: round2(h1 * 0.46),
          r: round2(Math.min(3.0, h1 * 0.14)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lower pagoda eave cast shadow onto pavilion wall
        {
          kind: 'rect',
          x: round2(w1 * 0.08),
          y: round2(h1 * 0.7),
          w: round2(w1 * 0.84),
          h: round2(h1 * 0.1),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Swept vermilion lower pagoda eave canopy
        {
          kind: 'poly',
          points: [
            pt(1.5, h1 * 0.82),
            pt(w1 - 1.5, h1 * 0.82),
            pt(w1 - 3.5, h1 * 0.96),
            pt(3.5, h1 * 0.96),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Spring garden moss tufts flanking pavilion base
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.12, h1 * 0.12, w1 * 0.09, h1 * 0.1, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(w1 * 0.88, h1 * 0.12, w1 * 0.09, h1 * 0.1, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        ...timberPlanks(2.0, 2.0, w1 - 4.0, Math.max(4.0, d1 - 4.0), 4, 'secondary'),
        {
          kind: 'rect',
          x: round2(w1 * 0.1),
          y: round2(d1 * 0.15),
          w: round2(w1 * 0.8),
          h: round2(Math.max(4.0, d1 * 0.7)),
          rx: 1.0,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const upperRiserArt: ArtPrimitive[] = [
        // Upper carved vermilion veranda railing
        {
          kind: 'rect',
          x: 1.5,
          y: 0.8,
          w: round2(w2 - 3.0),
          h: round2(h2 * 0.14),
          rx: 0.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Upper hinoki sanctuary story
        {
          kind: 'rect',
          x: round2(w2 * 0.14),
          y: round2(h2 * 0.14),
          w: round2(w2 * 0.72),
          h: round2(h2 * 0.36),
          rx: 0.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glow halo behind mid-tier sanctuary lantern window
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.32),
          r: round2(Math.min(4.2, w2 * 0.16)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Glowing mid-tier temple window
        {
          kind: 'rect',
          x: round2(cx2 - w2 * 0.18),
          y: round2(h2 * 0.2),
          w: round2(w2 * 0.36),
          h: round2(h2 * 0.24),
          rx: 0.8,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mid-tier eave shadow
        {
          kind: 'rect',
          x: round2(w2 * 0.14),
          y: round2(h2 * 0.44),
          w: round2(w2 * 0.72),
          h: round2(h2 * 0.06),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
        },
        // Swept middle pagoda roof tier
        {
          kind: 'poly',
          points: [
            pt(1.2, h2 * 0.5),
            pt(w2 - 1.2, h2 * 0.5),
            pt(w2 * 0.82, h2 * 0.63),
            pt(w2 * 0.18, h2 * 0.63),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Top shrine chamber beneath spire eaves
        {
          kind: 'rect',
          x: round2(w2 * 0.22),
          y: round2(h2 * 0.63),
          w: round2(w2 * 0.56),
          h: round2(h2 * 0.2),
          rx: 0.6,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Top hanging golden lantern dot
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.73),
          r: round2(Math.min(2.0, w2 * 0.08)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Top swept pagoda roof crown
        {
          kind: 'poly',
          points: [
            pt(1.6, h2 * 0.83),
            pt(w2 - 1.6, h2 * 0.83),
            pt(w2 * 0.78, h2 * 0.96),
            pt(w2 * 0.22, h2 * 0.96),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit roof crown highlight
        {
          kind: 'poly',
          points: [
            pt(w2 * 0.26, h2 * 0.86),
            pt(w2 * 0.74, h2 * 0.86),
            pt(w2 * 0.68, h2 * 0.93),
            pt(w2 * 0.32, h2 * 0.93),
          ],
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.38,
          smooth: true,
        },
        // Drifting sakura petals
        {
          kind: 'circle',
          cx: round2(w2 * 0.16),
          cy: round2(h2 * 0.74),
          r: 1.4,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(w2 * 0.84),
          cy: round2(h2 * 0.72),
          r: 1.4,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 2.0,
          y: 1.4,
          w: round2(w2 - 4.0),
          h: round2(Math.max(3.0, d2 - 2.8)),
          rx: 0.8,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(d2 * 0.5),
          r: 1.6,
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
          ridgeWidthMm: safeRidgeWidth(w2, 1.0),
          ridgeCrestProfile: pagodaEaveCrest(w2, h2, crestH),
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 2. Garden Tea House (Starter Parallel-Stage Prop)
  {
    id: 'spring-teahouse-stage',
    world: 'spring-garden',
    name: { en: 'Garden Tea House', de: 'Teehaus' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_TEAHOUSE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const riserArt: ArtPrimitive[] = [
        // Roof eave cast shadow onto tea house wall
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 6.8),
          w: round2(W - 3),
          h: 2.8,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.28,
        },
        // Celadon curved roof eave trim
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 4.4),
          w: round2(W - 3),
          h: 3.2,
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Timber veranda step base
        {
          kind: 'rect',
          x: 2.0,
          y: 0.8,
          w: round2(W - 4),
          h: 3.2,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glowing halo behind sliding shoji doorway
        {
          kind: 'rect',
          x: round2(W * 0.14),
          y: 4.0,
          w: round2(W * 0.4),
          h: round2(H * 0.56),
          rx: 2.0,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Sliding shoji paper doorway screen
        {
          kind: 'rect',
          x: round2(W * 0.18),
          y: 4.2,
          w: round2(W * 0.32),
          h: round2(H * 0.52),
          rx: 0.8,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Shoji lattice grid lines
        {
          kind: 'polyline',
          points: [pt(W * 0.34, 4.2), pt(W * 0.34, 4.2 + H * 0.52)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.18, 4.2 + H * 0.26), pt(W * 0.5, 4.2 + H * 0.26)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Round storybook moon window on right wall
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.48),
          r: round2(Math.min(W, H) * 0.17),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Blossom sprig peeking over moon window
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.56),
          r: 2.2,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.67),
          cy: round2(H * 0.58),
          r: 1.7,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        ...timberPlanks(2, 2, W - 4, Math.max(4, D - 4), 3, 'secondary'),
        // Tea tray with twin porcelain matcha cups
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.26, Math.max(2.6, D * 0.28), 12),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.44),
          cy: round2(D * 0.5),
          r: 1.6,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.56),
          cy: round2(D * 0.5),
          r: 1.6,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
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

  // 3. Cherry Blossom Grove (Tier B Polish — Starter Parallel-Stage Prop, hosts children)
  {
    id: 'spring-blossom-grove',
    world: 'spring-garden',
    name: { en: 'Cherry Blossom Grove', de: 'Kirschblütenhain' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 42, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_BLOSSOM_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.0, D);
      const s = Math.min(W / 42, H / 30);

      const riserArt: ArtPrimitive[] = [
        // Soft ground shadow beneath mossy garden stones (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.06, W * 0.44, H * 0.05, 12),
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
          smooth: true,
        },
        // Lush pastel sakura foliage clouds behind forked branches
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.27, H * 0.59, W * 0.24, H * 0.23, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.73, H * 0.57, W * 0.24, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Canopy shade wash beneath central blossom crown (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.52, W * 0.28, H * 0.12, 12),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.26,
          smooth: true,
        },
        // Tall sunlit central cherry blossom canopy cloud
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.74, W * 0.3, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit petal highlight puff along upper crown (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.49, H * 0.82, W * 0.18, H * 0.08, 10),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.4,
          smooth: true,
        },
        // Graceful forked left sakura tree trunk & spreading boughs
        {
          kind: 'poly',
          points: [
            pt(W * 0.21, H * 0.08),
            pt(W * 0.35, H * 0.08),
            pt(W * 0.33, H * 0.34),
            pt(W * 0.45, H * 0.52),
            pt(W * 0.41, H * 0.55),
            pt(W * 0.29, H * 0.4),
            pt(W * 0.18, H * 0.54),
            pt(W * 0.14, H * 0.5),
            pt(W * 0.24, H * 0.33),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.28, H * 0.14), pt(W * 0.28, H * 0.34), pt(W * 0.37, H * 0.47)],
          role: 'roof',
          stroke: 'detail',
        },
        // Graceful forked right sakura tree trunk & spreading boughs
        {
          kind: 'poly',
          points: [
            pt(W * 0.65, H * 0.08),
            pt(W * 0.79, H * 0.08),
            pt(W * 0.76, H * 0.32),
            pt(W * 0.86, H * 0.49),
            pt(W * 0.82, H * 0.53),
            pt(W * 0.71, H * 0.39),
            pt(W * 0.58, H * 0.54),
            pt(W * 0.54, H * 0.5),
            pt(W * 0.67, H * 0.33),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.72, H * 0.14), pt(W * 0.71, H * 0.34), pt(W * 0.61, H * 0.47)],
          role: 'roof',
          stroke: 'detail',
        },
        // Mossy spring garden mound & rounded zen garden stones at base
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.1, W * 0.44, H * 0.095, 14),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.48, H * 0.11, W * 0.11, H * 0.065, 10),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.16, H * 0.11, W * 0.075, H * 0.05, 10),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.84, H * 0.1, W * 0.075, H * 0.048, 10),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Real 5-petal sakura blossoms adorning the forked branches & crown
        ...blossomFlowerPrimitives(W * 0.24, H * 0.63, 3.3 * s, {
          petalRole: 'trim',
          centerRole: 'accent',
          stamenRole: 'roof',
          glowRole: 'roof',
          rotationDeg: 78,
          glow: true,
        }),
        ...blossomFlowerPrimitives(W * 0.5, H * 0.78, 3.6 * s, {
          petalRole: 'trim',
          centerRole: 'accent',
          stamenRole: 'roof',
          glowRole: 'roof',
          rotationDeg: 90,
          glow: true,
        }),
        ...blossomFlowerPrimitives(W * 0.76, H * 0.62, 3.3 * s, {
          petalRole: 'trim',
          centerRole: 'accent',
          stamenRole: 'roof',
          glowRole: 'roof',
          rotationDeg: 105,
          glow: true,
        }),
        ...blossomFlowerPrimitives(W * 0.39, H * 0.61, 2.7 * s, {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'secondary',
          rotationDeg: 62,
          glow: false,
        }),
        ...blossomFlowerPrimitives(W * 0.62, H * 0.6, 2.7 * s, {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'secondary',
          rotationDeg: 118,
          glow: false,
        }),
        // Delicate drifting cherry blossom petals floating down to the moss
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.45, H * 0.32, 1.45 * s, 0.8 * s, 8),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.54, H * 0.24, 1.35 * s, 0.75 * s, 8),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.14, H * 0.34, 1.3 * s, 0.72 * s, 8),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.87, H * 0.31, 1.3 * s, 0.72 * s, 8),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const deckArt: ArtPrimitive[] = [
        // Mossy spring garden canopy top & stepping stones with real sakura blossoms
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.5, W * 0.4, Math.max(3.2, D * 0.34), 14),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...blossomFlowerPrimitives(W * 0.3, D * 0.5, Math.min(3.2, D * 0.25), {
          petalRole: 'trim',
          centerRole: 'accent',
          stamenRole: 'roof',
          glow: false,
          rotationDeg: 84,
        }),
        ...blossomFlowerPrimitives(W * 0.7, D * 0.52, Math.min(3.1, D * 0.24), {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'secondary',
          glow: false,
          rotationDeg: 102,
        }),
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, D * 0.48, 2.2, 1.4, 8),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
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

  // 4. Arched Garden Gate (Mid-stage / Foreground Mixed-Tab Parallel-Stage)
  {
    id: 'spring-garden-gate',
    world: 'spring-garden',
    name: { en: 'Arched Garden Gate', de: 'Gartentor' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 34, depthMm: 12 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_GATE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const cx = W * 0.5;
      const crestH = safeCrestHeight(5.0, D);
      const riserArt: ArtPrimitive[] = [
        // Carved stone pillar plinths at base
        {
          kind: 'rect',
          x: round2(W * 0.13),
          y: 0.8,
          w: round2(W * 0.16),
          h: round2(H * 0.14),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.71),
          y: 0.8,
          w: round2(W * 0.16),
          h: round2(H * 0.14),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin tall vermilion torii pillars
        {
          kind: 'rect',
          x: round2(W * 0.16),
          y: round2(H * 0.14),
          w: round2(W * 0.1),
          h: round2(H * 0.72),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.74),
          y: round2(H * 0.14),
          w: round2(W * 0.1),
          h: round2(H * 0.72),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lower horizontal tie-beam (nuki)
        {
          kind: 'rect',
          x: round2(W * 0.08),
          y: round2(H * 0.66),
          w: round2(W * 0.84),
          h: round2(H * 0.09),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft shadow cast beneath upper lintel beam
        {
          kind: 'rect',
          x: round2(W * 0.1),
          y: round2(H * 0.77),
          w: round2(W * 0.8),
          h: round2(H * 0.06),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
        },
        // Curved upper vermilion torii crossbeam (kasagi)
        {
          kind: 'poly',
          points: [
            pt(1.5, H * 0.84),
            pt(W * 0.22, H * 0.81),
            pt(W * 0.78, H * 0.81),
            pt(W - 1.5, H * 0.84),
            pt(W - 2.5, H * 0.96),
            pt(W * 0.78, H * 0.92),
            pt(W * 0.22, H * 0.92),
            pt(2.5, H * 0.96),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Central inscribed gold tablet between double beams
        {
          kind: 'rect',
          x: round2(cx - W * 0.08),
          y: round2(H * 0.72),
          w: round2(W * 0.16),
          h: round2(H * 0.12),
          rx: 0.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Hanging lantern cord
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.66), pt(cx, H * 0.56)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Warm glow halo behind hanging garden lantern
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.5),
          r: round2(Math.min(5.2, W * 0.13)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Hanging golden paper lantern
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.5),
          r: round2(Math.min(3.4, W * 0.085)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Trailing spring garden moss tufts beside plinths
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.12, H * 0.12, W * 0.09, H * 0.08, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.88, H * 0.12, W * 0.09, H * 0.08, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sakura blossom cluster draped across upper beam
        {
          kind: 'circle',
          cx: round2(W * 0.28),
          cy: round2(H * 0.88),
          r: 2.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.88),
          r: 2.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.83),
          r: 1.5,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        ...timberPlanks(2.0, 1.5, W - 4.0, Math.max(4.0, D - 3.0), 3, 'roof'),
        {
          kind: 'circle',
          cx: round2(W * 0.32),
          cy: round2(D * 0.5),
          r: 1.8,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.68),
          cy: round2(D * 0.5),
          r: 1.8,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'parallel-stage',
        preferredTabPlacement: { front: 'outward', back: 'inward' },
        ridgeWidthMm: safeRidgeWidth(W, 1.0),
        ridgeCrestProfile: pagodaEaveCrest(W, H, crestH),
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 5. Koi Pond Footbridge (Tier C Cross-Bridge Upgrade, H=22mm for >=20mm hinge)
  {
    id: 'spring-koi-bridge',
    world: 'spring-garden',
    name: { en: 'Koi Pond Footbridge', de: 'Koiteich-Brücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: SPRING_BRIDGE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const crestH = round2(Math.min(4.8, H * 0.22));
      const postXs = [W * 0.2, W * 0.8];
      const balusterFs = [0.1, 0.3, 0.4, 0.6, 0.7, 0.9];

      const art: ArtPrimitive[] = [
        // Hinoki cedar deck planks along lower bridge fascia
        ...timberPlanks(1.8, 1.6, W - 3.6, H - 5.6, 4, 'secondary'),
        // Arched koi pond tunnel opening beneath footbridge
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: 0.8,
          w: round2(W * 0.38),
          h: round2(H * 0.52),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gentle pond ripple lines inside arch water
        {
          kind: 'polyline',
          points: [pt(W * 0.38, H * 0.16), pt(W * 0.5, H * 0.12), pt(W * 0.62, H * 0.16)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Vertical wooden garden balustrade posts along bridge rail
        ...balusterFs.map(
          (f): ArtPrimitive => ({
            kind: 'polyline',
            points: [pt(W * f, H - 4.4), pt(W * f, H + crestH * Math.sin(Math.PI * f) - 1.2)],
            role: 'secondary',
            stroke: 'detail',
          }),
        ),
        // Top railing cast shadow (B&W-safe)
        {
          kind: 'rect',
          x: 2.0,
          y: round2(H - 6.0),
          w: round2(W - 4.0),
          h: 2.0,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.26,
        },
        // Curved arched garden top rail echoing the 'arch' topProfile crest
        {
          kind: 'poly',
          points: [
            pt(1.8, H - 3.6),
            pt(W * 0.25, H - 1.4 + crestH * 0.55),
            pt(W * 0.5, H - 0.8 + crestH * 0.78),
            pt(W * 0.75, H - 1.4 + crestH * 0.55),
            pt(W - 1.8, H - 3.6),
            pt(W - 1.8, H - 1.4),
            pt(W * 0.75, H + 0.6 + crestH * 0.55),
            pt(W * 0.5, H + 1.1 + crestH * 0.78),
            pt(W * 0.25, H + 0.6 + crestH * 0.55),
            pt(1.8, H - 1.4),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Twin carved hinoki garden lantern posts with glowing golden lanterns
        ...postXs.flatMap((px): ArtPrimitive[] => [
          {
            kind: 'rect',
            x: round2(px - 1.6),
            y: 1.4,
            w: 3.2,
            h: round2(H * 0.62),
            rx: 0.6,
            role: 'secondary',
            stroke: 'major',
            bwFill: 'white',
          },
          {
            kind: 'circle',
            cx: round2(px),
            cy: round2(H * 0.56),
            r: 3.5,
            role: 'accent',
            stroke: 'none',
            bwFill: 'white',
            shade: 0.2,
            opacity: 0.34,
          },
          {
            kind: 'rect',
            x: round2(px - 2.3),
            y: round2(H * 0.45),
            w: 4.6,
            h: 4.4,
            rx: 1.1,
            role: 'accent',
            stroke: 'major',
            bwFill: 'white',
          },
          {
            kind: 'rect',
            x: round2(px - 2.7),
            y: round2(H * 0.64),
            w: 5.4,
            h: 1.3,
            rx: 0.5,
            role: 'secondary',
            stroke: 'detail',
            bwFill: 'white',
          },
        ]),
        // Floating pond lily pads beside bridge abutments
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.36, H * 0.24, 2.8, 1.4, 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.64, H * 0.22, 2.6, 1.3, 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Real 5-petal sakura blossom medallion crowning bridge arch keystone
        ...blossomFlowerPrimitives(W * 0.5, H * 0.72, 2.7, {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'secondary',
          glow: true,
          rotationDeg: 90,
        }),
      ];
      return {
        primitive: 'cross-bridge',
        topProfile: bridgeRailingCrest(W, H, crestH, 'arch'),
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Paper Lanterns & Butterflies (Tier A Full Redraw — Mounted Child Compact V-Fold Topper)
  {
    id: 'spring-lantern-butterflies',
    world: 'spring-garden',
    name: { en: 'Lanterns & Butterflies', de: 'Laternen & Falter' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 30, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: SPRING_LANTERN_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const s = Math.min(wingLen, ridgeLen) / 20;
      const wpt = (u: number, v: number) => vFoldWingPt(wingLen, ridgeLen, beta, u, v);

      const butterflyPrimitives = (
        bx: number,
        by: number,
        r: number,
        rotDeg: number,
        wingRole: ColorRole,
        spotRole: ColorRole,
      ): ArtPrimitive[] => {
        const rad = (rotDeg * Math.PI) / 180;
        const cosA = Math.cos(rad);
        const sinA = Math.sin(rad);
        const bpt = (lx: number, ly: number) =>
          pt(bx + (lx * cosA - ly * sinA) * r, by + (lx * sinA + ly * cosA) * r);
        const wingSide = (sign: 1 | -1): ArtPrimitive[] => [
          // Upper forewing
          {
            kind: 'poly',
            points: [
              bpt(sign * 0.08, 0.14),
              bpt(sign * 0.56, 0.86),
              bpt(sign * 0.96, 0.52),
              bpt(sign * 0.86, 0.02),
              bpt(sign * 0.12, -0.02),
            ],
            role: wingRole,
            stroke: 'major',
            bwFill: 'white',
            smooth: true,
          },
          // Lower hindwing
          {
            kind: 'poly',
            points: [
              bpt(sign * 0.1, -0.04),
              bpt(sign * 0.72, -0.08),
              bpt(sign * 0.74, -0.58),
              bpt(sign * 0.34, -0.82),
              bpt(sign * 0.08, -0.34),
            ],
            role: wingRole,
            stroke: 'major',
            bwFill: 'white',
            smooth: true,
          },
          // Decorative wing spot on upper forewing
          {
            kind: 'circle',
            cx: bpt(sign * 0.58, 0.38).x,
            cy: bpt(sign * 0.58, 0.38).y,
            r: round2(Math.max(0.45, r * 0.19)),
            role: spotRole,
            stroke: 'detail',
            bwFill: 'white',
          },
          // Graceful curved antenna
          {
            kind: 'polyline',
            points: [bpt(sign * 0.06, 0.42), bpt(sign * 0.24, 0.8), bpt(sign * 0.36, 0.92)],
            role: 'foliage',
            stroke: 'detail',
            smooth: true,
          },
        ];
        return [
          ...wingSide(-1),
          ...wingSide(1),
          // Slender butterfly body
          {
            kind: 'poly',
            points: [
              bpt(-0.11, 0.44),
              bpt(0.11, 0.44),
              bpt(0.09, -0.62),
              bpt(0, -0.74),
              bpt(-0.09, -0.62),
            ],
            role: 'foliage',
            stroke: 'detail',
            bwFill: 'white',
            smooth: true,
          },
        ];
      };

      const lanternC = wpt(0.37, 0.31);
      const bflyHero = wpt(0.24, 0.53);
      const bflySmall = wpt(0.62, 0.18);
      const bloomL = wpt(0.16, 0.23);
      const bloomR = wpt(0.55, 0.29);

      const wingArt: ArtPrimitive[] = [
        // Soft warm golden glow halo radiating behind paper garden lantern (B&W-safe)
        {
          kind: 'circle',
          cx: lanternC.x,
          cy: lanternC.y,
          r: round2(3.85 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
        },
        // Slender lantern hanging cord & blossom twig above lantern
        {
          kind: 'polyline',
          points: [
            pt(lanternC.x, lanternC.y + 2.5 * s),
            pt(lanternC.x, lanternC.y + 3.7 * s),
          ],
          role: 'foliage',
          stroke: 'detail',
        },
        // Hanging silk tassel below bottom wooden lantern cap
        {
          kind: 'polyline',
          points: [
            pt(lanternC.x, lanternC.y - 2.6 * s),
            pt(lanternC.x, lanternC.y - 3.3 * s),
          ],
          role: 'accent',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: [
            pt(lanternC.x - 0.3 * s, lanternC.y - 3.2 * s),
            pt(lanternC.x + 0.3 * s, lanternC.y - 3.2 * s),
            pt(lanternC.x + 0.72 * s, lanternC.y - 4.25 * s),
            pt(lanternC.x - 0.72 * s, lanternC.y - 4.25 * s),
          ],
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Top & bottom carved wooden lantern caps
        {
          kind: 'rect',
          x: round2(lanternC.x - 1.3 * s),
          y: round2(lanternC.y + 2.05 * s),
          w: round2(2.6 * s),
          h: round2(0.72 * s),
          rx: 0.3,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(lanternC.x - 1.25 * s),
          y: round2(lanternC.y - 2.72 * s),
          w: round2(2.5 * s),
          h: round2(0.72 * s),
          rx: 0.3,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Glowing ribbed oval paper garden lantern body
        {
          kind: 'poly',
          points: ovalPolygon(lanternC.x, lanternC.y, 2.5 * s, 2.25 * s, 14),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm glowing candle core wash inside paper lantern (B&W-safe)
        {
          kind: 'circle',
          cx: lanternC.x,
          cy: lanternC.y,
          r: round2(1.4 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.44,
        },
        // Curved vertical bamboo lantern ribs & horizontal waist rib
        {
          kind: 'polyline',
          points: [
            pt(lanternC.x - 0.55 * s, lanternC.y - 2.0 * s),
            pt(lanternC.x - 1.25 * s, lanternC.y),
            pt(lanternC.x - 0.55 * s, lanternC.y + 2.0 * s),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(lanternC.x + 0.55 * s, lanternC.y - 2.0 * s),
            pt(lanternC.x + 1.25 * s, lanternC.y),
            pt(lanternC.x + 0.55 * s, lanternC.y + 2.0 * s),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(lanternC.x, lanternC.y - 2.05 * s), pt(lanternC.x, lanternC.y + 2.05 * s)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(lanternC.x - 2.35 * s, lanternC.y), pt(lanternC.x + 2.35 * s, lanternC.y)],
          role: 'accent',
          stroke: 'detail',
        },
        // 5-petal sakura blossoms framing the glowing lantern
        ...blossomFlowerPrimitives(bloomL.x, bloomL.y, 1.85 * s, {
          petalRole: 'secondary',
          centerRole: 'accent',
          stamenRole: 'roof',
          glowRole: 'secondary',
          rotationDeg: 74,
          glow: true,
        }),
        ...blossomFlowerPrimitives(bloomR.x, bloomR.y, 1.75 * s, {
          petalRole: 'trim',
          centerRole: 'accent',
          stamenRole: 'roof',
          glowRole: 'secondary',
          rotationDeg: 108,
          glow: true,
        }),
        // Graceful symmetric 4-wing butterflies with decorative wing spots
        ...butterflyPrimitives(bflyHero.x, bflyHero.y, 2.3 * s, -16, 'secondary', 'accent'),
        ...butterflyPrimitives(bflySmall.x, bflySmall.y, 1.75 * s, 18, 'accent', 'roof'),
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

  // 7. Koi Stepping-Stone Pond (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'spring-koi-decal',
    world: 'spring-garden',
    name: { en: 'Koi Stepping-Stone Pond', de: 'Koiteich & Trittsteine' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_KOI_PALETTE,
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
        // Wide tranquil koi garden pond oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.44, h * 0.42, 16),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Inner soft pond depth wash
        {
          kind: 'poly',
          points: ovalPolygon(cx, yMin + h * 0.5, usableW * 0.3, h * 0.28, 14),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.14,
          opacity: 0.45,
          smooth: true,
        },
        // Graceful stepping stones winding across the pond
        {
          kind: 'poly',
          points: ovalPolygon(marginX + usableW * 0.15, yMin + h * 0.52, 6.2, 4.2, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - 14, yMin + h * 0.46, 5.8, 4.0, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + 14, yMin + h * 0.56, 5.8, 4.0, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(stageW - marginX - usableW * 0.15, yMin + h * 0.48, 6.2, 4.2, 10),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Playful swimming orange koi fish left & right
        {
          kind: 'poly',
          points: ovalPolygon(cx - 28, yMin + h * 0.66, 6.0, 2.5, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + 28, yMin + h * 0.34, 6.0, 2.5, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Floating green lily pads with lotus blossom
        {
          kind: 'circle',
          cx: round2(marginX + usableW * 0.24),
          cy: round2(yMin + h * 0.26),
          r: 4.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(stageW - marginX - usableW * 0.24),
          cy: round2(yMin + h * 0.74),
          r: 4.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(stageW - marginX - usableW * 0.24),
          cy: round2(yMin + h * 0.74),
          r: 1.7,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Gentle water ripple wave
        {
          kind: 'polyline',
          points: [
            pt(cx - 10, yMin + h * 0.24),
            pt(cx, yMin + h * 0.2),
            pt(cx + 10, yMin + h * 0.24),
          ],
          role: 'trim',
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

  // 8. Kimono Gardener (Closed-Base A-Frame Standee)
  {
    id: 'spring-gardener-standee',
    world: 'spring-garden',
    name: { en: 'Kimono Gardener', de: 'Gärtnerin im Kimono' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_GARDENER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      const tabiSandals: ArtPrimitive[] = [
        // Traditional white tabi socks & wooden geta sandal soles
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.08),
          w: round2(W * 0.14),
          h: round2(H * 0.055),
          rx: 0.9,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.08),
          w: round2(W * 0.14),
          h: round2(H * 0.055),
          rx: 0.9,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.115),
          w: round2(W * 0.11),
          h: round2(H * 0.045),
          rx: 0.8,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.07),
          y: round2(H * 0.115),
          w: round2(W * 0.11),
          h: round2(H * 0.045),
          rx: 0.8,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...backing,
        ...tabiSandals,
        // Flowing sakura silk kimono skirt (recolorable!)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.13),
            pt(cx + W * 0.25, H * 0.13),
            pt(cx + W * 0.22, H * 0.56),
            pt(cx - W * 0.22, H * 0.56),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Flowing kimono furisode sleeves attached seamlessly at shoulders
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.56),
            pt(cx - W * 0.37, H * 0.5),
            pt(cx - W * 0.35, H * 0.34),
            pt(cx - W * 0.22, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.56),
            pt(cx + W * 0.37, H * 0.5),
            pt(cx + W * 0.35, H * 0.34),
            pt(cx + W * 0.22, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft kimono fold shading
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.15),
          w: round2(W * 0.4),
          h: round2(H * 0.14),
          rx: 1.4,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.14,
          opacity: 0.28,
        },
        // Crossed white kimono collar (eri)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.58),
            pt(cx, H * 0.47),
            pt(cx + W * 0.12, H * 0.58),
            pt(cx + W * 0.06, H * 0.58),
            pt(cx, H * 0.52),
            pt(cx - W * 0.06, H * 0.58),
          ],
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Soft celadon obi sash & golden obi cord bow
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.36),
          w: round2(W * 0.46),
          h: round2(H * 0.1),
          rx: 1.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.22, H * 0.41), pt(cx + W * 0.22, H * 0.41)],
          role: 'accent',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.41),
          r: 1.5,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm skin hands emerging from kimono sleeves
        {
          kind: 'circle',
          cx: round2(cx - W * 0.29),
          cy: round2(H * 0.37),
          r: round2(W * 0.052),
          role: 'trim',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
        },
        // Woven bamboo blossom basket held naturally by right hand
        {
          kind: 'polyline',
          points: [
            pt(cx + W * 0.19, H * 0.32),
            pt(cx + W * 0.28, H * 0.42),
            pt(cx + W * 0.36, H * 0.32),
          ],
          role: 'secondary',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.17, H * 0.32),
            pt(cx + W * 0.37, H * 0.32),
            pt(cx + W * 0.34, H * 0.22),
            pt(cx + W * 0.2, H * 0.22),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.19, H * 0.27), pt(cx + W * 0.35, H * 0.27)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Cherry blossoms tucked inside bamboo basket
        {
          kind: 'circle',
          cx: round2(cx + W * 0.23),
          cy: round2(H * 0.335),
          r: 1.35,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.31),
          cy: round2(H * 0.335),
          r: 1.35,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.29),
          cy: round2(H * 0.38),
          r: round2(W * 0.052),
          role: 'trim',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
        },
        // Dark hair top bun & back hair framing neck (locked natural dark hair)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.89),
          r: round2(W * 0.115),
          role: 'secondary',
          fixedHex: SPRING_HAIR_DARK,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.225, H * 0.16, 12),
          role: 'secondary',
          fixedHex: SPRING_HAIR_DARK,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm skin neck & friendly gardener face
        {
          kind: 'rect',
          x: round2(cx - W * 0.06),
          y: round2(H * 0.56),
          w: round2(W * 0.12),
          h: round2(H * 0.07),
          rx: 0.7,
          role: 'trim',
          fixedHex: SKIN_PEACH,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(Math.min(W * 0.195, H * 0.15)),
          role: 'trim',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
        },
        // Neat curved dark bangs framing forehead
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.185, H * 0.75),
            pt(cx - W * 0.03, H * 0.785),
            pt(cx + W * 0.185, H * 0.75),
            pt(cx + W * 0.14, H * 0.855),
            pt(cx - W * 0.14, H * 0.855),
          ],
          role: 'secondary',
          fixedHex: SPRING_HAIR_DARK,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Pupiled sparkling eyes, rosy cheeks & warm smile
        ...characterFacePrimitives(cx, H * 0.7, Math.min(W * 0.175, H * 0.135), {
          eyeRole: 'secondary',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Sakura blossom hairpin perched beside dark hair bun
        ...blossomFlowerPrimitives(cx + W * 0.12, H * 0.86, W * 0.095, {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'primary',
          glow: false,
        }),
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        ...tabiSandals,
        // Flowing kimono & sleeves back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.13),
            pt(cx + W * 0.25, H * 0.13),
            pt(cx + W * 0.22, H * 0.56),
            pt(cx - W * 0.22, H * 0.56),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.56),
            pt(cx - W * 0.36, H * 0.5),
            pt(cx - W * 0.34, H * 0.34),
            pt(cx - W * 0.22, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.56),
            pt(cx + W * 0.36, H * 0.5),
            pt(cx + W * 0.34, H * 0.34),
            pt(cx + W * 0.22, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Detailed back butterfly obi bow with trailing tails & golden center knot
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.38),
            pt(cx - W * 0.2, H * 0.23),
            pt(cx - W * 0.08, H * 0.25),
            pt(cx - W * 0.02, H * 0.38),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.1, H * 0.38),
            pt(cx + W * 0.2, H * 0.23),
            pt(cx + W * 0.08, H * 0.25),
            pt(cx + W * 0.02, H * 0.38),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx, H * 0.42),
            pt(cx - W * 0.26, H * 0.5),
            pt(cx - W * 0.27, H * 0.35),
            pt(cx, H * 0.39),
            pt(cx + W * 0.27, H * 0.35),
            pt(cx + W * 0.26, H * 0.5),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.075),
          y: round2(H * 0.365),
          w: round2(W * 0.15),
          h: round2(H * 0.11),
          rx: 1.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of dark hair, neat top hair bun & sakura hairpin
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.89),
          r: round2(W * 0.115),
          role: 'secondary',
          fixedHex: SPRING_HAIR_DARK,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(Math.min(W * 0.21, H * 0.16)),
          role: 'secondary',
          fixedHex: SPRING_HAIR_DARK,
          stroke: 'major',
          bwFill: 'white',
        },
        // Decorative kanzashi pin bar & sakura flower on back bun
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.16, H * 0.85), pt(cx + W * 0.16, H * 0.89)],
          role: 'accent',
          stroke: 'major',
        },
        ...blossomFlowerPrimitives(cx - W * 0.11, H * 0.86, W * 0.095, {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'primary',
          glow: false,
        }),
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

  // 9. Playful Shiba Pup (Closed-Base A-Frame Standee)
  {
    id: 'spring-shiba-standee',
    world: 'spring-garden',
    name: { en: 'Playful Shiba Pup', de: 'Shiba-Hündchen' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_SHIBA_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.88,
      });
      const shibaEars: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.24, H * 0.77),
            pt(cx - W * 0.16, H * 0.94),
            pt(cx - W * 0.05, H * 0.81),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.24, H * 0.77),
            pt(cx + W * 0.16, H * 0.94),
            pt(cx + W * 0.05, H * 0.81),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Seated honey-apricot shiba body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.31, H * 0.23, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Fluffy cream shiba belly oval
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.19, H * 0.16, 12),
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Attached sturdy shiba front legs & cream seated paws
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.14),
          w: round2(W * 0.13),
          h: round2(H * 0.22),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.1),
          y: round2(H * 0.14),
          w: round2(W * 0.13),
          h: round2(H * 0.22),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.13, W * 0.095, H * 0.055, 10),
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.13, W * 0.095, H * 0.055, 10),
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sakura-pink garden bandana & golden collar bell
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
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.49),
          r: 1.5,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Perky pointed shiba ears with warm inner ear triangles
        ...shibaEars,
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.8),
            pt(cx - W * 0.155, H * 0.89),
            pt(cx - W * 0.09, H * 0.815),
          ],
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.8),
            pt(cx + W * 0.155, H * 0.89),
            pt(cx + W * 0.09, H * 0.815),
          ],
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Plump shiba head
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(Math.min(W * 0.23, H * 0.18)),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Iconic warm fur-tone cream shiba cheek & muzzle markings (urajiro)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.67),
            pt(cx - W * 0.12, H * 0.72),
            pt(cx, H * 0.69),
            pt(cx + W * 0.12, H * 0.72),
            pt(cx + W * 0.2, H * 0.67),
            pt(cx + W * 0.16, H * 0.58),
            pt(cx, H * 0.55),
            pt(cx - W * 0.16, H * 0.58),
          ],
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Cute shiba cream brow dots
        {
          kind: 'circle',
          cx: round2(cx - W * 0.085),
          cy: round2(H * 0.79),
          r: 0.75,
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.085),
          cy: round2(H * 0.79),
          r: 0.75,
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'detail',
          bwFill: 'white',
        },
        // Pupiled sparkling eyes + happy shiba snout grin
        ...characterFacePrimitives(cx, H * 0.7, Math.min(W * 0.2, H * 0.155), {
          eyeRole: 'secondary',
          cheekRole: 'roof',
          mouthRole: 'secondary',
          snoutRole: 'trim',
          snoutHex: SPRING_SHIBA_CREAM,
          mouthStyle: 'snout',
          eyeStyle: 'round',
        }),
      ];
      const backArt: ArtPrimitive[] = [
        ...backing,
        // Seated shiba back body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.31, H * 0.23, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Wrapped bandana collar + tied bandana knot & trailing tips on back
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.49),
          w: round2(W * 0.46),
          h: round2(H * 0.065),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.04, H * 0.51),
            pt(cx - W * 0.16, H * 0.41),
            pt(cx - W * 0.07, H * 0.39),
            pt(cx, H * 0.49),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.04, H * 0.51),
            pt(cx + W * 0.16, H * 0.41),
            pt(cx + W * 0.07, H * 0.39),
            pt(cx, H * 0.49),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.51),
          r: round2(W * 0.055),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy curly shiba tail resting proudly on back
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.28),
          r: round2(W * 0.145),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: 0.08,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.03, H * 0.31, W * 0.085, H * 0.06, 10),
          role: 'trim',
          fixedHex: SPRING_SHIBA_CREAM,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Perky ears & back of shiba head
        ...shibaEars,
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.71),
          r: round2(Math.min(W * 0.23, H * 0.18)),
          role: 'primary',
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

  // 10. Blossom Bunny (Core Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'spring-bunny-standee',
    world: 'spring-garden',
    name: { en: 'Blossom Bunny', de: 'Frühlingshase' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_BUNNY_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Cute rounded bunny feet at base
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.16, H * 0.11, W * 0.105, H * 0.048, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.16, H * 0.11, W * 0.105, H * 0.048, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Pastel sakura-pink bunny dress
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.28, H * 0.14),
            pt(cx + W * 0.28, H * 0.14),
            pt(cx + W * 0.21, H * 0.48),
            pt(cx - W * 0.21, H * 0.48),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Crisp cream pinafore apron & shoulder straps
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.16),
          w: round2(W * 0.32),
          h: round2(H * 0.29),
          rx: 1.4,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sage waist sash ribbon & apron buttons
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.34),
          w: round2(W * 0.44),
          h: round2(H * 0.06),
          rx: 0.8,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.08),
          cy: round2(H * 0.42),
          r: round2(W * 0.028),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.08),
          cy: round2(H * 0.42),
          r: round2(W * 0.028),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Puffed sakura dress arm sleeves connected smoothly to cozy bunny paws
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.47),
            pt(cx - W * 0.32, H * 0.43),
            pt(cx - W * 0.3, H * 0.35),
            pt(cx - W * 0.19, H * 0.38),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.47),
            pt(cx + W * 0.32, H * 0.43),
            pt(cx + W * 0.3, H * 0.35),
            pt(cx + W * 0.19, H * 0.38),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.29, H * 0.35, W * 0.068, H * 0.056, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.29, H * 0.35, W * 0.068, H * 0.056, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Tall rounded bunny ears framed safely inside warm cream halo
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.125, H * 0.81, W * 0.082, H * 0.125, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.125, H * 0.8, W * 0.042, H * 0.085, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.125, H * 0.81, W * 0.082, H * 0.125, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.125, H * 0.8, W * 0.042, H * 0.085, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Plump bunny head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.61, W * 0.23, H * 0.145, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Expressive storybook bunny face with locked facial contrast
        ...characterFacePrimitives(cx, H * 0.605, W * 0.175, {
          eyeRole: 'roof',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          eyeHex: SPRING_EYE_PUPIL,
          scleraHex: SPRING_EYE_SCLERA,
          cheekHex: SPRING_CHEEK_ROSY,
          mouthHex: SPRING_SMILE_WARM,
          mouthStyle: 'cat',
          eyeStyle: 'round',
          showCheeks: true,
          showSparkle: true,
        }),
        // Real 5-petal sakura blossom tucked beside bunny's right ear
        ...blossomFlowerPrimitives(cx + W * 0.17, H * 0.72, W * 0.095, {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'secondary',
          glowRole: 'secondary',
          rotationDeg: 85,
          glow: true,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Bunny feet back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.16, H * 0.11, W * 0.105, H * 0.048, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.16, H * 0.11, W * 0.105, H * 0.048, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Matching puffed sakura sleeves & bunny paws on back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.47),
            pt(cx - W * 0.32, H * 0.43),
            pt(cx - W * 0.3, H * 0.35),
            pt(cx - W * 0.19, H * 0.38),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.47),
            pt(cx + W * 0.32, H * 0.43),
            pt(cx + W * 0.3, H * 0.35),
            pt(cx + W * 0.19, H * 0.38),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.29, H * 0.35, W * 0.068, H * 0.056, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.29, H * 0.35, W * 0.068, H * 0.056, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sakura dress back with sage bow ribbon
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.28, H * 0.14),
            pt(cx + W * 0.28, H * 0.14),
            pt(cx + W * 0.21, H * 0.48),
            pt(cx - W * 0.21, H * 0.48),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.34),
          w: round2(W * 0.44),
          h: round2(H * 0.065),
          rx: 0.9,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Fluffy cotton-ball bunny tail on back
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.24),
          r: round2(W * 0.13),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.25),
          r: round2(W * 0.075),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Tall bunny ears & head back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.125, H * 0.81, W * 0.082, H * 0.125, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.125, H * 0.81, W * 0.082, H * 0.125, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.61, W * 0.23, H * 0.145, 14),
          role: 'primary',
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

  // 11. Lucky Calico Cat (Core Standee +2 — Closed-Base A-Frame Standee)
  {
    id: 'spring-cat-standee',
    world: 'spring-garden',
    name: { en: 'Lucky Calico Cat', de: 'Glückskatze' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_CAT_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Seated plump calico cat body
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.32, W * 0.29, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Apricot-ginger & soft-slate calico body patches
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.15, H * 0.27, W * 0.11, H * 0.085, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.15, H * 0.23, W * 0.1, H * 0.075, 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Seated base paws
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.16, H * 0.12, W * 0.095, H * 0.05, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.16, H * 0.12, W * 0.095, H * 0.05, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Raised lucky waving paw (maneki-neko pose) on right
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.16, H * 0.42),
            pt(cx + W * 0.34, H * 0.54),
            pt(cx + W * 0.33, H * 0.67),
            pt(cx + W * 0.2, H * 0.64),
            pt(cx + W * 0.18, H * 0.5),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cute pink paw pad on waving paw
        {
          kind: 'circle',
          cx: round2(cx + W * 0.27),
          cy: round2(H * 0.61),
          r: round2(W * 0.036),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Attached resting left foreleg & paw tucked on belly
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.46),
            pt(cx - W * 0.25, H * 0.37),
            pt(cx - W * 0.14, H * 0.32),
            pt(cx - W * 0.1, H * 0.38),
            pt(cx - W * 0.16, H * 0.43),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Lucky coral-red collar & gleaming golden bell
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.47),
          w: round2(W * 0.44),
          h: round2(H * 0.07),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.46),
          r: round2(W * 0.095),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.3,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.46),
          r: round2(W * 0.07),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.045, H * 0.455), pt(cx + W * 0.045, H * 0.455)],
          role: 'roof',
          stroke: 'detail',
        },
        // Mismatched calico pointed ears framed safely inside warm cream halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.76),
            pt(cx - W * 0.16, H * 0.92),
            pt(cx - W * 0.05, H * 0.8),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.22, H * 0.76),
            pt(cx + W * 0.16, H * 0.92),
            pt(cx + W * 0.05, H * 0.8),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Plump calico cat head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.68, W * 0.235, H * 0.155, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Signature apricot forehead calico patch
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.11, H * 0.77, W * 0.095, H * 0.052, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Happy smiling lucky cat face with crisp locked nose & facial contrast
        ...characterFacePrimitives(cx, H * 0.675, W * 0.175, {
          eyeRole: 'foliage',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          eyeHex: SPRING_EYE_PUPIL,
          cheekHex: SPRING_CHEEK_ROSY,
          mouthHex: SPRING_SMILE_WARM,
          mouthStyle: 'cat',
          eyeStyle: 'happy',
          showCheeks: true,
        }),
        // Crisp locked cat whiskers (left & right)
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.66), pt(cx - W * 0.26, H * 0.68)],
          role: 'foliage',
          fixedHex: SPRING_WHISKER_INK,
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.63), pt(cx - W * 0.25, H * 0.62)],
          role: 'foliage',
          fixedHex: SPRING_WHISKER_INK,
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.14, H * 0.66), pt(cx + W * 0.26, H * 0.68)],
          role: 'foliage',
          fixedHex: SPRING_WHISKER_INK,
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.14, H * 0.63), pt(cx + W * 0.25, H * 0.62)],
          role: 'foliage',
          fixedHex: SPRING_WHISKER_INK,
          stroke: 'detail',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Seated calico body back
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.32, W * 0.29, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Bold calico back patches (ginger & slate)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.11, H * 0.38, W * 0.13, H * 0.095, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.11, H * 0.27, W * 0.12, H * 0.085, 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Graceful curled calico tail sweeping up across back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.04, H * 0.14),
            pt(cx + W * 0.14, H * 0.18),
            pt(cx + W * 0.28, H * 0.33),
            pt(cx + W * 0.22, H * 0.43),
            pt(cx + W * 0.14, H * 0.4),
            pt(cx + W * 0.18, H * 0.32),
            pt(cx + W * 0.06, H * 0.22),
            pt(cx - W * 0.05, H * 0.2),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Red collar back
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.47),
          w: round2(W * 0.44),
          h: round2(H * 0.07),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mismatched ears & head back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.76),
            pt(cx - W * 0.16, H * 0.92),
            pt(cx - W * 0.05, H * 0.8),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.22, H * 0.76),
            pt(cx + W * 0.16, H * 0.92),
            pt(cx + W * 0.05, H * 0.8),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.68, W * 0.235, H * 0.155, 14),
          role: 'primary',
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

  // 12. Garden Crane (Bonus Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'spring-crane-standee',
    world: 'spring-garden',
    name: { en: 'Garden Crane', de: 'Kranich' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 34, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPRING_CRANE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Tranquil spring pond moss patch at feet
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.1, W * 0.34, H * 0.055, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Slender solid poised crane legs & feet standing on pond bank
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.088, H * 0.1),
            pt(cx - W * 0.048, H * 0.1),
            pt(cx - W * 0.042, H * 0.3),
            pt(cx - W * 0.078, H * 0.3),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.052, H * 0.1),
            pt(cx + W * 0.092, H * 0.1),
            pt(cx + W * 0.095, H * 0.22),
            pt(cx + W * 0.06, H * 0.3),
            pt(cx + W * 0.025, H * 0.3),
            pt(cx + W * 0.06, H * 0.22),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Dark slate bustle tail feathers tucked behind snowy body
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.06, H * 0.34),
            pt(cx + W * 0.34, H * 0.28),
            pt(cx + W * 0.31, H * 0.42),
            pt(cx + W * 0.14, H * 0.46),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Graceful snowy crane body & layered wing feathers
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.01, H * 0.42, W * 0.27, H * 0.155, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Layered wing feather fan with slate secondary tips
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.14, H * 0.46),
            pt(cx + W * 0.18, H * 0.5),
            pt(cx + W * 0.29, H * 0.38),
            pt(cx + W * 0.06, H * 0.31),
            pt(cx - W * 0.16, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.08, H * 0.41), pt(cx + W * 0.2, H * 0.41)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.04, H * 0.36), pt(cx + W * 0.22, H * 0.36)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Elegant curving crane neck safely inside warm cream halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.14, H * 0.48),
            pt(cx - W * 0.02, H * 0.48),
            pt(cx + W * 0.04, H * 0.78),
            pt(cx - W * 0.07, H * 0.78),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Signature ink-slate throat stripe along crane neck
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.56),
            pt(cx - W * 0.01, H * 0.56),
            pt(cx + W * 0.01, H * 0.76),
            pt(cx - W * 0.05, H * 0.76),
          ],
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Slender golden crane beak pointing left
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.81),
            pt(cx - W * 0.24, H * 0.79),
            pt(cx - W * 0.08, H * 0.76),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Poised snowy crane head & locked crisp red crown patch
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.81, W * 0.115, H * 0.072, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.01, H * 0.865, W * 0.075, H * 0.036, 10),
          role: 'roof',
          fixedHex: SPRING_CRANE_CROWN,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Crisp locked eye (warm white sclera, espresso pupil, white sparkle) & rosy cheek
        {
          kind: 'circle',
          cx: round2(cx - W * 0.035),
          cy: round2(H * 0.815),
          r: round2(W * 0.042),
          role: 'trim',
          fixedHex: SPRING_EYE_SCLERA,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.038),
          cy: round2(H * 0.814),
          r: round2(W * 0.025),
          role: 'secondary',
          fixedHex: SPRING_EYE_PUPIL,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.045),
          cy: round2(H * 0.822),
          r: round2(W * 0.011),
          role: 'trim',
          fixedHex: SPRING_EYE_SCLERA,
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.94,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.025),
          cy: round2(H * 0.79),
          r: round2(W * 0.032),
          role: 'roof',
          fixedHex: SPRING_CHEEK_ROSY,
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.42,
        },
        // Tiny sakura bloom accent beside pond moss
        ...blossomFlowerPrimitives(cx - W * 0.24, H * 0.17, W * 0.075, {
          petalRole: 'roof',
          centerRole: 'accent',
          stamenRole: 'secondary',
          glow: false,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Pond moss & legs back
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.1, W * 0.34, H * 0.055, 12),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.088, H * 0.1),
            pt(cx - W * 0.048, H * 0.1),
            pt(cx - W * 0.042, H * 0.3),
            pt(cx - W * 0.078, H * 0.3),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.048, H * 0.1),
            pt(cx + W * 0.088, H * 0.1),
            pt(cx + W * 0.078, H * 0.3),
            pt(cx + W * 0.042, H * 0.3),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Layered tail plumage & folded back wings
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.35),
            pt(cx + W * 0.18, H * 0.35),
            pt(cx + W * 0.22, H * 0.22),
            pt(cx, H * 0.19),
            pt(cx - W * 0.22, H * 0.22),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.43, W * 0.28, H * 0.165, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.27), pt(cx, H * 0.56)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.18, H * 0.42), pt(cx - W * 0.04, H * 0.34)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.18, H * 0.42), pt(cx + W * 0.04, H * 0.34)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Neck & head back with red crown patch
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.06, H * 0.54),
            pt(cx + W * 0.06, H * 0.54),
            pt(cx + W * 0.055, H * 0.78),
            pt(cx - W * 0.055, H * 0.78),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.81, W * 0.115, H * 0.072, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.865, W * 0.075, H * 0.036, 10),
          role: 'roof',
          fixedHex: SPRING_CRANE_CROWN,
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
];
