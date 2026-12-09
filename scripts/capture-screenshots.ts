import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright';

const ARTIFACT_DIR =
  process.env.FOLDORIO_SCREENSHOT_DIR ??
  '/Users/manuelmoepert/.gemini/antigravity/brain/b2a37092-a1e4-4ced-a89a-c8693b8d9d7b';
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
    // 1. Desktop 1280x800 Wave 3 captures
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

    // Space Station 90 deg (Color)
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-space-station').click();
    await page.waitForTimeout(450);
    const desktopSpace = path.join(ARTIFACT_DIR, 'desktop-space-station-90-color.png');
    await page.screenshot({ path: desktopSpace });
    captured.push(desktopSpace);

    // Dino Valley 90 deg (Color)
    await page.getByTestId('world-card-dino-valley').click();
    await page.waitForTimeout(450);
    const desktopDino = path.join(ARTIFACT_DIR, 'desktop-dino-valley-90-color.png');
    await page.screenshot({ path: desktopDino });
    captured.push(desktopDino);

    // Coral Reef 90 deg (Color)
    await page.getByTestId('world-card-coral-reef').click();
    await page.waitForTimeout(450);
    const desktopReef = path.join(ARTIFACT_DIR, 'desktop-coral-reef-90-color.png');
    await page.screenshot({ path: desktopReef });
    captured.push(desktopReef);

    // Offline QR Share Modal (showing Coral Reef QR code)
    await page.getByTestId('btn-share-world').click();
    await page.getByTestId('share-modal').waitFor({ state: 'visible' });
    await page.waitForTimeout(300);
    const desktopShare = path.join(ARTIFACT_DIR, 'desktop-share-qr-modal.png');
    await page.screenshot({ path: desktopShare });
    captured.push(desktopShare);
    await page.getByTestId('btn-share-close').click();
    await page.waitForTimeout(200);

    // 3-Spread Pop-Up Book (Build World): switch to Space Station, turn into Book, add 3rd spread, flip to middle spread (index 1) so both left & right stacked book leaves show cleanly
    await page.getByTestId('world-card-space-station').click();
    await page.waitForTimeout(300);
    await page.getByTestId('btn-turn-into-book').click();
    await page.getByTestId('book-spread-bar').waitFor({ state: 'visible' });
    await page.getByTestId('btn-book-add-spread').click();
    await page.waitForTimeout(250);
    await page.getByTestId('book-spread-tab-1').click();
    await page.waitForTimeout(400);
    const desktopBookBuild = path.join(ARTIFACT_DIR, 'desktop-book-3spread-build.png');
    await page.screenshot({ path: desktopBookBuild });
    captured.push(desktopBookBuild);

    // 3-Spread Pop-Up Book (Print Sheet — Color)
    await page.getByTestId('tab-print').click();
    await page.waitForTimeout(350);
    const desktopBookPrint = path.join(ARTIFACT_DIR, 'desktop-book-3spread-print.png');
    await page.screenshot({ path: desktopBookPrint });
    captured.push(desktopBookPrint);

    // 3-Spread Pop-Up Book (Print Sheet — B&W Coloring-Page parity)
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(350);
    const desktopBookPrintBw = path.join(ARTIFACT_DIR, 'desktop-book-3spread-print-bw.png');
    await page.screenshot({ path: desktopBookPrintBw });
    captured.push(desktopBookPrintBw);

    await desktopCtx.close();

    // 2. iPad Landscape 1024x768 Wave 3 captures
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

    // iPad Space Station starter world
    await ipadPage.getByTestId('palette-tab-worlds').click();
    await ipadPage.getByTestId('world-card-space-station').click();
    await ipadPage.waitForTimeout(450);
    const ipadSpace = path.join(ARTIFACT_DIR, 'ipad-space-station-90-color.png');
    await ipadPage.screenshot({ path: ipadSpace });
    captured.push(ipadSpace);

    // iPad Offline QR Share Modal
    await ipadPage.getByTestId('btn-share-world').click();
    await ipadPage.getByTestId('share-modal').waitFor({ state: 'visible' });
    await ipadPage.waitForTimeout(300);
    const ipadShare = path.join(ARTIFACT_DIR, 'ipad-share-qr-modal.png');
    await ipadPage.screenshot({ path: ipadShare });
    captured.push(ipadShare);
    await ipadPage.getByTestId('btn-share-close').click();
    await ipadPage.waitForTimeout(200);

    // iPad 3-Spread Pop-Up Book (Build World)
    await ipadPage.getByTestId('btn-turn-into-book').click();
    await ipadPage.getByTestId('book-spread-bar').waitFor({ state: 'visible' });
    await ipadPage.getByTestId('btn-book-add-spread').click();
    await ipadPage.waitForTimeout(250);
    await ipadPage.getByTestId('book-spread-tab-1').click();
    await ipadPage.waitForTimeout(400);
    const ipadBookBuild = path.join(ARTIFACT_DIR, 'ipad-book-3spread-build.png');
    await ipadPage.screenshot({ path: ipadBookBuild });
    captured.push(ipadBookBuild);

    // iPad 3-Spread Pop-Up Book (Print Sheet)
    await ipadPage.getByTestId('tab-print').click();
    await ipadPage.waitForTimeout(350);
    const ipadBookPrint = path.join(ARTIFACT_DIR, 'ipad-book-3spread-print.png');
    await ipadPage.screenshot({ path: ipadBookPrint });
    captured.push(ipadBookPrint);

    await ipadCtx.close();
  } finally {
    await browser.close();
    server.stop();
  }

  if (errors.length > 0) {
    console.error('Errors during screenshot capture:\n' + errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Captured ${captured.length} Wave 3 screenshots cleanly in ${ARTIFACT_DIR}`);
    for (const file of captured) {
      console.log(`  - ${file}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
