/**
 * Foldorio 3D Stage Controller Contract (WebGL2 Only)
 * Frozen by Coordinator before spawning stage-3d and studio-ui workers.
 */

import type {
  CatalogRecipe,
  CompiledScene,
  DragPreviewResult,
  DragSession,
  PrintColorMode,
  ResizeBoundsResult,
  SnapZoneCandidate,
  StagePose3D,
  Vec3,
} from '../../core/types.ts';

export type CameraPresetId = 'play' | 'top' | 'side';

export interface StageDebugOverlays {
  readonly showGlueTabs: boolean;
  readonly showFoldLines: boolean;
  readonly showClearanceBoxes: boolean;
  readonly showCuttingMatGrid: boolean;
  readonly unlockBackOrbit: boolean;
}

export interface DragGhostState {
  readonly recipe: CatalogRecipe;
  readonly candidates: readonly SnapZoneCandidate[];
  readonly activeCandidateIndex: number | null;
}

export interface StageSelectionHit {
  readonly kind: 'object' | 'standee' | 'decal' | 'caption' | 'stage';
  readonly id: string;
}

export type ResizeHandleKind = 'uniform' | 'scaleY' | 'scaleX';

export interface LiveResizePreview {
  readonly objectId: string;
  readonly handle: ResizeHandleKind;
  readonly scale: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly widthMm: number;
  readonly heightMm: number;
  readonly atLimit: 'min' | 'max' | null;
  readonly limitReason?: string;
  readonly clientPos: { readonly x: number; readonly y: number };
}

export interface ResizeCommitPatch {
  readonly scale: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
}

export interface Stage3DCallbacks {
  readonly onSelect?: (hit: StageSelectionHit | null) => void;
  readonly onHoverZone?: (candidate: SnapZoneCandidate | null) => void;
  readonly onCommitZone?: (candidate: SnapZoneCandidate) => void;
  readonly onMoveSelection?: (
    hit: StageSelectionHit,
    stagePointMm: { readonly x: number; readonly z: number },
    isFinal: boolean,
  ) => void;
  readonly onDragStart?: (hit: StageSelectionHit) => DragSession | null;
  readonly onDragPreview?: (
    hit: StageSelectionHit,
    rawPosMm: {
      readonly x: number;
      readonly z: number;
      readonly captionPlacement?: 'front-apron' | 'backdrop-header';
    },
  ) => DragPreviewResult | null;
  readonly onDragCommit?: (
    hit: StageSelectionHit,
    preview: DragPreviewResult | null,
    cancelled: boolean,
  ) => void;
  readonly onResizeStart?: (objectId: string, handle: ResizeHandleKind) => void;
  readonly onResizePreview?: (preview: LiveResizePreview | null) => void;
  readonly onResizeCommit?: (
    objectId: string,
    patch: ResizeCommitPatch | null,
    cancelled: boolean,
  ) => void;
}

export interface Stage3DOptions {
  readonly container: HTMLElement;
  readonly callbacks?: Stage3DCallbacks;
}

export interface StageBookContext {
  readonly spreadIndex: number;
  readonly spreadCount: number;
  readonly flipDirection?: -1 | 1;
}

export type StageMoodId = 'morning' | 'golden' | 'twilight' | 'winter';

export interface StageAmbienceState {
  readonly snowfall: boolean;
  readonly mood?: StageMoodId;
  readonly winterLight?: boolean;
  readonly reducedMotion?: boolean;
}

export interface StageSurfacePoint {
  readonly surface: 'front-apron' | 'backdrop-header';
  readonly xMm: number;
  readonly yMm: number;
}

export interface StageCaptureOptions {
  readonly preset?: CameraPresetId;
  readonly settleAnimations?: boolean;
}

