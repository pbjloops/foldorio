/**
 * Foldorio Pure Core Types — Frozen Wave 1 Contract (MIT License)
 *
 * Zero Three.js, zero DOM, zero WebAudio, zero network, zero browser APIs.
 * Every coordinate, length, width, depth, offset, and thickness is in exact millimeters (mm).
 * Every public angle is in degrees (deg).
 *
 * 3D Stage Frame (right-handed, Three.js Y-up):
 * - +X: right along the stage spine (gutter), centered at x = 0 ([-W/2, +W/2])
 * - +Y: up off the sunlit craft desk (tabletop at y = 0)
 * - +Z: forward toward the viewer along the resting front half-page ([0, +H/2])
 *
 * Base spine lies on the X-axis (y = 0, z = 0):
 * - Front half-page rests flat along u_F = (0, 0, +1) with upward normal n_F = (0, 1, 0)
 * - Back half-page hinges by opening angle theta in [0°, 180°] along
 *   u_B(theta) = (0, sin(theta), cos(theta)) with inner normal n_B(theta) = (0, -cos(theta), sin(theta))
 */

export const FOLDORIO_SCHEMA_VERSION = 1 as const;

/** Default classroom 1-sheet stage width in mm (fits A4 & US Letter on 1 sheet). */
export const DEFAULT_STAGE_WIDTH_MM = 180;
/** Default classroom 1-sheet stage total unfolded height in mm (2 * 63 mm half-depth). */
export const DEFAULT_STAGE_HEIGHT_MM = 126;

/** Default warm cream card backdrop color for standee characters (R18). */
export const DEFAULT_STANDEE_BACKGROUND_COLOR = '#FAF5E8';

/** Canonical defaults & bounds for free-placed resizable title plates (R17). */
export const DEFAULT_CAPTION_FONT_SIZE_PT = 11.5;
export const CAPTION_MIN_FONT_SIZE_PT = 8;
export const CAPTION_MAX_FONT_SIZE_PT = 24;
export const CAPTION_MIN_WIDTH_MM = 36;
export const CAPTION_MIN_HEIGHT_MM = 10;
export const CAPTION_STAGE_MARGIN_MM = 1.5;
export const SCENE_CAPTION_TARGET_ID = 'scene-caption';

// ─────────────────────────────────────────────────────────────────────────────
// Basic Geometric Primitives (Exact mm / deg)
// ─────────────────────────────────────────────────────────────────────────────

export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface Segment2D {
  readonly start: Vec2;
  readonly end: Vec2;
}

export type Polygon2D = readonly Vec2[];
export type Polygon3D = readonly Vec3[];

