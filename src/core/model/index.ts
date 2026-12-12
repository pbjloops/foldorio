/**
 * Document Schema, Paper Stock Presets, Strict Validation & Deterministic Serialization (MIT License).
 */

import type {
  ColorRole,
  FoldGuideStyle,
  FoldorioDocument,
  LocaleId,
  PageSizeId,
  PaperStockId,
  PaperStockSpec,
  ParentMountSurface,
  PlacedObjectZone,
  PopUpMechanism,
  PrintColorMode,
  StagePresetId,
  StageTabPlacement,
  WorldThemeId,
} from '../types.ts';
import {
  CAPTION_MAX_FONT_SIZE_PT,
  CAPTION_MIN_FONT_SIZE_PT,
  CAPTION_MIN_HEIGHT_MM,
  CAPTION_MIN_WIDTH_MM,
  FOLDORIO_SCHEMA_VERSION,
  PAPER_STOCK_PRESETS,
  SCISSORS_SAFE_CONSTANTS,
  STAGE_PRESETS,
} from '../types.ts';
import { isWinAnsiString, roundDeg, roundMm } from '../geometry/index.ts';
import { isValidCustomImageDataUrl } from '../custom/index.ts';

const VALID_PAPER_STOCK_IDS = new Set<PaperStockId>(['office-80', 'school-160', 'cardstock-250']);
const VALID_STAGE_PRESETS = new Set<StagePresetId>(['classroom-1sheet', 'standard', 'custom']);
const VALID_PAGE_SIZES = new Set<PageSizeId>(['A4', 'LETTER']);
const VALID_COLOR_MODES = new Set<PrintColorMode>(['color', 'coloring-page']);
const VALID_FOLD_GUIDE_STYLES = new Set<FoldGuideStyle>(['clean', 'on-piece', 'margin-ticks']);
const VALID_LOCALES = new Set<LocaleId>(['en', 'de']);
const VALID_WORLD_THEMES = new Set<WorldThemeId>([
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
  'custom',
]);
const VALID_OBJECT_ZONES = new Set<PlacedObjectZone>([
  'backdrop-spine',
  'mid-stage',
  'foreground',
  'mounted-child',
]);
const VALID_PARENT_SURFACES = new Set<ParentMountSurface>([
  'stage-back-hinge',
  'stage-front-hinge',
  'vfold-front-hinge',
  'vfold-back-hinge',
]);
const VALID_COLOR_ROLES = new Set<ColorRole>([
  'primary',
  'secondary',
  'roof',
  'foliage',
  'accent',
  'trim',
]);
const VALID_TAB_PLACEMENTS = new Set<StageTabPlacement>(['inward', 'outward']);

const PAPER_STOCK_BY_ID: Readonly<Record<PaperStockId, PaperStockSpec>> = {
  'office-80': PAPER_STOCK_PRESETS[0]!,
  'school-160': PAPER_STOCK_PRESETS[1]!,
  'cardstock-250': PAPER_STOCK_PRESETS[2]!,
};

export function getPaperStock(id: PaperStockId): PaperStockSpec {
  const stock = PAPER_STOCK_BY_ID[id];
  if (!stock) {
    throw new Error(`Unknown paper stock id: "${String(id)}"`);
  }
  return stock;
}

export function isMountCompatible(
  childKind: PopUpMechanism['kind'],
  parentKind: PopUpMechanism['kind'],
  surface: ParentMountSurface,
): boolean {
  if (childKind === 'cross-bridge' || parentKind === 'cross-bridge') {
    return false;
  }
  if (parentKind === 'parallel-stage') {
    return surface === 'stage-back-hinge' || surface === 'stage-front-hinge';
  }
  if (parentKind === 'v-fold') {
    return (
      childKind === 'v-fold' &&
      (surface === 'vfold-front-hinge' || surface === 'vfold-back-hinge')
    );
  }
  return false;
}

