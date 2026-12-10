/**
 * Touch "Draw-Your-Own" Cutout Modal (100% Offline, Touch/Pen/Mouse Pointer Events).
 *
 * Lets kids & makers sketch a character or pop-up prop with curated matte gouache swatches,
 * previews the live scissors-safe outer contour from smoothContourToScissorsSafe(),
 * toggles Color vs. Coloring B&W preview, and emits a complete CustomAssetSpec.
 */

import { smoothContourToScissorsSafe } from '../../core/custom/index.ts';
import type {
  CustomAssetSpec,
  CustomTargetPrimitive,
  CustomVectorStroke,
  LocaleId,
  Polygon2D,
  SmoothedContourResult,
  Vec2,
} from '../../core/types.ts';
import { t } from '../../i18n/index.ts';
import { tracePolyOnCanvas } from '../custom/imageProcessor.ts';
import { el, ICONS } from './types.ts';

export interface DrawCutoutModalCallbacks {
  readonly onSubmit: (asset: CustomAssetSpec) => void;
  readonly onClose?: () => void;
}

export interface DrawCutoutModalComponent {
  readonly root: HTMLElement;
  open(locale: LocaleId, defaultTarget: CustomTargetPrimitive): void;
  close(): void;
  isOpen(): boolean;
}

interface CanvasStroke {
  readonly points: Vec2[]; // Canvas pixel coords [0..CANVAS_SIZE]
  readonly color: string;
  readonly sizePx: number;
  readonly isEraser: boolean;
}

const CANVAS_SIZE = 320;

const GOUACHE_SWATCHES: readonly { readonly hex: string; readonly label: string }[] = [
  { hex: '#25292e', label: 'Ink' },
  { hex: '#d95d47', label: 'Terracotta Red' },
  { hex: '#e6a23c', label: 'Sunlit Marigold' },
  { hex: '#4a8b62', label: 'Meadow Green' },
  { hex: '#4b98b8', label: 'Harbor Blue' },
  { hex: '#8b5e3c', label: 'Warm Timber' },
  { hex: '#9b6b9e', label: 'Plum Berry' },
  { hex: '#e8c474', label: 'Golden Sand' },
];

const BRUSH_SIZES: readonly { readonly id: 's' | 'm' | 'l'; readonly px: number }[] = [
  { id: 's', px: 5 },
  { id: 'm', px: 11 },
  { id: 'l', px: 20 },
];

