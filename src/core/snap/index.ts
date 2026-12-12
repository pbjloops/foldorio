/**
 * Scene Compilation, Automatic Legal Snap-Zone Solver, Auto-Tidy & Craft Pro Snap-Safe (MIT License).
 */

import type {
  AABB2D,
  AABB3D,
  ArtPrimitive,
  CatalogMap,
  CatalogRecipe,
  CatalogSizeMm,
  ColorRole,
  CompiledScene,
  CrossBridgeMechanism,
  CustomAssetSpec,
  DecalTargetPanel,
  DragPreviewResult,
  DragSession,
  FoldorioDocument,
  HostedTabFootprint,
  MechanismPose3D,
  PanelDecal,
  ParallelStageMechanism,
  ParentMountSurface,
  PlacedObject,
  PlacedObjectZone,
  Polygon2D,
  PopUpMechanism,
  ResizeBoundsResult,
  ResolvedCaption,
  ResolvedDecal,
  ResolvedStandee,
  SnapPlacementResult,
  SnapZoneCandidate,
  SnapZoneId,
  StageTabPlacement,
  StandeeCharacter,
  SurfaceDecal,
  Vec2,
  VFoldMechanism,
} from '../types.ts';
import {
  CAPTION_MAX_FONT_SIZE_PT,
  CAPTION_MIN_FONT_SIZE_PT,
  CAPTION_MIN_HEIGHT_MM,
  CAPTION_MIN_WIDTH_MM,
  CAPTION_STAGE_MARGIN_MM,
  DEFAULT_CAPTION_FONT_SIZE_PT,
  DEFAULT_STANDEE_BACKGROUND_COLOR,
  SCENE_CAPTION_TARGET_ID,
  SCISSORS_SAFE_CONSTANTS,
} from '../types.ts';
import {
  clamp,
  degToRad,
  expandArtPrimitiveToDecal,
  polygonsOverlap2D,
  rotate2,
  roundDeg,
  roundMm,
  sanitizeWinAnsiText,
  vec3,
} from '../geometry/index.ts';
import { customAssetToRecipe } from '../custom/index.ts';
import { getPaperStock } from '../model/index.ts';
import { computeMechanismTabFootprints, computePanelTriangulationIndices, trianglesIntersect3D, verifyScene } from '../verify/index.ts';
import { solveSingleMechanismForVerify } from '../kinematics/index.ts';
import { aabbOverlap3D } from '../geometry/index.ts';

const FAST_SNAP_ANGLES_DEG: readonly number[] = [0, 45, 90, 135, 180];

interface CachedBaseSnapData {
  readonly sig: string;
  readonly compiled: CompiledScene;
  readonly tabs: readonly HostedTabFootprint[];
  readonly posesByAngle: readonly (readonly MechanismPose3D[])[];
  readonly triIndicesByPanelId: ReadonlyMap<string, readonly number[]>;
}

interface CachedProtoTier {
  readonly depthSlot: 'near' | 'mid' | 'far';
  readonly protoMechs: readonly PopUpMechanism[];
  readonly protoTabs: readonly HostedTabFootprint[];
  readonly posesByAngle: readonly (readonly MechanismPose3D[])[];
  readonly triIndicesByPanelId: ReadonlyMap<string, readonly number[]>;
  readonly protoValidSolo: boolean;
}

const BASE_SNAP_CACHE = new WeakMap<FoldorioDocument, Map<string, CachedBaseSnapData>>();
const PROTO_TIER_CACHE = new WeakMap<CatalogRecipe, Map<string, readonly CachedProtoTier[]>>();

function buildCustomAssetsMap(
  doc: FoldorioDocument,
): Readonly<Record<string, CustomAssetSpec>> | undefined {
  if (!doc.customAssets || doc.customAssets.length === 0) return undefined;
  const map: Record<string, CustomAssetSpec> = {};
  for (const asset of doc.customAssets) {
    if (asset.id) {
      map[asset.id] = asset;
    }
  }
  return Object.keys(map).length > 0 ? map : undefined;
}

function resolveRecipeForItem(
  recipeId: string,
  source: 'catalog' | 'custom' | undefined,
  catalog: CatalogMap,
  customAssets?: Readonly<Record<string, CustomAssetSpec>>,
): { readonly recipe: CatalogRecipe; readonly customAsset?: CustomAssetSpec } | undefined {
  if (source === 'custom') {
    const asset = customAssets?.[recipeId];
    if (asset) {
      return { recipe: customAssetToRecipe(asset), customAsset: asset };
    }
    return undefined;
  }
  const catRecipe = catalog[recipeId];
  if (catRecipe) {
    return { recipe: catRecipe };
  }
  const customAsset = customAssets?.[recipeId];
  if (customAsset) {
    return { recipe: customAssetToRecipe(customAsset), customAsset };
  }
  return undefined;
}

function buildEffectiveCatalog(catalog: CatalogMap, recipe: CatalogRecipe): CatalogMap {
  return catalog[recipe.id] ? catalog : { ...catalog, [recipe.id]: recipe };
}

function buildBaseSnapSignature(doc: FoldorioDocument): string {
  const s = doc.stage;
  const parts: string[] = [
    `${s.widthMm}:${s.heightMm}:${s.paperStockId}:${s.edgeMarginMm}`,
    String(doc.objects.length),
    String(doc.standees.length),
    String(doc.customAssets?.length ?? 0),
  ];
  for (const o of doc.objects) {
    parts.push(
      `${o.id}:${o.source ?? 'catalog'}:${o.recipeId}:${o.zone}:${o.xMm}:${String(o.depthSlot)}:${o.scale}:${o.scaleX ?? o.scale}:${o.scaleY ?? o.scale}:${o.flipX ? 1 : 0}:${o.parentObjectId ?? ''}`,
    );
  }
  for (const st of doc.standees) {
    parts.push(`${st.id}:${st.source ?? 'catalog'}:${st.recipeId}:${st.stagePosMm.x}:${st.stagePosMm.z}:${st.yawDeg}:${st.scale}`);
  }
  if (doc.customAssets) {
    for (const ca of doc.customAssets) {
      parts.push(`ca:${ca.id}:${ca.widthMm}:${ca.heightMm}:${ca.depthMm ?? 14}:${ca.outlineMm.length}`);
    }
  }
  return parts.join('|');
}

function getCachedBaseSnapData(
  doc: FoldorioDocument,
  excludeId: string | undefined,
  baseDoc: FoldorioDocument,
  catalog: CatalogMap,
): CachedBaseSnapData {
  const key = excludeId ?? '__none__';
  const sig = buildBaseSnapSignature(baseDoc);
  let byKey = BASE_SNAP_CACHE.get(doc);
  const hit = byKey?.get(key);
  if (hit && hit.sig === sig) {
    return hit;
  }

  const compiled = compileScene(baseDoc, catalog);
  const tabs = computeMechanismTabFootprints(compiled);
  const posesByAngle = FAST_SNAP_ANGLES_DEG.map((ang) =>
    compiled.mechanisms.map((m) => solveSingleMechanismForVerify(m, compiled, ang)),
  );
  const triIndicesByPanelId = new Map<string, readonly number[]>();
  const poses90 = posesByAngle[2] ?? [];
  for (const pose of poses90) {
    for (const panel of pose.panels) {
      triIndicesByPanelId.set(
        panel.id,
        computePanelTriangulationIndices(panel.vertices, panel.normal),
      );
    }
  }

  const entry: CachedBaseSnapData = {
    sig,
    compiled,
    tabs,
    posesByAngle,
    triIndicesByPanelId,
  };
  if (!byKey) {
    byKey = new Map<string, CachedBaseSnapData>();
    BASE_SNAP_CACHE.set(doc, byKey);
  }
  byKey.set(key, entry);
  return entry;
}

function getCachedProtoTiers(
  recipe: CatalogRecipe,
  baseDoc: FoldorioDocument,
  primaryZone: PlacedObjectZone,
  scale: number,
  rawDepthTiers: readonly ('near' | 'mid' | 'far')[],
  catalog: CatalogMap,
): readonly CachedProtoTier[] {
  const s = baseDoc.stage;
  const cacheKey = `${s.widthMm}:${s.heightMm}:${s.edgeMarginMm}:${s.paperStockId}:${primaryZone}:${scale}`;
  let byKey = PROTO_TIER_CACHE.get(recipe);
  const hit = byKey?.get(cacheKey);
  if (hit) {
    return hit;
  }

  const protoTiers: CachedProtoTier[] = [];
  const seenTierSig = new Set<string>();
  const protoId = '__proto_snap__';
  const effectiveCatalog = buildEffectiveCatalog(catalog, recipe);

  for (const depthSlot of rawDepthTiers) {
    const protoObj: PlacedObject = {
      id: protoId,
      source: 'catalog',
      recipeId: recipe.id,
      zone: primaryZone,
      xMm: 0,
      depthSlot,
      scale,
    };
    const protoCompiled = compileScene({ ...baseDoc, objects: [protoObj], standees: [] }, effectiveCatalog);
    const protoMechs = protoCompiled.mechanisms;
    if (protoMechs.length === 0) continue;
    const sig = protoMechs
      .map((protoMech) =>
        protoMech.kind === 'parallel-stage'
          ? `ps:${protoMech.frontOffsetMm}:${protoMech.backOffsetMm}:${protoMech.riserLengthMm}:${protoMech.deckLengthMm}:${protoMech.xCenterMm}`
          : protoMech.kind === 'v-fold'
            ? `vf:${protoMech.frontAngleDeg}:${protoMech.ridgeLengthMm}`
            : `cb:${protoMech.offsetMm}`,
      )
      .join('+');
    if (seenTierSig.has(sig)) continue;
    seenTierSig.add(sig);

    const posesByAngle = FAST_SNAP_ANGLES_DEG.map((ang) =>
      protoMechs.map((pm) => solveSingleMechanismForVerify(pm, protoCompiled, ang)),
    );
    const triIndicesByPanelId = new Map<string, readonly number[]>();
    const poses90 = posesByAngle[2] ?? [];
    for (const pose90 of poses90) {
      for (const panel of pose90.panels) {
        triIndicesByPanelId.set(
          panel.id,
          computePanelTriangulationIndices(panel.vertices, panel.normal),
        );
      }
    }

    const protoIdSet = new Set(protoMechs.map((pm) => pm.id));
    protoIdSet.add(protoId);
    const soloReport = verifyScene(protoCompiled, { anglesDeg: [0, 180] });
    const protoValidSolo =
      posesByAngle.every((poses) => poses.every((p) => p.valid)) &&
      !soloReport.diagnostics.some(
        (d) =>
          protoIdSet.has(d.objectId) &&
          (d.severity === 'error' || d.code === 'INWARD_TAB_SPINE_COLLISION'),
      );

    protoTiers.push({
      depthSlot,
      protoMechs,
      protoTabs: computeMechanismTabFootprints(protoCompiled),
      posesByAngle,
      triIndicesByPanelId,
      protoValidSolo,
    });
  }

  if (!byKey) {
    byKey = new Map<string, readonly CachedProtoTier[]>();
    PROTO_TIER_CACHE.set(recipe, byKey);
  }
  byKey.set(cacheKey, protoTiers);
  return protoTiers;
}

function shiftAABB3DX(bb: AABB3D, dxMm: number): AABB3D {
  return {
    minX: bb.minX + dxMm,
    minY: bb.minY,
    minZ: bb.minZ,
    maxX: bb.maxX + dxMm,
    maxY: bb.maxY,
    maxZ: bb.maxZ,
  };
}

function resolvePalette(
  recipe: CatalogRecipe,
  override?: Partial<Readonly<Record<ColorRole, string>>>,
): Readonly<Record<ColorRole, string>> {
  if (!override) return recipe.defaultPalette;
  return {
    primary: override.primary ?? recipe.defaultPalette.primary,
    secondary: override.secondary ?? recipe.defaultPalette.secondary,
    roof: override.roof ?? recipe.defaultPalette.roof,
    foliage: override.foliage ?? recipe.defaultPalette.foliage,
    accent: override.accent ?? recipe.defaultPalette.accent,
    trim: override.trim ?? recipe.defaultPalette.trim,
  };
}

function flipPointsX(pts: readonly Vec2[] | undefined, widthMm: number): Vec2[] | undefined {
  if (!pts) return undefined;
  return pts.map((p) => ({ x: roundMm(widthMm - p.x), y: p.y }));
}

function expandArtList(
  art: readonly ArtPrimitive[] | undefined,
  prefix: string,
  panel: DecalTargetPanel,
  palette: Readonly<Record<ColorRole, string>>,
  flipWidthMm?: number,
): PanelDecal[] {
  if (!art || art.length === 0) return [];
  const out: PanelDecal[] = [];
  for (let i = 0; i < art.length; i++) {
    const decal = expandArtPrimitiveToDecal(art[i]!, `${prefix}-art-${i}`, panel, palette);
    if (flipWidthMm !== undefined) {
      const flippedPts = decal.points.map((p) => ({ x: roundMm(flipWidthMm - p.x), y: p.y }));
      out.push({
        ...decal,
        points: decal.isPolyline ? flippedPts : flippedPts.reverse(),
      });
    } else {
      out.push(decal);
    }
  }
  return out;
}

function resolveParallelStageDepthMm(
  obj: PlacedObject,
  nominalDepthMm: number,
  heightMm: number,
  halfDepthMm: number,
  edgeMarginMm: number,
  thicknessMm: number,
): number {
  const minDepth = Math.min(nominalDepthMm, 13.5);
  const maxSafeDepth = Math.max(
    minDepth,
    halfDepthMm - edgeMarginMm - thicknessMm - heightMm - 0.1,
  );
  if (typeof obj.depthSlot === 'number' && Number.isFinite(obj.depthSlot) && obj.depthSlot > 0) {
    return roundMm(Math.min(obj.depthSlot, maxSafeDepth));
  }
  if (obj.depthSlot === 'near') {
    // Preserve compact 1-sheet unfolded height (<= 66 mm) on classroom-1sheet stages
    const isOneSheetStage = halfDepthMm <= 65;
    const desired = isOneSheetStage
      ? Math.min(nominalDepthMm + 4, Math.max(nominalDepthMm, 46 - heightMm))
      : Math.max(nominalDepthMm, 22);
    return roundMm(Math.min(desired, maxSafeDepth));
  }
  return roundMm(Math.min(nominalDepthMm, maxSafeDepth));
}

function isCaptionTargetId(targetId: string): boolean {
  return targetId === SCENE_CAPTION_TARGET_ID || targetId === 'caption';
}

function resolveCaptionGeometry(doc: FoldorioDocument):
  | {
      readonly xMm: number;
      readonly yMm: number;
      readonly widthMm: number;
      readonly heightMm: number;
      readonly fontSizePt: number;
      readonly nominalWidthMm: number;
      readonly nominalHeightMm: number;
      readonly rectLocalMm: AABB2D;
    }
  | undefined {
  const cap = doc.caption;
  if (!cap) return undefined;

  const stageW = doc.stage.widthMm;
  const halfW = stageW * 0.5;
  const halfH = doc.stage.heightMm * 0.5;
  const margin = CAPTION_STAGE_MARGIN_MM;

  const targetW = cap.placement === 'backdrop-header' ? 130 : 120;
  const nominalWidthMm = Math.min(targetW, Math.max(40, stageW - 12));
  const nominalHeightMm = Math.min(16, Math.max(10, halfH * 0.28));

  const maxW = Math.max(CAPTION_MIN_WIDTH_MM, stageW - 4);
  const maxH = Math.max(CAPTION_MIN_HEIGHT_MM, halfH - 4);

  const rawW = cap.widthMm !== undefined && Number.isFinite(cap.widthMm) ? cap.widthMm : nominalWidthMm;
  const rawH = cap.heightMm !== undefined && Number.isFinite(cap.heightMm) ? cap.heightMm : nominalHeightMm;
  const widthMm = roundMm(clamp(rawW, CAPTION_MIN_WIDTH_MM, maxW));
  const heightMm = roundMm(clamp(rawH, CAPTION_MIN_HEIGHT_MM, maxH));

  const maxCenterX = Math.max(0, halfW - margin - widthMm * 0.5);
  const rawX = cap.xMm !== undefined && Number.isFinite(cap.xMm) ? cap.xMm : 0;
  const xMm = roundMm(clamp(rawX, -maxCenterX, maxCenterX));

  const defaultMaxY = roundMm(halfH - 2);
  const defaultMinY = roundMm(Math.max(2, defaultMaxY - heightMm));
  const defaultCenterY = (defaultMinY + defaultMaxY) * 0.5;
  const minCenterY = margin + heightMm * 0.5;
  const maxCenterY = Math.max(minCenterY, halfH - margin - heightMm * 0.5);
  const rawY = cap.yMm !== undefined && Number.isFinite(cap.yMm) ? cap.yMm : defaultCenterY;
  const yMm = roundMm(clamp(rawY, minCenterY, maxCenterY));

  const minX = roundMm(clamp(halfW + xMm - widthMm * 0.5, margin, Math.max(margin, stageW - margin - widthMm)));
  const maxX = roundMm(minX + widthMm);
  const minY = roundMm(clamp(yMm - heightMm * 0.5, margin, Math.max(margin, halfH - margin - heightMm)));
  const maxY = roundMm(minY + heightMm);

  const fontSizePt = roundMm(
    clamp(
      cap.fontSizePt !== undefined && Number.isFinite(cap.fontSizePt)
        ? cap.fontSizePt
        : DEFAULT_CAPTION_FONT_SIZE_PT,
      CAPTION_MIN_FONT_SIZE_PT,
      CAPTION_MAX_FONT_SIZE_PT,
    ),
  );

  return {
    xMm: roundMm((minX + maxX) * 0.5 - halfW),
    yMm: roundMm((minY + maxY) * 0.5),
    widthMm,
    heightMm,
    fontSizePt,
    nominalWidthMm,
    nominalHeightMm,
    rectLocalMm: { minX, minY, maxX, maxY },
  };
}

function resolveSceneCaption(doc: FoldorioDocument): ResolvedCaption | undefined {
  const cap = doc.caption;
  if (!cap) return undefined;
  const title = sanitizeWinAnsiText(cap.title, SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS);
  const titleDe = cap.titleDe
    ? sanitizeWinAnsiText(cap.titleDe, SCISSORS_SAFE_CONSTANTS.CAPTION_TITLE_MAX_CHARS)
    : undefined;
  const author = cap.author
    ? sanitizeWinAnsiText(cap.author, SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS)
    : undefined;
  const authorDe = cap.authorDe
    ? sanitizeWinAnsiText(cap.authorDe, SCISSORS_SAFE_CONSTANTS.CAPTION_AUTHOR_MAX_CHARS)
    : undefined;

  if (!title && !titleDe && !author && !authorDe) {
    return undefined;
  }

  const geom = resolveCaptionGeometry(doc);
  if (!geom) return undefined;

  return {
    title,
    ...(titleDe ? { titleDe } : {}),
    ...(author ? { author } : {}),
    ...(authorDe ? { authorDe } : {}),
    placement: cap.placement,
    style: cap.style,
    color: cap.color ?? '#25292E',
    xMm: geom.xMm,
    yMm: geom.yMm,
    widthMm: geom.widthMm,
    heightMm: geom.heightMm,
    fontSizePt: geom.fontSizePt,
    rectLocalMm: geom.rectLocalMm,
  };
}

/**
 * Compiles a declarative `FoldorioDocument` + `CatalogMap` into exact-mm `CompiledScene` IR
 * ready for kinematics, verification, unfolding, and export.
 */
