/**
 * Foldorio CC0-1.0 Verified 1-Sheet Starter Scenes
 *
 * All 6 Starter Worlds load on `classroom-1sheet` (180 × 126 mm, school-160, 90°):
 * - 1 stage base + 1 backdrop V-fold + 2 compact parallel-stage props + 2 A-frame standees
 * - 1 stage-parametric 0-cut floor decal + bilingual front-apron SceneCaption
 * - Designed to pack cleanly onto 1 single sheet on BOTH A4 and US Letter (~18–21 min).
 */

import {
  DEFAULT_STAGE_HEIGHT_MM,
  DEFAULT_STAGE_WIDTH_MM,
  FOLDORIO_SCHEMA_VERSION,
  SCISSORS_SAFE_CONSTANTS,
} from '../core/types.ts';
import type { FoldorioDocument, PrintOptions, WorldThemeId } from '../core/types.ts';

const DEFAULT_STARTER_PRINT: PrintOptions = {
  pageSize: 'A4',
  colorMode: 'color',
  marginMm: SCISSORS_SAFE_CONSTANTS.DEFAULT_MARGIN_MM,
  includeCalibrationRuler: true,
  includeGlueOrderStrip: true,
  foldGuideStyle: 'on-piece',
  cricutSvgEnabled: false,
  locale: 'en',
};

export const STORYBOOK_CASTLE_STARTER: FoldorioDocument = {
  schemaVersion: FOLDORIO_SCHEMA_VERSION,
  id: 'starter-storybook-castle',
  title: 'Storybook Castle',
  titleDe: 'Märchenburg',
  worldThemeId: 'storybook-castle',
  defaultAngleDeg: 90,
  stage: {
    preset: 'classroom-1sheet',
    widthMm: DEFAULT_STAGE_WIDTH_MM,
    heightMm: DEFAULT_STAGE_HEIGHT_MM,
    paperStockId: 'school-160',
    edgeMarginMm: 3.0,
    floorColor: '#c9d9b4',     // Sunlit castle meadow
    backdropColor: '#d9e6f2',  // Soft storybook sky
    outerCoverColor: '#e8d7be', // Warm birch parchment
  },
  objects: [
    {
      id: 'castle-keep-1',
      source: 'catalog',
      recipeId: 'castle-keep-vfold',
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    },
    {
      id: 'castle-tower-1',
      source: 'catalog',
      recipeId: 'castle-watchtower',
      zone: 'mid-stage',
      xMm: -56,
      depthSlot: 'mid',
      scale: 1,
    },
    {
      id: 'castle-wall-1',
      source: 'catalog',
      recipeId: 'castle-wall-gate',
      zone: 'mid-stage',
      xMm: 58,
      depthSlot: 'mid',
      scale: 1,
    },
  ],
  standees: [
    {
      id: 'castle-knight-1',
      source: 'catalog',
      recipeId: 'castle-knight-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: -24, z: 36 },
      yawDeg: 14,
      scale: 1,
    },
    {
      id: 'castle-dragon-1',
      source: 'catalog',
      recipeId: 'castle-dragon-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: 24, z: 36 },
      yawDeg: -14,
      scale: 1,
    },
  ],
  decals: [
    {
      id: 'castle-moat-1',
      recipeId: 'castle-moat-decal',
      target: 'stage-floor',
      posMm: { x: 0, y: 0 },
      rotationDeg: 0,
      scale: 1,
    },
  ],
  caption: {
    title: 'Storybook Castle',
    titleDe: 'Märchenburg',
    author: 'Pop-Up Playset',
    authorDe: 'Pop-up-Spielwelt',
    placement: 'front-apron',
    style: 'ribbon',
    color: '#f5efe2',
  },
  print: DEFAULT_STARTER_PRINT,
};

