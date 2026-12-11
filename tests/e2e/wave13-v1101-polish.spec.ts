import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

/**
 * Only write screenshots when explicitly requested via env var so standard
 * `npm run e2e` runs leave zero stray files inside the repository.
 */
const SHOTS_DIR = process.env.FOLDORIO_WAVE13_SHOTS_DIR?.trim() || '';

interface RuntimeTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly externalRequests: string[];
}

interface Point2D {
  readonly x: number;
  readonly y: number;
}

interface Rect2D {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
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

async function waitForStageReady(page: Page): Promise<Locator> {
  const canvas = page.locator('[data-testid="stage-viewport"] canvas');
  await canvas.waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
  await page.waitForTimeout(220);
  return canvas;
}

function isSaturatedHex(hex: string): boolean {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const raw = m[1];
  if (!raw) return false;
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  return Math.max(r, g, b) - Math.min(r, g, b) > 12;
}

/**
 * Projects a 3D point in Foldorio stage mm coordinates into viewport CSS pixels
 * using the default 'play' camera preset (fov=34°, phi=56°, theta=-18°, radius=295, target=(0, 18, 12)).
 */
function projectStagePointToViewport(
  canvasBox: Rect2D,
  wx: number,
  wy: number,
  wz: number,
): Point2D {
  const fovRad = (34 * Math.PI) / 180;
  const aspect = canvasBox.width / Math.max(canvasBox.height, 1);
  const f = 1 / Math.tan(fovRad / 2);

  const phi = (56 * Math.PI) / 180;
  const theta = (-18 * Math.PI) / 180;
  const radius = 295;
  const tx = 0;
  const ty = 18;
  const tz = 12;

  const camX = tx + radius * Math.sin(phi) * Math.sin(theta);
  const camY = ty + radius * Math.cos(phi);
  const camZ = tz + radius * Math.sin(phi) * Math.cos(theta);

  const fx = tx - camX;
  const fy = ty - camY;
  const fz = tz - camZ;
  const fLen = Math.hypot(fx, fy, fz);
  const fwd = [fx / fLen, fy / fLen, fz / fLen] as const;

  const rxRaw = -fwd[2];
  const rzRaw = fwd[0];
  const rLen = Math.hypot(rxRaw, rzRaw);
  const right = [rxRaw / rLen, 0, rzRaw / rLen] as const;

  const up = [
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ] as const;

  const dx = wx - camX;
  const dy = wy - camY;
  const dz = wz - camZ;

  const vx = dx * right[0] + dy * right[1] + dz * right[2];
  const vy = dx * up[0] + dy * up[1] + dz * up[2];
  const vz = dx * fwd[0] + dy * fwd[1] + dz * fwd[2];

  const ndcX = (vx * (f / aspect)) / vz;
  const ndcY = (vy * f) / vz;

  return {
    x: canvasBox.x + ((ndcX + 1) * 0.5) * canvasBox.width,
    y: canvasBox.y + ((1 - ndcY) * 0.5) * canvasBox.height,
  };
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
          if (a > 0) nonEmpty += 1;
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

async function placeStandeeOnStage(
  page: Page,
  canvas: Locator,
  recipeId: string,
  candidates: readonly (readonly [number, number, number])[],
): Promise<string> {
  const beforeIds = await page.evaluate(
    () => window.__FOLDORIO_DEBUG__?.getDocument().standees.map((s) => s.id) ?? [],
  );
  const canvasBox = await canvas.boundingBox();
  expect(canvasBox, 'Stage canvas bounding box missing').not.toBeNull();
  if (!canvasBox) throw new Error('Stage canvas bounding box missing');

  await page.getByTestId('palette-tab-characters').click();
  const card = page.getByTestId(`recipe-card-${recipeId}`);
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeVisible();

  for (const [sx, sy, sz] of candidates) {
    const isPicked = await card.evaluate((el) => el.classList.contains('is-picked'));
    if (!isPicked) {
      await card.click();
      await page.waitForTimeout(140);
    }
    const clickPt = projectStagePointToViewport(canvasBox, sx, sy, sz);
    await page.mouse.move(clickPt.x, clickPt.y);
    await page.mouse.click(clickPt.x, clickPt.y);
    await page.waitForTimeout(220);

    const addedId = await page.evaluate(
      ({ prev, targetRecipe }) => {
        const list = window.__FOLDORIO_DEBUG__?.getDocument().standees ?? [];
        const created = list.find((s) => s.recipeId === targetRecipe && !prev.includes(s.id));
        return created?.id ?? null;
      },
      { prev: beforeIds, targetRecipe: recipeId },
    );
    if (addedId) {
      return addedId;
    }
  }

  throw new Error(`Failed to place standee ${recipeId} on stage`);
}

async function captureReleaseShot(
  page: Page,
  projectName: string,
  filename: string,
): Promise<void> {
  if (!SHOTS_DIR || !projectName.startsWith('desktop')) {
    return;
  }
  await mkdir(SHOTS_DIR, { recursive: true });
  await page.waitForTimeout(280);
  await page.screenshot({ path: path.join(SHOTS_DIR, filename), fullPage: false });
}

test.describe('Foldorio Wave 13 — v1.1.01 Polish, Print Clarity, Free Plates, 50-Character Overhaul & R21 Cleanup', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }, testInfo) => {
    tracker = attachRuntimeTracker(page);
    if (SHOTS_DIR && testInfo.project.name.startsWith('desktop')) {
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForStageReady(page);
  });

