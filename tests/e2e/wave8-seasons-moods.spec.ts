import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SHOTS_DIR =
  process.env.FOLDORIO_WAVE8_SHOTS_DIR ??
  '/Users/manuelmoepert/.gemini/antigravity/brain/a65a1ca0-8af3-4737-95db-1970cfa35978';

interface RuntimeTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly externalRequests: string[];
}

interface CanvasSample {
  readonly width: number;
  readonly height: number;
  readonly uniqueSampleColors: number;
  readonly nonEmptyPixels: number;
  readonly cornerAvgRgb: readonly [number, number, number];
  readonly meanRgb: readonly [number, number, number];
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

function assertCleanRuntime(tracker: RuntimeTracker): void {
  expect(tracker.consoleErrors, `Console errors: ${tracker.consoleErrors.join('; ')}`).toEqual([]);
  expect(tracker.pageErrors, `Page errors: ${tracker.pageErrors.join('; ')}`).toEqual([]);
  expect(
    tracker.externalRequests,
    `External network requests: ${tracker.externalRequests.join('; ')}`,
  ).toEqual([]);
}

async function sampleCanvasStats(canvas: Locator): Promise<CanvasSample> {
  return canvas.evaluate((el) => {
    if (!(el instanceof HTMLCanvasElement)) {
      throw new Error('Expected HTMLCanvasElement inside stage-viewport');
    }
    const dataUrl = el.toDataURL('image/png');
    return new Promise<CanvasSample>((resolve, reject) => {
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
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let cornerR = 0;
        let cornerG = 0;
        let cornerB = 0;
        let cornerCount = 0;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            const r = data[idx] ?? 0;
            const g = data[idx + 1] ?? 0;
            const b = data[idx + 2] ?? 0;
            const a = data[idx + 3] ?? 0;
            if (a > 0) {
              nonEmpty++;
            }
            sumR += r;
            sumG += g;
            sumB += b;
            unique.add(`${r >> 3},${g >> 3},${b >> 3}`);

            // Sample top-left & top-right craft table backdrop corners
            if (y < 6 && (x < 6 || x >= w - 6)) {
              cornerR += r;
              cornerG += g;
              cornerB += b;
              cornerCount++;
            }
          }
        }
        const total = w * h;
        resolve({
          width: el.width,
          height: el.height,
          uniqueSampleColors: unique.size,
          nonEmptyPixels: nonEmpty,
          cornerAvgRgb: [
            Math.round(cornerR / Math.max(1, cornerCount)),
            Math.round(cornerG / Math.max(1, cornerCount)),
            Math.round(cornerB / Math.max(1, cornerCount)),
          ],
          meanRgb: [
            Math.round(sumR / total),
            Math.round(sumG / total),
            Math.round(sumB / total),
          ],
        });
      };
      img.onerror = () => reject(new Error('Failed to decode WebGL canvas PNG'));
      img.src = dataUrl;
    });
  });
}

function rgbDistance(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

async function assertMinTouchTarget(
  locator: Locator,
  label: string,
  minPx = 44,
): Promise<void> {
  await expect(locator, `${label} should be visible`).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, `${label} should have a bounding box`).not.toBeNull();
  if (!box) {
    throw new Error(`Missing bounding box for ${label}`);
  }
  expect(box.width, `${label} width >= ${minPx}px (got ${box.width})`).toBeGreaterThanOrEqual(
    minPx - 0.5,
  );
  expect(box.height, `${label} height >= ${minPx}px (got ${box.height})`).toBeGreaterThanOrEqual(
    minPx - 0.5,
  );
}

