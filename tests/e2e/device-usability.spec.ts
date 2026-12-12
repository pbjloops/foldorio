import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

const AUDIT_REPORT_DIR = process.env.FOLDORIO_AUDIT_REPORT_DIR?.trim() || '';
const AUDIT_SHOTS_DIR = process.env.FOLDORIO_AUDIT_SHOTS_DIR?.trim() || '';
const AUDIT_SHOT_PREFIX = process.env.FOLDORIO_AUDIT_SHOT_PREFIX?.trim() || 'audit-';

type LocaleCode = 'de' | 'en';

interface ClippedControlFinding {
  readonly selector: string;
  readonly testId: string | null;
  readonly text: string;
  readonly scrollWidth: number;
  readonly clientWidth: number;
  readonly rangeOverflowLeft: number;
  readonly rangeOverflowRight: number;
  readonly rangeOverflowY: number;
  readonly width: number;
  readonly height: number;
  readonly offscreenRightPx: number;
}

interface HudOverlapFinding {
  readonly a: string;
  readonly b: string;
  readonly overlapWidth: number;
  readonly overlapHeight: number;
  readonly overlapArea: number;
}

interface TouchTargetFinding {
  readonly selector: string;
  readonly testId: string | null;
  readonly text: string;
  readonly width: number;
  readonly height: number;
  readonly isSwatch: boolean;
}

interface StateAuditResult {
  readonly project: string;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly hasTouch: boolean;
  readonly locale: LocaleCode;
  readonly state: string;
  readonly docOverflowPx: number;
  readonly overflowingElements: readonly {
    readonly selector: string;
    readonly rightPx: number;
    readonly overflowPx: number;
  }[];
  readonly clippedControls: readonly ClippedControlFinding[];
  readonly hudOverlaps: readonly HudOverlapFinding[];
  readonly hudRects: Record<
    string,
    { readonly top: number; readonly bottom: number; readonly height: number; readonly width: number }
  >;
  readonly stageViewportHeight: number;
  readonly stageUnobstructedHeight: number;
  readonly stageUnobstructedPct: number;
  readonly smallTouchTargets: readonly TouchTargetFinding[];
  readonly modalOverflow?: {
    readonly testId: string;
    readonly outOfViewportX: number;
    readonly outOfViewportY: number;
    readonly scrollOverflowX: number;
  };
  readonly interactionErrors: readonly string[];
}

interface RuntimeTracker {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
}

