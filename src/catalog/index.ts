/**
 * Foldorio CC0-1.0 Modular Catalog & Starter Scenes
 * 125 cohesive modular recipes across 10 worlds (incl. 50 Scissors-Safe standees, 5 per world)
 * + 10 verified 1-sheet starter scenes (2 default standees each)
 * + 24 scissors-free surface texture stamps + 10 curated matte-gouache palettes (all L* >= 55).
 */

import type {
  CatalogMap,
  CatalogRecipe,
  ColorRole,
  FoldorioDocument,
  WorldThemeId,
} from '../core/types.ts';
import { ARCTIC_RECIPES } from './arctic.ts';
import { AUTUMN_RECIPES } from './autumn.ts';
import { CASTLE_RECIPES } from './castle.ts';
import { DINO_RECIPES } from './dino.ts';
import { OCEAN_RECIPES } from './ocean.ts';
import { REEF_RECIPES } from './reef.ts';
import { SPACE_RECIPES } from './space.ts';
import { SPRING_RECIPES } from './spring.ts';
import { getSurfaceStamps, SURFACE_STAMPS } from './stamps.ts';
import { getStarterScene, STARTER_SCENES } from './starters.ts';
import { WINTER_RECIPES } from './winter.ts';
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
  ...WINTER_RECIPES,
  ...ARCTIC_RECIPES,
  ...SPRING_RECIPES,
  ...AUTUMN_RECIPES,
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
  {
    id: 'cozy-cocoa-snow',
    labelEn: 'Cozy Cocoa & Snow',
    labelDe: 'Winterkakao',
    colors: {
      primary: '#d8bea0',
      secondary: '#c8ab8e',
      roof: '#df9a88',
      foliage: '#92baa4',
      accent: '#f4d884',
      trim: '#f7f9fb',
    },
  },
  {
    id: 'polar-aurora',
    labelEn: 'Polar Aurora',
    labelDe: 'Polarlicht',
    colors: {
      primary: '#a4cce0',
      secondary: '#cfe4f2',
      roof: '#cabce2',
      foliage: '#9ed6c4',
      accent: '#f4df8c',
      trim: '#f8fafc',
    },
  },
  {
    id: 'sakura-pastel',
    labelEn: 'Sakura Pastel',
    labelDe: 'Kirschblüte',
    colors: {
      primary: '#f2c4cf',
      secondary: '#e6d6c2',
      roof: '#e49d90',
      foliage: '#9ec8a4',
      accent: '#f4dc8c',
      trim: '#faf5f6',
    },
  },
  {
    id: 'golden-maple',
    labelEn: 'Golden Maple',
    labelDe: 'Herbstahorn',
    colors: {
      primary: '#e8c486',
      secondary: '#d8b48c',
      roof: '#df9480',
      foliage: '#b2c692',
      accent: '#f4d882',
      trim: '#f8f2e6',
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
  ARCTIC_RECIPES,
  AUTUMN_RECIPES,
  CASTLE_RECIPES,
  DINO_RECIPES,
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
};
export type { FoldorioDocument };
