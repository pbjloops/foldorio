import { describe, expect, it } from 'vitest';
import { renderRecipeThumbnailSvg } from '../../src/app/ui/types.ts';
import { createPaperSfxEngine } from '../../src/audio/index.ts';
import {
  ALL_RECIPES,
  ARCTIC_RECIPES,
  AUTUMN_RECIPES,
  CASTLE_RECIPES,
  CATALOG_BY_ID,
  CURATED_SWATCH_PALETTES,
  DINO_RECIPES,
  getRecipeById,
  getRecipesByWorld,
  getStarterScene,
  getSurfaceStamps,
  OCEAN_RECIPES,
  REEF_RECIPES,
  SPACE_RECIPES,
  SPRING_RECIPES,
  STARTER_SCENES,
  SURFACE_STAMPS,
  WINTER_RECIPES,
  WOODLAND_RECIPES,
} from '../../src/catalog/index.ts';
import {
  DE_MESSAGES,
  detectDefaultLocale,
  detectDefaultPageSize,
  EN_MESSAGES,
  getMessages,
  t,
} from '../../src/i18n/index.ts';
import {
  compileScene,
  computePrintBudget,
  createBlankStageDocument,
  SCISSORS_SAFE_CONSTANTS,
  solveSnapPlacement,
  unfoldScene,
  verifyScene,
} from '../../src/core/index.ts';
import type {
  ArtPrimitive,
  CatalogRecipe,
  ColorRole,
  FoldorioDocument,
  PaperStockId,
  PlacedObject,
  WorldThemeId,
} from '../../src/core/types.ts';

const COLOR_ROLES: readonly ColorRole[] = [
  'primary',
  'secondary',
  'roof',
  'foliage',
  'accent',
  'trim',
];

const ALL_TEN_WORLDS: readonly Exclude<WorldThemeId, 'custom'>[] = [
  'storybook-castle',
  'woodland-camp',
  'ocean-island',
  'space-station',
  'dino-valley',
  'coral-reef',
  'winter-village',
  'arctic-cove',
  'spring-garden',
  'autumn-meadow',
];

const EXPECTED_95_IDS: readonly string[] = [
  // Castle (10)
  'castle-keep-vfold',
  'castle-grand-spire',
  'castle-watchtower',
  'castle-wall-gate',
  'castle-drawbridge',
  'castle-banner-flag',
  'castle-moon-cloud',
  'castle-moat-decal',
  'castle-knight-standee',
  'castle-dragon-standee',
  // Woodland (9)
  'woodland-mountain-vfold',
  'woodland-cabin-stage',
  'woodland-pine-grove',
  'woodland-tent-vfold',
  'woodland-log-bridge',
  'woodland-owl-sign',
  'woodland-brook-decal',
  'woodland-fox-standee',
  'woodland-camper-standee',
  // Ocean (10)
  'ocean-cove-vfold',
  'ocean-harbor-beacon',
  'ocean-lighthouse-stage',
  'ocean-wave-reef',
  'ocean-palm-vfold',
  'ocean-dock-bridge',
  'ocean-sun-gulls',
  'ocean-lagoon-decal',
  'ocean-captain-standee',
  'ocean-chest-standee',
  // Space Station (10)
  'space-dome-vfold',
  'space-launch-tower',
  'space-rocket-stage',
  'space-solar-wing',
  'space-rover-vfold',
  'space-airlock-bridge',
  'space-sat-dish',
  'space-crater-decal',
  'space-astronaut-standee',
  'space-bot-standee',
  // Dino Valley (9)
  'dino-volcano-vfold',
  'dino-fern-grove',
  'dino-rock-arch',
  'dino-nest-vfold',
  'dino-bone-bridge',
  'dino-ptero-cloud',
  'dino-tracks-decal',
  'dino-trex-standee',
  'dino-trike-standee',
  // Coral Reef (9)
  'reef-arch-vfold',
  'reef-kelp-forest',
  'reef-anemone-mound',
  'reef-clam-vfold',
  'reef-shipwreck-bridge',
  'reef-bubbles-fish',
  'reef-seabed-decal',
  'reef-turtle-standee',
  'reef-octopus-standee',
  // Snowy Alpine Village (10)
  'winter-chalet-vfold',
  'winter-clock-tower',
  'winter-lodge-stage',
  'winter-spruce-grove',
  'winter-sled-hill',
  'winter-stone-bridge',
  'winter-snow-cloud',
  'winter-pond-decal',
  'winter-sledder-standee',
  'winter-snowman-standee',
  // Arctic Ice Cove (9)
  'arctic-glacier-vfold',
  'arctic-igloo-stage',
  'arctic-floe-ridge',
  'arctic-cave-vfold',
  'arctic-ice-bridge',
  'arctic-aurora-topper',
  'arctic-sea-decal',
  'arctic-bear-standee',
  'arctic-penguin-standee',
  // Cherry Blossom Garden (9)
  'spring-pagoda-vfold',
  'spring-teahouse-stage',
  'spring-blossom-grove',
  'spring-garden-gate',
  'spring-koi-bridge',
  'spring-lantern-butterflies',
  'spring-koi-decal',
  'spring-gardener-standee',
  'spring-shiba-standee',
  // Autumn Harvest Meadow (10)
  'autumn-barn-vfold',
  'autumn-windmill-tower',
  'autumn-cider-stage',
  'autumn-maple-grove',
  'autumn-pumpkin-cart',
  'autumn-covered-bridge',
  'autumn-leaves-owl',
  'autumn-haybale-decal',
  'autumn-scarecrow-standee',
  'autumn-hedgehog-standee',
];

const EXPECTED_WORLD_COUNTS: Readonly<Record<Exclude<WorldThemeId, 'custom'>, number>> = {
  'storybook-castle': 10,
  'woodland-camp': 9,
  'ocean-island': 10,
  'space-station': 10,
  'dino-valley': 9,
  'coral-reef': 9,
  'winter-village': 10,
  'arctic-cove': 9,
  'spring-garden': 9,
  'autumn-meadow': 10,
};