export function compileScene(doc: FoldorioDocument, catalog: CatalogMap): CompiledScene {
  const paperStock = getPaperStock(doc.stage.paperStockId);
  const t = paperStock.thicknessMm;
  const stageW = doc.stage.widthMm;
  const halfDepth = doc.stage.heightMm * 0.5;
  const edgeMargin = doc.stage.edgeMarginMm;
  const stageContext = { stageWidthMm: stageW, stageHalfDepthMm: halfDepth };

  const mechanisms: PopUpMechanism[] = [];
  const mechById = new Map<string, PopUpMechanism>();
  const customAssets = buildCustomAssetsMap(doc);

  // Compile in 2 passes: base objects first, then mounted-child & cross-bridge
  const orderedObjects = [
    ...doc.objects.filter((o) => o.zone !== 'mounted-child' && catalog[o.recipeId]?.primitive !== 'cross-bridge'),
    ...doc.objects.filter((o) => o.zone === 'mounted-child'),
    ...doc.objects.filter((o) => o.zone !== 'mounted-child' && catalog[o.recipeId]?.primitive === 'cross-bridge'),
  ];

  for (const obj of orderedObjects) {
    const resolved = resolveRecipeForItem(obj.recipeId, obj.source, catalog, customAssets);
    if (!resolved) continue;
    const { recipe, customAsset } = resolved;
    const palette = resolvePalette(recipe, obj.customColors);
    const ov = obj.mechanismOverrides;

    const effectiveScaleX = obj.scaleX ?? obj.scale;
    const effectiveScaleY = obj.scaleY ?? obj.scale;
    const effectiveDepthScale =
      obj.scaleX === undefined && obj.scaleY === undefined
        ? obj.scale
        : Math.min(effectiveScaleX, effectiveScaleY);
    const scaledDepthMm =
      recipe.primitive === 'parallel-stage'
        ? Math.max(
            Math.min(recipe.nominalSizeMm.depthMm, 13.5),
            recipe.nominalSizeMm.depthMm * effectiveDepthScale,
          )
        : recipe.primitive === 'tiered-stage'
          ? Math.max(
              Math.min(recipe.nominalSizeMm.depthMm, 19.5),
              recipe.nominalSizeMm.depthMm * effectiveDepthScale,
            )
          : recipe.nominalSizeMm.depthMm * effectiveDepthScale;

    const baseSize: CatalogSizeMm = {
      widthMm: roundMm(ov?.widthMm ?? recipe.nominalSizeMm.widthMm * effectiveScaleX),
      heightMm: roundMm(
        ov?.riserLengthMm ?? ov?.ridgeLengthMm ?? recipe.nominalSizeMm.heightMm * effectiveScaleY,
      ),
      depthMm: roundMm(ov?.deckLengthMm ?? scaledDepthMm),
    };

    const profile = recipe.buildProfile(baseSize, palette, stageContext);

    if (profile.primitive === 'parallel-stage') {
      const widthMm = roundMm(ov?.widthMm ?? baseSize.widthMm);
      let riserLengthMm = roundMm(ov?.riserLengthMm ?? baseSize.heightMm);
      const defaultDeckMm =
        ov?.deckLengthMm ??
        resolveParallelStageDepthMm(
          obj,
          baseSize.depthMm,
          riserLengthMm,
          halfDepth,
          edgeMargin,
          t,
        );
      let deckLengthMm = roundMm(defaultDeckMm);

      // Re-run buildProfile if resolved deck differs from baseSize.depthMm
      let stageProf = profile;
      if (Math.abs(deckLengthMm - baseSize.depthMm) > 0.1) {
        const rebuilt = recipe.buildProfile(
          { widthMm, heightMm: riserLengthMm, depthMm: deckLengthMm },
          palette,
          stageContext,
        );
        if (rebuilt.primitive === 'parallel-stage') {
          stageProf = rebuilt;
        }
      }

      // In Play Mode (no explicit Craft Pro geometry overrides), guarantee 0° closed reach
      // stays inside stage bounds on both 160 & 250 gsm.
      const hasExplicitStageDims =
        ov?.riserLengthMm !== undefined ||
        ov?.deckLengthMm !== undefined ||
        ov?.frontOffsetMm !== undefined ||
        ov?.backOffsetMm !== undefined;
      if (!hasExplicitStageDims && obj.zone !== 'mounted-child') {
        const zLimit = halfDepth - edgeMargin - t - 0.15;
        const overflow = deckLengthMm + riserLengthMm - zLimit;
        if (overflow > 0) {
          // Prefer keeping deck >= 13.5 mm (for >= 3 mm inward tab clearance) and trimming riser slightly
          const minDeck = Math.min(deckLengthMm, 13.5);
          const deckTrim = Math.min(deckLengthMm - minDeck, overflow);
          if (deckTrim > 0) {
            deckLengthMm = roundMm(deckLengthMm - deckTrim);
          }
          const remaining = overflow - deckTrim;
          if (remaining > 0) {
            riserLengthMm = roundMm(Math.max(14, riserLengthMm - remaining));
          }
          const rebuilt = recipe.buildProfile(
            { widthMm, heightMm: riserLengthMm, depthMm: deckLengthMm },
            palette,
            stageContext,
          );
          if (rebuilt.primitive === 'parallel-stage') {
            stageProf = rebuilt;
          }
        }
      }

      const frontOffsetMm = roundMm(ov?.frontOffsetMm ?? deckLengthMm);
      const backOffsetMm = roundMm(ov?.backOffsetMm ?? riserLengthMm);

      const tabDepth = Math.max(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM, paperStock.minTabWidthMm);
      const minInwardOffset = tabDepth + SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM + t;
      const autoFrontPlacement: StageTabPlacement =
        frontOffsetMm >= minInwardOffset ? 'inward' : 'outward';
      const autoBackPlacement: StageTabPlacement =
        backOffsetMm >= minInwardOffset ? 'inward' : 'outward';
      const pref = stageProf.preferredTabPlacement;
      const resolvePrefSide = (
        preferred: StageTabPlacement | undefined,
        offsetMm: number,
        autoSide: StageTabPlacement,
      ): StageTabPlacement => {
        if (!preferred) return autoSide;
        if (preferred === 'inward' && offsetMm < minInwardOffset) {
          return 'outward';
        }
        return preferred;
      };
      const frontTabPlacement: StageTabPlacement =
        ov?.tabPlacement ?? resolvePrefSide(pref?.front, frontOffsetMm, autoFrontPlacement);
      const backTabPlacement: StageTabPlacement =
        ov?.tabPlacement ?? resolvePrefSide(pref?.back, backOffsetMm, autoBackPlacement);
      const tabPlacement: StageTabPlacement =
        ov?.tabPlacement ??
        (frontTabPlacement === backTabPlacement
          ? frontTabPlacement
          : Math.min(frontOffsetMm, backOffsetMm) >= minInwardOffset
            ? 'inward'
            : 'outward');
      const hasIndependentTabs =
        frontTabPlacement !== tabPlacement || backTabPlacement !== tabPlacement || pref !== undefined;

      const flipW = obj.flipX ? widthMm : undefined;
      const riserLeft = obj.flipX
        ? flipPointsX(stageProf.riserRightProfile, widthMm)
        : stageProf.riserLeftProfile;
      const riserRight = obj.flipX
        ? flipPointsX(stageProf.riserLeftProfile, widthMm)
        : stageProf.riserRightProfile;
      const deckLeft = obj.flipX
        ? flipPointsX(stageProf.deckRightProfile, widthMm)
        : stageProf.deckLeftProfile;
      const deckRight = obj.flipX
        ? flipPointsX(stageProf.deckLeftProfile, widthMm)
        : stageProf.deckRightProfile;

      const decals: PanelDecal[] = [
        ...expandArtList(stageProf.artByPanel['stage-riser'], `${obj.id}-riser`, 'stage-riser', palette, flipW),
        ...expandArtList(stageProf.artByPanel['stage-deck'], `${obj.id}-deck`, 'stage-deck', palette, flipW),
      ];

      const parentMount =
        obj.zone === 'mounted-child' && obj.parentObjectId
          ? {
              parentId: obj.parentObjectId,
              surface: obj.parentSurface ?? ('stage-back-hinge' as ParentMountSurface),
            }
          : undefined;

      const stageBackdropHex = doc.stage.backdropColor || palette.primary;
      const mech: ParallelStageMechanism = {
        id: obj.id,
        kind: 'parallel-stage',
        ownerObjectId: obj.id,
        recipeId: obj.recipeId,
        name: recipe.name.en,
        nameDe: recipe.name.de,
        color: stageProf.blendBackgroundWithStage ? stageBackdropHex : palette.primary,
        secondaryColor: stageProf.blendBackgroundWithStage ? stageBackdropHex : palette.secondary,
        ...(parentMount ? { parentMount } : {}),
        tabPlacement,
        ...(hasIndependentTabs ? { frontTabPlacement, backTabPlacement } : {}),
        xCenterMm: roundMm(obj.xMm),
        widthMm,
        ...(stageProf.ridgeWidthMm !== undefined ? { ridgeWidthMm: roundMm(stageProf.ridgeWidthMm) } : {}),
        frontOffsetMm,
        backOffsetMm,
        riserLengthMm,
        deckLengthMm,
        ...(riserLeft ? { riserLeftProfile: riserLeft } : {}),
        ...(riserRight ? { riserRightProfile: riserRight } : {}),
        ...(deckLeft ? { deckLeftProfile: deckLeft } : {}),
        ...(deckRight ? { deckRightProfile: deckRight } : {}),
        ...(decals.length > 0 ? { decals } : {}),
        ...(customAsset ? { customAssetId: customAsset.id } : {}),
        ...(obj.flipX ? { flipX: true } : {}),
      };
      mechanisms.push(mech);
      mechById.set(mech.id, mech);
    } else if (profile.primitive === 'tiered-stage') {
      const tabDepth = Math.max(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM, paperStock.minTabWidthMm);
      const lowerWidthMm = roundMm(ov?.widthMm ?? baseSize.widthMm);
      let totalHeightMm = roundMm(ov?.riserLengthMm ?? baseSize.heightMm);
      let lowerDepthMm = roundMm(
        ov?.deckLengthMm ??
          (typeof obj.depthSlot === 'number' && Number.isFinite(obj.depthSlot) && obj.depthSlot > 0
            ? Math.max(19.5, obj.depthSlot)
            : baseSize.depthMm),
      );

      let tieredProf = profile;
      const computeTierDims = (
        prof: Extract<typeof profile, { readonly primitive: 'tiered-stage' }>,
        w1: number,
        hTotal: number,
        d1: number,
      ) => {
        const ratio = clamp(prof.lower.heightRatio, 0.25, 0.75);
        const h1 = roundMm(clamp(hTotal * ratio, 15, Math.max(15, hTotal - 14)));
        const h2 = roundMm(Math.max(14, hTotal - h1));
        const w2 = roundMm(clamp(prof.upper.widthMm, 12, w1));
        const d2Max = Math.max(6.0, d1 - tabDepth - 1.5);
        const d2 = roundMm(clamp(prof.upper.depthMm, 6.0, d2Max));
        return { h1, h2, w2, d2 };
      };

      if (Math.abs(lowerDepthMm - baseSize.depthMm) > 0.1) {
        const rebuilt = recipe.buildProfile(
          { widthMm: lowerWidthMm, heightMm: totalHeightMm, depthMm: lowerDepthMm },
          palette,
          stageContext,
        );
        if (rebuilt.primitive === 'tiered-stage') {
          tieredProf = rebuilt;
        }
      }

      let dims = computeTierDims(tieredProf, lowerWidthMm, totalHeightMm, lowerDepthMm);

      // In Play Mode (no explicit Craft Pro geometry overrides), guarantee 2-tier 0° closed reach
      // with explicit 2*t paper stack clearance on both 160 gsm and 250 gsm.
      const hasExplicitDims =
        ov?.riserLengthMm !== undefined ||
        ov?.deckLengthMm !== undefined ||
        ov?.frontOffsetMm !== undefined ||
        ov?.backOffsetMm !== undefined;
      if (!hasExplicitDims) {
        const zLimit2T = halfDepth - edgeMargin - 2 * t - 0.15;
        const reach0 = Math.max(lowerDepthMm + dims.h1, dims.h1 + dims.h2 + dims.d2);
        const overflow = reach0 - zLimit2T;
        if (overflow > 0) {
          totalHeightMm = roundMm(Math.max(29, totalHeightMm - overflow));
          const rebuilt = recipe.buildProfile(
            { widthMm: lowerWidthMm, heightMm: totalHeightMm, depthMm: lowerDepthMm },
            palette,
            stageContext,
          );
          if (rebuilt.primitive === 'tiered-stage') {
            tieredProf = rebuilt;
          }
          dims = computeTierDims(tieredProf, lowerWidthMm, totalHeightMm, lowerDepthMm);
          // Re-check lower reach D1 + H1 <= halfDepth - edgeMargin - t - 0.15
          const lowerOverflow = lowerDepthMm + dims.h1 - (halfDepth - edgeMargin - t - 0.15);
          if (lowerOverflow > 0) {
            lowerDepthMm = roundMm(Math.max(19.5, lowerDepthMm - lowerOverflow));
            const rebuilt2 = recipe.buildProfile(
              { widthMm: lowerWidthMm, heightMm: totalHeightMm, depthMm: lowerDepthMm },
              palette,
              stageContext,
            );
            if (rebuilt2.primitive === 'tiered-stage') {
              tieredProf = rebuilt2;
            }
            dims = computeTierDims(tieredProf, lowerWidthMm, totalHeightMm, lowerDepthMm);
          }
        }
      }

      const { h1, h2, w2, d2 } = dims;
      const lowerFrontOffsetMm = roundMm(ov?.frontOffsetMm ?? lowerDepthMm);
      const lowerBackOffsetMm = roundMm(ov?.backOffsetMm ?? h1);
      const lowerFrontPlacement: StageTabPlacement =
        ov?.tabPlacement ?? (lowerFrontOffsetMm >= 13.5 + t ? 'inward' : 'outward');
      const lowerBackPlacement: StageTabPlacement =
        ov?.tabPlacement ??
        (lowerBackOffsetMm >= tabDepth + SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM + t
          ? 'inward'
          : 'outward');
      const lowerTabPlacement: StageTabPlacement =
        lowerFrontPlacement === lowerBackPlacement ? lowerFrontPlacement : 'inward';

      const flipW1 = obj.flipX ? lowerWidthMm : undefined;
      const lowerRiserLeft = obj.flipX
        ? flipPointsX(tieredProf.lower.riserRightProfile, lowerWidthMm)
        : tieredProf.lower.riserLeftProfile;
      const lowerRiserRight = obj.flipX
        ? flipPointsX(tieredProf.lower.riserLeftProfile, lowerWidthMm)
        : tieredProf.lower.riserRightProfile;
      const lowerDeckLeft = obj.flipX
        ? flipPointsX(tieredProf.lower.deckRightProfile, lowerWidthMm)
        : tieredProf.lower.deckLeftProfile;
      const lowerDeckRight = obj.flipX
        ? flipPointsX(tieredProf.lower.deckLeftProfile, lowerWidthMm)
        : tieredProf.lower.deckRightProfile;

      const lowerDecals: PanelDecal[] = [
        ...expandArtList(
          tieredProf.lower.artByPanel['stage-riser'],
          `${obj.id}-riser`,
          'stage-riser',
          palette,
          flipW1,
        ),
        ...expandArtList(
          tieredProf.lower.artByPanel['stage-deck'],
          `${obj.id}-deck`,
          'stage-deck',
          palette,
          flipW1,
        ),
      ];

      const lowerMech: ParallelStageMechanism = {
        id: obj.id,
        kind: 'parallel-stage',
        ownerObjectId: obj.id,
        tierRole: 'lower',
        recipeId: obj.recipeId,
        name: recipe.name.en,
        nameDe: recipe.name.de,
        color: palette.primary,
        secondaryColor: palette.secondary,
        tabPlacement: lowerTabPlacement,
        frontTabPlacement: lowerFrontPlacement,
        backTabPlacement: lowerBackPlacement,
        xCenterMm: roundMm(obj.xMm),
        widthMm: lowerWidthMm,
        ...(tieredProf.lower.ridgeWidthMm !== undefined
          ? { ridgeWidthMm: roundMm(tieredProf.lower.ridgeWidthMm) }
          : {}),
        frontOffsetMm: lowerFrontOffsetMm,
        backOffsetMm: lowerBackOffsetMm,
        riserLengthMm: h1,
        deckLengthMm: lowerDepthMm,
        ...(lowerRiserLeft ? { riserLeftProfile: lowerRiserLeft } : {}),
        ...(lowerRiserRight ? { riserRightProfile: lowerRiserRight } : {}),
        ...(lowerDeckLeft ? { deckLeftProfile: lowerDeckLeft } : {}),
        ...(lowerDeckRight ? { deckRightProfile: lowerDeckRight } : {}),
        ...(lowerDecals.length > 0 ? { decals: lowerDecals } : {}),
        ...(obj.flipX ? { flipX: true } : {}),
      };

      // Upper tier mounted rigidly on lower tier's stage-back-hinge with 2*t clearance & mixed tabs
      const upperId = `${obj.id}__upper`;
      const maxOffsetX = Math.max(0, (lowerWidthMm - w2) * 0.5);
      const rawOffsetX = tieredProf.upper.offsetXMm ?? 0;
      const clampedOffsetX = clamp(rawOffsetX, -maxOffsetX, maxOffsetX);
      const signedOffsetX = obj.flipX ? -clampedOffsetX : clampedOffsetX;
      const upperXCenterMm = roundMm(obj.xMm + signedOffsetX);

      const upperFrontPlacement: StageTabPlacement =
        d2 < 13.5 + t && d2 + tabDepth <= lowerDepthMm - 1.5 + 1e-4 ? 'outward' : 'inward';
      const upperBackPlacement: StageTabPlacement =
        h2 >= tabDepth + SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM ? 'inward' : 'outward';
      const upperTabPlacement: StageTabPlacement =
        upperFrontPlacement === upperBackPlacement ? upperFrontPlacement : 'outward';

      const flipW2 = obj.flipX ? w2 : undefined;
      const upperRiserLeft = obj.flipX
        ? flipPointsX(tieredProf.upper.riserRightProfile, w2)
        : tieredProf.upper.riserLeftProfile;
      const upperRiserRight = obj.flipX
        ? flipPointsX(tieredProf.upper.riserLeftProfile, w2)
        : tieredProf.upper.riserRightProfile;
      const upperDeckLeft = obj.flipX
        ? flipPointsX(tieredProf.upper.deckRightProfile, w2)
        : tieredProf.upper.deckLeftProfile;
      const upperDeckRight = obj.flipX
        ? flipPointsX(tieredProf.upper.deckLeftProfile, w2)
        : tieredProf.upper.deckRightProfile;

      const upperDecals: PanelDecal[] = [
        ...expandArtList(
          tieredProf.upper.artByPanel['stage-riser'],
          `${upperId}-riser`,
          'stage-riser',
          palette,
          flipW2,
        ),
        ...expandArtList(
          tieredProf.upper.artByPanel['stage-deck'],
          `${upperId}-deck`,
          'stage-deck',
          palette,
          flipW2,
        ),
      ];

      const upperBlend = Boolean(tieredProf.upper.blendBackgroundWithStage);
      const upperBackdropHex = doc.stage.backdropColor || palette.primary;
      const upperMech: ParallelStageMechanism = {
        id: upperId,
        kind: 'parallel-stage',
        ownerObjectId: obj.id,
        tierRole: 'upper',
        recipeId: obj.recipeId,
        name: recipe.name.en,
        nameDe: recipe.name.de,
        color: upperBlend ? upperBackdropHex : palette.primary,
        secondaryColor: upperBlend ? upperBackdropHex : palette.secondary,
        parentMount: { parentId: obj.id, surface: 'stage-back-hinge' },
        tabPlacement: upperTabPlacement,
        frontTabPlacement: upperFrontPlacement,
        backTabPlacement: upperBackPlacement,
        xCenterMm: upperXCenterMm,
        widthMm: w2,
        ...(tieredProf.upper.ridgeWidthMm !== undefined
          ? { ridgeWidthMm: roundMm(tieredProf.upper.ridgeWidthMm) }
          : {}),
        frontOffsetMm: d2,
        backOffsetMm: h2,
        riserLengthMm: h2,
        deckLengthMm: d2,
        ...(upperRiserLeft ? { riserLeftProfile: upperRiserLeft } : {}),
        ...(upperRiserRight ? { riserRightProfile: upperRiserRight } : {}),
        ...(upperDeckLeft ? { deckLeftProfile: upperDeckLeft } : {}),
        ...(upperDeckRight ? { deckRightProfile: upperDeckRight } : {}),
        ...(upperDecals.length > 0 ? { decals: upperDecals } : {}),
        ...(obj.flipX ? { flipX: true } : {}),
      };

      mechanisms.push(lowerMech, upperMech);
      mechById.set(lowerMech.id, lowerMech);
      mechById.set(upperMech.id, upperMech);
    } else if (profile.primitive === 'v-fold') {
      const wingLen = roundMm(
        Math.max(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM, baseSize.widthMm * 0.5),
      );
      const ridgeLengthMm = roundMm(ov?.ridgeLengthMm ?? baseSize.heightMm);
      const frontAngleDeg = roundDeg(ov?.frontAngleDeg ?? 45);
      const backAngleDeg = roundDeg(ov?.backAngleDeg ?? 45);
      const defaultBeta = profile.preferredWingAngleDeg ?? 55;
      const frontWingAngleDeg = roundDeg(ov?.frontWingAngleDeg ?? defaultBeta);
      const backWingAngleDeg = roundDeg(
        ov?.backWingAngleDeg ??
          (ov?.frontAngleDeg !== undefined ||
          ov?.backAngleDeg !== undefined ||
          ov?.frontWingAngleDeg !== undefined
            ? clamp(frontAngleDeg + frontWingAngleDeg - backAngleDeg, 20, 140)
            : defaultBeta),
      );

      let parentMount: VFoldMechanism['parentMount'];
      if (obj.zone === 'mounted-child' && obj.parentObjectId) {
        const parentMech = mechById.get(obj.parentObjectId);
        const defaultSurface: ParentMountSurface =
          parentMech?.kind === 'v-fold' ? 'vfold-front-hinge' : 'stage-back-hinge';
        parentMount = {
          parentId: obj.parentObjectId,
          surface: obj.parentSurface ?? defaultSurface,
        };
      }

      const decals: PanelDecal[] = [
        ...expandArtList(profile.artByPanel['v-front-wing'], `${obj.id}-vf`, 'v-front-wing', palette),
        ...expandArtList(profile.artByPanel['v-back-wing'], `${obj.id}-vb`, 'v-back-wing', palette),
      ];

      const mech: VFoldMechanism = {
        id: obj.id,
        kind: 'v-fold',
        recipeId: obj.recipeId,
        name: recipe.name.en,
        nameDe: recipe.name.de,
        color: palette.primary,
        secondaryColor: palette.secondary,
        ...(parentMount ? { parentMount } : {}),
        apexXMm: roundMm(obj.xMm),
        direction: obj.flipX ? -1 : 1,
        frontAngleDeg,
        backAngleDeg,
        frontWingAngleDeg,
        backWingAngleDeg,
        ridgeLengthMm,
        frontWingLengthMm: wingLen,
        backWingLengthMm: wingLen,
        foldDirection: 'inward',
        ...(profile.frontProfile ? { frontProfile: profile.frontProfile } : {}),
        ...(profile.backProfile ? { backProfile: profile.backProfile } : {}),
        ...(decals.length > 0 ? { decals } : {}),
      };
      mechanisms.push(mech);
      mechById.set(mech.id, mech);
    } else if (profile.primitive === 'cross-bridge') {
      const heightMm = roundMm(ov?.riserLengthMm ?? baseSize.heightMm);
      let xLeftMm = roundMm(obj.xMm - baseSize.widthMm * 0.5);
      let xRightMm = roundMm(obj.xMm + baseSize.widthMm * 0.5);
      let offsetMm = roundMm(
        ov?.frontOffsetMm ??
          (typeof obj.depthSlot === 'number' && obj.depthSlot > 0
            ? obj.depthSlot
            : Math.max(14, baseSize.depthMm)),
      );
      let parentStageId: string | undefined;
      let rightStageId: string | undefined;

      if (obj.bridgeAnchorIds) {
        const a = mechById.get(obj.bridgeAnchorIds[0]);
        const b = mechById.get(obj.bridgeAnchorIds[1]);
        if (a?.kind === 'parallel-stage' && b?.kind === 'parallel-stage' && a.id !== b.id) {
          const [leftSt, rightSt] = a.xCenterMm <= b.xCenterMm ? [a, b] : [b, a];
          const candLeft = roundMm(leftSt.xCenterMm + leftSt.widthMm * 0.5);
          const candRight = roundMm(rightSt.xCenterMm - rightSt.widthMm * 0.5);
          if (candRight > candLeft + 4) {
            xLeftMm = candLeft;
            xRightMm = candRight;
            offsetMm = leftSt.frontOffsetMm;
            parentStageId = leftSt.id;
            rightStageId = rightSt.id;
          }
        }
      }

      const spanMm = roundMm(Math.max(10, xRightMm - xLeftMm));
      const finalProfile =
        Math.abs(spanMm - baseSize.widthMm) > 0.1
          ? recipe.buildProfile(
              { widthMm: spanMm, heightMm, depthMm: baseSize.depthMm },
              palette,
              stageContext,
            )
          : profile;
      const bridgeProf = finalProfile.primitive === 'cross-bridge' ? finalProfile : profile;
      const flipW = obj.flipX ? spanMm : undefined;
      const topProfile = obj.flipX
        ? flipPointsX(bridgeProf.topProfile, spanMm)?.reverse()
        : bridgeProf.topProfile;

      const decals = expandArtList(
        bridgeProf.artByPanel['cross-bridge'],
        `${obj.id}-cb`,
        'cross-bridge',
        palette,
        flipW,
      );

      const mech: CrossBridgeMechanism = {
        id: obj.id,
        kind: 'cross-bridge',
        recipeId: obj.recipeId,
        name: recipe.name.en,
        nameDe: recipe.name.de,
        color: palette.primary,
        secondaryColor: palette.secondary,
        xLeftMm,
        xRightMm: roundMm(xLeftMm + spanMm),
        offsetMm,
        targetPage: 'front',
        ...(parentStageId ? { parentStageId } : {}),
        ...(rightStageId ? { rightStageId } : {}),
        heightMm,
        ...(topProfile ? { topProfile } : {}),
        ...(decals.length > 0 ? { decals } : {}),
      };
      mechanisms.push(mech);
      mechById.set(mech.id, mech);
    }
  }

  // Compile A-frame standees
  const standees: ResolvedStandee[] = [];
  for (const st of doc.standees) {
    const resolved = resolveRecipeForItem(st.recipeId, st.source, catalog, customAssets);
    if (!resolved) continue;
    const { recipe, customAsset } = resolved;
    const palette = resolvePalette(recipe, st.customColors);
    const sizeMm: CatalogSizeMm = {
      widthMm: roundMm(recipe.nominalSizeMm.widthMm * st.scale),
      heightMm: roundMm(recipe.nominalSizeMm.heightMm * st.scale),
      depthMm: roundMm(recipe.nominalSizeMm.depthMm * st.scale),
    };
    const profile = recipe.buildProfile(sizeMm, palette, stageContext);
    if (profile.primitive !== 'standee') continue;

    const floorFlapMm = roundMm(
      Math.max(SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM, profile.floorFlapMm),
    );
    const topBridgeWidthMm = roundMm(
      Math.max(SCISSORS_SAFE_CONSTANTS.STANDEE_MIN_TOP_BRIDGE_MM, profile.topBridgeWidthMm),
    );
    const frontDecals = expandArtList(profile.frontArt, `${st.id}-sf`, 'standee-front', palette);
    const backDecals = expandArtList(
      profile.backArt ?? profile.frontArt,
      `${st.id}-sb`,
      'standee-back',
      palette,
    );

    standees.push({
      id: st.id,
      recipeId: st.recipeId,
      name: recipe.name.en,
      nameDe: recipe.name.de,
      baseKind: 'a-frame',
      stagePosMm: { x: roundMm(st.stagePosMm.x), z: roundMm(st.stagePosMm.z) },
      yawDeg: roundDeg(st.yawDeg),
      widthMm: sizeMm.widthMm,
      heightMm: sizeMm.heightMm,
      floorFlapMm,
      topBridgeWidthMm,
      glueTabMm: SCISSORS_SAFE_CONSTANTS.STANDEE_GLUE_TAB_MM,
      silhouetteOutline: profile.silhouetteOutline,
      color: palette.primary,
      secondaryColor: palette.secondary,
      backgroundColor: st.backgroundColor?.trim() || DEFAULT_STANDEE_BACKGROUND_COLOR,
      frontDecals,
      backDecals,
      ...(customAsset ? { customAssetId: customAsset.id } : {}),
    });
  }

  // Compile surface decals
  const decals: ResolvedDecal[] = [];
  const stageDecals: PanelDecal[] = [];
  for (const dec of doc.decals) {
    const recipe = catalog[dec.recipeId];
    if (!recipe) continue;
    const palette = resolvePalette(recipe, dec.customColors);
    const sizeMm: CatalogSizeMm = {
      widthMm: roundMm(recipe.nominalSizeMm.widthMm * dec.scale),
      heightMm: roundMm(recipe.nominalSizeMm.heightMm * dec.scale),
      depthMm: roundMm(recipe.nominalSizeMm.depthMm * dec.scale),
    };
    const profile = recipe.buildProfile(sizeMm, palette, stageContext);
    if (profile.primitive !== 'decal') continue;

    const targetPanel: DecalTargetPanel =
      dec.target === 'stage-backdrop' ? 'base-back' : 'base-front';
    const rawDecals = expandArtList(profile.art, dec.id, targetPanel, palette);

    const placedDecals: PanelDecal[] = profile.stageParametric
      ? rawDecals
      : rawDecals.map((d) => {
          const cx = sizeMm.widthMm * 0.5;
          const cy = sizeMm.depthMm * 0.5;
          const rad = degToRad(dec.rotationDeg);
          const ox = dec.posMm.x + stageW * 0.5;
          const oy = dec.posMm.y;
          return {
            ...d,
            points: d.points.map((pt) => {
              const r = rotate2({ x: pt.x - cx, y: pt.y - cy }, rad);
              return { x: roundMm(ox + r.x), y: roundMm(oy + r.y) };
            }),
          };
        });

    decals.push({
      id: dec.id,
      recipeId: dec.recipeId,
      target: dec.target,
      decals: placedDecals,
    });
    stageDecals.push(...placedDecals);
  }

  const caption = resolveSceneCaption(doc);

  return {
    document: doc,
    paperStock,
    mechanisms,
    standees,
    decals,
    stageDecals,
    ...(customAssets !== undefined ? { customAssets } : {}),
    ...(caption !== undefined ? { caption } : {}),
  };
}

