/**
 * Zero-Server URL-Hash Codec (Pure-TS RFC-1951 Deflate/Inflate + Base64url)
 * & Pure-TS ISO/IEC 18004 QR Code Encoder / SVG Renderer (MIT License).
 *
 * Zero Node APIs, zero browser APIs, zero network, zero TTS.
 */

import type {
  ColorRole,
  CraftProMechanismOverrides,
  CustomAssetSpec,
  CustomVectorStroke,
  FoldorioDocument,
  PaletteOverride,
  ParentMountSurface,
  PlacedObject,
  PlacedObjectZone,
  PrintOptions,
  SceneCaption,
  SceneShareDecodeResult,
  SceneShareEncodeOptions,
  SceneShareEncodeResult,
  StageConfig,
  StagePresetId,
  StandeeCharacter,
  SurfaceDecal,
  Vec2,
  WorldThemeId,
} from '../types.ts';
import {
  DEFAULT_CAPTION_FONT_SIZE_PT,
  DEFAULT_STANDEE_BACKGROUND_COLOR,
  FOLDORIO_SCHEMA_VERSION,
  SCISSORS_SAFE_CONSTANTS,
  STAGE_PRESETS,
} from '../types.ts';
import { roundDeg, roundMm } from '../geometry/index.ts';
import { validateDocumentSchema } from '../model/index.ts';
import { deflateRaw, inflateRaw } from './deflate.ts';
import { generateQrMatrix, getQrMaxBytes, renderQrSvg, utf8Encode } from './qr.ts';

export { deflateRaw, inflateRaw, generateQrMatrix, renderQrSvg };

export const SHARE_HASH_PREFIX = '#s=' as const;

// ─────────────────────────────────────────────────────────────────────────────
// Pure-TS UTF-8 Decoder & Base64url Codec (Zero Browser/Node Globals)
// ─────────────────────────────────────────────────────────────────────────────

function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  const n = bytes.length;
  while (i < n) {
    const b0 = bytes[i++]!;
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
    } else if ((b0 & 0xe0) === 0xc0) {
      if (i >= n) throw new Error('Invalid UTF-8 2-byte sequence');
      const b1 = bytes[i++]!;
      out += String.fromCharCode(((b0 & 0x1f) << 6) | (b1 & 0x3f));
    } else if ((b0 & 0xf0) === 0xe0) {
      if (i + 1 >= n) throw new Error('Invalid UTF-8 3-byte sequence');
      const b1 = bytes[i++]!;
      const b2 = bytes[i++]!;
      out += String.fromCharCode(((b0 & 0x0f) << 12) | ((b1 & 0x3f) << 6) | (b2 & 0x3f));
    } else if ((b0 & 0xf8) === 0xf0) {
      if (i + 2 >= n) throw new Error('Invalid UTF-8 4-byte sequence');
      const b1 = bytes[i++]!;
      const b2 = bytes[i++]!;
      const b3 = bytes[i++]!;
      const cp =
        (((b0 & 0x07) << 18) | ((b1 & 0x3f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f)) -
        0x10000;
      out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
    } else {
      throw new Error('Invalid UTF-8 leading byte');
    }
  }
  return out;
}

const B64URL_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const B64URL_DECODE = new Int16Array(128).fill(-1);
for (let i = 0; i < B64URL_ALPHABET.length; i++) {
  B64URL_DECODE[B64URL_ALPHABET.charCodeAt(i)] = i;
}

function encodeBase64Url(bytes: Uint8Array): string {
  let out = '';
  const n = bytes.length;
  for (let i = 0; i < n; i += 3) {
    const b0 = bytes[i]!;
    const has1 = i + 1 < n;
    const has2 = i + 2 < n;
    const b1 = has1 ? bytes[i + 1]! : 0;
    const b2 = has2 ? bytes[i + 2]! : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += B64URL_ALPHABET[(triple >>> 18) & 0x3f]!;
    out += B64URL_ALPHABET[(triple >>> 12) & 0x3f]!;
    if (has1) out += B64URL_ALPHABET[(triple >>> 6) & 0x3f]!;
    if (has2) out += B64URL_ALPHABET[triple & 0x3f]!;
  }
  return out;
}

