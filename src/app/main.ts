/**
 * Foldorio Application Bootstrap & Reactive Studio Controller.
 * Offline-first, zero login, zero TTS, WebGL2 sunlit 3D craft table + 2-tab Playset Studio.
 */

import './styles.css';

import { createPaperSfxEngine } from '../audio/index.ts';
import { CATALOG_BY_ID, getRecipeById, getStarterScene } from '../catalog/index.ts';
import {
  addSpreadToBook,
  BOOK_MAX_SPREADS,
  BOOK_MIN_SPREADS,
  computeBookBudget,
  createBookFromDocument,
  removeSpreadFromBook,
  reorderBookSpreads,
  syncBookSpreadsStage,
  updateBookSpread,
} from '../core/book/index.ts';
import { customAssetToRecipe } from '../core/custom/index.ts';
import { solveStagePose } from '../core/kinematics/index.ts';
import { createBlankStageDocument } from '../core/model/index.ts';
import {
  applyDragPreviewToDocument,
  applyResizeToDocument,
  autoTidyScene,
  compileScene,
  computeSafeResizeBounds,
  createDragSession,
  listSnapZones,
  previewDrag,
  snapSafeCraftProOverrides,
  solveReplacePlacement,
  solveSnapPlacement,
} from '../core/snap/index.ts';
import {
  CAPTION_MAX_FONT_SIZE_PT,
  CAPTION_MIN_FONT_SIZE_PT,
  DEFAULT_CAPTION_FONT_SIZE_PT,
  SCENE_CAPTION_TARGET_ID,
  SCISSORS_SAFE_CONSTANTS,
  STAGE_PRESETS,
} from '../core/types.ts';
import type {
  BookBudgetSummary,
  CatalogRecipe,
  CompiledScene,
  CraftProMechanismOverrides,
  CustomAssetSpec,
  CustomTargetPrimitive,
  DragPreviewResult,
  DragSession,
  ExportOptions,
  FlatNetResult,
  FoldGuideStyle,
  FoldorioBookDocument,
  FoldorioDocument,
  LocaleId,
  PageSizeId,
  PaletteOverride,
  PaperStockId,
  PlacedObject,
  PrintBudget,
  PrintColorMode,
  PrintOptions,
  PrintSheetSelection,
  ResizeBoundsResult,
  SceneCaption,
  SnapZoneCandidate,
  StagePresetId,
  StandeeCharacter,
  SurfaceDecal,
  VerificationReport,
  WorldThemeId,
} from '../core/types.ts';
import { unfoldScene } from '../core/unfold/index.ts';
import { computePrintBudget, verifyScene } from '../core/verify/index.ts';
import { detectDefaultLocale, detectDefaultPageSize, t } from '../i18n/index.ts';
import { createDocumentHistory } from './history.ts';
import type { DocumentHistory } from './history.ts';
import {
  clearBookFromStorage,
  createLibraryEntryFromBook,
  createLibraryEntryFromDocument,
  deleteLibraryEntry,
  downloadBinaryFile,
  downloadBookJson,
  downloadDocumentJson,
  downloadTextFile,
  downloadWorkspaceBackup,
  downscaleDataUrlToJpeg,
  duplicateLibraryEntry,
  listLibraryEntries,
  loadNudgeDismissed,
  loadSavedBook,
  loadSavedDocument,
  loadSavedLocale,
  loadSavedMuted,
  mergeWorkspaceBackupIntoLibrary,
  parseLibraryEntryPayload,
  readAndParseAnyFile,
  renameLibraryEntry,
  sanitizeFilename,
  saveBookToStorage,
  saveDocumentToStorage,
  saveLibraryEntry,
  saveLocaleToStorage,
  saveMutedToStorage,
  saveNudgeDismissed,
} from './persistence.ts';
import type { SavedLibraryEntry } from './persistence.ts';
import { createPwaController } from './pwa.ts';
import type { PwaStatusSnapshot } from './pwa.ts';
import { createStage3D } from './scene/index.ts';
import type {
  CameraPresetId,
  LiveResizePreview,
  ResizeCommitPatch,
  ResizeHandleKind,
  Stage3DController,
  StageDebugOverlays,
  StageMoodId,
  StageSelectionHit,
} from './scene/index.ts';
import type { AboutModalComponent } from './ui/aboutModal.ts';
import type { BatchPrintModalComponent } from './ui/batchPrintModal.ts';
import { createBookSpreadBar } from './ui/bookSpreadBar.ts';
import { createCraftProDrawer } from './ui/craftPro.ts';
import type { DrawCutoutModalComponent } from './ui/drawCutoutModal.ts';
import { createFoldBar } from './ui/foldBar.ts';
import { createPalette } from './ui/palette.ts';
import type { PhotoCutoutModalComponent } from './ui/photoCutoutModal.ts';
import { createPrintView } from './ui/printView.ts';
import { createPwaHelper } from './ui/pwaHelper.ts';
import { createSelectionBar } from './ui/selectionBar.ts';
import type { CaptionSelectionPatch } from './ui/selectionBar.ts';
import type { ShareModalComponent } from './ui/shareModal.ts';
import { createTopBar } from './ui/topBar.ts';
import { el } from './ui/types.ts';
import type { PaletteTab, SelectionState, StudioAppState, StudioTab } from './ui/types.ts';

interface FoldorioDebugHook {
  readonly getDocument: () => FoldorioDocument;
  readonly getBook: () => FoldorioBookDocument | null;
  readonly getActiveSpreadIndex: () => number;
  readonly getBudget: () => PrintBudget;
  readonly getVerificationReport: () => VerificationReport;
  readonly getSheetCount: () => number;
  readonly getAngleDeg: () => number;
  readonly getSnowfallEnabled: () => boolean;
  readonly getStageMood: () => StageMoodId;
  readonly setCameraPreset: (preset: CameraPresetId) => void;
  readonly captureDataUrl: () => string;
}

declare global {
  interface Window {
    __FOLDORIO_DEBUG__?: FoldorioDebugHook;
  }
}

function detectFullscreenSupport(): boolean {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  // Explicitly hide on iPhone/iPod Safari where requestFullscreen on documentElement is unsupported
  const ua = navigator.userAgent || '';
  if (/iPhone|iPod/i.test(ua)) {
    return false;
  }
  const docEl = document.documentElement;
  const enabled = Boolean(document.fullscreenEnabled);
  return enabled && typeof docEl.requestFullscreen === 'function';
}

function getExportOptions(doc: FoldorioDocument, locale: LocaleId): ExportOptions {
  return {
    pageSize: doc.print.pageSize,
    colorMode: doc.print.colorMode,
    marginMm: doc.print.marginMm,
    includeCalibrationRuler: doc.print.includeCalibrationRuler,
    includeGlueOrderStrip: doc.print.includeGlueOrderStrip,
    includeAttributionFooter: doc.print.includeAttributionFooter ?? true,
    foldGuideStyle: doc.print.foldGuideStyle,
    locale,
  };
}

const THEMED_WORLD_CYCLE: readonly Exclude<WorldThemeId, 'custom'>[] = [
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
];

const STAGE_MOOD_CYCLE: readonly StageMoodId[] = ['morning', 'golden', 'twilight', 'winter'];

function isWinterWorldTheme(worldThemeId: WorldThemeId): boolean {
  return worldThemeId === 'winter-village' || worldThemeId === 'arctic-cove';
}

function defaultMoodForWorld(worldThemeId: WorldThemeId): StageMoodId {
  switch (worldThemeId) {
    case 'spring-garden':
      return 'morning';
    case 'autumn-meadow':
      return 'golden';
    case 'space-station':
      return 'twilight';
    case 'winter-village':
    case 'arctic-cove':
      return 'winter';
    default:
      return 'morning';
  }
}

function createDefaultStarterDocument(locale: LocaleId): FoldorioDocument {
  const pageSize = detectDefaultPageSize(locale);
  const starter = getStarterScene('storybook-castle');
  return {
    ...starter,
    print: {
      ...starter.print,
      pageSize,
      locale,
    },
  };
}

function createComplementarySpread(
  existingSpreads: readonly FoldorioDocument[],
  templateDoc: FoldorioDocument,
  locale: LocaleId,
): FoldorioDocument {
  const usedThemes = new Set(existingSpreads.map((s) => s.worldThemeId));
  const candidate =
    THEMED_WORLD_CYCLE.find((w) => !usedThemes.has(w)) ??
    THEMED_WORLD_CYCLE[existingSpreads.length % THEMED_WORLD_CYCLE.length] ??
    'woodland-camp';
  const starter = getStarterScene(candidate);
  return {
    ...starter,
    id: uniqueId(`spread-${candidate}`),
    stage: {
      ...starter.stage,
      preset: templateDoc.stage.preset,
      widthMm: templateDoc.stage.widthMm,
      heightMm: templateDoc.stage.heightMm,
      paperStockId: templateDoc.stage.paperStockId,
      edgeMarginMm: templateDoc.stage.edgeMarginMm,
    },
    print: {
      ...templateDoc.print,
      locale,
    },
  };
}

interface InitialBootState {
  readonly document: FoldorioDocument;
  readonly book: FoldorioBookDocument | null;
  readonly activeSpreadIndex: number;
  readonly startupToast: { readonly message: string; readonly tone: 'info' | 'error' } | null;
}

function hasShareHashInUrl(rawHash: string): boolean {
  const trimmed = rawHash.trim();
  return trimmed.includes('#s=') || trimmed.startsWith('s=');
}

function resolveLocalBootState(locale: LocaleId): InitialBootState {
  // 1. Restore saved Pop-Up Book if user was editing a book
  const savedBook = loadSavedBook();
  if (savedBook && savedBook.book.spreads.length >= BOOK_MIN_SPREADS) {
    const activeSpread =
      savedBook.book.spreads[savedBook.activeSpreadIndex] ?? savedBook.book.spreads[0]!;
    return {
      document: activeSpread,
      book: savedBook.book,
      activeSpreadIndex: savedBook.activeSpreadIndex,
      startupToast: null,
    };
  }

  // 2. Restore saved single-spread document or fall back to calm 1-sheet starter
  const savedDoc = loadSavedDocument();
  return {
    document: savedDoc ?? createDefaultStarterDocument(locale),
    book: null,
    activeSpreadIndex: 0,
    startupToast: null,
  };
}

async function resolveShareBootState(locale: LocaleId, rawHash: string): Promise<InitialBootState> {
  try {
    const shareMod = await import('../core/share/index.ts');
    const shareHash = shareMod.extractShareHashFromUrl(rawHash);
    if (shareHash) {
      const decoded = shareMod.decodeSceneFromShareHash(shareHash);
      return {
        document: decoded.document,
        book: null,
        activeSpreadIndex: 0,
        startupToast: {
          message: t(locale, 'shareLoadedNotice'),
          tone: 'info',
        },
      };
    }
  } catch {
    const fallback = loadSavedDocument() ?? createDefaultStarterDocument(locale);
    return {
      document: fallback,
      book: null,
      activeSpreadIndex: 0,
      startupToast: {
        message: t(locale, 'shareLoadError'),
        tone: 'error',
      },
    };
  }
  return resolveLocalBootState(locale);
}

