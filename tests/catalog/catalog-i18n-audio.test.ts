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
  DEFAULT_STANDEE_BACKDROP_HEX,
  SKIN_CARAMEL,
  SKIN_CHESTNUT,
  SKIN_HONEY,
  SKIN_PEACH,
  STANDEE_BACKDROP_SWATCHES,
} from '../../src/catalog/primitives.ts';
import {
  buildAssemblyGuide,
  compileScene,
  computePrintBudget,
  createBlankStageDocument,
  exportPreviewSvgPages,
  hasInteriorCutPath,
  SCISSORS_SAFE_CONSTANTS,
  solveSnapPlacement,
  solveStagePose,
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

const EXPECTED_125_IDS: readonly string[] = [
  // Castle (13: 8 popups/decals + 5 standees)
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
  'castle-princess-standee',
  'castle-wizard-standee',
  'castle-unicorn-standee',
  // Woodland (12: 7 popups/decals + 5 standees)
  'woodland-mountain-vfold',
  'woodland-cabin-stage',
  'woodland-pine-grove',
  'woodland-tent-vfold',
  'woodland-log-bridge',
  'woodland-owl-sign',
  'woodland-brook-decal',
  'woodland-fox-standee',
  'woodland-camper-standee',
  'woodland-bear-standee',
  'woodland-deer-standee',
  'woodland-raccoon-standee',
  // Ocean (13: 8 popups/decals + 5 standees)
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
  'ocean-parrot-standee',
  'ocean-sailor-standee',
  'ocean-dolphin-standee',
  // Space Station (13: 8 popups/decals + 5 standees)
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
  'space-alien-standee',
  'space-dog-standee',
  'space-commander-standee',
  // Dino Valley (12: 7 popups/decals + 5 standees)
  'dino-volcano-vfold',
  'dino-fern-grove',
  'dino-rock-arch',
  'dino-nest-vfold',
  'dino-bone-bridge',
  'dino-ptero-cloud',
  'dino-tracks-decal',
  'dino-trex-standee',
  'dino-trike-standee',
  'dino-bronto-standee',
  'dino-stego-standee',
  'dino-explorer-standee',
  // Coral Reef (12: 7 popups/decals + 5 standees)
  'reef-arch-vfold',
  'reef-kelp-forest',
  'reef-anemone-mound',
  'reef-clam-vfold',
  'reef-shipwreck-bridge',
  'reef-bubbles-fish',
  'reef-seabed-decal',
  'reef-turtle-standee',
  'reef-octopus-standee',
  'reef-diver-standee',
  'reef-clownfish-standee',
  'reef-mermaid-standee',
  // Snowy Alpine Village (13: 8 popups/decals + 5 standees)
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
  'winter-skater-standee',
  'winter-reindeer-standee',
  'winter-husky-standee',
  // Arctic Ice Cove (12: 7 popups/decals + 5 standees)
  'arctic-glacier-vfold',
  'arctic-igloo-stage',
  'arctic-floe-ridge',
  'arctic-cave-vfold',
  'arctic-ice-bridge',
  'arctic-aurora-topper',
  'arctic-sea-decal',
  'arctic-bear-standee',
  'arctic-penguin-standee',
  'arctic-seal-standee',
  'arctic-explorer-standee',
  'arctic-narwhal-standee',
  // Cherry Blossom Garden (12: 7 popups/decals + 5 standees)
  'spring-pagoda-vfold',
  'spring-teahouse-stage',
  'spring-blossom-grove',
  'spring-garden-gate',
  'spring-koi-bridge',
  'spring-lantern-butterflies',
  'spring-koi-decal',
  'spring-gardener-standee',
  'spring-shiba-standee',
  'spring-bunny-standee',
  'spring-cat-standee',
  'spring-crane-standee',
  // Autumn Harvest Meadow (13: 8 popups/decals + 5 standees)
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
  'autumn-farmer-standee',
  'autumn-squirrel-standee',
  'autumn-owl-standee',
];

const EXPECTED_WORLD_COUNTS: Readonly<Record<Exclude<WorldThemeId, 'custom'>, number>> = {
  'storybook-castle': 13,
  'woodland-camp': 12,
  'ocean-island': 13,
  'space-station': 13,
  'dino-valley': 12,
  'coral-reef': 12,
  'winter-village': 13,
  'arctic-cove': 12,
  'spring-garden': 12,
  'autumn-meadow': 13,
};

/**
 * Exact Wave 12 +30 Standee expansion roster (Core +2, then Bonus +1 per world).
 */
const WAVE12_NEW_STANDEES_BY_WORLD: Readonly<
  Record<
    Exclude<WorldThemeId, 'custom'>,
    readonly (readonly [id: string, en: string, de: string])[]
  >
> = {
  'storybook-castle': [
    ['castle-princess-standee', 'Crown Princess', 'Märchenprinzessin'],
    ['castle-wizard-standee', 'Star Wizard', 'Sternenzauberer'],
    ['castle-unicorn-standee', 'Meadow Unicorn', 'Einhorn'],
  ],
  'woodland-camp': [
    ['woodland-bear-standee', 'Berry Bear', 'Beerenbär'],
    ['woodland-deer-standee', 'Spotted Fawn', 'Rehkitz'],
    ['woodland-raccoon-standee', 'Lantern Raccoon', 'Waschbär'],
  ],
  'ocean-island': [
    ['ocean-parrot-standee', 'Pirate Parrot', 'Piratenpapagei'],
    ['ocean-sailor-standee', 'First Mate', 'Matrosin'],
    ['ocean-dolphin-standee', 'Wave Dolphin', 'Delfin'],
  ],
  'space-station': [
    ['space-alien-standee', 'Friendly Alien', 'Lieber Außerirdischer'],
    ['space-dog-standee', 'Astro Pup', 'Weltraumhund'],
    ['space-commander-standee', 'Mission Captain', 'Kommandant'],
  ],
  'dino-valley': [
    ['dino-bronto-standee', 'Long-Neck Bronto', 'Langhals-Dino'],
    ['dino-stego-standee', 'Plate Stegosaurus', 'Stegosaurus'],
    ['dino-explorer-standee', 'Dino Explorer', 'Dino-Forscher'],
  ],
  'coral-reef': [
    ['reef-diver-standee', 'Reef Diver', 'Tiefseetaucher'],
    ['reef-clownfish-standee', 'Clownfish Pair', 'Clownfisch-Paar'],
    ['reef-mermaid-standee', 'Coral Mermaid', 'Meerjungfrau'],
  ],
  'winter-village': [
    ['winter-skater-standee', 'Ice Skater', 'Eisläuferin'],
    ['winter-reindeer-standee', 'Scarf Reindeer', 'Rentier'],
    ['winter-husky-standee', 'Snow Husky', 'Schlittenhund'],
  ],
  'arctic-cove': [
    ['arctic-seal-standee', 'Happy Seal', 'Robbe'],
    ['arctic-explorer-standee', 'Polar Researcher', 'Polarforscherin'],
    ['arctic-narwhal-standee', 'Baby Narwhal', 'Narwal'],
  ],
  'spring-garden': [
    ['spring-bunny-standee', 'Blossom Bunny', 'Frühlingshase'],
    ['spring-cat-standee', 'Lucky Calico Cat', 'Glückskatze'],
    ['spring-crane-standee', 'Garden Crane', 'Kranich'],
  ],
  'autumn-meadow': [
    ['autumn-farmer-standee', 'Harvest Farmer', 'Bäuerin'],
    ['autumn-squirrel-standee', 'Acorn Squirrel', 'Eichhörnchen'],
    ['autumn-owl-standee', 'Barn Owl', 'Schleiereule'],
  ],
};

const WAVE12_NEW_STANDEE_IDS: ReadonlySet<string> = new Set(
  ALL_TEN_WORLDS.flatMap((world) => WAVE12_NEW_STANDEES_BY_WORLD[world].map(([id]) => id)),
);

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

const UPGRADED_TIERED_TOWER_IDS: readonly string[] = [
  'space-rocket-stage',
  'ocean-lighthouse-stage',
  'castle-watchtower',
];

const ALL_TIERED_STAGE_IDS: readonly string[] = [
  ...MIGRATED_TIERED_CENTERPIECE_IDS,
  ...NEW_TIERED_BUILDING_IDS,
  ...UPGRADED_TIERED_TOWER_IDS,
];

const SKY_BLENDED_UPPER_TIER_IDS: readonly string[] = [
  'space-rocket-stage',
  'space-dome-vfold',
  'space-launch-tower',
  'ocean-lighthouse-stage',
  'ocean-harbor-beacon',
  'castle-watchtower',
  'castle-grand-spire',
  'winter-chalet-vfold',
  'winter-clock-tower',
  'spring-pagoda-vfold',
  'autumn-barn-vfold',
  'autumn-windmill-tower',
];

const MIGRATED_MIDSTAGE_PARALLEL_IDS: readonly string[] = [
  'autumn-pumpkin-cart',
  'spring-garden-gate',
  'space-rover-vfold',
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

describe('Foldorio CC0-1.0 Modular Catalog (125 Recipes & 50 Standees across 10 Worlds)', () => {
  it('contains all 125 expected recipes and 50 standees (5 per world, Core +2 / Bonus +1 order) with unique IDs and WinAnsi EN+DE names', () => {
    expect(ALL_RECIPES).toHaveLength(125);
    expect(CASTLE_RECIPES).toHaveLength(13);
    expect(WOODLAND_RECIPES).toHaveLength(12);
    expect(OCEAN_RECIPES).toHaveLength(13);
    expect(SPACE_RECIPES).toHaveLength(13);
    expect(DINO_RECIPES).toHaveLength(12);
    expect(REEF_RECIPES).toHaveLength(12);
    expect(WINTER_RECIPES).toHaveLength(13);
    expect(ARCTIC_RECIPES).toHaveLength(12);
    expect(SPRING_RECIPES).toHaveLength(12);
    expect(AUTUMN_RECIPES).toHaveLength(13);
    expect(Object.keys(CATALOG_BY_ID)).toHaveLength(ALL_RECIPES.length + SURFACE_STAMPS.length);

    const allStandees = ALL_RECIPES.filter((r) => r.primitive === 'standee');
    expect(allStandees).toHaveLength(50);
    expect(WAVE12_NEW_STANDEE_IDS.size).toBe(30);

    for (const world of ALL_TEN_WORLDS) {
      const worldRecipes = getRecipesByWorld(world);
      expect(worldRecipes, `World ${world} count`).toHaveLength(EXPECTED_WORLD_COUNTS[world]);
      const worldStandees = worldRecipes.filter((r) => r.primitive === 'standee');
      expect(worldStandees, `World ${world} standee count`).toHaveLength(5);

      // Last 3 standees in each world must be the Wave 12 expansion in exact Core +2, Bonus +1 order
      const expectedNew = WAVE12_NEW_STANDEES_BY_WORLD[world];
      const trailingThree = worldStandees.slice(2);
      expect(
        trailingThree.map((r) => r.id),
        `World ${world} Wave 12 standee order (Core +2, Bonus +1)`,
      ).toEqual(expectedNew.map(([id]) => id));

      for (const [id, en, de] of expectedNew) {
        const recipe = getRecipeById(id);
        expect(recipe?.name.en, `${id} EN name`).toBe(en);
        expect(recipe?.name.de, `${id} DE name`).toBe(de);
      }
    }

    for (const id of EXPECTED_125_IDS) {
      const recipe = getRecipeById(id);
      expect(recipe, `Missing recipe ${id}`).toBeDefined();
      expect(recipe?.name.en.trim().length).toBeGreaterThan(0);
      expect(recipe?.name.de.trim().length).toBeGreaterThan(0);
      expect(isWinAnsiSafe(recipe?.name.en ?? ''), `Non-WinAnsi EN name for ${id}`).toBe(true);
      expect(isWinAnsiSafe(recipe?.name.de ?? ''), `Non-WinAnsi DE name for ${id}`).toBe(true);
    }
  });

  it('uses matte gouache L* >= 55 colors across all 125 recipes and 10 curated palettes', () => {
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
          if (spec.upper.ridgeWidthMm !== undefined) {
            expect(spec.upper.ridgeWidthMm).toBeGreaterThanOrEqual(
              SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM,
            );
            expect(spec.upper.ridgeWidthMm).toBeGreaterThanOrEqual(spec.upper.widthMm * 0.5 - 0.01);
          }
        } else if (spec.primitive === 'parallel-stage') {
          expect(spec.artByPanel['stage-riser']?.length ?? 0).toBeGreaterThan(0);
          if (spec.ridgeWidthMm !== undefined) {
            expect(spec.ridgeWidthMm).toBeGreaterThanOrEqual(
              SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_MIN_MM,
            );
            expect(spec.ridgeWidthMm).toBeGreaterThanOrEqual(sizeMm.widthMm * 0.5 - 0.01);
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

  it('passes verifyScene, scissors-safe, and 0 interior cutouts on 160 gsm and 250 gsm for all 125 recipes', () => {
    for (const recipe of ALL_RECIPES) {
      const [minScale, maxScale] = recipe.safeScaleRange;
      for (const stock of ['office-80', 'school-160', 'cardstock-250'] as const) {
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

  it('compiles all 13 tiered-stage buildings (5 centerpieces + 5 bonus towers + 3 upgraded starter towers) as paired lower/upper mechanisms and 3 mid-stage props as parallel-stage', () => {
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

    for (const id of MIGRATED_MIDSTAGE_PARALLEL_IDS) {
      const recipe = getRecipeById(id);
      expect(recipe, `Missing parallel-stage recipe ${id}`).toBeDefined();
      expect(recipe?.primitive, `${id} should use parallel-stage primitive`).toBe('parallel-stage');
      if (!recipe) continue;

      const doc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
      const compiled = compileScene(doc, CATALOG_BY_ID);
      expect(compiled.mechanisms).toHaveLength(1);
      expect(compiled.mechanisms[0]?.kind).toBe('parallel-stage');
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

  it('guarantees zero interior cuts and single closed outer cut perimeter on EVERY catalog recipe and starter world', () => {
    for (const starter of STARTER_SCENES) {
      const compiled = compileScene(starter, CATALOG_BY_ID);
      const flat = unfoldScene(compiled, { pageSize: 'A4' });
      for (const piece of flat.pieces) {
        expect(piece.cutOutlines, `${starter.id} -> ${piece.id} cutOutlines`).toHaveLength(1);
        expect(hasInteriorCutPath(piece), `${starter.id} -> ${piece.id} must have zero interior cuts`).toBe(false);
      }
    }

    for (const recipe of ALL_RECIPES) {
      if (recipe.primitive === 'decal') continue;
      const doc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
      const compiled = compileScene(doc, CATALOG_BY_ID);
      const flat = unfoldScene(compiled, { pageSize: 'A4' });
      for (const piece of flat.pieces) {
        expect(piece.cutOutlines, `${recipe.id} -> ${piece.id} cutOutlines`).toHaveLength(1);
        expect(hasInteriorCutPath(piece), `${recipe.id} -> ${piece.id} must have zero interior cuts`).toBe(false);
      }
    }
  });

  it('validates all 50 standees (front+back art, 14 mm floorFlap, topBridge >= 12.0/12.2 mm, warm high-L* trim, and valid thumbnails)', () => {
    const allStandees = ALL_RECIPES.filter((r) => r.primitive === 'standee');
    expect(allStandees).toHaveLength(50);

    for (const recipe of allStandees) {
      expect(recipe.allowedZones, `${recipe.id} allowedZones`).toEqual(['floor-standee']);
      const isNewWave12 = WAVE12_NEW_STANDEE_IDS.has(recipe.id);
      const trimHex = recipe.defaultPalette.trim.toLowerCase();
      expect(
        hexToCieLightness(trimHex),
        `${recipe.id} trim (${trimHex}) must be high-L* warm cream/white`,
      ).toBeGreaterThanOrEqual(90);
      if (isNewWave12) {
        expect(trimHex, `${recipe.id} Wave 12 protective halo trim must be #faf7f0`).toBe('#faf7f0');
      }

      const [minScale, maxScale] = recipe.safeScaleRange;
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
        expect(spec.primitive).toBe('standee');
        if (spec.primitive !== 'standee') continue;

        expect(spec.floorFlapMm, `${recipe.id} scale=${scale} floorFlapMm`).toBe(14);
        expect(
          spec.topBridgeWidthMm,
          `${recipe.id} scale=${scale} topBridgeWidthMm >= 12.0 mm`,
        ).toBeGreaterThanOrEqual(12.0);
        if (isNewWave12) {
          expect(
            spec.topBridgeWidthMm,
            `${recipe.id} scale=${scale} Wave 12 topBridgeWidthMm >= 12.2 mm`,
          ).toBeGreaterThanOrEqual(12.2);
        }
        expect(spec.frontArt.length, `${recipe.id} frontArt non-empty`).toBeGreaterThan(0);
        expect(spec.backArt?.length ?? 0, `${recipe.id} backArt non-empty`).toBeGreaterThan(0);
      }

      // Verify compiled scene expands non-empty 'standee-front' and 'standee-back' decals
      const doc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
      const compiled = compileScene(doc, CATALOG_BY_ID);
      expect(compiled.standees).toHaveLength(1);
      const compiledStandee = compiled.standees[0]!;
      const frontDecals = compiledStandee.frontDecals ?? [];
      const backDecals = compiledStandee.backDecals ?? [];
      expect(frontDecals.length, `${recipe.id} compiled standee-front decals`).toBeGreaterThan(0);
      expect(backDecals.length, `${recipe.id} compiled standee-back decals`).toBeGreaterThan(0);
      expect(
        frontDecals.every((d) => d.panel === 'standee-front'),
        `${recipe.id} frontDecals panel`,
      ).toBe(true);
      expect(
        backDecals.every((d) => d.panel === 'standee-back'),
        `${recipe.id} backDecals panel`,
      ).toBe(true);

      // Verify clean SVG thumbnail rendering
      const thumbSvg = renderRecipeThumbnailSvg(recipe);
      expect(thumbSvg.startsWith('<svg '), `${recipe.id} thumbnail starts with <svg`).toBe(true);
      expect(thumbSvg.endsWith('</svg>'), `${recipe.id} thumbnail ends with </svg>`).toBe(true);
      expect(thumbSvg, `${recipe.id} thumbnail must not contain NaN`).not.toContain('NaN');
      expect(thumbSvg, `${recipe.id} thumbnail must not contain undefined`).not.toContain(
        'undefined',
      );
    }
  });

  it('verifies all 50 standees (R18/R19/R20): grounded shadow backing, zero opaque trim cover, fixedHex human skin across all 10 palettes, and backgroundColor propagation across 3D, Print, and Thumbnails', () => {
    const allStandees = ALL_RECIPES.filter((r) => r.primitive === 'standee');
    expect(allStandees).toHaveLength(50);

    // Verify curated backdrop swatches (7 pastels, L* >= 78) and inclusive skin constants (L* >= 58)
    const skinPalette = [SKIN_PEACH, SKIN_HONEY, SKIN_CARAMEL, SKIN_CHESTNUT] as const;
    const skinHexSet = new Set(skinPalette.map((h) => h.toLowerCase()));
    for (const skinHex of skinPalette) {
      expect(hexToCieLightness(skinHex), `Skin tone ${skinHex} L* >= 58`).toBeGreaterThanOrEqual(58);
    }
    expect(STANDEE_BACKDROP_SWATCHES).toHaveLength(7);
    expect(DEFAULT_STANDEE_BACKDROP_HEX.toLowerCase()).toBe('#faf5e8');
    for (const sw of STANDEE_BACKDROP_SWATCHES) {
      expect(sw.hex).toMatch(/^#[0-9a-f]{6}$/i);
      expect(hexToCieLightness(sw.hex), `Backdrop swatch ${sw.id} (${sw.hex}) L* >= 78`).toBeGreaterThanOrEqual(78);
      expect(isWinAnsiSafe(sw.labelEn), `Backdrop EN label ${sw.id}`).toBe(true);
      expect(isWinAnsiSafe(sw.labelDe), `Backdrop DE label ${sw.id}`).toBe(true);
    }

    const HUMAN_STANDEE_IDS: ReadonlySet<string> = new Set([
      'castle-knight-standee',
      'castle-princess-standee',
      'castle-wizard-standee',
      'woodland-camper-standee',
      'ocean-captain-standee',
      'ocean-sailor-standee',
      'space-astronaut-standee',
      'space-commander-standee',
      'dino-explorer-standee',
      'reef-diver-standee',
      'reef-mermaid-standee',
      'winter-sledder-standee',
      'winter-skater-standee',
      'arctic-explorer-standee',
      'spring-gardener-standee',
      'autumn-farmer-standee',
    ]);

    const customBg = '#d8ebf6'; // Sky Mist pastel

    for (const recipe of allStandees) {
      const spec = recipe.buildProfile(recipe.nominalSizeMm, recipe.defaultPalette, {
        stageWidthMm: 180,
        stageHalfDepthMm: 63,
      });
      expect(spec.primitive).toBe('standee');
      if (spec.primitive !== 'standee') continue;

      const backArt = spec.backArt ?? [];
      expect(spec.frontArt.length, `${recipe.id} rich front art`).toBeGreaterThanOrEqual(12);
      expect(backArt.length, `${recipe.id} rich back art`).toBeGreaterThanOrEqual(6);

      // Grounded shadow backing on both front and back; zero opaque full-card trim cover blocking backgroundColor
      const hasGroundedShadow = (art: readonly ArtPrimitive[]): boolean =>
        art.some(
          (p) =>
            p.kind === 'poly' &&
            p.stroke === 'none' &&
            p.bwFill === 'white' &&
            (p.opacity ?? 1) > 0 &&
            (p.opacity ?? 1) <= 0.45,
        );
      expect(hasGroundedShadow(spec.frontArt), `${recipe.id} front grounded shadow backing`).toBe(true);
      expect(hasGroundedShadow(backArt), `${recipe.id} back grounded shadow backing`).toBe(true);

      const hasOpaqueCover = (art: readonly ArtPrimitive[]): boolean =>
        art.some((p) => p.kind === 'poly' && p.stroke === 'none' && (p.opacity ?? 1) >= 0.8);
      expect(hasOpaqueCover(spec.frontArt), `${recipe.id} must not block backgroundColor with opaque trim polygon`).toBe(false);
      expect(hasOpaqueCover(backArt), `${recipe.id} back must not block backgroundColor with opaque trim polygon`).toBe(false);

      // Human standee skin & face audit (R20)
      if (HUMAN_STANDEE_IDS.has(recipe.id)) {
        const skinPrims = spec.frontArt.filter(
          (p) => p.fixedHex !== undefined && skinHexSet.has(p.fixedHex.toLowerCase()),
        );
        expect(
          skinPrims.length,
          `${recipe.id} must lock warm natural skin via fixedHex`,
        ).toBeGreaterThan(0);

        const h = recipe.nominalSizeMm.heightMm;
        const foliageFacePrims = spec.frontArt.filter(
          (p) =>
            p.kind === 'circle' &&
            p.role === 'foliage' &&
            !p.fixedHex &&
            p.cy >= h * 0.55 &&
            p.r >= 2.2,
        );
        expect(
          foliageFacePrims,
          `${recipe.id} must NEVER map a human face to landscape role:'foliage'`,
        ).toEqual([]);

        // Verify natural warm skin persists across ALL 10 curated outfit swatch palettes
        const expectedSkinHex = skinPrims[0]!.fixedHex!.toLowerCase();
        const baseDoc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
        for (const sw of CURATED_SWATCH_PALETTES) {
          const recoloredDoc: FoldorioDocument = {
            ...baseDoc,
            standees: baseDoc.standees.map((st) => ({
              ...st,
              customColors: sw.colors,
            })),
          };
          const compiledSw = compileScene(recoloredDoc, CATALOG_BY_ID);
          const frontDecalColors = new Set(
            (compiledSw.standees[0]?.frontDecals ?? []).map((d) => d.fill.toLowerCase()),
          );
          expect(
            frontDecalColors.has(expectedSkinHex),
            `${recipe.id} must keep fixedHex skin (${expectedSkinHex}) under palette ${sw.id}`,
          ).toBe(true);
        }
      }

      // Clean backgroundColor propagation across 3D, Print (Color & B&W), and Thumbnails (R18)
      const doc = buildTestDocForRecipe(recipe, 'school-160', 1.0);
      const coloredDoc: FoldorioDocument = {
        ...doc,
        standees: doc.standees.map((st) => ({
          ...st,
          backgroundColor: customBg,
        })),
      };
      const compiledColored = compileScene(coloredDoc, CATALOG_BY_ID);
      expect(compiledColored.standees[0]?.backgroundColor?.toLowerCase()).toBe(customBg);

      // 1) 3D kinematics panels
      const solved = solveStagePose(compiledColored, 90);
      expect(solved.standees).toHaveLength(1);
      const solvedSt = solved.standees[0]!;
      expect(solvedSt.frontPanel.color.toLowerCase(), `${recipe.id} 3D frontPanel.color`).toBe(customBg);
      expect(solvedSt.backPanel.color.toLowerCase(), `${recipe.id} 3D backPanel.color`).toBe(customBg);
      expect(solvedSt.basePanel.color.toLowerCase(), `${recipe.id} 3D basePanel.color`).toBe(customBg);

      // 2) Print unfold & Color vs B&W Coloring-Page SVG
      const flatColor = unfoldScene(compiledColored, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
      const standeePiece = flatColor.pieces.find((p) => p.kind === 'standee');
      expect(standeePiece, `${recipe.id} unfolded standee piece`).toBeDefined();
      const standeePanelFills = (standeePiece?.fillPolygons ?? [])
        .filter((fp) => fp.layer === 'panel')
        .map((fp) => fp.fill.toLowerCase());
      expect(
        standeePanelFills.filter((c) => c === customBg).length,
        `${recipe.id} unfolded front+back panel fills must use backgroundColor`,
      ).toBeGreaterThanOrEqual(2);

      // 3) Thumbnails (Color propagates backgroundColor; Coloring-Page forces #FFFFFF)
      const colorThumb = renderRecipeThumbnailSvg(recipe, { backgroundColor: customBg });
      expect(colorThumb.toLowerCase(), `${recipe.id} Color thumbnail propagates backgroundColor`).toContain(customBg);
      const bwThumb = renderRecipeThumbnailSvg(recipe, {
        colorMode: 'coloring-page',
        backgroundColor: customBg,
      });
      expect(bwThumb.toLowerCase(), `${recipe.id} B&W thumbnail omits pastel backgroundColor`).not.toContain(customBg);
      expect(bwThumb.toUpperCase(), `${recipe.id} B&W thumbnail uses #FFFFFF`).toContain('#FFFFFF');
    }

    // Spot-check Color vs B&W Print SVG export for standee backgroundColor propagation
    const princessRecipe = getRecipeById('castle-princess-standee')!;
    const princessDoc = buildTestDocForRecipe(princessRecipe, 'school-160', 1.0);
    const tintedPrincessDoc: FoldorioDocument = {
      ...princessDoc,
      standees: princessDoc.standees.map((st) => ({ ...st, backgroundColor: '#e5ddf4' })),
    };
    const compiledPrincess = compileScene(tintedPrincessDoc, CATALOG_BY_ID);
    const flatPrincessColor = unfoldScene(compiledPrincess, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
    });
    const svgPrincessColor = exportPreviewSvgPages(compiledPrincess, flatPrincessColor, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
    });
    expect(svgPrincessColor[0]?.svg.toLowerCase()).toContain('#e5ddf4');

    const flatPrincessBw = unfoldScene(compiledPrincess, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'en',
    });
    const svgPrincessBw = exportPreviewSvgPages(compiledPrincess, flatPrincessBw, {
      pageSize: 'A4',
      colorMode: 'coloring-page',
      locale: 'en',
    });
    expect(svgPrincessBw[0]?.svg.toLowerCase()).not.toContain('#e5ddf4');
  });

  it('enforces B&W Coloring-Page art hygiene across all 125 recipes (no opaque stroke:none blobs; glows/shadows/cheeks/halos keep opacity < 0.999)', () => {
    const assertPanelHygiene = (
      recipeId: string,
      panel: string,
      art: readonly ArtPrimitive[] | undefined,
    ): void => {
      if (!art) return;
      for (let i = 0; i < art.length; i += 1) {
        const prim = art[i]!;
        if (prim.kind !== 'polyline' && prim.stroke === 'none') {
          expect(
            prim.opacity,
            `${recipeId} [${panel}#${i}] (${prim.kind}, role=${prim.role}) uses stroke:'none' without opacity < 0.999 (would render as an opaque black-outlined blob in B&W Coloring-Page mode)`,
          ).toBeDefined();
          expect(
            prim.opacity ?? 1,
            `${recipeId} [${panel}#${i}] stroke:'none' opacity must be < 0.999 for B&W skip`,
          ).toBeLessThan(0.999);
          expect(
            prim.opacity ?? 0,
            `${recipeId} [${panel}#${i}] stroke:'none' opacity must be > 0`,
          ).toBeGreaterThan(0);
          expect(
            prim.bwFill,
            `${recipeId} [${panel}#${i}] stroke:'none' should declare bwFill:'white'`,
          ).toBe('white');
        }
      }
    };

    for (const recipe of ALL_RECIPES) {
      const [minScale, maxScale] = recipe.safeScaleRange;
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
        if (spec.primitive === 'tiered-stage') {
          assertPanelHygiene(recipe.id, 'lower:stage-riser', spec.lower.artByPanel['stage-riser']);
          assertPanelHygiene(recipe.id, 'lower:stage-deck', spec.lower.artByPanel['stage-deck']);
          assertPanelHygiene(recipe.id, 'upper:stage-riser', spec.upper.artByPanel['stage-riser']);
          assertPanelHygiene(recipe.id, 'upper:stage-deck', spec.upper.artByPanel['stage-deck']);
        } else if (spec.primitive === 'parallel-stage') {
          assertPanelHygiene(recipe.id, 'stage-riser', spec.artByPanel['stage-riser']);
          assertPanelHygiene(recipe.id, 'stage-deck', spec.artByPanel['stage-deck']);
        } else if (spec.primitive === 'v-fold') {
          assertPanelHygiene(recipe.id, 'v-front-wing', spec.artByPanel['v-front-wing']);
          assertPanelHygiene(recipe.id, 'v-back-wing', spec.artByPanel['v-back-wing']);
        } else if (spec.primitive === 'cross-bridge') {
          assertPanelHygiene(recipe.id, 'cross-bridge', spec.artByPanel['cross-bridge']);
        } else if (spec.primitive === 'standee') {
          assertPanelHygiene(recipe.id, 'standee-front', spec.frontArt);
          assertPanelHygiene(recipe.id, 'standee-back', spec.backArt);
        } else if (spec.primitive === 'decal') {
          assertPanelHygiene(recipe.id, 'decal', spec.art);
        }
      }
    }
  });

  it('builds Launch Pad Rocket as a 2-story tiered-stage (rocket body + 3D glue-on nose cone cap, zero flat top circle, P1a/P1b unfold & Build Guide)', () => {
    const rocketRecipe = getRecipeById('space-rocket-stage')!;
    expect(rocketRecipe).toBeDefined();
    expect(rocketRecipe.primitive).toBe('tiered-stage');

    // 1. Profile is a 2-story tiered-stage with no flat circle on lower deck and tapered upper nose cone
    const spec = rocketRecipe.buildProfile(rocketRecipe.nominalSizeMm, rocketRecipe.defaultPalette, {
      stageWidthMm: 180,
      stageHalfDepthMm: 63,
    });
    expect(spec.primitive).toBe('tiered-stage');
    if (spec.primitive !== 'tiered-stage') return;
    expect(spec.lower.artByPanel['stage-deck']?.some((a) => a.kind === 'circle')).toBe(false);
    expect(spec.upper.offsetXMm).toBeGreaterThan(0);
    expect(spec.upper.ridgeWidthMm).toBeLessThan(spec.upper.widthMm);

    // 2. Compile, verify & solve 0°..180° kinematics on both 160 & 250 gsm
    for (const stock of ['school-160', 'cardstock-250'] as const) {
      const base = createBlankStageDocument({ preset: 'classroom-1sheet', paperStockId: stock });
      const doc: FoldorioDocument = {
        ...base,
        objects: [
          {
            id: 'rocket-1',
            source: 'catalog',
            recipeId: 'space-rocket-stage',
            zone: 'mid-stage',
            xMm: 0,
            depthSlot: 'mid',
            scale: 1,
          },
        ],
      };
      const compiled = compileScene(doc, CATALOG_BY_ID);
      expect(compiled.mechanisms).toHaveLength(2);
      const lower = compiled.mechanisms.find((m) => m.id === 'rocket-1')!;
      const upper = compiled.mechanisms.find((m) => m.id === 'rocket-1__upper')!;
      expect(lower.kind).toBe('parallel-stage');
      expect(upper.kind).toBe('parallel-stage');
      if (upper.kind === 'parallel-stage') {
        expect(upper.parentMount).toEqual({ parentId: 'rocket-1', surface: 'stage-back-hinge' });
        expect(upper.xCenterMm).toBeGreaterThan(0);
      }

      const report = verifyScene(compiled);
      expect(report.valid, `${stock} verify errors`).toBe(true);
      expect(report.diagnostics.filter((d) => d.severity === 'warning')).toHaveLength(0);

      // 3D pose stands at ~39 mm at 90° and folds completely flat at 0° & 180°
      const pose90 = solveStagePose(compiled, 90);
      const upperPose90 = pose90.mechanisms.find((m) => m.mechanismId === 'rocket-1__upper')!;
      expect(upperPose90.boundingBox.maxY).toBeGreaterThan(38.5);

      const pose0 = solveStagePose(compiled, 0);
      const pose180 = solveStagePose(compiled, 180);
      for (const mPose of pose0.mechanisms) {
        expect(mPose.boundingBox.maxY).toBeLessThan(0.6);
        expect(mPose.boundingBox.maxZ).toBeLessThanOrEqual(
          63 - 3 - 2 * compiled.paperStock.thicknessMm + 1e-3,
        );
      }
      for (const mPose of pose180.mechanisms) {
        expect(mPose.boundingBox.maxY).toBeLessThan(0.6);
      }

      // Unfold produces P1a (Lower) + P1b (Upper) with hosted glue zone on P1a's deck
      const flat = unfoldScene(compiled, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
      const lowerPiece = flat.pieces.find((p) => p.objectId === 'rocket-1')!;
      const upperPiece = flat.pieces.find((p) => p.objectId === 'rocket-1__upper')!;
      expect(lowerPiece.pieceCode).toBe('P1a');
      expect(upperPiece.pieceCode).toBe('P1b');
      expect(lowerPiece.label).toBe('Launch Pad Rocket (Lower)');
      expect(lowerPiece.labelDe).toBe('Startrampe (Unten)');
      expect(upperPiece.label).toBe('Launch Pad Rocket (Upper)');
      expect(upperPiece.labelDe).toBe('Startrampe (Oben)');
      expect(lowerPiece.glueZones).toHaveLength(1);
      expect(lowerPiece.glueZones[0]!.objectId).toBe('rocket-1__upper');
      expect(upperPiece.cutOutlines).toHaveLength(1);
      expect(hasInteriorCutPath(upperPiece)).toBe(false);

      // Build Guide aligns 1:1 with P1a and P1b
      const guide = buildAssemblyGuide(compiled, flat);
      const mechSteps = guide.steps.filter((s) => s.kind === 'mechanism');
      expect(mechSteps.map((s) => s.pieceLabel)).toEqual(['P1a', 'P1b']);
      expect(mechSteps[0]!.titleEn).toBe('Launch Pad Rocket (Lower)');
      expect(mechSteps[1]!.titleEn).toBe('Launch Pad Rocket (Upper)');
      expect(mechSteps[1]!.titleDe).toBe('Startrampe (Oben)');
    }

    // 3. flipX mirrors upper nose cone offset cleanly across center and passes verification
    const flippedDoc: FoldorioDocument = {
      ...createBlankStageDocument({ preset: 'classroom-1sheet', paperStockId: 'cardstock-250' }),
      objects: [
        {
          id: 'rocket-flip',
          source: 'catalog',
          recipeId: 'space-rocket-stage',
          zone: 'mid-stage',
          xMm: 0,
          depthSlot: 'mid',
          scale: 1,
          flipX: true,
        },
      ],
    };
    const flippedCompiled = compileScene(flippedDoc, CATALOG_BY_ID);
    const flippedUpper = flippedCompiled.mechanisms.find((m) => m.id === 'rocket-flip__upper')!;
    if (flippedUpper.kind === 'parallel-stage') {
      expect(flippedUpper.xCenterMm).toBeLessThan(0);
    }
    expect(verifyScene(flippedCompiled).valid).toBe(true);

    // 4. Thumbnail SVG renders both lower and upper tiers cleanly
    const thumbSvg = renderRecipeThumbnailSvg(rocketRecipe);
    expect(thumbSvg).toContain('data-tier="lower"');
    expect(thumbSvg).toContain('data-tier="upper"');
    expect(thumbSvg).not.toContain('NaN');
  });

  it('builds Striped Lighthouse and Corner Watchtower as 2-story tiered-stage towers with sky-blended caps, fold-flat 0°..180°, P1a/P1b unfold & Build Guide', () => {
    for (const { id, labelEn, labelDe } of [
      { id: 'ocean-lighthouse-stage', labelEn: 'Striped Lighthouse', labelDe: 'Leuchtturm' },
      { id: 'castle-watchtower', labelEn: 'Corner Watchtower', labelDe: 'Wachturm' },
    ] as const) {
      const recipe = getRecipeById(id)!;
      expect(recipe).toBeDefined();
      expect(recipe.primitive).toBe('tiered-stage');

      const spec = recipe.buildProfile(recipe.nominalSizeMm, recipe.defaultPalette, {
        stageWidthMm: 180,
        stageHalfDepthMm: 63,
      });
      expect(spec.primitive).toBe('tiered-stage');
      if (spec.primitive !== 'tiered-stage') continue;
      expect(spec.upper.blendBackgroundWithStage).toBe(true);
      expect(spec.upper.artByPanel['stage-deck'] ?? []).toHaveLength(0);
      expect(spec.upper.ridgeWidthMm).toBeLessThan(spec.upper.widthMm);

      for (const stock of ['office-80', 'school-160', 'cardstock-250'] as const) {
        const base = createBlankStageDocument({ preset: 'classroom-1sheet', paperStockId: stock });
        const doc: FoldorioDocument = {
          ...base,
          objects: [
            {
              id: `${id}-obj`,
              source: 'catalog',
              recipeId: id,
              zone: 'mid-stage',
              xMm: -56,
              depthSlot: 'mid',
              scale: 1,
            },
          ],
        };
        const compiled = compileScene(doc, CATALOG_BY_ID);
        expect(compiled.mechanisms).toHaveLength(2);
        const report = verifyScene(compiled);
        expect(report.valid, `${id} (${stock}) verify valid`).toBe(true);
        expect(report.diagnostics.filter((d) => d.severity === 'warning')).toHaveLength(0);

        const pose90 = solveStagePose(compiled, 90);
        const upperPose90 = pose90.mechanisms.find((m) => m.mechanismId === `${id}-obj__upper`)!;
        expect(upperPose90.boundingBox.maxY).toBeGreaterThan(38.5);

        const pose0 = solveStagePose(compiled, 0);
        const pose180 = solveStagePose(compiled, 180);
        for (const mPose of pose0.mechanisms) {
          expect(mPose.boundingBox.maxY).toBeLessThan(0.6);
          expect(mPose.boundingBox.maxZ).toBeLessThanOrEqual(
            63 - 3 - 2 * compiled.paperStock.thicknessMm + 1e-3,
          );
        }
        for (const mPose of pose180.mechanisms) {
          expect(mPose.boundingBox.maxY).toBeLessThan(0.6);
        }

        const flat = unfoldScene(compiled, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
        const lowerPiece = flat.pieces.find((p) => p.objectId === `${id}-obj`)!;
        const upperPiece = flat.pieces.find((p) => p.objectId === `${id}-obj__upper`)!;
        expect(lowerPiece.pieceCode).toBe('P1a');
        expect(upperPiece.pieceCode).toBe('P1b');
        expect(lowerPiece.label).toBe(`${labelEn} (Lower)`);
        expect(lowerPiece.labelDe).toBe(`${labelDe} (Unten)`);
        expect(upperPiece.label).toBe(`${labelEn} (Upper)`);
        expect(upperPiece.labelDe).toBe(`${labelDe} (Oben)`);
        expect(lowerPiece.glueZones).toHaveLength(1);
        expect(hasInteriorCutPath(lowerPiece)).toBe(false);
        expect(hasInteriorCutPath(upperPiece)).toBe(false);

        const guide = buildAssemblyGuide(compiled, flat);
        const mechSteps = guide.steps.filter((s) => s.kind === 'mechanism');
        expect(mechSteps.map((s) => s.pieceLabel)).toEqual(['P1a', 'P1b']);
      }

      // flipX verification
      const flippedDoc: FoldorioDocument = {
        ...createBlankStageDocument({ preset: 'classroom-1sheet', paperStockId: 'cardstock-250' }),
        objects: [
          {
            id: `${id}-flip`,
            source: 'catalog',
            recipeId: id,
            zone: 'mid-stage',
            xMm: 0,
            depthSlot: 'mid',
            scale: 1,
            flipX: true,
          },
        ],
      };
      expect(verifyScene(compileScene(flippedDoc, CATALOG_BY_ID)).valid).toBe(true);
    }
  });

  it('enforces stage-deck hygiene across all 33 stage recipes and sky-blended backdrop propagation on all 12 sculpted upper tiers', () => {
    const stageRecipes = ALL_RECIPES.filter(
      (r) => r.primitive === 'parallel-stage' || r.primitive === 'tiered-stage',
    );
    expect(stageRecipes).toHaveLength(33);

    for (const recipe of stageRecipes) {
      const spec = recipe.buildProfile(recipe.nominalSizeMm, recipe.defaultPalette, {
        stageWidthMm: 180,
        stageHalfDepthMm: 63,
      });
      const decks: readonly (readonly ArtPrimitive[] | undefined)[] =
        spec.primitive === 'tiered-stage'
          ? [spec.lower.artByPanel['stage-deck'], spec.upper.artByPanel['stage-deck']]
          : spec.primitive === 'parallel-stage'
            ? [spec.artByPanel['stage-deck']]
            : [];
      for (const deck of decks) {
        expect(
          deck?.some((a) => a.kind === 'circle') ?? false,
          `${recipe.id} stage-deck must not contain flat top-down circles`,
        ).toBe(false);
      }
    }

    const customSkyHex = '#b7d4ea';
    for (const id of SKY_BLENDED_UPPER_TIER_IDS) {
      const recipe = getRecipeById(id)!;
      const spec = recipe.buildProfile(recipe.nominalSizeMm, recipe.defaultPalette, {
        stageWidthMm: 180,
        stageHalfDepthMm: 63,
      });
      expect(spec.primitive, `${id} should be tiered-stage`).toBe('tiered-stage');
      if (spec.primitive !== 'tiered-stage') continue;
      expect(spec.upper.blendBackgroundWithStage, `${id} upper.blendBackgroundWithStage`).toBe(true);
      expect(spec.upper.artByPanel['stage-deck'] ?? [], `${id} upper stage-deck empty`).toHaveLength(0);

      const base = createBlankStageDocument({ preset: 'classroom-1sheet', paperStockId: 'school-160' });
      const zone = recipe.allowedZones[0] === 'backdrop-spine' ? 'backdrop-spine' : 'mid-stage';
      const doc: FoldorioDocument = {
        ...base,
        stage: { ...base.stage, backdropColor: customSkyHex },
        objects: [
          {
            id: `${id}-sky`,
            source: 'catalog',
            recipeId: id,
            zone,
            xMm: 0,
            depthSlot: zone === 'backdrop-spine' ? 'far' : 'mid',
            scale: 1,
          },
        ],
      };
      const compiled = compileScene(doc, CATALOG_BY_ID);
      const upper = compiled.mechanisms.find((m) => m.id === `${id}-sky__upper`);
      expect(upper?.kind).toBe('parallel-stage');
      if (upper?.kind === 'parallel-stage') {
        expect(upper.color).toBe(customSkyHex);
        expect(upper.secondaryColor).toBe(customSkyHex);
      }

      // Color print includes custom sky fill on upper piece; B&W Coloring-Page omits it cleanly
      const flat = unfoldScene(compiled, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
      const upperPiece = flat.pieces.find((p) => p.objectId === `${id}-sky__upper`)!;
      expect(
        upperPiece.fillPolygons.some(
          (fp) => fp.layer === 'panel' && fp.fill.toLowerCase() === customSkyHex,
        ),
      ).toBe(true);

      const bwPages = exportPreviewSvgPages(compiled, flat, { colorMode: 'coloring-page' });
      expect(bwPages[0]?.svg.toLowerCase()).not.toContain(customSkyHex);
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

      // R17: Starters launch clean without fixed default caption plates
      expect(scene.caption).toBeUndefined();
    }
  });

  it('packs all 10 starters onto 1 single sheet on BOTH A4 and US Letter, valid on 160 & 250 gsm, and scissors-safe', () => {
    for (const starter of STARTER_SCENES) {
      for (const stock of ['office-80', 'school-160', 'cardstock-250'] as const) {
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

    expect(polishedWorldRecipes).toBeGreaterThanOrEqual(90);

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
    expect(t('de', 'bookModeBadge')).toBe('Szenen-Set');
    expect(t('de', 'bookSpreadLabel')).toContain('Szene');
    expect(t('de', 'printPaper80Label')).toContain('80 g/m²');
    expect(t('en', 'printPaper80Label')).toContain('80 gsm');

    // v1.1.01 Fold-Guide, Standee Backdrop & Title Plate copy (R15/R16/R17/R18)
    expect(t('en', 'printToggleFoldGuideTitle')).toBe('Fold-Guide');
    expect(t('en', 'printPreviewTabFoldGuide')).toBe('Fold-Guide');
    expect(t('de', 'printToggleFoldGuideTitle')).toBe('Faltanleitung');
    expect(t('de', 'printPreviewTabFoldGuide')).toBe('Faltanleitung');
    expect(t('en', 'standeeBackdropLabel')).toBe('Backdrop');
    expect(t('de', 'standeeBackdropLabel')).toBe('Hintergrund');
    expect(t('en', 'captionAddPlateTitle')).toBe('Add Title Plate');
    expect(t('de', 'captionAddPlateTitle')).toBe('Titelschild hinzufügen');

    expect(getMessages('en')).toBe(EN_MESSAGES);
    expect(getMessages('de')).toBe(DE_MESSAGES);
    expect(['en', 'de']).toContain(detectDefaultLocale());
    expect(detectDefaultPageSize('de')).toBe('A4');
    expect(['A4', 'LETTER']).toContain(detectDefaultPageSize('en'));
  });

  it('matches the first supported language in navigator.languages priority order', () => {
    const origNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const origLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

    try {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: { getItem: () => null },
      });

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { language: 'fr-CH', languages: ['fr-CH', 'de-CH', 'en-US'] },
      });
      expect(detectDefaultLocale()).toBe('de');

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { language: 'en-US', languages: ['en-US', 'de-DE'] },
      });
      expect(detectDefaultLocale()).toBe('en');

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { language: 'es-ES', languages: ['es-ES', 'fr-FR'] },
      });
      expect(detectDefaultLocale()).toBe('en');

      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: { language: 'de-AT' },
      });
      expect(detectDefaultLocale()).toBe('de');
    } finally {
      if (origNavigator) {
        Object.defineProperty(globalThis, 'navigator', origNavigator);
      }
      if (origLocalStorage) {
        Object.defineProperty(globalThis, 'localStorage', origLocalStorage);
      }
    }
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
