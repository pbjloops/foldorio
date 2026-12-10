/**
 * Foldorio Sunlit Birch & Sage Three.js WebGL2 Stage Controller
 *
 * Implements createStage3D() fulfilling every method in src/app/scene/types.ts.
 * Strictly Three.js WebGL2 (never WebGPU), zero external assets, zero TTS.
 */

import * as THREE from 'three';
import type {
  CompiledScene,
  PrintColorMode,
  SnapZoneCandidate,
  StagePose3D,
  Vec3,
} from '../../core/types.ts';
import { createBookStackController } from './bookStack.ts';
import { createOrbitController, type PrimaryDownAction } from './orbit.ts';
import { createStageOverlays } from './overlays.ts';
import { createStudioRenderer } from './renderer.ts';
import { createSnowfallController } from './snowfall.ts';
import { createStageMeshBuilder } from './stageMesh.ts';
import { StageTextureCache } from './textures.ts';
import type {
  CameraPresetId,
  DragGhostState,
  Stage3DController,
  Stage3DOptions,
  StageAmbienceState,
  StageAssemblyGuideState,
  StageBookContext,
  StageCaptureOptions,
  StageDebugOverlays,
  StageMoodId,
  StageSelectionHit,
} from './types.ts';

export * from './types.ts';

const DEFAULT_DEBUG_OVERLAYS: StageDebugOverlays = {
  showGlueTabs: false,
  showFoldLines: false,
  showClearanceBoxes: false,
  showCuttingMatGrid: false,
  unlockBackOrbit: false,
};

