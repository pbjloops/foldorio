/**
 * Unobtrusive Bilingual (EN/DE) Studio About Modal:
 * - EN/DE language switcher
 * - Live Offline-Ready Indicator (Service Worker & Airplane Mode status)
 * - Optional Platform-Aware Install App shortcut & 1-click Backup Export/Import
 * - GitHub link, GPL-3.0 / MIT / CC0-1.0 license summary
 * - Voluntary Patreon link framed strictly as "Support / Unterstützen" (never "Spende")
 * - Studio & legal links: pbjloops.org, pbjloops.org/impressum, pbjloops.org/privacy
 */

import type { LocaleId } from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import type { PwaStatusSnapshot } from '../pwa.ts';
import { el, ICONS } from './types.ts';

export const STUDIO_LINKS = {
  studio: 'https://pbjloops.org',
  impressum: 'https://pbjloops.org/impressum',
  privacy: 'https://pbjloops.org/privacy',
  github: 'https://github.com/pbjloops/foldorio',
  patreon: 'https://www.patreon.com/pbjloops',
  shortPrintUrl: 'https://pbjloops.org/f',
} as const;

export interface AboutModalCallbacks {
  readonly onSelectLocale: (locale: LocaleId) => void;
  readonly onTriggerInstall: () => void;
  readonly onExportBackup: () => void;
  readonly onImportBackup: () => void;
  readonly onClose?: () => void;
}

export interface AboutModalComponent {
  readonly root: HTMLElement;
  open(locale: LocaleId, pwaStatus: PwaStatusSnapshot): void;
  update(locale: LocaleId, pwaStatus: PwaStatusSnapshot): void;
  close(): void;
  isOpen(): boolean;
}

function externalLink(
  href: string,
  className: string,
  testId: string,
): HTMLAnchorElement {
  const a = el('a', className, {
    href,
    target: '_blank',
    rel: 'noopener noreferrer',
    'data-testid': testId,
  });
  return a;
}