function makeTempId(prefix: string): string {
  return `__snap_${prefix}`;
}

function buildPreviewCandidate(
  zone: SnapZoneId,
  xMm: number,
  zMm: number,
  sizeMm: CatalogSizeMm,
  valid: boolean,
  extra?: {
    readonly depthSlot?: 'near' | 'mid' | 'far' | number;
    readonly parentObjectId?: string;
    readonly parentSurface?: ParentMountSurface;
    readonly bridgeAnchorIds?: readonly [string, string];
    readonly reason?: string;
    readonly replaceableObjectIds?: readonly string[];
  },
): SnapZoneCandidate {
  const isBackdrop = zone === 'backdrop-spine';
  const yCenter = isBackdrop ? sizeMm.heightMm * 0.5 : sizeMm.heightMm * 0.5;
  return {
    zone,
    xMm: roundMm(xMm),
    zMm: roundMm(zMm),
    ...(extra?.depthSlot !== undefined ? { depthSlot: extra.depthSlot } : {}),
    ...(extra?.parentObjectId !== undefined ? { parentObjectId: extra.parentObjectId } : {}),
    ...(extra?.parentSurface !== undefined ? { parentSurface: extra.parentSurface } : {}),
    ...(extra?.bridgeAnchorIds !== undefined ? { bridgeAnchorIds: extra.bridgeAnchorIds } : {}),
    valid,
    ...(extra?.reason !== undefined ? { reason: extra.reason } : {}),
    ...(extra?.replaceableObjectIds && extra.replaceableObjectIds.length > 0
      ? { replaceableObjectIds: extra.replaceableObjectIds }
      : {}),
    previewCenterWorldMm: vec3(roundMm(xMm), roundMm(yCenter), roundMm(zMm)),
    previewSizeMm: {
      widthMm: sizeMm.widthMm,
      depthMm: sizeMm.depthMm,
      heightMm: sizeMm.heightMm,
    },
  };
}

function makeUniqueObjectId(prefix: string, existingIds: ReadonlySet<string>): string {
  let idx = existingIds.size + 1;
  let candidate = `${prefix}-${idx}`;
  while (existingIds.has(candidate)) {
    idx += 1;
    candidate = `${prefix}-${idx}`;
  }
  return candidate;
}

function collectDependentObjectIds(
  doc: FoldorioDocument,
  seedIds: ReadonlySet<string>,
): Set<string> {
  const removed = new Set<string>(seedIds);
  let changed = true;
  while (changed) {
    changed = false;
    for (const obj of doc.objects) {
      if (removed.has(obj.id)) continue;
      const parentRemoved = obj.parentObjectId !== undefined && removed.has(obj.parentObjectId);
      const bridgeRemoved =
        obj.bridgeAnchorIds !== undefined &&
        (removed.has(obj.bridgeAnchorIds[0]) || removed.has(obj.bridgeAnchorIds[1]));
      if (parentRemoved || bridgeRemoved) {
        removed.add(obj.id);
        changed = true;
      }
    }
  }
  return removed;
}

function findBlockingObjectIds(
  baseDoc: FoldorioDocument,
  candidateObj: PlacedObject,
  catalog: CatalogMap,
  anglesDeg?: readonly number[],
): {
  readonly valid: boolean;
  readonly reason?: string;
  readonly blockingIds: readonly string[];
  readonly selfBlocked: boolean;
} {
  const testDoc: FoldorioDocument = {
    ...baseDoc,
    objects: [...baseDoc.objects, candidateObj],
  };
  const compiled = compileScene(testDoc, catalog);

  const ownerByMechId = new Map<string, string>();
  const ownedIds = new Set<string>([candidateObj.id]);
  for (const m of compiled.mechanisms) {
    const ownerId = m.kind === 'parallel-stage' && m.ownerObjectId ? m.ownerObjectId : m.id;
    ownerByMechId.set(m.id, ownerId);
    if (ownerId === candidateObj.id) {
      ownedIds.add(m.id);
    }
  }
  const existingObjectIds = new Set(baseDoc.objects.map((o) => o.id));
  const blockers = new Set<string>();
  let firstReason: string | undefined;

  // 2D tab overlap check (collect all conflicting existing owners without early return)
  const tabs = computeMechanismTabFootprints(compiled);
  const newTabs = tabs.filter((t) => ownedIds.has(t.mechanismId));
  const otherTabs = tabs.filter((t) => !ownedIds.has(t.mechanismId));
  for (const nt of newTabs) {
    for (const ot of otherTabs) {
      if (nt.hostPieceId !== ot.hostPieceId || nt.hostPage !== ot.hostPage) continue;
      if (polygonsOverlap2D(nt.polygon, ot.polygon, SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM)) {
        const ext = ownerByMechId.get(ot.mechanismId) ?? ot.mechanismId;
        if (existingObjectIds.has(ext)) {
          blockers.add(ext);
          firstReason ??= 'TAB_OVERLAP_OR_OOB';
        }
      }
    }
  }

  const report = verifyScene(compiled, anglesDeg ? { anglesDeg } : undefined);
  let selfBlocked = false;
  for (const d of report.diagnostics) {
    const touchesCandidate =
      ownedIds.has(d.objectId) || (d.otherObjectId !== undefined && ownedIds.has(d.otherObjectId));
    if (!touchesCandidate) continue;
    const isBlocking =
      d.severity === 'error' ||
      d.code === 'TAB_OVERLAP_OR_OOB' ||
      d.code === 'INWARD_TAB_SPINE_COLLISION';
    if (!isBlocking) continue;

    firstReason ??= d.code;
    let ext: string | undefined;
    if (!ownedIds.has(d.objectId)) {
      ext = ownerByMechId.get(d.objectId) ?? d.objectId;
    } else if (d.otherObjectId !== undefined && !ownedIds.has(d.otherObjectId)) {
      ext = ownerByMechId.get(d.otherObjectId) ?? d.otherObjectId;
    }

    if (ext !== undefined && existingObjectIds.has(ext)) {
      blockers.add(ext);
    } else {
      selfBlocked = true;
    }
  }

  if (selfBlocked) {
    return {
      valid: false,
      ...(firstReason ? { reason: firstReason } : {}),
      blockingIds: [],
      selfBlocked: true,
    };
  }
  if (blockers.size > 0) {
    return {
      valid: false,
      ...(firstReason ? { reason: firstReason } : {}),
      blockingIds: [...blockers],
      selfBlocked: false,
    };
  }
  return { valid: true, blockingIds: [], selfBlocked: false };
}

function solveReplaceableBlockers(
  doc: FoldorioDocument,
  candidateObj: PlacedObject,
  catalog: CatalogMap,
  options?: {
    readonly protectedIds?: ReadonlySet<string>;
    readonly fullVerify?: boolean;
  },
): {
  readonly valid: boolean;
  readonly reason?: string;
  readonly replaceableObjectIds?: readonly string[];
} {
  const anglesDeg = options?.fullVerify ? undefined : FAST_SNAP_ANGLES_DEG;
  const protectedIds = options?.protectedIds;
  const initial = findBlockingObjectIds(doc, candidateObj, catalog, anglesDeg);
  if (initial.valid) {
    return { valid: true };
  }
  if (initial.selfBlocked || initial.blockingIds.length === 0) {
    return { valid: false, ...(initial.reason ? { reason: initial.reason } : {}) };
  }

  let removed = new Set<string>();
  let currentBlockers = initial.blockingIds;

  for (let iter = 0; iter < 4; iter++) {
    let addedNew = false;
    for (const id of currentBlockers) {
      if (protectedIds?.has(id)) {
        return { valid: false, ...(initial.reason ? { reason: initial.reason } : {}) };
      }
      if (!removed.has(id)) {
        removed.add(id);
        addedNew = true;
      }
    }
    if (!addedNew) break;

    removed = collectDependentObjectIds(doc, removed);
    if (protectedIds) {
      for (const pid of protectedIds) {
        if (removed.has(pid)) {
          return { valid: false, ...(initial.reason ? { reason: initial.reason } : {}) };
        }
      }
    }

    const reducedDoc: FoldorioDocument = {
      ...doc,
      objects: doc.objects.filter((o) => !removed.has(o.id)),
    };
    const next = findBlockingObjectIds(reducedDoc, candidateObj, catalog, anglesDeg);
    if (next.valid) {
      const ordered = doc.objects.filter((o) => removed.has(o.id)).map((o) => o.id);
      return {
        valid: false,
        ...(initial.reason ? { reason: initial.reason } : {}),
        replaceableObjectIds: ordered,
      };
    }
    if (next.selfBlocked || next.blockingIds.length === 0) {
      return { valid: false, ...(initial.reason ? { reason: initial.reason } : {}) };
    }
    currentBlockers = next.blockingIds;
  }

  return { valid: false, ...(initial.reason ? { reason: initial.reason } : {}) };
}

function evaluateObjectPlacement(
  baseDoc: FoldorioDocument,
  candidateObj: PlacedObject,
  catalog: CatalogMap,
): { readonly valid: boolean; readonly reason?: string } {
  const testDoc: FoldorioDocument = {
    ...baseDoc,
    objects: [...baseDoc.objects, candidateObj],
  };
  const compiled = compileScene(testDoc, catalog);

  // Fast 2D tab pre-check before 3D collision sweep
  const ownedIds = new Set<string>([candidateObj.id]);
  for (const m of compiled.mechanisms) {
    if (m.kind === 'parallel-stage' && m.ownerObjectId === candidateObj.id) {
      ownedIds.add(m.id);
    }
  }
  const tabs = computeMechanismTabFootprints(compiled);
  const newTabs = tabs.filter((t) => ownedIds.has(t.mechanismId));
  const otherTabs = tabs.filter((t) => !ownedIds.has(t.mechanismId));
  for (const nt of newTabs) {
    for (const ot of otherTabs) {
      if (nt.hostPieceId !== ot.hostPieceId || nt.hostPage !== ot.hostPage) continue;
      if (polygonsOverlap2D(nt.polygon, ot.polygon, SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM)) {
        return { valid: false, reason: 'TAB_OVERLAP_OR_OOB' };
      }
    }
  }

  const report = verifyScene(compiled, { anglesDeg: FAST_SNAP_ANGLES_DEG });
  const blocking = report.diagnostics.find(
    (d) =>
      (ownedIds.has(d.objectId) || (d.otherObjectId !== undefined && ownedIds.has(d.otherObjectId))) &&
      (d.severity === 'error' ||
        d.code === 'TAB_OVERLAP_OR_OOB' ||
        d.code === 'INWARD_TAB_SPINE_COLLISION'),
  );
  if (blocking) {
    return { valid: false, reason: blocking.code };
  }
  return { valid: true };
}

function shiftTabFootprintX(tab: HostedTabFootprint, dxMm: number): HostedTabFootprint {
  if (Math.abs(dxMm) <= 1e-6) return tab;
  return {
    ...tab,
    hingeSegment: {
      start: { x: tab.hingeSegment.start.x + dxMm, y: tab.hingeSegment.start.y },
      end: { x: tab.hingeSegment.end.x + dxMm, y: tab.hingeSegment.end.y },
    },
    polygon: tab.polygon.map((p) => ({ x: p.x + dxMm, y: p.y })),
  };
}

const STANDEE_FLOOR_INSET_MM = 1.5;

function evaluateStandeePlacement(
  baseDoc: FoldorioDocument,
  candidateStandee: StandeeCharacter,
  catalog: CatalogMap,
  precompiledBase?: CompiledScene,
): { readonly valid: boolean; readonly reason?: string } {
  const stage = baseDoc.stage;
  const halfW = stage.widthMm * 0.5;
  const halfH = stage.heightMm * 0.5;
  const inset = STANDEE_FLOOR_INSET_MM;
  const customAssets = buildCustomAssetsMap(baseDoc);
  const resolved = resolveRecipeForItem(
    candidateStandee.recipeId,
    candidateStandee.source,
    catalog,
    customAssets,
  );
  const recipe = resolved?.recipe ?? catalog[candidateStandee.recipeId];
  if (!recipe) return { valid: false, reason: 'UNKNOWN_RECIPE' };

  const w = recipe.nominalSizeMm.widthMm * candidateStandee.scale;
  const flap = Math.max(
    SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM,
    recipe.nominalSizeMm.depthMm * candidateStandee.scale,
  );
  const cx = candidateStandee.stagePosMm.x;
  const cz = candidateStandee.stagePosMm.z;
  const rad = degToRad(-candidateStandee.yawDeg);
  const hw = w * 0.5;
  const hd = flap * 0.5;
  const fp: Polygon2D = [
    { x: -hw, y: -hd },
    { x: hw, y: -hd },
    { x: hw, y: hd },
    { x: -hw, y: hd },
  ].map((c) => {
    const r = rotate2(c, rad);
    return { x: cx + r.x, y: cz + r.y };
  });

  if (
    fp.some(
      (pt) =>
        pt.x < -halfW + inset ||
        pt.x > halfW - inset ||
        pt.y < inset ||
        pt.y > halfH - inset,
    )
  ) {
    return { valid: false, reason: 'STANDEE_OUT_OF_BOUNDS' };
  }

  // Softly prefer unstacked floor spots when auto-spawning a new standee
  // (loose standees never collide with pop-up front glue tabs).
  const compiled = precompiledBase ?? compileScene(baseDoc, catalog);
  for (const other of compiled.standees) {
    if (other.id === candidateStandee.id) continue;
    const ow = other.widthMm * 0.5;
    const od = other.floorFlapMm * 0.5;
    const orad = degToRad(-other.yawDeg);
    const otherPoly: Polygon2D = [
      { x: -ow, y: -od },
      { x: ow, y: -od },
      { x: ow, y: od },
      { x: -ow, y: od },
    ].map((c) => {
      const r = rotate2(c, orad);
      return { x: other.stagePosMm.x + r.x, y: other.stagePosMm.z + r.y };
    });
    if (polygonsOverlap2D(fp, otherPoly, 4.0)) {
      return { valid: false, reason: 'STANDEE_COLLISION' };
    }
  }

  return { valid: true };
}

/**
 * Lists legal (and blocked) snap-zone candidates across the stage for UI ghost preview.
 */
export function listSnapZones(
  doc: FoldorioDocument,
  recipe: CatalogRecipe,
  catalog: CatalogMap,
): readonly SnapZoneCandidate[] {
  const effectiveCatalog = buildEffectiveCatalog(catalog, recipe);
  const isCustomRecipe = !catalog[recipe.id];
  const itemSource: 'catalog' | 'custom' = isCustomRecipe ? 'custom' : 'catalog';
  const candidates: SnapZoneCandidate[] = [];
  const halfW = doc.stage.widthMm * 0.5;
  const halfH = doc.stage.heightMm * 0.5;
  const sizeMm = recipe.nominalSizeMm;
  const xLimit = Math.max(0, halfW - doc.stage.edgeMarginMm - sizeMm.widthMm * 0.5);

  const sampleXs = [0, -45, 45, -24, 24, -64, 64]
    .filter((x) => Math.abs(x) <= xLimit + 1)
    .map((x) => roundMm(clamp(x, -xLimit, xLimit)));
  const uniqueXs = [...new Set(sampleXs)];

  if (recipe.primitive === 'standee') {
    const zs = [roundMm(Math.min(halfH - 16, 40)), roundMm(Math.min(halfH - 26, 28))];
    for (const z of zs) {
      for (const x of uniqueXs) {
        candidates.push(buildPreviewCandidate('floor-standee', x, z, sizeMm, true));
      }
    }
    return candidates;
  }

  if (recipe.primitive === 'decal') {
    const isBackdrop = recipe.allowedZones.includes('surface-decal');
    if (isBackdrop) {
      candidates.push(buildPreviewCandidate('surface-decal', 0, roundMm(halfH * 0.4), sizeMm, true));
    }
    return candidates;
  }

  const compiled = compileScene(doc, effectiveCatalog);

  if (recipe.allowedZones.includes('mounted-child')) {
    for (const mech of compiled.mechanisms) {
      if (mech.parentMount) continue;
      if (mech.kind === 'parallel-stage' && mech.widthMm >= 44 && mech.deckLengthMm >= 24) {
        const candObj: PlacedObject = {
          id: makeTempId('mc'),
          source: itemSource,
          recipeId: recipe.id,
          zone: 'mounted-child',
          xMm: mech.xCenterMm,
          depthSlot: 'mid',
          scale: 1,
          parentObjectId: mech.id,
          parentSurface: 'stage-back-hinge',
        };
        const res = solveReplaceableBlockers(doc, candObj, effectiveCatalog, {
          protectedIds: new Set([mech.id]),
        });
        candidates.push(
          buildPreviewCandidate('mounted-child', mech.xCenterMm, mech.frontOffsetMm, sizeMm, res.valid, {
            depthSlot: 'mid',
            parentObjectId: mech.id,
            parentSurface: 'stage-back-hinge',
            ...(res.reason ? { reason: res.reason } : {}),
            ...(res.replaceableObjectIds ? { replaceableObjectIds: res.replaceableObjectIds } : {}),
          }),
        );
      }
    }
  }

  if (recipe.primitive === 'cross-bridge') {
    const stages = compiled.mechanisms.filter(
      (m): m is ParallelStageMechanism => m.kind === 'parallel-stage' && !m.parentMount,
    );
    for (let i = 0; i < stages.length; i++) {
      for (let j = i + 1; j < stages.length; j++) {
        const a = stages[i]!;
        const b = stages[j]!;
        if (Math.abs(a.frontOffsetMm - b.frontOffsetMm) > 0.5) continue;
        const [leftSt, rightSt] = a.xCenterMm <= b.xCenterMm ? [a, b] : [b, a];
        const midX = roundMm((leftSt.xCenterMm + rightSt.xCenterMm) * 0.5);
        const candObj: PlacedObject = {
          id: makeTempId('cb'),
          source: itemSource,
          recipeId: recipe.id,
          zone: 'mid-stage',
          xMm: midX,
          depthSlot: leftSt.frontOffsetMm,
          scale: 1,
          bridgeAnchorIds: [leftSt.id, rightSt.id],
        };
        const res = solveReplaceableBlockers(doc, candObj, effectiveCatalog, {
          protectedIds: new Set([leftSt.id, rightSt.id]),
        });
        candidates.push(
          buildPreviewCandidate('mid-stage', midX, leftSt.frontOffsetMm, sizeMm, res.valid, {
            depthSlot: leftSt.frontOffsetMm,
            bridgeAnchorIds: [leftSt.id, rightSt.id],
            ...(res.reason ? { reason: res.reason } : {}),
            ...(res.replaceableObjectIds ? { replaceableObjectIds: res.replaceableObjectIds } : {}),
          }),
        );
      }
    }
  }

  const standardAllowedZones = recipe.allowedZones.filter(
    (z): z is 'backdrop-spine' | 'mid-stage' | 'foreground' =>
      z === 'backdrop-spine' || z === 'mid-stage' || z === 'foreground',
  );
  const seenReplaceSignatures = new Set<string>();
  const evaluatedZoneXs: Array<{ readonly zone: SnapZoneId; readonly xMm: number }> = [];

  const depthForZone = (zone: 'backdrop-spine' | 'mid-stage' | 'foreground') => {
    const depthSlot: 'near' | 'mid' | 'far' =
      zone === 'foreground' ? 'near' : zone === 'backdrop-spine' ? 'far' : 'mid';
    const previewZ =
      zone === 'backdrop-spine' ? 4 : zone === 'foreground' ? Math.max(16, sizeMm.depthMm) : sizeMm.depthMm;
    return { depthSlot, previewZ };
  };

  // 1. Exact-centered candidates directly over existing top-level pop-up objects
  // so replacing starter or user-dragged objects snaps dead-center onto them.
  if (standardAllowedZones.length > 0) {
    for (const existing of doc.objects) {
      if (existing.parentObjectId || existing.bridgeAnchorIds) continue;
      const targetZone: 'backdrop-spine' | 'mid-stage' | 'foreground' =
        existing.zone !== 'mounted-child' && standardAllowedZones.includes(existing.zone)
          ? existing.zone
          : standardAllowedZones[0]!;
      const cx = roundMm(clamp(existing.xMm, -xLimit, xLimit));
      if (evaluatedZoneXs.some((e) => e.zone === targetZone && Math.abs(e.xMm - cx) < 3)) {
        continue;
      }
      const { depthSlot, previewZ } = depthForZone(targetZone);
      const candObj: PlacedObject = {
        id: makeTempId('obj'),
        source: itemSource,
        recipeId: recipe.id,
        zone: targetZone,
        xMm: cx,
        depthSlot,
        scale: 1,
      };
      const res = solveReplaceableBlockers(doc, candObj, effectiveCatalog);
      evaluatedZoneXs.push({ zone: targetZone, xMm: cx });
      if (res.valid) {
        candidates.push(
          buildPreviewCandidate(targetZone, cx, previewZ, sizeMm, true, { depthSlot }),
        );
      } else if (res.replaceableObjectIds && res.replaceableObjectIds.length > 0) {
        const sig = `${targetZone}|${res.replaceableObjectIds.join(',')}`;
        if (!seenReplaceSignatures.has(sig)) {
          seenReplaceSignatures.add(sig);
          candidates.push(
            buildPreviewCandidate(targetZone, cx, previewZ, sizeMm, false, {
              depthSlot,
              ...(res.reason ? { reason: res.reason } : {}),
              replaceableObjectIds: res.replaceableObjectIds,
            }),
          );
        }
      }
    }
  }

  // 2. Standard grid candidates across allowed zones
  for (const zone of standardAllowedZones) {
    const { depthSlot, previewZ } = depthForZone(zone);

    for (const x of uniqueXs) {
      if (evaluatedZoneXs.some((e) => e.zone === zone && Math.abs(e.xMm - x) < 4)) {
        continue;
      }
      const candObj: PlacedObject = {
        id: makeTempId('obj'),
        source: itemSource,
        recipeId: recipe.id,
        zone,
        xMm: x,
        depthSlot,
        scale: 1,
      };
      const res = solveReplaceableBlockers(doc, candObj, effectiveCatalog);
      evaluatedZoneXs.push({ zone, xMm: x });
      if (res.valid) {
        candidates.push(
          buildPreviewCandidate(zone, x, previewZ, sizeMm, true, { depthSlot }),
        );
      } else if (res.replaceableObjectIds && res.replaceableObjectIds.length > 0) {
        const sig = `${zone}|${res.replaceableObjectIds.join(',')}`;
        if (!seenReplaceSignatures.has(sig)) {
          seenReplaceSignatures.add(sig);
          candidates.push(
            buildPreviewCandidate(zone, x, previewZ, sizeMm, false, {
              depthSlot,
              ...(res.reason ? { reason: res.reason } : {}),
              replaceableObjectIds: res.replaceableObjectIds,
            }),
          );
        }
      } else {
        const overlapsExisting = candidates.some(
          (c) => c.zone === zone && Math.abs(c.xMm - x) < 12,
        );
        if (!overlapsExisting) {
          candidates.push(
            buildPreviewCandidate(zone, x, previewZ, sizeMm, false, {
              depthSlot,
              ...(res.reason ? { reason: res.reason } : {}),
            }),
          );
        }
      }
    }
  }

  return candidates;
}

