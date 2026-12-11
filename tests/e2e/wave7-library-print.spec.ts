import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SHOTS_DIR =
  process.env.FOLDORIO_WAVE7_SHOTS_DIR ??
  path.resolve(process.cwd(), 'reports/wave7-shots');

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

function assertCleanRuntime(tracker: RuntimeTracker): void {
  expect(tracker.consoleErrors, `Console errors: ${tracker.consoleErrors.join('; ')}`).toEqual([]);
  expect(tracker.pageErrors, `Page errors: ${tracker.pageErrors.join('; ')}`).toEqual([]);
  expect(
    tracker.externalRequests,
    `External network requests detected: ${tracker.externalRequests.join('; ')}`,
  ).toEqual([]);
}

async function assertMinTouchTarget(locator: Locator, label: string, minPx = 44): Promise<void> {
  await expect(locator, `${label} should be visible`).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, `${label} should have a bounding box`).not.toBeNull();
  if (!box) {
    throw new Error(`Missing bounding box for ${label}`);
  }
  expect(box.width, `${label} width >= ${minPx}px`).toBeGreaterThanOrEqual(minPx - 0.5);
  expect(box.height, `${label} height >= ${minPx}px`).toBeGreaterThanOrEqual(minPx - 0.5);
}

async function waitForWebGlCanvasReady(page: Page): Promise<void> {
  await expect(page.getByTestId('stage-viewport').locator('canvas')).toBeVisible();
  await page.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
  await page.waitForTimeout(220);
}

function bytesToLatin1(buf: Buffer): string {
  return buf.toString('latin1');
}

