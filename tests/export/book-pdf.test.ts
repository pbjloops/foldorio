import { describe, expect, it } from 'vitest';
import type { FoldorioDocument } from '../../src/core/types.ts';
import {
  addSpreadToBook,
  createBookFromDocument,
  syncBookSpreadsStage,
} from '../../src/core/book/index.ts';
import { exportBookPdf } from '../../src/core/export/index.ts';
import { createBlankStageDocument } from '../../src/core/model/index.ts';
import { TEST_CATALOG, createSamplePlaysetDocument } from '../core/fixtures.ts';

function makeSampleDocument(opts?: {
  readonly title?: string;
  readonly titleDe?: string;
  readonly locale?: 'en' | 'de';
}): FoldorioDocument {
  const base = createSamplePlaysetDocument();
  return {
    ...base,
    ...(opts?.title ? { title: opts.title } : {}),
    ...(opts?.titleDe ? { titleDe: opts.titleDe } : {}),
    print: {
      ...base.print,
      ...(opts?.locale ? { locale: opts.locale } : {}),
    },
  };
}

function pdfToLatin1(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]!);
  }
  return out;
}

describe('Multi-Spread Pop-Up Book PDF 1.4 Exporter (Wave 3)', () => {
  it('exports a 2-spread Color EN Pop-Up Book PDF with Cover/Spine sheet, 50 mm ruler & binding guide', () => {
    const spread1 = makeSampleDocument({ title: 'Royal Courtyard' });
    const spread2: FoldorioDocument = {
      ...createBlankStageDocument({ title: 'Dragon Bridge' }),
      id: 'spread-dragon',
    };
    const book = createBookFromDocument(spread1, spread2, {
      title: 'Kingdom Adventures',
      author: 'By Mia · Class 3B',
      coverColor: '#d9c6a5',
    });

    const result = exportBookPdf(book, TEST_CATALOG, {
      pageSize: 'A4',
      colorMode: 'color',
      locale: 'en',
      includeCoverSheet: true,
    });

    expect(result.hasCoverSheet).toBe(true);
    expect(result.spreadCount).toBe(2);
    expect(result.totalSpreadSheets).toBe(2);
    expect(result.totalPages).toBe(3); // Cover + 2 spreads
    expect(result.allScissorsSafe).toBe(true);
    expect(result.spreadSummaries).toHaveLength(2);
    expect(result.totalEstimatedMinutes).toBeGreaterThan(0);

    const text = pdfToLatin1(result.pdfBytes);
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/Count 3 >>');
    expect(text).toContain('Kingdom Adventures');
    expect(text).toContain('By Mia');
    // Exact 50 mm calibration ruler (50 * 72 / 25.4 = 141.7323 pt)
    expect(text).toContain('50mm calibration ruler (141.7323 pt)');
    // Dynamic spine gusset for 2 spreads on 160gsm (2 * 0.2 * 2 + 2 = 2.8 mm)
    expect(text).toContain('2.8 mm');
    // Back-to-back binding guide & spread tags
    expect(text).toContain('Spread 1 Back -> Glue to Spread 2 Front');
    expect(text).toContain('Spread 1 of 2');
    expect(text).toContain('Spread 2 of 2');
  });

  it('exports a 4-spread B&W Coloring-Page DE Book PDF on US Letter & 250 gsm with WinAnsi umlauts', () => {
    const s1 = makeSampleDocument({ title: 'Castle', titleDe: 'Märchenburg', locale: 'de' });
    const s2: FoldorioDocument = {
      ...createBlankStageDocument({ title: 'Forest', titleDe: 'Zauberwald', locale: 'de' }),
      id: 'sp-forest',
    };
    const s3: FoldorioDocument = {
      ...createBlankStageDocument({ title: 'River', titleDe: 'Brückenfluss', locale: 'de' }),
      id: 'sp-river',
    };
    const s4: FoldorioDocument = {
      ...createBlankStageDocument({ title: 'Peak', titleDe: 'Königsgipfel', locale: 'de' }),
      id: 'sp-peak',
    };

    let book = createBookFromDocument(s1, s2, {
      title: 'Abenteuerbuch',
      titleDe: 'Großes Märchenbuch',
      author: 'Klasse 4a',
      authorDe: 'Klasse 4a · Frau Köhler',
    });
    book = addSpreadToBook(book, s3);
    book = addSpreadToBook(book, s4);
    book = syncBookSpreadsStage(book, { paperStockId: 'cardstock-250' });

    const res = exportBookPdf(book, TEST_CATALOG, {
      pageSize: 'LETTER',
      colorMode: 'coloring-page',
      locale: 'de',
      includeCoverSheet: true,
    });

    expect(res.hasCoverSheet).toBe(true);
    expect(res.spreadCount).toBe(4);
    expect(res.totalSpreadSheets).toBe(4);
    expect(res.totalPages).toBe(5); // Cover + 4 spreads
    expect(res.spreadSummaries).toHaveLength(4);

    const text = pdfToLatin1(res.pdfBytes);
    expect(text.startsWith('%PDF-1.4\n')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/Count 5 >>');
    // Dynamic spine gusset for 4 spreads on 250gsm (4 * 0.3 * 2 + 2 = 4.4 mm)
    expect(text).toContain('4.4 mm');
    expect(text).toContain('Ausmal-Druck');
    expect(text).toContain('50mm calibration ruler (141.7323 pt)');
    // German WinAnsi umlauts encoded cleanly in Latin-1 bytes (no '?' or stripped glyphs)
    expect(text).toContain('Gro\xdfes M\xe4rchenbuch');
    expect(text).toContain('Frau K\xf6hler');
    expect(text).toContain('Doppelseite 1/4');
    expect(text).toContain('Doppelseite 4/4');
    expect(text).toContain('Doppelseite 3 R\xfcckseite -> an Doppelseite 4 Vorderseite kleben');
  });

  it('supports omitting the cover sheet and rejects invalid spread counts', () => {
    const s1 = makeSampleDocument();
    const s2: FoldorioDocument = { ...createBlankStageDocument(), id: 'spread-2' };
    const book = createBookFromDocument(s1, s2);

    const noCover = exportBookPdf(book, TEST_CATALOG, { includeCoverSheet: false });
    expect(noCover.hasCoverSheet).toBe(false);
    expect(noCover.totalPages).toBe(noCover.totalSpreadSheets);
    expect(pdfToLatin1(noCover.pdfBytes)).toContain(`/Count ${noCover.totalPages} >>`);

    const badBook = { ...book, spreads: [s1] };
    expect(() => exportBookPdf(badBook, TEST_CATALOG)).toThrow();
  });
});
