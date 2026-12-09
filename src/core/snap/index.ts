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
import { SCISSORS_SAFE_CONSTANTS } from '../types.ts';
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
  readonly frontTabs: readonly HostedTabFootprint[];
  readonly posesByAngle: readonly (readonly MechanismPose3D[])[];
  readonly triIndicesByPanelId: ReadonlyMap<string, readonly number[]>;
}

interface CachedProtoTier {
  readonly depthSlot: 'near' | 'mid' | 'far';
  readonly protoMech: PopUpMechanism;
  readonly protoTabs: readonly HostedTabFootprint[];
  readonly posesByAngle: readonly MechanismPose3D[];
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
      `${o.id}:${o.source ?? 'catalog'}:${o.recipeId}:${o.zone}:${o.xMm}:${String(o.depthSlot)}:${o.scale}:${o.flipX ? 1 : 0}:${o.parentObjectId ?? ''}`,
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
  const frontTabs = tabs.filter((t) => t.hostPieceId === 'stage-base' && t.hostPage === 'front');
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
    frontTabs,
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
    const protoMech = protoCompiled.mechanisms[0];
    if (!protoMech) continue;
    const sig =
      protoMech.kind === 'parallel-stage'
        ? `ps:${protoMech.frontOffsetMm}:${protoMech.backOffsetMm}:${protoMech.riserLengthMm}:${protoMech.deckLengthMm}`
        : protoMech.kind === 'v-fold'
          ? `vf:${protoMech.frontAngleDeg}:${protoMech.ridgeLengthMm}`
          : `cb:${protoMech.offsetMm}`;
    if (seenTierSig.has(sig)) continue;
    seenTierSig.add(sig);

    const posesByAngle = FAST_SNAP_ANGLES_DEG.map((ang) =>
      solveSingleMechanismForVerify(protoMech, protoCompiled, ang),
    );
    const triIndicesByPanelId = new Map<string, readonly number[]>();
    const pose90 = posesByAngle[2];
    if (pose90) {
      for (const panel of pose90.panels) {
        triIndicesByPanelId.set(
          panel.id,
          computePanelTriangulationIndices(panel.vertices, panel.normal),
        );
      }
    }

    const soloReport = verifyScene(protoCompiled, { anglesDeg: [0, 180] });
    const protoValidSolo =
      posesByAngle.every((p) => p.valid) &&
      !soloReport.diagnostics.some(
        (d) =>
          d.objectId === protoId &&
          (d.severity === 'error' || d.code === 'INWARD_TAB_SPINE_COLLISION'),
      );

