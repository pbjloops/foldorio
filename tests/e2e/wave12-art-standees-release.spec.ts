import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Only write screenshots when explicitly requested via env var so standard
 * `npm run e2e` runs leave zero untracked files inside the repository.
 */
const SHOTS_DIR = process.env.FOLDORIO_WAVE12_SHOTS_DIR?.trim() || '';

const ALL_TEN_WORLDS = [
  'storybook-castle',
  'woodland-camp',
  'ocean-island',
  'space-station',
  'dino-valley',
  'coral-reef',
  'winter-village',
  'arctic-cove',
  'spring-garden',
  'autumn-meadow',
] as const;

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
  await page.waitForTimeout(200);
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
            nonEmpty += 1;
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

async function captureReleaseShot(
  page: Page,
  projectName: string,
  filename: string,
): Promise<void> {
  if (!SHOTS_DIR || !projectName.startsWith('desktop')) {
    return;
  }
  await mkdir(SHOTS_DIR, { recursive: true });
  await page.waitForTimeout(260);
  await page.screenshot({ path: path.join(SHOTS_DIR, filename) });
}

test.describe('Foldorio Wave 12 — Storybook Art Overhaul, 50-Standee Cast & v1.1.0 Release QA', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }, testInfo) => {
    tracker = attachRuntimeTracker(page);
    if (SHOTS_DIR && testInfo.project.name.startsWith('desktop')) {
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForStageReady(page);
  });

  test.afterEach(() => {
    expect(tracker.consoleErrors, 'Expected zero console errors').toEqual([]);
    expect(tracker.pageErrors, 'Expected zero uncaught page errors').toEqual([]);
    expect(tracker.externalRequests, 'Expected 100% offline zero external requests').toEqual([]);
  });

  test('renders redesigned Swaying Kelp Forest in Coral Reef 3D stage, rich palette thumbnail, and crisp B&W Coloring-Page Print preview', async ({
    page,
  }, testInfo) => {
    const canvas = await waitForStageReady(page);

    // 1. Switch to Coral Reef world
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-coral-reef').click();
    await page.waitForTimeout(240);

    // Confirm Coral Reef starter includes Swaying Kelp Forest and packs onto 1 Scissors-Safe sheet
    const reefDocState = await page.evaluate(() => {
      const doc = window.__FOLDORIO_DEBUG__?.getDocument();
      return {
        worldThemeId: doc?.worldThemeId ?? null,
        hasKelpForest: Boolean(doc?.objects.some((o) => o.recipeId === 'reef-kelp-forest')),
        standeeCount: doc?.standees.length ?? 0,
      };
    });
    expect(reefDocState.worldThemeId).toBe('coral-reef');
    expect(reefDocState.hasKelpForest, 'Coral Reef starter must contain reef-kelp-forest').toBe(true);
    expect(reefDocState.standeeCount, 'Coral Reef starter keeps 2 default standees for 1-sheet gate').toBe(2);

    const budgetText = await page.getByTestId('budget-pill').innerText();
    expect(budgetText).toMatch(/1\s+(Sheet|Bogen)/i);
    expect(budgetText).toMatch(/Scissors-Safe|Scheren-sicher/i);

    const stageStats = await sampleCanvasStats(canvas);
    expect(stageStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(stageStats.uniqueSampleColors).toBeGreaterThan(8);

    // 2. Open Buildings & Props tab (auto-synced to Coral Reef) and audit Swaying Kelp Forest thumbnail
    await page.getByTestId('palette-tab-buildings').click();
    const kelpCard = page.getByTestId('recipe-card-reef-kelp-forest');
    await expect(kelpCard).toBeVisible();

    const kelpThumb = await kelpCard.evaluate((el) => {
      const svg = el.querySelector('svg');
      const html = svg?.outerHTML ?? '';
      const primitiveCount =
        svg?.querySelectorAll('path, polygon, polyline, rect, circle, ellipse, line').length ?? 0;
      return {
        hasSvg: Boolean(svg),
        primitiveCount,
        hasBroken: html.includes('NaN') || html.includes('undefined'),
      };
    });
    expect(kelpThumb.hasSvg).toBe(true);
    expect(
      kelpThumb.primitiveCount,
      'Redesigned Swaying Kelp Forest thumbnail must render rich multi-element storybook art (>20 primitives)',
    ).toBeGreaterThan(20);
    expect(kelpThumb.hasBroken).toBe(false);

    // Screenshot 1: Redesigned Swaying Kelp Forest in 3D + left-palette thumbnail (Coral Reef)
    await captureReleaseShot(page, testInfo.project.name, 'wave12-01-reef-kelp-3d-palette.png');

    // 3. Open Print Sheet -> B&W Coloring-Page -> Cut-Out Sheets (1:1) preview
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();
    await page.getByTestId('print-mode-coloring').click();
    await page.getByTestId('print-preview-tab-cutouts').click();
    await page.waitForTimeout(220);

    const cutoutCard = page.getByTestId('print-sheet-cutout-1');
    await expect(cutoutCard).toBeVisible();
    await expect(page.getByTestId('print-sheet-cutout-2')).toHaveCount(0);

    const bwSvgAudit = await cutoutCard.evaluate((el) => {
      const svg = el.querySelector('svg');
      const html = svg?.outerHTML ?? '';
      const artGroup = svg?.querySelector('#artwork') ?? svg;
      const artPaths = artGroup ? artGroup.querySelectorAll('path, polygon, polyline, rect, circle') : [];
      const mountainLines = svg?.querySelectorAll('#fold-mountain line, #fold-mountain path').length ?? 0;
      const valleyLines = svg?.querySelectorAll('#fold-valley line, #fold-valley path').length ?? 0;
      return {
        hasSvg: Boolean(svg),
        artPathCount: artPaths.length,
        hasKelpLabel: /Kelp|Tangwald|P1/i.test(html),
        hasBlackInk: html.includes('#222222') || html.includes('#111111'),
        hasBroken: html.includes('NaN') || html.includes('undefined'),
        mountainLines,
        valleyLines,
      };
    });
    expect(bwSvgAudit.hasSvg).toBe(true);
    expect(bwSvgAudit.artPathCount, 'B&W Coloring-Page SVG must contain rich crisp art paths').toBeGreaterThan(30);
    expect(bwSvgAudit.hasKelpLabel).toBe(true);
    expect(bwSvgAudit.hasBlackInk).toBe(true);
    expect(bwSvgAudit.hasBroken).toBe(false);
    // Clean cut-out sheet keeps fold lines off artwork (base spine valley is the sole allowed center fold)
    expect(bwSvgAudit.mountainLines).toBe(0);
    expect(bwSvgAudit.valleyLines).toBeLessThanOrEqual(1);

    // Screenshot 2: Coral Reef / Swaying Kelp Forest in B&W Coloring-Page Print preview
    await captureReleaseShot(page, testInfo.project.name, 'wave12-02-reef-kelp-bw-print.png');
  });

  test('displays expanded 5-character Characters palette across all 10 worlds (50 total) and places a new Wave 12 standee on stage cleanly', async ({
    page,
  }, testInfo) => {
    const canvas = await waitForStageReady(page);

    // Open Characters tab (defaults to Storybook Castle / This World)
    await page.getByTestId('palette-tab-characters').click();
    await expect(page.getByTestId('theme-picker-trigger')).toBeVisible();

    // Verify Storybook Castle displays exact 5 standees in Core +2, Bonus +1 order
    const castleCards = page.locator('[data-testid^="recipe-card-"]:visible');
    await expect(castleCards).toHaveCount(5);
    const castleIds = await castleCards.evaluateAll((els) =>
      els.map((el) => (el.getAttribute('data-testid') ?? '').replace(/^recipe-card-/, '')),
    );
    expect(castleIds).toEqual([
      'castle-knight-standee',
      'castle-dragon-standee',
      'castle-princess-standee',
      'castle-wizard-standee',
      'castle-unicorn-standee',
    ]);

    // Verify all 10 worlds expose exactly 5 standees via the Theme Picker popover
    const pickerTrigger = page.getByTestId('theme-picker-trigger');
    for (const worldId of ALL_TEN_WORLDS) {
      await pickerTrigger.click();
      await expect(page.getByTestId('theme-picker-popover')).toBeVisible();
      await page.getByTestId(`world-filter-${worldId}`).click();
      await expect(
        page.locator('[data-testid^="recipe-card-"]:visible'),
        `World ${worldId} must display 5 standee characters`,
      ).toHaveCount(5);
    }

    // Verify All view renders all 50 standees with zero broken thumbnails
    await page.getByTestId('theme-scope-all').click();
    const allStandeeCards = page.locator('[data-testid^="recipe-card-"]:visible');
    await expect(allStandeeCards).toHaveCount(50);
    const allThumbsValid = await allStandeeCards.evaluateAll((els) =>
      els.every((el) => {
        const svg = el.querySelector('svg');
        const html = svg?.outerHTML ?? '';
        return Boolean(svg) && !html.includes('NaN') && !html.includes('undefined');
      }),
    );
    expect(allThumbsValid, 'All 50 standee thumbnails must render cleanly without NaN/undefined').toBe(true);

    // Return to This World (Storybook Castle) and place a brand-new Wave 12 standee on stage
    await page.getByTestId('theme-scope-current').click();
    await expect(page.locator('[data-testid^="recipe-card-"]:visible')).toHaveCount(5);

    const newStandeeCard = page.getByTestId('recipe-card-castle-unicorn-standee');
    await expect(newStandeeCard).toBeVisible();
    await newStandeeCard.click();
    await page.waitForTimeout(140);

    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (!box) {
      throw new Error('Stage canvas bounding box missing');
    }

    // Tap the glowing green center-front standee ghost box (center at x=0, y=16.5, z=32)
    // cleanly between Brave Knight (-34) and Pocket Dragon (+34)
    const probes: readonly (readonly [number, number, number])[] = [
      [0, 16.5, 32],
      [0, 12, 32],
      [0, 20, 32],
      [0, 16.5, 36],
    ];
    let placedUnicorn = false;
    for (const [px, py, pz] of probes) {
      const pt = projectStagePointToViewport(box, px, py, pz);
      await page.mouse.move(pt.x, pt.y);
      await page.mouse.click(pt.x, pt.y);
      await page.waitForTimeout(220);
      placedUnicorn = await page.evaluate(() => {
        const doc = window.__FOLDORIO_DEBUG__?.getDocument();
        return Boolean(doc?.standees.some((s) => s.recipeId === 'castle-unicorn-standee'));
      });
      if (placedUnicorn) break;
    }
    expect(placedUnicorn, 'Expected castle-unicorn-standee to be placed cleanly on the 3D stage').toBe(true);

    const standeeCountAfter = await page.evaluate(
      () => window.__FOLDORIO_DEBUG__?.getDocument().standees.length ?? 0,
    );
    expect(standeeCountAfter).toBe(3);

    // Dismiss selection pill so the full 3D stage & 5-character palette are cleanly unobstructed
    await page.keyboard.press('Escape');
    await page.waitForTimeout(180);

    const stats = await sampleCanvasStats(canvas);
    expect(stats.nonEmptyPixels).toBeGreaterThan(500);
    expect(stats.uniqueSampleColors).toBeGreaterThan(8);

    // Screenshot 3: Expanded 5-character Characters palette + new Wave 12 standee on stage
    await captureReleaseShot(
      page,
      testInfo.project.name,
      'wave12-03-characters-5-standees-stage.png',
    );
  });

  test('renders flagship upgraded Storybook Castle and Autumn Harvest Meadow worlds cleanly in 3D', async ({
    page,
  }, testInfo) => {
    const canvas = await waitForStageReady(page);

    // 1. Flagship Storybook Castle (default starter)
    await page.getByTestId('palette-tab-buildings').click();
    await page.waitForTimeout(220);

    const castleState = await page.evaluate(() => {
      const doc = window.__FOLDORIO_DEBUG__?.getDocument();
      return {
        world: doc?.worldThemeId ?? null,
        objects: doc?.objects.map((o) => o.recipeId) ?? [],
        standees: doc?.standees.length ?? 0,
      };
    });
    expect(castleState.world).toBe('storybook-castle');
    expect(castleState.objects).toContain('castle-keep-vfold');
    expect(castleState.standees).toBe(2);

    const castleStats = await sampleCanvasStats(canvas);
    expect(castleStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(castleStats.uniqueSampleColors).toBeGreaterThan(8);

    // Verify 90° -> 0° -> 90° fold check works cleanly on Storybook Castle
    await page.getByTestId('fold-chip-0').click();
    await expect(page.getByTestId('fold-angle-readout')).toContainText('0°');
    await page.getByTestId('fold-chip-90').click();
    await expect(page.getByTestId('fold-angle-readout')).toContainText('90°');

    // Screenshot 4: Flagship upgraded Storybook Castle in 3D
    await captureReleaseShot(page, testInfo.project.name, 'wave12-04-storybook-castle-3d.png');

    // 2. Flagship Autumn Harvest Meadow
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-autumn-meadow').click();
    await page.waitForTimeout(240);
    await page.getByTestId('palette-tab-buildings').click();
    await page.waitForTimeout(200);

    const autumnState = await page.evaluate(() => {
      const doc = window.__FOLDORIO_DEBUG__?.getDocument();
      return {
        world: doc?.worldThemeId ?? null,
        objects: doc?.objects.map((o) => o.recipeId) ?? [],
        standees: doc?.standees.length ?? 0,
      };
    });
    expect(autumnState.world).toBe('autumn-meadow');
    expect(autumnState.objects).toContain('autumn-barn-vfold');
    expect(autumnState.objects).toContain('autumn-maple-grove');
    expect(autumnState.standees).toBe(2);

    const autumnBudget = await page.getByTestId('budget-pill').innerText();
    expect(autumnBudget).toMatch(/1\s+(Sheet|Bogen)/i);
    expect(autumnBudget).toMatch(/Scissors-Safe|Scheren-sicher/i);

    const autumnStats = await sampleCanvasStats(canvas);
    expect(autumnStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(autumnStats.uniqueSampleColors).toBeGreaterThan(8);

    // Verify 90° -> 0° -> 90° fold check works cleanly on Autumn Harvest Meadow
    await page.getByTestId('fold-chip-0').click();
    await expect(page.getByTestId('fold-angle-readout')).toContainText('0°');
    await page.getByTestId('fold-chip-90').click();
    await expect(page.getByTestId('fold-angle-readout')).toContainText('90°');

    // Screenshot 5: Flagship upgraded Autumn Harvest Meadow in 3D
    await captureReleaseShot(page, testInfo.project.name, 'wave12-05-autumn-meadow-3d.png');
  });
});