const MIGRATED_TIERED_CENTERPIECE_IDS: readonly string[] = [
  'castle-keep-vfold',
  'autumn-barn-vfold',
  'winter-chalet-vfold',
  'spring-pagoda-vfold',
  'space-dome-vfold',
];

const NEW_TIERED_BUILDING_IDS: readonly string[] = [
  'castle-grand-spire',
  'autumn-windmill-tower',
  'ocean-harbor-beacon',
  'winter-clock-tower',
  'space-launch-tower',
];

const ALL_TIERED_STAGE_IDS: readonly string[] = [
  ...MIGRATED_TIERED_CENTERPIECE_IDS,
  ...NEW_TIERED_BUILDING_IDS,
];

const MIGRATED_MIDSTAGE_PARALLEL_IDS: readonly string[] = [
  'autumn-pumpkin-cart',
  'spring-garden-gate',
  'space-rover-vfold',
];

const UPGRADED_TALL_PARALLEL_IDS: readonly string[] = [
  'castle-watchtower',
  'ocean-lighthouse-stage',
  'space-rocket-stage',
];

function hexToCieLightness(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number): number =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const y = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  const fy = y > 0.008856 ? Math.cbrt(y) : 7.787 * y + 16 / 116;
  return 116 * fy - 16;
}

function isWinAnsiSafe(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || code > 0xff) {
      return false;
    }
  }
  return true;
}

