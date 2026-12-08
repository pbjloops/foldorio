import { describe, expect, it } from 'vitest';
import {
  buildBeveledGlueTab,
  computeAABB2D,
  computeAABB3D,
  computePanelBleedPolygon,
  countConcaveNotches2D,
  expandArtPrimitiveToDecal,
  measureMinConcaveOpeningMm,
  measureMinPolygonFeatureWidthMm,
  pointInPolygon2D,
  polygonArea2D,
  polygonPerimeter2D,
  polygonsOverlap2D,
  roundDeg,
  roundMm,
  sanitizeWinAnsiText,
  vec2Distance,
  vec3Cross,
  vec3Dot,
  vec3Normalize,
} from '../../src/core/geometry/index.ts';
import { TEST_PALETTE } from './fixtures.ts';

describe('core/geometry', () => {
  it('computes 2D/3D vector, rounding, and AABB operations accurately', () => {
    expect(roundMm(12.3456)).toBe(12.35);
    expect(roundDeg(45.16)).toBe(45.2);
    expect(vec2Distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5, 6);
    const n = vec3Normalize(vec3Cross({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }));
    expect(vec3Dot(n, { x: 0, y: 0, z: 1 })).toBeCloseTo(1, 6);

    const bb2 = computeAABB2D([{ x: -5, y: 2 }, { x: 10, y: -3 }]);
    expect(bb2).toEqual({ minX: -5, minY: -3, maxX: 10, maxY: 2 });
    const bb3 = computeAABB3D([{ x: 1, y: 2, z: 3 }, { x: -1, y: 5, z: -2 }]);
    expect(bb3).toEqual({ minX: -1, minY: 2, minZ: -2, maxX: 1, maxY: 5, maxZ: 3 });
  });

  it('computes polygon area, perimeter, point-in-polygon, and overlap with margin', () => {
    const rectA = [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 20 },
      { x: 0, y: 20 },
    ];
    expect(polygonArea2D(rectA)).toBeCloseTo(200, 6);
    expect(polygonPerimeter2D(rectA)).toBeCloseTo(60, 6);
    expect(pointInPolygon2D({ x: 5, y: 10 }, rectA)).toBe(true);
    expect(pointInPolygon2D({ x: -0.5, y: 10 }, rectA)).toBe(false);

    const rectTouching = [
      { x: 10, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 20 },
      { x: 10, y: 20 },
    ];
    const rectGap2 = [
      { x: 12, y: 0 },
      { x: 22, y: 0 },
      { x: 22, y: 20 },
      { x: 12, y: 20 },
    ];
    const rectOverlap = [
      { x: 8, y: 5 },
      { x: 18, y: 5 },
      { x: 18, y: 15 },
      { x: 8, y: 15 },
    ];

    expect(polygonsOverlap2D(rectA, rectTouching, 0)).toBe(false);
    expect(polygonsOverlap2D(rectA, rectTouching, 3.0)).toBe(true);
    expect(polygonsOverlap2D(rectA, rectGap2, 0)).toBe(false);
    expect(polygonsOverlap2D(rectA, rectGap2, 3.0)).toBe(true);
    expect(polygonsOverlap2D(rectA, rectGap2, 1.5)).toBe(false);
    expect(polygonsOverlap2D(rectA, rectOverlap, 0)).toBe(true);
  });

  it('measures scissors-safe feature width, concave notches, and concave openings', () => {
    const sturdyRect = [
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 24 },
      { x: 0, y: 24 },
    ];
    expect(measureMinPolygonFeatureWidthMm(sturdyRect)).toBeGreaterThanOrEqual(24);
    expect(countConcaveNotches2D(sturdyRect)).toBe(0);
    expect(measureMinConcaveOpeningMm(sturdyRect).minWidthMm).toBe(Infinity);

    // Battlement with one 8×6 mm rectangular notch (2 reflex 90° vertices)
    const battlement = [
      { x: 0, y: 0 },
      { x: 24, y: 0 },
      { x: 24, y: 24 },
      { x: 16, y: 24 },
      { x: 16, y: 18 },
      { x: 8, y: 18 },
      { x: 8, y: 24 },
      { x: 0, y: 24 },
    ];
    expect(countConcaveNotches2D(battlement)).toBe(2);
    const opening = measureMinConcaveOpeningMm(battlement);
    expect(opening.minWidthMm).toBeCloseTo(8, 3);
    expect(opening.minAngleDeg).toBeCloseTo(90, 2);
    expect(measureMinPolygonFeatureWidthMm(battlement)).toBeGreaterThanOrEqual(6);

    // Fragile 3 mm narrow notch
    const narrowNotch = [
      { x: 0, y: 0 },
      { x: 24, y: 0 },
      { x: 24, y: 24 },
      { x: 13.5, y: 24 },
      { x: 13.5, y: 16 },
      { x: 10.5, y: 16 },
      { x: 10.5, y: 24 },
      { x: 0, y: 24 },
    ];
    expect(measureMinPolygonFeatureWidthMm(narrowNotch)).toBeCloseTo(3, 3);
    expect(measureMinConcaveOpeningMm(narrowNotch).minWidthMm).toBeCloseTo(3, 3);
  });

  it('builds beveled glue tabs and selective non-hinge bleed polygons', () => {
    const tab = buildBeveledGlueTab({ x: 0, y: 0 }, { x: 24, y: 0 }, { x: 0, y: -1 }, 10, 30);
    expect(tab).toHaveLength(4);
    const bb = computeAABB2D(tab);
    expect(bb.minY).toBeCloseTo(-10, 4);
    expect(bb.maxY).toBeCloseTo(0, 4);
    // Bevel insets q0/q1 by 10 * tan(30°) ~= 5.77 mm
    expect(tab[3]!.x).toBeCloseTo(10 * Math.tan(Math.PI / 6), 3);

    const panel = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 30 },
      { x: 0, y: 30 },
    ];
    // Edge 0 (bottom y=0) is a non-bleed hinge edge
    const bleed = computePanelBleedPolygon(panel, 1.5, [true, false, false, false]);
    const bleedBB = computeAABB2D(bleed);
    expect(bleedBB.minY).toBeCloseTo(0, 4); // hinge stays flush!
    expect(bleedBB.maxY).toBeCloseTo(31.5, 4);
    expect(bleedBB.minX).toBeCloseTo(-1.5, 4);
    expect(bleedBB.maxX).toBeCloseTo(21.5, 4);
  });

  it('sanitizes WinAnsi EN+DE text and expands all 5 ArtPrimitive kinds', () => {
    expect(sanitizeWinAnsiText('Märchenburg — Klasse 3b 🏰▲①', 32)).toBe('Märchenburg — Klasse 3b');
    expect(sanitizeWinAnsiText('ÄÖÜäöüß 123!', 8)).toBe('ÄÖÜäöüß');

    const rectDecal = expandArtPrimitiveToDecal(
      { kind: 'rect', x: 2, y: 3, w: 10, h: 8, rx: 2, role: 'accent', stroke: 'major' },
      'd-rect',
      'stage-riser',
      TEST_PALETTE,
    );
    expect(rectDecal.points.length).toBeGreaterThan(4);
    expect(rectDecal.strokeWidthMm).toBe(0.38);

    const archDecal = expandArtPrimitiveToDecal(
      { kind: 'arch', cx: 10, y: 0, w: 8, h: 12, role: 'trim', stroke: 'detail' },
      'd-arch',
      'stage-riser',
      TEST_PALETTE,
    );
    const archBB = computeAABB2D(archDecal.points);
    expect(archBB.minX).toBeCloseTo(6, 3);
    expect(archBB.maxX).toBeCloseTo(14, 3);
    expect(archBB.maxY).toBeCloseTo(12, 3);

    const circleDecal = expandArtPrimitiveToDecal(
      { kind: 'circle', cx: 10, cy: 10, r: 4, role: 'roof', stroke: 'none' },
      'd-circ',
      'stage-riser',
      TEST_PALETTE,
    );
    expect(circleDecal.points.length).toBe(20);
    expect(circleDecal.stroke).toBeUndefined();

    const lineDecal = expandArtPrimitiveToDecal(
      { kind: 'polyline', points: [{ x: 1, y: 1 }, { x: 9, y: 9 }], role: 'trim', stroke: 'major' },
      'd-line',
      'stage-riser',
      TEST_PALETTE,
    );
    expect(lineDecal.isPolyline).toBe(true);
    expect(lineDecal.fill).toBe('none');
  });
});