/**
 * Places a catalog or custom pop-up recipe at an exact (possibly blocked) snap candidate
 * by removing the minimal set of conflicting existing objects (plus their mounted children
 * or anchored bridges) and verifying full-angle fold-flat legality.
 */
export function solveReplacePlacement(
  doc: FoldorioDocument,
  recipe: CatalogRecipe,
  candidate: SnapZoneCandidate,
  catalog: CatalogMap,
  options?: {
    readonly scale?: number;
  },
): SnapPlacementResult {
  const effectiveCatalog = buildEffectiveCatalog(catalog, recipe);
  const itemSource: 'catalog' | 'custom' = catalog[recipe.id] ? 'catalog' : 'custom';
  const scale = options?.scale ?? 1;

  if (recipe.primitive === 'standee' || recipe.primitive === 'decal') {
    return solveSnapPlacement(
      doc,
      recipe,
      { x: candidate.xMm, z: candidate.zMm },
      catalog,
      { scale, preferredZone: candidate.zone },
    );
  }

  const allowedObjectZones = recipe.allowedZones.filter(
    (z): z is PlacedObjectZone =>
      z === 'backdrop-spine' || z === 'mid-stage' || z === 'foreground' || z === 'mounted-child',
  );
  const targetZone: PlacedObjectZone = allowedObjectZones.includes(candidate.zone as PlacedObjectZone)
    ? (candidate.zone as PlacedObjectZone)
    : allowedObjectZones[0] ?? 'mid-stage';

  const existingIds = new Set(doc.objects.map((o) => o.id));
  const newId = makeUniqueObjectId(recipe.id, existingIds);

  const protectedIds = new Set<string>();
  if (candidate.parentObjectId) protectedIds.add(candidate.parentObjectId);
  if (candidate.bridgeAnchorIds) {
    protectedIds.add(candidate.bridgeAnchorIds[0]);
    protectedIds.add(candidate.bridgeAnchorIds[1]);
  }

  const defaultDepthSlot: 'near' | 'mid' | 'far' =
    targetZone === 'foreground' ? 'near' : targetZone === 'backdrop-spine' ? 'far' : 'mid';
  const candidateSlots: readonly ('near' | 'mid' | 'far' | number)[] =
    candidate.depthSlot !== undefined
      ? targetZone === 'mounted-child' || candidate.bridgeAnchorIds !== undefined
        ? [candidate.depthSlot]
        : [
            candidate.depthSlot,
            ...(['mid', 'far', 'near'] as const).filter((s) => s !== candidate.depthSlot),
          ]
      : [defaultDepthSlot, ...(['mid', 'far', 'near'] as const).filter((s) => s !== defaultDepthSlot)];

  let lastReason = candidate.reason ?? 'NO_VALID_SPOT';

  for (const depthSlot of candidateSlots) {
    const candObj: PlacedObject = {
      id: newId,
      source: itemSource,
      recipeId: recipe.id,
      zone: targetZone,
      xMm: roundMm(candidate.xMm),
      depthSlot,
      scale,
      ...(candidate.parentObjectId ? { parentObjectId: candidate.parentObjectId } : {}),
      ...(candidate.parentSurface ? { parentSurface: candidate.parentSurface } : {}),
      ...(candidate.bridgeAnchorIds ? { bridgeAnchorIds: candidate.bridgeAnchorIds } : {}),
    };

    const res = solveReplaceableBlockers(doc, candObj, effectiveCatalog, {
      ...(protectedIds.size > 0 ? { protectedIds } : {}),
      fullVerify: true,
    });
    if (res.valid) {
      return {
        valid: true,
        snapped: false,
        zone: targetZone,
        candidate: { ...candidate, depthSlot, valid: true },
        placedObject: candObj,
      };
    }
    if (res.replaceableObjectIds && res.replaceableObjectIds.length > 0) {
      return {
        valid: true,
        snapped: false,
        zone: targetZone,
        candidate: {
          ...candidate,
          depthSlot,
          replaceableObjectIds: res.replaceableObjectIds,
        },
        placedObject: candObj,
        replacedObjectIds: res.replaceableObjectIds,
      };
    }
    if (res.reason) {
      lastReason = res.reason;
    }
  }

  return {
    valid: false,
    snapped: false,
    zone: targetZone,
    candidate,
    reason: lastReason,
  };
}

/**
 * Solves exact legal placement for a catalog item dropped/tapped near `targetMm` in < 2 ms.
 * Checks exact position first; if blocked, runs deterministic spiral search to snap to nearest
 * valid green ghost.
 */
export function solveSnapPlacement(
  doc: FoldorioDocument,
  recipe: CatalogRecipe,
  targetMm: { readonly x: number; readonly z: number },
  catalog: CatalogMap,
  options?: {
    readonly excludeObjectId?: string;
    readonly scale?: number;
    readonly preferredZone?: SnapZoneId;
  },
): SnapPlacementResult {
  const effectiveCatalog = buildEffectiveCatalog(catalog, recipe);
  const itemSource: 'catalog' | 'custom' = catalog[recipe.id] ? 'catalog' : 'custom';
  const scale = options?.scale ?? 1;
  const excludeId = options?.excludeObjectId;
  const baseDoc: FoldorioDocument = excludeId
    ? {
        ...doc,
        objects: doc.objects.filter((o) => o.id !== excludeId),
        standees: doc.standees.filter((s) => s.id !== excludeId),
        decals: doc.decals.filter((d) => d.id !== excludeId),
      }
    : doc;

  const sizeMm: CatalogSizeMm = {
    widthMm: roundMm(recipe.nominalSizeMm.widthMm * scale),
    heightMm: roundMm(recipe.nominalSizeMm.heightMm * scale),
    depthMm: roundMm(recipe.nominalSizeMm.depthMm * scale),
  };

  const halfW = doc.stage.widthMm * 0.5;
  const halfH = doc.stage.heightMm * 0.5;
  const edgeMargin = doc.stage.edgeMarginMm;

  // 1. Surface decals
  if (recipe.primitive === 'decal') {
    const profile = recipe.buildProfile(sizeMm, recipe.defaultPalette, {
      stageWidthMm: doc.stage.widthMm,
      stageHalfDepthMm: halfH,
    });
    const target: SurfaceDecal['target'] =
      profile.primitive === 'decal' ? profile.target : 'stage-floor';
    const clampedX = roundMm(clamp(targetMm.x, -halfW + 10, halfW - 10));
    const clampedY = roundMm(clamp(targetMm.z, 6, Math.max(8, halfH - 20)));
    const decal: SurfaceDecal = {
      id: excludeId ?? `${recipe.id}-${doc.decals.length + 1}`,
      recipeId: recipe.id,
      target,
      posMm: { x: clampedX, y: clampedY },
      rotationDeg: 0,
      scale,
    };
    const cand = buildPreviewCandidate('surface-decal', clampedX, clampedY, sizeMm, true);
    return {
      valid: true,
      snapped: false,
      zone: 'surface-decal',
      candidate: cand,
      decal,
    };
  }

  // 2. Floor standees (loose freestanding A-frame — free placement anywhere on the stage floor)
  if (recipe.primitive === 'standee') {
    const existingStandee = excludeId ? doc.standees.find((s) => s.id === excludeId) : undefined;
    const yawDeg = existingStandee?.yawDeg ?? 0;
    const newId = excludeId ?? `${recipe.id}-${doc.standees.length + 1}`;
    const flap = Math.max(SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM, sizeMm.depthMm);
    const absCos = Math.abs(Math.cos(degToRad(yawDeg)));
    const absSin = Math.abs(Math.sin(degToRad(yawDeg)));
    const hw = (sizeMm.widthMm * absCos + flap * absSin) * 0.5;
    const hd = (sizeMm.widthMm * absSin + flap * absCos) * 0.5;
    const inset = STANDEE_FLOOR_INSET_MM;
    const xLim = Math.max(0, halfW - inset - hw);
    const zMin = inset + hd;
    const zMax = Math.max(zMin, halfH - inset - hd);
    const clampedX = roundMm(clamp(targetMm.x, -xLim, xLim));
    const clampedZ = roundMm(clamp(targetMm.z, zMin, zMax));

    const makeStandeeAt = (x: number, z: number): StandeeCharacter => ({
      id: newId,
      source: itemSource,
      recipeId: recipe.id,
      baseKind: 'a-frame',
      stagePosMm: { x: roundMm(x), z: roundMm(z) },
      yawDeg,
      scale,
    });

    // Moving an existing standee always places directly where the user drops it
    if (excludeId) {
      const moved = makeStandeeAt(clampedX, clampedZ);
      const snapped =
        Math.abs(moved.stagePosMm.x - targetMm.x) > 0.5 ||
        Math.abs(moved.stagePosMm.z - targetMm.z) > 0.5;
      return {
        valid: true,
        snapped,
        zone: 'floor-standee',
        candidate: buildPreviewCandidate('floor-standee', moved.stagePosMm.x, moved.stagePosMm.z, sizeMm, true),
        standee: moved,
      };
    }

    // When spawning a new standee, softly avoid stacking identically on top of another standee
    const baseSnap = getCachedBaseSnapData(doc, excludeId, baseDoc, effectiveCatalog);
    const baseCompiled = baseSnap.compiled;
    const tryUnstacked = (x: number, z: number): StandeeCharacter | null => {
      const st = makeStandeeAt(x, z);
      return evaluateStandeePlacement(baseDoc, st, effectiveCatalog, baseCompiled).valid ? st : null;
    };

    const exact = tryUnstacked(clampedX, clampedZ);
    if (exact) {
      const snapped =
        Math.abs(exact.stagePosMm.x - targetMm.x) > 0.5 ||
        Math.abs(exact.stagePosMm.z - targetMm.z) > 0.5;
      return {
        valid: true,
        snapped,
        zone: 'floor-standee',
        candidate: buildPreviewCandidate('floor-standee', exact.stagePosMm.x, exact.stagePosMm.z, sizeMm, true),
        standee: exact,
      };
    }

    for (let ring = 1; ring <= 14; ring++) {
      const r = ring * 4;
      const offsets: readonly [number, number][] = [
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r],
        [r, r],
        [-r, r],
        [r, -r],
        [-r, -r],
      ];
      for (const [dx, dz] of offsets) {
        const cx = clamp(clampedX + dx, -xLim, xLim);
        const cz = clamp(clampedZ + dz, zMin, zMax);
        const found = tryUnstacked(cx, cz);
        if (found) {
          return {
            valid: true,
            snapped: true,
            zone: 'floor-standee',
            candidate: buildPreviewCandidate('floor-standee', found.stagePosMm.x, found.stagePosMm.z, sizeMm, true),
            standee: found,
          };
        }
      }
    }

    // Even on a crowded stage, loose standees can always stand anywhere on the floor
    const fallback = makeStandeeAt(clampedX, clampedZ);
    return {
      valid: true,
      snapped: false,
      zone: 'floor-standee',
      candidate: buildPreviewCandidate('floor-standee', fallback.stagePosMm.x, fallback.stagePosMm.z, sizeMm, true),
      standee: fallback,
    };
  }

  // 3. Pop-up mechanisms (parallel-stage, v-fold, cross-bridge, mounted-child)
  const newId = excludeId ?? makeUniqueObjectId(recipe.id, new Set(doc.objects.map((o) => o.id)));
  const preferredZone = options?.preferredZone;
  const allowedObjectZones = recipe.allowedZones.filter(
    (z): z is PlacedObjectZone =>
      z === 'backdrop-spine' || z === 'mid-stage' || z === 'foreground' || z === 'mounted-child',
  );
  const primaryZone: PlacedObjectZone =
    preferredZone && allowedObjectZones.includes(preferredZone as PlacedObjectZone)
      ? (preferredZone as PlacedObjectZone)
      : allowedObjectZones[0] ?? 'mid-stage';

  // Mounted-child placement
  if (primaryZone === 'mounted-child') {
    const compiled = compileScene(baseDoc, effectiveCatalog);
    const hosts = compiled.mechanisms
      .filter(
        (m): m is ParallelStageMechanism =>
          m.kind === 'parallel-stage' && !m.parentMount && m.widthMm >= 44 && m.deckLengthMm >= 24,
      )
      .sort((a, b) => Math.abs(a.xCenterMm - targetMm.x) - Math.abs(b.xCenterMm - targetMm.x));

    for (const host of hosts) {
      const obj: PlacedObject = {
        id: newId,
        source: itemSource,
        recipeId: recipe.id,
        zone: 'mounted-child',
        xMm: host.xCenterMm,
        depthSlot: 'mid',
        scale,
        parentObjectId: host.id,
        parentSurface: 'stage-back-hinge',
      };
      const res = evaluateObjectPlacement(baseDoc, obj, effectiveCatalog);
      if (res.valid) {
        return {
          valid: true,
          snapped: true,
          zone: 'mounted-child',
          candidate: buildPreviewCandidate('mounted-child', obj.xMm, host.frontOffsetMm, sizeMm, true, {
            depthSlot: 'mid',
            parentObjectId: host.id,
            parentSurface: 'stage-back-hinge',
          }),
          placedObject: obj,
        };
      }
    }

    const failCand = buildPreviewCandidate('mounted-child', targetMm.x, targetMm.z, sizeMm, false, {
      reason: 'NO_ELIGIBLE_HOST_PANEL',
    });
    return {
      valid: false,
      snapped: false,
      zone: 'mounted-child',
      candidate: failCand,
      reason: 'NO_ELIGIBLE_HOST_PANEL',
    };
  }

  const xLimit = Math.max(0, halfW - edgeMargin - sizeMm.widthMm * 0.5);
  const clampedTargetX = roundMm(clamp(targetMm.x, -xLimit, xLimit));
  const rawDepthTiers: readonly ('mid' | 'far' | 'near')[] =
    primaryZone === 'foreground'
      ? ['near', 'mid', 'far']
      : primaryZone === 'backdrop-spine'
        ? ['far', 'mid']
        : ['mid', 'far', 'near'];

  // Reuse cached base scene poses/tabs + cached prototype poses/triangulations for sub-ms queries
  const baseSnap = getCachedBaseSnapData(doc, excludeId, baseDoc, effectiveCatalog);
  const baseTabs = baseSnap.tabs;
  const basePosesByAngle = baseSnap.posesByAngle;
  const protoTiers = getCachedProtoTiers(
    recipe,
    baseDoc,
    primaryZone,
    scale,
    rawDepthTiers,
    effectiveCatalog,
  );

  const testShiftedCandidate = (cx: number, tier: CachedProtoTier): PlacedObject | null => {
    if (!tier.protoValidSolo) return null;
    const cardXMin = -halfW + 1.0;
    const cardXMax = halfW - 1.0;

    // 1. Fast 2D stage bounds + pairwise tab separation (>= 3.0 mm)
    for (const rawNt of tier.protoTabs) {
      const nt = shiftTabFootprintX(rawNt, cx);
      if (nt.hostPage === 'front' || nt.hostPage === 'back') {
        if (nt.polygon.some((p) => p.x < cardXMin - 1e-4 || p.x > cardXMax + 1e-4)) {
          return null;
        }
      }
      for (const ot of baseTabs) {
        if (nt.hostPieceId !== ot.hostPieceId || nt.hostPage !== ot.hostPage) continue;
        if (polygonsOverlap2D(nt.polygon, ot.polygon, SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM)) {
          return null;
        }
      }
    }

    const xMinStage = -halfW + edgeMargin;
    const xMaxStage = halfW - edgeMargin;

    // 2. Fast 5-angle 3D AABB reject + shifted triangle-triangle check (zero re-solving!)
    for (let ai = 0; ai < FAST_SNAP_ANGLES_DEG.length; ai++) {
      const ang = FAST_SNAP_ANGLES_DEG[ai]!;
      const protoPoses = tier.posesByAngle[ai]!;
      const isFlatAngle = ang <= 2 || ang >= 178;
      const basePoses = basePosesByAngle[ai]!;

      for (const protoPose of protoPoses) {
        const shiftedBB = shiftAABB3DX(protoPose.boundingBox, cx);
        if (ang === 0 && (shiftedBB.minX < xMinStage - 1e-4 || shiftedBB.maxX > xMaxStage + 1e-4)) {
          return null;
        }

        for (let bi = 0; bi < basePoses.length; bi++) {
          const bp = basePoses[bi]!;
          if (!aabbOverlap3D(shiftedBB, bp.boundingBox, 0)) continue;
          const isParallelPair =
            (protoPose.kind === 'parallel-stage' || protoPose.kind === 'cross-bridge') &&
            (bp.kind === 'parallel-stage' || bp.kind === 'cross-bridge');
          const ignoreCoplanar = isParallelPair && isFlatAngle;

          for (const pA of protoPose.panels) {
            const idxA =
              tier.triIndicesByPanelId.get(pA.id) ??
              computePanelTriangulationIndices(pA.vertices, pA.normal);
            for (const pB of bp.panels) {
              const idxB =
                baseSnap.triIndicesByPanelId.get(pB.id) ??
                computePanelTriangulationIndices(pB.vertices, pB.normal);
              for (let i = 0; i + 2 < idxA.length; i += 3) {
                const v0 = pA.vertices[idxA[i]!]!;
                const v1 = pA.vertices[idxA[i + 1]!]!;
                const v2 = pA.vertices[idxA[i + 2]!]!;
                const a0 = { x: v0.x + cx, y: v0.y, z: v0.z };
                const a1 = { x: v1.x + cx, y: v1.y, z: v1.z };
                const a2 = { x: v2.x + cx, y: v2.y, z: v2.z };
                for (let j = 0; j + 2 < idxB.length; j += 3) {
                  if (
                    trianglesIntersect3D(
                      a0,
                      a1,
                      a2,
                      pB.vertices[idxB[j]!]!,
                      pB.vertices[idxB[j + 1]!]!,
                      pB.vertices[idxB[j + 2]!]!,
                      0.25,
                      ignoreCoplanar,
                    )
                  ) {
                    return null;
                  }
                }
              }
            }
          }
        }
      }
    }

    return {
      id: newId,
      source: itemSource,
      recipeId: recipe.id,
      zone: primaryZone,
      xMm: cx,
      depthSlot: tier.depthSlot,
      scale,
    };
  };

  for (const tier of protoTiers) {
    const found = testShiftedCandidate(clampedTargetX, tier);
    if (found) {
      const snapped = Math.abs(clampedTargetX - targetMm.x) > 0.5;
      return {
        valid: true,
        snapped,
        zone: primaryZone,
        candidate: buildPreviewCandidate(primaryZone, clampedTargetX, sizeMm.depthMm, sizeMm, true, {
          depthSlot: tier.depthSlot,
        }),
        placedObject: found,
      };
    }
  }

  const maxOffset = Math.max(40, Math.ceil(xLimit * 2));
  const triedX = new Set<number>([clampedTargetX]);
  for (let delta = 2; delta <= maxOffset; delta += 2) {
    for (const sign of [1, -1] as const) {
      const cx = roundMm(clamp(clampedTargetX + sign * delta, -xLimit, xLimit));
      if (triedX.has(cx)) continue;
      triedX.add(cx);

      for (const tier of protoTiers) {
        const found = testShiftedCandidate(cx, tier);
        if (found) {
          return {
            valid: true,
            snapped: true,
            zone: primaryZone,
            candidate: buildPreviewCandidate(primaryZone, cx, sizeMm.depthMm, sizeMm, true, {
              depthSlot: tier.depthSlot,
            }),
            placedObject: found,
          };
        }
      }
    }
  }

  const failCand = buildPreviewCandidate(primaryZone, clampedTargetX, sizeMm.depthMm, sizeMm, false, {
    reason: 'NO_VALID_SNAP_SLOT',
  });
  return {
    valid: false,
    snapped: false,
    zone: primaryZone,
    candidate: failCand,
    reason: 'NO_VALID_SNAP_SLOT',
  };
}

/**
 * 1-tap classroom Auto-Tidy: moves any invalid or colliding objects/standees to their
 * nearest valid legal snap zones while preserving valid items untouched.
 */
export function autoTidyScene(doc: FoldorioDocument, catalog: CatalogMap): FoldorioDocument {
  let current = doc;
  const compiled = compileScene(current, catalog);
  const report = verifyScene(compiled);
  if (report.valid) return current;

  const invalidSet = new Set(report.invalidObjectIds);

  // First tidy invalid pop-up objects (re-checking each so fixing one resolves its pair!)
  const customAssets = buildCustomAssetsMap(current);
  for (const obj of doc.objects) {
    if (!invalidSet.has(obj.id)) continue;
    const liveReport = verifyScene(compileScene(current, catalog), { anglesDeg: FAST_SNAP_ANGLES_DEG });
    if (!liveReport.invalidObjectIds.includes(obj.id)) continue;
    const resolved = resolveRecipeForItem(obj.recipeId, obj.source, catalog, customAssets);
    if (!resolved) continue;
    const { recipe } = resolved;

    // First snap-safe Craft Pro overrides if present
    if (obj.mechanismOverrides) {
      current = snapSafeCraftProOverrides(current, obj.id, catalog);
    }

    const updatedObj = current.objects.find((o) => o.id === obj.id) ?? obj;
    const minScale = recipe.safeScaleRange[0];
    const scaleCandidates: number[] = [updatedObj.scale];
    if (updatedObj.scale > minScale + 0.01) {
      for (const s of [updatedObj.scale * 0.92, updatedObj.scale * 0.85, 1.0, minScale]) {
        const clamped = roundMm(clamp(s, minScale, updatedObj.scale));
        if (!scaleCandidates.includes(clamped)) scaleCandidates.push(clamped);
      }
    }

    for (const tryScale of scaleCandidates) {
      const res = solveSnapPlacement(
        current,
        recipe,
        { x: updatedObj.xMm, z: recipe.nominalSizeMm.depthMm },
        catalog,
        {
          excludeObjectId: obj.id,
          scale: tryScale,
          preferredZone: updatedObj.zone,
        },
      );
      if (res.valid && res.placedObject) {
        const replacement: PlacedObject = {
          ...updatedObj,
          scale: tryScale,
          xMm: res.placedObject.xMm,
          depthSlot: res.placedObject.depthSlot,
          ...(res.placedObject.parentObjectId !== undefined
            ? { parentObjectId: res.placedObject.parentObjectId }
            : {}),
          ...(res.placedObject.parentSurface !== undefined
            ? { parentSurface: res.placedObject.parentSurface }
            : {}),
        };
        current = {
          ...current,
          objects: current.objects.map((o) => (o.id === obj.id ? replacement : o)),
        };
        break;
      }
    }
  }

  // Tidy any out-of-bounds non-parametric decals (floor or backdrop) strictly inside stage cutlines
  if (current.decals.length > 0) {
    const stageW = current.stage.widthMm;
    const halfDepth = current.stage.heightMm * 0.5;
    const pad = 1.0;
    const stageContext = {
      stageWidthMm: stageW,
      stageHalfDepthMm: halfDepth,
    };

    let decalsChanged = false;
    const tidiedDecals = current.decals.map((dec) => {
      const recipe = catalog[dec.recipeId];
      if (!recipe) return dec;
      const palette = resolvePalette(recipe, dec.customColors);
      const measureExtents = (
        scale: number,
      ): {
        readonly stageParametric: boolean;
        readonly minLx: number;
        readonly maxLx: number;
        readonly minLy: number;
        readonly maxLy: number;
      } | null => {
        const sizeMm: CatalogSizeMm = {
          widthMm: roundMm(recipe.nominalSizeMm.widthMm * scale),
          heightMm: roundMm(recipe.nominalSizeMm.heightMm * scale),
          depthMm: roundMm(recipe.nominalSizeMm.depthMm * scale),
        };
        const profile = recipe.buildProfile(sizeMm, palette, stageContext);
        if (profile.primitive !== 'decal') return null;
        if (profile.stageParametric) {
          return { stageParametric: true, minLx: 0, maxLx: 0, minLy: 0, maxLy: 0 };
        }
        const targetPanel: DecalTargetPanel =
          dec.target === 'stage-backdrop' ? 'base-back' : 'base-front';
        const rawDecals = expandArtList(profile.art, dec.id, targetPanel, palette);
        const cx = sizeMm.widthMm * 0.5;
        const cy = sizeMm.depthMm * 0.5;
        const rad = degToRad(dec.rotationDeg);
        let minLx = Infinity;
        let maxLx = -Infinity;
        let minLy = Infinity;
        let maxLy = -Infinity;
        for (const d of rawDecals) {
          for (const pt of d.points) {
            const r = rotate2({ x: pt.x - cx, y: pt.y - cy }, rad);
            if (r.x < minLx) minLx = r.x;
            if (r.x > maxLx) maxLx = r.x;
            if (r.y < minLy) minLy = r.y;
            if (r.y > maxLy) maxLy = r.y;
          }
        }
        if (!Number.isFinite(minLx)) return null;
        return { stageParametric: false, minLx, maxLx, minLy, maxLy };
      };

      let nextScale = dec.scale;
      let ext = measureExtents(nextScale);
      if (!ext || ext.stageParametric) return dec;

      const spanX = ext.maxLx - ext.minLx;
      const spanY = ext.maxLy - ext.minLy;
      const availW = Math.max(4, stageW - pad * 2);
      const availH = Math.max(4, halfDepth - pad * 2);
      if (spanX > availW || spanY > availH) {
        const shrink = Math.min(availW / Math.max(spanX, 1), availH / Math.max(spanY, 1));
        nextScale = roundMm(clamp(nextScale * shrink * 0.98, 0.35, nextScale));
        ext = measureExtents(nextScale);
        if (!ext || ext.stageParametric) return dec;
      }

      const ox = dec.posMm.x + stageW * 0.5;
      const oy = dec.posMm.y;
      const minOx = pad - ext.minLx;
      const maxOx = stageW - pad - ext.maxLx;
      const minOy = pad - ext.minLy;
      const maxOy = halfDepth - pad - ext.maxLy;
      const clampedOx = minOx <= maxOx ? clamp(ox, minOx, maxOx) : stageW * 0.5;
      const clampedOy = minOy <= maxOy ? clamp(oy, minOy, maxOy) : halfDepth * 0.5;
      const nextX = roundMm(clampedOx - stageW * 0.5);
      const nextY = roundMm(clampedOy);

      if (
        Math.abs(nextX - dec.posMm.x) > 0.05 ||
        Math.abs(nextY - dec.posMm.y) > 0.05 ||
        Math.abs(nextScale - dec.scale) > 0.005
      ) {
        decalsChanged = true;
        return {
          ...dec,
          scale: nextScale,
          posMm: { x: nextX, y: nextY },
        };
      }
      return dec;
    });

    if (decalsChanged) {
      current = {
        ...current,
        decals: tidiedDecals,
      };
    }
  }

  // Tidy any out-of-bounds Title Sign caption strictly inside stage margins
  if (current.caption) {
    const geom = resolveCaptionGeometry(current);
    if (geom) {
      const cap = current.caption;
      const capChanged =
        (cap.xMm !== undefined && Math.abs(cap.xMm - geom.xMm) > 0.05) ||
        (cap.yMm !== undefined && Math.abs(cap.yMm - geom.yMm) > 0.05) ||
        (cap.widthMm !== undefined && Math.abs(cap.widthMm - geom.widthMm) > 0.05) ||
        (cap.heightMm !== undefined && Math.abs(cap.heightMm - geom.heightMm) > 0.05);
      if (capChanged) {
        current = {
          ...current,
          caption: {
            ...cap,
            xMm: geom.xMm,
            yMm: geom.yMm,
            widthMm: geom.widthMm,
            heightMm: geom.heightMm,
          },
        };
      }
    }
  }

  // Then tidy invalid standees (re-checking each so fixing one resolves its pair!)
  const postObjReport = verifyScene(compileScene(current, catalog));
  const postInvalid = new Set(postObjReport.invalidObjectIds);
  for (const st of current.standees) {
    if (!postInvalid.has(st.id)) continue;
    const liveReport = verifyScene(compileScene(current, catalog), { anglesDeg: FAST_SNAP_ANGLES_DEG });
    if (!liveReport.invalidObjectIds.includes(st.id)) continue;
    const resolved = resolveRecipeForItem(st.recipeId, st.source, catalog, customAssets);
    if (!resolved) continue;
    const { recipe } = resolved;
    const res = solveSnapPlacement(current, recipe, st.stagePosMm, catalog, {
      excludeObjectId: st.id,
      scale: st.scale,
      preferredZone: 'floor-standee',
    });
    if (res.valid && res.standee) {
      const replacement: StandeeCharacter = {
        ...st,
        stagePosMm: res.standee.stagePosMm,
      };
      current = {
        ...current,
        standees: current.standees.map((s) => (s.id === st.id ? replacement : s)),
      };
    }
  }

  return current;
}