function attachRuntimeTracker(page: Page): RuntimeTracker {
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

async function captureShot(page: Page, filename: string): Promise<void> {
  if (!AUDIT_SHOTS_DIR) {
    return;
  }
  await mkdir(AUDIT_SHOTS_DIR, { recursive: true });
  await page.waitForTimeout(220);
  await page.screenshot({
    path: path.join(AUDIT_SHOTS_DIR, `${AUDIT_SHOT_PREFIX}${filename}`),
    fullPage: false,
  });
}

async function recordAudit(result: StateAuditResult): Promise<void> {
  if (!AUDIT_REPORT_DIR) {
    return;
  }
  await mkdir(AUDIT_REPORT_DIR, { recursive: true });
  await appendFile(
    path.join(AUDIT_REPORT_DIR, 'audit-results.jsonl'),
    `${JSON.stringify(result)}\n`,
    'utf-8',
  );
}

const MIN_UNOBSTRUCTED_STAGE_HEIGHT_BY_PROJECT: Record<string, number> = {
  'phone-portrait-sm': 240,
  'phone-portrait': 260,
  'phone-landscape': 180,
  'tablet-portrait': 340,
  'tablet-landscape': 460,
  desktop: 480,
};

async function runDomAudit(
  page: Page,
  meta: {
    readonly project: string;
    readonly hasTouch: boolean;
    readonly locale: LocaleCode;
    readonly state: string;
    readonly activeModalTestId?: string;
    readonly interactionErrors: readonly string[];
  },
): Promise<StateAuditResult> {
  const raw = await page.evaluate(
    ({ hasTouch, activeModalTestId }) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const docOverflowPx = Math.max(0, Math.round(document.documentElement.scrollWidth - vw));

      const describeEl = (el: Element): string => {
        const tag = el.tagName.toLowerCase();
        const tid = el.getAttribute('data-testid');
        if (tid) return `[data-testid="${tid}"]`;
        const cls = Array.from(el.classList)
          .filter((c) => c.startsWith('f-'))
          .slice(0, 3)
          .join('.');
        return cls ? `${tag}.${cls}` : tag;
      };

      const isTrulyVisible = (el: Element): boolean => {
        if (!(el instanceof HTMLElement)) return false;
        let cur: HTMLElement | null = el;
        while (cur) {
          if (cur.hasAttribute('hidden') || cur.classList.contains('hidden')) return false;
          const st = window.getComputedStyle(cur);
          if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.05) {
            return false;
          }
          if (cur.getAttribute('aria-hidden') === 'true') return false;
          cur = cur.parentElement;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width <= 1 || rect.height <= 1) return false;
        // Skip off-screen closed Craft Pro drawer
        const proDrawer = el.closest('.f-pro-drawer');
        if (proDrawer) {
          const dr = proDrawer.getBoundingClientRect();
          if (dr.left >= vw - 2 || dr.right <= 2) return false;
        }
        return true;
      };

      const isInsideHScroller = (el: Element): boolean => {
        let cur = el.parentElement;
        while (cur && cur !== document.body && cur !== document.documentElement) {
          const st = window.getComputedStyle(cur);
          if (
            (st.overflowX === 'auto' || st.overflowX === 'scroll') &&
            cur.scrollWidth > cur.clientWidth + 2
          ) {
            return true;
          }
          cur = cur.parentElement;
        }
        return false;
      };

      // 1. Widest overflowing elements causing horizontal document overflow
      const overflowingElements: { selector: string; rightPx: number; overflowPx: number }[] = [];
      if (docOverflowPx > 1) {
        const allEls = document.querySelectorAll('header, nav, aside, main, section, div, button');
        for (const el of allEls) {
          if (!isTrulyVisible(el) || isInsideHScroller(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.right > vw + 2) {
            overflowingElements.push({
              selector: describeEl(el),
              rightPx: Math.round(r.right),
              overflowPx: Math.round(r.right - vw),
            });
          }
        }
        overflowingElements.sort((a, b) => b.overflowPx - a.overflowPx);
      }

      // 2. Clipped or truncated text on interactive controls
      const controlSelector = [
        'button',
        '[role="tab"]',
        '.f-chip-btn',
        '.f-choice-btn',
        '.f-backup-btn',
        '.f-palette-tab',
        '.f-btn',
        '.f-sel-btn',
        '.f-seg-btn',
        '.f-custom-cta-btn',
      ].join(', ');

      const clippedControls: ClippedControlFinding[] = [];
      const seenControls = new Set<Element>();

      for (const el of document.querySelectorAll(controlSelector)) {
        if (seenControls.has(el)) continue;
        seenControls.add(el);
        if (!isTrulyVisible(el)) continue;
        if (!(el instanceof HTMLElement)) continue;

        const rect = el.getBoundingClientRect();
        const st = window.getComputedStyle(el);
        const padL = parseFloat(st.paddingLeft) || 0;
        const padR = parseFloat(st.paddingRight) || 0;
        const padT = parseFloat(st.paddingTop) || 0;
        const padB = parseFloat(st.paddingBottom) || 0;
        const borderL = parseFloat(st.borderLeftWidth) || 0;
        const borderR = parseFloat(st.borderRightWidth) || 0;
        const borderT = parseFloat(st.borderTopWidth) || 0;
        const borderB = parseFloat(st.borderBottomWidth) || 0;

        const innerLeft = rect.left + borderL + padL;
        const innerRight = rect.right - borderR - padR;
        const innerTop = rect.top + borderT + padT;
        const innerBottom = rect.bottom - borderB - padB;

        const scrollOverflowX = Math.round(el.scrollWidth - el.clientWidth);

        // Measure actual text ranges inside the button to catch flex-centered overflow:hidden clipping
        let maxLeftOverflow = 0;
        let maxRightOverflow = 0;
        let maxYOverflow = 0;

        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
          const textVal = node.textContent?.trim() ?? '';
          const parentEl = node.parentElement;
          if (textVal.length > 0 && parentEl) {
            const pst = window.getComputedStyle(parentEl);
            const isSrOnly =
              pst.position === 'absolute' &&
              parseFloat(pst.width) <= 2 &&
              parseFloat(pst.height) <= 2;
            const isHiddenSpan = pst.display === 'none' || pst.visibility === 'hidden';
            if (!isSrOnly && !isHiddenSpan) {
              const range = document.createRange();
              range.selectNodeContents(node);
              const tRect = range.getBoundingClientRect();
              if (tRect.width > 0 && tRect.height > 0) {
                const overL = innerLeft - tRect.left;
                const overR = tRect.right - innerRight;
                const overT = innerTop - tRect.top;
                const overB = tRect.bottom - innerBottom;
                if (overL > maxLeftOverflow) maxLeftOverflow = overL;
                if (overR > maxRightOverflow) maxRightOverflow = overR;
                const overY = Math.max(overT, overB);
                if (overY > maxYOverflow) maxYOverflow = overY;
              }
            }
          }
          node = walker.nextNode();
        }

        const offscreenRightPx =
          !isInsideHScroller(el) && rect.right > vw + 2 ? Math.round(rect.right - vw) : 0;

        const clipsText =
          scrollOverflowX > 1 ||
          maxLeftOverflow > 1.5 ||
          maxRightOverflow > 1.5 ||
          (maxYOverflow > 3 && (st.overflowY === 'hidden' || st.overflowY === 'clip')) ||
          offscreenRightPx > 2;

        if (clipsText) {
          const rawText = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
          clippedControls.push({
            selector: describeEl(el),
            testId: el.getAttribute('data-testid'),
            text: rawText.slice(0, 64),
            scrollWidth: el.scrollWidth,
            clientWidth: el.clientWidth,
            rangeOverflowLeft: Math.round(maxLeftOverflow * 10) / 10,
            rangeOverflowRight: Math.round(maxRightOverflow * 10) / 10,
            rangeOverflowY: Math.round(maxYOverflow * 10) / 10,
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            offscreenRightPx,
          });
        }
      }

      // 3. Floating HUD overlaps & unobstructed 3D stage vertical space
      const hudSelectors = [
        '.f-topbar',
        '.f-selection-pill',
        '.f-foldbar',
        '.f-warning-banner',
        '.f-book-spread-bar',
        '.f-palette',
      ] as const;

      const visibleHuds: {
        name: string;
        rect: DOMRect;
      }[] = [];
      const hudRects: Record<string, { top: number; bottom: number; height: number; width: number }> =
        {};

      for (const sel of hudSelectors) {
        const el = document.querySelector(sel);
        if (el && isTrulyVisible(el)) {
          const r = el.getBoundingClientRect();
          visibleHuds.push({ name: sel, rect: r });
          hudRects[sel] = {
            top: Math.round(r.top),
            bottom: Math.round(r.bottom),
            height: Math.round(r.height),
            width: Math.round(r.width),
          };
        }
      }

      const hudOverlaps: HudOverlapFinding[] = [];
      for (let i = 0; i < visibleHuds.length; i += 1) {
        for (let j = i + 1; j < visibleHuds.length; j += 1) {
          const a = visibleHuds[i]!;
          const b = visibleHuds[j]!;
          const ox = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
          const oy = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
          if (ox > 2 && oy > 2) {
            hudOverlaps.push({
              a: a.name,
              b: b.name,
              overlapWidth: Math.round(ox),
              overlapHeight: Math.round(oy),
              overlapArea: Math.round(ox * oy),
            });
          }
        }
      }

      let stageViewportHeight = 0;
      let stageUnobstructedHeight = 0;
      const stageEl = document.querySelector('.f-stage-viewport');
      if (stageEl && isTrulyVisible(stageEl)) {
        const sr = stageEl.getBoundingClientRect();
        stageViewportHeight = Math.round(sr.height);
        const blocked: [number, number][] = [];
        const overlaySelectors = [
          '.f-topbar',
          '.f-selection-pill',
          '.f-foldbar',
          '.f-warning-banner',
          '.f-book-spread-bar',
          '.f-nudge-banner',
          '.f-palette',
        ];
        for (const osel of overlaySelectors) {
          const oel = document.querySelector(osel);
          if (!oel || !isTrulyVisible(oel)) continue;
          const or = oel.getBoundingClientRect();
          const ox = Math.min(sr.right, or.right) - Math.max(sr.left, or.left);
          if (ox < sr.width * 0.25) continue;
          const top = Math.max(sr.top, or.top);
          const bot = Math.min(sr.bottom, or.bottom);
          if (bot > top + 1) {
            blocked.push([top, bot]);
          }
        }
        blocked.sort((a, b) => a[0] - b[0]);
        const merged: [number, number][] = [];
        for (const interval of blocked) {
          const prev = merged[merged.length - 1];
          if (!prev || interval[0] > prev[1]) {
            merged.push([interval[0], interval[1]]);
          } else {
            prev[1] = Math.max(prev[1], interval[1]);
          }
        }
        let cursor = sr.top;
        let maxGap = 0;
        for (const [bTop, bBot] of merged) {
          if (bTop > cursor) {
            maxGap = Math.max(maxGap, bTop - cursor);
          }
          cursor = Math.max(cursor, bBot);
        }
        if (sr.bottom > cursor) {
          maxGap = Math.max(maxGap, sr.bottom - cursor);
        }
        stageUnobstructedHeight = Math.round(maxGap);
      }

      // 4. Touch targets (< 44x44px) on touch viewports
      const smallTouchTargets: TouchTargetFinding[] = [];
      if (hasTouch) {
        const touchEls = document.querySelectorAll('button, [role="tab"], select, a[href]');
        for (const el of touchEls) {
          if (!isTrulyVisible(el)) continue;
          if (!(el instanceof HTMLElement)) continue;
          const r = el.getBoundingClientRect();
          if (r.bottom < 0 || r.top > vh) continue;
          if (r.width < 43.5 || r.height < 43.5) {
            const isSwatch =
              el.classList.contains('f-swatch-btn') ||
              el.classList.contains('f-backdrop-swatch') ||
              el.classList.contains('f-cover-swatch');
            smallTouchTargets.push({
              selector: describeEl(el),
              testId: el.getAttribute('data-testid'),
              text: (el.innerText || el.getAttribute('aria-label') || '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 32),
              width: Math.round(r.width),
              height: Math.round(r.height),
              isSwatch,
            });
          }
        }
      }

      // 5. Active modal bounds audit
      let modalOverflow:
        | { testId: string; outOfViewportX: number; outOfViewportY: number; scrollOverflowX: number }
        | undefined;
      if (activeModalTestId) {
        const modalEl = document.querySelector(`[data-testid="${activeModalTestId}"]`);
        if (modalEl instanceof HTMLElement && isTrulyVisible(modalEl)) {
          const card =
            (modalEl.querySelector('.f-modal, .f-modal-card') as HTMLElement | null) ?? modalEl;
          const mr = card.getBoundingClientRect();
          modalOverflow = {
            testId: activeModalTestId,
            outOfViewportX: Math.max(0, Math.round(Math.max(-mr.left, mr.right - vw))),
            outOfViewportY: Math.max(0, Math.round(Math.max(-mr.top, mr.bottom - vh))),
            scrollOverflowX: Math.max(0, Math.round(card.scrollWidth - card.clientWidth)),
          };
        }
      }

      return {
        viewport: { width: vw, height: vh },
        docOverflowPx,
        overflowingElements: overflowingElements.slice(0, 12),
        clippedControls,
        hudOverlaps,
        hudRects,
        stageViewportHeight,
        stageUnobstructedHeight,
        stageUnobstructedPct: vh > 0 ? Math.round((stageUnobstructedHeight / vh) * 100) : 0,
        smallTouchTargets,
        modalOverflow,
      };
    },
    { hasTouch: meta.hasTouch, activeModalTestId: meta.activeModalTestId ?? null },
  );

  const result: StateAuditResult = {
    project: meta.project,
    viewport: raw.viewport,
    hasTouch: meta.hasTouch,
    locale: meta.locale,
    state: meta.state,
    docOverflowPx: raw.docOverflowPx,
    overflowingElements: raw.overflowingElements,
    clippedControls: raw.clippedControls,
    hudOverlaps: raw.hudOverlaps,
    hudRects: raw.hudRects,
    stageViewportHeight: raw.stageViewportHeight,
    stageUnobstructedHeight: raw.stageUnobstructedHeight,
    stageUnobstructedPct: raw.stageUnobstructedPct,
    smallTouchTargets: raw.smallTouchTargets,
    modalOverflow: raw.modalOverflow,
    interactionErrors: meta.interactionErrors,
  };

  await recordAudit(result);

  if (!AUDIT_REPORT_DIR) {
    expect(
      result.interactionErrors,
      `[${result.project}/${result.locale}/${result.state}] Interaction errors`,
    ).toEqual([]);
    expect(
      result.docOverflowPx,
      `[${result.project}/${result.locale}/${result.state}] Horizontal document overflow: ${JSON.stringify(result.overflowingElements)}`,
    ).toBeLessThanOrEqual(1);
    expect(
      result.clippedControls,
      `[${result.project}/${result.locale}/${result.state}] Clipped controls detected`,
    ).toEqual([]);
    expect(
      result.hudOverlaps,
      `[${result.project}/${result.locale}/${result.state}] Floating HUD overlap detected`,
    ).toEqual([]);
    if (result.state === 'build-worlds-top') {
      const minStage = MIN_UNOBSTRUCTED_STAGE_HEIGHT_BY_PROJECT[result.project] ?? 200;
      expect(
        result.stageUnobstructedHeight,
        `[${result.project}/${result.locale}] Expected >= ${minStage}px unobstructed 3D stage height`,
      ).toBeGreaterThanOrEqual(minStage);
    }
    if (result.modalOverflow) {
      expect(
        result.modalOverflow.outOfViewportX,
        `[${result.project}/${result.locale}/${result.state}] Modal overflows viewport horizontally`,
      ).toBeLessThanOrEqual(2);
      expect(
        result.modalOverflow.scrollOverflowX,
        `[${result.project}/${result.locale}/${result.state}] Modal inner horizontal overflow`,
      ).toBeLessThanOrEqual(2);
    }
  }

  return result;
}

