import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { deflateSync } from 'node:zlib';
import { chromium, type Page } from 'playwright';

const ARTIFACT_DIR =
  '/Users/manuelmoepert/.gemini/antigravity/brain/4f176747-63ee-482e-a727-ce18c322f449';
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

function createSyntheticRocketPngBuffer(): Buffer {
  const width = 64;
  const height = 64;
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = new Uint8Array(13);
  ihdr[0] = 0;
  ihdr[1] = 0;
  ihdr[2] = 0;
  ihdr[3] = width;
  ihdr[4] = 0;
  ihdr[5] = 0;
  ihdr[6] = 0;
  ihdr[7] = height;
  ihdr[8] = 8;
  ihdr[9] = 6;

  const stride = width * 4;
  const raw = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y += 1) {
    const rowOff = y * (stride + 1);
    raw[rowOff] = 0;
    for (let x = 0; x < width; x += 1) {
      const p = rowOff + 1 + x * 4;
      const inBody = x >= 18 && x <= 46 && y >= 26 && y <= 56;
      const roofHalf = Math.max(0, Math.round(((y - 10) / 16) * 16));
      const inRoof = y >= 10 && y < 26 && Math.abs(x - 32) <= roofHalf;
      const inWindow = (x - 32) * (x - 32) + (y - 38) * (y - 38) <= 36;
      if (inWindow) {
        raw[p] = 75;
        raw[p + 1] = 152;
        raw[p + 2] = 184;
        raw[p + 3] = 255;
      } else if (inRoof) {
        raw[p] = 217;
        raw[p + 1] = 93;
        raw[p + 2] = 71;
        raw[p + 3] = 255;
      } else if (inBody) {
        raw[p] = 232;
        raw[p + 1] = 196;
        raw[p + 2] = 116;
        raw[p + 3] = 255;
      } else {
        raw[p] = 255;
        raw[p + 1] = 255;
        raw[p + 2] = 255;
        raw[p + 3] = 255;
      }
    }
  }
  return Buffer.concat([
    sig,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', deflateSync(raw)),
    makePngChunk('IEND', new Uint8Array(0)),
  ]);
}

