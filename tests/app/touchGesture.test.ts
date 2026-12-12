import { describe, expect, it } from 'vitest';
import { computeAspectFraming } from '../../src/app/scene/orbit.ts';
import {
  classifyCardDragMove,
  createPaletteCardGestureRecognizer,
  detectPaletteScrollAxis,
} from '../../src/app/ui/touchGesture.ts';

describe('classifyCardDragMove', () => {
  describe('mouse and pen pointers', () => {
    it('stays pending below 8px movement', () => {
      expect(
        classifyCardDragMove({ dx: 5, dy: 5, pointerType: 'mouse', scrollAxis: 'y' }),
      ).toBe('pending');
      expect(
        classifyCardDragMove({ dx: -7.9, dy: 0, pointerType: 'pen', scrollAxis: 'x' }),
      ).toBe('pending');
    });

    it('starts drag at >= 8px in any direction regardless of scrollAxis', () => {
      expect(
        classifyCardDragMove({ dx: 8, dy: 0, pointerType: 'mouse', scrollAxis: 'y' }),
      ).toBe('drag');
      expect(
        classifyCardDragMove({ dx: 0, dy: 8, pointerType: 'mouse', scrollAxis: 'y' }),
      ).toBe('drag');
      expect(
        classifyCardDragMove({ dx: -6, dy: -6, pointerType: 'mouse', scrollAxis: 'x' }),
      ).toBe('drag');
      expect(
        classifyCardDragMove({ dx: 0, dy: -9, pointerType: 'pen', scrollAxis: 'x' }),
      ).toBe('drag');
    });
  });

  describe('touch pointers on horizontal scroll strip (scrollAxis: "x")', () => {
    it('treats small taps (< 8px) as pending so click fires normally', () => {
      expect(
        classifyCardDragMove({ dx: 4, dy: -2, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('pending');
      expect(
        classifyCardDragMove({ dx: -7, dy: 0, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('pending');
    });

    it('yields to native horizontal scrolling on horizontal swipe (|dx| > |dy| * 1.15)', () => {
      expect(
        classifyCardDragMove({ dx: 12, dy: 2, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('scroll');
      expect(
        classifyCardDragMove({ dx: -15, dy: -8, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('scroll');
    });

    it('triggers 3D drag on deliberate upward pull (dy < -12 and |dy| >= |dx| * 1.2)', () => {
      expect(
        classifyCardDragMove({ dx: 0, dy: -13, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('drag');
      expect(
        classifyCardDragMove({ dx: 10, dy: -14, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('drag');
      expect(
        classifyCardDragMove({ dx: -8, dy: -16, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('drag');
    });

    it('waits until upward pull crosses 12px threshold', () => {
      expect(
        classifyCardDragMove({ dx: 0, dy: -10, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('pending');
      expect(
        classifyCardDragMove({ dx: 0, dy: -12, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('pending');
    });

    it('yields to scroll on downward pull away from stage', () => {
      expect(
        classifyCardDragMove({ dx: 1, dy: 16, pointerType: 'touch', scrollAxis: 'x' }),
      ).toBe('scroll');
    });
  });

  describe('touch pointers on vertical sidebar (scrollAxis: "y")', () => {
    it('treats small taps (< 8px) as pending', () => {
      expect(
        classifyCardDragMove({ dx: 3, dy: 4, pointerType: 'touch', scrollAxis: 'y' }),
      ).toBe('pending');
    });

    it('yields to native vertical scrolling on vertical swipe (|dy| > |dx| * 1.15)', () => {
      expect(
        classifyCardDragMove({ dx: 2, dy: -12, pointerType: 'touch', scrollAxis: 'y' }),
      ).toBe('scroll');
      expect(
        classifyCardDragMove({ dx: -5, dy: 14, pointerType: 'touch', scrollAxis: 'y' }),
      ).toBe('scroll');
    });

    it('triggers 3D drag on deliberate rightward pull (dx > 12 and |dx| >= |dy| * 1.2)', () => {
      expect(
        classifyCardDragMove({ dx: 13, dy: 0, pointerType: 'touch', scrollAxis: 'y' }),
      ).toBe('drag');
      expect(
        classifyCardDragMove({ dx: 18, dy: -10, pointerType: 'touch', scrollAxis: 'y' }),
      ).toBe('drag');
    });

    it('yields to scroll on leftward pull away from stage', () => {
      expect(
        classifyCardDragMove({ dx: -15, dy: 2, pointerType: 'touch', scrollAxis: 'y' }),
      ).toBe('scroll');
    });
  });
});

describe('createPaletteCardGestureRecognizer', () => {
  it('allows clean tap-to-pick on touch without suppressing click', () => {
    const rec = createPaletteCardGestureRecognizer();
    expect(
      rec.onPointerDown({ clientX: 100, clientY: 600, pointerId: 1, pointerType: 'touch', button: 0 }, 'x'),
    ).toBe(true);
    expect(
      rec.onPointerMove({ clientX: 103, clientY: 598, pointerId: 1, pointerType: 'touch' }),
    ).toBe('pending');
    rec.onPointerUp({ pointerId: 1 });
    expect(rec.consumeClickSuppression()).toBe(false);
  });

  it('starts drag once and suppresses trailing click on upward touch pull', () => {
    const rec = createPaletteCardGestureRecognizer();
    rec.onPointerDown({ clientX: 100, clientY: 600, pointerId: 2, pointerType: 'touch', button: 0 }, 'x');
    expect(
      rec.onPointerMove({ clientX: 100, clientY: 590, pointerId: 2, pointerType: 'touch' }),
    ).toBe('pending');
    expect(
      rec.onPointerMove({ clientX: 102, clientY: 584, pointerId: 2, pointerType: 'touch' }),
    ).toBe('start-drag');
    // Subsequent moves are ignored once drag has started
    expect(
      rec.onPointerMove({ clientX: 102, clientY: 500, pointerId: 2, pointerType: 'touch' }),
    ).toBe('ignored');
    rec.onPointerUp({ pointerId: 2 });
    expect(rec.consumeClickSuppression()).toBe(true);
    // Second call returns false so later keyboard clicks work
    expect(rec.consumeClickSuppression()).toBe(false);
  });

  it('locks into scroll on horizontal touch swipe and never starts drag mid-scroll', () => {
    const rec = createPaletteCardGestureRecognizer();
    rec.onPointerDown({ clientX: 100, clientY: 600, pointerId: 3, pointerType: 'touch', button: 0 }, 'x');
    expect(
      rec.onPointerMove({ clientX: 114, clientY: 598, pointerId: 3, pointerType: 'touch' }),
    ).toBe('cancel-to-scroll');
    // Even if user's thumb drifts upward later during the scroll swipe, drag stays cancelled
    expect(
      rec.onPointerMove({ clientX: 120, clientY: 540, pointerId: 3, pointerType: 'touch' }),
    ).toBe('ignored');
    rec.onPointerUp({ pointerId: 3 });
    expect(rec.consumeClickSuppression()).toBe(true);
  });

  it('clears click suppression on pointercancel so subsequent keyboard clicks work', () => {
    const rec = createPaletteCardGestureRecognizer();
    rec.onPointerDown({ clientX: 100, clientY: 600, pointerId: 4, pointerType: 'touch', button: 0 }, 'x');
    expect(
      rec.onPointerMove({ clientX: 118, clientY: 600, pointerId: 4, pointerType: 'touch' }),
    ).toBe('cancel-to-scroll');
    rec.onPointerCancel({ pointerId: 4 });
    expect(rec.consumeClickSuppression()).toBe(false);
  });

  it('ignores non-primary mouse buttons and foreign pointerIds', () => {
    const rec = createPaletteCardGestureRecognizer();
    expect(
      rec.onPointerDown({ clientX: 50, clientY: 50, pointerId: 1, pointerType: 'mouse', button: 2 }, 'y'),
    ).toBe(false);
    expect(
      rec.onPointerDown({ clientX: 50, clientY: 50, pointerId: 1, pointerType: 'mouse', button: 0 }, 'y'),
    ).toBe(true);
    expect(
      rec.onPointerMove({ clientX: 80, clientY: 80, pointerId: 99, pointerType: 'mouse' }),
    ).toBe('ignored');
    expect(
      rec.onPointerMove({ clientX: 60, clientY: 50, pointerId: 1, pointerType: 'mouse' }),
    ).toBe('start-drag');
  });

  it('falls back to "y" in non-DOM environments for detectPaletteScrollAxis', () => {
    expect(detectPaletteScrollAxis(null)).toBe('y');
  });
});

describe('computeAspectFraming', () => {
  const TAN_HALF_VFOV = Math.tan((34 * Math.PI) / 360);
  const PLAY_BASE_RADIUS_MM = 295;

  it('keeps Desktop and wide landscape canvases completely unchanged (scale = 1, maxRadius = 460)', () => {
    const desktop = computeAspectFraming(1000 / 740);
    expect(desktop.distanceScale).toBe(1);
    expect(desktop.maxRadiusMm).toBe(460);

    const phoneLandscape = computeAspectFraming(600 / 340);
    expect(phoneLandscape.distanceScale).toBe(1);
    expect(phoneLandscape.maxRadiusMm).toBe(460);
  });

  it('keeps iPad Landscape (1024x768 -> ~744x708) completely unchanged (scale = 1, maxRadius = 460)', () => {
    const ipadLandscape = computeAspectFraming(744 / 708);
    expect(ipadLandscape.distanceScale).toBe(1);
    expect(ipadLandscape.maxRadiusMm).toBe(460);
  });

  it('frames full 180-220mm stage width on portrait phones (open & collapsed palette)', () => {
    for (const aspect of [390 / 440, 390 / 460, 360 / 420, 390 / 720, 360 / 680]) {
      const framing = computeAspectFraming(aspect);
      const effectiveRadius = PLAY_BASE_RADIUS_MM * framing.distanceScale;
      const visibleWidthMm = 2 * effectiveRadius * aspect * TAN_HALF_VFOV;

      expect(visibleWidthMm).toBeGreaterThanOrEqual(218);
      expect(framing.maxRadiusMm).toBeGreaterThanOrEqual(640);
      expect(framing.maxRadiusMm).toBeGreaterThan(effectiveRadius * 1.25);
    }
  });

  it('safely handles degenerate aspect ratios', () => {
    expect(computeAspectFraming(0).distanceScale).toBe(1);
    expect(computeAspectFraming(-2).distanceScale).toBe(1);
    expect(computeAspectFraming(Number.NaN).distanceScale).toBe(1);
  });
});
