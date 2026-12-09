import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const ARTIFACT_DIR =
  process.env.FOLDORIO_SCREENSHOT_DIR ??
  '/Users/manuelmoepert/.gemini/antigravity/brain/54817eeb-e0be-4b4d-b10f-3e7bfb1cf799';
const BASE_URL = 'http://127.0.0.1:5175';

const SWIFTSHADER_WEBGL_ARGS = [
  '--use-gl=angle',
  '--use-angle=swiftshader',
  '--enable-webgl',
  '--ignore-gpu-blocklist',
];

async function isServerUp(): Promise<boolean> {
  try {
    const res = await fetch(BASE_URL);
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureServer(): Promise<{ stop: () => void }> {
  if (await isServerUp()) {
    return { stop: () => {} };
  }
  const child = spawn('npm', ['run', 'dev'], {
    stdio: 'ignore',
    detached: false,
  });
  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    if (await isServerUp()) {
      return {
        stop: () => {
          child.kill('SIGTERM');
        },
      };
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  child.kill('SIGTERM');
  throw new Error('Timed out waiting for Vite dev server on 127.0.0.1:5175');
}

async function main(): Promise<void> {
  await mkdir(ARTIFACT_DIR, { recursive: true });
  const server = await ensureServer();
  const browser = await chromium.launch({ args: SWIFTSHADER_WEBGL_ARGS });

  const errors: string[] = [];
  const captured: string[] = [];

  try {
    // 1. Desktop 1280x800 Wave 4 Winter Update captures
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await desktopCtx.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`desktop console: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`desktop pageerror: ${err.message}`));
    page.on('request', (req) => {
      const url = req.url();
      if (
        !url.startsWith('http://127.0.0.1:5175') &&
        !url.startsWith('data:') &&
        !url.startsWith('blob:')
      ) {
        errors.push(`desktop external request: ${url}`);
      }
    });

    await page.goto(BASE_URL);
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
    await page.waitForTimeout(450);

    // Snowy Storybook Castle (with snowfall toggled on)
    const snowBtn = page.getByTestId('btn-toggle-snow');
    if ((await snowBtn.getAttribute('aria-pressed')) !== 'true') {
      await snowBtn.click();
    }
    await page.waitForTimeout(700);
    const desktopSnowyCastle = path.join(ARTIFACT_DIR, 'desktop-storybook-castle-snow.png');
    await page.screenshot({ path: desktopSnowyCastle });
    captured.push(desktopSnowyCastle);

    // Snowy Alpine Village (with snowfall active, desktop)
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-winter-village').click();
    await page.waitForTimeout(700);
    const desktopWinterVillage = path.join(ARTIFACT_DIR, 'desktop-winter-village-snow.png');
    await page.screenshot({ path: desktopWinterVillage });
    captured.push(desktopWinterVillage);

    // Arctic Ice Cove (with snowfall active, desktop)
    await page.getByTestId('world-card-arctic-cove').click();
    await page.waitForTimeout(700);
    const desktopArcticCove = path.join(ARTIFACT_DIR, 'desktop-arctic-cove-snow.png');
    await page.screenshot({ path: desktopArcticCove });
    captured.push(desktopArcticCove);

    // 1-tap Winter Story Book -> Print Sheet (Color & B&W, desktop)
    await page.getByTestId('btn-winter-book').click();
    await page.getByTestId('book-spread-bar').waitFor({ state: 'visible' });
    await page.waitForTimeout(350);

    await page.getByTestId('tab-print').click();
    await page.getByTestId('print-sheet-view').waitFor({ state: 'visible' });
    await page.waitForTimeout(400);
    const desktopWinterBookPrintColor = path.join(
      ARTIFACT_DIR,
      'desktop-winter-book-print-color.png',
    );
    await page.screenshot({ path: desktopWinterBookPrintColor });
    captured.push(desktopWinterBookPrintColor);

    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(400);
    const desktopWinterBookPrintBw = path.join(ARTIFACT_DIR, 'desktop-winter-book-print-bw.png');
    await page.screenshot({ path: desktopWinterBookPrintBw });
    captured.push(desktopWinterBookPrintBw);

    await desktopCtx.close();

    // 2. iPad Landscape 1024x768 Wave 4 Winter Update captures
    const ipadCtx = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
    });
    const ipadPage = await ipadCtx.newPage();
    ipadPage.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`ipad console: ${msg.text()}`);
    });
    ipadPage.on('pageerror', (err) => errors.push(`ipad pageerror: ${err.message}`));
    ipadPage.on('request', (req) => {
      const url = req.url();
      if (
        !url.startsWith('http://127.0.0.1:5175') &&
        !url.startsWith('data:') &&
        !url.startsWith('blob:')
      ) {
        errors.push(`ipad external request: ${url}`);
      }
    });

    await ipadPage.goto(BASE_URL);
    await ipadPage.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
    await ipadPage.waitForTimeout(450);

    // iPad Snowy Alpine Village (with snowfall active)
    await ipadPage.getByTestId('palette-tab-worlds').click();
    await ipadPage.getByTestId('world-card-winter-village').click();
    await ipadPage.waitForTimeout(700);
    const ipadWinterVillage = path.join(ARTIFACT_DIR, 'ipad-winter-village-snow.png');
    await ipadPage.screenshot({ path: ipadWinterVillage });
    captured.push(ipadWinterVillage);

    // iPad Arctic Ice Cove (with snowfall active)
    await ipadPage.getByTestId('world-card-arctic-cove').click();
    await ipadPage.waitForTimeout(700);
    const ipadArcticCove = path.join(ARTIFACT_DIR, 'ipad-arctic-cove-snow.png');
    await ipadPage.screenshot({ path: ipadArcticCove });
    captured.push(ipadArcticCove);

    await ipadCtx.close();
  } finally {
    await browser.close();
    server.stop();
  }

  if (errors.length > 0) {
    console.error('Errors during screenshot capture:\n' + errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Captured ${captured.length} Wave 4 Winter screenshots cleanly in ${ARTIFACT_DIR}`);
    for (const file of captured) {
      console.log(`  - ${file}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
