import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import type { CustomAssetSpec, FoldorioDocument, Polygon2D } from '../../src/core/types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../../src/core/types.ts';
import { smoothContourToScissorsSafe } from '../../src/core/custom/index.ts';
import { encodeBase64 } from '../../src/core/export/imageCodec.ts';
import { compileScene } from '../../src/core/snap/index.ts';
import {
  SHARE_HASH_PREFIX,
  decodeSceneFromShareHash,
  deflateRaw,
  encodeSceneToShareHash,
  extractShareHashFromUrl,
  generateQrMatrix,
  inflateRaw,
  renderQrSvg,
} from '../../src/core/share/index.ts';
import { TEST_CATALOG, createSamplePlaysetDocument } from './fixtures.ts';
import { STARTER_SCENES } from '../../src/catalog/index.ts';

function makeSampleDocument(opts?: {
  readonly title?: string;
  readonly titleDe?: string;
}): FoldorioDocument {
  const base = createSamplePlaysetDocument();
  return {
    ...base,
    ...(opts?.title ? { title: opts.title } : {}),
    ...(opts?.titleDe ? { titleDe: opts.titleDe } : {}),
  };
}

function toBytes(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function makeFakePngDataUrl(byteCount: number): string {
  const bytes = new Uint8Array(byteCount);
  // Minimal PNG signature + deterministic varied payload (incompressible-ish)
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < sig.length && i < bytes.length; i++) bytes[i] = sig[i]!;
  let seed = 0x12345678;
  for (let i = sig.length; i < bytes.length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    bytes[i] = (seed >>> 24) & 0xff;
  }
  return `data:image/png;base64,${encodeBase64(bytes)}`;
}

describe('Pure-TS RFC-1951 Raw Deflate & Inflate (Wave 3)', () => {
  it('round-trips empty, tiny, repetitive JSON, and incompressible random buffers', () => {
    const randomBuf = new Uint8Array(512);
    let seed = 42;
    for (let i = 0; i < randomBuf.length; i++) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      randomBuf[i] = (seed >>> 16) & 0xff;
    }

    const cases: Uint8Array[] = [
      new Uint8Array(0),
      toBytes('a'),
      toBytes('hello foldorio'),
      toBytes('Foldorio pop-up castle! '.repeat(40)),
      toBytes(JSON.stringify(makeSampleDocument())),
      randomBuf,
    ];

    for (const input of cases) {
      const compressed = deflateRaw(input);
      const restored = inflateRaw(compressed);
      expect(restored).toEqual(input);

      // Cross-check 100% RFC-1951 compliance against Node's native zlib!
      const zlibRestored = new Uint8Array(inflateRawSync(compressed));
      expect(zlibRestored).toEqual(input);
    }

    // Verify genuine LZ77 + Huffman compression on JSON document
    const docBytes = toBytes(JSON.stringify(makeSampleDocument()));
    const docCompressed = deflateRaw(docBytes);
    expect(docCompressed.length).toBeLessThan(docBytes.length * 0.55);
  });

  it('inflates RFC-1951 streams produced by external zlib (stored, fixed, and dynamic blocks)', () => {
    const texts = [
      '',
      'short',
      '{"id":"scene-1","title":"Märchenburg","objects":[1,2,3,4,5]}'.repeat(12),
      'ABCDEFGHIJKLMN'.repeat(100),
    ];

    for (const text of texts) {
      const raw = toBytes(text);
      for (const level of [0, 1, 6, 9] as const) {
        const external = new Uint8Array(deflateRawSync(raw, { level }));
        const decoded = inflateRaw(external);
        expect(decoded).toEqual(raw);
      }
    }

    expect(() => inflateRaw(new Uint8Array(0))).toThrow();
  });
});

