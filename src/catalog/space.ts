/**
 * Foldorio CC0-1.0 Catalog — World 4: Space Station (Weltraumstation)
 * 13 cohesive modular pop-up pieces, decals, and closed-base A-frame standees.
 * All palettes honor matte gouache L* >= 55 and crisp B&W Coloring-Page line hierarchy.
 */

import type { ArtPrimitive, CatalogRecipe, ColorRole } from '../core/types.ts';
import {
  aFrameSilhouette,
  bridgeRailingCrest,
  characterFacePrimitives,
  ovalPolygon,
  pt,
  round2,
  safeRidgeWidth,
  SKIN_CARAMEL,
  SKIN_PEACH,
  standeeStickerBacking,
  starPolygon,
  taperedShoulderProfile,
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

const SPACE_LAUNCH_TOWER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dce2ec',   // Launch bunker alloy mist
  secondary: '#aebfd6', // Heavy steel gantry blue
  roof: '#e4987c',      // Rocket fairing & fin coral
  foliage: '#9cc7b4',   // Telemetry bunker stripe mint
  accent: '#f2d67c',    // Thruster flame & porthole gold
  trim: '#f7f8fa',      // Fuselage ceramic white
};

const SPACE_ALIEN_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#a2d8b6',   // Friendly pastel mint alien skin
  secondary: '#9ec4e0', // Starlit space tunic sky-blue
  roof: '#e8a2b2',      // Rosy cheeks & cosmic collar pink
  foliage: '#b8b2dc',   // Belt & boot cuffs soft lavender
  accent: '#f4d87e',    // Star emblem & antenna orbs gold
  trim: '#faf7f0',      // Warm cream protective sticker halo
};

const SPACE_DOG_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#e4be92',   // Warm honey-biscuit astro pup fur
  secondary: '#b4d2e8', // Bubble helmet & suit sky-blue
  roof: '#e69c84',      // Space collar & mission trim coral
  foliage: '#9cc8b6',   // Mini oxygen jetpack & paw patch mint
  accent: '#f4d880',    // Collar star tag & thruster gold
  trim: '#faf7f0',      // Warm cream sticker halo & spacesuit
};

const SPACE_COMMANDER_PALETTE: Readonly<Record<ColorRole, string>> = {
  primary: '#dce4ef',   // Captain dress spacesuit silver
  secondary: '#9ab6d6', // Command pauldrons & thruster slate
  roof: '#e4967e',      // Mission stripe & rank badge coral
  foliage: '#9cc8b6',   // Chest telemetry screen mint
  accent: '#f4d478',    // Gold mission wings & visor trim
  trim: '#faf7f0',      // Warm cream sticker halo & face
};

