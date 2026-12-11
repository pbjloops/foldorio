import { readFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';

interface ErrorTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
}

function attachErrorTracker(page: Page): ErrorTracker {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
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
          // Quantize slightly so subtle shading still reflects real variation.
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

async function isDrawerExpanded(drawer: Locator): Promise<boolean> {
  return drawer.evaluate((el) => {
    if (!(el instanceof HTMLElement)) {
      return false;
    }
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    if (el.hasAttribute('hidden') || el.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) {
      return false;
    }
    // Check if CSS slide-out drawer is positioned offscreen to the right.
    return rect.left < window.innerWidth - 4 && rect.right > 4;
  });
}

test.describe('Foldorio Wave 1 Studio E2E', () => {
  let tracker: ErrorTracker;

  test.beforeEach(async ({ page }) => {
    tracker = attachErrorTracker(page);
    await page.goto('/');
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
  });

  test.afterEach(() => {
    expect(tracker.consoleErrors, 'Expected zero console errors').toEqual([]);
    expect(tracker.pageErrors, 'Expected zero uncaught page errors').toEqual([]);
  });

  test('renders non-blank WebGL2 sunlit craft stage on load with Storybook Castle 1-sheet budget', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box?.width ?? 0).toBeGreaterThan(200);
    expect(box?.height ?? 0).toBeGreaterThan(200);

    // Wait a moment for initial Three.js render frames.
    await page.waitForTimeout(300);
    const stats = await sampleCanvasStats(canvas);
    expect(stats.width).toBeGreaterThan(200);
    expect(stats.height).toBeGreaterThan(200);
    expect(stats.nonEmptyPixels).toBeGreaterThan(500);
    expect(stats.uniqueSampleColors).toBeGreaterThan(8);

    const budgetText = await page.getByTestId('budget-pill').innerText();
    expect(budgetText).toMatch(/1\s+(Sheet|Bogen)/i);
    expect(budgetText).toMatch(/Scissors-Safe|Scheren-sicher/i);
  });

  test('loads all 3 starter worlds cleanly with 1-sheet Scissors-Safe budget', async ({ page }) => {
    await page.getByTestId('palette-tab-worlds').click();

    const worlds = ['storybook-castle', 'woodland-camp', 'ocean-island'] as const;
    for (const worldId of worlds) {
      await page.getByTestId(`world-card-${worldId}`).click();
      await page.waitForTimeout(200);

      const budgetText = await page.getByTestId('budget-pill').innerText();
      expect(budgetText, `Starter world ${worldId} must fit 1 sheet`).toMatch(/1\s+(Sheet|Bogen)/i);
      expect(budgetText, `Starter world ${worldId} must be Scissors-Safe`).toMatch(
        /Scissors-Safe|Scheren-sicher/i,
      );

      const stats = await sampleCanvasStats(page.locator('[data-testid="stage-viewport"] canvas'));
      expect(stats.uniqueSampleColors).toBeGreaterThan(8);
    }
  });

  test('drives 0° -> 180° fold slider, detent chips, and fold test smoothly', async ({ page }) => {
    const readout = page.getByTestId('fold-angle-readout');
    const slider = page.getByTestId('fold-slider');
    const chip0 = page.getByTestId('fold-chip-0');
    const chip90 = page.getByTestId('fold-chip-90');
    const chip180 = page.getByTestId('fold-chip-180');

    // Verify detent chip labels do not duplicate degree prefixes (e.g. "0° 0° Closed").
    await expect(chip0).not.toHaveText(/0°\s+0°/);
    await expect(chip90).not.toHaveText(/90°\s+90°/);
    await expect(chip180).not.toHaveText(/180°\s+180°/);

    // Verify first-load slider scrub works immediately even before dismissing the nudge.
    await slider.fill('45');
    await slider.dispatchEvent('input');
    await slider.dispatchEvent('change');
    await expect(readout).toContainText('45°');

    await chip0.click();
    await expect(readout).toContainText('0°');

    await chip180.click();
    await expect(readout).toContainText('180°');

    await chip90.click();
    await expect(readout).toContainText('90°');

    await page.getByTestId('btn-fold-test').click();
    await page.waitForTimeout(300);

    const stats = await sampleCanvasStats(page.locator('[data-testid="stage-viewport"] canvas'));
    expect(stats.uniqueSampleColors).toBeGreaterThan(8);
  });

  test('supports Tap-to-Place catalog item and Undo / Redo', async ({ page }) => {
    const undoBtn = page.getByTestId('btn-undo');
    const redoBtn = page.getByTestId('btn-redo');

    // Ensure clean starting history via switching starter world if needed.
    await page.getByTestId('palette-tab-characters').click();
    // Wave 9 defaults palette scope to "This World"; switch to "All" to pick Woodland Fox on Storybook Castle.
    await page.getByTestId('theme-scope-all').click();
    const standeeCard = page.getByTestId('recipe-card-woodland-fox-standee');
    await standeeCard.click();

    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (!box) {
      throw new Error('Stage canvas bounding box missing');
    }

    // Tap near front floor of the stage to commit snap-zone placement.
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.62);
    await page.waitForTimeout(200);

    await expect(undoBtn).toBeEnabled();
    await undoBtn.click();
    await expect(redoBtn).toBeEnabled();

    await redoBtn.click();
    await expect(undoBtn).toBeEnabled();
  });

  test('switches EN <-> DE copy cleanly across UI', async ({ page }) => {
    const tabBuild = page.getByTestId('tab-build');
    const tabPrint = page.getByTestId('tab-print');
    const localeBtn = page.getByTestId('btn-locale');

    const initialBuild = (await tabBuild.innerText()).trim();
    await localeBtn.click();

    if (/Build/i.test(initialBuild)) {
      await expect(tabBuild).toContainText(/Welt bauen/i);
      await expect(tabPrint).toContainText(/Druckbogen/i);
    } else {
      await expect(tabBuild).toContainText(/Build World/i);
      await expect(tabPrint).toContainText(/Print Sheet/i);
    }

    // Toggle back to restore initial locale.
    await localeBtn.click();
    await expect(tabBuild).toContainText(initialBuild);
  });

  test('switches Build World <-> Print Sheet, toggles B&W Coloring Page, and downloads valid PDF 1.4', async ({
    page,
  }) => {
    await page.getByTestId('tab-print').click();
    const printView = page.getByTestId('print-sheet-view');
    await expect(printView).toBeVisible();
    await expect(printView).not.toContainText(/\{(current|total)\}/);

    const svgLocator = page.locator('[data-testid="print-preview-container"] svg').first();
    await expect(svgLocator).toBeVisible();
    const colorSvgMarkup = await svgLocator.evaluate((el) => el.outerHTML);
    expect(colorSvgMarkup.length).toBeGreaterThan(500);

    // Toggle Coloring-Page (B&W) mode and verify SVG updates.
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(200);
    const bwSvgMarkup = await svgLocator.evaluate((el) => el.outerHTML);
    expect(bwSvgMarkup.length).toBeGreaterThan(500);
    expect(bwSvgMarkup).not.toEqual(colorSvgMarkup);

    // Verify 3D stage renders cleanly in B&W Coloring-Page mode too.
    await page.getByTestId('tab-build').click();
    await expect(page.getByTestId('stage-viewport')).toBeVisible();
    await page.waitForTimeout(200);
    const bwStats = await sampleCanvasStats(page.locator('[data-testid="stage-viewport"] canvas'));
    expect(bwStats.uniqueSampleColors).toBeGreaterThan(6);

    // Switch back to Print Sheet and download PDF.
    await page.getByTestId('tab-print').click();
    await page.getByTestId('print-mode-color').click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-pdf').click(),
    ]);

    expect(download.suggestedFilename().toLowerCase()).toContain('.pdf');
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    if (downloadPath) {
      const pdfBytes = await readFile(downloadPath);
      const pdfText = pdfBytes.toString('latin1');
      expect(pdfBytes.byteLength).toBeGreaterThan(1000);
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('%%EOF');
    }
  });

  test('keeps Craft Pro drawer collapsed by default and toggles cleanly', async ({ page }) => {
    const drawer = page.getByTestId('craft-pro-drawer');
    const toggleBtn = page.getByTestId('btn-craft-pro');

    expect(await isDrawerExpanded(drawer)).toBe(false);

    await toggleBtn.click();
    await page.waitForTimeout(250);
    expect(await isDrawerExpanded(drawer)).toBe(true);

    // Toggle a Craft Pro debug overlay without errors.
    await page.getByTestId('craft-pro-toggle-folds').click();
    await page.waitForTimeout(150);

    await toggleBtn.click();
    await page.waitForTimeout(250);
    expect(await isDrawerExpanded(drawer)).toBe(false);
  });
});