/**
 * 1-click Craft Pro "Snap Safe" clamp: repairs an object's `mechanismOverrides` into exact
 * fold-flat, non-binding, in-bounds, scissors-safe dimensions without removing the object.
 */
export function snapSafeCraftProOverrides(
  doc: FoldorioDocument,
  objectId: string,
  catalog: CatalogMap,
): FoldorioDocument {
  const targetObj = doc.objects.find((o) => o.id === objectId);
  if (!targetObj) return doc;
  const customAssets = buildCustomAssetsMap(doc);
  const resolved = resolveRecipeForItem(targetObj.recipeId, targetObj.source, catalog, customAssets);
  if (!resolved) return doc;
  const { recipe } = resolved;

  const paperStock = getPaperStock(doc.stage.paperStockId);
  const t = paperStock.thicknessMm;
  const halfW = doc.stage.widthMm * 0.5;
  const halfH = doc.stage.heightMm * 0.5;
  const margin = doc.stage.edgeMarginMm;
  const maxReachZ = Math.max(20, halfH - margin - t - 0.5);
  const ov = targetObj.mechanismOverrides ?? {};

  if (recipe.primitive === 'parallel-stage') {
    const nomW = recipe.nominalSizeMm.widthMm * targetObj.scale;
    const nomH = recipe.nominalSizeMm.heightMm * targetObj.scale;
    const nomD = recipe.nominalSizeMm.depthMm * targetObj.scale;
    const maxW = Math.max(20, (halfW - margin - Math.abs(targetObj.xMm)) * 2);
    const desiredW = roundMm(clamp(ov.widthMm ?? nomW, 20, maxW));
    const effectiveReachZ = Math.max(24, maxReachZ);

    const buildStageDoc = (wTry: number, rTry: number, dTry: number): FoldorioDocument => {
      const f = dTry;
      const b = rTry;
      const tabPlacement: StageTabPlacement =
        Math.min(f, b) >=
        SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM + SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM + t
          ? 'inward'
          : 'outward';
      const clampedX = roundMm(
        clamp(targetObj.xMm, -(halfW - margin - wTry * 0.5), halfW - margin - wTry * 0.5),
      );
      const updated: PlacedObject = {
        ...targetObj,
        xMm: clampedX,
        mechanismOverrides: {
          ...ov,
          widthMm: wTry,
          frontOffsetMm: f,
          backOffsetMm: b,
          riserLengthMm: rTry,
          deckLengthMm: dTry,
          tabPlacement,
        },
      };
      return {
        ...doc,
        objects: doc.objects.map((o) => (o.id === objectId ? updated : o)),
      };
    };

    const rawRiser = ov.riserLengthMm ?? nomH;
    const rawDeck = ov.deckLengthMm ?? ov.frontOffsetMm ?? nomD;
    const deckLengthMm = roundMm(clamp(rawDeck, 14, Math.max(14, effectiveReachZ - 14)));
    const riserLengthMm = roundMm(clamp(rawRiser, 14, Math.max(14, effectiveReachZ - deckLengthMm)));

    const candidateWidths = [desiredW, Math.min(desiredW, nomW), 28, 22];
    for (const wCand of candidateWidths) {
      const wTry = roundMm(clamp(wCand, 20, maxW));
      const candDoc = buildStageDoc(wTry, riserLengthMm, deckLengthMm);
      const rep = verifyScene(compileScene(candDoc, catalog), { anglesDeg: FAST_SNAP_ANGLES_DEG });
      if (!rep.invalidObjectIds.includes(objectId)) {
        return candDoc;
      }
    }
    return buildStageDoc(roundMm(clamp(nomW, 20, maxW)), riserLengthMm, deckLengthMm);
  }

  if (recipe.primitive === 'tiered-stage') {
    const nomW = recipe.nominalSizeMm.widthMm * (targetObj.scaleX ?? targetObj.scale);
    const maxHalfW = Math.max(0, halfW - margin - nomW * 0.5);
    const clampedX = roundMm(clamp(targetObj.xMm, -maxHalfW, maxHalfW));
    const { mechanismOverrides: _unusedOv, ...withoutOverrides } = targetObj;
    const updated: PlacedObject = {
      ...withoutOverrides,
      xMm: clampedX,
    };
    return {
      ...doc,
      objects: doc.objects.map((o) => (o.id === objectId ? updated : o)),
    };
  }

  if (recipe.primitive === 'v-fold') {
    const frontAngleDeg = roundDeg(clamp(ov.frontAngleDeg ?? 45, 25, 65));
    const backAngleDeg = roundDeg(clamp(ov.backAngleDeg ?? 45, 25, 65));
    const frontWingAngleDeg = roundDeg(clamp(ov.frontWingAngleDeg ?? 55, 45, 70));
    const backWingAngleDeg = roundDeg(
      clamp(frontAngleDeg + frontWingAngleDeg - backAngleDeg, 35, 80),
    );
    const gamma0Rad = degToRad(frontAngleDeg + frontWingAngleDeg);
    const sinGamma = Math.max(0.25, Math.sin(gamma0Rad));
    const maxRidge = Math.max(16, (maxReachZ - 0.5) / sinGamma);
    const ridgeLengthMm = roundMm(
      clamp(ov.ridgeLengthMm ?? recipe.nominalSizeMm.heightMm * targetObj.scale, 16, maxRidge),
    );

    const updated: PlacedObject = {
      ...targetObj,
      mechanismOverrides: {
        ...ov,
        frontAngleDeg,
        backAngleDeg,
        frontWingAngleDeg,
        backWingAngleDeg,
        ridgeLengthMm,
      },
    };
    return {
      ...doc,
      objects: doc.objects.map((o) => (o.id === objectId ? updated : o)),
    };
  }

  return doc;
}

// ─────────────────────────────────────────────────────────────────────────────
// Wave 9: 60fps Direct-Manipulation Drag Session & Continuous Safe Resize Bounds
// ─────────────────────────────────────────────────────────────────────────────

const SCHEMA_MIN_SCALE = 0.5;
const SCHEMA_MAX_SCALE = 2.0;
const ASPECT_MIN_RATIO = 0.65;
const ASPECT_MAX_RATIO = 1.55;
const PLAY_MIN_HEIGHT_MM = 16.0;
const PRO_MIN_SCALE_FLOOR = 0.65;
const PLAY_STANDEE_MIN_SCALE = 0.78;
const PLAY_STANDEE_MAX_SCALE = 1.4;
const PRO_STANDEE_MAX_SCALE = 1.6;
const Z_LIMIT_SAFETY_PAD_MM = 0.15;

function floorScale3(v: number): number {
  const r = Math.floor((v + 1e-9) * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
}

function ceilScale3(v: number): number {
  const r = Math.ceil((v - 1e-9) * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
}

function roundScale3(v: number): number {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
}

function computeTabListBounds(
  tabs: readonly HostedTabFootprint[],
): { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number } | null {
  if (tabs.length === 0) return null;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const tab of tabs) {
    for (const pt of tab.polygon) {
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minZ) minZ = pt.y;
      if (pt.y > maxZ) maxZ = pt.y;
    }
  }
  if (!Number.isFinite(minX)) return null;
  return {
    minX: roundMm(minX),
    maxX: roundMm(maxX),
    minZ: roundMm(minZ),
    maxZ: roundMm(maxZ),
  };
}

function isPlacedObjectZone(zone: SnapZoneId | undefined): zone is PlacedObjectZone {
  return (
    zone === 'backdrop-spine' ||
    zone === 'mid-stage' ||
    zone === 'foreground' ||
    zone === 'mounted-child'
  );
}

/**
 * Precomputes stage bounds, paper thickness, target footprint, initial position, and 2D sibling
 * clearance intervals ONCE on `pointerdown` so `previewDrag` runs in `< 0.5 ms` at 60fps.
 */
export function createDragSession(
  doc: FoldorioDocument,
  targetId: string,
  catalog: CatalogMap,
): DragSession | null {
  const paperStock = getPaperStock(doc.stage.paperStockId);
  const thicknessMm = paperStock.thicknessMm;
  const stageWidthMm = doc.stage.widthMm;
  const halfW = stageWidthMm * 0.5;
  const stageHalfDepthMm = doc.stage.heightMm * 0.5;
  const edgeMarginMm = doc.stage.edgeMarginMm;
  const tabClearanceMm = SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM;
  const customAssets = buildCustomAssetsMap(doc);

  // 1. Pop-up PlacedObject
  const targetObj = doc.objects.find((o) => o.id === targetId);
  if (targetObj) {
    const resolved = resolveRecipeForItem(targetObj.recipeId, targetObj.source, catalog, customAssets);
    if (!resolved) return null;
    const { recipe } = resolved;

    const compiled = compileScene(doc, catalog);
    const ownedMechs = compiled.mechanisms.filter(
      (m) => m.id === targetId || (m.kind === 'parallel-stage' && m.ownerObjectId === targetId),
    );
    const targetMech = ownedMechs.find((m) => m.id === targetId) ?? ownedMechs[0];
    if (!targetMech) return null;
    const ownedIdSet = new Set(ownedMechs.map((m) => m.id));
    const allTabs = computeMechanismTabFootprints(compiled);
    const targetPose0 = solveSingleMechanismForVerify(targetMech, compiled, 0);
    const targetUpperMech =
      recipe.primitive === 'tiered-stage'
        ? ownedMechs.find((m) => m.kind === 'parallel-stage' && m.tierRole === 'upper')
        : undefined;
    const targetUpperPose0 = targetUpperMech
      ? solveSingleMechanismForVerify(targetUpperMech, compiled, 0)
      : undefined;
    const targetBaseTabs = allTabs.filter(
      (tb) => ownedIdSet.has(tb.mechanismId) && tb.hostPieceId === 'stage-base',
    );
    const targetTabBounds = computeTabListBounds(targetBaseTabs);

    const siblingIntervals: {
      readonly id: string;
      readonly minX: number;
      readonly maxX: number;
      readonly minZ: number;
      readonly maxZ: number;
    }[] = [];

    for (const mech of compiled.mechanisms) {
      if (ownedIdSet.has(mech.id)) continue;
      if (mech.parentMount?.parentId === targetId) continue;
      if (targetMech.parentMount) {
        // Mounted children only collide with other children on the same parent
        if (mech.parentMount?.parentId !== targetMech.parentMount.parentId) continue;
      } else {
        // Base mechanisms collide with other base mechanisms and tiered-stage upper tiers (which anchor on stage-base back)
        const isTieredUpper = mech.kind === 'parallel-stage' && mech.tierRole === 'upper';
        if (mech.parentMount && !isTieredUpper) continue;
      }

      const sibPose0 = solveSingleMechanismForVerify(mech, compiled, 0);
      const sibTabs = allTabs.filter(
        (tb) => tb.mechanismId === mech.id && tb.hostPieceId === 'stage-base',
      );
      const sibTabBounds = computeTabListBounds(sibTabs);
      const minX = roundMm(
        sibTabBounds ? Math.min(sibPose0.boundingBox.minX, sibTabBounds.minX) : sibPose0.boundingBox.minX,
      );
      const maxX = roundMm(
        sibTabBounds ? Math.max(sibPose0.boundingBox.maxX, sibTabBounds.maxX) : sibPose0.boundingBox.maxX,
      );
      const minZ = 0;
      const maxZ = roundMm(
        Math.max(sibPose0.boundingBox.maxZ, sibTabBounds ? sibTabBounds.maxZ : 0),
      );
      siblingIntervals.push({ id: mech.id, minX, maxX, minZ, maxZ });
    }

    const initialXMm = roundMm(targetObj.xMm);
    let initialZMm = 0;
    let footprintWidthMm = roundMm(recipe.nominalSizeMm.widthMm * (targetObj.scaleX ?? targetObj.scale));
    let footprintDepthMm = roundMm(recipe.nominalSizeMm.depthMm * targetObj.scale);
    let heightMm = roundMm(recipe.nominalSizeMm.heightMm * (targetObj.scaleY ?? targetObj.scale));
    let lockedXRange: readonly [number, number] | undefined;
    let depthTiers:
      | readonly {
          readonly depthSlot: 'near' | 'mid' | 'far' | number;
          readonly zMm: number;
          readonly minZ: number;
          readonly maxZ: number;
        }[]
      | undefined;

    if (targetMech.kind === 'parallel-stage' && recipe.primitive === 'tiered-stage') {
      const upperStage =
        targetUpperMech && targetUpperMech.kind === 'parallel-stage' ? targetUpperMech : undefined;
      footprintWidthMm = targetMech.widthMm;
      footprintDepthMm = targetMech.deckLengthMm;
      heightMm = roundMm(targetMech.riserLengthMm + (upperStage?.riserLengthMm ?? 0));
      initialZMm = targetMech.frontOffsetMm;
      const xLim = Math.max(0, halfW - edgeMarginMm - footprintWidthMm * 0.5);
      lockedXRange = [roundMm(-xLim), roundMm(xLim)];

      const tabDepth = Math.max(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM, paperStock.minTabWidthMm);
      const lowerFrontInward = (targetMech.frontTabPlacement ?? targetMech.tabPlacement) === 'inward';
      const maxZCombined = Math.max(
        targetPose0.boundingBox.maxZ,
        targetUpperPose0 ? targetUpperPose0.boundingBox.maxZ : 0,
        lowerFrontInward ? targetMech.frontOffsetMm : targetMech.frontOffsetMm + tabDepth,
      );
      depthTiers = [
        {
          depthSlot: targetObj.depthSlot,
          zMm: targetMech.frontOffsetMm,
          minZ: roundMm(lowerFrontInward ? Math.max(0, targetMech.frontOffsetMm - tabDepth) : targetMech.frontOffsetMm),
          maxZ: roundMm(maxZCombined),
        },
      ];
    } else if (targetMech.kind === 'parallel-stage') {
      footprintWidthMm = targetMech.widthMm;
      footprintDepthMm = targetMech.deckLengthMm;
      heightMm = targetMech.riserLengthMm;
      initialZMm = targetMech.frontOffsetMm;

      if (targetMech.parentMount) {
        const parent = compiled.mechanisms.find((m) => m.id === targetMech.parentMount!.parentId);
        if (parent && parent.kind === 'parallel-stage') {
          const pMin = parent.xCenterMm - parent.widthMm * 0.5 + footprintWidthMm * 0.5;
          const pMax = parent.xCenterMm + parent.widthMm * 0.5 - footprintWidthMm * 0.5;
          lockedXRange = [roundMm(Math.min(pMin, pMax)), roundMm(Math.max(pMin, pMax))];
        }
      } else {
        const xLim = Math.max(0, halfW - edgeMarginMm - footprintWidthMm * 0.5);
        lockedXRange = [roundMm(-xLim), roundMm(xLim)];

        // Precompute legal depth slots ('far', 'mid', 'near', plus current custom slot if numeric)
        const tabDepth = Math.max(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM, paperStock.minTabWidthMm);
        const effDepthScale =
          targetObj.scaleX === undefined && targetObj.scaleY === undefined
            ? targetObj.scale
            : Math.min(targetObj.scaleX ?? targetObj.scale, targetObj.scaleY ?? targetObj.scale);
        const nomD = Math.max(
          Math.min(recipe.nominalSizeMm.depthMm, 13.5),
          recipe.nominalSizeMm.depthMm * effDepthScale,
        );
        const rawSlots: ('far' | 'mid' | 'near' | number)[] = [targetObj.depthSlot, 'far', 'mid', 'near'];
        const tiers: {
          readonly depthSlot: 'near' | 'mid' | 'far' | number;
          readonly zMm: number;
          readonly minZ: number;
          readonly maxZ: number;
        }[] = [];
        for (const slot of rawSlots) {
          const zVal = resolveParallelStageDepthMm(
            { ...targetObj, depthSlot: slot },
            nomD,
            targetMech.riserLengthMm,
            stageHalfDepthMm,
            edgeMarginMm,
            thicknessMm,
          );
          if (tiers.some((tr) => Math.abs(tr.zMm - zVal) < 0.5)) continue;
          const isInward =
            Math.min(zVal, targetMech.riserLengthMm) >=
            tabDepth + SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM + thicknessMm;
          tiers.push({
            depthSlot: slot,
            zMm: zVal,
            minZ: roundMm(isInward ? Math.max(0, zVal - tabDepth) : zVal),
            maxZ: roundMm(Math.max(zVal + targetMech.riserLengthMm, isInward ? zVal : zVal + tabDepth)),
          });
        }
        depthTiers = tiers;
      }
    } else if (targetMech.kind === 'v-fold') {
      heightMm = targetMech.ridgeLengthMm;
      initialZMm = 0;
      const localMinX =
        (targetTabBounds
          ? Math.min(targetPose0.boundingBox.minX, targetTabBounds.minX)
          : targetPose0.boundingBox.minX) - initialXMm;
      const localMaxX =
        (targetTabBounds
          ? Math.max(targetPose0.boundingBox.maxX, targetTabBounds.maxX)
          : targetPose0.boundingBox.maxX) - initialXMm;
      footprintWidthMm = roundMm(Math.max(10, localMaxX - localMinX));
      footprintDepthMm = roundMm(Math.max(10, targetPose0.boundingBox.maxZ));

      if (targetMech.parentMount) {
        const parent = compiled.mechanisms.find((m) => m.id === targetMech.parentMount!.parentId);
        if (parent && parent.kind === 'parallel-stage') {
          const pLeft = parent.xCenterMm - parent.widthMm * 0.5;
          const pRight = parent.xCenterMm + parent.widthMm * 0.5;
          const wingDx =
            targetMech.direction *
            targetMech.frontWingLengthMm *
            Math.cos(degToRad(targetMech.frontAngleDeg));
          const minA = Math.max(pLeft, pLeft - wingDx);
          const maxA = Math.min(pRight, pRight - wingDx);
          lockedXRange = [roundMm(Math.min(minA, maxA)), roundMm(Math.max(minA, maxA))];
          initialZMm = parent.frontOffsetMm;
        }
      } else {
        const minApex = (-halfW + edgeMarginMm) - localMinX;
        const maxApex = (halfW - edgeMarginMm) - localMaxX;
        lockedXRange = [roundMm(Math.min(minApex, maxApex)), roundMm(Math.max(minApex, maxApex))];
      }
    } else if (targetMech.kind === 'cross-bridge') {
      footprintWidthMm = roundMm(targetMech.xRightMm - targetMech.xLeftMm);
      footprintDepthMm = roundMm(targetMech.offsetMm);
      heightMm = targetMech.heightMm;
      initialZMm = targetMech.offsetMm;
      if (targetMech.parentStageId && targetMech.rightStageId) {
        lockedXRange = [initialXMm, initialXMm];
      } else {
        const xLim = Math.max(0, halfW - edgeMarginMm - footprintWidthMm * 0.5);
        lockedXRange = [roundMm(-xLim), roundMm(xLim)];
      }
    }

    return {
      targetId,
      kind: 'object',
      initialXMm,
      initialZMm: roundMm(initialZMm),
      initialPosWorldMm: vec3(initialXMm, 0, roundMm(initialZMm)),
      footprintWidthMm,
      footprintDepthMm,
      heightMm,
      zone: targetObj.zone,
      depthSlot: targetObj.depthSlot,
      stageWidthMm,
      stageHalfDepthMm,
      edgeMarginMm,
      thicknessMm,
      siblingIntervals,
      primitive: recipe.primitive,
      tabClearanceMm,
      ...(depthTiers ? { depthTiers } : {}),
      ...(lockedXRange ? { lockedXRange } : {}),
      ...(targetObj.zone === 'mounted-child' ? { isMountedChild: true } : {}),
      openAngleDeg: doc.defaultAngleDeg,
    };
  }

  // 2. StandeeCharacter
  const targetStandee = doc.standees.find((s) => s.id === targetId);
  if (targetStandee) {
    const resolved = resolveRecipeForItem(
      targetStandee.recipeId,
      targetStandee.source,
      catalog,
      customAssets,
    );
    if (!resolved) return null;
    const { recipe } = resolved;

    const rawW = roundMm(recipe.nominalSizeMm.widthMm * targetStandee.scale);
    const rawFlap = roundMm(
      Math.max(SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM, recipe.nominalSizeMm.depthMm * targetStandee.scale),
    );
    const heightMm = roundMm(recipe.nominalSizeMm.heightMm * targetStandee.scale);
    const absCos = Math.abs(Math.cos(degToRad(targetStandee.yawDeg)));
    const absSin = Math.abs(Math.sin(degToRad(targetStandee.yawDeg)));
    const footprintWidthMm = roundMm(rawW * absCos + rawFlap * absSin);
    const footprintDepthMm = roundMm(rawW * absSin + rawFlap * absCos);

    const initialXMm = roundMm(targetStandee.stagePosMm.x);
    const initialZMm = roundMm(targetStandee.stagePosMm.z);

    // Loose freestanding standees are never blocked by pop-up glue tabs or other standees
    return {
      targetId,
      kind: 'standee',
      initialXMm,
      initialZMm,
      initialPosWorldMm: vec3(initialXMm, 0, initialZMm),
      footprintWidthMm,
      footprintDepthMm,
      heightMm,
      zone: 'floor-standee',
      stageWidthMm,
      stageHalfDepthMm,
      edgeMarginMm: STANDEE_FLOOR_INSET_MM,
      thicknessMm,
      siblingIntervals: [],
      primitive: 'standee',
      tabClearanceMm,
      openAngleDeg: doc.defaultAngleDeg,
    };
  }

  // 3. SurfaceDecal
  const targetDecal = doc.decals.find((d) => d.id === targetId);
  if (targetDecal) {
    const recipe = catalog[targetDecal.recipeId];
    if (!recipe) return null;

    const footprintWidthMm = roundMm(recipe.nominalSizeMm.widthMm * targetDecal.scale);
    const footprintDepthMm = roundMm(recipe.nominalSizeMm.depthMm * targetDecal.scale);
    const heightMm = roundMm(recipe.nominalSizeMm.heightMm * targetDecal.scale);
    const initialXMm = roundMm(targetDecal.posMm.x);
    const initialZMm = roundMm(targetDecal.posMm.y);
    const openRad = degToRad(clamp(doc.defaultAngleDeg, 0, 180));
    const initialPosWorldMm =
      targetDecal.target === 'stage-backdrop'
        ? vec3(initialXMm, roundMm(initialZMm * Math.sin(openRad)), roundMm(initialZMm * Math.cos(openRad)))
        : vec3(initialXMm, 0, initialZMm);

    return {
      targetId,
      kind: 'decal',
      decalTarget: targetDecal.target,
      initialXMm,
      initialZMm,
      initialPosWorldMm,
      footprintWidthMm,
      footprintDepthMm,
      heightMm,
      zone: 'surface-decal',
      stageWidthMm,
      stageHalfDepthMm,
      edgeMarginMm,
      thicknessMm,
      siblingIntervals: [],
      primitive: 'decal',
      tabClearanceMm,
      openAngleDeg: doc.defaultAngleDeg,
    };
  }

  // 4. Free-placed SceneCaption (drags freely on both base-front and base-back)
  if (isCaptionTargetId(targetId) && doc.caption) {
    const geom = resolveCaptionGeometry(doc);
    if (!geom) return null;
    const compiled = compileScene(doc, catalog);
    const tabs = computeMechanismTabFootprints(compiled);
    const glueZonesFront = tabs
      .filter((tb) => tb.hostPieceId === 'stage-base' && tb.hostPage === 'front')
      .map((tb) => tb.polygon);
    const glueZonesBack = tabs
      .filter((tb) => tb.hostPieceId === 'stage-base' && tb.hostPage === 'back')
      .map((tb) => tb.polygon);

    const openRad = degToRad(clamp(doc.defaultAngleDeg, 0, 180));
    const initialPosWorldMm =
      doc.caption.placement === 'backdrop-header'
        ? vec3(geom.xMm, roundMm(geom.yMm * Math.sin(openRad)), roundMm(geom.yMm * Math.cos(openRad)))
        : vec3(geom.xMm, 0, geom.yMm);

    return {
      targetId: SCENE_CAPTION_TARGET_ID,
      kind: 'caption',
      captionPlacement: doc.caption.placement,
      initialXMm: geom.xMm,
      initialZMm: geom.yMm,
      initialPosWorldMm,
      footprintWidthMm: geom.widthMm,
      footprintDepthMm: geom.heightMm,
      heightMm: geom.heightMm,
      zone: 'surface-decal',
      stageWidthMm,
      stageHalfDepthMm,
      edgeMarginMm: CAPTION_STAGE_MARGIN_MM,
      thicknessMm,
      siblingIntervals: [],
      glueZonesFront,
      glueZonesBack,
      tabClearanceMm,
      openAngleDeg: doc.defaultAngleDeg,
    };
  }

  return null;
}

