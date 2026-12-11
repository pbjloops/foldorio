import { expect, test, type Locator, type Page } from '@playwright/test';

interface RuntimeTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly externalRequests: string[];
}

interface Point2D {
  readonly x: number;
  readonly y: number;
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

async function waitForStageReady(page: Page): Promise<Locator> {
  const canvas = page.locator('[data-testid="stage-viewport"] canvas');
  await canvas.waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
  return canvas;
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

/**
 * Projects a 3D point in Foldorio stage mm coordinates into viewport CSS pixels
 * using the default 'play' camera preset (fov=34°, phi=56°, theta=-18°, radius=295, target=(0, 18, 12)).
 */
function projectStagePointToViewport(
  canvasBox: Rect2D,
  wx: number,
  wy: number,
  wz: number,
): Point2D {
  const fovRad = (34 * Math.PI) / 180;
  const aspect = canvasBox.width / Math.max(canvasBox.height, 1);
  const f = 1 / Math.tan(fovRad / 2);

  const phi = (56 * Math.PI) / 180;
  const theta = (-18 * Math.PI) / 180;
  const radius = 295;
  const tx = 0;
  const ty = 18;
  const tz = 12;

  const camX = tx + radius * Math.sin(phi) * Math.sin(theta);
  const camY = ty + radius * Math.cos(phi);
  const camZ = tz + radius * Math.sin(phi) * Math.cos(theta);

  const fx = tx - camX;
  const fy = ty - camY;
  const fz = tz - camZ;
  const fLen = Math.hypot(fx, fy, fz);
  const fwd = [fx / fLen, fy / fLen, fz / fLen] as const;

  const rxRaw = -fwd[2];
  const rzRaw = fwd[0];
  const rLen = Math.hypot(rxRaw, rzRaw);
  const right = [rxRaw / rLen, 0, rzRaw / rLen] as const;

  const up = [
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ] as const;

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
}

test.describe('Foldorio Wave 10 — Tiered-Stage 2-Story Architecture & Tall Buildings E2E', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }) => {
    tracker = attachRuntimeTracker(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForStageReady(page);
  });

  test.afterEach(() => {
    expect(tracker.consoleErrors, 'Expected zero console errors').toEqual([]);
    expect(tracker.pageErrors, 'Expected zero uncaught page errors').toEqual([]);
    expect(tracker.externalRequests, 'Expected 100% offline zero external requests').toEqual([]);
  });

  test('loads worlds with tiered-stage centerpieces (Castle Keep, Red Barn & Windmill, Pagoda Pavilion) with 1-sheet Scissors-Safe budget and clean 90° <-> 0° fold closure', async ({
    page,
  }) => {
    const canvas = await waitForStageReady(page);
    const readout = page.getByTestId('fold-angle-readout');
    const chip0 = page.getByTestId('fold-chip-0');
    const chip90 = page.getByTestId('fold-chip-90');
    const chip180 = page.getByTestId('fold-chip-180');

    const tieredWorlds = [
      { worldId: 'storybook-castle', centerpieceId: 'castle-keep-vfold' },
      { worldId: 'autumn-meadow', centerpieceId: 'autumn-barn-vfold' },
      { worldId: 'spring-garden', centerpieceId: 'spring-pagoda-vfold' },
    ] as const;

    await page.getByTestId('palette-tab-worlds').click();

    for (const { worldId, centerpieceId } of tieredWorlds) {
      await page.getByTestId(`world-card-${worldId}`).click();
      await page.waitForTimeout(220);

      // Verify centerpiece is present in document
      const hasCenterpiece = await page.evaluate((targetRecipeId) => {
        const doc = window.__FOLDORIO_DEBUG__?.getDocument();
        return Boolean(doc?.objects.some((o) => o.recipeId === targetRecipeId));
      }, centerpieceId);
      expect(hasCenterpiece, `${worldId} must include ${centerpieceId}`).toBe(true);

      // Verify 1-Sheet Scissors-Safe budget pill
      const budgetText = await page.getByTestId('budget-pill').innerText();
      expect(budgetText, `${worldId} must pack on 1 sheet`).toMatch(/1\s+(Sheet|Bogen)/i);
      expect(budgetText, `${worldId} must be Scissors-Safe`).toMatch(
        /Scissors-Safe|Scheren-sicher/i,
      );

      // Verify 90° standing open renders cleanly
      await chip90.click();
      await expect(readout).toContainText('90°');
      await page.waitForTimeout(140);
      const stats90 = await sampleCanvasStats(canvas);
      expect(stats90.nonEmptyPixels).toBeGreaterThan(500);
      expect(stats90.uniqueSampleColors).toBeGreaterThan(8);

      // Verify 0° closed-flat folds cleanly with zero errors
      await chip0.click();
      await expect(readout).toContainText('0°');
      await page.waitForTimeout(140);
      const stats0 = await sampleCanvasStats(canvas);
      expect(stats0.nonEmptyPixels).toBeGreaterThan(400);
      expect(stats0.uniqueSampleColors).toBeGreaterThan(4);

      // Verify 180° flat open & return to 90°
      await chip180.click();
      await expect(readout).toContainText('180°');
      await chip90.click();
      await expect(readout).toContainText('90°');
    }
  });

