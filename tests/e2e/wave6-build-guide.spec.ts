import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SHOTS_DIR =
  process.env.FOLDORIO_WAVE6_SHOTS_DIR ??
  '/Users/manuelmoepert/.gemini/antigravity/brain/76d221ab-babe-4d23-8a75-8508c8acbf34/wave6-shots';

interface RuntimeTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly externalRequests: string[];
}

interface BuildGuideDebugSnapshot {
  readonly active: boolean;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly kind: string | null;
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

async function assertWithinViewportNoOverflow(
  page: Page,
  locator: Locator,
  label: string,
): Promise<{ x: number; y: number; width: number; height: number }> {
  await expect(locator, `${label} must be visible`).toBeVisible();
  const box = await locator.boundingBox();
  const viewport = page.viewportSize();
  expect(box, `${label} must have a bounding box`).not.toBeNull();
  expect(viewport, 'Viewport must be defined').not.toBeNull();

  if (!box || !viewport) {
    throw new Error(`Missing box or viewport for ${label}`);
  }

  expect(box.x, `${label} left edge inside viewport`).toBeGreaterThanOrEqual(-0.5);
  expect(box.y, `${label} top edge inside viewport`).toBeGreaterThanOrEqual(-0.5);
  expect(
    box.x + box.width,
    `${label} right edge (${box.x + box.width}) within viewport width (${viewport.width})`,
  ).toBeLessThanOrEqual(viewport.width + 1);
  expect(
    box.y + box.height,
    `${label} bottom edge (${box.y + box.height}) within viewport height (${viewport.height})`,
  ).toBeLessThanOrEqual(viewport.height + 1);

  const overflow = await locator.evaluate((el) => {
    if (!(el instanceof HTMLElement)) return { scrollW: 0, clientW: 0 };
    return {
      scrollW: el.scrollWidth,
      clientW: el.clientWidth,
    };
  });
  expect(
    overflow.scrollW,
    `${label} must not horizontally overflow (scrollWidth=${overflow.scrollW}, clientWidth=${overflow.clientW})`,
  ).toBeLessThanOrEqual(overflow.clientW + 2);

  return box;
}

async function assertTouchTarget44(page: Page, locator: Locator, label: string): Promise<void> {
  const box = await assertWithinViewportNoOverflow(page, locator, label);
  expect(box.width, `${label} width (${box.width}px) >= 44px`).toBeGreaterThanOrEqual(43.5);
  expect(box.height, `${label} height (${box.height}px) >= 44px`).toBeGreaterThanOrEqual(43.5);
}

async function assertGuideBarControlsLayout(page: Page, contextLabel: string): Promise<void> {
  const guideBar = page.getByTestId('build-guide-bar');
  await assertWithinViewportNoOverflow(page, guideBar, `build-guide-bar (${contextLabel})`);

  for (const testId of [
    'btn-guide-prev',
    'btn-guide-play-fold',
    'btn-guide-next',
    'btn-guide-exit',
  ] as const) {
    await assertTouchTarget44(page, page.getByTestId(testId), `${testId} (${contextLabel})`);
  }

  const docOverflow = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth,
  }));
  expect(
    docOverflow.scrollW,
    `Document horizontal overflow in ${contextLabel}`,
  ).toBeLessThanOrEqual(docOverflow.innerW + 1);
}

async function ensureEnglishLocale(page: Page): Promise<void> {
  const tabBuild = page.getByTestId('tab-build');
  const text = (await tabBuild.innerText()).trim();
  if (!/Build/i.test(text)) {
    await page.getByTestId('btn-locale').click();
    await expect(tabBuild).toContainText(/Build/i);
  }
}

async function readDebugGuideState(page: Page): Promise<BuildGuideDebugSnapshot | null> {
  return page.evaluate(() => {
    const dbg = window.__FOLDORIO_DEBUG__ as
      | (typeof window.__FOLDORIO_DEBUG__ & {
          getBuildGuideState?: () => BuildGuideDebugSnapshot;
        })
      | undefined;
    return dbg?.getBuildGuideState ? dbg.getBuildGuideState() : null;
  });
}

