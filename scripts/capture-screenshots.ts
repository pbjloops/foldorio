import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const ARTIFACT_DIR =
  '/Users/manuelmoepert/.gemini/antigravity/brain/cf043152-1eb5-4f23-bb21-63d2b43a42fa';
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

  try {
    // 1. Desktop 1280x800 sequence
    const desktopCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await desktopCtx.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`desktop console: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`desktop pageerror: ${err.message}`));

    await page.goto(BASE_URL);
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
    await page.waitForTimeout(450);

    // Storybook Castle 90 deg (Color)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-castle-90-color.png') });

    // Woodland Camp 90 deg (Color)
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-woodland-camp').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-woodland-90-color.png') });

    // Ocean Island 90 deg (Color)
    await page.getByTestId('world-card-ocean-island').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-ocean-90-color.png') });

    // Switch back to Storybook Castle for fold, B&W, Print Sheet & Craft Pro shots
    await page.getByTestId('world-card-storybook-castle').click();
    await page.waitForTimeout(350);

    // Half-folded ~45 deg
    const slider = page.getByTestId('fold-slider');
    await slider.fill('45');
    await slider.dispatchEvent('input');
    await slider.dispatchEvent('change');
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-castle-45-fold.png') });

    // Closed flat 0 deg
    await page.getByTestId('fold-chip-0').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-castle-0-closed.png') });

    // Back to 90 deg & Print Sheet (Color)
    await page.getByTestId('fold-chip-90').click();
    await page.waitForTimeout(250);
    await page.getByTestId('tab-print').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-castle-color-print.png') });

    // B&W Coloring-Page Print Sheet
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-castle-bw-print.png') });

    // B&W Coloring-Page 3D Stage
    await page.getByTestId('tab-build').click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-castle-bw-stage.png') });

    // Restore Color mode + open Craft Pro drawer + enable fold lines overlay
    await page.getByTestId('tab-print').click();
    await page.getByTestId('print-mode-color').click();
    await page.getByTestId('tab-build').click();
    await page.getByTestId('btn-craft-pro').click();
    await page.waitForTimeout(250);
    await page.getByTestId('craft-pro-toggle-folds').click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-craft-pro-open.png') });

    await desktopCtx.close();

    // 2. iPad Landscape 1024x768 sequence
    const ipadCtx = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
    });
    const ipadPage = await ipadCtx.newPage();
    ipadPage.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`ipad console: ${msg.text()}`);
    });
    ipadPage.on('pageerror', (err) => errors.push(`ipad pageerror: ${err.message}`));

    await ipadPage.goto(BASE_URL);
    await ipadPage.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
    await ipadPage.waitForTimeout(450);
    await ipadPage.screenshot({ path: path.join(ARTIFACT_DIR, 'ipad-castle-90-color.png') });

    await ipadPage.getByTestId('tab-print').click();
    await ipadPage.waitForTimeout(350);
    await ipadPage.screenshot({ path: path.join(ARTIFACT_DIR, 'ipad-castle-color-print.png') });

    await ipadCtx.close();
  } finally {
    await browser.close();
    server.stop();
  }

  if (errors.length > 0) {
    console.error('Errors during screenshot capture:\n' + errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Captured 11 screenshots cleanly in ${ARTIFACT_DIR}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