/**
 * Ultra-fast `< 0.5 ms` pure-math drag preview evaluated at 60fps during pointermove.
 * Zero `compileScene`, zero `verifyScene`, zero `unfoldScene`.
 */
export function previewDrag(
  session: DragSession,
  rawPosMm: {
    readonly x: number;
    readonly z: number;
    readonly captionPlacement?: 'front-apron' | 'backdrop-header';
  },
): DragPreviewResult {
  const halfW = session.stageWidthMm * 0.5;
  const halfDepth = session.stageHalfDepthMm;
  const margin = session.edgeMarginMm;
  const sep = session.tabClearanceMm ?? SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM;
  const rx = Number.isFinite(rawPosMm.x) ? rawPosMm.x : session.initialXMm;
  const rz = Number.isFinite(rawPosMm.z) ? rawPosMm.z : session.initialZMm;

  // 0. Free-placed SceneCaption (drags freely on base-front 'front-apron' & base-back 'backdrop-header')
  if (session.kind === 'caption') {
    const capMargin = CAPTION_STAGE_MARGIN_MM;
    const hw = session.footprintWidthMm * 0.5;
    const hh = session.footprintDepthMm * 0.5;
    const targetPlacement: 'front-apron' | 'backdrop-header' =
      rawPosMm.captionPlacement !== undefined
        ? rawPosMm.captionPlacement
        : rz < -1e-6
          ? 'backdrop-header'
          : (session.captionPlacement ?? 'front-apron');
    const rawDistFromSpine = rawPosMm.captionPlacement !== undefined ? Math.abs(rz) : Math.abs(rz);

    const maxCenterX = Math.max(0, halfW - capMargin - hw);
    const minCenterY = capMargin + hh;
    const maxCenterY = Math.max(minCenterY, halfDepth - capMargin - hh);

    const xMm = roundMm(clamp(rx, -maxCenterX, maxCenterX));
    const yMm = roundMm(clamp(rawDistFromSpine, minCenterY, maxCenterY));
    const snapped = Math.abs(xMm - rx) > 0.05 || Math.abs(yMm - rawDistFromSpine) > 0.05;

    const capPoly: Polygon2D = [
      { x: xMm - hw, y: yMm - hh },
      { x: xMm + hw, y: yMm - hh },
      { x: xMm + hw, y: yMm + hh },
      { x: xMm - hw, y: yMm + hh },
    ];
    const hostZones =
      targetPlacement === 'backdrop-header'
        ? (session.glueZonesBack ?? [])
        : (session.glueZonesFront ?? []);
    let overlapsGlueZone = false;
    for (let i = 0; i < hostZones.length; i++) {
      if (polygonsOverlap2D(capPoly, hostZones[i]!, 0)) {
        overlapsGlueZone = true;
        break;
      }
    }

    const openRad = degToRad(clamp(session.openAngleDeg ?? 90, 0, 180));
    const nextWorld =
      targetPlacement === 'backdrop-header'
        ? vec3(xMm, roundMm(yMm * Math.sin(openRad)), roundMm(yMm * Math.cos(openRad)))
        : vec3(xMm, 0, yMm);
    const deltaWorldMm = vec3(
      roundMm(nextWorld.x - session.initialPosWorldMm.x),
      roundMm(nextWorld.y - session.initialPosWorldMm.y),
      roundMm(nextWorld.z - session.initialPosWorldMm.z),
    );

    return {
      valid: true,
      snapped,
      xMm,
      zMm: yMm,
      captionPlacement: targetPlacement,
      overlapsGlueZone,
      zone: 'surface-decal',
      deltaWorldMm,
    };
  }

  // 1. Surface decals (floor or hinged backdrop) — clamp strictly by full half-extents so decals never cross cutlines
  if (session.kind === 'decal') {
    const xPad = Math.min(halfW - 1, Math.max(margin, session.footprintWidthMm * 0.5 + 1.0));
    const zPad = Math.min(halfDepth * 0.5 - 0.5, Math.max(margin, session.footprintDepthMm * 0.5 + 1.0));
    const minX = -halfW + xPad;
    const maxX = halfW - xPad;
    const minZ = zPad;
    const maxZ = Math.max(minZ, halfDepth - zPad);

    const xMm = roundMm(clamp(rx, minX, maxX));
    const zMm = roundMm(clamp(rz, minZ, maxZ));
    const snapped = Math.abs(xMm - rx) > 0.05 || Math.abs(zMm - rz) > 0.05;

    let deltaWorldMm = vec3(roundMm(xMm - session.initialXMm), 0, roundMm(zMm - session.initialZMm));
    if (session.decalTarget === 'stage-backdrop') {
      const openRad = degToRad(clamp(session.openAngleDeg ?? 90, 0, 180));
      const dDist = zMm - session.initialZMm;
      deltaWorldMm = vec3(
        roundMm(xMm - session.initialXMm),
        roundMm(dDist * Math.sin(openRad)),
        roundMm(dDist * Math.cos(openRad)),
      );
    }

    return {
      valid: true,
      snapped,
      xMm,
      zMm,
      zone: 'surface-decal',
      deltaWorldMm,
    };
  }

  // 2. Floor standees (loose freestanding figures — free to stand anywhere on the stage floor)
  if (session.kind === 'standee') {
    const hw = session.footprintWidthMm * 0.5;
    const hd = session.footprintDepthMm * 0.5;
    const inset = STANDEE_FLOOR_INSET_MM;
    const xLim = Math.max(0, halfW - inset - hw);
    const zMin = inset + hd;
    const zMax = Math.max(zMin, halfDepth - inset - hd);

    const xMm = roundMm(clamp(rx, -xLim, xLim));
    const zMm = roundMm(clamp(rz, zMin, zMax));
    const snapped = Math.abs(xMm - rx) > 0.05 || Math.abs(zMm - rz) > 0.05;

    return {
      valid: true,
      snapped,
      xMm,
      zMm,
      zone: 'floor-standee',
      deltaWorldMm: vec3(roundMm(xMm - session.initialXMm), 0, roundMm(zMm - session.initialZMm)),
    };
  }

  // 3. Pop-up PlacedObject (parallel-stage, v-fold, cross-bridge, mounted-child)
  const range = session.lockedXRange;
  const minXAllowed = range ? range[0] : -Math.max(0, halfW - margin - session.footprintWidthMm * 0.5);
  const maxXAllowed = range ? range[1] : Math.max(0, halfW - margin - session.footprintWidthMm * 0.5);
  const xMm = roundMm(clamp(rx, minXAllowed, maxXAllowed));

  let zMm = session.initialZMm;
  let depthSlot = session.depthSlot;
  let candMinZ = 0;
  let candMaxZ = Math.max(session.footprintDepthMm, session.initialZMm + session.heightMm);

  if (session.depthTiers && session.depthTiers.length > 0) {
    let bestTier = session.depthTiers[0]!;
    let bestDist = Math.abs(rz - bestTier.zMm);
    for (let i = 1; i < session.depthTiers.length; i++) {
      const tier = session.depthTiers[i]!;
      const d = Math.abs(rz - tier.zMm);
      if (d < bestDist) {
        bestDist = d;
        bestTier = tier;
      }
    }
    zMm = bestTier.zMm;
    depthSlot = bestTier.depthSlot;
    candMinZ = bestTier.minZ;
    candMaxZ = bestTier.maxZ;
  }

  // Recover exact local X footprint bounds (handles asymmetric V-fold wings accurately)
  let localMinX = -session.footprintWidthMm * 0.5;
  let localMaxX = session.footprintWidthMm * 0.5;
  if (range && !session.isMountedChild && session.primitive !== 'cross-bridge') {
    localMinX = (-halfW + margin) - range[0];
    localMaxX = (halfW - margin) - range[1];
  }
  const candMinX = xMm + localMinX;
  const candMaxX = xMm + localMaxX;

  let blocked = false;
  for (let i = 0; i < session.siblingIntervals.length; i++) {
    const sib = session.siblingIntervals[i]!;
    if (
      candMinX < sib.maxX + sep - 1e-4 &&
      candMaxX > sib.minX - sep + 1e-4 &&
      candMinZ < sib.maxZ + sep - 1e-4 &&
      candMaxZ > sib.minZ - sep + 1e-4
    ) {
      blocked = true;
      break;
    }
  }

  const snapped =
    Math.abs(xMm - rx) > 0.05 ||
    Math.abs(zMm - rz) > 0.05 ||
    depthSlot !== session.depthSlot;

  return {
    valid: !blocked,
    snapped,
    xMm,
    zMm,
    ...(depthSlot !== undefined ? { depthSlot } : {}),
    zone: session.zone,
    deltaWorldMm: vec3(roundMm(xMm - session.initialXMm), 0, roundMm(zMm - session.initialZMm)),
    ...(blocked ? { reason: 'TAB_OVERLAP_OR_OOB' } : {}),
  };
}

/**
 * Estimates fast 2D footprint X interval `[minX, maxX]` and Z presence for a sibling PlacedObject
 * in pure arithmetic (zero `compileScene` / `verifyScene`) for `< 0.5 ms` resize bounds checks.
 */
function estimateSiblingObjectXBounds(
  sib: PlacedObject,
  catalog: CatalogMap,
  customAssets?: Readonly<Record<string, CustomAssetSpec>>,
): { readonly minX: number; readonly maxX: number } | null {
  const resolved = resolveRecipeForItem(sib.recipeId, sib.source, catalog, customAssets);
  if (!resolved) return null;
  const { recipe } = resolved;
  const sx = sib.scaleX ?? sib.scale;
  const sy = sib.scaleY ?? sib.scale;
  const ov = sib.mechanismOverrides;

  if (recipe.primitive === 'parallel-stage' || recipe.primitive === 'tiered-stage') {
    const w = ov?.widthMm ?? recipe.nominalSizeMm.widthMm * sx;
    return { minX: sib.xMm - w * 0.5, maxX: sib.xMm + w * 0.5 };
  }

  if (recipe.primitive === 'v-fold') {
    const wingLen = Math.max(
      SCISSORS_SAFE_CONSTANTS.TRICKY_TAB_HINGE_MIN_MM,
      (ov?.widthMm ?? recipe.nominalSizeMm.widthMm * sx) * 0.5,
    );
    const ridgeLen = ov?.ridgeLengthMm ?? recipe.nominalSizeMm.heightMm * sy;
    const alphaDeg = ov?.frontAngleDeg ?? 45;
    const betaDeg = ov?.frontWingAngleDeg ?? 55;
    const dir = sib.flipX ? -1 : 1;
    const alphaRad = degToRad(alphaDeg);
    const gammaRad = degToRad(alphaDeg + betaDeg);
    const tabXPad = SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM * Math.sin(alphaRad);
    const x0 = sib.xMm;
    const xWing = sib.xMm + dir * (wingLen * Math.cos(alphaRad) + tabXPad);
    const xRidge = sib.xMm + dir * ridgeLen * Math.cos(gammaRad);
    return {
      minX: Math.min(x0, xWing, xRidge),
      maxX: Math.max(x0, xWing, xRidge),
    };
  }

  const w = ov?.widthMm ?? recipe.nominalSizeMm.widthMm * sx;
  return { minX: sib.xMm - w * 0.5, maxX: sib.xMm + w * 0.5 };
}

/**
 * Pure-math `< 0.5 ms` safe resize bounds solver per Foldorio v1.1 §3.1 (R8).
 * Computes exact Play-Mode (`safe`, R3 Scissors-Safe) and Craft Pro (`pro`, hard floor)
 * min/max bounds for uniform `scale`, `scaleX`, `scaleY`, `widthMm`, and `heightMm`.
 */