async function readAngleDeg(page: Page): Promise<number> {
  return page.evaluate(() => {
    const dbg = window.__FOLDORIO_DEBUG__;
    if (!dbg) throw new Error('Missing window.__FOLDORIO_DEBUG__');
    return dbg.getAngleDeg();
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
    return rect.left < window.innerWidth - 4 && rect.right > 4;
  });
}

test.describe('Foldorio Wave 6 Interactive 3D Build Guide E2E', () => {
  let tracker: RuntimeTracker;

  test.beforeEach(async ({ page }) => {
    tracker = attachRuntimeTracker(page);
    await page.goto('/');
    await page.locator('[data-testid="stage-viewport"] canvas').waitFor({ state: 'visible' });
    await page.waitForTimeout(350);
    await ensureEnglishLocale(page);
  });

  test.afterEach(() => {
    expect(tracker.consoleErrors, 'Expected zero console errors').toEqual([]);
    expect(tracker.pageErrors, 'Expected zero uncaught page errors').toEqual([]);
    expect(tracker.externalRequests, 'Expected zero external network requests').toEqual([]);
  });

  test('verifies Fold Bar entry, full Build Guide stepping, Show Fold animation, EN/DE live toggle, keyboard shortcuts, Print Sheet shortcut, and clean exit', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const foldBar = page.locator('.f-foldbar');
    const buildGuideBtn = page.getByTestId('btn-build-guide');
    const guideBar = page.getByTestId('build-guide-bar');
    const progress = page.getByTestId('guide-progress');
    const pieceCode = page.getByTestId('guide-piece-code');
    const stepTitle = page.getByTestId('guide-step-title');
    const stepCue = page.getByTestId('guide-step-cue');
    const prevBtn = page.getByTestId('btn-guide-prev');
    const playFoldBtn = page.getByTestId('btn-guide-play-fold');
    const nextBtn = page.getByTestId('btn-guide-next');
    const exitBtn = page.getByTestId('btn-guide-exit');
    const localeBtn = page.getByTestId('btn-locale');

    // 1. Fold Bar entry button visible, within viewport, no overflow, >= 44x44 touch target
    await assertWithinViewportNoOverflow(page, foldBar, 'Fold Bar (EN)');
    await assertTouchTarget44(page, buildGuideBtn, 'btn-build-guide (EN)');

    // Also verify Fold Bar does not overflow in DE ("Bastelanleitung" is longer)
    await localeBtn.click();
    await expect(buildGuideBtn).toContainText(/Bastelanleitung/i);
    await assertWithinViewportNoOverflow(page, foldBar, 'Fold Bar (DE)');
    await assertTouchTarget44(page, buildGuideBtn, 'btn-build-guide (DE)');
    await localeBtn.click();
    await expect(buildGuideBtn).toContainText(/Build Guide/i);

    // 2. Click btn-build-guide: Fold Bar hides, build-guide-bar opens on Step 1 (Stage Base)
    await buildGuideBtn.click();
    await expect(foldBar).toBeHidden();
    await expect(guideBar).toBeVisible();

    const step1Text = (await progress.innerText()).trim();
    const match = step1Text.match(/Step\s+(\d+)\s+of\s+(\d+)/i);
    expect(match, `Expected "Step 1 of N" progress badge, got "${step1Text}"`).not.toBeNull();
    const totalSteps = Number.parseInt(match?.[2] ?? '0', 10);
    expect(Number.parseInt(match?.[1] ?? '0', 10)).toBe(1);
    expect(totalSteps, 'Storybook Castle should have >= 4 guide steps (base + popups + standees)').toBeGreaterThanOrEqual(4);

    await expect(prevBtn).toBeDisabled();
    await expect(nextBtn).toBeEnabled();
    await expect(exitBtn).toBeEnabled();
    await expect(stepTitle).toContainText(/Stage Base/i);
    await expect(stepCue).toContainText(/valley|90°/i);

    const dbgStep1 = await readDebugGuideState(page);
    if (dbgStep1) {
      expect(dbgStep1.active).toBe(true);
      expect(dbgStep1.stepIndex).toBe(0);
      expect(dbgStep1.totalSteps).toBe(totalSteps);
      expect(dbgStep1.kind).toBe('stage-base');
    }

    // 3. Build Guide Bar fits cleanly in viewport and all controls are >= 44x44 px
    await assertGuideBarControlsLayout(page, 'Step 1 EN');
    const step1Stats = await sampleCanvasStats(canvas);
    expect(step1Stats.nonEmptyPixels).toBeGreaterThan(500);
    expect(step1Stats.uniqueSampleColors).toBeGreaterThan(8);

    // 4. Step to Step 2 (first Pop-Up mechanism P1 / P1a)
    await nextBtn.click();
    await expect(progress).toContainText(`Step 2 of ${totalSteps}`);
    await expect(prevBtn).toBeEnabled();
    await expect(pieceCode).toBeVisible();
    await expect(pieceCode).toHaveText(/^P1a?$/);

    const tabPills = page.getByTestId('guide-tab-pill');
    const tabCount = await tabPills.count();
    expect(tabCount, 'Step 2 pop-up piece must display numbered glue tab pills').toBeGreaterThanOrEqual(1);

    const tabNumbers: number[] = [];
    for (let i = 0; i < tabCount; i++) {
      const pillText = (await tabPills.nth(i).innerText()).trim();
      const numMatch = pillText.match(/Tab\s+(\d+)/i);
      expect(numMatch, `Expected "Tab N" pill text, got "${pillText}"`).not.toBeNull();
      if (numMatch?.[1]) {
        tabNumbers.push(Number.parseInt(numMatch[1], 10));
      }
    }
    const step2CueText = (await stepCue.innerText()).trim();
    for (const tabNum of tabNumbers) {
      expect(
        step2CueText,
        `Step 2 cue "${step2CueText}" must name exact tab number ${tabNum}`,
      ).toContain(String(tabNum));
    }
    await assertGuideBarControlsLayout(page, 'Step 2 EN');

    // 5. Trigger "Show Fold" and verify fold angle animates & completes smoothly
    // Install an in-page rAF recorder before clicking so software-WebGL2 click latency
    // never misses the middle of the ~1100ms fold sweep.
    const foldTracePromise = page.evaluate(() => {
      return new Promise<{
        readonly frames: { readonly dt: number; readonly angle: number; readonly running: boolean }[];
        readonly sawRunningClass: boolean;
      }>((resolve) => {
        const frames: { readonly dt: number; readonly angle: number; readonly running: boolean }[] = [];
        let sawRunningClass = false;
        const btn = document.querySelector('[data-testid="btn-guide-play-fold"]');
        const startedAt = performance.now();
        let sawStart = false;
        let idleFramesAfterStart = 0;

        const record = (): void => {
          const dbg = window.__FOLDORIO_DEBUG__;
          const angle = dbg ? dbg.getAngleDeg() : 90;
          const running = Boolean(btn?.classList.contains('is-running'));
          frames.push({
            dt: Math.round(performance.now() - startedAt),
            angle: Number(angle.toFixed(2)),
            running,
          });
          if (running) {
            sawRunningClass = true;
            sawStart = true;
            idleFramesAfterStart = 0;
          } else if (sawStart) {
            idleFramesAfterStart += 1;
          }
          const elapsed = performance.now() - startedAt;
          if ((sawStart && idleFramesAfterStart >= 3) || elapsed > 15000) {
            resolve({ frames, sawRunningClass });
            return;
          }
          window.requestAnimationFrame(record);
        };
        window.requestAnimationFrame(record);
      });
    });

    await playFoldBtn.click();
    const foldTrace = await foldTracePromise;
    const angles = foldTrace.frames.map((f) => f.angle);
    const minAngle = Math.min(...angles);
    const maxAngle = Math.max(...angles);
    expect(foldTrace.sawRunningClass, 'Expected btn-guide-play-fold to enter .is-running state').toBe(true);
    expect(
      maxAngle - minAngle,
      `Expected "Show Fold" to visibly animate fold angle (min=${minAngle.toFixed(1)}°, max=${maxAngle.toFixed(1)}°, trace=${JSON.stringify(foldTrace.frames)})`,
    ).toBeGreaterThanOrEqual(20);
    // Allow animation to settle back to recommended resting angle (~90°)
    await expect.poll(async () => Math.abs((await readAngleDeg(page)) - 90), { timeout: 10000 }).toBeLessThanOrEqual(2);

    const postFoldStats = await sampleCanvasStats(canvas);
    expect(postFoldStats.nonEmptyPixels).toBeGreaterThan(500);
    expect(postFoldStats.uniqueSampleColors).toBeGreaterThan(8);

    // 6. Toggle EN <-> DE mid-guide on Step 2 (mechanism step) without losing step index or overflowing
    await localeBtn.click();
    await expect(guideBar).toBeVisible();
    await expect(progress).toContainText(`Schritt 2 von ${totalSteps}`);
    await expect(prevBtn).toContainText(/Zurück/i);
    await expect(nextBtn).toContainText(/Weiter/i);
    await expect(playFoldBtn).toContainText(/Faltung zeigen/i);
    await expect(exitBtn).toContainText(/Fertig/i);
    await expect(tabPills.first()).toContainText(/Lasche\s+\d+/i);
    await expect(stepCue).toContainText(/Lasche/i);
    await assertGuideBarControlsLayout(page, 'Step 2 DE');

    const dbgStep2De = await readDebugGuideState(page);
    if (dbgStep2De) {
      expect(dbgStep2De.active).toBe(true);
      expect(dbgStep2De.stepIndex).toBe(1);
    }

    // Toggle back to EN — must preserve Step 2
    await localeBtn.click();
    await expect(progress).toContainText(`Step 2 of ${totalSteps}`);
    await expect(prevBtn).toContainText(/Prev/i);
    await expect(nextBtn).toContainText(/Next/i);
    await expect(playFoldBtn).toContainText(/Show Fold/i);
    await expect(exitBtn).toContainText(/Done/i);
    await expect(tabPills.first()).toContainText(/Tab\s+\d+/i);

    // Continue stepping through remaining pop-up steps to the Final Step (Standees)
    for (let stepNum = 3; stepNum <= totalSteps; stepNum++) {
      await nextBtn.click();
      await expect(progress).toContainText(`Step ${stepNum} of ${totalSteps}`);
      await page.waitForTimeout(120);
      const stats = await sampleCanvasStats(canvas);
      expect(stats.nonEmptyPixels).toBeGreaterThan(500);
      expect(stats.uniqueSampleColors).toBeGreaterThan(8);
    }

    // Final Step (Standees) assertions
    await expect(nextBtn).toBeDisabled();
    await expect(prevBtn).toBeEnabled();
    await expect(exitBtn).toBeEnabled();
    await expect(stepTitle).toContainText(/Characters|Standee/i);
    await expect(pieceCode).toContainText(/^C\d+/);
    await assertGuideBarControlsLayout(page, 'Final Step EN');

    const dbgFinal = await readDebugGuideState(page);
    if (dbgFinal) {
      expect(dbgFinal.active).toBe(true);
      expect(dbgFinal.stepIndex).toBe(totalSteps - 1);
      expect(dbgFinal.kind).toBe('standees');
    }

    // 7. Keyboard shortcuts: ArrowLeft -> previous step, ArrowRight -> final step, Escape -> exits cleanly
    await page.keyboard.press('ArrowLeft');
    await expect(progress).toContainText(`Step ${totalSteps - 1} of ${totalSteps}`);
    await page.keyboard.press('ArrowRight');
    await expect(progress).toContainText(`Step ${totalSteps} of ${totalSteps}`);
    await page.keyboard.press('Escape');
    await expect(guideBar).toBeHidden();
    await expect(foldBar).toBeVisible();

    // Print Sheet shortcut: switch to Print Sheet, click btn-print-build-guide -> back to Build tab at Step 1
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();

    const printGuideBtn = page.getByTestId('btn-print-build-guide');
    await expect(printGuideBtn).toBeVisible();
    const printGuideBox = await printGuideBtn.boundingBox();
    expect(printGuideBox, 'btn-print-build-guide must have bounding box').not.toBeNull();
    if (printGuideBox) {
      expect(printGuideBox.height, 'btn-print-build-guide height >= 44px').toBeGreaterThanOrEqual(43.5);
    }

    await printGuideBtn.click();
    await expect(page.getByTestId('stage-viewport')).toBeVisible();
    await expect(guideBar).toBeVisible();
    await expect(foldBar).toBeHidden();
    await expect(progress).toContainText(`Step 1 of ${totalSteps}`);
    await expect(prevBtn).toBeDisabled();

    // 8. Exiting via Done button restores Fold Bar cleanly
    await exitBtn.click();
    await expect(guideBar).toBeHidden();
    await expect(foldBar).toBeVisible();
    const dbgAfterExit = await readDebugGuideState(page);
    if (dbgAfterExit) {
      expect(dbgAfterExit.active).toBe(false);
    }
  });

  test('captures full-window Wave 6 Build Guide screenshots on desktop and iPad (Step 1 Base, Step 2 Active Piece with Craft Pro collapsed, Final Step Standees)', async ({
    page,
  }, testInfo) => {
    await mkdir(SHOTS_DIR, { recursive: true });
    const prefix = testInfo.project.name === 'desktop-1280x800' ? 'desktop' : 'ipad';

    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const drawer = page.getByTestId('craft-pro-drawer');
    const buildGuideBtn = page.getByTestId('btn-build-guide');
    const guideBar = page.getByTestId('build-guide-bar');
    const progress = page.getByTestId('guide-progress');
    const nextBtn = page.getByTestId('btn-guide-next');

    // Confirm Craft Pro drawer is collapsed so Build Guide overlays prove they render automatically
    expect(await isDrawerExpanded(drawer), 'Craft Pro drawer must be collapsed by default').toBe(false);

    // Enter Build Guide at Step 1 (Stage Base)
    await buildGuideBtn.click();
    await expect(guideBar).toBeVisible();
    await page.waitForTimeout(400);

    const step1Text = (await progress.innerText()).trim();
    const totalMatch = step1Text.match(/Step\s+1\s+of\s+(\d+)/i);
    expect(totalMatch).not.toBeNull();
    const totalSteps = Number.parseInt(totalMatch?.[1] ?? '0', 10);
    expect(totalSteps).toBeGreaterThanOrEqual(4);

    await assertGuideBarControlsLayout(page, `${prefix} Step 1 screenshot`);
    const s1Stats = await sampleCanvasStats(canvas);
    expect(s1Stats.uniqueSampleColors).toBeGreaterThan(8);
    await page.screenshot({ path: path.join(SHOTS_DIR, `${prefix}-step1-stage-base.png`) });

    // Step 2 (Active Pop-Up Piece P1 / P1a with numbered glue tabs & fold lines, upcoming ghosted)
    await nextBtn.click();
    await expect(progress).toContainText(`Step 2 of ${totalSteps}`);
    await expect(page.getByTestId('guide-piece-code')).toHaveText(/^P1a?$/);
    await page.waitForTimeout(450);

    expect(await isDrawerExpanded(drawer), 'Craft Pro drawer stays collapsed on Step 2').toBe(false);
    await assertGuideBarControlsLayout(page, `${prefix} Step 2 screenshot`);
    const s2Stats = await sampleCanvasStats(canvas);
    expect(s2Stats.uniqueSampleColors).toBeGreaterThan(8);
    await page.screenshot({ path: path.join(SHOTS_DIR, `${prefix}-step2-active-piece.png`) });

    // Advance to Final Step (Standees highlighted)
    for (let step = 3; step <= totalSteps; step++) {
      await nextBtn.click();
      await expect(progress).toContainText(`Step ${step} of ${totalSteps}`);
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(350);

    await expect(nextBtn).toBeDisabled();
    await assertGuideBarControlsLayout(page, `${prefix} Final Step screenshot`);
    const sFinalStats = await sampleCanvasStats(canvas);
    expect(sFinalStats.uniqueSampleColors).toBeGreaterThan(8);
    await page.screenshot({ path: path.join(SHOTS_DIR, `${prefix}-final-standees.png`) });
  });
});