export const WOODLAND_CAMP_STARTER: FoldorioDocument = {
  schemaVersion: FOLDORIO_SCHEMA_VERSION,
  id: 'starter-woodland-camp',
  title: 'Woodland Camp',
  titleDe: 'Waldlager',
  worldThemeId: 'woodland-camp',
  defaultAngleDeg: 90,
  stage: {
    preset: 'classroom-1sheet',
    widthMm: DEFAULT_STAGE_WIDTH_MM,
    heightMm: DEFAULT_STAGE_HEIGHT_MM,
    paperStockId: 'school-160',
    edgeMarginMm: 3.0,
    floorColor: '#c4d8ad',     // Sunlit forest meadow
    backdropColor: '#dfeaf0',  // Crisp alpine sky
    outerCoverColor: '#e4d5bc', // Warm cedar craft cover
  },
  objects: [
    {
      id: 'woodland-mountain-1',
      source: 'catalog',
      recipeId: 'woodland-mountain-vfold',
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    },
    {
      id: 'woodland-cabin-1',
      source: 'catalog',
      recipeId: 'woodland-cabin-stage',
      zone: 'mid-stage',
      xMm: -56,
      depthSlot: 'mid',
      scale: 1,
    },
    {
      id: 'woodland-pines-1',
      source: 'catalog',
      recipeId: 'woodland-pine-grove',
      zone: 'mid-stage',
      xMm: 58,
      depthSlot: 'mid',
      scale: 1,
    },
  ],
  standees: [
    {
      id: 'woodland-fox-1',
      source: 'catalog',
      recipeId: 'woodland-fox-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: -24, z: 36 },
      yawDeg: 12,
      scale: 1,
    },
    {
      id: 'woodland-scout-1',
      source: 'catalog',
      recipeId: 'woodland-camper-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: 24, z: 36 },
      yawDeg: -12,
      scale: 1,
    },
  ],
  decals: [
    {
      id: 'woodland-brook-1',
      recipeId: 'woodland-brook-decal',
      target: 'stage-floor',
      posMm: { x: 0, y: 0 },
      rotationDeg: 0,
      scale: 1,
    },
  ],
  caption: {
    title: 'Woodland Camp',
    titleDe: 'Waldlager',
    author: 'Pop-Up Playset',
    authorDe: 'Pop-up-Spielwelt',
    placement: 'front-apron',
    style: 'ribbon',
    color: '#f5efe2',
  },
  print: DEFAULT_STARTER_PRINT,
};

export const OCEAN_ISLAND_STARTER: FoldorioDocument = {
  schemaVersion: FOLDORIO_SCHEMA_VERSION,
  id: 'starter-ocean-island',
  title: 'Ocean Island',
  titleDe: 'Schatzinsel',
  worldThemeId: 'ocean-island',
  defaultAngleDeg: 90,
  stage: {
    preset: 'classroom-1sheet',
    widthMm: DEFAULT_STAGE_WIDTH_MM,
    heightMm: DEFAULT_STAGE_HEIGHT_MM,
    paperStockId: 'school-160',
    edgeMarginMm: 3.0,
    floorColor: '#ecdcb8',     // Warm sandy island shore
    backdropColor: '#d4e9f2',  // Sunny coastal sky
    outerCoverColor: '#e5d8c2', // Driftwood parchment cover
  },
  objects: [
    {
      id: 'ocean-cove-1',
      source: 'catalog',
      recipeId: 'ocean-cove-vfold',
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    },
    {
      id: 'ocean-lighthouse-1',
      source: 'catalog',
      recipeId: 'ocean-lighthouse-stage',
      zone: 'mid-stage',
      xMm: -56,
      depthSlot: 'mid',
      scale: 1,
    },
    {
      id: 'ocean-wave-1',
      source: 'catalog',
      recipeId: 'ocean-wave-reef',
      zone: 'mid-stage',
      xMm: 58,
      depthSlot: 'mid',
      scale: 1,
    },
  ],
  standees: [
    {
      id: 'ocean-captain-1',
      source: 'catalog',
      recipeId: 'ocean-captain-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: -24, z: 36 },
      yawDeg: 14,
      scale: 1,
    },
    {
      id: 'ocean-chest-1',
      source: 'catalog',
      recipeId: 'ocean-chest-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: 24, z: 36 },
      yawDeg: -14,
      scale: 1,
    },
  ],
  decals: [
    {
      id: 'ocean-lagoon-1',
      recipeId: 'ocean-lagoon-decal',
      target: 'stage-floor',
      posMm: { x: 0, y: 0 },
      rotationDeg: 0,
      scale: 1,
    },
  ],
  caption: {
    title: 'Ocean Island',
    titleDe: 'Schatzinsel',
    author: 'Pop-Up Playset',
    authorDe: 'Pop-up-Spielwelt',
    placement: 'front-apron',
    style: 'ribbon',
    color: '#f5efe2',
  },
  print: DEFAULT_STARTER_PRINT,
};

