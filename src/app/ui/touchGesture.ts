/**
 * Touch Scroll-vs-Drag Disambiguation Helper for Palette Cards.
 *
 * Pure, framework-free gesture classifier & recognizer so:
 * - Mouse & pen pointers start 3D drag immediately after 8 px movement in any direction.
 * - Touch pointers distinguish native scrolling along the container's scroll axis
 *   from intentional pull-out drags toward the 3D stage.
 * - Clean taps (< 8 px movement) always pass through to normal click (tap-to-pick).
 */

export type PaletteScrollAxis = 'x' | 'y';

export type CardDragDecision = 'pending' | 'drag' | 'scroll';

export type PaletteCardMoveOutcome = 'pending' | 'start-drag' | 'cancel-to-scroll' | 'ignored';

export interface CardDragThresholds {
  readonly mouseDragPx?: number;
  readonly touchTapTolerancePx?: number;
  readonly touchDragPx?: number;
  readonly touchScrollAxisRatio?: number;
  readonly touchDragAxisRatio?: number;
}

export interface CardDragMoveInput {
  readonly dx: number;
  readonly dy: number;
  readonly pointerType: string;
  readonly scrollAxis: PaletteScrollAxis;
  readonly thresholds?: CardDragThresholds;
}

export interface PointerGesturePoint {
  readonly clientX: number;
  readonly clientY: number;
  readonly pointerId: number;
  readonly pointerType: string;
  readonly button?: number;
}

export interface PaletteCardGestureRecognizer {
  /** Begin tracking a pointer interaction on a card. Returns true if tracking started. */
  readonly onPointerDown: (
    point: PointerGesturePoint,
    scrollAxis: PaletteScrollAxis,
  ) => boolean;
  /** Feed pointer movement; returns 'start-drag' once when a 3D drag should begin. */
  readonly onPointerMove: (point: PointerGesturePoint) => PaletteCardMoveOutcome;
  /** End tracking on pointerup. */
  readonly onPointerUp: (point?: { readonly pointerId?: number }) => void;
  /** End tracking on pointercancel (e.g. native touch scrolling taking over). */
  readonly onPointerCancel: (point?: { readonly pointerId?: number }) => void;
  /**
   * Call inside the element's click handler.
   * Returns true if the click should be ignored because a drag or scroll gesture occurred,
   * and clears the suppression flag so subsequent clicks/keyboard activations still work.
   */
  readonly consumeClickSuppression: () => boolean;
  /** Reset all internal state. */
  readonly reset: () => void;
}

export const DEFAULT_CARD_DRAG_THRESHOLDS = {
  mouseDragPx: 8,
  touchTapTolerancePx: 8,
  touchDragPx: 12,
  touchScrollAxisRatio: 1.15,
  touchDragAxisRatio: 1.2,
} as const;

/**
 * Pure classification of a pointer move delta relative to pointerdown origin.
 */
export function classifyCardDragMove(input: CardDragMoveInput): CardDragDecision {
  const { dx, dy, pointerType, scrollAxis, thresholds } = input;
  const mouseDragPx = thresholds?.mouseDragPx ?? DEFAULT_CARD_DRAG_THRESHOLDS.mouseDragPx;
  const touchTapTolerancePx =
    thresholds?.touchTapTolerancePx ?? DEFAULT_CARD_DRAG_THRESHOLDS.touchTapTolerancePx;
  const touchDragPx = thresholds?.touchDragPx ?? DEFAULT_CARD_DRAG_THRESHOLDS.touchDragPx;
  const touchScrollAxisRatio =
    thresholds?.touchScrollAxisRatio ?? DEFAULT_CARD_DRAG_THRESHOLDS.touchScrollAxisRatio;
  const touchDragAxisRatio =
    thresholds?.touchDragAxisRatio ?? DEFAULT_CARD_DRAG_THRESHOLDS.touchDragAxisRatio;

  const dist = Math.hypot(dx, dy);

  // Mouse & pen preserve exact 8px any-direction drag behavior
  if (pointerType !== 'touch') {
    return dist >= mouseDragPx ? 'drag' : 'pending';
  }

  // Clean taps stay pending so native click (tap-to-pick) always fires
  if (dist < touchTapTolerancePx) {
    return 'pending';
  }

  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  if (scrollAxis === 'x') {
    // Mobile horizontal scroll strip (3D stage is above the palette):
    // horizontal swipes yield to native scroll; upward pulls launch 3D drag.
    if (absDx > absDy * touchScrollAxisRatio) {
      return 'scroll';
    }
    if (dy < -touchDragPx && absDy >= absDx * touchDragAxisRatio) {
      return 'drag';
    }
    if (dy > touchDragPx && absDy >= absDx * touchDragAxisRatio) {
      return 'scroll';
    }
    return 'pending';
  }

  // Vertical sidebar (3D stage is to the right of the palette):
  // vertical swipes yield to native scroll; rightward pulls launch 3D drag.
  if (absDy > absDx * touchScrollAxisRatio) {
    return 'scroll';
  }
  if (dx > touchDragPx && absDx >= absDy * touchDragAxisRatio) {
    return 'drag';
  }
  if (dx < -touchDragPx && absDx >= absDy * touchDragAxisRatio) {
    return 'scroll';
  }
  return 'pending';
}