export function createBlankStageDocument(options?: {
  readonly preset?: Exclude<StagePresetId, 'custom'>;
  readonly paperStockId?: PaperStockId;
  readonly pageSize?: PageSizeId;
  readonly locale?: LocaleId;
  readonly title?: string;
  readonly titleDe?: string;
}): FoldorioDocument {
  const preset = options?.preset ?? 'classroom-1sheet';
  const stageSpec = STAGE_PRESETS[preset];
  const paperStockId = options?.paperStockId ?? 'school-160';
  const pageSize = options?.pageSize ?? 'A4';
  const locale = options?.locale ?? 'en';

  return {
    version: FOLDORIO_SCHEMA_VERSION,
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
    id: 'blank-stage',
    title: options?.title ?? 'My Pop-Up World',
    titleDe: options?.titleDe ?? 'Meine Pop-Up-Welt',
    worldThemeId: 'custom',
    defaultAngleDeg: 90,
    stage: {
      preset,
      widthMm: stageSpec.widthMm,
      heightMm: stageSpec.heightMm,
      paperStockId,
      edgeMarginMm: stageSpec.edgeMarginMm,
      floorColor: '#f4efe2',
      backdropColor: '#e6f0f4',
      outerCoverColor: '#e8dcc8',
    },
    objects: [],
    standees: [],
    decals: [],
    print: {
      pageSize,
      colorMode: 'color',
      marginMm: SCISSORS_SAFE_CONSTANTS.DEFAULT_MARGIN_MM,
      includeCalibrationRuler: true,
      includeGlueOrderStrip: true,
      foldGuideStyle: 'clean',
      cricutSvgEnabled: false,
      locale,
    },
  };
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isFiniteNumber(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val);
}

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

function isSafeHexColor(val: unknown): val is string {
  return typeof val === 'string' && HEX_COLOR_RE.test(val.trim());
}

function validatePaletteOverride(
  val: unknown,
  path: string,
  errors: string[],
): void {
  if (!isPlainRecord(val)) {
    errors.push(`${path} must be an object`);
    return;
  }
  for (const [key, color] of Object.entries(val)) {
    if (color === undefined) continue;
    if (!VALID_COLOR_ROLES.has(key as ColorRole)) {
      errors.push(`${path}.${key} is not a valid ColorRole`);
    } else if (!isSafeHexColor(color)) {
      errors.push(`${path}.${key} must be a valid hex color string`);
    }
  }
}