function decodeBase64Url(str: string): Uint8Array {
  if (str.length === 0 || str.length % 4 === 1) {
    throw new Error('Invalid base64url payload length');
  }
  const out = new Uint8Array(Math.floor((str.length * 3) / 4));
  let outPos = 0;
  let accum = 0;
  let bits = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code >= 128) {
      throw new Error('Invalid character in base64url payload');
    }
    const val = B64URL_DECODE[code]!;
    if (val < 0) {
      throw new Error('Invalid character in base64url payload');
    }
    accum = (accum << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[outPos++] = (accum >>> bits) & 0xff;
    }
  }
  return out.subarray(0, outPos);
}

// ─────────────────────────────────────────────────────────────────────────────
// Compact Deterministic Wire Format (Preserves Exact FoldorioDocument Schema)
// ─────────────────────────────────────────────────────────────────────────────

const WORLD_THEMES: readonly WorldThemeId[] = [
  'storybook-castle',
  'woodland-camp',
  'ocean-island',
  'space-station',
  'dino-valley',
  'coral-reef',
  'custom',
  'winter-village',
  'arctic-cove',
  'spring-garden',
  'autumn-meadow',
];

const STAGE_PRESET_IDS: readonly StagePresetId[] = ['classroom-1sheet', 'standard', 'custom'];

const OBJECT_ZONES: readonly PlacedObjectZone[] = [
  'backdrop-spine',
  'mid-stage',
  'foreground',
  'mounted-child',
];

const PARENT_SURFACES: readonly ParentMountSurface[] = [
  'stage-back-hinge',
  'stage-front-hinge',
  'vfold-front-hinge',
  'vfold-back-hinge',
];

const COLOR_ROLE_PAIRS: readonly (readonly [ColorRole, string])[] = [
  ['accent', 'a'],
  ['foliage', 'f'],
  ['primary', 'p'],
  ['roof', 'r'],
  ['secondary', 's'],
  ['trim', 't'],
];

const DEFAULT_FLOOR_COLOR = '#f4efe2';
const DEFAULT_BACKDROP_COLOR = '#e6f0f4';
const DEFAULT_OUTER_COVER_COLOR = '#e8dcc8';

function roundScale(v: number): number {
  const r = Math.round(v * 1000) / 1000;
  return Object.is(r, -0) ? 0 : r;
}

function packPalette(colors: PaletteOverride | undefined): Record<string, string> | undefined {
  if (!colors) return undefined;
  const out: Record<string, string> = {};
  let count = 0;
  for (const [role, shortKey] of COLOR_ROLE_PAIRS) {
    const v = colors[role];
    if (v !== undefined) {
      out[shortKey] = v;
      count++;
    }
  }
  return count > 0 ? out : undefined;
}

function unpackPalette(raw: unknown): PaletteOverride | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const rec = raw as Record<string, unknown>;
  const out: Partial<Record<ColorRole, string>> = {};
  let count = 0;
  for (const [role, shortKey] of COLOR_ROLE_PAIRS) {
    const v = rec[shortKey] ?? rec[role];
    if (typeof v === 'string') {
      out[role] = v;
      count++;
    }
  }
  return count > 0 ? out : undefined;
}

function packOverrides(
  ov: CraftProMechanismOverrides | undefined,
): Record<string, unknown> | undefined {
  if (!ov) return undefined;
  const out: Record<string, unknown> = {};
  if (ov.widthMm !== undefined) out.w = roundMm(ov.widthMm);
  if (ov.frontOffsetMm !== undefined) out.fo = roundMm(ov.frontOffsetMm);
  if (ov.backOffsetMm !== undefined) out.bo = roundMm(ov.backOffsetMm);
  if (ov.riserLengthMm !== undefined) out.rl = roundMm(ov.riserLengthMm);
  if (ov.deckLengthMm !== undefined) out.dl = roundMm(ov.deckLengthMm);
  if (ov.frontAngleDeg !== undefined) out.fa = roundDeg(ov.frontAngleDeg);
  if (ov.backAngleDeg !== undefined) out.ba = roundDeg(ov.backAngleDeg);
  if (ov.frontWingAngleDeg !== undefined) out.fw = roundDeg(ov.frontWingAngleDeg);
  if (ov.backWingAngleDeg !== undefined) out.bw = roundDeg(ov.backWingAngleDeg);
  if (ov.ridgeLengthMm !== undefined) out.rg = roundMm(ov.ridgeLengthMm);
  if (ov.tabPlacement !== undefined) out.tp = ov.tabPlacement === 'outward' ? 1 : 0;
  return Object.keys(out).length > 0 ? out : undefined;
}