  test.afterEach(() => {
    assertCleanRuntime(tracker);
  });

  test('(1) Cut-Out sheet has ONLY Cut lines + Glue Tabs (zero tab-hinge, guide, or M/V lines) while Cricut SVG preserves score layers', async ({
    page,
  }, testInfo) => {
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();
    await page.getByTestId('print-preview-tab-cutouts').click();
    await expect(page.getByTestId('print-sheet-cutout-1').locator('svg')).toBeVisible();

    const auditCutout = async (label: string) => {
      const stats = await page
        .getByTestId('print-sheet-cutout-1')
        .locator('svg')
        .evaluate((svg) => ({
          mountainPaths: svg.querySelectorAll('#score-mountain path, #score-mountain line').length,
          valleyPaths: svg.querySelectorAll('#score-valley path, #score-valley line').length,
          tabHinges: svg.querySelectorAll('[data-kind="tab-hinge"]').length,
          guides: svg.querySelectorAll('[data-kind="guide"]').length,
          cutPaths: svg.querySelectorAll('#cut path').length,
          glueHatches: svg.querySelectorAll('[data-kind="glue-hatch"]').length,
          text: svg.textContent ?? '',
        }));
      expect(stats.mountainPaths, `${label}: 0 mountain fold lines on clean pieces`).toBe(0);
      expect(stats.valleyPaths, `${label}: 0 valley fold lines on clean pieces`).toBe(0);
      expect(stats.tabHinges, `${label}: 0 tab-hinge lines on clean pieces`).toBe(0);
      expect(stats.guides, `${label}: 0 guide lines on clean pieces`).toBe(0);
      expect(stats.cutPaths, `${label}: retains outer cut paths`).toBeGreaterThan(0);
      expect(stats.glueHatches, `${label}: retains glue tabs & 45° hatch zones`).toBeGreaterThan(0);
      expect(stats.text, `${label}: retains 50mm ruler`).toContain('50');
    };

    // Color Cut-Out audit
    await auditCutout('Color Cut-Out');

    // Screenshot 1: Clean Cut-Out SVG preview (Cut lines + Glue Tabs only)
    await captureReleaseShot(page, testInfo.project.name, 'v1101-01-clean-cutout-preview.png');

    // B&W Coloring-Page Cut-Out audit
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(220);
    await auditCutout('B&W Coloring-Page Cut-Out');

    // Restore Color mode
    await page.getByTestId('print-mode-color').click();
    await page.waitForTimeout(160);

    // Cricut 96-DPI SVG export preserves solid score layers
    await page.getByTestId('btn-craft-pro').click();
    await expect(page.getByTestId('craft-pro-drawer')).toBeVisible();
    const [cricutDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('craft-pro-btn-cricut-svg').click(),
    ]);
    const cricutSvg = await readFile((await cricutDl.path())!, 'utf-8');
    expect(cricutSvg).toContain('<svg');
    expect(cricutSvg).toContain('id="cut"');
    expect(cricutSvg).toContain('id="score-mountain"');
    expect(cricutSvg).toContain('id="score-valley"');
    const hasMountainScore = /<g[^>]*id="score-mountain"[^>]*>[\s\S]*?<path\b/.test(cricutSvg);
    const hasValleyScore = /<g[^>]*id="score-valley"[^>]*>[\s\S]*?<path\b/.test(cricutSvg);
    expect(hasMountainScore, 'Cricut SVG must preserve #score-mountain paths').toBe(true);
    expect(hasValleyScore, 'Cricut SVG must preserve #score-valley paths').toBe(true);
    await page.getByTestId('btn-craft-pro').click();
  });

  test('(2) Fold-Guide omits BASE, renders B&W piece interior linework with colored #C83E2B Mountain & #1D5FA7 Valley lines, and handles empty stage cleanly', async ({
    page,
  }, testInfo) => {
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();

    // Verify EN Fold-Guide copy (no "B&W Fold-Guide")
    const tabFoldGuide = page.getByTestId('print-preview-tab-fold-guide');
    await expect(tabFoldGuide).toContainText(/^Fold-Guide\s*\(1 Sheet\)$/i);
    await tabFoldGuide.click();

    const foldGuideSvg = page.getByTestId('print-sheet-fold-guide-1').locator('svg');
    await expect(foldGuideSvg).toBeVisible();

    const audit = await foldGuideSvg.evaluate((svg) => {
      const sheetKind = svg.getAttribute('data-sheet-kind');
      const hasBaseHero = Boolean(svg.querySelector('[data-base-hero="true"]'));
      const mountainEls = Array.from(svg.querySelectorAll('[data-fold-kind="mountain"]'));
      const valleyEls = Array.from(svg.querySelectorAll('[data-fold-kind="valley"]'));
      const upArrows = svg.querySelectorAll('[data-fold-arrow="up"]').length;
      const downArrows = svg.querySelectorAll('[data-fold-arrow="down"]').length;
      const mountainStrokes = Array.from(
        new Set(mountainEls.map((el) => (el.getAttribute('stroke') ?? '').toUpperCase()).filter(Boolean)),
      );
      const valleyStrokes = Array.from(
        new Set(valleyEls.map((el) => (el.getAttribute('stroke') ?? '').toUpperCase()).filter(Boolean)),
      );
      const interiorBwStrokes = svg.querySelectorAll('[stroke="#6E6E6E"], [stroke="#6e6e6e"]').length;
      const whiteFills = svg.querySelectorAll('[fill="#FFFFFF"], [fill="#ffffff"]').length;
      const allHexes: string[] = [];
      svg.querySelectorAll('*').forEach((el) => {
        const f = el.getAttribute('fill');
        const s = el.getAttribute('stroke');
        if (f?.startsWith('#')) allHexes.push(f.toUpperCase());
        if (s?.startsWith('#')) allHexes.push(s.toUpperCase());
      });
      const text = svg.textContent ?? '';
      return {
        sheetKind,
        hasBaseHero,
        mountainCount: mountainEls.length,
        valleyCount: valleyEls.length,
        upArrows,
        downArrows,
        mountainStrokes,
        valleyStrokes,
        interiorBwStrokes,
        whiteFills,
        allHexes,
        text,
      };
    });

    expect(audit.sheetKind).toBe('fold-guide');
    expect(audit.hasBaseHero, 'Fold-Guide must omit Hero BASE diagram').toBe(false);
    expect(audit.mountainCount).toBeGreaterThan(0);
    expect(audit.valleyCount).toBeGreaterThan(0);
    expect(audit.upArrows).toBeGreaterThan(0);
    expect(audit.downArrows).toBeGreaterThan(0);
    expect(audit.mountainStrokes).toEqual(['#C83E2B']);
    expect(audit.valleyStrokes).toEqual(['#1D5FA7']);
    expect(audit.interiorBwStrokes, 'Fold-Guide must render B&W #6E6E6E piece interior linework').toBeGreaterThan(0);
    expect(audit.whiteFills).toBeGreaterThan(0);
    expect(audit.text).toContain('DO NOT CUT');
    expect(audit.text).toMatch(/1\./);

    const saturated = Array.from(new Set(audit.allHexes.filter(isSaturatedHex))).sort();
    expect(
      saturated,
      'Fold-Guide saturated colors must be strictly #C83E2B Mountain & #1D5FA7 Valley',
    ).toEqual(['#1D5FA7', '#C83E2B']);

    // Screenshot 2: Colored M/V Fold-Guide preview on B&W pieces (no Base)
    await captureReleaseShot(page, testInfo.project.name, 'v1101-02-colored-fold-guide-preview.png');

    // Empty stage handling: switch to Blank Stage and verify graceful 0-sheet Fold-Guide state
    await page.getByTestId('tab-build').click();
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-blank').click();
    await page.waitForTimeout(200);

    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-fold-guide-sheet-badge')).toContainText('0 Sheets');
    await expect(page.getByTestId('print-toggle-fold-guide')).toBeDisabled();
    await expect(page.getByTestId('print-quick-fold-guide-pdf')).toBeDisabled();
    await expect(page.getByTestId('print-sheet-fold-guide-1')).toHaveCount(0);
    await expect(page.getByTestId('print-fold-guide-empty')).toBeVisible();

    await page.getByTestId('print-preview-tab-all').click();
    await expect(page.getByTestId('print-sheet-cutout-1').locator('svg')).toBeVisible();
  });

  test('(3) & (5) Adding, dragging (floor -> backdrop), resizing (3D handles + Plate Size & Font Size A-/A+), deleting Title Plate, and clean Bottom Fold Bar (no Build Guide button)', async ({
    page,
  }, testInfo) => {
    const canvas = await waitForStageReady(page);
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (!canvasBox) throw new Error('Missing canvas bounding box');

    // (5) Bottom Fold Bar renders cleanly WITHOUT decommissioned Build Guide button
    await expect(page.getByTestId('btn-build-guide')).toHaveCount(0);
    await expect(page.getByTestId('build-guide-bar')).toHaveCount(0);

    const foldBar = page.locator('.f-foldbar');
    await expect(foldBar).toBeVisible();
    const viewport = page.viewportSize()!;
    const foldBarBox = await foldBar.boundingBox();
    expect(foldBarBox).not.toBeNull();
    if (foldBarBox) {
      expect(foldBarBox.x).toBeGreaterThanOrEqual(-1);
      expect(foldBarBox.x + foldBarBox.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(foldBarBox.y + foldBarBox.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    for (const tid of ['fold-chip-0', 'fold-chip-90', 'fold-chip-180', 'btn-fold-test', 'cam-play', 'cam-top', 'cam-side', 'btn-stage-mood', 'btn-toggle-snow']) {
      await expect(page.getByTestId(tid)).toBeVisible();
    }

    // (3) Starter launches with 0 forced captions
    const initialCaption = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(initialCaption).toBeUndefined();

    // Add Title Plate from Decor & Title tab
    await page.getByTestId('palette-tab-decor').click();
    await page.getByTestId('btn-add-title-plate').click();

    const pill = page.getByTestId('selection-pill');
    await expect(pill).toBeVisible();
    await expect(page.getByTestId('caption-selection-controls')).toBeVisible();

    const titleInput = page.getByTestId('caption-title-input');
    const authorInput = page.getByTestId('caption-author-input');
    await titleInput.fill('Royal Castle Tale');
    await authorInput.fill('Class 3B');

    const addedCap = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(addedCap?.title).toBe('Royal Castle Tale');
    expect(addedCap?.author).toBe('Class 3B');
    expect(addedCap?.placement).toBe('front-apron');

    // Resize Title Plate via real 3D right-edge handle (scaleX) while on unobstructed floor (front-apron)
    const defaultFloorW = 120;
    const widthBefore3dDrag = addedCap?.widthMm ?? defaultFloorW;
    const floorCapX = addedCap?.xMm ?? 0;
    const floorCapY = addedCap?.yMm ?? 53;
    const floorHalfW = widthBefore3dDrag * 0.5;
    const handlePos3d = projectStagePointToViewport(
      canvasBox,
      floorCapX + floorHalfW + 4.2,
      2.3,
      floorCapY,
    );
    // Drag inward cleanly to shrink plate width via the 3D scaleX handle
    const dragTarget3d = projectStagePointToViewport(
      canvasBox,
      floorCapX + floorHalfW - 14,
      2.3,
      floorCapY,
    );
    await page.mouse.move(handlePos3d.x, handlePos3d.y);
    await page.mouse.down();
    await page.mouse.move(dragTarget3d.x, dragTarget3d.y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(200);

    const after3dResize = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(
      after3dResize?.widthMm,
      `Dragging 3D right-edge resize handle must update plate widthMm (before=${widthBefore3dDrag}, after=${after3dResize?.widthMm})`,
    ).toBeDefined();
    expect(
      Math.abs((after3dResize?.widthMm ?? widthBefore3dDrag) - widthBefore3dDrag),
      `Dragging 3D right-edge resize handle must visibly change plate width (before=${widthBefore3dDrag}, after=${after3dResize?.widthMm})`,
    ).toBeGreaterThan(2);

    // Drag Title Plate from floor (front-apron) up onto backdrop (backdrop-header)
    const startFloorPt = projectStagePointToViewport(
      canvasBox,
      after3dResize?.xMm ?? 0,
      0.5,
      after3dResize?.yMm ?? 53,
    );
    const targetBackdropPt = projectStagePointToViewport(canvasBox, -30, 48, 0.5);

    await page.mouse.move(startFloorPt.x, startFloorPt.y);
    await page.mouse.down();
    await page.mouse.move(
      (startFloorPt.x + targetBackdropPt.x) * 0.5,
      (startFloorPt.y + targetBackdropPt.y) * 0.5,
      { steps: 6 },
    );
    await page.mouse.move(targetBackdropPt.x, targetBackdropPt.y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(220);

    const movedToBackdrop = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(movedToBackdrop?.placement, 'Dragging plate upward must move it onto backdrop-header').toBe(
      'backdrop-header',
    );

    // Drag Title Plate back onto floor front-apron so it sits cleanly unobstructed below the Selection Pill
    const backdropPos = projectStagePointToViewport(
      canvasBox,
      movedToBackdrop?.xMm ?? -30,
      movedToBackdrop?.yMm ?? 48,
      0.5,
    );
    const frontFloorTarget = projectStagePointToViewport(canvasBox, 0, 0.5, 53);
    await page.mouse.move(backdropPos.x, backdropPos.y);
    await page.mouse.down();
    await page.mouse.move(
      (backdropPos.x + frontFloorTarget.x) * 0.5,
      (backdropPos.y + frontFloorTarget.y) * 0.5,
      { steps: 6 },
    );
    await page.mouse.move(frontFloorTarget.x, frontFloorTarget.y, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(200);

    const backOnFloor = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(backOnFloor?.placement, 'Dragging plate back down must return it to front-apron').toBe(
      'front-apron',
    );

    // Resize via Selection Pill Plate Size (+ / -) and Font Size (A+ / A-)
    const widthBeforeBtn = backOnFloor?.widthMm ?? widthBefore3dDrag;
    await page.getByTestId('btn-scale-up').click();
    const afterScaleUp = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(afterScaleUp?.widthMm ?? 0).toBeGreaterThan(widthBeforeBtn);

    await page.getByTestId('btn-scale-down').click();
    const afterScaleDown = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(afterScaleDown?.widthMm ?? 0).toBeLessThan(afterScaleUp?.widthMm ?? 999);

    const fontBefore = afterScaleDown?.fontSizePt ?? 11.5;
    await page.getByTestId('btn-caption-font-up').click();
    await page.getByTestId('btn-caption-font-up').click();
    const fontAfterUp = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption?.fontSizePt ?? 0);
    expect(fontAfterUp).toBeGreaterThan(fontBefore);
    await expect(page.getByTestId('caption-font-readout')).toContainText(`${fontAfterUp} pt`);

    await page.getByTestId('btn-caption-font-down').click();
    const fontAfterDown = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption?.fontSizePt ?? 0);
    expect(fontAfterDown).toBeLessThan(fontAfterUp);

    // Apply Sky Ribbon swatch & toggle style cleanly
    await page.getByTestId('caption-style-minimal').click();
    await expect(page.getByTestId('caption-style-minimal')).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('caption-style-ribbon').click();
    await page.getByTestId('caption-swatch-sky').click();
    await page.waitForTimeout(180);

    // Screenshot 3: Draggable, resized Title Plate placed on stage with Selection Pill controls & clean bottom Fold Bar
    await captureReleaseShot(page, testInfo.project.name, 'v1101-03-title-plate-clean-foldbar.png');

    // Delete Title Plate -> removes caption cleanly
    await page.getByTestId('btn-delete').click();
    const deletedCap = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(deletedCap).toBeUndefined();
    await expect(pill).toBeHidden();
  });

  test('(4) Standee Backdrop color updates live in 3D & castle-princess-standee keeps natural warm skin + arms across all curated outfit swatches', async ({
    page,
  }, testInfo) => {
    const canvas = await waitForStageReady(page);

    // Place Crown Princess on Storybook Castle alongside upgraded initial Castle standees (Knight & Dragon)
    const princessId = await placeStandeeOnStage(page, canvas, 'castle-princess-standee', [
      [0, 16.5, 32],
      [0, 12, 32],
      [0, 20, 32],
      [0, 16.5, 36],
    ]);

    const pill = page.getByTestId('selection-pill');
    await expect(pill).toBeVisible();
    await expect(page.getByTestId('standee-backdrop-row')).toBeVisible();
    await expect(page.getByTestId('btn-swatch-reset')).toBeVisible();

    // Verify all 7 pastel backdrop swatches + custom color input exist
    for (const swId of [
      'warm-cream',
      'sky-mist',
      'meadow-mint',
      'blossom-blush',
      'sunbeam-butter',
      'lavender-cloud',
      'apricot-sand',
    ]) {
      await expect(page.getByTestId(`standee-backdrop-${swId}`)).toBeVisible();
    }
    await expect(page.getByTestId('standee-backdrop-custom')).toBeAttached();

    // Verify Crown Princess palette thumbnail already locks natural warm skin (#f4d5bc) + rich arms/dress primitives
    const princessThumbAudit = await page
      .getByTestId('recipe-card-castle-princess-standee')
      .evaluate((el) => {
        const html = (el.querySelector('svg')?.outerHTML ?? '').toLowerCase();
        const shapeCount = el.querySelectorAll('svg polygon, svg rect, svg circle, svg path, svg polyline').length;
        return {
          hasWarmSkin: html.includes('#f4d5bc'),
          shapeCount,
        };
      });
    expect(princessThumbAudit.hasWarmSkin, 'Crown Princess must use fixedHex warm skin #f4d5bc').toBe(true);
    expect(princessThumbAudit.shapeCount, 'Crown Princess must include sleeves/arms/hands + crown details').toBeGreaterThanOrEqual(24);

    // Change Standee Backdrop color live in 3D to Lavender Cloud (#e5ddf4)
    const beforeDataUrl = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.captureDataUrl() ?? '');
    await page.getByTestId('standee-backdrop-lavender-cloud').click();
    await page.waitForTimeout(220);

    const bgAfterClick = await page.evaluate((id) => {
      const st = window.__FOLDORIO_DEBUG__?.getDocument().standees.find((s) => s.id === id);
      return st?.backgroundColor?.toLowerCase() ?? null;
    }, princessId);
    expect(bgAfterClick).toBe('#e5ddf4');

    const afterDataUrl = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.captureDataUrl() ?? '');
    expect(afterDataUrl.length).toBeGreaterThan(2000);
    expect(afterDataUrl, '3D WebGL stage should visibly update when Standee Backdrop changes').not.toBe(
      beforeDataUrl,
    );

    // Cycle through ALL curated outfit swatches shown in Selection Pill and verify live updates
    const swatchBtns = pill.locator('.f-sel-swatches-inner .f-swatch-btn');
    const swCount = await swatchBtns.count();
    expect(swCount).toBe(6);

    for (let i = 0; i < swCount; i += 1) {
      await swatchBtns.nth(i).click();
      await page.waitForTimeout(120);
      const stState = await page.evaluate((id) => {
        const st = window.__FOLDORIO_DEBUG__?.getDocument().standees.find((s) => s.id === id);
        return {
          hasCustomColors: Boolean(st?.customColors && Object.keys(st.customColors).length > 0),
          backgroundColor: st?.backgroundColor?.toLowerCase() ?? null,
        };
      }, princessId);
      expect(stState.hasCustomColors, `Outfit swatch #${i} must apply customColors`).toBe(true);
      expect(stState.backgroundColor, `Outfit swatch #${i} must preserve custom pastel Backdrop`).toBe(
        '#e5ddf4',
      );
    }

    // Apply an expressive alternate outfit swatch (index 2) + custom pastel Backdrop for Screenshot 4
    await swatchBtns.nth(2).click();
    await page.waitForTimeout(240);

    // Screenshot 4: Crown Princess + upgraded initial Castle standees with custom pastel Backdrop AND alternate outfit swatch
    await captureReleaseShot(page, testInfo.project.name, 'v1101-04-princess-castle-standees-backdrop.png');

    // Click outfit Default reset dot -> clears customColors while keeping custom pastel Backdrop
    await page.getByTestId('btn-swatch-reset').click();
    const afterReset = await page.evaluate((id) => {
      const st = window.__FOLDORIO_DEBUG__?.getDocument().standees.find((s) => s.id === id);
      return {
        customColors: st?.customColors,
        backgroundColor: st?.backgroundColor?.toLowerCase() ?? null,
      };
    }, princessId);
    expect(afterReset.customColors).toBeUndefined();
    expect(afterReset.backgroundColor).toBe('#e5ddf4');
  });

  test('(5b) Upgraded initial + Wave 12 characters showcase in Coral Reef & Autumn Meadow', async ({
    page,
  }, testInfo) => {
    const canvas = await waitForStageReady(page);

    // 1. Coral Reef: upgraded initial Sea Turtle & 6-tentacle Octopus + Wave 12 Coral Mermaid
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-coral-reef').click();
    await page.waitForTimeout(220);

    const mermaidId = await placeStandeeOnStage(page, canvas, 'reef-mermaid-standee', [
      [0, 16.5, 32],
      [-14, 16.5, 32],
      [0, 12, 32],
      [-16, 16.5, 36],
    ]);
    await page.getByTestId('standee-backdrop-sky-mist').click();
    await page.waitForTimeout(180);

    // Deselect so the full 3D stage & 5-character Coral Reef palette shine cleanly in Screenshot 5
    await page.keyboard.press('Escape');
    await page.waitForTimeout(200);

    const reefReport = await page.evaluate((mId) => {
      const doc = window.__FOLDORIO_DEBUG__?.getDocument();
      const report = window.__FOLDORIO_DEBUG__?.getVerificationReport();
      return {
        standeeRecipeIds: doc?.standees.map((s) => s.recipeId) ?? [],
        mermaidBg: doc?.standees.find((s) => s.id === mId)?.backgroundColor?.toLowerCase() ?? null,
        valid: report?.valid ?? false,
      };
    }, mermaidId);

    expect(reefReport.standeeRecipeIds).toContain('reef-turtle-standee');
    expect(reefReport.standeeRecipeIds).toContain('reef-octopus-standee');
    expect(reefReport.standeeRecipeIds).toContain('reef-mermaid-standee');
    expect(reefReport.mermaidBg).toBe('#d8ebf6');
    expect(reefReport.valid).toBe(true);

    const reefStats = await sampleCanvasStats(canvas);
    expect(reefStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(reefStats.uniqueSampleColors).toBeGreaterThan(8);

    // Screenshot 5: Upgraded initial + Wave 12 characters showcase in Coral Reef
    await captureReleaseShot(page, testInfo.project.name, 'v1101-05-reef-characters-showcase.png');

    // 2. Also verify Autumn Harvest Meadow upgraded initial Scarecrow & Hedgehog + Wave 12 Harvest Farmer
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-autumn-meadow').click();
    await page.waitForTimeout(220);

    await placeStandeeOnStage(page, canvas, 'autumn-farmer-standee', [
      [0, 16.5, 32],
      [0, 12, 32],
      [-16, 16.5, 36],
      [16, 16.5, 36],
    ]);
    await page.getByTestId('standee-backdrop-meadow-mint').click();
    const autumnState = await page.evaluate(() => {
      const doc = window.__FOLDORIO_DEBUG__?.getDocument();
      const report = window.__FOLDORIO_DEBUG__?.getVerificationReport();
      return {
        standeeRecipeIds: doc?.standees.map((s) => s.recipeId) ?? [],
        valid: report?.valid ?? false,
      };
    });
    expect(autumnState.standeeRecipeIds).toContain('autumn-scarecrow-standee');
    expect(autumnState.standeeRecipeIds).toContain('autumn-hedgehog-standee');
    expect(autumnState.standeeRecipeIds).toContain('autumn-farmer-standee');
    expect(autumnState.valid).toBe(true);
  });
});