export function createAboutModal(callbacks: AboutModalCallbacks): AboutModalComponent {
  let openState = false;
  let currentLocale: LocaleId = 'en';

  const root = el('div', 'f-modal-backdrop hidden', {
    role: 'dialog',
    'aria-modal': 'true',
    'data-testid': 'about-modal',
  });
  const dialog = el('div', 'f-modal f-about-modal');

  // Header
  const header = el('div', 'f-modal-header');
  const titleWrap = el('div', 'f-modal-title-wrap');
  const titleEl = el('h2', 'f-modal-title');
  const subtitleEl = el('p', 'f-modal-subtitle');
  titleWrap.append(titleEl, subtitleEl);

  const headerRight = el('div', 'f-about-header-right');
  const langSwitch = el('div', 'f-about-lang-switch', {
    role: 'group',
    'data-testid': 'about-lang-switch',
  });
  const btnEn = el('button', 'f-chip-btn f-about-lang-btn', {
    type: 'button',
    'data-testid': 'about-lang-en',
  });
  btnEn.textContent = 'EN';
  const btnDe = el('button', 'f-chip-btn f-about-lang-btn', {
    type: 'button',
    'data-testid': 'about-lang-de',
  });
  btnDe.textContent = 'DE';
  btnEn.addEventListener('click', () => callbacks.onSelectLocale('en'));
  btnDe.addEventListener('click', () => callbacks.onSelectLocale('de'));
  langSwitch.append(btnEn, btnDe);

  const headerCloseBtn = el('button', 'f-icon-btn', {
    type: 'button',
    'aria-label': 'Close',
  });
  headerCloseBtn.innerHTML = ICONS.close;
  headerRight.append(langSwitch, headerCloseBtn);
  header.append(titleWrap, headerRight);

  // Body
  const body = el('div', 'f-modal-body f-about-body');

  // Status Card: Offline-Ready Indicator + School-DSGVO note
  const statusCard = el('div', 'f-about-status-card', {
    'data-testid': 'about-offline-status',
  });
  const statusBadge = el('div', 'f-about-offline-badge');
  const statusDot = el('span', 'f-about-offline-dot', { 'aria-hidden': 'true' });
  const statusText = el('strong', 'f-about-offline-label');
  statusBadge.append(statusDot, statusText);
  const privacyNote = el('p', 'f-about-privacy-note');
  statusCard.append(statusBadge, privacyNote);

  // Quick Actions Row: Install App (when available) + Workspace Backup Export/Import
  const actionsCard = el('div', 'f-about-section');
  const actionsHeading = el('h3', 'f-section-label');
  const actionsGrid = el('div', 'f-about-actions-grid');
  const btnInstall = el('button', 'f-btn f-btn-primary hidden', {
    type: 'button',
    'data-testid': 'about-btn-install',
  });
  const btnBackupExport = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'about-btn-backup-export',
  });
  const btnBackupImport = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'about-btn-backup-import',
  });
  btnInstall.addEventListener('click', () => {
    close();
    callbacks.onTriggerInstall();
  });
  btnBackupExport.addEventListener('click', () => callbacks.onExportBackup());
  btnBackupImport.addEventListener('click', () => {
    close();
    callbacks.onImportBackup();
  });
  actionsGrid.append(btnInstall, btnBackupExport, btnBackupImport);
  actionsCard.append(actionsHeading, actionsGrid);

  // Open Source & License + Voluntary Support
  const projectCard = el('div', 'f-about-section');
  const projectHeading = el('h3', 'f-section-label');
  const licenseText = el('p', 'f-about-license');
  const projectLinksRow = el('div', 'f-about-links-row');
  const linkGithub = externalLink(STUDIO_LINKS.github, 'f-btn f-btn-outline f-about-link', 'about-link-github');
  const linkSupport = externalLink(STUDIO_LINKS.patreon, 'f-btn f-btn-outline f-about-link f-about-link-support', 'about-link-support');
  projectLinksRow.append(linkGithub, linkSupport);
  const supportNote = el('p', 'f-about-support-note');
  projectCard.append(projectHeading, licenseText, projectLinksRow, supportNote);

  // Studio & Legal Footer Links (pbjloops.org, impressum, privacy)
  const studioBar = el('nav', 'f-about-studio-bar', {
    'aria-label': 'PBJLoops Studio',
  });
  const linkStudio = externalLink(STUDIO_LINKS.studio, 'f-about-studio-link', 'about-link-studio');
  const linkImpressum = externalLink(STUDIO_LINKS.impressum, 'f-about-studio-link', 'about-link-impressum');
  const linkPrivacy = externalLink(STUDIO_LINKS.privacy, 'f-about-studio-link', 'about-link-privacy');
  studioBar.append(linkStudio, linkImpressum, linkPrivacy);

  body.append(statusCard, actionsCard, projectCard, studioBar);

  // Footer
  const footer = el('div', 'f-modal-footer');
  const btnClose = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'btn-about-close',
  });
  footer.append(btnClose);

  dialog.append(header, body, footer);
  root.append(dialog);

  function close(): void {
    if (!openState) return;
    openState = false;
    root.classList.add('hidden');
    callbacks.onClose?.();
  }

  headerCloseBtn.addEventListener('click', close);
  btnClose.addEventListener('click', close);
  root.addEventListener('click', (e) => {
    if (e.target === root) {
      close();
    }
  });

  function render(locale: LocaleId, pwa: PwaStatusSnapshot): void {
    currentLocale = locale;
    titleEl.textContent = t(locale, 'aboutTitle');
    subtitleEl.textContent = t(locale, 'aboutSubtitle');

    btnEn.classList.toggle('is-active', locale === 'en');
    btnDe.classList.toggle('is-active', locale === 'de');
    btnEn.setAttribute('aria-pressed', String(locale === 'en'));
    btnDe.setAttribute('aria-pressed', String(locale === 'de'));

    // Offline-ready status badge
    const stateKind = !pwa.online
      ? 'offline-active'
      : pwa.offlineReady
        ? 'ready'
        : 'local-only';
    statusCard.dataset.offlineState = stateKind;
    statusText.textContent =
      stateKind === 'offline-active'
        ? t(locale, 'aboutOfflineActive')
        : stateKind === 'ready'
          ? t(locale, 'aboutOfflineReady')
          : t(locale, 'aboutOfflineLocal');
    privacyNote.textContent = t(locale, 'aboutPrivacyNote');

    // Actions
    actionsHeading.textContent = t(locale, 'aboutDataHeading');
    const canInstall =
      pwa.mode === 'chromium-prompt' || pwa.mode === 'ios-safari' || pwa.mode === 'in-app';
    btnInstall.classList.toggle('hidden', !canInstall);
    if (canInstall) {
      btnInstall.textContent =
        pwa.mode === 'in-app' ? t(locale, 'pwaInAppBtn') : t(locale, 'pwaInstallBtn');
    }
    btnBackupExport.textContent = t(locale, 'backupExportBtn');
    btnBackupImport.textContent = t(locale, 'backupImportBtn');

    // Open source, license & voluntary support
    projectHeading.textContent = t(locale, 'aboutOpenSourceHeading');
    licenseText.textContent = t(locale, 'aboutLicenseSummary');
    linkGithub.textContent = t(locale, 'aboutLinkGithub');
    linkSupport.textContent = t(locale, 'aboutLinkSupport');
    supportNote.textContent = t(locale, 'aboutSupportNote');

    // Studio & legal links
    linkStudio.textContent = 'pbjloops.org';
    linkImpressum.textContent = t(locale, 'aboutLinkImpressum');
    linkPrivacy.textContent = t(locale, 'aboutLinkPrivacy');

    btnClose.textContent = t(locale, 'btnClose');
    headerCloseBtn.setAttribute('aria-label', t(locale, 'btnClose'));
  }

  return {
    root,
    open(locale, pwaStatus) {
      openState = true;
      render(locale, pwaStatus);
      root.classList.remove('hidden');
    },
    update(locale, pwaStatus) {
      if (openState || locale !== currentLocale) {
        render(locale, pwaStatus);
      }
    },
    close,
    isOpen: () => openState,
  };
}
