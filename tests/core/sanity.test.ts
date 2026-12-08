import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STAGE_HEIGHT_MM,
  DEFAULT_STAGE_WIDTH_MM,
  FOLDORIO_SCHEMA_VERSION,
  PAPER_STOCK_PRESETS,
} from '../../src/core/index.ts';

describe('Foldorio core bootstrap', () => {
  it('defines exact-mm default stage dimensions and school/cardstock presets', () => {
    expect(FOLDORIO_SCHEMA_VERSION).toBe(1);
    expect(DEFAULT_STAGE_WIDTH_MM).toBe(220);
    expect(DEFAULT_STAGE_HEIGHT_MM).toBe(150);
    expect(PAPER_STOCK_PRESETS.map((p) => p.gsm)).toEqual([160, 250]);
  });
});
