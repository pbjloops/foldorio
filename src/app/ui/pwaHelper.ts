/**
 * Subtle, Platform-Aware Install Helper Popover (iOS Safari 2-Step Visual Guide +
 * In-App Browser Hint) & Non-Blocking Service Worker Update Toast.
 * Auto-hidden in standalone mode; zero external assets (inline SVGs only).
 */

import type { LocaleId } from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import type { PwaStatusSnapshot } from '../pwa.ts';
import { el, ICONS } from './types.ts';

export interface PwaHelperCallbacks {
  readonly onInstallChromium: () => void;
  readonly onDismissInstall: () => void;
  readonly onRefreshUpdate: () => void;
  readonly onDismissUpdate: () => void;
}

export interface PwaHelperComponent {
  readonly updateToast: HTMLElement;
  readonly guideDialog: HTMLElement;
  openGuide(status: PwaStatusSnapshot, locale: LocaleId): void;
  closeGuide(): void;
  isGuideOpen(): boolean;
  update(status: PwaStatusSnapshot, locale: LocaleId): void;
}

const IOS_SHARE_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><polyline points="7 8 12 3 17 8"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;
const IOS_ADD_HOME_SVG = `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>`;

export function createPwaHelper(callbacks: PwaHelperCallbacks): PwaHelperComponent {
  let guideOpen = false;
  let lastLocale: LocaleId = 'en';
  let copyTimer: number | null = null;

  // 1. Non-blocking SW Update Toast
  const updateToast = el('div', 'f-sw-update-toast hidden', {
    role: 'status',
    'aria-live': 'polite',
    'data-testid': 'sw-update-toast',
  });
  const updateMsg = el('span', 'f-sw-update-msg');
  const updateActions = el('div', 'f-sw-update-actions');
  const btnRefresh = el('button', 'f-btn f-btn-primary f-btn-sm', {
    type: 'button',
    'data-testid': 'btn-sw-update-refresh',
  });
  const btnDismissUpdate = el('button', 'f-icon-btn f-sw-update-close', {
    type: 'button',
    'aria-label': 'Dismiss',
    'data-testid': 'btn-sw-update-dismiss',
  });
  btnDismissUpdate.innerHTML = ICONS.close;
  btnRefresh.addEventListener('click', () => callbacks.onRefreshUpdate());
  btnDismissUpdate.addEventListener('click', () => callbacks.onDismissUpdate());
  updateActions.append(btnRefresh, btnDismissUpdate);
  updateToast.append(updateMsg, updateActions);

  // 2. Compact Install Guide Modal (iOS Safari 2-Step Visual Guide OR In-App Browser Hint)
  const guideDialog = el('div', 'f-modal-backdrop hidden', {
    role: 'dialog',
    'aria-modal': 'true',
    'data-testid': 'pwa-install-guide',
  });
  const card = el('div', 'f-modal f-install-modal');

  const header = el('div', 'f-modal-header');
  const titleWrap = el('div', 'f-modal-title-wrap');
  const titleEl = el('h2', 'f-modal-title');
  const subtitleEl = el('p', 'f-modal-subtitle');
  titleWrap.append(titleEl, subtitleEl);
  const closeIconBtn = el('button', 'f-icon-btn', {
    type: 'button',
    'aria-label': 'Close',
  });
  closeIconBtn.innerHTML = ICONS.close;
  header.append(titleWrap, closeIconBtn);

  const body = el('div', 'f-modal-body f-install-body');

  // iOS Safari 2-step guide
  const iosSteps = el('ol', 'f-ios-install-steps hidden', {
    'data-testid': 'pwa-ios-steps',
  });
  const step1 = el('li', 'f-ios-step');
  const step1Icon = el('span', 'f-ios-step-icon');
  step1Icon.innerHTML = IOS_SHARE_SVG;
  const step1Text = el('span', 'f-ios-step-text');
  step1.append(step1Icon, step1Text);

  const step2 = el('li', 'f-ios-step');
  const step2Icon = el('span', 'f-ios-step-icon');
  step2Icon.innerHTML = IOS_ADD_HOME_SVG;
  const step2Text = el('span', 'f-ios-step-text');
  step2.append(step2Icon, step2Text);
  iosSteps.append(step1, step2);

  // In-app browser hint
  const inAppBox = el('div', 'f-inapp-hint-box hidden', {
    'data-testid': 'pwa-inapp-hint',
  });
  const inAppDesc = el('p', 'f-inapp-hint-desc');
  const inAppUrlRow = el('div', 'f-inapp-url-row');
  const inAppUrlCode = el('code', 'f-inapp-url-code');
  inAppUrlCode.textContent = 'https://foldorio.pbjloops.org';
  const btnCopyUrl = el('button', 'f-btn f-btn-primary f-btn-sm', {
    type: 'button',
    'data-testid': 'btn-inapp-copy-url',
  });
  inAppUrlRow.append(inAppUrlCode, btnCopyUrl);
  inAppBox.append(inAppDesc, inAppUrlRow);

  // Chromium direct install button inside dialog (fallback if opened via About)
  const chromiumBox = el('div', 'f-chromium-install-box hidden');
  const btnChromiumInstall = el('button', 'f-btn f-btn-primary f-btn-lg', {
    type: 'button',
    'data-testid': 'btn-guide-install-chromium',
  });
  btnChromiumInstall.addEventListener('click', () => {
    closeGuide();
    callbacks.onInstallChromium();
  });
  chromiumBox.append(btnChromiumInstall);

  body.append(iosSteps, inAppBox, chromiumBox);

  const footer = el('div', 'f-modal-footer f-install-footer');
  const btnHideForever = el('button', 'f-btn f-btn-ghost f-btn-sm', {
    type: 'button',
    'data-testid': 'btn-pwa-dismiss-forever',
  });
  const btnClose = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'btn-pwa-guide-close',
  });
  footer.append(btnHideForever, btnClose);

  card.append(header, body, footer);
  guideDialog.append(card);

  btnCopyUrl.addEventListener('click', () => {
    const url = 'https://foldorio.pbjloops.org';
    const done = (): void => {
      btnCopyUrl.textContent = t(lastLocale, 'pwaCopyLinkDone');
      if (copyTimer !== null) window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        btnCopyUrl.textContent = t(lastLocale, 'pwaCopyLinkBtn');
        copyTimer = null;
      }, 2200);
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      void navigator.clipboard.writeText(url).then(done).catch(done);
    } else {
      done();
    }
  });

  function closeGuide(): void {
    guideOpen = false;
    guideDialog.classList.add('hidden');
  }

  closeIconBtn.addEventListener('click', closeGuide);
  btnClose.addEventListener('click', closeGuide);
  btnHideForever.addEventListener('click', () => {
    callbacks.onDismissInstall();
    closeGuide();
  });
  guideDialog.addEventListener('click', (e) => {
    if (e.target === guideDialog) {
      closeGuide();
    }
  });

  function renderGuide(status: PwaStatusSnapshot, locale: LocaleId): void {
    const isInApp = status.mode === 'in-app';
    const isIos = status.mode === 'ios-safari';
    const isChromium = status.mode === 'chromium-prompt';

    iosSteps.classList.toggle('hidden', !isIos);
    inAppBox.classList.toggle('hidden', !isInApp);
    chromiumBox.classList.toggle('hidden', !isChromium);

    if (isInApp) {
      const browserName = status.platform.preferredExternalBrowser;
      titleEl.textContent = t(locale, 'pwaInAppTitle');
      subtitleEl.textContent = t(locale, 'pwaInAppSubtitle').replace('{browser}', browserName);
      inAppDesc.textContent = t(locale, 'pwaInAppBody').replace('{browser}', browserName);
      btnCopyUrl.textContent = t(locale, 'pwaCopyLinkBtn');
    } else if (isIos) {
      titleEl.textContent = t(locale, 'pwaIosGuideTitle');
      subtitleEl.textContent = t(locale, 'pwaIosGuideSubtitle');
      step1Text.textContent = t(locale, 'pwaIosStep1');
      step2Text.textContent = t(locale, 'pwaIosStep2');
    } else {
      titleEl.textContent = t(locale, 'pwaInstallBtn');
      subtitleEl.textContent = t(locale, 'pwaInstallOfflineSubtitle');
      btnChromiumInstall.textContent = t(locale, 'pwaInstallBtn');
    }

    btnHideForever.textContent = t(locale, 'pwaDismissHint');
    btnClose.textContent = t(locale, 'btnClose');
    closeIconBtn.setAttribute('aria-label', t(locale, 'btnClose'));
  }

  function update(status: PwaStatusSnapshot, locale: LocaleId): void {
    lastLocale = locale;

    // Update toast
    updateToast.classList.toggle('hidden', !status.updateAvailable);
    if (status.updateAvailable) {
      updateMsg.textContent = t(locale, 'pwaUpdateReadyMsg');
      btnRefresh.textContent = t(locale, 'pwaUpdateRefreshBtn');
      btnDismissUpdate.setAttribute('aria-label', t(locale, 'btnClose'));
    }

    // Auto-close guide if installed / standalone
    if (status.mode === 'standalone' && guideOpen) {
      closeGuide();
      return;
    }

    if (guideOpen) {
      renderGuide(status, locale);
    }
  }

  function openGuide(status: PwaStatusSnapshot, locale: LocaleId): void {
    if (status.mode === 'standalone' || status.mode === 'none') {
      return;
    }
    lastLocale = locale;
    guideOpen = true;
    renderGuide(status, locale);
    guideDialog.classList.remove('hidden');
  }

  return {
    updateToast,
    guideDialog,
    openGuide,
    closeGuide,
    isGuideOpen: () => guideOpen,
    update(status, locale) {
      update(status, locale);
    },
  };
}
