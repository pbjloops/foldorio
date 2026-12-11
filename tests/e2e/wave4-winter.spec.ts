import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';

interface RuntimeTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly externalRequests: string[];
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

function parsePdfPageCount(pdfText: string): number {
  const pagesObjMatch = pdfText.match(/\/Type\s*\/Pages[\s\S]*?\/Count\s+(\d+)/);
  if (pagesObjMatch?.[1]) {
    return Number.parseInt(pagesObjMatch[1], 10);
  }
  const fallbackMatch = pdfText.match(/\/Count\s+(\d+)\s*>>/);
  if (fallbackMatch?.[1]) {
    return Number.parseInt(fallbackMatch[1], 10);
  }
  return 0;
}

test.describe('Foldorio Wave 4 Winter Update E2E', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }) => {
    tracker = attachRuntimeTracker(page);
    await page.goto('/');
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
  });

  test.afterEach(() => {
    expect(tracker.consoleErrors, 'Expected zero console errors').toEqual([]);
    expect(tracker.pageErrors, 'Expected zero uncaught page errors').toEqual([]);
    expect(tracker.externalRequests, 'Expected zero external network requests').toEqual([]);
  });

  test('loads Snowy Alpine Village and Arctic Ice Cove 1-sheet starters with fold playtest and winter world filter pills', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const readout = page.getByTestId('fold-angle-readout');
    const slider = page.getByTestId('fold-slider');

    const winterWorlds = ['winter-village', 'arctic-cove'] as const;

    for (const worldId of winterWorlds) {
      await page.getByTestId('palette-tab-worlds').click();
      const card = page.getByTestId(`world-card-${worldId}`);
      await expect(card).toBeVisible();
      await card.click();
      await page.waitForTimeout(300);

      const budgetText = await page.getByTestId('budget-pill').innerText();
      expect(budgetText, `${worldId} must fit 1 sheet`).toMatch(/1\s+(Sheet|Bogen)/i);
      expect(budgetText, `${worldId} must be Scissors-Safe`).toMatch(
        /Scissors-Safe|Scheren-sicher/i,
      );

      const dbgState = await page.evaluate(() => {
        const dbg = window.__FOLDORIO_DEBUG__;
        if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
        const doc = dbg.getDocument();
        return {
          worldThemeId: doc.worldThemeId,
          sheets: dbg.getSheetCount(),
          valid: dbg.getVerificationReport().valid,
          objects: doc.objects.length,
          standees: doc.standees.length,
        };
      });
      expect(dbgState.worldThemeId, `${worldId} theme active`).toBe(worldId);
      expect(dbgState.sheets, `${worldId} sheet count`).toBe(1);
      expect(dbgState.valid, `${worldId} verifyScene valid`).toBe(true);
      expect(dbgState.objects, `${worldId} has pop-up objects`).toBeGreaterThanOrEqual(3);
      expect(dbgState.standees, `${worldId} has standee characters`).toBeGreaterThanOrEqual(2);

      const stats = await sampleCanvasStats(canvas);
      expect(stats.nonEmptyPixels).toBeGreaterThan(500);
      expect(stats.uniqueSampleColors).toBeGreaterThan(8);

      // Fold playtest: 0° closed -> 45° scrub -> 90° open -> Play Fold Test
      await page.getByTestId('fold-chip-0').click();
      await expect(readout).toContainText('0°');

      await slider.fill('45');
      await slider.dispatchEvent('input');
      await slider.dispatchEvent('change');
      await expect(readout).toContainText('45°');

      await page.getByTestId('fold-chip-90').click();
      await expect(readout).toContainText('90°');

      await page.getByTestId('btn-fold-test').click();
      await page.waitForTimeout(300);

      const postFoldStats = await sampleCanvasStats(canvas);
      expect(postFoldStats.uniqueSampleColors).toBeGreaterThan(8);
    }

    // Verify winter world theme picker options in Buildings & Props and Characters tabs
    for (const tabId of ['palette-tab-buildings', 'palette-tab-characters'] as const) {
      await page.getByTestId(tabId).click();
      for (const filterId of [
        'world-filter-winter-village',
        'world-filter-arctic-cove',
        'world-filter-all',
      ] as const) {
        await page.getByTestId('theme-picker-trigger').click();
        await expect(page.getByTestId('theme-picker-popover')).toBeVisible();
        const option = page.getByTestId(filterId);
        await expect(option).toBeVisible();
        await option.click();
        await page.waitForTimeout(100);
        const cardCount = await page.locator('[data-testid^="recipe-card-"]').count();
        expect(cardCount, `Expected recipes visible for ${tabId} / ${filterId}`).toBeGreaterThan(0);
      }
    }
  });

  test('toggles 3D Snowfall chip on winter worlds and Storybook Castle, enforces >= 44x44 touch target, and respects prefers-reduced-motion', async ({
    browser,
    page,
    viewport,
  }) => {
    const snowBtn = page.getByTestId('btn-toggle-snow');
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');

    await expect(snowBtn).toBeVisible();

    // Verify >= 44x44 px touch target
    const snowBox = await snowBtn.boundingBox();
    expect(snowBox, 'Snow toggle chip must have a layout bounding box').not.toBeNull();
    if (snowBox) {
      expect(snowBox.width, 'Snow toggle width >= 44px').toBeGreaterThanOrEqual(44);
      expect(snowBox.height, 'Snow toggle height >= 44px').toBeGreaterThanOrEqual(44);
    }

    // Default Storybook Castle: snowfall defaults OFF, can be toggled ON and OFF
    await expect(snowBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(snowBtn).toHaveAttribute('data-snow-active', 'false');

    await snowBtn.click();
    await expect(snowBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(snowBtn).toHaveAttribute('data-snow-active', 'true');
    await page.waitForTimeout(250);
    const snowyCastleStats = await sampleCanvasStats(canvas);
    expect(snowyCastleStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(snowyCastleStats.uniqueSampleColors).toBeGreaterThan(8);

    await snowBtn.click();
    await expect(snowBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(snowBtn).toHaveAttribute('data-snow-active', 'false');

    // Switch into Snowy Alpine Village -> snowfall defaults ON
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-winter-village').click();
    await page.waitForTimeout(250);
    await expect(snowBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(snowBtn).toHaveAttribute('data-snow-active', 'true');

    // Toggle OFF then back ON
    await snowBtn.click();
    await expect(snowBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(snowBtn).toHaveAttribute('data-snow-active', 'false');

    await snowBtn.click();
    await expect(snowBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(snowBtn).toHaveAttribute('data-snow-active', 'true');

    // Switch back to Storybook Castle -> defaults OFF again
    await page.getByTestId('world-card-storybook-castle').click();
    await page.waitForTimeout(200);
    await expect(snowBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(snowBtn).toHaveAttribute('data-snow-active', 'false');

    // Verify reducedMotion: 'reduce' keeps snowfall OFF by default even on winter worlds
    const reducedCtx = await browser.newContext({
      viewport: viewport ?? { width: 1280, height: 800 },
      reducedMotion: 'reduce',
    });
    try {
      const reducedPage = await reducedCtx.newPage();
      const reducedTracker = attachRuntimeTracker(reducedPage);

      await reducedPage.goto('/');
      await reducedPage.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });

      await reducedPage.getByTestId('palette-tab-worlds').click();
      await reducedPage.getByTestId('world-card-winter-village').click();
      await reducedPage.waitForTimeout(250);

      const reducedSnowBtn = reducedPage.getByTestId('btn-toggle-snow');
      await expect(reducedSnowBtn).toHaveAttribute('aria-pressed', 'false');
      await expect(reducedSnowBtn).toHaveAttribute('data-snow-active', 'false');

      await reducedPage.getByTestId('world-card-arctic-cove').click();
      await reducedPage.waitForTimeout(250);
      await expect(reducedSnowBtn).toHaveAttribute('aria-pressed', 'false');
      await expect(reducedSnowBtn).toHaveAttribute('data-snow-active', 'false');

      expect(reducedTracker.consoleErrors).toEqual([]);
      expect(reducedTracker.pageErrors).toEqual([]);
      expect(reducedTracker.externalRequests).toEqual([]);
    } finally {
      await reducedCtx.close();
    }
  });

  test('launches 1-tap Winter Story Book (2 spreads, 3 sheets), exports 3-page Winter Book PDF, and completes Offline QR Share round-trip for a winter world', async ({
    browser,
    page,
    viewport,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');

    // Launch 1-tap Winter Story Book from Worlds tab
    await page.getByTestId('palette-tab-worlds').click();
    const winterBookBtn = page.getByTestId('btn-winter-book');
    await expect(winterBookBtn).toBeVisible();
    const winterBookBox = await winterBookBtn.boundingBox();
    expect(winterBookBox, 'Winter Story Book button must have bounding box').not.toBeNull();
    if (winterBookBox) {
      expect(winterBookBox.height, 'Winter Story Book button height >= 44px').toBeGreaterThanOrEqual(44);
    }

    await winterBookBtn.click();
    await page.waitForTimeout(300);

    // Book Mode active with exactly 2 spreads (Spread 0 + Spread 1) and 3 sheets incl. cover
    const spreadBar = page.getByTestId('book-spread-bar');
    await expect(spreadBar).toBeVisible();
    await expect(page.getByTestId('book-spread-tab-0')).toBeVisible();
    await expect(page.getByTestId('book-spread-tab-1')).toBeVisible();
    await expect(page.getByTestId('book-spread-tab-2')).toHaveCount(0);

    // Active spread pill shows 1 sheet; opening the budget popover shows full book summary (2 spreads · 3 sheets incl. cover)
    const budgetPill = page.getByTestId('budget-pill');
    await expect(budgetPill).toContainText(/1\s+(Sheet|Bogen)/i);
    await budgetPill.click();
    const bookSummaryNote = page.locator('.f-pop-book-note');
    await expect(bookSummaryNote).toBeVisible();
    const bookBudgetText = await bookSummaryNote.innerText();
    expect(bookBudgetText, '2-spread Winter Story Book must report 2 spreads').toMatch(
      /2\s+(spreads|Doppelseiten)/i,
    );
    expect(bookBudgetText, '2-spread Winter Story Book with cover must report 3 sheets').toMatch(
      /3\s+(sheets|Bögen)/i,
    );
    await budgetPill.click();

    // Switch between both winter spreads and confirm themes + crisp 3D render
    await page.getByTestId('book-spread-tab-0').click();
    await page.waitForTimeout(280);
    const spread0Theme = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().worldThemeId);
    expect(spread0Theme).toBe('winter-village');
    const spread0Stats = await sampleCanvasStats(canvas);
    expect(spread0Stats.nonEmptyPixels).toBeGreaterThan(500);
    expect(spread0Stats.uniqueSampleColors).toBeGreaterThan(8);

    await page.getByTestId('book-spread-tab-1').click();
    await page.waitForTimeout(280);
    const spread1Theme = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().worldThemeId);
    expect(spread1Theme).toBe('arctic-cove');
    const spread1Stats = await sampleCanvasStats(canvas);
    expect(spread1Stats.nonEmptyPixels).toBeGreaterThan(500);
    expect(spread1Stats.uniqueSampleColors).toBeGreaterThan(8);

    // Export 5-page Winter Book PDF from Print Sheet tab (Cover + 2 spreads + 2 B&W Fold-Guides by default)
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();

    const bookPdfBtn = page.getByTestId('btn-download-book-pdf');
    await expect(bookPdfBtn).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      bookPdfBtn.click(),
    ]);
    expect(download.suggestedFilename().toLowerCase()).toContain('.pdf');
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    if (downloadPath) {
      const pdfBytes = await readFile(downloadPath);
      const pdfText = pdfBytes.toString('latin1');
      expect(pdfBytes.byteLength).toBeGreaterThan(2000);
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('%%EOF');
      expect(pdfText).toContain('141.7323');
      expect(pdfText).toContain('DO NOT CUT');

      const pageCount = parsePdfPageCount(pdfText);
      expect(
        pageCount,
        '2-spread Winter Story Book PDF must have 5 pages (Cover & Spine-Binding sheet + 2 spreads + 2 B&W Fold-Guides)',
      ).toBe(5);
    }

    // Return to Build World, exit Book Mode, and verify Offline QR Share round-trip on Arctic Ice Cove
    await page.getByTestId('tab-build').click();
    await page.getByTestId('btn-exit-book').click();
    await expect(spreadBar).toBeHidden();

    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-arctic-cove').click();
    await page.waitForTimeout(250);

    const sourceSnapshot = await page.evaluate(() => {
      const dbg = window.__FOLDORIO_DEBUG__;
      if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
      const doc = dbg.getDocument();
      return {
        title: doc.title,
        worldThemeId: doc.worldThemeId,
        stageWidthMm: doc.stage.widthMm,
        stageHeightMm: doc.stage.heightMm,
        paperStockId: doc.stage.paperStockId,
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
      await freshPage.waitForTimeout(350);

      const reconstructed = await freshPage.evaluate(() => {
        const dbg = window.__FOLDORIO_DEBUG__;
        if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__ in fresh context');
        const doc = dbg.getDocument();
        const report = dbg.getVerificationReport();
        return {
          title: doc.title,
          worldThemeId: doc.worldThemeId,
          stageWidthMm: doc.stage.widthMm,
          stageHeightMm: doc.stage.heightMm,
          paperStockId: doc.stage.paperStockId,
          objectRecipeIds: doc.objects.map((o) => o.recipeId),
          standeeRecipeIds: doc.standees.map((s) => s.recipeId),
          decalRecipeIds: doc.decals.map((d) => d.recipeId),
          valid: report.valid,
          sheets: dbg.getSheetCount(),
        };
      });

      expect(reconstructed.title).toBe(sourceSnapshot.title);
      expect(reconstructed.worldThemeId).toBe('arctic-cove');
      expect(reconstructed.stageWidthMm).toBe(sourceSnapshot.stageWidthMm);
      expect(reconstructed.stageHeightMm).toBe(sourceSnapshot.stageHeightMm);
      expect(reconstructed.paperStockId).toBe(sourceSnapshot.paperStockId);
      expect(reconstructed.objectRecipeIds).toEqual(sourceSnapshot.objectRecipeIds);
      expect(reconstructed.standeeRecipeIds).toEqual(sourceSnapshot.standeeRecipeIds);
      expect(reconstructed.decalRecipeIds).toEqual(sourceSnapshot.decalRecipeIds);
      expect(reconstructed.valid).toBe(true);
      expect(reconstructed.sheets).toBe(1);

      await expect(freshPage.getByTestId('btn-toggle-snow')).toHaveAttribute('aria-pressed', 'true');

      const freshStats = await sampleCanvasStats(freshCanvas);
      expect(freshStats.nonEmptyPixels).toBeGreaterThan(500);
      expect(freshStats.uniqueSampleColors).toBeGreaterThan(8);

      expect(blockedExternalRequests).toEqual([]);
      expect(freshTracker.consoleErrors).toEqual([]);
      expect(freshTracker.pageErrors).toEqual([]);
      expect(freshTracker.externalRequests).toEqual([]);
    } finally {
      await freshContext.close();
    }
  });
});
