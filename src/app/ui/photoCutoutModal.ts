/**
 * 100% Client-Side Photo / Image Cutout Importer Modal (Zero Uploads, Offline-First).
 *
 * Lets users pick a local PNG/JPG, choose Auto-Trim / Oval / Arch cutout shape,
 * adjust Background Trim & Coloring-Page Lines sliders, preview Color vs B&W,
 * and add the resulting CustomAssetSpec straight to the 3D stage.
 */

import type { CustomAssetSpec, CustomTargetPrimitive, LocaleId } from '../../core/index.ts';
import { t } from '../../i18n/index.ts';
import {
  decodeLocalImageFile,
  processDecodedPhoto,
  tracePolyOnCanvas,
} from '../custom/imageProcessor.ts';
import type {
  DecodedPhotoSource,
  PhotoFrameMode,
  ProcessedPhotoCutout,
} from '../custom/imageProcessor.ts';
import { el, ICONS } from './types.ts';

export interface PhotoCutoutModalCallbacks {
  readonly onSubmit: (asset: CustomAssetSpec) => void;
  readonly onClose?: () => void;
}

export interface PhotoCutoutModalComponent {
  readonly root: HTMLElement;
  open(locale: LocaleId, defaultTarget: CustomTargetPrimitive): void;
  close(): void;
  isOpen(): boolean;
}

const PREVIEW_SIZE = 320;