export const SPACE_RECIPES: readonly CatalogRecipe[] = [
  // 1. Orbital Command Dome (Starter Centerpiece Tiered-Stage: Pressurized Habitat & Observatory Dome)
  {
    id: 'space-dome-vfold',
    world: 'space-station',
    name: { en: 'Orbital Command Dome', de: 'Raumstation-Kuppel' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 54, heightMm: 46, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_DOME_PALETTE,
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
      const cx1 = w1 * 0.5;
      const cx2 = w2 * 0.5;

      const lowerRiserArt: ArtPrimitive[] = [
        // Pressurized alloy foundation deck bar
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
        // Main pressurized habitat bulkhead
        {
          kind: 'rect',
          x: round2(w1 * 0.06),
          y: round2(h1 * 0.16),
          w: round2(w1 * 0.88),
          h: round2(h1 * 0.66),
          rx: 1.4,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Structural bulkhead rib seams
        {
          kind: 'polyline',
          points: [pt(w1 * 0.34, h1 * 0.18), pt(w1 * 0.34, h1 * 0.8)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(w1 * 0.66, h1 * 0.18), pt(w1 * 0.66, h1 * 0.8)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Left & right hydroponic bay windows
        {
          kind: 'rect',
          x: round2(w1 * 0.11),
          y: round2(h1 * 0.32),
          w: round2(w1 * 0.18),
          h: round2(h1 * 0.34),
          rx: 1.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.71),
          y: round2(h1 * 0.32),
          w: round2(w1 * 0.18),
          h: round2(h1 * 0.34),
          rx: 1.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm beacon glow behind central pressurized airlock hatch
        {
          kind: 'circle',
          cx: round2(cx1),
          cy: round2(h1 * 0.44),
          r: round2(Math.min(6.4, h1 * 0.28)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.3,
        },
        // Central arched airlock entrance door
        {
          kind: 'arch',
          cx: round2(cx1),
          y: round2(h1 * 0.16),
          w: round2(w1 * 0.22),
          h: round2(h1 * 0.54),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Circular airlock hatch viewport
        {
          kind: 'circle',
          cx: round2(cx1),
          cy: round2(h1 * 0.45),
          r: round2(Math.min(2.8, h1 * 0.12)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Shadow strip beneath mission collar
        {
          kind: 'rect',
          x: round2(w1 * 0.06),
          y: round2(h1 * 0.72),
          w: round2(w1 * 0.88),
          h: round2(h1 * 0.09),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
        },
        // Coral orbital mission collar band across upper deck rim
        {
          kind: 'rect',
          x: 2.0,
          y: round2(h1 * 0.8),
          w: round2(w1 - 4.0),
          h: round2(h1 * 0.16),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 3.0,
          y: 2.0,
          w: round2(w1 - 6.0),
          h: round2(Math.max(4.0, d1 - 4.0)),
          rx: 1.5,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const domeY = round2(h2 * 0.14);
      const domeTop = round2(h2 - 0.6);
      const domeH = round2(domeTop - domeY);
      const domeW = round2(w2 * 0.84);
      const domeHalfW = domeW * 0.5;
      const domeRy = Math.min(domeHalfW, domeH);
      const domeSpringY = domeY + domeH - domeRy;
      const domeHalfWAt = (y: number): number => {
        if (y <= domeSpringY) return domeHalfW;
        const t = Math.min(1, Math.max(0, (y - domeSpringY) / Math.max(1, domeRy)));
        return domeHalfW * Math.sqrt(Math.max(0, 1 - t * t));
      };
      const rib1Y = h2 * 0.34;
      const rib2Y = h2 * 0.58;
      const stripeY0 = h2 * 0.58;
      const stripeY1 = h2 * 0.68;
      const stripeHw0 = domeHalfWAt(stripeY0);
      const stripeHw1 = domeHalfWAt(stripeY1);
      const sheenY0 = h2 * 0.69;
      const sheenY1 = h2 * 0.86;
      const sheenHw0 = Math.max(1.8, domeHalfWAt(sheenY0) - 1.2);
      const sheenHw1 = Math.max(1.0, domeHalfWAt(sheenY1) - 1.0);

      const upperRiserArt: ArtPrimitive[] = [
        // Observatory turret collar base
        {
          kind: 'rect',
          x: round2(cx2 - domeHalfW),
          y: 0.4,
          w: domeW,
          h: round2(h2 * 0.14),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // True hemispherical geodesic upper observatory dome
        {
          kind: 'arch',
          cx: round2(cx2),
          y: domeY,
          w: domeW,
          h: domeH,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Metallic sunlit dome sheen on upper hemisphere
        {
          kind: 'poly',
          points: [
            pt(cx2 - sheenHw0, sheenY0),
            pt(cx2 + sheenHw0, sheenY0),
            pt(cx2 + sheenHw1, sheenY1),
            pt(cx2 - sheenHw1, sheenY1),
          ],
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
          smooth: true,
        },
        // Geodesic structural dome rib lines clipped cleanly inside dome width
        {
          kind: 'polyline',
          points: [
            pt(cx2 - domeHalfWAt(rib1Y) + 0.4, rib1Y),
            pt(cx2 + domeHalfWAt(rib1Y) - 0.4, rib1Y),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            pt(cx2 - domeHalfWAt(rib2Y) + 0.4, rib2Y),
            pt(cx2 + domeHalfWAt(rib2Y) - 0.4, rib2Y),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            pt(cx2 - domeHalfWAt(domeY) * 0.5, domeY + 0.4),
            pt(cx2 - domeHalfWAt(h2 * 0.48) * 0.5, h2 * 0.48),
            pt(cx2 - domeHalfWAt(h2 * 0.74) * 0.5, h2 * 0.74),
            pt(cx2 - domeHalfWAt(h2 * 0.9) * 0.46, h2 * 0.9),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [
            pt(cx2 + domeHalfWAt(domeY) * 0.5, domeY + 0.4),
            pt(cx2 + domeHalfWAt(h2 * 0.48) * 0.5, h2 * 0.48),
            pt(cx2 + domeHalfWAt(h2 * 0.74) * 0.5, h2 * 0.74),
            pt(cx2 + domeHalfWAt(h2 * 0.9) * 0.46, h2 * 0.9),
          ],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Coral observatory stripe collar clipped cleanly to dome curvature
        {
          kind: 'poly',
          points: [
            pt(cx2 - stripeHw0, stripeY0),
            pt(cx2 + stripeHw0, stripeY0),
            pt(cx2 + stripeHw1, stripeY1),
            pt(cx2 - stripeHw1, stripeY1),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Glowing viewport halo behind panoramic command porthole
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.38),
          r: round2(Math.min(5.4, w2 * 0.21)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Panoramic command viewport porthole
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.38),
          r: round2(Math.min(4.2, w2 * 0.16)),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Specular window glint inside command viewport
        {
          kind: 'circle',
          cx: round2(cx2 - 1.1),
          cy: round2(h2 * 0.38 + 1.1),
          r: 1.0,
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.7,
        },
        // Mission star emblem near dome summit
        {
          kind: 'poly',
          points: starPolygon(cx2, h2 * 0.8, 2.0, 0.9),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [];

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
          blendBackgroundWithStage: true,
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 2. Launch Pad Rocket (2-Story Tiered-Stage: Launch Pad & Rocket Body + 3D Glue-On Nose Cone Cap)
  {
    id: 'space-rocket-stage',
    world: 'space-station',
    name: { en: 'Launch Pad Rocket', de: 'Startrampe' },
    primitive: 'tiered-stage',
    allowedZones: ['mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 34, heightMm: 39, depthMm: 19.5 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_ROCKET_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 24 / 39;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 34;
      const w2 = round2(Math.min(w1, Math.max(20.0, 20.4 * sx)));
      const d2 = 6.5;
      const cx1 = w1 * 0.56;
      const cx2 = w2 * 0.5;
      const fuselageW = round2(Math.min(w1 * 0.56, Math.max(14.5, w2 * 0.86)));
      const halfFuse = fuselageW * 0.5;
      const noseProfile = taperedShoulderProfile(w2, h2, 0.72, 0.28);

      const lowerRiserArt: ArtPrimitive[] = [
        // Launch gantry steel base platform
        {
          kind: 'rect',
          x: 2.0,
          y: 0.8,
          w: round2(w1 - 4.0),
          h: 3.4,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left steel gantry truss tower beside rocket
        {
          kind: 'rect',
          x: round2(w1 * 0.06),
          y: 4.2,
          w: round2(w1 * 0.15),
          h: round2(h1 - 5.4),
          rx: 0.6,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gantry cross-bracing ribs
        {
          kind: 'polyline',
          points: [
            pt(w1 * 0.06, h1 * 0.28),
            pt(w1 * 0.21, h1 * 0.48),
            pt(w1 * 0.06, h1 * 0.68),
            pt(w1 * 0.21, h1 * 0.88),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        // Umbilical service arm reaching upper rocket stage
        {
          kind: 'polyline',
          points: [pt(w1 * 0.21, h1 * 0.76), pt(cx1 - halfFuse, h1 * 0.76)],
          role: 'foliage',
          stroke: 'major',
        },
        // Left & right rocket stabilizer fins
        {
          kind: 'poly',
          points: [
            pt(cx1 - halfFuse + 0.4, h1 * 0.44),
            pt(cx1 - w1 * 0.35, h1 * 0.18),
            pt(cx1 - halfFuse + 0.4, h1 * 0.18),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx1 + halfFuse - 0.4, h1 * 0.44),
            pt(cx1 + w1 * 0.35, h1 * 0.18),
            pt(cx1 + halfFuse - 0.4, h1 * 0.18),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Multi-stage rocket fuselage cylinder rising flush into the upper nose cone tier
        {
          kind: 'rect',
          x: round2(cx1 - halfFuse),
          y: round2(h1 * 0.18),
          w: fuselageW,
          h: round2(h1 * 0.82),
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft fuselage shading along right edge
        {
          kind: 'rect',
          x: round2(cx1 + fuselageW * 0.16),
          y: round2(h1 * 0.2),
          w: round2(fuselageW * 0.28),
          h: round2(h1 * 0.74),
          rx: 0.8,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.28,
        },
        // Multi-stage interstage separation band (mint telemetry ring)
        {
          kind: 'rect',
          x: round2(cx1 - halfFuse),
          y: round2(h1 * 0.42),
          w: fuselageW,
          h: round2(h1 * 0.095),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glow halo behind cabin porthole
        {
          kind: 'circle',
          cx: round2(cx1),
          cy: round2(h1 * 0.72),
          r: round2(Math.min(4.8, h1 * 0.21)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Glowing round cabin porthole
        {
          kind: 'circle',
          cx: round2(cx1),
          cy: round2(h1 * 0.72),
          r: round2(Math.min(3.4, h1 * 0.15)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Thruster warm flame glow
        {
          kind: 'poly',
          points: ovalPolygon(cx1, 4.8, w1 * 0.18, 2.4, 10),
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
            pt(cx1 - w1 * 0.11, h1 * 0.18),
            pt(cx1 + w1 * 0.11, h1 * 0.18),
            pt(cx1 + w1 * 0.15, 4.2),
            pt(cx1 - w1 * 0.15, 4.2),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        // Clean upper launch pad deck hosting the 3D glue-on nose cone piece
        {
          kind: 'rect',
          x: 2.5,
          y: 2.0,
          w: round2(w1 - 5.0),
          h: round2(Math.max(4.0, d1 - 4.0)),
          rx: 1.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const coneBaseY = round2(h2 * 0.18);
      const coneApexY = round2(h2 - 0.5);
      const coneBaseL = 1.4;
      const coneBaseR = round2(w2 - 1.4);
      const coneT = (y: number): number =>
        Math.min(1, Math.max(0, (y - coneBaseY) / Math.max(1, coneApexY - coneBaseY)));
      const coneLeftX = (y: number): number => coneBaseL + (cx2 - coneBaseL) * coneT(y);
      const coneRightX = (y: number): number => coneBaseR - (coneBaseR - cx2) * coneT(y);
      const coneWidth = (y: number): number => Math.max(0.4, coneRightX(y) - coneLeftX(y));
      const shadeY0 = h2 * 0.22;
      const shadeY1 = h2 * 0.86;
      const bandY0 = h2 * 0.36;
      const bandY1 = h2 * 0.48;

      const upperRiserArt: ArtPrimitive[] = [
        // Ceramic white fairing collar band at nosecone base
        {
          kind: 'rect',
          x: 1.4,
          y: 0.4,
          w: round2(w2 - 2.8),
          h: round2(h2 * 0.18),
          rx: 0.6,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // True pointed coral rocket nose cone converging cleanly to sharp apex
        {
          kind: 'poly',
          points: [
            pt(coneBaseL, coneBaseY),
            pt(cx2, coneApexY),
            pt(coneBaseR, coneBaseY),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit highlight streak along left nosecone flank (strictly inside cone slopes)
        {
          kind: 'poly',
          points: [
            pt(coneLeftX(shadeY0) + coneWidth(shadeY0) * 0.08, shadeY0),
            pt(coneLeftX(shadeY0) + coneWidth(shadeY0) * 0.3, shadeY0),
            pt(coneLeftX(shadeY1) + coneWidth(shadeY1) * 0.32, shadeY1),
            pt(coneLeftX(shadeY1) + coneWidth(shadeY1) * 0.1, shadeY1),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
        },
        // Cylindrical shadow along right nosecone edge (strictly inside cone slopes)
        {
          kind: 'poly',
          points: [
            pt(coneLeftX(shadeY0) + coneWidth(shadeY0) * 0.68, shadeY0),
            pt(coneRightX(shadeY0) - coneWidth(shadeY0) * 0.06, shadeY0),
            pt(coneRightX(shadeY1) - coneWidth(shadeY1) * 0.08, shadeY1),
            pt(coneLeftX(shadeY1) + coneWidth(shadeY1) * 0.66, shadeY1),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.26,
        },
        // Mint telemetry band flush with pointed nosecone edges
        {
          kind: 'poly',
          points: [
            pt(coneLeftX(bandY0), bandY0),
            pt(coneRightX(bandY0), bandY0),
            pt(coneRightX(bandY1), bandY1),
            pt(coneLeftX(bandY1), bandY1),
          ],
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mission star emblem centered cleanly inside upper cone
        {
          kind: 'poly',
          points: starPolygon(cx2, h2 * 0.64, 1.9, 0.85),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [];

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
          offsetXMm: round2(cx1 - w1 * 0.5),
          depthMm: d2,
          ...noseProfile,
          blendBackgroundWithStage: true,
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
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
        artByPanel: {
          'stage-riser': riserArt,
          'stage-deck': deckArt,
        },
      };
    },
  },

  // 4. Lunar Rover Bay (Mid-stage / Foreground Parallel-Stage: Ribbed Hangar Arch & 6-Wheel Rover)
  {
    id: 'space-rover-vfold',
    world: 'space-station',
    name: { en: 'Lunar Rover Bay', de: 'Mondrover-Halle' },
    primitive: 'parallel-stage',
    allowedZones: ['mid-stage', 'foreground'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 42, heightMm: 30, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_ROVER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const D = sizeMm.depthMm;
      const cx = W * 0.5;
      const wheelRadius = round2(Math.min(2.1, W * 0.048));
      const wheelSpacing = W * 0.095;
      const wheelY = round2(H * 0.18);
      const wheels: ArtPrimitive[] = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((slot) => ({
        kind: 'circle' as const,
        cx: round2(cx + slot * wheelSpacing),
        cy: wheelY,
        r: wheelRadius,
        role: 'secondary' as const,
        stroke: 'major' as const,
        bwFill: 'white' as const,
      }));
      const riserArt: ArtPrimitive[] = [
        // Lunar dust bay floor pad
        {
          kind: 'rect',
          x: 2.0,
          y: 0.8,
          w: round2(W - 4.0),
          h: round2(H * 0.12),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Wide ribbed lunar hangar arch opening
        {
          kind: 'arch',
          cx: round2(cx),
          y: round2(H * 0.12),
          w: round2(W * 0.84),
          h: round2(H * 0.72),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Structural hangar arch rib seams
        {
          kind: 'polyline',
          points: [pt(W * 0.12, H * 0.52), pt(W * 0.88, H * 0.52)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(W * 0.18, H * 0.68), pt(W * 0.82, H * 0.68)],
          role: 'primary',
          stroke: 'detail',
        },
        // Shadow strip beneath coral hangar awning
        {
          kind: 'rect',
          x: round2(W * 0.08),
          y: round2(H * 0.76),
          w: round2(W * 0.84),
          h: round2(H * 0.07),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.26,
        },
        // Mission awning apricot header bar
        {
          kind: 'rect',
          x: round2(W * 0.06),
          y: round2(H * 0.82),
          w: round2(W * 0.88),
          h: round2(H * 0.13),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm rover headlight glow beam
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.26, H * 0.26),
            pt(cx + W * 0.4, H * 0.34),
            pt(cx + W * 0.4, H * 0.18),
          ],
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // 6-wheel lunar rover chassis parked inside hangar
        {
          kind: 'rect',
          x: round2(cx - W * 0.28),
          y: round2(H * 0.22),
          w: round2(W * 0.56),
          h: round2(H * 0.2),
          rx: 1.4,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Rover cabin canopy & sensor mast
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.42),
          w: round2(W * 0.28),
          h: round2(H * 0.16),
          rx: 1.2,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.09),
          y: round2(H * 0.45),
          w: round2(W * 0.18),
          h: round2(H * 0.1),
          rx: 0.8,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Rover telemetry antenna mast on top of cabin
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.04, H * 0.58), pt(cx - W * 0.04, H * 0.7)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.04),
          cy: round2(H * 0.71),
          r: 1.4,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // 6 chunky lunar rover wheels
        ...wheels,
      ];
      const deckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 3.0,
          y: 2.0,
          w: round2(W - 6.0),
          h: round2(Math.max(4.0, D - 4.0)),
          rx: 1.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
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
      const crestH = round2(Math.min(4.4, H * 0.2));
      const bevel = Math.min(W * 0.28, Math.max(crestH * 1.15, 4.5));
      const railL = round2(bevel + 1.0);
      const railR = round2(W - bevel - 1.0);
      const railSpan = Math.max(8, railR - railL);
      const portholeXs = [W * 0.24, W * 0.5, W * 0.76];
      const portholeR = round2(Math.min(3.1, H * 0.14));
      const rivetXs = [W * 0.12, W * 0.37, W * 0.63, W * 0.88];

      const art: ArtPrimitive[] = [
        // Lower pressurized walkway floor deck plate
        {
          kind: 'rect',
          x: 1.5,
          y: 1.0,
          w: round2(W - 3.0),
          h: 3.4,
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Non-slip metal catwalk tread ticks along lower deck
        ...[0.16, 0.28, 0.4, 0.52, 0.64, 0.76, 0.86].map(
          (f): ArtPrimitive => ({
            kind: 'polyline',
            points: [pt(W * f, 1.5), pt(W * f, 3.8)],
            role: 'trim',
            stroke: 'detail',
          }),
        ),
        // Upper safety-rail crest shadow along corridor roof
        {
          kind: 'rect',
          x: 2.0,
          y: round2(H - 5.4),
          w: round2(W - 4.0),
          h: 2.0,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.2,
          opacity: 0.26,
        },
        // Coral pressurized airlock upper collar beam
        {
          kind: 'rect',
          x: 1.5,
          y: round2(H - 4.0),
          w: round2(W - 3.0),
          h: 3.0,
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Raised catwalk safety handrail bar inside chamfer crest
        {
          kind: 'rect',
          x: railL,
          y: round2(H + crestH - 1.7),
          w: round2(railSpan),
          h: 1.2,
          rx: 0.5,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Diagonal safety rail truss struts along raised catwalk crest
        {
          kind: 'polyline',
          points: [
            pt(railL + 0.6, H - 0.8),
            pt(railL + railSpan * 0.25, H + crestH - 1.6),
            pt(railL + railSpan * 0.5, H - 0.8),
            pt(railL + railSpan * 0.75, H + crestH - 1.6),
            pt(railR - 0.6, H - 0.8),
          ],
          role: 'secondary',
          stroke: 'detail',
        },
        // Vertical bulkhead seam lines & panel rivets
        ...rivetXs.flatMap((rx): ArtPrimitive[] => [
          {
            kind: 'polyline',
            points: [pt(rx, 4.6), pt(rx, H - 4.2)],
            role: 'secondary',
            stroke: 'detail',
          },
          {
            kind: 'circle',
            cx: round2(rx),
            cy: round2(H * 0.34),
            r: 0.65,
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          },
          {
            kind: 'circle',
            cx: round2(rx),
            cy: round2(H * 0.68),
            r: 0.65,
            role: 'trim',
            stroke: 'detail',
            bwFill: 'white',
          },
        ]),
        // Mint airlock seal indicator lights flanking center bay
        {
          kind: 'rect',
          x: round2(W * 0.35),
          y: round2(H - 3.3),
          w: 2.8,
          h: 1.6,
          rx: 0.5,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(W * 0.65 - 2.8),
          y: round2(H - 3.3),
          w: 2.8,
          h: 1.6,
          rx: 0.5,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Three recessed circular pressurized corridor porthole windows with starlight glint
        ...portholeXs.flatMap((px): ArtPrimitive[] => [
          {
            kind: 'circle',
            cx: round2(px),
            cy: round2(H * 0.5),
            r: round2(portholeR + 1.0),
            role: 'secondary',
            stroke: 'major',
            bwFill: 'white',
          },
          {
            kind: 'circle',
            cx: round2(px),
            cy: round2(H * 0.5),
            r: portholeR,
            role: 'accent',
            stroke: 'major',
            bwFill: 'white',
          },
          {
            kind: 'circle',
            cx: round2(px - portholeR * 0.3),
            cy: round2(H * 0.5 + portholeR * 0.3),
            r: round2(portholeR * 0.28),
            role: 'trim',
            stroke: 'none',
            bwFill: 'white',
            opacity: 0.72,
          },
        ]),
      ];
      return {
        primitive: 'cross-bridge',
        topProfile: bridgeRailingCrest(W, H, crestH, 'chamfer'),
        artByPanel: {
          'cross-bridge': art,
        },
      };
    },
  },

  // 6. Star Beacon & Dish (Tier A Full Redraw — Mounted Child Compact V-Fold Topper)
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
      const s = Math.min(wingLen, ridgeLen) / 20;

      // Local tilted axis anchored at dish center (dish aims up-left/up-right neatly inside wing)
      const wpt = (u: number, v: number) => vFoldWingPt(wingLen, ridgeLen, beta, u, v);
      const dishC = wpt(0.37, 0.36);
      const tiltRad = (108 * Math.PI) / 180; // dish boresight pointing toward upper-left/ridge sky
      const ax = Math.cos(tiltRad);
      const ay = Math.sin(tiltRad);
      // Tangent along dish face width (perpendicular to boresight)
      const tx = -ay;
      const ty = ax;
      const dpt = (alongFace: number, alongAxis: number) =>
        pt(
          dishC.x + tx * alongFace * s + ax * alongAxis * s,
          dishC.y + ty * alongFace * s + ay * alongAxis * s,
        );

      // Parabolic dish back shell & front reflective rim ellipse
      const bowlBackPts = [
        dpt(-3.6, 0.1),
        dpt(-2.5, -1.6),
        dpt(0, -2.2),
        dpt(2.5, -1.6),
        dpt(3.6, 0.1),
        dpt(2.2, 1.0),
        dpt(0, 1.3),
        dpt(-2.2, 1.0),
      ];
      const bowlFacePts = [
        dpt(-3.3, 0.15),
        dpt(-2.3, -0.75),
        dpt(0, -1.05),
        dpt(2.3, -0.75),
        dpt(3.3, 0.15),
        dpt(2.3, 0.95),
        dpt(0, 1.2),
        dpt(-2.3, 0.95),
      ];
      const bowlInnerRibPts = [
        dpt(-2.0, 0.1),
        dpt(-1.1, -0.45),
        dpt(0, -0.6),
        dpt(1.1, -0.45),
        dpt(2.0, 0.1),
        dpt(1.1, 0.65),
        dpt(0, 0.8),
        dpt(-1.1, 0.65),
      ];
      const bowlSheenPts = [
        dpt(-2.4, 0.25),
        dpt(0.4, 0.0),
        dpt(2.1, 0.55),
        dpt(0, 1.05),
        dpt(-1.8, 0.8),
      ];

      const gimbalPt = wpt(0.44, 0.19);
      const feedTip = dpt(0, 2.75);

      // Helper for wireless signal arcs centered at feedTip along boresight
      const signalArc = (radius: number): ArtPrimitive => ({
        kind: 'polyline',
        points: [-0.85, -0.42, 0, 0.42, 0.85].map((ang) => {
          const a = tiltRad + ang * 0.62;
          return pt(feedTip.x + Math.cos(a) * radius * s, feedTip.y + Math.sin(a) * radius * s);
        }),
        role: 'foliage',
        stroke: 'detail',
        smooth: true,
      });

      const wingArt: ArtPrimitive[] = [
        // Soft ground contact shadow beneath gimbal pedestal (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(wpt(0.48, 0.08).x, wpt(0.48, 0.08).y, 3.2 * s, 0.75 * s, 10),
          role: 'primary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.22,
          opacity: 0.26,
          smooth: true,
        },
        // Left solar wing panel with 2x2 photovoltaic grid cells
        {
          kind: 'poly',
          points: [
            wpt(0.14, 0.16),
            wpt(0.32, 0.14),
            wpt(0.28, 0.28),
            wpt(0.11, 0.3),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [wpt(0.23, 0.15), wpt(0.195, 0.29)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [wpt(0.125, 0.23), wpt(0.3, 0.21)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Right solar wing panel with 2x2 photovoltaic grid cells
        {
          kind: 'poly',
          points: [
            wpt(0.56, 0.12),
            wpt(0.76, 0.1),
            wpt(0.68, 0.23),
            wpt(0.51, 0.24),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [wpt(0.66, 0.11), wpt(0.595, 0.235)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [wpt(0.535, 0.18), wpt(0.72, 0.165)],
          role: 'secondary',
          stroke: 'detail',
        },
        // Solar wing boom struts linking wings to gimbal hub
        {
          kind: 'polyline',
          points: [wpt(0.3, 0.2), gimbalPt, wpt(0.54, 0.18)],
          role: 'trim',
          stroke: 'major',
        },
        // Articulated gimbal pedestal base & yoke mount
        {
          kind: 'poly',
          points: [
            wpt(0.37, 0.06),
            wpt(0.59, 0.06),
            wpt(0.53, 0.15),
            wpt(0.41, 0.15),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [wpt(0.43, 0.15), gimbalPt, dpt(0, -1.6)],
          role: 'roof',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: gimbalPt.x,
          cy: gimbalPt.y,
          r: round2(1.05 * s),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Parabolic satellite dish back housing shell
        {
          kind: 'poly',
          points: bowlBackPts,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Concave silver reflector dish bowl face
        {
          kind: 'poly',
          points: bowlFacePts,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Sunlit metallic reflector sheen (B&W-safe)
        {
          kind: 'poly',
          points: bowlSheenPts,
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.42,
          smooth: true,
        },
        // Concentric reflector dish ring & radial ribs
        {
          kind: 'poly',
          points: bowlInnerRibPts,
          role: 'trim',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [dpt(-3.1, 0.15), dpt(3.1, 0.15)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [dpt(0, -0.95), dpt(0, 1.15)],
          role: 'primary',
          stroke: 'detail',
        },
        // Central reflector feed socket
        {
          kind: 'circle',
          cx: dishC.x,
          cy: dishC.y,
          r: round2(0.72 * s),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Tripod feed-horn receiver struts converging from dish rim
        {
          kind: 'polyline',
          points: [dpt(-2.5, 0.2), feedTip],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [dpt(2.5, 0.2), feedTip],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [dpt(0, -0.75), feedTip],
          role: 'trim',
          stroke: 'detail',
        },
        // Soft telemetry beacon glow around feed-horn tip (B&W-safe)
        {
          kind: 'circle',
          cx: feedTip.x,
          cy: feedTip.y,
          r: round2(2.1 * s),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.34,
        },
        // Feed-horn receiver tip orb
        {
          kind: 'circle',
          cx: feedTip.x,
          cy: feedTip.y,
          r: round2(0.95 * s),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Three radiating wireless radio signal wave arcs
        signalArc(1.85),
        signalArc(2.95),
        signalArc(4.05),
        // Distant twinkling beacon star in upper sky corner
        {
          kind: 'poly',
          points: starPolygon(wpt(0.16, 0.67).x, wpt(0.16, 0.67).y, 1.45 * s, 0.65 * s),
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
      const cx = W * 0.5;
      const headR = round2(Math.min(W * 0.25, H * 0.195));
      const headY = round2(H * 0.72);
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Split puffy spacesuit legs & space boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.15),
          w: round2(W * 0.17),
          h: round2(H * 0.14),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.15),
          w: round2(W * 0.17),
          h: round2(H * 0.14),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.09),
          w: round2(W * 0.19),
          h: round2(H * 0.08),
          rx: 1.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.19),
          h: round2(H * 0.08),
          rx: 1.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left puffy spacesuit arm & glove waving happily
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.49),
            pt(cx - W * 0.36, H * 0.56),
            pt(cx - W * 0.39, H * 0.48),
            pt(cx - W * 0.22, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.36),
          cy: round2(H * 0.53),
          r: round2(W * 0.062),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mini mission flag held cleanly by right spacesuit glove
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.34, H * 0.28), pt(cx + W * 0.34, H * 0.63)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.18),
          y: round2(H * 0.54),
          w: round2(W * 0.16),
          h: round2(H * 0.1),
          rx: 0.7,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.26, H * 0.59, W * 0.04, W * 0.018),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Right puffy spacesuit arm & glove gripping mini flag
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.48),
            pt(cx + W * 0.35, H * 0.44),
            pt(cx + W * 0.34, H * 0.34),
            pt(cx + W * 0.21, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.34),
          cy: round2(H * 0.39),
          r: round2(W * 0.062),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Puffy astronaut spacesuit torso
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.25),
          w: round2(W * 0.48),
          h: round2(H * 0.29),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Chest hoses curving from control pad to shoulders
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.15, H * 0.49), pt(cx - W * 0.18, H * 0.4), pt(cx - W * 0.12, H * 0.35)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.15, H * 0.49), pt(cx + W * 0.18, H * 0.4), pt(cx + W * 0.12, H * 0.35)],
          role: 'secondary',
          stroke: 'detail',
          smooth: true,
        },
        // Mission chest control pad with star badge & buttons
        {
          kind: 'rect',
          x: round2(cx - W * 0.15),
          y: round2(H * 0.31),
          w: round2(W * 0.3),
          h: round2(H * 0.16),
          rx: 1.1,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx - W * 0.05, H * 0.39, W * 0.062, W * 0.028),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.08),
          cy: round2(H * 0.42),
          r: round2(W * 0.028),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.08),
          cy: round2(H * 0.35),
          r: round2(W * 0.028),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Waist utility belt
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.25),
          w: round2(W * 0.48),
          h: round2(H * 0.045),
          rx: 0.7,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Helmet neck collar ring
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.51),
          w: round2(W * 0.38),
          h: round2(H * 0.05),
          rx: 0.9,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Helmet radio antenna safely inside top bridge
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.86), pt(cx - W * 0.16, H * 0.94)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.16),
          cy: round2(H * 0.94),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Big round astronaut helmet
        {
          kind: 'circle',
          cx: round2(cx),
          cy: headY,
          r: headR,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Wide sky-blue visor bezel framing smiling astronaut face (fixedHex warm skin!)
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY, W * 0.19, H * 0.13, 12),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, headY - H * 0.005, W * 0.165, H * 0.11, 12),
          role: 'trim',
          fixedHex: SKIN_CARAMEL,
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Expressive smiling face inside helmet visor
        ...characterFacePrimitives(cx, headY - H * 0.005, W * 0.145, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'round',
        }),
        // Crisp sunlit visor reflection sheen (omitted in B&W Coloring-Page)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.08, H * 0.78, W * 0.075, H * 0.028, 10),
          role: 'trim',
          fixedHex: '#fffdf9',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.65,
          smooth: true,
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Split back legs & boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.15),
          w: round2(W * 0.17),
          h: round2(H * 0.14),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.15),
          w: round2(W * 0.17),
          h: round2(H * 0.14),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.09),
          w: round2(W * 0.19),
          h: round2(H * 0.08),
          rx: 1.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.19),
          h: round2(H * 0.08),
          rx: 1.0,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mirrored back arms
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.49),
            pt(cx + W * 0.36, H * 0.56),
            pt(cx + W * 0.39, H * 0.48),
            pt(cx + W * 0.22, H * 0.39),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.48),
            pt(cx - W * 0.35, H * 0.44),
            pt(cx - W * 0.34, H * 0.34),
            pt(cx - W * 0.21, H * 0.36),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Detailed life-support jetpack backpack with twin tanks & thrusters
        {
          kind: 'rect',
          x: round2(cx - W * 0.24),
          y: round2(H * 0.25),
          w: round2(W * 0.48),
          h: round2(H * 0.29),
          rx: 2.0,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.3),
          w: round2(W * 0.16),
          h: round2(H * 0.2),
          rx: 1.4,
          role: 'primary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.03),
          y: round2(H * 0.3),
          w: round2(W * 0.16),
          h: round2(H * 0.2),
          rx: 1.4,
          role: 'primary',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.37),
          w: round2(W * 0.42),
          h: round2(H * 0.055),
          rx: 0.7,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.21),
          w: round2(W * 0.1),
          h: round2(H * 0.055),
          rx: 0.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.21),
          w: round2(W * 0.1),
          h: round2(H * 0.055),
          rx: 0.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Helmet radio antenna & back of helmet with coral stripe
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.14, H * 0.86), pt(cx + W * 0.16, H * 0.94)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.16),
          cy: round2(H * 0.94),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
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
          kind: 'rect',
          x: round2(cx - W * 0.05),
          y: round2(H * 0.56),
          w: round2(W * 0.1),
          h: round2(H * 0.32),
          rx: 0.8,
          role: 'roof',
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
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge, {
        shoulderRatio: 0.92,
        waistRatio: 0.9,
      });

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Sturdy wheeled/booted robot legs & treads
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.14),
          w: round2(W * 0.12),
          h: round2(H * 0.1),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.08),
          y: round2(H * 0.14),
          w: round2(W * 0.12),
          h: round2(H * 0.1),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.09),
          w: round2(W * 0.2),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.2),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.15),
          cy: round2(H * 0.13),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.15),
          cy: round2(H * 0.13),
          r: round2(W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Articulated left accordion arm & C-clamp waving happily
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.23, H * 0.45),
            pt(cx - W * 0.36, H * 0.51),
            pt(cx - W * 0.38, H * 0.43),
            pt(cx - W * 0.25, H * 0.37),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.3, H * 0.48), pt(cx - W * 0.32, H * 0.4)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.37, H * 0.53),
            pt(cx - W * 0.41, H * 0.58),
            pt(cx - W * 0.34, H * 0.56),
            pt(cx - W * 0.32, H * 0.51),
            pt(cx - W * 0.39, H * 0.48),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Articulated right accordion arm & C-clamp
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.23, H * 0.45),
            pt(cx + W * 0.37, H * 0.4),
            pt(cx + W * 0.35, H * 0.31),
            pt(cx + W * 0.23, H * 0.36),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.3, H * 0.42), pt(cx + W * 0.29, H * 0.34)],
          role: 'primary',
          stroke: 'detail',
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.34, H * 0.33),
            pt(cx + W * 0.4, H * 0.32),
            pt(cx + W * 0.38, H * 0.25),
            pt(cx + W * 0.33, H * 0.29),
            pt(cx + W * 0.3, H * 0.26),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sturdy rounded robot chassis
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.21),
          w: round2(W * 0.52),
          h: round2(H * 0.31),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Friendly chest display panel with battery bar & cheerful buttons
        {
          kind: 'rect',
          x: round2(cx - W * 0.19),
          y: round2(H * 0.26),
          w: round2(W * 0.38),
          h: round2(H * 0.21),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.37),
          w: round2(W * 0.28),
          h: round2(H * 0.06),
          rx: 0.7,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.09),
          cy: round2(H * 0.31),
          r: round2(W * 0.034),
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.31),
          r: round2(W * 0.034),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.09),
          cy: round2(H * 0.31),
          r: round2(W * 0.034),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Neck strut & antenna mast + glowing coral beacon
        {
          kind: 'rect',
          x: round2(cx - W * 0.09),
          y: round2(H * 0.51),
          w: round2(W * 0.18),
          h: round2(H * 0.06),
          rx: 0.7,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.83), pt(cx, H * 0.91)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: round2(W * 0.09),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.3,
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: round2(W * 0.06),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Side ear-bolt dials
        {
          kind: 'rect',
          x: round2(cx - W * 0.32),
          y: round2(H * 0.66),
          w: round2(W * 0.08),
          h: round2(H * 0.09),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.24),
          y: round2(H * 0.66),
          w: round2(W * 0.08),
          h: round2(H * 0.09),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Cute wide rounded robot head
        {
          kind: 'rect',
          x: round2(cx - W * 0.27),
          y: round2(H * 0.56),
          w: round2(W * 0.54),
          h: round2(H * 0.28),
          rx: 2.6,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glowing golden eye halos (omitted in B&W Coloring-Page)
        {
          kind: 'circle',
          cx: round2(cx - W * 0.095),
          cy: round2(H * 0.72),
          r: round2(W * 0.095),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.36,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.095),
          cy: round2(H * 0.72),
          r: round2(W * 0.095),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.36,
        },
        // Pupiled sparkling glowing eyes with catchlights & cheerful smile
        ...characterFacePrimitives(cx, H * 0.69, W * 0.22, {
          eyeRole: 'secondary',
          scleraRole: 'accent',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'wide',
          eyeSpacingRatio: 0.43,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Back wheeled/booted feet
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.09),
          w: round2(W * 0.2),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.09),
          w: round2(W * 0.2),
          h: round2(H * 0.08),
          rx: 1.4,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mirrored back accordion arms
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.23, H * 0.45),
            pt(cx + W * 0.36, H * 0.51),
            pt(cx + W * 0.38, H * 0.43),
            pt(cx + W * 0.25, H * 0.37),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.23, H * 0.45),
            pt(cx - W * 0.37, H * 0.4),
            pt(cx - W * 0.35, H * 0.31),
            pt(cx - W * 0.23, H * 0.36),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Back chassis & detailed rechargeable battery pack
        {
          kind: 'rect',
          x: round2(cx - W * 0.26),
          y: round2(H * 0.21),
          w: round2(W * 0.52),
          h: round2(H * 0.31),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.25),
          w: round2(W * 0.34),
          h: round2(H * 0.23),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.12),
          y: round2(H * 0.4),
          w: round2(W * 0.24),
          h: round2(H * 0.045),
          rx: 0.6,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.12),
          y: round2(H * 0.34),
          w: round2(W * 0.24),
          h: round2(H * 0.045),
          rx: 0.6,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.12),
          y: round2(H * 0.28),
          w: round2(W * 0.24),
          h: round2(H * 0.045),
          rx: 0.6,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Full robot head back, ear dials, vents & antenna beacon
        {
          kind: 'polyline',
          points: [pt(cx, H * 0.83), pt(cx, H * 0.91)],
          role: 'secondary',
          stroke: 'major',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.92),
          r: round2(W * 0.06),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.32),
          y: round2(H * 0.66),
          w: round2(W * 0.08),
          h: round2(H * 0.09),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.24),
          y: round2(H * 0.66),
          w: round2(W * 0.08),
          h: round2(H * 0.09),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.27),
          y: round2(H * 0.56),
          w: round2(W * 0.54),
          h: round2(H * 0.28),
          rx: 2.6,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.74), pt(cx + W * 0.14, H * 0.74)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.68), pt(cx + W * 0.14, H * 0.68)],
          role: 'secondary',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.14, H * 0.62), pt(cx + W * 0.14, H * 0.62)],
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

  // 10. Heavy Rocket & Gantry (Tall 2-Story Tiered-Stage Launch Complex)
  {
    id: 'space-launch-tower',
    world: 'space-station',
    name: { en: 'Heavy Rocket & Gantry', de: 'Große Weltraumrakete' },
    primitive: 'tiered-stage',
    allowedZones: ['backdrop-spine', 'mid-stage'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 46, heightMm: 47, depthMm: 20 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_LAUNCH_TOWER_PALETTE,
    buildProfile: (sizeMm) => {
      const w1 = sizeMm.widthMm;
      const hTotal = sizeMm.heightMm;
      const d1 = sizeMm.depthMm;
      const ratio = 22 / 47;
      const h1 = round2(Math.max(15, Math.min(hTotal - 14, hTotal * ratio)));
      const h2 = round2(Math.max(14, hTotal - h1));
      const sx = w1 / 46;
      const w2 = round2(Math.min(w1, Math.max(14, 24 * sx)));
      const d2 = 8.0;
      const launchUpperProfile = taperedShoulderProfile(w2, h2, 0.72, 0.72);
      const cx1 = w1 * 0.5;
      const cx2 = w2 * 0.5;

      const lowerRiserArt: ArtPrimitive[] = [
        // Heavy reinforced launch bunker walls
        {
          kind: 'poly',
          points: [
            pt(1.5, 0.8),
            pt(w1 - 1.5, 0.8),
            pt(w1 - 4.0, h1 * 0.88),
            pt(4.0, h1 * 0.88),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Bunker blast-pit arch opening
        {
          kind: 'arch',
          cx: round2(cx1),
          y: 0.8,
          w: round2(w1 * 0.44),
          h: round2(h1 * 0.62),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm booster ignition glow inside blast pit
        {
          kind: 'poly',
          points: ovalPolygon(cx1, h1 * 0.24, w1 * 0.19, h1 * 0.18, 10),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
          smooth: true,
        },
        // First-stage rocket core & twin side boosters
        {
          kind: 'rect',
          x: round2(cx1 - w1 * 0.14),
          y: round2(h1 * 0.28),
          w: round2(w1 * 0.28),
          h: round2(h1 * 0.66),
          rx: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Coral stabilizer fins on heavy lower stage
        {
          kind: 'poly',
          points: [
            pt(cx1 - w1 * 0.14, h1 * 0.6),
            pt(cx1 - w1 * 0.24, h1 * 0.28),
            pt(cx1 - w1 * 0.14, h1 * 0.28),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx1 + w1 * 0.14, h1 * 0.6),
            pt(cx1 + w1 * 0.24, h1 * 0.28),
            pt(cx1 + w1 * 0.14, h1 * 0.28),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Thruster exhaust bell
        {
          kind: 'poly',
          points: [
            pt(cx1 - w1 * 0.09, h1 * 0.28),
            pt(cx1 + w1 * 0.09, h1 * 0.28),
            pt(cx1 + w1 * 0.12, h1 * 0.12),
            pt(cx1 - w1 * 0.12, h1 * 0.12),
          ],
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Left & right bunker control observation windows
        {
          kind: 'rect',
          x: round2(w1 * 0.1),
          y: round2(h1 * 0.38),
          w: round2(w1 * 0.14),
          h: round2(h1 * 0.24),
          rx: 0.8,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(w1 * 0.76),
          y: round2(h1 * 0.38),
          w: round2(w1 * 0.14),
          h: round2(h1 * 0.24),
          rx: 0.8,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Upper bunker platform safety rim
        {
          kind: 'rect',
          x: 2.5,
          y: round2(h1 * 0.84),
          w: round2(w1 - 5.0),
          h: round2(h1 * 0.12),
          rx: 0.6,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
      ];

      const lowerDeckArt: ArtPrimitive[] = [
        {
          kind: 'rect',
          x: 3.0,
          y: 2.0,
          w: round2(w1 - 6.0),
          h: round2(Math.max(4.0, d1 - 4.0)),
          rx: 1.2,
          role: 'secondary',
          stroke: 'detail',
          bwFill: 'white',
        },
      ];

      const ncBaseY = round2(h2 * 0.68);
      const ncApexY = round2(h2 - 0.5);
      const ncHalfW = w2 * 0.24;
      const ncHwAt = (y: number): number =>
        ncHalfW * (1 - Math.min(1, Math.max(0, (y - ncBaseY) / Math.max(1, ncApexY - ncBaseY))));
      const ncHiY0 = h2 * 0.7;
      const ncHiY1 = h2 * 0.92;

      const upperRiserArt: ArtPrimitive[] = [
        // Left & right vertical steel gantry truss towers
        {
          kind: 'rect',
          x: 1.4,
          y: 0.8,
          w: round2(w2 * 0.17),
          h: round2(h2 * 0.72),
          rx: 0.5,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(w2 - 1.4 - w2 * 0.17),
          y: 0.8,
          w: round2(w2 * 0.17),
          h: round2(h2 * 0.72),
          rx: 0.5,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Gantry diagonal steel cross-bracing
        {
          kind: 'polyline',
          points: [pt(1.4, h2 * 0.18), pt(1.4 + w2 * 0.17, h2 * 0.4), pt(1.4, h2 * 0.62)],
          role: 'trim',
          stroke: 'detail',
        },
        {
          kind: 'polyline',
          points: [
            pt(w2 - 1.4, h2 * 0.18),
            pt(w2 - 1.4 - w2 * 0.17, h2 * 0.4),
            pt(w2 - 1.4, h2 * 0.62),
          ],
          role: 'trim',
          stroke: 'detail',
        },
        // Central white rocket capsule body up to nosecone base
        {
          kind: 'rect',
          x: round2(cx2 - ncHalfW),
          y: 0.8,
          w: round2(w2 * 0.48),
          h: round2(ncBaseY - 0.8),
          rx: 1.0,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Right-edge cylindrical capsule shading
        {
          kind: 'rect',
          x: round2(cx2 + w2 * 0.08),
          y: 1.2,
          w: round2(w2 * 0.14),
          h: round2(h2 * 0.64 - 1.2),
          rx: 0.6,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.26,
        },
        // Mint status collar ring
        {
          kind: 'rect',
          x: round2(cx2 - ncHalfW),
          y: round2(h2 * 0.26),
          w: round2(w2 * 0.48),
          h: round2(h2 * 0.08),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Warm glow halo behind crew capsule porthole
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.5),
          r: round2(Math.min(3.8, w2 * 0.16)),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.34,
        },
        // Crew capsule viewport porthole
        {
          kind: 'circle',
          cx: round2(cx2),
          cy: round2(h2 * 0.5),
          r: round2(Math.min(2.6, w2 * 0.11)),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mission star emblem near lower stage fairing
        {
          kind: 'poly',
          points: starPolygon(cx2, h2 * 0.14, 1.8, 0.82),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // True pointed coral rocket nose cone crowning the upper capsule
        {
          kind: 'poly',
          points: [
            pt(cx2 - ncHalfW, ncBaseY),
            pt(cx2, ncApexY),
            pt(cx2 + ncHalfW, ncBaseY),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Sunlit highlight strictly inside left nose cone slope
        {
          kind: 'poly',
          points: [
            pt(cx2 - ncHwAt(ncHiY0) * 0.82, ncHiY0),
            pt(cx2 - ncHwAt(ncHiY0) * 0.28, ncHiY0),
            pt(cx2 - ncHwAt(ncHiY1) * 0.28, ncHiY1),
            pt(cx2 - ncHwAt(ncHiY1) * 0.82, ncHiY1),
          ],
          role: 'roof',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.22,
          opacity: 0.36,
        },
      ];

      const upperDeckArt: ArtPrimitive[] = [];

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
          ...launchUpperProfile,
          blendBackgroundWithStage: true,
          artByPanel: {
            'stage-riser': upperRiserArt,
            'stage-deck': upperDeckArt,
          },
        },
      };
    },
  },

  // 11. Friendly Alien (Core Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'space-alien-standee',
    world: 'space-station',
    name: { en: 'Friendly Alien', de: 'Lieber Außerirdischer' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 32, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_ALIEN_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Cozy lavender space boots
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.14, H * 0.11, W * 0.1, H * 0.048, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.14, H * 0.11, W * 0.1, H * 0.048, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly waving right arm & relaxed left arm
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.41),
            pt(cx + W * 0.35, H * 0.54),
            pt(cx + W * 0.39, H * 0.49),
            pt(cx + W * 0.24, H * 0.34),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.36),
          cy: round2(H * 0.53),
          r: round2(W * 0.055),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.27, H * 0.34, W * 0.065, H * 0.1, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.28),
          cy: round2(H * 0.25),
          r: round2(W * 0.052),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Starlit flared alien tunic
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.14),
            pt(cx + W * 0.25, H * 0.14),
            pt(cx + W * 0.21, H * 0.47),
            pt(cx - W * 0.21, H * 0.47),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Soft tunic hem shade wash (B&W-safe)
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.15),
          w: round2(W * 0.44),
          h: round2(H * 0.07),
          rx: 0.8,
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: -0.18,
          opacity: 0.28,
        },
        // Cosmic belt & rosy tunic collar
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.25),
          w: round2(W * 0.44),
          h: round2(H * 0.06),
          rx: 0.8,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.47, W * 0.18, H * 0.04, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Golden chest star emblem
        {
          kind: 'poly',
          points: starPolygon(cx, H * 0.37, W * 0.095, W * 0.044),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Twin curved antennae framed safely inside warm cream halo
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.78), pt(cx - W * 0.15, H * 0.85), pt(cx - W * 0.17, H * 0.89)],
          role: 'primary',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.1, H * 0.78), pt(cx + W * 0.15, H * 0.85), pt(cx + W * 0.17, H * 0.89)],
          role: 'primary',
          stroke: 'major',
          smooth: true,
        },
        // Soft golden glows behind antenna orbs (B&W-safe)
        {
          kind: 'circle',
          cx: round2(cx - W * 0.17),
          cy: round2(H * 0.89),
          r: round2(W * 0.08),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.17),
          cy: round2(H * 0.89),
          r: round2(W * 0.08),
          role: 'accent',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.18,
          opacity: 0.32,
        },
        // Twin golden antenna orbs
        {
          kind: 'circle',
          cx: round2(cx - W * 0.17),
          cy: round2(H * 0.89),
          r: round2(W * 0.052),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.17),
          cy: round2(H * 0.89),
          r: round2(W * 0.052),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Plump pastel-mint alien head
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.65, W * 0.25, H * 0.16, 14),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Expressive 3-eyed friendly alien face
        ...characterFacePrimitives(cx, H * 0.64, W * 0.185, {
          eyeCount: 3,
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'open',
          eyeStyle: 'round',
          eyeSpacingRatio: 0.44,
          eyeYOffsetRatio: 0.1,
          showCheeks: true,
          showSparkle: true,
        }),
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Boots back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.14, H * 0.11, W * 0.1, H * 0.048, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.14, H * 0.11, W * 0.1, H * 0.048, 10),
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Arms back (mirrored waving arm on left)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.41),
            pt(cx - W * 0.35, H * 0.54),
            pt(cx - W * 0.39, H * 0.49),
            pt(cx - W * 0.24, H * 0.34),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.27, H * 0.34, W * 0.065, H * 0.1, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Star tunic back with cute cosmic capelet
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.25, H * 0.14),
            pt(cx + W * 0.25, H * 0.14),
            pt(cx + W * 0.21, H * 0.47),
            pt(cx - W * 0.21, H * 0.47),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.22),
          y: round2(H * 0.25),
          w: round2(W * 0.44),
          h: round2(H * 0.06),
          rx: 0.8,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.18, H * 0.47),
            pt(cx + W * 0.18, H * 0.47),
            pt(cx + W * 0.22, H * 0.27),
            pt(cx, H * 0.22),
            pt(cx - W * 0.22, H * 0.27),
          ],
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: starPolygon(cx, H * 0.36, W * 0.08, W * 0.036),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Antennae back
        {
          kind: 'polyline',
          points: [pt(cx - W * 0.1, H * 0.78), pt(cx - W * 0.15, H * 0.85), pt(cx - W * 0.17, H * 0.89)],
          role: 'primary',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'polyline',
          points: [pt(cx + W * 0.1, H * 0.78), pt(cx + W * 0.15, H * 0.85), pt(cx + W * 0.17, H * 0.89)],
          role: 'primary',
          stroke: 'major',
          smooth: true,
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.17),
          cy: round2(H * 0.89),
          r: round2(W * 0.052),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.17),
          cy: round2(H * 0.89),
          r: round2(W * 0.052),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Head back
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.65, W * 0.25, H * 0.16, 14),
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

  // 12. Astro Pup (Core Standee +2 — Closed-Base A-Frame Standee)
  {
    id: 'space-dog-standee',
    world: 'space-station',
    name: { en: 'Astro Pup', de: 'Weltraumhund' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 31, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_DOG_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Puffy doggy space boots at base
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.12, W * 0.11, H * 0.055, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.12, W * 0.11, H * 0.055, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Puffy astronaut pup spacesuit torso
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.28, H * 0.2, 14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Short puffy spacesuit arms connected cleanly to front suit paws
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.2, H * 0.44),
            pt(cx - W * 0.33, H * 0.42),
            pt(cx - W * 0.34, H * 0.33),
            pt(cx - W * 0.22, H * 0.34),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: [
            pt(cx + W * 0.2, H * 0.44),
            pt(cx + W * 0.33, H * 0.42),
            pt(cx + W * 0.34, H * 0.33),
            pt(cx + W * 0.22, H * 0.34),
          ],
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Cute front suit paws attached at arm cuffs
        {
          kind: 'circle',
          cx: round2(cx - W * 0.31),
          cy: round2(H * 0.35),
          r: round2(W * 0.068),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.31),
          cy: round2(H * 0.35),
          r: round2(W * 0.068),
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        // Chest paw-print mission patch
        {
          kind: 'rect',
          x: round2(cx - W * 0.14),
          y: round2(H * 0.24),
          w: round2(W * 0.28),
          h: round2(H * 0.18),
          rx: 1.4,
          role: 'trim',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.31),
          r: round2(W * 0.052),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.065),
          cy: round2(H * 0.375),
          r: round2(W * 0.026),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.39),
          r: round2(W * 0.026),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.065),
          cy: round2(H * 0.375),
          r: round2(W * 0.026),
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Coral space collar ring & golden star tag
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
          r: round2(W * 0.055),
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Translucent round glass bubble space helmet
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.7),
          r: round2(W * 0.285),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Soft glass dome tint sheen inside helmet (B&W-safe)
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.7),
          r: round2(W * 0.255),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          opacity: 0.65,
        },
        // Floppy honey-biscuit puppy ears inside bubble helmet
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.18, H * 0.69, W * 0.065, H * 0.1, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.1,
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.18, H * 0.69, W * 0.065, H * 0.1, 10),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          shade: -0.1,
          smooth: true,
        },
        // Cute round puppy head inside bubble helmet
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.69),
          r: round2(W * 0.185),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Expressive puppy face with snout & sparkly eyes (locked high contrast!)
        ...characterFacePrimitives(cx, H * 0.69, W * 0.165, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          snoutRole: 'trim',
          snoutHex: '#faf4ea',
          mouthStyle: 'snout',
          eyeStyle: 'round',
          showCheeks: true,
          showSparkle: true,
        }),
        // Glass bubble helmet curved highlight glint (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.12, H * 0.82, W * 0.08, H * 0.032, 10),
          role: 'trim',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.2,
          opacity: 0.75,
          smooth: true,
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Boots back
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.17, H * 0.12, W * 0.11, H * 0.055, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.17, H * 0.12, W * 0.11, H * 0.055, 10),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Spacesuit back torso
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.33, W * 0.28, H * 0.2, 14),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Wagging puppy tail curving out from suit back
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.04, H * 0.18),
            pt(cx + W * 0.14, H * 0.24),
            pt(cx + W * 0.24, H * 0.32),
            pt(cx + W * 0.16, H * 0.35),
            pt(cx + W * 0.05, H * 0.27),
            pt(cx - W * 0.05, H * 0.23),
          ],
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Mini twin-tank oxygen jetpack on back
        {
          kind: 'rect',
          x: round2(cx - W * 0.18),
          y: round2(H * 0.26),
          w: round2(W * 0.16),
          h: round2(H * 0.22),
          rx: 1.6,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.02),
          y: round2(H * 0.26),
          w: round2(W * 0.16),
          h: round2(H * 0.22),
          rx: 1.6,
          role: 'foliage',
          stroke: 'major',
          bwFill: 'white',
        },
        // Coral jetpack harness strap & golden thruster nozzles
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.34),
          w: round2(W * 0.42),
          h: round2(H * 0.055),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.1),
          cy: round2(H * 0.25),
          r: round2(W * 0.04),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.1),
          cy: round2(H * 0.25),
          r: round2(W * 0.04),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Collar & bubble helmet back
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
          cy: round2(H * 0.7),
          r: round2(W * 0.285),
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.69),
          r: round2(W * 0.185),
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

  // 13. Mission Captain (Bonus Standee +1 — Closed-Base A-Frame Standee)
  {
    id: 'space-commander-standee',
    world: 'space-station',
    name: { en: 'Mission Captain', de: 'Kommandant' },
    primitive: 'standee',
    allowedZones: ['floor-standee'],
    canHostChildren: false,
    nominalSizeMm: { widthMm: 28, heightMm: 33, depthMm: 14 },
    safeScaleRange: [0.85, 1.15],
    defaultPalette: SPACE_COMMANDER_PALETTE,
    buildProfile: (sizeMm) => {
      const W = sizeMm.widthMm;
      const H = sizeMm.heightMm;
      const topBridge = round2(Math.max(12.2, W * 0.58));
      const cx = W * 0.5;
      const backing = standeeStickerBacking(W, H, topBridge);

      const frontArt: ArtPrimitive[] = [
        ...backing,
        // Armored captain space boots
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.07),
          w: round2(W * 0.18),
          h: round2(H * 0.11),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.07),
          w: round2(W * 0.18),
          h: round2(H * 0.11),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Captain spacesuit split legs & torso
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.16),
          w: round2(W * 0.18),
          h: round2(H * 0.12),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.16),
          w: round2(W * 0.18),
          h: round2(H * 0.12),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.24),
          w: round2(W * 0.5),
          h: round2(H * 0.29),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Commander shoulder pauldrons with coral rank stripes
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.27, H * 0.45, W * 0.095, H * 0.065, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        {
          kind: 'poly',
          points: ovalPolygon(cx + W * 0.27, H * 0.45, W * 0.095, H * 0.065, 10),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Confident arms & distinct gloved hands
        {
          kind: 'rect',
          x: round2(cx - W * 0.34),
          y: round2(H * 0.28),
          w: round2(W * 0.11),
          h: round2(H * 0.16),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx - W * 0.285),
          cy: round2(H * 0.255),
          r: round2(W * 0.06),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.23),
          y: round2(H * 0.28),
          w: round2(W * 0.11),
          h: round2(H * 0.16),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'circle',
          cx: round2(cx + W * 0.285),
          cy: round2(H * 0.255),
          r: round2(W * 0.06),
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Utility belt & golden buckle
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.22),
          w: round2(W * 0.5),
          h: round2(H * 0.065),
          rx: 0.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.07),
          y: round2(H * 0.225),
          w: round2(W * 0.14),
          h: round2(H * 0.055),
          rx: 0.6,
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Chest mission control console with mint readout & golden mission patch
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.31),
          w: round2(W * 0.34),
          h: round2(H * 0.17),
          rx: 1.2,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.12),
          y: round2(H * 0.34),
          w: round2(W * 0.13),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'poly',
          points: starPolygon(cx + W * 0.07, H * 0.4, W * 0.065, W * 0.03),
          role: 'accent',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Coral commander helmet neck ring
        {
          kind: 'rect',
          x: round2(cx - W * 0.2),
          y: round2(H * 0.5),
          w: round2(W * 0.4),
          h: round2(H * 0.055),
          rx: 1.0,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Round commander helmet shell with golden crest band
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.265),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.05),
          y: round2(H * 0.85),
          w: round2(W * 0.1),
          h: round2(H * 0.08),
          rx: 0.8,
          role: 'roof',
          stroke: 'major',
          bwFill: 'white',
        },
        // Open clear helmet visor window framing captain's warm skin face (fixedHex!)
        {
          kind: 'poly',
          points: ovalPolygon(cx, H * 0.71, W * 0.19, H * 0.13, 12),
          role: 'trim',
          fixedHex: SKIN_PEACH,
          stroke: 'major',
          bwFill: 'white',
          smooth: true,
        },
        // Neat chestnut hair bangs peeking inside top of visor (fixedHex!)
        {
          kind: 'poly',
          points: [
            pt(cx - W * 0.16, H * 0.75),
            pt(cx - W * 0.04, H * 0.79),
            pt(cx + W * 0.06, H * 0.76),
            pt(cx + W * 0.16, H * 0.75),
            pt(cx + W * 0.12, H * 0.82),
            pt(cx, H * 0.84),
            pt(cx - W * 0.12, H * 0.82),
          ],
          role: 'roof',
          fixedHex: '#b48262',
          stroke: 'detail',
          bwFill: 'white',
          smooth: true,
        },
        // Friendly captain face inside helmet visor
        ...characterFacePrimitives(cx, H * 0.695, W * 0.15, {
          eyeRole: 'secondary',
          scleraRole: 'trim',
          cheekRole: 'roof',
          mouthRole: 'roof',
          mouthStyle: 'smile',
          eyeStyle: 'round',
          showBrows: true,
          showCheeks: true,
          showSparkle: true,
        }),
        // Subtle blue helmet visor reflection gloss (B&W-safe)
        {
          kind: 'poly',
          points: ovalPolygon(cx - W * 0.09, H * 0.78, W * 0.075, H * 0.028, 10),
          role: 'secondary',
          stroke: 'none',
          bwFill: 'white',
          shade: 0.16,
          opacity: 0.36,
          smooth: true,
        },
      ];

      const backArt: ArtPrimitive[] = [
        ...backing,
        // Boots back
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.07),
          w: round2(W * 0.18),
          h: round2(H * 0.11),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.07),
          w: round2(W * 0.18),
          h: round2(H * 0.11),
          rx: 1.1,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Spacesuit back split legs, arms & torso
        {
          kind: 'rect',
          x: round2(cx - W * 0.23),
          y: round2(H * 0.16),
          w: round2(W * 0.18),
          h: round2(H * 0.12),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.05),
          y: round2(H * 0.16),
          w: round2(W * 0.18),
          h: round2(H * 0.12),
          rx: 1.0,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.34),
          y: round2(H * 0.28),
          w: round2(W * 0.11),
          h: round2(H * 0.16),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.23),
          y: round2(H * 0.28),
          w: round2(W * 0.11),
          h: round2(H * 0.16),
          rx: 1.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.25),
          y: round2(H * 0.24),
          w: round2(W * 0.5),
          h: round2(H * 0.29),
          rx: 2.2,
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Commander twin thruster pack
        {
          kind: 'rect',
          x: round2(cx - W * 0.21),
          y: round2(H * 0.24),
          w: round2(W * 0.42),
          h: round2(H * 0.26),
          rx: 1.8,
          role: 'secondary',
          stroke: 'major',
          bwFill: 'white',
        },
        // Mint fuel cell gauge & coral stripe on thruster pack
        {
          kind: 'rect',
          x: round2(cx - W * 0.13),
          y: round2(H * 0.37),
          w: round2(W * 0.26),
          h: round2(H * 0.06),
          rx: 0.8,
          role: 'foliage',
          stroke: 'detail',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.16),
          y: round2(H * 0.29),
          w: round2(W * 0.32),
          h: round2(H * 0.05),
          rx: 0.6,
          role: 'roof',
          stroke: 'detail',
          bwFill: 'white',
        },
        // Twin golden thruster exhaust nozzles
        {
          kind: 'rect',
          x: round2(cx - W * 0.17),
          y: round2(H * 0.19),
          w: round2(W * 0.11),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx + W * 0.06),
          y: round2(H * 0.19),
          w: round2(W * 0.11),
          h: round2(H * 0.06),
          rx: 0.6,
          role: 'accent',
          stroke: 'major',
          bwFill: 'white',
        },
        // Back of commander helmet with coral stripe
        {
          kind: 'circle',
          cx: round2(cx),
          cy: round2(H * 0.72),
          r: round2(W * 0.265),
          role: 'primary',
          stroke: 'major',
          bwFill: 'white',
        },
        {
          kind: 'rect',
          x: round2(cx - W * 0.05),
          y: round2(H * 0.56),
          w: round2(W * 0.1),
          h: round2(H * 0.35),
          rx: 0.8,
          role: 'roof',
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
];