async function ensurePaletteOpen(page: Page, useTouch = false): Promise<void> {
  const palette = page.getByTestId('palette-drawer');
  const isCollapsed = await palette
    .evaluate((el) => el.classList.contains('is-collapsed'))
    .catch(() => false);
  if (!isCollapsed) return;

  const dockAdd = page.getByTestId('btn-dock-add');
  if ((await dockAdd.count()) > 0 && (await dockAdd.isVisible())) {
    if (useTouch) {
      await dockAdd.tap({ timeout: 2000 });
    } else {
      await dockAdd.click({ timeout: 2000 });
    }
    await page.waitForTimeout(160);
    return;
  }

  const toggleBtn = page.getByTestId('btn-palette-toggle');
  if ((await toggleBtn.count()) > 0 && (await toggleBtn.isVisible())) {
    if (useTouch) {
      await toggleBtn.tap({ timeout: 2000 });
    } else {
      await toggleBtn.click({ timeout: 2000 });
    }
    await page.waitForTimeout(160);
  }
}

async function safeClickTestId(
  page: Page,
  testId: string,
  errors: string[],
  timeout = 3000,
): Promise<boolean> {
  try {
    const loc = page.getByTestId(testId);
    if (await loc.isVisible()) {
      await loc.scrollIntoViewIfNeeded({ timeout });
      await loc.click({ timeout });
      return true;
    }
  } catch {
    // Fall through to check collapsed drawers/popovers
  }

  // 1. Mobile Add Sheet tucked -> expand via [+ Add] dock button if target lives inside palette
  try {
    const palette = page.getByTestId('palette-drawer');
    const isCollapsed = await palette
      .evaluate((el) => el.classList.contains('is-collapsed'))
      .catch(() => false);
    if (isCollapsed) {
      const insidePalette = (await palette.getByTestId(testId).count()) > 0;
      if (insidePalette) {
        await ensurePaletteOpen(page, false);
        const loc = page.getByTestId(testId);
        if (await loc.isVisible()) {
          await loc.scrollIntoViewIfNeeded({ timeout: 2000 });
          await loc.click({ timeout: 2000 });
          return true;
        }
      }
    }
  } catch {
    // Continue checking popovers/accordions
  }

  // 2. Print "More Print & Classroom Tools" accordion (v2.0)
  try {
    const printMore = page.getByTestId('print-more-accordion');
    if ((await printMore.count()) > 0 && (await printMore.isVisible())) {
      const insideMore = (await printMore.getByTestId(testId).count()) > 0;
      if (insideMore) {
        const isOpen = await printMore.evaluate((el) => (el as HTMLDetailsElement).open);
        if (!isOpen) {
          await printMore.locator('summary').click({ timeout: 1500 });
          await page.waitForTimeout(140);
        }
        const loc = page.getByTestId(testId);
        await loc.scrollIntoViewIfNeeded({ timeout: 2000 });
        await loc.click({ timeout: 2000 });
        return true;
      }
    }
  } catch {
    // Continue checking popovers
  }

  // 3. Multi-scene bar overflow actions popover (v2.0)
  try {
    const bookMoreBtn = page.getByTestId('btn-book-actions-more');
    if ((await bookMoreBtn.count()) > 0 && (await bookMoreBtn.isVisible())) {
      const menu = page.getByTestId('book-actions-menu');
      const insideBookMenu = (await menu.getByTestId(testId).count()) > 0;
      if (insideBookMenu) {
        if (!(await menu.isVisible())) {
          await bookMoreBtn.click({ timeout: 1500 });
          await page.waitForTimeout(120);
        }
        const loc = page.getByTestId(testId);
        await loc.scrollIntoViewIfNeeded({ timeout: 2000 });
        await loc.click({ timeout: 2000 });
        return true;
      }
    }
  } catch {
    // Continue checking topbar More menu
  }

  // 4. Studio Menu (⋯) popover in top bar
  try {
    const moreBtn = page.getByTestId('btn-topbar-more');
    if ((await moreBtn.count()) > 0 && (await moreBtn.isVisible())) {
      const menu = page.getByTestId('topbar-more-menu');
      const insideTopMenu = (await menu.getByTestId(testId).count()) > 0;
      if (insideTopMenu) {
        if (!(await menu.isVisible())) {
          await moreBtn.click({ timeout: 1500 });
          await page.waitForTimeout(120);
        }
        const loc = page.getByTestId(testId);
        await loc.scrollIntoViewIfNeeded({ timeout: 2000 });
        await loc.click({ timeout: 2000 });
        return true;
      }
    }
  } catch {
    // Fall through to final direct attempt for accurate error reporting
  }

  try {
    const loc = page.getByTestId(testId);
    await loc.scrollIntoViewIfNeeded({ timeout });
    await loc.click({ timeout });
    return true;
  } catch (err) {
    const msg = err instanceof Error ? err.message.split('\n')[0] : String(err);
    errors.push(`click(${testId}): ${msg}`);
    return false;
  }
}

