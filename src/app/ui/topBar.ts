/**
 * Top Bar Component:
 * Foldorio brand + Worlds quick button | Build World / Print Sheet 2-tab pill |
 * Live clickable Print Budget pill (with breakdown popover) + Save/Open + Undo/Redo + Mute + EN|DE + Craft Pro.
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
}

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

  // Right: Budget Pill + Save/Open + Undo/Redo + Mute + Locale + Craft Pro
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

  const setPopoverOpen = (open: boolean): void => {
    popoverOpen = open;
    budgetPopover.classList.toggle('hidden', !open);
    budgetPill.setAttribute('aria-expanded', String(open));
  };

  budgetPill.addEventListener('click', (e) => {
    e.stopPropagation();
    setPopoverOpen(!popoverOpen);
  });

  document.addEventListener('click', (e) => {
    if (popoverOpen && !budgetWrap.contains(e.target as Node)) {
      setPopoverOpen(false);
    }
  });

  budgetWrap.append(budgetPill, budgetPopover);

  const btnInstall = el('button', 'f-btn f-btn-install hidden', {
    type: 'button',
    'data-testid': 'btn-pwa-install',
  });
  btnInstall.addEventListener('click', () => callbacks.onTriggerInstall?.());

  const btnShare = el('button', 'f-btn f-btn-share', {
    type: 'button',
    'data-testid': 'btn-share-world',
  });
  btnShare.addEventListener('click', () => callbacks.onOpenShare());

  const fileGroup = el('div', 'f-btn-group');
  const btnSave = el('button', 'f-icon-btn', {
    type: 'button',
    'data-testid': 'btn-save-json',
  });
  btnSave.innerHTML = ICONS.save;
  btnSave.addEventListener('click', () => callbacks.onSaveJson());

  const btnOpen = el('button', 'f-icon-btn', {
    type: 'button',
    'data-testid': 'btn-open-json',
  });
  btnOpen.innerHTML = ICONS.open;
  btnOpen.addEventListener('click', () => callbacks.onOpenJson());
  fileGroup.append(btnSave, btnOpen);

  const historyGroup = el('div', 'f-btn-group');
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
  btnMute.addEventListener('click', () => callbacks.onToggleMute());

  const btnFullscreen = el('button', 'f-icon-btn hidden', {
    type: 'button',
    'data-testid': 'btn-fullscreen',
  });
  btnFullscreen.addEventListener('click', () => callbacks.onToggleFullscreen?.());

  const btnLocale = el('button', 'f-btn f-btn-locale', {
    type: 'button',
    'data-testid': 'btn-locale',
  });
  btnLocale.addEventListener('click', () => callbacks.onToggleLocale());

  const btnAbout = el('button', 'f-icon-btn f-btn-about', {
    type: 'button',
    'data-testid': 'btn-about',
  });
  btnAbout.innerHTML = ICONS.info;
  btnAbout.addEventListener('click', () => callbacks.onOpenAbout?.());

  const btnCraftPro = el('button', 'f-btn f-btn-pro', {
    type: 'button',
    'data-testid': 'btn-craft-pro',
  });
  btnCraftPro.addEventListener('click', () => callbacks.onToggleCraftPro());

  right.append(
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
  );
  root.append(left, center, right);

  function update(state: StudioAppState): void {
    const loc = state.locale;
    worldsBtn.textContent = t(loc, 'btnWorlds');
    tabBuild.textContent = t(loc, 'tabBuildWorld');
    tabPrint.textContent = t(loc, 'tabPrintSheet');

    tabBuild.classList.toggle('is-active', state.activeTab === 'build');
    tabPrint.classList.toggle('is-active', state.activeTab === 'print');
    tabBuild.setAttribute('aria-selected', String(state.activeTab === 'build'));
    tabPrint.setAttribute('aria-selected', String(state.activeTab === 'print'));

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
    budgetPill.dataset.band = worstBand;
    budgetPill.setAttribute('aria-label', `${t(loc, 'budgetPopoverTitle')}: ${budgetSummaryText}`);
    budgetPopover.setAttribute('aria-label', t(loc, 'budgetPopoverTitle'));
    budgetPill.innerHTML = `<span class="f-budget-dot"></span><span class="f-budget-text">${budgetSummaryText}</span>`;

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
      btnInstall.innerHTML = `${ICONS.installApp}<span class="f-install-btn-label">${shortLabel}</span>`;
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
    btnSave.title = saveLabel;
    btnSave.setAttribute('aria-label', saveLabel);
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
    btnMute.innerHTML = state.muted ? ICONS.soundOff : ICONS.soundOn;
    const muteLabel = state.muted ? t(loc, 'btnSoundOff') : t(loc, 'btnSoundOn');
    btnMute.title = muteLabel;
    btnMute.setAttribute('aria-label', muteLabel);
    btnMute.setAttribute('aria-pressed', String(state.muted));
    btnMute.classList.toggle('is-muted', state.muted);

    // Optional Fullscreen (hidden on unsupported browsers such as iPhone Safari)
    btnFullscreen.classList.toggle('hidden', !state.fullscreenSupported);
    if (state.fullscreenSupported) {
      btnFullscreen.innerHTML = state.isFullscreen ? ICONS.fullscreenExit : ICONS.fullscreenEnter;
      const fsLabel = state.isFullscreen
        ? t(loc, 'btnFullscreenExit')
        : t(loc, 'btnFullscreenEnter');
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
    btnAbout.title = aboutLabel;
    btnAbout.setAttribute('aria-label', aboutLabel);

    // Craft Pro
    btnCraftPro.innerHTML = `${ICONS.wrench}<span>${t(loc, 'btnCraftPro')}</span>`;
    btnCraftPro.classList.toggle('is-active', state.craftProOpen);
    btnCraftPro.setAttribute('aria-pressed', String(state.craftProOpen));
  }

  return { root, update };
}