function unpackOverrides(raw: unknown): CraftProMechanismOverrides | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const rec = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  if (typeof rec.w === 'number') out.widthMm = rec.w;
  if (typeof rec.fo === 'number') out.frontOffsetMm = rec.fo;
  if (typeof rec.bo === 'number') out.backOffsetMm = rec.bo;
  if (typeof rec.rl === 'number') out.riserLengthMm = rec.rl;
  if (typeof rec.dl === 'number') out.deckLengthMm = rec.dl;
  if (typeof rec.fa === 'number') out.frontAngleDeg = rec.fa;
  if (typeof rec.ba === 'number') out.backAngleDeg = rec.ba;
  if (typeof rec.fw === 'number') out.frontWingAngleDeg = rec.fw;
  if (typeof rec.bw === 'number') out.backWingAngleDeg = rec.bw;
  if (typeof rec.rg === 'number') out.ridgeLengthMm = rec.rg;
  if (rec.tp === 1 || rec.tp === 'outward') out.tabPlacement = 'outward';
  else if (rec.tp === 0 || rec.tp === 'inward') out.tabPlacement = 'inward';
  return Object.keys(out).length > 0 ? (out as CraftProMechanismOverrides) : undefined;
}

function flattenPoints(pts: readonly Vec2[]): number[] {
  const flat: number[] = new Array<number>(pts.length * 2);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]!;
    flat[i * 2] = roundMm(p.x);
    flat[i * 2 + 1] = roundMm(p.y);
  }
  return flat;
}

function unflattenPoints(flat: unknown): Vec2[] {
  if (!Array.isArray(flat) || flat.length < 4 || flat.length % 2 !== 0) {
    throw new Error('Invalid packed coordinate list');
  }
  const pts: Vec2[] = [];
  for (let i = 0; i < flat.length; i += 2) {
    const x = flat[i];
    const y = flat[i + 1];
    if (typeof x !== 'number' || typeof y !== 'number') {
      throw new Error('Non-numeric coordinate in packed points');
    }
    pts.push({ x, y });
  }
  return pts;
}

function packStage(stage: StageConfig): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const presetIdx = STAGE_PRESET_IDS.indexOf(stage.preset);
  if (presetIdx !== 0) out.p = presetIdx;

  const ref = stage.preset !== 'custom' ? STAGE_PRESETS[stage.preset] : null;
  if (!ref || Math.abs(stage.widthMm - ref.widthMm) > 1e-6) out.w = roundMm(stage.widthMm);
  if (!ref || Math.abs(stage.heightMm - ref.heightMm) > 1e-6) out.h = roundMm(stage.heightMm);
  if (!ref || Math.abs(stage.edgeMarginMm - ref.edgeMarginMm) > 1e-6) {
    out.em = roundMm(stage.edgeMarginMm);
  }
  if (stage.paperStockId === 'cardstock-250') out.ps = 1;
  else if (stage.paperStockId === 'office-80') out.ps = 2;
  if (stage.floorColor !== DEFAULT_FLOOR_COLOR) out.fc = stage.floorColor;
  if (stage.backdropColor !== DEFAULT_BACKDROP_COLOR) out.bc = stage.backdropColor;
  if (stage.outerCoverColor !== DEFAULT_OUTER_COVER_COLOR) out.oc = stage.outerCoverColor;
  return out;
}

function unpackStage(raw: unknown): StageConfig {
  const rec = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const presetIdx = typeof rec.p === 'number' ? rec.p : 0;
  const preset: StagePresetId = STAGE_PRESET_IDS[presetIdx] ?? 'classroom-1sheet';
  const ref = preset !== 'custom' ? STAGE_PRESETS[preset] : STAGE_PRESETS['classroom-1sheet'];
  return {
    preset,
    widthMm: typeof rec.w === 'number' ? rec.w : ref.widthMm,
    heightMm: typeof rec.h === 'number' ? rec.h : ref.heightMm,
    paperStockId:
      rec.ps === 1 ? 'cardstock-250' : rec.ps === 2 ? 'office-80' : 'school-160',
    edgeMarginMm: typeof rec.em === 'number' ? rec.em : ref.edgeMarginMm,
    floorColor: typeof rec.fc === 'string' ? rec.fc : DEFAULT_FLOOR_COLOR,
    backdropColor: typeof rec.bc === 'string' ? rec.bc : DEFAULT_BACKDROP_COLOR,
    outerCoverColor: typeof rec.oc === 'string' ? rec.oc : DEFAULT_OUTER_COVER_COLOR,
  };
}

