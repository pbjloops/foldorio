/**
 * Foldorio CC0-1.0 Catalog — World 5: Dino Valley (Dinotal)
 * 12 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole, Vec2 } from '../core/types.ts';
import {
  aFrameSilhouette,
  bridgeRailingCrest,
  characterFacePrimitives,
  domeCrest,
  layeredCloudPrimitives,
  ovalPolygon,
  palmCrown,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  SKIN_HONEY,
  standeeStickerBacking,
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
  primary: '#e4e8d2',   // Sunlit prehistoric valley clearing
  secondary: '#b4d69e', // Sunlit serrated fern fronds
  roof: '#cfa984',      // Mossy canyon boulders & bark
  foliage: '#8cb88a',   // Deep prehistoric fern fronds & moss
  accent: '#ecd082',    // Warm fiddlehead & forest mushroom gold
  trim: '#f8f5ec',      // Frond veins & dew cream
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

const DINO_BRONTO_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9bc4b6',   // Gentle sage-teal long-neck sauropod
  secondary: '#d8e6c8', // Soft pale belly & neck stripe
  roof: '#e6b28a',      // Warm apricot back spots
  foliage: '#94c090',   // Prehistoric fern leaf snack & grass
  accent: '#f4dc86',    // Sunlit valley sparkle gold
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const DINO_STEGO_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c4b8dc',   // Friendly pastel lilac Stegosaurus
  secondary: '#e8d8ec', // Soft pale belly & sheen
  roof: '#f0b684',      // Armored sunset-apricot dorsal plates
  foliage: '#98c296',   // Prehistoric fern meadow base
  accent: '#f4dc86',    // Spiked tail & warm accents gold
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const DINO_EXPLORER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d8c298',   // Khaki safari vest & wide-brim explorer hat
  secondary: '#f4d6b8', // Warm sunlit skin peach
  roof: '#e29e7e',      // Terracotta bandana & expedition backpack
  foliage: '#94be92',   // Field shorts & rolled sleeping mat sage
  accent: '#b4dce8',    // Gleaming magnifying glass lens aqua
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

/**
 * Builds an arching serrated prehistoric fern frond polygon + central rachis vein,
 * clamped safely inside `[minX, maxX] × [minY, maxY]`.
 */
function buildSerratedFernFrond(
  baseX: number,
  baseY: number,
  tipX: number,
  tipY: number,
  bendMm: number,
  maxHalfW: number,
  role: ColorRole,
  veinRole: ColorRole,
  bounds: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number },
): ArtPrimitive[] {
  const clampPt = (x: number, y: number): Vec2 =>
    pt(
      Math.max(bounds.minX, Math.min(bounds.maxX, x)),
      Math.max(bounds.minY, Math.min(bounds.maxY, y)),
    );
  const dx = tipX - baseX;
  const dy = tipY - baseY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const spine = (t: number): Vec2 => {
    const arc = Math.sin(t * Math.PI) * bendMm;
    return {
      x: baseX + dx * t + nx * arc,
      y: baseY + dy * t + ny * arc,
    };
  };

  const rightPts: Vec2[] = [];
  const leftPts: Vec2[] = [];
  const spinePts: Vec2[] = [];
  const steps = 8;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const c = spine(t);
    spinePts.push(clampPt(c.x, c.y));
    if (i === steps) continue;
    const env = Math.sin(t * Math.PI * 0.92 + 0.14) * (1 - t * 0.25);
    const tooth = i % 2 === 1 ? 1.0 : 0.52;
    const hw = maxHalfW * env * tooth;
    rightPts.push(clampPt(c.x + nx * hw, c.y + ny * hw));
    leftPts.push(clampPt(c.x - nx * hw, c.y - ny * hw));
  }
  const tip = clampPt(tipX, tipY);

  return [
    {
      kind: 'poly',
      points: [...rightPts, tip, ...leftPts.reverse()],
      role,
      stroke: 'major',
      bwFill: 'white',
    },
    {
      kind: 'polyline',
      points: spinePts.slice(0, -1),
      role: veinRole,
      stroke: 'detail',
      smooth: true,
    },
  ];
}

/**
 * Builds a coiled unfurling prehistoric fern fiddlehead (crozier) rising from `(baseX, baseY)`.
 */
