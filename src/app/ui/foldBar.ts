/**
 * Foldorio v2.0 Sleek Bottom Fold Dock & Floating Stage View/Ambience Corner Control.
 *
 * Replaces the bloated 11-control two-row v1.1 Fold Bar with:
 * 1. `root`: A single-row floating Fold Scrubber pill (+ a primary `[ + Add ]` trigger on phones
 *    so the bottom of the phone screen holds ONE calm 52px floating dock, leaving ~78% stage free).
 * 2. `viewControlRoot`: A lightweight floating top-right stage corner pill (`☀ Play View ▾`)
 *    housing Camera presets (Play / Top / Side) & Ambience (Morning / Golden / Twilight / Winter + Snow).
 */

import { t } from '../../i18n/index.ts';
import type { I18nKey } from '../../i18n/types.ts';
import type { CameraPresetId, StageMoodId } from '../scene/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface FoldBarCallbacks {
  readonly onAngleChange: (angleDeg: number, fromScrub: boolean) => void;
  readonly onRunFoldTest: () => void;
  readonly onDismissNudge: () => void;
  readonly onSelectCamera: (preset: CameraPresetId) => void;
  readonly onCycleStageMood: () => void;
  readonly onToggleSnow: () => void;
  readonly onOpenAddDrawer?: () => void;
}

const MOOD_UI_META: Readonly<
  Record<StageMoodId, { readonly icon: string; readonly labelKey: I18nKey }>
> = {
  morning: { icon: ICONS.sun, labelKey: 'moodMorning' },
  golden: { icon: ICONS.sunset, labelKey: 'moodGolden' },
  twilight: { icon: ICONS.moon, labelKey: 'moodTwilight' },
  winter: { icon: ICONS.snowflake, labelKey: 'moodWinter' },
};

export interface FoldBarComponent {
  readonly root: HTMLElement;
  readonly viewControlRoot: HTMLElement;
  update(state: StudioAppState): void;
  closePopovers(): boolean;
}

function applyMagneticDetent(rawDeg: number): number {
  if (rawDeg <= 4) {
    return 0;
  }
  if (Math.abs(rawDeg - 90) <= 4) {
    return 90;
  }
  if (rawDeg >= 176) {
    return 180;
  }
  return Math.round(rawDeg);
}