function uniqueAssetId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${rand}`;
}

export function createPhotoCutoutModal(
  callbacks: PhotoCutoutModalCallbacks,
): PhotoCutoutModalComponent {
  let locale: LocaleId = 'en';
  let openState = false;
  let targetPrimitive: CustomTargetPrimitive = 'standee';
  let frameMode: PhotoFrameMode = 'auto-trim';
  let bgThreshold = 36;
  let bwContrast = 58;
  let previewBw = false;
  let decodedSource: DecodedPhotoSource | null = null;
  let processed: ProcessedPhotoCutout | null = null;

  const root = el('div', 'f-modal-backdrop hidden', {
    role: 'dialog',
    'aria-modal': 'true',
    'data-testid': 'photo-modal',
  });
  const dialog = el('div', 'f-modal f-photo-modal');

  // Header
  const header = el('div', 'f-modal-header');
  const titleWrap = el('div', 'f-modal-title-wrap');
  const titleEl = el('h2', 'f-modal-title');
  const subtitleEl = el('p', 'f-modal-subtitle');
  const privacyBadge = el('span', 'f-privacy-badge');
  titleWrap.append(titleEl, subtitleEl, privacyBadge);
  const closeBtn = el('button', 'f-icon-btn', { type: 'button', 'aria-label': 'Close' });
  closeBtn.innerHTML = ICONS.close;
  header.append(titleWrap, closeBtn);

  // Body
  const body = el('div', 'f-modal-body f-cutout-layout');

  // Left: Preview canvas + file picker
  const canvasCol = el('div', 'f-cutout-canvas-col');

  const fileDropWrap = el('label', 'f-photo-dropzone');
  const fileInput = el('input', 'f-photo-file-input', {
    type: 'file',
    accept: 'image/png,image/jpeg',
    'data-testid': 'photo-file-input',
  });
  const fileBtnLabel = el('span', 'f-btn f-btn-outline');
  const fileHint = el('span', 'f-photo-drop-hint');
  fileDropWrap.append(fileInput, fileBtnLabel, fileHint);

  const previewWrap = el('div', 'f-draw-canvas-wrap');
  const previewCanvas = el('canvas', 'f-draw-canvas', {
    width: String(PREVIEW_SIZE),
    height: String(PREVIEW_SIZE),
  });
  previewWrap.append(previewCanvas);

  const metaRow = el('div', 'f-cutout-meta-row');
  const safeBadge = el('span', 'f-safe-badge');
  const btnPreviewBw = el('button', 'f-chip-btn', {
    type: 'button',
    'data-testid': 'photo-preview-bw',
  });
  metaRow.append(safeBadge, btnPreviewBw);

  const errorEl = el('div', 'f-modal-error hidden');
  canvasCol.append(fileDropWrap, previewWrap, metaRow, errorEl);

  // Right: Controls
  const controlsCol = el('div', 'f-cutout-controls-col');

  const nameLabel = el('label', 'f-field-label');
  const nameSpan = el('span');
  const nameInput = el('input', 'f-input', {
    type: 'text',
    maxlength: '28',
    'data-testid': 'photo-name-input',
  });
  nameLabel.append(nameSpan, nameInput);

  const targetLabel = el('div', 'f-field-sublabel');
  const targetRow = el('div', 'f-choice-row');
  const btnTargetStandee = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'photo-target-standee',
  });
  const btnTargetPopup = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'photo-target-popup',
  });
  targetRow.append(btnTargetStandee, btnTargetPopup);

  const frameLabel = el('div', 'f-field-sublabel');
  const frameRow = el('div', 'f-photo-frame-row');
  const btnFrameAuto = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'photo-frame-auto-trim',
  });
  const btnFrameOval = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'photo-frame-oval',
  });
  const btnFrameArch = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'photo-frame-arch',
  });
  frameRow.append(btnFrameAuto, btnFrameOval, btnFrameArch);

  // Sliders
  const thresholdRow = el('label', 'f-pro-num-row');
  const thresholdTop = el('div', 'f-pro-num-top');
  const thresholdLabel = el('span');
  const thresholdVal = el('strong');
  thresholdTop.append(thresholdLabel, thresholdVal);
  const thresholdSlider = el('input', 'f-pro-range', {
    type: 'range',
    min: '0',
    max: '100',
    step: '2',
    value: String(bgThreshold),
  });
  thresholdRow.append(thresholdTop, thresholdSlider);

  const bwRow = el('label', 'f-pro-num-row');
  const bwTop = el('div', 'f-pro-num-top');
  const bwLabel = el('span');
  const bwVal = el('strong');
  bwTop.append(bwLabel, bwVal);
  const bwSlider = el('input', 'f-pro-range', {
    type: 'range',
    min: '0',
    max: '100',
    step: '2',
    value: String(bwContrast),
  });
  bwRow.append(bwTop, bwSlider);

  controlsCol.append(
    nameLabel,
    targetLabel,
    targetRow,
    frameLabel,
    frameRow,
    thresholdRow,
    bwRow,
  );
  body.append(canvasCol, controlsCol);

  // Footer
  const footer = el('div', 'f-modal-footer');
  const btnCancel = el('button', 'f-btn f-btn-outline', { type: 'button' });
  const btnSubmit = el('button', 'f-btn f-btn-primary', {
    type: 'button',
    'data-testid': 'photo-submit',
  });
  footer.append(btnCancel, btnSubmit);

  dialog.append(header, body, footer);
  root.append(dialog);

  function recomputeAndDraw(): void {
    const ctx = previewCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    ctx.fillStyle = previewBw ? '#ffffff' : '#faf5eb';
    ctx.fillRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);

    if (!decodedSource) {
      processed = null;
      btnSubmit.disabled = true;
      ctx.fillStyle = '#8b929a';
      ctx.font = '600 14px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t(locale, 'photoChooseFile'), PREVIEW_SIZE / 2, PREVIEW_SIZE / 2);
      return;
    }

    processed = processDecodedPhoto(decodedSource, {
      frameMode,
      targetPrimitive,
      bgThreshold,
      bwContrast,
    });
    btnSubmit.disabled = false;

    const currentProcessed = processed;
    const dataUrl = previewBw
      ? currentProcessed.bwOutlineDataUrl
      : currentProcessed.colorImageDataUrl;

    const img = new Image();
    img.onload = () => {
      // Guard against stale async decode
      if (processed !== currentProcessed) {
        return;
      }
      ctx.fillStyle = previewBw ? '#ffffff' : '#faf5eb';
      ctx.fillRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);

      const pad = 16;
      const avail = PREVIEW_SIZE - pad * 2;
      const aspect = currentProcessed.widthMm / Math.max(1, currentProcessed.heightMm);
      let drawW = avail;
      let drawH = avail / aspect;
      if (drawH > avail) {
        drawH = avail;
        drawW = avail * aspect;
      }
      const dx = (PREVIEW_SIZE - drawW) / 2;
      const dy = (PREVIEW_SIZE - drawH) / 2;

      ctx.drawImage(img, dx, dy, drawW, drawH);

      // Draw dashed scissors-safe contour overlay
      ctx.save();
      ctx.translate(dx, dy);
      tracePolyOnCanvas(
        ctx,
        currentProcessed.smoothed.outlineMm,
        currentProcessed.smoothed.widthMm,
        currentProcessed.smoothed.heightMm,
        drawW,
        drawH,
      );
      ctx.strokeStyle = '#2e8b6f';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    };
    img.src = dataUrl;
  }

  function syncControls(): void {
    titleEl.textContent = t(locale, 'photoModalTitle');
    subtitleEl.textContent = t(locale, 'photoModalSubtitle');
    privacyBadge.textContent = t(locale, 'photoPrivacyBadge');
    fileBtnLabel.textContent = t(locale, 'photoChooseFile');
    fileHint.textContent = t(locale, 'photoDropHint');

    nameSpan.textContent = t(locale, 'drawNameLabel');
    nameInput.placeholder = t(locale, 'drawNamePlaceholder');

    targetLabel.textContent = t(locale, 'drawTargetLabel');
    btnTargetStandee.textContent = t(locale, 'drawTargetStandee');
    btnTargetPopup.textContent = t(locale, 'drawTargetPopup');
    btnTargetStandee.classList.toggle('is-active', targetPrimitive === 'standee');
    btnTargetPopup.classList.toggle('is-active', targetPrimitive === 'parallel-stage');

    frameLabel.textContent = t(locale, 'photoFrameModeLabel');
    btnFrameAuto.textContent = t(locale, 'photoFrameAutoTrim');
    btnFrameOval.textContent = t(locale, 'photoFrameOval');
    btnFrameArch.textContent = t(locale, 'photoFrameArch');
    btnFrameAuto.classList.toggle('is-active', frameMode === 'auto-trim');
    btnFrameOval.classList.toggle('is-active', frameMode === 'oval');
    btnFrameArch.classList.toggle('is-active', frameMode === 'arch');

    thresholdLabel.textContent = t(locale, 'photoThresholdLabel');
    thresholdVal.textContent = `${bgThreshold}%`;
    thresholdRow.classList.toggle('hidden', frameMode !== 'auto-trim');

    bwLabel.textContent = t(locale, 'photoBwContrastLabel');
    bwVal.textContent = `${bwContrast}%`;

    safeBadge.textContent = `✓ ${t(locale, 'drawSmoothBadgeSafe')}`;
    btnPreviewBw.textContent = previewBw
      ? t(locale, 'drawPreviewBw')
      : t(locale, 'drawPreviewColor');
    btnPreviewBw.classList.toggle('is-active', previewBw);

    btnCancel.textContent = t(locale, 'drawCancel');
    btnSubmit.textContent = t(locale, 'drawCreateAndPlace');
    btnSubmit.disabled = !processed;
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) {
      return;
    }
    errorEl.classList.add('hidden');
    void decodeLocalImageFile(file)
      .then((src) => {
        decodedSource = src;
        if (nameInput.value.trim().length === 0) {
          const base = file.name.replace(/\.[^.]+$/, '').slice(0, 24);
          if (base) {
            nameInput.value = base;
          }
        }
        recomputeAndDraw();
        syncControls();
      })
      .catch(() => {
        decodedSource = null;
        processed = null;
        errorEl.textContent = t(locale, 'photoErrorInvalid');
        errorEl.classList.remove('hidden');
        recomputeAndDraw();
        syncControls();
      });
  });

  btnTargetStandee.addEventListener('click', () => {
    targetPrimitive = 'standee';
    recomputeAndDraw();
    syncControls();
  });
  btnTargetPopup.addEventListener('click', () => {
    targetPrimitive = 'parallel-stage';
    recomputeAndDraw();
    syncControls();
  });
  btnFrameAuto.addEventListener('click', () => {
    frameMode = 'auto-trim';
    recomputeAndDraw();
    syncControls();
  });
  btnFrameOval.addEventListener('click', () => {
    frameMode = 'oval';
    recomputeAndDraw();
    syncControls();
  });
  btnFrameArch.addEventListener('click', () => {
    frameMode = 'arch';
    recomputeAndDraw();
    syncControls();
  });
  thresholdSlider.addEventListener('input', () => {
    bgThreshold = Number(thresholdSlider.value);
    thresholdVal.textContent = `${bgThreshold}%`;
    recomputeAndDraw();
  });
  bwSlider.addEventListener('input', () => {
    bwContrast = Number(bwSlider.value);
    bwVal.textContent = `${bwContrast}%`;
    recomputeAndDraw();
  });
  btnPreviewBw.addEventListener('click', () => {
    previewBw = !previewBw;
    syncControls();
    recomputeAndDraw();
  });

  btnSubmit.addEventListener('click', () => {
    if (!processed) {
      errorEl.textContent = t(locale, 'photoErrorInvalid');
      errorEl.classList.remove('hidden');
      return;
    }
    const rawName = nameInput.value.trim();
    const defaultName =
      targetPrimitive === 'standee'
        ? locale === 'de'
          ? 'Foto-Figur'
          : 'Photo Character'
        : locale === 'de'
          ? 'Foto-Aufsteller'
          : 'Photo Prop';
    const finalName = rawName.length > 0 ? rawName : defaultName;

    const asset: CustomAssetSpec = {
      id: uniqueAssetId('custom-photo'),
      name: finalName,
      nameDe: finalName,
      kind: 'image',
      targetPrimitive,
      outlineMm: processed.smoothed.outlineMm,
      widthMm: processed.smoothed.widthMm,
      heightMm: processed.smoothed.heightMm,
      depthMm: targetPrimitive === 'parallel-stage' ? 14 : undefined,
      topBridgeWidthMm: processed.smoothed.topBridgeWidthMm,
      colorImageDataUrl: processed.colorImageDataUrl,
      bwOutlineDataUrl: processed.bwOutlineDataUrl,
    };

    close();
    callbacks.onSubmit(asset);
  });

  btnCancel.addEventListener('click', () => close());
  closeBtn.addEventListener('click', () => close());
  root.addEventListener('click', (e) => {
    if (e.target === root) {
      close();
    }
  });

  function open(nextLocale: LocaleId, defaultTarget: CustomTargetPrimitive): void {
    locale = nextLocale;
    targetPrimitive = defaultTarget;
    frameMode = 'auto-trim';
    bgThreshold = 36;
    bwContrast = 58;
    previewBw = false;
    decodedSource = null;
    processed = null;
    fileInput.value = '';
    nameInput.value = '';
    thresholdSlider.value = String(bgThreshold);
    bwSlider.value = String(bwContrast);
    errorEl.classList.add('hidden');
    openState = true;
    root.classList.remove('hidden');
    syncControls();
    recomputeAndDraw();
  }

  function close(): void {
    if (!openState) {
      return;
    }
    openState = false;
    root.classList.add('hidden');
    callbacks.onClose?.();
  }

  return {
    root,
    open,
    close,
    isOpen: () => openState,
  };
}
