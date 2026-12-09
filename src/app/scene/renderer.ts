/**
 * Sunlit Birch & Sage WebGL2 Studio Renderer (Three.js WebGL2 ONLY)
 *
 * Sets up the craft-table environment:
 * - Warm parchment studio backdrop (#faf5eb)
 * - Birch plywood desk (#eadcc6 / #dfc9ab, roughness 0.86) with beveled ply edge
 * - Front Standee Craft Tray strip for standees gliding forward below 45°
 * - Warm key DirectionalLight (#fff6e5, 1.85) with tight 1024x1024 PCFSoftShadowMap
 * - Daylight-over-birch HemisphereLight (0.95) & subtle back rim (0.30)
 * - Dynamic spine crease shading deepening smoothly as theta -> 0°
 */

import * as THREE from 'three';
import {
  createBirchDeskTextures,
  createCreaseShadowTexture,
  createSoftEllipseShadowTexture,
} from './textures.ts';

export interface StudioRendererBundle {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly maxAnisotropy: number;
  readonly updateStageEnvironment: (
    stageWidthMm: number,
    stageHeightMm: number,
    angleDeg: number,
    maxTrayProgress: number,
    bookDeskDropMm?: number,
  ) => void;
  readonly resize: (width: number, height: number) => void;
  readonly dispose: () => void;
}

const STUDIO_BG_HEX = '#faf5eb';
const DESK_TOP_Y = -0.24;

