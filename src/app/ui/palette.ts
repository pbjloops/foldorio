/**
 * 4-Tab Story Palette Component:
 * Worlds | Buildings & Props | Characters | Decor & Title
 * (including Draw/Photo Custom Cutouts Shelf, Surface Texture Stamps 0-Cuts Shelf,
 * and Book-Report SceneCaption editor).
 * Supports both 1-tap Pick-then-Tap-Zone placement and pointer Drag-and-Drop onto the 3D stage.
 */

import { ALL_RECIPES, CATALOG_BY_ID } from '../../catalog/index.ts';
import { customAssetToRecipe, SCISSORS_SAFE_CONSTANTS } from '../../core/index.ts';
import type {
  CatalogRecipe,
  CustomAssetSpec,
  CustomTargetPrimitive,
  SceneCaption,
  StagePresetId,
  WorldThemeId,
} from '../../core/index.ts';
import { t } from '../../i18n/index.ts';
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
  readonly onOpenDrawCutout: (defaultTarget: CustomTargetPrimitive) => void;
  readonly onOpenPhotoCutout: (defaultTarget: CustomTargetPrimitive) => void;
  readonly onDeleteCustomAsset: (assetId: string) => void;
}

export interface PaletteComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
}

type StampFilter = 'all' | 'stage-floor' | 'stage-backdrop';