test.describe('Foldorio Wave 7 — Offline "My Saved Worlds" Gallery & Print Sheet 3D Preview', () => {
  test('Desktop (1280x800): saves worlds & books offline, persists across reload, rename/duplicate/delete, and embeds 3D preview on Print Sheet & PDF', async ({
    page,
  }) => {
    await mkdir(SHOTS_DIR, { recursive: true });
    await page.setViewportSize({ width: 1280, height: 800 });
    const tracker = attachRuntimeTracker(page);

    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);

    // 1. Customize a world: pick Woodland Camp & add a custom book-report title plaque
    await page.getByTestId('world-card-woodland-camp').click();
    await page.getByTestId('palette-tab-decor').click();
    await page.getByTestId('btn-add-title-plate').click();
    await page.getByTestId('caption-title-input').fill('Forest Quest');
    await page.getByTestId('palette-tab-worlds').click();

    // 2. Save customized world to My Saved Worlds
    const saveBtn = page.getByTestId('btn-save-library');
    await assertMinTouchTarget(saveBtn, 'Save to My Worlds button');
    await saveBtn.click();

    const savedSection = page.getByTestId('saved-worlds-section');
    const cards = savedSection.getByTestId('saved-world-card');
    await expect(cards).toHaveCount(1);

    const firstCard = cards.first();
    await expect(firstCard.getByTestId('saved-world-title')).toHaveText('Forest Quest');
    const thumbImg = firstCard.getByTestId('saved-world-thumb');
    await expect(thumbImg).toBeVisible();
    const thumbMeta = await thumbImg.evaluate((el) => {
      const img = el as HTMLImageElement;
      return {
        src: img.src,
        complete: img.complete,
        naturalWidth: img.naturalWidth,
        naturalHeight: img.naturalHeight,
      };
    });
    expect(thumbMeta.src.startsWith('data:image/jpeg;base64,')).toBe(true);
    expect(thumbMeta.naturalWidth).toBeGreaterThanOrEqual(200);
    expect(thumbMeta.naturalHeight).toBeGreaterThanOrEqual(120);

    // Verify >= 44x44 touch targets on all card controls
    await assertMinTouchTarget(firstCard.getByTestId('saved-world-open'), 'Saved World Open');
    await assertMinTouchTarget(firstCard.getByTestId('saved-world-rename'), 'Saved World Rename');
    await assertMinTouchTarget(
      firstCard.getByTestId('saved-world-duplicate'),
      'Saved World Duplicate',
    );
    await assertMinTouchTarget(firstCard.getByTestId('saved-world-delete'), 'Saved World Delete');

    // 3. Also save a Pop-Up Book into My Saved Worlds
    await page.getByTestId('btn-winter-book').click();
    await page.waitForTimeout(200);
    await saveBtn.click();
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toHaveAttribute('data-entry-kind', 'book');

    // Capture desktop screenshot of My Saved Worlds gallery (showing both Book + World thumbnails)
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave7-desktop-saved-worlds.png'),
      fullPage: false,
    });

    // 4. Reload page and verify offline IndexedDB persistence
    await page.reload({ waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);
    await expect(cards).toHaveCount(2);

    // 5. Switch to Blank Stage, then 1-tap Open "Forest Quest" from gallery
    await page.getByTestId('world-card-blank').click();
    const blankTheme = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().worldThemeId);
    expect(blankTheme).toBe('custom');

    const forestCard = cards.filter({ hasText: 'Forest Quest' }).first();
    await forestCard.getByTestId('saved-world-open').click();

    const restoredDoc = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument());
    expect(restoredDoc?.worldThemeId).toBe('woodland-camp');
    expect(restoredDoc?.caption?.title).toBe('Forest Quest');

    // 6. Rename "Forest Quest" -> "Enchanted Woods" and verify persistence across reload
    await forestCard.getByTestId('saved-world-rename').click();
    const renameInput = savedSection.getByTestId('saved-world-rename-input');
    await expect(renameInput).toBeVisible();
    await renameInput.fill('Enchanted Woods');
    const renameConfirm = savedSection.getByTestId('saved-world-rename-confirm');
    await assertMinTouchTarget(renameConfirm, 'Rename confirm button');
    await renameConfirm.click();
    await expect(cards.filter({ hasText: 'Enchanted Woods' })).toHaveCount(1);

    await page.reload({ waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);
    await expect(cards.filter({ hasText: 'Enchanted Woods' })).toHaveCount(1);

    // 7. Duplicate & Delete
    const renamedCard = cards.filter({ hasText: 'Enchanted Woods' }).first();
    await renamedCard.getByTestId('saved-world-duplicate').click();
    await expect(cards).toHaveCount(3);
    await expect(cards.filter({ hasText: 'Enchanted Woods (Copy)' })).toHaveCount(1);

    await cards
      .filter({ hasText: 'Enchanted Woods (Copy)' })
      .first()
      .getByTestId('saved-world-delete')
      .click();
    await expect(cards).toHaveCount(2);

    // 8. Switch to Print Sheet & verify Finished 3D Preview card + embedded PDF thumbnail
    await page.getByTestId('tab-print').click();
    const previewCard = page.getByTestId('print-3d-preview-card');
    const previewImg = page.getByTestId('print-3d-preview-img');
    await expect(previewCard).toBeVisible();
    await expect(previewImg).toBeVisible();

    await page.waitForFunction(() => {
      const img = document.querySelector('[data-testid="print-3d-preview-img"]') as HTMLImageElement | null;
      return Boolean(img && img.src.startsWith('data:image/jpeg;base64,') && img.naturalWidth > 0);
    });
    // Wait for SVG sheet preview lazy chunk to finish rendering too
    await expect(page.getByTestId('print-preview-container').locator('svg').first()).toBeVisible();

    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave7-desktop-print-preview.png'),
      fullPage: false,
    });

    // Download Color Printable PDF and inspect binary for embedded JPEG Image XObject
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-pdf').click(),
    ]);
    expect(download.suggestedFilename().endsWith('.pdf')).toBe(true);
    const pdfPath = await download.path();
    expect(pdfPath).not.toBeNull();
    const pdfBytes = await readFile(pdfPath!);
    const pdfText = bytesToLatin1(pdfBytes);
    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdfText).toContain('/Subtype /Image');
    expect(pdfText).toContain('/Filter /DCTDecode');
    expect(pdfText).toContain('/Im1 Do');
    expect(pdfText).toContain('50mm calibration ruler (141.7323 pt)');

    // Toggle to Coloring Page (B&W) and verify B&W preview & PDF download
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(200);
    const [bwDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-pdf').click(),
    ]);
    const bwPath = await bwDownload.path();
    expect(bwPath).not.toBeNull();
    const bwText = bytesToLatin1(await readFile(bwPath!));
    expect(bwText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(bwText).toContain('/Subtype /Image');
    expect(bwText).toContain('/Filter /DCTDecode');

    assertCleanRuntime(tracker);
  });

  test('iPad (1024x768, DE locale): My Saved Worlds touch targets, gallery reload, and Print Sheet Fertige Ansicht + PDF', async ({
    page,
  }) => {
    await mkdir(SHOTS_DIR, { recursive: true });
    await page.setViewportSize({ width: 1024, height: 768 });
    const tracker = attachRuntimeTracker(page);

    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);

    // Switch to DE locale to validate bilingual Wave 7 UI
    await page.getByTestId('btn-locale').click();
    await expect(page.getByTestId('saved-worlds-section')).toContainText('Meine gespeicherten Welten');

    await page.getByTestId('world-card-dino-valley').click();
    await page.getByTestId('btn-save-library').click();

    const cards = page.getByTestId('saved-worlds-section').getByTestId('saved-world-card');
    await expect(cards).toHaveCount(1);
    await assertMinTouchTarget(cards.first().getByTestId('saved-world-open'), 'iPad Open');
    await assertMinTouchTarget(cards.first().getByTestId('saved-world-rename'), 'iPad Rename');
    await assertMinTouchTarget(cards.first().getByTestId('saved-world-duplicate'), 'iPad Duplicate');
    await assertMinTouchTarget(cards.first().getByTestId('saved-world-delete'), 'iPad Delete');

    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave7-ipad-saved-worlds-de.png'),
      fullPage: false,
    });

    // Reload & verify persistence on iPad
    await page.reload({ waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);
    await expect(cards).toHaveCount(1);

    // Switch to Print Sheet (Druckbogen) & inspect Fertige Ansicht preview card
    await page.getByTestId('tab-print').click();
    const previewCard = page.getByTestId('print-3d-preview-card');
    await expect(previewCard).toBeVisible();
    await expect(previewCard).toContainText('Fertige Ansicht');
    await page.waitForFunction(() => {
      const img = document.querySelector('[data-testid="print-3d-preview-img"]') as HTMLImageElement | null;
      return Boolean(img && img.src.startsWith('data:image/jpeg;base64,') && img.naturalWidth > 0);
    });
    await expect(page.getByTestId('print-preview-container').locator('svg').first()).toBeVisible();

    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave7-ipad-print-preview-de.png'),
      fullPage: false,
    });

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-pdf').click(),
    ]);
    const pdfBytes = await readFile((await download.path())!);
    const pdfText = bytesToLatin1(pdfBytes);
    expect(pdfText).toContain('/Subtype /Image');
    expect(pdfText).toContain('/Filter /DCTDecode');
    expect(pdfText).toContain('Fertige Ansicht');

    assertCleanRuntime(tracker);
  });

  test('Graceful localStorage fallback when IndexedDB is unavailable (Safari Private Browsing simulation)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => {
      Object.defineProperty(window, 'indexedDB', {
        configurable: true,
        get() {
          throw new DOMException('IndexedDB blocked in private mode', 'SecurityError');
        },
      });
    });

    const tracker = attachRuntimeTracker(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);

    await page.getByTestId('world-card-coral-reef').click();
    await page.getByTestId('btn-save-library').click();

    const cards = page.getByTestId('saved-worlds-section').getByTestId('saved-world-card');
    await expect(cards).toHaveCount(1);

    await page.reload({ waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);
    await expect(cards).toHaveCount(1);

    assertCleanRuntime(tracker);
  });

  test('IDB write-quota fallback persists across reload, 48-char duplicate keeps (Copy), and Book PDF embeds 3D preview', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript(() => {
      IDBObjectStore.prototype.put = function () {
        throw new DOMException('Simulated IDB quota exceeded', 'QuotaExceededError');
      };
    });

    const tracker = attachRuntimeTracker(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);

    // 1. Save with failing IDB put() -> falls back to localStorage and survives reload
    await page.getByTestId('btn-save-library').click();
    const savedSection = page.getByTestId('saved-worlds-section');
    const cards = savedSection.getByTestId('saved-world-card');
    await expect(cards).toHaveCount(1);

    await page.reload({ waitUntil: 'networkidle' });
    await waitForWebGlCanvasReady(page);
    await expect(cards).toHaveCount(1);

    // 2. Rename to 48-char title and duplicate -> "(Copy)" suffix must remain intact
    const maxTitle = 'A'.repeat(48);
    await cards.first().getByTestId('saved-world-rename').click();
    await savedSection.getByTestId('saved-world-rename-input').fill(maxTitle);
    await savedSection.getByTestId('saved-world-rename-confirm').click();
    await expect(cards.first().getByTestId('saved-world-title')).toHaveText(maxTitle);

    await cards.first().getByTestId('saved-world-duplicate').click();
    await expect(cards).toHaveCount(2);
    const dupTitle = await cards.first().getByTestId('saved-world-title').textContent();
    expect(dupTitle?.endsWith('(Copy)')).toBe(true);
    expect(dupTitle).not.toBe(maxTitle);

    // 3. Launch Pop-Up Book, switch to Print Sheet, switch spread, and download Book PDF with 3D preview
    await page.getByTestId('btn-winter-book').click();
    await page.waitForTimeout(200);
    await page.getByTestId('tab-print').click();
    await page.waitForFunction(() => {
      const img = document.querySelector('[data-testid="print-3d-preview-img"]') as HTMLImageElement | null;
      return Boolean(img && img.src.startsWith('data:image/jpeg;base64,') && img.naturalWidth > 0);
    });

    const [bookDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-book-pdf').click(),
    ]);
    const bookPdfText = bytesToLatin1(await readFile((await bookDl.path())!));
    expect(bookPdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(bookPdfText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(bookPdfText).toContain('/Subtype /Image');
    expect(bookPdfText).toContain('/Filter /DCTDecode');
    expect(bookPdfText).toContain('/Im1 Do');

    assertCleanRuntime(tracker);
  });
});
