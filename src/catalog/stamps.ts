/**
 * Foldorio CC0-1.0 Scissors-Free Surface Texture Stamps (0 Cuts)
 *
 * 24 charming, kid-friendly surface decals (13 floor + 11 backdrop) that print directly
 * onto the stage floor or backdrop with zero scissors cuts and zero impact on sheet count.
 *
 * All fills satisfy CIE L* >= 55 (anti-curl matte gouache on 160 gsm school paper),
 * and B&W Coloring-Page fills use 'white' with crisp 'major'/'detail' outlines.
 */

import type {
  ArtPrimitive,
  CatalogRecipe,
  ColorRole,
  Polygon2D,
  Vec2,
} from '../core/types.ts';
import { ovalPolygon, pt, round2, starPolygon } from './primitives.ts';

const STAMP_STONE_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e5d8c5',
  secondary: '#d4c3aa',
  roof: '#d98f76',
  foliage: '#95ba94',
  accent: '#e6c26e',
  trim: '#f5efe4',
};

const STAMP_MEADOW_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e8b8c0',
  secondary: '#b8d4a8',
  roof: '#e29482',
  foliage: '#95ba94',
  accent: '#f2d67c',
  trim: '#f8f5ee',
};

const STAMP_OCEAN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#97c8d8',
  secondary: '#b9dce8',
  roof: '#e29482',
  foliage: '#94bd97',
  accent: '#f2d67c',
  trim: '#f8f5ee',
};

const STAMP_CAMP_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dcb68a',
  secondary: '#c8a074',
  roof: '#e69b78',
  foliage: '#93bc94',
  accent: '#f2d479',
  trim: '#f6f0e4',
};

const STAMP_SKY_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b8d0e0',
  secondary: '#d6e3ec',
  roof: '#e8a8a8',
  foliage: '#9ec4ad',
  accent: '#f2d882',
  trim: '#f7f8fa',
};

const STAMP_RAINBOW_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#9ec8dc',
  secondary: '#a8cf9e',
  roof: '#e8a098',
  foliage: '#9cc4a8',
  accent: '#f2d680',
  trim: '#f8f6f0',
};

const STAMP_WINTER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#add2e6',
  secondary: '#d4e6f2',
  roof: '#e4a29c',
  foliage: '#96c2b0',
  accent: '#f4dc8a',
  trim: '#f8fafc',
};

const STAMP_AURORA_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a4cce0',
  secondary: '#cfe4f2',
  roof: '#cabce2',
  foliage: '#9ed6c4',
  accent: '#f5df8c',
  trim: '#f8fafc',
};

const STAMP_SPRING_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a8d4dc',
  secondary: '#f2c2ce',
  roof: '#eb9e8e',
  foliage: '#9cc6a0',
  accent: '#f5de8c',
  trim: '#faf5f6',
};

const STAMP_AUTUMN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#ecc47e',
  secondary: '#e6a87c',
  roof: '#df9482',
  foliage: '#acc494',
  accent: '#f4dc86',
  trim: '#f8f3ea',
};

/**
 * Helper to build a friendly crescent moon polygon strictly inside [cx - r, cx + r] x [cy - r, cy + r].
 */