export interface Stage3DController {
  /** Updates the rendered 3D scene from a compiled scene and solved pose. */
  setPose(scene: CompiledScene, pose: StagePose3D): void;
  /** Switches live 3D surface textures between full color and B&W coloring-page mode. */
  setColorMode(mode: PrintColorMode): void;
  /** Sets the active locale for 3D caption plaque text ('en' | 'de'). */
  setLocale(locale: 'en' | 'de'): void;
  /** Highlights the currently selected object/standee/decal ID (or null to clear). */
  setSelectedId(id: string | null): void;
  /** Marks invalid/colliding object IDs with a pulsing coral rim halo and gentle wobble. */
  setInvalidObjectIds(ids: readonly string[]): void;
  /** Fast in-place highlight for existing object(s) about to be replaced during placement hover/drag. */
  setReplaceTargetIds?(ids: readonly string[]): void;
  /** Shows green/coral snap-zone ghost previews during drag-and-drop or tap-to-place. */
  setSnapGhosts(state: DragGhostState | null): void;
  /** Fast in-place update of the active/highlighted snap ghost index without rebuilding meshes. */
  setActiveSnapGhostIndex?(index: number | null): void;
  /** Picks the interactive 3D object under a client pointer coordinate, if any. */
  pickObjectAtClient?(clientX: number, clientY: number): StageSelectionHit | null;
  /** Sets safe & pro resize bounds for the currently selected item (shows/hides 3D resize rig). */
  setResizeBounds(bounds: ResizeBoundsResult | null, craftProMode?: boolean): void;
  /** Cancels any active 3D drag or resize handle interaction with spring-back. */
  cancelActiveInteraction?(): void;
  /** Triggers a short 140 ms damped paper-pop spring animation on a newly placed item. */
  pulsePlacement(objectId: string): void;
  /** Updates stacked book page edges and triggers a tactile spread-flip visual transition. */
  setBookContext?(info: StageBookContext | null): void;
  /** Updates seasonal snowfall and crisp winter craft-table lighting ambience. */
  setAmbience?(ambience: StageAmbienceState): void;
  /** Applies Craft Pro 3D debug overlay toggles. */
  setDebugOverlays(overlays: StageDebugOverlays): void;
  /** Moves camera smoothly to one of the 3 kid-safe camera chips. */
  setCameraPreset(preset: CameraPresetId): void;
  /** Smoothly shifts the projected 3D stage upward to stay centered above a mobile bottom sheet (px). */
  setViewportBottomInsetPx?(insetPx: number, immediate?: boolean): void;
  /** Smoothly focuses camera closer on the selected object/standee/decal, or returns to full view on null. */
  focusSelection?(id: string | null, immediate?: boolean): void;
  /** Projects a client pointer coordinate onto the resting stage floor plane (y = 0) in mm. */
  projectPointerToStageMm(clientX: number, clientY: number): { readonly x: number; readonly z: number } | null;
  /** Projects a client pointer coordinate onto either the stage floor or hinged backdrop surface in mm. */
  projectPointerToStageSurface?(clientX: number, clientY: number): StageSurfacePoint | null;
  /** Shows or clears a live landing-pad ghost during drag-and-drop placement (e.g., Title Plate). */
  setCaptionDropGhost?(
    opts: {
      readonly placement: 'front-apron' | 'backdrop-header';
      readonly xMm: number;
      readonly yMm: number;
      readonly widthMm: number;
      readonly heightMm: number;
      readonly overlapsGlueZone?: boolean;
    } | null,
  ): void;
  /** Projects a world mm point into container-local CSS pixel coordinates for floating pills. */
  projectWorldMmToClient(worldMm: Vec3): { readonly x: number; readonly y: number } | null;
  /** Captures a PNG data URL of the current WebGL2 canvas (for QA/export thumbnails). */
  captureDataUrl(options?: StageCaptureOptions): string;
  /** Resizes the renderer to fit its container cleanly. */
  resize(): void;
  /** Disposes all GPU buffers, textures, geometries, materials, and event listeners. */
  dispose(): void;
}