export function createFoldBar(callbacks: FoldBarCallbacks): FoldBarComponent {
  const root = el('div', 'f-foldbar-wrap');

  // Dismissible first-load nudge
  const nudge = el('div', 'f-fold-nudge');
  const nudgeText = el('span');
  const nudgeClose = el('button', 'f-nudge-close', { type: 'button', 'aria-label': 'Dismiss' });
  nudgeClose.innerHTML = ICONS.close;
  nudgeClose.addEventListener('click', () => callbacks.onDismissNudge());
  nudge.append(nudgeText, nudgeClose);

  // Main bottom dock container (on phone: [+ Add] + single-row Fold Scrubber; on desktop: sleek single-row Fold Bar)
  const dockRow = el('div', 'f-fold-dock-row');

  // Phone-only primary "+ Add" pill button (hidden on desktop where floating left palette is always open)
  const btnAddPieces = el('button', 'f-btn f-btn-primary f-dock-add-btn', {
    type: 'button',
    'data-testid': 'btn-dock-add',
  });
  btnAddPieces.addEventListener('click', () => callbacks.onOpenAddDrawer?.());

  // Main floating fold bar (single crisp row!)
  const bar = el('div', 'f-foldbar', { role: 'region' });

  const chip0 = el('button', 'f-chip-btn f-fold-detent-chip', {
    type: 'button',
    'data-testid': 'fold-chip-0',
    'aria-pressed': 'false',
  });
  const chip90 = el('button', 'f-chip-btn f-fold-detent-chip', {
    type: 'button',
    'data-testid': 'fold-chip-90',
    'aria-pressed': 'true',
  });
  const chip180 = el('button', 'f-chip-btn f-fold-detent-chip', {
    type: 'button',
    'data-testid': 'fold-chip-180',
    'aria-pressed': 'false',
  });
  chip0.addEventListener('click', () => {
    callbacks.onDismissNudge();
    callbacks.onAngleChange(0, false);
  });
  chip90.addEventListener('click', () => {
    callbacks.onDismissNudge();
    callbacks.onAngleChange(90, false);
  });
  chip180.addEventListener('click', () => {
    callbacks.onDismissNudge();
    callbacks.onAngleChange(180, false);
  });

  const slider = el('input', 'f-fold-slider', {
    type: 'range',
    min: '0',
    max: '180',
    step: '1',
    value: '90',
    'data-testid': 'fold-slider',
  });
  const readout = el('span', 'f-fold-readout', { 'data-testid': 'fold-angle-readout' });
  readout.textContent = '90°';

  slider.addEventListener('input', () => {
    const raw = Number(slider.value);
    const snapped = applyMagneticDetent(raw);
    callbacks.onDismissNudge();
    if (snapped !== raw) {
      slider.value = String(snapped);
    }
    callbacks.onAngleChange(snapped, true);
  });

  const btnFoldTest = el('button', 'f-btn f-btn-primary f-fold-test-btn', {
    type: 'button',
    'data-testid': 'btn-fold-test',
  });
  btnFoldTest.addEventListener('click', () => {
    callbacks.onDismissNudge();
    callbacks.onRunFoldTest();
  });

  const detentsGroup = el('div', 'f-fold-detents', { role: 'group' });
  detentsGroup.append(chip0, chip90, chip180);

  const sliderRow = el('div', 'f-fold-slider-row');
  sliderRow.append(detentsGroup, slider, readout, btnFoldTest);
  bar.append(sliderRow);

  dockRow.append(btnAddPieces, bar);
  root.append(nudge, dockRow);

  // 2. Floating Top-Right Stage View & Ambience Corner Pill + Popover
  const viewControlRoot = el('div', 'f-stage-view-corner');
  const btnViewTrigger = el('button', 'f-stage-view-pill', {
    type: 'button',
    'data-testid': 'btn-stage-view-menu',
    'aria-haspopup': 'dialog',
    'aria-expanded': 'false',
  });
  const viewTriggerIcon = el('span', 'f-stage-view-icon', { 'aria-hidden': 'true' });
  const viewTriggerLabel = el('span', 'f-stage-view-label');
  const viewTriggerCaret = el('span', 'f-stage-view-caret', { 'aria-hidden': 'true' });
  viewTriggerCaret.innerHTML = ICONS.chevronDown;
  btnViewTrigger.append(viewTriggerIcon, viewTriggerLabel, viewTriggerCaret);

  const viewPopover = el('div', 'f-stage-view-popover hidden', {
    role: 'dialog',
    'data-testid': 'stage-view-popover',
  });

  const camSection = el('div', 'f-view-pop-section');
  const camHeading = el('div', 'f-view-pop-label');
  const camRow = el('div', 'f-cam-chips', { role: 'group' });
  const camPlay = el('button', 'f-chip-btn', {
    type: 'button',
    'data-testid': 'cam-play',
    'aria-pressed': 'true',
  });
  const camTop = el('button', 'f-chip-btn', {
    type: 'button',
    'data-testid': 'cam-top',
    'aria-pressed': 'false',
  });
  const camSide = el('button', 'f-chip-btn', {
    type: 'button',
    'data-testid': 'cam-side',
    'aria-pressed': 'false',
  });
  camPlay.addEventListener('click', () => callbacks.onSelectCamera('play'));
  camTop.addEventListener('click', () => callbacks.onSelectCamera('top'));
  camSide.addEventListener('click', () => callbacks.onSelectCamera('side'));
  camRow.append(camPlay, camTop, camSide);
  camSection.append(camHeading, camRow);

  const lightSection = el('div', 'f-view-pop-section');
  const lightHeading = el('div', 'f-view-pop-label');
  const lightRow = el('div', 'f-light-chips');
  const btnMood = el('button', 'f-chip-btn f-mood-chip', {
    type: 'button',
    'data-testid': 'btn-stage-mood',
    'data-stage-mood': 'morning',
  });
  const btnSnow = el('button', 'f-chip-btn f-snow-chip', {
    type: 'button',
    'data-testid': 'btn-toggle-snow',
    'aria-pressed': 'false',
    'data-snow-active': 'false',
  });
  btnMood.addEventListener('click', () => callbacks.onCycleStageMood());
  btnSnow.addEventListener('click', () => callbacks.onToggleSnow());
  lightRow.append(btnMood, btnSnow);
  lightSection.append(lightHeading, lightRow);

  viewPopover.append(camSection, lightSection);
  viewControlRoot.append(btnViewTrigger, viewPopover);

  let viewPopOpen = false;
  const setViewPopOpen = (open: boolean): void => {
    viewPopOpen = open;
    viewPopover.classList.toggle('hidden', !open);
    btnViewTrigger.setAttribute('aria-expanded', String(open));
    btnViewTrigger.classList.toggle('is-active', open);
  };

  btnViewTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setViewPopOpen(!viewPopOpen);
  });

  document.addEventListener('click', (e) => {
    const target = e.target as Node | null;
    if (viewPopOpen && target && !viewControlRoot.contains(target)) {
      setViewPopOpen(false);
    }
  });

  function closePopovers(): boolean {
    if (!viewPopOpen) return false;
    setViewPopOpen(false);
    return true;
  }

  function update(state: StudioAppState): void {
    const loc = state.locale;
    nudge.classList.toggle('hidden', !state.foldNudgeVisible || state.selection !== null);
    nudgeText.textContent = t(loc, 'foldNudgeHint');

    // On mobile, hide bottom fold dock when an object is selected (replaced by 2-row Selection Bar)
    // or when the mobile piece sheet is open (preventing overlap).
    root.classList.toggle('has-selection', state.selection !== null);
    root.classList.toggle('is-palette-open', !state.paletteCollapsed);

    btnAddPieces.innerHTML = `${ICONS.plus}<span>${t(loc, 'btnAddPieces')}</span>`;
    btnAddPieces.setAttribute('aria-label', t(loc, 'paletteShow'));

    const rounded = Math.round(state.angleDeg);
    bar.setAttribute('aria-label', t(loc, 'foldSliderLabel'));
    detentsGroup.setAttribute('aria-label', t(loc, 'foldSliderLabel'));
    slider.value = String(rounded);
    slider.setAttribute('aria-label', t(loc, 'foldSliderLabel'));
    readout.textContent = `${rounded}°`;

    chip0.textContent = '0°';
    chip90.textContent = '90°';
    chip180.textContent = '180°';
    chip0.title = t(loc, 'foldClosed');
    chip90.title = t(loc, 'foldStage');
    chip180.title = t(loc, 'foldOpen');
    chip0.setAttribute('aria-label', t(loc, 'foldClosed'));
    chip90.setAttribute('aria-label', t(loc, 'foldStage'));
    chip180.setAttribute('aria-label', t(loc, 'foldOpen'));
    chip0.classList.toggle('is-active', rounded === 0);
    chip90.classList.toggle('is-active', rounded === 90);
    chip180.classList.toggle('is-active', rounded === 180);
    chip0.setAttribute('aria-pressed', String(rounded === 0));
    chip90.setAttribute('aria-pressed', String(rounded === 90));
    chip180.setAttribute('aria-pressed', String(rounded === 180));

    btnFoldTest.innerHTML = `${ICONS.play}<span class="f-fold-test-label">${t(loc, 'foldTestAction')}</span>`;
    btnFoldTest.title = t(loc, 'foldTestAction');
    btnFoldTest.setAttribute('aria-label', t(loc, 'foldTestAction'));
    btnFoldTest.classList.toggle('is-running', state.foldTestRunning);
    btnFoldTest.setAttribute('aria-pressed', String(state.foldTestRunning));

    // Floating View & Lighting Corner Popover
    const moodMeta = MOOD_UI_META[state.stageMood] ?? MOOD_UI_META.morning;
    const moodLabel = t(loc, moodMeta.labelKey);
    const activeCamLabel =
      state.cameraPreset === 'top'
        ? t(loc, 'cameraTopView')
        : state.cameraPreset === 'side'
          ? t(loc, 'cameraSideView')
          : t(loc, 'cameraPlayView');

    viewTriggerIcon.innerHTML = moodMeta.icon;
    viewTriggerLabel.textContent = activeCamLabel;
    btnViewTrigger.title = `${t(loc, 'btnViewOptions')}: ${activeCamLabel} · ${moodLabel}`;
    btnViewTrigger.setAttribute('aria-label', btnViewTrigger.title);
    viewPopover.setAttribute('aria-label', t(loc, 'btnViewOptions'));

    camHeading.textContent = t(loc, 'viewPopoverCameraLabel');
    lightHeading.textContent = t(loc, 'viewPopoverLightLabel');

    camPlay.textContent = t(loc, 'cameraPlayView');
    camTop.textContent = t(loc, 'cameraTopView');
    camSide.textContent = t(loc, 'cameraSideView');
    camPlay.classList.toggle('is-active', state.cameraPreset === 'play');
    camTop.classList.toggle('is-active', state.cameraPreset === 'top');
    camSide.classList.toggle('is-active', state.cameraPreset === 'side');
    camPlay.setAttribute('aria-pressed', String(state.cameraPreset === 'play'));
    camTop.setAttribute('aria-pressed', String(state.cameraPreset === 'top'));
    camSide.setAttribute('aria-pressed', String(state.cameraPreset === 'side'));

    btnMood.innerHTML = `${moodMeta.icon}<span>${moodLabel}</span>`;
    btnMood.setAttribute('data-stage-mood', state.stageMood);
    btnMood.title = moodLabel;
    btnMood.setAttribute('aria-label', moodLabel);

    const snowActive = state.snowfallEnabled;
    const snowLabel = t(loc, snowActive ? 'btnToggleSnowOn' : 'btnToggleSnowOff');
    btnSnow.innerHTML = `${ICONS.snowflake}<span>${snowLabel}</span>`;
    btnSnow.classList.toggle('is-active', snowActive);
    btnSnow.setAttribute('aria-pressed', String(snowActive));
    btnSnow.setAttribute('data-snow-active', String(snowActive));
    btnSnow.title = snowLabel;
    btnSnow.setAttribute('aria-label', snowLabel);
  }

  return { root, viewControlRoot, update, closePopovers };
}