function crescentMoonPolygon(cx: number, cy: number, r: number): Polygon2D {
  const pts: Vec2[] = [];
  const outerSteps = 12;
  // Outer arc from ~55 deg to ~305 deg (left-facing plump crescent)
  const startOuter = (52 * Math.PI) / 180;
  const endOuter = (308 * Math.PI) / 180;
  for (let i = 0; i <= outerSteps; i += 1) {
    const t = i / outerSteps;
    const a = startOuter + (endOuter - startOuter) * t;
    pts.push(pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  // Inner concave arc returning from bottom tip back to top tip
  const innerCx = cx + r * 0.42;
  const innerR = r * 0.78;
  const innerSteps = 10;
  const startInner = (252 * Math.PI) / 180;
  const endInner = (108 * Math.PI) / 180;
  for (let i = 1; i < innerSteps; i += 1) {
    const t = i / innerSteps;
    const a = startInner + (endInner - startInner) * t;
    pts.push(pt(innerCx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR));
  }
  return pts;
}

/**
 * Helper to build a smooth rolling hill mound polygon bounded in [x0..x1] x [y0..y0+h].
 */
function hillMoundPolygon(x0: number, x1: number, y0: number, h: number, steps = 10): Polygon2D {
  const pts: Vec2[] = [pt(x0, y0)];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + Math.sin(t * Math.PI) * h;
    pts.push(pt(x, y));
  }
  pts.push(pt(x1, y0));
  return pts;
}

export const SURFACE_STAMPS: readonly CatalogRecipe[] = [
  // ─────────────────────────────────────────────────────────────────────────
  // Floor Stamps (target: 'stage-floor') — 13 Stamps
  // ─────────────────────────────────────────────────────────────────────────

  // 1. Cobblestone Path
  {
    id: 'stamp-cobblestones',
    world: 'storybook-castle',
    category: 'stamp',
    name: { en: 'Cobblestone Path', de: 'Kopfsteinpflaster' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Bottom row of rounded cobblestones
        {
          kind: 'rect',
          x: round2(W * 0.06),
          y: round2(H * 0.1),
          w: round2(W * 0.26),
          h: round2(H * 0.34),
          rx: round2(H * 0.1),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.36),
          y: round2(H * 0.08),
          w: round2(W * 0.28),
          h: round2(H * 0.36),
          rx: round2(H * 0.1),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.68),
          y: round2(H * 0.12),
          w: round2(W * 0.26),
          h: round2(H * 0.32),
          rx: round2(H * 0.1),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Top staggered row of cobblestones
        {
          kind: 'rect',
          x: round2(W * 0.14),
          y: round2(H * 0.54),
          w: round2(W * 0.24),
          h: round2(H * 0.34),
          rx: round2(H * 0.1),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.42),
          y: round2(H * 0.52),
          w: round2(W * 0.26),
          h: round2(H * 0.36),
          rx: round2(H * 0.1),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.72),
          y: round2(H * 0.56),
          w: round2(W * 0.2),
          h: round2(H * 0.3),
          rx: round2(H * 0.09),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tiny grass tufts peeking between stones
        {
          kind: 'polyline',
          points: [pt(W * 0.08, H * 0.62), pt(W * 0.06, H * 0.76), pt(W * 0.11, H * 0.66)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.9, H * 0.46), pt(W * 0.94, H * 0.56), pt(W * 0.87, H * 0.5)],
          role: 'foliage',
          stroke: 'detail',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 2. Wildflower Patch
  {
    id: 'stamp-flowers',
    world: 'woodland-camp',
    category: 'stamp',
    name: { en: 'Wildflower Patch', de: 'Blumenwiese' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 34, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_MEADOW_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const rPetal = round2(Math.min(W, H) * 0.11);
      const rCenter = round2(Math.min(W, H) * 0.085);

      const addFlower = (cx: number, cy: number, petalRole: ColorRole): ArtPrimitive[] => {
        const dist = rPetal * 1.1;
        const out: ArtPrimitive[] = [];
        for (let i = 0; i < 5; i += 1) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          out.push({
            kind: 'circle',
            cx: round2(cx + Math.cos(a) * dist),
            cy: round2(cy + Math.sin(a) * dist),
            r: rPetal,
            role: petalRole,
            stroke: 'detail',
            bwFill: 'white',
          });
        }
        out.push({
          kind: 'circle',
          cx: round2(cx),
          cy: round2(cy),
          r: rCenter,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        });
        return out;
      };

      const art: ArtPrimitive[] = [
        // Soft grass oval base
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.44, H * 0.4, 14),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Grass blades
        {
          kind: 'polyline',
          points: [pt(W * 0.18, H * 0.24), pt(W * 0.22, H * 0.4), pt(W * 0.26, H * 0.26)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.72, H * 0.24), pt(W * 0.76, H * 0.4), pt(W * 0.8, H * 0.26)],
          role: 'foliage',
          stroke: 'detail',
        },
        // 3 cheerful blossoms
        ...addFlower(W * 0.26, H * 0.62, 'primary'),
        ...addFlower(W * 0.52, H * 0.42, 'trim'),
        ...addFlower(W * 0.76, H * 0.64, 'roof'),
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 3. Ocean Waves
  {
    id: 'stamp-waves',
    world: 'ocean-island',
    category: 'stamp',
    name: { en: 'Ocean Waves', de: 'Meereswellen' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 20, depthMm: 20 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_OCEAN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Soft water swell base
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.46, H * 0.4, 16),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Inner darker-pastel ripple oval
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.34, H * 0.26, 14),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.1,
          opacity: 0.65,
          smooth: true,
        },
        // Three rhythmic scalloped wave crests
        {
          kind: 'polyline',
          points: [
            pt(W * 0.14, H * 0.32),
            pt(W * 0.26, H * 0.44),
            pt(W * 0.38, H * 0.32),
            pt(W * 0.5, H * 0.44),
            pt(W * 0.62, H * 0.32),
            pt(W * 0.74, H * 0.44),
            pt(W * 0.86, H * 0.32),
          ],
          role: 'trim',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(W * 0.2, H * 0.62),
            pt(W * 0.35, H * 0.74),
            pt(W * 0.5, H * 0.62),
            pt(W * 0.65, H * 0.74),
            pt(W * 0.8, H * 0.62),
          ],
          role: 'trim',
          stroke: 'major',
          smooth: true,
        },
        // Little sea-foam bubbles
        {
          kind: 'circle',
          cx: round2(W * 0.16),
          cy: round2(H * 0.54),
          r: round2(Math.min(W, H) * 0.065),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.84),
          cy: round2(H * 0.54),
          r: round2(Math.min(W, H) * 0.065),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 4. Forest Footprints
  {
    id: 'stamp-footprints',
    world: 'woodland-camp',
    category: 'stamp',
    name: { en: 'Forest Footprints', de: 'Tierspuren' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 34, heightMm: 20, depthMm: 20 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_CAMP_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const padRx = round2(W * 0.085);
      const padRy = round2(H * 0.115);
      const toeR = round2(Math.min(W, H) * 0.075);

      const addPaw = (cx: number, cy: number): ArtPrimitive[] => [
        {
          kind: 'poly',
          points: ovalPolygon(cx, cy, padRx, padRy, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - padRx * 0.85),
          cy: round2(cy + padRy * 1.45),
          r: toeR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(cy + padRy * 1.75),
          r: toeR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + padRx * 0.85),
          cy: round2(cy + padRy * 1.45),
          r: toeR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const art: ArtPrimitive[] = [
        ...addPaw(W * 0.2, H * 0.34),
        ...addPaw(W * 0.5, H * 0.54),
        ...addPaw(W * 0.8, H * 0.36),
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 5. Cozy Campfire
  {
    id: 'stamp-campfire',
    world: 'woodland-camp',
    category: 'stamp',
    name: { en: 'Cozy Campfire', de: 'Lagerfeuer' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 24, depthMm: 24 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_CAMP_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const cx = W * 0.5;
      const cy = H * 0.48;
      const stoneR = round2(Math.min(W, H) * 0.11);

      const stones: ArtPrimitive[] = [];
      for (let i = 0; i < 6; i += 1) {
        const a = (i * Math.PI * 2) / 6;
        stones.push({
          kind: 'circle',
          cx: round2(cx + Math.cos(a) * W * 0.34),
          cy: round2(cy + Math.sin(a) * H * 0.32),
          r: stoneR,
          role: i % 2 === 0 ? 'trim' : 'primary',
          stroke: 'major',
          bwFill: 'white',
        });
      }

      const art: ArtPrimitive[] = [
        // Warm firelight glow halo on hearth ground
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(cy),
          r: round2(Math.min(W, H) * 0.42),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.3,
        },
        ...stones,
        // Crossed firewood logs
        {
          kind: 'poly',
          points: [
            pt(W * 0.24, H * 0.32),
            pt(W * 0.72, H * 0.58),
            pt(W * 0.76, H * 0.48),
            pt(W * 0.28, H * 0.22),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.24, H * 0.54),
            pt(W * 0.72, H * 0.26),
            pt(W * 0.76, H * 0.36),
            pt(W * 0.28, H * 0.64),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Outer warm flame
        {
          kind: 'poly',
          points: [
            pt(W * 0.5, H * 0.86),
            pt(W * 0.66, H * 0.62),
            pt(W * 0.62, H * 0.42),
            pt(W * 0.5, H * 0.34),
            pt(W * 0.38, H * 0.42),
            pt(W * 0.34, H * 0.62),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Inner golden flame core
        {
          kind: 'poly',
          points: [
            pt(W * 0.5, H * 0.72),
            pt(W * 0.58, H * 0.54),
            pt(W * 0.5, H * 0.42),
            pt(W * 0.42, H * 0.54),
          ],
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 6. Stepping Stones
  {
    id: 'stamp-stepping-stones',
    world: 'woodland-camp',
    category: 'stamp',
    name: { en: 'Stepping Stones', de: 'Trittsteine' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 18, depthMm: 18 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_STONE_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.16, H * 0.42, W * 0.11, H * 0.28, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.4, H * 0.62, W * 0.12, H * 0.28, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.64, H * 0.38, W * 0.11, H * 0.28, 12),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.85, H * 0.58, W * 0.1, H * 0.26, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Tiny meadow tufts
        {
          kind: 'polyline',
          points: [pt(W * 0.28, H * 0.22), pt(W * 0.3, H * 0.36), pt(W * 0.33, H * 0.24)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.72, H * 0.72), pt(W * 0.74, H * 0.86), pt(W * 0.77, H * 0.74)],
          role: 'foliage',
          stroke: 'detail',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 7. Treasure X-Mark
  {
    id: 'stamp-treasure-x',
    world: 'ocean-island',
    category: 'stamp',
    name: { en: 'Treasure X-Mark', de: 'Schatz-Kreuz' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 24, depthMm: 24 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_OCEAN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Sandy patch circle
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.44, H * 0.42, 14),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Chunky crossed X ribbons
        {
          kind: 'poly',
          points: [
            pt(W * 0.22, H * 0.26),
            pt(W * 0.32, H * 0.18),
            pt(W * 0.78, H * 0.74),
            pt(W * 0.68, H * 0.82),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(W * 0.68, H * 0.18),
            pt(W * 0.78, H * 0.26),
            pt(W * 0.32, H * 0.82),
            pt(W * 0.22, H * 0.74),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Map trail dots
        {
          kind: 'circle',
          cx: round2(W * 0.14),
          cy: round2(H * 0.5),
          r: round2(Math.min(W, H) * 0.055),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.86),
          cy: round2(H * 0.5),
          r: round2(Math.min(W, H) * 0.055),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 8. Clover Patch
  {
    id: 'stamp-clover-meadow',
    world: 'woodland-camp',
    category: 'stamp',
    name: { en: 'Clover Patch', de: 'Kleefeld' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 32, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_MEADOW_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const leafR = round2(Math.min(W, H) * 0.125);

      const addClover = (cx: number, cy: number, role: ColorRole): ArtPrimitive[] => [
        {
          kind: 'polyline',
          points: [pt(cx, cy), pt(cx - leafR * 0.2, cy - leafR * 1.6)],
          role: 'foliage',
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: round2(cx - leafR * 0.78),
          cy: round2(cy + leafR * 0.25),
          r: leafR,
          role,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + leafR * 0.78),
          cy: round2(cy + leafR * 0.25),
          r: leafR,
          role,
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(cy + leafR * 1.15),
          r: leafR,
          role,
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const art: ArtPrimitive[] = [
        ...addClover(W * 0.24, H * 0.42, 'foliage'),
        ...addClover(W * 0.52, H * 0.56, 'secondary'),
        ...addClover(W * 0.78, H * 0.38, 'foliage'),
        // Tiny lucky sparkle in center
        {
          kind: 'circle',
          cx: round2(W * 0.52),
          cy: round2(H * 0.6),
          r: round2(leafR * 0.38),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 9. Snowflake Cluster
  {
    id: 'stamp-snowflakes',
    world: 'winter-village',
    category: 'stamp',
    name: { en: 'Snowflake Cluster', de: 'Schneeflocken' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 34, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_WINTER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);

      const addFlake = (cx: number, cy: number, r: number, role: ColorRole): ArtPrimitive[] => {
        const out: ArtPrimitive[] = [
          {
            kind: 'circle',
            cx: round2(cx),
            cy: round2(cy),
            r: round2(r * 0.34),
            role,
            stroke: 'major',
            bwFill: 'white',
          },
        ];
        for (let i = 0; i < 3; i += 1) {
          const a = (i * Math.PI) / 3;
          out.push({
            kind: 'polyline',
            points: [
              pt(cx - Math.cos(a) * r, cy - Math.sin(a) * r),
              pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r),
            ],
            role: 'primary',
            stroke: 'major',
          });
        }
        return out;
      };

      const art: ArtPrimitive[] = [
        // Soft frosty snow drift cushion
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.44, H * 0.42, 14),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        ...addFlake(W * 0.3, H * 0.54, unit * 0.28, 'trim'),
        ...addFlake(W * 0.66, H * 0.44, unit * 0.24, 'trim'),
        ...addFlake(W * 0.52, H * 0.72, unit * 0.16, 'accent'),
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 10. Sled Tracks
  {
    id: 'stamp-sled-tracks',
    world: 'winter-village',
    category: 'stamp',
    name: { en: 'Sled Tracks', de: 'Schlittenspuren' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 20, depthMm: 20 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_WINTER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Snow track corridor oval
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.45, H * 0.4, 14),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Parallel curving toboggan runner rails
        {
          kind: 'polyline',
          points: [
            pt(W * 0.1, H * 0.34),
            pt(W * 0.34, H * 0.26),
            pt(W * 0.66, H * 0.54),
            pt(W * 0.9, H * 0.46),
          ],
          role: 'primary',
          stroke: 'major',
        },
        {
          kind: 'polyline',
          points: [
            pt(W * 0.1, H * 0.56),
            pt(W * 0.34, H * 0.48),
            pt(W * 0.66, H * 0.76),
            pt(W * 0.9, H * 0.68),
          ],
          role: 'primary',
          stroke: 'major',
        },
        // Cute booted footprints beside sled tracks
        {
          kind: 'circle',
          cx: round2(W * 0.24),
          cy: round2(H * 0.72),
          r: round2(H * 0.085),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.74),
          cy: round2(H * 0.28),
          r: round2(H * 0.085),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 11. Ice Skating Rink
  {
    id: 'stamp-skating-rink',
    world: 'winter-village',
    category: 'stamp',
    name: { en: 'Ice Skating Rink', de: 'Eislaufbahn' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 24, depthMm: 24 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_WINTER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Snowbank border oval
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.45, H * 0.42, 16),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gleaming ice oval center
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.36, H * 0.32, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Playful skate loop swirl
        {
          kind: 'polyline',
          points: [
            pt(W * 0.26, H * 0.5),
            pt(W * 0.4, H * 0.36),
            pt(W * 0.6, H * 0.64),
            pt(W * 0.74, H * 0.5),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        // Corner ice-rink marker cones
        {
          kind: 'circle',
          cx: round2(W * 0.16),
          cy: round2(H * 0.5),
          r: round2(H * 0.08),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.84),
          cy: round2(H * 0.5),
          r: round2(H * 0.08),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 12. Frosty Pine Drift
  {
    id: 'stamp-frost-pines',
    world: 'winter-village',
    category: 'stamp',
    name: { en: 'Frosty Pine Drift', de: 'Schneeverwehung' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 36, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_WINTER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Swirling snowdrift mounds
        {
          kind: 'poly',
          points: hillMoundPolygon(W * 0.08, W * 0.7, H * 0.16, H * 0.44, 10),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: hillMoundPolygon(W * 0.36, W * 0.92, H * 0.16, H * 0.36, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Frosted spruce bough sprig left
        {
          kind: 'poly',
          points: [pt(W * 0.18, H * 0.46), pt(W * 0.3, H * 0.84), pt(W * 0.42, H * 0.46)],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Frosted spruce bough sprig right
        {
          kind: 'poly',
          points: [pt(W * 0.58, H * 0.42), pt(W * 0.7, H * 0.78), pt(W * 0.82, H * 0.42)],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Bright winter berry dot
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.36),
          r: round2(H * 0.085),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // 13. Garden Koi Ripples
  {
    id: 'stamp-koi-ripples',
    world: 'spring-garden',
    category: 'stamp',
    name: { en: 'Garden Koi Ripples', de: 'Koi-Wellen' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_SPRING_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);
      const art: ArtPrimitive[] = [
        // Outer tranquil pond ripple ring
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.45, H * 0.42, 16),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Inner soft sunlit water sheen
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.32, H * 0.28, 14),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.36,
          smooth: true,
        },
        // Graceful concentric water ripple arc
        {
          kind: 'polyline',
          points: [
            pt(W * 0.22, H * 0.48),
            pt(W * 0.38, H * 0.34),
            pt(W * 0.62, H * 0.34),
            pt(W * 0.78, H * 0.48),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Playful curving coral koi fish silhouette
        {
          kind: 'poly',
          points: [
            pt(W * 0.24, H * 0.62),
            pt(W * 0.36, H * 0.68),
            pt(W * 0.5, H * 0.6),
            pt(W * 0.36, H * 0.52),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Floating green lily pad & sakura petal
        {
          kind: 'circle',
          cx: round2(W * 0.7),
          cy: round2(H * 0.56),
          r: round2(unit * 0.17),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.7),
          cy: round2(H * 0.56),
          r: round2(unit * 0.075),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Drifting pink cherry blossom on water
        {
          kind: 'circle',
          cx: round2(W * 0.54),
          cy: round2(H * 0.34),
          r: round2(unit * 0.08),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-floor',
        stageParametric: false,
        art,
      };
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Backdrop Stamps (target: 'stage-backdrop') — 11 Stamps
  // ─────────────────────────────────────────────────────────────────────────

  // 9. Twinkling Stars
  {
    id: 'stamp-stars',
    world: 'storybook-castle',
    category: 'stamp',
    name: { en: 'Twinkling Stars', de: 'Funkelsterne' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 36, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_SKY_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);
      const art: ArtPrimitive[] = [
        // Soft starlight glow behind center star
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.56),
          r: round2(unit * 0.38),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.28,
        },
        // Main center star
        {
          kind: 'poly',
          points: starPolygon(W * 0.5, H * 0.56, unit * 0.32, unit * 0.14),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left medium star
        {
          kind: 'poly',
          points: starPolygon(W * 0.2, H * 0.42, unit * 0.22, unit * 0.1),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Right medium star
        {
          kind: 'poly',
          points: starPolygon(W * 0.8, H * 0.46, unit * 0.24, unit * 0.11),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twinkle dots
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.78),
          r: round2(unit * 0.06),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.66),
          cy: round2(H * 0.24),
          r: round2(unit * 0.06),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 10. Puffy Clouds
  {
    id: 'stamp-clouds',
    world: 'woodland-camp',
    category: 'stamp',
    name: { en: 'Puffy Clouds', de: 'Schäfchenwolken' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 20, depthMm: 20 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_SKY_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Larger left cloud puffs
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.46),
          r: round2(H * 0.24),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.36),
          cy: round2(H * 0.56),
          r: round2(H * 0.3),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.46),
          r: round2(H * 0.22),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.2),
          y: round2(H * 0.22),
          w: round2(W * 0.32),
          h: round2(H * 0.28),
          rx: round2(H * 0.1),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
        },
        // Soft sunlit gouache cloud under-shade
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.36, H * 0.32, W * 0.2, H * 0.08, 12),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.1,
          opacity: 0.35,
          smooth: true,
        },
        // Smaller companion cloud on right
        {
          kind: 'circle',
          cx: round2(W * 0.72),
          cy: round2(H * 0.6),
          r: round2(H * 0.2),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: 0.1,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.84),
          cy: round2(H * 0.54),
          r: round2(H * 0.17),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          shade: 0.1,
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 11. Storybook Moon
  {
    id: 'stamp-moon',
    world: 'storybook-castle',
    category: 'stamp',
    name: { en: 'Storybook Moon', de: 'Sichelmond' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 26, depthMm: 26 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_SKY_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);
      const art: ArtPrimitive[] = [
        // Luminous moonbeam halo
        {
          kind: 'circle',
          cx: round2(W * 0.44),
          cy: round2(H * 0.52),
          r: round2(unit * 0.44),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.26,
        },
        // Crescent moon
        {
          kind: 'poly',
          points: crescentMoonPolygon(W * 0.44, H * 0.52, unit * 0.38),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Companion stars
        {
          kind: 'poly',
          points: starPolygon(W * 0.76, H * 0.66, unit * 0.15, unit * 0.07),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.7, H * 0.28, unit * 0.11, unit * 0.05),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 12. Flying Birds
  {
    id: 'stamp-birds',
    world: 'ocean-island',
    category: 'stamp',
    name: { en: 'Flying Birds', de: 'Zugvögel' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 20, depthMm: 20 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_OCEAN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;

      const addBird = (cx: number, cy: number, span: number, lift: number): ArtPrimitive[] => [
        {
          kind: 'poly',
          points: [
            pt(cx - span * 0.5, cy + lift * 0.4),
            pt(cx - span * 0.2, cy + lift),
            pt(cx, cy),
            pt(cx + span * 0.2, cy + lift),
            pt(cx + span * 0.5, cy + lift * 0.4),
            pt(cx, cy - lift * 0.35),
          ],
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx - span * 0.5, cy + lift * 0.4),
            pt(cx - span * 0.2, cy + lift),
            pt(cx, cy),
            pt(cx + span * 0.2, cy + lift),
            pt(cx + span * 0.5, cy + lift * 0.4),
          ],
          role: 'primary',
          stroke: 'major',
          smooth: true,
        },
      ];

      const art: ArtPrimitive[] = [
        ...addBird(W * 0.22, H * 0.56, W * 0.24, H * 0.22),
        ...addBird(W * 0.5, H * 0.68, W * 0.28, H * 0.24),
        ...addBird(W * 0.78, H * 0.46, W * 0.22, H * 0.2),
        ...addBird(W * 0.4, H * 0.28, W * 0.18, H * 0.16),
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 13. Pastel Rainbow
  {
    id: 'stamp-rainbow',
    world: 'storybook-castle',
    category: 'stamp',
    name: { en: 'Pastel Rainbow', de: 'Regenbogen' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 24, depthMm: 24 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_RAINBOW_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const cx = round2(W * 0.5);
      const baseY = round2(H * 0.16);
      const art: ArtPrimitive[] = [
        // Outer rose band
        {
          kind: 'arch',
          cx,
          y: baseY,
          w: round2(W * 0.8),
          h: round2(H * 0.76),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Middle sunny yellow band
        {
          kind: 'arch',
          cx,
          y: baseY,
          w: round2(W * 0.64),
          h: round2(H * 0.62),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Inner sky-blue band
        {
          kind: 'arch',
          cx,
          y: baseY,
          w: round2(W * 0.48),
          h: round2(H * 0.48),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Inner arch cutout fill
        {
          kind: 'arch',
          cx,
          y: baseY,
          w: round2(W * 0.32),
          h: round2(H * 0.34),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Left & right cloud puffs at rainbow bases
        {
          kind: 'circle',
          cx: round2(W * 0.16),
          cy: round2(H * 0.24),
          r: round2(H * 0.16),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.84),
          cy: round2(H * 0.24),
          r: round2(H * 0.16),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 14. Rolling Hills
  {
    id: 'stamp-hills',
    world: 'woodland-camp',
    category: 'stamp',
    name: { en: 'Rolling Hills', de: 'Sanfte Hügel' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_MEADOW_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Warm sunbeam halo behind peeking sun
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.76),
          r: round2(H * 0.21),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.28,
        },
        // Little peeking storybook sun
        {
          kind: 'circle',
          cx: round2(W * 0.78),
          cy: round2(H * 0.76),
          r: round2(H * 0.14),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back right hill
        {
          kind: 'poly',
          points: hillMoundPolygon(W * 0.32, W * 0.94, H * 0.12, H * 0.68, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit rim highlight along back hill
        {
          kind: 'poly',
          points: hillMoundPolygon(W * 0.44, W * 0.86, H * 0.52, H * 0.22, 8),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
          smooth: true,
        },
        // Front left hill
        {
          kind: 'poly',
          points: hillMoundPolygon(W * 0.06, W * 0.72, H * 0.12, H * 0.56, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Gentle meadow path line
        {
          kind: 'polyline',
          points: [
            pt(W * 0.34, H * 0.14),
            pt(W * 0.42, H * 0.34),
            pt(W * 0.52, H * 0.48),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 19. Aurora Sky Ribbon
  {
    id: 'stamp-aurora',
    world: 'arctic-cove',
    category: 'stamp',
    name: { en: 'Aurora Sky Ribbon', de: 'Polarlicht-Band' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_AURORA_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);
      const art: ArtPrimitive[] = [
        // Luminous soft aurora mist glow behind ribbons
        {
          kind: 'poly',
          points: [
            pt(W * 0.05, H * 0.4),
            pt(W * 0.36, H * 0.72),
            pt(W * 0.7, H * 0.58),
            pt(W * 0.95, H * 0.76),
            pt(W * 0.95, H * 0.36),
            pt(W * 0.68, H * 0.12),
            pt(W * 0.34, H * 0.24),
            pt(W * 0.05, H * 0.1),
          ],
          role: 'foliage',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.28,
          smooth: true,
        },
        // Sweeping aurora mint ribbon wave
        {
          kind: 'poly',
          points: [
            pt(W * 0.06, H * 0.32),
            pt(W * 0.34, H * 0.58),
            pt(W * 0.68, H * 0.44),
            pt(W * 0.94, H * 0.68),
            pt(W * 0.94, H * 0.42),
            pt(W * 0.68, H * 0.18),
            pt(W * 0.34, H * 0.32),
            pt(W * 0.06, H * 0.14),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          opacity: 0.82,
          smooth: true,
        },
        // Upper twilight lavender aurora arc
        {
          kind: 'poly',
          points: [
            pt(W * 0.14, H * 0.62),
            pt(W * 0.44, H * 0.84),
            pt(W * 0.78, H * 0.68),
            pt(W * 0.78, H * 0.54),
            pt(W * 0.44, H * 0.68),
            pt(W * 0.14, H * 0.48),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          opacity: 0.84,
          smooth: true,
        },
        // Sparkling polar stars
        {
          kind: 'poly',
          points: starPolygon(W * 0.22, H * 0.76, unit * 0.14, unit * 0.065),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.84, H * 0.8, unit * 0.12, unit * 0.055),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 20. Falling Snowflakes
  {
    id: 'stamp-falling-snow',
    world: 'winter-village',
    category: 'stamp',
    name: { en: 'Falling Snowflakes', de: 'Schneegestöber' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_WINTER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);
      const art: ArtPrimitive[] = [
        // Soft frosty snow halos behind main star flakes
        {
          kind: 'circle',
          cx: round2(W * 0.54),
          cy: round2(H * 0.46),
          r: round2(unit * 0.3),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.15,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: round2(W * 0.22),
          cy: round2(H * 0.68),
          r: round2(unit * 0.25),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.15,
          opacity: 0.28,
        },
        // Drifting winter star flakes
        {
          kind: 'poly',
          points: starPolygon(W * 0.22, H * 0.68, unit * 0.2, unit * 0.09),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.54, H * 0.46, unit * 0.24, unit * 0.11),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(W * 0.82, H * 0.66, unit * 0.18, unit * 0.08),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gentle snow flurries dots
        {
          kind: 'circle',
          cx: round2(W * 0.14),
          cy: round2(H * 0.32),
          r: round2(unit * 0.09),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.38),
          cy: round2(H * 0.78),
          r: round2(unit * 0.085),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.7),
          cy: round2(H * 0.26),
          r: round2(unit * 0.09),
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.34),
          cy: round2(H * 0.24),
          r: round2(unit * 0.08),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 22. Falling Cherry Blossoms
  {
    id: 'stamp-cherry-blossoms',
    world: 'spring-garden',
    category: 'stamp',
    name: { en: 'Falling Cherry Blossoms', de: 'Kirschblütenregen' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_SPRING_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);
      const rPetal = round2(unit * 0.095);

      const addBlossom = (cx: number, cy: number, petalRole: ColorRole): ArtPrimitive[] => {
        const dist = rPetal * 1.05;
        const out: ArtPrimitive[] = [];
        for (let i = 0; i < 5; i += 1) {
          const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
          out.push({
            kind: 'circle',
            cx: round2(cx + Math.cos(a) * dist),
            cy: round2(cy + Math.sin(a) * dist),
            r: rPetal,
            role: petalRole,
            stroke: 'detail',
            bwFill: 'white',
          });
        }
        out.push({
          kind: 'circle',
          cx: round2(cx),
          cy: round2(cy),
          r: round2(rPetal * 0.65),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        });
        return out;
      };

      const art: ArtPrimitive[] = [
        // Soft sunlit sakura breeze halo behind drifting blossoms
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.52, W * 0.42, H * 0.34, 14),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.28,
          smooth: true,
        },
        // Gentle spring breeze swirl line
        {
          kind: 'polyline',
          points: [
            pt(W * 0.1, H * 0.32),
            pt(W * 0.38, H * 0.48),
            pt(W * 0.68, H * 0.38),
            pt(W * 0.9, H * 0.56),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Three blooming 5-petal cherry blossoms
        ...addBlossom(W * 0.24, H * 0.66, 'secondary'),
        ...addBlossom(W * 0.54, H * 0.46, 'trim'),
        ...addBlossom(W * 0.78, H * 0.68, 'secondary'),
        // Floating loose sakura petals
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.36, H * 0.24, unit * 0.1, unit * 0.06, 8),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.72, H * 0.26, unit * 0.1, unit * 0.06, 8),
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 23. Autumn Maple Leaves
  {
    id: 'stamp-maple-leaves',
    world: 'autumn-meadow',
    category: 'stamp',
    name: { en: 'Autumn Maple Leaves', de: 'Herbstlaub' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 38, heightMm: 22, depthMm: 22 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_AUTUMN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const unit = Math.min(W, H);

      const addLeaf = (cx: number, cy: number, r: number, role: ColorRole): ArtPrimitive[] => [
        {
          kind: 'poly',
          points: [
            pt(cx, cy + r),
            pt(cx + r * 0.42, cy + r * 0.4),
            pt(cx + r * 0.95, cy + r * 0.28),
            pt(cx + r * 0.52, cy - r * 0.24),
            pt(cx + r * 0.68, cy - r * 0.72),
            pt(cx, cy - r * 0.48),
            pt(cx - r * 0.68, cy - r * 0.72),
            pt(cx - r * 0.52, cy - r * 0.24),
            pt(cx - r * 0.95, cy + r * 0.28),
            pt(cx - r * 0.42, cy + r * 0.4),
          ],
          role,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx, cy - r * 0.48), pt(cx, cy - r * 0.95)],
          role: 'secondary',
          stroke: 'detail',
        },
      ];

      const art: ArtPrimitive[] = [
        // Warm golden-hour gust glow behind leaves
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.5, W * 0.42, H * 0.34, 14),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.26,
          smooth: true,
        },
        // Swirling autumn wind line
        {
          kind: 'polyline',
          points: [
            pt(W * 0.1, H * 0.58),
            pt(W * 0.38, H * 0.34),
            pt(W * 0.66, H * 0.58),
            pt(W * 0.9, H * 0.4),
          ],
          role: 'trim',
          stroke: 'detail',
          smooth: true,
        },
        // Three tumbling golden & crimson maple leaves
        ...addLeaf(W * 0.24, H * 0.62, unit * 0.22, 'roof'),
        ...addLeaf(W * 0.52, H * 0.48, unit * 0.25, 'primary'),
        ...addLeaf(W * 0.8, H * 0.64, unit * 0.2, 'secondary'),
        // Tiny golden leaf specks
        {
          kind: 'circle',
          cx: round2(W * 0.36),
          cy: round2(H * 0.26),
          r: round2(unit * 0.075),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.68),
          cy: round2(H * 0.26),
          r: round2(unit * 0.075),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },

  // 24. Harvest Bunting
  {
    id: 'stamp-harvest-bunting',
    world: 'autumn-meadow',
    category: 'stamp',
    name: { en: 'Harvest Bunting', de: 'Erntegirlande' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 40, heightMm: 20, depthMm: 20 },
    safeScaleRange: [0.75, 1.35],
    defaultPalette: STAMP_AUTUMN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Soft sunlit glow behind festive bunting arch
        {
          kind: 'poly',
          points: ovalPolygon(W * 0.5, H * 0.54, W * 0.4, H * 0.28, 12),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.24,
          smooth: true,
        },
        // Festive pennant flags hanging along curving twine
        {
          kind: 'poly',
          points: [pt(W * 0.1, H * 0.78), pt(W * 0.26, H * 0.66), pt(W * 0.14, H * 0.34)],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [pt(W * 0.28, H * 0.64), pt(W * 0.44, H * 0.58), pt(W * 0.34, H * 0.24)],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [pt(W * 0.44, H * 0.58), pt(W * 0.58, H * 0.58), pt(W * 0.51, H * 0.22)],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [pt(W * 0.58, H * 0.58), pt(W * 0.74, H * 0.64), pt(W * 0.68, H * 0.24)],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [pt(W * 0.74, H * 0.66), pt(W * 0.9, H * 0.78), pt(W * 0.86, H * 0.34)],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sweeping festive harvest twine cord
        {
          kind: 'polyline',
          points: [
            pt(W * 0.06, H * 0.84),
            pt(W * 0.28, H * 0.64),
            pt(W * 0.5, H * 0.58),
            pt(W * 0.72, H * 0.64),
            pt(W * 0.94, H * 0.84),
          ],
          role: 'secondary',
          stroke: 'major',
          smooth: true,
        },
        // Golden accent dots at twine ends
        {
          kind: 'circle',
          cx: round2(W * 0.08),
          cy: round2(H * 0.82),
          r: round2(H * 0.08),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.92),
          cy: round2(H * 0.82),
          r: round2(H * 0.08),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      return {
        primitive: 'decal',
        target: 'stage-backdrop',
        stageParametric: false,
        art,
      };
    },
  },
];

export function getSurfaceStamps(
  target?: 'stage-floor' | 'stage-backdrop',
): readonly CatalogRecipe[] {
  if (!target) {
    return SURFACE_STAMPS;
  }
  return SURFACE_STAMPS.filter((stamp) => {
    const profile = stamp.buildProfile(stamp.nominalSizeMm, stamp.defaultPalette);
    return profile.primitive === 'decal' && profile.target === target;
  });
}
