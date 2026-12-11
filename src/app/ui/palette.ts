/**
 * 4-Tab Story Palette Component:
 * Worlds | Buildings & Props | Characters | Decor & Title
 * (including Draw/Photo Custom Cutouts Shelf, Surface Texture Stamps 0-Cuts Shelf,
 * and Book-Report SceneCaption editor).
 * Supports both 1-tap Pick-then-Tap-Zone placement and pointer Drag-and-Drop onto the 3D stage.
 */

import { ALL_RECIPES, CATALOG_BY_ID } from '../../catalog/index.ts';
import { customAssetToRecipe } from '../../core/custom/index.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../../core/types.ts';
import type {
  CatalogRecipe,
  CustomAssetSpec,
  CustomTargetPrimitive,
  LocaleId,
  SceneCaption,
  StagePresetId,
  WorldThemeId,
} from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import { LIBRARY_MAX_ENTRIES } from '../persistence.ts';
import type { SavedLibraryEntry } from '../persistence.ts';
import { el, ICONS, renderRecipeThumbnailSvg } from './types.ts';
import type { PaletteTab, StudioAppState } from './types.ts';

export interface PaletteCallbacks {
  readonly onSelectPaletteTab: (tab: PaletteTab) => void;
  readonly onSelectWorld: (world: Exclude<WorldThemeId, 'custom'> | 'blank') => void;
  readonly onSelectStageSize: (preset: Exclude<StagePresetId, 'custom'>) => void;
  readonly onPickRecipe: (recipeId: string | null) => void;
  readonly onPointerDragRecipe: (recipe: CatalogRecipe, startEvent: PointerEvent) => void;
  readonly onUpdateCaption: (caption: SceneCaption | undefined) => void;
  readonly onSaveJson: () => void;
  readonly onOpenJson: () => void;
  readonly onTurnIntoBook: () => void;
  readonly onLaunchWinterBook: () => void;
  readonly onUpdateBookMeta: (patch: {
    readonly title?: string;
    readonly author?: string;
    readonly coverColor?: string;
  }) => void;
  readonly onSaveBookJson: () => void;
  readonly onOpenBookJson: () => void;
  readonly onOpenDrawCutout: (defaultTarget: CustomTargetPrimitive) => void;
  readonly onOpenPhotoCutout: (defaultTarget: CustomTargetPrimitive) => void;
  readonly onDeleteCustomAsset: (assetId: string) => void;
  readonly onSaveToLibrary: () => void;
  readonly onOpenLibraryEntry: (entryId: string) => void;
  readonly onRenameLibraryEntry: (entryId: string, nextTitle: string) => void;
  readonly onDuplicateLibraryEntry: (entryId: string) => void;
  readonly onDeleteLibraryEntry: (entryId: string) => void;
}

export interface PaletteComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
  focusCaptionEditor(): void;
  closeThemePopover(): boolean;
}

type StampFilter = 'all' | 'stage-floor' | 'stage-backdrop';
type ThemedWorldId = Exclude<WorldThemeId, 'custom'>;
type WorldFilterId = 'all' | ThemedWorldId;

type WorldTitleKey =
  | 'worldStorybookCastle'
  | 'worldWoodlandCamp'
  | 'worldOceanIsland'
  | 'worldSpaceStation'
  | 'worldDinoValley'
  | 'worldCoralReef'
  | 'worldWinterVillage'
  | 'worldArcticCove'
  | 'worldSpringGarden'
  | 'worldAutumnMeadow'
  | 'worldBlankStage';