function uniqueAssetId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${rand}`;
}

export function createDrawCutoutModal(
  callbacks: DrawCutoutModalCallbacks,
): DrawCutoutModalComponent {
  let locale: LocaleId = 'en';
  let openState = false;
  let targetPrimitive: CustomTargetPrimitive = 'standee';
  let activeColor = GOUACHE_SWATCHES[0]!.hex;
  let tool: 'pen' | 'eraser' = 'pen';
  let brushId: 's' | 'm' | 'l' = 'm';
  let previewBw = false;
  let strokes: CanvasStroke[] = [];
  let activeStroke: CanvasStroke | null = null;
  let activePointerId: number | null = null;
  let latestSmoothed: SmoothedContourResult | null = null;

  // Modal backdrop & dialog
  const root = el('div', 'f-modal-backdrop hidden', {
    role: 'dialog',
    'aria-modal': 'true',
    'data-testid': 'draw-modal',
  });
  const dialog = el('div', 'f-modal f-draw-modal');

  // Header
  const header = el('div', 'f-modal-header');
  const titleWrap = el('div', 'f-modal-title-wrap');
  const titleEl = el('h2', 'f-modal-title');
  const subtitleEl = el('p', 'f-modal-subtitle');
  titleWrap.append(titleEl, subtitleEl);
  const closeBtn = el('button', 'f-icon-btn', { type: 'button', 'aria-label': 'Close' });
  closeBtn.innerHTML = ICONS.close;
  header.append(titleWrap, closeBtn);

  // Body (2-column on desktop/landscape, stacked on narrow)
  const body = el('div', 'f-modal-body f-cutout-layout');

  // Left: Drawing Canvas + Preview Toggle + Badge
  const canvasCol = el('div', 'f-cutout-canvas-col');
  const canvasWrap = el('div', 'f-draw-canvas-wrap');
  const canvas = el('canvas', 'f-draw-canvas', {
    width: String(CANVAS_SIZE),
    height: String(CANVAS_SIZE),
    'data-testid': 'draw-canvas',
  });
  canvas.style.touchAction = 'none';
  canvasWrap.append(canvas);

  const canvasMetaRow = el('div', 'f-cutout-meta-row');
  const safeBadge = el('span', 'f-safe-badge');
  const btnPreviewBw = el('button', 'f-chip-btn', {
    type: 'button',
    'data-testid': 'draw-preview-bw',
  });
  canvasMetaRow.append(safeBadge, btnPreviewBw);

  const emptyHintEl = el('div', 'f-modal-error hidden');
  canvasCol.append(canvasWrap, canvasMetaRow, emptyHintEl);

  // Right: Controls
  const controlsCol = el('div', 'f-cutout-controls-col');

  // Name input
  const nameLabel = el('label', 'f-field-label');
  const nameSpan = el('span');
  const nameInput = el('input', 'f-input', {
    type: 'text',
    maxlength: '28',
    'data-testid': 'draw-name-input',
  });
  nameLabel.append(nameSpan, nameInput);

  // Target toggle
  const targetLabel = el('div', 'f-field-sublabel');
  const targetRow = el('div', 'f-choice-row');
  const btnTargetStandee = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'draw-target-standee',
  });
  const btnTargetPopup = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'draw-target-popup',
  });
  targetRow.append(btnTargetStandee, btnTargetPopup);

  // Swatches
  const swatchesRow = el('div', 'f-draw-swatches');
  const swatchButtons: HTMLButtonElement[] = [];
  for (const sw of GOUACHE_SWATCHES) {
    const btn = el('button', 'f-draw-swatch', {
      type: 'button',
      title: sw.label,
      'aria-label': sw.label,
    });
    btn.style.backgroundColor = sw.hex;
    btn.dataset.hex = sw.hex;
    btn.addEventListener('click', () => {
      activeColor = sw.hex;
      tool = 'pen';
      syncControls();
    });
    swatchButtons.push(btn);
    swatchesRow.append(btn);
  }

  // Tool toggle (Pen / Eraser)
  const toolRow = el('div', 'f-choice-row');
  const btnPen = el('button', 'f-choice-btn', { type: 'button', 'data-testid': 'draw-tool-pen' });
  const btnEraser = el('button', 'f-choice-btn', {
    type: 'button',
    'data-testid': 'draw-tool-eraser',
  });
  toolRow.append(btnPen, btnEraser);

  // Brush sizes
  const brushRow = el('div', 'f-draw-brush-row');
  const btnBrushS = el('button', 'f-choice-btn', { type: 'button' });
  const btnBrushM = el('button', 'f-choice-btn', { type: 'button' });
  const btnBrushL = el('button', 'f-choice-btn', { type: 'button' });
  brushRow.append(btnBrushS, btnBrushM, btnBrushL);

  // Stroke actions (Undo / Clear)
  const strokeActRow = el('div', 'f-choice-row');
  const btnUndoStroke = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'draw-undo-stroke',
  });
  const btnClear = el('button', 'f-btn f-btn-outline', {
    type: 'button',
    'data-testid': 'draw-clear',
  });
  strokeActRow.append(btnUndoStroke, btnClear);

  controlsCol.append(
    nameLabel,
    targetLabel,
    targetRow,
    swatchesRow,
    toolRow,
    brushRow,
    strokeActRow,
  );
  body.append(canvasCol, controlsCol);

  // Footer
  const footer = el('div', 'f-modal-footer');
  const btnCancel = el('button', 'f-btn f-btn-outline', { type: 'button' });
  const btnSubmit = el('button', 'f-btn f-btn-primary', {
    type: 'button',
    'data-testid': 'draw-submit',
  });
  footer.append(btnCancel, btnSubmit);

  dialog.append(header, body, footer);
  root.append(dialog);

  function getTargetDimensionsMm(): { widthMm: number; heightMm: number } {
    return targetPrimitive === 'standee'
      ? { widthMm: 34, heightMm: 42 }
      : { widthMm: 42, heightMm: 40 };
  }

  function getBrushSizePx(): number {
    return BRUSH_SIZES.find((b) => b.id === brushId)?.px ?? 11;
  }

  /**
   * Renders all user strokes onto an offscreen canvas (color or B&W) and returns it.
   */
  function renderStrokesToOffscreen(bwMode: boolean): HTMLCanvasElement {
    const off = document.createElement('canvas');
    off.width = CANVAS_SIZE;
    off.height = CANVAS_SIZE;
    const ctx = off.getContext('2d');
    if (!ctx) {
      return off;
    }

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;
    for (const s of allStrokes) {
      if (s.points.length === 0) {
        continue;
      }
      ctx.save();
      if (s.isEraser) {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
        ctx.fillStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        const strokeColor = bwMode ? '#25292e' : s.color;
        ctx.strokeStyle = strokeColor;
        ctx.fillStyle = strokeColor;
      }
      ctx.lineWidth = bwMode && !s.isEraser ? Math.max(2.5, s.sizePx * 0.65) : s.sizePx;

      if (s.points.length === 1) {
        const p0 = s.points[0]!;
        ctx.beginPath();
        ctx.arc(p0.x, p0.y, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        s.points.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }
      ctx.restore();
    }

    return off;
  }

  /**
   * Computes a raw contour from non-eraser strokes in asset-local mm coordinates,
   * then passes it through smoothContourToScissorsSafe().
   */
  function computeSmoothedFromStrokes(): SmoothedContourResult | null {
    const paintStrokes = (activeStroke ? [...strokes, activeStroke] : strokes).filter(
      (s) => !s.isEraser && s.points.length > 0,
    );
    if (paintStrokes.length === 0) {
      return null;
    }

    const { widthMm, heightMm } = getTargetDimensionsMm();
    const slices = 16;
    const minXBySlice = new Array<number>(slices + 1).fill(Infinity);
    const maxXBySlice = new Array<number>(slices + 1).fill(-Infinity);

    for (const s of paintStrokes) {
      const pad = s.sizePx * 0.6 + 10;
      for (const p of s.points) {
        const y0 = Math.max(0, Math.floor(((p.y - pad) / CANVAS_SIZE) * slices));
        const y1 = Math.min(slices, Math.ceil(((p.y + pad) / CANVAS_SIZE) * slices));
        const xL = Math.max(4, p.x - pad);
        const xR = Math.min(CANVAS_SIZE - 4, p.x + pad);
        for (let si = y0; si <= y1; si++) {
          if (xL < minXBySlice[si]!) minXBySlice[si] = xL;
          if (xR > maxXBySlice[si]!) maxXBySlice[si] = xR;
        }
      }
    }

    const leftEdge: Vec2[] = [];
    const rightEdge: Vec2[] = [];
    for (let si = 0; si <= slices; si++) {
      const minX = minXBySlice[si]!;
      const maxX = maxXBySlice[si]!;
      if (Number.isFinite(minX) && Number.isFinite(maxX) && maxX > minX) {
        const yPx = (si / slices) * CANVAS_SIZE;
        const yMm = ((CANVAS_SIZE - yPx) / CANVAS_SIZE) * heightMm;
        leftEdge.push({ x: (minX / CANVAS_SIZE) * widthMm, y: yMm });
        rightEdge.push({ x: (maxX / CANVAS_SIZE) * widthMm, y: yMm });
      }
    }

    const rawOutline: Polygon2D =
      leftEdge.length >= 2
        ? [...rightEdge.slice().reverse(), ...leftEdge]
        : [
            { x: widthMm * 0.15, y: 0 },
            { x: widthMm * 0.85, y: 0 },
            { x: widthMm * 0.85, y: heightMm * 0.92 },
            { x: widthMm * 0.15, y: heightMm * 0.92 },
          ];

    return smoothContourToScissorsSafe(rawOutline, {
      targetPrimitive,
      widthMm,
      heightMm,
    });
  }

  function redrawCanvas(): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    // Crisp paper surface
    ctx.fillStyle = previewBw ? '#ffffff' : '#fffdf7';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Subtle craft grid hint
    if (!previewBw) {
      ctx.save();
      ctx.strokeStyle = 'rgba(216, 195, 163, 0.35)';
      ctx.lineWidth = 1;
      for (let g = 32; g < CANVAS_SIZE; g += 32) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(CANVAS_SIZE, g);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw user artwork layer
    const artLayer = renderStrokesToOffscreen(previewBw);
    ctx.drawImage(artLayer, 0, 0);

    // Compute and overlay smoothed scissors-safe contour
    latestSmoothed = computeSmoothedFromStrokes();
    if (latestSmoothed && latestSmoothed.outlineMm.length >= 3) {
      ctx.save();
      tracePolyOnCanvas(
        ctx,
        latestSmoothed.outlineMm,
        latestSmoothed.widthMm,
        latestSmoothed.heightMm,
        CANVAS_SIZE,
        CANVAS_SIZE,
      );
      ctx.strokeStyle = '#2e8b6f';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 5]);
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }

  function getCanvasPoint(e: PointerEvent): Vec2 {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_SIZE / Math.max(1, rect.width);
    const scaleY = CANVAS_SIZE / Math.max(1, rect.height);
    return {
      x: Math.max(0, Math.min(CANVAS_SIZE, (e.clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(CANVAS_SIZE, (e.clientY - rect.top) * scaleY)),
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') {
      return;
    }
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    activePointerId = e.pointerId;
    emptyHintEl.classList.add('hidden');
    const pt = getCanvasPoint(e);
    activeStroke = {
      points: [pt],
      color: activeColor,
      sizePx: getBrushSizePx(),
      isEraser: tool === 'eraser',
    };
    redrawCanvas();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activePointerId !== e.pointerId || !activeStroke) {
      return;
    }
    e.preventDefault();
    const pt = getCanvasPoint(e);
    const last = activeStroke.points[activeStroke.points.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 2.5) {
      activeStroke.points.push(pt);
      redrawCanvas();
    }
  });

  const finishStroke = (e: PointerEvent): void => {
    if (activePointerId !== e.pointerId || !activeStroke) {
      return;
    }
    strokes.push(activeStroke);
    activeStroke = null;
    activePointerId = null;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    syncControls();
    redrawCanvas();
  };

  canvas.addEventListener('pointerup', finishStroke);
  canvas.addEventListener('pointercancel', finishStroke);

  function syncControls(): void {
    titleEl.textContent = t(locale, 'drawModalTitle');
    subtitleEl.textContent = t(locale, 'drawModalSubtitle');
    nameSpan.textContent = t(locale, 'drawNameLabel');
    nameInput.placeholder = t(locale, 'drawNamePlaceholder');
    targetLabel.textContent = t(locale, 'drawTargetLabel');
    btnTargetStandee.textContent = t(locale, 'drawTargetStandee');
    btnTargetPopup.textContent = t(locale, 'drawTargetPopup');
    btnTargetStandee.classList.toggle('is-active', targetPrimitive === 'standee');
    btnTargetPopup.classList.toggle('is-active', targetPrimitive === 'parallel-stage');

    btnPen.textContent = t(locale, 'drawToolPen');
    btnEraser.textContent = t(locale, 'drawToolEraser');
    btnPen.classList.toggle('is-active', tool === 'pen');
    btnEraser.classList.toggle('is-active', tool === 'eraser');

    btnBrushS.textContent = t(locale, 'drawBrushSmall');
    btnBrushM.textContent = t(locale, 'drawBrushMedium');
    btnBrushL.textContent = t(locale, 'drawBrushLarge');
    btnBrushS.classList.toggle('is-active', brushId === 's');
    btnBrushM.classList.toggle('is-active', brushId === 'm');
    btnBrushL.classList.toggle('is-active', brushId === 'l');

    btnUndoStroke.textContent = t(locale, 'drawUndoStroke');
    btnUndoStroke.disabled = strokes.length === 0;
    btnClear.textContent = t(locale, 'drawClearCanvas');
    btnClear.disabled = strokes.length === 0;

    swatchButtons.forEach((btn) => {
      btn.classList.toggle('is-active', tool === 'pen' && btn.dataset.hex === activeColor);
    });

    safeBadge.textContent = `✓ ${t(locale, 'drawSmoothBadgeSafe')}`;
    btnPreviewBw.textContent = previewBw
      ? t(locale, 'drawPreviewBw')
      : t(locale, 'drawPreviewColor');
    btnPreviewBw.classList.toggle('is-active', previewBw);

    btnCancel.textContent = t(locale, 'drawCancel');
    btnSubmit.textContent = t(locale, 'drawCreateAndPlace');
  }

  function buildFinalPngDataUrl(
    bwMode: boolean,
    smoothed: SmoothedContourResult,
  ): string {
    const out = document.createElement('canvas');
    out.width = CANVAS_SIZE;
    out.height = CANVAS_SIZE;
    const ctx = out.getContext('2d');
    if (!ctx) {
      return '';
    }

    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.save();
    tracePolyOnCanvas(
      ctx,
      smoothed.outlineMm,
      smoothed.widthMm,
      smoothed.heightMm,
      CANVAS_SIZE,
      CANVAS_SIZE,
    );
    ctx.clip();
    ctx.fillStyle = bwMode ? '#ffffff' : '#fffdf7';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    const art = renderStrokesToOffscreen(bwMode);
    ctx.drawImage(art, 0, 0);
    ctx.restore();

    if (bwMode) {
      ctx.save();
      tracePolyOnCanvas(
        ctx,
        smoothed.outlineMm,
        smoothed.widthMm,
        smoothed.heightMm,
        CANVAS_SIZE,
        CANVAS_SIZE,
      );
      ctx.strokeStyle = '#25292e';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }

    return out.toDataURL('image/png');
  }

  function handleSubmit(): void {
    const hasPaint = strokes.some((s) => !s.isEraser && s.points.length > 0);
    if (!hasPaint) {
      emptyHintEl.textContent = t(locale, 'drawEmptyHint');
      emptyHintEl.classList.remove('hidden');
      return;
    }

    const smoothed = computeSmoothedFromStrokes();
    if (!smoothed) {
      emptyHintEl.textContent = t(locale, 'drawEmptyHint');
      emptyHintEl.classList.remove('hidden');
      return;
    }

    const rawName = nameInput.value.trim();
    const defaultName =
      targetPrimitive === 'standee'
        ? locale === 'de'
          ? 'Meine Figur'
          : 'My Character'
        : locale === 'de'
          ? 'Mein Aufsteller'
          : 'My Prop';
    const finalName = rawName.length > 0 ? rawName : defaultName;

    const vectorStrokes: CustomVectorStroke[] = strokes
      .filter((s) => !s.isEraser && s.points.length > 0)
      .map((s) => ({
        points: s.points.map((p) => ({
          x: Math.round(((p.x / CANVAS_SIZE) * smoothed.widthMm) * 100) / 100,
          y: Math.round((((CANVAS_SIZE - p.y) / CANVAS_SIZE) * smoothed.heightMm) * 100) / 100,
        })),
        color: s.color,
        widthMm: Math.max(0.4, Math.round(((s.sizePx / CANVAS_SIZE) * smoothed.widthMm) * 100) / 100),
      }));

    const colorImageDataUrl = buildFinalPngDataUrl(false, smoothed);
    const bwOutlineDataUrl = buildFinalPngDataUrl(true, smoothed);

    const asset: CustomAssetSpec = {
      id: uniqueAssetId('custom-draw'),
      name: finalName,
      nameDe: finalName,
      kind: 'drawing',
      targetPrimitive,
      outlineMm: smoothed.outlineMm,
      widthMm: smoothed.widthMm,
      heightMm: smoothed.heightMm,
      depthMm: targetPrimitive === 'parallel-stage' ? 14 : undefined,
      topBridgeWidthMm: smoothed.topBridgeWidthMm,
      colorImageDataUrl,
      bwOutlineDataUrl,
      vectorStrokes,
    };

    close();
    callbacks.onSubmit(asset);
  }

  // Wire button events
  btnTargetStandee.addEventListener('click', () => {
    targetPrimitive = 'standee';
    syncControls();
    redrawCanvas();
  });
  btnTargetPopup.addEventListener('click', () => {
    targetPrimitive = 'parallel-stage';
    syncControls();
    redrawCanvas();
  });
  btnPen.addEventListener('click', () => {
    tool = 'pen';
    syncControls();
  });
  btnEraser.addEventListener('click', () => {
    tool = 'eraser';
    syncControls();
  });
  btnBrushS.addEventListener('click', () => {
    brushId = 's';
    syncControls();
  });
  btnBrushM.addEventListener('click', () => {
    brushId = 'm';
    syncControls();
  });
  btnBrushL.addEventListener('click', () => {
    brushId = 'l';
    syncControls();
  });
  btnUndoStroke.addEventListener('click', () => {
    strokes.pop();
    syncControls();
    redrawCanvas();
  });
  btnClear.addEventListener('click', () => {
    strokes = [];
    activeStroke = null;
    syncControls();
    redrawCanvas();
  });
  btnPreviewBw.addEventListener('click', () => {
    previewBw = !previewBw;
    syncControls();
    redrawCanvas();
  });
  btnSubmit.addEventListener('click', handleSubmit);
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
    tool = 'pen';
    brushId = 'm';
    activeColor = GOUACHE_SWATCHES[0]!.hex;
    previewBw = false;
    strokes = [];
    activeStroke = null;
    nameInput.value = '';
    emptyHintEl.classList.add('hidden');
    openState = true;
    root.classList.remove('hidden');
    syncControls();
    redrawCanvas();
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
