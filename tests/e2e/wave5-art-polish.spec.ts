import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SHOTS_DIR =
  process.env.FOLDORIO_WAVE5_SHOTS_DIR ??
  '/Users/manuelmoepert/.gemini/antigravity/brain/50b66e66-e8cc-4219-8b2a-e3cab853b30f/wave5-shots';

interface RuntimeTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly externalRequests: string[];
}

interface Rect2D {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

function attachRuntimeTracker(page: Page): RuntimeTracker {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const externalRequests: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (
      !url.startsWith('http://127.0.0.1:5175') &&
      !url.startsWith('data:') &&
      !url.startsWith('blob:')
    ) {
      externalRequests.push(url);
    }
  });

  return { consoleErrors, pageErrors, externalRequests };
}

async function sampleCanvasStats(canvas: Locator): Promise<{
  width: number;
  height: number;
  uniqueSampleColors: number;
  nonEmptyPixels: number;
}> {
  return canvas.evaluate((el) => {
    if (!(el instanceof HTMLCanvasElement)) {
      throw new Error('Expected HTMLCanvasElement inside stage-viewport');
    }
    const dataUrl = el.toDataURL('image/png');
    return new Promise<{
      width: number;
      height: number;
      uniqueSampleColors: number;
      nonEmptyPixels: number;
    }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const probe = document.createElement('canvas');
        const w = 64;
        const h = 48;
        probe.width = w;
        probe.height = h;
        const ctx = probe.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not create 2D probe context'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const { data } = ctx.getImageData(0, 0, w, h);
        const unique = new Set<string>();
        let nonEmpty = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const a = data[i + 3] ?? 0;
          if (a > 0) {
            nonEmpty++;
          }
          unique.add(`${r >> 3},${g >> 3},${b >> 3}`);
        }
        resolve({
          width: el.width,
          height: el.height,
          uniqueSampleColors: unique.size,
          nonEmptyPixels: nonEmpty,
        });
      };
      img.onerror = () => reject(new Error('Failed to decode WebGL canvas PNG'));
      img.src = dataUrl;
    });
  });
}

interface Point2D {
  readonly x: number;
  readonly y: number;
}

/**
 * Projects the 4 corners of the 3D front-apron SceneCaption quad (in default 'play' camera preset:
 * fov=34°, phi=56°, theta=-18°, radius=295, target=(0, 18, 12)) into viewport CSS pixels.
 * Used to verify neither ".f-fold-nudge" nor ".f-foldbar" overlaps the front-apron caption plaque.
 */
function projectFrontApronCaptionQuad(
  canvasBox: Rect2D,
  stageWidthMm: number,
  stageHeightMm: number,
): readonly Point2D[] {
  const halfD = stageHeightMm / 2;
  const captionHalfW = Math.min(60, stageWidthMm * 0.34);
  const zMin = halfD - 18;
  const zMax = halfD - 2;

  const fovRad = (34 * Math.PI) / 180;
  const aspect = canvasBox.width / Math.max(canvasBox.height, 1);
  const f = 1 / Math.tan(fovRad / 2);

  // Default 'play' camera spherical state from src/app/scene/orbit.ts
  const phi = (56 * Math.PI) / 180;
  const theta = (-18 * Math.PI) / 180;
  const radius = 295;
  const tx = 0;
  const ty = 18;
  const tz = 12;

  const camX = tx + radius * Math.sin(phi) * Math.sin(theta);
  const camY = ty + radius * Math.cos(phi);
  const camZ = tz + radius * Math.sin(phi) * Math.cos(theta);

  // Camera basis (right-handed Y-up, forward = normalize(target - cam))
  const fx = tx - camX;
  const fy = ty - camY;
  const fz = tz - camZ;
  const fLen = Math.hypot(fx, fy, fz);
  const fwd = [fx / fLen, fy / fLen, fz / fLen] as const;

  // right = normalize(cross(fwd, up(0,1,0)))
  const rxRaw = -fwd[2];
  const ryRaw = 0;
  const rzRaw = fwd[0];
  const rLen = Math.hypot(rxRaw, ryRaw, rzRaw);
  const right = [rxRaw / rLen, ryRaw / rLen, rzRaw / rLen] as const;

  // trueUp = cross(right, fwd)
  const up = [
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ] as const;

  const corners: readonly [number, number, number][] = [
    [-captionHalfW, 0, zMin],
    [captionHalfW, 0, zMin],
    [captionHalfW, 0, zMax],
    [-captionHalfW, 0, zMax],
  ];

  return corners.map(([wx, wy, wz]) => {
    const dx = wx - camX;
    const dy = wy - camY;
    const dz = wz - camZ;

    const vx = dx * right[0] + dy * right[1] + dz * right[2];
    const vy = dx * up[0] + dy * up[1] + dz * up[2];
    const vz = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];

    const ndcX = (vx * (f / aspect)) / vz;
    const ndcY = (vy * f) / vz;

    return {
      x: canvasBox.x + ((ndcX + 1) * 0.5) * canvasBox.width,
      y: canvasBox.y + ((1 - ndcY) * 0.5) * canvasBox.height,
    };
  });
}