function packPrint(print: PrintOptions): Record<string, unknown> | undefined {
  const out: Record<string, unknown> = {};
  if (print.pageSize !== 'A4') out.ps = 1;
  if (print.colorMode !== 'color') out.cm = 1;
  if (Math.abs(print.marginMm - SCISSORS_SAFE_CONSTANTS.DEFAULT_MARGIN_MM) > 1e-6) {
    out.m = roundMm(print.marginMm);
  }
  if (!print.includeCalibrationRuler) out.cr = 0;
  if (!print.includeGlueOrderStrip) out.gs = 0;
  if (print.foldGuideStyle === 'margin-ticks') out.fg = 1;
  else if (print.foldGuideStyle === 'clean') out.fg = 2;
  if (print.cricutSvgEnabled) out.cs = 1;
  if (print.locale !== 'en') out.l = 1;
  return Object.keys(out).length > 0 ? out : undefined;
}

function unpackPrint(raw: unknown): PrintOptions {
  const rec = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    pageSize: rec.ps === 1 ? 'LETTER' : 'A4',
    colorMode: rec.cm === 1 ? 'coloring-page' : 'color',
    marginMm: typeof rec.m === 'number' ? rec.m : SCISSORS_SAFE_CONSTANTS.DEFAULT_MARGIN_MM,
    includeCalibrationRuler: rec.cr !== 0,
    includeGlueOrderStrip: rec.gs !== 0,
    foldGuideStyle:
      rec.fg === 2 || rec.fg === 'clean'
        ? 'clean'
        : rec.fg === 1 || rec.fg === 'margin-ticks'
          ? 'margin-ticks'
          : 'on-piece',
    cricutSvgEnabled: rec.cs === 1,
    locale: rec.l === 1 ? 'de' : 'en',
  };
}

function packDepthSlot(ds: PlacedObject['depthSlot']): string | number {
  if (ds === 'near') return 'n';
  if (ds === 'mid') return 'm';
  if (ds === 'far') return 'f';
  return roundMm(ds);
}

function unpackDepthSlot(raw: unknown): PlacedObject['depthSlot'] {
  if (raw === 'n' || raw === 'near') return 'near';
  if (raw === 'm' || raw === 'mid') return 'mid';
  if (raw === 'f' || raw === 'far') return 'far';
  if (typeof raw === 'number') return raw;
  return 'mid';
}