/**
 * Stateful per-card gesture recognizer with scroll/drag lock-in and click suppression.
 */
export function createPaletteCardGestureRecognizer(
  thresholds?: CardDragThresholds,
): PaletteCardGestureRecognizer {
  let state: 'idle' | 'pending' | 'dragging' | 'scrolling' = 'idle';
  let activePointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let pointerType = 'mouse';
  let scrollAxis: PaletteScrollAxis = 'y';
  let suppressNextClick = false;

  const onPointerDown = (
    point: PointerGesturePoint,
    axis: PaletteScrollAxis,
  ): boolean => {
    if (point.button !== undefined && point.button !== 0) {
      return false;
    }
    state = 'pending';
    activePointerId = point.pointerId;
    startX = point.clientX;
    startY = point.clientY;
    pointerType = point.pointerType || 'mouse';
    scrollAxis = axis;
    suppressNextClick = false;
    return true;
  };

  const onPointerMove = (point: PointerGesturePoint): PaletteCardMoveOutcome => {
    if (state !== 'pending' || point.pointerId !== activePointerId) {
      return 'ignored';
    }
    const decision = classifyCardDragMove({
      dx: point.clientX - startX,
      dy: point.clientY - startY,
      pointerType,
      scrollAxis,
      thresholds,
    });
    if (decision === 'drag') {
      state = 'dragging';
      suppressNextClick = true;
      return 'start-drag';
    }
    if (decision === 'scroll') {
      state = 'scrolling';
      suppressNextClick = true;
      return 'cancel-to-scroll';
    }
    return 'pending';
  };

  const onPointerUp = (point?: { readonly pointerId?: number }): void => {
    if (
      point?.pointerId !== undefined &&
      activePointerId !== null &&
      point.pointerId !== activePointerId
    ) {
      return;
    }
    state = 'idle';
    activePointerId = null;
  };

  const onPointerCancel = (point?: { readonly pointerId?: number }): void => {
    if (
      point?.pointerId !== undefined &&
      activePointerId !== null &&
      point.pointerId !== activePointerId
    ) {
      return;
    }
    state = 'idle';
    activePointerId = null;
    // Browsers do not emit click after pointercancel; clear flag so future keyboard clicks work.
    suppressNextClick = false;
  };

  const consumeClickSuppression = (): boolean => {
    if (!suppressNextClick) {
      return false;
    }
    suppressNextClick = false;
    return true;
  };

  const reset = (): void => {
    state = 'idle';
    activePointerId = null;
    suppressNextClick = false;
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    consumeClickSuppression,
    reset,
  };
}

/**
 * Infers whether a palette card currently sits inside a horizontal scroll strip ('x')
 * or a vertical sidebar ('y') based on its container's computed layout.
 */
export function detectPaletteScrollAxis(cardElement: Element | null): PaletteScrollAxis {
  if (!cardElement || typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return 'y';
  }
  const strip = cardElement.closest('.f-recipe-grid');
  if (strip) {
    const style = window.getComputedStyle(strip);
    if (
      style.overflowX === 'auto' ||
      style.overflowX === 'scroll' ||
      (style.display === 'flex' && style.flexDirection.startsWith('row'))
    ) {
      return 'x';
    }
  }
  return 'y';
}
