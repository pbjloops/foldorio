import { readFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';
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
      throw new Error('Expected HTMLCanvasElement');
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
      img.onerror = () => reject(new Error('Failed to decode canvas PNG'));
      img.src = dataUrl;
    });
  });
}

function crc32(buf: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    crc ^= buf[i]!;
    for (let b = 0; b < 8; b += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const len = data.length;
  out[0] = (len >>> 24) & 0xff;
  out[1] = (len >>> 16) & 0xff;
  out[2] = (len >>> 8) & 0xff;
  out[3] = len & 0xff;
  for (let i = 0; i < 4; i += 1) {
    out[4 + i] = type.charCodeAt(i);
  }
  out.set(data, 8);
  const crcVal = crc32(out.subarray(4, 8 + data.length));
  out[8 + data.length] = (crcVal >>> 24) & 0xff;
  out[9 + data.length] = (crcVal >>> 16) & 0xff;
  out[10 + data.length] = (crcVal >>> 8) & 0xff;
  out[11 + data.length] = crcVal & 0xff;
  return out;
}

/**
 * Builds a crisp synthetic 64x64 RGBA PNG in memory (white background + terracotta/blue rocket house).
 */
function createSyntheticRocketPngBuffer(): Buffer {
  const width = 64;
  const height = 64;
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = new Uint8Array(13);
  ihdr[0] = (width >>> 24) & 0xff;
  ihdr[1] = (width >>> 16) & 0xff;
  ihdr[2] = (width >>> 8) & 0xff;
  ihdr[3] = width & 0xff;
  ihdr[4] = (height >>> 24) & 0xff;
  ihdr[5] = (height >>> 16) & 0xff;
  ihdr[6] = (height >>> 8) & 0xff;
  ihdr[7] = height & 0xff;
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA

  const stride = width * 4;
  const raw = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0; // Filter None
    for (let x = 0; x < width; x += 1) {
      const p = rowOff + 1 + x * 4;
      const inBody = x >= 18 && x <= 46 && y >= 26 && y <= 56;
      const roofHalf = Math.max(0, Math.round(((y - 10) / 16) * 16));
      const inRoof = y >= 10 && y < 26 && Math.abs(x - 32) <= roofHalf;
      const inWindow = (x - 32) * (x - 32) + (y - 38) * (y - 38) <= 36;

      if (inWindow) {
        // Harbor blue window
        raw[p] = 75;
        raw[p + 1] = 152;
        raw[p + 2] = 184;
        raw[p + 3] = 255;
      } else if (inRoof) {
        // Terracotta roof
        raw[p] = 217;
        raw[p + 1] = 93;
        raw[p + 2] = 71;
        raw[p + 3] = 255;
      } else if (inBody) {
        // Warm cream wall
        raw[p] = 232;
        raw[p + 1] = 196;
        raw[p + 2] = 116;
        raw[p + 3] = 255;
      } else {
        // Clean white backdrop for auto-trim flood fill
        raw[p] = 255;
        raw[p + 1] = 255;
        raw[p + 2] = 255;
        raw[p + 3] = 255;
      }
    }
  }

  const ihdrChunk = makePngChunk('IHDR', ihdr);
  const idatChunk = makePngChunk('IDAT', deflateSync(raw));
  const iendChunk = makePngChunk('IEND', new Uint8Array(0));
  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

async function drawSampleCharacterOnPad(page: Page): Promise<void> {
  const pad = page.getByTestId('draw-canvas');
  const box = await pad.boundingBox();
  expect(box).not.toBeNull();
  if (!box) {
    throw new Error('Draw canvas bounding box missing');
  }

  const cx = box.x + box.width * 0.5;
  const cy = box.y + box.height * 0.5;

  // Draw head/torso contour
  await page.mouse.move(cx - 24, cy - 50);
  await page.mouse.down();
  await page.mouse.move(cx + 24, cy - 50, { steps: 6 });
  await page.mouse.move(cx + 34, cy + 60, { steps: 8 });
  await page.mouse.move(cx - 34, cy + 60, { steps: 6 });
  await page.mouse.move(cx - 24, cy - 50, { steps: 8 });
  await page.mouse.up();

  // Pick terracotta swatch and draw a cheerful cape/stripe
  const swatches = page.locator('.f-draw-swatch');
  await swatches.nth(1).click();
  await page.mouse.move(cx - 48, cy + 5);
  await page.mouse.down();
  await page.mouse.move(cx + 48, cy + 5, { steps: 8 });
  await page.mouse.up();

  await expect(page.getByTestId('draw-undo-stroke')).toBeEnabled();
}

test.describe('Foldorio Wave 2 Studio E2E', () => {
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

  test('Draw-Your-Own Cutout -> B&W preview -> 3D stage -> Print Sheet PDF 1.4', async ({
    page,
  }) => {
    await page.getByTestId('palette-tab-characters').click();
    await page.getByTestId('btn-draw-cutout').click();

    const drawModal = page.getByTestId('draw-modal');
    await expect(drawModal).toBeVisible();

    await page.getByTestId('draw-name-input').fill('Star Hero');
    await drawSampleCharacterOnPad(page);

    // Toggle Color <-> B&W preview cleanly
    const bwBtn = page.getByTestId('draw-preview-bw');
    await bwBtn.click();
    await expect(bwBtn).toHaveClass(/is-active/);
    const bwStats = await sampleCanvasStats(page.getByTestId('draw-canvas'));
    expect(bwStats.uniqueSampleColors).toBeGreaterThanOrEqual(2);
    await bwBtn.click();
    await expect(bwBtn).not.toHaveClass(/is-active/);

    // Verify Standee vs Pop-Up toggle works, then commit as Standee
    await page.getByTestId('draw-target-popup').click();
    await expect(page.getByTestId('draw-target-popup')).toHaveClass(/is-active/);
    await page.getByTestId('draw-target-standee').click();
    await expect(page.getByTestId('draw-target-standee')).toHaveClass(/is-active/);

    await page.getByTestId('draw-submit').click();
    await expect(drawModal).toBeHidden();

    // Verify custom standee exists in shelf & 3D scene and is verified valid
    await expect(page.locator('[data-testid^="custom-asset-card-"]')).toHaveCount(1);
    const sceneInfo = await page.evaluate(() => {
      const dbg = window.__FOLDORIO_DEBUG__;
      if (!dbg) throw new Error('Missing __FOLDORIO_DEBUG__');
      const doc = dbg.getDocument();
      const report = dbg.getVerificationReport();
      return {
        customAssetCount: doc.customAssets?.length ?? 0,
        customStandees: doc.standees.filter((s) => s.source === 'custom').length,
        valid: report.valid,
      };
    });
    expect(sceneInfo.customAssetCount).toBe(1);
    expect(sceneInfo.customStandees).toBe(1);
    expect(sceneInfo.valid).toBe(true);

    await page.waitForTimeout(250);
    const stageStats = await sampleCanvasStats(
      page.locator('[data-testid="stage-viewport"] canvas'),
    );
    expect(stageStats.uniqueSampleColors).toBeGreaterThan(8);

    // Switch to Print Sheet and download PDF with 50 mm calibration ruler
    await page.getByTestId('tab-print').click();
    const svgLocator = page.locator('[data-testid="print-preview-container"] svg').first();
    await expect(svgLocator).toBeVisible();
    const allSheetsMarkup = await page.getByTestId('print-preview-container').innerHTML();
    expect(allSheetsMarkup).toContain('data-custom-asset=');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-pdf').click(),
    ]);

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    if (downloadPath) {
      const pdfBytes = await readFile(downloadPath);
      const pdfText = pdfBytes.toString('latin1');
      expect(pdfBytes.byteLength).toBeGreaterThan(2000);
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('%%EOF');
      expect(pdfText).toContain('141.7323');
      expect(pdfText).toContain('/Subtype /Image');
    }
  });

  test('Photo Cutout synthetic PNG upload -> Color & B&W parity -> 3D stage & Print Sheet', async ({
    page,
  }) => {
    const pngBuffer = createSyntheticRocketPngBuffer();

    // Start from Blank Stage so the custom pop-up prop fits cleanly on 1 sheet
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-blank').click();
    await page.waitForTimeout(150);

    await page.getByTestId('palette-tab-buildings').click();
    await page.getByTestId('btn-upload-cutout').click();

    const photoModal = page.getByTestId('photo-modal');
    await expect(photoModal).toBeVisible();

    await page.getByTestId('photo-file-input').setInputFiles({
      name: 'rocket-house.png',
      mimeType: 'image/png',
      buffer: pngBuffer,
    });

    await expect(page.getByTestId('photo-submit')).toBeEnabled({ timeout: 5000 });
    await page.getByTestId('photo-target-popup').click();
    await page.getByTestId('photo-frame-arch').click();
    await page.waitForTimeout(200);

    const photoPreviewCanvas = photoModal.locator('canvas');
    const colorPreviewStats = await sampleCanvasStats(photoPreviewCanvas);
    expect(colorPreviewStats.uniqueSampleColors).toBeGreaterThan(4);

    // Toggle B&W preview and confirm parity
    await page.getByTestId('photo-preview-bw').click();
    await page.waitForTimeout(200);
    const bwPreviewStats = await sampleCanvasStats(photoPreviewCanvas);
    expect(bwPreviewStats.uniqueSampleColors).toBeGreaterThanOrEqual(2);

    await page.getByTestId('photo-preview-bw').click();
    await page.waitForTimeout(150);

    await page.getByTestId('photo-submit').click();
    await expect(photoModal).toBeHidden();

    // Verify custom pop-up object placed on 3D stage
    const placedInfo = await page.evaluate(() => {
      const dbg = window.__FOLDORIO_DEBUG__!;
      const doc = dbg.getDocument();
      return {
        customObjects: doc.objects.filter((o) => o.source === 'custom').length,
        valid: dbg.getVerificationReport().valid,
      };
    });
    expect(placedInfo.customObjects).toBe(1);
    expect(placedInfo.valid).toBe(true);

    // Verify Print Sheet Color & B&W + 3D Stage B&W render cleanly
    await page.getByTestId('tab-print').click();
    const svgLocator = page.locator('[data-testid="print-preview-container"] svg').first();
    await expect(svgLocator).toBeVisible();
    const colorSvg = await svgLocator.evaluate((el) => el.outerHTML);
    expect(colorSvg).toContain('data-custom-asset=');

    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(200);
    const bwSvg = await svgLocator.evaluate((el) => el.outerHTML);
    expect(bwSvg).toContain('data-custom-asset=');
    expect(bwSvg).not.toEqual(colorSvg);

    await page.getByTestId('tab-build').click();
    await page.waitForTimeout(250);
    const bwStageStats = await sampleCanvasStats(
      page.locator('[data-testid="stage-viewport"] canvas'),
    );
    expect(bwStageStats.uniqueSampleColors).toBeGreaterThan(6);
  });

  test('Surface Texture Stamps (0 Cuts) place cleanly and keep 1-Sheet budget', async ({
    page,
  }) => {
    await page.getByTestId('palette-tab-decor').click();
    const stampsSection = page.getByTestId('stamps-section');
    await expect(stampsSection).toBeVisible();

    // Filter controls
    await page.getByTestId('stamps-filter-floor').click();
    await expect(page.getByTestId('stamp-card-stamp-flowers')).toBeVisible();
    await expect(page.getByTestId('stamp-card-stamp-stars')).toBeHidden();

    await page.getByTestId('stamps-filter-backdrop').click();
    await expect(page.getByTestId('stamp-card-stamp-stars')).toBeVisible();
    await expect(page.getByTestId('stamp-card-stamp-flowers')).toBeHidden();

    await page.getByTestId('stamps-filter-all').click();
    await expect(page.getByTestId('stamp-card-stamp-flowers')).toBeVisible();
    await expect(page.getByTestId('stamp-card-stamp-stars')).toBeVisible();

    // Place a floor stamp via Tap-to-Place
    await page.getByTestId('stamp-card-stamp-flowers').click();
    await page.waitForTimeout(100);
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    if (!box) {
      throw new Error('Stage canvas bounding box missing');
    }

    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.55);
    await page.waitForTimeout(200);

    // Place a backdrop stamp as well
    await page.getByTestId('stamp-card-stamp-stars').click();
    await page.waitForTimeout(100);
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.55);
    await page.waitForTimeout(250);

    const stampCheck = await page.evaluate(() => {
      const dbg = window.__FOLDORIO_DEBUG__!;
      const doc = dbg.getDocument();
      return {
        decalIds: doc.decals.map((d) => d.recipeId),
        sheets: dbg.getSheetCount(),
        valid: dbg.getVerificationReport().valid,
      };
    });
    expect(stampCheck.decalIds).toContain('stamp-flowers');
    expect(stampCheck.decalIds).toContain('stamp-stars');
    expect(stampCheck.sheets).toBe(1);
    expect(stampCheck.valid).toBe(true);

    const budgetText = await page.getByTestId('budget-pill').innerText();
    expect(budgetText).toMatch(/1\s+(Sheet|Bogen)/i);
  });

  test('Classroom Pack Batch PDF generates Teacher Summary + Class Copies and bundles student .foldorio.json files', async ({
    page,
  }) => {
    // Prepare 2 distinct student .foldorio.json documents from the live document
    const [studentMayaJson, studentLiamJson] = await page.evaluate(() => {
      const doc = window.__FOLDORIO_DEBUG__!.getDocument();
      const maya = {
        ...doc,
        id: 'student-maya-castle',
        title: 'Maya Castle',
        caption: {
          title: 'Maya Castle',
          author: 'Maya Lin',
          placement: 'front-apron',
          style: 'ribbon',
        },
      };
      const liam = {
        ...doc,
        id: 'student-liam-castle',
        title: 'Liam Keep',
        caption: {
          title: 'Liam Keep',
          author: 'Liam Novak',
          placement: 'front-apron',
          style: 'ribbon',
        },
      };
      return [JSON.stringify(maya), JSON.stringify(liam)];
    });

    await page.getByTestId('tab-print').click();
    await page.getByTestId('btn-open-batch-modal').click();

    const batchModal = page.getByTestId('batch-modal');
    await expect(batchModal).toBeVisible();

    // Mode 1: Class Copies (4 cut-out copies + 0 fold-guides + 1 Teacher Summary = 5 pages)
    await page.getByTestId('batch-class-input').fill('Room 4B');
    await page.getByTestId('batch-teacher-input').fill('Ms. Rivera');
    await page.getByTestId('batch-cutout-copies').fill('4');
    await page.getByTestId('batch-fold-guide-copies').fill('0');
    await expect(page.getByTestId('batch-stats')).toContainText('5');

    const [copiesDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('batch-download-pdf').click(),
    ]);
    const copiesPath = await copiesDownload.path();
    expect(copiesPath).toBeTruthy();
    if (copiesPath) {
      const pdfBytes = await readFile(copiesPath);
      const pdfText = pdfBytes.toString('latin1');
      expect(pdfBytes.byteLength).toBeGreaterThan(3000);
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('%%EOF');
      expect(pdfText).toContain('/Count 5 >>');
      expect(pdfText).toContain('Teacher Prep Sheet');
      expect(pdfText).toContain('Room 4B');
      expect(pdfText).toContain('Ms. Rivera');
      expect(pdfText).toContain('141.7323');
    }

    // Mode 2: Bundle 2 student .foldorio.json files (1 Teacher Summary + 2 fold-guides + 2 student sheets = 5 pages)
    await page.getByTestId('btn-open-batch-modal').click();
    await expect(batchModal).toBeVisible();
    await page.getByTestId('batch-mode-bundle').click();

    await page.getByTestId('batch-files-input').setInputFiles([
      {
        name: 'maya.foldorio.json',
        mimeType: 'application/json',
        buffer: Buffer.from(studentMayaJson, 'utf-8'),
      },
      {
        name: 'liam.foldorio.json',
        mimeType: 'application/json',
        buffer: Buffer.from(studentLiamJson, 'utf-8'),
      },
    ]);

    await expect(page.locator('.f-batch-roster-row')).toHaveCount(2);
    await expect(page.getByTestId('batch-stats')).toContainText('5');

    const [bundleDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('batch-download-pdf').click(),
    ]);
    const bundlePath = await bundleDownload.path();
    expect(bundlePath).toBeTruthy();
    if (bundlePath) {
      const pdfBytes = await readFile(bundlePath);
      const pdfText = pdfBytes.toString('latin1');
      expect(pdfBytes.byteLength).toBeGreaterThan(3000);
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('%%EOF');
      expect(pdfText).toContain('/Count 5 >>');
      expect(pdfText).toContain('Teacher Prep Sheet');
      expect(pdfText).toContain('Maya Lin');
      expect(pdfText).toContain('Liam Novak');
      expect(pdfText).toContain('141.7323');
    }
  });

  test('serves offline PWA manifest, service worker, and local icons with zero external requests', async ({
    page,
  }) => {
    const externalRequests: string[] = [];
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

    await page.goto('/');
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });

    expect(externalRequests, 'Must make zero external network requests').toEqual([]);

    const manifestRes = await page.request.get('/manifest.webmanifest');
    expect(manifestRes.status()).toBe(200);
    const manifestJson = (await manifestRes.json()) as {
      name: string;
      icons: Array<{ src: string }>;
    };
    expect(manifestJson.name).toContain('Foldorio');
    expect(manifestJson.icons.length).toBeGreaterThanOrEqual(3);

    const swRes = await page.request.get('/sw.js');
    expect(swRes.status()).toBe(200);
    const swText = await swRes.text();
    expect(swText).toContain('foldorio-offline');

    for (const iconPath of ['/icons/icon.svg', '/icons/icon-192.png', '/icons/icon-512.png']) {
      const iconRes = await page.request.get(iconPath);
      expect(iconRes.status(), `Expected HTTP 200 for ${iconPath}`).toBe(200);
      const body = await iconRes.body();
      expect(body.byteLength).toBeGreaterThan(100);
    }
  });
});
