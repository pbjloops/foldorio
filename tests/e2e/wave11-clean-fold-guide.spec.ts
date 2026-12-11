import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { expect, test, type Locator, type Page } from '@playwright/test';

const SHOTS_DIR =
  process.env.FOLDORIO_WAVE11_SHOTS_DIR ??
  path.resolve(process.cwd(), 'reports/wave11-shots');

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

async function waitForStageReady(page: Page): Promise<void> {
  await expect(page.locator('[data-testid="stage-viewport"] canvas')).toBeVisible();
  await page.waitForFunction(() => Boolean(window.__FOLDORIO_DEBUG__));
  await page.waitForTimeout(220);
}

async function assertMinHeight(locator: Locator, label: string, minPx = 44): Promise<void> {
  await expect(locator, `${label} should be visible`).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, `${label} should have bounding box`).not.toBeNull();
  if (!box) {
    throw new Error(`Missing bounding box for ${label}`);
  }
  expect(box.height, `${label} height >= ${minPx}px`).toBeGreaterThanOrEqual(minPx - 0.5);
}

function bytesToLatin1(buf: Buffer): string {
  return buf.toString('latin1');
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

test.describe('Foldorio Wave 11 — Clean Cut-Out Sheets, Compact B&W Fold-Guide & Teacher Print Controls', () => {
  test('Clean Cut-Out previews (Color & B&W), Preview Switcher, Compact B&W Fold-Guide SVG, Independent Toggles, Quick PDFs, Budget Popover, Craft Pro & Book Mode', async ({
    page,
  }) => {
    await mkdir(SHOTS_DIR, { recursive: true });
    await page.setViewportSize({ width: 1280, height: 800 });
    const tracker = attachRuntimeTracker(page);

    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForStageReady(page);

    // 1. Top Bar Play-Mode Budget Pill stays per-student Cut-Out count + Popover shows shared Fold-Guide note
    const budgetPill = page.getByTestId('budget-pill');
    await expect(budgetPill).toContainText(/1\s+Sheet/i);
    await budgetPill.click();
    const foldGuideNote = page.getByTestId('budget-fold-guide-note');
    await expect(foldGuideNote).toBeVisible();
    await expect(foldGuideNote).toContainText('+ 1 shared Fold-Guide');
    await budgetPill.click();

    // 2. Open Print Sheet tab
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('print-sheet-view')).toBeVisible();

    const previewContainer = page.getByTestId('print-preview-container');
    await expect(page.getByTestId('print-sheet-cutout-1').locator('svg')).toBeVisible();
    await expect(page.getByTestId('print-sheet-fold-guide-1').locator('svg')).toBeVisible();

    // Verify Preview Switcher tabs exist and All Sheets shows both Cut-Out and Fold-Guide sheets
    const tabAll = page.getByTestId('print-preview-tab-all');
    const tabCutouts = page.getByTestId('print-preview-tab-cutouts');
    const tabFoldGuide = page.getByTestId('print-preview-tab-fold-guide');
    const cutoutCard = page.getByTestId('print-sheet-cutout-1');
    const foldGuideCard = page.getByTestId('print-sheet-fold-guide-1');
    await expect(tabAll).toHaveAttribute('aria-selected', 'true');
    await expect(cutoutCard).toBeVisible();
    await expect(foldGuideCard).toBeVisible();

    // 3. Switch to Cut-Out Sheets (1:1) tab & inspect Clean Cut-Out SVG in COLOR mode
    await tabCutouts.click();
    await expect(tabCutouts).toHaveAttribute('aria-selected', 'true');
    await expect(cutoutCard).toBeVisible();
    await expect(foldGuideCard).toBeHidden();

    const colorCutoutAudit = await page
      .getByTestId('print-sheet-cutout-1')
      .locator('svg')
      .evaluate((svg) => {
        const mountainPaths = svg.querySelectorAll('#score-mountain path').length;
        const valleyPaths = svg.querySelectorAll('#score-valley path').length;
        const tabHinges = svg.querySelectorAll('[data-kind="tab-hinge"]').length;
        const guides = svg.querySelectorAll('[data-kind="guide"]').length;
        const text = svg.textContent ?? '';
        return { mountainPaths, valleyPaths, tabHinges, guides, text };
      });
    expect(colorCutoutAudit.mountainPaths, 'Clean Color Cut-Out must have 0 mountain fold lines over artwork').toBe(0);
    expect(colorCutoutAudit.valleyPaths, 'Clean Color Cut-Out must have 0 valley fold lines over artwork').toBe(0);
    expect(colorCutoutAudit.tabHinges, 'R15: Clean Color Cut-Out must have 0 tab-hinge lines').toBe(0);
    expect(colorCutoutAudit.guides, 'R15: Clean Color Cut-Out must have 0 guide lines').toBe(0);
    expect(colorCutoutAudit.text).toContain('Fold lines -> See Fold-Guide Sheet');

    // Screenshot (1a): Clean Cut-Out SVG preview in Color mode
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave11-cutout-color.png'),
      fullPage: false,
    });

    // 4. Switch to B&W Coloring-Page mode & verify Clean Cut-Out SVG ALSO has 0 fold lines over artwork (Bug B3 fixed)
    await page.getByTestId('print-mode-coloring').click();
    await page.waitForTimeout(220);

    const bwCutoutAudit = await page
      .getByTestId('print-sheet-cutout-1')
      .locator('svg')
      .evaluate((svg) => {
        const mountainPaths = svg.querySelectorAll('#score-mountain path').length;
        const valleyPaths = svg.querySelectorAll('#score-valley path').length;
        const tabHingeCount = svg.querySelectorAll('[data-kind="tab-hinge"]').length;
        const text = svg.textContent ?? '';
        return { mountainPaths, valleyPaths, tabHingeCount, text };
      });
    expect(bwCutoutAudit.mountainPaths, 'Clean B&W Cut-Out must have 0 mountain fold lines over artwork').toBe(0);
    expect(bwCutoutAudit.valleyPaths, 'Clean B&W Cut-Out must have 0 valley fold lines over artwork').toBe(0);
    expect(bwCutoutAudit.tabHingeCount, 'R15: Clean B&W Cut-Out must have 0 tab-hinge lines').toBe(0);
    expect(bwCutoutAudit.text).toContain('Fold lines -> See Fold-Guide Sheet');

    // Screenshot (1b): Clean Cut-Out SVG preview in B&W Coloring-Page mode
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave11-cutout-bw.png'),
      fullPage: false,
    });

    // Restore Color mode
    await page.getByTestId('print-mode-color').click();
    await page.waitForTimeout(160);

    // 5. Switch to B&W Fold-Guide (1 Sheet) preview tab & audit Fold-Guide SVG
    await tabFoldGuide.click();
    await expect(tabFoldGuide).toHaveAttribute('aria-selected', 'true');
    await expect(cutoutCard).toBeHidden();
    await expect(foldGuideCard).toBeVisible();

    const foldGuideAudit = await page
      .getByTestId('print-sheet-fold-guide-1')
      .locator('svg')
      .evaluate((svg) => {
        const sheetKind = svg.getAttribute('data-sheet-kind');
        const hasBaseHero = Boolean(svg.querySelector('[data-base-hero="true"]'));
        const mountainCreases = svg.querySelectorAll('[data-fold-kind="mountain"]').length;
        const valleyCreases = svg.querySelectorAll('[data-fold-kind="valley"]').length;
        const upArrows = svg.querySelectorAll('[data-fold-arrow="up"]').length;
        const downArrows = svg.querySelectorAll('[data-fold-arrow="down"]').length;
        const colors: string[] = [];
        svg.querySelectorAll('*').forEach((el) => {
          const fill = el.getAttribute('fill');
          const stroke = el.getAttribute('stroke');
          if (fill?.startsWith('#')) colors.push(fill);
          if (stroke?.startsWith('#')) colors.push(stroke);
        });
        const text = svg.textContent ?? '';
        return {
          sheetKind,
          hasBaseHero,
          mountainCreases,
          valleyCreases,
          upArrows,
          downArrows,
          colors,
          text,
        };
      });
    expect(foldGuideAudit.sheetKind).toBe('fold-guide');
    expect(foldGuideAudit.hasBaseHero, 'R16: Fold-Guide omits Hero BASE diagram').toBe(false);
    expect(foldGuideAudit.mountainCreases).toBeGreaterThan(0);
    expect(foldGuideAudit.valleyCreases).toBeGreaterThan(0);
    expect(foldGuideAudit.upArrows).toBeGreaterThan(0);
    expect(foldGuideAudit.downArrows).toBeGreaterThan(0);
    expect(foldGuideAudit.text).toContain('DO NOT CUT');
    expect(foldGuideAudit.text).toMatch(/Mountain|Valley/i);
    expect(foldGuideAudit.text).toMatch(/1\./);
    const saturatedColors = Array.from(
      new Set(foldGuideAudit.colors.filter(isSaturatedHex).map((c) => c.toUpperCase())),
    ).sort();
    expect(
      saturatedColors,
      'R16: Fold-Guide SVG must use ONLY low-ink #C83E2B Mountain & #1D5FA7 Valley colors over B&W pieces',
    ).toEqual(['#1D5FA7', '#C83E2B']);

    // Screenshot (2): Compact B&W Fold-Guide SVG preview
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave11-fold-guide-bw.png'),
      fullPage: false,
    });

    // Return preview switcher to All Sheets
    await tabAll.click();
    await expect(tabAll).toHaveAttribute('aria-selected', 'true');
    await expect(cutoutCard).toBeVisible();
    await expect(foldGuideCard).toBeVisible();

    // 6. Independent Cut-Out & Fold-Guide Toggle Rows (>= 44px), inline [PDF] buttons & Dynamic Primary CTA
    const rowCutouts = page.getByTestId('print-toggle-row-cutouts');
    const rowFoldGuide = page.getByTestId('print-toggle-row-fold-guide');
    await assertMinHeight(rowCutouts, 'Cut-Out Sheets toggle row', 44);
    await assertMinHeight(rowFoldGuide, 'B&W Fold-Guide Sheet toggle row', 44);

    const chkCutouts = page.getByTestId('print-toggle-cutouts');
    const chkFoldGuide = page.getByTestId('print-toggle-fold-guide');
    const btnDownloadPdf = page.getByTestId('btn-download-pdf');
    const btnPrintNow = page.getByTestId('btn-print-now');
    const noSheetsHint = page.getByTestId('print-no-sheets-hint');

    await expect(chkCutouts).toBeChecked();
    await expect(chkFoldGuide).toBeChecked();
    await expect(previewContainer).toHaveAttribute('data-print-selection', 'combined');
    await expect(btnDownloadPdf).toContainText('Download Cut-Outs + Fold-Guide PDF');
    await expect(btnDownloadPdf).toBeEnabled();
    await expect(btnPrintNow).toBeEnabled();

    // Quick inline [ PDF ] for Cut-Outs Only -> 1 page, calibration ruler, no DO NOT CUT banner
    const [quickCutoutsDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('print-quick-cutouts-pdf').click(),
    ]);
    const quickCutoutsText = bytesToLatin1(await readFile((await quickCutoutsDl.path())!));
    expect(quickCutoutsText.startsWith('%PDF-1.4')).toBe(true);
    expect(quickCutoutsText).toContain('/Count 1 >>');
    expect(quickCutoutsText).toContain('50mm calibration ruler');
    expect(quickCutoutsText).not.toContain('DO NOT CUT');

    // Quick inline [ PDF ] for B&W Fold-Guide Only -> 1 page, DO NOT CUT banner
    const [quickGuideDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('print-quick-fold-guide-pdf').click(),
    ]);
    const quickGuideText = bytesToLatin1(await readFile((await quickGuideDl.path())!));
    expect(quickGuideText.startsWith('%PDF-1.4')).toBe(true);
    expect(quickGuideText).toContain('/Count 1 >>');
    expect(quickGuideText).toContain('DO NOT CUT');

    // Primary Combined PDF download -> 2 pages (1 cut-out + 1 fold-guide)
    const [combinedDl] = await Promise.all([
      page.waitForEvent('download'),
      btnDownloadPdf.click(),
    ]);
    const combinedText = bytesToLatin1(await readFile((await combinedDl.path())!));
    expect(combinedText).toContain('/Count 2 >>');
    expect(combinedText).toContain('50mm calibration ruler');
    expect(combinedText).toContain('DO NOT CUT');

    // Uncheck Fold-Guide -> Cut-Outs Only mode
    await chkFoldGuide.uncheck();
    await expect(previewContainer).toHaveAttribute('data-print-selection', 'cutouts-only');
    await expect(btnDownloadPdf).toContainText('Download Cut-Out Sheets PDF');

    // Uncheck Cut-Outs & check Fold-Guide -> Fold-Guide Only mode
    await chkCutouts.uncheck();
    await expect(btnDownloadPdf).toBeDisabled();
    await expect(btnPrintNow).toBeDisabled();
    await expect(noSheetsHint).toBeVisible();

    await chkFoldGuide.check();
    await expect(previewContainer).toHaveAttribute('data-print-selection', 'fold-guide-only');
    await expect(btnDownloadPdf).toBeEnabled();
    await expect(btnDownloadPdf).toContainText('Download Fold-Guide PDF');

    // Re-enable Cut-Outs (back to combined)
    await chkCutouts.check();
    await expect(previewContainer).toHaveAttribute('data-print-selection', 'combined');

    // 7. Craft Pro 3-way Fold Guide Selector updates live Cut-Out preview
    await page.getByTestId('btn-craft-pro').click();
    await expect(page.getByTestId('craft-pro-drawer')).toBeVisible();

    const btnClean = page.getByTestId('craft-pro-fold-guide-clean');
    const btnMarginTicks = page.getByTestId('craft-pro-fold-guide-margin-ticks');
    const btnOnPiece = page.getByTestId('craft-pro-fold-guide-on-piece');
    await expect(btnClean).toHaveAttribute('aria-pressed', 'true');

    // Margin Ticks -> margin tick lines appear, 0 on-piece fold paths
    await btnMarginTicks.click();
    await page.waitForTimeout(200);
    const marginAudit = await page
      .getByTestId('print-sheet-cutout-1')
      .locator('svg')
      .evaluate((svg) => ({
        mountainPaths: svg.querySelectorAll('#score-mountain path').length,
        valleyPaths: svg.querySelectorAll('#score-valley path').length,
        marginTicks: svg.querySelectorAll('line[data-fold-kind]').length,
      }));
    expect(marginAudit.mountainPaths).toBe(0);
    expect(marginAudit.valleyPaths).toBe(0);
    expect(marginAudit.marginTicks).toBeGreaterThan(0);

    // On-Piece -> mountain & valley paths appear directly on pieces
    await btnOnPiece.click();
    await page.waitForTimeout(200);
    const onPieceAudit = await page
      .getByTestId('print-sheet-cutout-1')
      .locator('svg')
      .evaluate((svg) => ({
        mountainPaths: svg.querySelectorAll('#score-mountain path').length,
        valleyPaths: svg.querySelectorAll('#score-valley path').length,
      }));
    expect(onPieceAudit.mountainPaths + onPieceAudit.valleyPaths).toBeGreaterThan(0);

    // Back to Clean (Default) -> 0 fold lines over artwork again
    await btnClean.click();
    await page.waitForTimeout(200);
    const backToCleanAudit = await page
      .getByTestId('print-sheet-cutout-1')
      .locator('svg')
      .evaluate((svg) => ({
        mountainPaths: svg.querySelectorAll('#score-mountain path').length,
        valleyPaths: svg.querySelectorAll('#score-valley path').length,
      }));
    expect(backToCleanAudit.mountainPaths).toBe(0);
    expect(backToCleanAudit.valleyPaths).toBe(0);

    await page.getByTestId('btn-craft-pro').click();

    // 8. Book Mode includeFoldGuide toggle updates summary and embeds Fold-Guides in Book PDF
    await page.getByTestId('tab-build').click();
    await page.getByTestId('btn-turn-into-book').click();
    await page.getByTestId('tab-print').click();
    await expect(page.getByTestId('book-print-section')).toBeVisible();

    const bookFoldGuideChk = page.getByTestId('book-include-fold-guide');
    await expect(bookFoldGuideChk).toBeVisible();
    await expect(bookFoldGuideChk).toBeChecked();

    const summaryWithGuide = await page.getByTestId('book-print-summary').innerText();
    await bookFoldGuideChk.uncheck();
    const summaryWithoutGuide = await page.getByTestId('book-print-summary').innerText();
    expect(summaryWithoutGuide).not.toEqual(summaryWithGuide);

    await bookFoldGuideChk.check();
    const [bookDl] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-download-book-pdf').click(),
    ]);
    const bookPdfText = bytesToLatin1(await readFile((await bookDl.path())!));
    expect(bookPdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(bookPdfText).toContain('DO NOT CUT');

    assertCleanRuntime(tracker);
  });

  test('Classroom Batch Print Modal (Mode 1 independent Cut-Out & Fold-Guide copies + quick chips + Fold-Guides Only, Mode 2 per-world toggle) & Bilingual DE verification', async ({
    page,
  }) => {
    await mkdir(SHOTS_DIR, { recursive: true });
    await page.setViewportSize({ width: 1280, height: 800 });
    const tracker = attachRuntimeTracker(page);

    await page.goto('/', { waitUntil: 'networkidle' });
    await waitForStageReady(page);

    const [studentAJson, studentBJson] = await page.evaluate(() => {
      const doc = window.__FOLDORIO_DEBUG__?.getDocument();
      if (!doc) throw new Error('Missing debug doc');
      const a = { ...doc, id: 'wave11-student-a', title: 'Lena Castle' };
      const b = { ...doc, id: 'wave11-student-b', title: 'Jonas Keep' };
      return [JSON.stringify(a), JSON.stringify(b)];
    });

    await page.getByTestId('tab-print').click();
    await page.getByTestId('btn-open-batch-modal').click();
    const batchModal = page.getByTestId('batch-modal');
    await expect(batchModal).toBeVisible();

    // Verify Mode 1 defaults: Cut-Out Copies = 10, B&W Fold-Guide Copies = 5
    const cutoutInput = page.getByTestId('batch-cutout-copies');
    const foldGuideInput = page.getByTestId('batch-fold-guide-copies');
    const foldGuideHint = page.getByTestId('batch-fold-guide-hint');
    const pageOrder = page.getByTestId('batch-page-order');
    const btnMainDownload = page.getByTestId('batch-download-pdf');
    const btnFoldGuidesOnly = page.getByTestId('batch-download-fold-guides-only');

    await expect(cutoutInput).toHaveValue('10');
    await expect(foldGuideInput).toHaveValue('5');
    await expect(foldGuideHint).toContainText('1 per table or 0 for projector');
    await expect(pageOrder).toContainText('Summary');
    await expect(pageOrder).toContainText('Fold-Guides (5)');
    await expect(pageOrder).toContainText('Cut-Outs (10)');

    // Screenshot (3): Classroom Batch Print modal showing independent Cut-Out & Fold-Guide copy controls
    await page.screenshot({
      path: path.join(SHOTS_DIR, 'wave11-batch-modal.png'),
      fullPage: false,
    });

    // Quick chips update inputs & page order
    await page.getByTestId('batch-cutout-chip-20').click();
    await expect(cutoutInput).toHaveValue('20');
    await page.getByTestId('batch-fold-guide-chip-1').click();
    await expect(foldGuideInput).toHaveValue('1');
    await expect(pageOrder).toContainText('Fold-Guides (1)');
    await expect(pageOrder).toContainText('Cut-Outs (20)');

    // Both 0 disables primary Download PDF
    await cutoutInput.fill('0');
    await page.getByTestId('batch-fold-guide-chip-0').click();
    await expect(foldGuideInput).toHaveValue('0');
    await expect(btnMainDownload).toBeDisabled();

    // Secondary "Download Fold-Guides Only" works even when Cut-Out = 0 (exports 1 summary + 2 fold-guides = 3 pages)
    await foldGuideInput.fill('2');
    const [guidesOnlyDl] = await Promise.all([
      page.waitForEvent('download'),
      btnFoldGuidesOnly.click(),
    ]);
    const guidesOnlyText = bytesToLatin1(await readFile((await guidesOnlyDl.path())!));
    expect(guidesOnlyText.startsWith('%PDF-1.4')).toBe(true);
    expect(guidesOnlyText).toContain('/Count 3 >>');
    expect(guidesOnlyText).toContain('DO NOT CUT');
    expect(guidesOnlyText).not.toContain('50mm calibration ruler');

    // Mode 2: Bundle Student .foldorio.json files with per-world Fold-Guide toggle
    await page.getByTestId('btn-open-batch-modal').click();
    await expect(batchModal).toBeVisible();
    await page.getByTestId('batch-mode-bundle').click();

    const perEntryToggle = page.getByTestId('batch-include-fold-guide-per-entry');
    await expect(perEntryToggle).toBeVisible();
    await expect(perEntryToggle).toBeChecked();

    await page.getByTestId('batch-files-input').setInputFiles([
      {
        name: 'lena.foldorio.json',
        mimeType: 'application/json',
        buffer: Buffer.from(studentAJson, 'utf-8'),
      },
      {
        name: 'jonas.foldorio.json',
        mimeType: 'application/json',
        buffer: Buffer.from(studentBJson, 'utf-8'),
      },
    ]);

    // 1 summary + 2 fold-guides + 2 cut-outs = 5 pages
    await expect(page.getByTestId('batch-stats')).toContainText('5');
    await perEntryToggle.uncheck();
    // 1 summary + 0 fold-guides + 2 cut-outs = 3 pages
    await expect(page.getByTestId('batch-stats')).toContainText('3');
    await perEntryToggle.check();
    await expect(page.getByTestId('batch-stats')).toContainText('5');

    const [bundleDl] = await Promise.all([
      page.waitForEvent('download'),
      btnMainDownload.click(),
    ]);
    const bundleText = bytesToLatin1(await readFile((await bundleDl.path())!));
    expect(bundleText.startsWith('%PDF-1.4')).toBe(true);
    expect(bundleText).toContain('/Count 5 >>');
    expect(bundleText).toContain('DO NOT CUT');

    // Bilingual DE Verification across Print Sheet, Top Bar Popover, Craft Pro & Batch Modal
    await page.getByTestId('btn-locale').click();
    await page.waitForTimeout(220);

    // Top Bar Popover in DE
    await page.getByTestId('budget-pill').click();
    await expect(page.getByTestId('budget-fold-guide-note')).toContainText(
      '+ 1 gemeinsame Faltanleitung',
    );
    await page.getByTestId('budget-pill').click();

    // Preview Switcher & SVG text in DE
    await expect(page.getByTestId('print-preview-tab-all')).toContainText('Alle Bögen');
    await expect(page.getByTestId('print-preview-tab-cutouts')).toContainText(
      'Ausschneidebögen (1:1)',
    );
    await expect(page.getByTestId('print-preview-tab-fold-guide')).toContainText(
      'Faltanleitung (1 Blatt)',
    );

    const deCutoutText = await page
      .getByTestId('print-sheet-cutout-1')
      .locator('svg')
      .evaluate((svg) => svg.textContent ?? '');
    expect(deCutoutText).toContain('Faltlinien -> siehe Faltanleitung');

    const deFoldGuideText = await page
      .getByTestId('print-sheet-fold-guide-1')
      .locator('svg')
      .evaluate((svg) => svg.textContent ?? '');
    expect(deFoldGuideText).toContain('NICHT AUSSCHNEIDEN');

    // Craft Pro in DE
    await page.getByTestId('btn-craft-pro').click();
    await expect(page.getByTestId('craft-pro-fold-guide-clean')).toContainText('Sauber (Standard)');
    await expect(page.getByTestId('craft-pro-fold-guide-margin-ticks')).toContainText(
      'Randmarkierungen',
    );
    await expect(page.getByTestId('craft-pro-fold-guide-on-piece')).toContainText('Auf dem Teil');
    await page.getByTestId('btn-craft-pro').click();

    // Batch Modal in DE (Mode 1 & Mode 2)
    await page.getByTestId('btn-open-batch-modal').click();
    await expect(page.getByTestId('batch-fold-guide-hint')).toContainText(
      '1 pro Tisch oder 0 für Beamer',
    );
    await expect(page.getByTestId('batch-download-fold-guides-only')).toContainText(
      'Nur Faltanleitungen herunterladen',
    );
    await page.getByTestId('batch-mode-bundle').click();
    await expect(batchModal).toContainText(
      'Je 1 Faltanleitung pro Schüler-Welt beilegen',
    );

    assertCleanRuntime(tracker);
  });
});