async function waitForStage(page: Page): Promise<Locator> {
  const canvas = page.locator('[data-testid="stage-viewport"] canvas');
  await canvas.waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
  await page.waitForTimeout(260);
  return canvas;
}

async function selectExistingPopup(
  page: Page,
  canvas: Locator,
  errors: string[],
): Promise<boolean> {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const box = await canvas.boundingBox();
  if (!box || box.width < 40 || box.height < 40) {
    errors.push('stage canvas box too small for selecting a pop-up');
    return false;
  }

  // Probe the castle keep and side towers across portrait and landscape framing
  const probes: readonly (readonly [number, number])[] = [
    [0.5, 0.44],
    [0.5, 0.38],
    [0.5, 0.5],
    [0.28, 0.48],
    [0.72, 0.46],
    [0.34, 0.42],
    [0.66, 0.42],
    [0.5, 0.32],
  ];
  for (const [fx, fy] of probes) {
    await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy);
    await page.waitForTimeout(180);
    const pill = page.getByTestId('selection-pill');
    if (await pill.isVisible()) {
      const isStandee = await page.getByTestId('standee-backdrop-row').isVisible();
      const isCaption = await page.getByTestId('caption-selection-controls').isVisible();
      if (!isStandee && !isCaption) {
        return true;
      }
      await page.keyboard.press('Escape');
      await page.waitForTimeout(100);
    }
  }
  errors.push('Could not select an existing pop-up building on stage');
  return false;
}