function validateWinAnsiField(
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

export function validatePrintOptions(
  print: unknown,
  path: string,
  errors: string[],
): void {
  if (!isPlainRecord(print)) {
    errors.push(`${path} must be an object`);
    return;
  }
  const pr = print;
  if (typeof pr.pageSize !== 'string' || !VALID_PAGE_SIZES.has(pr.pageSize as PageSizeId)) {
    errors.push(`${path}.pageSize must be "A4" or "LETTER"`);
  }
  if (typeof pr.colorMode !== 'string' || !VALID_COLOR_MODES.has(pr.colorMode as PrintColorMode)) {
    errors.push(`${path}.colorMode must be "color" or "coloring-page"`);
  }
  if (!isFiniteNumber(pr.marginMm) || pr.marginMm < 5 || pr.marginMm > 25) {
    errors.push(`${path}.marginMm must be a finite number in [5, 25]`);
  }
  if (typeof pr.includeCalibrationRuler !== 'boolean') {
    errors.push(`${path}.includeCalibrationRuler must be a boolean`);
  }
  if (typeof pr.includeGlueOrderStrip !== 'boolean') {
    errors.push(`${path}.includeGlueOrderStrip must be a boolean`);
  }
  if (
    typeof pr.foldGuideStyle !== 'string' ||
    !VALID_FOLD_GUIDE_STYLES.has(pr.foldGuideStyle as FoldGuideStyle)
  ) {
    errors.push(`${path}.foldGuideStyle must be "clean", "on-piece", or "margin-ticks"`);
  }
  if (typeof pr.cricutSvgEnabled !== 'boolean') {
    errors.push(`${path}.cricutSvgEnabled must be a boolean`);
  }
  if (typeof pr.locale !== 'string' || !VALID_LOCALES.has(pr.locale as LocaleId)) {
    errors.push(`${path}.locale must be "en" or "de"`);
  }
  if (
    pr.includeAttributionFooter !== undefined &&
    typeof pr.includeAttributionFooter !== 'boolean'
  ) {
    errors.push(`${path}.includeAttributionFooter must be a boolean`);
  }
}

export function validateDocumentSchema(
  doc: unknown,
): { readonly valid: boolean; readonly errors: readonly string[] } {
  const errors: string[] = [];

  if (!isPlainRecord(doc)) {
    return { valid: false, errors: ['Document root must be a JSON object'] };
  }

  if (doc.schemaVersion !== FOLDORIO_SCHEMA_VERSION) {
    errors.push(`schemaVersion must be ${FOLDORIO_SCHEMA_VERSION}`);
  }
  if (doc.version !== undefined && doc.version !== FOLDORIO_SCHEMA_VERSION) {
    errors.push(`version must be ${FOLDORIO_SCHEMA_VERSION}`);
  }
  if (!isNonEmptyString(doc.id)) {
    errors.push('id must be a non-empty string');
  }
  validateWinAnsiField(doc.title, 'title', 80, true, errors);
  validateWinAnsiField(doc.titleDe, 'titleDe', 80, false, errors);

  if (typeof doc.worldThemeId !== 'string' || !VALID_WORLD_THEMES.has(doc.worldThemeId as WorldThemeId)) {
    errors.push(
      'worldThemeId must be one of storybook-castle, woodland-camp, ocean-island, space-station, dino-valley, coral-reef, winter-village, arctic-cove, spring-garden, autumn-meadow, custom',
    );
  }
  if (!isFiniteNumber(doc.defaultAngleDeg) || doc.defaultAngleDeg < 0 || doc.defaultAngleDeg > 180) {
    errors.push('defaultAngleDeg must be a finite number in [0, 180]');
  }

  // Stage config
  if (!isPlainRecord(doc.stage)) {
    errors.push('stage must be an object');
  } else {
    const st = doc.stage;
    if (typeof st.preset !== 'string' || !VALID_STAGE_PRESETS.has(st.preset as StagePresetId)) {
      errors.push('stage.preset must be classroom-1sheet, standard, or custom');
    }
    if (!isFiniteNumber(st.widthMm) || st.widthMm < 80 || st.widthMm > 420) {
      errors.push('stage.widthMm must be a finite number in [80, 420]');
    }
    if (!isFiniteNumber(st.heightMm) || st.heightMm < 60 || st.heightMm > 300) {
      errors.push('stage.heightMm must be a finite number in [60, 300]');
    }
    if (
      typeof st.paperStockId !== 'string' ||
      !VALID_PAPER_STOCK_IDS.has(st.paperStockId as PaperStockId)
    ) {
      errors.push('stage.paperStockId must be office-80, school-160, or cardstock-250');
    }
    if (!isFiniteNumber(st.edgeMarginMm) || st.edgeMarginMm < 1 || st.edgeMarginMm > 20) {
      errors.push('stage.edgeMarginMm must be a finite number in [1, 20]');
    }
    if (!isSafeHexColor(st.floorColor)) errors.push('stage.floorColor must be a valid hex color string');
    if (!isSafeHexColor(st.backdropColor)) {
      errors.push('stage.backdropColor must be a valid hex color string');
    }
    if (!isSafeHexColor(st.outerCoverColor)) {
      errors.push('stage.outerCoverColor must be a valid hex color string');
    }
  }

  // Placed objects
  const seenObjectIds = new Set<string>();
  if (!Array.isArray(doc.objects)) {
    errors.push('objects must be an array');
  } else {
    for (let i = 0; i < doc.objects.length; i++) {
      const obj = doc.objects[i];
      const p = `objects[${i}]`;
      if (!isPlainRecord(obj)) {
        errors.push(`${p} must be an object`);
        continue;
      }
      if (!isNonEmptyString(obj.id)) {
        errors.push(`${p}.id must be a non-empty string`);
      } else if (seenObjectIds.has(obj.id)) {
        errors.push(`${p}.id "${obj.id}" is duplicated`);
      } else {
        seenObjectIds.add(obj.id);
      }
      if (obj.source !== undefined && obj.source !== 'catalog' && obj.source !== 'custom') {
        errors.push(`${p}.source must be "catalog" or "custom"`);
      }
      if (!isNonEmptyString(obj.recipeId)) {
        errors.push(`${p}.recipeId must be a non-empty string`);
      }
      if (typeof obj.zone !== 'string' || !VALID_OBJECT_ZONES.has(obj.zone as PlacedObjectZone)) {
        errors.push(`${p}.zone must be a valid PlacedObjectZone`);
      }
      if (!isFiniteNumber(obj.xMm)) {
        errors.push(`${p}.xMm must be a finite number`);
      }
      const ds = obj.depthSlot;
      const validDepthSlot =
        ds === 'near' || ds === 'mid' || ds === 'far' || (isFiniteNumber(ds) && ds >= 0);
      if (!validDepthSlot) {
        errors.push(`${p}.depthSlot must be "near", "mid", "far", or a non-negative finite number`);
      }
      if (!isFiniteNumber(obj.scale) || obj.scale < 0.5 || obj.scale > 2.0) {
        errors.push(`${p}.scale must be a finite number in [0.5, 2.0]`);
      }
      if (obj.scaleX !== undefined && (!isFiniteNumber(obj.scaleX) || obj.scaleX < 0.5 || obj.scaleX > 2.0)) {
        errors.push(`${p}.scaleX must be a finite number in [0.5, 2.0]`);
      }
      if (obj.scaleY !== undefined && (!isFiniteNumber(obj.scaleY) || obj.scaleY < 0.5 || obj.scaleY > 2.0)) {
        errors.push(`${p}.scaleY must be a finite number in [0.5, 2.0]`);
      }
      if (obj.flipX !== undefined && typeof obj.flipX !== 'boolean') {
        errors.push(`${p}.flipX must be a boolean`);
      }
      if (obj.customColors !== undefined) {
        validatePaletteOverride(obj.customColors, `${p}.customColors`, errors);
      }
      if (obj.parentObjectId !== undefined && !isNonEmptyString(obj.parentObjectId)) {
        errors.push(`${p}.parentObjectId must be a non-empty string`);
      }
      if (
        obj.parentSurface !== undefined &&
        (typeof obj.parentSurface !== 'string' ||
          !VALID_PARENT_SURFACES.has(obj.parentSurface as ParentMountSurface))
      ) {
        errors.push(`${p}.parentSurface must be a valid ParentMountSurface`);
      }
      if (obj.zone === 'mounted-child' && !isNonEmptyString(obj.parentObjectId)) {
        errors.push(`${p}.parentObjectId is required when zone is "mounted-child"`);
      }
      if (obj.bridgeAnchorIds !== undefined) {
        if (
          !Array.isArray(obj.bridgeAnchorIds) ||
          obj.bridgeAnchorIds.length !== 2 ||
          !isNonEmptyString(obj.bridgeAnchorIds[0]) ||
          !isNonEmptyString(obj.bridgeAnchorIds[1])
        ) {
          errors.push(`${p}.bridgeAnchorIds must be a tuple of 2 non-empty strings`);
        }
      }
      if (obj.mechanismOverrides !== undefined) {
        if (!isPlainRecord(obj.mechanismOverrides)) {
          errors.push(`${p}.mechanismOverrides must be an object`);
        } else {
          const ov = obj.mechanismOverrides;
          const numericOverrideKeys = [
            'widthMm',
            'frontOffsetMm',
            'backOffsetMm',
            'riserLengthMm',
            'deckLengthMm',
            'frontAngleDeg',
            'backAngleDeg',
            'frontWingAngleDeg',
            'backWingAngleDeg',
            'ridgeLengthMm',
          ];
          for (const k of numericOverrideKeys) {
            if (ov[k] !== undefined && (!isFiniteNumber(ov[k]) || ov[k] <= 0)) {
              errors.push(`${p}.mechanismOverrides.${k} must be a positive finite number`);
            }
          }
          if (
            ov.tabPlacement !== undefined &&
            (typeof ov.tabPlacement !== 'string' ||
              !VALID_TAB_PLACEMENTS.has(ov.tabPlacement as StageTabPlacement))
          ) {
            errors.push(`${p}.mechanismOverrides.tabPlacement must be "inward" or "outward"`);
          }
        }
      }
    }
  }

  // Standees (Wave 1: closed-base A-frame ONLY)
  const seenStandeeIds = new Set<string>();
  if (!Array.isArray(doc.standees)) {
    errors.push('standees must be an array');
  } else {
    for (let i = 0; i < doc.standees.length; i++) {
      const st = doc.standees[i];
      const p = `standees[${i}]`;
      if (!isPlainRecord(st)) {
        errors.push(`${p} must be an object`);
        continue;
      }
      if (!isNonEmptyString(st.id)) {
        errors.push(`${p}.id must be a non-empty string`);
      } else if (seenStandeeIds.has(st.id)) {
        errors.push(`${p}.id "${st.id}" is duplicated`);
      } else {
        seenStandeeIds.add(st.id);
      }
      if (st.source !== undefined && st.source !== 'catalog' && st.source !== 'custom') {
        errors.push(`${p}.source must be "catalog" or "custom"`);
      }
      if (!isNonEmptyString(st.recipeId)) {
        errors.push(`${p}.recipeId must be a non-empty string`);
      }
      if (st.baseKind !== 'a-frame') {
        errors.push(`${p}.baseKind must be "a-frame" (closed-base A-frame standees only)`);
      }
      if (!isPlainRecord(st.stagePosMm) || !isFiniteNumber(st.stagePosMm.x) || !isFiniteNumber(st.stagePosMm.z)) {
        errors.push(`${p}.stagePosMm must have finite x and z numbers`);
      }
      if (!isFiniteNumber(st.yawDeg)) {
        errors.push(`${p}.yawDeg must be a finite number`);
      }
      if (!isFiniteNumber(st.scale) || st.scale < 0.5 || st.scale > 2.0) {
        errors.push(`${p}.scale must be a finite number in [0.5, 2.0]`);
      }
      if (st.customColors !== undefined) {
        validatePaletteOverride(st.customColors, `${p}.customColors`, errors);
      }
      if (st.backgroundColor !== undefined && !isSafeHexColor(st.backgroundColor)) {
        errors.push(`${p}.backgroundColor must be a valid hex color string`);
      }
    }
  }

  // Surface decals
  const seenDecalIds = new Set<string>();
  if (!Array.isArray(doc.decals)) {
    errors.push('decals must be an array');
  } else {
    for (let i = 0; i < doc.decals.length; i++) {
      const dec = doc.decals[i];
      const p = `decals[${i}]`;
      if (!isPlainRecord(dec)) {
        errors.push(`${p} must be an object`);
        continue;
      }
      if (!isNonEmptyString(dec.id)) {
        errors.push(`${p}.id must be a non-empty string`);
      } else if (seenDecalIds.has(dec.id)) {
        errors.push(`${p}.id "${dec.id}" is duplicated`);
      } else {
        seenDecalIds.add(dec.id);
      }
      if (!isNonEmptyString(dec.recipeId)) {
        errors.push(`${p}.recipeId must be a non-empty string`);
      }
      if (dec.target !== 'stage-floor' && dec.target !== 'stage-backdrop') {
        errors.push(`${p}.target must be "stage-floor" or "stage-backdrop"`);
      }
      if (!isPlainRecord(dec.posMm) || !isFiniteNumber(dec.posMm.x) || !isFiniteNumber(dec.posMm.y)) {
        errors.push(`${p}.posMm must have finite x and y numbers`);
      }
      if (!isFiniteNumber(dec.rotationDeg)) {
        errors.push(`${p}.rotationDeg must be a finite number`);
      }
      if (!isFiniteNumber(dec.scale) || dec.scale < 0.5 || dec.scale > 2.0) {
        errors.push(`${p}.scale must be a finite number in [0.5, 2.0]`);
      }
      if (dec.customColors !== undefined) {
        validatePaletteOverride(dec.customColors, `${p}.customColors`, errors);
      }
    }
  }

  // Optional CustomAssetSpec[] (Wave 2 — 100% backward-compatible with Wave 1 schemaVersion: 1)
  if (doc.customAssets !== undefined) {
    if (!Array.isArray(doc.customAssets)) {
      errors.push('customAssets must be an array');
    } else {
      const seenAssetIds = new Set<string>();
      for (let i = 0; i < doc.customAssets.length; i++) {
        const asset = doc.customAssets[i];
        const p = `customAssets[${i}]`;
        if (!isPlainRecord(asset)) {
          errors.push(`${p} must be an object`);
          continue;
        }
        if (!isNonEmptyString(asset.id)) {
          errors.push(`${p}.id must be a non-empty string`);
        } else if (seenAssetIds.has(asset.id)) {
          errors.push(`${p}.id "${asset.id}" is duplicated`);
        } else {
          seenAssetIds.add(asset.id);
        }
        validateWinAnsiField(asset.name, `${p}.name`, 60, true, errors);
        validateWinAnsiField(asset.nameDe, `${p}.nameDe`, 60, false, errors);
        if (asset.kind !== 'drawing' && asset.kind !== 'image') {
          errors.push(`${p}.kind must be "drawing" or "image"`);
        }
        if (asset.targetPrimitive !== 'standee' && asset.targetPrimitive !== 'parallel-stage') {
          errors.push(`${p}.targetPrimitive must be "standee" or "parallel-stage"`);
        }
        if (!isFiniteNumber(asset.widthMm) || asset.widthMm < SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM || asset.widthMm > 240) {
          errors.push(`${p}.widthMm must be a finite number in [${SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM}, 240]`);
        }
        if (!isFiniteNumber(asset.heightMm) || asset.heightMm < SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM || asset.heightMm > 240) {
          errors.push(`${p}.heightMm must be a finite number in [${SCISSORS_SAFE_CONSTANTS.MIN_FEATURE_WIDTH_MM}, 240]`);
        }
        if (asset.depthMm !== undefined && (!isFiniteNumber(asset.depthMm) || asset.depthMm < 6 || asset.depthMm > 60)) {
          errors.push(`${p}.depthMm must be a finite number in [6, 60]`);
        }
        if (asset.topBridgeWidthMm !== undefined && (!isFiniteNumber(asset.topBridgeWidthMm) || asset.topBridgeWidthMm <= 0)) {
          errors.push(`${p}.topBridgeWidthMm must be a positive finite number`);
        }
        if (!Array.isArray(asset.outlineMm) || asset.outlineMm.length < 3) {
          errors.push(`${p}.outlineMm must be an array of at least 3 points`);
        } else {
          for (let j = 0; j < asset.outlineMm.length; j++) {
            const pt = asset.outlineMm[j];
            if (!isPlainRecord(pt) || !isFiniteNumber(pt.x) || !isFiniteNumber(pt.y)) {
              errors.push(`${p}.outlineMm[${j}] must have finite x and y numbers`);
              break;
            }
          }
        }
        if (asset.colorImageDataUrl !== undefined) {
          if (typeof asset.colorImageDataUrl !== 'string') {
            errors.push(`${p}.colorImageDataUrl must be a string`);
          } else {
            const check = isValidCustomImageDataUrl(asset.colorImageDataUrl);
            if (!check.valid) errors.push(`${p}.colorImageDataUrl: ${check.reason}`);
          }
        }
        if (asset.bwOutlineDataUrl !== undefined) {
          if (typeof asset.bwOutlineDataUrl !== 'string') {
            errors.push(`${p}.bwOutlineDataUrl must be a string`);
          } else {
            const check = isValidCustomImageDataUrl(asset.bwOutlineDataUrl);
            if (!check.valid) errors.push(`${p}.bwOutlineDataUrl: ${check.reason}`);
          }
        }
        if (asset.vectorStrokes !== undefined) {
          if (!Array.isArray(asset.vectorStrokes)) {
            errors.push(`${p}.vectorStrokes must be an array`);
          } else {
            for (let sIdx = 0; sIdx < asset.vectorStrokes.length; sIdx++) {
              const st = asset.vectorStrokes[sIdx];
              const sp = `${p}.vectorStrokes[${sIdx}]`;
              if (!isPlainRecord(st)) {
                errors.push(`${sp} must be an object`);
                continue;
              }
              if (!Array.isArray(st.points) || st.points.length < 2) {
                errors.push(`${sp}.points must be an array of at least 2 points`);
              } else {
                for (let k = 0; k < st.points.length; k++) {
                  const pt = st.points[k];
                  if (!isPlainRecord(pt) || !isFiniteNumber(pt.x) || !isFiniteNumber(pt.y)) {
                    errors.push(`${sp}.points[${k}] must have finite x and y numbers`);
                    break;
                  }
                }
              }
              if (!isSafeHexColor(st.color)) {
                errors.push(`${sp}.color must be a valid hex color string`);
              }
              if (!isFiniteNumber(st.widthMm) || st.widthMm <= 0) {
                errors.push(`${sp}.widthMm must be a positive finite number`);
              }
              if (st.closed !== undefined && typeof st.closed !== 'boolean') {
                errors.push(`${sp}.closed must be a boolean`);
              }
              if (st.fill !== undefined && st.fill !== 'none' && !isSafeHexColor(st.fill)) {
                errors.push(`${sp}.fill must be a valid hex color string or "none"`);
              }
            }
          }
        }
      }
    }
  }

  // Optional SceneCaption
  if (doc.caption !== undefined) {
    if (!isPlainRecord(doc.caption)) {
      errors.push('caption must be an object');
    } else {
      const cap = doc.caption;
      validateWinAnsiField(
        cap.title,
        'caption.title',
        SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS,
        false,
        errors,
      );
      if (typeof cap.title !== 'string') {
        errors.push('caption.title must be a string');
      }
      validateWinAnsiField(
        cap.titleDe,
        'caption.titleDe',
        SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS,
        false,
        errors,
      );
      validateWinAnsiField(
        cap.author,
        'caption.author',
        SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS,
        false,
        errors,
      );
      validateWinAnsiField(
        cap.authorDe,
        'caption.authorDe',
        SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS,
        false,
        errors,
      );
      if (cap.placement !== 'front-apron' && cap.placement !== 'backdrop-header') {
        errors.push('caption.placement must be "front-apron" or "backdrop-header"');
      }
      if (cap.style !== 'ribbon' && cap.style !== 'minimal') {
        errors.push('caption.style must be "ribbon" or "minimal"');
      }
      if (cap.color !== undefined && !isSafeHexColor(cap.color)) {
        errors.push('caption.color must be a valid hex color string');
      }
      if (cap.xMm !== undefined && !isFiniteNumber(cap.xMm)) {
        errors.push('caption.xMm must be a finite number');
      }
      if (cap.yMm !== undefined && (!isFiniteNumber(cap.yMm) || cap.yMm < 0)) {
        errors.push('caption.yMm must be a non-negative finite number');
      }
      if (
        cap.widthMm !== undefined &&
        (!isFiniteNumber(cap.widthMm) || cap.widthMm < CAPTION_MIN_WIDTH_MM || cap.widthMm > 420)
      ) {
        errors.push(`caption.widthMm must be a finite number in [${CAPTION_MIN_WIDTH_MM}, 420]`);
      }
      if (
        cap.heightMm !== undefined &&
        (!isFiniteNumber(cap.heightMm) || cap.heightMm < CAPTION_MIN_HEIGHT_MM || cap.heightMm > 150)
      ) {
        errors.push(`caption.heightMm must be a finite number in [${CAPTION_MIN_HEIGHT_MM}, 150]`);
      }
      if (
        cap.fontSizePt !== undefined &&
        (!isFiniteNumber(cap.fontSizePt) ||
          cap.fontSizePt < CAPTION_MIN_FONT_SIZE_PT ||
          cap.fontSizePt > CAPTION_MAX_FONT_SIZE_PT)
      ) {
        errors.push(
          `caption.fontSizePt must be a finite number in [${CAPTION_MIN_FONT_SIZE_PT}, ${CAPTION_MAX_FONT_SIZE_PT}]`,
        );
      }
    }
  }

  // Print options
  validatePrintOptions(doc.print, 'print', errors);

  return { valid: errors.length === 0, errors };
}

export function canonicalizeValue(value: unknown, keyHint?: string, parentKey?: string): unknown {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return value;
    if (keyHint && keyHint.endsWith('Deg')) {
      return roundDeg(value);
    }
    if (
      (keyHint && (keyHint.endsWith('Mm') || keyHint.endsWith('Pt') || keyHint === 'depthSlot')) ||
      parentKey === 'stagePosMm' ||
      parentKey === 'posMm' ||
      parentKey === 'outlineMm' ||
      parentKey === 'points'
    ) {
      return roundMm(value);
    }
    if (keyHint === 'scale' || keyHint === 'scaleX' || keyHint === 'scaleY') {
      const r = Math.round(value * 1000) / 1000;
      return Object.is(r, -0) ? 0 : r;
    }
    return Object.is(value, -0) ? 0 : value;
  }

  if (Array.isArray(value)) {
    const arrKey = keyHint ?? parentKey;
    return value.map((item) => canonicalizeValue(item, undefined, arrKey));
  }

  if (isPlainRecord(value)) {
    const sortedKeys = Object.keys(value).sort();
    const out: Record<string, unknown> = {};
    const nextParent = keyHint ?? parentKey;
    for (const k of sortedKeys) {
      const v = value[k];
      if (v === undefined) continue;
      out[k] = canonicalizeValue(v, k, nextParent);
    }
    return out;
  }

  return value;
}

/**
 * Deterministic canonical JSON serialization: sorts object keys recursively, strips `undefined`,
 * rounds exact-mm numbers to `0.01 mm` and angle numbers to `0.1 deg`.
 */
export function serializeDocument(doc: FoldorioDocument): string {
  const versioned: FoldorioDocument = {
    ...doc,
    version: FOLDORIO_SCHEMA_VERSION,
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
  };
  const canonical = canonicalizeValue(versioned);
  return JSON.stringify(canonical, null, 2);
}

/**
 * Strict JSON parser & schema validator with zero silent coercion.
 */
export function parseDocument(json: string): FoldorioDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (err) {
    throw new Error(
      `Invalid Foldorio JSON: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
  const check = validateDocumentSchema(parsed);
  if (!check.valid) {
    throw new Error(`Invalid FoldorioDocument schema:\n- ${check.errors.join('\n- ')}`);
  }
  return {
    ...(parsed as FoldorioDocument),
    version: FOLDORIO_SCHEMA_VERSION,
  };
}
