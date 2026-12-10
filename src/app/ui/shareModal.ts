/**
 * Zero-Server URL-Hash & Offline QR Share Modal (Classroom iPad <-> iPad).
 * Encodes the active spread into a deterministic `#s=` URL hash using pure-TS
 * RFC-1951 deflate + base64url and renders a live pure-TS ISO/IEC 18004 QR SVG.
 * Gracefully offers 1-tap "Share QR without photos" when raster photo cutouts
 * push a scene above the offline QR byte budget.
 */

import {
  encodeSceneToShareHash,
  generateQrMatrix,
  renderQrSvg,
} from '../../core/share/index.ts';
import type { FoldorioDocument, LocaleId, SceneShareEncodeResult } from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import { el, ICONS } from './types.ts';

export interface ShareModalCallbacks {
  readonly onCopied?: () => void;
  readonly onClose?: () => void;
}

export interface ShareModalComponent {
  readonly root: HTMLElement;
  open(doc: FoldorioDocument, locale: LocaleId): void;
  close(): void;
  isOpen(): boolean;
}

function getCurrentBaseUrl(): string {
  try {
    const href = window.location.href;
    const hashIdx = href.indexOf('#');
    return hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  } catch {
    return '';
  }
}

async function copyTextToClipboard(text: string, fallbackInput: HTMLInputElement): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to selection-based fallback
  }
  try {
    fallbackInput.focus();
    fallbackInput.select();
    fallbackInput.setSelectionRange(0, text.length);
    return document.execCommand('copy');
  } catch {
    return false;
  }
}