async function drawHeroOnPad(page: Page): Promise<void> {
  const pad = page.getByTestId('draw-canvas');
  const box = await pad.boundingBox();
  if (!box) throw new Error('draw-canvas box missing');
  const cx = box.x + box.width * 0.5;
  const cy = box.y + box.height * 0.5;

  // Outline body & head in Ink
  await page.mouse.move(cx - 26, cy - 60);
  await page.mouse.down();
  await page.mouse.move(cx + 26, cy - 60, { steps: 6 });
  await page.mouse.move(cx + 38, cy + 70, { steps: 8 });
  await page.mouse.move(cx - 38, cy + 70, { steps: 6 });
  await page.mouse.move(cx - 26, cy - 60, { steps: 8 });
  await page.mouse.up();

  // Terracotta cape/crown accent
  const swatches = page.locator('.f-draw-swatch');
  await swatches.nth(1).click();
  await page.mouse.move(cx - 52, cy + 10);
  await page.mouse.down();
  await page.mouse.move(cx + 52, cy + 10, { steps: 8 });
  await page.mouse.up();

  // Marigold star/badge
  await swatches.nth(2).click();
  await page.mouse.move(cx - 12, cy - 18);
  await page.mouse.down();
  await page.mouse.move(cx + 12, cy - 18, { steps: 4 });
  await page.mouse.up();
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
    await page.waitForTimeout(400);

    // Start from Blank Stage so both custom standee, custom pop-up, and stamps fit on 1 sheet cleanly
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-blank').click();
    await page.waitForTimeout(200);

    // Screenshot 1: Draw-Your-Own pad with live smoothed contour
    await page.getByTestId('palette-tab-characters').click();
    await page.getByTestId('btn-draw-cutout').click();
    await page.getByTestId('draw-modal').waitFor({ state: 'visible' });
    await page.getByTestId('draw-name-input').fill('Star Hero');
    await drawHeroOnPad(page);
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-draw-cutout-pad.png') });

    // Submit drawn standee onto stage
    await page.getByTestId('draw-submit').click();
    await page.waitForTimeout(300);

    // Also upload synthetic photo pop-up prop
    await page.getByTestId('palette-tab-buildings').click();
    await page.getByTestId('btn-upload-cutout').click();
    await page.getByTestId('photo-modal').waitFor({ state: 'visible' });
    await page.getByTestId('photo-file-input').setInputFiles({
      name: 'rocket-house.png',
      mimeType: 'image/png',
      buffer: createSyntheticRocketPngBuffer(),
    });
    await page.getByTestId('photo-target-popup').click();
    await page.getByTestId('photo-frame-arch').click();
    await page.waitForTimeout(250);
    await page.getByTestId('photo-submit').click();
    await page.waitForTimeout(300);

    // Place surface texture stamps (floor + backdrop)
    await page.getByTestId('palette-tab-decor').click();
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const box = await canvas.boundingBox();
    if (!box) throw new Error('Stage box missing');

    await page.getByTestId('stamp-card-stamp-flowers').click();
    await page.waitForTimeout(100);
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.55);
    await page.waitForTimeout(200);
    // Drag placed floor stamp slightly left so it sits cleanly beside Star Hero
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.58);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.34, box.y + box.height * 0.62, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(200);

    await page.getByTestId('stamp-card-stamp-stars').click();
    await page.waitForTimeout(100);
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.55);
    await page.waitForTimeout(200);
    // Drag placed backdrop stamp slightly right onto open sky beside rocket-house
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.43);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.68, box.y + box.height * 0.40, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(450);

    // Screenshot 2: Custom standee/pop-up + surface stamps on 3D stage (Color mode)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-wave2-stage-color.png') });

    // Switch to Print Sheet (Color)
    await page.getByTestId('tab-print').click();
    await page.waitForTimeout(350);

    // Screenshot 3: Print Sheet with custom cutout piece
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-wave2-print-sheet.png') });

    // Toggle B&W Coloring-Page mode & capture B&W 3D Stage
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(250);
    await page.getByTestId('tab-build').click();
    await page.waitForTimeout(450);

    // Screenshot 4: Custom standee/pop-up + surface stamps on 3D stage (B&W mode)
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-wave2-stage-bw.png') });

    // Restore Color mode, go to Print Sheet, and open Classroom Batch Pack modal
    await page.getByTestId('tab-print').click();
    await page.getByTestId('print-mode-color').click();
    await page.getByTestId('btn-open-batch-modal').click();
    await page.getByTestId('batch-modal').waitFor({ state: 'visible' });
    await page.getByTestId('batch-class-input').fill('Room 4B');
    await page.getByTestId('batch-teacher-input').fill('Ms. Rivera');
    await page.getByTestId('batch-copies-input').fill('12');
    await page.waitForTimeout(250);

    // Screenshot 5: Classroom Batch Pack modal
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-batch-pack-modal.png') });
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
    await ipadPage.waitForTimeout(400);

    await ipadPage.getByTestId('palette-tab-characters').click();
    await ipadPage.waitForTimeout(250);

    // Screenshot 6: iPad 1024x768 main view with Draw/Photo CTA & 3D stage
    await ipadPage.screenshot({ path: path.join(ARTIFACT_DIR, 'ipad-wave2-stage-color.png') });

    // Screenshot 7: iPad 1024x768 Draw-Your-Own modal
    await ipadPage.getByTestId('btn-draw-cutout').click();
    await ipadPage.getByTestId('draw-modal').waitFor({ state: 'visible' });
    await drawHeroOnPad(ipadPage);
    await ipadPage.waitForTimeout(200);
    await ipadPage.screenshot({ path: path.join(ARTIFACT_DIR, 'ipad-draw-cutout-pad.png') });
    await ipadPage.getByTestId('draw-submit').click();
    await ipadPage.waitForTimeout(250);

    // Screenshot 8: iPad 1024x768 Classroom Batch Pack modal
    await ipadPage.getByTestId('tab-print').click();
    await ipadPage.getByTestId('btn-open-batch-modal').click();
    await ipadPage.getByTestId('batch-modal').waitFor({ state: 'visible' });
    await ipadPage.waitForTimeout(250);
    await ipadPage.screenshot({ path: path.join(ARTIFACT_DIR, 'ipad-batch-pack-modal.png') });

    await ipadCtx.close();
  } finally {
    await browser.close();
    server.stop();
  }

  if (errors.length > 0) {
    console.error('Errors during Wave 2 screenshot capture:\n' + errors.join('\n'));
    process.exitCode = 1;
  } else {
    console.log(`Captured 8 Wave 2 screenshots cleanly in ${ARTIFACT_DIR}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
