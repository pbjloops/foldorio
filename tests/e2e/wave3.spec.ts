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

test.describe('Foldorio Wave 3 Studio E2E', () => {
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

  test('loads Space Station, Dino Valley, and Coral Reef 1-sheet starters with clean 3D render, world filters, and fold playtest', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const readout = page.getByTestId('fold-angle-readout');
    const slider = page.getByTestId('fold-slider');

    const wave3Worlds = ['space-station', 'dino-valley', 'coral-reef'] as const;

    for (const worldId of wave3Worlds) {
      await page.getByTestId('palette-tab-worlds').click();
      await page.getByTestId(`world-card-${worldId}`).click();
      await page.waitForTimeout(250);

      const budgetText = await page.getByTestId('budget-pill').innerText();
      expect(budgetText, `${worldId} must fit 1 sheet`).toMatch(/1\s+(Sheet|Bogen)/i);
      expect(budgetText, `${worldId} must be Scissors-Safe`).toMatch(
        /Scissors-Safe|Scheren-sicher/i,
      );

      const dbgState = await page.evaluate(() => {
        const dbg = window.__FOLDORIO_DEBUG__;
        if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
        return {
          sheets: dbg.getSheetCount(),
          valid: dbg.getVerificationReport().valid,
          objects: dbg.getDocument().objects.length,
          standees: dbg.getDocument().standees.length,
        };
      });
      expect(dbgState.sheets, `${worldId} sheet count`).toBe(1);
      expect(dbgState.valid, `${worldId} verifyScene valid`).toBe(true);
      expect(dbgState.objects, `${worldId} has pop-up objects`).toBeGreaterThanOrEqual(3);
      expect(dbgState.standees, `${worldId} has standee characters`).toBeGreaterThanOrEqual(2);

      const stats = await sampleCanvasStats(canvas);
      expect(stats.nonEmptyPixels).toBeGreaterThan(500);
      expect(stats.uniqueSampleColors).toBeGreaterThan(8);

      // Clean fold playtest: 45° scrub -> 0° closed -> 180° flat -> 90° open -> Play Fold Test
      await slider.fill('45');
      await slider.dispatchEvent('input');
      await slider.dispatchEvent('change');
      await expect(readout).toContainText('45°');

      await page.getByTestId('fold-chip-0').click();
      await expect(readout).toContainText('0°');

      await page.getByTestId('fold-chip-180').click();
      await expect(readout).toContainText('180°');

      await page.getByTestId('fold-chip-90').click();
      await expect(readout).toContainText('90°');

      await page.getByTestId('btn-fold-test').click();
      await page.waitForTimeout(300);

      const postFoldStats = await sampleCanvasStats(canvas);
      expect(postFoldStats.uniqueSampleColors).toBeGreaterThan(8);
    }

    // Verify World Theme Picker in Buildings & Props tab filters the catalog cleanly
    await page.getByTestId('palette-tab-buildings').click();
    for (const filterId of [
      'world-filter-space-station',
      'world-filter-dino-valley',
      'world-filter-coral-reef',
      'world-filter-all',
    ] as const) {
      await page.getByTestId('theme-picker-trigger').click();
      await expect(page.getByTestId('theme-picker-popover')).toBeVisible();
      const option = page.getByTestId(filterId);
      await expect(option).toBeVisible();
      await option.click();
      await page.waitForTimeout(100);
      const cardCount = await page.locator('[data-testid^="recipe-card-"]').count();
      expect(cardCount, `Expected recipes visible for ${filterId}`).toBeGreaterThan(0);
    }
  });

  test('turns world into a 3-spread Pop-Up Book, flips spreads, edits Book Title, and downloads valid multi-page Book PDF', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');

    // Start from Space Station starter, then upgrade into Pop-Up Book
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-space-station').click();
    await page.waitForTimeout(200);

    const turnIntoBookBtn = page.getByTestId('btn-turn-into-book');
    await expect(turnIntoBookBtn).toBeVisible();
    await turnIntoBookBtn.click();

    const spreadBar = page.getByTestId('book-spread-bar');
    await expect(spreadBar).toBeVisible();
    await expect(page.getByTestId('book-spread-tab-0')).toBeVisible();
    await expect(page.getByTestId('book-spread-tab-1')).toBeVisible();

    // Add 3rd spread
    await page.getByTestId('btn-book-add-spread').click();
    await expect(page.getByTestId('book-spread-tab-2')).toBeVisible();

    // Edit Book Title & Author (located in Worlds or Decor tab when in Book Mode)
    const bookTitleInput = page.getByTestId('book-title-input');
    if (!(await bookTitleInput.isVisible())) {
      await page.getByTestId('palette-tab-decor').click();
    }
    await expect(bookTitleInput).toBeVisible();
    await bookTitleInput.fill('Cosmic Pop-Up Atlas');

    const bookAuthorInput = page.getByTestId('book-author-input');
    await expect(bookAuthorInput).toBeVisible();
    await bookAuthorInput.fill('Class 4A');

    // Flip across all 3 spreads and verify 3D WebGL2 render settles cleanly on each spread
    for (const idx of [0, 1, 2] as const) {
      await page.getByTestId(`book-spread-tab-${idx}`).click();
      await page.waitForTimeout(280);
      const stats = await sampleCanvasStats(canvas);
      expect(stats.nonEmptyPixels).toBeGreaterThan(500);
      expect(stats.uniqueSampleColors).toBeGreaterThan(8);
    }

    // Switch to Print Sheet and download multi-page Pop-Up Book PDF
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
      expect(pdfText).toContain('Cosmic Pop-Up Atlas');

      const pageCount = parsePdfPageCount(pdfText);
      expect(
        pageCount,
        '3-spread Book PDF must have >= 4 pages (Cover & Spine-Binding sheet + 3 spreads)',
      ).toBeGreaterThanOrEqual(4);
    }

    // Return to Build World and exit Book Mode cleanly
    await page.getByTestId('tab-build').click();
    await page.getByTestId('btn-exit-book').click();
    await expect(spreadBar).toBeHidden();
  });

  test('generates Offline Share QR SVG & #s= URL and reconstructs scene faithfully in a fresh zero-storage offline context', async ({
    browser,
    page,
    viewport,
  }) => {
    // Switch to Dino Valley (distinct from default Storybook Castle) so round-trip reconstruction is unmistakable
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-dino-valley').click();
    await page.waitForTimeout(250);

    const sourceSnapshot = await page.evaluate(() => {
      const dbg = window.__FOLDORIO_DEBUG__;
      if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
      const doc = dbg.getDocument();
      return {
        title: doc.title,
        stageWidthMm: doc.stage.widthMm,
        stageHeightMm: doc.stage.heightMm,
        paperStockId: doc.stage.paperStockId,
        objectRecipeIds: doc.objects.map((o) => o.recipeId),
        standeeRecipeIds: doc.standees.map((s) => s.recipeId),
        decalRecipeIds: doc.decals.map((d) => d.recipeId),
      };
    });

    // Open Offline Share & QR Modal
    await page.getByTestId('btn-share-world').click();
    const shareModal = page.getByTestId('share-modal');
    await expect(shareModal).toBeVisible();

    // Assert crisp pure-TS QR SVG inside share-qr-svg
    const qrContainer = page.getByTestId('share-qr-svg');
    await expect(qrContainer).toBeVisible();
    const qrSvg = qrContainer.locator('svg');
    await expect(qrSvg).toBeVisible();
    const qrSvgInfo = await qrSvg.evaluate((el) => ({
      viewBox: el.getAttribute('viewBox') ?? '',
      htmlLength: el.outerHTML.length,
      shapeCount: el.querySelectorAll('path, rect').length,
    }));
    expect(qrSvgInfo.viewBox.length).toBeGreaterThan(0);
    expect(qrSvgInfo.htmlLength).toBeGreaterThan(200);
    expect(qrSvgInfo.shapeCount).toBeGreaterThan(0);

    // Assert QR status badge and #s=... link input
    await expect(page.getByTestId('share-qr-status')).toBeVisible();
    const shareLink = await page.getByTestId('share-link-input').inputValue();
    expect(shareLink).toMatch(/#s=[A-Za-z0-9_-]{20,}/);

    // Exercise Copy Link and Close buttons cleanly
    await page.getByTestId('btn-share-copy').click();
    await page.getByTestId('btn-share-close').click();
    await expect(shareModal).toBeHidden();

    // Open the exact #s=... URL in a fresh zero-storage browser context with all external requests blocked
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
          stageWidthMm: doc.stage.widthMm,
          stageHeightMm: doc.stage.heightMm,
          paperStockId: doc.stage.paperStockId,
          objectRecipeIds: doc.objects.map((o) => o.recipeId),
          standeeRecipeIds: doc.standees.map((s) => s.recipeId),
          decalRecipeIds: doc.decals.map((d) => d.recipeId),
          valid: report.valid,
          sheets: dbg.getSheetCount(),
          localStorageKeys: Object.keys(window.localStorage),
        };
      });

      expect(reconstructed.title).toBe(sourceSnapshot.title);
      expect(reconstructed.stageWidthMm).toBe(sourceSnapshot.stageWidthMm);
      expect(reconstructed.stageHeightMm).toBe(sourceSnapshot.stageHeightMm);
      expect(reconstructed.paperStockId).toBe(sourceSnapshot.paperStockId);
      expect(reconstructed.objectRecipeIds).toEqual(sourceSnapshot.objectRecipeIds);
      expect(reconstructed.standeeRecipeIds).toEqual(sourceSnapshot.standeeRecipeIds);
      expect(reconstructed.decalRecipeIds).toEqual(sourceSnapshot.decalRecipeIds);
      expect(reconstructed.valid).toBe(true);
      expect(reconstructed.sheets).toBe(1);

      const freshStats = await sampleCanvasStats(freshCanvas);
      expect(freshStats.nonEmptyPixels).toBeGreaterThan(500);
      expect(freshStats.uniqueSampleColors).toBeGreaterThan(8);

      const freshBudget = await freshPage.getByTestId('budget-pill').innerText();
      expect(freshBudget).toMatch(/1\s+(Sheet|Bogen)/i);
      expect(freshBudget).toMatch(/Scissors-Safe|Scheren-sicher/i);

      expect(blockedExternalRequests, 'Fresh offline context must block zero external calls').toEqual(
        [],
      );
      expect(freshTracker.consoleErrors, 'Fresh context zero console errors').toEqual([]);
      expect(freshTracker.pageErrors, 'Fresh context zero page errors').toEqual([]);
      expect(freshTracker.externalRequests, 'Fresh context zero external requests').toEqual([]);
    } finally {
      await freshContext.close();
    }
  });
});
