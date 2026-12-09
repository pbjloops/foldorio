/**
 * Floating Bottom-Center Interactive 3D Build Guide Stepper (Bastelanleitung).
 * Replaces the Fold Bar while Build Guide mode is active: shows step progress,
 * piece code badge, numbered glue tab pills, a 1-line kid-friendly cue, and
 * touch-friendly (>= 44x44 px) Prev / Show Fold / Next / Done controls.
 */

import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';
import type { StudioAppState } from './types.ts';

export interface BuildGuideBarCallbacks {
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly onPlayFold: () => void;
  readonly onExit: () => void;
}

export interface BuildGuideBarComponent {
  readonly root: HTMLElement;
  update(state: StudioAppState): void;
}

export function createBuildGuideBar(callbacks: BuildGuideBarCallbacks): BuildGuideBarComponent {
  const root = el('section', 'f-guidebar hidden', {
    'data-testid': 'build-guide-bar',
    role: 'region',
  });

  // Top header row: progress + piece code + title + numbered tab pills
  const topRow = el('div', 'f-guide-top');
  const metaGroup = el('div', 'f-guide-meta');
  const progressBadge = el('span', 'f-guide-progress', {
    'data-testid': 'guide-progress',
  });
  const pieceCodePill = el('span', 'f-guide-piece-code', {
    'data-testid': 'guide-piece-code',
  });
  const stepTitle = el('h3', 'f-guide-title', {
    'data-testid': 'guide-step-title',
  });
  metaGroup.append(progressBadge, pieceCodePill, stepTitle);

  const tabPills = el('div', 'f-guide-tab-pills hidden', {
    'data-testid': 'guide-tab-pills',
  });

  topRow.append(metaGroup, tabPills);

  // Concise 1-line instruction cue
  const stepCue = el('p', 'f-guide-cue', {
    'data-testid': 'guide-step-cue',
  });

  // Touch-friendly (>= 44x44 px) stepper controls
  const actionsRow = el('div', 'f-guide-actions');

  const btnPrev = el('button', 'f-btn f-btn-outline f-guide-btn', {
    type: 'button',
    'data-testid': 'btn-guide-prev',
  });
  const prevIcon = el('span', 'f-guide-btn-icon', { 'aria-hidden': 'true' });
  prevIcon.innerHTML = ICONS.arrowLeft;
  const prevLabel = el('span');
  btnPrev.append(prevIcon, prevLabel);
  btnPrev.addEventListener('click', () => callbacks.onPrev());

  const btnPlayFold = el('button', 'f-btn f-btn-guide f-guide-btn f-guide-btn-fold', {
    type: 'button',
    'data-testid': 'btn-guide-play-fold',
    'aria-pressed': 'false',
  });
  const playIcon = el('span', 'f-guide-btn-icon', { 'aria-hidden': 'true' });
  playIcon.innerHTML = ICONS.play;
  const playLabel = el('span');
  btnPlayFold.append(playIcon, playLabel);
  btnPlayFold.addEventListener('click', () => callbacks.onPlayFold());

  const btnNext = el('button', 'f-btn f-btn-primary f-guide-btn', {
    type: 'button',
    'data-testid': 'btn-guide-next',
  });
  const nextLabel = el('span');
  const nextIcon = el('span', 'f-guide-btn-icon', { 'aria-hidden': 'true' });
  nextIcon.innerHTML = ICONS.arrowRight;
  btnNext.append(nextLabel, nextIcon);
  btnNext.addEventListener('click', () => callbacks.onNext());

  const btnExit = el('button', 'f-btn f-btn-outline f-guide-btn f-guide-btn-exit', {
    type: 'button',
    'data-testid': 'btn-guide-exit',
  });
  const exitIcon = el('span', 'f-guide-btn-icon', { 'aria-hidden': 'true' });
  exitIcon.innerHTML = ICONS.check;
  const exitLabel = el('span');
  btnExit.append(exitIcon, exitLabel);
  btnExit.addEventListener('click', () => callbacks.onExit());

  actionsRow.append(btnPrev, btnPlayFold, btnNext, btnExit);
  root.append(topRow, stepCue, actionsRow);

  let lastTabSignature = '';

  function update(state: StudioAppState): void {
    const active = state.buildGuideActive && state.buildGuidePlan.steps.length > 0;
    root.classList.toggle('hidden', !active);
    if (!active) {
      return;
    }

    const loc = state.locale;
    const steps = state.buildGuidePlan.steps;
    const clampedIdx = Math.max(0, Math.min(steps.length - 1, state.buildGuideStepIndex));
    const step = steps[clampedIdx]!;
    const isFirstStep = clampedIdx <= 0;
    const isLastStep = clampedIdx >= steps.length - 1;

    root.setAttribute('aria-label', t(loc, 'btnBuildGuide'));

    progressBadge.textContent = t(loc, 'guideStepOf')
      .replace('{current}', String(step.stepNumber))
      .replace('{total}', String(step.totalSteps));

    const hasPieceLabel = Boolean(step.pieceLabel);
    pieceCodePill.classList.toggle('hidden', !hasPieceLabel);
    pieceCodePill.textContent = step.pieceLabel;
    pieceCodePill.dataset.kind = step.kind;

    stepTitle.textContent = loc === 'de' ? step.titleDe : step.titleEn;
    stepCue.textContent = loc === 'de' ? step.cueDe : step.cueEn;

    const hasTabs = step.tabNumbers.length > 0;
    tabPills.classList.toggle('hidden', !hasTabs);
    const tabSig = `${loc}|${step.tabNumbers.join(',')}`;
    if (tabSig !== lastTabSignature) {
      lastTabSignature = tabSig;
      tabPills.innerHTML = '';
      for (const n of step.tabNumbers) {
        const pill = el('span', 'f-guide-tab-pill', {
          'data-testid': 'guide-tab-pill',
        });
        pill.textContent = t(loc, 'guideTabPill').replace('{n}', String(n));
        tabPills.append(pill);
      }
    }

    prevLabel.textContent = t(loc, 'guidePrev');
    playLabel.textContent = t(loc, 'guidePlayFold');
    nextLabel.textContent = t(loc, 'guideNext');
    exitLabel.textContent = t(loc, 'guideExit');

    btnPrev.disabled = isFirstStep;
    btnNext.disabled = isLastStep;

    btnPlayFold.classList.toggle('is-running', state.guideFoldAnimating);
    btnPlayFold.setAttribute('aria-pressed', String(state.guideFoldAnimating));

    btnNext.className = isLastStep
      ? 'f-btn f-btn-outline f-guide-btn'
      : 'f-btn f-btn-primary f-guide-btn';
    btnExit.className = isLastStep
      ? 'f-btn f-btn-primary f-guide-btn f-guide-btn-exit'
      : 'f-btn f-btn-outline f-guide-btn f-guide-btn-exit';
  }

  return { root, update };
}