test.describe('Foldorio Wave 8 — Seasonal Worlds, Stage Lighting Moods & 1.0 A11y Polish', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }) => {
    tracker = attachRuntimeTracker(page);
    await page.goto('/');
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
    await page.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
    await page.waitForTimeout(300);
  });

  test.afterEach(() => {
    assertCleanRuntime(tracker);
  });

  test('loads Cherry Blossom Garden, Autumn Harvest Meadow, and Space Station with auto-matched lighting moods and bilingual EN/DE titles', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const moodBtn = page.getByTestId('btn-stage-mood');
    const budgetPill = page.getByTestId('budget-pill');

    await page.getByTestId('palette-tab-worlds').click();

    // 1. Cherry Blossom Garden -> 1 Sheet, Scissors-Safe, mood='morning', EN/DE titles
    const springCard = page.getByTestId('world-card-spring-garden');
    await expect(springCard).toBeVisible();
    await expect(springCard).toContainText('Cherry Blossom Garden');
    await springCard.click();
    await page.waitForTimeout(500);

    await expect(budgetPill).toContainText(/1\s+Sheet/i);
    await expect(budgetPill).toContainText(/Scissors-Safe/i);
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'morning');
    await expect(moodBtn).toContainText('Morning Sun');

    const springDbg = await page.evaluate(() => {
      const dbg = window.__FOLDORIO_DEBUG__;
      if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
      const doc = dbg.getDocument();
      return {
        worldThemeId: doc.worldThemeId,
        title: doc.title,
        titleDe: doc.titleDe,
        sheets: dbg.getSheetCount(),
        valid: dbg.getVerificationReport().valid,
      };
    });
    expect(springDbg.worldThemeId).toBe('spring-garden');
    expect(springDbg.title).toBe('Cherry Blossom Garden');
    expect(springDbg.titleDe).toBe('Kirschblütengarten');
    expect(springDbg.sheets).toBe(1);
    expect(springDbg.valid).toBe(true);

    // Toggle to DE and verify German titles + mood label
    await page.getByTestId('btn-locale').click();
    await expect(springCard).toContainText('Kirschblütengarten');
    await expect(moodBtn).toContainText('Morgensonne');
    await expect(budgetPill).toContainText(/1\s+Bogen/i);
    await expect(budgetPill).toContainText(/Scheren-sicher/i);

    // 2. Autumn Harvest Meadow -> 1 Sheet, Scissors-Safe, mood='golden', DE & EN titles
    const autumnCard = page.getByTestId('world-card-autumn-meadow');
    await expect(autumnCard).toBeVisible();
    await expect(autumnCard).toContainText('Herbstwiese');
    await autumnCard.click();
    await page.waitForTimeout(500);

    await expect(budgetPill).toContainText(/1\s+Bogen/i);
    await expect(budgetPill).toContainText(/Scheren-sicher/i);
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'golden');
    await expect(moodBtn).toContainText('Abendsonne');

    // Toggle back to EN and verify English title + mood label
    await page.getByTestId('btn-locale').click();
    await expect(autumnCard).toContainText('Autumn Harvest Meadow');
    await expect(moodBtn).toContainText('Golden Hour');

    const autumnDbg = await page.evaluate(() => {
      const dbg = window.__FOLDORIO_DEBUG__;
      if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
      const doc = dbg.getDocument();
      return {
        worldThemeId: doc.worldThemeId,
        title: doc.title,
        titleDe: doc.titleDe,
        sheets: dbg.getSheetCount(),
        valid: dbg.getVerificationReport().valid,
      };
    });
    expect(autumnDbg.worldThemeId).toBe('autumn-meadow');
    expect(autumnDbg.title).toBe('Autumn Harvest Meadow');
    expect(autumnDbg.titleDe).toBe('Herbstwiese');
    expect(autumnDbg.sheets).toBe(1);
    expect(autumnDbg.valid).toBe(true);

    // 3. Space Station -> auto-matches mood='twilight'
    const spaceCard = page.getByTestId('world-card-space-station');
    await expect(spaceCard).toBeVisible();
    await spaceCard.click();
    await page.waitForTimeout(500);

    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'twilight');
    await expect(moodBtn).toContainText('Twilight');

    const spaceStats = await sampleCanvasStats(canvas);
    expect(spaceStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(spaceStats.uniqueSampleColors).toBeGreaterThan(8);

    // 4. Verify Spring & Autumn world theme picker options in Buildings & Characters tabs
    for (const tabId of ['palette-tab-buildings', 'palette-tab-characters'] as const) {
      await page.getByTestId(tabId).click();
      for (const filterId of [
        'world-filter-spring-garden',
        'world-filter-autumn-meadow',
        'world-filter-all',
      ] as const) {
        await page.getByTestId('theme-picker-trigger').click();
        await expect(page.getByTestId('theme-picker-popover')).toBeVisible();
        const option = page.getByTestId(filterId);
        await expect(option).toBeVisible();
        await option.click();
        await page.waitForTimeout(80);
        const count = await page.locator('[data-testid^="recipe-card-"]').count();
        expect(count, `Expected recipes for ${tabId}/${filterId}`).toBeGreaterThan(0);
      }
    }
  });

  test('cycles Stage Lighting Moods (morning -> golden -> twilight -> winter -> morning) cleanly and keeps B&W Coloring-Page neutral before restoring mood', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const moodBtn = page.getByTestId('btn-stage-mood');

    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-spring-garden').click();
    await page.waitForTimeout(700);

    // Start in morning
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'morning');
    await expect(moodBtn).toContainText('Morning Sun');
    const morningSample = await sampleCanvasStats(canvas);
    expect(morningSample.nonEmptyPixels).toBeGreaterThan(500);

    // Cycle: morning -> golden
    await moodBtn.click();
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'golden');
    await expect(moodBtn).toContainText('Golden Hour');
    await page.waitForTimeout(700);
    const goldenSample = await sampleCanvasStats(canvas);
    expect(goldenSample.uniqueSampleColors).toBeGreaterThan(8);

    // Cycle: golden -> twilight
    await moodBtn.click();
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'twilight');
    await expect(moodBtn).toContainText('Twilight');
    await page.waitForTimeout(700);
    const twilightSample = await sampleCanvasStats(canvas);
    expect(twilightSample.uniqueSampleColors).toBeGreaterThan(8);

    // Twilight backdrop must visibly differ from Morning Sun parchment
    expect(
      rgbDistance(morningSample.cornerAvgRgb, twilightSample.cornerAvgRgb),
      `Expected twilight backdrop (${twilightSample.cornerAvgRgb.join(',')}) to visibly differ from morning (${morningSample.cornerAvgRgb.join(',')})`,
    ).toBeGreaterThan(10);

    // Verify B&W Coloring-Page mode neutralizes twilight cast while preserving selected mood
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(350);

    // Check Print Sheet B&W SVG has crisp dark linework & no opacity tints
    const previewSvg = page.locator('[data-testid="print-preview-container"] svg').first();
    await expect(previewSvg).toBeVisible();
    const bwSvgMarkup = await previewSvg.evaluate((el) => el.outerHTML);
    expect(bwSvgMarkup).toContain('#222222');

    // Return to Build World in B&W mode: backdrop should be neutral bright daylight (closer to morning than twilight)
    await page.getByTestId('tab-build').click();
    await page.waitForTimeout(700);
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'twilight');
    const bwStageSample = await sampleCanvasStats(canvas);
    const bwDistToMorning = rgbDistance(bwStageSample.cornerAvgRgb, morningSample.cornerAvgRgb);
    const bwDistToTwilight = rgbDistance(bwStageSample.cornerAvgRgb, twilightSample.cornerAvgRgb);
    expect(
      bwDistToMorning,
      `Expected B&W stage backdrop (${bwStageSample.cornerAvgRgb.join(',')}) to be neutral like morning (${morningSample.cornerAvgRgb.join(',')}) rather than twilight (${twilightSample.cornerAvgRgb.join(',')})`,
    ).toBeLessThan(bwDistToTwilight);

    // Switch back to Color mode -> twilight mood is cleanly restored on the 3D canvas!
    await page.getByTestId('tab-print').click();
    await page.getByTestId('print-mode-color').click();
    await page.waitForTimeout(300);
    await page.getByTestId('tab-build').click();
    await page.waitForTimeout(700);
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'twilight');
    const restoredTwilightSample = await sampleCanvasStats(canvas);
    expect(
      rgbDistance(restoredTwilightSample.cornerAvgRgb, twilightSample.cornerAvgRgb),
      `Expected restored twilight backdrop (${restoredTwilightSample.cornerAvgRgb.join(',')}) to match twilight (${twilightSample.cornerAvgRgb.join(',')})`,
    ).toBeLessThan(12);

    // Cycle: twilight -> winter -> morning
    await moodBtn.click();
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'winter');
    await expect(moodBtn).toContainText('Winter Light');
    await page.waitForTimeout(700);
    const winterSample = await sampleCanvasStats(canvas);
    expect(winterSample.uniqueSampleColors).toBeGreaterThan(8);

    await moodBtn.click();
    await expect(moodBtn).toHaveAttribute('data-stage-mood', 'morning');
    await expect(moodBtn).toContainText('Morning Sun');
  });

  test('completes offline QR / URL-hash share round-trip for Spring Garden and Autumn Meadow', async ({
    browser,
    page,
    viewport,
  }) => {
    const shareCases = [
      {
        worldId: 'spring-garden',
        expectedMood: 'morning',
      },
      {
        worldId: 'autumn-meadow',
        expectedMood: 'golden',
      },
    ] as const;

    for (const item of shareCases) {
      await page.getByTestId('palette-tab-worlds').click();
      await page.getByTestId(`world-card-${item.worldId}`).click();
      await page.waitForTimeout(300);

      const sourceSnapshot = await page.evaluate(() => {
        const dbg = window.__FOLDORIO_DEBUG__;
        if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
        const doc = dbg.getDocument();
        return {
          title: doc.title,
          worldThemeId: doc.worldThemeId,
          objectRecipeIds: doc.objects.map((o) => o.recipeId),
          standeeRecipeIds: doc.standees.map((s) => s.recipeId),
          decalRecipeIds: doc.decals.map((d) => d.recipeId),
        };
      });

      await page.getByTestId('btn-share-world').click();
      const shareModal = page.getByTestId('share-modal');
      await expect(shareModal).toBeVisible();
      await expect(page.getByTestId('share-qr-svg').locator('svg')).toBeVisible();
      const shareLink = await page.getByTestId('share-link-input').inputValue();
      expect(shareLink).toMatch(/#s=[A-Za-z0-9_-]{20,}/);
      await page.getByTestId('btn-share-close').click();
      await expect(shareModal).toBeHidden();

      const freshContext = await browser.newContext({
        viewport: viewport ?? { width: 1280, height: 800 },
      });
      const blockedExternalRequests: string[] = [];

      try {
        await freshContext.route('**/*', async (route) => {
          const url = route.request().url();
          if (
            url.startsWith('http://127.0.0.1:5175') ||
            url.startsWith('data:') ||
            url.startsWith('blob:')
          ) {
            await route.continue();
          } else {
            blockedExternalRequests.push(url);
            await route.abort();
          }
        });

        const freshPage = await freshContext.newPage();
        const freshTracker = attachRuntimeTracker(freshPage);

        await freshPage.goto(shareLink);
        const freshCanvas = freshPage.locator('[data-testid="stage-viewport"] canvas');
        await freshCanvas.waitFor({ state: 'visible' });
        await freshPage.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
        await freshPage.waitForTimeout(400);

        const reconstructed = await freshPage.evaluate(() => {
          const dbg = window.__FOLDORIO_DEBUG__;
          if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__ in fresh context');
          const doc = dbg.getDocument();
          const report = dbg.getVerificationReport();
          return {
            title: doc.title,
            worldThemeId: doc.worldThemeId,
            objectRecipeIds: doc.objects.map((o) => o.recipeId),
            standeeRecipeIds: doc.standees.map((s) => s.recipeId),
            decalRecipeIds: doc.decals.map((d) => d.recipeId),
            valid: report.valid,
            sheets: dbg.getSheetCount(),
          };
        });

        expect(reconstructed.title).toBe(sourceSnapshot.title);
        expect(reconstructed.worldThemeId).toBe(item.worldId);
        expect(reconstructed.objectRecipeIds).toEqual(sourceSnapshot.objectRecipeIds);
        expect(reconstructed.standeeRecipeIds).toEqual(sourceSnapshot.standeeRecipeIds);
        expect(reconstructed.decalRecipeIds).toEqual(sourceSnapshot.decalRecipeIds);
        expect(reconstructed.valid).toBe(true);
        expect(reconstructed.sheets).toBe(1);

        await expect(freshPage.getByTestId('btn-stage-mood')).toHaveAttribute(
          'data-stage-mood',
          item.expectedMood,
        );

        const freshStats = await sampleCanvasStats(freshCanvas);
        expect(freshStats.nonEmptyPixels).toBeGreaterThan(500);
        expect(freshStats.uniqueSampleColors).toBeGreaterThan(8);

        expect(blockedExternalRequests).toEqual([]);
        assertCleanRuntime(freshTracker);
      } finally {
        await freshContext.close();
      }
    }
  });

  test('passes 1.0 accessibility & layout audit (44px touch targets, zero overflow/clipping, visible keyboard focus-visible rings)', async ({
    page,
  }) => {
    const viewport = page.viewportSize();
    expect(viewport).not.toBeNull();
    if (!viewport) throw new Error('Viewport unavailable');

    // 1. Key touch targets >= 44x44 px on both desktop and iPad
    const keyTargets: readonly [string, string][] = [
      ['btn-stage-mood', 'Stage Mood Cycle Chip'],
      ['btn-toggle-snow', 'Snowfall Toggle Chip'],
      ['tab-build', 'Build World Tab'],
      ['tab-print', 'Print Sheet Tab'],
      ['btn-share-world', 'Share World Button'],
      ['btn-fold-test', 'Fold Test Button'],
      ['btn-build-guide', 'Build Guide Button'],
      ['palette-tab-worlds', 'Worlds Palette Tab'],
      ['palette-tab-buildings', 'Buildings Palette Tab'],
      ['palette-tab-characters', 'Characters Palette Tab'],
      ['palette-tab-decor', 'Decor Palette Tab'],
    ];

    for (const [testId, label] of keyTargets) {
      await assertMinTouchTarget(page.getByTestId(testId), label, 44);
    }

    // 2. Zero horizontal page overflow
    const overflowCheck = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      innerWidth: window.innerWidth,
    }));
    expect(
      overflowCheck.scrollWidth,
      `Expected no horizontal overflow: scrollWidth=${overflowCheck.scrollWidth}, innerWidth=${overflowCheck.innerWidth}`,
    ).toBeLessThanOrEqual(overflowCheck.innerWidth + 1);

    // 3. Zero clipped or overlapping Fold Bar controls
    const foldBar = page.locator('.f-foldbar');
    const foldBarBox = await foldBar.boundingBox();
    expect(foldBarBox).not.toBeNull();
    if (!foldBarBox) throw new Error('Missing .f-foldbar bounding box');

    expect(foldBarBox.x).toBeGreaterThanOrEqual(-1);
    expect(foldBarBox.x + foldBarBox.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(foldBarBox.y + foldBarBox.height).toBeLessThanOrEqual(viewport.height + 1);

    const foldBarButtons = foldBar.locator('button:visible');
    const btnCount = await foldBarButtons.count();
    expect(btnCount).toBeGreaterThanOrEqual(9);

    const boxes: { label: string; x: number; y: number; width: number; height: number }[] = [];
    for (let i = 0; i < btnCount; i++) {
      const btn = foldBarButtons.nth(i);
      const box = await btn.boundingBox();
      const label = (await btn.getAttribute('data-testid')) ?? `foldbar-btn-${i}`;
      expect(box, `${label} must have a bounding box`).not.toBeNull();
      if (!box) continue;

      expect(box.x, `${label} not clipped left`).toBeGreaterThanOrEqual(foldBarBox.x - 2);
      expect(box.x + box.width, `${label} not clipped right`).toBeLessThanOrEqual(
        Math.min(foldBarBox.x + foldBarBox.width, viewport.width) + 2,
      );
      expect(box.y, `${label} not clipped top`).toBeGreaterThanOrEqual(foldBarBox.y - 2);
      expect(box.y + box.height, `${label} not clipped bottom`).toBeLessThanOrEqual(
        Math.min(foldBarBox.y + foldBarBox.height, viewport.height) + 2,
      );
      boxes.push({ label, ...box });
    }

    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i]!;
        const b = boxes[j]!;
        const overlapX = a.x < b.x + b.width - 1 && b.x < a.x + a.width - 1;
        const overlapY = a.y < b.y + b.height - 1 && b.y < a.y + a.height - 1;
        expect(
          overlapX && overlapY,
          `Fold Bar controls ${a.label} and ${b.label} must not overlap`,
        ).toBe(false);
      }
    }

    // Keep .f-cam-chips (Play/Top/Side + Mood + Snowfall) on a single compact row on desktop & iPad
    const camButtons = foldBar.locator('.f-cam-chips button:visible');
    const camCount = await camButtons.count();
    expect(camCount).toBe(5);
    const camYs: number[] = [];
    for (let i = 0; i < camCount; i++) {
      const box = await camButtons.nth(i).boundingBox();
      expect(box).not.toBeNull();
      if (box) {
        camYs.push(box.y);
      }
    }
    const camRowSpread = Math.max(...camYs) - Math.min(...camYs);
    expect(
      camRowSpread,
      `Expected all 5 .f-cam-chips controls on one row (y spread <= 4px, got ${camRowSpread}px)`,
    ).toBeLessThanOrEqual(4);

    // 4. Visible :focus-visible outline/ring when tabbing via keyboard
    await page.keyboard.press('Tab');
    let checkedFocusRings = 0;
    for (let step = 0; step < 6; step++) {
      const focusInfo = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        if (!active || active === document.body) {
          return null;
        }
        const style = window.getComputedStyle(active);
        const outlineWidth = Number.parseFloat(style.outlineWidth || '0');
        const hasOutline = style.outlineStyle !== 'none' && outlineWidth >= 1.5;
        const hasShadow = style.boxShadow !== 'none' && style.boxShadow.length > 0;
        const matchesFocusVisible = active.matches(':focus-visible');
        return {
          tag: active.tagName,
          testId: active.getAttribute('data-testid'),
          matchesFocusVisible,
          hasOutline,
          hasShadow,
          outline: `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`,
        };
      });
      if (focusInfo && focusInfo.matchesFocusVisible) {
        expect(
          focusInfo.hasOutline || focusInfo.hasShadow,
          `Focused element ${focusInfo.tag}[${focusInfo.testId ?? ''}] must show a visible focus-visible indicator (got ${focusInfo.outline})`,
        ).toBe(true);
        checkedFocusRings++;
      }
      await page.keyboard.press('Tab');
    }
    expect(checkedFocusRings, 'Expected keyboard Tab to trigger visible :focus-visible styles').toBeGreaterThanOrEqual(3);
  });

  test('captures Wave 8 full-window visual QA screenshots for desktop and iPad', async ({
    page,
  }, testInfo) => {
    await mkdir(SHOTS_DIR, { recursive: true });
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const isDesktop = testInfo.project.name === 'desktop-1280x800';

    await page.getByTestId('palette-tab-worlds').click();

    if (isDesktop) {
      // 1. Desktop Cherry Blossom Garden (morning)
      await page.getByTestId('world-card-spring-garden').click();
      await page.waitForTimeout(750);
      await expect(page.getByTestId('btn-stage-mood')).toHaveAttribute('data-stage-mood', 'morning');
      const springStats = await sampleCanvasStats(canvas);
      expect(springStats.uniqueSampleColors).toBeGreaterThan(8);
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'wave8-desktop-spring-garden-morning.png'),
      });

      // 2. Desktop Autumn Harvest Meadow (golden)
      await page.getByTestId('world-card-autumn-meadow').click();
      await page.waitForTimeout(750);
      await expect(page.getByTestId('btn-stage-mood')).toHaveAttribute('data-stage-mood', 'golden');
      const autumnStats = await sampleCanvasStats(canvas);
      expect(autumnStats.uniqueSampleColors).toBeGreaterThan(8);
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'wave8-desktop-autumn-meadow-golden.png'),
      });

      // 3. Desktop Space Station (twilight)
      await page.getByTestId('world-card-space-station').click();
      await page.waitForTimeout(750);
      await expect(page.getByTestId('btn-stage-mood')).toHaveAttribute('data-stage-mood', 'twilight');
      const spaceStats = await sampleCanvasStats(canvas);
      expect(spaceStats.uniqueSampleColors).toBeGreaterThan(8);
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'wave8-desktop-space-station-twilight.png'),
      });

      // 4. Desktop Spring Garden Print Sheet (Color)
      await page.getByTestId('world-card-spring-garden').click();
      await page.waitForTimeout(500);
      await page.getByTestId('tab-print').click();
      await expect(page.getByTestId('print-sheet-view')).toBeVisible();
      await page.getByTestId('print-mode-color').click();
      await page.waitForFunction(() => {
        const img = document.querySelector('[data-testid="print-3d-preview-img"]') as HTMLImageElement | null;
        return Boolean(img && img.src.startsWith('data:image/jpeg;base64,') && img.naturalWidth > 0);
      });
      await expect(page.getByTestId('print-preview-container').locator('svg').first()).toBeVisible();
      await page.waitForTimeout(300);
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'wave8-desktop-spring-print-color.png'),
      });

      // 5. Desktop Spring Garden Print Sheet (B&W Coloring-Page)
      await page.getByTestId('print-mode-coloring').click();
      await page.waitForTimeout(450);
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'wave8-desktop-spring-print-bw.png'),
      });
    } else {
      // 1. iPad Cherry Blossom Garden (morning)
      await page.getByTestId('world-card-spring-garden').click();
      await page.waitForTimeout(750);
      await expect(page.getByTestId('btn-stage-mood')).toHaveAttribute('data-stage-mood', 'morning');
      const springStats = await sampleCanvasStats(canvas);
      expect(springStats.uniqueSampleColors).toBeGreaterThan(8);
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'wave8-ipad-spring-garden-morning.png'),
      });

      // 2. iPad Autumn Harvest Meadow (golden)
      await page.getByTestId('world-card-autumn-meadow').click();
      await page.waitForTimeout(750);
      await expect(page.getByTestId('btn-stage-mood')).toHaveAttribute('data-stage-mood', 'golden');
      const autumnStats = await sampleCanvasStats(canvas);
      expect(autumnStats.uniqueSampleColors).toBeGreaterThan(8);
      await page.screenshot({
        path: path.join(SHOTS_DIR, 'wave8-ipad-autumn-meadow-golden.png'),
      });
    }
  });
});
