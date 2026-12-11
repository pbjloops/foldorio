/**
 * Multi-Spread Pop-Up Book Model, Validation, Stage Synchronization & Budget (MIT License).
 * Zero Three.js, zero DOM, zero browser APIs, zero network, zero TTS.
 */

import type {
  BookBudgetSummary,
  CatalogMap,
  FoldorioBookDocument,
  FoldorioDocument,
  PrintBudget,
  ScissorsSafetyLevel,
  StageConfig,
} from '../types.ts';
import {
  FOLDORIO_SCHEMA_VERSION,
  SCISSORS_SAFE_CONSTANTS,
  STAGE_PRESETS,
} from '../types.ts';
import { isWinAnsiString, sanitizeWinAnsiText } from '../geometry/index.ts';
import {
  canonicalizeValue,
  createBlankStageDocument,
  validateDocumentSchema,
  validatePrintOptions,
} from '../model/index.ts';
import { compileScene } from '../snap/index.ts';
import { unfoldScene } from '../unfold/index.ts';
import { computePrintBudget, verifyScene } from '../verify/index.ts';

export const BOOK_MIN_SPREADS = SCISSORS_SAFE_CONSTANTS.BOOK_MIN_SPREADS;
export const BOOK_MAX_SPREADS = SCISSORS_SAFE_CONSTANTS.BOOK_MAX_SPREADS;

type SharedStageFields = Pick<
  StageConfig,
  'preset' | 'widthMm' | 'heightMm' | 'paperStockId' | 'edgeMarginMm'
>;

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function validateBookWinAnsiField(
  val: unknown,
  path: string,
  maxChars: number,
  required: boolean,
  errors: string[],
): void {
  if (val === undefined) {
    if (required) {
      errors.push(`${path} is required`);
    }
    return;
  }
  if (typeof val !== 'string') {
    errors.push(`${path} must be a string`);
    return;
  }
  if (required && val.trim().length === 0) {
    errors.push(`${path} must be a non-empty string`);
  }
  if (val.length > maxChars) {
    errors.push(`${path} exceeds maximum length of ${maxChars} characters (got ${val.length})`);
  }
  if (!isWinAnsiString(val)) {
    errors.push(`${path} contains characters outside WinAnsi EN+DE encoding`);
  }
}

function extractSharedStage(stage: StageConfig): SharedStageFields {
  return {
    preset: stage.preset,
    widthMm: stage.widthMm,
    heightMm: stage.heightMm,
    paperStockId: stage.paperStockId,
    edgeMarginMm: stage.edgeMarginMm,
  };
}

function sharedStageEquals(a: SharedStageFields, b: SharedStageFields): boolean {
  return (
    a.preset === b.preset &&
    a.paperStockId === b.paperStockId &&
    Math.abs(a.widthMm - b.widthMm) <= 1e-6 &&
    Math.abs(a.heightMm - b.heightMm) <= 1e-6 &&
    Math.abs(a.edgeMarginMm - b.edgeMarginMm) <= 1e-6
  );
}

function applySharedStage(
  spread: FoldorioDocument,
  shared: SharedStageFields,
): FoldorioDocument {
  if (sharedStageEquals(spread.stage, shared)) {
    return spread;
  }
  return {
    ...spread,
    stage: {
      ...spread.stage,
      preset: shared.preset,
      widthMm: shared.widthMm,
      heightMm: shared.heightMm,
      paperStockId: shared.paperStockId,
      edgeMarginMm: shared.edgeMarginMm,
    },
  };
}

function makeUniqueSpreadId(baseId: string, existingIds: ReadonlySet<string>): string {
  const cleanBase = baseId.trim().length > 0 ? baseId.trim() : 'spread';
  if (!existingIds.has(cleanBase)) return cleanBase;
  let suffix = 2;
  while (existingIds.has(`${cleanBase}-${suffix}`)) {
    suffix++;
  }
  return `${cleanBase}-${suffix}`;
}

function clampWinAnsi(raw: string | undefined, maxChars: number): string | undefined {
  if (raw === undefined) return undefined;
  const cleaned = sanitizeWinAnsiText(raw, maxChars);
  return cleaned.length > 0 ? cleaned : undefined;
}

const SAFETY_RANK: Readonly<Record<ScissorsSafetyLevel, number>> = {
  'scissors-safe': 0,
  'tricky-cuts': 1,
  'maker-only': 2,
};