function packDocumentToWire(
  doc: FoldorioDocument,
  stripRasterAssets: boolean,
): {
  readonly wire: Record<string, unknown>;
  readonly hasRasterAssets: boolean;
  readonly strippedAssetCount: number;
} {
  let hasRasterAssets = false;
  let strippedAssetCount = 0;

  const wire: Record<string, unknown> = {
    v: FOLDORIO_SCHEMA_VERSION,
    i: doc.id,
    t: doc.title,
  };
  if (doc.titleDe !== undefined) wire.td = doc.titleDe;

  const themeIdx = WORLD_THEMES.indexOf(doc.worldThemeId);
  wire.w = themeIdx >= 0 ? themeIdx : doc.worldThemeId;

  if (Math.abs(doc.defaultAngleDeg - 90) > 1e-6) {
    wire.a = roundDeg(doc.defaultAngleDeg);
  }

  const stageWire = packStage(doc.stage);
  if (Object.keys(stageWire).length > 0) wire.s = stageWire;

  if (doc.objects.length > 0) {
    wire.o = doc.objects.map((obj) => {
      const o: Record<string, unknown> = {
        i: obj.id,
        r: obj.recipeId,
        z: OBJECT_ZONES.indexOf(obj.zone),
        x: roundMm(obj.xMm),
        d: packDepthSlot(obj.depthSlot),
      };
      if (obj.source === 'custom') o.sr = 1;
      if (Math.abs(obj.scale - 1) > 1e-6) o.sc = roundScale(obj.scale);
      if (obj.scaleX !== undefined && Math.abs(obj.scaleX - obj.scale) > 1e-4) {
        o.sx = roundScale(obj.scaleX);
      }
      if (obj.scaleY !== undefined && Math.abs(obj.scaleY - obj.scale) > 1e-4) {
        o.sy = roundScale(obj.scaleY);
      }
      if (obj.flipX) o.fx = 1;
      const cc = packPalette(obj.customColors);
      if (cc) o.cc = cc;
      if (obj.parentObjectId !== undefined) o.pi = obj.parentObjectId;
      if (obj.parentSurface !== undefined) o.ps = PARENT_SURFACES.indexOf(obj.parentSurface);
      if (obj.bridgeAnchorIds !== undefined) o.ba = [obj.bridgeAnchorIds[0], obj.bridgeAnchorIds[1]];
      const mo = packOverrides(obj.mechanismOverrides);
      if (mo) o.mo = mo;
      return o;
    });
  }

  if (doc.standees.length > 0) {
    wire.st = doc.standees.map((st) => {
      const s: Record<string, unknown> = {
        i: st.id,
        r: st.recipeId,
        x: roundMm(st.stagePosMm.x),
        z: roundMm(st.stagePosMm.z),
      };
      if (st.source === 'custom') s.sr = 1;
      if (Math.abs(st.yawDeg) > 1e-6) s.y = roundDeg(st.yawDeg);
      if (Math.abs(st.scale - 1) > 1e-6) s.sc = roundScale(st.scale);
      const cc = packPalette(st.customColors);
      if (cc) s.cc = cc;
      if (
        st.backgroundColor !== undefined &&
        st.backgroundColor.trim().length > 0 &&
        st.backgroundColor.trim().toLowerCase() !== DEFAULT_STANDEE_BACKGROUND_COLOR.toLowerCase()
      ) {
        s.bg = st.backgroundColor.trim();
      }
      return s;
    });
  }

  if (doc.decals.length > 0) {
    wire.dc = doc.decals.map((dec) => {
      const d: Record<string, unknown> = {
        i: dec.id,
        r: dec.recipeId,
        x: roundMm(dec.posMm.x),
        y: roundMm(dec.posMm.y),
      };
      if (dec.target === 'stage-backdrop') d.tg = 1;
      if (Math.abs(dec.rotationDeg) > 1e-6) d.rt = roundDeg(dec.rotationDeg);
      if (Math.abs(dec.scale - 1) > 1e-6) d.sc = roundScale(dec.scale);
      const cc = packPalette(dec.customColors);
      if (cc) d.cc = cc;
      return d;
    });
  }

  if (doc.customAssets && doc.customAssets.length > 0) {
    wire.ca = doc.customAssets.map((asset) => {
      const hasColorImg =
        typeof asset.colorImageDataUrl === 'string' && asset.colorImageDataUrl.length > 0;
      const hasBwImg =
        typeof asset.bwOutlineDataUrl === 'string' && asset.bwOutlineDataUrl.length > 0;
      if (hasColorImg || hasBwImg) {
        hasRasterAssets = true;
        if (stripRasterAssets) {
          strippedAssetCount++;
        }
      }

      const a: Record<string, unknown> = {
        i: asset.id,
        n: asset.name,
        k: asset.kind === 'image' ? 1 : 0,
        tp: asset.targetPrimitive === 'parallel-stage' ? 1 : 0,
        w: roundMm(asset.widthMm),
        h: roundMm(asset.heightMm),
        ol: flattenPoints(asset.outlineMm),
      };
      if (asset.nameDe !== undefined) a.nd = asset.nameDe;
      if (asset.depthMm !== undefined) a.dp = roundMm(asset.depthMm);
      if (asset.topBridgeWidthMm !== undefined) a.tb = roundMm(asset.topBridgeWidthMm);
      if (!stripRasterAssets && hasColorImg) a.ci = asset.colorImageDataUrl;
      if (!stripRasterAssets && hasBwImg) a.bi = asset.bwOutlineDataUrl;
      if (asset.vectorStrokes && asset.vectorStrokes.length > 0) {
        a.vs = asset.vectorStrokes.map((st) => {
          const entry: unknown[] = [flattenPoints(st.points), st.color, roundMm(st.widthMm)];
          if (st.closed || st.fill !== undefined) {
            entry.push(st.closed ? 1 : 0);
            if (st.fill !== undefined) entry.push(st.fill);
          }
          return entry;
        });
      }
      return a;
    });
  }

  if (doc.caption !== undefined) {
    const cp: Record<string, unknown> = {
      t: doc.caption.title,
    };
    if (doc.caption.titleDe !== undefined) cp.td = doc.caption.titleDe;
    if (doc.caption.author !== undefined) cp.a = doc.caption.author;
    if (doc.caption.authorDe !== undefined) cp.ad = doc.caption.authorDe;
    if (doc.caption.placement === 'backdrop-header') cp.p = 1;
    if (doc.caption.style === 'minimal') cp.s = 1;
    if (doc.caption.color !== undefined) cp.c = doc.caption.color;
    if (doc.caption.xMm !== undefined && Math.abs(doc.caption.xMm) > 1e-6) {
      cp.x = roundMm(doc.caption.xMm);
    }
    if (doc.caption.yMm !== undefined) {
      cp.y = roundMm(doc.caption.yMm);
    }
    if (doc.caption.widthMm !== undefined) {
      cp.w = roundMm(doc.caption.widthMm);
    }
    if (doc.caption.heightMm !== undefined) {
      cp.h = roundMm(doc.caption.heightMm);
    }
    if (
      doc.caption.fontSizePt !== undefined &&
      Math.abs(doc.caption.fontSizePt - DEFAULT_CAPTION_FONT_SIZE_PT) > 1e-6
    ) {
      cp.fs = roundMm(doc.caption.fontSizePt);
    }
    wire.cp = cp;
  }

  const pr = packPrint(doc.print);
  if (pr) wire.pr = pr;

  if (stripRasterAssets && strippedAssetCount > 0) {
    wire.rs = 1;
  }

  return { wire, hasRasterAssets, strippedAssetCount };
}