function convexPolygonsOverlap(a: readonly Point2D[], b: readonly Point2D[]): boolean {
  const polys = [a, b] as const;
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const p1 = poly[i]!;
      const p2 = poly[(i + 1) % poly.length]!;
      const ax = -(p2.y - p1.y);
      const ay = p2.x - p1.x;
      const len = Math.hypot(ax, ay);
      if (len < 1e-6) continue;
      const nx = ax / len;
      const ny = ay / len;

      let aMin = Infinity;
      let aMax = -Infinity;
      for (const p of a) {
        const proj = p.x * nx + p.y * ny;
        if (proj < aMin) aMin = proj;
        if (proj > aMax) aMax = proj;
      }
      let bMin = Infinity;
      let bMax = -Infinity;
      for (const p of b) {
        const proj = p.x * nx + p.y * ny;
        if (proj < bMin) bMin = proj;
        if (proj > bMax) bMax = proj;
      }
      if (aMax <= bMin || bMax <= aMin) {
        return false;
      }
    }
  }
  return true;
}

function rectToPoly(r: Rect2D): readonly Point2D[] {
  return [
    { x: r.x, y: r.y },
    { x: r.x + r.width, y: r.y },
    { x: r.x + r.width, y: r.y + r.height },
    { x: r.x, y: r.y + r.height },
  ];
}