export const SPACE_STATION_STARTER: FoldorioDocument = {
  schemaVersion: FOLDORIO_SCHEMA_VERSION,
  id: 'starter-space-station',
  title: 'Space Station',
  titleDe: 'Weltraumstation',
  worldThemeId: 'space-station',
  defaultAngleDeg: 90,
  stage: {
    preset: 'classroom-1sheet',
    widthMm: DEFAULT_STAGE_WIDTH_MM,
    heightMm: DEFAULT_STAGE_HEIGHT_MM,
    paperStockId: 'school-160',
    edgeMarginMm: 3.0,
    floorColor: '#cfd6e2',      // Soft lunar regolith mist
    backdropColor: '#c3d3e6',   // Starlit pastel periwinkle sky
    outerCoverColor: '#dce2ec', // Cool orbital panel cover
  },
  objects: [
    {
      id: 'space-dome-1',
      source: 'catalog',
      recipeId: 'space-dome-vfold',
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    },
    {
      id: 'space-rocket-1',
      source: 'catalog',
      recipeId: 'space-rocket-stage',
      zone: 'mid-stage',
      xMm: -56,
      depthSlot: 'mid',
      scale: 1,
    },
    {
      id: 'space-solar-1',
      source: 'catalog',
      recipeId: 'space-solar-wing',
      zone: 'mid-stage',
      xMm: 58,
      depthSlot: 'mid',
      scale: 1,
    },
  ],
  standees: [
    {
      id: 'space-astronaut-1',
      source: 'catalog',
      recipeId: 'space-astronaut-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: -24, z: 36 },
      yawDeg: 14,
      scale: 1,
    },
    {
      id: 'space-bot-1',
      source: 'catalog',
      recipeId: 'space-bot-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: 24, z: 36 },
      yawDeg: -14,
      scale: 1,
    },
  ],
  decals: [
    {
      id: 'space-crater-1',
      recipeId: 'space-crater-decal',
      target: 'stage-floor',
      posMm: { x: 0, y: 0 },
      rotationDeg: 0,
      scale: 1,
    },
  ],
  caption: {
    title: 'Space Station',
    titleDe: 'Weltraumstation',
    author: 'Pop-Up Playset',
    authorDe: 'Pop-up-Spielwelt',
    placement: 'front-apron',
    style: 'ribbon',
    color: '#f5f4ee',
  },
  print: DEFAULT_STARTER_PRINT,
};

export const DINO_VALLEY_STARTER: FoldorioDocument = {
  schemaVersion: FOLDORIO_SCHEMA_VERSION,
  id: 'starter-dino-valley',
  title: 'Dino Valley',
  titleDe: 'Dinotal',
  worldThemeId: 'dino-valley',
  defaultAngleDeg: 90,
  stage: {
    preset: 'classroom-1sheet',
    widthMm: DEFAULT_STAGE_WIDTH_MM,
    heightMm: DEFAULT_STAGE_HEIGHT_MM,
    paperStockId: 'school-160',
    edgeMarginMm: 3.0,
    floorColor: '#d2dbaf',      // Warm prehistoric fern meadow
    backdropColor: '#e8dfcc',   // Sunlit canyon amber sky
    outerCoverColor: '#e4d5bc', // Warm sandstone cover
  },
  objects: [
    {
      id: 'dino-volcano-1',
      source: 'catalog',
      recipeId: 'dino-volcano-vfold',
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    },
    {
      id: 'dino-fern-1',
      source: 'catalog',
      recipeId: 'dino-fern-grove',
      zone: 'mid-stage',
      xMm: -56,
      depthSlot: 'mid',
      scale: 1,
    },
    {
      id: 'dino-arch-1',
      source: 'catalog',
      recipeId: 'dino-rock-arch',
      zone: 'mid-stage',
      xMm: 58,
      depthSlot: 'mid',
      scale: 1,
    },
  ],
  standees: [
    {
      id: 'dino-trex-1',
      source: 'catalog',
      recipeId: 'dino-trex-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: -24, z: 36 },
      yawDeg: 14,
      scale: 1,
    },
    {
      id: 'dino-trike-1',
      source: 'catalog',
      recipeId: 'dino-trike-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: 24, z: 36 },
      yawDeg: -14,
      scale: 1,
    },
  ],
  decals: [
    {
      id: 'dino-tracks-1',
      recipeId: 'dino-tracks-decal',
      target: 'stage-floor',
      posMm: { x: 0, y: 0 },
      rotationDeg: 0,
      scale: 1,
    },
  ],
  caption: {
    title: 'Dino Valley',
    titleDe: 'Dinotal',
    author: 'Pop-Up Playset',
    authorDe: 'Pop-up-Spielwelt',
    placement: 'front-apron',
    style: 'ribbon',
    color: '#f5efe2',
  },
  print: DEFAULT_STARTER_PRINT,
};