function buildFiddleheadSpiral(
  baseX: number,
  baseY: number,
  heightMm: number,
  curlDir: 1 | -1,
  stemRole: ColorRole,
  curlRole: ColorRole,
  bounds: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number },
): ArtPrimitive[] {
  const clampPt = (x: number, y: number): Vec2 =>
    pt(
      Math.max(bounds.minX, Math.min(bounds.maxX, x)),
      Math.max(bounds.minY, Math.min(bounds.maxY, y)),
    );
  const headX = Math.max(
    bounds.minX + 2.2,
    Math.min(bounds.maxX - 2.2, baseX + curlDir * heightMm * 0.18),
  );
  const headY = Math.max(
    bounds.minY + 2.2,
    Math.min(bounds.maxY - 2.2, baseY + heightMm * 0.84),
  );
  const coilR = round2(Math.max(1.6, Math.min(2.8, heightMm * 0.15)));
  const stemHalf = Math.max(0.75, heightMm * 0.055);

  return [
    // Tapered curved fiddlehead stem ribbon
    {
      kind: 'poly',
      points: [
        clampPt(baseX - stemHalf, baseY),
        clampPt(baseX + stemHalf, baseY),
        clampPt(baseX + curlDir * stemHalf * 0.4 + stemHalf * 0.7, baseY + heightMm * 0.45),
        clampPt(headX - curlDir * coilR * 0.35 + stemHalf * 0.55, headY),
        clampPt(headX - curlDir * coilR * 0.35 - stemHalf * 0.55, headY),
        clampPt(baseX + curlDir * stemHalf * 0.4 - stemHalf * 0.7, baseY + heightMm * 0.45),
      ],
      role: stemRole,
      stroke: 'major',
      bwFill: 'white',
      smooth: true,
    },
    // Curled spiral crozier bulb at tip
    {
      kind: 'circle',
      cx: round2(headX),
      cy: round2(headY),
      r: coilR,
      role: curlRole,
      stroke: 'major',
      bwFill: 'white',
    },
    // Crisp inward fiddlehead spiral swirl line
    {
      kind: 'polyline',
      points: [
        clampPt(headX - curlDir * coilR * 0.65, headY - coilR * 0.2),
        clampPt(headX, headY + coilR * 0.62),
        clampPt(headX + curlDir * coilR * 0.55, headY + coilR * 0.05),
        clampPt(headX + curlDir * coilR * 0.12, headY - coilR * 0.42),
        clampPt(headX - curlDir * coilR * 0.18, headY + coilR * 0.05),
      ],
      role: stemRole,
      stroke: 'detail',
      smooth: true,
    },
  ];
}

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

  // 2. Giant Fern Grove (Starter Parallel-Stage Prop — Tier A Redraw)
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
      const bounds = { minX: 1.4, maxX: round2(W - 1.4), minY: 1.0, maxY: round2(H - 1.0) };

      const riserArt: ArtPrimitive[] = [
        // Sunlit prehistoric forest-canopy dappled glow (omitted cleanly in B&W)
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.62),
          r: round2(Math.min(W * 0.34, H * 0.32)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.24,
        },
        // Layered back serrated prehistoric fern fronds fanning wide
        ...buildSerratedFernFrond(
          W * 0.32,
          H * 0.16,
          W * 0.08,
          H * 0.78,
          W * 0.06,
          W * 0.105,
          'foliage',
          'trim',
          bounds,
        ),
        ...buildSerratedFernFrond(
          W * 0.68,
          H * 0.16,
          W * 0.92,
          H * 0.78,
          -W * 0.06,
          W * 0.105,
          'foliage',
          'trim',
          bounds,
        ),
        // Tall central crowning serrated fern frond
        ...buildSerratedFernFrond(
          W * 0.5,
          H * 0.16,
          W * 0.52,
          H * 0.92,
          W * 0.04,
          W * 0.115,
          'foliage',
          'trim',
          bounds,
        ),
        // Foreground sunlit lime-green serrated fronds arching outward
        ...buildSerratedFernFrond(
          W * 0.36,
          H * 0.14,
          W * 0.22,
          H * 0.86,
          W * 0.04,
          W * 0.105,
          'secondary',
          'foliage',
          bounds,
        ),
        ...buildSerratedFernFrond(
          W * 0.64,
          H * 0.14,
          W * 0.78,
          H * 0.84,
          -W * 0.04,
          W * 0.105,
          'secondary',
          'foliage',
          bounds,
        ),
        // Iconic curved unfurling fiddlehead spirals (croziers)
        ...buildFiddleheadSpiral(W * 0.4, H * 0.15, H * 0.52, -1, 'foliage', 'accent', bounds),
        ...buildFiddleheadSpiral(W * 0.61, H * 0.15, H * 0.48, 1, 'foliage', 'accent', bounds),
        // Soft forest-floor shadow beneath mossy boulders (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.08, W * 0.44, H * 0.065, 12),
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.24,
          smooth: true,
        },
        // Mossy prehistoric canyon boulder base
        {
          kind: 'poly',
          points: [
            pt(W * 0.07, 1.0),
            pt(W * 0.45, 1.0),
            pt(W * 0.4, H * 0.19),
            pt(W * 0.22, H * 0.24),
            pt(W * 0.09, H * 0.15),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.55, 1.0),
            pt(W * 0.93, 1.0),
            pt(W * 0.9, H * 0.16),
            pt(W * 0.75, H * 0.22),
            pt(W * 0.6, H * 0.18),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft moss cushions draped over boulder tops
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.24, H * 0.2, W * 0.13, H * 0.05, 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.76, H * 0.19, W * 0.12, H * 0.045, 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Forest-floor prehistoric spotted mushroom & smooth pebble in center clearing
        {
          kind: 'rect',
          x: round2(W * 0.475),
          y: 1.0,
          w: round2(W * 0.05),
          h: round2(H * 0.1),
          rx: 0.6,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(W * 0.5),
          y: round2(H * 0.09),
          w: round2(W * 0.13),
          h: round2(H * 0.09),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.48),
          cy: round2(H * 0.14),
          r: 0.75,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        // Prehistoric mossy fern rosette on top deck
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.34, D * 0.46, Math.min(5.2, W * 0.14), Math.min(3.4, D * 0.27), 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.66, D * 0.46, Math.min(5.2, W * 0.14), Math.min(3.4, D * 0.27), 10),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(D * 0.44),
          r: round2(Math.min(2.4, D * 0.19)),
          role: 'accent',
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

  // 4. Dino Egg Nest (Mid-stage / Foreground V-Fold — Tier B Polish)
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
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.07);
      const s = Math.min(wingLen, ridgeLen);
      const eggLeft = vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.36);
      const eggRight = vFoldWingPt(wingLen, ridgeLen, beta, 0.51, 0.25);
      const hatchPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.33);
      const er = round2(s * 0.115);

      const wingArt: ArtPrimitive[] = [
        // Lush nesting fern leaves framing the rim
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.2),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.1, 0.52),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.42),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.12),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.82, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.24),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.22),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Rear nest hollow shadow (omitted cleanly in B&W)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.66, 0.14),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.56, 0.26),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.28),
          ],
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
          smooth: true,
        },
        // Egg 1 (left): warm cream egg with coral speckles
        {
          kind: 'poly',
          points: ovalPolygon(eggLeft.x, eggLeft.y, er * 0.95, er * 1.32, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(eggLeft.x - er * 0.3),
          cy: round2(eggLeft.y + er * 0.3),
          r: round2(er * 0.32),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(eggLeft.x + er * 0.28),
          cy: round2(eggLeft.y - er * 0.15),
          r: round2(er * 0.24),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Egg 2 (right): pastel blue egg with golden-cream speckles
        {
          kind: 'poly',
          points: ovalPolygon(eggRight.x, eggRight.y, er * 0.9, er * 1.25, 12),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(eggRight.x + er * 0.24),
          cy: round2(eggRight.y + er * 0.26),
          r: round2(er * 0.28),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Egg 3 (center): gently cracked egg with adorable peeking baby dino hatchling!
        // Peeking leafy-green baby dino head
        {
          kind: 'circle',
          cx: hatchPt.x,
          cy: round2(hatchPt.y + er * 0.52),
          r: round2(er * 0.82),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Hatchling friendly eyes
        {
          kind: 'circle',
          cx: round2(hatchPt.x - er * 0.3),
          cy: round2(hatchPt.y + er * 0.62),
          r: round2(Math.max(0.55, er * 0.22)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(hatchPt.x + er * 0.3),
          cy: round2(hatchPt.y + er * 0.62),
          r: round2(Math.max(0.55, er * 0.22)),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tiny tilted top cracked eggshell cap perched on baby dino's head
        {
          kind: 'poly',
          points: [
            pt(hatchPt.x - er * 0.72, hatchPt.y + er * 1.05),
            pt(hatchPt.x - er * 0.22, hatchPt.y + er * 0.92),
            pt(hatchPt.x + er * 0.24, hatchPt.y + er * 1.12),
            pt(hatchPt.x + er * 0.7, hatchPt.y + er * 0.95),
            pt(hatchPt.x + er * 0.32, hatchPt.y + er * 1.56),
            pt(hatchPt.x - er * 0.28, hatchPt.y + er * 1.58),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Lower zigzag cracked eggshell cup cradling baby dino
        {
          kind: 'poly',
          points: [
            pt(hatchPt.x - er * 0.95, hatchPt.y + er * 0.14),
            pt(hatchPt.x - er * 0.45, hatchPt.y - er * 0.04),
            pt(hatchPt.x, hatchPt.y + er * 0.2),
            pt(hatchPt.x + er * 0.48, hatchPt.y - er * 0.05),
            pt(hatchPt.x + er * 0.95, hatchPt.y + er * 0.16),
            pt(hatchPt.x + er * 0.78, hatchPt.y - er * 0.96),
            pt(hatchPt.x - er * 0.78, hatchPt.y - er * 0.96),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Woven twig & leaf nest bowl across foreground
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.11, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.72, 0.05),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.67, 0.17),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.22),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.11, 0.2),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Woven crisscross twig texture strokes
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.1),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.66, 0.1),
          ],
          role: 'roof',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.16),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.48, 0.08),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.62, 0.14),
          ],
          role: 'roof',
          stroke: 'detail',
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

  // 5. Fallen Tree Bridge (Cross-Bridge, H=22mm — Tier C Polish)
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
      const crestH = round2(Math.min(4.4, H * 0.19));
      const art: ArtPrimitive[] = [
        // Ancient fallen cedar log bark grain ridges
        ...timberPlanks(1.6, 2.0, W - 3.2, H - 7.5, 4, 'secondary'),
        // Left & right gnarled trunk knot rings with growth spirals
        {
          kind: 'circle',
          cx: round2(W * 0.2),
          cy: round2(H * 0.44),
          r: round2(Math.min(3.2, H * 0.145)),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.2),
          cy: round2(H * 0.44),
          r: round2(Math.min(1.5, H * 0.07)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.8),
          cy: round2(H * 0.44),
          r: round2(Math.min(3.2, H * 0.145)),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.8),
          cy: round2(H * 0.44),
          r: round2(Math.min(1.5, H * 0.07)),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Scalloped moss blanket draping across upper fallen log crest
        {
          kind: 'poly',
          points: [
            pt(W * 0.06, H * 0.84),
            pt(W * 0.24, H * 0.94),
            pt(W * 0.5, H * 0.96),
            pt(W * 0.76, H * 0.94),
            pt(W * 0.94, H * 0.84),
            pt(W * 0.84, H * 0.68),
            pt(W * 0.68, H * 0.76),
            pt(W * 0.5, H * 0.64),
            pt(W * 0.32, H * 0.76),
            pt(W * 0.16, H * 0.68),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sprouting prehistoric fern tuft in center hollow
        {
          kind: 'poly',
          points: [
            pt(W * 0.43, H * 0.38),
            pt(W * 0.57, H * 0.38),
            pt(W * 0.61, H * 0.6),
            pt(W * 0.5, H * 0.7),
            pt(W * 0.39, H * 0.6),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.5, H * 0.4), pt(W * 0.5, H * 0.65)],
          role: 'trim',
          stroke: 'detail',
        },
        // Glowing golden amber resin shelf mushrooms clinging to bark
        {
          kind: 'arch',
          cx: round2(W * 0.35),
          y: round2(H * 0.18),
          w: round2(W * 0.11),
          h: round2(H * 0.18),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'arch',
          cx: round2(W * 0.65),
          y: round2(H * 0.22),
          w: round2(W * 0.095),
          h: round2(H * 0.16),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'cross-bridge',
        topProfile: bridgeRailingCrest(W, H, crestH, 'timber'),
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Soaring Pterosaur (Mounted Child Compact V-Fold Topper — Tier A Redraw)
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
      const s = Math.min(wingLen, ridgeLen);
      const cloudPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.17);
      const glowPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.29, 0.44);
      const eyePt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.44);
      const wingArt: ArtPrimitive[] = [
        // Warm prehistoric valley sky glow behind soaring Pteranodon (omitted cleanly in B&W)
        {
          kind: 'circle',
          cx: glowPt.x,
          cy: glowPt.y,
          r: round2(s * 0.18),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.28,
        },
        // Fluffy layered valley cloud gliding below
        ...layeredCloudPrimitives(cloudPt.x, cloudPt.y, s * 0.38, s * 0.2, {
          fillRole: 'trim',
          shadowRole: 'primary',
          detailRole: 'secondary',
          includeShadow: true,
          includeBaseWash: true,
          includeDetailArcs: true,
        }),
        // Far swept-up Pteranodon wing membrane (strictly inside wing triangle)
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.44),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.12, 0.78),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.66),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.31, 0.52),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tucked little hind legs & tail behind soaring torso
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.16, 0.31),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.38),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sweeping broad foreground Pteranodon wing membrane
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.26, 0.44),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.54),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.44),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.28),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.32, 0.38),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Delicate wing-finger membrane struts
        {
          kind: 'polyline',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.14, 0.52),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.32),
          ],
          role: 'roof',
          stroke: 'detail',
        },
        // Streamlined soaring Pteranodon torso
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.42),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.46),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.36, 0.38),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.37),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Unmistakable long swept-back head crest & pointed soaring beak!
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.21, 0.54), // long swept-back head crest tip
            vFoldWingPt(wingLen, ridgeLen, beta, 0.35, 0.49), // crown
            vFoldWingPt(wingLen, ridgeLen, beta, 0.54, 0.38), // long soaring beak tip
            vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.39), // jaw
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly eye on Pteranodon head
        {
          kind: 'circle',
          cx: eyePt.x,
          cy: eyePt.y,
          r: round2(Math.max(0.65, s * 0.036)),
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
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Playful curling T-Rex tail sweeping to the left
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.14, H * 0.34),
            pt(cx - W * 0.36, H * 0.36),
            pt(cx - W * 0.41, H * 0.24),
            pt(cx - W * 0.32, H * 0.16),
            pt(cx - W * 0.14, H * 0.2),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sturdy clawed T-Rex legs grounded on shadow
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.17),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.04),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.17),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cute T-Rex foot claws
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.17, H * 0.1), pt(cx - W * 0.17, H * 0.14)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.11, H * 0.1), pt(cx - W * 0.11, H * 0.14)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.09, H * 0.1), pt(cx + W * 0.09, H * 0.14)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.15, H * 0.1), pt(cx + W * 0.15, H * 0.14)],
          role: 'trim',
          stroke: 'detail',
        },
        // Sturdy rounded T-Rex torso
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.02, H * 0.36, W * 0.26, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft striped cream belly patch
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.02, H * 0.34, W * 0.16, H * 0.16, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.4), pt(cx + W * 0.14, H * 0.4)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.11, H * 0.33), pt(cx + W * 0.15, H * 0.33)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.08, H * 0.26), pt(cx + W * 0.12, H * 0.26)],
          role: 'foliage',
          stroke: 'detail',
        },
        // Playful coral spots along hip
        {
          kind: 'circle',
          cx: round2(cx - W * 0.18),
          cy: round2(H * 0.41),
          r: round2(W * 0.052),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Left waving little T-Rex arm with tiny claw detail
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.14, H * 0.47),
            pt(cx - W * 0.29, H * 0.51),
            pt(cx - W * 0.31, H * 0.43),
            pt(cx - W * 0.15, H * 0.4),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Right waving little T-Rex arm with tiny claw detail
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.15, H * 0.47),
            pt(cx + W * 0.33, H * 0.52),
            pt(cx + W * 0.35, H * 0.44),
            pt(cx + W * 0.17, H * 0.4),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Big cheerful rounded T-Rex head
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.57),
          w: round2(W * 0.54),
          h: round2(H * 0.3),
          rx: 3.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit brow highlight (omitted cleanly in B&W Coloring-Page)
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.81),
          w: round2(W * 0.36),
          h: round2(H * 0.048),
          rx: 0.8,
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.4,
        },
        // Pupiled sparkling eyes, rosy cheeks & cute friendly grin
        ...characterFacePrimitives(cx + W * 0.03, H * 0.71, W * 0.21, {
          eyeRole: 'foliage',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Curling tail on back (mirrored right)
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.14, H * 0.34),
            pt(cx + W * 0.36, H * 0.36),
            pt(cx + W * 0.41, H * 0.24),
            pt(cx + W * 0.32, H * 0.16),
            pt(cx + W * 0.14, H * 0.2),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sturdy back legs
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.17),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.04),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.17),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // T-Rex back body & head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.38, W * 0.27, H * 0.23, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.57),
          w: round2(W * 0.48),
          h: round2(H * 0.3),
          rx: 3.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Coral dorsal ridge plates running down head & back
        ...[0.77, 0.62, 0.48, 0.34, 0.22].map(
          (yf, idx): ArtPrimitive => ({
            kind: 'poly',
            points: [
              pt(cx, H * (yf + 0.05)),
              pt(cx + W * (0.08 - idx * 0.006), H * yf),
              pt(cx, H * (yf - 0.04)),
              pt(cx - W * (0.08 - idx * 0.006), H * yf),
            ],
            role: 'roof',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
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
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // 4 sturdy Triceratops legs (hind legs tucked behind front legs)
        {
          kind: 'rect',
          x: round2(cx - W * 0.33),
          y: round2(H * 0.115),
          w: round2(W * 0.13),
          h: round2(H * 0.17),
          rx: 1.2,
          role: 'primary',
          shade: -0.1,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.2),
          y: round2(H * 0.115),
          w: round2(W * 0.13),
          h: round2(H * 0.17),
          rx: 1.2,
          role: 'primary',
          shade: -0.1,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.19),
          rx: 1.3,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.19),
          rx: 1.3,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cute toenail details on front legs
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.19, H * 0.1), pt(cx - W * 0.19, H * 0.135)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.13, H * 0.1), pt(cx - W * 0.13, H * 0.135)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.13, H * 0.1), pt(cx + W * 0.13, H * 0.135)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.19, H * 0.1), pt(cx + W * 0.19, H * 0.135)],
          role: 'trim',
          stroke: 'detail',
        },
        // Sturdy Triceratops torso
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.34, W * 0.31, H * 0.2, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Broad scalloped crest frill behind head with decorative rim spots
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.66),
          r: round2(W * 0.33),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Scalloped decorative spots ringing the frill crown
        ...[
          [-0.24, 0.72],
          [-0.14, 0.83],
          [0.0, 0.86],
          [0.14, 0.83],
          [0.24, 0.72],
        ].map(
          ([dx, yf]): ArtPrimitive => ({
            kind: 'circle',
            cx: round2(cx + W * dx!),
            cy: round2(H * yf!),
            r: round2(W * 0.042),
            role: 'accent',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Twin stubby brow horns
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
        // Cheerful Triceratops face
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.59),
          r: round2(W * 0.22),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Pupiled sparkling eyes, rosy cheeks & happy smile
        ...characterFacePrimitives(cx, H * 0.58, W * 0.19, {
          eyeRole: 'foliage',
          scleraRole: 'trim',
          cheekRole: 'primary',
          mouthRole: 'primary',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
        }),
        // 3rd cute stubby nose horn right on snout bridge!
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.055, H * 0.55),
            pt(cx, H * 0.64),
            pt(cx + W * 0.055, H * 0.55),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tasty green fern leaf snack tucked into happy munching smile
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.19, H * 0.49, W * 0.13, H * 0.058, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.07, H * 0.5), pt(cx + W * 0.29, H * 0.48)],
          role: 'foliage',
          stroke: 'detail',
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // 4 sturdy back legs
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.19),
          rx: 1.3,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.095),
          w: round2(W * 0.16),
          h: round2(H * 0.19),
          rx: 1.3,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of scalloped crest frill with horn tips & radiating frill details
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.74),
            pt(cx - W * 0.21, H * 0.9),
            pt(cx - W * 0.07, H * 0.78),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.07, H * 0.78),
            pt(cx + W * 0.21, H * 0.9),
            pt(cx + W * 0.16, H * 0.74),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.67),
          r: round2(W * 0.32),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.56), pt(cx, H * 0.87)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.58), pt(cx - W * 0.2, H * 0.78)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.58), pt(cx + W * 0.2, H * 0.78)],
          role: 'primary',
          stroke: 'detail',
        },
        // Triceratops back torso & stubby curled tail
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.35, W * 0.31, H * 0.21, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.08, H * 0.29),
            pt(cx + W * 0.18, H * 0.27),
            pt(cx + W * 0.26, H * 0.16),
            pt(cx + W * 0.06, H * 0.17),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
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

  // 10. Long-Neck Bronto (Core Standee +1 — Closed-Base A-Frame)
  {
    id: 'dino-bronto-standee',
    world: 'dino-valley',
    name: { en: 'Long-Neck Bronto', de: 'Langhals-Dino' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 34, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_BRONTO_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.9, waistRatio: 0.9 }),
        // Sweeping curled bronto tail on right base
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.12, H * 0.28),
            pt(cx + W * 0.34, H * 0.24),
            pt(cx + W * 0.36, H * 0.14),
            pt(cx + W * 0.16, H * 0.18),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sturdy pillar sauropod legs with cute toenail arcs
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.18),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.04),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.18),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Dainty rounded Bronto toenail arcs
        ...[
          [-0.22, 0.102],
          [-0.18, 0.102],
          [-0.14, 0.102],
          [0.08, 0.102],
          [0.12, 0.102],
          [0.16, 0.102],
        ].map(
          ([dx, yf]): ArtPrimitive => ({
            kind: 'poly',
            points: ovalPolygon(cx + W * dx!, H * yf!, W * 0.02, H * 0.016, 8),
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          }),
        ),
        // Plump friendly sauropod body
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.02, H * 0.28, W * 0.29, H * 0.16, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft pale cream-mint belly patch
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.06, H * 0.25, W * 0.17, H * 0.1, 12),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Graceful S-curved long sauropod neck safely inside warm cream sticker halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.34),
            pt(cx - W * 0.04, H * 0.36),
            pt(cx + W * 0.02, H * 0.56),
            pt(cx + W * 0.08, H * 0.78),
            pt(cx - W * 0.1, H * 0.78),
            pt(cx - W * 0.14, H * 0.56),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Warm apricot back & neck spots
        {
          kind: 'circle',
          cx: round2(cx + W * 0.14),
          cy: round2(H * 0.34),
          r: 1.55,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.07),
          cy: round2(H * 0.54),
          r: 1.25,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Gentle rounded Bronto head high inside halo
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.02, H * 0.81, W * 0.2, H * 0.11, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx + W * 0.02, H * 0.81, Math.min(W * 0.16, H * 0.1), {
          eyeRole: 'foliage',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Tasty green fern leaf sprig held near cheek
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.21, H * 0.72, 3.0, 1.6, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.9, waistRatio: 0.9 }),
        // Sweeping back tail & sturdy legs
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.28),
            pt(cx - W * 0.34, H * 0.24),
            pt(cx - W * 0.36, H * 0.14),
            pt(cx - W * 0.16, H * 0.18),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.18),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.09),
          w: round2(W * 0.16),
          h: round2(H * 0.18),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.02, H * 0.29, W * 0.29, H * 0.16, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Back of curved long neck & spotted spine
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.04, H * 0.36),
            pt(cx + W * 0.2, H * 0.34),
            pt(cx + W * 0.14, H * 0.56),
            pt(cx + W * 0.08, H * 0.8),
            pt(cx - W * 0.08, H * 0.8),
            pt(cx - W * 0.02, H * 0.56),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.82, W * 0.17, H * 0.1, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.04),
          cy: round2(H * 0.62),
          r: 1.45,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.06),
          cy: round2(H * 0.34),
          r: 2.0,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.1),
          cy: round2(H * 0.28),
          r: 1.5,
          role: 'roof',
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

  // 11. Plate Stegosaurus (Core Standee +2 — Closed-Base A-Frame)
  {
    id: 'dino-stego-standee',
    world: 'dino-valley',
    name: { en: 'Plate Stegosaurus', de: 'Stegosaurus' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 31, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_STEGO_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const dorsalPlates: ArtPrimitive[] = [
        // 5 bold kite-shaped armored dorsal plates safely framed inside warm cream halo
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.28, H * 0.54),
            pt(cx - W * 0.32, H * 0.68),
            pt(cx - W * 0.2, H * 0.72),
            pt(cx - W * 0.16, H * 0.58),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.64),
            pt(cx - W * 0.18, H * 0.84),
            pt(cx - W * 0.04, H * 0.82),
            pt(cx - W * 0.04, H * 0.66),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.06, H * 0.68),
            pt(cx, H * 0.91),
            pt(cx + W * 0.1, H * 0.84),
            pt(cx + W * 0.08, H * 0.68),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.08, H * 0.64),
            pt(cx + W * 0.18, H * 0.82),
            pt(cx + W * 0.26, H * 0.72),
            pt(cx + W * 0.18, H * 0.56),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.52),
            pt(cx + W * 0.32, H * 0.62),
            pt(cx + W * 0.32, H * 0.5),
            pt(cx + W * 0.22, H * 0.44),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.9 }),
        ...dorsalPlates,
        // Sturdy Stegosaurus legs
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: round2(H * 0.1),
          w: round2(W * 0.17),
          h: round2(H * 0.22),
          rx: 1.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.1),
          y: round2(H * 0.1),
          w: round2(W * 0.17),
          h: round2(H * 0.22),
          rx: 1.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Arched plump Stegosaurus body
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.04, H * 0.41, W * 0.3, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.04, H * 0.35, W * 0.18, H * 0.11, 10),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Short curved neck extending forward-left so Stego head profile pops clearly
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.1, H * 0.5),
            pt(cx - W * 0.24, H * 0.53),
            pt(cx - W * 0.26, H * 0.4),
            pt(cx - W * 0.09, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly Stegosaurus head perched forward-left on short neck
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.22, H * 0.48, W * 0.18, H * 0.135, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx - W * 0.22, H * 0.48, Math.min(W * 0.145, H * 0.105), {
          eyeRole: 'foliage',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
        }),
        // Little fern leaf at feet
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.26, H * 0.13, 3.2, 1.6, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.9 }),
        ...dorsalPlates,
        // Chunky back legs & arched back
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.1),
          w: round2(W * 0.17),
          h: round2(H * 0.22),
          rx: 1.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.09),
          y: round2(H * 0.1),
          w: round2(W * 0.17),
          h: round2(H * 0.22),
          rx: 1.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.42, W * 0.31, H * 0.22, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sweeping Stegosaurus tail with 4 golden thagomizer spikes!
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.06, H * 0.34),
            pt(cx + W * 0.28, H * 0.3),
            pt(cx + W * 0.34, H * 0.22),
            pt(cx - W * 0.02, H * 0.24),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [pt(cx + W * 0.16, H * 0.3), pt(cx + W * 0.22, H * 0.42), pt(cx + W * 0.25, H * 0.29)],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [pt(cx + W * 0.25, H * 0.28), pt(cx + W * 0.35, H * 0.36), pt(cx + W * 0.32, H * 0.24)],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [pt(cx + W * 0.22, H * 0.23), pt(cx + W * 0.32, H * 0.14), pt(cx + W * 0.3, H * 0.23)],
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

  // 12. Dino Explorer (Bonus Standee +1 — Closed-Base A-Frame)
  {
    id: 'dino-explorer-standee',
    world: 'dino-valley',
    name: { en: 'Dino Explorer', de: 'Dino-Forscher' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 27, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: DINO_EXPLORER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W * 0.5;
      const frontArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Sturdy expedition hiking boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.11),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.11),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Field shorts with leg split
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.18),
          w: round2(W * 0.48),
          h: round2(H * 0.16),
          rx: 1.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.18), pt(cx, H * 0.27)],
          role: 'roof',
          stroke: 'detail',
        },
        // Left rolled khaki safari sleeve, forearm & hand resting on hip
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.56),
            pt(cx - W * 0.35, H * 0.48),
            pt(cx - W * 0.3, H * 0.41),
            pt(cx - W * 0.21, H * 0.45),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.34, H * 0.44),
            pt(cx - W * 0.27, H * 0.42),
            pt(cx - W * 0.25, H * 0.34),
            pt(cx - W * 0.32, H * 0.35),
          ],
          role: 'secondary',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.28),
          cy: round2(H * 0.35),
          r: round2(W * 0.052),
          role: 'secondary',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        // Right rolled khaki safari sleeve, forearm & hand gripping magnifying glass
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.22, H * 0.56),
            pt(cx + W * 0.35, H * 0.49),
            pt(cx + W * 0.3, H * 0.42),
            pt(cx + W * 0.21, H * 0.45),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.26, H * 0.45),
            pt(cx + W * 0.34, H * 0.46),
            pt(cx + W * 0.32, H * 0.39),
            pt(cx + W * 0.24, H * 0.39),
          ],
          role: 'secondary',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Khaki safari vest with buttoned field pockets
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.32),
          w: round2(W * 0.5),
          h: round2(H * 0.27),
          rx: 2.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.33), pt(cx, H * 0.56)],
          role: 'roof',
          stroke: 'detail',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.36),
          w: round2(W * 0.14),
          h: round2(H * 0.1),
          rx: 0.7,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.36),
          w: round2(W * 0.14),
          h: round2(H * 0.1),
          rx: 0.7,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Terracotta explorer neckerchief
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.58),
            pt(cx + W * 0.16, H * 0.58),
            pt(cx, H * 0.47),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gleaming field magnifying glass gripped cleanly in right hand
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.28, H * 0.42), pt(cx + W * 0.29, H * 0.54)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.29),
          cy: round2(H * 0.59),
          r: round2(Math.min(3.1, W * 0.115)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.27),
          cy: round2(H * 0.61),
          r: 0.8,
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.82,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.29),
          cy: round2(H * 0.44),
          r: round2(W * 0.052),
          role: 'secondary',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm natural hair tufts peeking out under safari hat (fixedHex!)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.24, H * 0.125, 12),
          role: 'roof',
          fixedHex: '#b48262',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Neck & cheerful explorer face (fixedHex warm skin!)
        {
          kind: 'rect',
          x: round2(cx - W * 0.055),
          y: round2(H * 0.57),
          w: round2(W * 0.11),
          h: round2(H * 0.055),
          rx: 0.6,
          role: 'secondary',
          fixedHex: SKIN_HONEY,
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.7),
          r: round2(Math.min(W * 0.2, H * 0.14)),
          role: 'secondary',
          fixedHex: SKIN_HONEY,
          stroke: 'major',
          bwFill: 'white',
        },
        // Chestnut bangs tufts peeking beneath hat brim
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.74),
            pt(cx - W * 0.05, H * 0.78),
            pt(cx + W * 0.04, H * 0.74),
            pt(cx + W * 0.18, H * 0.75),
            pt(cx + W * 0.14, H * 0.81),
            pt(cx - W * 0.14, H * 0.81),
          ],
          role: 'roof',
          fixedHex: '#b48262',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        ...characterFacePrimitives(cx, H * 0.69, Math.min(W * 0.18, H * 0.125), {
          eyeRole: 'foliage',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
        }),
        // Classic wide-brimmed safari explorer hat with terracotta band
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.8, W * 0.34, H * 0.048, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.8),
          w: round2(W * 0.44),
          h: round2(H * 0.14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.8),
          w: round2(W * 0.42),
          h: round2(H * 0.04),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        ...standeeStickerBacking(W, H, topBridge, { shoulderRatio: 0.92, waistRatio: 0.88 }),
        // Hiking boots & field shorts
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.11),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.08),
          w: round2(W * 0.17),
          h: round2(H * 0.11),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.18),
          w: round2(W * 0.48),
          h: round2(H * 0.16),
          rx: 1.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rolled khaki safari sleeves visible on back silhouette
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.22, H * 0.55),
            pt(cx - W * 0.35, H * 0.48),
            pt(cx - W * 0.3, H * 0.41),
            pt(cx - W * 0.21, H * 0.45),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.22, H * 0.55),
            pt(cx + W * 0.35, H * 0.48),
            pt(cx + W * 0.3, H * 0.41),
            pt(cx + W * 0.21, H * 0.45),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Expedition terracotta backpack with twin buckles & rolled sage bedroll on top
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.31),
          w: round2(W * 0.5),
          h: round2(H * 0.27),
          rx: 2.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.56),
          w: round2(W * 0.52),
          h: round2(H * 0.085),
          rx: 2.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.35),
          w: round2(W * 0.38),
          h: round2(H * 0.12),
          rx: 1.0,
          role: 'primary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.12, H * 0.35), pt(cx - W * 0.12, H * 0.64)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.12, H * 0.35), pt(cx + W * 0.12, H * 0.64)],
          role: 'trim',
          stroke: 'detail',
        },
        // Back of natural chestnut hair tufts under wide-brimmed safari hat (fixedHex!)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.22, H * 0.125, 12),
          role: 'roof',
          fixedHex: '#b48262',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.8, W * 0.34, H * 0.048, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.8),
          w: round2(W * 0.44),
          h: round2(H * 0.14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.8),
          w: round2(W * 0.42),
          h: round2(H * 0.04),
          rx: 0.6,
          role: 'roof',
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
