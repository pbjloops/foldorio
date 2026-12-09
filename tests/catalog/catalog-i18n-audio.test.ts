import { describe, expect, it } from 'vitest';
import { createPaperSfxEngine } from '../../src/audio/index.ts';
import {
  ALL_RECIPES,
  CATALOG_BY_ID,
  CURATED_SWATCH_PALETTES,
  getRecipeById,
  getRecipesByWorld,
  getStarterScene,
  getSurfaceStamps,
  STARTER_SCENES,
  SURFACE_STAMPS,
} from '../../src/catalog/index.ts';
import {
  DE_MESSAGES,
  detectDefaultLocale,
  detectDefaultPageSize,
  EN_MESSAGES,
  getMessages,
  t,
} from '../../src/i18n/index.ts';
import { compileScene, SCISSORS_SAFE_CONSTANTS, unfoldScene } from '../../src/core/index.ts';
import type { ArtPrimitive, ColorRole, FoldorioDocument } from '../../src/core/types.ts';

const COLOR_ROLES: readonly ColorRole[] = [
  'primary',
  'secondary',
  'roof',
  'foliage',
  'accent',
  'trim',
];

const EXPECTED_27_IDS: readonly string[] = [
  // Castle (9)
  'castle-keep-vfold',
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
  // Ocean (9)
  'ocean-cove-vfold',
  'ocean-lighthouse-stage',
  'ocean-wave-reef',
  'ocean-palm-vfold',
  'ocean-dock-bridge',
  'ocean-sun-gulls',
  'ocean-lagoon-decal',
  'ocean-captain-standee',
  'ocean-chest-standee',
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

describe('Foldorio CC0-1.0 Modular Catalog (27 Recipes)', () => {
  it('contains all 27 expected recipes with 9 per world and unique IDs', () => {
    expect(ALL_RECIPES).toHaveLength(27);
    expect(Object.keys(CATALOG_BY_ID)).toHaveLength(ALL_RECIPES.length + SURFACE_STAMPS.length);
    expect(getRecipesByWorld('storybook-castle')).toHaveLength(9);
    expect(getRecipesByWorld('woodland-camp')).toHaveLength(9);
    expect(getRecipesByWorld('ocean-island')).toHaveLength(9);

    for (const id of EXPECTED_27_IDS) {
      const recipe = getRecipeById(id);
      expect(recipe, `Missing recipe ${id}`).toBeDefined();
      expect(recipe?.name.en.trim().length).toBeGreaterThan(0);
      expect(recipe?.name.de.trim().length).toBeGreaterThan(0);
    }
  });

  it('uses matte gouache L* >= 55 colors across all recipes and 6 curated palettes', () => {
    expect(CURATED_SWATCH_PALETTES).toHaveLength(6);
    for (const pal of CURATED_SWATCH_PALETTES) {
      expect(pal.labelEn.trim().length).toBeGreaterThan(0);
      expect(pal.labelDe.trim().length).toBeGreaterThan(0);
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

        if (spec.primitive === 'parallel-stage') {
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
            ).toBeGreaterThanOrEqual(sizeMm.widthMm * SCISSORS_SAFE_CONSTANTS.RIDGE_CREST_BRIDGE_RATIO - 0.01);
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
});

describe('Foldorio 3 Verified 1-Sheet Starter Scenes', () => {
  it('defines all 3 starter worlds with classroom-1sheet defaults and valid recipes', () => {
    expect(STARTER_SCENES).toHaveLength(3);
    for (const worldId of ['storybook-castle', 'woodland-camp', 'ocean-island'] as const) {
      const scene = getStarterScene(worldId);
      expect(scene.worldThemeId).toBe(worldId);
      expect(scene.stage.preset).toBe('classroom-1sheet');
      expect(scene.stage.widthMm).toBe(180);
      expect(scene.stage.heightMm).toBe(126);
      expect(scene.stage.paperStockId).toBe('school-160');
      expect(scene.defaultAngleDeg).toBe(90);
      expect(scene.print.colorMode).toBe('color');

      // 1 backdrop V-fold + 2 compact parallel-stage props
      expect(scene.objects).toHaveLength(3);
      for (const obj of scene.objects) {
        const recipe = getRecipeById(obj.recipeId);
        expect(recipe).toBeDefined();
        expect(recipe?.world).toBe(worldId);
      }

      // 2 closed-base A-frame standees separated cleanly and clear of front-apron caption
      expect(scene.standees).toHaveLength(2);
      const [s0, s1] = scene.standees;
      expect(s0?.baseKind).toBe('a-frame');
      expect(s1?.baseKind).toBe('a-frame');
      if (s0 && s1) {
        expect(Math.abs(s0.stagePosMm.x - s1.stagePosMm.x)).toBeGreaterThanOrEqual(32);
        expect(s0.stagePosMm.z).toBeLessThanOrEqual(40);
        expect(s1.stagePosMm.z).toBeLessThanOrEqual(40);
      }

      // 1 stage-parametric floor decal
      expect(scene.decals).toHaveLength(1);
      expect(getRecipeById(scene.decals[0]?.recipeId ?? '')?.primitive).toBe('decal');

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
});

describe('Foldorio Wave 2 Surface Texture Stamps (0 Cuts)', () => {
  const EXPECTED_FLOOR_STAMP_IDS: readonly string[] = [
    'stamp-cobblestones',
    'stamp-flowers',
    'stamp-waves',
    'stamp-footprints',
    'stamp-campfire',
    'stamp-stepping-stones',
    'stamp-treasure-x',
    'stamp-clover-meadow',
  ];

  const EXPECTED_BACKDROP_STAMP_IDS: readonly string[] = [
    'stamp-stars',
    'stamp-clouds',
    'stamp-moon',
    'stamp-birds',
    'stamp-rainbow',
    'stamp-hills',
  ];

  it('exports 14 unique 0-cut stamps (8 floor + 6 backdrop) resolvable via CATALOG_BY_ID', () => {
    expect(SURFACE_STAMPS.length).toBeGreaterThanOrEqual(12);
    expect(SURFACE_STAMPS).toHaveLength(14);
    expect(getSurfaceStamps()).toHaveLength(14);
    expect(getSurfaceStamps('stage-floor')).toHaveLength(8);
    expect(getSurfaceStamps('stage-backdrop')).toHaveLength(6);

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
    expect(enKeys.length).toBeGreaterThan(80);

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

  it('uses authentic German craft vocabulary and helpers work cleanly', () => {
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
