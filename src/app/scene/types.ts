/**
 * Foldorio 3D Stage Controller Contract (WebGL2 Only)
 * Frozen by Coordinator before spawning stage-3d and studio-ui workers.
 */

import type {
  AssemblyGuideStepKind,
  CatalogRecipe,
  CompiledScene,
  PrintColorMode,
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

export interface Stage3DCallbacks {
  readonly onSelect?: (hit: StageSelectionHit | null) => void;
  readonly onHoverZone?: (candidate: SnapZoneCandidate | null) => void;
  readonly onCommitZone?: (candidate: SnapZoneCandidate) => void;
  readonly onMoveSelection?: (
    hit: StageSelectionHit,
    stagePointMm: { readonly x: number; readonly z: number },
    isFinal: boolean,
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

export interface StageAssemblyGuideState {
  readonly kind: AssemblyGuideStepKind;
  readonly activeMechanismId: string | null;
  readonly activeStandeeIds: readonly string[];
  readonly builtMechanismIds: readonly string[];
  readonly upcomingMechanismIds: readonly string[];
  readonly activeTabNumbers: readonly number[];
  readonly reducedMotion?: boolean;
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
  /** Shows green/coral snap-zone ghost previews during drag-and-drop or tap-to-place. */
  setSnapGhosts(state: DragGhostState | null): void;
  /** Triggers a short 140 ms damped paper-pop spring animation on a newly placed item. */
  pulsePlacement(objectId: string): void;
  /** Updates stacked book page edges and triggers a tactile spread-flip visual transition. */
  setBookContext?(info: StageBookContext | null): void;
  /** Updates seasonal snowfall and crisp winter craft-table lighting ambience. */
  setAmbience?(ambience: StageAmbienceState): void;
  /** Applies or clears Interactive 3D Build Guide highlighting, visibility, and active-piece tabs/folds. */
  setAssemblyGuideState?(state: StageAssemblyGuideState | null): void;
  /** Applies Craft Pro 3D debug overlay toggles. */
  setDebugOverlays(overlays: StageDebugOverlays): void;
  /** Moves camera smoothly to one of the 3 kid-safe camera chips. */
  setCameraPreset(preset: CameraPresetId): void;
  /** Projects a client pointer coordinate onto the resting stage floor plane (y = 0) in mm. */
  projectPointerToStageMm(clientX: number, clientY: number): { readonly x: number; readonly z: number } | null;
  /** Projects a world mm point into container-local CSS pixel coordinates for floating pills. */
  projectWorldMmToClient(worldMm: Vec3): { readonly x: number; readonly y: number } | null;
  /** Captures a PNG data URL of the current WebGL2 canvas (for QA/export thumbnails). */
  captureDataUrl(options?: StageCaptureOptions): string;
  /** Resizes the renderer to fit its container cleanly. */
  resize(): void;
  /** Disposes all GPU buffers, textures, geometries, materials, and event listeners. */
  dispose(): void;
}
