/**
 * Foldorio CC0-1.0 Catalog — World 4: Space Station (Weltraumstation)
 * 9 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  crenellatedTop,
  domeCrest,
  ovalPolygon,
  pt,
  round2,
  safeCrestHeight,
  safeRidgeWidth,
  starPolygon,
  vFoldWingBowProfile,
  vFoldWingPt,
} from './primitives.ts';

const SPACE_DOME_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d4dce6',   // Orbital hull silver-mist
  secondary: '#b4c6dc', // Pressurized module blue
  roof: '#e6a082',      // Mission stripe coral-orange
  foliage: '#9cc7b4',   // Hydroponic bay mint
  accent: '#f2d67c',    // Starlight & beacon gold
  trim: '#f6f7fa',      // Ceramic white trim
};

const SPACE_ROCKET_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#eef0f4',   // Launch fuselage white-mist
  secondary: '#b4c6dc', // Gantry steel blue
  roof: '#e4987e',      // Nosecone & fin coral
  foliage: '#9cc7b4',   // Status stripe mint
  accent: '#f2d67c',    // Porthole & thruster gold
  trim: '#f8f8fa',      // Paper cream trim
};

const SPACE_SOLAR_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a3bed8',   // Solar cell sky-slate
  secondary: '#c8d8e8', // Reflective panel sheen
  roof: '#e4a282',      // Antenna cap apricot
  foliage: '#9cc7b4',   // Power indicator mint
  accent: '#f0d47e',    // Gold foil truss
  trim: '#f6f7fa',      // Frame cream
};

const SPACE_ROVER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dde0e6',   // Hangar alloy mist
  secondary: '#c5cdd8', // Lunar dust bay floor
  roof: '#e6a47e',      // Mission awning apricot
  foliage: '#9ec8b6',   // Telemetry mint
  accent: '#f0d47c',    // Rover headlight gold
  trim: '#f7f7fa',      // Ceramic trim
};

const SPACE_AIRLOCK_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#d2dae4',   // Airlock corridor alloy
  secondary: '#b2c4d8', // Ribbed bulkhead blue
  roof: '#e49c80',      // Hatch stripe coral
  foliage: '#9ec8b6',   // Seal indicator mint
  accent: '#f2d880',    // Porthole starlight
  trim: '#f7f8fa',      // Handrail cream
};

const SPACE_DISH_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#bccce0',   // Orbital sky pastel
  secondary: '#dce5f0', // Parabolic dish silver
  roof: '#e6a082',      // Dish rim coral
  foliage: '#9ec8b6',   // Signal wave mint
  accent: '#f4d87e',    // Twinkling beacon star
  trim: '#f8f8fb',      // Bright trim
};

const SPACE_CRATER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#c9d2de',   // Lunar crater rim
  secondary: '#dfe4ec', // Soft moon dust pad
  roof: '#e6a482',      // Landing zone ring coral
  foliage: '#a8cbbd',   // Rover path marker
  accent: '#f2d882',    // Fallen star gleam
  trim: '#f7f8fa',      // Bright pad stripes
};

const SPACE_ASTRONAUT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#eef1f6',   // Puffy white spacesuit
  secondary: '#9fc0dc', // Visor reflection sky
  roof: '#e69b7e',      // Mission stripe coral
  foliage: '#9cc7b4',   // Boot cuff mint
  accent: '#f2d67c',    // Helmet gold & patch
  trim: '#f8f9fb',      // Bright outline cream
};

const SPACE_BOT_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#b4cce0',   // Powder-blue robot shell
  secondary: '#d8e3ee', // Chest screen mist
  roof: '#e6a080',      // Antenna & trim coral
  foliage: '#a0ccb8',   // Battery bar mint
  accent: '#f2d67e',    // Glowing eye gold
  trim: '#f8f9fb',      // Highlight cream
};

function buildSpaceDomeWingArt(
  wingLen: number,
  ridgeLen: number,
  beta: number,
): ArtPrimitive[] {
  const starPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.24, 0.66);
  const portPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.3);
  return [
    // Luminous metallic orbital sheen on upper dome
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.56),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.34, 0.56),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.18, 0.8),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.82),
      ],
      role: 'primary',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.22,
      opacity: 0.36,
      smooth: true,
    },
    // Geodesic dome structural rib curves
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.24),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.66, 0.24),
      ],
      role: 'secondary',
      stroke: 'detail',
    },
    {
      kind: 'polyline',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.5),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.42, 0.5),
      ],
      role: 'secondary',
      stroke: 'detail',
    },
    // Mission stripe collar shadow & band near upper dome
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.47),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.41, 0.47),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.52),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.52),
      ],
      role: 'primary',
      stroke: 'none',
      bwFill: 'white',
      shade: -0.22,
      opacity: 0.26,
    },
    {
      kind: 'poly',
      points: [
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.52),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.52),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.3, 0.6),
        vFoldWingPt(wingLen, ridgeLen, beta, 0.05, 0.6),
      ],
      role: 'roof',
      stroke: 'major',
      bwFill: 'white',
    },
    // Glowing viewport halo behind command porthole
    {
      kind: 'circle',
      cx: portPt.x,
      cy: portPt.y,
      r: round2(Math.min(5.8, wingLen * 0.2)),
      role: 'accent',
      stroke: 'none',
      bwFill: 'white',
      shade: 0.18,
      opacity: 0.32,
    },
    // Panoramic command viewport porthole (printed, zero cutout)
    {
      kind: 'circle',
      cx: portPt.x,
      cy: portPt.y,
      r: round2(Math.min(4.6, wingLen * 0.16)),
      role: 'secondary',
      stroke: 'major',
      bwFill: 'white',
    },
    // Specular window glint inside porthole
    {
      kind: 'circle',
      cx: round2(portPt.x - 1.2),
      cy: round2(portPt.y + 1.2),
      r: 1.1,
      role: 'trim',
      stroke: 'none',
      bwFill: 'white',
      opacity: 0.7,
    },
    // Mission star emblem near dome summit
    {
      kind: 'poly',
      points: starPolygon(starPt.x, starPt.y, 2.8, 1.3),
      role: 'accent',
      stroke: 'major',
      bwFill: 'white',
    },
  ];
}

export const SPACE_RECIPES: readonly CatalogRecipe[] = [
  // 1. Orbital Command Dome (Starter Centerpiece V-Fold)
  {
    id: 'space-dome-vfold',
    world: 'space-station',
    name: { en: 'Orbital Command Dome', de: 'Raumstation-Kuppel' },
    primitive: 'v-fold',
    allowedZones: ['backdrop-spine'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 56, heightMm: 48, depthMm: 24 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_DOME_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const profile = vFoldWingBowProfile(wingLen, ridgeLen, beta, 0.08);
      const wingArt = buildSpaceDomeWingArt(wingLen, ridgeLen, beta);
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

  // 2. Launch Pad Rocket (Starter Parallel-Stage Prop)
  {
    id: 'space-rocket-stage',
    world: 'space-station',
    name: { en: 'Launch Pad Rocket', de: 'Startrampe' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 36, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_ROCKET_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(8.5, D);
      const cx = W / 2;
      const riserArt: ArtPrimitive[] = [
        // Launch gantry base platform
        {
          kind: 'rect',
          x: 2,
          y: 0.8,
          w: round2(W - 4),
          h: 4.0,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left & right rocket stabilizer fins
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.36),
            pt(cx - W * 0.38, H * 0.16),
            pt(cx - W * 0.18, H * 0.16),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.18, H * 0.36),
            pt(cx + W * 0.38, H * 0.16),
            pt(cx + W * 0.18, H * 0.16),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Central rocket hull cylinder
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.16),
          w: round2(W * 0.4),
          h: round2(H * 0.64),
          rx: 2.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft fuselage shading along right edge of cylinder
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.17),
          w: round2(W * 0.11),
          h: round2(H * 0.51),
          rx: 1.0,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.28,
        },
        // Nosecone stripe band
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.68),
          w: round2(W * 0.4),
          h: round2(H * 0.12),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glow halo behind cabin porthole
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.5),
          r: round2(Math.min(5.6, W * 0.16)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Glowing round cabin porthole
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.5),
          r: round2(Math.min(4.2, W * 0.12)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Thruster warm flame glow
        {
          kind: 'poly',
          points: ovalPolygon(cx, 6.2, W * 0.22, 3.2, 10),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.32,
          smooth: true,
        },
        // Thruster nozzle trapezoid
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.12, H * 0.16),
            pt(cx + W * 0.12, H * 0.16),
            pt(cx + W * 0.16, 4.8),
            pt(cx - W * 0.16, 4.8),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(D / 2),
          r: round2(Math.min(4.8, D * 0.35)),
          role: 'roof',
          stroke: 'major',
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

  // 3. Solar Array Wing (Starter Parallel-Stage Prop, hosts children)
  {
    id: 'space-solar-wing',
    world: 'space-station',
    name: { en: 'Solar Array Wing', de: 'Solarflügel' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: true,
    nominalSizeMm: { widthMm: 44, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_SOLAR_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const crestH = safeCrestHeight(7.5, D);
      const riserArt: ArtPrimitive[] = [
        // Left solar cell wing frame
        {
          kind: 'rect',
          x: 2.5,
          y: 3.0,
          w: round2(W * 0.38),
          h: round2(H - 6.0),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Solar sheen highlight strip left
        {
          kind: 'rect',
          x: 3.5,
          y: round2(H * 0.62),
          w: round2(W * 0.34),
          h: round2(H * 0.16),
          rx: 0.8,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
        },
        // Right solar cell wing frame
        {
          kind: 'rect',
          x: round2(W - 2.5 - W * 0.38),
          y: 3.0,
          w: round2(W * 0.38),
          h: round2(H - 6.0),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Solar sheen highlight strip right
        {
          kind: 'rect',
          x: round2(W - 3.5 - W * 0.34),
          y: round2(H * 0.62),
          w: round2(W * 0.34),
          h: round2(H * 0.16),
          rx: 0.8,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
        },
        // Clean solar grid lines (left & right)
        {
          kind: 'polyline',
          points: [pt(2.5, H * 0.5), pt(2.5 + W * 0.38, H * 0.5)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(2.5 + W * 0.19, 3.0), pt(2.5 + W * 0.19, H - 3.0)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W - 2.5 - W * 0.38, H * 0.5), pt(W - 2.5, H * 0.5)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W - 2.5 - W * 0.19, 3.0), pt(W - 2.5 - W * 0.19, H - 3.0)],
          role: 'trim',
          stroke: 'detail',
        },
        // Central station truss hub
        {
          kind: 'rect',
          x: round2(W * 0.44),
          y: 2.0,
          w: round2(W * 0.12),
          h: round2(H - 4.0),
          rx: 1.0,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W / 2),
          cy: round2(H * 0.5),
          r: 2.6,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 3.0,
          y: 2.0,
          w: round2(W - 6.0),
          h: round2(Math.max(4, D - 4.0)),
          rx: 1.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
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

  // 4. Lunar Rover Bay (Mid-stage / Foreground V-Fold)
  {
    id: 'space-rover-vfold',
    world: 'space-station',
    name: { en: 'Lunar Rover Bay', de: 'Mondrover-Halle' },
    primitive: 'v-fold',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 34, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_ROVER_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const wheel1 = vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.14);
      const wheel2 = vFoldWingPt(wingLen, ridgeLen, beta, 0.52, 0.14);
      const wingArt: ArtPrimitive[] = [
        // Hangar bay awning stripe
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.08, 0.54),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.38, 0.5),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.28, 0.64),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.06, 0.68),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rover chassis inside bay
        {
          kind: 'poly',
          points: [
            vFoldWingPt(wingLen, ridgeLen, beta, 0.2, 0.18),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.6, 0.18),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.46, 0.36),
            vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.36),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Chunky lunar rover wheels
        {
          kind: 'circle',
          cx: wheel1.x,
          cy: wheel1.y,
          r: 2.3,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: wheel2.x,
          cy: wheel2.y,
          r: 2.3,
          role: 'secondary',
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

  // 5. Airlock Walkway (Cross-Bridge, H=22mm for >=20mm hinge)
  {
    id: 'space-airlock-bridge',
    world: 'space-station',
    name: { en: 'Airlock Walkway', de: 'Schleusenbrücke' },
    primitive: 'cross-bridge',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 44, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.92, 1.15],
    defaultPalette: SPACE_AIRLOCK_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const art: ArtPrimitive[] = [
        // Top & bottom pressurized corridor trim rails
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 4.4),
          w: round2(W - 3),
          h: 3.0,
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: 1.5,
          y: 1.4,
          w: round2(W - 3),
          h: 3.0,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Three circular corridor porthole windows
        {
          kind: 'circle',
          cx: round2(W * 0.25),
          cy: round2(H * 0.5),
          r: 3.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.5),
          cy: round2(H * 0.5),
          r: 3.2,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(W * 0.75),
          cy: round2(H * 0.5),
          r: 3.2,
          role: 'accent',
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

  // 6. Star Beacon & Dish (Mounted Child Compact V-Fold Topper)
  {
    id: 'space-sat-dish',
    world: 'space-station',
    name: { en: 'Star Beacon & Dish', de: 'Funkschüssel' },
    primitive: 'v-fold',
    allowedZones: ['mounted-child'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 30, heightMm: 22, depthMm: 16 },
    safeScaleRange: [0.9, 1.15],
    defaultPalette: SPACE_DISH_PALETTE,
    buildProfile: (sizeMm) => {
      const beta = 55;
      const wingLen = Math.max(20, sizeMm.widthMm * 0.5);
      const ridgeLen = sizeMm.heightMm;
      const dishPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.44, 0.22);
      const beaconPt = vFoldWingPt(wingLen, ridgeLen, beta, 0.22, 0.54);
      const wingArt: ArtPrimitive[] = [
        // Parabolic satellite dish oval
        {
          kind: 'poly',
          points: ovalPolygon(dishPt.x, dishPt.y, 4.4, 2.8, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Glowing twinkling star beacon
        {
          kind: 'poly',
          points: starPolygon(beaconPt.x, beaconPt.y, 3.0, 1.4),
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

  // 7. Crater Pad & Stars (Stage-Parametric Floor Decal, 0 cuts)
  {
    id: 'space-crater-decal',
    world: 'space-station',
    name: { en: 'Crater Pad & Stars', de: 'Kraterboden & Sterne' },
    primitive: 'decal',
    allowedZones: ['surface-decal'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 160, heightMm: 1, depthMm: 40 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_CRATER_PALETTE,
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
        // Broad lunar landing zone platform
        {
          kind: 'rect',
          x: round2(cx - usableW * 0.22),
          y: round2(yMin + h * 0.14),
          w: round2(usableW * 0.44),
          h: round2(h * 0.72),
          rx: 6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Concentric landing target ring
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(yMin + h * 0.5),
          r: round2(Math.min(11.5, h * 0.3)),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx, yMin + h * 0.5, 5.2, 2.4),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left moon craters
        {
          kind: 'poly',
          points: ovalPolygon(marginX + usableW * 0.13, yMin + h * 0.38, 12, 6.5, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(marginX + usableW * 0.18, yMin + h * 0.76, 7.5, 4.2, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Right moon crater & rover wheel tracks
        {
          kind: 'poly',
          points: ovalPolygon(stageW - marginX - usableW * 0.14, yMin + h * 0.62, 11.5, 6.2, 12),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(stageW - marginX - usableW * 0.24, yMin + h * 0.24),
            pt(stageW - marginX - usableW * 0.12, yMin + h * 0.28),
            pt(stageW - marginX - 6, yMin + h * 0.22),
          ],
          role: 'foliage',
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

  // 8. Star Explorer (Closed-Base A-Frame Standee)
  {
    id: 'space-astronaut-standee',
    world: 'space-station',
    name: { en: 'Star Explorer', de: 'Astronautin' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_ASTRONAUT_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Puffy astronaut spacesuit torso
        {
          kind: 'rect',
          x: round2(cx - W * 0.3),
          y: 2.5,
          w: round2(W * 0.6),
          h: round2(H * 0.44),
          rx: 2.5,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mission chest control pad
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.24),
          w: round2(W * 0.32),
          h: round2(H * 0.18),
          rx: 1.2,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mission star badge
        {
          kind: 'poly',
          points: starPolygon(cx, H * 0.33, 2.2, 1.0),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Big round astronaut helmet
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.26),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Wide sky-blue visor window
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.72, W * 0.18, H * 0.12, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Crisp sunlit visor reflection sheen
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.06, H * 0.76, W * 0.07, H * 0.04, 10),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.65,
          smooth: true,
        },
        // Space boot cuffs
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: 2.2,
          w: round2(W * 0.2),
          h: 3.6,
          rx: 1,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: 2.2,
          w: round2(W * 0.2),
          h: 3.6,
          rx: 1,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        // Life-support jetpack backpack
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.18),
          w: round2(W * 0.52),
          h: round2(H * 0.38),
          rx: 2.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.24),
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

  // 9. Helper Bot (Closed-Base A-Frame Standee)
  {
    id: 'space-bot-standee',
    world: 'space-station',
    name: { en: 'Helper Bot', de: 'Helfer-Roboter' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 26, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_BOT_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.56));
      const cx = W / 2;
      const frontArt: ArtPrimitive[] = [
        // Sturdy rounded robot chassis
        {
          kind: 'rect',
          x: round2(cx - W * 0.32),
          y: 3.0,
          w: round2(W * 0.64),
          h: round2(H * 0.42),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly chest display panel
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.2),
          w: round2(W * 0.4),
          h: round2(H * 0.2),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Battery power bar
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.26),
          w: round2(W * 0.28),
          h: 2.8,
          rx: 0.8,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Cute wide robot head
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: round2(H * 0.56),
          w: round2(W * 0.56),
          h: round2(H * 0.28),
          rx: 2.6,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin glowing eye halos
        {
          kind: 'circle',
          cx: round2(cx - W * 0.12),
          cy: round2(H * 0.7),
          r: 2.9,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.12),
          cy: round2(H * 0.7),
          r: 2.9,
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Twin bright circular eyes
        {
          kind: 'circle',
          cx: round2(cx - W * 0.12),
          cy: round2(H * 0.7),
          r: 2.1,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.12),
          cy: round2(H * 0.7),
          r: 2.1,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cheerful bot smile line
        {
          kind: 'polyline',
          points: [pt(cx - 2.2, H * 0.62), pt(cx, H * 0.59), pt(cx + 2.2, H * 0.62)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Antenna beacon ball on top
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.91),
          r: 2.1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];
      const backArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: round2(cx - W * 0.3),
          y: 4.0,
          w: round2(W * 0.6),
          h: round2(H * 0.44),
          rx: 2.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.2),
          w: round2(W * 0.36),
          h: round2(H * 0.22),
          rx: 1.2,
          role: 'foliage',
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
];