export function createShareModal(callbacks: ShareModalCallbacks = {}): ShareModalComponent {
  let openState = false;
  let locale: LocaleId = 'en';
  let currentDoc: FoldorioDocument | null = null;
  let stripRasterAssets = false;
  let copiedResetTimer: number | null = null;

  const root = el('div', 'f-modal-backdrop hidden', {
    role: 'dialog',
    'aria-modal': 'true',
    'data-testid': 'share-modal',
  });
  const dialog = el('div', 'f-modal f-share-modal');

  // Header
  const header = el('div', 'f-modal-header');
  const titleWrap = el('div', 'f-modal-title-wrap');
  const titleEl = el('h2', 'f-modal-title');
  const subtitleEl = el('p', 'f-modal-subtitle');
  const offlineBadge = el('span', 'f-privacy-badge');
  titleWrap.append(titleEl, subtitleEl, offlineBadge);

  const headerCloseBtn = el('button', 'f-icon-btn', {
    type: 'button',
    'aria-label': 'Close',
  });
  headerCloseBtn.innerHTML = ICONS.close;
  header.append(titleWrap, headerCloseBtn);

  // Body
  const body = el('div', 'f-modal-body f-share-body');

  // QR Stage Area
  const qrSection = el('div', 'f-share-qr-section');
  const qrStatusBadge = el('div', 'f-share-status', {
    'data-testid': 'share-qr-status',
  });

  const qrSvgBox = el('div', 'f-share-qr-frame', {
    'data-testid': 'share-qr-svg',
  });

  const oversizeBox = el('div', 'f-share-oversize hidden');
  const oversizeTitle = el('strong', 'f-share-oversize-title');
  const oversizeDesc = el('p', 'f-share-oversize-desc');
  oversizeBox.append(oversizeTitle, oversizeDesc);

  const strippedNotice = el('div', 'f-share-stripped-notice hidden');

  const photoToggleRow = el('div', 'f-share-photo-actions hidden');
  const btnStripPhotos = el('button', 'f-btn f-btn-primary', {
    type: 'button',
    'data-testid': 'btn-share-strip-photos',
  });
  const btnIncludePhotos = el('button', 'f-btn f-btn-outline hidden', {
    type: 'button',
    'data-testid': 'btn-share-include-photos',
  });
  photoToggleRow.append(btnStripPhotos, btnIncludePhotos);

  qrSection.append(qrStatusBadge, qrSvgBox, oversizeBox, strippedNotice, photoToggleRow);

  // Share Link Input + Copy Button
  const linkSection = el('div', 'f-share-link-section');
  const linkLabel = el('label', 'f-field-label');
  const linkSpan = el('span');
  const linkRow = el('div', 'f-share-link-row');
  const linkInput = el('input', 'f-input f-share-link-input', {
    type: 'text',
    readonly: 'readonly',
    'data-testid': 'share-link-input',
  });
  linkInput.addEventListener('click', () => {
    linkInput.select();
  });

  const btnCopy = el('button', 'f-btn f-btn-primary f-share-copy-btn', {
    type: 'button',
    'data-testid': 'btn-share-copy',
  });
  linkRow.append(linkInput, btnCopy);
  linkLabel.append(linkSpan, linkRow);
  linkSection.append(linkLabel);

  const copiedFeedback = el('div', 'f-share-copied-msg hidden', {
    role: 'status',
    'aria-live': 'polite',
  });
  linkSection.append(copiedFeedback);

  body.append(qrSection, linkSection);

  // Footer
  const footer = el('div', 'f-modal-footer');
  const btnClose = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'btn-share-close',
  });
  footer.append(btnClose);

  dialog.append(header, body, footer);
  root.append(dialog);

  function clearCopiedState(): void {
    if (copiedResetTimer !== null) {
      window.clearTimeout(copiedResetTimer);
      copiedResetTimer = null;
    }
    copiedFeedback.classList.add('hidden');
    copiedFeedback.textContent = '';
    btnCopy.innerHTML = `${ICONS.copy}<span>${t(locale, 'shareCopyLink')}</span>`;
  }

  function renderShareState(): void {
    if (!currentDoc) {
      return;
    }
    const loc = locale;
    const baseUrl = getCurrentBaseUrl();
    const encoded: SceneShareEncodeResult = encodeSceneToShareHash(currentDoc, {
      baseUrl,
      stripRasterAssets,
      ecLevel: 'L',
    });
    const fullUrl = `${baseUrl}${encoded.hash}`;

    titleEl.textContent = t(loc, 'shareModalTitle');
    subtitleEl.textContent = t(loc, 'shareModalSubtitle');
    offlineBadge.textContent = t(loc, 'shareOfflineBadge');
    linkSpan.textContent = t(loc, 'shareLinkLabel');
    btnClose.textContent = t(loc, 'shareClose');
    btnStripPhotos.textContent = t(loc, 'shareStripPhotosAction');
    btnIncludePhotos.textContent = t(loc, 'shareIncludePhotosAction');
    strippedNotice.textContent = t(loc, 'shareStrippedNotice');
    linkInput.value = fullUrl;
    clearCopiedState();

    // QR Status & SVG Rendering
    if (encoded.qrFits) {
      qrStatusBadge.dataset.state = 'fits';
      qrStatusBadge.textContent = t(loc, 'shareQrFitsLabel')
        .replace('{bytes}', String(encoded.totalUrlBytes))
        .replace('{max}', String(encoded.qrMaxBytes));

      try {
        const matrix = generateQrMatrix(fullUrl, 'L');
        const svg = renderQrSvg(matrix, {
          sizePx: 220,
          quietZoneModules: 4,
          darkColor: '#25292e',
          lightColor: '#ffffff',
          ariaLabel: t(loc, 'shareModalTitle'),
        });
        qrSvgBox.innerHTML = svg;
        qrSvgBox.classList.remove('hidden');
        oversizeBox.classList.add('hidden');
      } catch {
        qrSvgBox.innerHTML = '';
        qrSvgBox.classList.add('hidden');
        oversizeBox.classList.remove('hidden');
        oversizeTitle.textContent = t(loc, 'shareQrTooLargeTitle');
        oversizeDesc.textContent = t(loc, 'shareQrTooLargeDesc')
          .replace('{bytes}', String(encoded.totalUrlBytes))
          .replace('{max}', String(encoded.qrMaxBytes));
      }
    } else {
      qrStatusBadge.dataset.state = 'oversize';
      qrStatusBadge.textContent = `${t(loc, 'shareQrTooLargeTitle')} (${encoded.totalUrlBytes} / ${encoded.qrMaxBytes} B)`;
      qrSvgBox.innerHTML = '';
      qrSvgBox.classList.add('hidden');
      oversizeBox.classList.remove('hidden');
      oversizeTitle.textContent = t(loc, 'shareQrTooLargeTitle');
      oversizeDesc.textContent = t(loc, 'shareQrTooLargeDesc')
        .replace('{bytes}', String(encoded.totalUrlBytes))
        .replace('{max}', String(encoded.qrMaxBytes));
    }

    // Raster photo strip / restore actions
    const showPhotoToggle = encoded.hasRasterAssets || stripRasterAssets;
    photoToggleRow.classList.toggle('hidden', !showPhotoToggle);
    if (showPhotoToggle) {
      btnStripPhotos.classList.toggle('hidden', stripRasterAssets);
      btnIncludePhotos.classList.toggle('hidden', !stripRasterAssets);
      btnStripPhotos.className = encoded.qrFits
        ? 'f-btn f-btn-outline'
        : 'f-btn f-btn-primary';
    }
    strippedNotice.classList.toggle('hidden', !encoded.strippedRasterAssets);
  }

  btnStripPhotos.addEventListener('click', () => {
    stripRasterAssets = true;
    renderShareState();
  });

  btnIncludePhotos.addEventListener('click', () => {
    stripRasterAssets = false;
    renderShareState();
  });

  btnCopy.addEventListener('click', () => {
    const text = linkInput.value;
    if (!text) {
      return;
    }
    void copyTextToClipboard(text, linkInput).then(() => {
      copiedFeedback.textContent = t(locale, 'shareCopiedNotice');
      copiedFeedback.classList.remove('hidden');
      btnCopy.innerHTML = `${ICONS.check}<span>${t(locale, 'shareCopiedNotice')}</span>`;
      callbacks.onCopied?.();
      if (copiedResetTimer !== null) {
        window.clearTimeout(copiedResetTimer);
      }
      copiedResetTimer = window.setTimeout(() => {
        clearCopiedState();
      }, 2400);
    });
  });

  function close(): void {
    if (!openState) {
      return;
    }
    openState = false;
    clearCopiedState();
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

  return {
    root,
    open(doc: FoldorioDocument, nextLocale: LocaleId): void {
      currentDoc = doc;
      locale = nextLocale;
      stripRasterAssets = false;
      openState = true;
      root.classList.remove('hidden');
      renderShareState();
    },
    close,
    isOpen(): boolean {
      return openState;
    },
  };
}