const WORLD_CARDS: readonly {
  readonly id: ThemedWorldId | 'blank';
  readonly testId: string;
  readonly titleKey: WorldTitleKey;
  readonly accent: string;
  readonly secondary: string;
  readonly isWinter?: boolean;
  readonly seasonStyle?: 'spring' | 'autumn';
  readonly svg: string;
}[] = [
  {
    id: 'storybook-castle',
    testId: 'world-card-storybook-castle',
    titleKey: 'worldStorybookCastle',
    accent: '#d98a4e',
    secondary: '#7da87b',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="34" width="72" height="16" rx="4" fill="#9bc28c" stroke="#25292e" stroke-width="1.8"/><rect x="22" y="14" width="36" height="28" rx="3" fill="#e8d8c3" stroke="#25292e" stroke-width="1.8"/><path d="M22 14h8v5h6v-5h8v5h6v-5h8v7H22z" fill="#d9c3a7" stroke="#25292e" stroke-width="1.5"/><path d="M34 42V30a6 6 0 0 1 12 0v12z" fill="#8b5e3c" stroke="#25292e" stroke-width="1.6"/><polygon points="20,14 27,4 34,14" fill="#c95b42" stroke="#25292e" stroke-width="1.6"/></svg>`,
  },
  {
    id: 'woodland-camp',
    testId: 'world-card-woodland-camp',
    titleKey: 'worldWoodlandCamp',
    accent: '#4a8b62',
    secondary: '#c87d4b',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="34" width="72" height="16" rx="4" fill="#a8c98a" stroke="#25292e" stroke-width="1.8"/><polygon points="14,36 32,10 50,36" fill="#5e9668" stroke="#25292e" stroke-width="1.8" stroke-linejoin="round"/><polygon points="26,19 32,10 38,19" fill="#fffdf7" stroke="#25292e" stroke-width="1.3"/><rect x="44" y="24" width="22" height="16" rx="2" fill="#c98a5b" stroke="#25292e" stroke-width="1.7"/><polygon points="41,25 55,15 69,25" fill="#9e5a3c" stroke="#25292e" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'ocean-island',
    testId: 'world-card-ocean-island',
    titleKey: 'worldOceanIsland',
    accent: '#4b98b8',
    secondary: '#e8c474',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="32" width="72" height="18" rx="4" fill="#6fb6cf" stroke="#25292e" stroke-width="1.8"/><ellipse cx="40" cy="36" rx="24" ry="8" fill="#ebd08c" stroke="#25292e" stroke-width="1.6"/><rect x="34" y="14" width="12" height="22" rx="2" fill="#fffdf7" stroke="#25292e" stroke-width="1.7"/><rect x="34" y="20" width="12" height="5" fill="#d95d47"/><polygon points="32,14 40,7 48,14" fill="#d95d47" stroke="#25292e" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'space-station',
    testId: 'world-card-space-station',
    titleKey: 'worldSpaceStation',
    accent: '#6f85b8',
    secondary: '#e8b954',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="4" width="72" height="32" rx="4" fill="#8ea4c8" stroke="#25292e" stroke-width="1.6"/><rect x="4" y="34" width="72" height="16" rx="4" fill="#d3d0c8" stroke="#25292e" stroke-width="1.8"/><circle cx="17" cy="14" r="2" fill="#fffdf7"/><circle cx="64" cy="12" r="2.2" fill="#f5de8a"/><circle cx="54" cy="18" r="1.4" fill="#fffdf7"/><path d="M18 36a11 11 0 0 1 22 0z" fill="#e6edf5" stroke="#25292e" stroke-width="1.6"/><ellipse cx="55" cy="42" rx="7" ry="2.5" fill="#b8b5ad"/><path d="M51 36V19c0-5 4-10 6-12 2 2 6 7 6 12v17z" fill="#fffdf7" stroke="#25292e" stroke-width="1.7" stroke-linejoin="round"/><circle cx="57" cy="22" r="3" fill="#7cb6d4" stroke="#25292e" stroke-width="1.3"/><polygon points="51,29 45,36 51,36" fill="#d96b52" stroke="#25292e" stroke-width="1.4"/><polygon points="63,29 69,36 63,36" fill="#d96b52" stroke="#25292e" stroke-width="1.4"/></svg>`,
  },
  {
    id: 'dino-valley',
    testId: 'world-card-dino-valley',
    titleKey: 'worldDinoValley',
    accent: '#7ea66d',
    secondary: '#d98a5e',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="34" width="72" height="16" rx="4" fill="#b7d18f" stroke="#25292e" stroke-width="1.8"/><polygon points="10,36 27,11 44,36" fill="#b88c6f" stroke="#25292e" stroke-width="1.7" stroke-linejoin="round"/><path d="M22 18 L27 11 L32 18 L29 17 L27 20 L25 17 Z" fill="#e27a53" stroke="#25292e" stroke-width="1.2" stroke-linejoin="round"/><circle cx="26" cy="7" r="3" fill="#f5efe4" stroke="#25292e" stroke-width="1.2"/><circle cx="32" cy="6" r="2.2" fill="#f5efe4" stroke="#25292e" stroke-width="1.2"/><path d="M44 39 C44 31 53 30 57 32 L61 20 C62 17 67 17 67 21 L65 23 L62 23 L60 39 Z" fill="#73a974" stroke="#25292e" stroke-width="1.7" stroke-linejoin="round"/><circle cx="64.5" cy="19.5" r="1" fill="#25292e"/></svg>`,
  },
  {
    id: 'coral-reef',
    testId: 'world-card-coral-reef',
    titleKey: 'worldCoralReef',
    accent: '#e0897c',
    secondary: '#76bfbe',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="4" width="72" height="32" rx="4" fill="#9ed8dc" stroke="#25292e" stroke-width="1.6"/><rect x="4" y="34" width="72" height="16" rx="4" fill="#efd9ab" stroke="#25292e" stroke-width="1.8"/><path d="M18 39 V25 M18 31 L12 24 M18 29 L24 22 M28 39 V28 M28 32 L34 26" stroke="#e07a6b" stroke-width="4.2" stroke-linecap="round"/><path d="M18 39 V25 M18 31 L12 24 M18 29 L24 22 M28 39 V28 M28 32 L34 26" stroke="#25292e" stroke-width="1.1" stroke-linecap="round" fill="none"/><ellipse cx="53" cy="21" rx="9" ry="5.5" fill="#f0c869" stroke="#25292e" stroke-width="1.6"/><polygon points="62,21 69,16 69,26" fill="#e6945c" stroke="#25292e" stroke-width="1.5" stroke-linejoin="round"/><circle cx="49" cy="20" r="1.2" fill="#25292e"/><circle cx="38" cy="12" r="2" fill="#fffdf7" stroke="#25292e" stroke-width="1"/><circle cx="43" cy="9" r="1.4" fill="#fffdf7" stroke="#25292e" stroke-width="1"/></svg>`,
  },
  {
    id: 'winter-village',
    testId: 'world-card-winter-village',
    titleKey: 'worldWinterVillage',
    accent: '#5b92b8',
    secondary: '#c98b5b',
    isWinter: true,
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="4" width="72" height="32" rx="4" fill="#d7eaf7" stroke="#25292e" stroke-width="1.6"/><rect x="4" y="34" width="72" height="16" rx="4" fill="#f2f7fb" stroke="#25292e" stroke-width="1.8"/><circle cx="15" cy="11" r="1.6" fill="#ffffff"/><circle cx="31" cy="9" r="1.3" fill="#ffffff"/><circle cx="65" cy="11" r="1.6" fill="#ffffff"/><polygon points="10,38 20,16 30,38" fill="#467c60" stroke="#25292e" stroke-width="1.6" stroke-linejoin="round"/><polygon points="15,24 20,16 25,24" fill="#ffffff" stroke="#25292e" stroke-width="1.2" stroke-linejoin="round"/><rect x="57" y="13" width="6" height="9" rx="1" fill="#a85947" stroke="#25292e" stroke-width="1.4"/><rect x="37" y="23" width="28" height="17" rx="2" fill="#c98b5b" stroke="#25292e" stroke-width="1.7"/><polygon points="33,25 51,12 69,25" fill="#9c4e3e" stroke="#25292e" stroke-width="1.7" stroke-linejoin="round"/><path d="M33 24 L51 11 L69 24 L64 25 L51 16 L38 25 Z" fill="#ffffff" stroke="#25292e" stroke-width="1.3" stroke-linejoin="round"/><rect x="42" y="28" width="7" height="6" rx="1" fill="#f7d574" stroke="#25292e" stroke-width="1.3"/><rect x="53" y="30" width="7" height="10" rx="1" fill="#7c4e32" stroke="#25292e" stroke-width="1.3"/></svg>`,
  },
  {
    id: 'arctic-cove',
    testId: 'world-card-arctic-cove',
    titleKey: 'worldArcticCove',
    accent: '#4b8fb8',
    secondary: '#7fd1c2',
    isWinter: true,
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="4" width="72" height="32" rx="4" fill="#8bb4d6" stroke="#25292e" stroke-width="1.6"/><path d="M9 15 Q26 7 42 14 T71 11" fill="none" stroke="#8be3cc" stroke-width="4" stroke-linecap="round" opacity="0.85"/><path d="M12 19 Q30 12 46 18 T70 16" fill="none" stroke="#c8e7fb" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/><rect x="4" y="34" width="72" height="16" rx="4" fill="#5e9ec2" stroke="#25292e" stroke-width="1.8"/><polygon points="9,36 22,14 35,36" fill="#d9eefb" stroke="#25292e" stroke-width="1.6" stroke-linejoin="round"/><polygon points="22,14 29,36 35,36" fill="#b4d6ee" stroke="#25292e" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="52" cy="40" rx="20" ry="6" fill="#eef7fc" stroke="#25292e" stroke-width="1.5"/><path d="M38 39 A14 14 0 0 1 66 39 Z" fill="#ffffff" stroke="#25292e" stroke-width="1.7"/><path d="M41 33 H63 M45 28 H59" stroke="#9ec4df" stroke-width="1.2"/><path d="M47 39 V33 A5 5 0 0 1 57 33 V39 Z" fill="#4f7fa1" stroke="#25292e" stroke-width="1.4"/></svg>`,
  },
  {
    id: 'spring-garden',
    testId: 'world-card-spring-garden',
    titleKey: 'worldSpringGarden',
    accent: '#e49db3',
    secondary: '#9dc78c',
    seasonStyle: 'spring',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="4" width="72" height="32" rx="4" fill="#fcecf2" stroke="#25292e" stroke-width="1.6"/><rect x="4" y="34" width="72" height="16" rx="4" fill="#b3d498" stroke="#25292e" stroke-width="1.8"/><ellipse cx="44" cy="43" rx="22" ry="5.5" fill="#8bc9d6" stroke="#25292e" stroke-width="1.4"/><path d="M27 42 Q44 31 61 42" fill="none" stroke="#c96b59" stroke-width="3.2" stroke-linecap="round"/><path d="M27 42 Q44 31 61 42" fill="none" stroke="#25292e" stroke-width="1" stroke-linecap="round"/><rect x="46" y="21" width="18" height="14" rx="1.5" fill="#fdf5e6" stroke="#25292e" stroke-width="1.5"/><path d="M41 22 Q55 15 69 22 L66 24 H44 Z" fill="#d97266" stroke="#25292e" stroke-width="1.5" stroke-linejoin="round"/><path d="M44 16 Q55 10 66 16 L63 18 H47 Z" fill="#d97266" stroke="#25292e" stroke-width="1.4" stroke-linejoin="round"/><path d="M18 37 V23 M18 27 L12 22 M18 25 L24 21" stroke="#8c6248" stroke-width="2.4" stroke-linecap="round"/><circle cx="13" cy="20" r="5.2" fill="#f4b6c8" stroke="#25292e" stroke-width="1.3"/><circle cx="20" cy="17" r="6" fill="#f8cedb" stroke="#25292e" stroke-width="1.3"/><circle cx="26" cy="21" r="4.5" fill="#f4b6c8" stroke="#25292e" stroke-width="1.3"/><circle cx="34" cy="13" r="1.4" fill="#f29cb5"/><circle cx="39" cy="17" r="1.2" fill="#f6bfd0"/><circle cx="32" cy="23" r="1.2" fill="#f29cb5"/></svg>`,
  },
  {
    id: 'autumn-meadow',
    testId: 'world-card-autumn-meadow',
    titleKey: 'worldAutumnMeadow',
    accent: '#d97c48',
    secondary: '#e6b152',
    seasonStyle: 'autumn',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><rect x="4" y="4" width="72" height="32" rx="4" fill="#fbf0da" stroke="#25292e" stroke-width="1.6"/><rect x="4" y="34" width="72" height="16" rx="4" fill="#d7c384" stroke="#25292e" stroke-width="1.8"/><rect x="13" y="21" width="28" height="17" rx="1.5" fill="#cf614b" stroke="#25292e" stroke-width="1.6"/><polygon points="10,22 27,10 44,22" fill="#9c4d3b" stroke="#25292e" stroke-width="1.6" stroke-linejoin="round"/><rect x="22" y="27" width="10" height="11" rx="1" fill="#fdf5e6" stroke="#25292e" stroke-width="1.3"/><path d="M22 27 L32 38 M32 27 L22 38" stroke="#c9614b" stroke-width="1.2"/><rect x="24.5" y="16" width="5" height="5" rx="0.8" fill="#fdf5e6" stroke="#25292e" stroke-width="1.2"/><path d="M58 37 V23" stroke="#855b3c" stroke-width="2.6" stroke-linecap="round"/><circle cx="52" cy="21" r="5.6" fill="#e6a64c" stroke="#25292e" stroke-width="1.3"/><circle cx="60" cy="17" r="6.2" fill="#e8be5a" stroke="#25292e" stroke-width="1.3"/><circle cx="65" cy="22" r="5" fill="#d97c48" stroke="#25292e" stroke-width="1.3"/><ellipse cx="47" cy="41" rx="5.5" ry="4.2" fill="#e88a3c" stroke="#25292e" stroke-width="1.4"/><path d="M47 36.8 V35" stroke="#5b7a44" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="57" cy="43" rx="4.2" ry="3.2" fill="#eba046" stroke="#25292e" stroke-width="1.3"/><path d="M57 39.8 V38.2" stroke="#5b7a44" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  },
  {
    id: 'blank',
    testId: 'world-card-blank',
    titleKey: 'worldBlankStage',
    accent: '#8c969e',
    secondary: '#eadcc6',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><path d="M10 38 L40 46 L70 38 L70 14 L40 22 L10 14 Z" fill="#fffdf7" stroke="#25292e" stroke-width="1.8" stroke-linejoin="round"/><line x1="40" y1="22" x2="40" y2="46" stroke="#2e8b6f" stroke-width="1.8" stroke-dasharray="3 2"/></svg>`,
  },
];