async function placeItemByClick(
  page: Page,
  canvas: Locator,
  tabTestId: string,
  cardTestId: string,
  errors: string[],
  useTouch = false,
): Promise<boolean> {
  if (!(await safeClickTestId(page, tabTestId, errors))) return false;
  await page.waitForTimeout(120);
  const scopeAll = page.getByTestId('theme-scope-all');
  if ((await scopeAll.count()) > 0 && (await scopeAll.isVisible())) {
    await scopeAll.click({ timeout: 2000 }).catch(() => {});
  }
  if (!(await safeClickTestId(page, cardTestId, errors))) return false;
  await page.waitForTimeout(140);

  const box = await canvas.boundingBox();
  if (!box || box.width < 40 || box.height < 40) {
    errors.push(`stage canvas box too small for placing ${cardTestId}`);
    return false;
  }

  // Probe points inside the unobstructed middle band of the 3D stage
  const probes: readonly (readonly [number, number])[] = [
    [0.5, 0.52],
    [0.44, 0.56],
    [0.56, 0.56],
    [0.5, 0.44],
    [0.38, 0.52],
    [0.62, 0.52],
  ];
  for (const [fx, fy] of probes) {
    const px = box.x + box.width * fx;
    const py = box.y + box.height * fy;
    if (useTouch) {
      await page.touchscreen.tap(px, py);
    } else {
      await page.mouse.click(px, py);
    }
    await page.waitForTimeout(200);
    if (await page.getByTestId('selection-pill').isVisible()) {
      return true;
    }
  }
  errors.push(`Could not place/select ${cardTestId} on stage`);
  return false;
}

const LOCALES: readonly LocaleCode[] = ['de', 'en'];

for (const locale of LOCALES) {
  test.describe(`Multi-device usability audit [${locale}]`, () => {
    let tracker: RuntimeTracker;

    test.beforeEach(async ({ page }) => {
      tracker = attachRuntimeTracker(page);
      await page.addInitScript((loc) => {
        window.localStorage.setItem('foldorio:v1:locale', loc);
      }, locale);
      await page.goto('/', { waitUntil: 'domcontentloaded' });
      await waitForStage(page);
    });

    test.afterEach(() => {
      if (!AUDIT_REPORT_DIR) {
        expect(tracker.consoleErrors, 'Zero console errors').toEqual([]);
        expect(tracker.pageErrors, 'Zero page errors').toEqual([]);
      }
    });

    test(`audits all major UI states in ${locale}`, async ({ page }, testInfo) => {
      test.setTimeout(90_000);
      const project = testInfo.project.name;
      const hasTouch = Boolean(testInfo.project.use.hasTouch);
      const canvas = page.locator('[data-testid="stage-viewport"] canvas');

      const audit = async (
        state: string,
        interactionErrors: string[] = [],
        activeModalTestId?: string,
      ) =>
        runDomAudit(page, {
          project,
          hasTouch,
          locale,
          state,
          activeModalTestId,
          interactionErrors,
        });

      // 1. Build view — Worlds tab (default + expanded Saved Scenes backup drawer)
      {
        const errs: string[] = [];
        // Audit unobstructed landing stage before opening the mobile Add Sheet
        await audit('build-stage-rest', errs);

        await safeClickTestId(page, 'palette-tab-worlds', errs);
        await page.waitForTimeout(150);
        await audit('build-worlds-top', errs);

        if (locale === 'de') {
          if (project === 'phone-portrait') {
            await captureShot(page, 'phone-portrait-de.png');
          } else if (project === 'phone-portrait-sm') {
            await captureShot(page, 'phone-portrait-sm-de.png');
          } else if (project === 'phone-landscape') {
            await captureShot(page, 'phone-landscape-de.png');
          } else if (project === 'tablet-portrait') {
            await captureShot(page, 'tablet-portrait-de.png');
          } else if (project === 'tablet-landscape') {
            await captureShot(page, 'tablet-landscape-de.png');
          }
        }

        const savedToggle = page.getByTestId('btn-toggle-saved-library');
        if ((await savedToggle.count()) > 0 && (await savedToggle.isVisible())) {
          await savedToggle.click({ timeout: 2000 }).catch(() => {});
          await page.waitForTimeout(140);
        }
        const backupBtn = page.getByTestId('btn-backup-export');
        if ((await backupBtn.count()) > 0 && (await backupBtn.isVisible())) {
          await backupBtn.scrollIntoViewIfNeeded().catch(() => {});
          await page.waitForTimeout(150);
        }
        await audit('build-worlds-saved-backup', errs);

        if (locale === 'de' && project === 'desktop') {
          await captureShot(page, 'desktop-de-worlds.png');
        }
      }

      // 1b. Mobile/Tablet topbar More menu popover (when present)
      {
        const moreBtn = page.getByTestId('btn-topbar-more');
        if ((await moreBtn.count()) > 0 && (await moreBtn.isVisible())) {
          const errs: string[] = [];
          await moreBtn.click();
          await page.waitForTimeout(150);
          await audit('topbar-more-open', errs);
          await moreBtn.click();
          await page.waitForTimeout(120);
        }
      }

      // 2. Build view — Objects (Buildings & Props) tab
      {
        const errs: string[] = [];
        await safeClickTestId(page, 'palette-tab-buildings', errs);
        await page.waitForTimeout(150);
        await audit('build-objects', errs);
      }

      // 3. Build view — Standees (Characters) tab
      {
        const errs: string[] = [];
        await safeClickTestId(page, 'palette-tab-characters', errs);
        await page.waitForTimeout(150);
        await audit('build-standees', errs);
      }

      // 4. Build view — Decor & Title tab
      {
        const errs: string[] = [];
        await safeClickTestId(page, 'palette-tab-decor', errs);
        await page.waitForTimeout(150);
        await audit('build-decor', errs);
      }

      // 5. Selected Title Caption pill
      {
        const errs: string[] = [];
        await safeClickTestId(page, 'btn-add-title-plate', errs);
        await page.waitForTimeout(200);
        await audit('selected-title', errs);
        if (locale === 'de' && project === 'phone-portrait') {
          await captureShot(page, 'phone-portrait-de-selected-title.png');
        }
        if (await page.getByTestId('btn-delete').isVisible()) {
          await page
            .getByTestId('btn-delete')
            .click({ timeout: 2000, force: Boolean(AUDIT_REPORT_DIR) })
            .catch(() => {});
          await page.waitForTimeout(120);
        }
      }

      // 6. Selected Standee pill
      {
        const errs: string[] = [];
        await placeItemByClick(
          page,
          canvas,
          'palette-tab-characters',
          'recipe-card-castle-princess-standee',
          errs,
        );
        await page.waitForTimeout(180);
        await audit('selected-standee', errs);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(120);
      }

      // 7. Selected Pop-Up Object pill (select existing Storybook Castle building)
      {
        const errs: string[] = [];
        await selectExistingPopup(page, canvas, errs);
        await page.waitForTimeout(180);
        await audit('selected-popup', errs);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(120);
      }

      // 8. Multi-Scene Set bar
      {
        const errs: string[] = [];
        await safeClickTestId(page, 'palette-tab-worlds', errs);
        await page.waitForTimeout(120);
        await safeClickTestId(page, 'btn-turn-into-book', errs);
        await page.waitForTimeout(260);
        await audit('book-mode', errs);
        await safeClickTestId(page, 'btn-exit-book', errs);
        await page.waitForTimeout(200);
      }

      // 9. Craft Pro drawer
      {
        const errs: string[] = [];
        if (await safeClickTestId(page, 'btn-craft-pro', errs)) {
          await page.waitForTimeout(260);
          await audit('craft-pro', errs);
          const backdrop = page.getByTestId('craft-pro-backdrop');
          if ((await backdrop.count()) > 0 && (await backdrop.isVisible())) {
            await backdrop.click({ position: { x: 12, y: 12 } }).catch(() => {});
          } else {
            await safeClickTestId(page, 'btn-craft-pro', []).catch(() => {});
          }
          await page.waitForTimeout(220);
        } else {
          await audit('craft-pro', errs);
        }
      }

      // 10. Print Sheet view + Batch Print modal
      {
        const errs: string[] = [];
        await safeClickTestId(page, 'tab-print', errs);
        await page.waitForTimeout(260);
        await audit('print-sheet', errs);

        if (locale === 'de' && project === 'phone-portrait') {
          await captureShot(page, 'phone-print-de.png');
        }

        const batchErrs: string[] = [];
        if (await safeClickTestId(page, 'btn-open-batch-modal', batchErrs)) {
          await page.waitForTimeout(220);
          await audit('modal-batch-print', batchErrs, 'batch-modal');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(150);
        } else {
          await audit('modal-batch-print', batchErrs, 'batch-modal');
        }

        await safeClickTestId(page, 'tab-build', errs);
        await page.waitForTimeout(220);
      }

      // 11. Draw Cutout modal
      {
        const errs: string[] = [];
        await safeClickTestId(page, 'palette-tab-buildings', errs);
        await page.waitForTimeout(120);
        if (await safeClickTestId(page, 'btn-draw-cutout', errs)) {
          await page.waitForTimeout(220);
          await audit('modal-draw-cutout', errs, 'draw-modal');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(150);
        } else {
          await audit('modal-draw-cutout', errs, 'draw-modal');
        }
      }

      // 12. Photo Cutout modal
      {
        const errs: string[] = [];
        if (await safeClickTestId(page, 'btn-upload-cutout', errs)) {
          await page.waitForTimeout(220);
          await audit('modal-photo-cutout', errs, 'photo-modal');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(150);
        } else {
          await audit('modal-photo-cutout', errs, 'photo-modal');
        }
      }

      // 13. Share modal
      {
        const errs: string[] = [];
        if (await safeClickTestId(page, 'btn-share-world', errs)) {
          await page.waitForTimeout(220);
          await audit('modal-share', errs, 'share-modal');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(150);
        } else {
          await audit('modal-share', errs, 'share-modal');
        }
      }

      // 14. About modal
      {
        const errs: string[] = [];
        if (await safeClickTestId(page, 'btn-about', errs)) {
          await page.waitForTimeout(220);
          await audit('modal-about', errs, 'about-modal');
          await page.keyboard.press('Escape');
          await page.waitForTimeout(150);
        } else {
          await audit('modal-about', errs, 'about-modal');
        }
      }
    });
  });
}