export function createStudioRenderer(container: HTMLElement): StudioRendererBundle {
  const width = Math.max(container.clientWidth || 800, 1);
  const height = Math.max(container.clientHeight || 560, 1);

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch {
    renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: true,
    });
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvas = renderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.touchAction = 'none';
  canvas.setAttribute('aria-label', 'Foldorio 3D craft stage');
  container.appendChild(canvas);

  let maxAnisotropy = 1;
  try {
    maxAnisotropy = Math.min(8, Math.max(1, renderer.capabilities.getMaxAnisotropy()));
  } catch {
    maxAnisotropy = 1;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(STUDIO_BG_HEX);
  scene.fog = new THREE.Fog(STUDIO_BG_HEX, 420, 900);

  const camera = new THREE.PerspectiveCamera(34, width / height, 1, 2000);
  camera.position.set(105, 160, 225);
  camera.lookAt(0, 18, 12);

  // ── Lighting ───────────────────────────────────────────────────────────────
  // Sunlit cream-parchment ground bounce keeps downward-tilted paper & B&W sheets bright (never muddy brown)
  const hemiLight = new THREE.HemisphereLight('#ffffff', '#f5ede0', 1.1);
  hemiLight.position.set(0, 260, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#fff6e5', 1.65);
  keyLight.position.set(105, 220, 155);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 40;
  keyLight.shadow.camera.far = 540;
  keyLight.shadow.camera.left = -160;
  keyLight.shadow.camera.right = 160;
  keyLight.shadow.camera.top = 160;
  keyLight.shadow.camera.bottom = -160;
  keyLight.shadow.bias = -0.00045;
  keyLight.shadow.normalBias = 0.22;
  scene.add(keyLight);

  // Soft sunlit desk bounce fill from front-left so angled V-fold wings stay crisp and luminous
  const fillLight = new THREE.DirectionalLight('#fffaf0', 0.52);
  fillLight.position.set(-115, 70, 165);
  fillLight.castShadow = false;
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight('#eef6ff', 0.3);
  rimLight.position.set(-95, 130, -165);
  rimLight.castShadow = false;
  scene.add(rimLight);

  // ── Birch Plywood Craft Desk ───────────────────────────────────────────────
  const birchTextures = createBirchDeskTextures(maxAnisotropy);
  const deskGroup = new THREE.Group();
  deskGroup.name = 'birch-craft-desk';

  const deskTopGeo = new THREE.BoxGeometry(560, 12, 420);
  const deskTopMat = new THREE.MeshStandardMaterial({
    map: birchTextures.colorMap,
    bumpMap: birchTextures.bumpMap,
    bumpScale: 0.14,
    roughness: 0.86,
    metalness: 0.0,
  });
  const deskEdgeMat = new THREE.MeshStandardMaterial({
    color: '#d6be9c',
    roughness: 0.9,
    metalness: 0.0,
  });
  const deskMaterials: THREE.MeshStandardMaterial[] = [
    deskEdgeMat,
    deskEdgeMat,
    deskTopMat,
    deskEdgeMat,
    deskEdgeMat,
    deskEdgeMat,
  ];
  const deskMesh = new THREE.Mesh(deskTopGeo, deskMaterials);
  deskMesh.position.set(0, DESK_TOP_Y - 6, 12);
  deskMesh.receiveShadow = true;
  deskGroup.add(deskMesh);

  // Subtle beveled front-edge accent strip along birch desk
  const bevelGeo = new THREE.BoxGeometry(562, 1.4, 422);
  const bevelMat = new THREE.MeshStandardMaterial({
    color: '#dfcbb0',
    roughness: 0.88,
    metalness: 0.0,
  });
  const bevelMesh = new THREE.Mesh(bevelGeo, bevelMat);
  bevelMesh.position.set(0, DESK_TOP_Y - 1.0, 12);
  bevelMesh.receiveShadow = true;
  deskGroup.add(bevelMesh);

  // ── Front Standee Craft Tray Strip ─────────────────────────────────────────
  const trayGroup = new THREE.Group();
  trayGroup.name = 'standee-craft-tray';

  const trayOuterGeo = new THREE.BoxGeometry(1, 0.36, 1);
  const trayOuterMat = new THREE.MeshStandardMaterial({
    color: '#dec6a5',
    roughness: 0.85,
    metalness: 0.0,
  });
  const trayOuterMesh = new THREE.Mesh(trayOuterGeo, trayOuterMat);
  trayOuterMesh.position.set(0, -0.14, 0);
  trayOuterMesh.receiveShadow = true;
  trayGroup.add(trayOuterMesh);

  const trayRecessGeo = new THREE.PlaneGeometry(1, 1);
  const trayRecessMat = new THREE.MeshStandardMaterial({
    color: '#e6ece5',
    roughness: 0.92,
    metalness: 0.0,
  });
  const trayRecessMesh = new THREE.Mesh(trayRecessGeo, trayRecessMat);
  trayRecessMesh.rotation.x = -Math.PI / 2;
  trayRecessMesh.position.set(0, 0.06, 0);
  trayRecessMesh.receiveShadow = true;
  trayGroup.add(trayRecessMesh);

  const trayBorderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 0.08, 1));
  const trayBorderMat = new THREE.LineBasicMaterial({
    color: '#2e8b6f',
    transparent: true,
    opacity: 0.28,
  });
  const trayBorderLine = new THREE.LineSegments(trayBorderGeo, trayBorderMat);
  trayBorderLine.position.set(0, 0.08, 0);
  trayGroup.add(trayBorderLine);

  trayGroup.position.set(0, DESK_TOP_Y, 88);
  deskGroup.add(trayGroup);

  // ── Stage Desk Contact Shadow & Dynamic Spine Crease Shading ───────────────
  const contactTex = createSoftEllipseShadowTexture();
  const contactGeo = new THREE.PlaneGeometry(1, 1);
  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const stageContactMesh = new THREE.Mesh(contactGeo, contactMat);
  stageContactMesh.rotation.x = -Math.PI / 2;
  stageContactMesh.position.set(0, DESK_TOP_Y + 0.06, 32);
  deskGroup.add(stageContactMesh);

  const creaseTex = createCreaseShadowTexture();
  const creaseGeo = new THREE.PlaneGeometry(1, 1);
  const creaseMat = new THREE.MeshBasicMaterial({
    map: creaseTex,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const spineCreaseMesh = new THREE.Mesh(creaseGeo, creaseMat);
  spineCreaseMesh.rotation.x = -Math.PI / 2;
  spineCreaseMesh.position.set(0, 0.12, 0.4);
  spineCreaseMesh.renderOrder = 3;
  scene.add(spineCreaseMesh);

  scene.add(deskGroup);

  const updateStageEnvironment = (
    stageWidthMm: number,
    stageHeightMm: number,
    angleDeg: number,
    maxTrayProgress: number,
    bookDeskDropMm = 0,
  ): void => {
    const halfDepth = stageHeightMm * 0.5;
    const clampedAngle = Math.max(0, Math.min(180, angleDeg));
    const safeDeskDrop = Math.max(0, bookDeskDropMm);

    // Lower birch desk cleanly beneath multi-spread book cover board (0 in single-spread mode)
    deskGroup.position.y = -safeDeskDrop;

    // Position and size Front Standee Craft Tray cleanly in front of the stage
    const trayWidth = stageWidthMm + 16;
    const trayDepth = 34;
    const trayZ = halfDepth + 24;
    trayGroup.position.set(0, DESK_TOP_Y, trayZ);
    trayOuterMesh.scale.set(trayWidth, 1, trayDepth);
    trayRecessMesh.scale.set(trayWidth - 6, trayDepth - 6, 1);
    trayBorderLine.scale.set(trayWidth - 5, 1, trayDepth - 5);
    trayBorderMat.opacity = 0.24 + Math.max(0, Math.min(1, maxTrayProgress)) * 0.42;

    // Soft contact shadow directly under front half-page (or hardcover board in book mode)
    const shadowScaleW = safeDeskDrop > 0 ? 1.22 : 1.18;
    const shadowScaleD = safeDeskDrop > 0 ? 1.38 : 1.32;
    stageContactMesh.position.set(0, DESK_TOP_Y + 0.06, halfDepth * 0.5);
    stageContactMesh.scale.set(stageWidthMm * shadowScaleW, halfDepth * shadowScaleD, 1);

    // Dynamic spine crease contact shading deepens smoothly as theta -> 8°,
    // then hides cleanly when closed flat (<= 3°) so it never pokes through baseBack.
    const tClose = 1 - clampedAngle / 180;
    const closedFade = clampedAngle <= 3 ? 0 : Math.min(1, (clampedAngle - 3) / 7);
    const creaseStrength = (0.06 + 0.14 * tClose + 0.28 * tClose * tClose) * closedFade;
    spineCreaseMesh.visible = closedFade > 0;
    creaseMat.opacity = creaseStrength;
    const creaseBandDepth = 6 + 10 * tClose;
    spineCreaseMesh.scale.set(stageWidthMm * 0.995, creaseBandDepth, 1);
    spineCreaseMesh.position.set(0, 0.12, creaseBandDepth * 0.28);
  };

  // Initialize with default 1-sheet classroom stage dimensions
  updateStageEnvironment(180, 126, 90, 0);

  const resize = (nextWidth: number, nextHeight: number): void => {
    const w = Math.max(Math.round(nextWidth), 1);
    const h = Math.max(Math.round(nextHeight), 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  const dispose = (): void => {
    birchTextures.colorMap.dispose();
    birchTextures.bumpMap.dispose();
    contactTex.dispose();
    creaseTex.dispose();

    deskTopGeo.dispose();
    deskTopMat.dispose();
    deskEdgeMat.dispose();
    bevelGeo.dispose();
    bevelMat.dispose();
    trayOuterGeo.dispose();
    trayOuterMat.dispose();
    trayRecessGeo.dispose();
    trayRecessMat.dispose();
    trayBorderGeo.dispose();
    trayBorderMat.dispose();
    contactGeo.dispose();
    contactMat.dispose();
    creaseGeo.dispose();
    creaseMat.dispose();

    renderer.dispose();
    if (canvas.parentElement === container) {
      container.removeChild(canvas);
    }
  };

  return {
    renderer,
    scene,
    camera,
    maxAnisotropy,
    updateStageEnvironment,
    resize,
    dispose,
  };
}
