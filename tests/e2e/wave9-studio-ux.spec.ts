import { expect, test, type Locator, type Page } from '@playwright/test';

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

const ALL_TEN_WORLDS = [
  'storybook-castle',
  'woodland-camp',
  'ocean-island',
  'space-station',
  'dino-valley',
  'coral-reef',
  'winter-village',
  'arctic-cove',
  'spring-garden',
  'autumn-meadow',
] as const;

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

async function waitForStageReady(page: Page): Promise<Locator> {
  const canvas = page.locator('[data-testid="stage-viewport"] canvas');
  await canvas.waitFor({ state: 'visible' });
  await page.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
  return canvas;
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

async function assertMinTouchTarget(
  locator: Locator,
  label: string,
  minPx = 44,
): Promise<Rect2D> {
  await expect(locator, `${label} should be visible`).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, `${label} should have a bounding box`).not.toBeNull();
  if (!box) {
    throw new Error(`Missing bounding box for ${label}`);
  }
  expect(box.width, `${label} width >= ${minPx}px`).toBeGreaterThanOrEqual(minPx - 0.5);
  expect(box.height, `${label} height >= ${minPx}px`).toBeGreaterThanOrEqual(minPx - 0.5);
  return box;
}

async function selectPopupObjectOnStage(
  page: Page,
  canvas: Locator,
): Promise<{ readonly clickPoint: Point2D; readonly objectAnchor: readonly [number, number, number] }> {
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (!box) {
    throw new Error('Stage canvas bounding box missing');
  }

  // Probe the Storybook Castle starter pop-ups (watchtower on left, wall on right, keep in center)
  const candidates: readonly (readonly [number, number, number])[] = [
    [-56, 16, 18],
    [-56, 12, 24],
    [58, 16, 18],
    [0, 20, 16],
  ];

  const selectionPill = page.getByTestId('selection-pill');
  for (const anchor of candidates) {
    const pt = projectStagePointToViewport(box, anchor[0], anchor[1], anchor[2]);
    await page.mouse.click(pt.x, pt.y);
    if (await selectionPill.isVisible()) {
      return { clickPoint: pt, objectAnchor: anchor };
    }
  }

  await expect(selectionPill, 'Expected clicking a 3D pop-up object to reveal selection-pill').toBeVisible();
  const fallback = candidates[0]!;
  return {
    clickPoint: projectStagePointToViewport(box, fallback[0], fallback[1], fallback[2]),
    objectAnchor: fallback,
  };
}

function parsePercentLabel(text: string): number {
  const match = /(\d+)\s*%/.exec(text);
  expect(match, `Expected percentage text in "${text}"`).not.toBeNull();
  return Number.parseInt(match?.[1] ?? '0', 10);
}

async function isToggleActive(locator: Locator): Promise<boolean> {
  return locator.evaluate((el) => {
    return (
      el.classList.contains('is-active') ||
      el.getAttribute('aria-pressed') === 'true' ||
      el.getAttribute('aria-selected') === 'true'
    );
  });
}