test.describe('Touch interaction E2E flows (Phone Portrait & Tablet Portrait)', () => {
  let tracker: RuntimeTracker | null = null;

  test.beforeEach(async ({ page }, testInfo) => {
    tracker = null;
    test.skip(
      testInfo.project.name !== 'phone-portrait' && testInfo.project.name !== 'tablet-portrait',
      'Touch interaction flows target phone-portrait (390x844) and tablet-portrait (768x1024)',
    );
    tracker = attachRuntimeTracker(page);
    await page.addInitScript(() => {
      window.localStorage.setItem('foldorio:v1:locale', 'de');
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForStage(page);
  });

  test.afterEach(() => {
    if (!tracker) return;
    expect(tracker.consoleErrors, 'Zero console errors during touch flows').toEqual([]);
    expect(tracker.pageErrors, 'Zero page errors during touch flows').toEqual([]);
  });

  test('scrolls mobile Add Sheet grid on touch without triggering accidental drag or tap-pick', async ({
    page,
  }) => {
    await ensurePaletteOpen(page, true);
    await page.getByTestId('palette-tab-buildings').tap();
    await page.waitForTimeout(150);

    const grid = page.locator('.f-recipe-grid:visible').first();
    await grid.scrollIntoViewIfNeeded();
    await expect(grid).toBeVisible();

    const beforeObjectCount = await page.evaluate(
      () => window.__FOLDORIO_DEBUG__?.getDocument().objects.length ?? 0,
    );

    const firstCard = grid.locator('.f-recipe-card').first();
    await expect(firstCard).toBeVisible();

    // Perform a vertical touch swipe inside the v2.0 Add Sheet grid without triggering a 3D drag pill
    const swipeCheck = await firstCard.evaluate((card) => {
      const scroller = card.closest('.f-palette-body');
      if (!(scroller instanceof HTMLElement)) {
        return { scrollable: false, scrollPosAfter: 0, dragPillActive: false };
      }
      const rect = card.getBoundingClientRect();
      const startX = rect.left + rect.width * 0.5;
      const startY = rect.top + rect.height * 0.75;
      const pointerId = 41;

      card.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          pointerId,
          pointerType: 'touch',
          clientX: startX,
          clientY: startY,
          isPrimary: true,
        }),
      );

      for (let step = 1; step <= 8; step += 1) {
        const dx = step % 2 === 0 ? 1 : -1;
        const dy = -16 * step;
        window.dispatchEvent(
          new PointerEvent('pointermove', {
            bubbles: true,
            cancelable: true,
            pointerId,
            pointerType: 'touch',
            clientX: startX + dx,
            clientY: startY + dy,
            isPrimary: true,
          }),
        );
      }

      const dragPillActive = Boolean(document.querySelector('.f-drag-pill'));
      scroller.scrollTop = 120;

      window.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          pointerId,
          pointerType: 'touch',
          clientX: startX,
          clientY: startY - 128,
          isPrimary: true,
        }),
      );

      return {
        scrollable: scroller.scrollHeight > scroller.clientHeight + 20,
        scrollPosAfter: scroller.scrollTop,
        dragPillActive,
      };
    });

    expect(swipeCheck.scrollable, 'Add Sheet body must be vertically scrollable').toBe(true);
    expect(swipeCheck.scrollPosAfter, 'Add Sheet scrollTop must advance').toBeGreaterThan(40);
    expect(swipeCheck.dragPillActive, 'Touch scroll must NOT launch 3D drag pill').toBe(false);
    await expect(firstCard).not.toHaveClass(/is-picked/);
    await expect(page.locator('.f-drag-pill')).toHaveCount(0);

    const afterObjectCount = await page.evaluate(
      () => window.__FOLDORIO_DEBUG__?.getDocument().objects.length ?? 0,
    );
    expect(afterObjectCount).toBe(beforeObjectCount);
  });

  test('supports tap-to-pick, tap-stage-to-place, recolor, and delete on touch', async ({
    page,
  }) => {
    const canvas = page.locator('[data-testid="stage-viewport"] canvas');
    const beforeStandees = await page.evaluate(
      () => window.__FOLDORIO_DEBUG__?.getDocument().standees.map((s) => s.id) ?? [],
    );

    await ensurePaletteOpen(page, true);
    await page.getByTestId('palette-tab-characters').tap();
    const princessCard = page.getByTestId('recipe-card-castle-princess-standee');
    await princessCard.scrollIntoViewIfNeeded();
    await princessCard.tap();
    // Picking on portrait auto-tucks the Add Sheet and shows the floating pending banner
    await expect(page.getByTestId('stage-pending-banner')).toBeVisible();

    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();
    if (!canvasBox) throw new Error('Missing canvas bounding box');

    // Tap the unobstructed center-front area of the 3D stage to place the standee
    let placedId: string | null = null;
    for (const [fx, fy] of [
      [0.5, 0.52],
      [0.44, 0.56],
      [0.56, 0.56],
      [0.5, 0.44],
    ] as const) {
      await page.touchscreen.tap(canvasBox.x + canvasBox.width * fx, canvasBox.y + canvasBox.height * fy);
      await page.waitForTimeout(220);
      placedId = await page.evaluate((prev) => {
        const list = window.__FOLDORIO_DEBUG__?.getDocument().standees ?? [];
        return list.find((s) => !prev.includes(s.id))?.id ?? null;
      }, beforeStandees);
      if (placedId) break;
    }

    expect(placedId, 'Tap on 3D stage must place the picked standee').not.toBeNull();
    const pill = page.getByTestId('selection-pill');
    await expect(pill).toBeVisible();

    // Recolor outfit swatch + standee pastel backdrop via touch tap
    const outfitSwatch = pill.locator('.f-sel-swatches-inner .f-swatch-btn').nth(1);
    await outfitSwatch.scrollIntoViewIfNeeded();
    await outfitSwatch.tap();
    const lavenderBackdrop = page.getByTestId('standee-backdrop-lavender-cloud');
    await lavenderBackdrop.scrollIntoViewIfNeeded();
    await lavenderBackdrop.tap();
    await page.waitForTimeout(180);

    const recolored = await page.evaluate((id) => {
      const st = window.__FOLDORIO_DEBUG__?.getDocument().standees.find((s) => s.id === id);
      return {
        hasCustomColors: Boolean(st?.customColors && Object.keys(st.customColors).length > 0),
        bg: st?.backgroundColor?.toLowerCase() ?? null,
      };
    }, placedId);
    expect(recolored.hasCustomColors).toBe(true);
    expect(recolored.bg).toBe('#e5ddf4');

    // Delete placed standee via touch tap
    const deleteBtn = page.getByTestId('btn-delete');
    await deleteBtn.scrollIntoViewIfNeeded();
    await deleteBtn.tap();
    await expect(pill).toBeHidden();

    const afterIds = await page.evaluate(
      () => window.__FOLDORIO_DEBUG__?.getDocument().standees.map((s) => s.id) ?? [],
    );
    expect(afterIds).toEqual(beforeStandees);
  });

  test('opens/closes mobile Add Sheet via [+ Add] dock and opens/closes Studio Menu', async ({
    page,
  }) => {
    const palette = page.getByTestId('palette-drawer');
    const dockAdd = page.getByTestId('btn-dock-add');
    const toggleBtn = page.getByTestId('btn-palette-toggle');

    // In v2.0 portrait starts with Add Sheet tucked so the 3D craft table fills ~78%+ of the screen
    await expect(palette).toHaveClass(/is-collapsed/);
    await expect(dockAdd).toBeVisible();

    // Expand Add Sheet via [+ Add] dock button
    await dockAdd.tap();
    await page.waitForTimeout(220);
    await expect(palette).not.toHaveClass(/is-collapsed/);
    await expect(toggleBtn).toBeVisible();

    // Dismiss Add Sheet via Done handle -> back to unobstructed stage + [+ Add] dock
    await toggleBtn.tap();
    await page.waitForTimeout(220);
    await expect(palette).toHaveClass(/is-collapsed/);
    await expect(dockAdd).toBeVisible();

    // Open & verify topbar Studio Menu stays strictly inside viewport
    const moreBtn = page.getByTestId('btn-topbar-more');
    const moreMenu = page.getByTestId('topbar-more-menu');
    await expect(moreBtn).toBeVisible();
    await moreBtn.tap();
    await expect(moreMenu).toBeVisible();

    const vw = page.viewportSize()!.width;
    const vh = page.viewportSize()!.height;
    const menuBox = await moreMenu.boundingBox();
    expect(menuBox).not.toBeNull();
    if (menuBox) {
      expect(menuBox.x).toBeGreaterThanOrEqual(-1);
      expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(vw + 1);
      expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(vh + 1);
    }

    // Close Studio Menu cleanly
    await moreBtn.tap();
    await expect(moreMenu).toBeHidden();
  });

  test('scrubs fold slider 0° -> 90° -> 180° and opens View & Lighting popover', async ({ page }) => {
    const slider = page.getByTestId('fold-slider');
    const readout = page.getByTestId('fold-angle-readout');

    await slider.fill('0');
    await slider.dispatchEvent('input');
    await slider.dispatchEvent('change');
    await expect(readout).toContainText('0°');
    expect(await page.evaluate(() => Math.round(window.__FOLDORIO_DEBUG__?.getAngleDeg() ?? -1))).toBe(0);

    await slider.fill('90');
    await slider.dispatchEvent('input');
    await slider.dispatchEvent('change');
    await expect(readout).toContainText('90°');
    expect(await page.evaluate(() => Math.round(window.__FOLDORIO_DEBUG__?.getAngleDeg() ?? -1))).toBe(90);

    await slider.fill('180');
    await slider.dispatchEvent('input');
    await slider.dispatchEvent('change');
    await expect(readout).toContainText('180°');
    expect(await page.evaluate(() => Math.round(window.__FOLDORIO_DEBUG__?.getAngleDeg() ?? -1))).toBe(180);

    // Tap 90° detent chip when visible (tablet+)
    const chip90 = page.getByTestId('fold-chip-90');
    if (await chip90.isVisible()) {
      await chip90.tap();
      await expect(readout).toContainText('90°');
    }

    // Open floating top-right View & Lighting popover
    const viewBtn = page.getByTestId('btn-view-options');
    await expect(viewBtn).toBeVisible();
    await viewBtn.tap();
    await expect(page.getByTestId('view-options-popover')).toBeVisible();
    await viewBtn.tap();
    await expect(page.getByTestId('view-options-popover')).toBeHidden();
  });

  test('switches Build <-> Print Sheet and toggles cut-out, fold-guide, and coloring controls', async ({
    page,
  }) => {
    await page.getByTestId('tab-print').tap();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();

    const docOverflow = await page.evaluate(
      () => Math.max(0, Math.round(document.documentElement.scrollWidth - window.innerWidth)),
    );
    expect(docOverflow).toBeLessThanOrEqual(1);

    // Sticky Print & Download PDF actions are visible right away
    await expect(page.getByTestId('btn-download-pdf')).toBeVisible();
    await expect(page.getByTestId('btn-print-sheets')).toBeVisible();

    const phonePreviewTab = page.getByTestId('print-mobile-tab-preview');
    const phoneOptionsTab = page.getByTestId('print-mobile-tab-options');
    const isPhoneTabs = await phonePreviewTab.isVisible();

    if (isPhoneTabs) {
      await phonePreviewTab.tap();
      await page.waitForTimeout(140);
    }

    // Toggle Fold-Guide preview tab
    const foldGuideTab = page.getByTestId('print-preview-tab-fold-guide');
    await foldGuideTab.scrollIntoViewIfNeeded();
    await foldGuideTab.tap();
    await expect(page.getByTestId('print-sheet-fold-guide-1').locator('svg')).toBeVisible();

    // Switch to Cut-Outs preview tab & capture color SVG
    const cutoutsTab = page.getByTestId('print-preview-tab-cutouts');
    await cutoutsTab.scrollIntoViewIfNeeded();
    await cutoutsTab.tap();
    const cutoutSvg = page.getByTestId('print-sheet-cutout-1').locator('svg');
    await expect(cutoutSvg).toBeVisible();
    const colorMarkup = await cutoutSvg.evaluate((el) => el.outerHTML);

    // Toggle B&W Coloring-Page mode
    if (isPhoneTabs) {
      await phoneOptionsTab.tap();
      await page.waitForTimeout(120);
    }
    const bwBtn = page.getByTestId('print-mode-coloring');
    await bwBtn.scrollIntoViewIfNeeded();
    await bwBtn.tap();
    await page.waitForTimeout(200);

    if (isPhoneTabs) {
      await phonePreviewTab.tap();
      await page.waitForTimeout(140);
    }
    const bwMarkup = await page.getByTestId('print-sheet-cutout-1').locator('svg').evaluate((el) => el.outerHTML);
    expect(bwMarkup).not.toEqual(colorMarkup);

    if (isPhoneTabs) {
      await phoneOptionsTab.tap();
      await page.waitForTimeout(120);
    }
    await page.getByTestId('print-mode-color').scrollIntoViewIfNeeded();
    await page.getByTestId('print-mode-color').tap();

    // Return to Build view cleanly
    await page.getByTestId('tab-build').tap();
    await expect(page.getByTestId('stage-viewport')).toBeVisible();
  });

  test('opens and dismisses Draw Cutout, Share, and About modals via touch', async ({ page }) => {
    // 1. Draw Cutout modal
    await ensurePaletteOpen(page, true);
    await page.getByTestId('palette-tab-buildings').tap();
    const btnDraw = page.getByTestId('btn-draw-cutout');
    await btnDraw.scrollIntoViewIfNeeded();
    await btnDraw.tap();
    const drawModal = page.getByTestId('draw-modal');
    await expect(drawModal).toBeVisible();
    await drawModal.locator('.f-modal-header .f-icon-btn').tap();
    await expect(drawModal).toBeHidden();

    // 2. Share modal (from mobile Studio Menu)
    await page.getByTestId('btn-topbar-more').tap();
    await page.getByTestId('btn-share-world').tap();
    const shareModal = page.getByTestId('share-modal');
    await expect(shareModal).toBeVisible();
    await page.getByTestId('btn-share-close').scrollIntoViewIfNeeded();
    await page.getByTestId('btn-share-close').tap();
    await expect(shareModal).toBeHidden();

    // 3. About modal (from mobile Studio Menu)
    await page.getByTestId('btn-topbar-more').tap();
    await page.getByTestId('btn-about').tap();
    const aboutModal = page.getByTestId('about-modal');
    await expect(aboutModal).toBeVisible();
    await page.getByTestId('btn-about-close').scrollIntoViewIfNeeded();
    await page.getByTestId('btn-about-close').tap();
    await expect(aboutModal).toBeHidden();
  });
});
