import process from 'node:process';
import {
  ALL_RECIPES,
  CATALOG_BY_ID,
  STARTER_SCENES,
} from '../src/catalog/index.ts';
import {
  compileScene,
  computePrintBudget,
  createBlankStageDocument,
  exportCricutSvgPages,
  exportPrintablePdf,
  solveSnapPlacement,
  unfoldScene,
  verifyScene,
  type CatalogRecipe,
  type FoldorioDocument,
  type PageSizeId,
  type PaperStockId,
  type PlacedObject,
} from '../src/core/index.ts';

interface AuditRow {
  readonly id: string;
  readonly kind: string;
  readonly gsm160: boolean;
  readonly gsm250: boolean;
  readonly a4Sheets: number;
  readonly letterSheets: number;
  readonly scissorsSafe: string;
  readonly pdfColorOk: boolean;
  readonly pdfBwOk: boolean;
  readonly cricutOk: boolean;
  readonly passed: boolean;
  readonly notes: string[];
}

function validatePdfBytes(bytes: Uint8Array): { ok: boolean; reason?: string } {
  if (bytes.byteLength < 500) {
    return { ok: false, reason: `PDF too small (${bytes.byteLength} bytes)` };
  }
  const text = Buffer.from(bytes).toString('latin1');
  if (!text.startsWith('%PDF-1.4')) {
    return { ok: false, reason: 'Missing %PDF-1.4 header' };
  }
  if (!text.includes('%%EOF')) {
    return { ok: false, reason: 'Missing %%EOF trailer' };
  }
  if (!text.includes('141.7323')) {
    return { ok: false, reason: 'Missing 50 mm calibration ruler (141.7323 pt)' };
  }
  return { ok: true };
}

function validateCricutSvg(svg: string): { ok: boolean; reason?: string } {
  if (!svg.includes('data-dpi="96"')) {
    return { ok: false, reason: 'Missing data-dpi="96"' };
  }
  for (const id of ['id="cut"', 'id="score-mountain"', 'id="score-valley"']) {
    if (!svg.includes(id)) {
      return { ok: false, reason: `Missing layer ${id}` };
    }
  }
  // Ensure score groups have zero stroke-dasharray attributes.
  const scoreMountainMatch = svg.match(/<g[^>]*id="score-mountain"[^>]*>([\s\S]*?)<\/g>/);
  const scoreValleyMatch = svg.match(/<g[^>]*id="score-valley"[^>]*>([\s\S]*?)<\/g>/);
  if (scoreMountainMatch?.[1]?.includes('stroke-dasharray')) {
    return { ok: false, reason: 'score-mountain contains stroke-dasharray' };
  }
  if (scoreValleyMatch?.[1]?.includes('stroke-dasharray')) {
    return { ok: false, reason: 'score-valley contains stroke-dasharray' };
  }
  return { ok: true };
}