/**
 * Strict schema validation for `.foldorio-book.json` multi-spread pop-up books:
 * - Enforces 2..4 linked spreads
 * - Validates WinAnsi EN+DE cover title/author fields
 * - Verifies every spread against `validateDocumentSchema`
 * - Verifies unique spread IDs and synchronized stage preset/dimensions/paperStock/edgeMargin
 */
export function validateBookSchema(
  book: unknown,
): { readonly valid: boolean; readonly errors: readonly string[] } {
  const errors: string[] = [];

  if (!isPlainRecord(book)) {
    return { valid: false, errors: ['Book root must be a JSON object'] };
  }

  if (book.schemaVersion !== FOLDORIO_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${FOLDORIO_SCHEMA_VERSION}`);
  }
  if (book.version !== undefined && book.version !== FOLDORIO_SCHEMA_VERSION) {
    errors.push(`version must be ${FOLDORIO_SCHEMA_VERSION}`);
  }
  if (book.kind !== 'book') {
    errors.push('kind must be "book"');
  }
  if (!isNonEmptyString(book.id)) {
    errors.push('id must be a non-empty string');
  }

  validateBookWinAnsiField(
    book.title,
    'title',
    SCISSORS_SAFE_CONSTANTS.BOOK_COVER_TITLE_MAX_CHARS,
    true,
    errors,
  );
  validateBookWinAnsiField(
    book.titleDe,
    'titleDe',
    SCISSORS_SAFE_CONSTANTS.BOOK_COVER_TITLE_MAX_CHARS,
    false,
    errors,
  );
  validateBookWinAnsiField(
    book.author,
    'author',
    SCISSORS_SAFE_CONSTANTS.BOOK_COVER_AUTHOR_MAX_CHARS,
    false,
    errors,
  );
  validateBookWinAnsiField(
    book.authorDe,
    'authorDe',
    SCISSORS_SAFE_CONSTANTS.BOOK_COVER_AUTHOR_MAX_CHARS,
    false,
    errors,
  );

  if (!isNonEmptyString(book.coverColor)) {
    errors.push('coverColor must be a non-empty string');
  }

  validatePrintOptions(book.print, 'print', errors);

  if (!Array.isArray(book.spreads)) {
    errors.push('spreads must be an array');
  } else {
    if (book.spreads.length < BOOK_MIN_SPREADS || book.spreads.length > BOOK_MAX_SPREADS) {
      errors.push(
        `spreads must contain between ${BOOK_MIN_SPREADS} and ${BOOK_MAX_SPREADS} spreads (got ${book.spreads.length})`,
      );
    }

    const seenIds = new Set<string>();
    let refStage: SharedStageFields | null = null;

    for (let i = 0; i < book.spreads.length; i++) {
      const spread = book.spreads[i];
      const check = validateDocumentSchema(spread);
      if (!check.valid) {
        for (const err of check.errors) {
          errors.push(`spreads[${i}].${err}`);
        }
        continue;
      }

      const validSpread = spread as FoldorioDocument;
      if (seenIds.has(validSpread.id)) {
        errors.push(`spreads[${i}].id "${validSpread.id}" is duplicated`);
      } else {
        seenIds.add(validSpread.id);
      }

      if (refStage === null) {
        refStage = extractSharedStage(validSpread.stage);
      } else {
        const cur = extractSharedStage(validSpread.stage);
        if (cur.preset !== refStage.preset) {
          errors.push(
            `spreads[${i}].stage.preset ("${cur.preset}") must match spreads[0].stage.preset ("${refStage.preset}")`,
          );
        }
        if (Math.abs(cur.widthMm - refStage.widthMm) > 1e-6) {
          errors.push(
            `spreads[${i}].stage.widthMm (${cur.widthMm}) must match spreads[0].stage.widthMm (${refStage.widthMm})`,
          );
        }
        if (Math.abs(cur.heightMm - refStage.heightMm) > 1e-6) {
          errors.push(
            `spreads[${i}].stage.heightMm (${cur.heightMm}) must match spreads[0].stage.heightMm (${refStage.heightMm})`,
          );
        }
        if (cur.paperStockId !== refStage.paperStockId) {
          errors.push(
            `spreads[${i}].stage.paperStockId ("${cur.paperStockId}") must match spreads[0].stage.paperStockId ("${refStage.paperStockId}")`,
          );
        }
        if (Math.abs(cur.edgeMarginMm - refStage.edgeMarginMm) > 1e-6) {
          errors.push(
            `spreads[${i}].stage.edgeMarginMm (${cur.edgeMarginMm}) must match spreads[0].stage.edgeMarginMm (${refStage.edgeMarginMm})`,
          );
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Deterministic canonical JSON serialization for `.foldorio-book.json`.
 */
export function serializeBookDocument(book: FoldorioBookDocument): string {
  const versioned: FoldorioBookDocument = {
    ...book,
    version: FOLDORIO_SCHEMA_VERSION,
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
    spreads: book.spreads.map((sp) => ({
      ...sp,
      version: FOLDORIO_SCHEMA_VERSION,
      schemaVersion: FOLDORIO_SCHEMA_VERSION,
    })),
  };
  const canonical = canonicalizeValue(versioned);
  return JSON.stringify(canonical, null, 2);
}

/**
 * Strict JSON parser & schema validator for `.foldorio-book.json` with zero silent coercion.
 */
export function parseBookDocument(json: string): FoldorioBookDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (err) {
    throw new Error(
      `Invalid Foldorio Book JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  const check = validateBookSchema(parsed);
  if (!check.valid) {
    throw new Error(`Invalid FoldorioBookDocument schema:\n- ${check.errors.join('\n- ')}`);
  }
  const validBook = parsed as FoldorioBookDocument;
  return {
    ...validBook,
    version: FOLDORIO_SCHEMA_VERSION,
    spreads: validBook.spreads.map((sp) => ({
      ...sp,
      version: FOLDORIO_SCHEMA_VERSION,
    })),
  };
}

/**
 * Synchronizes shared stage geometry (`preset`, `widthMm`, `heightMm`, `paperStockId`, `edgeMarginMm`)
 * across all spreads in a book while preserving each spread's individual floor/backdrop/cover colors.
 */
export function syncBookSpreadsStage(
  book: FoldorioBookDocument,
  stageUpdate?: Partial<SharedStageFields>,
): FoldorioBookDocument {
  if (book.spreads.length === 0) return book;
  const baseStage = book.spreads[0]!.stage;

  const targetPreset = stageUpdate?.preset ?? baseStage.preset;
  const presetDefaults =
    stageUpdate?.preset && stageUpdate.preset !== 'custom'
      ? STAGE_PRESETS[stageUpdate.preset]
      : null;

  const targetShared: SharedStageFields = {
    preset: targetPreset,
    widthMm: stageUpdate?.widthMm ?? presetDefaults?.widthMm ?? baseStage.widthMm,
    heightMm: stageUpdate?.heightMm ?? presetDefaults?.heightMm ?? baseStage.heightMm,
    paperStockId: stageUpdate?.paperStockId ?? baseStage.paperStockId,
    edgeMarginMm:
      stageUpdate?.edgeMarginMm ?? presetDefaults?.edgeMarginMm ?? baseStage.edgeMarginMm,
  };

  return {
    ...book,
    spreads: book.spreads.map((spread) => applySharedStage(spread, targetShared)),
  };
}

/**
 * Promotes a single-spread `FoldorioDocument` into a valid 2-spread `FoldorioBookDocument`,
 * synchronizing paper stock and stage dimensions across both spreads.
 */
export function createBookFromDocument(
  doc: FoldorioDocument,
  secondSpread?: FoldorioDocument,
  options?: {
    readonly title?: string;
    readonly titleDe?: string;
    readonly author?: string;
    readonly authorDe?: string;
    readonly coverColor?: string;
  },
): FoldorioBookDocument {
  const shared = extractSharedStage(doc.stage);
  const spread1: FoldorioDocument = doc;
  const usedIds = new Set<string>([spread1.id]);

  let spread2: FoldorioDocument;
  if (secondSpread) {
    const uniqueId = makeUniqueSpreadId(secondSpread.id, usedIds);
    spread2 = applySharedStage(
      uniqueId === secondSpread.id ? secondSpread : { ...secondSpread, id: uniqueId },
      shared,
    );
  } else {
    const blankPreset = doc.stage.preset === 'standard' ? 'standard' : 'classroom-1sheet';
    const blank = createBlankStageDocument({
      preset: blankPreset,
      paperStockId: doc.stage.paperStockId,
      pageSize: doc.print.pageSize,
      locale: doc.print.locale,
      title: 'Spread 2',
      titleDe: 'Doppelseite 2',
    });
    const uniqueId = makeUniqueSpreadId('spread-2', usedIds);
    spread2 = applySharedStage(
      {
        ...blank,
        id: uniqueId,
        print: { ...doc.print },
      },
      shared,
    );
  }

  const title =
    clampWinAnsi(options?.title, SCISSORS_SAFE_CONSTANTS.BOOK_COVER_TITLE_MAX_CHARS) ??
    clampWinAnsi(doc.title, SCISSORS_SAFE_CONSTANTS.BOOK_COVER_TITLE_MAX_CHARS) ??
    'My Pop-Up Book';
  const titleDe =
    clampWinAnsi(options?.titleDe, SCISSORS_SAFE_CONSTANTS.BOOK_COVER_TITLE_MAX_CHARS) ??
    clampWinAnsi(doc.titleDe, SCISSORS_SAFE_CONSTANTS.BOOK_COVER_TITLE_MAX_CHARS);
  const author = clampWinAnsi(
    options?.author,
    SCISSORS_SAFE_CONSTANTS.BOOK_COVER_AUTHOR_MAX_CHARS,
  );
  const authorDe = clampWinAnsi(
    options?.authorDe,
    SCISSORS_SAFE_CONSTANTS.BOOK_COVER_AUTHOR_MAX_CHARS,
  );
  const coverColor =
    options?.coverColor && options.coverColor.trim().length > 0
      ? options.coverColor.trim()
      : doc.stage.outerCoverColor || '#e8dcc8';

  const bookId = doc.id.startsWith('book-') ? doc.id : `book-${doc.id}`;

  return {
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
    kind: 'book',
    id: bookId,
    title,
    ...(titleDe !== undefined ? { titleDe } : {}),
    ...(author !== undefined ? { author } : {}),
    ...(authorDe !== undefined ? { authorDe } : {}),
    coverColor,
    spreads: [spread1, spread2],
    print: { ...doc.print },
  };
}

/**
 * Adds a spread to a book (enforcing `BOOK_MAX_SPREADS = 4`), assigning a unique spread ID
 * and syncing its shared stage dimensions and paper stock to the book.
 */
export function addSpreadToBook(
  book: FoldorioBookDocument,
  spread: FoldorioDocument,
  insertIndex?: number,
): FoldorioBookDocument {
  if (book.spreads.length >= BOOK_MAX_SPREADS) {
    throw new Error(`Pop-Up Books support at most ${BOOK_MAX_SPREADS} spreads.`);
  }

  const existingIds = new Set(book.spreads.map((s) => s.id));
  const uniqueId = makeUniqueSpreadId(spread.id, existingIds);
  const baseStage = book.spreads[0]?.stage;
  const syncedSpread = baseStage
    ? applySharedStage(
        uniqueId === spread.id ? spread : { ...spread, id: uniqueId },
        extractSharedStage(baseStage),
      )
    : uniqueId === spread.id
      ? spread
      : { ...spread, id: uniqueId };

  const targetIdx =
    insertIndex === undefined
      ? book.spreads.length
      : Math.max(0, Math.min(book.spreads.length, Math.trunc(insertIndex)));

  const nextSpreads = [...book.spreads];
  nextSpreads.splice(targetIdx, 0, syncedSpread);

  return {
    ...book,
    spreads: nextSpreads,
  };
}

/**
 * Removes a spread from a book (enforcing `BOOK_MIN_SPREADS = 2`).
 */
export function removeSpreadFromBook(
  book: FoldorioBookDocument,
  spreadIndex: number,
): FoldorioBookDocument {
  if (book.spreads.length <= BOOK_MIN_SPREADS) {
    throw new Error(`Pop-Up Books require at least ${BOOK_MIN_SPREADS} spreads.`);
  }
  if (!Number.isInteger(spreadIndex) || spreadIndex < 0 || spreadIndex >= book.spreads.length) {
    throw new Error(
      `Invalid spread index ${spreadIndex} for book with ${book.spreads.length} spreads.`,
    );
  }
  return {
    ...book,
    spreads: book.spreads.filter((_, idx) => idx !== spreadIndex),
  };
}

/**
 * Replaces a spread in place. If the updated spread keeps its ID and modified a shared stage
 * field (preset, widthMm, heightMm, paperStockId, edgeMarginMm), that stage update propagates
 * across all spreads; otherwise the incoming spread inherits the book's shared stage.
 */
export function updateBookSpread(
  book: FoldorioBookDocument,
  spreadIndex: number,
  spread: FoldorioDocument,
): FoldorioBookDocument {
  if (!Number.isInteger(spreadIndex) || spreadIndex < 0 || spreadIndex >= book.spreads.length) {
    throw new Error(
      `Invalid spread index ${spreadIndex} for book with ${book.spreads.length} spreads.`,
    );
  }

  const prevSpread = book.spreads[spreadIndex]!;
  const otherIds = new Set(book.spreads.filter((_, idx) => idx !== spreadIndex).map((s) => s.id));
  const uniqueId = makeUniqueSpreadId(spread.id, otherIds);
  const normalizedSpread = uniqueId === spread.id ? spread : { ...spread, id: uniqueId };

  const prevShared = extractSharedStage(prevSpread.stage);
  const nextShared = extractSharedStage(normalizedSpread.stage);
  const stageChangedInPlace =
    spread.id === prevSpread.id && !sharedStageEquals(prevShared, nextShared);

  const nextSpreads = book.spreads.map((s, idx) => (idx === spreadIndex ? normalizedSpread : s));
  const updatedBook: FoldorioBookDocument = {
    ...book,
    spreads: nextSpreads,
  };

  if (stageChangedInPlace) {
    return syncBookSpreadsStage(updatedBook, nextShared);
  }
  const bookShared = extractSharedStage(book.spreads[0]!.stage);
  return {
    ...updatedBook,
    spreads: updatedBook.spreads.map((s, idx) =>
      idx === spreadIndex ? applySharedStage(s, bookShared) : s,
    ),
  };
}

/**
 * Reorders spreads by moving the spread at `fromIndex` to `toIndex`.
 */
export function reorderBookSpreads(
  book: FoldorioBookDocument,
  fromIndex: number,
  toIndex: number,
): FoldorioBookDocument {
  const count = book.spreads.length;
  if (!Number.isInteger(fromIndex) || fromIndex < 0 || fromIndex >= count) {
    throw new Error(`Invalid fromIndex ${fromIndex} for book with ${count} spreads.`);
  }
  if (!Number.isInteger(toIndex) || toIndex < 0 || toIndex >= count) {
    throw new Error(`Invalid toIndex ${toIndex} for book with ${count} spreads.`);
  }
  if (fromIndex === toIndex) {
    return book;
  }

  const nextSpreads = [...book.spreads];
  const [moved] = nextSpreads.splice(fromIndex, 1);
  nextSpreads.splice(toIndex, 0, moved!);

  return {
    ...book,
    spreads: nextSpreads,
  };
}

/**
 * Computes the unified live print budget for a multi-spread Pop-Up Book
 * (1 Cover & Spine-Binding sheet + all spreads' print sheets, total craft minutes,
 * and worst-case scissors safety across all spreads).
 */
export function computeBookBudget(
  book: FoldorioBookDocument,
  catalog: CatalogMap,
): BookBudgetSummary {
  const spreadBudgets: PrintBudget[] = [];
  let spreadSheets = 0;
  let spreadMinutes = 0;
  let worstSafety: ScissorsSafetyLevel = 'scissors-safe';

  for (const spread of book.spreads) {
    const compiled = compileScene(spread, catalog);
    const net = unfoldScene(compiled, {
      pageSize: book.print.pageSize,
      marginMm: book.print.marginMm,
      colorMode: book.print.colorMode,
      locale: book.print.locale,
      includeGlueOrderStrip: book.print.includeGlueOrderStrip,
    });
    const report = verifyScene(compiled);
    const budget = computePrintBudget(compiled, net, report);

    spreadBudgets.push(budget);
    spreadSheets += budget.sheets;
    spreadMinutes += budget.minutes;
    if (SAFETY_RANK[budget.scissorsSafe] > SAFETY_RANK[worstSafety]) {
      worstSafety = budget.scissorsSafe;
    }
  }

  // Cover & Spine-Binding Sheet (+1 sheet) + cover cutting & back-to-back spine gluing minutes
  const coverBindingMinutes = 2 + book.spreads.length;

  return {
    spreadCount: book.spreads.length,
    totalSheets: spreadSheets + 1,
    totalMinutes: spreadMinutes + coverBindingMinutes,
    allScissorsSafe: worstSafety === 'scissors-safe',
    worstSafety,
    spreadBudgets,
  };
}