export function computeSafeResizeBounds(
  doc: FoldorioDocument,
  targetId: string,
  catalog: CatalogMap,
): ResizeBoundsResult | null {
  const paperStock = getPaperStock(doc.stage.paperStockId);
  const t = paperStock.thicknessMm;
  const stageW = doc.stage.widthMm;
  const halfW = stageW * 0.5;
  const halfDepth = doc.stage.heightMm * 0.5;
  const edgeMargin = doc.stage.edgeMarginMm;
  const stageContext = { stageWidthMm: stageW, stageHalfDepthMm: halfDepth };
  const customAssets = buildCustomAssetsMap(doc);

  // 1. Pop-up PlacedObject
  const obj = doc.objects.find((o) => o.id === targetId);
  if (obj) {
    const resolved = resolveRecipeForItem(obj.recipeId, obj.source, catalog, customAssets);
    if (!resolved) return null;
    const { recipe } = resolved;
    const ov = obj.mechanismOverrides;

    const nomW = Math.max(1, recipe.nominalSizeMm.widthMm);
    const nomH = Math.max(1, recipe.nominalSizeMm.heightMm);
    const nomD = Math.max(1, recipe.nominalSizeMm.depthMm);
    const recipeMin = clamp(recipe.safeScaleRange[0], SCHEMA_MIN_SCALE, 1.0);

    const curScale = clamp(obj.scale, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE);
    const curScaleX = clamp(obj.scaleX ?? obj.scale, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE);
    const curScaleY = clamp(obj.scaleY ?? obj.scale, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE);

    const isMounted = obj.zone === 'mounted-child' && obj.parentObjectId !== undefined;
    const thicknessLayers = isMounted ? 2 : 1;
    const zLimitSafe = Math.max(16, halfDepth - edgeMargin - thicknessLayers * t - Z_LIMIT_SAFETY_PAD_MM);
    const zLimitPro = Math.max(16, halfDepth - edgeMargin - thicknessLayers * t - 0.05);

    const parentObj = isMounted ? doc.objects.find((o) => o.id === obj.parentObjectId) : undefined;
    const parentResolved = parentObj
      ? resolveRecipeForItem(parentObj.recipeId, parentObj.source, catalog, customAssets)
      : undefined;

    // ── 1A. Parallel Stage ──
    if (recipe.primitive === 'parallel-stage') {
      const effDepthScale =
        obj.scaleX === undefined && obj.scaleY === undefined
          ? curScale
          : Math.min(curScaleX, curScaleY);
      const minDepthFloor = Math.min(nomD, 13.5);
      const rawCurD = ov?.deckLengthMm ?? Math.max(minDepthFloor, nomD * effDepthScale);
      const curW = roundMm(ov?.widthMm ?? nomW * curScaleX);
      const curH = roundMm(ov?.riserLengthMm ?? nomH * curScaleY);

      const sampleProf = recipe.buildProfile(
        { widthMm: curW, heightMm: curH, depthMm: rawCurD },
        recipe.defaultPalette,
        stageContext,
      );
      const curD = roundMm(
        ov?.deckLengthMm ??
          resolveParallelStageDepthMm(obj, rawCurD, curH, halfDepth, edgeMargin, t),
      );

      // Min width / height
      const sWTabSafe = SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM / nomW;
      const sWTabPro = SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_HINGE_MIN_MM / nomW;
      const sHMinSafe = PLAY_MIN_HEIGHT_MM / nomH;
      const sHMinPro = PLAY_MIN_HEIGHT_MM / nomH;

      const minScaleSafe = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, sWTabSafe, sHMinSafe, recipeMin), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );
      const minScalePro = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sWTabPro, sHMinPro), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );

      const minScaleXSafe = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, sWTabSafe, recipeMin, curScaleY * ASPECT_MIN_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleXPro = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sWTabPro, curScaleY * ASPECT_MIN_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleYSafe = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, sHMinSafe, recipeMin, curScaleX / ASPECT_MAX_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleYPro = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sHMinPro, curScaleX / ASPECT_MAX_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );

      // Max width from stage edges (or parent span when mounted)
      let maxHalfWStage = Math.max(0, halfW - edgeMargin - Math.abs(obj.xMm));
      if (isMounted && parentObj && parentResolved) {
        const pW =
          parentObj.mechanismOverrides?.widthMm ??
          parentResolved.recipe.nominalSizeMm.widthMm * (parentObj.scaleX ?? parentObj.scale);
        const pLeft = parentObj.xMm - pW * 0.5;
        const pRight = parentObj.xMm + pW * 0.5;
        maxHalfWStage = Math.max(0, Math.min(pRight - obj.xMm, obj.xMm - pLeft));
      }
      const sWStage = (maxHalfWStage * 2) / nomW;

      // Max width from same-depth sibling tab clearance
      let maxHalfWNeighborSafe = Infinity;
      let maxHalfWNeighborPro = Infinity;
      for (const sib of doc.objects) {
        if (sib.id === obj.id) continue;
        if (sib.parentObjectId === obj.id) continue;
        if (isMounted ? sib.parentObjectId !== obj.parentObjectId : sib.zone === 'mounted-child') {
          continue;
        }
        // Skip cross-bridges anchored to this stage (handled via bridge span check below)
        if (sib.bridgeAnchorIds?.includes(obj.id)) continue;

        const sibBounds = estimateSiblingObjectXBounds(sib, catalog, customAssets);
        if (!sibBounds) continue;
        if (sibBounds.maxX <= obj.xMm) {
          const gap = obj.xMm - sibBounds.maxX;
          maxHalfWNeighborSafe = Math.min(
            maxHalfWNeighborSafe,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM),
          );
          maxHalfWNeighborPro = Math.min(
            maxHalfWNeighborPro,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM),
          );
        } else if (sibBounds.minX >= obj.xMm) {
          const gap = sibBounds.minX - obj.xMm;
          maxHalfWNeighborSafe = Math.min(
            maxHalfWNeighborSafe,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM),
          );
          maxHalfWNeighborPro = Math.min(
            maxHalfWNeighborPro,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM),
          );
        }
      }

      // Preserve >= 12 mm span for any cross-bridge anchored to this stage
      for (const br of doc.objects) {
        if (!br.bridgeAnchorIds || !br.bridgeAnchorIds.includes(obj.id)) continue;
        const otherId = br.bridgeAnchorIds[0] === obj.id ? br.bridgeAnchorIds[1] : br.bridgeAnchorIds[0];
        const otherObj = doc.objects.find((o) => o.id === otherId);
        if (!otherObj) continue;
        const otherBounds = estimateSiblingObjectXBounds(otherObj, catalog, customAssets);
        if (!otherBounds) continue;
        const spanGap =
          otherBounds.minX >= obj.xMm
            ? otherBounds.minX - obj.xMm - 12
            : obj.xMm - otherBounds.maxX - 12;
        maxHalfWNeighborSafe = Math.min(maxHalfWNeighborSafe, Math.max(0, spanGap));
        maxHalfWNeighborPro = Math.min(maxHalfWNeighborPro, Math.max(0, spanGap));
      }

      const sWNeighborSafe = Number.isFinite(maxHalfWNeighborSafe)
        ? (maxHalfWNeighborSafe * 2) / nomW
        : Infinity;
      const sWNeighborPro = Number.isFinite(maxHalfWNeighborPro)
        ? (maxHalfWNeighborPro * 2) / nomW
        : Infinity;

      const sWAspectMax = curScaleY * ASPECT_MAX_RATIO;
      const rawMaxScaleXSafe = Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborSafe, sWAspectMax);
      const rawMaxScaleXPro = Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborPro, sWAspectMax);

      // Max height from exact 0° fold-flat reach: D + H + C <= zLimit
      const effDeckForReach = Math.min(curD, Math.max(minDepthFloor, nomD));
      const parentBackOffset =
        isMounted && parentObj && parentResolved
          ? parentObj.mechanismOverrides?.backOffsetMm ??
            parentResolved.recipe.nominalSizeMm.heightMm * (parentObj.scaleY ?? parentObj.scale)
          : 0;
      const backPref =
        sampleProf.primitive === 'parallel-stage' ? sampleProf.preferredTabPlacement?.back : undefined;
      const backForcedOutward = ov?.tabPlacement === 'outward' || backPref === 'outward';
      const outwardTabCap = backForcedOutward
        ? halfDepth - 1.0 - SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM - parentBackOffset
        : Infinity;
      const maxHFoldSafe = Math.min(zLimitSafe - parentBackOffset - effDeckForReach, outwardTabCap);
      const maxHFoldPro = Math.min(zLimitPro - parentBackOffset - effDeckForReach, outwardTabCap);
      const sHFoldSafe = Math.max(0, maxHFoldSafe) / nomH;
      const sHFoldPro = Math.max(0, maxHFoldPro) / nomH;

      // Uniform max scale allows deck to stay >= minDepthFloor (compileScene trims D toward 13.5 safely)
      const sUniformFoldSafe =
        Math.max(0, Math.min(zLimitSafe - parentBackOffset - minDepthFloor, outwardTabCap)) / nomH;
      const sUniformFoldPro =
        Math.max(0, Math.min(zLimitPro - parentBackOffset - minDepthFloor, outwardTabCap)) / nomH;

      const sHAspectMax = curScaleX / ASPECT_MIN_RATIO;
      const rawMaxScaleYSafe = Math.min(SCHEMA_MAX_SCALE, sHFoldSafe, sHAspectMax);
      const rawMaxScaleYPro = Math.min(SCHEMA_MAX_SCALE, sHFoldPro, sHAspectMax);

      const maxScaleSafe = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborSafe, sUniformFoldSafe), minScaleSafe, SCHEMA_MAX_SCALE),
      );
      const maxScalePro = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborPro, sUniformFoldPro), minScalePro, SCHEMA_MAX_SCALE),
      );
      const maxScaleXSafe = floorScale3(clamp(rawMaxScaleXSafe, minScaleXSafe, SCHEMA_MAX_SCALE));
      const maxScaleXPro = floorScale3(clamp(rawMaxScaleXPro, minScaleXPro, SCHEMA_MAX_SCALE));
      const maxScaleYSafe = floorScale3(clamp(rawMaxScaleYSafe, minScaleYSafe, SCHEMA_MAX_SCALE));
      const maxScaleYPro = floorScale3(clamp(rawMaxScaleYPro, minScaleYPro, SCHEMA_MAX_SCALE));

      const maxHeightReason: ResizeBoundsResult['limitReasons']['maxHeight'] =
        sHFoldSafe < SCHEMA_MAX_SCALE - 1e-4 ? 'fold-flat-edge' : 'recipe-max';
      const maxWidthReason: ResizeBoundsResult['limitReasons']['maxWidth'] =
        sWNeighborSafe < sWStage - 1e-4 && sWNeighborSafe < SCHEMA_MAX_SCALE - 1e-4
          ? 'neighbor-clearance'
          : sWStage < SCHEMA_MAX_SCALE - 1e-4
            ? 'stage-edge'
            : 'recipe-max';
      const minSizeReason: ResizeBoundsResult['limitReasons']['minSize'] =
        sWTabSafe >= recipeMin - 1e-4 && sWTabSafe >= sHMinSafe - 1e-4
          ? 'scissors-safe-tab'
          : sHMinSafe > recipeMin + 1e-4
            ? 'scissors-safe-feature'
            : 'recipe-min';

      return {
        objectId: targetId,
        kind: 'popup',
        allowWidth: true,
        allowHeight: true,
        current: {
          scale: roundScale3(curScale),
          scaleX: roundScale3(curScaleX),
          scaleY: roundScale3(curScaleY),
          widthMm: curW,
          heightMm: curH,
          depthMm: curD,
        },
        safe: {
          minScale: minScaleSafe,
          maxScale: maxScaleSafe,
          minScaleX: minScaleXSafe,
          maxScaleX: maxScaleXSafe,
          minScaleY: minScaleYSafe,
          maxScaleY: maxScaleYSafe,
          minWidthMm: roundMm(nomW * minScaleXSafe),
          maxWidthMm: roundMm(nomW * maxScaleXSafe),
          minHeightMm: roundMm(nomH * minScaleYSafe),
          maxHeightMm: roundMm(nomH * maxScaleYSafe),
        },
        pro: {
          minScale: minScalePro,
          maxScale: maxScalePro,
          minScaleX: minScaleXPro,
          maxScaleX: maxScaleXPro,
          minScaleY: minScaleYPro,
          maxScaleY: maxScaleYPro,
          minWidthMm: roundMm(nomW * minScaleXPro),
          maxWidthMm: roundMm(nomW * maxScaleXPro),
          minHeightMm: roundMm(nomH * minScaleYPro),
          maxHeightMm: roundMm(nomH * maxScaleYPro),
        },
        limitReasons: {
          maxHeight: maxHeightReason,
          maxWidth: maxWidthReason,
          minSize: minSizeReason,
        },
      };
    }

    // ── 1A-2. Tiered Stage (2-Story Fold-Flat Primitive, R11) ──
    if (recipe.primitive === 'tiered-stage') {
      const tabDepth = Math.max(SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM, paperStock.minTabWidthMm);
      const effDepthScale =
        obj.scaleX === undefined && obj.scaleY === undefined
          ? curScale
          : Math.min(curScaleX, curScaleY);
      const minD1Floor = Math.min(nomD, 19.5);
      const curW = roundMm(ov?.widthMm ?? nomW * curScaleX);
      const curH = roundMm(ov?.riserLengthMm ?? nomH * curScaleY);
      const curD = roundMm(ov?.deckLengthMm ?? Math.max(minD1Floor, nomD * effDepthScale));

      const nomProf = recipe.buildProfile(
        { widthMm: nomW, heightMm: nomH, depthMm: nomD },
        recipe.defaultPalette,
        stageContext,
      );

      const ratio =
        nomProf.primitive === 'tiered-stage' ? clamp(nomProf.lower.heightRatio, 0.25, 0.75) : 0.48;
      const nomH1 = Math.max(1, nomH * ratio);
      const nomH2 = Math.max(1, nomH - nomH1);
      const nomW2 =
        nomProf.primitive === 'tiered-stage' ? clamp(nomProf.upper.widthMm, 12, nomW) : nomW * 0.5;
      const nomOffsetX =
        nomProf.primitive === 'tiered-stage' ? (nomProf.upper.offsetXMm ?? 0) : 0;
      const nomD2 =
        nomProf.primitive === 'tiered-stage'
          ? clamp(nomProf.upper.depthMm, 6.0, Math.max(6.0, curD - tabDepth - 1.5))
          : 8.0;

      // Min width: W1 >= 20 (Play) / 12 (Pro) AND W2 >= 20 (Play) / 14 (Pro)
      const sW1TabSafe = SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM / nomW;
      const sW1TabPro = SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_HINGE_MIN_MM / nomW;
      const sW2TabSafe = SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM / nomW2;
      const sW2TabPro = SCISSORS_SAFE_CONSTANTS.TRICKY_TAB_HINGE_MIN_MM / nomW2;
      const sWTabSafe = Math.max(sW1TabSafe, sW2TabSafe);
      const sWTabPro = Math.max(sW1TabPro, sW2TabPro);

      // Min height: H1 >= 15 mm AND H2 >= 14 mm
      const sH1Min = 15.0 / nomH1;
      const sH2Min = 14.0 / nomH2;
      const sHMinSafe = Math.max(sH1Min, sH2Min);
      const sHMinPro = Math.max(sH1Min, sH2Min);

      const minScaleSafe = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, sWTabSafe, sHMinSafe, recipeMin), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );
      const minScalePro = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sWTabPro, sHMinPro), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );
      const minScaleXSafe = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, sWTabSafe, recipeMin, curScaleY * ASPECT_MIN_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleXPro = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sWTabPro, curScaleY * ASPECT_MIN_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleYSafe = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, sHMinSafe, recipeMin, curScaleX / ASPECT_MAX_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleYPro = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sHMinPro, curScaleX / ASPECT_MAX_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );

      // Lateral extent bounds (respecting lower span and upper offsetXMm)
      const signedNomOffset = obj.flipX ? -nomOffsetX : nomOffsetX;
      const halfLeftNom = Math.max(nomW * 0.5, nomW2 * 0.5 - signedNomOffset);
      const halfRightNom = Math.max(nomW * 0.5, nomW2 * 0.5 + signedNomOffset);
      const availLeft = Math.max(0, obj.xMm - (-halfW + edgeMargin));
      const availRight = Math.max(0, halfW - edgeMargin - obj.xMm);
      const sWStage = Math.min(availLeft / halfLeftNom, availRight / halfRightNom);

      // Neighbor tab clearance
      let maxHalfWNeighborLeftSafe = Infinity;
      let maxHalfWNeighborRightSafe = Infinity;
      let maxHalfWNeighborLeftPro = Infinity;
      let maxHalfWNeighborRightPro = Infinity;
      for (const sib of doc.objects) {
        if (sib.id === obj.id) continue;
        if (sib.parentObjectId === obj.id) continue;
        if (sib.zone === 'mounted-child') continue;
        if (sib.bridgeAnchorIds?.includes(obj.id)) continue;

        const sibBounds = estimateSiblingObjectXBounds(sib, catalog, customAssets);
        if (!sibBounds) continue;
        if (sibBounds.maxX <= obj.xMm) {
          const gap = obj.xMm - sibBounds.maxX;
          maxHalfWNeighborLeftSafe = Math.min(
            maxHalfWNeighborLeftSafe,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM),
          );
          maxHalfWNeighborLeftPro = Math.min(
            maxHalfWNeighborLeftPro,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM),
          );
        } else if (sibBounds.minX >= obj.xMm) {
          const gap = sibBounds.minX - obj.xMm;
          maxHalfWNeighborRightSafe = Math.min(
            maxHalfWNeighborRightSafe,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM),
          );
          maxHalfWNeighborRightPro = Math.min(
            maxHalfWNeighborRightPro,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM),
          );
        }
      }
      const sWNeighborSafe = Math.min(
        Number.isFinite(maxHalfWNeighborLeftSafe) ? maxHalfWNeighborLeftSafe / halfLeftNom : Infinity,
        Number.isFinite(maxHalfWNeighborRightSafe) ? maxHalfWNeighborRightSafe / halfRightNom : Infinity,
      );
      const sWNeighborPro = Math.min(
        Number.isFinite(maxHalfWNeighborLeftPro) ? maxHalfWNeighborLeftPro / halfLeftNom : Infinity,
        Number.isFinite(maxHalfWNeighborRightPro) ? maxHalfWNeighborRightPro / halfRightNom : Infinity,
      );

      // 2-tier 0° flat reach with explicit 2*t paper stack clearance:
      // max(D1 + H1, H1 + H2 + D2) <= halfDepth - edgeMargin - 2*t
      const zLimit2TSafe = Math.max(20, halfDepth - edgeMargin - 2 * t - Z_LIMIT_SAFETY_PAD_MM);
      const zLimit2TPro = Math.max(20, halfDepth - edgeMargin - 2 * t - 0.05);
      const maxHTotalSafe = Math.min(
        zLimit2TSafe - nomD2,
        (zLimit2TSafe - curD) / ratio,
      );
      const maxHTotalPro = Math.min(
        zLimit2TPro - nomD2,
        (zLimit2TPro - curD) / ratio,
      );
      const sHFoldSafe = Math.max(0, maxHTotalSafe) / nomH;
      const sHFoldPro = Math.max(0, maxHTotalPro) / nomH;

      const sWAspectMax = curScaleY * ASPECT_MAX_RATIO;
      const sHAspectMax = curScaleX / ASPECT_MIN_RATIO;

      const maxScaleSafe = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborSafe, sHFoldSafe), minScaleSafe, SCHEMA_MAX_SCALE),
      );
      const maxScalePro = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborPro, sHFoldPro), minScalePro, SCHEMA_MAX_SCALE),
      );
      const maxScaleXSafe = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborSafe, sWAspectMax), minScaleXSafe, SCHEMA_MAX_SCALE),
      );
      const maxScaleXPro = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborPro, sWAspectMax), minScaleXPro, SCHEMA_MAX_SCALE),
      );
      const maxScaleYSafe = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sHFoldSafe, sHAspectMax), minScaleYSafe, SCHEMA_MAX_SCALE),
      );
      const maxScaleYPro = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sHFoldPro, sHAspectMax), minScaleYPro, SCHEMA_MAX_SCALE),
      );

      const maxHeightReason: ResizeBoundsResult['limitReasons']['maxHeight'] =
        sHFoldSafe < SCHEMA_MAX_SCALE - 1e-4 ? 'fold-flat-edge' : 'recipe-max';
      const maxWidthReason: ResizeBoundsResult['limitReasons']['maxWidth'] =
        sWNeighborSafe < sWStage - 1e-4 && sWNeighborSafe < SCHEMA_MAX_SCALE - 1e-4
          ? 'neighbor-clearance'
          : sWStage < SCHEMA_MAX_SCALE - 1e-4
            ? 'stage-edge'
            : 'recipe-max';
      const minSizeReason: ResizeBoundsResult['limitReasons']['minSize'] =
        sWTabSafe >= recipeMin - 1e-4 && sWTabSafe >= sHMinSafe - 1e-4
          ? 'scissors-safe-tab'
          : sHMinSafe > recipeMin + 1e-4
            ? 'scissors-safe-feature'
            : 'recipe-min';

      return {
        objectId: targetId,
        kind: 'popup',
        allowWidth: true,
        allowHeight: true,
        current: {
          scale: roundScale3(curScale),
          scaleX: roundScale3(curScaleX),
          scaleY: roundScale3(curScaleY),
          widthMm: curW,
          heightMm: curH,
          depthMm: curD,
        },
        safe: {
          minScale: minScaleSafe,
          maxScale: maxScaleSafe,
          minScaleX: minScaleXSafe,
          maxScaleX: maxScaleXSafe,
          minScaleY: minScaleYSafe,
          maxScaleY: maxScaleYSafe,
          minWidthMm: roundMm(nomW * minScaleXSafe),
          maxWidthMm: roundMm(nomW * maxScaleXSafe),
          minHeightMm: roundMm(nomH * minScaleYSafe),
          maxHeightMm: roundMm(nomH * maxScaleYSafe),
        },
        pro: {
          minScale: minScalePro,
          maxScale: maxScalePro,
          minScaleX: minScaleXPro,
          maxScaleX: maxScaleXPro,
          minScaleY: minScaleYPro,
          maxScaleY: maxScaleYPro,
          minWidthMm: roundMm(nomW * minScaleXPro),
          maxWidthMm: roundMm(nomW * maxScaleXPro),
          minHeightMm: roundMm(nomH * minScaleYPro),
          maxHeightMm: roundMm(nomH * maxScaleYPro),
        },
        limitReasons: {
          maxHeight: maxHeightReason,
          maxWidth: maxWidthReason,
          minSize: minSizeReason,
        },
      };
    }

    // ── 1B. V-Fold ──
    if (recipe.primitive === 'v-fold') {
      const curW = roundMm(ov?.widthMm ?? nomW * curScaleX);
      const curH = roundMm(ov?.ridgeLengthMm ?? nomH * curScaleY);
      const curD = roundMm(nomD * curScale);
      const sampleProf = recipe.buildProfile(
        { widthMm: curW, heightMm: curH, depthMm: curD },
        recipe.defaultPalette,
        stageContext,
      );
      const alphaDeg = ov?.frontAngleDeg ?? 45;
      const betaDeg =
        ov?.frontWingAngleDeg ??
        (sampleProf.primitive === 'v-fold' ? sampleProf.preferredWingAngleDeg : undefined) ??
        55;
      const alphaRad = degToRad(alphaDeg);
      const gammaRad = degToRad(alphaDeg + betaDeg);
      const sinAlpha = Math.max(0.1, Math.sin(alphaRad));
      const cosAlpha = Math.max(0.1, Math.cos(alphaRad));
      const sinGamma = Math.max(0.1, Math.sin(gammaRad));
      const cosGamma = Math.cos(gammaRad);
      const dir = obj.flipX ? -1 : 1;

      // Measure any slight bow factor from frontProfile at 0°
      let profileZFactor = 1.0;
      if (sampleProf.primitive === 'v-fold' && sampleProf.frontProfile && sampleProf.frontProfile.length > 0) {
        const nominalRidgeZ = curH * sinGamma;
        if (nominalRidgeZ > 1) {
          let maxPZ = nominalRidgeZ;
          for (const pt of sampleProf.frontProfile) {
            const zPt = pt.x * sinAlpha + pt.y * Math.cos(alphaRad);
            if (zPt > maxPZ) maxPZ = zPt;
          }
          profileZFactor = Math.max(1.0, maxPZ / nominalRidgeZ);
        }
      }

      // Min width (V-fold wing >= 20 mm Play / >= 14 mm Pro => total width = 2 * wing)
      const sWingMinSafe = (SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM * 2) / nomW;
      const sWingMinPro = (SCISSORS_SAFE_CONSTANTS.TRICKY_TAB_HINGE_MIN_MM * 2) / nomW;
      const sHMinSafe = PLAY_MIN_HEIGHT_MM / nomH;
      const sHMinPro = PLAY_MIN_HEIGHT_MM / nomH;

      const minScaleSafe = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, sWingMinSafe, sHMinSafe, recipeMin), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );
      const minScalePro = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sWingMinPro, sHMinPro), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );
      const minScaleXSafe = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, sWingMinSafe, recipeMin, curScaleY * ASPECT_MIN_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleXPro = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sWingMinPro, curScaleY * ASPECT_MIN_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleYSafe = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, sHMinSafe, recipeMin, curScaleX / ASPECT_MAX_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );
      const minScaleYPro = ceilScale3(
        clamp(
          Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sHMinPro, curScaleX / ASPECT_MAX_RATIO),
          SCHEMA_MIN_SCALE,
          SCHEMA_MAX_SCALE,
        ),
      );

      // Max wing length (scaleX) from stage X edge, Z limit, parent deck (if mounted), and neighbors
      const tabXPad = SCISSORS_SAFE_CONSTANTS.GLUE_TAB_DEPTH_MM * sinAlpha;
      let maxWingStage = zLimitSafe / sinAlpha;
      const availXInDir =
        dir > 0 ? halfW - edgeMargin - obj.xMm : obj.xMm - (-halfW + edgeMargin);
      maxWingStage = Math.min(maxWingStage, Math.max(0, availXInDir - tabXPad) / cosAlpha);

      let parentBackOffset = 0;
      if (isMounted && parentObj && parentResolved) {
        const pW =
          parentObj.mechanismOverrides?.widthMm ??
          parentResolved.recipe.nominalSizeMm.widthMm * (parentObj.scaleX ?? parentObj.scale);
        const pD =
          parentObj.mechanismOverrides?.deckLengthMm ??
          parentResolved.recipe.nominalSizeMm.depthMm * parentObj.scale;
        parentBackOffset =
          parentObj.mechanismOverrides?.backOffsetMm ??
          parentResolved.recipe.nominalSizeMm.heightMm * (parentObj.scaleY ?? parentObj.scale);
        const pAvailX =
          dir > 0
            ? parentObj.xMm + pW * 0.5 - obj.xMm
            : obj.xMm - (parentObj.xMm - pW * 0.5);
        maxWingStage = Math.min(maxWingStage, Math.max(0, pAvailX) / cosAlpha, pD / sinAlpha);
      }

      const sWStage = (maxWingStage * 2) / nomW;

      let maxWingNeighborSafe = Infinity;
      let maxWingNeighborPro = Infinity;
      let maxRidgeNeighborXSafe = Infinity;
      let maxRidgeNeighborXPro = Infinity;
      const ridgeDirX = dir * cosGamma;

      for (const sib of doc.objects) {
        if (sib.id === obj.id) continue;
        if (sib.parentObjectId === obj.id) continue;
        if (isMounted ? sib.parentObjectId !== obj.parentObjectId : sib.zone === 'mounted-child') {
          continue;
        }
        const sibBounds = estimateSiblingObjectXBounds(sib, catalog, customAssets);
        if (!sibBounds) continue;

        if (dir > 0 && sibBounds.minX >= obj.xMm) {
          const gap = sibBounds.minX - obj.xMm;
          maxWingNeighborSafe = Math.min(
            maxWingNeighborSafe,
            Math.max(0, gap - tabXPad - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM) / cosAlpha,
          );
          maxWingNeighborPro = Math.min(
            maxWingNeighborPro,
            Math.max(0, gap - tabXPad - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM) / cosAlpha,
          );
        } else if (dir < 0 && sibBounds.maxX <= obj.xMm) {
          const gap = obj.xMm - sibBounds.maxX;
          maxWingNeighborSafe = Math.min(
            maxWingNeighborSafe,
            Math.max(0, gap - tabXPad - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM) / cosAlpha,
          );
          maxWingNeighborPro = Math.min(
            maxWingNeighborPro,
            Math.max(0, gap - tabXPad - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM) / cosAlpha,
          );
        }

        if (ridgeDirX > 1e-4 && sibBounds.minX >= obj.xMm) {
          const gap = sibBounds.minX - obj.xMm;
          maxRidgeNeighborXSafe = Math.min(
            maxRidgeNeighborXSafe,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM) / ridgeDirX,
          );
          maxRidgeNeighborXPro = Math.min(
            maxRidgeNeighborXPro,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM) / ridgeDirX,
          );
        } else if (ridgeDirX < -1e-4 && sibBounds.maxX <= obj.xMm) {
          const gap = obj.xMm - sibBounds.maxX;
          maxRidgeNeighborXSafe = Math.min(
            maxRidgeNeighborXSafe,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM) / (-ridgeDirX),
          );
          maxRidgeNeighborXPro = Math.min(
            maxRidgeNeighborXPro,
            Math.max(0, gap - SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_SEPARATION_MM) / (-ridgeDirX),
          );
        }
      }

      const sWNeighborSafe = Number.isFinite(maxWingNeighborSafe)
        ? (maxWingNeighborSafe * 2) / nomW
        : Infinity;
      const sWNeighborPro = Number.isFinite(maxWingNeighborPro)
        ? (maxWingNeighborPro * 2) / nomW
        : Infinity;

      // Max ridge length (scaleY) from exact 0° fold-flat reach: ridgeLen * sin(alpha + beta) <= zLimit
      let maxRidgeStageX = Infinity;
      if (ridgeDirX > 1e-4) {
        maxRidgeStageX = Math.max(0, halfW - edgeMargin - obj.xMm) / ridgeDirX;
      } else if (ridgeDirX < -1e-4) {
        maxRidgeStageX = Math.max(0, obj.xMm - (-halfW + edgeMargin)) / (-ridgeDirX);
      }

      const maxRidgeZSafe = Math.max(0, zLimitSafe - parentBackOffset) / (sinGamma * profileZFactor);
      const maxRidgeZPro = Math.max(0, zLimitPro - parentBackOffset) / (sinGamma * profileZFactor);

      const sHFoldSafe = Math.min(maxRidgeZSafe, maxRidgeStageX, maxRidgeNeighborXSafe) / nomH;
      const sHFoldPro = Math.min(maxRidgeZPro, maxRidgeStageX, maxRidgeNeighborXPro) / nomH;

      const sWAspectMax = curScaleY * ASPECT_MAX_RATIO;
      const sHAspectMax = curScaleX / ASPECT_MIN_RATIO;

      const maxScaleSafe = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborSafe, sHFoldSafe), minScaleSafe, SCHEMA_MAX_SCALE),
      );
      const maxScalePro = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborPro, sHFoldPro), minScalePro, SCHEMA_MAX_SCALE),
      );
      const maxScaleXSafe = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborSafe, sWAspectMax), minScaleXSafe, SCHEMA_MAX_SCALE),
      );
      const maxScaleXPro = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sWStage, sWNeighborPro, sWAspectMax), minScaleXPro, SCHEMA_MAX_SCALE),
      );
      const maxScaleYSafe = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sHFoldSafe, sHAspectMax), minScaleYSafe, SCHEMA_MAX_SCALE),
      );
      const maxScaleYPro = floorScale3(
        clamp(Math.min(SCHEMA_MAX_SCALE, sHFoldPro, sHAspectMax), minScaleYPro, SCHEMA_MAX_SCALE),
      );

      const maxHeightReason: ResizeBoundsResult['limitReasons']['maxHeight'] =
        sHFoldSafe < SCHEMA_MAX_SCALE - 1e-4 ? 'fold-flat-edge' : 'recipe-max';
      const maxWidthReason: ResizeBoundsResult['limitReasons']['maxWidth'] =
        sWNeighborSafe < sWStage - 1e-4 && sWNeighborSafe < SCHEMA_MAX_SCALE - 1e-4
          ? 'neighbor-clearance'
          : sWStage < SCHEMA_MAX_SCALE - 1e-4
            ? 'stage-edge'
            : 'recipe-max';
      const minSizeReason: ResizeBoundsResult['limitReasons']['minSize'] =
        sWingMinSafe >= recipeMin - 1e-4 && sWingMinSafe >= sHMinSafe - 1e-4
          ? 'scissors-safe-tab'
          : sHMinSafe > recipeMin + 1e-4
            ? 'scissors-safe-feature'
            : 'recipe-min';

      return {
        objectId: targetId,
        kind: 'popup',
        allowWidth: true,
        allowHeight: true,
        current: {
          scale: roundScale3(curScale),
          scaleX: roundScale3(curScaleX),
          scaleY: roundScale3(curScaleY),
          widthMm: curW,
          heightMm: curH,
          depthMm: curD,
        },
        safe: {
          minScale: minScaleSafe,
          maxScale: maxScaleSafe,
          minScaleX: minScaleXSafe,
          maxScaleX: maxScaleXSafe,
          minScaleY: minScaleYSafe,
          maxScaleY: maxScaleYSafe,
          minWidthMm: roundMm(nomW * minScaleXSafe),
          maxWidthMm: roundMm(nomW * maxScaleXSafe),
          minHeightMm: roundMm(nomH * minScaleYSafe),
          maxHeightMm: roundMm(nomH * maxScaleYSafe),
        },
        pro: {
          minScale: minScalePro,
          maxScale: maxScalePro,
          minScaleX: minScaleXPro,
          maxScaleX: maxScaleXPro,
          minScaleY: minScaleYPro,
          maxScaleY: maxScaleYPro,
          minWidthMm: roundMm(nomW * minScaleXPro),
          maxWidthMm: roundMm(nomW * maxScaleXPro),
          minHeightMm: roundMm(nomH * minScaleYPro),
          maxHeightMm: roundMm(nomH * maxScaleYPro),
        },
        limitReasons: {
          maxHeight: maxHeightReason,
          maxWidth: maxWidthReason,
          minSize: minSizeReason,
        },
      };
    }

    // ── 1C. Cross-Bridge ──
    if (recipe.primitive === 'cross-bridge') {
      const anchorA = obj.bridgeAnchorIds
        ? doc.objects.find((o) => o.id === obj.bridgeAnchorIds![0])
        : undefined;
      const anchorB = obj.bridgeAnchorIds
        ? doc.objects.find((o) => o.id === obj.bridgeAnchorIds![1])
        : undefined;
      const isAnchored = anchorA !== undefined && anchorB !== undefined && anchorA.id !== anchorB.id;

      let spanMm = roundMm(ov?.widthMm ?? nomW * curScaleX);
      let offsetMm = roundMm(
        ov?.frontOffsetMm ??
          (typeof obj.depthSlot === 'number' && obj.depthSlot > 0 ? obj.depthSlot : Math.max(14, nomD)),
      );
      let hostRiserCap = Infinity;

      if (isAnchored) {
        const resA = resolveRecipeForItem(anchorA.recipeId, anchorA.source, catalog, customAssets);
        const resB = resolveRecipeForItem(anchorB.recipeId, anchorB.source, catalog, customAssets);
        if (resA && resB) {
          const wA = anchorA.mechanismOverrides?.widthMm ?? resA.recipe.nominalSizeMm.widthMm * (anchorA.scaleX ?? anchorA.scale);
          const wB = anchorB.mechanismOverrides?.widthMm ?? resB.recipe.nominalSizeMm.widthMm * (anchorB.scaleX ?? anchorB.scale);
          const hA = anchorA.mechanismOverrides?.riserLengthMm ?? resA.recipe.nominalSizeMm.heightMm * (anchorA.scaleY ?? anchorA.scale);
          const hB = anchorB.mechanismOverrides?.riserLengthMm ?? resB.recipe.nominalSizeMm.heightMm * (anchorB.scaleY ?? anchorB.scale);
          const [leftX, leftW, rightX, rightW] =
            anchorA.xMm <= anchorB.xMm
              ? [anchorA.xMm, wA, anchorB.xMm, wB]
              : [anchorB.xMm, wB, anchorA.xMm, wA];
          const computedSpan = rightX - rightW * 0.5 - (leftX + leftW * 0.5);
          if (computedSpan > 4) {
            spanMm = roundMm(computedSpan);
          }
          hostRiserCap = Math.min(hA, hB);
          offsetMm = roundMm(
            anchorA.mechanismOverrides?.frontOffsetMm ??
              Math.max(Math.min(resA.recipe.nominalSizeMm.depthMm, 13.5), resA.recipe.nominalSizeMm.depthMm * anchorA.scale),
          );
        }
      }

      const curH = roundMm(ov?.riserLengthMm ?? nomH * curScaleY);
      const sHMinSafe = PLAY_MIN_HEIGHT_MM / nomH;
      const sHMinPro = SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_HINGE_MIN_MM / nomH;
      const minScaleYSafe = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, sHMinSafe, recipeMin), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );
      const minScaleYPro = ceilScale3(
        clamp(Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sHMinPro), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE),
      );

      const maxHFoldSafe = Math.min(zLimitSafe - offsetMm, hostRiserCap);
      const maxHFoldPro = Math.min(zLimitPro - offsetMm, hostRiserCap);
      const sHFoldSafe = Math.max(0, maxHFoldSafe) / nomH;
      const sHFoldPro = Math.max(0, maxHFoldPro) / nomH;

      const maxScaleYSafe = floorScale3(clamp(Math.min(SCHEMA_MAX_SCALE, sHFoldSafe), minScaleYSafe, SCHEMA_MAX_SCALE));
      const maxScaleYPro = floorScale3(clamp(Math.min(SCHEMA_MAX_SCALE, sHFoldPro), minScaleYPro, SCHEMA_MAX_SCALE));

      const allowWidth = !isAnchored;
      let minScaleXSafe = curScaleX;
      let maxScaleXSafe = curScaleX;
      let minScaleXPro = curScaleX;
      let maxScaleXPro = curScaleX;
      let maxWidthReason: ResizeBoundsResult['limitReasons']['maxWidth'] = 'recipe-max';

      if (allowWidth) {
        const sWTabSafe = SCISSORS_SAFE_CONSTANTS.GLUE_TAB_HINGE_MIN_MM / nomW;
        const sWTabPro = SCISSORS_SAFE_CONSTANTS.HARD_FLOOR_TAB_HINGE_MIN_MM / nomW;
        const sWStage = (Math.max(0, halfW - edgeMargin - Math.abs(obj.xMm)) * 2) / nomW;
        minScaleXSafe = ceilScale3(clamp(Math.max(SCHEMA_MIN_SCALE, sWTabSafe, recipeMin), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE));
        minScaleXPro = ceilScale3(clamp(Math.max(SCHEMA_MIN_SCALE, PRO_MIN_SCALE_FLOOR, sWTabPro), SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE));
        maxScaleXSafe = floorScale3(clamp(Math.min(SCHEMA_MAX_SCALE, sWStage), minScaleXSafe, SCHEMA_MAX_SCALE));
        maxScaleXPro = floorScale3(clamp(Math.min(SCHEMA_MAX_SCALE, sWStage), minScaleXPro, SCHEMA_MAX_SCALE));
        if (sWStage < SCHEMA_MAX_SCALE - 1e-4) {
          maxWidthReason = 'stage-edge';
        }
      }

      const minScaleSafe = allowWidth ? Math.max(minScaleXSafe, minScaleYSafe) : minScaleYSafe;
      const maxScaleSafe = floorScale3(
        clamp(allowWidth ? Math.min(maxScaleXSafe, maxScaleYSafe) : maxScaleYSafe, minScaleSafe, SCHEMA_MAX_SCALE),
      );
      const minScalePro = allowWidth ? Math.max(minScaleXPro, minScaleYPro) : minScaleYPro;
      const maxScalePro = floorScale3(
        clamp(allowWidth ? Math.min(maxScaleXPro, maxScaleYPro) : maxScaleYPro, minScalePro, SCHEMA_MAX_SCALE),
      );

      const maxHeightReason: ResizeBoundsResult['limitReasons']['maxHeight'] =
        sHFoldSafe < SCHEMA_MAX_SCALE - 1e-4
          ? hostRiserCap < zLimitSafe - offsetMm
            ? 'stage-height'
            : 'fold-flat-edge'
          : 'recipe-max';
      const minSizeReason: ResizeBoundsResult['limitReasons']['minSize'] =
        sHMinSafe > recipeMin + 1e-4 ? 'scissors-safe-feature' : 'recipe-min';

      return {
        objectId: targetId,
        kind: 'popup',
        allowWidth,
        allowHeight: true,
        current: {
          scale: roundScale3(curScale),
          scaleX: roundScale3(curScaleX),
          scaleY: roundScale3(curScaleY),
          widthMm: spanMm,
          heightMm: curH,
          depthMm: offsetMm,
        },
        safe: {
          minScale: minScaleSafe,
          maxScale: maxScaleSafe,
          minScaleX: minScaleXSafe,
          maxScaleX: maxScaleXSafe,
          minScaleY: minScaleYSafe,
          maxScaleY: maxScaleYSafe,
          minWidthMm: allowWidth ? roundMm(nomW * minScaleXSafe) : spanMm,
          maxWidthMm: allowWidth ? roundMm(nomW * maxScaleXSafe) : spanMm,
          minHeightMm: roundMm(nomH * minScaleYSafe),
          maxHeightMm: roundMm(nomH * maxScaleYSafe),
        },
        pro: {
          minScale: minScalePro,
          maxScale: maxScalePro,
          minScaleX: minScaleXPro,
          maxScaleX: maxScaleXPro,
          minScaleY: minScaleYPro,
          maxScaleY: maxScaleYPro,
          minWidthMm: allowWidth ? roundMm(nomW * minScaleXPro) : spanMm,
          maxWidthMm: allowWidth ? roundMm(nomW * maxScaleXPro) : spanMm,
          minHeightMm: roundMm(nomH * minScaleYPro),
          maxHeightMm: roundMm(nomH * maxScaleYPro),
        },
        limitReasons: {
          maxHeight: maxHeightReason,
          maxWidth: maxWidthReason,
          minSize: minSizeReason,
        },
      };
    }
  }

  // 2. StandeeCharacter (uniform scale only)
  const standee = doc.standees.find((s) => s.id === targetId);
  if (standee) {
    const resolved = resolveRecipeForItem(standee.recipeId, standee.source, catalog, customAssets);
    if (!resolved) return null;
    const { recipe } = resolved;

    const nomW = Math.max(1, recipe.nominalSizeMm.widthMm);
    const nomH = Math.max(1, recipe.nominalSizeMm.heightMm);
    const nomD = Math.max(SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM, recipe.nominalSizeMm.depthMm);
    const recipeMin = clamp(recipe.safeScaleRange[0], SCHEMA_MIN_SCALE, 1.0);
    const curScale = clamp(standee.scale, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE);

    const minScaleSafe = ceilScale3(
      clamp(Math.max(SCHEMA_MIN_SCALE, recipeMin, PLAY_STANDEE_MIN_SCALE), SCHEMA_MIN_SCALE, PLAY_STANDEE_MAX_SCALE),
    );
    const minScalePro = PRO_MIN_SCALE_FLOOR;

    // Loose freestanding standees are never constrained by pop-up glue tabs or sibling standees
    const minFlap = SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM;
    const maxScaleSafe = floorScale3(
      clamp(PLAY_STANDEE_MAX_SCALE, minScaleSafe, PLAY_STANDEE_MAX_SCALE),
    );
    const maxScalePro = floorScale3(
      clamp(PRO_STANDEE_MAX_SCALE, minScalePro, PRO_STANDEE_MAX_SCALE),
    );

    const maxWidthReason: ResizeBoundsResult['limitReasons']['maxWidth'] = 'recipe-max';

    return {
      objectId: targetId,
      kind: 'standee',
      allowWidth: false,
      allowHeight: false,
      current: {
        scale: roundScale3(curScale),
        scaleX: roundScale3(curScale),
        scaleY: roundScale3(curScale),
        widthMm: roundMm(nomW * curScale),
        heightMm: roundMm(nomH * curScale),
        depthMm: roundMm(Math.max(minFlap, nomD * curScale)),
      },
      safe: {
        minScale: minScaleSafe,
        maxScale: maxScaleSafe,
        minScaleX: minScaleSafe,
        maxScaleX: maxScaleSafe,
        minScaleY: minScaleSafe,
        maxScaleY: maxScaleSafe,
        minWidthMm: roundMm(nomW * minScaleSafe),
        maxWidthMm: roundMm(nomW * maxScaleSafe),
        minHeightMm: roundMm(nomH * minScaleSafe),
        maxHeightMm: roundMm(nomH * maxScaleSafe),
      },
      pro: {
        minScale: minScalePro,
        maxScale: maxScalePro,
        minScaleX: minScalePro,
        maxScaleX: maxScalePro,
        minScaleY: minScalePro,
        maxScaleY: maxScalePro,
        minWidthMm: roundMm(nomW * minScalePro),
        maxWidthMm: roundMm(nomH * maxScalePro),
        minHeightMm: roundMm(nomH * minScalePro),
        maxHeightMm: roundMm(nomH * maxScalePro),
      },
      limitReasons: {
        maxHeight: 'recipe-max',
        maxWidth: maxWidthReason,
        minSize: PLAY_STANDEE_MIN_SCALE > recipeMin + 1e-4 ? 'scissors-safe-feature' : 'recipe-min',
      },
    };
  }

  // 3. SurfaceDecal (uniform scale only)
  const decal = doc.decals.find((d) => d.id === targetId);
  if (decal) {
    const recipe = catalog[decal.recipeId];
    if (!recipe) return null;

    const nomW = Math.max(1, recipe.nominalSizeMm.widthMm);
    const nomH = Math.max(1, recipe.nominalSizeMm.heightMm);
    const nomD = Math.max(1, recipe.nominalSizeMm.depthMm);
    const recipeMin = clamp(recipe.safeScaleRange[0], SCHEMA_MIN_SCALE, 1.0);
    const curScale = clamp(decal.scale, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE);

    const minScaleSafe = ceilScale3(
      clamp(Math.max(SCHEMA_MIN_SCALE, recipeMin, PLAY_STANDEE_MIN_SCALE), SCHEMA_MIN_SCALE, PLAY_STANDEE_MAX_SCALE),
    );
    const minScalePro = PRO_MIN_SCALE_FLOOR;

    const availX = Math.max(0, halfW - edgeMargin - Math.abs(decal.posMm.x));
    const availY = Math.max(
      0,
      Math.min(decal.posMm.y - edgeMargin, halfDepth - edgeMargin - decal.posMm.y),
    );
    const sStageX = (availX * 2) / nomW;
    const sStageY = (availY * 2) / nomD;
    const sStage = Math.min(sStageX, sStageY);

    const maxScaleSafe = floorScale3(
      clamp(Math.min(PLAY_STANDEE_MAX_SCALE, sStage), minScaleSafe, PLAY_STANDEE_MAX_SCALE),
    );
    const maxScalePro = floorScale3(
      clamp(Math.min(PRO_STANDEE_MAX_SCALE, sStage), minScalePro, PRO_STANDEE_MAX_SCALE),
    );

    return {
      objectId: targetId,
      kind: 'decal',
      allowWidth: false,
      allowHeight: false,
      current: {
        scale: roundScale3(curScale),
        scaleX: roundScale3(curScale),
        scaleY: roundScale3(curScale),
        widthMm: roundMm(nomW * curScale),
        heightMm: roundMm(nomH * curScale),
        depthMm: roundMm(nomD * curScale),
      },
      safe: {
        minScale: minScaleSafe,
        maxScale: maxScaleSafe,
        minScaleX: minScaleSafe,
        maxScaleX: maxScaleSafe,
        minScaleY: minScaleSafe,
        maxScaleY: maxScaleSafe,
        minWidthMm: roundMm(nomW * minScaleSafe),
        maxWidthMm: roundMm(nomW * maxScaleSafe),
        minHeightMm: roundMm(nomH * minScaleSafe),
        maxHeightMm: roundMm(nomH * maxScaleSafe),
      },
      pro: {
        minScale: minScalePro,
        maxScale: maxScalePro,
        minScaleX: minScalePro,
        maxScaleX: maxScalePro,
        minScaleY: minScalePro,
        maxScaleY: maxScalePro,
        minWidthMm: roundMm(nomW * minScalePro),
        maxWidthMm: roundMm(nomW * maxScalePro),
        minHeightMm: roundMm(nomH * minScalePro),
        maxHeightMm: roundMm(nomH * maxScalePro),
      },
      limitReasons: {
        maxHeight: sStageY < PLAY_STANDEE_MAX_SCALE - 1e-4 ? 'stage-height' : 'recipe-max',
        maxWidth: sStageX < PLAY_STANDEE_MAX_SCALE - 1e-4 ? 'stage-edge' : 'recipe-max',
        minSize: PLAY_STANDEE_MIN_SCALE > recipeMin + 1e-4 ? 'scissors-safe-feature' : 'recipe-min',
      },
    };
  }

  // 4. Free-placed SceneCaption (independent width + height + uniform resize)
  if (isCaptionTargetId(targetId) && doc.caption) {
    const geom = resolveCaptionGeometry(doc);
    if (!geom) return null;

    const nomW = Math.max(1, geom.nominalWidthMm);
    const nomH = Math.max(1, geom.nominalHeightMm);
    const minW = CAPTION_MIN_WIDTH_MM;
    const maxW = roundMm(Math.max(minW, stageW - 4));
    const minH = CAPTION_MIN_HEIGHT_MM;
    const maxH = roundMm(Math.max(minH, halfDepth - 4));

    const minScaleX = ceilScale3(minW / nomW);
    const maxScaleX = floorScale3(maxW / nomW);
    const minScaleY = ceilScale3(minH / nomH);
    const maxScaleY = floorScale3(maxH / nomH);
    const maxScale = Math.max(minScaleX, Math.min(maxScaleX, maxScaleY));
    const minScale = Math.min(maxScale, Math.max(minScaleX, minScaleY));

    const curScaleX = roundScale3(geom.widthMm / nomW);
    const curScaleY = roundScale3(geom.heightMm / nomH);
    const curScale = roundScale3(Math.sqrt(Math.max(1e-4, curScaleX * curScaleY)));

    const boundsBlock = {
      minScale,
      maxScale,
      minScaleX,
      maxScaleX,
      minScaleY,
      maxScaleY,
      minWidthMm: minW,
      maxWidthMm: maxW,
      minHeightMm: minH,
      maxHeightMm: maxH,
    };

    return {
      objectId: SCENE_CAPTION_TARGET_ID,
      kind: 'caption',
      allowWidth: true,
      allowHeight: true,
      current: {
        scale: curScale,
        scaleX: curScaleX,
        scaleY: curScaleY,
        widthMm: geom.widthMm,
        heightMm: geom.heightMm,
        depthMm: geom.heightMm,
      },
      safe: boundsBlock,
      pro: boundsBlock,
      limitReasons: {
        maxHeight: 'stage-height',
        maxWidth: 'stage-edge',
        minSize: 'recipe-min',
      },
    };
  }

  return null;
}