const EXPECTED_WORLDS = [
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

const EXPECTED_RECIPES_PER_WORLD = 9;
const EXPECTED_TOTAL_RECIPES = EXPECTED_WORLDS.length * EXPECTED_RECIPES_PER_WORLD; // 90
const EXPECTED_TOTAL_STARTERS = EXPECTED_WORLDS.length; // 10

function hostVFoldIdForWorld(world: CatalogRecipe['world']): string {
  const backdropVFold = ALL_RECIPES.find(
    (r) =>
      r.world === world &&
      r.primitive === 'v-fold' &&
      r.allowedZones.includes('backdrop-spine'),
  );
  if (backdropVFold) {
    return backdropVFold.id;
  }
  const anyVFold = ALL_RECIPES.find((r) => r.world === world && r.primitive === 'v-fold');
  return anyVFold?.id ?? 'castle-keep-vfold';
}

function hostStageIdForWorld(world: CatalogRecipe['world']): string {
  const midStage = ALL_RECIPES.find(
    (r) =>
      r.world === world &&
      r.primitive === 'parallel-stage' &&
      r.allowedZones.includes('mid-stage'),
  );
  if (midStage) {
    return midStage.id;
  }
  const anyStage = ALL_RECIPES.find((r) => r.world === world && r.primitive === 'parallel-stage');
  return anyStage?.id ?? 'castle-watchtower';
}

function buildTestDocumentForRecipe(
  recipe: CatalogRecipe,
  paperStockId: PaperStockId,
  scale: number,
): { doc: FoldorioDocument; targetObjectId: string; error?: string } {
  let doc = createBlankStageDocument({
    preset: 'classroom-1sheet',
    paperStockId,
    pageSize: 'A4',
    locale: 'en',
    title: `Audit ${recipe.id}`,
  });

  if (recipe.allowedZones.includes('mounted-child') && recipe.allowedZones.length === 1) {
    const hostRecipeId = hostVFoldIdForWorld(recipe.world);
    const hostObj: PlacedObject = {
      id: 'audit-host-vfold',
      recipeId: hostRecipeId,
      zone: 'backdrop-spine',
      xMm: 0,
      depthSlot: 'far',
      scale: 1,
    };
    const childObj: PlacedObject = {
      id: `audit-${recipe.id}`,
      recipeId: recipe.id,
      zone: 'mounted-child',
      xMm: 0,
      depthSlot: 'far',
      scale,
      parentObjectId: hostObj.id,
      parentSurface: 'vfold-front-hinge',
    };
    doc = {
      ...doc,
      objects: [hostObj, childObj],
    };
    return { doc, targetObjectId: childObj.id };
  }

  // Try snap placement first.
  const snap = solveSnapPlacement(doc, recipe, { x: 0, z: 22 }, CATALOG_BY_ID, { scale });
  if (snap.valid) {
    if (snap.placedObject) {
      return {
        doc: { ...doc, objects: [...doc.objects, snap.placedObject] },
        targetObjectId: snap.placedObject.id,
      };
    }
    if (snap.standee) {
      return {
        doc: { ...doc, standees: [...doc.standees, snap.standee] },
        targetObjectId: snap.standee.id,
      };
    }
    if (snap.decal) {
      return {
        doc: { ...doc, decals: [...doc.decals, snap.decal] },
        targetObjectId: snap.decal.id,
      };
    }
  }

  // Cross-bridge fallback: anchor between two matching parallel stages if standalone snap failed.
  if (recipe.primitive === 'cross-bridge') {
    const pillarId = hostStageIdForWorld(recipe.world);
    const leftPillar: PlacedObject = {
      id: 'audit-bridge-left',
      recipeId: pillarId,
      zone: 'mid-stage',
      xMm: -42,
      depthSlot: 'mid',
      scale: 1,
    };
    const rightPillar: PlacedObject = {
      id: 'audit-bridge-right',
      recipeId: pillarId,
      zone: 'mid-stage',
      xMm: 42,
      depthSlot: 'mid',
      scale: 1,
    };
    const bridgeObj: PlacedObject = {
      id: `audit-${recipe.id}`,
      recipeId: recipe.id,
      zone: 'mid-stage',
      xMm: 0,
      depthSlot: 'mid',
      scale,
      bridgeAnchorIds: [leftPillar.id, rightPillar.id],
    };
    return {
      doc: { ...doc, objects: [leftPillar, rightPillar, bridgeObj] },
      targetObjectId: bridgeObj.id,
    };
  }

  return {
    doc,
    targetObjectId: recipe.id,
    error: snap.reason ?? 'solveSnapPlacement returned invalid',
  };
}

function auditDocument(
  id: string,
  kind: string,
  makeDoc: (paperStockId: PaperStockId, pageSize: PageSizeId) => FoldorioDocument,
  requireOneSheet = false,
): AuditRow {
  const notes: string[] = [];
  let gsm160 = true;
  let gsm250 = true;
  let a4Sheets = 0;
  let letterSheets = 0;
  let scissorsSafe = 'unknown';
  let pdfColorOk = true;
  let pdfBwOk = true;
  let cricutOk = true;

  for (const stock of ['school-160', 'cardstock-250'] as const) {
    const doc = makeDoc(stock, 'A4');
    const compiled = compileScene(doc, CATALOG_BY_ID);
    const report = verifyScene(compiled);
    const errors = report.diagnostics.filter((d) => d.severity === 'error');
    if (!report.valid || errors.length > 0) {
      if (stock === 'school-160') {
        gsm160 = false;
      } else {
        gsm250 = false;
      }
      notes.push(`${stock}: ${errors.map((e) => `${e.code}(${e.objectId})`).join(', ')}`);
    }

    if (stock === 'school-160') {
      const flatA4 = unfoldScene(compiled, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
      const flatLetter = unfoldScene(compiled, {
        pageSize: 'LETTER',
        colorMode: 'color',
        locale: 'en',
      });
      a4Sheets = flatA4.sheets.length;
      letterSheets = flatLetter.sheets.length;
      if (requireOneSheet && (a4Sheets !== 1 || letterSheets !== 1)) {
        notes.push(`Expected 1 sheet, got A4=${a4Sheets}, LETTER=${letterSheets}`);
      }

      const budget = computePrintBudget(compiled, flatA4, report);
      scissorsSafe = budget.scissorsSafe;
      if (scissorsSafe !== 'scissors-safe') {
        notes.push(`scissorsSafe=${scissorsSafe} (${budget.offendingObjectIds.join(', ')})`);
      }

      const pdfColor = validatePdfBytes(
        exportPrintablePdf(compiled, flatA4, { pageSize: 'A4', colorMode: 'color', locale: 'en' }),
      );
      if (!pdfColor.ok) {
        pdfColorOk = false;
        notes.push(`PDF color: ${pdfColor.reason}`);
      }

      const pdfBw = validatePdfBytes(
        exportPrintablePdf(compiled, flatA4, {
          pageSize: 'A4',
          colorMode: 'coloring-page',
          locale: 'de',
        }),
      );
      if (!pdfBw.ok) {
        pdfBwOk = false;
        notes.push(`PDF B&W: ${pdfBw.reason}`);
      }

      const cricutPages = exportCricutSvgPages(compiled, flatA4, {
        pageSize: 'A4',
        colorMode: 'color',
      });
      if (cricutPages.length === 0) {
        cricutOk = false;
        notes.push('Cricut SVG produced 0 pages');
      } else {
        for (const page of cricutPages) {
          const check = validateCricutSvg(page.svg);
          if (!check.ok) {
            cricutOk = false;
            notes.push(`Cricut p${page.pageIndex + 1}: ${check.reason}`);
          }
        }
      }
    }
  }

  const passed =
    gsm160 &&
    gsm250 &&
    scissorsSafe === 'scissors-safe' &&
    pdfColorOk &&
    pdfBwOk &&
    cricutOk &&
    (!requireOneSheet || (a4Sheets === 1 && letterSheets === 1));

  return {
    id,
    kind,
    gsm160,
    gsm250,
    a4Sheets,
    letterSheets,
    scissorsSafe,
    pdfColorOk,
    pdfBwOk,
    cricutOk,
    passed,
    notes,
  };
}

function auditRecipe(recipe: CatalogRecipe): AuditRow {
  // Test S, M, L scales on both 160 & 250 gsm for verify + scissorsSafe.
  const extraNotes: string[] = [];
  for (const [label, scale] of [
    ['S', recipe.safeScaleRange[0]],
    ['L', recipe.safeScaleRange[1]],
  ] as const) {
    const built = buildTestDocumentForRecipe(recipe, 'school-160', scale);
    if (built.error) {
      extraNotes.push(`${label} snap: ${built.error}`);
      continue;
    }
    const compiled = compileScene(built.doc, CATALOG_BY_ID);
    const report = verifyScene(compiled);
    const flat = unfoldScene(compiled, { pageSize: 'A4', colorMode: 'color', locale: 'en' });
    const budget = computePrintBudget(compiled, flat, report);
    if (!report.valid) {
      extraNotes.push(
        `${label} verify: ${report.diagnostics
          .filter((d) => d.severity === 'error')
          .map((d) => d.code)
          .join(', ')}`,
      );
    }
    if (budget.scissorsSafe !== 'scissors-safe') {
      extraNotes.push(`${label} scissorsSafe=${budget.scissorsSafe}`);
    }
  }

  const nominalRow = auditDocument(
    recipe.id,
    recipe.primitive,
    (stock, pageSize) => {
      const built = buildTestDocumentForRecipe(recipe, stock, 1.0);
      if (built.error) {
        throw new Error(built.error);
      }
      return {
        ...built.doc,
        print: { ...built.doc.print, pageSize },
      };
    },
    false,
  );

  const notes = [...nominalRow.notes, ...extraNotes];
  return {
    ...nominalRow,
    passed: nominalRow.passed && extraNotes.length === 0,
    notes,
  };
}

function main(): void {
  const rows: AuditRow[] = [];

  console.log(`Foldorio Wave 8 Catalog & Starter Audit (100 Gates)`);
  console.log(`Recipes loaded: ${ALL_RECIPES.length} (expected ${EXPECTED_TOTAL_RECIPES})`);
  console.log(`Starter scenes loaded: ${STARTER_SCENES.length} (expected ${EXPECTED_TOTAL_STARTERS})`);

  const worldCountFailures: string[] = [];
  for (const world of EXPECTED_WORLDS) {
    const count = ALL_RECIPES.filter((r) => r.world === world).length;
    if (count !== EXPECTED_RECIPES_PER_WORLD) {
      worldCountFailures.push(`${world}: got ${count}, expected ${EXPECTED_RECIPES_PER_WORLD}`);
    }
    const starterExists = STARTER_SCENES.some((s) => s.worldThemeId === world);
    if (!starterExists) {
      worldCountFailures.push(`${world}: missing starter scene`);
    }
  }
  for (const requiredStarterId of ['starter-spring-garden', 'starter-autumn-meadow'] as const) {
    if (!STARTER_SCENES.some((s) => s.id === requiredStarterId)) {
      worldCountFailures.push(`missing required starter id: ${requiredStarterId}`);
    }
  }
  if (worldCountFailures.length > 0) {
    console.log(`World recipe count mismatches: ${worldCountFailures.join('; ')}`);
  }
  console.log('');

  for (const recipe of ALL_RECIPES) {
    try {
      rows.push(auditRecipe(recipe));
    } catch (err) {
      rows.push({
        id: recipe.id,
        kind: recipe.primitive,
        gsm160: false,
        gsm250: false,
        a4Sheets: 0,
        letterSheets: 0,
        scissorsSafe: 'error',
        pdfColorOk: false,
        pdfBwOk: false,
        cricutOk: false,
        passed: false,
        notes: [err instanceof Error ? err.message : String(err)],
      });
    }
  }

  for (const starter of STARTER_SCENES) {
    try {
      rows.push(
        auditDocument(
          `starter:${starter.id}`,
          'starter-scene',
          (stock, pageSize) => ({
            ...starter,
            stage: {
              ...starter.stage,
              paperStockId: stock,
            },
            print: {
              ...starter.print,
              pageSize,
            },
          }),
          true,
        ),
      );
    } catch (err) {
      rows.push({
        id: `starter:${starter.id}`,
        kind: 'starter-scene',
        gsm160: false,
        gsm250: false,
        a4Sheets: 0,
        letterSheets: 0,
        scissorsSafe: 'error',
        pdfColorOk: false,
        pdfBwOk: false,
        cricutOk: false,
        passed: false,
        notes: [err instanceof Error ? err.message : String(err)],
      });
    }
  }

  console.log(
    [
      'STATUS'.padEnd(7),
      'ID'.padEnd(32),
      'TYPE'.padEnd(15),
      '160g',
      '250g',
      'A4',
      'LTR',
      'PDF',
      'BW ',
      'SVG',
      'SAFETY'.padEnd(14),
      'NOTES',
    ].join(' | '),
  );
  console.log('-'.repeat(135));

  for (const r of rows) {
    console.log(
      [
        (r.passed ? 'PASS' : 'FAIL').padEnd(7),
        r.id.padEnd(32),
        r.kind.padEnd(15),
        (r.gsm160 ? 'OK' : 'NO').padEnd(4),
        (r.gsm250 ? 'OK' : 'NO').padEnd(4),
        String(r.a4Sheets).padEnd(2),
        String(r.letterSheets).padEnd(3),
        (r.pdfColorOk ? 'OK' : 'NO').padEnd(3),
        (r.pdfBwOk ? 'OK' : 'NO').padEnd(3),
        (r.cricutOk ? 'OK' : 'NO').padEnd(3),
        r.scissorsSafe.padEnd(14),
        r.notes.join('; '),
      ].join(' | '),
    );
  }

  const passedCount = rows.filter((r) => r.passed).length;
  const failedCount = rows.length - passedCount;
  console.log(`\nSummary: ${passedCount}/${rows.length} passed, ${failedCount} failed.`);

  if (
    ALL_RECIPES.length !== EXPECTED_TOTAL_RECIPES ||
    STARTER_SCENES.length !== EXPECTED_TOTAL_STARTERS ||
    worldCountFailures.length > 0 ||
    failedCount > 0
  ) {
    process.exitCode = 1;
  }
}

main();
