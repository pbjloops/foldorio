/**
 * Foldorio Pure Core Kernel (MIT License)
 * Zero Three.js, zero DOM, zero browser APIs. All dimensions in exact millimeters (mm).
 */

export const FOLDORIO_SCHEMA_VERSION = 1 as const;

export const DEFAULT_STAGE_WIDTH_MM = 220;
export const DEFAULT_STAGE_HEIGHT_MM = 150;

export interface PaperStockPreset {
  readonly id: 'school-160' | 'cardstock-250';
  readonly gsm: number;
  readonly thicknessMm: number;
}

export const PAPER_STOCK_PRESETS: readonly PaperStockPreset[] = [
  { id: 'school-160', gsm: 160, thicknessMm: 0.2 },
  { id: 'cardstock-250', gsm: 250, thicknessMm: 0.3 },
];