export function createStage3D(options: Stage3DOptions): Stage3DController {
  const { container, callbacks } = options;

  const studio = createStudioRenderer(container);
  let scheduleRenderRef = (): void => {};
  const textureCache = new StageTextureCache(studio.maxAnisotropy, () => {
    scheduleRenderRef();
  });
  const stageMesh = createStageMeshBuilder(textureCache);
  const bookStack = createBookStackController(textureCache);
  const overlays = createStageOverlays(textureCache);
  const snowfall = createSnowfallController();

  studio.scene.add(stageMesh.root);
  studio.scene.add(bookStack.root);
  studio.scene.add(overlays.root);
  studio.scene.add(snowfall.root);

  let currentScene: CompiledScene | null = null;
  let currentPose: StagePose3D | null = null;
  let colorMode: PrintColorMode = 'color';
  let locale: 'en' | 'de' = 'en';
  let selectedId: string | null = null;
  let invalidIds = new Set<string>();
  let debugOverlays: StageDebugOverlays = { ...DEFAULT_DEBUG_OVERLAYS };
  let ambience: StageAmbienceState = {
    snowfall: false,
    mood: 'morning',
    winterLight: false,
    reducedMotion: false,
  };
  let assemblyGuideState: StageAssemblyGuideState | null = null;

  let draggingHit: StageSelectionHit | null = null;
  let pendingGhostCandidate: SnapZoneCandidate | null = null;
  let lastHoveredGhostIndex: number | null = null;

  let disposed = false;
  let rafId: number | null = null;
  let needsRender = true;

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const backPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const tmpBackNormal = new THREE.Vector3();
  const tmpBackOrigin = new THREE.Vector3();
  const tmpIntersect = new THREE.Vector3();
  const tmpProject = new THREE.Vector3();

  const renderNow = (nowMs: number): boolean => {
    const camAnimating = orbit.step(nowMs);
    const meshAnimating = stageMesh.stepAnimations(nowMs);
    const bookAnimating = bookStack.stepAnimations(nowMs, stageMesh.root);
    const ghostAnimating = overlays.stepAnimations(nowMs);
    const lightAnimating = studio.stepLighting(nowMs);
    const thetaDeg = currentPose ? currentPose.angleDeg : 90;
    const snowAnimating = snowfall.step(nowMs, thetaDeg, colorMode);
    studio.renderer.render(studio.scene, studio.camera);
    needsRender = false;
    return (
      camAnimating ||
      meshAnimating ||
      bookAnimating ||
      ghostAnimating ||
      lightAnimating ||
      snowAnimating
    );
  };

  const tick = (nowMs: number): void => {
    rafId = null;
    if (disposed) return;
    const keepAnimating = renderNow(nowMs);
    if (keepAnimating || needsRender) {
      rafId = window.requestAnimationFrame(tick);
    }
  };

  const scheduleRender = (): void => {
    if (disposed) return;
    needsRender = true;
    if (rafId === null) {
      rafId = window.requestAnimationFrame(tick);
    }
  };
  scheduleRenderRef = scheduleRender;

  const setRayFromClient = (clientX: number, clientY: number): boolean => {
    const rect = studio.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, studio.camera);
    return true;
  };

  const projectPointerToStageMm = (
    clientX: number,
    clientY: number,
  ): { readonly x: number; readonly z: number } | null => {
    if (!setRayFromClient(clientX, clientY)) return null;
    const hit = raycaster.ray.intersectPlane(floorPlane, tmpIntersect);
    if (!hit) return null;
    return { x: tmpIntersect.x, z: tmpIntersect.z };
  };

  const projectPointerForSelection = (
    hit: StageSelectionHit,
    clientX: number,
    clientY: number,
  ): { readonly x: number; readonly z: number } | null => {
    if (hit.kind === 'decal' && currentScene && currentPose) {
      const dec = currentScene.document.decals.find((d) => d.id === hit.id);
      if (dec && dec.target === 'stage-backdrop') {
        if (!setRayFromClient(clientX, clientY)) return null;
        const verts = currentPose.baseBack.vertices;
        const v0 = verts[0];
        const v3 = verts[3];
        if (v0 && v3) {
          const n = currentPose.baseBack.normal;
          tmpBackNormal.set(n.x, n.y, n.z).normalize();
          tmpBackOrigin.set(v0.x, v0.y, v0.z);
          backPlane.setFromNormalAndCoplanarPoint(tmpBackNormal, tmpBackOrigin);
          const backHit = raycaster.ray.intersectPlane(backPlane, tmpIntersect);
          if (backHit) {
            const uBx = v3.x - v0.x;
            const uBy = v3.y - v0.y;
            const uBz = v3.z - v0.z;
            const uBLen = Math.hypot(uBx, uBy, uBz);
            if (uBLen > 1e-5) {
              const distFromSpine =
                ((backHit.x - v0.x) * uBx +
                  (backHit.y - v0.y) * uBy +
                  (backHit.z - v0.z) * uBz) /
                uBLen;
              return { x: backHit.x, z: distFromSpine };
            }
          }
        }
      }
    }
    return projectPointerToStageMm(clientX, clientY);
  };

  const projectWorldMmToClient = (
    worldMm: Vec3,
  ): { readonly x: number; readonly y: number } | null => {
    const width = studio.renderer.domElement.clientWidth || container.clientWidth;
    const height = studio.renderer.domElement.clientHeight || container.clientHeight;
    if (width <= 0 || height <= 0) return null;

    tmpProject.set(worldMm.x, worldMm.y, worldMm.z);
    tmpProject.project(studio.camera);
    if (tmpProject.z < -1 || tmpProject.z > 1) return null;

    return {
      x: (tmpProject.x * 0.5 + 0.5) * width,
      y: (-tmpProject.y * 0.5 + 0.5) * height,
    };
  };

  const orbit = createOrbitController(studio.renderer.domElement, studio.camera, {
    onPointerHover: (clientX, clientY) => {
      if (!setRayFromClient(clientX, clientY)) return;

      const ghostHit = overlays.pickSnapGhost(raycaster);
      if (ghostHit) {
        if (lastHoveredGhostIndex !== ghostHit.index) {
          lastHoveredGhostIndex = ghostHit.index;
          overlays.setHoveredGhostIndex(ghostHit.index);
          callbacks?.onHoverZone?.(ghostHit.candidate);
          scheduleRender();
        }
        studio.renderer.domElement.style.cursor = 'pointer';
        return;
      }

      if (lastHoveredGhostIndex !== null) {
        lastHoveredGhostIndex = null;
        overlays.setHoveredGhostIndex(null);
        callbacks?.onHoverZone?.(null);
        scheduleRender();
      }

      const stageHit = stageMesh.pickInteractive(raycaster);
      if (
        stageHit &&
        (stageHit.kind === 'object' ||
          stageHit.kind === 'standee' ||
          stageHit.kind === 'decal')
      ) {
        studio.renderer.domElement.style.cursor = 'grab';
      } else if (stageHit && stageHit.kind === 'caption') {
        studio.renderer.domElement.style.cursor = 'pointer';
      } else {
        studio.renderer.domElement.style.cursor = 'default';
      }
    },

    onPrimaryDown: (clientX, clientY): PrimaryDownAction => {
      draggingHit = null;
      pendingGhostCandidate = null;
      if (!setRayFromClient(clientX, clientY)) return 'orbit';

      // Priority 1: Active snap-zone ghost
      const ghostHit = overlays.pickSnapGhost(raycaster);
      if (ghostHit) {
        pendingGhostCandidate = ghostHit.candidate;
        overlays.setHoveredGhostIndex(ghostHit.index);
        scheduleRender();
        return 'ghost';
      }

      // Priority 2: Selectable pop-up object, standee, decal, or caption
      const stageHit = stageMesh.pickInteractive(raycaster);
      if (stageHit && stageHit.kind !== 'stage') {
        callbacks?.onSelect?.(stageHit);
        if (
          stageHit.kind === 'object' ||
          stageHit.kind === 'standee' ||
          stageHit.kind === 'decal'
        ) {
          draggingHit = stageHit;
          studio.renderer.domElement.style.cursor = 'grabbing';
        }
        return 'item';
      }

      // Priority 3: Empty stage/desk -> orbit
      return 'orbit';
    },

    onItemDragMove: (clientX, clientY) => {
      if (!draggingHit) return;
      const pt = projectPointerForSelection(draggingHit, clientX, clientY);
      if (pt) {
        callbacks?.onMoveSelection?.(draggingHit, pt, false);
      }
    },

    onItemDragEnd: (clientX, clientY, moved) => {
      studio.renderer.domElement.style.cursor = 'default';
      if (draggingHit && moved) {
        const pt = projectPointerForSelection(draggingHit, clientX, clientY);
        if (pt) {
          callbacks?.onMoveSelection?.(draggingHit, pt, true);
        }
      }
      draggingHit = null;
    },

    onGhostCommit: (clientX, clientY) => {
      let chosen = pendingGhostCandidate;
      if (setRayFromClient(clientX, clientY)) {
        const currentHit = overlays.pickSnapGhost(raycaster);
        if (currentHit) chosen = currentHit.candidate;
      }
      pendingGhostCandidate = null;
      if (chosen) {
        callbacks?.onCommitZone?.(chosen);
      }
    },

    onBackgroundClick: () => {
      callbacks?.onSelect?.(null);
    },

    onCameraChange: () => {
      scheduleRender();
    },
  });

  const syncBookAndEnvironment = (): void => {
    if (!currentScene || !currentPose) return;

    let maxTrayProgress = 0;
    for (let i = 0; i < currentPose.standees.length; i += 1) {
      const st = currentPose.standees[i];
      if (st && st.trayProgress > maxTrayProgress) {
        maxTrayProgress = st.trayProgress;
      }
    }

    bookStack.update(currentScene, currentPose, colorMode);
    const deskDropMm = bookStack.getDeskDropMm();

    studio.updateStageEnvironment(
      currentScene.document.stage.widthMm,
      currentScene.document.stage.heightMm,
      currentPose.angleDeg,
      maxTrayProgress,
      deskDropMm,
    );

    snowfall.setStageDimensions(
      currentScene.document.stage.widthMm,
      currentScene.document.stage.heightMm,
    );

    overlays.updatePoseOverlays(
      currentScene,
      currentPose,
      debugOverlays,
      deskDropMm,
      assemblyGuideState,
    );
  };

  const rebuildStage = (): void => {
    if (!currentScene || !currentPose) return;

    syncBookAndEnvironment();

    stageMesh.update(
      currentScene,
      currentPose,
      colorMode,
      locale,
      selectedId,
      invalidIds,
      assemblyGuideState,
    );
    scheduleRender();
  };

  const setPose = (scene: CompiledScene, pose: StagePose3D): void => {
    currentScene = scene;
    currentPose = pose;
    rebuildStage();
  };

  const resolveActiveMood = (): StageMoodId => {
    // B&W Coloring-Page Parity: force neutral bright daylight so outlines never pick up color casts
    if (colorMode === 'coloring-page') {
      return 'morning';
    }
    return ambience.mood ?? (ambience.winterLight ? 'winter' : 'morning');
  };

  const syncAmbienceTargets = (): void => {
    studio.setLightingMood(resolveActiveMood(), Boolean(ambience.reducedMotion));
    snowfall.setAmbience(ambience);
  };

  const setColorMode = (mode: PrintColorMode): void => {
    if (colorMode === mode) return;
    colorMode = mode;
    syncAmbienceTargets();
    rebuildStage();
  };

  const setLocale = (nextLocale: 'en' | 'de'): void => {
    if (locale === nextLocale) return;
    locale = nextLocale;
    rebuildStage();
  };

  const setSelectedId = (id: string | null): void => {
    if (selectedId === id) return;
    selectedId = id;
    rebuildStage();
  };

  const setInvalidObjectIds = (ids: readonly string[]): void => {
    const next = new Set(ids);
    let changed = next.size !== invalidIds.size;
    if (!changed) {
      for (const id of next) {
        if (!invalidIds.has(id)) {
          changed = true;
          break;
        }
      }
    }
    if (!changed) return;
    invalidIds = next;
    rebuildStage();
  };

  const setSnapGhosts = (state: DragGhostState | null): void => {
    lastHoveredGhostIndex = null;
    pendingGhostCandidate = null;
    overlays.setSnapGhosts(state);
    scheduleRender();
  };

  const pulsePlacement = (objectId: string): void => {
    stageMesh.pulsePlacement(objectId);
    scheduleRender();
  };

  const setBookContext = (info: StageBookContext | null): void => {
    bookStack.setBookContext(info);
    if (currentScene && currentPose) {
      syncBookAndEnvironment();
    }
    scheduleRender();
  };

  const setAmbience = (nextAmbience: StageAmbienceState): void => {
    const resolvedMood: StageMoodId =
      nextAmbience.mood ?? (nextAmbience.winterLight ? 'winter' : 'morning');
    ambience = {
      snowfall: Boolean(nextAmbience.snowfall),
      mood: resolvedMood,
      winterLight: nextAmbience.winterLight ?? resolvedMood === 'winter',
      reducedMotion: Boolean(nextAmbience.reducedMotion),
    };
    syncAmbienceTargets();
    scheduleRender();
  };

  const setAssemblyGuideState = (state: StageAssemblyGuideState | null): void => {
    assemblyGuideState = state;
    if (currentScene && currentPose) {
      rebuildStage();
    } else {
      scheduleRender();
    }
  };

  const setDebugOverlays = (nextOverlays: StageDebugOverlays): void => {
    debugOverlays = { ...nextOverlays };
    orbit.setUnlockBackOrbit(debugOverlays.unlockBackOrbit);
    overlays.updatePoseOverlays(
      currentScene,
      currentPose,
      debugOverlays,
      bookStack.getDeskDropMm(),
      assemblyGuideState,
    );
    scheduleRender();
  };

  const setCameraPreset = (preset: CameraPresetId): void => {
    orbit.setPreset(preset, false);
    scheduleRender();
  };

  const captureDataUrl = (captureOptions?: StageCaptureOptions): string => {
    if (disposed) {
      return studio.renderer.domElement.toDataURL('image/png');
    }
    const savedCam = captureOptions?.preset ? orbit.getSnapshot() : null;
    if (captureOptions?.preset) {
      orbit.setPreset(captureOptions.preset, true);
    }
    if (captureOptions?.settleAnimations) {
      bookStack.settleFlip(stageMesh.root);
      studio.settleLighting();
    }
    try {
      renderNow(performance.now());
      return studio.renderer.domElement.toDataURL('image/png');
    } finally {
      if (savedCam) {
        orbit.restoreSnapshot(savedCam);
      }
    }
  };

  const resize = (): void => {
    if (disposed) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width > 0 && height > 0) {
      studio.resize(width, height);
      scheduleRender();
    }
  };

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(container);
  }

  const onWindowResize = (): void => resize();
  window.addEventListener('resize', onWindowResize);

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    resizeObserver?.disconnect();
    resizeObserver = null;
    window.removeEventListener('resize', onWindowResize);

    orbit.dispose();
    stageMesh.dispose();
    bookStack.dispose();
    overlays.dispose();
    snowfall.dispose();
    textureCache.dispose();
    studio.dispose();
  };

  // Render initial sunlit birch studio frame cleanly
  scheduleRender();

  return {
    setPose,
    setColorMode,
    setLocale,
    setSelectedId,
    setInvalidObjectIds,
    setSnapGhosts,
    pulsePlacement,
    setBookContext,
    setAmbience,
    setAssemblyGuideState,
    setDebugOverlays,
    setCameraPreset,
    projectPointerToStageMm,
    projectWorldMmToClient,
    captureDataUrl,
    resize,
    dispose,
  };
}