describe('Zero-Server URL-Hash Scene Codec (Wave 3)', () => {
  it('encodes & decodes a full 1-sheet starter scene well under QR capacity', () => {
    const doc = makeSampleDocument({ title: 'Storybook Castle', titleDe: 'Märchenburg' });
    const encoded = encodeSceneToShareHash(doc, {
      baseUrl: 'https://foldorio.app/',
      ecLevel: 'L',
    });

    expect(encoded.hash.startsWith(SHARE_HASH_PREFIX)).toBe(true);
    expect(encoded.payload).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(encoded.compressedBytes).toBeLessThan(450);
    expect(encoded.qrMaxBytes).toBe(SCISSORS_SAFE_CONSTANTS.SHARE_QR_MAX_BYTES_L);
    expect(encoded.qrFits).toBe(true);
    expect(encoded.hasRasterAssets).toBe(false);
    expect(encoded.strippedRasterAssets).toBe(false);
    expect(encoded.strippedAssetCount).toBe(0);

    // Deterministic encoding
    const encodedAgain = encodeSceneToShareHash(doc, {
      baseUrl: 'https://foldorio.app/',
      ecLevel: 'L',
    });
    expect(encodedAgain.hash).toBe(encoded.hash);

    // Round-trip from full URL
    const fullUrl = `https://foldorio.app/?lang=de${encoded.hash}`;
    expect(extractShareHashFromUrl(fullUrl)).toBe(encoded.hash);
    expect(extractShareHashFromUrl(encoded.hash)).toBe(encoded.hash);
    expect(extractShareHashFromUrl(encoded.hash.slice(1))).toBe(encoded.hash);
    expect(extractShareHashFromUrl('https://foldorio.app/')).toBeNull();
    expect(extractShareHashFromUrl('#s=invalid+chars!')).toBeNull();

    const decoded = decodeSceneFromShareHash(fullUrl);
    expect(decoded.rasterAssetsStripped).toBe(false);
    expect(decoded.compressedBytes).toBe(encoded.compressedBytes);
    expect(decoded.rawBytes).toBe(encoded.rawBytes);
    expect(decoded.document.id).toBe(doc.id);
    expect(decoded.document.title).toBe(doc.title);
    expect(decoded.document.titleDe).toBe(doc.titleDe);
    expect(decoded.document.worldThemeId).toBe(doc.worldThemeId);
    expect(decoded.document.objects).toHaveLength(doc.objects.length);
    expect(decoded.document.standees).toHaveLength(doc.standees.length);
    expect(decoded.document.decals).toHaveLength(doc.decals.length);
    expect(decoded.document.caption).toEqual(doc.caption);
    expect(decoded.document.stage).toEqual(doc.stage);
    expect(decoded.document.print).toEqual(doc.print);
  });

  it('preserves custom vector drawings and supports stripping large raster photo cutouts for QR', () => {
    const outline: Polygon2D = [
      { x: 0, y: 0 },
      { x: 28, y: 0 },
      { x: 26, y: 34 },
      { x: 2, y: 34 },
    ];
    const smooth = smoothContourToScissorsSafe(outline, {
      targetPrimitive: 'standee',
      widthMm: 28,
      heightMm: 34,
    });

    const vectorAsset: CustomAssetSpec = {
      id: 'asset-fox-draw',
      name: 'Painted Fox',
      nameDe: 'Gemalter Fuchs',
      kind: 'drawing',
      targetPrimitive: 'standee',
      outlineMm: smooth.outlineMm,
      widthMm: smooth.widthMm,
      heightMm: smooth.heightMm,
      topBridgeWidthMm: smooth.topBridgeWidthMm,
      vectorStrokes: [
        {
          points: [
            { x: 6, y: 6 },
            { x: 14, y: 24 },
            { x: 22, y: 6 },
          ],
          color: '#D46A3C',
          widthMm: 1.1,
          closed: true,
          fill: '#F2B582',
        },
      ],
    };

    const photoAsset: CustomAssetSpec = {
      id: 'asset-photo-hero',
      name: 'Photo Hero',
      kind: 'image',
      targetPrimitive: 'standee',
      outlineMm: smooth.outlineMm,
      widthMm: smooth.widthMm,
      heightMm: smooth.heightMm,
      topBridgeWidthMm: smooth.topBridgeWidthMm,
      colorImageDataUrl: makeFakePngDataUrl(900),
      bwOutlineDataUrl: makeFakePngDataUrl(700),
    };

    const base = makeSampleDocument();
    const docWithPhoto: FoldorioDocument = {
      ...base,
      customAssets: [vectorAsset, photoAsset],
      standees: [
        ...base.standees,
        {
          id: 'st-fox',
          source: 'custom',
          recipeId: vectorAsset.id,
          baseKind: 'a-frame',
          stagePosMm: { x: 0, z: 32 },
          yawDeg: 0,
          scale: 1,
        },
        {
          id: 'st-photo',
          source: 'custom',
          recipeId: photoAsset.id,
          baseKind: 'a-frame',
          stagePosMm: { x: 18, z: 42 },
          yawDeg: 15,
          scale: 0.95,
        },
      ],
    };

    // With large raster images included -> does not fit QR
    const withPhotos = encodeSceneToShareHash(docWithPhoto, { ecLevel: 'L' });
    expect(withPhotos.hasRasterAssets).toBe(true);
    expect(withPhotos.strippedRasterAssets).toBe(false);
    expect(withPhotos.qrFits).toBe(false);

    // With stripRasterAssets: true -> flips qrFits from false -> true!
    const stripped = encodeSceneToShareHash(docWithPhoto, {
      baseUrl: 'https://foldorio.app/',
      stripRasterAssets: true,
      ecLevel: 'L',
    });
    expect(stripped.hasRasterAssets).toBe(true);
    expect(stripped.strippedRasterAssets).toBe(true);
    expect(stripped.strippedAssetCount).toBe(1);
    expect(stripped.qrFits).toBe(true);

    // Decode stripped hash: raster URLs omitted, vector strokes & silhouettes intact & compilable!
    const decoded = decodeSceneFromShareHash(stripped.hash);
    expect(decoded.rasterAssetsStripped).toBe(true);
    expect(decoded.document.customAssets).toHaveLength(2);
    const decodedVec = decoded.document.customAssets!.find((a) => a.id === 'asset-fox-draw')!;
    expect(decodedVec.vectorStrokes).toHaveLength(1);
    expect(decodedVec.vectorStrokes![0]!.fill).toBe('#F2B582');

    const decodedPhoto = decoded.document.customAssets!.find((a) => a.id === 'asset-photo-hero')!;
    expect(decodedPhoto.colorImageDataUrl).toBeUndefined();
    expect(decodedPhoto.bwOutlineDataUrl).toBeUndefined();
    expect(decodedPhoto.outlineMm.length).toBeGreaterThanOrEqual(4);

    // Scene compiles cleanly even after raster stripping
    const compiled = compileScene(decoded.document, TEST_CATALOG);
    expect(compiled.standees.length).toBe(docWithPhoto.standees.length);

    expect(() => decodeSceneFromShareHash('#s=notValidDeflatePayload')).toThrow();
    expect(() => decodeSceneFromShareHash('https://foldorio.app/no-hash')).toThrow();
  });
});

