/**
 * Top Bar Component:
 * Foldorio brand + Worlds quick button | Build World / Print Sheet 2-tab pill |
 * Live clickable Print Budget pill (with breakdown popover) + Undo/Redo + responsive More (⋯) menu
 * housing secondary controls on smaller screens while keeping all `data-testid`s unique and reachable.
 */

import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState, StudioTab } from './types.ts';

export interface TopBarCallbacks {
  readonly onSelectTab: (tab: StudioTab) => void;
  readonly onOpenWorlds: () => void;
  readonly onOpenShare: () => void;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onToggleMute: () => void;
  readonly onToggleLocale: () => void;
  readonly onToggleCraftPro: () => void;
  readonly onSaveJson: () => void;
  readonly onOpenJson: () => void;
  readonly onAutoTidy: () => void;
  readonly onToggleFullscreen?: () => void;
  readonly onTriggerInstall?: () => void;
  readonly onOpenAbout?: () => void;
}

export interface TopBarComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
  closePopovers(): boolean;
}

type OverflowTier = 'desktop' | 'tablet-landscape' | 'compact';

export function createTopBar(callbacks: TopBarCallbacks): TopBarComponent {
  const root = el('header', 'f-topbar');

  // Left: Brand + Worlds quick switcher
  const left = el('div', 'f-topbar-left');
  const brand = el('div', 'f-brand');
  brand.innerHTML = `<span class="f-brand-mark" aria-hidden="true">
    <svg viewBox="0 0 28 28" width="24" height="24" fill="none">
      <path d="M3 20 L14 24 L25 20 L25 9 L14 13 L3 9 Z" fill="#fffdf7" stroke="#25292e" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M14 13 L14 24" stroke="#2e8b6f" stroke-width="1.8"/>
      <path d="M8 15 L14 4 L20 15 Z" fill="#e6a23c" stroke="#25292e" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>
  </span><span class="f-brand-name">Foldorio</span>`;

  const worldsBtn = el('button', 'f-btn f-btn-ghost f-worlds-quick', {
    type: 'button',
  });
  worldsBtn.addEventListener('click', () => callbacks.onOpenWorlds());
  left.append(brand, worldsBtn);

  // Center: 2-Tab Segmented Control
  const center = el('nav', 'f-seg-control', { role: 'tablist', 'aria-label': 'Workspace' });
  const tabBuild = el('button', 'f-seg-btn', {
    type: 'button',
    role: 'tab',
    'data-testid': 'tab-build',
  });
  const tabPrint = el('button', 'f-seg-btn', {
    type: 'button',
    role: 'tab',
    'data-testid': 'tab-print',
  });
  tabBuild.addEventListener('click', () => callbacks.onSelectTab('build'));
  tabPrint.addEventListener('click', () => callbacks.onSelectTab('print'));
  center.append(tabBuild, tabPrint);

  // Right: Budget Pill + History + Secondary Controls / Responsive More Popover
  const right = el('div', 'f-topbar-right');

  const budgetWrap = el('div', 'f-budget-wrap');
  const budgetPill = el('button', 'f-budget-pill', {
    type: 'button',
    'data-testid': 'budget-pill',
    'aria-expanded': 'false',
    'aria-haspopup': 'dialog',
  });
  const budgetPopover = el('div', 'f-budget-popover hidden', { role: 'dialog' });
  let popoverOpen = false;
  let moreOpen = false;

  const setPopoverOpen = (open: boolean): void => {
    popoverOpen = open;
    budgetPopover.classList.toggle('hidden', !open);
    budgetPill.setAttribute('aria-expanded', String(open));
    if (open && moreOpen) {
      setMoreOpen(false);
    }
  };

  // More (⋯) overflow menu for Tablet Landscape secondary icons & Mobile/Tablet Portrait tools
  const moreWrap = el('div', 'f-topbar-more-wrap hidden');
  const btnMore = el('button', 'f-icon-btn f-btn-topbar-more', {
    type: 'button',
    'data-testid': 'btn-topbar-more',
    'aria-haspopup': 'menu',
    'aria-expanded': 'false',
  });
  btnMore.innerHTML = ICONS.more;
  const morePopover = el('div', 'f-topbar-more-popover hidden', {
    role: 'menu',
    'data-testid': 'topbar-more-menu',
  });

  const setMoreOpen = (open: boolean): void => {
    moreOpen = open;
    morePopover.classList.toggle('hidden', !open);
    btnMore.setAttribute('aria-expanded', String(open));
    btnMore.classList.toggle('is-active', open);
    if (open && popoverOpen) {
      setPopoverOpen(false);
    }
  };

  budgetPill.addEventListener('click', (e) => {
    e.stopPropagation();
    setPopoverOpen(!popoverOpen);
  });

  btnMore.addEventListener('click', (e) => {
    e.stopPropagation();
    setMoreOpen(!moreOpen);
  });

  document.addEventListener('click', (e) => {
    const target = e.target as Node | null;
    if (popoverOpen && target && !budgetWrap.contains(target)) {
      setPopoverOpen(false);
    }
    if (moreOpen && target && !moreWrap.contains(target)) {
      setMoreOpen(false);
    }
  });

  budgetWrap.append(budgetPill, budgetPopover);
  moreWrap.append(btnMore, morePopover);

  const closeMoreIfInside = (): void => {
    if (moreOpen) {
      setMoreOpen(false);
    }
  };

  const btnInstall = el('button', 'f-btn f-btn-install hidden', {
    type: 'button',
    'data-testid': 'btn-pwa-install',
  });
  btnInstall.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onTriggerInstall?.();
  });

  const btnShare = el('button', 'f-btn f-btn-share', {
    type: 'button',
    'data-testid': 'btn-share-world',
  });
  btnShare.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onOpenShare();
  });

  const fileGroup = el('div', 'f-btn-group');
  const btnSave = el('button', 'f-icon-btn', {
    type: 'button',
    'data-testid': 'btn-save-json',
  });
  btnSave.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onSaveJson();
  });

  const btnOpen = el('button', 'f-icon-btn', {
    type: 'button',
    'data-testid': 'btn-open-json',
  });
  btnOpen.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onOpenJson();
  });
  fileGroup.append(btnSave, btnOpen);

  const historyGroup = el('div', 'f-btn-group f-history-group');
  const btnUndo = el('button', 'f-icon-btn', {
    type: 'button',
    'data-testid': 'btn-undo',
  });
  btnUndo.innerHTML = ICONS.undo;
  btnUndo.addEventListener('click', () => callbacks.onUndo());

  const btnRedo = el('button', 'f-icon-btn', {
    type: 'button',
    'data-testid': 'btn-redo',
  });
  btnRedo.innerHTML = ICONS.redo;
  btnRedo.addEventListener('click', () => callbacks.onRedo());
  historyGroup.append(btnUndo, btnRedo);

  const btnMute = el('button', 'f-icon-btn', {
    type: 'button',
    'data-testid': 'btn-mute',
  });
  btnMute.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onToggleMute();
  });

  const btnFullscreen = el('button', 'f-icon-btn hidden', {
    type: 'button',
    'data-testid': 'btn-fullscreen',
  });
  btnFullscreen.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onToggleFullscreen?.();
  });

  const btnLocale = el('button', 'f-btn f-btn-locale', {
    type: 'button',
    'data-testid': 'btn-locale',
  });
  btnLocale.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onToggleLocale();
  });

  const btnAbout = el('button', 'f-icon-btn f-btn-about', {
    type: 'button',
    'data-testid': 'btn-about',
  });
  btnAbout.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onOpenAbout?.();
  });

  const btnCraftPro = el('button', 'f-btn f-btn-pro', {
    type: 'button',
    'data-testid': 'btn-craft-pro',
  });
  btnCraftPro.addEventListener('click', () => {
    closeMoreIfInside();
    callbacks.onToggleCraftPro();
  });

  let currentTier: OverflowTier | null = null;

  function detectOverflowTier(): OverflowTier {
    if (typeof window === 'undefined') {
      return 'desktop';
    }
    const w = window.innerWidth;
    if (w < 900) {
      return 'compact';
    }
    if (w < 1200) {
      return 'tablet-landscape';
    }
    return 'desktop';
  }

  function applyOverflowTier(force = false): void {
    const tier = detectOverflowTier();
    if (!force && tier === currentTier) {
      return;
    }
    currentTier = tier;
    root.dataset.topbarTier = tier;

    if (moreOpen) {
      setMoreOpen(false);
    }

    if (tier === 'desktop') {
      moreWrap.classList.add('hidden');
      fileGroup.append(btnSave, btnOpen);
      right.replaceChildren(
        budgetWrap,
        btnInstall,
        btnShare,
        fileGroup,
        historyGroup,
        btnMute,
        btnFullscreen,
        btnLocale,
        btnAbout,
        btnCraftPro,
        moreWrap,
      );
      morePopover.replaceChildren();
    } else if (tier === 'tablet-landscape') {
      moreWrap.classList.remove('hidden');
      right.replaceChildren(
        budgetWrap,
        btnShare,
        historyGroup,
        btnLocale,
        btnCraftPro,
        moreWrap,
      );
      morePopover.replaceChildren(
        btnSave,
        btnOpen,
        btnMute,
        btnFullscreen,
        btnInstall,
        btnAbout,
      );
    } else {
      // Compact (< 900px: Tablet Portrait, Phone Landscape, Phone Portrait)
      moreWrap.classList.remove('hidden');
      right.replaceChildren(budgetWrap, historyGroup, moreWrap);
      morePopover.replaceChildren(
        btnCraftPro,
        btnShare,
        btnLocale,
        btnSave,
        btnOpen,
        btnMute,
        btnFullscreen,
        btnInstall,
        btnAbout,
      );
    }
  }

  applyOverflowTier(true);
  if (typeof window !== 'undefined') {
    window.addEventListener('resize', () => applyOverflowTier());
  }

  root.append(left, center, right);

  function closePopovers(): boolean {
    let closed = false;
    if (moreOpen) {
      setMoreOpen(false);
      closed = true;
    }
    if (popoverOpen) {
      setPopoverOpen(false);
      closed = true;
    }
    return closed;
  }

  function update(state: StudioAppState): void {
    applyOverflowTier();
    const loc = state.locale;
    worldsBtn.textContent = t(loc, 'btnWorlds');
    tabBuild.innerHTML = `<span class="f-seg-label-full">${t(loc, 'tabBuildWorld')}</span><span class="f-seg-label-short">${t(loc, 'tabBuildShort')}</span>`;
    tabPrint.innerHTML = `<span class="f-seg-label-full">${t(loc, 'tabPrintSheet')}</span><span class="f-seg-label-short">${t(loc, 'tabPrintShort')}</span>`;

    tabBuild.classList.toggle('is-active', state.activeTab === 'build');
    tabPrint.classList.toggle('is-active', state.activeTab === 'print');
    tabBuild.setAttribute('aria-selected', String(state.activeTab === 'build'));
    tabPrint.setAttribute('aria-selected', String(state.activeTab === 'print'));

    // More button localized label
    const moreLabel = t(loc, 'btnMoreTools');
    btnMore.title = moreLabel;
    btnMore.setAttribute('aria-label', moreLabel);
    morePopover.setAttribute('aria-label', moreLabel);

    // Budget pill
    const b = state.budget;
    const sheetWord = b.sheets === 1 ? t(loc, 'budgetSheetSingular') : t(loc, 'budgetSheetPlural');
    const safetyText =
      b.scissorsSafe === 'scissors-safe'
        ? `${t(loc, 'budgetScissorsSafe')} ✓`
        : b.scissorsSafe === 'tricky-cuts'
          ? t(loc, 'budgetTrickyCuts')
          : t(loc, 'budgetMakerOnly');

    const worstBand =
      b.sheetBand === 'coral' || b.minuteBand === 'coral' || b.scissorsSafe === 'maker-only'
        ? 'coral'
        : b.sheetBand === 'amber' || b.minuteBand === 'amber' || b.scissorsSafe === 'tricky-cuts'
          ? 'amber'
          : 'green';

    const budgetSummaryText = `${b.sheets} ${sheetWord} · ${b.minutes} ${t(loc, 'budgetMinutesShort')} · ${safetyText}`;
    const budgetCompactText = `${b.sheets} ${sheetWord} · ${b.minutes} ${t(loc, 'budgetMinutesShort')}`;
    budgetPill.dataset.band = worstBand;
    budgetPill.setAttribute('aria-label', `${t(loc, 'budgetPopoverTitle')}: ${budgetSummaryText}`);
    budgetPopover.setAttribute('aria-label', t(loc, 'budgetPopoverTitle'));
    budgetPill.innerHTML = `<span class="f-budget-dot"></span><span class="f-budget-text f-budget-text-full">${budgetSummaryText}</span><span class="f-budget-text f-budget-text-compact">${budgetCompactText}</span><span class="f-budget-text f-budget-text-mini">${b.sheets}</span>`;

    // Popover breakdown
    const coloringLine =
      b.coloringNoteMinutes && b.coloringNoteMinutes > 0
        ? `<div class="f-pop-note">${t(loc, 'budgetColoringExtra')}</div>`
        : '';
    const bookSummaryLine =
      state.book && state.bookBudget
        ? `<div class="f-pop-book-note">${t(loc, 'bookSheetSummary')
            .replace('{spreads}', String(state.bookBudget.spreadCount))
            .replace('{sheets}', String(state.bookBudget.totalSheets))
            .replace('{minutes}', String(state.bookBudget.totalMinutes))}</div>`
        : '';
    const hasFoldGuidePieces = state.flatNet.pieces.some((p) => p.kind !== 'stage-base');
    const foldGuideNoteLine = hasFoldGuidePieces
      ? `<div class="f-pop-note f-pop-fold-guide-note" data-testid="budget-fold-guide-note">${t(loc, 'budgetFoldGuideNote')}</div>`
      : '';
    const hasIssues = !state.report.valid || b.offendingObjectIds.length > 0;
    budgetPopover.innerHTML = `
      <div class="f-pop-title">${t(loc, 'budgetPopoverTitle')}</div>
      <div class="f-pop-grid">
        <span>${b.sheets} ${sheetWord}</span>
        <strong>${b.minutes} ${t(loc, 'budgetMinutesShort')}</strong>
        <span>${t(loc, 'budgetCutPiecesLabel')}</span>
        <strong>${b.cutPieceCount}</strong>
        <span>${t(loc, 'budgetGlueTabsLabel')}</span>
        <strong>${b.glueTabCount}</strong>
      </div>
      <div class="f-pop-badge" data-band="${worstBand}">${safetyText}</div>
      ${foldGuideNoteLine}
      ${bookSummaryLine}
      ${coloringLine}
    `;
    if (hasIssues) {
      const tidyBtn = el('button', 'f-btn f-btn-primary f-pop-tidy', { type: 'button' });
      tidyBtn.textContent = t(loc, 'budgetAutoTidy');
      tidyBtn.addEventListener('click', () => {
        setPopoverOpen(false);
        callbacks.onAutoTidy();
      });
      budgetPopover.append(tidyBtn);
    }

    // Subtle platform-aware Install helper button (auto-hidden in standalone or once dismissed)
    const pwa = state.pwaStatus;
    const showInstall =
      !pwa.dismissed &&
      (pwa.mode === 'chromium-prompt' || pwa.mode === 'ios-safari' || pwa.mode === 'in-app');
    btnInstall.classList.toggle('hidden', !showInstall);
    if (showInstall) {
      const fullLabel =
        pwa.mode === 'in-app' ? t(loc, 'pwaInAppBtn') : t(loc, 'pwaInstallBtn');
      const shortLabel =
        pwa.mode === 'in-app' ? t(loc, 'pwaInAppBtn') : t(loc, 'pwaInstallShortBtn');
      btnInstall.innerHTML = `${ICONS.installApp}<span class="f-install-btn-label">${shortLabel}</span><span class="f-more-item-label">${fullLabel}</span>`;
      btnInstall.title = fullLabel;
      btnInstall.setAttribute('aria-label', fullLabel);
      btnInstall.dataset.pwaMode = pwa.mode;
    }

    // Share button
    const shareLabel = t(loc, 'btnShareWorld');
    btnShare.innerHTML = `${ICONS.share}<span class="f-share-btn-label">${shareLabel}</span>`;
    btnShare.title = shareLabel;
    btnShare.setAttribute('aria-label', shareLabel);

    // File buttons
    const saveLabel = t(loc, 'btnSaveFile');
    const openLabel = t(loc, 'btnOpenFile');
    btnSave.innerHTML = `${ICONS.save}<span class="f-more-item-label">${saveLabel}</span>`;
    btnSave.title = saveLabel;
    btnSave.setAttribute('aria-label', saveLabel);
    btnOpen.innerHTML = `${ICONS.open}<span class="f-more-item-label">${openLabel}</span>`;
    btnOpen.title = openLabel;
    btnOpen.setAttribute('aria-label', openLabel);

    // Undo/Redo
    btnUndo.disabled = !state.canUndo;
    btnRedo.disabled = !state.canRedo;
    btnUndo.title = t(loc, 'btnUndo');
    btnUndo.setAttribute('aria-label', t(loc, 'btnUndo'));
    btnRedo.title = t(loc, 'btnRedo');
    btnRedo.setAttribute('aria-label', t(loc, 'btnRedo'));

    // Mute
    const muteLabel = state.muted ? t(loc, 'btnSoundOff') : t(loc, 'btnSoundOn');
    btnMute.innerHTML = `${state.muted ? ICONS.soundOff : ICONS.soundOn}<span class="f-more-item-label">${muteLabel}</span>`;
    btnMute.title = muteLabel;
    btnMute.setAttribute('aria-label', muteLabel);
    btnMute.setAttribute('aria-pressed', String(state.muted));
    btnMute.classList.toggle('is-muted', state.muted);

    // Optional Fullscreen (hidden on unsupported browsers such as iPhone Safari)
    btnFullscreen.classList.toggle('hidden', !state.fullscreenSupported);
    if (state.fullscreenSupported) {
      const fsLabel = state.isFullscreen
        ? t(loc, 'btnFullscreenExit')
        : t(loc, 'btnFullscreenEnter');
      btnFullscreen.innerHTML = `${state.isFullscreen ? ICONS.fullscreenExit : ICONS.fullscreenEnter}<span class="f-more-item-label">${fsLabel}</span>`;
      btnFullscreen.title = fsLabel;
      btnFullscreen.setAttribute('aria-label', fsLabel);
      btnFullscreen.setAttribute('aria-pressed', String(state.isFullscreen));
      btnFullscreen.classList.toggle('is-active', state.isFullscreen);
    }

    // Locale
    btnLocale.innerHTML =
      loc === 'en'
        ? `<span class="is-curr">EN</span><span class="f-sep">|</span><span>DE</span>`
        : `<span>EN</span><span class="f-sep">|</span><span class="is-curr">DE</span>`;
    btnLocale.setAttribute('aria-label', loc === 'en' ? 'Switch to German' : 'Auf Englisch wechseln');

    // About Studio Info
    const aboutLabel = t(loc, 'btnAbout');
    btnAbout.innerHTML = `${ICONS.info}<span class="f-more-item-label">${aboutLabel}</span>`;
    btnAbout.title = aboutLabel;
    btnAbout.setAttribute('aria-label', aboutLabel);

    // Craft Pro
    btnCraftPro.innerHTML = `${ICONS.wrench}<span>${t(loc, 'btnCraftPro')}</span>`;
    btnCraftPro.classList.toggle('is-active', state.craftProOpen);
    btnCraftPro.setAttribute('aria-pressed', String(state.craftProOpen));
  }

  return { root, update, closePopovers };
}