export interface AABB2D {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface AABB3D {
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Domain Literals & Canonical Physical Craft Constants (R1–R6 Locked)
// ─────────────────────────────────────────────────────────────────────────────

export type PaperStockId = 'school-160' | 'cardstock-250';
export type StagePresetId = 'classroom-1sheet' | 'standard' | 'custom';
export type PageSizeId = 'A4' | 'LETTER';
export type PrintColorMode = 'color' | 'coloring-page';
export type FoldGuideStyle = 'clean' | 'on-piece' | 'margin-ticks';
export type PrintSheetSelection = 'cutouts-only' | 'fold-guide-only' | 'combined';
export type LocaleId = 'en' | 'de';
export type WorldThemeId =
  | 'storybook-castle'
  | 'woodland-camp'
  | 'ocean-island'
  | 'space-station'
  | 'dino-valley'
  | 'coral-reef'
  | 'winter-village'
  | 'arctic-cove'
  | 'spring-garden'
  | 'autumn-meadow'
  | 'custom';
export type ColorRole = 'primary' | 'secondary' | 'roof' | 'foliage' | 'accent' | 'trim';
export type StageTabPlacement = 'inward' | 'outward';

export type SnapZoneId =
  | 'backdrop-spine'
  | 'mid-stage'
  | 'foreground'
  | 'mounted-child'
  | 'floor-standee'
  | 'surface-decal';

export type PlacedObjectZone = 'backdrop-spine' | 'mid-stage' | 'foreground' | 'mounted-child';
export type CatalogPrimitiveKind =
  | 'parallel-stage'
  | 'tiered-stage'
  | 'v-fold'
  | 'cross-bridge'
  | 'standee'
  | 'decal';
export type ParentMountSurface =
  | 'stage-back-hinge'
  | 'stage-front-hinge'
  | 'vfold-front-hinge'
  | 'vfold-back-hinge';
export type StandeeBaseKind = 'a-frame';

export interface PaperStockSpec {
  readonly id: PaperStockId;
  readonly gsm: 160 | 250;
  readonly thicknessMm: 0.2 | 0.3;
  readonly minTabWidthMm: number;
  readonly minClearanceMm: number;
  readonly minFeatureWidthMm: number;
}

export const PAPER_STOCK_PRESETS: readonly PaperStockSpec[] = [
  {
    id: 'school-160',
    gsm: 160,
    thicknessMm: 0.2,
    minTabWidthMm: 10.0,
    minClearanceMm: 3.0,
    minFeatureWidthMm: 6.0,
  },
  {
    id: 'cardstock-250',
    gsm: 250,
    thicknessMm: 0.3,
    minTabWidthMm: 10.0,
    minClearanceMm: 3.0,
    minFeatureWidthMm: 6.0,
  },
] as const;

export interface StagePresetSpec {
  readonly id: Exclude<StagePresetId, 'custom'>;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly edgeMarginMm: number;
}

export const STAGE_PRESETS: Readonly<Record<Exclude<StagePresetId, 'custom'>, StagePresetSpec>> = {
  'classroom-1sheet': {
    id: 'classroom-1sheet',
    widthMm: 180,
    heightMm: 126,
    edgeMarginMm: 3.0,
  },
  standard: {
    id: 'standard',
    widthMm: 220,
    heightMm: 150,
    edgeMarginMm: 3.0,
  },
} as const;

export const PAGE_SIZES_MM: Readonly<
  Record<PageSizeId, { readonly widthMm: number; readonly heightMm: number }>
> = {
  A4: { widthMm: 210.0, heightMm: 297.0 },
  LETTER: { widthMm: 215.9, heightMm: 279.4 },
} as const;

/** Canonical R1–R4 classroom scissors-safe & print-layout constants (mm / deg). */
export const SCISSORS_SAFE_CONSTANTS = {
  MIN_FEATURE_WIDTH_MM: 6.0,
  TRICKY_FEATURE_WIDTH_MM: 4.0,
  HARD_FLOOR_FEATURE_WIDTH_MM: 4.0,
  MIN_EXTERIOR_CORNER_DEG: 45,
  TRICKY_EXTERIOR_CORNER_DEG: 30,
  MIN_CONCAVE_OPENING_MM: 8.0,
  MIN_CONCAVE_ANGLE_DEG: 60,
  TRICKY_CONCAVE_OPENING_MM: 5.0,
  GLUE_TAB_DEPTH_MM: 10.0,
  TRICKY_TAB_DEPTH_MM: 8.0,
  HARD_FLOOR_TAB_DEPTH_MM: 6.0,
  GLUE_TAB_HINGE_MIN_MM: 20.0,
  TRICKY_TAB_HINGE_MIN_MM: 14.0,
  HARD_FLOOR_TAB_HINGE_MIN_MM: 12.0,
  TAB_BEVEL_DEG: 30,
  TAB_SEPARATION_MM: 3.0,
  HARD_FLOOR_TAB_SEPARATION_MM: 2.0,
  RIDGE_CREST_BRIDGE_MIN_MM: 14.0,
  RIDGE_CREST_BRIDGE_RATIO: 0.5,
  HARD_FLOOR_RIDGE_CREST_BRIDGE_MM: 12.0,
  INTER_PIECE_GAP_MM: 8.0,
  BLEED_MM: 1.5,
  DEFAULT_MARGIN_MM: 10.0,
  COPIER_SAFE_MARGIN_MM: 12.0,
  TEXT_INSET_MM: 12.0,
  SHEET1_STRIP_RESERVE_MM: 24.0,
  SHEET2_FOOTER_RESERVE_MM: 14.0,
  CALIBRATION_RULER_MM: 50.0,
  MAX_MOUNT_DEPTH: 1,
  MAX_SCISSORS_SAFE_PIECES: 10,
  STANDEE_FLOOR_FLAP_MM: 14.0,
  STANDEE_GLUE_TAB_MM: 10.0,
  STANDEE_MIN_TOP_BRIDGE_MM: 12.0,
  CAPTION_TITLE_MAX_CHARS: 32,
  CAPTION_AUTHOR_MAX_CHARS: 28,
  CUSTOM_ASSET_MAX_DATA_URL_BYTES: 2_000_000,
  CLASSROOM_BATCH_MAX_ENTRIES: 30,
  BOOK_MIN_SPREADS: 2,
  BOOK_MAX_SPREADS: 4,
  BOOK_COVER_TITLE_MAX_CHARS: 48,
  BOOK_COVER_AUTHOR_MAX_CHARS: 36,
  SHARE_QR_MAX_BYTES_L: 858,
  SHARE_QR_MAX_BYTES_M: 666,
} as const;

// ─────────────────────────────────────────────────────────────────────────────
// User Document Model (schemaVersion: 1)
// ─────────────────────────────────────────────────────────────────────────────

export interface StageConfig {
  readonly preset: StagePresetId;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly paperStockId: PaperStockId;
  readonly edgeMarginMm: number;
  readonly floorColor: string;
  readonly backdropColor: string;
  readonly outerCoverColor: string;
}

export type PaletteOverride = Partial<Readonly<Record<ColorRole, string>>>;

export interface CraftProMechanismOverrides {
  readonly widthMm?: number;
  readonly frontOffsetMm?: number;
  readonly backOffsetMm?: number;
  readonly riserLengthMm?: number;
  readonly deckLengthMm?: number;
  readonly frontAngleDeg?: number;
  readonly backAngleDeg?: number;
  readonly frontWingAngleDeg?: number;
  readonly backWingAngleDeg?: number;
  readonly ridgeLengthMm?: number;
  readonly tabPlacement?: StageTabPlacement;
}

export interface PlacedObject {
  readonly id: string;
  readonly source?: 'catalog' | 'custom';
  readonly recipeId: string;
  readonly zone: PlacedObjectZone;
  readonly xMm: number;
  readonly depthSlot: 'near' | 'mid' | 'far' | number;
  /** Uniform scale multiplier in [0.5, 2.0]. */
  readonly scale: number;
  /** Optional independent X width multiplier in [0.5, 2.0] (falls back to scale when omitted). */
  readonly scaleX?: number;
  /** Optional independent Y height multiplier in [0.5, 2.0] (falls back to scale when omitted). */
  readonly scaleY?: number;
  readonly flipX?: boolean;
  readonly customColors?: PaletteOverride;
  readonly parentObjectId?: string;
  readonly parentSurface?: ParentMountSurface;
  readonly bridgeAnchorIds?: readonly [string, string];
  readonly mechanismOverrides?: CraftProMechanismOverrides;
}

export interface StandeeCharacter {
  readonly id: string;
  readonly source?: 'catalog' | 'custom';
  readonly recipeId: string;
  readonly baseKind: StandeeBaseKind;
  readonly stagePosMm: { readonly x: number; readonly z: number };
  readonly yawDeg: number;
  readonly scale: number;
  readonly customColors?: PaletteOverride;
  /** Optional card backdrop hex color (defaults to Warm Cream '#FAF5E8'; '#FFFFFF' in B&W Coloring-Page). */
  readonly backgroundColor?: string;
}

export interface SurfaceDecal {
  readonly id: string;
  readonly recipeId: string;
  readonly target: 'stage-floor' | 'stage-backdrop';
  readonly posMm: Vec2;
  readonly rotationDeg: number;
  readonly scale: number;
  readonly customColors?: PaletteOverride;
}

export interface SceneCaption {
  readonly title: string;
  readonly titleDe?: string;
  readonly author?: string;
  readonly authorDe?: string;
  readonly placement: 'front-apron' | 'backdrop-header';
  readonly style: 'ribbon' | 'minimal';
  readonly color?: string;
  /** Stage-centered X coordinate in [-W/2, +W/2] mm (default 0). */
  readonly xMm?: number;
  /** Distance from center spine in [0, H/2] mm on the `placement` half-page (default legacy outer edge). */
  readonly yMm?: number;
  /** Plate width in [36, W - 4] mm. */
  readonly widthMm?: number;
  /** Plate height in [10, H/2 - 4] mm. */
  readonly heightMm?: number;
  /** Title font size in [8, 24] pt (default 11.5; author scales 0.68x and stays auto-clamped). */
  readonly fontSizePt?: number;
}

export interface PrintOptions {
  readonly pageSize: PageSizeId;
  readonly colorMode: PrintColorMode;
  readonly marginMm: number;
  readonly includeCalibrationRuler: boolean;
  readonly includeGlueOrderStrip: boolean;
  readonly foldGuideStyle: FoldGuideStyle;
  readonly cricutSvgEnabled: boolean;
  readonly locale: LocaleId;
  /** Default true: renders subtle static QR + pbjloops.org/f attribution footer on exported sheets. */
  readonly includeAttributionFooter?: boolean;
}

export type CustomAssetKind = 'drawing' | 'image';
export type CustomTargetPrimitive = 'standee' | 'parallel-stage';

export interface CustomVectorStroke {
  /** Points in asset-local mm: x in [0..widthMm], y in [0..heightMm] (y=0 bottom/base, +y up). */
  readonly points: readonly Vec2[];
  readonly color: string;
  readonly widthMm: number;
  readonly closed?: boolean;
  readonly fill?: string;
}

export interface CustomAssetSpec {
  readonly id: string;
  readonly name: string;
  readonly nameDe?: string;
  readonly kind: CustomAssetKind;
  readonly targetPrimitive: CustomTargetPrimitive;
  /** Closed scissors-safe outer silhouette in local [0..widthMm] x [0..heightMm] (y=0 at bottom/base). */
  readonly outlineMm: Polygon2D;
  readonly widthMm: number;
  readonly heightMm: number;
  /** Optional depth for parallel-stage targets (defaults to 14 mm when omitted). */
  readonly depthMm?: number;
  /** Standee top mountain-bridge width in mm (>= 12 mm for scissors-safe A-frame standees). */
  readonly topBridgeWidthMm?: number;
  /** Optional local PNG/JPEG data URL for Color mode (never uploaded to any server). */
  readonly colorImageDataUrl?: string;
  /** Optional local PNG/JPEG data URL for B&W Coloring-Page mode. */
  readonly bwOutlineDataUrl?: string;
  /** Optional vector drawing strokes for crisp resolution-independent PDF/SVG/3D rendering. */
  readonly vectorStrokes?: readonly CustomVectorStroke[];
}

export interface ContourSmoothingOptions {
  readonly targetPrimitive: CustomTargetPrimitive;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly minFeatureWidthMm?: number;
  readonly minConcaveOpeningMm?: number;
  readonly minConcaveAngleDeg?: number;
  readonly minTopBridgeWidthMm?: number;
  readonly marginMm?: number;
}

export interface SmoothedContourResult {
  readonly outlineMm: Polygon2D;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly topBridgeWidthMm?: number;
  readonly minFeatureWidthMm: number;
  readonly concaveNotchCount: number;
  readonly wasSmoothed: boolean;
  readonly scissorsSafe: boolean;
}

export interface CustomAssetValidationResult {
  readonly valid: boolean;
  readonly scissorsSafe: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly minFeatureWidthMm: number;
  readonly concaveNotchCount: number;
  readonly topBridgeWidthMm?: number;
}

export interface FoldorioDocument {
  /** Explicit long-term file format version (`version: 1`). Always emitted on save. */
  readonly version?: typeof FOLDORIO_SCHEMA_VERSION;
  readonly schemaVersion: typeof FOLDORIO_SCHEMA_VERSION;
  readonly id: string;
  readonly title: string;
  readonly titleDe?: string;
  readonly worldThemeId: WorldThemeId;
  readonly defaultAngleDeg: number;
  readonly stage: StageConfig;
  readonly objects: readonly PlacedObject[];
  readonly standees: readonly StandeeCharacter[];
  readonly decals: readonly SurfaceDecal[];
  /** Wave 2 custom drawings & local photo cutouts referenced by source: 'custom' items. */
  readonly customAssets?: readonly CustomAssetSpec[];
  readonly caption?: SceneCaption;
  readonly print: PrintOptions;
}

// ─────────────────────────────────────────────────────────────────────────────
// Catalog Recipe Contract (src/catalog/ -> src/core/)
// ─────────────────────────────────────────────────────────────────────────────

export type ArtStrokeTier = 'major' | 'detail' | 'none';
export type ArtBwFill = 'white' | 'light-hatch';

export type ArtPrimitive =
  | {
      readonly kind: 'poly';
      readonly points: Polygon2D;
      readonly role: ColorRole;
      /** Optional fixed hex color overriding palette[role] in Color mode (B&W print remains #FFFFFF/#222222). */
      readonly fixedHex?: string;
      readonly stroke?: ArtStrokeTier;
      readonly bwFill?: ArtBwFill;
      /** Optional deterministic tonal shift in [-0.35, +0.35] (negative = warm shadow, positive = cream tint). */
      readonly shade?: number;
      /** When true, deterministically subdivides vertices into smooth organic storybook curves. */
      readonly smooth?: boolean;
      /** Optional alpha opacity in (0, 1] for glowing windows, mist, aurora washes, and cast shadows. */
      readonly opacity?: number;
    }
  | {
      readonly kind: 'rect';
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
      readonly rx?: number;
      readonly role: ColorRole;
      /** Optional fixed hex color overriding palette[role] in Color mode (B&W print remains #FFFFFF/#222222). */
      readonly fixedHex?: string;
      readonly stroke?: ArtStrokeTier;
      readonly bwFill?: ArtBwFill;
      /** Optional deterministic tonal shift in [-0.35, +0.35] (negative = warm shadow, positive = cream tint). */
      readonly shade?: number;
      /** Optional alpha opacity in (0, 1] for glowing windows, mist, aurora washes, and cast shadows. */
      readonly opacity?: number;
    }
  | {
      readonly kind: 'circle';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly role: ColorRole;
      /** Optional fixed hex color overriding palette[role] in Color mode (B&W print remains #FFFFFF/#222222). */
      readonly fixedHex?: string;
      readonly stroke?: ArtStrokeTier;
      readonly bwFill?: ArtBwFill;
      /** Optional deterministic tonal shift in [-0.35, +0.35] (negative = warm shadow, positive = cream tint). */
      readonly shade?: number;
      /** Optional alpha opacity in (0, 1] for glowing windows, mist, aurora washes, and cast shadows. */
      readonly opacity?: number;
    }
  | {
      readonly kind: 'arch';
      readonly cx: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
      readonly role: ColorRole;
      /** Optional fixed hex color overriding palette[role] in Color mode (B&W print remains #FFFFFF/#222222). */
      readonly fixedHex?: string;
      readonly stroke?: ArtStrokeTier;
      readonly bwFill?: ArtBwFill;
      /** Optional deterministic tonal shift in [-0.35, +0.35] (negative = warm shadow, positive = cream tint). */
      readonly shade?: number;
      /** Optional alpha opacity in (0, 1] for glowing windows, mist, aurora washes, and cast shadows. */
      readonly opacity?: number;
    }
  | {
      readonly kind: 'polyline';
      readonly points: readonly Vec2[];
      readonly role: ColorRole;
      /** Optional fixed hex color overriding palette[role] in Color mode (B&W print remains #FFFFFF/#222222). */
      readonly fixedHex?: string;
      readonly stroke: 'major' | 'detail';
      /** Optional deterministic tonal shift in [-0.35, +0.35] (negative = warm shadow, positive = cream tint). */
      readonly shade?: number;
      /** When true, deterministically subdivides vertices into smooth organic storybook curves. */
      readonly smooth?: boolean;
      /** Optional alpha opacity in (0, 1] for soft accent strokes. */
      readonly opacity?: number;
    };

export interface TieredStageProfileSpec {
  readonly primitive: 'tiered-stage';
  readonly lower: {
    readonly heightRatio: number;
    readonly ridgeWidthMm?: number;
    readonly riserLeftProfile?: readonly Vec2[];
    readonly riserRightProfile?: readonly Vec2[];
    readonly deckLeftProfile?: readonly Vec2[];
    readonly deckRightProfile?: readonly Vec2[];
    readonly artByPanel: {
      readonly 'stage-riser'?: readonly ArtPrimitive[];
      readonly 'stage-deck'?: readonly ArtPrimitive[];
    };
  };
  readonly upper: {
    readonly widthMm: number;
    readonly offsetXMm?: number;
    readonly depthMm: number;
    readonly ridgeWidthMm?: number;
    readonly riserLeftProfile?: readonly Vec2[];
    readonly riserRightProfile?: readonly Vec2[];
    readonly deckLeftProfile?: readonly Vec2[];
    readonly deckRightProfile?: readonly Vec2[];
    readonly artByPanel: {
      readonly 'stage-riser'?: readonly ArtPrimitive[];
      readonly 'stage-deck'?: readonly ArtPrimitive[];
    };
  };
}

export interface RiserTopperProfileSpec {
  /** Bilingual label for the separate glue-on topper piece (e.g. "Nose Cone" / "Spitze"). */
  readonly name?: { readonly en: string; readonly de: string };
  /** Base width along the parent riser's top ridge in mm. */
  readonly widthMm: number;
  /** Height extending upward above the parent riser's top ridge in mm. */
  readonly heightMm: number;
  /** Horizontal center offset relative to the parent riser's center in mm (positive = right). */
  readonly offsetXMm?: number;
  /** Optional base color role override for the topper panel (defaults to 'roof'). */
  readonly colorRole?: ColorRole;
  /**
   * Closed scissors-safe outer silhouette in topper-local mm:
   * x in [0..widthMm], y in [0..heightMm] with flat base along y = 0 from (0, 0) to (widthMm, 0).
   */
  readonly outlineMm: Polygon2D;
  /** Printed front artwork in topper-local mm (x in [0..widthMm], y in [0..heightMm]). */
  readonly art?: readonly ArtPrimitive[];
}

export type RecipeProfileSpec =
  | {
      readonly primitive: 'parallel-stage';
      readonly ridgeWidthMm?: number;
      readonly preferredTabPlacement?: {
        readonly front?: StageTabPlacement;
        readonly back?: StageTabPlacement;
      };
      readonly riserLeftProfile?: readonly Vec2[];
      readonly riserRightProfile?: readonly Vec2[];
      readonly deckLeftProfile?: readonly Vec2[];
      readonly deckRightProfile?: readonly Vec2[];
      /** Optional separate glue-on topper piece rising straight above the riser top ridge. */
      readonly riserTopper?: RiserTopperProfileSpec;
      readonly artByPanel: {
        readonly 'stage-riser'?: readonly ArtPrimitive[];
        readonly 'stage-deck'?: readonly ArtPrimitive[];
      };
    }
  | TieredStageProfileSpec
  | {
      readonly primitive: 'v-fold';
      readonly preferredWingAngleDeg?: number;
      readonly frontProfile?: readonly Vec2[];
      readonly backProfile?: readonly Vec2[];
      readonly artByPanel: {
        readonly 'v-front-wing'?: readonly ArtPrimitive[];
        readonly 'v-back-wing'?: readonly ArtPrimitive[];
      };
    }
  | {
      readonly primitive: 'cross-bridge';
      readonly topProfile?: readonly Vec2[];
      readonly artByPanel: {
        readonly 'cross-bridge'?: readonly ArtPrimitive[];
      };
    }
  | {
      readonly primitive: 'standee';
      readonly silhouetteOutline: Polygon2D;
      readonly topBridgeWidthMm: number;
      readonly floorFlapMm: number;
      readonly frontArt: readonly ArtPrimitive[];
      readonly backArt?: readonly ArtPrimitive[];
    }
  | {
      readonly primitive: 'decal';
      readonly target: 'stage-floor' | 'stage-backdrop';
      readonly stageParametric?: boolean;
      readonly art: readonly ArtPrimitive[];
    };

export interface CatalogSizeMm {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly depthMm: number;
}

export interface CatalogStageContext {
  readonly stageWidthMm: number;
  readonly stageHalfDepthMm: number;
}

export interface CatalogRecipe {
  readonly id: string;
  readonly world: Exclude<WorldThemeId, 'custom'>;
  /** Optional catalog category; 'stamp' marks 0-cut floor/backdrop texture stamps in Decor & Title. */
  readonly category?: 'world-item' | 'stamp';
  readonly name: { readonly en: string; readonly de: string };
  readonly primitive: CatalogPrimitiveKind;
  readonly allowedZones: readonly SnapZoneId[];
  readonly canHostChildren?: boolean;
  readonly nominalSizeMm: CatalogSizeMm;
  readonly safeScaleRange: readonly [number, number];
  readonly defaultPalette: Readonly<Record<ColorRole, string>>;
  readonly buildProfile: (
    sizeMm: CatalogSizeMm,
    palette: Readonly<Record<ColorRole, string>>,
    stageContext?: CatalogStageContext,
  ) => RecipeProfileSpec;
}

export type CatalogMap = Readonly<Record<string, CatalogRecipe>>;

// ─────────────────────────────────────────────────────────────────────────────
// Compiled Mechanism IR (src/core/snap/ -> kinematics, verify, unfold)
// ─────────────────────────────────────────────────────────────────────────────

export type DecalTargetPanel =
  | 'v-front-wing'
  | 'v-back-wing'
  | 'stage-riser'
  | 'stage-deck'
  | 'stage-crest'
  | 'cross-bridge'
  | 'base-front'
  | 'base-back'
  | 'standee-front'
  | 'standee-back';

export interface PanelDecal {
  readonly id: string;
  readonly panel: DecalTargetPanel;
  readonly points: Polygon2D;
  readonly fill: string;
  readonly stroke?: string;
  /** Optional Color-mode harmonized warm stroke hex (B&W mode always stays crisp #222222). */
  readonly colorStroke?: string;
  readonly strokeWidthMm?: number;
  /** Optional Color-mode stroke width in mm (e.g. 0.34 major / 0.22 detail; B&W stays 0.38 / 0.30 mm). */
  readonly colorStrokeWidthMm?: number;
  readonly strokeTier?: ArtStrokeTier;
  readonly bwFill?: ArtBwFill;
  /** Optional alpha opacity in (0, 1] for soft glows, washes, mist, and cast shadows. */
  readonly opacity?: number;
  readonly isPolyline?: boolean;
  readonly doubleSided?: boolean;
}

export interface ParentMountSpec {
  readonly parentId: string;
  readonly surface: ParentMountSurface;
}

export interface VFoldMechanism {
  readonly id: string;
  readonly kind: 'v-fold';
  readonly recipeId: string;
  readonly name: string;
  readonly nameDe?: string;
  readonly color: string;
  readonly secondaryColor?: string;
  readonly parentMount?: ParentMountSpec;
  readonly apexXMm: number;
  readonly direction: 1 | -1;
  readonly frontAngleDeg: number;
  readonly backAngleDeg: number;
  readonly frontWingAngleDeg: number;
  readonly backWingAngleDeg: number;
  readonly ridgeLengthMm: number;
  readonly frontWingLengthMm: number;
  readonly backWingLengthMm: number;
  readonly foldDirection: 'inward' | 'outward';
  readonly frontProfile?: readonly Vec2[];
  readonly backProfile?: readonly Vec2[];
  readonly decals?: readonly PanelDecal[];
}

export interface ParallelStageTopper {
  readonly id: string;
  readonly name: string;
  readonly nameDe?: string;
  /** Center X in stage world mm (aligned with parent riser ridge). */
  readonly xCenterMm: number;
  readonly widthMm: number;
  readonly heightMm: number;
  /** Base paper fill hex color. */
  readonly color: string;
  /** Closed outer silhouette in topper-local mm: x in [0..widthMm], y in [0..heightMm]. */
  readonly outlineMm: Polygon2D;
  /** Optional printed front artwork decals (panel: 'stage-crest'). */
  readonly decals?: readonly PanelDecal[];
}

export interface ParallelStageMechanism {
  readonly id: string;
  readonly kind: 'parallel-stage';
  /** Maps composite/tiered mechanisms back to a single PlacedObject. */
  readonly ownerObjectId?: string;
  readonly tierRole?: 'lower' | 'upper';
  readonly recipeId: string;
  readonly name: string;
  readonly nameDe?: string;
  readonly color: string;
  readonly secondaryColor?: string;
  readonly parentMount?: ParentMountSpec;
  readonly tabPlacement?: StageTabPlacement;
  readonly frontTabPlacement?: StageTabPlacement;
  readonly backTabPlacement?: StageTabPlacement;
  readonly xCenterMm: number;
  readonly widthMm: number;
  readonly ridgeWidthMm?: number;
  readonly frontOffsetMm: number;
  readonly backOffsetMm: number;
  readonly riserLengthMm: number;
  readonly deckLengthMm: number;
  readonly riserLeftProfile?: readonly Vec2[];
  readonly riserRightProfile?: readonly Vec2[];
  readonly deckLeftProfile?: readonly Vec2[];
  readonly deckRightProfile?: readonly Vec2[];
  readonly riserTopper?: ParallelStageTopper;
  readonly decals?: readonly PanelDecal[];
  readonly customAssetId?: string;
  readonly flipX?: boolean;
}

export interface CrossBridgeMechanism {
  readonly id: string;
  readonly kind: 'cross-bridge';
  readonly recipeId: string;
  readonly name: string;
  readonly nameDe?: string;
  readonly color: string;
  readonly secondaryColor?: string;
  readonly parentMount?: ParentMountSpec;
  readonly xLeftMm: number;
  readonly xRightMm: number;
  readonly offsetMm: number;
  readonly targetPage: 'front' | 'back';
  readonly parentStageId?: string;
  readonly rightStageId?: string;
  readonly heightMm: number;
  readonly topProfile?: readonly Vec2[];
  readonly decals?: readonly PanelDecal[];
}

export type PopUpMechanism = VFoldMechanism | ParallelStageMechanism | CrossBridgeMechanism;

export interface ResolvedStandee {
  readonly id: string;
  readonly recipeId: string;
  readonly name: string;
  readonly nameDe?: string;
  readonly baseKind: StandeeBaseKind;
  readonly stagePosMm: { readonly x: number; readonly z: number };
  readonly yawDeg: number;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly floorFlapMm: number;
  readonly topBridgeWidthMm: number;
  readonly glueTabMm: number;
  readonly silhouetteOutline: Polygon2D;
  readonly color: string;
  readonly secondaryColor?: string;
  /** Resolved card backdrop hex color (defaults to Warm Cream '#FAF5E8'). */
  readonly backgroundColor?: string;
  readonly frontDecals: readonly PanelDecal[];
  readonly backDecals: readonly PanelDecal[];
  readonly customAssetId?: string;
}

export interface ResolvedDecal {
  readonly id: string;
  readonly recipeId: string;
  readonly target: 'stage-floor' | 'stage-backdrop';
  readonly decals: readonly PanelDecal[];
}

export interface ResolvedCaption {
  readonly title: string;
  readonly titleDe?: string;
  readonly author?: string;
  readonly authorDe?: string;
  readonly placement: 'front-apron' | 'backdrop-header';
  readonly style: 'ribbon' | 'minimal';
  readonly color: string;
  /** Stage-centered X coordinate in [-W/2, +W/2] mm. */
  readonly xMm?: number;
  /** Distance from center spine in [0, H/2] mm on the `placement` half-page. */
  readonly yMm?: number;
  /** Plate width in mm. */
  readonly widthMm?: number;
  /** Plate height in mm. */
  readonly heightMm?: number;
  /** Title font size in [8, 24] pt (default 11.5). */
  readonly fontSizePt?: number;
  /** Bounds in target base-panel local mm coords (x in [0..W], y in [0..H/2]). */
  readonly rectLocalMm: AABB2D;
}

export interface CompiledScene {
  readonly document: FoldorioDocument;
  readonly paperStock: PaperStockSpec;
  readonly mechanisms: readonly PopUpMechanism[];
  readonly standees: readonly ResolvedStandee[];
  readonly decals: readonly ResolvedDecal[];
  readonly stageDecals: readonly PanelDecal[];
  readonly customAssets?: Readonly<Record<string, CustomAssetSpec>>;
  readonly caption?: ResolvedCaption;
}

// ─────────────────────────────────────────────────────────────────────────────
// Snap-Zone Solver Types (src/core/snap/)
// ─────────────────────────────────────────────────────────────────────────────

export interface SnapZoneCandidate {
  readonly zone: SnapZoneId;
  readonly xMm: number;
  readonly zMm: number;
  readonly depthSlot?: 'near' | 'mid' | 'far' | number;
  readonly parentObjectId?: string;
  readonly parentSurface?: ParentMountSurface;
  readonly bridgeAnchorIds?: readonly [string, string];
  readonly valid: boolean;
  readonly reason?: string;
  /**
   * When `valid` is false solely because existing pop-up object(s) occupy this spot,
   * lists the top-level `PlacedObject.id`s (including any mounted children or
   * anchored bridges that depend on them) whose removal makes placing the recipe
   * at this exact spot 100% valid.
   */
  readonly replaceableObjectIds?: readonly string[];
  /** Footprint rectangle in stage 3D floor/backdrop preview coords (mm). */
  readonly previewCenterWorldMm: Vec3;
  readonly previewSizeMm: { readonly widthMm: number; readonly depthMm: number; readonly heightMm: number };
}

export interface SnapPlacementResult {
  readonly valid: boolean;
  readonly snapped: boolean;
  readonly zone: SnapZoneId;
  readonly candidate: SnapZoneCandidate;
  readonly placedObject?: PlacedObject;
  readonly standee?: StandeeCharacter;
  readonly decal?: SurfaceDecal;
  /** Top-level PlacedObject IDs removed to make room for a replace-on-blocked placement. */
  readonly replacedObjectIds?: readonly string[];
  readonly reason?: string;
}

export interface DragPreviewResult {
  readonly valid: boolean;
  readonly snapped: boolean;
  readonly xMm: number;
  readonly zMm: number;
  readonly depthSlot?: 'near' | 'mid' | 'far' | number;
  readonly zone?: SnapZoneId;
  /** Target half-page when dragging a free-placed title plate ('caption'). */
  readonly captionPlacement?: 'front-apron' | 'backdrop-header';
  /** Non-blocking advisory flag when a dragged title plate overlaps a stage-base glue target zone. */
  readonly overlapsGlueZone?: boolean;
  readonly deltaWorldMm: Vec3;
  readonly reason?: string;
}

export interface DragSession {
  readonly targetId: string;
  readonly kind: 'object' | 'standee' | 'decal' | 'caption';
  readonly decalTarget?: 'stage-floor' | 'stage-backdrop';
  readonly captionPlacement?: 'front-apron' | 'backdrop-header';
  readonly initialXMm: number;
  readonly initialZMm: number;
  readonly initialPosWorldMm: Vec3;
  readonly footprintWidthMm: number;
  readonly footprintDepthMm: number;
  readonly heightMm: number;
  readonly zone: SnapZoneId;
  readonly depthSlot?: 'near' | 'mid' | 'far' | number;
  readonly stageWidthMm: number;
  readonly stageHalfDepthMm: number;
  readonly edgeMarginMm: number;
  readonly thicknessMm: number;
  readonly siblingIntervals: readonly {
    readonly id: string;
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  }[];
  /** Precomputed stage-base glue target polygons (panel-local [0..W]x[0..H/2]) for O(1) caption overlap cues. */
  readonly glueZonesFront?: readonly Polygon2D[];
  readonly glueZonesBack?: readonly Polygon2D[];
  /** Optional precomputed internal hints for O(1) previewDrag evaluation. */
  readonly primitive?: CatalogPrimitiveKind;
  readonly tabClearanceMm?: number;
  readonly depthTiers?: readonly {
    readonly depthSlot: 'near' | 'mid' | 'far' | number;
    readonly zMm: number;
    readonly minZ: number;
    readonly maxZ: number;
  }[];
  readonly lockedXRange?: readonly [number, number];
  readonly isMountedChild?: boolean;
  readonly openAngleDeg?: number;
}

export interface ResizeBoundsResult {
  readonly objectId: string;
  readonly kind: 'popup' | 'standee' | 'decal' | 'caption';
  readonly allowWidth: boolean;
  readonly allowHeight: boolean;
  readonly current: {
    readonly scale: number;
    readonly scaleX: number;
    readonly scaleY: number;
    readonly widthMm: number;
    readonly heightMm: number;
    readonly depthMm: number;
  };
  readonly safe: {
    readonly minScale: number;
    readonly maxScale: number;
    readonly minScaleX: number;
    readonly maxScaleX: number;
    readonly minScaleY: number;
    readonly maxScaleY: number;
    readonly minWidthMm: number;
    readonly maxWidthMm: number;
    readonly minHeightMm: number;
    readonly maxHeightMm: number;
  };
  readonly pro: {
    readonly minScale: number;
    readonly maxScale: number;
    readonly minScaleX: number;
    readonly maxScaleX: number;
    readonly minScaleY: number;
    readonly maxScaleY: number;
    readonly minWidthMm: number;
    readonly maxWidthMm: number;
    readonly minHeightMm: number;
    readonly maxHeightMm: number;
  };
  readonly limitReasons: {
    readonly maxHeight: 'fold-flat-edge' | 'stage-height' | 'recipe-max';
    readonly maxWidth: 'stage-edge' | 'neighbor-clearance' | 'recipe-max';
    readonly minSize: 'scissors-safe-tab' | 'scissors-safe-feature' | 'recipe-min';
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3D Pose Render IR (src/core/kinematics/ -> src/app/scene/)
// ─────────────────────────────────────────────────────────────────────────────

export type PanelRole =
  | 'base-front'
  | 'base-back'
  | 'v-front-wing'
  | 'v-back-wing'
  | 'stage-riser'
  | 'stage-deck'
  | 'stage-crest'
  | 'cross-bridge'
  | 'standee-front'
  | 'standee-back'
  | 'standee-base';

export interface SolvedDecal3D {
  readonly id: string;
  readonly vertices: readonly Vec3[];
  readonly normal: Vec3;
  readonly fill: string;
  readonly stroke?: string;
  /** Optional Color-mode harmonized warm stroke hex (B&W mode always stays crisp #222222). */
  readonly colorStroke?: string;
  readonly strokeWidthMm?: number;
  /** Optional Color-mode stroke width in mm (e.g. 0.34 major / 0.22 detail; B&W stays 0.38 / 0.30 mm). */
  readonly colorStrokeWidthMm?: number;
  readonly strokeTier?: ArtStrokeTier;
  readonly bwFill?: ArtBwFill;
  /** Optional alpha opacity in (0, 1] for soft glows, washes, mist, and cast shadows. */
  readonly opacity?: number;
  readonly isPolyline?: boolean;
  readonly doubleSided?: boolean;
}

export interface SolvedCustomArtwork3D {
  readonly assetId: string;
  readonly kind: CustomAssetKind;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly colorImageDataUrl?: string;
  readonly bwOutlineDataUrl?: string;
  readonly vectorStrokes?: readonly CustomVectorStroke[];
  /** Optional horizontal mirror (e.g., standee back silhouette or flipped pop-up). */
  readonly mirrorX?: boolean;
  /** Four 3D corners mapping asset local [0..widthMm]x[0..heightMm]: BL, BR, TR, TL. */
  readonly quad: readonly [Vec3, Vec3, Vec3, Vec3];
}

export interface SolvedPanel3D {
  readonly id: string;
  readonly mechanismId: string;
  readonly role: PanelRole;
  readonly vertices: readonly Vec3[];
  readonly normal: Vec3;
  readonly color: string;
  readonly decals?: readonly SolvedDecal3D[];
  readonly customArtwork?: SolvedCustomArtwork3D;
  readonly mountDepth?: 0 | 1;
  readonly backColor?: string;
  readonly thicknessMm?: number;
  readonly stackLayer?: number;
}

export interface SolvedCrease3D {
  readonly id: string;
  readonly mechanismId: string;
  readonly kind: 'mountain' | 'valley' | 'hinge';
  readonly start: Vec3;
  readonly end: Vec3;
  readonly normal?: Vec3;
}

export interface SolvedStandee3D {
  readonly standeeId: string;
  readonly frontPanel: SolvedPanel3D;
  readonly backPanel: SolvedPanel3D;
  readonly basePanel: SolvedPanel3D;
  readonly footCenterWorldMm: Vec3;
  /** 0 on stage (theta >= 45°) -> 1 parked cleanly in front craft tray (theta <= 15°). */
  readonly trayProgress: number;
}

export interface SolvedCaption3D {
  readonly title: string;
  readonly titleDe?: string;
  readonly author?: string;
  readonly authorDe?: string;
  readonly placement: 'front-apron' | 'backdrop-header';
  readonly style: 'ribbon' | 'minimal';
  readonly color: string;
  readonly xMm?: number;
  readonly yMm?: number;
  readonly widthMm?: number;
  readonly heightMm?: number;
  readonly fontSizePt?: number;
  /** Four 3D corners in mm world coords (bottom-left, bottom-right, top-right, top-left). */
  readonly quad: readonly [Vec3, Vec3, Vec3, Vec3];
  readonly normal: Vec3;
}

export interface SolvedGlueTab3D {
  readonly tabNumber: number;
  readonly mechanismId: string;
  readonly hostPanelId: string;
  readonly vertices: readonly Vec3[];
  readonly normal: Vec3;
  readonly labelPosWorldMm: Vec3;
}

export interface MechanismPose3D {
  readonly mechanismId: string;
  readonly kind: PopUpMechanism['kind'];
  readonly valid: boolean;
  readonly bindReason?: string;
  readonly panels: readonly SolvedPanel3D[];
  readonly creases: readonly SolvedCrease3D[];
  readonly boundingBox: AABB3D;
}

export interface StagePose3D {
  readonly angleDeg: number;
  readonly baseFront: SolvedPanel3D;
  readonly baseBack: SolvedPanel3D;
  readonly mechanisms: readonly MechanismPose3D[];
  readonly allPanels: readonly SolvedPanel3D[];
  readonly allCreases: readonly SolvedCrease3D[];
  readonly standees: readonly SolvedStandee3D[];
  readonly caption?: SolvedCaption3D;
  readonly glueTabs3D?: readonly SolvedGlueTab3D[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Hosted Tabs, Verification & Live Print Budget (src/core/verify/)
// ─────────────────────────────────────────────────────────────────────────────

export interface HostedTabFootprint {
  readonly mechanismId: string;
  readonly hostPieceId: string;
  readonly hostPage: 'front' | 'back' | 'panel';
  readonly hingeSegment: Segment2D;
  readonly polygon: Polygon2D;
  readonly tabDepthMm: number;
  readonly hingeLengthMm: number;
  readonly inwardTowardSpine: boolean;
}

export type DiagnosticCode =
  | 'FLAT_CLOSURE_VIOLATION'
  | 'OPEN_BINDING'
  | 'PAGE_OVERHANG'
  | 'SPINE_OUT_OF_BOUNDS'
  | 'SELF_INTERSECTION'
  | 'INVALID_DIMENSIONS'
  | 'THICKNESS_CLEARANCE'
  | 'CIRCULAR_PARENT'
  | 'INVALID_PARENT_MOUNT'
  | 'TAB_OVERLAP_OR_OOB'
  | 'FRAGILE_CUT_FEATURE'
  | 'DECAL_OUT_OF_BOUNDS'
  | 'INWARD_TAB_SPINE_COLLISION'
  | 'RIDGE_CREST_BRIDGE_TOO_NARROW'
  | 'STANDEE_OUT_OF_BOUNDS'
  | 'STANDEE_COLLISION'
  | 'CAPTION_OUT_OF_BOUNDS'
  | 'CAPTION_GLUE_ZONE_OVERLAP'
  | 'CONCAVE_NOTCH_TOO_NARROW'
  | 'TAB_TOO_SMALL'
  | 'CUSTOM_ASSET_MISSING'
  | 'CUSTOM_ASSET_INVALID';

export type DiagnosticSeverity = 'error' | 'warning';

export interface VerificationDiagnostic {
  readonly code: DiagnosticCode;
  readonly severity: DiagnosticSeverity;
  readonly objectId: string;
  readonly otherObjectId?: string;
  readonly angleDeg?: number;
  readonly messageKey: string;
  readonly message: string;
  readonly details?: Readonly<Record<string, number | string>>;
}

export interface VerificationReport {
  readonly valid: boolean;
  readonly checkedAnglesDeg: readonly number[];
  readonly diagnostics: readonly VerificationDiagnostic[];
  readonly invalidObjectIds: readonly string[];
}

export type ScissorsSafetyLevel = 'scissors-safe' | 'tricky-cuts' | 'maker-only';

export interface PrintBudget {
  readonly sheets: number;
  readonly sheetBand: 'green' | 'amber' | 'coral';
  readonly minutes: number;
  readonly minuteBand: 'green' | 'amber' | 'coral';
  readonly scissorsSafe: ScissorsSafetyLevel;
  readonly cutPieceCount: number;
  readonly glueTabCount: number;
  readonly coloringNoteMinutes?: number;
  readonly offendingObjectIds: readonly string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 2D Unfold, Bin Packing & Export IR (src/core/unfold/ & src/core/export/)
// ─────────────────────────────────────────────────────────────────────────────

export type LineKind = 'cut' | 'mountain' | 'valley' | 'glue-slot' | 'tab-cut' | 'guide';

export interface FlatPath2D {
  readonly kind: LineKind;
  readonly points: readonly Vec2[];
  readonly closed?: boolean;
  readonly label?: string;
}

export interface FlatFillPolygon2D {
  readonly points: Polygon2D;
  readonly bleedPoints?: Polygon2D;
  readonly fill: string;
  readonly stroke?: string;
  /** Optional Color-mode harmonized warm stroke hex (B&W mode always stays crisp #222222). */
  readonly colorStroke?: string;
  readonly strokeWidthMm?: number;
  /** Optional Color-mode stroke width in mm (e.g. 0.34 major / 0.22 detail; B&W stays 0.38 / 0.30 mm). */
  readonly colorStrokeWidthMm?: number;
  readonly strokeTier?: ArtStrokeTier;
  readonly bwFill?: ArtBwFill;
  /** Optional alpha opacity in (0, 1] for soft glows, washes, mist, and cast shadows. */
  readonly opacity?: number;
  readonly isPolyline?: boolean;
  readonly layer: 'panel' | 'decal';
}

export interface GlueZone2D {
  readonly tabNumber: number;
  readonly objectId: string;
  readonly polygon: Polygon2D;
  readonly hingeSegment: Segment2D;
  readonly labelPos: Vec2;
}

export interface GlueTab2D {
  readonly tabNumber: number;
  readonly objectId: string;
  readonly targetPage: 'front' | 'back' | 'self';
  readonly targetPieceId: string;
  readonly polygon: Polygon2D;
  readonly hingeSegment: Segment2D;
  readonly labelPos: Vec2;
  readonly slotSegment: Segment2D;
  readonly slotPolygon?: Polygon2D;
  readonly slotLabelPos: Vec2;
}

export interface FlatCaption2D {
  readonly title: string;
  readonly titleDe?: string;
  readonly author?: string;
  readonly authorDe?: string;
  readonly placement: 'front-apron' | 'backdrop-header';
  readonly style: 'ribbon' | 'minimal';
  readonly color: string;
  readonly xMm?: number;
  readonly yMm?: number;
  readonly widthMm?: number;
  readonly heightMm?: number;
  readonly fontSizePt?: number;
  readonly rectMm: AABB2D;
}

export type FlatPieceKind = 'stage-base' | 'popup' | 'standee';

export interface FlatCustomArtwork2D {
  readonly assetId: string;
  readonly kind: CustomAssetKind;
  readonly widthMm: number;
  readonly heightMm: number;
  /** Placement rectangle in flat-piece local mm coordinates. */
  readonly rectMm: AABB2D;
  /** Clipping outline in flat-piece local mm coordinates. */
  readonly clipPolygonMm: Polygon2D;
  readonly flipX?: boolean;
  /** Vertical flip for standee back panels inverted across the top mountain fold. */
  readonly flipY?: boolean;
  readonly colorImageDataUrl?: string;
  readonly bwOutlineDataUrl?: string;
  readonly vectorStrokes?: readonly CustomVectorStroke[];
}

export interface FlatPiece2D {
  readonly id: string;
  readonly objectId: string;
  readonly kind: FlatPieceKind;
  readonly label: string;
  readonly labelDe?: string;
  readonly pieceCode: string;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly cutOutlines: readonly Polygon2D[];
  readonly paths: readonly FlatPath2D[];
  readonly glueTabs: readonly GlueTab2D[];
  readonly fillPolygons: readonly FlatFillPolygon2D[];
  readonly glueZones: readonly GlueZone2D[];
  readonly customArtworks?: readonly FlatCustomArtwork2D[];
  readonly caption?: FlatCaption2D;
  readonly bounds: AABB2D;
}

export interface SheetPlacement {
  readonly pieceId: string;
  readonly piece: FlatPiece2D;
  readonly offsetMm: Vec2;
  readonly rotationDeg: 0 | 90;
}

export interface PageSheetLayout {
  readonly pageIndex: number;
  readonly pageSize: PageSizeId;
  readonly pageWidthMm: number;
  readonly pageHeightMm: number;
  readonly marginMm: number;
  readonly bottomReserveMm: number;
  readonly placements: readonly SheetPlacement[];
}

export interface GlueOrderStep {
  readonly stepNumber: number;
  readonly objectId: string;
  readonly labelEn: string;
  readonly labelDe: string;
  readonly tabNumbers: readonly number[];
  readonly kind: 'stage' | 'popup' | 'standee-group';
}

export interface FlatNetResult {
  readonly documentId: string;
  readonly pieces: readonly FlatPiece2D[];
  readonly sheets: readonly PageSheetLayout[];
  readonly totalTabs: number;
  readonly glueOrderStrip: readonly GlueOrderStep[];
}

export interface ExportOptions {
  readonly pageSize?: PageSizeId;
  readonly colorMode?: PrintColorMode;
  readonly marginMm?: number;
  readonly includeCalibrationRuler?: boolean;
  readonly includeGlueOrderStrip?: boolean;
  readonly foldGuideStyle?: FoldGuideStyle;
  readonly locale?: LocaleId;
  readonly bleedMm?: number;
  /** Optional 3D finished-world reference snapshot (JPEG/PNG data URL) embedded on Sheet 1 / Fold-Guide. */
  readonly previewImageDataUrl?: string;
  /** Selects which sheet types to include in PDF export (default 'cutouts-only'). */
  readonly sheetSelection?: PrintSheetSelection;
  /** Number of Cut-Out sheet copies to emit (0..30; default 1 when Cut-Outs are selected). */
  readonly cutoutCopies?: number;
  /** Number of B&W Fold-Guide sheet copies to emit (0..30; default 1 when Fold-Guide is selected). */
  readonly foldGuideCopies?: number;
  /** Default true: includes subtle static QR + pbjloops.org/f attribution footer on exported sheets. */
  readonly includeAttributionFooter?: boolean;
}

export interface SvgSheetPage {
  readonly pageIndex: number;
  readonly filename: string;
  readonly svg: string;
  readonly widthMm: number;
  readonly heightMm: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Classroom Batch PDF Types (Wave 2 — Teachers)
// ─────────────────────────────────────────────────────────────────────────────

export interface ClassroomBatchEntry {
  /** Student or group display name (WinAnsi-sanitized in PDF). */
  readonly studentName: string;
  readonly classLabel?: string;
  readonly document: FoldorioDocument;
  /** Number of Cut-Out copies of this playset to print (default 1, clamped 0..30). */
  readonly copies?: number;
  /** Optional per-entry B&W Fold-Guide copy count (clamped 0..30). */
  readonly foldGuideCopies?: number;
}

export interface ClassroomBatchOptions {
  readonly batchTitle?: string;
  readonly teacherName?: string;
  readonly className?: string;
  readonly pageSize?: PageSizeId;
  readonly colorMode?: PrintColorMode;
  readonly marginMm?: number;
  readonly includeCalibrationRuler?: boolean;
  readonly includeGlueOrderStrip?: boolean;
  readonly foldGuideStyle?: FoldGuideStyle;
  readonly locale?: LocaleId;
  /** Default true: prepends a 1-page Teacher Prep Summary Sheet. */
  readonly includeTeacherSummarySheet?: boolean;
  /** Mode 1 (single-world copies): number of shared B&W Fold-Guide copies (0..30). */
  readonly foldGuideCopies?: number;
  /** Mode 2 (multi-entry student bundle): include 1 B&W Fold-Guide per unique student world (default true). */
  readonly includeFoldGuidePerEntry?: boolean;
  /** Optional 3D finished-world reference snapshot (JPEG/PNG data URL) for Fold-Guide & Sheet 1. */
  readonly previewImageDataUrl?: string;
  /** Default true: includes subtle static QR + pbjloops.org/f attribution footer on exported sheets. */
  readonly includeAttributionFooter?: boolean;
}

export interface ClassroomBatchSummaryRow {
  readonly studentName: string;
  readonly sceneTitle: string;
  readonly copies: number;
  readonly sheetsPerCopy: number;
  readonly totalSheets: number;
  readonly estimatedMinutes: number;
  readonly paperStockId: PaperStockId;
  readonly scissorsSafe: ScissorsSafetyLevel;
}

export interface ClassroomBatchResult {
  readonly pdfBytes: Uint8Array;
  readonly totalPages: number;
  readonly totalStudentSheets: number;
  readonly totalFoldGuidePages?: number;
  /** 1-based inclusive PDF page range [start, end] for the contiguous B&W Fold-Guide block, or null if none. */
  readonly foldGuidePageRange?: readonly [number, number] | null;
  /** 1-based inclusive PDF page range [start, end] for the contiguous Cut-Out sheets block, or null if none. */
  readonly cutoutPageRange?: readonly [number, number] | null;
  readonly hasSummarySheet: boolean;
  readonly entriesCount: number;
  readonly allScissorsSafe: boolean;
  readonly rows: readonly ClassroomBatchSummaryRow[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Multi-Spread Pop-Up Books (Wave 3 — 2..4 Linked Spreads + Spine Binding)
// ─────────────────────────────────────────────────────────────────────────────

export interface FoldorioBookDocument {
  /** Explicit long-term file format version (`version: 1`). Always emitted on save. */
  readonly version?: typeof FOLDORIO_SCHEMA_VERSION;
  readonly schemaVersion: typeof FOLDORIO_SCHEMA_VERSION;
  readonly kind: 'book';
  readonly id: string;
  readonly title: string;
  readonly titleDe?: string;
  readonly author?: string;
  readonly authorDe?: string;
  readonly coverColor: string;
  /** 2 to 4 linked pop-up spreads sharing paper stock & stage dimensions. */
  readonly spreads: readonly FoldorioDocument[];
  readonly print: PrintOptions;
}

export interface BookExportOptions {
  readonly pageSize?: PageSizeId;
  readonly colorMode?: PrintColorMode;
  readonly marginMm?: number;
  readonly includeCalibrationRuler?: boolean;
  readonly includeGlueOrderStrip?: boolean;
  readonly foldGuideStyle?: FoldGuideStyle;
  readonly locale?: LocaleId;
  /** Default true: prepends the printable Front/Back Cover & Spine-Binding Sheet. */
  readonly includeCoverSheet?: boolean;
  /** Optional: appends compact monochrome B&W Fold-Guide sheet(s) for each spread (default false). */
  readonly includeFoldGuide?: boolean;
  /** Optional 3D finished-world reference snapshot (JPEG/PNG data URL) embedded on the Cover sheet. */
  readonly previewImageDataUrl?: string;
  /** Default true: includes subtle static QR + pbjloops.org/f attribution footer on exported sheets. */
  readonly includeAttributionFooter?: boolean;
}

export interface BookSpreadSummary {
  readonly spreadIndex: number;
  readonly spreadId: string;
  readonly title: string;
  readonly sheetCount: number;
  readonly estimatedMinutes: number;
  readonly scissorsSafe: ScissorsSafetyLevel;
}

export interface BookExportResult {
  readonly pdfBytes: Uint8Array;
  readonly totalPages: number;
  readonly spreadCount: number;
  readonly hasCoverSheet: boolean;
  readonly totalSpreadSheets: number;
  readonly totalFoldGuidePages?: number;
  readonly totalEstimatedMinutes: number;
  readonly allScissorsSafe: boolean;
  readonly spreadSummaries: readonly BookSpreadSummary[];
}

export interface BookBudgetSummary {
  readonly spreadCount: number;
  readonly totalSheets: number;
  readonly totalMinutes: number;
  readonly allScissorsSafe: boolean;
  readonly worstSafety: ScissorsSafetyLevel;
  readonly spreadBudgets: readonly PrintBudget[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Zero-Server URL-Hash & Offline QR Share (Wave 3 — Classroom iPad <-> iPad)
// ─────────────────────────────────────────────────────────────────────────────

export type QrErrorCorrectionLevel = 'L' | 'M';

export interface SceneShareEncodeOptions {
  /** Optional base URL prefix for computing totalUrlBytes against QR limits. */
  readonly baseUrl?: string;
  /** Omit raster image data URLs (photo cutouts) so the scene fits in an offline QR code. */
  readonly stripRasterAssets?: boolean;
  /** QR error correction level used for qrFits calculation (default 'L'). */
  readonly ecLevel?: QrErrorCorrectionLevel;
}

export interface SceneShareEncodeResult {
  /** Deterministic share hash starting with '#s='. */
  readonly hash: string;
  /** Base64url-encoded compressed payload after '#s='. */
  readonly payload: string;
  /** Uncompressed UTF-8 byte length of the compact wire JSON. */
  readonly rawBytes: number;
  /** Raw RFC-1951 deflate compressed byte length. */
  readonly compressedBytes: number;
  /** Total UTF-8 byte length of (baseUrl ?? '') + hash. */
  readonly totalUrlBytes: number;
  /** Maximum byte payload capacity of ISO/IEC 18004 Versions 1..20 at the chosen EC level. */
  readonly qrMaxBytes: number;
  /** True when totalUrlBytes <= qrMaxBytes. */
  readonly qrFits: boolean;
  /** True when the input document contains raster image data URLs on custom assets. */
  readonly hasRasterAssets: boolean;
  /** True when raster image data URLs were stripped during encoding. */
  readonly strippedRasterAssets: boolean;
  /** Count of raster image data URLs stripped when stripRasterAssets is enabled. */
  readonly strippedAssetCount: number;
}

export interface SceneShareDecodeResult {
  readonly document: FoldorioDocument;
  readonly compressedBytes: number;
  readonly rawBytes: number;
  readonly rasterAssetsStripped: boolean;
}

export interface QrCodeMatrix {
  /** ISO/IEC 18004 QR version (1..20). */
  readonly version: number;
  /** Module grid side length (21 + 4 * (version - 1)). */
  readonly size: number;
  readonly ecLevel: QrErrorCorrectionLevel;
  /** Row-major boolean array of length size * size (true = dark module). */
  readonly modules: readonly boolean[];
}

export interface QrSvgOptions {
  readonly quietZoneModules?: number;
  readonly sizePx?: number;
  readonly darkColor?: string;
  readonly lightColor?: string;
  readonly ariaLabel?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Interactive 3D Step-by-Step Assembly Guide (Wave 6 — Bastelanleitung)
// ─────────────────────────────────────────────────────────────────────────────

/** Alias for FlatNetResult used by the assembly step planner. */
export type UnfoldResult = FlatNetResult;

export type AssemblyGuideStepKind = 'stage-base' | 'mechanism' | 'standees';

export interface AssemblyGuideStep {
  /** Zero-based index into AssemblyGuidePlan.steps (0..totalSteps - 1). */
  readonly stepIndex: number;
  /** One-based display step number (1..totalSteps). */
  readonly stepNumber: number;
  readonly totalSteps: number;
  readonly kind: AssemblyGuideStepKind;
  /** Printed piece identifier matching the cut sheet (e.g. 'BASE', 'P1', 'C1' / 'C1-C2'). */
  readonly pieceLabel: string;
  readonly titleEn: string;
  readonly titleDe: string;
  /** Concise 1-line kid-friendly instruction naming exact tab numbers (WinAnsi-safe). */
  readonly cueEn: string;
  readonly cueDe: string;
  /** Pop-up mechanism ID focused on this step, or null on stage-base / standees steps. */
  readonly activeMechanismId: string | null;
  /** Standee IDs focused on the final standees step (empty on earlier steps). */
  readonly activeStandeeIds: readonly string[];
  /** Numbered glue tabs belonging to this step (1..N, matching the printed sheet). */
  readonly tabNumbers: readonly number[];
  /** Mechanism IDs already glued in earlier steps. */
  readonly builtMechanismIds: readonly string[];
  /** Mechanism IDs not yet glued (hidden/ghosted so kids focus on one piece at a time). */
  readonly upcomingMechanismIds: readonly string[];
  /** Recommended resting fold angle (deg) for inspecting this step. */
  readonly recommendedAngleDeg: number;
  /** Starting angle (deg) for the "Show Fold" micro-animation. */
  readonly demoAngleFromDeg: number;
  /** Target angle (deg) for the "Show Fold" micro-animation. */
  readonly demoAngleToDeg: number;
}

export interface AssemblyGuidePlan {
  readonly documentId: string;
  readonly steps: readonly AssemblyGuideStep[];
  readonly totalSteps: number;
  readonly totalTabs: number;
}