async function assertNudgePillCleanLayout(page: Page): Promise<void> {
  const nudge = page.locator('.f-fold-nudge');
  const foldBar = page.locator('.f-foldbar');
  const canvas = page.locator('[data-testid="stage-viewport"] canvas');

  await expect(nudge).toBeVisible();
  await expect(foldBar).toBeVisible();

  const nudgeBox = await nudge.boundingBox();
  const foldBarBox = await foldBar.boundingBox();
  const canvasBox = await canvas.boundingBox();
  const viewport = page.viewportSize();

  expect(nudgeBox, '.f-fold-nudge must have a bounding box').not.toBeNull();
  expect(foldBarBox, '.f-foldbar must have a bounding box').not.toBeNull();
  expect(canvasBox, 'stage canvas must have a bounding box').not.toBeNull();
  expect(viewport, 'viewport must be defined').not.toBeNull();

  if (!nudgeBox || !foldBarBox || !canvasBox || !viewport) {
    throw new Error('Missing layout bounding box');
  }

  // Nudge pill stays cleanly inside viewport bounds
  expect(nudgeBox.x).toBeGreaterThanOrEqual(0);
  expect(nudgeBox.y).toBeGreaterThanOrEqual(0);
  expect(nudgeBox.x + nudgeBox.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(nudgeBox.y + nudgeBox.height).toBeLessThanOrEqual(viewport.height + 1);

  // Nudge pill sits cleanly above .f-foldbar (not detached far away and not colliding with .f-foldbar)
  const verticalGapToBar = foldBarBox.y - (nudgeBox.y + nudgeBox.height);
  expect(
    verticalGapToBar,
    `Expected .f-fold-nudge bottom (${nudgeBox.y + nudgeBox.height}) to sit above .f-foldbar top (${foldBarBox.y})`,
  ).toBeGreaterThanOrEqual(-2);
  expect(
    verticalGapToBar,
    `Expected .f-fold-nudge to sit compactly near .f-foldbar (gap <= 24px, got ${verticalGapToBar}px)`,
  ).toBeLessThanOrEqual(24);

  // Project the 3D stage's front-apron SceneCaption quad into viewport pixels and verify ZERO overlap
  const stageDims = await page.evaluate(() => {
    const doc = window.__FOLDORIO_DEBUG__?.getDocument();
    return {
      widthMm: doc?.stage.widthMm ?? 180,
      heightMm: doc?.stage.heightMm ?? 126,
    };
  });
  const captionQuad = projectFrontApronCaptionQuad(
    canvasBox,
    stageDims.widthMm,
    stageDims.heightMm,
  );

  expect(
    convexPolygonsOverlap(rectToPoly(nudgeBox), captionQuad),
    `Expected .f-fold-nudge (${JSON.stringify(nudgeBox)}) NOT to overlap 3D front-apron caption quad (${JSON.stringify(captionQuad)})`,
  ).toBe(false);

  expect(
    convexPolygonsOverlap(rectToPoly(foldBarBox), captionQuad),
    `Expected .f-foldbar (${JSON.stringify(foldBarBox)}) NOT to overlap 3D front-apron caption quad (${JSON.stringify(captionQuad)})`,
  ).toBe(false);
}

test.describe('Foldorio Wave 5 Storybook Gouache Art & Layout Polish E2E', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }) => {
    tracker = attachRuntimeTracker(page);
    await page.goto('/');
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
    await page.waitForTimeout(350);
  });

  test.afterEach(() => {
    expect(tracker.consoleErrors, 'Expected zero console errors').toEqual([]);
    expect(tracker.pageErrors, 'Expected zero uncaught page errors').toEqual([]);
    expect(tracker.externalRequests, 'Expected zero external network requests').toEqual([]);
  });

  test('positions "Pull to fold flat!" nudge pill cleanly above fold bar with zero overlap over front-apron caption, and drives fold slider, camera views & print preview', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const nudge = page.locator('.f-fold-nudge');
    const slider = page.getByTestId('fold-slider');
    const readout = page.getByTestId('fold-angle-readout');

    // First-load nudge text & clean zero-overlap layout
    await expect(nudge).toContainText(/Pull to fold flat|Ziehen zum Flachfalten/i);
    await assertNudgePillCleanLayout(page);

    // Scrubbing fold-slider updates angle readout and dismisses the nudge
    await slider.fill('45');
    await slider.dispatchEvent('input');
    await slider.dispatchEvent('change');
    await expect(readout).toContainText('45°');
    await expect(nudge).toBeHidden();

    // Return to 90° Stage view and exercise all 3 camera presets
    await page.getByTestId('fold-chip-90').click();
    await expect(readout).toContainText('90°');

    for (const camId of ['cam-top', 'cam-side', 'cam-play'] as const) {
      await page.getByTestId(camId).click();
      await page.waitForTimeout(180);
      const stats = await sampleCanvasStats(canvas);
      expect(stats.nonEmptyPixels).toBeGreaterThan(500);
      expect(stats.uniqueSampleColors).toBeGreaterThan(8);
    }

    // Open Print Sheet Preview and verify Color vs B&W Coloring-Page SVG parity
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();

    const previewSvg = page.locator('[data-testid="print-preview-container"] svg').first();
    await expect(previewSvg).toBeVisible();

    await page.getByTestId('print-mode-color').click();
    await page.waitForTimeout(200);
    const colorSvgMarkup = await previewSvg.evaluate((el) => el.outerHTML);
    expect(colorSvgMarkup.length).toBeGreaterThan(1000);
    expect(colorSvgMarkup).toMatch(/(?:fill|stroke)-opacity="0\.\d+"/);

    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(200);
    const bwSvgMarkup = await previewSvg.evaluate((el) => el.outerHTML);
    expect(bwSvgMarkup.length).toBeGreaterThan(1000);
    expect(bwSvgMarkup).not.toEqual(colorSvgMarkup);
    expect(bwSvgMarkup).toContain('#222222');
    expect(bwSvgMarkup).not.toContain('fill-opacity=');
    expect(bwSvgMarkup).not.toContain('stroke-opacity=');
  });

  test('captures Wave 5 full-window visual screenshots for desktop and iPad with zero layout overlap', async ({
    page,
  }, testInfo) => {
    await mkdir(SHOTS_DIR, { recursive: true });
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const isDesktop = testInfo.project.name === 'desktop-1280x800';

    if (isDesktop) {
      // 1. Desktop Storybook Castle (first load — verifies nudge clearance + backdrop stamps + gouache stage)
      await assertNudgePillCleanLayout(page);
      const castleStats = await sampleCanvasStats(canvas);
      expect(castleStats.uniqueSampleColors).toBeGreaterThan(8);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-storybook-castle.png') });

      // 2. Desktop Woodland Camp
      await page.getByTestId('palette-tab-worlds').click();
      await page.getByTestId('world-card-woodland-camp').click();
      await page.waitForTimeout(450);
      await expect(page.getByTestId('budget-pill')).toContainText(/1\s+(Sheet|Bogen)/i);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-woodland-camp.png') });

      // 3. Desktop Snowy Alpine Village
      await page.getByTestId('world-card-winter-village').click();
      await page.waitForTimeout(450);
      await expect(page.getByTestId('budget-pill')).toContainText(/1\s+(Sheet|Bogen)/i);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-winter-village.png') });

      // 4. Desktop Arctic Ice Cove
      await page.getByTestId('world-card-arctic-cove').click();
      await page.waitForTimeout(450);
      await expect(page.getByTestId('budget-pill')).toContainText(/1\s+(Sheet|Bogen)/i);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-arctic-cove.png') });

      // 5. Desktop Color Print Sheet Preview (Storybook Castle)
      await page.getByTestId('world-card-storybook-castle').click();
      await page.waitForTimeout(300);
      await page.getByTestId('tab-print').click();
      await expect(page.getByTestId('print-sheet-view')).toBeVisible();
      await page.getByTestId('print-mode-color').click();
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-print-preview-color.png') });

      // 6. Desktop B&W Coloring-Page Print Sheet Preview (Storybook Castle)
      await page.getByTestId('print-mode-coloring').click();
      await page.waitForTimeout(350);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'desktop-print-preview-bw.png') });
    } else {
      // iPad Landscape 1024x768: Storybook Castle & Arctic Ice Cove (showing zero nudge overlap)
      await assertNudgePillCleanLayout(page);
      const castleStats = await sampleCanvasStats(canvas);
      expect(castleStats.uniqueSampleColors).toBeGreaterThan(8);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'ipad-storybook-castle.png') });

      await page.getByTestId('palette-tab-worlds').click();
      await page.getByTestId('world-card-arctic-cove').click();
      await page.waitForTimeout(450);
      await expect(page.getByTestId('budget-pill')).toContainText(/1\s+(Sheet|Bogen)/i);
      await assertNudgePillCleanLayout(page);
      await page.screenshot({ path: path.join(SHOTS_DIR, 'ipad-arctic-cove.png') });
    }
  });
});