function collectArtBounds(art: readonly ArtPrimitive[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const push = (x: number, y: number): void => {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  for (const prim of art) {
    if (prim.kind === 'poly' || prim.kind === 'polyline') {
      for (const p of prim.points) push(p.x, p.y);
    } else if (prim.kind === 'rect') {
      push(prim.x, prim.y);
      push(prim.x + prim.w, prim.y + prim.h);
    } else if (prim.kind === 'circle') {
      push(prim.cx - prim.r, prim.cy - prim.r);
      push(prim.cx + prim.r, prim.cy + prim.r);
    } else if (prim.kind === 'arch') {
      push(prim.cx - prim.w / 2, prim.y);
      push(prim.cx + prim.w / 2, prim.y + prim.h);
    }
  }

  return { minX, maxX, minY, maxY };
}

function hostVFoldIdForWorld(world: CatalogRecipe['world']): string {
  const worldVFold = getRecipesByWorld(world).find(
    (r) => r.primitive === 'v-fold' && !r.allowedZones.includes('mounted-child'),
  );
  return worldVFold?.id ?? 'woodland-mountain-vfold';
}

function buildTestDocForRecipe(
  recipe: CatalogRecipe,
  paperStockId: PaperStockId,
  scale: number,
): FoldorioDocument {
  const doc = createBlankStageDocument({
    preset: 'classroom-1sheet',
    paperStockId,
    pageSize: 'A4',
    locale: 'en',
    title: `Test ${recipe.id}`,
  });

  if (recipe.allowedZones.includes('mounted-child') && recipe.allowedZones.length === 1) {
    const hostObj: PlacedObject = {
      id: 'test-host-vfold',
      recipeId: hostVFoldIdForWorld(recipe.world),
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    };
    const childObj: PlacedObject = {
      id: `test-${recipe.id}`,
      recipeId: recipe.id,
      zone: 'mounted-child',
      xMm: 0,
      depthSlot: 'far',
      scale,
      parentObjectId: hostObj.id,
      parentSurface: 'vfold-front-hinge',
    };
    return { ...doc, objects: [hostObj, childObj] };
  }

  const snap = solveSnapPlacement(doc, recipe, { x: 0, z: 22 }, CATALOG_BY_ID, { scale });
  expect(snap.valid, `${recipe.id} scale=${scale} stock=${paperStockId} snap: ${snap.reason ?? ''}`).toBe(
    true,
  );
  if (snap.placedObject) {
    return { ...doc, objects: [snap.placedObject] };
  }
  if (snap.standee) {
    return { ...doc, standees: [snap.standee] };
  }
  if (snap.decal) {
    return { ...doc, decals: [snap.decal] };
  }
  return doc;
}

describe('Foldorio CC0-1.0 Modular Catalog (95 Recipes across 10 Worlds)', () => {
  it('contains all 95 expected recipes across 10 worlds, unique IDs, and WinAnsi EN+DE names', () => {
    expect(ALL_RECIPES).toHaveLength(95);
    expect(CASTLE_RECIPES).toHaveLength(10);
    expect(WOODLAND_RECIPES).toHaveLength(9);
    expect(OCEAN_RECIPES).toHaveLength(10);
    expect(SPACE_RECIPES).toHaveLength(10);
    expect(DINO_RECIPES).toHaveLength(9);
    expect(REEF_RECIPES).toHaveLength(9);
    expect(WINTER_RECIPES).toHaveLength(10);
    expect(ARCTIC_RECIPES).toHaveLength(9);
    expect(SPRING_RECIPES).toHaveLength(9);
    expect(AUTUMN_RECIPES).toHaveLength(10);
    expect(Object.keys(CATALOG_BY_ID)).toHaveLength(ALL_RECIPES.length + SURFACE_STAMPS.length);

    for (const world of ALL_TEN_WORLDS) {
      expect(getRecipesByWorld(world), `World ${world} count`).toHaveLength(
        EXPECTED_WORLD_COUNTS[world],
      );
    }

    for (const id of EXPECTED_95_IDS) {
      const recipe = getRecipeById(id);
      expect(recipe, `Missing recipe ${id}`).toBeDefined();
      expect(recipe?.name.en.trim().length).toBeGreaterThan(0);
      expect(recipe?.name.de.trim().length).toBeGreaterThan(0);
      expect(isWinAnsiSafe(recipe?.name.en ?? ''), `Non-WinAnsi EN name for ${id}`).toBe(true);
      expect(isWinAnsiSafe(recipe?.name.de ?? ''), `Non-WinAnsi DE name for ${id}`).toBe(true);
    }
  });

  it('uses matte gouache L* >= 55 colors across all 95 recipes and 10 curated palettes', () => {
    expect(CURATED_SWATCH_PALETTES).toHaveLength(10);
    expect(CURATED_SWATCH_PALETTES.map((p) => p.id)).toContain('cozy-cocoa-snow');
    expect(CURATED_SWATCH_PALETTES.map((p) => p.id)).toContain('polar-aurora');
    expect(CURATED_SWATCH_PALETTES.map((p) => p.id)).toContain('sakura-pastel');
    expect(CURATED_SWATCH_PALETTES.map((p) => p.id)).toContain('golden-maple');
    for (const pal of CURATED_SWATCH_PALETTES) {
      expect(pal.labelEn.trim().length).toBeGreaterThan(0);
      expect(pal.labelDe.trim().length).toBeGreaterThan(0);
      expect(isWinAnsiSafe(pal.labelEn), `Non-WinAnsi EN palette label for ${pal.id}`).toBe(true);
      expect(isWinAnsiSafe(pal.labelDe), `Non-WinAnsi DE palette label for ${pal.id}`).toBe(true);
      for (const role of COLOR_ROLES) {
        const hex = pal.colors[role];
        expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
        expect(hexToCieLightness(hex), `${pal.id}.${role} (${hex})`).toBeGreaterThanOrEqual(55);
      }
    }

    for (const recipe of ALL_RECIPES) {
      for (const role of COLOR_ROLES) {
        const hex = recipe.defaultPalette[role];
        expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
        expect(hexToCieLightness(hex), `${recipe.id}.${role} (${hex})`).toBeGreaterThanOrEqual(55);
      }
    }
  });

  it('produces valid R3 scissors-safe RecipeProfileSpec across S, M, and L Play-Mode scales', () => {
    for (const recipe of ALL_RECIPES) {
      const [minScale, maxScale] = recipe.safeScaleRange;
      expect(minScale).toBeGreaterThanOrEqual(0.8);
      expect(maxScale).toBeLessThanOrEqual(1.2);
      expect(minScale).toBeLessThan(1.0);
      expect(maxScale).toBeGreaterThan(1.0);

      for (const scale of [minScale, 1.0, maxScale]) {
        const sizeMm = {
          widthMm: recipe.nominalSizeMm.widthMm * scale,
          heightMm: recipe.nominalSizeMm.heightMm * scale,
          depthMm: recipe.nominalSizeMm.depthMm * scale,
        };
        const spec = recipe.buildProfile(sizeMm, recipe.defaultPalette, {
          stageWidthMm: 180,
          stageHalfDepthMm: 63,
        });
        expect(spec.primitive).toBe(recipe.primitive);

        if (spec.primitive === 'tiered-stage') {
          expect(spec.lower.heightRatio).toBeGreaterThanOrEqual(0.25);
          expect(spec.lower.heightRatio).toBeLessThanOrEqual(0.75);
          expect(spec.lower.artByPanel['stage-riser']?.length ?? 0).toBeGreaterThan(0);
          expect(spec.upper.artByPanel['stage-riser']?.length ?? 0).toBeGreaterThan(0);
          expect(spec.upper.widthMm).toBeGreaterThanOrEqual(14);
          expect(spec.upper.widthMm).toBeLessThanOrEqual(sizeMm.widthMm + 0.01);
          expect(spec.upper.depthMm).toBeGreaterThanOrEqual(6.0);
          if (scale === 1.0) {
            expect(spec.upper.widthMm, `${recipe.id} nominal W2 >= 20 mm`).toBeGreaterThanOrEqual(20);
            expect(
              spec.upper.depthMm,
              `${recipe.id} nominal D2 <= D1 - 11.5 mm`,
            ).toBeLessThanOrEqual(sizeMm.depthMm - 11.5 + 0.01);
          }
          if (spec.upper.ridgeCrestProfile && spec.upper.ridgeCrestProfile.length > 0) {
            const baseY = Math.min(...spec.upper.ridgeCrestProfile.map((pt) => pt.y));
            let onRidgeBridgeMm = 0;
            for (let i = 0; i < spec.upper.ridgeCrestProfile.length; i += 1) {
              const p = spec.upper.ridgeCrestProfile[i]!;
              expect(p.x).toBeGreaterThanOrEqual(-0.01);
              expect(p.x).toBeLessThanOrEqual(spec.upper.widthMm + 0.01);
              expect(p.y - baseY).toBeLessThanOrEqual(
                Math.min(SCISSORS_SAFE_CONSTANTS.MAX_UNBRACED_CREST_MM, spec.upper.depthMm - 4.0) +
                  0.05,
              );
              const next = spec.upper.ridgeCrestProfile[i + 1];
              if (
                next &&
                Math.abs(p.y - baseY) < 0.05 &&
                Math.abs(next.y - baseY) < 0.05
              ) {
                onRidgeBridgeMm += Math.abs(next.x - p.x);
              }
            }
            expect(
              onRidgeBridgeMm,
              `${recipe.id} scale=${scale} upper on-ridge hinge bridge`,
            ).toBeGreaterThanOrEqual(SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM - 0.01);
            expect(
              onRidgeBridgeMm,
              `${recipe.id} scale=${scale} upper on-ridge hinge ratio`,
            ).toBeGreaterThanOrEqual(
              spec.upper.widthMm * SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_RATIO - 0.05,
            );
          }
        } else if (spec.primitive === 'parallel-stage') {
          expect(spec.artByPanel['stage-riser']?.length ?? 0).toBeGreaterThan(0);
          if (spec.ridgeWidthMm !== undefined) {
            expect(spec.ridgeWidthMm).toBeGreaterThanOrEqual(
              SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM,
            );
            expect(spec.ridgeWidthMm).toBeGreaterThanOrEqual(sizeMm.widthMm * 0.5 - 0.01);
          }
          if (spec.ridgeCrestProfile && spec.ridgeCrestProfile.length > 0) {
            let onRidgeBridgeMm = 0;
            for (let i = 0; i < spec.ridgeCrestProfile.length; i += 1) {
              const p = spec.ridgeCrestProfile[i]!;
              expect(p.x).toBeGreaterThanOrEqual(0);
              expect(p.x).toBeLessThanOrEqual(sizeMm.widthMm + 0.01);
              expect(p.y).toBeGreaterThanOrEqual(sizeMm.heightMm - 0.01);
              expect(p.y - sizeMm.heightMm).toBeLessThanOrEqual(
                Math.min(SCISSORS_SAFE_CONSTANTS.MAX_UNBRACED_CREST_MM, sizeMm.depthMm - 4.0) +
                  0.01,
              );
              const next = spec.ridgeCrestProfile[i + 1];
              if (
                next &&
                Math.abs(p.y - sizeMm.heightMm) < 0.05 &&
                Math.abs(next.y - sizeMm.heightMm) < 0.05
              ) {
                onRidgeBridgeMm += Math.abs(next.x - p.x);
              }
            }
            expect(
              onRidgeBridgeMm,
              `${recipe.id} scale=${scale} on-ridge hinge bridge`,
            ).toBeGreaterThanOrEqual(SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM);
            expect(
              onRidgeBridgeMm,
              `${recipe.id} scale=${scale} on-ridge hinge ratio`,
            ).toBeGreaterThanOrEqual(
              sizeMm.widthMm * SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_RATIO - 0.01,
            );
          }
        } else if (spec.primitive === 'v-fold') {
          expect(spec.artByPanel['v-front-wing']?.length ?? 0).toBeGreaterThan(0);
          expect(spec.artByPanel['v-back-wing']?.length ?? 0).toBeGreaterThan(0);
          if (recipe.allowedZones.includes('mounted-child')) {
            expect(recipe.nominalSizeMm.widthMm).toBeGreaterThanOrEqual(28);
            expect(recipe.nominalSizeMm.widthMm).toBeLessThanOrEqual(34);
            expect(recipe.nominalSizeMm.heightMm).toBe(22);
            expect(recipe.nominalSizeMm.depthMm).toBe(16);
          }
        } else if (spec.primitive === 'cross-bridge') {
          expect(recipe.nominalSizeMm.heightMm).toBe(22);
          expect(sizeMm.heightMm).toBeGreaterThanOrEqual(
            SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM,
          );
          expect(spec.artByPanel['cross-bridge']?.length ?? 0).toBeGreaterThan(0);
        } else if (spec.primitive === 'standee') {
          expect(spec.floorFlapMm).toBe(SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM);
          expect(spec.topBridgeWidthMm).toBeGreaterThanOrEqual(
            SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM,
          );
          expect(spec.silhouetteOutline.length).toBeGreaterThanOrEqual(6);
          expect(spec.frontArt.length).toBeGreaterThan(0);
          expect(spec.backArt?.length ?? 0).toBeGreaterThan(0);
        } else if (spec.primitive === 'decal') {
          expect(spec.stageParametric).toBe(true);
          expect(spec.art.length).toBeGreaterThan(0);
          const bounds = collectArtBounds(spec.art);
          expect(bounds.minX).toBeGreaterThanOrEqual(2);
          expect(bounds.maxX).toBeLessThanOrEqual(178);
          expect(bounds.minY).toBeGreaterThanOrEqual(3);
          // Clears front-apron SceneCaption (y in [45, 61] on 180×126 mm)
          expect(bounds.maxY).toBeLessThanOrEqual(43.5);
        }
      }
    }
  });

  it('passes verifyScene, scissors-safe, and 0 interior cutouts on 160 gsm and 250 gsm for all 95 recipes', () => {
    for (const recipe of ALL_RECIPES) {
      const [minScale, maxScale] = recipe.safeScaleRange;
      for (const stock of ['school-160', 'cardstock-250'] as const) {
        const scales = stock === 'school-160' ? [minScale, 1.0, maxScale] : [1.0];
        for (const scale of scales) {
          const doc = buildTestDocForRecipe(recipe, stock, scale);
          const compiled = compileScene(doc, CATALOG_BY_ID);
          const report = verifyScene(compiled);
          const errors = report.diagnostics.filter((d) => d.severity === 'error');
          expect(
            report.valid,
            `${recipe.id} (${stock}, scale=${scale}) errors: ${errors.map((e) => e.code).join(', ')}`,
          ).toBe(true);
          expect(errors, `${recipe.id} (${stock}, scale=${scale}) error count`).toHaveLength(0);

          const flat = unfoldScene(compiled, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
          const budget = computePrintBudget(compiled, flat, report);
          expect(
            budget.scissorsSafe,
            `${recipe.id} (${stock}, scale=${scale}) scissorsSafe`,
          ).toBe('scissors-safe');
          for (const piece of flat.pieces) {
            expect(
              piece.cutOutlines.length,
              `${recipe.id} (${stock}, scale=${scale}) piece ${piece.pieceCode} must have 0 interior cutouts`,
            ).toBe(1);
          }
        }
      }
    }
  });

  it('compiles all 10 tiered-stage buildings (5 migrated + 5 new) as paired lower/upper mechanisms and 6 upgraded props as parallel-stage', () => {
    for (const id of ALL_TIERED_STAGE_IDS) {
      const recipe = getRecipeById(id);
      expect(recipe, `Missing tiered-stage recipe ${id}`).toBeDefined();
      expect(recipe?.primitive, `${id} should use tiered-stage primitive`).toBe('tiered-stage');
      if (!recipe) continue;

      const doc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
      expect(doc.objects).toHaveLength(1);
      const placed = doc.objects[0]!;
      const compiled = compileScene(doc, CATALOG_BY_ID);
      const ownedMechs = compiled.mechanisms.filter(
        (m) => m.kind === 'parallel-stage' && m.ownerObjectId === placed.id,
      );
      expect(ownedMechs, `${id} must compile into 2 tiered mechanisms`).toHaveLength(2);

      const lower = ownedMechs.find((m) => m.id === placed.id);
      const upper = ownedMechs.find((m) => m.id === `${placed.id}__upper`);
      expect(lower, `${id} lower tier mechanism`).toBeDefined();
      expect(upper, `${id} upper tier mechanism`).toBeDefined();
      if (lower?.kind === 'parallel-stage' && upper?.kind === 'parallel-stage') {
        expect(lower.tierRole).toBe('lower');
        expect(upper.tierRole).toBe('upper');
        expect(lower.ownerObjectId).toBe(placed.id);
        expect(upper.ownerObjectId).toBe(placed.id);
        expect(upper.parentMount).toEqual({
          parentId: placed.id,
          surface: 'stage-back-hinge',
        });
      }
    }

    for (const id of [...MIGRATED_MIDSTAGE_PARALLEL_IDS, ...UPGRADED_TALL_PARALLEL_IDS]) {
      const recipe = getRecipeById(id);
      expect(recipe, `Missing parallel-stage recipe ${id}`).toBeDefined();
      expect(recipe?.primitive, `${id} should use parallel-stage primitive`).toBe('parallel-stage');
      if (!recipe) continue;

      const doc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
      const compiled = compileScene(doc, CATALOG_BY_ID);
      expect(compiled.mechanisms).toHaveLength(1);
      expect(compiled.mechanisms[0]?.kind).toBe('parallel-stage');
    }

    for (const id of UPGRADED_TALL_PARALLEL_IDS) {
      const recipe = getRecipeById(id)!;
      const doc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
      const compiled = compileScene(doc, CATALOG_BY_ID);
      const mech = compiled.mechanisms[0];
      expect(mech?.kind).toBe('parallel-stage');
      if (mech?.kind === 'parallel-stage') {
        expect(mech.frontTabPlacement, `${id} frontTabPlacement`).toBe('outward');
        expect(mech.backTabPlacement, `${id} backTabPlacement`).toBe('inward');
      }
    }
  });

  it('renders full-fidelity 2-story SVG thumbnails for all tiered-stage recipes, honoring offset towers', () => {
    const parseTierMeanX = (svg: string, tier: 'lower' | 'upper'): number => {
      const tierMatch = new RegExp(`<g data-tier="${tier}">([\\s\\S]*?)</g>`).exec(svg);
      expect(tierMatch, `Expected <g data-tier="${tier}"> in thumbnail SVG`).not.toBeNull();
      const polyMatch = /<polygon points="([^"]+)"/.exec(tierMatch?.[1] ?? '');
      expect(polyMatch, `Expected silhouette polygon in ${tier} tier`).not.toBeNull();
      const xs = (polyMatch?.[1] ?? '')
        .trim()
        .split(/\s+/)
        .map((pair) => Number.parseFloat(pair.split(',')[0] ?? 'NaN'))
        .filter((v) => Number.isFinite(v));
      expect(xs.length).toBeGreaterThanOrEqual(4);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      return (minX + maxX) * 0.5;
    };

    for (const id of ALL_TIERED_STAGE_IDS) {
      const recipe = getRecipeById(id)!;
      const svg = renderRecipeThumbnailSvg(recipe);
      expect(svg.startsWith('<svg '), `${id} thumbnail must start with <svg`).toBe(true);
      expect(svg.endsWith('</svg>'), `${id} thumbnail must end with </svg>`).toBe(true);
      expect(svg, `${id} thumbnail must not contain NaN`).not.toContain('NaN');
      expect(svg, `${id} thumbnail must not contain undefined`).not.toContain('undefined');
      expect(svg, `${id} thumbnail must include lower tier`).toContain('data-tier="lower"');
      expect(svg, `${id} thumbnail must include upper tier`).toContain('data-tier="upper"');
      expect((svg.match(/<clipPath /g) ?? []).length, `${id} clipPaths`).toBeGreaterThanOrEqual(2);
    }

    // Offset tower buildings must visibly shift upper tier to the right of lower center
    for (const offsetId of ['autumn-barn-vfold', 'ocean-harbor-beacon'] as const) {
      const recipe = getRecipeById(offsetId)!;
      const svg = renderRecipeThumbnailSvg(recipe);
      const lowerCenterX = parseTierMeanX(svg, 'lower');
      const upperCenterX = parseTierMeanX(svg, 'upper');
      expect(
        upperCenterX - lowerCenterX,
        `${offsetId} upper tower must be offset right of lower tier center`,
      ).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('Foldorio 10 Verified 1-Sheet Starter Scenes', () => {
  it('defines all 10 starter worlds with classroom-1sheet defaults, valid recipes, and L* >= 55 stage colors', () => {
    expect(STARTER_SCENES).toHaveLength(10);
    for (const worldId of ALL_TEN_WORLDS) {
      const scene = getStarterScene(worldId);
      expect(scene.worldThemeId).toBe(worldId);
      expect(scene.stage.preset).toBe('classroom-1sheet');
      expect(scene.stage.widthMm).toBe(180);
      expect(scene.stage.heightMm).toBe(126);
      expect(scene.stage.paperStockId).toBe('school-160');
      expect(scene.defaultAngleDeg).toBe(90);
      expect(scene.print.colorMode).toBe('color');
      expect(hexToCieLightness(scene.stage.floorColor)).toBeGreaterThanOrEqual(55);
      expect(hexToCieLightness(scene.stage.backdropColor)).toBeGreaterThanOrEqual(55);
      expect(hexToCieLightness(scene.stage.outerCoverColor)).toBeGreaterThanOrEqual(55);

      // 1 backdrop centerpiece (tiered-stage or v-fold) + 2 compact props
      expect(scene.objects).toHaveLength(3);
      for (const obj of scene.objects) {
        const recipe = getRecipeById(obj.recipeId);
        expect(recipe).toBeDefined();
        expect(recipe?.world).toBe(worldId);
      }

      // 2 closed-base A-frame standees spread wide for clear center hero sightline
      expect(scene.standees).toHaveLength(2);
      const [s0, s1] = scene.standees;
      expect(s0?.baseKind).toBe('a-frame');
      expect(s1?.baseKind).toBe('a-frame');
      if (s0 && s1) {
        expect(Math.abs(s0.stagePosMm.x - s1.stagePosMm.x)).toBeGreaterThanOrEqual(60);
        expect(s0.stagePosMm.z).toBeLessThanOrEqual(40);
        expect(s1.stagePosMm.z).toBeLessThanOrEqual(40);
      }

      // 1 stage-parametric floor decal + 1-2 zero-cut backdrop stamps framing the center hero
      expect(scene.decals.length).toBeGreaterThanOrEqual(2);
      expect(scene.decals.length).toBeLessThanOrEqual(3);
      expect(scene.decals.filter((d) => d.target === 'stage-floor')).toHaveLength(1);
      expect(scene.decals.filter((d) => d.target === 'stage-backdrop').length).toBeGreaterThanOrEqual(
        1,
      );
      for (const dec of scene.decals) {
        expect(getRecipeById(dec.recipeId)?.primitive).toBe('decal');
      }

      // Bilingual front-apron SceneCaption within WinAnsi character caps
      expect(scene.caption).toBeDefined();
      expect(scene.caption?.placement).toBe('front-apron');
      expect(scene.caption?.style).toBe('ribbon');
      expect(scene.caption?.title.length ?? 0).toBeLessThanOrEqual(
        SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS,
      );
      expect(scene.caption?.titleDe?.length ?? 0).toBeGreaterThan(0);
      expect(scene.caption?.author?.length ?? 0).toBeLessThanOrEqual(
        SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS,
      );
    }
  });

  it('packs all 10 starters onto 1 single sheet on BOTH A4 and US Letter, valid on 160 & 250 gsm, and scissors-safe', () => {
    for (const starter of STARTER_SCENES) {
      for (const stock of ['school-160', 'cardstock-250'] as const) {
        const doc: FoldorioDocument = {
          ...starter,
          stage: { ...starter.stage, paperStockId: stock },
        };
        const compiled = compileScene(doc, CATALOG_BY_ID);
        const report = verifyScene(compiled);
        const errors = report.diagnostics.filter((d) => d.severity === 'error');
        expect(
          report.valid,
          `${starter.id} (${stock}) errors: ${errors.map((e) => `${e.code}(${e.objectId})`).join(', ')}`,
        ).toBe(true);

        const flatA4 = unfoldScene(compiled, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
        const flatLetter = unfoldScene(compiled, {
          pageSize: 'LETTER',
          colorMode: 'color',
          locale: 'en',
        });
        expect(flatA4.sheets.length, `${starter.id} (${stock}) A4 sheets`).toBe(1);
        expect(flatLetter.sheets.length, `${starter.id} (${stock}) Letter sheets`).toBe(1);

        const budget = computePrintBudget(compiled, flatA4, report);
        expect(budget.scissorsSafe, `${starter.id} (${stock}) scissorsSafe`).toBe('scissors-safe');
      }
    }
  });

  it('validates Wave 5 storybook gouache art fields (shade, smooth, opacity) across catalog & stamps', () => {
    let polishedWorldRecipes = 0;

    const inspectArt = (id: string, art: readonly ArtPrimitive[] | undefined): boolean => {
      if (!art) return false;
      let usesWave5 = false;
      for (const prim of art) {
        if (prim.shade !== undefined) {
          expect(prim.shade, `${id} shade`).toBeGreaterThanOrEqual(-0.35);
          expect(prim.shade, `${id} shade`).toBeLessThanOrEqual(0.35);
          usesWave5 = true;
        }
        if (prim.opacity !== undefined) {
          expect(prim.opacity, `${id} opacity`).toBeGreaterThan(0);
          expect(prim.opacity, `${id} opacity`).toBeLessThanOrEqual(1);
          usesWave5 = true;
        }
        if ((prim.kind === 'poly' || prim.kind === 'polyline') && prim.smooth === true) {
          usesWave5 = true;
        }
      }
      return usesWave5;
    };

    for (const recipe of ALL_RECIPES) {
      const spec = recipe.buildProfile(recipe.nominalSizeMm, recipe.defaultPalette, {
        stageWidthMm: 180,
        stageHalfDepthMm: 63,
      });
      let used = false;
      if (spec.primitive === 'tiered-stage') {
        used =
          inspectArt(recipe.id, spec.lower.artByPanel['stage-riser']) ||
          inspectArt(recipe.id, spec.lower.artByPanel['stage-deck']) ||
          inspectArt(recipe.id, spec.upper.artByPanel['stage-riser']) ||
          inspectArt(recipe.id, spec.upper.artByPanel['stage-deck']);
      } else if (spec.primitive === 'parallel-stage') {
        used =
          inspectArt(recipe.id, spec.artByPanel['stage-riser']) ||
          inspectArt(recipe.id, spec.artByPanel['stage-deck']);
      } else if (spec.primitive === 'v-fold') {
        used =
          inspectArt(recipe.id, spec.artByPanel['v-front-wing']) ||
          inspectArt(recipe.id, spec.artByPanel['v-back-wing']);
      } else if (spec.primitive === 'cross-bridge') {
        used = inspectArt(recipe.id, spec.artByPanel['cross-bridge']);
      } else if (spec.primitive === 'standee') {
        used =
          inspectArt(recipe.id, spec.frontArt) || inspectArt(recipe.id, spec.backArt);
      } else if (spec.primitive === 'decal') {
        used = inspectArt(recipe.id, spec.art);
      }
      if (used) polishedWorldRecipes += 1;
    }

    expect(polishedWorldRecipes).toBeGreaterThanOrEqual(55);

    for (const stamp of SURFACE_STAMPS) {
      const spec = stamp.buildProfile(stamp.nominalSizeMm, stamp.defaultPalette);
      if (spec.primitive === 'decal') {
        inspectArt(stamp.id, spec.art);
      }
    }
  });
});

describe('Foldorio Surface Texture Stamps (24 Stamps, 0 Cuts)', () => {
  const EXPECTED_FLOOR_STAMP_IDS: readonly string[] = [
    'stamp-cobblestones',
    'stamp-flowers',
    'stamp-waves',
    'stamp-footprints',
    'stamp-campfire',
    'stamp-stepping-stones',
    'stamp-treasure-x',
    'stamp-clover-meadow',
    'stamp-snowflakes',
    'stamp-sled-tracks',
    'stamp-skating-rink',
    'stamp-frost-pines',
    'stamp-koi-ripples',
  ];

  const EXPECTED_BACKDROP_STAMP_IDS: readonly string[] = [
    'stamp-stars',
    'stamp-clouds',
    'stamp-moon',
    'stamp-birds',
    'stamp-rainbow',
    'stamp-hills',
    'stamp-aurora',
    'stamp-falling-snow',
    'stamp-cherry-blossoms',
    'stamp-maple-leaves',
    'stamp-harvest-bunting',
  ];

  it('exports 24 unique 0-cut stamps (13 floor + 11 backdrop) resolvable via CATALOG_BY_ID', () => {
    expect(SURFACE_STAMPS.length).toBeGreaterThanOrEqual(24);
    expect(SURFACE_STAMPS).toHaveLength(24);
    expect(getSurfaceStamps()).toHaveLength(24);
    expect(getSurfaceStamps('stage-floor')).toHaveLength(13);
    expect(getSurfaceStamps('stage-backdrop')).toHaveLength(11);

    const worldIds = new Set(ALL_RECIPES.map((r) => r.id));
    const stampIds = new Set(SURFACE_STAMPS.map((s) => s.id));
    expect(stampIds.size).toBe(SURFACE_STAMPS.length);

    for (const id of [...EXPECTED_FLOOR_STAMP_IDS, ...EXPECTED_BACKDROP_STAMP_IDS]) {
      expect(worldIds.has(id)).toBe(false);
      const stamp = getRecipeById(id);
      expect(stamp, `Missing stamp ${id}`).toBeDefined();
      expect(stamp?.category).toBe('stamp');
      expect(stamp?.primitive).toBe('decal');
      expect(stamp?.allowedZones).toEqual(['surface-decal']);
      expect(stamp?.safeScaleRange).toEqual([0.75, 1.35]);
      expect(stamp?.name.en.trim().length).toBeGreaterThan(0);
      expect(stamp?.name.de.trim().length).toBeGreaterThan(0);
    }
  });

  it('uses L* >= 55 matte gouache fills, white B&W fills, and stays bounded inside nominal size', () => {
    for (const stamp of SURFACE_STAMPS) {
      for (const role of COLOR_ROLES) {
        const hex = stamp.defaultPalette[role];
        expect(hex).toMatch(/^#[0-9a-f]{6}$/i);
        expect(hexToCieLightness(hex), `${stamp.id}.${role} (${hex})`).toBeGreaterThanOrEqual(55);
      }

      expect(stamp.nominalSizeMm.widthMm).toBeGreaterThanOrEqual(24);
      expect(stamp.nominalSizeMm.widthMm).toBeLessThanOrEqual(42);
      expect(stamp.nominalSizeMm.heightMm).toBeGreaterThanOrEqual(16);
      expect(stamp.nominalSizeMm.heightMm).toBeLessThanOrEqual(28);
      expect(stamp.nominalSizeMm.depthMm).toBe(stamp.nominalSizeMm.heightMm);

      const [minScale, maxScale] = stamp.safeScaleRange;
      for (const scale of [minScale, 1.0, maxScale]) {
        const sizeMm = {
          widthMm: stamp.nominalSizeMm.widthMm * scale,
          heightMm: stamp.nominalSizeMm.heightMm * scale,
          depthMm: stamp.nominalSizeMm.depthMm * scale,
        };
        const spec = stamp.buildProfile(sizeMm, stamp.defaultPalette);
        expect(spec.primitive).toBe('decal');
        if (spec.primitive !== 'decal') continue;

        const expectedTarget = EXPECTED_FLOOR_STAMP_IDS.includes(stamp.id)
          ? 'stage-floor'
          : 'stage-backdrop';
        expect(spec.target).toBe(expectedTarget);
        expect(spec.stageParametric).toBe(false);
        expect(spec.art.length).toBeGreaterThan(0);

        for (const prim of spec.art) {
          if (prim.kind !== 'polyline') {
            expect(prim.bwFill, `${stamp.id} B&W fill`).toBe('white');
          }
        }

        const bounds = collectArtBounds(spec.art);
        expect(bounds.minX, `${stamp.id} scale=${scale} minX`).toBeGreaterThanOrEqual(0);
        expect(bounds.minY, `${stamp.id} scale=${scale} minY`).toBeGreaterThanOrEqual(0);
        expect(bounds.maxX, `${stamp.id} scale=${scale} maxX`).toBeLessThanOrEqual(
          sizeMm.widthMm + 0.05,
        );
        expect(bounds.maxY, `${stamp.id} scale=${scale} maxY`).toBeLessThanOrEqual(
          sizeMm.heightMm + 0.05,
        );
      }
    }
  });

  it('adds 0 sheets and 0 cut pieces when placed on a 1-sheet starter scene', () => {
    const starter = getStarterScene('storybook-castle');
    const baseCompiled = compileScene(starter, CATALOG_BY_ID);
    const baseLayout = unfoldScene(baseCompiled);
    expect(baseLayout.sheets).toHaveLength(1);

    const stampedDoc: FoldorioDocument = {
      ...starter,
      decals: [
        ...starter.decals,
        {
          id: 'test-floor-stamp',
          recipeId: 'stamp-flowers',
          target: 'stage-floor',
          posMm: { x: -45, y: 24 },
          rotationDeg: 0,
          scale: 1.0,
        },
        {
          id: 'test-backdrop-stamp',
          recipeId: 'stamp-stars',
          target: 'stage-backdrop',
          posMm: { x: 42, y: 40 },
          rotationDeg: 0,
          scale: 1.0,
        },
      ],
    };

    const stampedCompiled = compileScene(stampedDoc, CATALOG_BY_ID);
    const stampedLayout = unfoldScene(stampedCompiled);

    expect(stampedCompiled.decals.length).toBe(baseCompiled.decals.length + 2);
    expect(stampedLayout.sheets.length).toBe(baseLayout.sheets.length);
    expect(stampedLayout.pieces.length).toBe(baseLayout.pieces.length);
  });
});

describe('Foldorio Bilingual i18n (EN + DE)', () => {
  it('has 100% key parity, non-empty strings, and matching interpolation placeholders in EN and DE', () => {
    const enKeys = Object.keys(EN_MESSAGES).sort();
    const deKeys = Object.keys(DE_MESSAGES).sort();
    expect(deKeys).toEqual(enKeys);
    expect(enKeys.length).toBeGreaterThan(140);

    const extractPlaceholders = (value: string): string[] =>
      Array.from(value.matchAll(/\{[a-zA-Z0-9_]+\}/g), (m) => m[0]).sort();

    for (const key of enKeys as Array<keyof typeof EN_MESSAGES>) {
      expect(EN_MESSAGES[key].trim().length, `Empty EN key ${key}`).toBeGreaterThan(0);
      expect(DE_MESSAGES[key].trim().length, `Empty DE key ${key}`).toBeGreaterThan(0);
      expect(
        extractPlaceholders(DE_MESSAGES[key]),
        `Placeholder mismatch for key ${key}`,
      ).toEqual(extractPlaceholders(EN_MESSAGES[key]));
    }
  });

  it('uses authentic German craft vocabulary across Wave 1–8 worlds & features', () => {
    expect(t('de', 'craftProMountainFold')).toBe('Bergfalte');
    expect(t('de', 'craftProValleyFold')).toBe('Talfalte');
    expect(t('de', 'craftProGlueTab')).toBe('Klebelasche');
    expect(t('de', 'paletteTabCharacters')).toBe('Aufstellfiguren');
    expect(t('de', 'printModeColoringTitle')).toContain('Ausmal-Druck');
    expect(t('de', 'tabPrintSheet')).toBe('Druckbogen');
    expect(t('de', 'stampsSectionTitle')).toContain('Flächen-Stempel');
    expect(t('de', 'batchSectionTitle')).toContain('Klassenpaket');
    expect(t('de', 'worldStorybookCastle')).toBe('Märchenburg');
    expect(t('de', 'worldWoodlandCamp')).toBe('Waldlager');
    expect(t('de', 'worldOceanIsland')).toBe('Schatzinsel');
    expect(t('de', 'worldSpaceStation')).toBe('Weltraumstation');
    expect(t('de', 'worldDinoValley')).toBe('Dinotal');
    expect(t('de', 'worldCoralReef')).toBe('Korallenriff');
    expect(t('de', 'worldWinterVillage')).toBe('Winterdorf');
    expect(t('de', 'worldArcticCove')).toBe('Polarwelt');
    expect(t('de', 'worldSpringGarden')).toBe('Kirschblütengarten');
    expect(t('de', 'worldAutumnMeadow')).toBe('Herbstwiese');
    expect(t('en', 'worldSpringGarden')).toBe('Cherry Blossom Garden');
    expect(t('en', 'worldAutumnMeadow')).toBe('Autumn Harvest Meadow');
    expect(t('en', 'moodMorning')).toBe('Morning Sun');
    expect(t('en', 'moodGolden')).toBe('Golden Hour');
    expect(t('en', 'moodTwilight')).toBe('Twilight');
    expect(t('en', 'moodWinter')).toBe('Winter Light');
    expect(t('de', 'moodMorning')).toBe('Morgensonne');
    expect(t('de', 'moodGolden')).toBe('Abendsonne');
    expect(t('de', 'moodTwilight')).toBe('Dämmerung');
    expect(t('de', 'moodWinter')).toBe('Winterlicht');
    expect(t('de', 'btnToggleSnowOn')).toBe('Schneefall an');
    expect(t('de', 'btnToggleSnowOff')).toBe('Schneefall aus');
    expect(t('de', 'btnWinterBook')).toBe('Winter-Geschichtenbuch');
    expect(t('de', 'winterBookTitle')).toBe('Winter-Geschichtenbuch');
    expect(t('de', 'winterSectionBadge')).toBe('Winter-Spezial');
    expect(t('de', 'bookModeBadge')).toBe('Pop-up-Buch');
    expect(t('de', 'bookSpreadLabel')).toContain('Doppelseite');

    expect(getMessages('en')).toBe(EN_MESSAGES);
    expect(getMessages('de')).toBe(DE_MESSAGES);
    expect(['en', 'de']).toContain(detectDefaultLocale());
    expect(detectDefaultPageSize('de')).toBe('A4');
    expect(['A4', 'LETTER']).toContain(detectDefaultPageSize('en'));
  });
});

describe('Foldorio Procedural Paper SFX Engine (Zero TTS)', () => {
  it('runs, mutes, scrubs, and disposes safely in Node without throwing', () => {
    const engine = createPaperSfxEngine();
    expect(engine.isMuted()).toBe(false);

    expect(() => engine.playSnapPlace()).not.toThrow();
    expect(() => engine.playPaperFlip()).not.toThrow();
    expect(() => engine.playBumpWarning()).not.toThrow();
    expect(() => engine.playButtonClick()).not.toThrow();
    expect(() => engine.onFoldScrub(90, 120)).not.toThrow();

    engine.setMuted(true);
    expect(engine.isMuted()).toBe(true);
    expect(() => engine.playSnapPlace()).not.toThrow();
    expect(() => engine.onFoldScrub(45, 80)).not.toThrow();

    engine.setMuted(false);
    expect(engine.isMuted()).toBe(false);

    expect(() => engine.dispose()).not.toThrow();
    // Safe idempotent dispose and post-dispose calls
    expect(() => engine.dispose()).not.toThrow();
    expect(() => engine.playButtonClick()).not.toThrow();
  });
});