function unpackWireToDocument(raw: unknown): {
  readonly document: FoldorioDocument;
  readonly rasterAssetsStripped: boolean;
} {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('Decoded share payload is not an object');
  }
  const rec = raw as Record<string, unknown>;

  // Fallback: if payload is already a full FoldorioDocument (e.g. schemaVersion: 1)
  if (rec.schemaVersion === FOLDORIO_SCHEMA_VERSION && rec.v === undefined) {
    return {
      document: rec as unknown as FoldorioDocument,
      rasterAssetsStripped: false,
    };
  }

  if (rec.v !== FOLDORIO_SCHEMA_VERSION) {
    throw new Error(`Unsupported Foldorio share wire version: ${String(rec.v)}`);
  }

  const worldThemeId: WorldThemeId =
    typeof rec.w === 'number'
      ? (WORLD_THEMES[rec.w] ?? 'custom')
      : typeof rec.w === 'string'
        ? (rec.w as WorldThemeId)
        : 'custom';

  const objects: PlacedObject[] = Array.isArray(rec.o)
    ? rec.o.map((item) => {
        const o = item as Record<string, unknown>;
        const zone =
          typeof o.z === 'number' ? (OBJECT_ZONES[o.z] ?? 'mid-stage') : (o.z as PlacedObjectZone);
        const cc = unpackPalette(o.cc);
        const mo = unpackOverrides(o.mo);
        const parentSurface =
          typeof o.ps === 'number' ? PARENT_SURFACES[o.ps] : (o.ps as ParentMountSurface | undefined);
        const bridgeAnchorIds =
          Array.isArray(o.ba) && o.ba.length === 2
            ? ([String(o.ba[0]), String(o.ba[1])] as readonly [string, string])
            : undefined;
        return {
          id: String(o.i ?? ''),
          ...(o.sr === 1 ? { source: 'custom' as const } : {}),
          recipeId: String(o.r ?? ''),
          zone,
          xMm: Number(o.x ?? 0),
          depthSlot: unpackDepthSlot(o.d),
          scale: typeof o.sc === 'number' ? o.sc : 1,
          ...(typeof o.sx === 'number' ? { scaleX: o.sx } : {}),
          ...(typeof o.sy === 'number' ? { scaleY: o.sy } : {}),
          ...(o.fx === 1 ? { flipX: true } : {}),
          ...(cc ? { customColors: cc } : {}),
          ...(typeof o.pi === 'string' ? { parentObjectId: o.pi } : {}),
          ...(parentSurface ? { parentSurface } : {}),
          ...(bridgeAnchorIds ? { bridgeAnchorIds } : {}),
          ...(mo ? { mechanismOverrides: mo } : {}),
        };
      })
    : [];

  const standees: StandeeCharacter[] = Array.isArray(rec.st)
    ? rec.st.map((item) => {
        const s = item as Record<string, unknown>;
        const cc = unpackPalette(s.cc);
        return {
          id: String(s.i ?? ''),
          ...(s.sr === 1 ? { source: 'custom' as const } : {}),
          recipeId: String(s.r ?? ''),
          baseKind: 'a-frame' as const,
          stagePosMm: { x: Number(s.x ?? 0), z: Number(s.z ?? 0) },
          yawDeg: typeof s.y === 'number' ? s.y : 0,
          scale: typeof s.sc === 'number' ? s.sc : 1,
          ...(cc ? { customColors: cc } : {}),
          ...(typeof s.bg === 'string' && s.bg.trim().length > 0 ? { backgroundColor: s.bg } : {}),
        };
      })
    : [];

  const decals: SurfaceDecal[] = Array.isArray(rec.dc)
    ? rec.dc.map((item) => {
        const d = item as Record<string, unknown>;
        const cc = unpackPalette(d.cc);
        return {
          id: String(d.i ?? ''),
          recipeId: String(d.r ?? ''),
          target: d.tg === 1 ? ('stage-backdrop' as const) : ('stage-floor' as const),
          posMm: { x: Number(d.x ?? 0), y: Number(d.y ?? 0) },
          rotationDeg: typeof d.rt === 'number' ? d.rt : 0,
          scale: typeof d.sc === 'number' ? d.sc : 1,
          ...(cc ? { customColors: cc } : {}),
        };
      })
    : [];

  const customAssets: CustomAssetSpec[] | undefined = Array.isArray(rec.ca)
    ? rec.ca.map((item) => {
        const a = item as Record<string, unknown>;
        const vectorStrokes: CustomVectorStroke[] | undefined = Array.isArray(a.vs)
          ? a.vs.map((entry) => {
              const arr = entry as unknown[];
              return {
                points: unflattenPoints(arr[0]),
                color: String(arr[1] ?? '#222222'),
                widthMm: Number(arr[2] ?? 0.8),
                ...(arr[3] === 1 ? { closed: true } : {}),
                ...(typeof arr[4] === 'string' ? { fill: arr[4] } : {}),
              };
            })
          : undefined;
        return {
          id: String(a.i ?? ''),
          name: String(a.n ?? ''),
          ...(typeof a.nd === 'string' ? { nameDe: a.nd } : {}),
          kind: a.k === 1 ? ('image' as const) : ('drawing' as const),
          targetPrimitive: a.tp === 1 ? ('parallel-stage' as const) : ('standee' as const),
          outlineMm: unflattenPoints(a.ol),
          widthMm: Number(a.w ?? 20),
          heightMm: Number(a.h ?? 20),
          ...(typeof a.dp === 'number' ? { depthMm: a.dp } : {}),
          ...(typeof a.tb === 'number' ? { topBridgeWidthMm: a.tb } : {}),
          ...(typeof a.ci === 'string' ? { colorImageDataUrl: a.ci } : {}),
          ...(typeof a.bi === 'string' ? { bwOutlineDataUrl: a.bi } : {}),
          ...(vectorStrokes ? { vectorStrokes } : {}),
        };
      })
    : undefined;

  let caption: SceneCaption | undefined;
  if (typeof rec.cp === 'object' && rec.cp !== null && !Array.isArray(rec.cp)) {
    const cp = rec.cp as Record<string, unknown>;
    caption = {
      title: String(cp.t ?? ''),
      ...(typeof cp.td === 'string' ? { titleDe: cp.td } : {}),
      ...(typeof cp.a === 'string' ? { author: cp.a } : {}),
      ...(typeof cp.ad === 'string' ? { authorDe: cp.ad } : {}),
      placement: cp.p === 1 ? 'backdrop-header' : 'front-apron',
      style: cp.s === 1 ? 'minimal' : 'ribbon',
      ...(typeof cp.c === 'string' ? { color: cp.c } : {}),
      ...(typeof cp.x === 'number' ? { xMm: cp.x } : {}),
      ...(typeof cp.y === 'number' ? { yMm: cp.y } : {}),
      ...(typeof cp.w === 'number' ? { widthMm: cp.w } : {}),
      ...(typeof cp.h === 'number' ? { heightMm: cp.h } : {}),
      ...(typeof cp.fs === 'number' ? { fontSizePt: cp.fs } : {}),
    };
  }

  const doc: FoldorioDocument = {
    schemaVersion: FOLDORIO_SCHEMA_VERSION,
    id: String(rec.i ?? ''),
    title: String(rec.t ?? ''),
    ...(typeof rec.td === 'string' ? { titleDe: rec.td } : {}),
    worldThemeId,
    defaultAngleDeg: typeof rec.a === 'number' ? rec.a : 90,
    stage: unpackStage(rec.s),
    objects,
    standees,
    decals,
    ...(customAssets && customAssets.length > 0 ? { customAssets } : {}),
    ...(caption ? { caption } : {}),
    print: unpackPrint(rec.pr),
  };

  return {
    document: doc,
    rasterAssetsStripped: rec.rs === 1,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Public Share Hash API
// ─────────────────────────────────────────────────────────────────────────────

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;

/**
 * Extracts a valid `#s=<base64url>` share hash from a full URL, hash fragment, or `s=...` string.
 * Returns `null` if no valid `#s=` payload is present.
 */
export function extractShareHashFromUrl(hashOrUrl: string): string | null {
  const trimmed = hashOrUrl.trim();
  if (trimmed.length === 0) return null;

  let payload: string | null = null;
  const hashIdx = trimmed.indexOf(SHARE_HASH_PREFIX);
  if (hashIdx >= 0) {
    payload = trimmed.slice(hashIdx + SHARE_HASH_PREFIX.length);
  } else if (trimmed.startsWith('s=')) {
    payload = trimmed.slice(2);
  } else {
    return null;
  }

  // Stop before any whitespace or trailing hash fragment
  const stopIdx = payload.search(/[\s#&?]/);
  if (stopIdx >= 0) {
    payload = payload.slice(0, stopIdx);
  }

  if (payload.length === 0 || !BASE64URL_RE.test(payload)) {
    return null;
  }
  return `${SHARE_HASH_PREFIX}${payload}`;
}

/**
 * Compacts, RFC-1951 deflates, and base64url-encodes a `FoldorioDocument` into a deterministic
 * zero-server `#s=...` URL hash with QR capacity diagnostics and optional raster-asset stripping.
 */
export function encodeSceneToShareHash(
  doc: FoldorioDocument,
  options: SceneShareEncodeOptions = {},
): SceneShareEncodeResult {
  const stripRaster = Boolean(options.stripRasterAssets);
  const ecLevel = options.ecLevel ?? 'L';
  const baseUrl = options.baseUrl ?? '';

  const { wire, hasRasterAssets, strippedAssetCount } = packDocumentToWire(doc, stripRaster);
  const rawJson = JSON.stringify(wire);
  const rawBytesArr = utf8Encode(rawJson);
  const compressed = deflateRaw(rawBytesArr);
  const payload = encodeBase64Url(compressed);
  const hash = `${SHARE_HASH_PREFIX}${payload}`;

  const totalUrlBytes = utf8Encode(`${baseUrl}${hash}`).length;
  const qrMaxBytes = getQrMaxBytes(ecLevel);

  return {
    hash,
    payload,
    rawBytes: rawBytesArr.length,
    compressedBytes: compressed.length,
    totalUrlBytes,
    qrMaxBytes,
    qrFits: totalUrlBytes <= qrMaxBytes,
    hasRasterAssets,
    strippedRasterAssets: stripRaster && strippedAssetCount > 0,
    strippedAssetCount,
  };
}

/**
 * Decodes, inflates, expands, and strictly validates a `#s=...` share hash or full share URL
 * back into a `FoldorioDocument`.
 */
export function decodeSceneFromShareHash(hashOrUrl: string): SceneShareDecodeResult {
  const extracted = extractShareHashFromUrl(hashOrUrl);
  if (!extracted) {
    throw new Error('No valid Foldorio share hash (#s=...) found in input.');
  }

  const payload = extracted.slice(SHARE_HASH_PREFIX.length);
  const compressed = decodeBase64Url(payload);
  const raw = inflateRaw(compressed);
  const jsonText = utf8Decode(raw);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `Invalid JSON in decoded share payload: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  const { document, rasterAssetsStripped } = unpackWireToDocument(parsed);
  const check = validateDocumentSchema(document);
  if (!check.valid) {
    throw new Error(`Decoded share scene failed validation:\n- ${check.errors.join('\n- ')}`);
  }

  return {
    document,
    compressedBytes: compressed.length,
    rawBytes: raw.length,
    rasterAssetsStripped,
  };
}