const WORLD_FILTERS: readonly {
  readonly id: WorldFilterId;
  readonly testId: string;
  readonly titleKey: 'worldFilterAll' | Exclude<WorldTitleKey, 'worldBlankStage'>;
}[] = [
  { id: 'all', testId: 'world-filter-all', titleKey: 'worldFilterAll' },
  {
    id: 'storybook-castle',
    testId: 'world-filter-storybook-castle',
    titleKey: 'worldStorybookCastle',
  },
  {
    id: 'woodland-camp',
    testId: 'world-filter-woodland-camp',
    titleKey: 'worldWoodlandCamp',
  },
  {
    id: 'ocean-island',
    testId: 'world-filter-ocean-island',
    titleKey: 'worldOceanIsland',
  },
  {
    id: 'space-station',
    testId: 'world-filter-space-station',
    titleKey: 'worldSpaceStation',
  },
  {
    id: 'dino-valley',
    testId: 'world-filter-dino-valley',
    titleKey: 'worldDinoValley',
  },
  {
    id: 'coral-reef',
    testId: 'world-filter-coral-reef',
    titleKey: 'worldCoralReef',
  },
  {
    id: 'winter-village',
    testId: 'world-filter-winter-village',
    titleKey: 'worldWinterVillage',
  },
  {
    id: 'arctic-cove',
    testId: 'world-filter-arctic-cove',
    titleKey: 'worldArcticCove',
  },
  {
    id: 'spring-garden',
    testId: 'world-filter-spring-garden',
    titleKey: 'worldSpringGarden',
  },
  {
    id: 'autumn-meadow',
    testId: 'world-filter-autumn-meadow',
    titleKey: 'worldAutumnMeadow',
  },
];

const BOOK_COVER_SWATCHES: readonly {
  readonly hex: string;
  readonly labelEn: string;
  readonly labelDe: string;
}[] = [
  { hex: '#e8d7be', labelEn: 'Birch Parchment', labelDe: 'Birkenpergament' },
  { hex: '#9fc4a2', labelEn: 'Sage Meadow', labelDe: 'Salbeiwiese' },
  { hex: '#e09f84', labelEn: 'Terracotta Clay', labelDe: 'Terrakotta' },
  { hex: '#9cc5dc', labelEn: 'Harbor Sky', labelDe: 'Himmelblau' },
  { hex: '#ebd084', labelEn: 'Sunlit Gold', labelDe: 'Sonnengold' },
  { hex: '#dfb5c4', labelEn: 'Berry Blossom', labelDe: 'Beerenblüte' },
];

function getStampTarget(recipe: CatalogRecipe): 'stage-floor' | 'stage-backdrop' {
  try {
    const spec = recipe.buildProfile(recipe.nominalSizeMm, recipe.defaultPalette, {
      stageWidthMm: 180,
      stageHalfDepthMm: 63,
    });
    if (spec.primitive === 'decal') {
      return spec.target;
    }
  } catch {
    // Fallback below
  }
  return 'stage-floor';
}

