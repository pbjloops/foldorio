import { describe, expect, it } from 'vitest';
import type { FoldorioBookDocument, FoldorioDocument } from '../../src/core/types.ts';
import {
  BOOK_MAX_SPREADS,
  BOOK_MIN_SPREADS,
  addSpreadToBook,
  computeBookBudget,
  createBookFromDocument,
  parseBookDocument,
  removeSpreadFromBook,
  reorderBookSpreads,
  serializeBookDocument,
  syncBookSpreadsStage,
  updateBookSpread,
  validateBookSchema,
} from '../../src/core/book/index.ts';
import { createBlankStageDocument } from '../../src/core/model/index.ts';
import { TEST_CATALOG, createSamplePlaysetDocument } from './fixtures.ts';

function makeSampleDocument(opts?: {
  readonly title?: string;
  readonly titleDe?: string;
  readonly paperStockId?: 'school-160' | 'cardstock-250';
}): FoldorioDocument {
  const base = createSamplePlaysetDocument();
  return {
    ...base,
    ...(opts?.title ? { title: opts.title } : {}),
    ...(opts?.titleDe ? { titleDe: opts.titleDe } : {}),
    stage: {
      ...base.stage,
      ...(opts?.paperStockId ? { paperStockId: opts.paperStockId } : {}),
    },
  };
}

function makeSpread(
  id: string,
  title: string,
  titleDe: string,
  extra?: Partial<FoldorioDocument>,
): FoldorioDocument {
  const base = createBlankStageDocument({ title, titleDe });
  return {
    ...base,
    ...extra,
    id,
  };
}