  test('clicking lower or upper tier of a tiered-stage building selects its single PlacedObject, and placing Royal Bell Spire (castle-grand-spire) works cleanly', async ({
    page,
  }) => {
    const canvas = await waitForStageReady(page);
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (!box) {
      throw new Error('Stage canvas bounding box missing');
    }

    const selectionPill = page.getByTestId('selection-pill');

    // 1. Click the UPPER tier of Grand Castle Keep (x=0, y~35mm, z=8mm) -> selects single keep object
    const upperTierPt = projectStagePointToViewport(box, 0, 35, 8);
    await page.mouse.click(upperTierPt.x, upperTierPt.y);
    await expect(
      selectionPill,
      'Clicking upper tier of Grand Castle Keep must reveal selection-pill',
    ).toBeVisible();

    const upperPillLabel = (await selectionPill.innerText()).trim();
    expect(upperPillLabel).toMatch(/Grand Castle Keep|Großer Burgturm/i);

    // Deselect by pressing Escape, then click the LOWER tier (x=0, y~12mm, z=20mm) -> selects same single object
    await page.keyboard.press('Escape');
    await expect(selectionPill).toBeHidden();

    const lowerTierPt = projectStagePointToViewport(box, 0, 12, 20);
    await page.mouse.click(lowerTierPt.x, lowerTierPt.y);
    await expect(
      selectionPill,
      'Clicking lower tier of Grand Castle Keep must reveal selection-pill',
    ).toBeVisible();
    const lowerPillLabel = (await selectionPill.innerText()).trim();
    expect(lowerPillLabel).toMatch(/Grand Castle Keep|Großer Burgturm/i);

    // 2. Delete the selected 2-tier Grand Castle Keep as one cohesive object to open center backdrop slot
    const countBeforeDelete = await page.evaluate(
      () => window.__FOLDORIO_DEBUG__?.getDocument().objects.length ?? 0,
    );
    await page.getByTestId('btn-delete').click();
    await expect(selectionPill).toBeHidden();

    const countAfterDelete = await page.evaluate(
      () => window.__FOLDORIO_DEBUG__?.getDocument().objects.length ?? 0,
    );
    expect(countAfterDelete).toBe(countBeforeDelete - 1);

    // 3. Open Buildings tab -> verify Royal Bell Spire (castle-grand-spire) renders 2-tier SVG thumbnail
    await page.getByTestId('palette-tab-buildings').click();
    const spireCard = page.getByTestId('recipe-card-castle-grand-spire');
    await expect(spireCard).toBeVisible();

    const spireThumbCheck = await spireCard.evaluate((el) => {
      const svg = el.querySelector('svg');
      const html = svg?.outerHTML ?? '';
      return {
        hasSvg: Boolean(svg),
        hasLower: html.includes('data-tier="lower"'),
        hasUpper: html.includes('data-tier="upper"'),
        hasBroken: html.includes('NaN') || html.includes('undefined'),
      };
    });
    expect(spireThumbCheck.hasSvg).toBe(true);
    expect(spireThumbCheck.hasLower).toBe(true);
    expect(spireThumbCheck.hasUpper).toBe(true);
    expect(spireThumbCheck.hasBroken).toBe(false);

    // 4. Tap-to-place Royal Bell Spire into the open center backdrop slot
    await spireCard.click();
    await page.waitForTimeout(150);
    const placementProbes: readonly (readonly [number, number, number])[] = [
      [0, 32, 20],
      [0, 24, 14],
      [0, 12, 20],
    ];
    let placedSpire = null;
    for (const [px, py, pz] of placementProbes) {
      const pt = projectStagePointToViewport(box, px, py, pz);
      await page.mouse.click(pt.x, pt.y);
      await page.waitForTimeout(200);
      placedSpire = await page.evaluate(() => {
        const doc = window.__FOLDORIO_DEBUG__?.getDocument();
        return doc?.objects.find((o) => o.recipeId === 'castle-grand-spire') ?? null;
      });
      if (placedSpire) break;
    }
    expect(placedSpire, 'Expected Royal Bell Spire (castle-grand-spire) to be placed on stage').not.toBeNull();

    // Verify 90° -> 0° fold check works cleanly with newly placed Royal Bell Spire
    await page.getByTestId('fold-chip-0').click();
    await expect(page.getByTestId('fold-angle-readout')).toContainText('0°');
    await page.getByTestId('fold-chip-90').click();
    await expect(page.getByTestId('fold-angle-readout')).toContainText('90°');

    const finalStats = await sampleCanvasStats(canvas);
    expect(finalStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(finalStats.uniqueSampleColors).toBeGreaterThan(8);
  });
});