const WORLD_CARDS: readonly {
  readonly id: Exclude<WorldThemeId, 'custom'> | 'blank';
  readonly testId: string;
  readonly titleKey: 'worldStorybookCastle' | 'worldWoodlandCamp' | 'worldOceanIsland' | 'worldBlankStage';
  readonly accent: string;
  readonly secondary: string;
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
    id: 'blank',
    testId: 'world-card-blank',
    titleKey: 'worldBlankStage',
    accent: '#8c969e',
    secondary: '#eadcc6',
    svg: `<svg viewBox="0 0 80 54" aria-hidden="true"><path d="M10 38 L40 46 L70 38 L70 14 L40 22 L10 14 Z" fill="#fffdf7" stroke="#25292e" stroke-width="1.8" stroke-linejoin="round"/><line x1="40" y1="22" x2="40" y2="46" stroke="#2e8b6f" stroke-width="1.8" stroke-dasharray="3 2"/></svg>`,
  },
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

  // Scrollable content body
  const body = el('div', 'f-palette-body');

  // Panel 1: Worlds
  const worldsPanel = el('div', 'f-palette-panel');
  const worldGrid = el('div', 'f-world-grid');
  const worldButtons = new Map<string, HTMLButtonElement>();
  for (const w of WORLD_CARDS) {
    const card = el('button', 'f-world-card', {
      type: 'button',
      'data-testid': w.testId,
    });
    card.innerHTML = `<div class="f-world-art">${w.svg}</div><span class="f-world-label"></span>`;
    card.addEventListener('click', () => callbacks.onSelectWorld(w.id));
    worldButtons.set(w.id, card);
    worldGrid.append(card);
  }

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

  worldsPanel.append(worldGrid, stageSizeBox, worldFileRow);

  // Panel 2: Buildings & Props (Custom Pop-Ups Shelf + Catalog Grid)
  const buildingsPanel = el('div', 'f-palette-panel hidden');
  const customPropsSection = el('section', 'f-custom-shelf hidden');
  const customPropsHeading = el('h3', 'f-section-label');
  const customPropsGrid = el('div', 'f-recipe-grid');
  customPropsSection.append(customPropsHeading, customPropsGrid);
  const buildingsGrid = el('div', 'f-recipe-grid');
  buildingsPanel.append(customPropsSection, buildingsGrid);

  // Panel 3: Characters (Custom Standees Shelf + Catalog Grid)
  const charactersPanel = el('div', 'f-palette-panel hidden');
  const customCharsSection = el('section', 'f-custom-shelf hidden');
  const customCharsHeading = el('h3', 'f-section-label');
  const customCharsGrid = el('div', 'f-recipe-grid');
  customCharsSection.append(customCharsHeading, customCharsGrid);
  const charactersGrid = el('div', 'f-recipe-grid');
  charactersPanel.append(customCharsSection, charactersGrid);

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

  // Caption Editor
  const captionBox = el('section', 'f-caption-editor');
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
  decorPanel.append(decorGrid, stampsSection, captionBox);

  body.append(worldsPanel, buildingsPanel, charactersPanel, decorPanel);
  root.append(tabsRow, pendingBanner, customCtaBar, body);

  // Caches & local UI state
  const recipeCards = new Map<string, HTMLButtonElement>();
  const stampCards = new Map<string, { btn: HTMLButtonElement; target: 'stage-floor' | 'stage-backdrop' }>();
  let builtRecipeCount = -1;
  let builtStampCount = -1;
  let lastCustomAssetsSig = '';
  let stampFilter: StampFilter = 'all';
  let lastState: StudioAppState | null = null;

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

    if (nextTitle.trim().length === 0 && nextAuthor.trim().length === 0) {
      callbacks.onUpdateCaption(undefined);
      return;
    }

    callbacks.onUpdateCaption({
      title: nextTitle,
      author: nextAuthor.trim().length > 0 ? nextAuthor : undefined,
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

    buildingsGrid.innerHTML = '';
    charactersGrid.innerHTML = '';
    decorGrid.innerHTML = '';
    stampsGrid.innerHTML = '';
    recipeCards.clear();
    stampCards.clear();

    for (const recipe of ALL_RECIPES) {
      if (recipe.category === 'stamp') {
        continue;
      }
      const card = createRecipeCard(recipe, 'recipe-card');
      recipeCards.set(recipe.id, card);
      if (recipe.primitive === 'standee') {
        charactersGrid.append(card);
      } else if (recipe.primitive === 'decal') {
        decorGrid.append(card);
      } else {
        buildingsGrid.append(card);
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
    const loc = state.locale;

    // Tab labels & active state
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

    // Custom Draw / Photo CTA bar shown on Buildings & Props and Characters tabs
    const showCustomCta = state.paletteTab === 'buildings' || state.paletteTab === 'characters';
    customCtaBar.classList.toggle('hidden', !showCustomCta);
    btnDrawCutout.innerHTML = `${ICONS.pencil}<span>${t(loc, 'btnDrawCutout')}</span>`;
    btnUploadCutout.innerHTML = `${ICONS.camera}<span>${t(loc, 'btnUploadCutout')}</span>`;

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
      const isCurrent =
        w.id === 'blank'
          ? state.document.worldThemeId === 'custom' &&
            state.document.objects.length === 0 &&
            state.document.standees.length === 0
          : state.document.worldThemeId === w.id;
      card.classList.toggle('is-active', isCurrent);
    }

    // Stage size toggle
    stageSizeHeading.textContent = t(loc, 'stageSizeLabel');
    btnOneSheet.textContent = t(loc, 'stageSizeOneSheet');
    btnTwoSheet.textContent = t(loc, 'stageSizeTwoSheet');
    btnOneSheet.classList.toggle('is-active', state.document.stage.preset === 'classroom-1sheet');
    btnTwoSheet.classList.toggle('is-active', state.document.stage.preset === 'standard');

    // World file buttons
    worldSaveBtn.innerHTML = `${ICONS.save}<span>${t(loc, 'btnSaveFile')}</span>`;
    worldOpenBtn.innerHTML = `${ICONS.open}<span>${t(loc, 'btnOpenFile')}</span>`;

    // Recipe card names & selected state
    for (const recipe of ALL_RECIPES) {
      if (recipe.category === 'stamp') {
        continue;
      }
      const card = recipeCards.get(recipe.id);
      if (!card) {
        continue;
      }
      const lbl = card.querySelector('.f-recipe-name');
      if (lbl) {
        lbl.textContent = loc === 'de' ? recipe.name.de : recipe.name.en;
      }
      card.classList.toggle('is-picked', state.pendingRecipeId === recipe.id);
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
  }

  return { root, update };
}