/**
 * Atomically applies a valid `DragPreviewResult` to an immutable `FoldorioDocument` on pointerup.
 * Returns `doc` unchanged if `preview.valid` is false or `targetId` is not found.
 */
export function applyDragPreviewToDocument(
  doc: FoldorioDocument,
  targetId: string,
  preview: DragPreviewResult,
): FoldorioDocument {
  if (!preview.valid) return doc;

  const targetObj = doc.objects.find((o) => o.id === targetId);
  if (targetObj) {
    const nextX = roundMm(preview.xMm);
    const dx = roundMm(nextX - targetObj.xMm);
    const nextZone = isPlacedObjectZone(preview.zone) ? preview.zone : targetObj.zone;
    const nextDepthSlot = preview.depthSlot !== undefined ? preview.depthSlot : targetObj.depthSlot;

    return {
      ...doc,
      objects: doc.objects.map((o) => {
        if (o.id === targetId) {
          return {
            ...o,
            xMm: nextX,
            zone: nextZone,
            depthSlot: nextDepthSlot,
          };
        }
        // Shift any mounted child attached to the moved parent along with it
        if (o.parentObjectId === targetId && Math.abs(dx) > 1e-6) {
          return {
            ...o,
            xMm: roundMm(o.xMm + dx),
          };
        }
        return o;
      }),
    };
  }

  if (doc.standees.some((s) => s.id === targetId)) {
    return {
      ...doc,
      standees: doc.standees.map((s) =>
        s.id === targetId
          ? {
              ...s,
              stagePosMm: { x: roundMm(preview.xMm), z: roundMm(preview.zMm) },
            }
          : s,
      ),
    };
  }

  if (doc.decals.some((d) => d.id === targetId)) {
    return {
      ...doc,
      decals: doc.decals.map((d) =>
        d.id === targetId
          ? {
              ...d,
              posMm: { x: roundMm(preview.xMm), y: roundMm(preview.zMm) },
            }
          : d,
      ),
    };
  }

  if (isCaptionTargetId(targetId) && doc.caption) {
    const nextPlacement = preview.captionPlacement ?? doc.caption.placement;
    const nextDoc: FoldorioDocument = {
      ...doc,
      caption: {
        ...doc.caption,
        placement: nextPlacement,
        xMm: roundMm(preview.xMm),
        yMm: roundMm(preview.zMm),
      },
    };
    const clamped = resolveCaptionGeometry(nextDoc);
    if (!clamped) return nextDoc;
    return {
      ...nextDoc,
      caption: {
        ...nextDoc.caption!,
        xMm: clamped.xMm,
        yMm: clamped.yMm,
      },
    };
  }

  return doc;
}

/**
 * Atomically applies a continuous resize patch (`scale`, optional `scaleX`/`scaleY`) to a
 * `PlacedObject`, `StandeeCharacter`, `SurfaceDecal`, or free-placed `SceneCaption`.
 * Omits `scaleX`/`scaleY` when uniform (within 1e-4 of `scale`) to keep documents and QR payloads compact.
 */
export function applyResizeToDocument(
  doc: FoldorioDocument,
  targetId: string,
  patch: { readonly scale: number; readonly scaleX?: number; readonly scaleY?: number },
): FoldorioDocument {
  if (isCaptionTargetId(targetId) && doc.caption) {
    const geom = resolveCaptionGeometry(doc);
    if (!geom) return doc;
    const stageW = doc.stage.widthMm;
    const halfDepth = doc.stage.heightMm * 0.5;
    const sx = Number.isFinite(patch.scaleX) ? patch.scaleX! : patch.scale;
    const sy = Number.isFinite(patch.scaleY) ? patch.scaleY! : patch.scale;
    const nextW = roundMm(
      clamp(geom.nominalWidthMm * sx, CAPTION_MIN_WIDTH_MM, Math.max(CAPTION_MIN_WIDTH_MM, stageW - 4)),
    );
    const nextH = roundMm(
      clamp(geom.nominalHeightMm * sy, CAPTION_MIN_HEIGHT_MM, Math.max(CAPTION_MIN_HEIGHT_MM, halfDepth - 4)),
    );
    const draft: FoldorioDocument = {
      ...doc,
      caption: {
        ...doc.caption,
        widthMm: nextW,
        heightMm: nextH,
      },
    };
    const clamped = resolveCaptionGeometry(draft);
    if (!clamped) return draft;
    return {
      ...draft,
      caption: {
        ...draft.caption!,
        xMm: clamped.xMm,
        yMm: clamped.yMm,
        widthMm: clamped.widthMm,
        heightMm: clamped.heightMm,
      },
    };
  }

  const sc = roundScale3(clamp(patch.scale, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE));

  if (doc.objects.some((o) => o.id === targetId)) {
    const sx =
      patch.scaleX !== undefined
        ? roundScale3(clamp(patch.scaleX, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE))
        : undefined;
    const sy =
      patch.scaleY !== undefined
        ? roundScale3(clamp(patch.scaleY, SCHEMA_MIN_SCALE, SCHEMA_MAX_SCALE))
        : undefined;

    return {
      ...doc,
      objects: doc.objects.map((o) => {
        if (o.id !== targetId) return o;
        const {
          scaleX: _prevX,
          scaleY: _prevY,
          mechanismOverrides: prevOv,
          ...rest
        } = o;

        let nextOv = prevOv;
        if (prevOv) {
          const {
            widthMm: _w,
            riserLengthMm: _r,
            ridgeLengthMm: _rg,
            deckLengthMm: _d,
            frontOffsetMm: _fo,
            backOffsetMm: _bo,
            ...remainingOv
          } = prevOv;
          nextOv = Object.keys(remainingOv).length > 0 ? remainingOv : undefined;
        }

        return {
          ...rest,
          scale: sc,
          ...(sx !== undefined && Math.abs(sx - sc) > 1e-4 ? { scaleX: sx } : {}),
          ...(sy !== undefined && Math.abs(sy - sc) > 1e-4 ? { scaleY: sy } : {}),
          ...(nextOv !== undefined ? { mechanismOverrides: nextOv } : {}),
        };
      }),
    };
  }

  if (doc.standees.some((s) => s.id === targetId)) {
    return {
      ...doc,
      standees: doc.standees.map((s) => (s.id === targetId ? { ...s, scale: sc } : s)),
    };
  }

  if (doc.decals.some((d) => d.id === targetId)) {
    return {
      ...doc,
      decals: doc.decals.map((d) => (d.id === targetId ? { ...d, scale: sc } : d)),
    };
  }

  return doc;
}