describe('Multi-Spread Pop-Up Book Model & Schema Validation (Wave 3)', () => {
  it('promotes a single document into a valid 2-spread book with synchronized stage', () => {
    const spread1 = makeSampleDocument({ title: 'Castle Morning', titleDe: 'Burg am Morgen' });
    const book = createBookFromDocument(spread1, undefined, {
      title: 'The Castle Chronicles',
      titleDe: 'Die Burg-Chronik',
      author: 'Class 3B',
      authorDe: 'Klasse 3b · Frau Müller',
      coverColor: '#d9c6a5',
    });

    expect(book.kind).toBe('book');
    expect(book.spreads).toHaveLength(BOOK_MIN_SPREADS);
    expect(book.spreads[0]!.id).toBe(spread1.id);
    expect(book.spreads[1]!.id).not.toBe(spread1.id);
    expect(book.spreads[1]!.stage.widthMm).toBe(spread1.stage.widthMm);
    expect(book.spreads[1]!.stage.heightMm).toBe(spread1.stage.heightMm);
    expect(book.spreads[1]!.stage.paperStockId).toBe(spread1.stage.paperStockId);
    expect(book.coverColor).toBe('#d9c6a5');

    const check = validateBookSchema(book);
    expect(check.valid).toBe(true);
    expect(check.errors).toEqual([]);
  });

  it('auto-deduplicates identical spread IDs and syncs mismatched second spread stage', () => {
    const s1 = makeSampleDocument({ title: 'Chapter 1', paperStockId: 'cardstock-250' });
    const s2 = createBlankStageDocument({
      preset: 'standard',
      paperStockId: 'school-160',
      title: 'Chapter 2',
    });
    const sameIdSpread: FoldorioDocument = { ...s2, id: s1.id };

    const book = createBookFromDocument(s1, sameIdSpread);
    expect(book.spreads[0]!.id).toBe(s1.id);
    expect(book.spreads[1]!.id).toBe(`${s1.id}-2`);
    expect(book.spreads[1]!.stage.preset).toBe(s1.stage.preset);
    expect(book.spreads[1]!.stage.widthMm).toBe(s1.stage.widthMm);
    expect(book.spreads[1]!.stage.paperStockId).toBe('cardstock-250');
    expect(validateBookSchema(book).valid).toBe(true);
  });

  it('enforces 2..4 spread bounds on addSpreadToBook, removeSpreadFromBook, and validateBookSchema', () => {
    const s1 = makeSampleDocument();
    let book = createBookFromDocument(s1);
    expect(book.spreads).toHaveLength(2);

    // Cannot remove below BOOK_MIN_SPREADS (2)
    expect(() => removeSpreadFromBook(book, 0)).toThrow();

    // Add up to 4 spreads
    book = addSpreadToBook(book, makeSpread('spread-3', 'Forest Path', 'Waldpfad'));
    book = addSpreadToBook(book, makeSpread('spread-4', 'Ocean Cove', 'Meeresbucht'));
    expect(book.spreads).toHaveLength(BOOK_MAX_SPREADS);
    expect(validateBookSchema(book).valid).toBe(true);

    // Cannot add a 5th spread
    expect(() =>
      addSpreadToBook(book, makeSpread('spread-5', 'Overflow', 'Zu viele')),
    ).toThrow();

    // Insert at specific index after removing one
    book = removeSpreadFromBook(book, 1);
    expect(book.spreads).toHaveLength(3);
    book = addSpreadToBook(book, makeSpread('spread-mid', 'Mid Chapter', 'Mitte'), 1);
    expect(book.spreads[1]!.id).toBe('spread-mid');
    expect(validateBookSchema(book).valid).toBe(true);

    // Invalid out-of-range remove index throws
    expect(() => removeSpreadFromBook(book, -1)).toThrow();
    expect(() => removeSpreadFromBook(book, 9)).toThrow();

    // Schema validator rejects < 2 spreads
    const tooFew = { ...book, spreads: [book.spreads[0]!] };
    const checkFew = validateBookSchema(tooFew);
    expect(checkFew.valid).toBe(false);
    expect(checkFew.errors.some((e) => e.includes('between 2 and 4'))).toBe(true);
  });

  it('validates WinAnsi EN+DE cover fields, duplicate IDs, and stage sync strictly', () => {
    const base = createBookFromDocument(makeSampleDocument(), makeSpread('sp-2', 'Page 2', 'Seite 2'));

    // Non-WinAnsi emoji rejected on title/author
    const badTitle: FoldorioBookDocument = { ...base, title: 'Castle 🏰' };
    expect(validateBookSchema(badTitle).valid).toBe(false);

    const badAuthor: FoldorioBookDocument = { ...base, author: 'Mia ★' };
    expect(validateBookSchema(badAuthor).valid).toBe(false);

    // German umlauts ÄÖÜäöüß accepted
    const goodDe: FoldorioBookDocument = {
      ...base,
      title: 'Abenteuer im Märchenwald',
      titleDe: 'Abenteuer im Märchenwald · Klasse 3b',
      author: 'Lukas Müller & Käthe Groß',
      authorDe: 'Lukas Müller & Käthe Groß',
    };
    expect(validateBookSchema(goodDe).valid).toBe(true);

    // Unsynchronized paper stock rejected
    const unsynced: FoldorioBookDocument = {
      ...base,
      spreads: [
        base.spreads[0]!,
        {
          ...base.spreads[1]!,
          stage: { ...base.spreads[1]!.stage, paperStockId: 'cardstock-250' },
        },
      ],
    };
    const unsyncedCheck = validateBookSchema(unsynced);
    expect(unsyncedCheck.valid).toBe(false);
    expect(unsyncedCheck.errors.some((e) => e.includes('paperStockId'))).toBe(true);

    // Duplicate spread IDs rejected
    const dupIds: FoldorioBookDocument = {
      ...base,
      spreads: [base.spreads[0]!, { ...base.spreads[1]!, id: base.spreads[0]!.id }],
    };
    const dupCheck = validateBookSchema(dupIds);
    expect(dupCheck.valid).toBe(false);
    expect(dupCheck.errors.some((e) => e.includes('duplicated'))).toBe(true);
  });

  it('synchronizes stage settings across all spreads while preserving per-spread colors', () => {
    const s1 = makeSpread('s1', 'Spread 1', 'Seite 1');
    const s2: FoldorioDocument = {
      ...makeSpread('s2', 'Spread 2', 'Seite 2'),
      stage: {
        ...s1.stage,
        floorColor: '#dde8d5',
        backdropColor: '#d0e2f0',
      },
    };
    let book = createBookFromDocument(s1, s2);
    book = syncBookSpreadsStage(book, { preset: 'standard', paperStockId: 'cardstock-250' });

    for (const sp of book.spreads) {
      expect(sp.stage.preset).toBe('standard');
      expect(sp.stage.widthMm).toBe(220);
      expect(sp.stage.heightMm).toBe(150);
      expect(sp.stage.paperStockId).toBe('cardstock-250');
    }
    expect(book.spreads[0]!.stage.floorColor).toBe('#f4efe2');
    expect(book.spreads[1]!.stage.floorColor).toBe('#dde8d5');
    expect(validateBookSchema(book).valid).toBe(true);
  });

  it('updates and reorders spreads deterministically', () => {
    const s1 = makeSpread('s1', 'First', 'Erste');
    const s2 = makeSpread('s2', 'Second', 'Zweite');
    const s3 = makeSpread('s3', 'Third', 'Dritte');
    let book = addSpreadToBook(createBookFromDocument(s1, s2), s3);

    // Reorder 2 -> 0
    book = reorderBookSpreads(book, 2, 0);
    expect(book.spreads.map((s) => s.id)).toEqual(['s3', 's1', 's2']);

    // No-op reorder returns same order
    book = reorderBookSpreads(book, 1, 1);
    expect(book.spreads.map((s) => s.id)).toEqual(['s3', 's1', 's2']);

    // Out-of-bounds reorder throws
    expect(() => reorderBookSpreads(book, -1, 0)).toThrow();
    expect(() => reorderBookSpreads(book, 0, 5)).toThrow();

    // Editing stage in place on spread 1 propagates to all spreads
    const editedS1: FoldorioDocument = {
      ...book.spreads[1]!,
      stage: { ...book.spreads[1]!.stage, paperStockId: 'cardstock-250' },
    };
    book = updateBookSpread(book, 1, editedS1);
    expect(book.spreads.every((s) => s.stage.paperStockId === 'cardstock-250')).toBe(true);
    expect(validateBookSchema(book).valid).toBe(true);
  });

  it('round-trips canonical .foldorio-book.json serialization deterministically', () => {
    const s1 = makeSampleDocument({ title: 'Burg', titleDe: 'Märchenburg' });
    const s2 = makeSpread('spread-2', 'Wald', 'Zauberwald');
    const book = createBookFromDocument(s1, s2, {
      title: 'Unser Märchenbuch',
      titleDe: 'Unser Märchenbuch',
      author: 'Klasse 3a · Herr Bär',
      coverColor: '#e4d5bc',
    });

    const json1 = serializeBookDocument(book);
    const parsed = parseBookDocument(json1);
    const json2 = serializeBookDocument(parsed);

    expect(json2).toBe(json1);
    expect(parsed.title).toBe('Unser Märchenbuch');
    expect(parsed.author).toBe('Klasse 3a · Herr Bär');
    expect(parsed.spreads).toHaveLength(2);

    expect(() => parseBookDocument('{bad json')).toThrow();
    expect(() => parseBookDocument('{"kind":"book"}')).toThrow();
  });

  it('computes unified book print budget across all spreads plus cover sheet', () => {
    const s1 = makeSampleDocument({ title: 'Spread 1' });
    const s2 = makeSpread('spread-2', 'Spread 2', 'Seite 2');
    const s3 = makeSpread('spread-3', 'Spread 3', 'Seite 3');
    const book = addSpreadToBook(createBookFromDocument(s1, s2), s3);

    const budget = computeBookBudget(book, TEST_CATALOG);
    expect(budget.spreadCount).toBe(3);
    expect(budget.spreadBudgets).toHaveLength(3);
    const sumSpreadSheets = budget.spreadBudgets.reduce((acc, b) => acc + b.sheets, 0);
    expect(budget.totalSheets).toBe(sumSpreadSheets + 1); // +1 Cover & Spine sheet
    expect(budget.totalMinutes).toBeGreaterThan(
      budget.spreadBudgets.reduce((acc, b) => acc + b.minutes, 0),
    );
    expect(budget.allScissorsSafe).toBe(true);
    expect(budget.worstSafety).toBe('scissors-safe');
  });
});