export const CORAL_REEF_STARTER: FoldorioDocument = {
  schemaVersion: FOLDORIO_SCHEMA_VERSION,
  id: 'starter-coral-reef',
  title: 'Coral Reef',
  titleDe: 'Korallenriff',
  worldThemeId: 'coral-reef',
  defaultAngleDeg: 90,
  stage: {
    preset: 'classroom-1sheet',
    widthMm: DEFAULT_STAGE_WIDTH_MM,
    heightMm: DEFAULT_STAGE_HEIGHT_MM,
    paperStockId: 'school-160',
    edgeMarginMm: 3.0,
    floorColor: '#e9dcb8',      // Sunlit sandy seabed
    backdropColor: '#c6e5ec',   // Clear turquoise reef water
    outerCoverColor: '#dce8ea', // Seafoam parchment cover
  },
  objects: [
    {
      id: 'reef-arch-1',
      source: 'catalog',
      recipeId: 'reef-arch-vfold',
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    },
    {
      id: 'reef-kelp-1',
      source: 'catalog',
      recipeId: 'reef-kelp-forest',
      zone: 'mid-stage',
      xMm: -56,
      depthSlot: 'mid',
      scale: 1,
    },
    {
      id: 'reef-garden-1',
      source: 'catalog',
      recipeId: 'reef-anemone-mound',
      zone: 'mid-stage',
      xMm: 58,
      depthSlot: 'mid',
      scale: 1,
    },
  ],
  standees: [
    {
      id: 'reef-turtle-1',
      source: 'catalog',
      recipeId: 'reef-turtle-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: -24, z: 36 },
      yawDeg: 14,
      scale: 1,
    },
    {
      id: 'reef-octopus-1',
      source: 'catalog',
      recipeId: 'reef-octopus-standee',
      baseKind: 'a-frame',
      stagePosMm: { x: 24, z: 36 },
      yawDeg: -14,
      scale: 1,
    },
  ],
  decals: [
    {
      id: 'reef-seabed-1',
      recipeId: 'reef-seabed-decal',
      target: 'stage-floor',
      posMm: { x: 0, y: 0 },
      rotationDeg: 0,
      scale: 1,
    },
  ],
  caption: {
    title: 'Coral Reef',
    titleDe: 'Korallenriff',
    author: 'Pop-Up Playset',
    authorDe: 'Pop-up-Spielwelt',
    placement: 'front-apron',
    style: 'ribbon',
    color: '#f5efe2',
  },
  print: DEFAULT_STARTER_PRINT,
};

export const STARTER_SCENES: readonly FoldorioDocument[] = [
  STORYBOOK_CASTLE_STARTER,
  WOODLAND_CAMP_STARTER,
  OCEAN_ISLAND_STARTER,
  SPACE_STATION_STARTER,
  DINO_VALLEY_STARTER,
  CORAL_REEF_STARTER,
];

export function getStarterScene(worldId: Exclude<WorldThemeId, 'custom'>): FoldorioDocument {
  const found = STARTER_SCENES.find((scene) => scene.worldThemeId === worldId);
  return found ?? STORYBOOK_CASTLE_STARTER;
}