export function createPalette(callbacks: PaletteCallbacks): PaletteComponent {
  const root = el('aside', 'f-palette', {
    'data-testid': 'palette-drawer',
  });

  // 4-tab header
  const tabsRow = el('div', 'f-palette-tabs', { role: 'tablist' });
  const tabDefs: readonly { readonly id: PaletteTab; readonly testId: string }[] = [
    { id: 'worlds', testId: 'palette-tab-worlds' },
    { id: 'buildings', testId: 'palette-tab-buildings' },
    { id: 'characters', testId: 'palette-tab-characters' },
    { id: 'decor', testId: 'palette-tab-decor' },
  ];
  const tabButtons = new Map<PaletteTab, HTMLButtonElement>();
  for (const def of tabDefs) {
    const btn = el('button', 'f-palette-tab', {
      type: 'button',
      role: 'tab',
      'data-testid': def.testId,
    });
    btn.addEventListener('click', () => callbacks.onSelectPaletteTab(def.id));
    tabButtons.set(def.id, btn);
    tabsRow.append(btn);
  }

  // Pending tap-to-place banner
  const pendingBanner = el('div', 'f-pending-banner hidden');
  const pendingText = el('span', 'f-pending-text');
  const pendingCancel = el('button', 'f-btn f-btn-ghost f-btn-sm', { type: 'button' });
  pendingCancel.addEventListener('click', () => callbacks.onPickRecipe(null));
  pendingBanner.append(pendingText, pendingCancel);

  // Shared Draw / Photo Cutout CTA bar (visible on Buildings & Props and Characters tabs)
  const customCtaBar = el('div', 'f-custom-cta-bar hidden');
  const btnDrawCutout = el('button', 'f-btn f-btn-primary f-custom-cta-btn', {
    type: 'button',
    'data-testid': 'btn-draw-cutout',
  });
  const btnUploadCutout = el('button', 'f-btn f-btn-outline f-custom-cta-btn', {
    type: 'button',
    'data-testid': 'btn-upload-cutout',
  });
  customCtaBar.append(btnDrawCutout, btnUploadCutout);

  // Sticky 2-part Theme Picker Header + Visual Popover (visible on Buildings & Props and Characters tabs)
  const worldSvgById = new Map<ThemedWorldId, string>();
  for (const wc of WORLD_CARDS) {
    if (wc.id !== 'blank') {
      worldSvgById.set(wc.id, wc.svg);
    }
  }
  const themedWorldFilters = WORLD_FILTERS.filter(
    (wf): wf is { readonly id: ThemedWorldId; readonly testId: string; readonly titleKey: Exclude<WorldTitleKey, 'worldBlankStage'> } =>
      wf.id !== 'all',
  );
  const worldTitleKeyById = new Map<ThemedWorldId, Exclude<WorldTitleKey, 'worldBlankStage'>>();
  for (const wf of themedWorldFilters) {
    worldTitleKeyById.set(wf.id, wf.titleKey);
  }

  const themePickerHeader = el('div', 'f-theme-picker-header hidden');

  const themeTriggerBtn = el('button', 'f-theme-picker-trigger', {
    type: 'button',
    'data-testid': 'theme-picker-trigger',
    'aria-haspopup': 'listbox',
    'aria-expanded': 'false',
  });
  const themeTriggerEmblem = el('span', 'f-theme-trigger-emblem');
  const themeTriggerName = el('span', 'f-theme-trigger-name');
  const themeTriggerCount = el('span', 'f-theme-trigger-count');
  const themeTriggerCaret = el('span', 'f-theme-trigger-caret');
  themeTriggerCaret.innerHTML = ICONS.chevronDown;
  themeTriggerBtn.append(
    themeTriggerEmblem,
    themeTriggerName,
    themeTriggerCount,
    themeTriggerCaret,
  );

  const themeScopeRow = el('div', 'f-theme-scope-toggle', {
    role: 'group',
  });
  const btnScopeCurrent = el('button', 'f-theme-scope-btn', {
    type: 'button',
    'data-testid': 'theme-scope-current',
    'aria-pressed': 'true',
  });
  const scopeCurrentStar = el('span', 'f-theme-scope-star');
  scopeCurrentStar.innerHTML = ICONS.star;
  const scopeCurrentLabel = el('span');
  btnScopeCurrent.append(scopeCurrentStar, scopeCurrentLabel);

  const btnScopeAll = el('button', 'f-theme-scope-btn', {
    type: 'button',
    'data-testid': 'theme-scope-all',
    'aria-pressed': 'false',
  });
  themeScopeRow.append(btnScopeCurrent, btnScopeAll);

  const themePopover = el('div', 'f-theme-picker-popover hidden', {
    role: 'listbox',
    'data-testid': 'theme-picker-popover',
  });
  const worldFilterButtons = new Map<
    WorldFilterId,
    { readonly btn: HTMLButtonElement; readonly nameEl: HTMLElement; readonly countEl: HTMLElement }
  >();

  // Top full-width "All Themes" option
  const allThemesBtn = el('button', 'f-theme-pop-option f-theme-pop-all', {
    type: 'button',
    role: 'option',
    'data-testid': 'world-filter-all',
    'aria-selected': 'false',
  });
  const allThemesEmblem = el('span', 'f-theme-pop-emblem f-theme-pop-emblem-all');
  allThemesEmblem.innerHTML = ICONS.grid;
  const allThemesName = el('span', 'f-theme-pop-name');
  const allThemesCount = el('span', 'f-theme-pop-count');
  allThemesBtn.append(allThemesEmblem, allThemesName, allThemesCount);
  worldFilterButtons.set('all', {
    btn: allThemesBtn,
    nameEl: allThemesName,
    countEl: allThemesCount,
  });

  // 2-column grid of all 10 worlds
  const themePopGrid = el('div', 'f-theme-pop-grid');
  for (const wf of themedWorldFilters) {
    const optBtn = el('button', 'f-theme-pop-option', {
      type: 'button',
      role: 'option',
      'data-testid': wf.testId,
      'aria-selected': 'false',
    });
    const emblem = el('span', 'f-theme-pop-emblem');
    emblem.innerHTML = worldSvgById.get(wf.id) ?? '';
    const nameEl = el('span', 'f-theme-pop-name');
    const countEl = el('span', 'f-theme-pop-count');
    optBtn.append(emblem, nameEl, countEl);
    worldFilterButtons.set(wf.id, { btn: optBtn, nameEl, countEl });
    themePopGrid.append(optBtn);
  }
  themePopover.append(allThemesBtn, themePopGrid);
  themePickerHeader.append(themeTriggerBtn, themeScopeRow, themePopover);

  // Scrollable content body
  const body = el('div', 'f-palette-body');

  // Panel 1: Worlds
  const worldsPanel = el('div', 'f-palette-panel');

  // Wave 7: Offline "My Saved Worlds" Gallery Section
  const savedWorldsSection = el('section', 'f-saved-worlds-section', {
    'data-testid': 'saved-worlds-section',
  });
  const savedWorldsHeader = el('div', 'f-saved-worlds-header');
  const savedWorldsHeading = el('h3', 'f-section-label');
  const savedWorldsCount = el('span', 'f-saved-worlds-count');
  savedWorldsHeader.append(savedWorldsHeading, savedWorldsCount);

  const btnSaveLibrary = el('button', 'f-btn f-btn-primary f-saved-save-btn', {
    type: 'button',
    'data-testid': 'btn-save-library',
  });
  btnSaveLibrary.addEventListener('click', () => callbacks.onSaveToLibrary());

  const savedWorldsEmpty = el('p', 'f-saved-worlds-empty');
  const savedWorldsStrip = el('div', 'f-saved-worlds-strip hidden', {
    role: 'list',
  });
  savedWorldsSection.append(
    savedWorldsHeader,
    btnSaveLibrary,
    savedWorldsEmpty,
    savedWorldsStrip,
  );

  const worldGrid = el('div', 'f-world-grid');
  const worldButtons = new Map<string, HTMLButtonElement>();
  for (const w of WORLD_CARDS) {
    const cardClass =
      w.id === 'blank'
        ? 'f-world-card f-world-card-wide'
        : w.isWinter
          ? 'f-world-card f-world-card-winter'
          : w.seasonStyle === 'spring'
            ? 'f-world-card f-world-card-spring'
            : w.seasonStyle === 'autumn'
              ? 'f-world-card f-world-card-autumn'
              : 'f-world-card';
    const card = el('button', cardClass, {
      type: 'button',
      'data-testid': w.testId,
      'aria-pressed': 'false',
    });
    const badgeHtml = w.isWinter ? '<span class="f-world-badge"></span>' : '';
    card.innerHTML = `${badgeHtml}<div class="f-world-art">${w.svg}</div><span class="f-world-label"></span>`;
    card.addEventListener('click', () => callbacks.onSelectWorld(w.id));
    worldButtons.set(w.id, card);
    worldGrid.append(card);
  }

  // 1-tap Winter Story Book quick-start CTA
  const winterBookCta = el('div', 'f-winter-book-cta');
  const btnWinterBook = el('button', 'f-btn f-btn-winter-book', {
    type: 'button',
    'data-testid': 'btn-winter-book',
  });
  btnWinterBook.addEventListener('click', () => callbacks.onLaunchWinterBook());
  winterBookCta.append(btnWinterBook);

  // Single-Spread -> Pop-Up Book upgrade CTA
  const bookCtaCard = el('div', 'f-book-cta-card');
  const btnTurnIntoBook = el('button', 'f-btn f-btn-primary f-book-cta-btn', {
    type: 'button',
    'data-testid': 'btn-turn-into-book',
  });
  btnTurnIntoBook.addEventListener('click', () => callbacks.onTurnIntoBook());
  bookCtaCard.append(btnTurnIntoBook);

  // Book Cover & Spine card (shown when in Book Mode)
  const bookCoverCard = el('section', 'f-book-cover-card hidden', {
    'data-testid': 'book-cover-card',
  });
  const bookCoverHeading = el('h3', 'f-section-label f-book-cover-heading');

  const bookTitleLabel = el('label', 'f-field-label');
  const bookTitleSpan = el('span');
  const bookTitleInput = el('input', 'f-input', {
    type: 'text',
    maxlength: '48',
    'data-testid': 'book-title-input',
  });
  bookTitleLabel.append(bookTitleSpan, bookTitleInput);

  const bookAuthorLabel = el('label', 'f-field-label');
  const bookAuthorSpan = el('span');
  const bookAuthorInput = el('input', 'f-input', {
    type: 'text',
    maxlength: '48',
    'data-testid': 'book-author-input',
  });
  bookAuthorLabel.append(bookAuthorSpan, bookAuthorInput);

  const bookColorHeading = el('div', 'f-field-sublabel');
  const bookColorRow = el('div', 'f-book-cover-swatches');
  const bookCoverSwatchBtns: { readonly hex: string; readonly btn: HTMLButtonElement }[] = [];
  BOOK_COVER_SWATCHES.forEach((sw, idx) => {
    const swBtn = el('button', 'f-book-swatch-btn', {
      type: 'button',
      'data-testid': `book-cover-swatch-${idx}`,
      'aria-label': sw.labelEn,
      title: sw.labelEn,
    });
    swBtn.style.backgroundColor = sw.hex;
    swBtn.addEventListener('click', () => {
      callbacks.onUpdateBookMeta({ coverColor: sw.hex });
    });
    bookCoverSwatchBtns.push({ hex: sw.hex, btn: swBtn });
    bookColorRow.append(swBtn);
  });

  const bookFileRow = el('div', 'f-world-files');
  const bookSaveBtn = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'btn-book-save',
  });
  const bookOpenBtn = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'btn-book-open',
  });
  bookSaveBtn.addEventListener('click', () => callbacks.onSaveBookJson());
  bookOpenBtn.addEventListener('click', () => callbacks.onOpenBookJson());
  bookFileRow.append(bookSaveBtn, bookOpenBtn);

  bookCoverCard.append(
    bookCoverHeading,
    bookTitleLabel,
    bookAuthorLabel,
    bookColorHeading,
    bookColorRow,
    bookFileRow,
  );

  bookTitleInput.addEventListener('input', () => {
    callbacks.onUpdateBookMeta({ title: bookTitleInput.value });
  });
  bookAuthorInput.addEventListener('input', () => {
    callbacks.onUpdateBookMeta({ author: bookAuthorInput.value });
  });

  const stageSizeBox = el('div', 'f-stage-size-box');
  const stageSizeHeading = el('div', 'f-section-label');
  const stageSizeGroup = el('div', 'f-choice-row');
  const btnOneSheet = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'stage-size-1sheet',
  });
  const btnTwoSheet = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'stage-size-2sheet',
  });
  btnOneSheet.addEventListener('click', () => callbacks.onSelectStageSize('classroom-1sheet'));
  btnTwoSheet.addEventListener('click', () => callbacks.onSelectStageSize('standard'));
  stageSizeGroup.append(btnOneSheet, btnTwoSheet);
  stageSizeBox.append(stageSizeHeading, stageSizeGroup);

  const worldFileRow = el('div', 'f-world-files');
  const worldSaveBtn = el('button', 'f-btn f-btn-outline', { type: 'button' });
  const worldOpenBtn = el('button', 'f-btn f-btn-outline', { type: 'button' });
  worldSaveBtn.addEventListener('click', () => callbacks.onSaveJson());
  worldOpenBtn.addEventListener('click', () => callbacks.onOpenJson());
  worldFileRow.append(worldSaveBtn, worldOpenBtn);

  worldsPanel.append(
    savedWorldsSection,
    worldGrid,
    winterBookCta,
    bookCtaCard,
    bookCoverCard,
    stageSizeBox,
    worldFileRow,
  );

  // Panel 2: Buildings & Props (Custom Pop-Ups Shelf + Catalog Host)
  const buildingsPanel = el('div', 'f-palette-panel hidden');
  const customPropsSection = el('section', 'f-custom-shelf hidden');
  const customPropsHeading = el('h3', 'f-section-label');
  const customPropsGrid = el('div', 'f-recipe-grid');
  customPropsSection.append(customPropsHeading, customPropsGrid);
  const buildingsCatalogHost = el('div', 'f-catalog-host');
  buildingsPanel.append(customPropsSection, buildingsCatalogHost);

  // Panel 3: Characters (Custom Standees Shelf + Catalog Host)
  const charactersPanel = el('div', 'f-palette-panel hidden');
  const customCharsSection = el('section', 'f-custom-shelf hidden');
  const customCharsHeading = el('h3', 'f-section-label');
  const customCharsGrid = el('div', 'f-recipe-grid');
  customCharsSection.append(customCharsHeading, customCharsGrid);
  const charactersCatalogHost = el('div', 'f-catalog-host');
  charactersPanel.append(customCharsSection, charactersCatalogHost);

  // Panel 4: Decor & Title (Decals + Surface Stamps 0-Cuts Shelf + Book-Report Caption Editor)
  const decorPanel = el('div', 'f-palette-panel hidden');
  const decorGrid = el('div', 'f-recipe-grid');

  // Surface Stamps (0 Cuts) Shelf
  const stampsSection = el('section', 'f-stamps-section hidden', {
    'data-testid': 'stamps-section',
  });
  const stampsHeading = el('h3', 'f-section-label');
  const stampsHint = el('p', 'f-stamps-hint');
  const stampsFilterRow = el('div', 'f-stamps-filter-row');
  const btnFilterAll = el('button', 'f-chip-btn f-stamps-filter-btn', {
    type: 'button',
    'data-testid': 'stamps-filter-all',
  });
  const btnFilterFloor = el('button', 'f-chip-btn f-stamps-filter-btn', {
    type: 'button',
    'data-testid': 'stamps-filter-floor',
  });
  const btnFilterBackdrop = el('button', 'f-chip-btn f-stamps-filter-btn', {
    type: 'button',
    'data-testid': 'stamps-filter-backdrop',
  });
  stampsFilterRow.append(btnFilterAll, btnFilterFloor, btnFilterBackdrop);
  const stampsGrid = el('div', 'f-recipe-grid');
  stampsSection.append(stampsHeading, stampsHint, stampsFilterRow, stampsGrid);

  // Caption Editor (TOP of Decor & Title tab, above decals & surface stamps)
  const captionBox = el('section', 'f-caption-editor', {
    'data-testid': 'caption-editor',
  });
  const captionHeading = el('h3', 'f-section-label');

  const titleLabel = el('label', 'f-field-label');
  const titleSpan = el('span');
  const titleInput = el('input', 'f-input', {
    type: 'text',
    maxlength: String(SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS),
    'data-testid': 'caption-title-input',
  });
  titleLabel.append(titleSpan, titleInput);

  const authorLabel = el('label', 'f-field-label');
  const authorSpan = el('span');
  const authorInput = el('input', 'f-input', {
    type: 'text',
    maxlength: String(SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS),
    'data-testid': 'caption-author-input',
  });
  authorLabel.append(authorSpan, authorInput);

  const placementHeading = el('div', 'f-field-sublabel');
  const placementRow = el('div', 'f-choice-row');
  const btnPlaceFront = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'caption-placement-front',
  });
  const btnPlaceBackdrop = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'caption-placement-backdrop',
  });
  placementRow.append(btnPlaceFront, btnPlaceBackdrop);

  const styleHeading = el('div', 'f-field-sublabel');
  const styleRow = el('div', 'f-choice-row');
  const btnStyleRibbon = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'caption-style-ribbon',
  });
  const btnStyleMinimal = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'caption-style-minimal',
  });
  styleRow.append(btnStyleRibbon, btnStyleMinimal);

  captionBox.append(
    captionHeading,
    titleLabel,
    authorLabel,
    placementHeading,
    placementRow,
    styleHeading,
    styleRow,
  );
  decorPanel.append(captionBox, decorGrid, stampsSection);

  body.append(worldsPanel, buildingsPanel, charactersPanel, decorPanel);
  root.append(tabsRow, pendingBanner, customCtaBar, themePickerHeader, body);

  // Caches & local UI state
  const recipeCards = new Map<
    string,
    {
      readonly btn: HTMLButtonElement;
      readonly world: ThemedWorldId;
      readonly bucket: 'buildings' | 'characters' | 'decor';
    }
  >();
  const stampCards = new Map<string, { btn: HTMLButtonElement; target: 'stage-floor' | 'stage-backdrop' }>();
  let builtRecipeCount = -1;
  let builtStampCount = -1;
  let lastCustomAssetsSig = '';
  let lastLibrarySig = '';
  let lastCatalogLayoutSig = '';
  let renamingEntryId: string | null = null;
  let stampFilter: StampFilter = 'all';
  let worldFilter: WorldFilterId = 'storybook-castle';
  let lastSyncedStageWorld: WorldThemeId | null = null;
  let themePopoverOpen = false;
  let captionPulseTimer: number | null = null;
  let lastState: StudioAppState | null = null;

  function formatSavedTimestamp(ts: number, locale: LocaleId): string {
    try {
      const d = new Date(ts);
      return d.toLocaleDateString(locale === 'de' ? 'de-DE' : 'en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  }

  function renderSavedWorldCard(entry: SavedLibraryEntry, locale: LocaleId): HTMLElement {
    const card = el('article', 'f-saved-card', {
      role: 'listitem',
      'data-testid': 'saved-world-card',
      'data-entry-id': entry.id,
      'data-entry-kind': entry.kind,
    });
    const displayTitle = locale === 'de' && entry.titleDe ? entry.titleDe : entry.title;
    const kindLabel =
      entry.kind === 'book'
        ? t(locale, 'libraryKindBook').replace('{count}', String(entry.spreadCount ?? 2))
        : t(locale, 'libraryKindWorld');

    if (renamingEntryId === entry.id) {
      const form = el('form', 'f-saved-rename-form');
      const input = el('input', 'f-input f-saved-rename-input', {
        type: 'text',
        maxlength: '48',
        value: displayTitle,
        placeholder: t(locale, 'libraryRenamePlaceholder'),
        'aria-label': t(locale, 'libraryRenamePlaceholder'),
        'data-testid': 'saved-world-rename-input',
      });
      input.value = displayTitle;

      const btnRow = el('div', 'f-saved-rename-btns');
      const confirmBtn = el('button', 'f-btn f-btn-primary f-saved-rename-btn', {
        type: 'submit',
        title: t(locale, 'libraryRenameConfirm'),
        'aria-label': t(locale, 'libraryRenameConfirm'),
        'data-testid': 'saved-world-rename-confirm',
      });
      confirmBtn.innerHTML = `${ICONS.check}<span>${t(locale, 'libraryRenameConfirm')}</span>`;

      const cancelBtn = el('button', 'f-icon-btn f-saved-rename-cancel', {
        type: 'button',
        title: t(locale, 'libraryRenameCancel'),
        'aria-label': t(locale, 'libraryRenameCancel'),
        'data-testid': 'saved-world-rename-cancel',
      });
      cancelBtn.innerHTML = ICONS.close;
      cancelBtn.addEventListener('click', () => {
        renamingEntryId = null;
        if (lastState) {
          syncSavedLibrary(lastState);
        }
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const nextVal = input.value.trim();
        renamingEntryId = null;
        if (nextVal.length > 0) {
          callbacks.onRenameLibraryEntry(entry.id, nextVal);
        } else if (lastState) {
          syncSavedLibrary(lastState);
        }
      });
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          renamingEntryId = null;
          if (lastState) {
            syncSavedLibrary(lastState);
          }
        }
      });

      btnRow.append(confirmBtn, cancelBtn);
      form.append(input, btnRow);
      card.append(form);

      window.requestAnimationFrame(() => {
        input.focus();
        input.select();
      });
      return card;
    }

    const openBtn = el('button', 'f-saved-card-open', {
      type: 'button',
      'aria-label': `${t(locale, 'libraryOpenAction')}: ${displayTitle}`,
      'data-testid': 'saved-world-open',
    });

    const thumbWrap = el('div', 'f-saved-card-thumb-wrap');
    if (entry.thumbnailDataUrl) {
      const img = el('img', 'f-saved-card-thumb', {
        src: entry.thumbnailDataUrl,
        alt: displayTitle,
        'data-testid': 'saved-world-thumb',
      });
      thumbWrap.append(img);
    } else {
      const placeholder = el('div', 'f-saved-card-thumb-fallback');
      placeholder.innerHTML = entry.kind === 'book' ? ICONS.book : ICONS.sparkle;
      thumbWrap.append(placeholder);
    }

    const kindBadge = el('span', 'f-saved-kind-badge', {
      'data-kind': entry.kind,
    });
    kindBadge.textContent = kindLabel;
    thumbWrap.append(kindBadge);

    const meta = el('div', 'f-saved-card-meta');
    const titleEl = el('span', 'f-saved-card-title', {
      'data-testid': 'saved-world-title',
    });
    titleEl.textContent = displayTitle;
    const dateEl = el('span', 'f-saved-card-date');
    dateEl.textContent = formatSavedTimestamp(entry.updatedAt, locale);
    meta.append(titleEl, dateEl);

    openBtn.append(thumbWrap, meta);
    openBtn.addEventListener('click', () => callbacks.onOpenLibraryEntry(entry.id));

    const actions = el('div', 'f-saved-card-actions');
    const renameBtn = el('button', 'f-icon-btn f-saved-act-btn', {
      type: 'button',
      title: t(locale, 'libraryRenameAction'),
      'aria-label': `${t(locale, 'libraryRenameAction')} ${displayTitle}`,
      'data-testid': 'saved-world-rename',
    });
    renameBtn.innerHTML = ICONS.pencil;
    renameBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      renamingEntryId = entry.id;
      if (lastState) {
        syncSavedLibrary(lastState);
      }
    });

    const dupBtn = el('button', 'f-icon-btn f-saved-act-btn', {
      type: 'button',
      title: t(locale, 'libraryDuplicateAction'),
      'aria-label': `${t(locale, 'libraryDuplicateAction')} ${displayTitle}`,
      'data-testid': 'saved-world-duplicate',
    });
    dupBtn.innerHTML = ICONS.copy;
    dupBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onDuplicateLibraryEntry(entry.id);
    });

    const delBtn = el('button', 'f-icon-btn f-saved-act-btn f-saved-act-del', {
      type: 'button',
      title: t(locale, 'libraryDeleteAction'),
      'aria-label': `${t(locale, 'libraryDeleteAction')} ${displayTitle}`,
      'data-testid': 'saved-world-delete',
    });
    delBtn.innerHTML = ICONS.trash;
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (renamingEntryId === entry.id) {
        renamingEntryId = null;
      }
      callbacks.onDeleteLibraryEntry(entry.id);
    });

    actions.append(renameBtn, dupBtn, delBtn);
    card.append(openBtn, actions);
    return card;
  }

  function syncSavedLibrary(state: StudioAppState): void {
    const loc = state.locale;
    const entries = state.savedLibrary;
    if (renamingEntryId && !entries.some((e) => e.id === renamingEntryId)) {
      renamingEntryId = null;
    }

    savedWorldsHeading.textContent = t(loc, 'librarySectionTitle');
    savedWorldsCount.textContent = t(loc, 'libraryCountBadge')
      .replace('{count}', String(entries.length))
      .replace('{max}', String(LIBRARY_MAX_ENTRIES));
    btnSaveLibrary.innerHTML = `${ICONS.save}<span>${t(loc, 'librarySaveBtn')}</span>`;
    savedWorldsEmpty.textContent = t(loc, 'libraryEmptyHint');

    const sig = `${loc}|${renamingEntryId ?? ''}|${entries
      .map((e) => `${e.id}:${e.title}:${e.titleDe ?? ''}:${e.updatedAt}:${e.thumbnailDataUrl.length}`)
      .join(',')}`;
    if (sig === lastLibrarySig) {
      return;
    }
    lastLibrarySig = sig;

    savedWorldsEmpty.classList.toggle('hidden', entries.length > 0);
    savedWorldsStrip.classList.toggle('hidden', entries.length === 0);
    savedWorldsStrip.innerHTML = '';
    for (const entry of entries) {
      savedWorldsStrip.append(renderSavedWorldCard(entry, loc));
    }
  }

  function setThemePopoverOpen(nextOpen: boolean): void {
    themePopoverOpen = nextOpen;
    themePopover.classList.toggle('hidden', !themePopoverOpen);
    themeTriggerBtn.setAttribute('aria-expanded', String(themePopoverOpen));
    themeTriggerBtn.classList.toggle('is-open', themePopoverOpen);
  }

  function closeThemePopover(): boolean {
    if (!themePopoverOpen) {
      return false;
    }
    setThemePopoverOpen(false);
    return true;
  }

  function focusCaptionEditor(): void {
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    captionBox.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'nearest' });
    if (captionPulseTimer !== null) {
      window.clearTimeout(captionPulseTimer);
      captionPulseTimer = null;
    }
    captionBox.classList.remove('is-pulsing');
    void captionBox.offsetWidth;
    captionBox.classList.add('is-pulsing');
    captionPulseTimer = window.setTimeout(() => {
      captionBox.classList.remove('is-pulsing');
      captionPulseTimer = null;
    }, 1400);
    titleInput.focus();
    titleInput.select();
    window.requestAnimationFrame(() => {
      titleInput.focus();
      titleInput.select();
    });
  }

  function getActiveCatalogBucket(): 'buildings' | 'characters' {
    return lastState?.paletteTab === 'characters' ? 'characters' : 'buildings';
  }

  function countBucketItems(bucket: 'buildings' | 'characters', filter: WorldFilterId): number {
    let count = 0;
    for (const entry of recipeCards.values()) {
      if (entry.bucket !== bucket) {
        continue;
      }
      if (filter === 'all' || entry.world === filter) {
        count += 1;
      }
    }
    return count;
  }

  function renderBucketCatalog(
    host: HTMLElement,
    bucket: 'buildings' | 'characters',
    stageWorld: WorldThemeId,
    loc: LocaleId,
  ): void {
    host.innerHTML = '';

    if (worldFilter !== 'all') {
      const grid = el('div', 'f-recipe-grid');
      for (const entry of recipeCards.values()) {
        if (entry.bucket === bucket && entry.world === worldFilter) {
          entry.btn.classList.remove('hidden');
          grid.append(entry.btn);
        }
      }
      host.append(grid);
      return;
    }

    // Grouped "All" mode: Current Stage World sorted FIRST, followed by the remaining worlds
    const orderedWorlds: ThemedWorldId[] = [];
    if (stageWorld !== 'custom' && worldTitleKeyById.has(stageWorld)) {
      orderedWorlds.push(stageWorld);
    }
    for (const wf of themedWorldFilters) {
      if (wf.id !== stageWorld) {
        orderedWorlds.push(wf.id);
      }
    }

    for (const worldId of orderedWorlds) {
      const cards: HTMLButtonElement[] = [];
      for (const entry of recipeCards.values()) {
        if (entry.bucket === bucket && entry.world === worldId) {
          entry.btn.classList.remove('hidden');
          cards.push(entry.btn);
        }
      }
      if (cards.length === 0) {
        continue;
      }
      const isCurrentStageWorld = stageWorld === worldId;
      const section = el(
        'section',
        isCurrentStageWorld
          ? 'f-theme-group-section is-current-world'
          : 'f-theme-group-section',
        { 'data-theme-group': worldId },
      );
      const header = el('div', 'f-theme-group-header');
      const emblem = el('span', 'f-theme-group-emblem');
      emblem.innerHTML = worldSvgById.get(worldId) ?? '';
      const title = el('span', 'f-theme-group-title');
      const titleKey = worldTitleKeyById.get(worldId);
      title.textContent = titleKey ? t(loc, titleKey) : worldId;
      const count = el('span', 'f-theme-group-count');
      count.textContent = String(cards.length);
      header.append(emblem, title);
      if (isCurrentStageWorld) {
        const star = el('span', 'f-theme-group-star');
        star.innerHTML = ICONS.star;
        header.append(star);
      }
      header.append(count);

      const grid = el('div', 'f-recipe-grid');
      for (const card of cards) {
        grid.append(card);
      }
      section.append(header, grid);
      host.append(section);
    }
  }

  function applyWorldFilter(forceLayout = false): void {
    const loc: LocaleId = lastState?.locale ?? 'en';
    const stageWorld: WorldThemeId = lastState?.document.worldThemeId ?? 'storybook-castle';
    const activeBucket = getActiveCatalogBucket();

    // Update Theme Picker Trigger
    themeTriggerBtn.setAttribute('aria-label', t(loc, 'paletteChooseTheme'));
    if (worldFilter === 'all') {
      themeTriggerEmblem.innerHTML = ICONS.grid;
      themeTriggerEmblem.classList.add('is-all');
      themeTriggerName.textContent = t(loc, 'paletteAllThemesOption');
    } else {
      themeTriggerEmblem.innerHTML = worldSvgById.get(worldFilter) ?? '';
      themeTriggerEmblem.classList.remove('is-all');
      const titleKey = worldTitleKeyById.get(worldFilter);
      themeTriggerName.textContent = titleKey ? t(loc, titleKey) : worldFilter;
    }
    themeTriggerCount.textContent = String(countBucketItems(activeBucket, worldFilter));

    // Update [ ★ This World | All ] segmented toggle
    const hasStageTheme = stageWorld !== 'custom' && worldTitleKeyById.has(stageWorld);
    const isThisWorld = hasStageTheme && worldFilter === stageWorld;
    const isAll = worldFilter === 'all';
    scopeCurrentLabel.textContent = t(loc, 'paletteThisWorld');
    btnScopeAll.textContent = t(loc, 'paletteAllWorlds');
    btnScopeCurrent.disabled = !hasStageTheme;
    btnScopeCurrent.classList.toggle('is-active', isThisWorld);
    btnScopeCurrent.setAttribute('aria-pressed', String(isThisWorld));
    btnScopeAll.classList.toggle('is-active', isAll);
    btnScopeAll.setAttribute('aria-pressed', String(isAll));

    // Update Popover options & active counts
    for (const [id, opt] of worldFilterButtons.entries()) {
      const active = worldFilter === id;
      opt.btn.classList.toggle('is-active', active);
      opt.btn.setAttribute('aria-selected', String(active));
      opt.btn.setAttribute('aria-pressed', String(active));
      if (id === 'all') {
        opt.nameEl.textContent = t(loc, 'paletteAllThemesOption');
      } else {
        const titleKey = worldTitleKeyById.get(id);
        opt.nameEl.textContent = titleKey ? t(loc, titleKey) : id;
      }
      opt.countEl.textContent = String(countBucketItems(activeBucket, id));
    }

    const layoutSig = `${activeBucket}|${worldFilter}|${stageWorld}|${loc}|${builtRecipeCount}`;
    if (!forceLayout && layoutSig === lastCatalogLayoutSig) {
      return;
    }
    lastCatalogLayoutSig = layoutSig;

    renderBucketCatalog(buildingsCatalogHost, 'buildings', stageWorld, loc);
    renderBucketCatalog(charactersCatalogHost, 'characters', stageWorld, loc);
  }

  themeTriggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setThemePopoverOpen(!themePopoverOpen);
  });

  btnScopeCurrent.addEventListener('click', () => {
    const stageWorld = lastState?.document.worldThemeId;
    if (stageWorld && stageWorld !== 'custom' && worldTitleKeyById.has(stageWorld)) {
      worldFilter = stageWorld;
      setThemePopoverOpen(false);
      applyWorldFilter();
    }
  });

  btnScopeAll.addEventListener('click', () => {
    worldFilter = 'all';
    setThemePopoverOpen(false);
    applyWorldFilter();
  });

  for (const [id, opt] of worldFilterButtons.entries()) {
    opt.btn.addEventListener('click', () => {
      worldFilter = id;
      setThemePopoverOpen(false);
      applyWorldFilter();
    });
  }

  document.addEventListener('pointerdown', (e) => {
    if (!themePopoverOpen) {
      return;
    }
    const target = e.target as Node | null;
    if (target && !themePickerHeader.contains(target)) {
      setThemePopoverOpen(false);
    }
  });

  btnDrawCutout.addEventListener('click', () => {
    const defaultTarget: CustomTargetPrimitive =
      lastState?.paletteTab === 'characters' ? 'standee' : 'parallel-stage';
    callbacks.onOpenDrawCutout(defaultTarget);
  });

  btnUploadCutout.addEventListener('click', () => {
    const defaultTarget: CustomTargetPrimitive =
      lastState?.paletteTab === 'characters' ? 'standee' : 'parallel-stage';
    callbacks.onOpenPhotoCutout(defaultTarget);
  });

  function applyStampFilter(): void {
    btnFilterAll.classList.toggle('is-active', stampFilter === 'all');
    btnFilterFloor.classList.toggle('is-active', stampFilter === 'stage-floor');
    btnFilterBackdrop.classList.toggle('is-active', stampFilter === 'stage-backdrop');
    btnFilterAll.setAttribute('aria-pressed', String(stampFilter === 'all'));
    btnFilterFloor.setAttribute('aria-pressed', String(stampFilter === 'stage-floor'));
    btnFilterBackdrop.setAttribute('aria-pressed', String(stampFilter === 'stage-backdrop'));
    for (const entry of stampCards.values()) {
      const visible = stampFilter === 'all' || entry.target === stampFilter;
      entry.btn.classList.toggle('hidden', !visible);
    }
  }

  btnFilterAll.addEventListener('click', () => {
    stampFilter = 'all';
    applyStampFilter();
  });
  btnFilterFloor.addEventListener('click', () => {
    stampFilter = 'stage-floor';
    applyStampFilter();
  });
  btnFilterBackdrop.addEventListener('click', () => {
    stampFilter = 'stage-backdrop';
    applyStampFilter();
  });

  function emitCaptionChange(
    patch: Partial<{
      title: string;
      author: string;
      placement: SceneCaption['placement'];
      style: SceneCaption['style'];
    }>,
  ): void {
    const loc: LocaleId = lastState?.locale ?? 'en';
    const existing = lastState?.document.caption;
    const nextTitle = (patch.title ?? titleInput.value).slice(
      0,
      SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS,
    );
    const nextAuthor = (patch.author ?? authorInput.value).slice(
      0,
      SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS,
    );
    const placement = patch.placement ?? existing?.placement ?? 'front-apron';
    const style = patch.style ?? existing?.style ?? 'ribbon';

    const hasTitle = nextTitle.trim().length > 0;
    const hasAuthor = nextAuthor.trim().length > 0;

    if (!hasTitle && !hasAuthor) {
      callbacks.onUpdateCaption(undefined);
      return;
    }

    if (loc === 'de') {
      const fallbackTitle = hasTitle
        ? existing?.title && existing.title.trim().length > 0
          ? existing.title
          : nextTitle
        : '';
      const fallbackAuthor = hasAuthor
        ? existing?.author && existing.author.trim().length > 0
          ? existing.author
          : nextAuthor
        : undefined;
      callbacks.onUpdateCaption({
        title: fallbackTitle,
        ...(hasTitle ? { titleDe: nextTitle } : {}),
        ...(fallbackAuthor !== undefined ? { author: fallbackAuthor } : {}),
        ...(hasAuthor ? { authorDe: nextAuthor } : {}),
        placement,
        style,
        color: existing?.color,
      });
      return;
    }

    callbacks.onUpdateCaption({
      title: nextTitle,
      ...(hasTitle && existing?.titleDe ? { titleDe: existing.titleDe } : {}),
      ...(hasAuthor ? { author: nextAuthor } : {}),
      ...(hasAuthor && existing?.authorDe ? { authorDe: existing.authorDe } : {}),
      placement,
      style,
      color: existing?.color,
    });
  }

  titleInput.addEventListener('input', () => emitCaptionChange({ title: titleInput.value }));
  authorInput.addEventListener('input', () => emitCaptionChange({ author: authorInput.value }));
  btnPlaceFront.addEventListener('click', () => emitCaptionChange({ placement: 'front-apron' }));
  btnPlaceBackdrop.addEventListener('click', () =>
    emitCaptionChange({ placement: 'backdrop-header' }),
  );
  btnStyleRibbon.addEventListener('click', () => emitCaptionChange({ style: 'ribbon' }));
  btnStyleMinimal.addEventListener('click', () => emitCaptionChange({ style: 'minimal' }));

  function wireRecipePointerHandlers(
    card: HTMLElement,
    recipe: CatalogRecipe,
    recipeId: string,
  ): void {
    let pointerStart: { x: number; y: number; pointerId: number } | null = null;
    let didDrag = false;

    card.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) {
        return;
      }
      pointerStart = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
      didDrag = false;
    });

    card.addEventListener('pointermove', (e) => {
      if (!pointerStart || didDrag || e.pointerId !== pointerStart.pointerId) {
        return;
      }
      const dist = Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y);
      if (dist >= 8) {
        didDrag = true;
        pointerStart = null;
        callbacks.onPointerDragRecipe(recipe, e);
      }
    });

    card.addEventListener('pointerup', () => {
      pointerStart = null;
    });

    card.addEventListener('pointercancel', () => {
      pointerStart = null;
    });

    card.addEventListener('click', () => {
      if (didDrag) {
        didDrag = false;
        return;
      }
      const isAlreadyPicked = lastState?.pendingRecipeId === recipeId;
      callbacks.onPickRecipe(isAlreadyPicked ? null : recipeId);
    });
  }

  function createRecipeCard(recipe: CatalogRecipe, testIdPrefix = 'recipe-card'): HTMLButtonElement {
    const card = el('button', 'f-recipe-card', {
      type: 'button',
      'data-testid': `${testIdPrefix}-${recipe.id}`,
    });
    const thumbWrap = el('div', 'f-recipe-thumb-wrap');
    thumbWrap.innerHTML = renderRecipeThumbnailSvg(recipe);
    const label = el('span', 'f-recipe-name');
    label.textContent = recipe.name.en;
    card.append(thumbWrap, label);
    wireRecipePointerHandlers(card, recipe, recipe.id);
    return card;
  }

  function createCustomAssetCard(asset: CustomAssetSpec, state: StudioAppState): HTMLElement {
    const recipe = customAssetToRecipe(asset);
    const wrap = el('div', 'f-custom-card-wrap');

    const card = el('button', 'f-recipe-card f-custom-asset-card', {
      type: 'button',
      'data-testid': `custom-asset-card-${asset.id}`,
    });
    card.classList.toggle('is-picked', state.pendingRecipeId === asset.id);

    const thumbWrap = el('div', 'f-recipe-thumb-wrap');
    if (asset.colorImageDataUrl) {
      const img = el('img', 'f-custom-thumb-img', {
        src: asset.colorImageDataUrl,
        alt: asset.name,
      });
      thumbWrap.append(img);
    } else {
      thumbWrap.innerHTML = renderRecipeThumbnailSvg(recipe);
    }

    const label = el('span', 'f-recipe-name');
    label.textContent = state.locale === 'de' && asset.nameDe ? asset.nameDe : asset.name;
    card.append(thumbWrap, label);
    wireRecipePointerHandlers(card, recipe, asset.id);

    const delBtn = el('button', 'f-custom-del-btn', {
      type: 'button',
      title: t(state.locale, 'customDeleteAsset'),
      'aria-label': t(state.locale, 'customDeleteAsset'),
      'data-testid': `custom-asset-delete-${asset.id}`,
    });
    delBtn.innerHTML = ICONS.close;
    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onDeleteCustomAsset(asset.id);
    });

    wrap.append(card, delBtn);
    return wrap;
  }

  function ensureRecipeCards(): void {
    const stampRecipes = Object.values(CATALOG_BY_ID).filter((r) => r.category === 'stamp');
    if (builtRecipeCount === ALL_RECIPES.length && builtStampCount === stampRecipes.length) {
      return;
    }
    builtRecipeCount = ALL_RECIPES.length;
    builtStampCount = stampRecipes.length;

    buildingsCatalogHost.innerHTML = '';
    charactersCatalogHost.innerHTML = '';
    decorGrid.innerHTML = '';
    stampsGrid.innerHTML = '';
    recipeCards.clear();
    stampCards.clear();

    for (const recipe of ALL_RECIPES) {
      if (recipe.category === 'stamp') {
        continue;
      }
      const card = createRecipeCard(recipe, 'recipe-card');
      const bucket: 'buildings' | 'characters' | 'decor' =
        recipe.primitive === 'standee'
          ? 'characters'
          : recipe.primitive === 'decal'
            ? 'decor'
            : 'buildings';
      recipeCards.set(recipe.id, { btn: card, world: recipe.world, bucket });
      if (bucket === 'decor') {
        decorGrid.append(card);
      }
    }

    for (const stamp of stampRecipes) {
      const card = createRecipeCard(stamp, 'stamp-card');
      const target = getStampTarget(stamp);
      stampCards.set(stamp.id, { btn: card, target });
      stampsGrid.append(card);
    }

    stampsSection.classList.toggle('hidden', stampRecipes.length === 0);
    applyStampFilter();
    applyWorldFilter(true);
  }

  function syncCustomShelves(state: StudioAppState): void {
    const assets = state.document.customAssets ?? [];
    const sig = `${state.locale}|${state.pendingRecipeId ?? ''}|${assets.map((a) => `${a.id}:${a.name}`).join(',')}`;
    if (sig === lastCustomAssetsSig) {
      return;
    }
    lastCustomAssetsSig = sig;

    const standeeAssets = assets.filter((a) => a.targetPrimitive === 'standee');
    const propAssets = assets.filter((a) => a.targetPrimitive === 'parallel-stage');

    customCharsHeading.textContent = t(state.locale, 'customSectionTitle');
    customCharsGrid.innerHTML = '';
    for (const asset of standeeAssets) {
      customCharsGrid.append(createCustomAssetCard(asset, state));
    }
    customCharsSection.classList.toggle('hidden', standeeAssets.length === 0);

    customPropsHeading.textContent = t(state.locale, 'customSectionTitle');
    customPropsGrid.innerHTML = '';
    for (const asset of propAssets) {
      customPropsGrid.append(createCustomAssetCard(asset, state));
    }
    customPropsSection.classList.toggle('hidden', propAssets.length === 0);
  }

  function update(state: StudioAppState): void {
    lastState = state;
    ensureRecipeCards();
    syncCustomShelves(state);
    syncSavedLibrary(state);
    const loc = state.locale;

    // Tab labels & active state
    root.setAttribute('aria-label', t(loc, 'paletteTabWorlds'));
    tabsRow.setAttribute('aria-label', t(loc, 'paletteTabWorlds'));
    const tabLabels: Record<PaletteTab, string> = {
      worlds: t(loc, 'paletteTabWorlds'),
      buildings: t(loc, 'paletteTabBuildings'),
      characters: t(loc, 'paletteTabCharacters'),
      decor: t(loc, 'paletteTabDecor'),
    };
    for (const [id, btn] of tabButtons.entries()) {
      btn.textContent = tabLabels[id];
      const active = state.paletteTab === id;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    }

    worldsPanel.classList.toggle('hidden', state.paletteTab !== 'worlds');
    buildingsPanel.classList.toggle('hidden', state.paletteTab !== 'buildings');
    charactersPanel.classList.toggle('hidden', state.paletteTab !== 'characters');
    decorPanel.classList.toggle('hidden', state.paletteTab !== 'decor');

    // Auto-sync theme filter to "This World" whenever the active stage world changes
    const stageWorld = state.document.worldThemeId;
    if (stageWorld !== lastSyncedStageWorld) {
      lastSyncedStageWorld = stageWorld;
      worldFilter =
        stageWorld !== 'custom' && worldTitleKeyById.has(stageWorld) ? stageWorld : 'all';
    }

    // Custom Draw / Photo CTA bar + Sticky Theme Picker shown on Buildings & Props and Characters tabs
    const showCustomCta = state.paletteTab === 'buildings' || state.paletteTab === 'characters';
    customCtaBar.classList.toggle('hidden', !showCustomCta);
    themePickerHeader.classList.toggle('hidden', !showCustomCta);
    if (!showCustomCta && themePopoverOpen) {
      setThemePopoverOpen(false);
    }
    btnDrawCutout.innerHTML = `${ICONS.pencil}<span>${t(loc, 'btnDrawCutout')}</span>`;
    btnUploadCutout.innerHTML = `${ICONS.camera}<span>${t(loc, 'btnUploadCutout')}</span>`;
    applyWorldFilter();

    // Pending pick-then-tap banner
    const hasPending = state.pendingRecipeId !== null;
    pendingBanner.classList.toggle('hidden', !hasPending);
    if (hasPending) {
      pendingText.textContent = t(loc, 'tapToPlaceHint');
      pendingCancel.textContent = t(loc, 'cancelPlacement');
    }

    // World cards
    for (const w of WORLD_CARDS) {
      const card = worldButtons.get(w.id);
      if (!card) {
        continue;
      }
      const lbl = card.querySelector('.f-world-label');
      if (lbl) {
        lbl.textContent = t(loc, w.titleKey);
      }
      const badge = card.querySelector('.f-world-badge');
      if (badge) {
        badge.textContent = t(loc, 'winterSectionBadge');
      }
      const isCurrent =
        w.id === 'blank'
          ? state.document.worldThemeId === 'custom' &&
            state.document.objects.length === 0 &&
            state.document.standees.length === 0
          : state.document.worldThemeId === w.id;
      card.classList.toggle('is-active', isCurrent);
      card.setAttribute('aria-pressed', String(isCurrent));
    }

    btnWinterBook.innerHTML = `${ICONS.snowflake}<span>${t(loc, 'btnWinterBook')}</span>`;

    // Pop-Up Book CTA vs Book Cover & Spine Card
    const book = state.book;
    bookCtaCard.classList.toggle('hidden', book !== null);
    bookCoverCard.classList.toggle('hidden', book === null);
    btnTurnIntoBook.innerHTML = `${ICONS.book}<span>${t(loc, 'bookTurnIntoBook')}</span>`;

    if (book) {
      bookCoverHeading.innerHTML = `${ICONS.book}<span>${t(loc, 'bookCoverCardTitle')}</span>`;
      bookTitleSpan.textContent = t(loc, 'bookTitleLabel');
      bookTitleInput.placeholder = t(loc, 'bookTitlePlaceholder');
      bookAuthorSpan.textContent = t(loc, 'bookAuthorLabel');
      bookAuthorInput.placeholder = t(loc, 'bookAuthorPlaceholder');
      bookColorHeading.textContent = t(loc, 'bookCoverColorLabel');
      bookSaveBtn.innerHTML = `${ICONS.save}<span>${t(loc, 'bookSaveFile')}</span>`;
      bookOpenBtn.innerHTML = `${ICONS.open}<span>${t(loc, 'bookOpenFile')}</span>`;

      const bookTitleVal = loc === 'de' && book.titleDe ? book.titleDe : book.title;
      const bookAuthorVal =
        (loc === 'de' && book.authorDe ? book.authorDe : book.author) ?? '';
      if (document.activeElement !== bookTitleInput && bookTitleInput.value !== bookTitleVal) {
        bookTitleInput.value = bookTitleVal;
      }
      if (document.activeElement !== bookAuthorInput && bookAuthorInput.value !== bookAuthorVal) {
        bookAuthorInput.value = bookAuthorVal;
      }
      BOOK_COVER_SWATCHES.forEach((sw, idx) => {
        const entry = bookCoverSwatchBtns[idx];
        if (!entry) {
          return;
        }
        const label = loc === 'de' ? sw.labelDe : sw.labelEn;
        entry.btn.title = label;
        entry.btn.setAttribute('aria-label', label);
        const isSelected = book.coverColor.toLowerCase() === sw.hex.toLowerCase();
        entry.btn.classList.toggle('is-active', isSelected);
        entry.btn.setAttribute('aria-pressed', String(isSelected));
      });
    }

    // Stage size toggle
    stageSizeHeading.textContent = t(loc, 'stageSizeLabel');
    btnOneSheet.textContent = t(loc, 'stageSizeOneSheet');
    btnTwoSheet.textContent = t(loc, 'stageSizeTwoSheet');
    btnOneSheet.classList.toggle('is-active', state.document.stage.preset === 'classroom-1sheet');
    btnTwoSheet.classList.toggle('is-active', state.document.stage.preset === 'standard');
    btnOneSheet.setAttribute(
      'aria-pressed',
      String(state.document.stage.preset === 'classroom-1sheet'),
    );
    btnTwoSheet.setAttribute('aria-pressed', String(state.document.stage.preset === 'standard'));

    // World file buttons (hide single-world save/open when Book Cover card shows Book save/open? Keep visible for opening/saving current spread!)
    worldSaveBtn.innerHTML = `${ICONS.save}<span>${t(loc, 'btnSaveFile')}</span>`;
    worldOpenBtn.innerHTML = `${ICONS.open}<span>${t(loc, 'btnOpenFile')}</span>`;

    // Recipe card names & selected state
    for (const recipe of ALL_RECIPES) {
      if (recipe.category === 'stamp') {
        continue;
      }
      const entry = recipeCards.get(recipe.id);
      if (!entry) {
        continue;
      }
      const lbl = entry.btn.querySelector('.f-recipe-name');
      if (lbl) {
        lbl.textContent = loc === 'de' ? recipe.name.de : recipe.name.en;
      }
      entry.btn.classList.toggle('is-picked', state.pendingRecipeId === recipe.id);
      entry.btn.setAttribute('aria-pressed', String(state.pendingRecipeId === recipe.id));
    }

    // Surface Stamps section labels & card states
    stampsHeading.textContent = t(loc, 'stampsSectionTitle');
    stampsHint.textContent = t(loc, 'stampsSectionHint');
    btnFilterAll.textContent = t(loc, 'stampsFilterAll');
    btnFilterFloor.textContent = t(loc, 'stampsFilterFloor');
    btnFilterBackdrop.textContent = t(loc, 'stampsFilterBackdrop');
    for (const [id, entry] of stampCards.entries()) {
      const recipe = CATALOG_BY_ID[id];
      if (!recipe) {
        continue;
      }
      const lbl = entry.btn.querySelector('.f-recipe-name');
      if (lbl) {
        lbl.textContent = loc === 'de' ? recipe.name.de : recipe.name.en;
      }
      entry.btn.classList.toggle('is-picked', state.pendingRecipeId === id);
      entry.btn.setAttribute('aria-pressed', String(state.pendingRecipeId === id));
    }

    // Caption editor
    captionHeading.textContent = t(loc, 'captionSectionTitle');
    titleSpan.textContent = t(loc, 'captionTitleLabel');
    titleInput.placeholder = t(loc, 'captionTitlePlaceholder');
    authorSpan.textContent = t(loc, 'captionAuthorLabel');
    authorInput.placeholder = t(loc, 'captionAuthorPlaceholder');
    placementHeading.textContent = t(loc, 'captionPlacementLabel');
    btnPlaceFront.textContent = t(loc, 'captionPlacementFront');
    btnPlaceBackdrop.textContent = t(loc, 'captionPlacementBackdrop');
    styleHeading.textContent = t(loc, 'captionStyleLabel');
    btnStyleRibbon.textContent = t(loc, 'captionStyleRibbon');
    btnStyleMinimal.textContent = t(loc, 'captionStyleMinimal');

    const cap = state.document.caption;
    const capTitle = cap ? (loc === 'de' && cap.titleDe ? cap.titleDe : cap.title) : '';
    const capAuthor = cap
      ? (loc === 'de' && cap.authorDe ? cap.authorDe : cap.author) ?? ''
      : '';
    if (document.activeElement !== titleInput && titleInput.value !== capTitle) {
      titleInput.value = capTitle;
    }
    if (document.activeElement !== authorInput && authorInput.value !== capAuthor) {
      authorInput.value = capAuthor;
    }
    const placement = cap?.placement ?? 'front-apron';
    const style = cap?.style ?? 'ribbon';
    btnPlaceFront.classList.toggle('is-active', placement === 'front-apron');
    btnPlaceBackdrop.classList.toggle('is-active', placement === 'backdrop-header');
    btnStyleRibbon.classList.toggle('is-active', style === 'ribbon');
    btnStyleMinimal.classList.toggle('is-active', style === 'minimal');
    btnPlaceFront.setAttribute('aria-pressed', String(placement === 'front-apron'));
    btnPlaceBackdrop.setAttribute('aria-pressed', String(placement === 'backdrop-header'));
    btnStyleRibbon.setAttribute('aria-pressed', String(style === 'ribbon'));
    btnStyleMinimal.setAttribute('aria-pressed', String(style === 'minimal'));
  }

  return { root, update, focusCaptionEditor, closeThemePopover };
}