test.describe('Foldorio Wave 9 — 60fps Studio UX, Continuous Resize, 1-Click Plaque & Theme Picker', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }) => {
    tracker = attachRuntimeTracker(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForStageReady(page);
  });

  test.afterEach(() => {
    expect(tracker.consoleErrors, 'Expected zero console errors').toEqual([]);
    expect(tracker.pageErrors, 'Expected zero uncaught page errors').toEqual([]);
    expect(tracker.externalRequests, 'Expected 100% offline zero external requests').toEqual([]);
  });

  test('R10: Left Palette Theme Picker defaults to This World, switches themes via popover, groups All with active world first, and renders full-fidelity SVG thumbnails', async ({
    page,
  }) => {
    // 1. Open Buildings & Props: defaults to "This World" (Storybook Castle)
    await page.getByTestId('palette-tab-buildings').click();

    const scopeCurrent = page.getByTestId('theme-scope-current');
    const scopeAll = page.getByTestId('theme-scope-all');
    const trigger = page.getByTestId('theme-picker-trigger');

    await expect(scopeCurrent).toBeVisible();
    await expect(scopeAll).toBeVisible();
    await expect(trigger).toBeVisible();
    expect(await isToggleActive(scopeCurrent), 'Expected This World active by default').toBe(true);
    expect(await isToggleActive(scopeAll), 'Expected All inactive by default').toBe(false);

    const triggerBox = await trigger.boundingBox();
    expect(triggerBox?.height ?? 0, 'Theme picker trigger height >= 44px').toBeGreaterThanOrEqual(43.5);

    // Verify no cramped horizontal pill scrollbar inside the palette sidebar
    const hasHorizontalOverflow = await page.evaluate(() => {
      const palette = document.querySelector('.f-palette, [data-testid="palette-root"], aside');
      if (!(palette instanceof HTMLElement)) {
        return false;
      }
      return palette.scrollWidth > palette.clientWidth + 2;
    });
    expect(hasHorizontalOverflow, 'Expected zero horizontal scrollbar in left palette').toBe(false);

    // Only Storybook Castle building recipes are visible in "This World" scope
    const initialCards = page.locator('[data-testid^="recipe-card-"]:visible');
    const initialCount = await initialCards.count();
    expect(initialCount).toBeGreaterThan(0);
    expect(initialCount).toBeLessThan(20);
    const initialTestIds = await initialCards.evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-testid') ?? ''),
    );
    for (const tid of initialTestIds) {
      expect(tid, `Expected Storybook Castle recipe in This World scope, got ${tid}`).toContain('castle-');
    }

    // 2. Click theme-picker-trigger -> opens popover with All Themes + all 10 worlds
    await trigger.click();
    const popover = page.getByTestId('theme-picker-popover');
    await expect(popover).toBeVisible();

    await expect(popover.getByTestId('world-filter-all')).toBeVisible();
    for (const worldId of ALL_TEN_WORLDS) {
      await expect(
        popover.getByTestId(`world-filter-${worldId}`),
        `Expected world-filter-${worldId} in theme picker popover`,
      ).toBeVisible();
    }

    // Selecting Coral Reef updates the grid to reef recipes and closes the popover
    await popover.getByTestId('world-filter-coral-reef').click();
    await expect(popover).toBeHidden();

    const reefCards = page.locator('[data-testid^="recipe-card-"]:visible');
    const reefCount = await reefCards.count();
    expect(reefCount).toBeGreaterThan(0);
    const reefTestIds = await reefCards.evaluateAll((els) =>
      els.map((el) => el.getAttribute('data-testid') ?? ''),
    );
    for (const tid of reefTestIds) {
      expect(tid, `Expected Coral Reef recipe after selecting Coral Reef, got ${tid}`).toContain('reef-');
    }

    // Opening popover and pressing Escape closes it cleanly
    await trigger.click();
    await expect(popover).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();

    // 3. Switch to "All" scope -> grouped theme subheaders with current stage world (Storybook Castle) FIRST
    await scopeAll.click();
    expect(await isToggleActive(scopeAll), 'Expected All scope active after click').toBe(true);

    const allBuildingsCards = page.locator('[data-testid^="recipe-card-"]:visible');
    const allBuildingsCount = await allBuildingsCards.count();
    expect(allBuildingsCount).toBeGreaterThan(30);

    // Verify grouped theme section subheaders render & active stage world is sorted first
    const groupingCheck = await page.evaluate(() => {
      const visibleCards = Array.from(
        document.querySelectorAll<HTMLElement>('[data-testid^="recipe-card-"]'),
      ).filter((el) => el.offsetParent !== null);
      const firstCardId = visibleCards[0]?.getAttribute('data-testid') ?? '';

      // Locate theme section subheaders inside the visible catalog container
      const palette = document.querySelector('.f-palette, aside') ?? document.body;
      const subheaders = Array.from(
        palette.querySelectorAll<HTMLElement>(
          '[data-testid^="theme-group-"], [data-testid^="world-group-"], .f-theme-group-header, .f-world-group-header, .f-palette-group-header, .f-palette-subheader, h3, h4',
        ),
      ).filter(
        (el) =>
          el.offsetParent !== null &&
          !el.closest('.f-caption-editor, .f-stamps-section') &&
          (el.textContent?.trim().length ?? 0) > 0,
      );

      return {
        firstCardId,
        subheaderCount: subheaders.length,
        firstSubheaderText: subheaders[0]?.textContent?.trim() ?? '',
      };
    });

    expect(
      groupingCheck.firstCardId,
      'Expected current stage world (storybook-castle) recipes first in All view',
    ).toContain('castle-');
    expect(
      groupingCheck.subheaderCount,
      'Expected grouped theme section subheaders in All view',
    ).toBeGreaterThanOrEqual(5);

    // 4. Full-fidelity SVG thumbnail audit (Bug B1) across Buildings & Characters
    const buildingsThumbAudit = await page.evaluate(() => {
      const svgs = Array.from(
        document.querySelectorAll<SVGSVGElement>('[data-testid^="recipe-card-"] svg'),
      ).filter((el) => el.closest('[data-testid^="recipe-card-"]')?.getBoundingClientRect().height);

      let minPrimitives = Number.POSITIVE_INFINITY;
      let maxPrimitives = 0;
      let brokenCount = 0;
      let strokeNoneCount = 0;
      let opacityCount = 0;

      for (const svg of svgs) {
        const html = svg.outerHTML;
        if (html.includes('NaN') || html.includes('undefined')) {
          brokenCount++;
        }
        const primitives = svg.querySelectorAll('path, polygon, polyline, rect, circle, ellipse, line');
        minPrimitives = Math.min(minPrimitives, primitives.length);
        maxPrimitives = Math.max(maxPrimitives, primitives.length);
        strokeNoneCount += svg.querySelectorAll('[stroke="none"]').length;
        opacityCount += svg.querySelectorAll('[fill-opacity], [opacity]').length;
      }

      return {
        svgCount: svgs.length,
        minPrimitives: svgs.length > 0 ? minPrimitives : 0,
        maxPrimitives,
        brokenCount,
        strokeNoneCount,
        opacityCount,
      };
    });

    expect(buildingsThumbAudit.svgCount).toBeGreaterThan(30);
    expect(buildingsThumbAudit.minPrimitives, 'Every recipe thumbnail must render >0 SVG primitives').toBeGreaterThan(0);
    expect(buildingsThumbAudit.maxPrimitives, 'Expected complex recipes to render >18 primitives (no 18-primitive cap)').toBeGreaterThan(18);
    expect(buildingsThumbAudit.brokenCount, 'Expected zero broken NaN/undefined SVG thumbnails').toBe(0);
    expect(buildingsThumbAudit.strokeNoneCount, 'Expected thumbnails to honor stroke="none"').toBeGreaterThan(0);
    expect(buildingsThumbAudit.opacityCount, 'Expected thumbnails to honor opacity / fill-opacity').toBeGreaterThan(0);

    // 5. Switch stage world to Ocean Island -> verify palette auto-syncs to Ocean Island and puts it first in All view
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-ocean-island').click();
    await page.getByTestId('palette-tab-buildings').click();

    expect(
      await isToggleActive(scopeCurrent),
      'Expected palette to auto-sync to This World after switching world',
    ).toBe(true);
    const oceanFirstCardId = await page
      .locator('[data-testid^="recipe-card-"]:visible')
      .first()
      .getAttribute('data-testid');
    expect(oceanFirstCardId ?? '').toContain('ocean-');

    await scopeAll.click();
    const oceanAllFirstId = await page
      .locator('[data-testid^="recipe-card-"]:visible')
      .first()
      .getAttribute('data-testid');
    expect(
      oceanAllFirstId ?? '',
      'Expected Ocean Island recipes sorted first in All view after switching world',
    ).toContain('ocean-');

    // Verify Characters tab also supports Theme Picker & full-fidelity standee thumbnails
    await page.getByTestId('palette-tab-characters').click();
    await expect(page.getByTestId('theme-picker-trigger')).toBeVisible();
    const charSvgCount = await page.locator('[data-testid^="recipe-card-"]:visible svg').count();
    expect(charSvgCount).toBeGreaterThan(0);
  });

  test('R8 & R7: Selection Pill exposes continuous - 100% + stepper (>=44px), Undo/Reset parity, and smooth 3D drag/resize interactions with zero errors', async ({
    page,
  }) => {
    const canvas = await waitForStageReady(page);

    // Select a pop-up object on the 3D stage
    const { clickPoint, objectAnchor } = await selectPopupObjectOnStage(page, canvas);

    const pill = page.getByTestId('selection-pill');
    await expect(pill).toBeVisible();

    // Old S/M/L buttons must be completely replaced
    await expect(page.getByTestId('btn-scale-s')).toHaveCount(0);
    await expect(page.getByTestId('btn-scale-m')).toHaveCount(0);
    await expect(page.getByTestId('btn-scale-l')).toHaveCount(0);

    // New continuous stepper buttons must be visible with >= 44px touch targets
    const btnDown = page.getByTestId('btn-scale-down');
    const btnReset = page.getByTestId('btn-scale-reset');
    const btnUp = page.getByTestId('btn-scale-up');

    await assertMinTouchTarget(btnDown, 'Scale down button (-)', 44);
    await assertMinTouchTarget(btnReset, 'Scale reset button (100%)', 44);
    await assertMinTouchTarget(btnUp, 'Scale up button (+)', 44);

    // Initial readout is 100%
    expect(parsePercentLabel(await btnReset.innerText())).toBe(100);

    // Click + -> percentage increases and Undo reverts in 1 single step
    await btnUp.click();
    const steppedUpPct = parsePercentLabel(await btnReset.innerText());
    expect(steppedUpPct, 'Expected btn-scale-up to increase percentage above 100%').toBeGreaterThan(100);

    const scaledDoc = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument());
    const anyScaledUp = (scaledDoc?.objects ?? []).some(
      (obj) => obj.scale > 1.001 || (obj.scaleX ?? obj.scale) > 1.001 || (obj.scaleY ?? obj.scale) > 1.001,
    );
    expect(anyScaledUp, 'Expected document object scale to reflect + step').toBe(true);

    // Undo reverts cleanly in 1 step
    const undoBtn = page.getByTestId('btn-undo');
    await expect(undoBtn).toBeEnabled();
    await undoBtn.click();

    const revertedDoc = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument());
    const allBackToNominal = (revertedDoc?.objects ?? []).every(
      (obj) =>
        Math.abs(obj.scale - 1) < 0.001 &&
        (obj.scaleX === undefined || Math.abs(obj.scaleX - 1) < 0.001) &&
        (obj.scaleY === undefined || Math.abs(obj.scaleY - 1) < 0.001),
    );
    expect(allBackToNominal, 'Expected 1 Undo click to revert scale back to 100%').toBe(true);
    if (await btnReset.isVisible()) {
      expect(parsePercentLabel(await btnReset.innerText())).toBe(100);
    }

    // Re-select if needed, step up again, then click btn-scale-reset -> returns to 100%
    if (!(await pill.isVisible())) {
      await selectPopupObjectOnStage(page, canvas);
    }
    await btnUp.click();
    expect(parsePercentLabel(await btnReset.innerText())).toBeGreaterThan(100);
    await btnReset.click();
    expect(parsePercentLabel(await btnReset.innerText())).toBe(100);

    // Step down -> decreases below 100%, then reset back to 100%
    await btnDown.click();
    expect(parsePercentLabel(await btnReset.innerText())).toBeLessThan(100);
    await btnReset.click();
    expect(parsePercentLabel(await btnReset.innerText())).toBe(100);

    // Perform smooth pointer drag move on the WebGL2 canvas (exercises 60fps drag path)
    await page.mouse.move(clickPoint.x, clickPoint.y);
    await page.mouse.down();
    await page.mouse.move(clickPoint.x + 14, clickPoint.y, { steps: 6 });
    await page.mouse.move(clickPoint.x + 26, clickPoint.y - 2, { steps: 6 });
    await page.mouse.up();

    // Perform a pointer drag near the selected object's upper-right 3D resize handle zone + Escape cancel check
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (canvasBox) {
      const topRightCorner = projectStagePointToViewport(
        canvasBox,
        objectAnchor[0] + 18,
        objectAnchor[1] + 18,
        objectAnchor[2],
      );
      await page.mouse.move(topRightCorner.x, topRightCorner.y);
      await page.mouse.down();
      await page.mouse.move(topRightCorner.x + 12, topRightCorner.y - 12, { steps: 6 });
      await page.mouse.up();

      // Start another drag and cancel with Escape
      await page.mouse.move(topRightCorner.x, topRightCorner.y);
      await page.mouse.down();
      await page.mouse.move(topRightCorner.x + 10, topRightCorner.y - 8, { steps: 4 });
      await page.keyboard.press('Escape');
      await page.mouse.up();
    }

    // Stage remains actively rendered and healthy after drag + resize interactions
    const stats = await sampleCanvasStats(canvas);
    expect(stats.nonEmptyPixels).toBeGreaterThan(500);
    expect(stats.uniqueSampleColors).toBeGreaterThan(8);
  });

  test('R9/R17 & Bug B4: Free Title Plate button sits at top of Decor & Title, opens Selection Pill focusing/selecting titleInput, and syncs German edits', async ({
    page,
  }) => {
    const canvas = await waitForStageReady(page);
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (!canvasBox) {
      throw new Error('Stage canvas bounding box missing');
    }

    // 1. Starters launch clean without a forced default caption (R17)
    const initialCaption = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(initialCaption).toBeUndefined();

    // Open Decor & Title and confirm Title Plate card sits at the TOP strictly above stamps-section
    await page.getByTestId('palette-tab-decor').click();
    const titlePlateSection = page.getByTestId('title-plate-section');
    const addTitlePlateBtn = page.getByTestId('btn-add-title-plate');
    const stampsSection = page.getByTestId('stamps-section');
    await expect(titlePlateSection).toBeVisible();
    await expect(addTitlePlateBtn).toBeVisible();

    const plateCardBox = await titlePlateSection.boundingBox();
    const stampsBox = await stampsSection.boundingBox();
    expect(plateCardBox).not.toBeNull();
    expect(stampsBox).not.toBeNull();
    if (plateCardBox && stampsBox) {
      expect(
        plateCardBox.y,
        `Expected title-plate-section (y=${plateCardBox.y}) above stamps-section (y=${stampsBox.y})`,
      ).toBeLessThan(stampsBox.y);
    }

    // 2. Click "+ Add Title Plate" -> places free plate on stage, opens Selection Pill, focuses & selects titleInput
    await addTitlePlateBtn.click();
    const selectionPill = page.getByTestId('selection-pill');
    const titleInput = page.getByTestId('caption-title-input');
    const authorInput = page.getByTestId('caption-author-input');
    await expect(selectionPill).toBeVisible();
    await expect(page.getByTestId('caption-selection-controls')).toBeVisible();
    await expect(titleInput).toBeFocused();

    const selectionState = await titleInput.evaluate((el) => {
      const input = el as HTMLInputElement;
      return {
        value: input.value,
        selectionStart: input.selectionStart,
        selectionEnd: input.selectionEnd,
      };
    });
    expect(selectionState.value.length).toBeGreaterThan(0);
    expect(selectionState.selectionStart).toBe(0);
    expect(selectionState.selectionEnd).toBe(selectionState.value.length);

    // 3. Delete plate -> removes doc.caption cleanly (zero empty placeholder ghost left behind)
    await page.getByTestId('btn-delete').click();
    const clearedCaption = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(clearedCaption).toBeUndefined();
    await expect(selectionPill).toBeHidden();

    // 4. Bug B4: Switch to Storybook Castle starter, switch locale to DE, place Title Plate & verify German edits persist
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('world-card-storybook-castle').click();

    const localeBtn = page.getByTestId('btn-locale');
    const tabBuild = page.getByTestId('tab-build');
    if (!/Welt bauen/i.test((await tabBuild.innerText()).trim())) {
      await localeBtn.click();
    }
    await expect(tabBuild).toContainText(/Welt bauen/i);

    await page.getByTestId('palette-tab-decor').click();
    await addTitlePlateBtn.click();
    await expect(titleInput).toBeVisible();
    await expect(titleInput).toBeFocused();

    // Edit German title & author
    await titleInput.fill('Meine Ritterburg');
    await authorInput.fill('Klasse 3b');

    const germanCaption = await page.evaluate(() => window.__FOLDORIO_DEBUG__?.getDocument().caption);
    expect(germanCaption).toBeDefined();
    expect(germanCaption?.titleDe ?? germanCaption?.title).toBe('Meine Ritterburg');
    expect(germanCaption?.authorDe ?? germanCaption?.author).toBe('Klasse 3b');

    // Re-sync UI by switching palette tabs & re-selecting the plate via btn-add-title-plate
    await page.getByTestId('palette-tab-worlds').click();
    await page.getByTestId('palette-tab-decor').click();
    await addTitlePlateBtn.click();
    await expect(titleInput).toHaveValue('Meine Ritterburg');
    await expect(authorInput).toHaveValue('Klasse 3b');

    // Also verify clicking the 3D plate on the canvas selects it cleanly
    const stageDims = await page.evaluate(() => {
      const doc = window.__FOLDORIO_DEBUG__?.getDocument();
      return {
        xMm: doc?.caption?.xMm ?? 0,
        yMm: doc?.caption?.yMm ?? 48,
      };
    });
    const plaqueCenter = projectStagePointToViewport(canvasBox, stageDims.xMm, 0.5, stageDims.yMm);
    await page.mouse.click(plaqueCenter.x, plaqueCenter.y);
    await expect(selectionPill).toBeVisible();
    await expect(titleInput).toHaveValue('Meine Ritterburg');
  });
});