function uniqueId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${rand}`;
}

function bootstrap(overrideBootState?: InitialBootState): void {
  const mount = document.getElementById('app');
  if (!mount) {
    return;
  }

  const isCompactPortraitViewport = (): boolean =>
    typeof window !== 'undefined' && window.innerWidth < 900 && window.innerHeight > 500;

  let locale: LocaleId = loadSavedLocale() ?? detectDefaultLocale();
  let muted = loadSavedMuted();
  let activeTab: StudioTab = 'build';
  let paletteTab: PaletteTab = 'worlds';
  let paletteCollapsed = isCompactPortraitViewport();
  let craftProOpen = false;
  let foldNudgeVisible = !loadNudgeDismissed();
  let cameraPreset: CameraPresetId = 'play';
  let selection: SelectionState | null = null;
  let activeDragSession: DragSession | null = null;
  let activeResizeBounds: ResizeBoundsResult | null = null;
  let isActivelyResizing = false;
  let pendingRecipeId: string | null = null;
  let pendingCandidates: readonly SnapZoneCandidate[] = [];
  let foldTestRunning = false;
  let foldTestRaf: number | null = null;
  let lastScrubTime = 0;
  let lastScrubAngle = 90;
  let savedLibrary: readonly SavedLibraryEntry[] = [];
  let printPreviewDataUrl: string | null = null;
  let printPreviewSeq = 0;
  let pendingPrintPreviewPromise: Promise<string> | null = null;

  let debugOverlays: StageDebugOverlays = {
    showGlueTabs: false,
    showFoldLines: false,
    showClearanceBoxes: false,
    showCuttingMatGrid: false,
    unlockBackOrbit: false,
  };

  const bootState = overrideBootState ?? resolveLocalBootState(locale);
  const initialDoc = bootState.document;
  let book: FoldorioBookDocument | null = bootState.book;
  let activeSpreadIndex = bootState.activeSpreadIndex;
  let bookBudget: BookBudgetSummary | null = book
    ? computeBookBudget(book, CATALOG_BY_ID)
    : null;

  const reducedMotionMql =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let reducedMotion = Boolean(reducedMotionMql?.matches);
  let snowUserOverride: boolean | null = null;
  let lastWorldThemeId: WorldThemeId = initialDoc.worldThemeId;
  let snowfallEnabled = isWinterWorldTheme(initialDoc.worldThemeId) && !reducedMotion;
  let stageMood: StageMoodId = defaultMoodForWorld(initialDoc.worldThemeId);

  let angleDeg = initialDoc.defaultAngleDeg ?? 90;
  const fullscreenSupported = detectFullscreenSupport();
  let isFullscreen = Boolean(document.fullscreenElement);
  const isDevServer =
    (import.meta as ImportMeta & { readonly env?: { readonly DEV?: boolean } }).env?.DEV === true;
  const pwaController = createPwaController({ isDevServer });
  let pwaStatus: PwaStatusSnapshot = pwaController.getStatus();
  let history: DocumentHistory = createDocumentHistory(initialDoc);
  const spreadHistories = new Map<string, DocumentHistory>();
  if (book) {
    spreadHistories.set(initialDoc.id, history);
  }
  const audio = createPaperSfxEngine();
  audio.setMuted(muted);

  // Derived scene state
  let compiled: CompiledScene = compileScene(initialDoc, CATALOG_BY_ID);
  let report: VerificationReport = verifyScene(compiled);
  let flatNet: FlatNetResult = unfoldScene(compiled, getExportOptions(initialDoc, locale));
  let budget: PrintBudget = computePrintBudget(compiled, flatNet, report);

  // Build root DOM layout
  mount.innerHTML = '';
  const shell = el('div', 'f-shell');
  const workspace = el('main', 'f-workspace');
  const buildView = el('div', 'f-build-view');
  const stageArea = el('div', 'f-stage-area');
  const stageHost = el('div', 'f-stage-host');
  const stageViewport = el('div', 'f-stage-viewport', { 'data-testid': 'stage-viewport' });
  const liveResizeChip = el('div', 'f-live-resize-chip hidden', {
    'data-testid': 'live-resize-chip',
    role: 'status',
    'aria-live': 'polite',
  });
  const placementChip = el('div', 'f-placement-chip hidden', {
    'data-testid': 'placement-replace-chip',
    role: 'status',
    'aria-live': 'polite',
  });
  // Floating placement banner shown above the 3D stage when picking a piece with the mobile drawer tucked
  const stagePendingBanner = el('div', 'f-stage-pending-banner hidden', {
    'data-testid': 'stage-pending-banner',
    role: 'status',
  });
  const stagePendingText = el('span', 'f-stage-pending-text');
  const stagePendingCancel = el('button', 'f-btn f-btn-ghost f-btn-sm', {
    type: 'button',
    'data-testid': 'btn-stage-cancel-placement',
  });
  stagePendingCancel.addEventListener('click', () => {
    clearPendingPlacement();
    refreshAllUI();
  });
  stagePendingBanner.append(stagePendingText, stagePendingCancel);

  // Hidden file input for .foldorio.json & .foldorio-book.json import
  const fileInput = el('input', 'hidden', {
    type: 'file',
    accept: '.json,.foldorio.json,.foldorio-book.json,application/json',
  });

  function getState(): StudioAppState {
    return {
      activeTab,
      paletteTab,
      paletteCollapsed,
      craftProOpen,
      locale,
      muted,
      angleDeg,
      foldTestRunning,
      foldNudgeVisible,
      cameraPreset,
      document: history.current(),
      compiled,
      report,
      flatNet,
      budget,
      selection,
      resizeBounds: activeResizeBounds,
      pendingRecipeId,
      canUndo: history.canUndo(),
      canRedo: history.canRedo(),
      debugOverlays,
      book,
      activeSpreadIndex,
      bookBudget,
      snowfallEnabled,
      stageMood,
      savedLibrary,
      printPreviewDataUrl,
      fullscreenSupported,
      isFullscreen,
      pwaStatus,
    };
  }

  const CLEAN_SNAPSHOT_OVERLAYS: StageDebugOverlays = {
    showGlueTabs: false,
    showFoldLines: false,
    showClearanceBoxes: false,
    showCuttingMatGrid: false,
    unlockBackOrbit: false,
  };

  async function captureStageSnapshotJpeg(options: {
    readonly width: number;
    readonly height: number;
    readonly quality: number;
    readonly forceAngle90?: boolean;
    readonly grayscale?: boolean;
    readonly cleanFinishedView?: boolean;
    readonly usePlayCamera?: boolean;
  }): Promise<string> {
    const doc = history.current();
    const prevAngle = angleDeg;
    const prevSelected = selection?.id ?? null;
    const cleanView = Boolean(options.cleanFinishedView);
    const needPoseChange = Boolean(options.forceAngle90 && Math.abs(prevAngle - 90) > 0.25);
    const needClearSel = Boolean((options.forceAngle90 || cleanView) && prevSelected !== null);
    const needClearOverlays =
      cleanView &&
      (debugOverlays.showGlueTabs ||
        debugOverlays.showFoldLines ||
        debugOverlays.showClearanceBoxes ||
        debugOverlays.showCuttingMatGrid);
    const needClearGhosts = cleanView && pendingRecipeId !== null;
    const needPauseSnow = cleanView && snowfallEnabled;

    let rawPng = '';
    try {
      if (needClearSel) {
        stage3D.setSelectedId(null);
        stage3D.setResizeBounds(null, craftProOpen);
      }
      if (needClearGhosts) {
        stage3D.setSnapGhosts(null);
      }
      if (needClearOverlays) {
        stage3D.setDebugOverlays(CLEAN_SNAPSHOT_OVERLAYS);
      }
      if (needPauseSnow) {
        stage3D.setAmbience?.({
          snowfall: false,
          mood: stageMood,
          winterLight: stageMood === 'winter',
          reducedMotion,
        });
      }
      stage3D.setColorMode(doc.print.colorMode);
      if (needPoseChange) {
        stage3D.setPose(compiled, solveStagePose(compiled, 90));
      }
      rawPng = stage3D.captureDataUrl({
        ...(options.usePlayCamera ? { preset: 'play' } : {}),
        settleAnimations: cleanView,
      });
    } catch {
      rawPng = '';
    } finally {
      if (needPoseChange) {
        stage3D.setPose(compiled, solveStagePose(compiled, prevAngle));
      }
      if (needClearOverlays) {
        stage3D.setDebugOverlays(debugOverlays);
      }
      if (needClearGhosts && pendingRecipeId) {
        const recipe = resolveRecipeById(doc, pendingRecipeId);
        if (recipe) {
          stage3D.setSnapGhosts({
            recipe,
            candidates: pendingCandidates,
            activeCandidateIndex: null,
          });
        }
      }
      if (needClearSel) {
        stage3D.setSelectedId(prevSelected);
        stage3D.setResizeBounds(activeResizeBounds, craftProOpen);
      }
      if (needPauseSnow) {
        syncStageAmbience();
      }
    }

    if (!rawPng) {
      return '';
    }
    return downscaleDataUrlToJpeg(rawPng, options.width, options.height, options.quality, {
      grayscale: options.grayscale,
    });
  }

  function refreshPrintPreviewSnapshot(): Promise<string> {
    const seq = ++printPreviewSeq;
    const doc = history.current();
    const isBw = doc.print.colorMode === 'coloring-page';
    const promise = captureStageSnapshotJpeg({
      width: 480,
      height: 320,
      quality: 0.82,
      forceAngle90: true,
      grayscale: isBw,
      cleanFinishedView: true,
      usePlayCamera: true,
    }).then((url) => {
      if (seq === printPreviewSeq && url) {
        printPreviewDataUrl = url;
        if (activeTab === 'print') {
          printView.update(getState());
        }
      }
      if (pendingPrintPreviewPromise === promise) {
        pendingPrintPreviewPromise = null;
      }
      return url;
    });
    pendingPrintPreviewPromise = promise;
    return promise;
  }

  async function ensurePrintPreviewSnapshot(): Promise<string | undefined> {
    if (pendingPrintPreviewPromise) {
      const pending = await pendingPrintPreviewPromise;
      if (pending) {
        return pending;
      }
    }
    if (printPreviewDataUrl) {
      return printPreviewDataUrl;
    }
    const fresh = await refreshPrintPreviewSnapshot();
    return fresh || undefined;
  }

  function resetSnowForWorld(worldThemeId: WorldThemeId): void {
    snowUserOverride = null;
    snowfallEnabled = isWinterWorldTheme(worldThemeId) && !reducedMotion;
    lastWorldThemeId = worldThemeId;
  }

  function resetAmbienceForWorld(worldThemeId: WorldThemeId): void {
    resetSnowForWorld(worldThemeId);
    stageMood = defaultMoodForWorld(worldThemeId);
  }

  function syncStageAmbience(): void {
    const effectiveSnowfall = activeTab === 'build' && snowfallEnabled;
    stage3D.setAmbience?.({
      snowfall: effectiveSnowfall,
      mood: stageMood,
      winterLight: stageMood === 'winter',
      reducedMotion,
    });
  }

  function cancelFoldTest(): void {
    if (foldTestRaf !== null) {
      window.cancelAnimationFrame(foldTestRaf);
      foldTestRaf = null;
    }
    foldTestRunning = false;
  }

  function syncActiveResizeBounds(): void {
    if (!selection) {
      activeResizeBounds = null;
    } else {
      activeResizeBounds = computeSafeResizeBounds(
        history.current(),
        selection.id,
        CATALOG_BY_ID,
      );
    }
    stage3D.setResizeBounds(activeResizeBounds, craftProOpen);
  }

  function hideLiveResizeChip(): void {
    liveResizeChip.classList.add('hidden');
    liveResizeChip.removeAttribute('data-limit');
  }

  function updateLiveResizeChip(preview: LiveResizePreview | null): void {
    if (!preview) {
      hideLiveResizeChip();
      return;
    }

    const isNonUniform = Math.abs(preview.scaleX - preview.scaleY) > 0.015;
    const pctText = isNonUniform
      ? `${Math.round(preview.scaleX * 100)}% \u00d7 ${Math.round(preview.scaleY * 100)}%`
      : `${Math.round(preview.scale * 100)}%`;

    const parts: string[] = [pctText];
    if (craftProOpen) {
      parts.push(`${Math.round(preview.widthMm)} \u00d7 ${Math.round(preview.heightMm)} mm`);
    }
    if (preview.atLimit === 'max') {
      parts.push(t(locale, 'resizeMaxSafe'));
      liveResizeChip.dataset.limit = 'max';
    } else if (preview.atLimit === 'min') {
      parts.push(t(locale, 'resizeMinSafe'));
      liveResizeChip.dataset.limit = 'min';
    } else {
      liveResizeChip.removeAttribute('data-limit');
    }

    liveResizeChip.textContent = parts.join(' \u00b7 ');
    liveResizeChip.classList.remove('hidden');

    const hostRect = stageHost.getBoundingClientRect();
    const relX =
      preview.clientPos.x >= 0 && preview.clientPos.x <= hostRect.width
        ? preview.clientPos.x
        : preview.clientPos.x - hostRect.left;
    const relY =
      preview.clientPos.y >= 0 && preview.clientPos.y <= hostRect.height
        ? preview.clientPos.y
        : preview.clientPos.y - hostRect.top;
    const clampedX = Math.max(56, Math.min(Math.max(56, hostRect.width - 56), relX));
    const clampedY = Math.max(44, Math.min(Math.max(44, hostRect.height - 28), relY - 26));
    liveResizeChip.style.left = `${clampedX.toFixed(0)}px`;
    liveResizeChip.style.top = `${clampedY.toFixed(0)}px`;
  }

  function hidePlacementChip(): void {
    placementChip.classList.add('hidden');
    placementChip.removeAttribute('data-mode');
    stage3D.setReplaceTargetIds?.([]);
  }

  function getPlacedObjectLabel(doc: FoldorioDocument, objectId: string): string {
    const obj = doc.objects.find((o) => o.id === objectId);
    if (!obj) {
      return objectId;
    }
    const cat = getRecipeById(obj.recipeId);
    if (cat) {
      return locale === 'de' ? cat.name.de : cat.name.en;
    }
    const custom = doc.customAssets?.find((a) => a.id === obj.recipeId);
    if (custom) {
      return locale === 'de' && custom.nameDe ? custom.nameDe : custom.name;
    }
    return objectId;
  }

  function formatReplaceChipText(doc: FoldorioDocument, ids: readonly string[]): string {
    if (ids.length === 1) {
      const label = getPlacedObjectLabel(doc, ids[0]!);
      return `\u21c4 ${t(locale, 'replaceObjectChip').replace('{name}', label)}`;
    }
    return `\u21c4 ${t(locale, 'replaceMultipleChip').replace('{count}', String(ids.length))}`;
  }

  function updatePlacementChip(candidate: SnapZoneCandidate | null): void {
    if (!candidate || candidate.valid) {
      hidePlacementChip();
      return;
    }

    const doc = history.current();
    const replaceIds = candidate.replaceableObjectIds;
    if (replaceIds && replaceIds.length > 0) {
      stage3D.setReplaceTargetIds?.(replaceIds);
      placementChip.dataset.mode = 'replace';
      placementChip.textContent = formatReplaceChipText(doc, replaceIds);
    } else {
      stage3D.setReplaceTargetIds?.([]);
      placementChip.dataset.mode = 'blocked';
      placementChip.textContent = t(locale, 'spotCannotFitChip');
    }

    const anchorWorld = {
      x: candidate.previewCenterWorldMm.x,
      y: candidate.previewCenterWorldMm.y + candidate.previewSizeMm.heightMm * 0.5 + 8,
      z: candidate.previewCenterWorldMm.z,
    };
    const projected = stage3D.projectWorldMmToClient(anchorWorld);
    if (!projected) {
      placementChip.classList.add('hidden');
      return;
    }
    const hostRect = stageHost.getBoundingClientRect();
    const clampedX = Math.max(76, Math.min(Math.max(76, hostRect.width - 76), projected.x));
    const clampedY = Math.max(46, Math.min(Math.max(46, hostRect.height - 32), projected.y));
    placementChip.style.left = `${clampedX.toFixed(0)}px`;
    placementChip.style.top = `${clampedY.toFixed(0)}px`;
    placementChip.classList.remove('hidden');
  }

  function clearPendingPlacement(): void {
    pendingRecipeId = null;
    pendingCandidates = [];
    hidePlacementChip();
    stage3D.setSnapGhosts(null);
  }

  let lastFocusedSelectionId: string | null = null;
  let syncCameraFraming: (immediate?: boolean) => void = () => {};

  function refreshAllUI(): void {
    const state = getState();
    shell.classList.toggle('has-book-bar', state.book !== null);
    topBar.update(state);
    palette.update(state);
    bookSpreadBar.update(state);
    foldBar.update(state);
    selectionBar.update(state);
    printView.update(state);
    craftPro.update(state);
    pwaHelper.update(state.pwaStatus, state.locale);
    aboutModalInstance?.update(state.locale, state.pwaStatus);
    buildView.classList.toggle('hidden', activeTab !== 'build');
    const showStagePending = state.pendingRecipeId !== null && state.paletteCollapsed;
    stagePendingBanner.classList.toggle('hidden', !showStagePending);
    if (showStagePending) {
      stagePendingText.textContent = t(state.locale, 'tapToPlaceHint');
      stagePendingCancel.textContent = t(state.locale, 'cancelPlacement');
    }
    syncCameraFraming();
  }

  function recomputeFromDocument(
    doc: FoldorioDocument,
    options?: {
      readonly checkBudgetToasts?: boolean;
      readonly persist?: boolean;
      readonly syncBook?: boolean;
    },
  ): void {
    const prevBudget = budget;
    compiled = compileScene(doc, CATALOG_BY_ID);
    const pose = solveStagePose(compiled, angleDeg);
    report = verifyScene(compiled);
    flatNet = unfoldScene(compiled, getExportOptions(doc, locale));
    budget = computePrintBudget(compiled, flatNet, report);

    if (book && options?.syncBook !== false) {
      book = updateBookSpread(book, activeSpreadIndex, doc);
      bookBudget = computeBookBudget(book, CATALOG_BY_ID);
    }

    const prevWorldThemeId = lastWorldThemeId;
    const prevIsWinter = isWinterWorldTheme(prevWorldThemeId);
    const nextIsWinter = isWinterWorldTheme(doc.worldThemeId);
    if (prevIsWinter !== nextIsWinter) {
      resetSnowForWorld(doc.worldThemeId);
    } else {
      lastWorldThemeId = doc.worldThemeId;
    }
    if (prevWorldThemeId !== doc.worldThemeId) {
      stageMood = defaultMoodForWorld(doc.worldThemeId);
    }

    stage3D.setPose(compiled, pose);
    stage3D.setColorMode(doc.print.colorMode);
    stage3D.setLocale(locale);
    stage3D.setSelectedId(selection?.id ?? null);
    syncActiveResizeBounds();
    stage3D.setInvalidObjectIds(report.invalidObjectIds);
    stage3D.setDebugOverlays(debugOverlays);
    syncStageAmbience();

    if (options?.persist !== false) {
      if (book) {
        saveBookToStorage(book, activeSpreadIndex);
      } else {
        saveDocumentToStorage(doc);
      }
    }

    if (options?.checkBudgetToasts) {
      if (prevBudget.sheets === 1 && budget.sheets >= 2) {
        selectionBar.showToast(t(locale, 'budgetToastTwoSheets'), {
          undoable: true,
          tone: 'warn',
        });
      } else if (
        prevBudget.scissorsSafe === 'scissors-safe' &&
        budget.scissorsSafe !== 'scissors-safe'
      ) {
        selectionBar.showToast(t(locale, 'budgetToastTrickyCuts'), {
          undoable: true,
          tone: 'warn',
        });
      }
    }

    refreshAllUI();
    if (activeTab === 'print') {
      void refreshPrintPreviewSnapshot();
    } else {
      // Invalidate any cached Print 3D snapshot whenever the scene changes on Build tab
      printPreviewDataUrl = null;
      pendingPrintPreviewPromise = null;
      printPreviewSeq += 1;
    }
  }

  function commitDocument(
    nextDoc: FoldorioDocument,
    options?: { readonly checkBudgetToasts?: boolean },
  ): void {
    history.push(nextDoc);
    recomputeFromDocument(nextDoc, {
      checkBudgetToasts: options?.checkBudgetToasts ?? true,
      persist: true,
    });
  }

  function setAngleDeg(nextDeg: number, fromScrub: boolean): void {
    const clamped = Math.max(0, Math.min(180, nextDeg));
    const now = performance.now();
    if (fromScrub) {
      const dt = Math.max(0.016, (now - lastScrubTime) / 1000);
      const velocity = Math.abs(clamped - lastScrubAngle) / dt;
      audio.onFoldScrub(clamped, velocity);
    }
    lastScrubTime = now;
    lastScrubAngle = clamped;
    angleDeg = clamped;

    const pose = solveStagePose(compiled, angleDeg);
    stage3D.setPose(compiled, pose);
    foldBar.update(getState());
  }

  function runFoldTest(): void {
    if (foldTestRunning) {
      cancelFoldTest();
      foldBar.update(getState());
      return;
    }
    foldTestRunning = true;
    const startAngle = angleDeg;
    const downMs = 650;
    const holdMs = 220;
    const upMs = 650;
    const totalMs = downMs + holdMs + upMs;
    const t0 = performance.now();

    const easeInOut = (u: number): number =>
      u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

    const step = (now: number): void => {
      const elapsed = now - t0;
      if (elapsed < downMs) {
        const u = easeInOut(elapsed / downMs);
        setAngleDeg(startAngle * (1 - u), true);
      } else if (elapsed < downMs + holdMs) {
        setAngleDeg(0, false);
      } else if (elapsed < totalMs) {
        const u = easeInOut((elapsed - downMs - holdMs) / upMs);
        setAngleDeg(90 * u, true);
      } else {
        setAngleDeg(90, false);
        foldTestRunning = false;
        foldTestRaf = null;
        foldBar.update(getState());
        return;
      }
      foldTestRaf = window.requestAnimationFrame(step);
    };

    foldBar.update(getState());
    foldTestRaf = window.requestAnimationFrame(step);
  }

  function resolveRecipeById(doc: FoldorioDocument, recipeId: string): CatalogRecipe | undefined {
    const catalogHit = getRecipeById(recipeId);
    if (catalogHit) {
      return catalogHit;
    }
    const customHit = doc.customAssets?.find((a) => a.id === recipeId);
    return customHit ? customAssetToRecipe(customHit) : undefined;
  }

  function isCustomAssetId(doc: FoldorioDocument, recipeId: string): boolean {
    return Boolean(doc.customAssets?.some((a) => a.id === recipeId));
  }

  function commitPlacementFromCandidate(
    recipe: CatalogRecipe,
    candidate: SnapZoneCandidate,
  ): boolean {
    const doc = history.current();
    const customSource = isCustomAssetId(doc, recipe.id) ? ('custom' as const) : undefined;

    // Replace-on-blocked path: seamlessly swap out occupying object(s) in one undoable step
    if (!candidate.valid) {
      const hasReplaceables =
        candidate.replaceableObjectIds !== undefined && candidate.replaceableObjectIds.length > 0;
      if (!hasReplaceables) {
        audio.playBumpWarning();
        selectionBar.showToast(t(locale, 'warningNoValidSpot'), { tone: 'warn' });
        return false;
      }

      const replaceRes = solveReplacePlacement(doc, recipe, candidate, CATALOG_BY_ID);
      if (!replaceRes.valid || !replaceRes.placedObject) {
        audio.playBumpWarning();
        selectionBar.showToast(t(locale, 'warningNoValidSpot'), { tone: 'warn' });
        return false;
      }

      const replacedIds = replaceRes.replacedObjectIds ?? [];
      const removedSet = new Set(replacedIds);
      const placed: PlacedObject = customSource
        ? { ...replaceRes.placedObject, source: customSource }
        : replaceRes.placedObject;
      const nextDoc: FoldorioDocument = {
        ...doc,
        objects: [...doc.objects.filter((o) => !removedSet.has(o.id)), placed],
      };

      const newLabel = locale === 'de' ? recipe.name.de : recipe.name.en;
      const singleReplacedObj =
        replacedIds.length === 1 ? doc.objects.find((o) => o.id === replacedIds[0]) : undefined;
      const isSameRecipeSwap =
        singleReplacedObj !== undefined && singleReplacedObj.recipeId === recipe.id;
      const toastMsg =
        replacedIds.length === 1
          ? isSameRecipeSwap
            ? null
            : t(locale, 'replacedObjectToast')
                .replace('{old}', getPlacedObjectLabel(doc, replacedIds[0]!))
                .replace('{new}', newLabel)
          : replacedIds.length > 1
            ? t(locale, 'replacedMultipleToast')
                .replace('{count}', String(replacedIds.length))
                .replace('{new}', newLabel)
            : null;

      selection = { kind: 'object', id: placed.id };
      clearPendingPlacement();
      commitDocument(nextDoc);
      stage3D.pulsePlacement(placed.id);
      audio.playSnapPlace();
      if (toastMsg) {
        selectionBar.showToast(toastMsg, { undoable: true });
      }
      return true;
    }

    const res = solveSnapPlacement(
      doc,
      recipe,
      { x: candidate.xMm, z: candidate.zMm },
      CATALOG_BY_ID,
      { preferredZone: candidate.zone },
    );

    if (!res.valid) {
      audio.playBumpWarning();
      selectionBar.showToast(t(locale, 'warningNoValidSpot'), { tone: 'warn' });
      return false;
    }

    if (res.placedObject) {
      const placed: PlacedObject = customSource
        ? { ...res.placedObject, source: customSource }
        : res.placedObject;
      const nextDoc: FoldorioDocument = {
        ...doc,
        objects: [...doc.objects, placed],
      };
      selection = { kind: 'object', id: placed.id };
      clearPendingPlacement();
      commitDocument(nextDoc);
      stage3D.pulsePlacement(placed.id);
      audio.playSnapPlace();
      return true;
    }

    if (res.standee) {
      const placed: StandeeCharacter = customSource
        ? { ...res.standee, source: customSource }
        : res.standee;
      const nextDoc: FoldorioDocument = {
        ...doc,
        standees: [...doc.standees, placed],
      };
      selection = { kind: 'standee', id: placed.id };
      clearPendingPlacement();
      commitDocument(nextDoc);
      stage3D.pulsePlacement(placed.id);
      audio.playSnapPlace();
      return true;
    }

    if (res.decal) {
      const nextDoc: FoldorioDocument = {
        ...doc,
        decals: [...doc.decals, res.decal],
      };
      selection = { kind: 'decal', id: res.decal.id };
      clearPendingPlacement();
      commitDocument(nextDoc);
      stage3D.pulsePlacement(res.decal.id);
      audio.playSnapPlace();
      return true;
    }

    audio.playBumpWarning();
    selectionBar.showToast(t(locale, 'warningNoValidSpot'), { tone: 'warn' });
    return false;
  }

  function pickRecipeForTap(recipeId: string | null): void {
    audio.playButtonClick();
    if (!recipeId) {
      clearPendingPlacement();
      refreshAllUI();
      return;
    }
    const recipe = resolveRecipeById(history.current(), recipeId);
    if (!recipe) {
      clearPendingPlacement();
      refreshAllUI();
      return;
    }
    hidePlacementChip();
    pendingRecipeId = recipeId;
    pendingCandidates = listSnapZones(history.current(), recipe, CATALOG_BY_ID);
    const firstValidIdx = pendingCandidates.findIndex((c) => c.valid);
    stage3D.setSnapGhosts({
      recipe,
      candidates: pendingCandidates,
      activeCandidateIndex: firstValidIdx >= 0 ? firstValidIdx : null,
    });
    if (isCompactPortraitViewport()) {
      paletteCollapsed = true;
    }
    refreshAllUI();
  }

  function startPointerDragRecipe(recipe: CatalogRecipe, startEvent: PointerEvent): void {
    const candidates = listSnapZones(history.current(), recipe, CATALOG_BY_ID);
    pendingRecipeId = recipe.id;
    pendingCandidates = candidates;

    const defaultPillText = locale === 'de' ? recipe.name.de : recipe.name.en;
    const dragPill = el('div', 'f-drag-pill');
    dragPill.textContent = defaultPillText;
    dragPill.style.left = `${startEvent.clientX}px`;
    dragPill.style.top = `${startEvent.clientY}px`;
    document.body.append(dragPill);

    let activeIndex: number | null = null;

    const findNearestCandidate = (clientX: number, clientY: number): number | null => {
      if (candidates.length === 0) {
        return null;
      }
      // Priority 1: Directly hovering an existing 3D object locks onto replacing it cleanly
      const directHit = stage3D.pickObjectAtClient?.(clientX, clientY);
      if (directHit && directHit.kind === 'object') {
        let bestReplaceIdx: number | null = null;
        let bestReplaceCount = Infinity;
        candidates.forEach((cand, idx) => {
          if (cand.valid) return;
          const ids = cand.replaceableObjectIds;
          if (!ids || !ids.includes(directHit.id)) return;
          if (ids.length < bestReplaceCount) {
            bestReplaceCount = ids.length;
            bestReplaceIdx = idx;
          }
        });
        if (bestReplaceIdx !== null) {
          return bestReplaceIdx;
        }
      }

      const stagePt = stage3D.projectPointerToStageMm(clientX, clientY);
      if (!stagePt) {
        return null;
      }
      let bestIdx: number | null = null;
      let bestScore = Infinity;
      candidates.forEach((cand, idx) => {
        const isReplaceable =
          !cand.valid &&
          cand.replaceableObjectIds !== undefined &&
          cand.replaceableObjectIds.length > 0;
        if (!cand.valid && !isReplaceable) {
          return;
        }
        const rawDist = Math.hypot(cand.xMm - stagePt.x, cand.zMm - stagePt.z);
        if (isReplaceable && rawDist > Math.max(36, cand.previewSizeMm.widthMm * 0.75)) {
          return;
        }
        const score = cand.valid ? rawDist - 8 : rawDist;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      });
      return bestIdx;
    };

    stage3D.setSnapGhosts({ recipe, candidates, activeCandidateIndex: activeIndex });

    const onMove = (e: PointerEvent): void => {
      dragPill.style.left = `${e.clientX}px`;
      dragPill.style.top = `${e.clientY}px`;
      activeIndex = findNearestCandidate(e.clientX, e.clientY);
      stage3D.setActiveSnapGhostIndex?.(activeIndex);
      const activeCand = activeIndex !== null ? candidates[activeIndex] : undefined;
      if (
        activeCand &&
        !activeCand.valid &&
        activeCand.replaceableObjectIds &&
        activeCand.replaceableObjectIds.length > 0
      ) {
        dragPill.classList.add('is-replace');
        dragPill.textContent = formatReplaceChipText(
          history.current(),
          activeCand.replaceableObjectIds,
        );
        stage3D.setReplaceTargetIds?.(activeCand.replaceableObjectIds);
      } else {
        dragPill.classList.remove('is-replace');
        dragPill.textContent = defaultPillText;
        stage3D.setReplaceTargetIds?.([]);
      }
    };

    const onUp = (e: PointerEvent): void => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragPill.remove();
      stage3D.setReplaceTargetIds?.([]);

      const rect = stageViewport.getBoundingClientRect();
      const insideStage =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (insideStage) {
        const idx = findNearestCandidate(e.clientX, e.clientY);
        const cand = idx !== null ? candidates[idx] : undefined;
        if (
          cand &&
          (cand.valid ||
            (cand.replaceableObjectIds !== undefined && cand.replaceableObjectIds.length > 0))
        ) {
          commitPlacementFromCandidate(recipe, cand);
          return;
        }
        const stagePt = stage3D.projectPointerToStageMm(e.clientX, e.clientY);
        if (stagePt) {
          const fallback: SnapZoneCandidate = {
            zone: recipe.allowedZones[0] ?? 'mid-stage',
            xMm: stagePt.x,
            zMm: stagePt.z,
            valid: true,
            previewCenterWorldMm: { x: stagePt.x, y: 0, z: stagePt.z },
            previewSizeMm: {
              widthMm: recipe.nominalSizeMm.widthMm,
              depthMm: recipe.nominalSizeMm.depthMm,
              heightMm: recipe.nominalSizeMm.heightMm,
            },
          };
          commitPlacementFromCandidate(recipe, fallback);
          return;
        }
      }
      clearPendingPlacement();
      refreshAllUI();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function createDefaultTitlePlate(doc: FoldorioDocument): SceneCaption {
    const fallbackTitleEn = doc.title?.trim() || 'My Pop-Up World';
    const fallbackTitleDe = doc.titleDe?.trim() || doc.title?.trim() || 'Meine Pop-up-Welt';
    return {
      title: fallbackTitleEn.slice(0, SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS),
      titleDe: fallbackTitleDe.slice(0, SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS),
      placement: 'front-apron',
      style: 'ribbon',
      color: '#faf5e8',
      fontSizePt: DEFAULT_CAPTION_FONT_SIZE_PT,
    };
  }

  function handleAddOrSelectTitlePlate(): void {
    audio.playButtonClick();
    clearPendingPlacement();
    const doc = history.current();
    if (doc.caption) {
      selection = { kind: 'caption', id: SCENE_CAPTION_TARGET_ID };
      if (isCompactPortraitViewport()) {
        paletteCollapsed = true;
      }
      stage3D.setSelectedId(SCENE_CAPTION_TARGET_ID);
      syncActiveResizeBounds();
      refreshAllUI();
      selectionBar.focusCaptionTitleInput();
      return;
    }
    const nextCaption = createDefaultTitlePlate(doc);
    selection = { kind: 'caption', id: SCENE_CAPTION_TARGET_ID };
    if (isCompactPortraitViewport()) {
      paletteCollapsed = true;
    }
    commitDocument({ ...doc, caption: nextCaption }, { checkBudgetToasts: false });
    stage3D.pulsePlacement(SCENE_CAPTION_TARGET_ID);
    audio.playSnapPlace();
    selectionBar.focusCaptionTitleInput();
  }

  function handlePointerDragTitlePlate(startEvent: PointerEvent): void {
    clearPendingPlacement();
    const doc = history.current();
    const baseCaption = doc.caption ?? createDefaultTitlePlate(doc);
    const draftDoc: FoldorioDocument = doc.caption ? doc : { ...doc, caption: baseCaption };
    const draftSession = createDragSession(draftDoc, SCENE_CAPTION_TARGET_ID, CATALOG_BY_ID);
    if (!draftSession) {
      return;
    }

    const dragPill = el('div', 'f-drag-pill');
    dragPill.textContent = t(locale, 'captionAddPlateTitle');
    dragPill.style.left = `${startEvent.clientX}px`;
    dragPill.style.top = `${startEvent.clientY}px`;
    document.body.append(dragPill);

    let lastPreview: DragPreviewResult | null = null;

    const updateGhostFromPointer = (clientX: number, clientY: number): void => {
      const surfacePt = stage3D.projectPointerToStageSurface?.(clientX, clientY) ?? null;
      if (!surfacePt) {
        lastPreview = null;
        stage3D.setCaptionDropGhost?.(null);
        return;
      }
      const preview = previewDrag(draftSession, {
        x: surfacePt.xMm,
        z: surfacePt.yMm,
        captionPlacement: surfacePt.surface,
      });
      lastPreview = preview;
      stage3D.setCaptionDropGhost?.({
        placement: preview.captionPlacement ?? surfacePt.surface,
        xMm: preview.xMm,
        yMm: preview.zMm,
        widthMm: draftSession.footprintWidthMm,
        heightMm: draftSession.heightMm,
        overlapsGlueZone: preview.overlapsGlueZone,
      });
    };

    updateGhostFromPointer(startEvent.clientX, startEvent.clientY);

    const onMove = (e: PointerEvent): void => {
      dragPill.style.left = `${e.clientX}px`;
      dragPill.style.top = `${e.clientY}px`;
      updateGhostFromPointer(e.clientX, e.clientY);
    };

    const onUp = (e: PointerEvent): void => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragPill.remove();
      stage3D.setCaptionDropGhost?.(null);

      const rect = stageViewport.getBoundingClientRect();
      const insideStage =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (!insideStage) {
        return;
      }

      updateGhostFromPointer(e.clientX, e.clientY);
      stage3D.setCaptionDropGhost?.(null);

      const wasNew = !doc.caption;
      const placedCaption: SceneCaption = lastPreview
        ? {
            ...baseCaption,
            placement: lastPreview.captionPlacement ?? baseCaption.placement,
            xMm: lastPreview.xMm,
            yMm: lastPreview.zMm,
          }
        : baseCaption;

      selection = { kind: 'caption', id: SCENE_CAPTION_TARGET_ID };
      commitDocument({ ...doc, caption: placedCaption }, { checkBudgetToasts: false });
      stage3D.pulsePlacement(SCENE_CAPTION_TARGET_ID);
      audio.playSnapPlace();
      if (wasNew) {
        selectionBar.focusCaptionTitleInput();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  }

  function handlePatchCaption(patch: CaptionSelectionPatch): void {
    const doc = history.current();
    const existing = doc.caption;
    if (!existing) {
      return;
    }
    const nextTitleEn =
      patch.title !== undefined
        ? locale === 'en'
          ? patch.title
          : existing.title || patch.title
        : existing.title;
    const nextTitleDe =
      patch.title !== undefined
        ? locale === 'de'
          ? patch.title
          : existing.titleDe
        : existing.titleDe;
    const nextAuthorEn =
      patch.author !== undefined
        ? locale === 'en'
          ? patch.author || undefined
          : existing.author
        : existing.author;
    const nextAuthorDe =
      patch.author !== undefined
        ? locale === 'de'
          ? patch.author || undefined
          : existing.authorDe
        : existing.authorDe;
    const nextFontSizePt =
      patch.fontSizePt !== undefined
        ? Math.max(
            CAPTION_MIN_FONT_SIZE_PT,
            Math.min(CAPTION_MAX_FONT_SIZE_PT, Math.round(patch.fontSizePt * 2) / 2),
          )
        : existing.fontSizePt;

    const updated: SceneCaption = {
      ...existing,
      title: nextTitleEn,
      ...(nextTitleDe !== undefined ? { titleDe: nextTitleDe } : {}),
      ...(nextAuthorEn !== undefined ? { author: nextAuthorEn } : {}),
      ...(nextAuthorDe !== undefined ? { authorDe: nextAuthorDe } : {}),
      ...(patch.style !== undefined ? { style: patch.style } : {}),
      ...(patch.color !== undefined ? { color: patch.color } : {}),
      ...(nextFontSizePt !== undefined ? { fontSizePt: nextFontSizePt } : {}),
    };

    if (patch.style !== undefined || patch.color !== undefined || patch.fontSizePt !== undefined) {
      audio.playButtonClick();
    }
    commitDocument({ ...doc, caption: updated }, { checkBudgetToasts: false });
  }

  function handleMoveSelection(
    hit: StageSelectionHit,
    stagePointMm: { readonly x: number; readonly z: number },
    isFinal: boolean,
  ): void {
    const doc = history.current();
    let nextDoc: FoldorioDocument | null = null;

    if (hit.kind === 'object') {
      const obj = doc.objects.find((o) => o.id === hit.id);
      const recipe = obj ? resolveRecipeById(doc, obj.recipeId) : undefined;
      if (obj && recipe) {
        const res = solveSnapPlacement(doc, recipe, stagePointMm, CATALOG_BY_ID, {
          excludeObjectId: obj.id,
          scale: obj.scale,
          preferredZone: obj.zone,
        });
        if (res.valid && res.placedObject) {
          const moved: PlacedObject = {
            ...obj,
            xMm: res.placedObject.xMm,
            depthSlot: res.placedObject.depthSlot,
            zone: res.placedObject.zone,
            parentObjectId: res.placedObject.parentObjectId,
            parentSurface: res.placedObject.parentSurface,
          };
          nextDoc = {
            ...doc,
            objects: doc.objects.map((o) => (o.id === obj.id ? moved : o)),
          };
        }
      }
    } else if (hit.kind === 'standee') {
      const st = doc.standees.find((s) => s.id === hit.id);
      const recipe = st ? resolveRecipeById(doc, st.recipeId) : undefined;
      if (st && recipe) {
        const res = solveSnapPlacement(doc, recipe, stagePointMm, CATALOG_BY_ID, {
          excludeObjectId: st.id,
          scale: st.scale,
          preferredZone: 'floor-standee',
        });
        if (res.valid && res.standee) {
          const moved: StandeeCharacter = {
            ...st,
            stagePosMm: res.standee.stagePosMm,
          };
          nextDoc = {
            ...doc,
            standees: doc.standees.map((s) => (s.id === st.id ? moved : s)),
          };
        }
      }
    } else if (hit.kind === 'decal') {
      const dec = doc.decals.find((d) => d.id === hit.id);
      if (dec) {
        const halfW = doc.stage.widthMm / 2 - 12;
        const halfH = doc.stage.heightMm / 2 - 8;
        const clampedX = Math.max(-halfW, Math.min(halfW, stagePointMm.x));
        const clampedZ = Math.max(4, Math.min(halfH, stagePointMm.z));
        const moved: SurfaceDecal = {
          ...dec,
          posMm: { x: clampedX, y: clampedZ },
        };
        nextDoc = {
          ...doc,
          decals: doc.decals.map((d) => (d.id === dec.id ? moved : d)),
        };
      }
    }

    if (!nextDoc) {
      return;
    }

    if (isFinal) {
      commitDocument(nextDoc);
      audio.playSnapPlace();
    } else {
      recomputeFromDocument(nextDoc, { checkBudgetToasts: false, persist: false });
    }
  }

  // Selection mutations
  function applyPaletteToSelection(paletteOverride: PaletteOverride): void {
    if (!selection) {
      return;
    }
    audio.playButtonClick();
    const doc = history.current();
    if (selection.kind === 'object') {
      commitDocument({
        ...doc,
        objects: doc.objects.map((o) =>
          o.id === selection?.id ? { ...o, customColors: paletteOverride } : o,
        ),
      });
    } else if (selection.kind === 'standee') {
      commitDocument({
        ...doc,
        standees: doc.standees.map((s) =>
          s.id === selection?.id ? { ...s, customColors: paletteOverride } : s,
        ),
      });
    } else if (selection.kind === 'decal') {
      commitDocument({
        ...doc,
        decals: doc.decals.map((d) =>
          d.id === selection?.id ? { ...d, customColors: paletteOverride } : d,
        ),
      });
    }
  }

  function resetPaletteOnSelection(): void {
    if (!selection) {
      return;
    }
    audio.playButtonClick();
    const doc = history.current();
    if (selection.kind === 'object') {
      commitDocument(
        {
          ...doc,
          objects: doc.objects.map((o) =>
            o.id === selection?.id ? { ...o, customColors: undefined } : o,
          ),
        },
        { checkBudgetToasts: false },
      );
    } else if (selection.kind === 'standee') {
      commitDocument(
        {
          ...doc,
          standees: doc.standees.map((s) =>
            s.id === selection?.id ? { ...s, customColors: undefined } : s,
          ),
        },
        { checkBudgetToasts: false },
      );
    } else if (selection.kind === 'decal') {
      commitDocument(
        {
          ...doc,
          decals: doc.decals.map((d) =>
            d.id === selection?.id ? { ...d, customColors: undefined } : d,
          ),
        },
        { checkBudgetToasts: false },
      );
    }
  }

  function setStandeeBackgroundColor(hex: string): void {
    if (!selection || selection.kind !== 'standee') {
      return;
    }
    const normalized = hex.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      return;
    }
    const doc = history.current();
    const target = doc.standees.find((s) => s.id === selection?.id);
    if (!target || target.backgroundColor?.toLowerCase() === normalized.toLowerCase()) {
      return;
    }
    audio.playButtonClick();
    commitDocument(
      {
        ...doc,
        standees: doc.standees.map((s) =>
          s.id === selection?.id ? { ...s, backgroundColor: normalized } : s,
        ),
      },
      { checkBudgetToasts: false },
    );
  }

  function setSelectionScale(nextScale: number): void {
    if (!selection) {
      return;
    }
    const doc = history.current();
    const clamped = Math.max(0.5, Math.min(2.0, Math.round(nextScale * 100) / 100));
    commitDocument(
      applyResizeToDocument(doc, selection.id, {
        scale: clamped,
        scaleX: undefined,
        scaleY: undefined,
      }),
    );
  }

  function stepSelectionScale(deltaRatio: number): void {
    if (!selection) {
      return;
    }
    const doc = history.current();
    const bounds =
      activeResizeBounds && activeResizeBounds.objectId === selection.id
        ? activeResizeBounds
        : computeSafeResizeBounds(doc, selection.id, CATALOG_BY_ID);
    const limits = bounds
      ? craftProOpen
        ? bounds.pro
        : bounds.safe
      : { minScale: 0.78, maxScale: 1.4 };
    const currentEffective = bounds
      ? (bounds.current.scaleX + bounds.current.scaleY) * 0.5
      : 1.0;
    const isNonUniform = bounds
      ? Math.abs(bounds.current.scaleX - bounds.current.scaleY) > 0.015
      : false;
    const rawNext = Math.round((currentEffective + deltaRatio) * 100) / 100;
    const clamped = Math.max(
      limits.minScale,
      Math.min(limits.maxScale, rawNext),
    );
    const rounded = Math.round(clamped * 100) / 100;
    if (Math.abs(rounded - currentEffective) < 0.004 && !isNonUniform) {
      audio.playBumpWarning();
      return;
    }
    audio.playButtonClick();
    commitDocument(
      applyResizeToDocument(doc, selection.id, {
        scale: rounded,
        scaleX: undefined,
        scaleY: undefined,
      }),
    );
  }

  function resetSelectionScale(): void {
    if (!selection) {
      return;
    }
    const doc = history.current();
    audio.playButtonClick();
    commitDocument(
      applyResizeToDocument(doc, selection.id, {
        scale: 1,
        scaleX: undefined,
        scaleY: undefined,
      }),
    );
  }

  function flipSelection(): void {
    if (!selection) {
      return;
    }
    audio.playPaperFlip();
    const doc = history.current();
    if (selection.kind === 'object') {
      commitDocument({
        ...doc,
        objects: doc.objects.map((o) =>
          o.id === selection?.id ? { ...o, flipX: !o.flipX } : o,
        ),
      });
    } else if (selection.kind === 'standee') {
      commitDocument({
        ...doc,
        standees: doc.standees.map((s) =>
          s.id === selection?.id ? { ...s, yawDeg: (s.yawDeg + 180) % 360 } : s,
        ),
      });
    }
  }

  function duplicateSelection(): void {
    if (!selection) {
      return;
    }
    const doc = history.current();
    if (selection.kind === 'object') {
      const orig = doc.objects.find((o) => o.id === selection?.id);
      const recipe = orig ? resolveRecipeById(doc, orig.recipeId) : undefined;
      if (!orig || !recipe) {
        return;
      }
      const res = solveSnapPlacement(
        doc,
        recipe,
        { x: orig.xMm + 28, z: 24 },
        CATALOG_BY_ID,
        { scale: orig.scale, preferredZone: orig.zone },
      );
      if (res.valid && res.placedObject) {
        const clone: PlacedObject = {
          ...res.placedObject,
          id: uniqueId(orig.recipeId),
          customColors: orig.customColors,
          flipX: orig.flipX,
        };
        selection = { kind: 'object', id: clone.id };
        commitDocument({ ...doc, objects: [...doc.objects, clone] });
        stage3D.pulsePlacement(clone.id);
        audio.playSnapPlace();
      } else {
        audio.playBumpWarning();
        selectionBar.showToast(t(locale, 'warningNoValidSpot'), { tone: 'warn' });
      }
    } else if (selection.kind === 'standee') {
      const orig = doc.standees.find((s) => s.id === selection?.id);
      const recipe = orig ? resolveRecipeById(doc, orig.recipeId) : undefined;
      if (!orig || !recipe) {
        return;
      }
      const res = solveSnapPlacement(
        doc,
        recipe,
        { x: orig.stagePosMm.x + 26, z: orig.stagePosMm.z },
        CATALOG_BY_ID,
        { scale: orig.scale, preferredZone: 'floor-standee' },
      );
      if (res.valid && res.standee) {
        const clone: StandeeCharacter = {
          ...res.standee,
          id: uniqueId(orig.recipeId),
          customColors: orig.customColors,
          ...(orig.backgroundColor ? { backgroundColor: orig.backgroundColor } : {}),
        };
        selection = { kind: 'standee', id: clone.id };
        commitDocument({ ...doc, standees: [...doc.standees, clone] });
        stage3D.pulsePlacement(clone.id);
        audio.playSnapPlace();
      } else {
        audio.playBumpWarning();
        selectionBar.showToast(t(locale, 'warningNoValidSpot'), { tone: 'warn' });
      }
    } else {
      const orig = doc.decals.find((d) => d.id === selection?.id);
      if (!orig) {
        return;
      }
      const clone: SurfaceDecal = {
        ...orig,
        id: uniqueId(orig.recipeId),
        posMm: { x: orig.posMm.x + 12, y: orig.posMm.y },
      };
      selection = { kind: 'decal', id: clone.id };
      commitDocument({ ...doc, decals: [...doc.decals, clone] });
      audio.playSnapPlace();
    }
  }

  function deleteSelection(): void {
    if (!selection) {
      return;
    }
    audio.playButtonClick();
    const doc = history.current();
    const targetKind = selection.kind;
    const targetId = selection.id;
    selection = null;

    if (targetKind === 'caption') {
      const { caption: _removed, ...rest } = doc;
      commitDocument(rest, { checkBudgetToasts: false });
      return;
    }

    // Remove any mounted children if parent object deleted
    const nextObjects = doc.objects.filter(
      (o) => o.id !== targetId && o.parentObjectId !== targetId,
    );
    const nextStandees = doc.standees.filter((s) => s.id !== targetId);
    const nextDecals = doc.decals.filter((d) => d.id !== targetId);
    commitDocument({
      ...doc,
      objects: nextObjects,
      standees: nextStandees,
      decals: nextDecals,
    });
  }

  function handleAutoTidy(): void {
    audio.playSnapPlace();
    const tidied = autoTidyScene(history.current(), CATALOG_BY_ID);
    commitDocument(tidied, { checkBudgetToasts: false });
  }

  function handleUndo(): void {
    const prev = history.undo();
    if (!prev) {
      return;
    }
    audio.playButtonClick();
    selection = null;
    clearPendingPlacement();
    recomputeFromDocument(prev, { checkBudgetToasts: false, persist: true });
  }

  function handleRedo(): void {
    const next = history.redo();
    if (!next) {
      return;
    }
    audio.playButtonClick();
    selection = null;
    clearPendingPlacement();
    recomputeFromDocument(next, { checkBudgetToasts: false, persist: true });
  }

  function getSpreadHistory(spread: FoldorioDocument): DocumentHistory {
    const existing = spreadHistories.get(spread.id);
    if (existing) {
      return existing;
    }
    const created = createDocumentHistory(spread);
    spreadHistories.set(spread.id, created);
    return created;
  }

  function applyBookPrintPatch(patch: Partial<PrintOptions>): void {
    if (!book) {
      return;
    }
    book = {
      ...book,
      print: { ...book.print, ...patch },
      spreads: book.spreads.map((sp) => ({
        ...sp,
        print: { ...sp.print, ...patch },
      })),
    };
    bookBudget = computeBookBudget(book, CATALOG_BY_ID);
  }

  function loadBookIntoStudio(nextBook: FoldorioBookDocument, spreadIdx = 0): void {
    const clampedIdx = Math.max(0, Math.min(nextBook.spreads.length - 1, spreadIdx));
    book = nextBook;
    activeSpreadIndex = clampedIdx;
    bookBudget = computeBookBudget(nextBook, CATALOG_BY_ID);
    spreadHistories.clear();
    const activeSpread = nextBook.spreads[clampedIdx]!;
    history = getSpreadHistory(activeSpread);
    selection = null;
    clearPendingPlacement();
    angleDeg = activeSpread.defaultAngleDeg ?? 90;
    resetAmbienceForWorld(activeSpread.worldThemeId);
    stage3D.setBookContext?.({
      spreadIndex: clampedIdx,
      spreadCount: nextBook.spreads.length,
    });
    recomputeFromDocument(activeSpread, {
      checkBudgetToasts: false,
      persist: true,
      syncBook: false,
    });
    window.requestAnimationFrame(() => stage3D.resize());
  }

  function handleLaunchWinterBook(): void {
    audio.playPaperFlip();
    activeTab = 'build';
    const curr = history.current();
    const villageStarter = getStarterScene('winter-village');
    const arcticStarter = getStarterScene('arctic-cove');
    const sharedPrint: PrintOptions = {
      ...villageStarter.print,
      pageSize: curr.print.pageSize,
      colorMode: curr.print.colorMode,
      locale,
    };
    const spread1: FoldorioDocument = {
      ...villageStarter,
      print: { ...sharedPrint },
    };
    const spread2: FoldorioDocument = {
      ...arcticStarter,
      print: { ...sharedPrint },
    };
    const winterBook = createBookFromDocument(spread1, spread2, {
      title: t('en', 'winterBookTitle'),
      titleDe: t('de', 'winterBookTitle'),
      coverColor: '#cfe0ee',
    });
    loadBookIntoStudio(winterBook, 0);
  }

  function handleTurnIntoBook(): void {
    if (book) {
      return;
    }
    audio.playPaperFlip();
    const curr = history.current();
    const spread1: FoldorioDocument = {
      ...curr,
      id: curr.id || uniqueId('spread-1'),
    };
    const spread2 = createComplementarySpread([spread1], spread1, locale);
    const created = createBookFromDocument(spread1, spread2, {
      title: curr.caption?.title || curr.title || 'My Pop-Up Book',
      titleDe: curr.caption?.titleDe || curr.titleDe || 'Mein Pop-up-Buch',
      author: curr.caption?.author,
      authorDe: curr.caption?.authorDe,
      coverColor: curr.stage.outerCoverColor || '#e8d7be',
    });
    loadBookIntoStudio(created, 0);
  }

  function handleSelectBookSpread(nextIndex: number): void {
    if (!book || nextIndex < 0 || nextIndex >= book.spreads.length || nextIndex === activeSpreadIndex) {
      return;
    }
    const flipDirection: -1 | 1 = nextIndex > activeSpreadIndex ? 1 : -1;
    audio.playPaperFlip();
    activeSpreadIndex = nextIndex;
    const targetSpread = book.spreads[nextIndex]!;
    history = getSpreadHistory(targetSpread);
    selection = null;
    clearPendingPlacement();
    angleDeg = targetSpread.defaultAngleDeg ?? 90;
    stageMood = defaultMoodForWorld(targetSpread.worldThemeId);
    stage3D.setBookContext?.({
      spreadIndex: activeSpreadIndex,
      spreadCount: book.spreads.length,
      ...(activeTab === 'build' ? { flipDirection } : {}),
    });
    recomputeFromDocument(targetSpread, {
      checkBudgetToasts: false,
      persist: true,
      syncBook: false,
    });
  }

  function handleAddBookSpread(): void {
    if (!book || book.spreads.length >= BOOK_MAX_SPREADS) {
      return;
    }
    audio.playPaperFlip();
    const curr = history.current();
    const newSpread = createComplementarySpread(book.spreads, curr, locale);
    book = addSpreadToBook(book, newSpread);
    bookBudget = computeBookBudget(book, CATALOG_BY_ID);
    const nextIdx = book.spreads.length - 1;
    activeSpreadIndex = nextIdx;
    const added = book.spreads[nextIdx]!;
    history = getSpreadHistory(added);
    selection = null;
    clearPendingPlacement();
    angleDeg = added.defaultAngleDeg ?? 90;
    stageMood = defaultMoodForWorld(added.worldThemeId);
    stage3D.setBookContext?.({
      spreadIndex: activeSpreadIndex,
      spreadCount: book.spreads.length,
      flipDirection: 1,
    });
    recomputeFromDocument(added, {
      checkBudgetToasts: false,
      persist: true,
      syncBook: false,
    });
  }

  function handleDuplicateBookSpread(): void {
    if (!book || book.spreads.length >= BOOK_MAX_SPREADS) {
      return;
    }
    audio.playPaperFlip();
    const curr = history.current();
    const clone: FoldorioDocument = {
      ...curr,
      id: uniqueId('spread-copy'),
    };
    const insertIdx = activeSpreadIndex + 1;
    book = addSpreadToBook(book, clone, insertIdx);
    bookBudget = computeBookBudget(book, CATALOG_BY_ID);
    activeSpreadIndex = insertIdx;
    const inserted = book.spreads[insertIdx]!;
    history = getSpreadHistory(inserted);
    selection = null;
    clearPendingPlacement();
    stage3D.setBookContext?.({
      spreadIndex: activeSpreadIndex,
      spreadCount: book.spreads.length,
      flipDirection: 1,
    });
    recomputeFromDocument(inserted, {
      checkBudgetToasts: false,
      persist: true,
      syncBook: false,
    });
  }

  function handleDeleteBookSpread(targetIndex?: number): void {
    if (!book || book.spreads.length < 2) {
      return;
    }
    const deleteIdx =
      targetIndex !== undefined
        ? Math.max(0, Math.min(book.spreads.length - 1, targetIndex))
        : activeSpreadIndex;
    audio.playButtonClick();

    // Deleting down from 2 scenes to 1 exits Scene Set mode cleanly and keeps the remaining scene!
    if (book.spreads.length <= 2) {
      const remainingIdx = deleteIdx === 0 ? 1 : 0;
      const keepSpread = book.spreads[remainingIdx]!;
      book = null;
      activeSpreadIndex = 0;
      bookBudget = null;
      spreadHistories.clear();
      clearBookFromStorage();
      history = createDocumentHistory(keepSpread);
      selection = null;
      clearPendingPlacement();
      stageMood = defaultMoodForWorld(keepSpread.worldThemeId);
      stage3D.setBookContext?.(null);
      recomputeFromDocument(keepSpread, {
        checkBudgetToasts: false,
        persist: true,
        syncBook: false,
      });
      window.requestAnimationFrame(() => stage3D.resize());
      return;
    }

    const removedSpread = book.spreads[deleteIdx];
    if (removedSpread) {
      spreadHistories.delete(removedSpread.id);
    }
    book = removeSpreadFromBook(book, deleteIdx);
    bookBudget = computeBookBudget(book, CATALOG_BY_ID);
    activeSpreadIndex = Math.max(
      0,
      Math.min(book.spreads.length - 1, deleteIdx < activeSpreadIndex ? activeSpreadIndex - 1 : activeSpreadIndex),
    );
    const nextSpread = book.spreads[activeSpreadIndex]!;
    history = getSpreadHistory(nextSpread);
    selection = null;
    clearPendingPlacement();
    stageMood = defaultMoodForWorld(nextSpread.worldThemeId);
    stage3D.setBookContext?.({
      spreadIndex: activeSpreadIndex,
      spreadCount: book.spreads.length,
      flipDirection: -1,
    });
    recomputeFromDocument(nextSpread, {
      checkBudgetToasts: false,
      persist: true,
      syncBook: false,
    });
  }

  function handleMoveBookSpread(delta: -1 | 1): void {
    if (!book) {
      return;
    }
    const targetIdx = activeSpreadIndex + delta;
    if (targetIdx < 0 || targetIdx >= book.spreads.length) {
      return;
    }
    audio.playPaperFlip();
    book = reorderBookSpreads(book, activeSpreadIndex, targetIdx);
    bookBudget = computeBookBudget(book, CATALOG_BY_ID);
    activeSpreadIndex = targetIdx;
    stage3D.setBookContext?.({
      spreadIndex: activeSpreadIndex,
      spreadCount: book.spreads.length,
      flipDirection: delta,
    });
    saveBookToStorage(book, activeSpreadIndex);
    refreshAllUI();
  }

  function handleExitBookMode(): void {
    if (!book) {
      return;
    }
    audio.playButtonClick();
    const keepSpread = history.current();
    book = null;
    activeSpreadIndex = 0;
    bookBudget = null;
    spreadHistories.clear();
    clearBookFromStorage();
    history = createDocumentHistory(keepSpread);
    selection = null;
    clearPendingPlacement();
    stage3D.setBookContext?.(null);
    recomputeFromDocument(keepSpread, {
      checkBudgetToasts: false,
      persist: true,
      syncBook: false,
    });
    window.requestAnimationFrame(() => stage3D.resize());
  }

  function handleUpdateBookMeta(patch: {
    readonly title?: string;
    readonly author?: string;
    readonly coverColor?: string;
  }): void {
    if (!book) {
      return;
    }
    book = {
      ...book,
      ...(patch.title !== undefined
        ? locale === 'de'
          ? { titleDe: patch.title, title: book.title || patch.title }
          : { title: patch.title }
        : {}),
      ...(patch.author !== undefined
        ? locale === 'de'
          ? { authorDe: patch.author, author: book.author || patch.author }
          : { author: patch.author }
        : {}),
      ...(patch.coverColor !== undefined ? { coverColor: patch.coverColor } : {}),
    };
    saveBookToStorage(book, activeSpreadIndex);
    refreshAllUI();
  }

  function handleSaveBookJson(): void {
    if (!book) {
      return;
    }
    audio.playButtonClick();
    downloadBookJson(book);
    selectionBar.showToast(t(locale, 'bookSavedNotice'), { tone: 'info' });
  }

  async function handleDownloadBookPdf(
    includeCoverSheet: boolean,
    includeFoldGuide: boolean,
  ): Promise<void> {
    if (!book) {
      return;
    }
    audio.playButtonClick();
    const currentBook = book;
    const doc = history.current();
    const [previewImageDataUrl, bookPdfMod] = await Promise.all([
      ensurePrintPreviewSnapshot(),
      import('../core/export/bookPdf.ts'),
    ]);
    const res = bookPdfMod.exportBookPdf(currentBook, CATALOG_BY_ID, {
      ...getExportOptions(doc, locale),
      includeCoverSheet,
      includeFoldGuide,
      previewImageDataUrl,
    });
    const filename = `${sanitizeFilename(currentBook.title || currentBook.id, 'foldorio-book')}-popup-book.pdf`;
    downloadBinaryFile(res.pdfBytes, filename, 'application/pdf');
  }

  async function handleSaveToLibrary(): Promise<void> {
    audio.playButtonClick();
    const thumb = await captureStageSnapshotJpeg({
      width: 240,
      height: 160,
      quality: 0.72,
      forceAngle90: angleDeg < 25,
      grayscale: false,
      cleanFinishedView: true,
    });
    const entry = book
      ? createLibraryEntryFromBook(book, thumb, locale)
      : createLibraryEntryFromDocument(history.current(), thumb, locale);
    const res = await saveLibraryEntry(entry);
    savedLibrary = res.entries;
    refreshAllUI();
    selectionBar.showToast(
      res.trimmed ? t(locale, 'libraryStorageTightNotice') : t(locale, 'librarySavedNotice'),
      { tone: res.trimmed ? 'warn' : 'info' },
    );
  }

  function handleOpenLibraryEntry(entryId: string): void {
    const entry = savedLibrary.find((e) => e.id === entryId);
    if (!entry) {
      return;
    }
    const parsed = parseLibraryEntryPayload(entry);
    if (!parsed) {
      audio.playBumpWarning();
      selectionBar.showToast(t(locale, 'libraryOpenError'), { tone: 'error' });
      return;
    }
    const displayTitle = locale === 'de' && entry.titleDe ? entry.titleDe : entry.title;
    if (parsed.kind === 'book') {
      loadBookIntoStudio(parsed.book, 0);
      audio.playSnapPlace();
      selectionBar.showToast(t(locale, 'libraryOpenedNotice').replace('{title}', displayTitle), {
        tone: 'info',
      });
      return;
    }
    if (book) {
      book = null;
      activeSpreadIndex = 0;
      bookBudget = null;
      spreadHistories.clear();
      clearBookFromStorage();
      stage3D.setBookContext?.(null);
    }
    selection = null;
    clearPendingPlacement();
    angleDeg = parsed.document.defaultAngleDeg ?? 90;
    resetAmbienceForWorld(parsed.document.worldThemeId);
    commitDocument(parsed.document, { checkBudgetToasts: false });
    window.requestAnimationFrame(() => stage3D.resize());
    audio.playSnapPlace();
    selectionBar.showToast(t(locale, 'libraryOpenedNotice').replace('{title}', displayTitle), {
      tone: 'info',
    });
  }

  async function handleRenameLibraryEntry(entryId: string, nextTitle: string): Promise<void> {
    audio.playButtonClick();
    savedLibrary = await renameLibraryEntry(entryId, nextTitle, locale);
    refreshAllUI();
  }

  async function handleDuplicateLibraryEntry(entryId: string): Promise<void> {
    audio.playButtonClick();
    const res = await duplicateLibraryEntry(entryId, t(locale, 'libraryCopySuffix'));
    savedLibrary = res.entries;
    refreshAllUI();
    if (res.created) {
      selectionBar.showToast(t(locale, 'libraryDuplicatedNotice'), { tone: 'info' });
    }
  }

  async function handleDeleteLibraryEntry(entryId: string): Promise<void> {
    audio.playButtonClick();
    savedLibrary = await deleteLibraryEntry(entryId);
    refreshAllUI();
    selectionBar.showToast(t(locale, 'libraryDeletedNotice'), { tone: 'info' });
  }

  function handleSaveJson(): void {
    audio.playButtonClick();
    if (book) {
      downloadBookJson(book);
      selectionBar.showToast(t(locale, 'bookSavedNotice'), { tone: 'info' });
      return;
    }
    downloadDocumentJson(history.current());
    selectionBar.showToast(t(locale, 'fileSavedNotice'), { tone: 'info' });
  }

  function handleOpenJson(): void {
    audio.playButtonClick();
    fileInput.value = '';
    fileInput.click();
  }

  function handleExportWorkspaceBackup(): void {
    audio.playButtonClick();
    const activeDoc = history.current();
    const activeBook = book;
    const spreadIdx = activeSpreadIndex;
    void downloadWorkspaceBackup(activeDoc, activeBook, spreadIdx).then(({ libraryCount }) => {
      selectionBar.showToast(
        t(locale, 'backupExportedToast').replace('{count}', String(libraryCount)),
        { tone: 'info' },
      );
    });
  }

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) {
      return;
    }
    void readAndParseAnyFile(file).then((result) => {
      if (!result.ok) {
        audio.playBumpWarning();
        selectionBar.showToast(
          result.isBackupFile
            ? t(locale, 'backupImportError')
            : result.isBookFile
              ? t(locale, 'bookImportError')
              : t(locale, 'fileImportError'),
          { tone: 'error' },
        );
        return;
      }
      if (result.kind === 'backup') {
        void mergeWorkspaceBackupIntoLibrary(result.backup).then((merged) => {
          savedLibrary = merged.entries;
          if (merged.activeBook && merged.activeBook.spreads.length >= BOOK_MIN_SPREADS) {
            loadBookIntoStudio(merged.activeBook, merged.activeSpreadIndex ?? 0);
          } else if (merged.activeDocument) {
            if (book) {
              book = null;
              activeSpreadIndex = 0;
              bookBudget = null;
              spreadHistories.clear();
              clearBookFromStorage();
              stage3D.setBookContext?.(null);
            }
            selection = null;
            clearPendingPlacement();
            angleDeg = merged.activeDocument.defaultAngleDeg ?? 90;
            resetAmbienceForWorld(merged.activeDocument.worldThemeId);
            commitDocument(merged.activeDocument, { checkBudgetToasts: false });
          } else {
            refreshAllUI();
          }
          audio.playSnapPlace();
          selectionBar.showToast(
            t(locale, 'backupImportedToast').replace(
              '{count}',
              String(merged.importedLibraryCount),
            ),
            { tone: 'info' },
          );
        });
        return;
      }
      if (result.kind === 'book') {
        loadBookIntoStudio(result.book, 0);
        audio.playSnapPlace();
        return;
      }
      // Single-spread document loaded: exit book mode cleanly if active
      if (book) {
        book = null;
        activeSpreadIndex = 0;
        bookBudget = null;
        spreadHistories.clear();
        clearBookFromStorage();
        stage3D.setBookContext?.(null);
      }
      selection = null;
      clearPendingPlacement();
      angleDeg = result.document.defaultAngleDeg ?? 90;
      resetAmbienceForWorld(result.document.worldThemeId);
      commitDocument(result.document, { checkBudgetToasts: false });
      window.requestAnimationFrame(() => stage3D.resize());
      audio.playSnapPlace();
    });
  });

  function handleCreateCustomAsset(asset: CustomAssetSpec): void {
    const doc = history.current();
    const docWithAsset: FoldorioDocument = {
      ...doc,
      customAssets: [...(doc.customAssets ?? []), asset],
    };
    const recipe = customAssetToRecipe(asset);
    const preferredZone = asset.targetPrimitive === 'standee' ? 'floor-standee' : 'mid-stage';
    const res = solveSnapPlacement(
      docWithAsset,
      recipe,
      { x: 0, z: asset.targetPrimitive === 'standee' ? 28 : 24 },
      CATALOG_BY_ID,
      { preferredZone },
    );

    clearPendingPlacement();
    if (res.valid && res.standee) {
      const placed: StandeeCharacter = { ...res.standee, source: 'custom' };
      selection = { kind: 'standee', id: placed.id };
      commitDocument({
        ...docWithAsset,
        standees: [...docWithAsset.standees, placed],
      });
      stage3D.pulsePlacement(placed.id);
      audio.playSnapPlace();
      return;
    }

    if (res.valid && res.placedObject) {
      const placed: PlacedObject = { ...res.placedObject, source: 'custom' };
      selection = { kind: 'object', id: placed.id };
      commitDocument({
        ...docWithAsset,
        objects: [...docWithAsset.objects, placed],
      });
      stage3D.pulsePlacement(placed.id);
      audio.playSnapPlace();
      return;
    }

    // Save asset in shelf even if stage is full
    commitDocument(docWithAsset, { checkBudgetToasts: false });
    audio.playBumpWarning();
    selectionBar.showToast(t(locale, 'warningNoValidSpot'), { tone: 'warn' });
  }

  function handleDeleteCustomAsset(assetId: string): void {
    audio.playButtonClick();
    const doc = history.current();
    if (pendingRecipeId === assetId) {
      clearPendingPlacement();
    }
    const nextAssets = (doc.customAssets ?? []).filter((a) => a.id !== assetId);
    const nextObjects = doc.objects.filter((o) => o.recipeId !== assetId);
    const nextStandees = doc.standees.filter((s) => s.recipeId !== assetId);
    if (
      selection &&
      selection.kind !== 'caption' &&
      !nextObjects.some((o) => o.id === selection?.id) &&
      !nextStandees.some((s) => s.id === selection?.id) &&
      !doc.decals.some((d) => d.id === selection?.id)
    ) {
      selection = null;
    }
    commitDocument({
      ...doc,
      customAssets: nextAssets,
      objects: nextObjects,
      standees: nextStandees,
    });
  }

  // On-demand dynamically imported modals (Wave 7 bundle code-splitting)
  let drawModalInstance: DrawCutoutModalComponent | null = null;
  let drawModalPromise: Promise<DrawCutoutModalComponent> | null = null;
  function getDrawModal(): Promise<DrawCutoutModalComponent> {
    if (!drawModalPromise) {
      drawModalPromise = import('./ui/drawCutoutModal.ts')
        .then(({ createDrawCutoutModal }) => {
          const modal = createDrawCutoutModal({ onSubmit: handleCreateCustomAsset });
          drawModalInstance = modal;
          shell.append(modal.root);
          return modal;
        })
        .catch((err) => {
          drawModalPromise = null;
          throw err;
        });
    }
    return drawModalPromise;
  }

  let photoModalInstance: PhotoCutoutModalComponent | null = null;
  let photoModalPromise: Promise<PhotoCutoutModalComponent> | null = null;
  function getPhotoModal(): Promise<PhotoCutoutModalComponent> {
    if (!photoModalPromise) {
      photoModalPromise = import('./ui/photoCutoutModal.ts')
        .then(({ createPhotoCutoutModal }) => {
          const modal = createPhotoCutoutModal({ onSubmit: handleCreateCustomAsset });
          photoModalInstance = modal;
          shell.append(modal.root);
          return modal;
        })
        .catch((err) => {
          photoModalPromise = null;
          throw err;
        });
    }
    return photoModalPromise;
  }

  let batchModalInstance: BatchPrintModalComponent | null = null;
  let batchModalPromise: Promise<BatchPrintModalComponent> | null = null;
  function getBatchModal(): Promise<BatchPrintModalComponent> {
    if (!batchModalPromise) {
      batchModalPromise = import('./ui/batchPrintModal.ts')
        .then(({ createBatchPrintModal }) => {
          const modal = createBatchPrintModal({
            onDownloaded() {
              audio.playSnapPlace();
            },
          });
          batchModalInstance = modal;
          shell.append(modal.root);
          return modal;
        })
        .catch((err) => {
          batchModalPromise = null;
          throw err;
        });
    }
    return batchModalPromise;
  }

  let shareModalInstance: ShareModalComponent | null = null;
  let shareModalPromise: Promise<ShareModalComponent> | null = null;
  let aboutModalInstance: AboutModalComponent | null = null;
  let aboutModalPromise: Promise<AboutModalComponent> | null = null;

  function applyLocale(nextLocale: LocaleId): void {
    if (locale === nextLocale) {
      return;
    }
    audio.playButtonClick();
    locale = nextLocale;
    saveLocaleToStorage(locale);
    document.documentElement.lang = locale;
    if (book) {
      applyBookPrintPatch({ locale });
    }
    const doc = history.current();
    const synced: FoldorioDocument = {
      ...doc,
      print: { ...doc.print, locale },
    };
    history.push(synced);
    recomputeFromDocument(synced, { checkBudgetToasts: false, persist: true });
  }

  function getAboutModal(): Promise<AboutModalComponent> {
    if (aboutModalInstance) {
      return Promise.resolve(aboutModalInstance);
    }
    if (!aboutModalPromise) {
      aboutModalPromise = import('./ui/aboutModal.ts').then(({ createAboutModal }) => {
        const modal = createAboutModal({
          onSelectLocale: applyLocale,
          onTriggerInstall: triggerInstallHelper,
          onExportBackup: handleExportWorkspaceBackup,
          onImportBackup: handleOpenJson,
          onClose() {
            audio.playButtonClick();
          },
        });
        aboutModalInstance = modal;
        shell.append(modal.root);
        return modal;
      });
    }
    return aboutModalPromise;
  }
  function getShareModal(): Promise<ShareModalComponent> {
    if (!shareModalPromise) {
      shareModalPromise = import('./ui/shareModal.ts')
        .then(({ createShareModal }) => {
          const modal = createShareModal({
            onCopied() {
              audio.playButtonClick();
            },
          });
          shareModalInstance = modal;
          shell.append(modal.root);
          return modal;
        })
        .catch((err) => {
          shareModalPromise = null;
          throw err;
        });
    }
    return shareModalPromise;
  }

  const bookSpreadBar = createBookSpreadBar({
    onSelectSpread: handleSelectBookSpread,
    onAddSpread: handleAddBookSpread,
    onDuplicateSpread: handleDuplicateBookSpread,
    onDeleteSpread: handleDeleteBookSpread,
    onMoveLeft: () => handleMoveBookSpread(-1),
    onMoveRight: () => handleMoveBookSpread(1),
    onExitBook: handleExitBookMode,
  });

  const pwaHelper = createPwaHelper({
    onInstallChromium() {
      void pwaController.promptInstall();
    },
    onDismissInstall() {
      pwaController.dismissInstallHelper();
    },
    onRefreshUpdate() {
      pwaController.applyServiceWorkerUpdate();
    },
    onDismissUpdate() {
      pwaController.dismissUpdateNotification();
    },
  });

  function triggerInstallHelper(): void {
    audio.playButtonClick();
    const status = pwaController.getStatus();
    if (status.mode === 'chromium-prompt') {
      void pwaController.promptInstall();
      return;
    }
    if (status.mode === 'ios-safari' || status.mode === 'in-app') {
      pwaHelper.openGuide(status, locale);
    }
  }

  pwaController.subscribe((nextStatus) => {
    pwaStatus = nextStatus;
    refreshAllUI();
  });

  // Create UI Components
  const topBar = createTopBar({
    onSelectTab(tab) {
      audio.playButtonClick();
      if (tab === 'print') {
        clearPendingPlacement();
        // Clear any prior world snapshot before capturing fresh 3D 90° reference
        printPreviewDataUrl = null;
        pendingPrintPreviewPromise = null;
        void refreshPrintPreviewSnapshot();
      }
      activeTab = tab;
      syncStageAmbience();
      refreshAllUI();
      if (tab === 'build') {
        window.requestAnimationFrame(() => stage3D.resize());
      }
    },
    onOpenWorlds() {
      audio.playButtonClick();
      activeTab = 'build';
      paletteTab = 'worlds';
      paletteCollapsed = false;
      syncStageAmbience();
      refreshAllUI();
      window.requestAnimationFrame(() => stage3D.resize());
    },
    onOpenShare() {
      audio.playButtonClick();
      const doc = history.current();
      const loc = locale;
      void getShareModal().then((modal) => modal.open(doc, loc));
    },
    onUndo: handleUndo,
    onRedo: handleRedo,
    onToggleMute() {
      muted = !muted;
      audio.setMuted(muted);
      saveMutedToStorage(muted);
      if (!muted) {
        audio.playButtonClick();
      }
      refreshAllUI();
    },
    onToggleFullscreen() {
      if (!fullscreenSupported) {
        return;
      }
      audio.playButtonClick();
      if (document.fullscreenElement) {
        void document.exitFullscreen?.().catch(() => {
          // Ignore fullscreen exit rejections
        });
      } else {
        void document.documentElement.requestFullscreen?.().catch(() => {
          // Ignore fullscreen entry rejections in restricted embeds
        });
      }
    },
    onTriggerInstall: triggerInstallHelper,
    onToggleLocale() {
      applyLocale(locale === 'en' ? 'de' : 'en');
    },
    onOpenAbout() {
      audio.playButtonClick();
      const loc = locale;
      const status = pwaController.getStatus();
      void getAboutModal().then((modal) => modal.open(loc, status));
    },
    onToggleCraftPro() {
      audio.playButtonClick();
      craftProOpen = !craftProOpen;
      syncActiveResizeBounds();
      refreshAllUI();
      window.requestAnimationFrame(() => stage3D.resize());
    },
    onSaveJson: handleSaveJson,
    onOpenJson: handleOpenJson,
    onAutoTidy: handleAutoTidy,
  });

  const palette = createPalette({
    onSelectPaletteTab(tab) {
      audio.playButtonClick();
      paletteTab = tab;
      if (paletteCollapsed) {
        paletteCollapsed = false;
        window.requestAnimationFrame(() => stage3D.resize());
      }
      refreshAllUI();
    },
    onToggleCollapse() {
      audio.playButtonClick();
      paletteCollapsed = !paletteCollapsed;
      refreshAllUI();
      window.requestAnimationFrame(() => stage3D.resize());
    },
    onSelectWorld(world) {
      audio.playPaperFlip();
      selection = null;
      clearPendingPlacement();
      const curr = history.current();
      const baseDoc: FoldorioDocument =
        world === 'blank'
          ? createBlankStageDocument({
              preset: curr.stage.preset === 'standard' ? 'standard' : 'classroom-1sheet',
              paperStockId: curr.stage.paperStockId,
              pageSize: curr.print.pageSize,
              locale,
            })
          : {
              ...getStarterScene(world),
              print: {
                ...getStarterScene(world).print,
                pageSize: curr.print.pageSize,
                colorMode: curr.print.colorMode,
                locale,
              },
            };
      // Preserve synced stage dimensions/paper stock & spread ID when in Book Mode
      const nextDoc: FoldorioDocument = book
        ? {
            ...baseDoc,
            id: curr.id,
            stage: {
              ...baseDoc.stage,
              preset: curr.stage.preset,
              widthMm: curr.stage.widthMm,
              heightMm: curr.stage.heightMm,
              paperStockId: curr.stage.paperStockId,
              edgeMarginMm: curr.stage.edgeMarginMm,
            },
            print: { ...curr.print, locale },
          }
        : baseDoc;
      angleDeg = nextDoc.defaultAngleDeg ?? 90;
      resetAmbienceForWorld(nextDoc.worldThemeId);
      if (isCompactPortraitViewport()) {
        paletteCollapsed = true;
      }
      commitDocument(nextDoc, { checkBudgetToasts: false });
    },
    onSelectStageSize(preset: Exclude<StagePresetId, 'custom'>) {
      audio.playButtonClick();
      const spec = STAGE_PRESETS[preset];
      const stagePatch = {
        preset,
        widthMm: spec.widthMm,
        heightMm: spec.heightMm,
        edgeMarginMm: spec.edgeMarginMm,
      };
      if (book) {
        const synced = syncBookSpreadsStage(book, stagePatch);
        book = {
          ...synced,
          spreads: synced.spreads.map((sp) => autoTidyScene(sp, CATALOG_BY_ID)),
        };
        bookBudget = computeBookBudget(book, CATALOG_BY_ID);
        spreadHistories.clear();
        const syncedSpread = book.spreads[activeSpreadIndex]!;
        history = getSpreadHistory(syncedSpread);
        recomputeFromDocument(syncedSpread, {
          checkBudgetToasts: true,
          persist: true,
          syncBook: false,
        });
        return;
      }
      const doc = history.current();
      const resizedDoc: FoldorioDocument = {
        ...doc,
        stage: {
          ...doc.stage,
          ...stagePatch,
        },
      };
      commitDocument(autoTidyScene(resizedDoc, CATALOG_BY_ID));
    },
    onPickRecipe: pickRecipeForTap,
    onPointerDragRecipe: startPointerDragRecipe,
    onAddOrSelectTitlePlate: handleAddOrSelectTitlePlate,
    onPointerDragTitlePlate: handlePointerDragTitlePlate,
    onSaveJson: handleSaveJson,
    onOpenJson: handleOpenJson,
    onTurnIntoBook: handleTurnIntoBook,
    onLaunchWinterBook: handleLaunchWinterBook,
    onUpdateBookMeta: handleUpdateBookMeta,
    onSaveBookJson: handleSaveBookJson,
    onOpenBookJson: handleOpenJson,
    onOpenDrawCutout(defaultTarget: CustomTargetPrimitive) {
      audio.playButtonClick();
      const loc = locale;
      void getDrawModal().then((modal) => modal.open(loc, defaultTarget));
    },
    onOpenPhotoCutout(defaultTarget: CustomTargetPrimitive) {
      audio.playButtonClick();
      const loc = locale;
      void getPhotoModal().then((modal) => modal.open(loc, defaultTarget));
    },
    onDeleteCustomAsset: handleDeleteCustomAsset,
    onSaveToLibrary() {
      void handleSaveToLibrary();
    },
    onOpenLibraryEntry: handleOpenLibraryEntry,
    onRenameLibraryEntry(entryId: string, nextTitle: string) {
      void handleRenameLibraryEntry(entryId, nextTitle);
    },
    onDuplicateLibraryEntry(entryId: string) {
      void handleDuplicateLibraryEntry(entryId);
    },
    onDeleteLibraryEntry(entryId: string) {
      void handleDeleteLibraryEntry(entryId);
    },
    onExportBackup: handleExportWorkspaceBackup,
    onImportBackup: handleOpenJson,
  });

  const foldBar = createFoldBar({
    onAngleChange(nextDeg, fromScrub) {
      cancelFoldTest();
      setAngleDeg(nextDeg, fromScrub);
    },
    onRunFoldTest: runFoldTest,
    onDismissNudge() {
      if (foldNudgeVisible) {
        foldNudgeVisible = false;
        saveNudgeDismissed();
        foldBar.update(getState());
      }
    },
    onSelectCamera(preset) {
      audio.playButtonClick();
      cameraPreset = preset;
      stage3D.setCameraPreset(preset);
      foldBar.update(getState());
    },
    onCycleStageMood() {
      const idx = STAGE_MOOD_CYCLE.indexOf(stageMood);
      stageMood = STAGE_MOOD_CYCLE[(idx + 1) % STAGE_MOOD_CYCLE.length] ?? 'morning';
      audio.playButtonClick();
      syncStageAmbience();
      foldBar.update(getState());
    },
    onToggleSnow() {
      const nextSnow = !snowfallEnabled;
      snowUserOverride = nextSnow;
      snowfallEnabled = nextSnow;
      if (audio.playSnowToggle) {
        audio.playSnowToggle();
      } else {
        audio.playButtonClick();
      }
      syncStageAmbience();
      foldBar.update(getState());
    },
    onOpenAddDrawer() {
      audio.playButtonClick();
      selection = null;
      stage3D.setSelectedId(null);
      syncActiveResizeBounds();
      if (paletteTab === 'worlds') {
        paletteTab = 'buildings';
      }
      paletteCollapsed = false;
      refreshAllUI();
      window.requestAnimationFrame(() => stage3D.resize());
    },
  });

  const selectionBar = createSelectionBar({
    onApplyPalette: applyPaletteToSelection,
    onResetPalette: resetPaletteOnSelection,
    onSetStandeeBackgroundColor: setStandeeBackgroundColor,
    onPatchCaption: handlePatchCaption,
    onStepScale: stepSelectionScale,
    onResetScale: resetSelectionScale,
    onFlip: flipSelection,
    onDuplicate: duplicateSelection,
    onDelete: deleteSelection,
    onDeselect() {
      audio.playButtonClick();
      selection = null;
      stage3D.setSelectedId(null);
      syncActiveResizeBounds();
      refreshAllUI();
    },
    onAutoTidy: handleAutoTidy,
    onUndoFromToast: handleUndo,
  });

  const printView = createPrintView({
    onSetColorMode(colorMode: PrintColorMode) {
      audio.playButtonClick();
      if (book) {
        applyBookPrintPatch({ colorMode });
      }
      const doc = history.current();
      commitDocument(
        {
          ...doc,
          print: { ...doc.print, colorMode },
        },
        { checkBudgetToasts: false },
      );
    },
    onSetPageSize(pageSize: PageSizeId) {
      audio.playButtonClick();
      if (book) {
        applyBookPrintPatch({ pageSize });
      }
      const doc = history.current();
      commitDocument({
        ...doc,
        print: { ...doc.print, pageSize },
      });
    },
    onSetPaperStock(paperStockId: PaperStockId) {
      audio.playButtonClick();
      if (book) {
        book = syncBookSpreadsStage(book, { paperStockId });
        bookBudget = computeBookBudget(book, CATALOG_BY_ID);
        spreadHistories.clear();
        const syncedSpread = book.spreads[activeSpreadIndex]!;
        history = getSpreadHistory(syncedSpread);
        recomputeFromDocument(syncedSpread, {
          checkBudgetToasts: true,
          persist: true,
          syncBook: false,
        });
        return;
      }
      const doc = history.current();
      commitDocument({
        ...doc,
        stage: { ...doc.stage, paperStockId },
      });
    },
    onToggleAttributionFooter(enabled: boolean) {
      audio.playButtonClick();
      if (book) {
        applyBookPrintPatch({ includeAttributionFooter: enabled });
      }
      const doc = history.current();
      commitDocument(
        {
          ...doc,
          print: { ...doc.print, includeAttributionFooter: enabled },
        },
        { checkBudgetToasts: false },
      );
    },
    onDownloadPdf(sheetSelection: PrintSheetSelection) {
      const currentCompiled = compiled;
      const currentFlatNet = flatNet;
      if (
        sheetSelection === 'fold-guide-only' &&
        !currentFlatNet.pieces.some((p) => p.kind !== 'stage-base')
      ) {
        audio.playBumpWarning();
        return;
      }
      audio.playButtonClick();
      const doc = history.current();
      const opts = getExportOptions(doc, locale);
      void Promise.all([
        ensurePrintPreviewSnapshot(),
        import('../core/export/pdf.ts'),
      ]).then(([previewImageDataUrl, pdfMod]) => {
        const bytes = pdfMod.exportPrintablePdf(currentCompiled, currentFlatNet, {
          ...opts,
          sheetSelection,
          previewImageDataUrl,
        });
        const colorSuffix = doc.print.colorMode === 'coloring-page' ? '-coloring' : '';
        const selectionSuffix =
          sheetSelection === 'fold-guide-only'
            ? '-fold-guide'
            : sheetSelection === 'cutouts-only'
              ? `${colorSuffix}-cutouts`
              : colorSuffix;
        const filename = `${sanitizeFilename(doc.title || doc.id)}${selectionSuffix}.pdf`;
        downloadBinaryFile(bytes, filename, 'application/pdf');
      });
    },
    onDownloadBookPdf(includeCoverSheet: boolean, includeFoldGuide: boolean) {
      void handleDownloadBookPdf(includeCoverSheet, includeFoldGuide);
    },
    onPrintNow(_sheetSelection: PrintSheetSelection) {
      audio.playButtonClick();
      window.print();
    },
    onOpenBatchModal() {
      audio.playButtonClick();
      const doc = history.current();
      const currentBudget = budget;
      const loc = locale;
      const initialPreviewUrl = printPreviewDataUrl ?? undefined;
      void getBatchModal().then((modal) => {
        modal.open(doc, currentBudget, loc, initialPreviewUrl);
        if (!initialPreviewUrl) {
          void ensurePrintPreviewSnapshot().then((url) => {
            if (url && modal.isOpen()) {
              modal.setPreviewImageDataUrl(url);
            }
          });
        }
      });
    },
    onSelectBookSpread: handleSelectBookSpread,
  });

  const craftPro = createCraftProDrawer({
    onClose() {
      audio.playButtonClick();
      craftProOpen = false;
      syncActiveResizeBounds();
      refreshAllUI();
      window.requestAnimationFrame(() => stage3D.resize());
    },
    onPatchOverrides(objectId: string, patch: Partial<CraftProMechanismOverrides>) {
      const doc = history.current();
      commitDocument({
        ...doc,
        objects: doc.objects.map((o) =>
          o.id === objectId
            ? {
                ...o,
                mechanismOverrides: {
                  ...o.mechanismOverrides,
                  ...patch,
                },
              }
            : o,
        ),
      });
    },
    onSetProScale(scale: number) {
      const bounds =
        selection && activeResizeBounds && activeResizeBounds.objectId === selection.id
          ? activeResizeBounds
          : null;
      const minS = bounds ? bounds.pro.minScale : 0.5;
      const maxS = bounds ? bounds.pro.maxScale : 2.0;
      setSelectionScale(Math.max(minS, Math.min(maxS, scale)));
    },
    onSnapSafe(objectId: string) {
      audio.playSnapPlace();
      const next = snapSafeCraftProOverrides(history.current(), objectId, CATALOG_BY_ID);
      commitDocument(next, { checkBudgetToasts: false });
    },
    onToggleOverlay(key, enabled) {
      audio.playButtonClick();
      debugOverlays = { ...debugOverlays, [key]: enabled };
      stage3D.setDebugOverlays(debugOverlays);
      craftPro.update(getState());
    },
    onSetFoldGuideStyle(foldGuideStyle: FoldGuideStyle) {
      audio.playButtonClick();
      if (book) {
        applyBookPrintPatch({ foldGuideStyle });
      }
      const doc = history.current();
      commitDocument(
        {
          ...doc,
          print: { ...doc.print, foldGuideStyle },
        },
        { checkBudgetToasts: false },
      );
    },
    onSetPaperStock(paperStockId: PaperStockId) {
      audio.playButtonClick();
      if (book) {
        book = syncBookSpreadsStage(book, { paperStockId });
        bookBudget = computeBookBudget(book, CATALOG_BY_ID);
        spreadHistories.clear();
        const syncedSpread = book.spreads[activeSpreadIndex]!;
        history = getSpreadHistory(syncedSpread);
        recomputeFromDocument(syncedSpread, {
          checkBudgetToasts: true,
          persist: true,
          syncBook: false,
        });
        return;
      }
      const doc = history.current();
      commitDocument({
        ...doc,
        stage: { ...doc.stage, paperStockId },
      });
    },
    onToggleCopierMargin(enabled: boolean) {
      audio.playButtonClick();
      const doc = history.current();
      const marginMm = enabled
        ? SCISSORS_SAFE_CONSTANTS.COPIER_SAFE_MARGIN_MM
        : SCISSORS_SAFE_CONSTANTS.DEFAULT_MARGIN_MM;
      if (book) {
        applyBookPrintPatch({ marginMm });
      }
      commitDocument({
        ...doc,
        print: { ...doc.print, marginMm },
      });
    },
    onDownloadCricutSvg() {
      audio.playButtonClick();
      const doc = history.current();
      const currentCompiled = compiled;
      const currentFlatNet = flatNet;
      const opts = getExportOptions(doc, locale);
      void import('../core/export/svg.ts').then(({ exportCricutSvgPages }) => {
        const pages = exportCricutSvgPages(currentCompiled, currentFlatNet, opts);
        const first = pages[0];
        if (!first) {
          return;
        }
        downloadTextFile(first.svg, first.filename, 'image/svg+xml;charset=utf-8');
      });
    },
    onDownloadCricutZip() {
      audio.playButtonClick();
      const doc = history.current();
      const currentCompiled = compiled;
      const currentFlatNet = flatNet;
      const opts = getExportOptions(doc, locale);
      void import('../core/export/zip.ts').then(({ exportCricutZipBundle }) => {
        const zipBytes = exportCricutZipBundle(currentCompiled, currentFlatNet, opts);
        const filename = `${sanitizeFilename(doc.title || doc.id)}-cricut-96dpi.zip`;
        downloadBinaryFile(zipBytes, filename, 'application/zip');
      });
    },
  });

  // Assemble DOM tree before mounting WebGL2 renderer so container has real layout dimensions
  const stageTopHud = el('div', 'f-stage-top-hud');
  stageTopHud.append(stagePendingBanner, selectionBar.pillRoot, selectionBar.warningRoot);
  stageHost.append(
    stageViewport,
    liveResizeChip,
    placementChip,
    foldBar.viewControlRoot,
    stageTopHud,
    foldBar.root,
  );
  stageArea.append(bookSpreadBar.root, stageHost);
  buildView.append(palette.root, stageArea);
  workspace.append(buildView, printView.root, craftPro.backdropRoot, craftPro.root);
  shell.append(
    topBar.root,
    workspace,
    selectionBar.toastRoot,
    pwaHelper.updateToast,
    pwaHelper.guideDialog,
    fileInput,
  );
  mount.append(shell);

  // Initialize Three.js WebGL2 Stage Controller
  const stage3D: Stage3DController = createStage3D({
    container: stageViewport,
    callbacks: {
      onSelect(hit) {
        if (pendingRecipeId) {
          // Clicking empty stage while picking does not select
          return;
        }
        if (hit?.kind === 'caption') {
          selection = { kind: 'caption', id: SCENE_CAPTION_TARGET_ID };
          if (isCompactPortraitViewport()) {
            paletteCollapsed = true;
          }
          audio.playButtonClick();
          stage3D.setSelectedId(SCENE_CAPTION_TARGET_ID);
          syncActiveResizeBounds();
          selectionBar.update(getState());
          foldBar.update(getState());
          palette.update(getState());
          craftPro.update(getState());
          syncCameraFraming();
          return;
        }
        if (!hit || hit.kind === 'stage') {
          selection = null;
          // Tapping the visible 3D stage above an open mobile Add Sheet dismisses the sheet intuitively
          if (isCompactPortraitViewport() && !paletteCollapsed) {
            paletteCollapsed = true;
          }
        } else {
          selection = { kind: hit.kind, id: hit.id };
          if (isCompactPortraitViewport()) {
            paletteCollapsed = true;
          }
          audio.playButtonClick();
        }
        stage3D.setSelectedId(selection?.id ?? null);
        syncActiveResizeBounds();
        selectionBar.update(getState());
        foldBar.update(getState());
        palette.update(getState());
        craftPro.update(getState());
        syncCameraFraming();
      },
      onHoverZone(candidate) {
        if (!pendingRecipeId) {
          hidePlacementChip();
          return;
        }
        updatePlacementChip(candidate);
      },
      onCommitZone(candidate) {
        if (!pendingRecipeId) {
          return;
        }
        const recipe = resolveRecipeById(history.current(), pendingRecipeId);
        if (!recipe) {
          return;
        }
        commitPlacementFromCandidate(recipe, candidate);
      },
      onMoveSelection(hit, stagePointMm, isFinal) {
        handleMoveSelection(hit, stagePointMm, isFinal);
      },
      onDragStart(hit) {
        if (pendingRecipeId) {
          return null;
        }
        if (
          hit.kind !== 'object' &&
          hit.kind !== 'standee' &&
          hit.kind !== 'decal' &&
          hit.kind !== 'caption'
        ) {
          return null;
        }
        activeDragSession = createDragSession(history.current(), hit.id, CATALOG_BY_ID);
        return activeDragSession;
      },
      onDragPreview(_hit, rawPosMm) {
        if (!activeDragSession) {
          return null;
        }
        return previewDrag(activeDragSession, rawPosMm);
      },
      onDragCommit(hit, preview: DragPreviewResult | null, cancelled: boolean) {
        const session = activeDragSession;
        activeDragSession = null;
        if (cancelled || !preview || !preview.valid) {
          if (cancelled || (preview !== null && !preview.valid)) {
            audio.playBumpWarning();
          }
          return;
        }
        const moved =
          !session ||
          Math.abs(preview.xMm - session.initialXMm) > 0.05 ||
          Math.abs(preview.zMm - session.initialZMm) > 0.05 ||
          preview.depthSlot !== session.depthSlot ||
          (preview.zone !== undefined && preview.zone !== session.zone) ||
          (preview.captionPlacement !== undefined &&
            preview.captionPlacement !== session.captionPlacement);
        if (!moved) {
          return;
        }
        const nextDoc = applyDragPreviewToDocument(history.current(), hit.id, preview);
        commitDocument(nextDoc, { checkBudgetToasts: hit.kind !== 'caption' });
        audio.playSnapPlace();
        stage3D.pulsePlacement(hit.id);
        stage3D.focusSelection?.(hit.id);
      },
      onResizeStart(_objectId: string, _handle: ResizeHandleKind) {
        isActivelyResizing = true;
      },
      onResizePreview(preview: LiveResizePreview | null) {
        updateLiveResizeChip(preview);
      },
      onResizeCommit(objectId: string, patch: ResizeCommitPatch | null, cancelled: boolean) {
        isActivelyResizing = false;
        hideLiveResizeChip();
        if (cancelled || !patch) {
          if (cancelled) {
            audio.playBumpWarning();
          }
          return;
        }
        const nextDoc = applyResizeToDocument(history.current(), objectId, patch);
        commitDocument(nextDoc);
        audio.playSnapPlace();
      },
    },
  });

  // Initial pose & UI sync
  const initialPose = solveStagePose(compiled, angleDeg);
  stage3D.setPose(compiled, initialPose);
  stage3D.setColorMode(initialDoc.print.colorMode);
  stage3D.setLocale(locale);
  stage3D.setInvalidObjectIds(report.invalidObjectIds);
  stage3D.setDebugOverlays(debugOverlays);
  stage3D.setCameraPreset(cameraPreset);
  syncStageAmbience();
  if (book) {
    stage3D.setBookContext?.({
      spreadIndex: activeSpreadIndex,
      spreadCount: book.spreads.length,
    });
  }
  refreshAllUI();

  // Hydrate Offline "My Saved Worlds" gallery asynchronously (IndexedDB primary, localStorage fallback)
  void listLibraryEntries().then((entries) => {
    savedLibrary = entries;
    palette.update(getState());
  });

  if (reducedMotionMql) {
    const handleReducedMotionChange = (event: MediaQueryListEvent): void => {
      reducedMotion = event.matches;
      if (snowUserOverride === null) {
        snowfallEnabled = isWinterWorldTheme(history.current().worldThemeId) && !reducedMotion;
      }
      syncStageAmbience();
      foldBar.update(getState());
    };
    if (typeof reducedMotionMql.addEventListener === 'function') {
      reducedMotionMql.addEventListener('change', handleReducedMotionChange);
    } else if (typeof reducedMotionMql.addListener === 'function') {
      reducedMotionMql.addListener(handleReducedMotionChange);
    }
  }
  if (book) {
    window.requestAnimationFrame(() => stage3D.resize());
  }
  if (bootState.startupToast) {
    selectionBar.showToast(bootState.startupToast.message, {
      tone: bootState.startupToast.tone,
    });
  }

  // Live URL-hash `#s=...` share loading (dynamically imports share decoder only when needed)
  window.addEventListener('hashchange', () => {
    const rawHash = window.location.hash;
    if (!hasShareHashInUrl(rawHash)) {
      return;
    }
    void import('../core/share/index.ts').then((shareMod) => {
      const shareHash = shareMod.extractShareHashFromUrl(rawHash);
      if (!shareHash) {
        return;
      }
      try {
        const decoded = shareMod.decodeSceneFromShareHash(shareHash);
        if (book) {
          book = null;
          activeSpreadIndex = 0;
          bookBudget = null;
          spreadHistories.clear();
          clearBookFromStorage();
          stage3D.setBookContext?.(null);
        }
        if (shareModalInstance?.isOpen()) {
          shareModalInstance.close();
        }
        selection = null;
        clearPendingPlacement();
        angleDeg = decoded.document.defaultAngleDeg ?? 90;
        resetAmbienceForWorld(decoded.document.worldThemeId);
        history = createDocumentHistory(decoded.document);
        recomputeFromDocument(decoded.document, {
          checkBudgetToasts: false,
          persist: true,
          syncBook: false,
        });
        audio.playSnapPlace();
        selectionBar.showToast(t(locale, 'shareLoadedNotice'), { tone: 'info' });
        window.requestAnimationFrame(() => stage3D.resize());
      } catch {
        audio.playBumpWarning();
        selectionBar.showToast(t(locale, 'shareLoadError'), { tone: 'error' });
      }
    });
  });

  // Prevent accidental iOS Safari pinch-zoom on the page shell/HUD (3D stage handles framing automatically)
  const preventPageGestureZoom = (e: Event): void => {
    e.preventDefault();
  };
  document.addEventListener('gesturestart', preventPageGestureZoom, { passive: false });
  document.addEventListener('gesturechange', preventPageGestureZoom, { passive: false });

  syncCameraFraming = (immediate = false): void => {
    const isPortrait = isCompactPortraitViewport();
    let bottomInsetPx = 0;
    if (isPortrait && activeTab === 'build') {
      if (!paletteCollapsed) {
        // Keep the live 3D pop-up stage centered cleanly in the visible window above the open Add Sheet!
        const measuredSheet = palette.root.getBoundingClientRect().height;
        const fallbackSheet = Math.min(window.innerHeight * 0.56, 460);
        bottomInsetPx = measuredSheet > 40 ? measuredSheet : fallbackSheet;
      } else if (selection !== null) {
        // Lift slightly above the 2-row Mobile Selection Bar so the focused piece stays comfortably centered
        bottomInsetPx = 128;
      }
    }
    stage3D.setViewportBottomInsetPx?.(bottomInsetPx, immediate);

    const nextSelectionId = activeTab === 'build' ? (selection?.id ?? null) : null;
    if (nextSelectionId !== lastFocusedSelectionId) {
      lastFocusedSelectionId = nextSelectionId;
      stage3D.focusSelection?.(nextSelectionId, immediate);
    }
  };

  // Resize observer + seamless Desktop <-> Phone portrait sheet sync
  let wasCompactPortrait = isCompactPortraitViewport();
  const onResize = (): void => {
    const nowCompact = isCompactPortraitViewport();
    if (nowCompact !== wasCompactPortrait) {
      wasCompactPortrait = nowCompact;
      paletteCollapsed = nowCompact;
      refreshAllUI();
    } else {
      syncCameraFraming(true);
    }
    stage3D.resize();
  };
  window.addEventListener('resize', onResize);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName ?? '';
    const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      if (inInput) {
        return;
      }
      e.preventDefault();
      if (e.shiftKey) {
        handleRedo();
      } else {
        handleUndo();
      }
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
      if (inInput) {
        return;
      }
      e.preventDefault();
      handleRedo();
      return;
    }
    if (e.key === 'Escape') {
      if (drawModalInstance?.isOpen()) {
        drawModalInstance.close();
        return;
      }
      if (photoModalInstance?.isOpen()) {
        photoModalInstance.close();
        return;
      }
      if (batchModalInstance?.isOpen()) {
        batchModalInstance.close();
        return;
      }
      if (shareModalInstance?.isOpen()) {
        shareModalInstance.close();
        return;
      }
      if (pwaHelper.isGuideOpen()) {
        pwaHelper.closeGuide();
        return;
      }
      if (aboutModalInstance?.isOpen()) {
        aboutModalInstance.close();
        return;
      }
      if (activeDragSession || isActivelyResizing) {
        stage3D.cancelActiveInteraction?.();
        return;
      }
      if (topBar.closePopovers()) {
        return;
      }
      if (bookSpreadBar.closePopovers()) {
        return;
      }
      if (foldBar.closePopovers()) {
        return;
      }
      if (palette.closeThemePopover()) {
        return;
      }
      if (pendingRecipeId) {
        clearPendingPlacement();
        refreshAllUI();
      } else if (selection) {
        selection = null;
        stage3D.setSelectedId(null);
        syncActiveResizeBounds();
        refreshAllUI();
      }
      return;
    }
    if ((e.key === 'Delete' || e.key === 'Backspace') && !inInput && selection) {
      e.preventDefault();
      deleteSelection();
    }
  });

  // Keep fullscreen toggle & 3D canvas synchronized with browser fullscreen transitions
  if (fullscreenSupported) {
    document.addEventListener('fullscreenchange', () => {
      isFullscreen = Boolean(document.fullscreenElement);
      refreshAllUI();
      window.requestAnimationFrame(() => stage3D.resize());
    });
  }

  // Read-only QA Debug Hook
  window.__FOLDORIO_DEBUG__ = {
    getDocument: () => history.current(),
    getBook: () => book,
    getActiveSpreadIndex: () => activeSpreadIndex,
    getBudget: () => budget,
    getVerificationReport: () => report,
    getSheetCount: () => flatNet.sheets.length,
    getAngleDeg: () => angleDeg,
    getSnowfallEnabled: () => snowfallEnabled,
    getStageMood: () => stageMood,
    setCameraPreset: (preset) => {
      cameraPreset = preset;
      stage3D.setCameraPreset(preset);
      foldBar.update(getState());
    },
    captureDataUrl: () => stage3D.captureDataUrl(),
  };
}

const initialHash = typeof window !== 'undefined' ? window.location.hash : '';
if (hasShareHashInUrl(initialHash)) {
  const initialLocale: LocaleId = loadSavedLocale() ?? detectDefaultLocale();
  void resolveShareBootState(initialLocale, initialHash).then((state) => {
    bootstrap(state);
  });
} else {
  bootstrap();
}
