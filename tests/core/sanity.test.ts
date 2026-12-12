import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STAGE_HEIGHT_MM,
  DEFAULT_STAGE_WIDTH_MM,
  FOLDORIO_SCHEMA_VERSION,
  PAPER_STOCK_PRESETS,
  SCISSORS_SAFE_CONSTANTS,
  STAGE_PRESETS,
} from '../../src/core/index.ts';

describe('Foldorio core contract', () => {
  it('defines exact-mm 1-sheet classroom default stage dimensions and school/cardstock presets', () => {
    expect(FOLDORIO_SCHEMA_VERSION).toBe(1);
    expect(DEFAULT_STAGE_WIDTH_MM).toBe(180);
    expect(DEFAULT_STAGE_HEIGHT_MM).toBe(126);
    expect(STAGE_PRESETS['classroom-1sheet']).toMatchObject({ widthMm: 180, heightMm: 126 });
    expect(STAGE_PRESETS.standard).toMatchObject({ widthMm: 220, heightMm: 150 });
    expect(PAPER_STOCK_PRESETS.map((p) => p.gsm)).toEqual([80, 160, 250]);
    expect(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM).toBe(10);
    expect(SCISSORS_SAFE_CONSTANTS.CALIBRATION_RULER_MM).toBe(50);
  });
});
