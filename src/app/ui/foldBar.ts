/**
 * Floating Bottom-Center Fold Playtest Bar & Camera Chips.
 * Drives 0° -> 180° fold angle with magnetic detents (0°, 90°, 180°),
 * 1-tap Fold Test animation, dismissible first-load nudge, and 3 camera chips.
 */

import { t } from '../../i18n/index.ts';
import type { I18nKey } from '../../i18n/types.ts';
import type { CameraPresetId, StageMoodId } from '../scene/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface FoldBarCallbacks {
  readonly onAngleChange: (angleDeg: number, fromScrub: boolean) => void;
  readonly onRunFoldTest: () => void;
  readonly onOpenBuildGuide: () => void;
  readonly onDismissNudge: () => void;
  readonly onSelectCamera: (preset: CameraPresetId) => void;
  readonly onCycleStageMood: () => void;
  readonly onToggleSnow: () => void;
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
  update(state: StudioAppState): void;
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

  // Main floating bar
  const bar = el('div', 'f-foldbar', { role: 'region' });

  // Detent chips
  const chipsRow = el('div', 'f-fold-chips', { role: 'group' });
  const chip0 = el('button', 'f-chip-btn', {
    type: 'button',
    'data-testid': 'fold-chip-0',
    'aria-pressed': 'false',
  });
  const chip90 = el('button', 'f-chip-btn', {
    type: 'button',
    'data-testid': 'fold-chip-90',
    'aria-pressed': 'true',
  });
  const chip180 = el('button', 'f-chip-btn', {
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
  chipsRow.append(chip0, chip90, chip180);

  // Slider + readout
  const sliderRow = el('div', 'f-fold-slider-row');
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

  const btnBuildGuide = el('button', 'f-btn f-btn-guide f-fold-guide-btn', {
    type: 'button',
    'data-testid': 'btn-build-guide',
  });
  btnBuildGuide.addEventListener('click', () => {
    callbacks.onDismissNudge();
    callbacks.onOpenBuildGuide();
  });

  sliderRow.append(slider, readout, btnFoldTest, btnBuildGuide);

  // Camera & ambience chips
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
  const camDivider = el('span', 'f-cam-divider', { 'aria-hidden': 'true' });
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
  camPlay.addEventListener('click', () => callbacks.onSelectCamera('play'));
  camTop.addEventListener('click', () => callbacks.onSelectCamera('top'));
  camSide.addEventListener('click', () => callbacks.onSelectCamera('side'));
  btnMood.addEventListener('click', () => callbacks.onCycleStageMood());
  btnSnow.addEventListener('click', () => callbacks.onToggleSnow());
  camRow.append(camPlay, camTop, camSide, camDivider, btnMood, btnSnow);

  bar.append(chipsRow, sliderRow, camRow);
  root.append(nudge, bar);

  function update(state: StudioAppState): void {
    const loc = state.locale;
    root.classList.toggle('hidden', state.buildGuideActive);
    nudge.classList.toggle('hidden', !state.foldNudgeVisible || state.buildGuideActive);
    nudgeText.textContent = t(loc, 'foldNudgeHint');

    const rounded = Math.round(state.angleDeg);
    bar.setAttribute('aria-label', t(loc, 'foldSliderLabel'));
    chipsRow.setAttribute('aria-label', t(loc, 'foldSliderLabel'));
    camRow.setAttribute('aria-label', t(loc, 'cameraPlayView'));
    slider.value = String(rounded);
    slider.setAttribute('aria-label', t(loc, 'foldSliderLabel'));
    readout.textContent = `${rounded}°`;

    chip0.textContent = t(loc, 'foldClosed');
    chip90.textContent = t(loc, 'foldStage');
    chip180.textContent = t(loc, 'foldOpen');
    chip0.classList.toggle('is-active', rounded === 0);
    chip90.classList.toggle('is-active', rounded === 90);
    chip180.classList.toggle('is-active', rounded === 180);
    chip0.setAttribute('aria-pressed', String(rounded === 0));
    chip90.setAttribute('aria-pressed', String(rounded === 90));
    chip180.setAttribute('aria-pressed', String(rounded === 180));

    btnFoldTest.innerHTML = `${ICONS.play}<span>${t(loc, 'foldTestAction')}</span>`;
    btnFoldTest.classList.toggle('is-running', state.foldTestRunning);
    btnFoldTest.setAttribute('aria-pressed', String(state.foldTestRunning));

    const guideLabel = t(loc, 'btnBuildGuide');
    btnBuildGuide.innerHTML = `${ICONS.guide}<span>${guideLabel}</span>`;
    btnBuildGuide.title = guideLabel;
    btnBuildGuide.setAttribute('aria-label', guideLabel);

    camPlay.textContent = t(loc, 'cameraPlayView');
    camTop.textContent = t(loc, 'cameraTopView');
    camSide.textContent = t(loc, 'cameraSideView');
    camPlay.classList.toggle('is-active', state.cameraPreset === 'play');
    camTop.classList.toggle('is-active', state.cameraPreset === 'top');
    camSide.classList.toggle('is-active', state.cameraPreset === 'side');
    camPlay.setAttribute('aria-pressed', String(state.cameraPreset === 'play'));
    camTop.setAttribute('aria-pressed', String(state.cameraPreset === 'top'));
    camSide.setAttribute('aria-pressed', String(state.cameraPreset === 'side'));

    const moodMeta = MOOD_UI_META[state.stageMood] ?? MOOD_UI_META.morning;
    const moodLabel = t(loc, moodMeta.labelKey);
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

  return { root, update };
}
