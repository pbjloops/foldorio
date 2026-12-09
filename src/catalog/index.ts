/**
 * Foldorio CC0-1.0 Modular Catalog & Starter Scenes
 * 54 cohesive modular recipes across 6 worlds + 6 verified 1-sheet starter scenes
 * + 14 scissors-free surface texture stamps + 6 curated matte-gouache palettes (all L* >= 55).
 */

import type {
  CatalogMap,
  CatalogRecipe,
  ColorRole,
  FoldorioDocument,
  WorldThemeId,
} from '../core/types.ts';
import { CASTLE_RECIPES } from './castle.ts';
import { DINO_RECIPES } from './dino.ts';
import { OCEAN_RECIPES } from './ocean.ts';
import { REEF_RECIPES } from './reef.ts';
import { SPACE_RECIPES } from './space.ts';
import { getSurfaceStamps, SURFACE_STAMPS } from './stamps.ts';
import { getStarterScene, STARTER_SCENES } from './starters.ts';
import { WOODLAND_RECIPES } from './woodland.ts';

export interface CuratedSwatchPalette {
  readonly id: string;
  readonly labelEn: string;
  readonly labelDe: string;
  readonly colors: Readonly<Record<ColorRole, string>>;
}

export const ALL_RECIPES: readonly CatalogRecipe[] = [
  ...CASTLE_RECIPES,
  ...WOODLAND_RECIPES,
  ...OCEAN_RECIPES,
  ...SPACE_RECIPES,
  ...DINO_RECIPES,
  ...REEF_RECIPES,
];

export const CATALOG_BY_ID: CatalogMap = Object.freeze(
  Object.fromEntries([...ALL_RECIPES, ...SURFACE_STAMPS].map((recipe) => [recipe.id, recipe])),
);

export const CURATED_SWATCH_PALETTES: readonly CuratedSwatchPalette[] = [
  {
    id: 'storybook-stone',
    labelEn: 'Storybook Stone',
    labelDe: 'Burgsandstein',
    colors: {
      primary: '#e5d8c5',
      secondary: '#d4c3aa',
      roof: '#d98f76',
      foliage: '#95ba94',
      accent: '#e6c26e',
      trim: '#f5efe4',
    },
  },
  {
    id: 'woodland-meadow',
    labelEn: 'Woodland Meadow',
    labelDe: 'Waldwiese',
    colors: {
      primary: '#dcb68a',
      secondary: '#c8a074',
      roof: '#d69074',
      foliage: '#93bc94',
      accent: '#ebd07e',
      trim: '#f6f0e4',
    },
  },
  {
    id: 'ocean-breeze',
    labelEn: 'Ocean Breeze',
    labelDe: 'Meeresbrise',
    colors: {
      primary: '#97c8d8',
      secondary: '#edd9b2',
      roof: '#e29482',
      foliage: '#94bd97',
      accent: '#f2d67c',
      trim: '#f8f5ee',
    },
  },
  {
    id: 'berry-blossom',
    labelEn: 'Berry Blossom',
    labelDe: 'Beerenblüte',
    colors: {
      primary: '#e8b8c0',
      secondary: '#d8c5de',
      roof: '#d699b0',
      foliage: '#9ec4ad',
      accent: '#f0cc86',
      trim: '#f9f4f2',
    },
  },
  {
    id: 'sunny-harvest',
    labelEn: 'Sunny Harvest',
    labelDe: 'Sonnenernte',
    colors: {
      primary: '#ebd098',
      secondary: '#dfc19a',
      roof: '#e29e78',
      foliage: '#a8c291',
      accent: '#9cc2d6',
      trim: '#f8f3e8',
    },
  },
  {
    id: 'nordic-frost',
    labelEn: 'Nordic Frost',
    labelDe: 'Nordlicht',
    colors: {
      primary: '#b8d0e0',
      secondary: '#d6e3ec',
      roof: '#d8a4aa',
      foliage: '#9cc2b4',
      accent: '#ebd28a',
      trim: '#f7f8fa',
    },
  },
];

export function getRecipeById(id: string): CatalogRecipe | undefined {
  return CATALOG_BY_ID[id];
}

export function getRecipesByWorld(
  world: Exclude<WorldThemeId, 'custom'>,
): readonly CatalogRecipe[] {
  return ALL_RECIPES.filter((r) => r.world === world);
}

export {
  CASTLE_RECIPES,
  DINO_RECIPES,
  getStarterScene,
  getSurfaceStamps,
  OCEAN_RECIPES,
  REEF_RECIPES,
  SPACE_RECIPES,
  STARTER_SCENES,
  SURFACE_STAMPS,
  WOODLAND_RECIPES,
};
export type { FoldorioDocument };