describe('Pure-TS ISO/IEC 18004 QR Code Encoder & SVG Renderer (Wave 3)', () => {
  function assertFinderPattern(modules: readonly boolean[], size: number, topR: number, leftC: number): void {
    for (let dr = 0; dr < 7; dr++) {
      for (let dc = 0; dc < 7; dc++) {
        const maxDist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const expectedDark = maxDist !== 2;
        expect(modules[(topR + dr) * size + (leftC + dc)]).toBe(expectedDark);
      }
    }
  }

  function readFormatCopies(modules: readonly boolean[], size: number): [number, number] {
    let copy1 = 0;
    const setBit = (val: number, bitIdx: number, dark: boolean): number =>
      dark ? val | (1 << bitIdx) : val;

    for (let i = 0; i <= 5; i++) copy1 = setBit(copy1, i, modules[i * size + 8]!);
    copy1 = setBit(copy1, 6, modules[7 * size + 8]!);
    copy1 = setBit(copy1, 7, modules[8 * size + 8]!);
    copy1 = setBit(copy1, 8, modules[8 * size + 7]!);
    for (let i = 9; i < 15; i++) copy1 = setBit(copy1, i, modules[8 * size + (14 - i)]!);

    let copy2 = 0;
    for (let i = 0; i < 8; i++) copy2 = setBit(copy2, i, modules[8 * size + (size - 1 - i)]!);
    for (let i = 8; i < 15; i++) copy2 = setBit(copy2, i, modules[(size - 15 + i) * size + 8]!);

    return [copy1, copy2];
  }

  function readVersionBlocks(modules: readonly boolean[], size: number): [number, number] {
    let topRight = 0;
    let bottomLeft = 0;
    for (let i = 0; i < 18; i++) {
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      if (modules[b * size + a]) topRight |= 1 << i;
      if (modules[a * size + b]) bottomLeft |= 1 << i;
    }
    return [topRight, bottomLeft];
  }

  it('generates valid ISO/IEC 18004 matrices across Versions 1..20 for EC-L and EC-M', () => {
    // Representative payload lengths spanning V1, V2, V7, V10, V15, V20
    const samplesL: readonly [number, number][] = [
      [12, 1],
      [25, 2],
      [140, 7],
      [250, 10],
      [500, 15],
      [858, 20],
    ];

    for (const [len, expectedVersion] of samplesL) {
      const qr = generateQrMatrix('A'.repeat(len), 'L');
      expect(qr.version).toBe(expectedVersion);
      expect(qr.ecLevel).toBe('L');
      expect(qr.size).toBe(21 + 4 * (expectedVersion - 1));
      expect(qr.modules).toHaveLength(qr.size * qr.size);

      // 3 Finder patterns
      assertFinderPattern(qr.modules, qr.size, 0, 0);
      assertFinderPattern(qr.modules, qr.size, 0, qr.size - 7);
      assertFinderPattern(qr.modules, qr.size, qr.size - 7, 0);

      // Timing patterns on row 6 and col 6
      for (let i = 8; i < qr.size - 8; i++) {
        expect(qr.modules[6 * qr.size + i]).toBe(i % 2 === 0);
        expect(qr.modules[i * qr.size + 6]).toBe(i % 2 === 0);
      }

      // Always-dark module at (size - 8, 8)
      expect(qr.modules[(qr.size - 8) * qr.size + 8]).toBe(true);

      // Format info copies match identically
      const [fmt1, fmt2] = readFormatCopies(qr.modules, qr.size);
      expect(fmt1).toBe(fmt2);

      // Version info for V7+ matches official ISO/IEC 18004 Annex D bitstrings
      if (expectedVersion >= 7) {
        const [vTr, vBl] = readVersionBlocks(qr.modules, qr.size);
        expect(vTr).toBe(vBl);
        if (expectedVersion === 7) expect(vTr).toBe(0x07c94);
        if (expectedVersion === 20) expect(vTr).toBe(0x149a6);
      }
    }

    // EC-M boundary checks (max 666 bytes)
    const qrMMax = generateQrMatrix('M'.repeat(666), 'M');
    expect(qrMMax.version).toBe(20);
    expect(qrMMax.ecLevel).toBe('M');
    expect(qrMMax.size).toBe(97);

    expect(() => generateQrMatrix('X'.repeat(859), 'L')).toThrow();
    expect(() => generateQrMatrix('X'.repeat(667), 'M')).toThrow();
  });

  it('renders a minimal crisp self-contained QR SVG with quiet zone and accessibility attributes', () => {
    const doc = makeSampleDocument();
    const share = encodeSceneToShareHash(doc, { baseUrl: 'https://foldorio.app/' });
    const matrix = generateQrMatrix(`https://foldorio.app/${share.hash}`, 'L');

    const svg = renderQrSvg(matrix, {
      quietZoneModules: 4,
      sizePx: 240,
      darkColor: '#1A1E22',
      lightColor: '#FFFFFF',
      ariaLabel: 'Offline QR code for Storybook Castle',
    });

    const total = matrix.size + 8;
    expect(svg.startsWith('<svg ')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(svg).toContain(`viewBox="0 0 ${total} ${total}"`);
    expect(svg).toContain('width="240" height="240"');
    expect(svg).toContain('shape-rendering="crispEdges"');
    expect(svg).toContain('role="img"');
    expect(svg).toContain('aria-label="Offline QR code for Storybook Castle"');
    expect(svg).toContain('<rect width="');
    expect(svg).toContain('<path d="M');
    expect(svg).toContain('fill="#1A1E22"');
  });

  it('compresses and round-trips ALL 6 real catalog starter scenes into QR-ready offline URLs', () => {
    expect(STARTER_SCENES.length).toBeGreaterThanOrEqual(6);
    for (const starter of STARTER_SCENES) {
      const encoded = encodeSceneToShareHash(starter, {
        baseUrl: 'https://foldorio.app/',
        ecLevel: 'L',
      });
      expect(encoded.compressedBytes, `${starter.id} compressedBytes`).toBeLessThan(450);
      expect(encoded.qrFits, `${starter.id} must fit QR EC-L`).toBe(true);

      const qr = generateQrMatrix(`https://foldorio.app/${encoded.hash}`, 'L');
      expect(qr.version).toBeLessThanOrEqual(16);

      const decoded = decodeSceneFromShareHash(`https://foldorio.app/${encoded.hash}`);
      expect(decoded.document.id).toBe(starter.id);
      expect(decoded.document.worldThemeId).toBe(starter.worldThemeId);
      expect(decoded.document.objects).toHaveLength(starter.objects.length);
      expect(decoded.document.standees).toHaveLength(starter.standees.length);
      expect(decoded.document.decals).toHaveLength(starter.decals.length);
      expect(decoded.document.caption).toEqual(starter.caption);
    }
  });

  it('round-trips StandeeCharacter.backgroundColor (bg) and free SceneCaption fields (x, y, w, h, fs) with 0-byte legacy overhead', () => {
    const base = createSamplePlaysetDocument();
    const legacyEncoded = encodeSceneToShareHash(base);

    // Explicitly passing default backgroundColor (#FAF5E8) & default caption xMm=0, fontSizePt=11.5 adds 0 wire bytes
    const withDefaults: FoldorioDocument = {
      ...base,
      standees: base.standees.map((st) => ({ ...st, backgroundColor: '#faf5e8' })),
      caption: { ...base.caption!, xMm: 0, fontSizePt: 11.5 },
    };
    const defaultsEncoded = encodeSceneToShareHash(withDefaults);
    expect(defaultsEncoded.rawBytes).toBe(legacyEncoded.rawBytes);
    expect(defaultsEncoded.hash).toBe(legacyEncoded.hash);

    // Custom standee backgroundColor & free-placed caption fields round-trip accurately
    const customDoc: FoldorioDocument = {
      ...base,
      standees: base.standees.map((st, idx) =>
        idx === 0 ? { ...st, backgroundColor: '#E5DDF4' } : st,
      ),
      caption: {
        ...base.caption!,
        placement: 'backdrop-header',
        xMm: -22.5,
        yMm: 44.25,
        widthMm: 108,
        heightMm: 20,
        fontSizePt: 16.5,
      },
    };
    const encoded = encodeSceneToShareHash(customDoc);
    expect(encoded.qrFits).toBe(true);
    const decoded = decodeSceneFromShareHash(encoded.hash);
    expect(decoded.document.standees[0]!.backgroundColor).toBe('#E5DDF4');
    expect(decoded.document.standees[1]!.backgroundColor).toBeUndefined();
    expect(decoded.document.caption).toEqual(customDoc.caption);
  });

  it('round-trips office-80 (80 gsm home printer paper) via compact ps:2 encoding', () => {
    const base = createSamplePlaysetDocument();
    const doc80: FoldorioDocument = {
      ...base,
      stage: { ...base.stage, paperStockId: 'office-80' },
    };
    const encoded = encodeSceneToShareHash(doc80);
    expect(encoded.qrFits).toBe(true);
    const decoded = decodeSceneFromShareHash(encoded.hash);
    expect(decoded.document.stage.paperStockId).toBe('office-80');
  });
});