    protoTiers.push({
      depthSlot,
      protoMech,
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

function measureCrestHeadroomMm(
  ridgeCrestProfile: readonly Vec2[] | undefined,
  riserLengthMm: number,
): number {
  if (!ridgeCrestProfile || ridgeCrestProfile.length === 0) return 0;
  let maxDelta = 0;
  for (const pt of ridgeCrestProfile) {
    const delta = pt.y - riserLengthMm;
    if (delta > maxDelta) maxDelta = delta;
  }
  return maxDelta;
}

function resolveParallelStageDepthMm(
  obj: PlacedObject,
  nominalDepthMm: number,
  heightMm: number,
  crestHeadroomMm: number,
  halfDepthMm: number,
  edgeMarginMm: number,
  thicknessMm: number,
): number {
  const maxSafeDepth = Math.max(
    13.5,
    halfDepthMm - edgeMarginMm - thicknessMm - heightMm - crestHeadroomMm - 0.1,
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

  const stageW = doc.stage.widthMm;
  const halfH = doc.stage.heightMm * 0.5;
  const targetW = cap.placement === 'backdrop-header' ? 130 : 120;
  const w = Math.min(targetW, Math.max(40, stageW - 12));
  const h = Math.min(16, Math.max(10, halfH * 0.28));
  const minX = roundMm((stageW - w) * 0.5);
  const maxX = roundMm(minX + w);
  const maxY = roundMm(halfH - 2);
  const minY = roundMm(Math.max(2, maxY - h));
  const rectLocalMm: AABB2D = { minX, minY, maxX, maxY };

  return {
    title,
    ...(titleDe ? { titleDe } : {}),
    ...(author ? { author } : {}),
    ...(authorDe ? { authorDe } : {}),
    placement: cap.placement,
    style: cap.style,
    color: cap.color ?? '#25292E',
    rectLocalMm,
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

    const baseSize: CatalogSizeMm = {
      widthMm: roundMm(ov?.widthMm ?? recipe.nominalSizeMm.widthMm * obj.scale),
      heightMm: roundMm(
        ov?.riserLengthMm ?? ov?.ridgeLengthMm ?? recipe.nominalSizeMm.heightMm * obj.scale,
      ),
      depthMm: roundMm(ov?.deckLengthMm ?? recipe.nominalSizeMm.depthMm * obj.scale),
    };

    const profile = recipe.buildProfile(baseSize, palette, stageContext);

    if (profile.primitive === 'parallel-stage') {
      const widthMm = roundMm(ov?.widthMm ?? baseSize.widthMm);
      let riserLengthMm = roundMm(ov?.riserLengthMm ?? baseSize.heightMm);
      const initialCrestH = measureCrestHeadroomMm(profile.ridgeCrestProfile, baseSize.heightMm);
      const defaultDeckMm =
        ov?.deckLengthMm ??
        resolveParallelStageDepthMm(
          obj,
          baseSize.depthMm,
          riserLengthMm,
          initialCrestH,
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
      // including die-cut ridgeCrestProfile stays inside stage bounds on both 160 & 250 gsm.
      const hasExplicitStageDims =
        ov?.riserLengthMm !== undefined ||
        ov?.deckLengthMm !== undefined ||
        ov?.frontOffsetMm !== undefined ||
        ov?.backOffsetMm !== undefined;
      if (!hasExplicitStageDims && obj.zone !== 'mounted-child') {
        const zLimit = halfDepth - edgeMargin - t - 0.15;
        const actualCrestH = measureCrestHeadroomMm(stageProf.ridgeCrestProfile, riserLengthMm);
        const overflow = deckLengthMm + riserLengthMm + actualCrestH - zLimit;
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
      const autoPlacement: StageTabPlacement =
        Math.min(frontOffsetMm, backOffsetMm) >=
        tabDepth + SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM + t
          ? 'inward'
          : 'outward';
      const tabPlacement = ov?.tabPlacement ?? autoPlacement;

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
      const ridgeCrest = obj.flipX
        ? flipPointsX(stageProf.ridgeCrestProfile, widthMm)?.reverse()
        : stageProf.ridgeCrestProfile;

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

      const mech: ParallelStageMechanism = {
        id: obj.id,
        kind: 'parallel-stage',
        recipeId: obj.recipeId,
        name: recipe.name.en,
        nameDe: recipe.name.de,
        color: palette.primary,
        secondaryColor: palette.secondary,
        ...(parentMount ? { parentMount } : {}),
        tabPlacement,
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
        ...(ridgeCrest ? { ridgeCrestProfile: ridgeCrest } : {}),
        ...(decals.length > 0 ? { decals } : {}),
        ...(customAsset ? { customAssetId: customAsset.id } : {}),
        ...(obj.flipX ? { flipX: true } : {}),
      };
      mechanisms.push(mech);
      mechById.set(mech.id, mech);
    } else if (profile.primitive === 'v-fold') {
      const wingLen = roundMm(Math.max(20, baseSize.widthMm * 0.5));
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
    previewCenterWorldMm: vec3(roundMm(xMm), roundMm(yCenter), roundMm(zMm)),
    previewSizeMm: {
      widthMm: sizeMm.widthMm,
      depthMm: sizeMm.depthMm,
      heightMm: sizeMm.heightMm,
    },
  };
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
  const tabs = computeMechanismTabFootprints(compiled);
  const newTabs = tabs.filter((t) => t.mechanismId === candidateObj.id);
  const otherTabs = tabs.filter((t) => t.mechanismId !== candidateObj.id);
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
      (d.objectId === candidateObj.id || d.otherObjectId === candidateObj.id) &&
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

function evaluateStandeePlacement(
  baseDoc: FoldorioDocument,
  candidateStandee: StandeeCharacter,
  catalog: CatalogMap,
  precompiledBase?: CompiledScene,
  precomputedFrontTabs?: readonly HostedTabFootprint[],
): { readonly valid: boolean; readonly reason?: string } {
  const stage = baseDoc.stage;
  const halfW = stage.widthMm * 0.5;
  const halfH = stage.heightMm * 0.5;
  const margin = stage.edgeMarginMm;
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
        pt.x < -halfW + margin ||
        pt.x > halfW - margin ||
        pt.y < margin ||
        pt.y > halfH - margin,
    )
  ) {
    return { valid: false, reason: 'STANDEE_OUT_OF_BOUNDS' };
  }

  const compiled = precompiledBase ?? compileScene(baseDoc, catalog);
  const frontTabs =
    precomputedFrontTabs ??
    computeMechanismTabFootprints(compiled).filter(
      (t) => t.hostPieceId === 'stage-base' && t.hostPage === 'front',
    );
  for (const tab of frontTabs) {
    if (polygonsOverlap2D(fp, tab.polygon, SCISSORS_SAFE_CONSTANTS.TAB_SEPARATION_MM)) {
      return { valid: false, reason: 'STANDEE_COLLISION' };
    }
  }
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
        const st: StandeeCharacter = {
          id: makeTempId('st'),
          source: itemSource,
          recipeId: recipe.id,
          baseKind: 'a-frame',
          stagePosMm: { x, z },
          yawDeg: 0,
          scale: 1,
        };
        const res = evaluateStandeePlacement(doc, st, effectiveCatalog);
        candidates.push(
          buildPreviewCandidate('floor-standee', x, z, sizeMm, res.valid, {
            ...(res.reason ? { reason: res.reason } : {}),
          }),
        );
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
        const res = evaluateObjectPlacement(doc, candObj, effectiveCatalog);
        candidates.push(
          buildPreviewCandidate('mounted-child', mech.xCenterMm, mech.frontOffsetMm, sizeMm, res.valid, {
            depthSlot: 'mid',
            parentObjectId: mech.id,
            parentSurface: 'stage-back-hinge',
            ...(res.reason ? { reason: res.reason } : {}),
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
        const res = evaluateObjectPlacement(doc, candObj, effectiveCatalog);
        candidates.push(
          buildPreviewCandidate('mid-stage', midX, leftSt.frontOffsetMm, sizeMm, res.valid, {
            depthSlot: leftSt.frontOffsetMm,
            bridgeAnchorIds: [leftSt.id, rightSt.id],
            ...(res.reason ? { reason: res.reason } : {}),
          }),
        );
      }
    }
  }

  for (const zone of recipe.allowedZones) {
    if (zone === 'mounted-child' || zone === 'floor-standee' || zone === 'surface-decal') continue;
    const depthSlot: 'near' | 'mid' | 'far' =
      zone === 'foreground' ? 'near' : zone === 'backdrop-spine' ? 'far' : 'mid';
    const previewZ =
      zone === 'backdrop-spine' ? 4 : zone === 'foreground' ? Math.max(16, sizeMm.depthMm) : sizeMm.depthMm;

    for (const x of uniqueXs) {
      const candObj: PlacedObject = {
        id: makeTempId('obj'),
        source: itemSource,
        recipeId: recipe.id,
        zone,
        xMm: x,
        depthSlot,
        scale: 1,
      };
      const res = evaluateObjectPlacement(doc, candObj, effectiveCatalog);
      candidates.push(
        buildPreviewCandidate(zone, x, previewZ, sizeMm, res.valid, {
          depthSlot,
          ...(res.reason ? { reason: res.reason } : {}),
        }),
      );
    }
  }

  return candidates;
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

  // 2. Floor standees (closed-base A-frame)
  if (recipe.primitive === 'standee') {
    const existingStandee = excludeId ? doc.standees.find((s) => s.id === excludeId) : undefined;
    const yawDeg = existingStandee?.yawDeg ?? 0;
    const newId = excludeId ?? `${recipe.id}-${doc.standees.length + 1}`;
    const flap = Math.max(SCISSORS_SAFE_CONSTANTS.STANDEE_FLOOR_FLAP_MM, sizeMm.depthMm);
    const xLim = Math.max(0, halfW - edgeMargin - sizeMm.widthMm * 0.5);
    const zMin = edgeMargin + flap * 0.5;
    const zMax = Math.max(zMin, halfH - edgeMargin - flap * 0.5);
    const clampedX = roundMm(clamp(targetMm.x, -xLim, xLim));
    const clampedZ = roundMm(clamp(targetMm.z, zMin, zMax));
    const baseSnap = getCachedBaseSnapData(doc, excludeId, baseDoc, effectiveCatalog);
    const baseCompiled = baseSnap.compiled;
    const baseFrontTabs = baseSnap.frontTabs;

    const tryStandee = (x: number, z: number): StandeeCharacter | null => {
      const st: StandeeCharacter = {
        id: newId,
        source: itemSource,
        recipeId: recipe.id,
        baseKind: 'a-frame',
        stagePosMm: { x: roundMm(x), z: roundMm(z) },
        yawDeg,
        scale,
      };
      return evaluateStandeePlacement(baseDoc, st, effectiveCatalog, baseCompiled, baseFrontTabs).valid
        ? st
        : null;
    };

    const exact = tryStandee(clampedX, clampedZ);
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

    // Deterministic spiral search in 4 mm rings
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
        const found = tryStandee(cx, cz);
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

    const failCand = buildPreviewCandidate('floor-standee', clampedX, clampedZ, sizeMm, false, {
      reason: 'NO_VALID_STANDEE_SLOT',
    });
    return {
      valid: false,
      snapped: false,
      zone: 'floor-standee',
      candidate: failCand,
      reason: 'NO_VALID_STANDEE_SLOT',
    };
  }

  // 3. Pop-up mechanisms (parallel-stage, v-fold, cross-bridge, mounted-child)
  const newId = excludeId ?? `${recipe.id}-${doc.objects.length + 1}`;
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
      const protoPose = tier.posesByAngle[ai]!;
      const shiftedBB = shiftAABB3DX(protoPose.boundingBox, cx);
      if (ang === 0 && (shiftedBB.minX < xMinStage - 1e-4 || shiftedBB.maxX > xMaxStage + 1e-4)) {
        return null;
      }

      const isFlatAngle = ang <= 2 || ang >= 178;
      const basePoses = basePosesByAngle[ai]!;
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
    const res = solveSnapPlacement(
      current,
      recipe,
      { x: updatedObj.xMm, z: recipe.nominalSizeMm.depthMm },
      catalog,
      {
        excludeObjectId: obj.id,
        scale: updatedObj.scale,
        preferredZone: updatedObj.zone,
      },
    );
    if (res.valid && res.placedObject) {
      const replacement: PlacedObject = {
        ...updatedObj,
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

    // Estimate ridge crest height headroom if recipe uses a ridgeCrestProfile
    const sampleProf = recipe.buildProfile(
      { widthMm: desiredW, heightMm: nomH, depthMm: nomD },
      recipe.defaultPalette,
    );
    const crestHeadroom =
      sampleProf.primitive === 'parallel-stage' &&
      sampleProf.ridgeCrestProfile &&
      sampleProf.ridgeCrestProfile.length > 0
        ? Math.max(0, ...sampleProf.ridgeCrestProfile.map((p) => p.y - nomH)) + 1.0
        : 0;
    const effectiveReachZ = Math.max(24, maxReachZ - crestHeadroom);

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
