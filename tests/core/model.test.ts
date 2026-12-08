import { describe, expect, it } from 'vitest';
import {
  createBlankStageDocument,
  getPaperStock,
  parseDocument,
  serializeDocument,
  validateDocumentSchema,
} from '../../src/core/model/index.ts';
import { createSamplePlaysetDocument } from './fixtures.ts';

describe('core/model', () => {
  it('exposes school-160 (0.20 mm) and cardstock-250 (0.30 mm) paper stocks and 1-sheet defaults', () => {
    expect(getPaperStock('school-160')).toMatchObject({ gsm: 160, thicknessMm: 0.2, minTabWidthMm: 10 });
    expect(getPaperStock('cardstock-250')).toMatchObject({ gsm: 250, thicknessMm: 0.3, minTabWidthMm: 10 });

    const blank = createBlankStageDocument();
    expect(blank.schemaVersion).toBe(1);
    expect(blank.defaultAngleDeg).toBe(90);
    expect(blank.stage.preset).toBe('classroom-1sheet');
    expect(blank.stage.widthMm).toBe(180);
    expect(blank.stage.heightMm).toBe(126);
    expect(blank.stage.paperStockId).toBe('school-160');
    expect(blank.print.colorMode).toBe('color');
    expect(blank.print.marginMm).toBe(10);
  });

  it('serializes deterministically (sorted keys, strips undefined, rounds mm/deg) and round-trips strictly', () => {
    const doc = createSamplePlaysetDocument();
    const withFractions = {
      ...doc,
      defaultAngleDeg: 90.149,
      objects: [
        {
          ...doc.objects[0]!,
          xMm: -15.126,
          flipX: undefined,
        },
      ],
    };

    const json1 = serializeDocument(withFractions);
    const parsed = parseDocument(json1);
    const json2 = serializeDocument(parsed);
    expect(json2).toBe(json1);
    expect(parsed.defaultAngleDeg).toBe(90.1);
    expect(parsed.objects[0]!.xMm).toBe(-15.13);
    expect(json1).not.toContain('flipX');
  });

  it('rejects non-a-frame standees, invalid captions, and schema violations with zero silent coercion', () => {
    const doc = createSamplePlaysetDocument();

    // Non-a-frame standee rejected
    const badStandee = {
      ...doc,
      standees: [{ ...doc.standees[0]!, baseKind: 'slotted-base' }],
    };
    const r1 = validateDocumentSchema(badStandee);
    expect(r1.valid).toBe(false);
    expect(r1.errors.some((e) => e.includes('a-frame'))).toBe(true);

    // Non-WinAnsi emoji caption rejected
    const badCaption = {
      ...doc,
      caption: { ...doc.caption!, title: 'Castle 🏰' },
    };
    const r2 = validateDocumentSchema(badCaption);
    expect(r2.valid).toBe(false);
    expect(r2.errors.some((e) => e.includes('WinAnsi'))).toBe(true);

    // Oversized caption title rejected (> 32 chars)
    const longCaption = {
      ...doc,
      caption: { ...doc.caption!, title: 'A'.repeat(35) },
    };
    expect(validateDocumentSchema(longCaption).valid).toBe(false);

    // Wrong schemaVersion rejected via parseDocument
    const wrongVer = JSON.stringify({ ...doc, schemaVersion: 2 });
    expect(() => parseDocument(wrongVer)).toThrow(/schema/i);
  });
});
