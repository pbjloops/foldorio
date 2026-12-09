/**
 * Pure TypeScript ISO/IEC 18004 QR Code Encoder (Versions 1..20, Byte Mode, EC 'L' & 'M')
 * & Minimal Merged-Run SVG Renderer (MIT License).
 * Zero Node APIs, zero browser APIs, zero external dependencies.
 */

import type { QrCodeMatrix, QrErrorCorrectionLevel, QrSvgOptions } from '../types.ts';
import { SCISSORS_SAFE_CONSTANTS } from '../types.ts';

interface VersionEcSpec {
  readonly ecPerBlock: number;
  readonly g1Blocks: number;
  readonly g1Data: number;
  readonly g2Blocks: number;
  readonly g2Data: number;
}

/**
 * Official ISO/IEC 18004 Table 9 Reed-Solomon block tables for Versions 1..20, EC levels L & M.
 * Indexed by version (1..20; index 0 unused).
 */
const VERSION_EC_TABLE: Readonly<Record<QrErrorCorrectionLevel, readonly (VersionEcSpec | null)[]>> = {
  L: [
    null,
    { ecPerBlock: 7, g1Blocks: 1, g1Data: 19, g2Blocks: 0, g2Data: 0 }, // V1 (26)
    { ecPerBlock: 10, g1Blocks: 1, g1Data: 34, g2Blocks: 0, g2Data: 0 }, // V2 (44)
    { ecPerBlock: 15, g1Blocks: 1, g1Data: 55, g2Blocks: 0, g2Data: 0 }, // V3 (70)
    { ecPerBlock: 20, g1Blocks: 1, g1Data: 80, g2Blocks: 0, g2Data: 0 }, // V4 (100)
    { ecPerBlock: 26, g1Blocks: 1, g1Data: 108, g2Blocks: 0, g2Data: 0 }, // V5 (134)
    { ecPerBlock: 18, g1Blocks: 2, g1Data: 68, g2Blocks: 0, g2Data: 0 }, // V6 (172)
    { ecPerBlock: 20, g1Blocks: 2, g1Data: 78, g2Blocks: 0, g2Data: 0 }, // V7 (196)
    { ecPerBlock: 24, g1Blocks: 2, g1Data: 97, g2Blocks: 0, g2Data: 0 }, // V8 (242)
    { ecPerBlock: 30, g1Blocks: 2, g1Data: 116, g2Blocks: 0, g2Data: 0 }, // V9 (292)
    { ecPerBlock: 18, g1Blocks: 2, g1Data: 68, g2Blocks: 2, g2Data: 69 }, // V10 (346)
    { ecPerBlock: 20, g1Blocks: 4, g1Data: 81, g2Blocks: 0, g2Data: 0 }, // V11 (404)
    { ecPerBlock: 24, g1Blocks: 2, g1Data: 92, g2Blocks: 2, g2Data: 93 }, // V12 (466)
    { ecPerBlock: 26, g1Blocks: 4, g1Data: 107, g2Blocks: 0, g2Data: 0 }, // V13 (532)
    { ecPerBlock: 30, g1Blocks: 3, g1Data: 115, g2Blocks: 1, g2Data: 116 }, // V14 (581)
    { ecPerBlock: 22, g1Blocks: 5, g1Data: 87, g2Blocks: 1, g2Data: 88 }, // V15 (655)
    { ecPerBlock: 24, g1Blocks: 5, g1Data: 98, g2Blocks: 1, g2Data: 99 }, // V16 (733)
    { ecPerBlock: 28, g1Blocks: 1, g1Data: 107, g2Blocks: 5, g2Data: 108 }, // V17 (815)
    { ecPerBlock: 30, g1Blocks: 5, g1Data: 120, g2Blocks: 1, g2Data: 121 }, // V18 (901)
    { ecPerBlock: 28, g1Blocks: 3, g1Data: 113, g2Blocks: 4, g2Data: 114 }, // V19 (991)
    { ecPerBlock: 28, g1Blocks: 3, g1Data: 107, g2Blocks: 5, g2Data: 108 }, // V20 (1085)
  ],
  M: [
    null,
    { ecPerBlock: 10, g1Blocks: 1, g1Data: 16, g2Blocks: 0, g2Data: 0 }, // V1 (26)
    { ecPerBlock: 16, g1Blocks: 1, g1Data: 28, g2Blocks: 0, g2Data: 0 }, // V2 (44)
    { ecPerBlock: 26, g1Blocks: 1, g1Data: 44, g2Blocks: 0, g2Data: 0 }, // V3 (70)
    { ecPerBlock: 18, g1Blocks: 2, g1Data: 32, g2Blocks: 0, g2Data: 0 }, // V4 (100)
    { ecPerBlock: 24, g1Blocks: 2, g1Data: 43, g2Blocks: 0, g2Data: 0 }, // V5 (134)
    { ecPerBlock: 16, g1Blocks: 4, g1Data: 27, g2Blocks: 0, g2Data: 0 }, // V6 (172)
    { ecPerBlock: 18, g1Blocks: 4, g1Data: 31, g2Blocks: 0, g2Data: 0 }, // V7 (196)
    { ecPerBlock: 22, g1Blocks: 2, g1Data: 38, g2Blocks: 2, g2Data: 39 }, // V8 (242)
    { ecPerBlock: 22, g1Blocks: 3, g1Data: 36, g2Blocks: 2, g2Data: 37 }, // V9 (292)
    { ecPerBlock: 26, g1Blocks: 4, g1Data: 43, g2Blocks: 1, g2Data: 44 }, // V10 (346)
    { ecPerBlock: 30, g1Blocks: 1, g1Data: 50, g2Blocks: 4, g2Data: 51 }, // V11 (404)
    { ecPerBlock: 22, g1Blocks: 6, g1Data: 36, g2Blocks: 2, g2Data: 37 }, // V12 (466)
    { ecPerBlock: 22, g1Blocks: 8, g1Data: 37, g2Blocks: 1, g2Data: 38 }, // V13 (532)
    { ecPerBlock: 24, g1Blocks: 4, g1Data: 40, g2Blocks: 5, g2Data: 41 }, // V14 (581)
    { ecPerBlock: 24, g1Blocks: 5, g1Data: 41, g2Blocks: 5, g2Data: 42 }, // V15 (655)
    { ecPerBlock: 28, g1Blocks: 7, g1Data: 45, g2Blocks: 3, g2Data: 46 }, // V16 (733)
    { ecPerBlock: 28, g1Blocks: 10, g1Data: 46, g2Blocks: 1, g2Data: 47 }, // V17 (815)
    { ecPerBlock: 26, g1Blocks: 9, g1Data: 43, g2Blocks: 4, g2Data: 44 }, // V18 (901)
    { ecPerBlock: 26, g1Blocks: 3, g1Data: 44, g2Blocks: 11, g2Data: 45 }, // V19 (991)
    { ecPerBlock: 26, g1Blocks: 3, g1Data: 41, g2Blocks: 13, g2Data: 42 }, // V20 (1085)
  ],
};

/** Official ISO/IEC 18004 Annex E Table E.1 Alignment Pattern Center Coordinates (V1..V20). */
const ALIGNMENT_CENTERS: readonly (readonly number[])[] = [
  [], // unused V0
  [], // V1
  [6, 18],
  [6, 22],
  [6, 26],
  [6, 30],
  [6, 34],
  [6, 22, 38],
  [6, 24, 42],
  [6, 26, 46],
  [6, 28, 50],
  [6, 30, 54],
  [6, 32, 58],
  [6, 34, 62],
  [6, 26, 46, 66],
  [6, 26, 48, 70],
  [6, 26, 50, 74],
  [6, 30, 54, 78],
  [6, 30, 56, 82],
  [6, 30, 58, 86],
  [6, 34, 62, 90],
];

export const QR_MIN_VERSION = 1;
export const QR_MAX_VERSION = 20;

export function getQrMaxBytes(ecLevel: QrErrorCorrectionLevel = 'L'): number {
  return ecLevel === 'M'
    ? SCISSORS_SAFE_CONSTANTS.SHARE_QR_MAX_BYTES_M
    : SCISSORS_SAFE_CONSTANTS.SHARE_QR_MAX_BYTES_L;
}

/** Pure-TS UTF-8 encoder (zero `TextEncoder` browser/Node global required). */
export function utf8Encode(text: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let cp = text.charCodeAt(i);
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < text.length) {
      const lo = text.charCodeAt(i + 1);
      if (lo >= 0xdc00 && lo <= 0xdfff) {
        cp = 0x10000 + ((cp - 0xd800) << 10) + (lo - 0xdc00);
        i++;
      }
    }
    if (cp <= 0x7f) {
      bytes.push(cp);
    } else if (cp <= 0x7ff) {
      bytes.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    } else if (cp <= 0xffff) {
      bytes.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else {
      bytes.push(
        0xf0 | (cp >> 18),
        0x80 | ((cp >> 12) & 0x3f),
        0x80 | ((cp >> 6) & 0x3f),
        0x80 | (cp & 0x3f),
      );
    }
  }
  return new Uint8Array(bytes);
}

// ─────────────────────────────────────────────────────────────────────────────
// Reed-Solomon Error Correction over GF(256) (Primitive Poly 0x11d)
// ─────────────────────────────────────────────────────────────────────────────

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]!;
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!;
}

const rsGeneratorCache = new Map<number, Uint8Array>();

function getRsGeneratorPoly(degree: number): Uint8Array {
  const cached = rsGeneratorCache.get(degree);
  if (cached) return cached;
  // Monic generator polynomial g(x) = prod_{i=0..degree-1} (x - alpha^i)
  // Stored without the leading x^degree coefficient: coeffs[0] is x^(degree-1), coeffs[degree-1] is constant.
  const coeffs = new Uint8Array(degree);
  coeffs[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      coeffs[j] = gfMul(coeffs[j]!, root);
      if (j + 1 < degree) {
        coeffs[j] = coeffs[j]! ^ coeffs[j + 1]!;
      }
    }
    root = gfMul(root, 2);
  }
  rsGeneratorCache.set(degree, coeffs);
  return coeffs;
}

function computeRsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = getRsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i]! ^ rem[0]!;
    for (let j = 0; j < ecCount - 1; j++) {
      rem[j] = rem[j + 1]! ^ gfMul(gen[j]!, factor);
    }
    rem[ecCount - 1] = gfMul(gen[ecCount - 1]!, factor);
  }
  return rem;
}

// ─────────────────────────────────────────────────────────────────────────────
// Byte-Mode Data Encoding & Block Interleaving
// ─────────────────────────────────────────────────────────────────────────────

function getDataCodewordCount(spec: VersionEcSpec): number {
  return spec.g1Blocks * spec.g1Data + spec.g2Blocks * spec.g2Data;
}

function getByteModeCapacity(version: number, spec: VersionEcSpec): number {
  const totalDataBits = getDataCodewordCount(spec) * 8;
  const headerBits = 4 + (version <= 9 ? 8 : 16);
  return Math.floor((totalDataBits - headerBits) / 8);
}

function selectQrVersion(byteLen: number, ecLevel: QrErrorCorrectionLevel): number {
  const table = VERSION_EC_TABLE[ecLevel];
  for (let v = QR_MIN_VERSION; v <= QR_MAX_VERSION; v++) {
    const spec = table[v]!;
    if (byteLen <= getByteModeCapacity(v, spec)) {
      return v;
    }
  }
  throw new Error(
    `Payload of ${byteLen} bytes exceeds QR Version ${QR_MAX_VERSION} EC-${ecLevel} capacity (${getQrMaxBytes(ecLevel)} bytes).`,
  );
}

function encodeByteModeDataCodewords(
  payload: Uint8Array,
  version: number,
  totalDataCodewords: number,
): Uint8Array {
  const bits: number[] = [];
  const pushBits = (value: number, count: number): void => {
    for (let i = count - 1; i >= 0; i--) {
      bits.push((value >>> i) & 1);
    }
  };

  // Mode indicator 0100 (Byte mode)
  pushBits(0b0100, 4);
  // Character count indicator (8 bits for V1..V9, 16 bits for V10..V20)
  pushBits(payload.length, version <= 9 ? 8 : 16);
  // Raw UTF-8 payload bytes
  for (let i = 0; i < payload.length; i++) {
    pushBits(payload[i]!, 8);
  }

  const maxBits = totalDataCodewords * 8;
  // Terminator (up to 4 zero bits)
  const terminatorLen = Math.min(4, maxBits - bits.length);
  pushBits(0, terminatorLen);
  // Pad to next byte boundary
  const padZeroBits = (8 - (bits.length % 8)) % 8;
  pushBits(0, padZeroBits);

  const codewords = new Uint8Array(totalDataCodewords);
  const byteCount = bits.length / 8;
  for (let i = 0; i < byteCount; i++) {
    let b = 0;
    for (let k = 0; k < 8; k++) {
      b = (b << 1) | bits[i * 8 + k]!;
    }
    codewords[i] = b;
  }

  // Alternate 0xEC, 0x11 pad codewords
  for (let i = byteCount, toggle = 0; i < totalDataCodewords; i++, toggle ^= 1) {
    codewords[i] = toggle === 0 ? 0xec : 0x11;
  }

  return codewords;
}

function buildInterleavedCodewords(
  dataCodewords: Uint8Array,
  spec: VersionEcSpec,
): Uint8Array {
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];

  let offset = 0;
  for (let i = 0; i < spec.g1Blocks; i++) {
    const blk = dataCodewords.subarray(offset, offset + spec.g1Data);
    offset += spec.g1Data;
    dataBlocks.push(blk);
    ecBlocks.push(computeRsRemainder(blk, spec.ecPerBlock));
  }
  for (let i = 0; i < spec.g2Blocks; i++) {
    const blk = dataCodewords.subarray(offset, offset + spec.g2Data);
    offset += spec.g2Data;
    dataBlocks.push(blk);
    ecBlocks.push(computeRsRemainder(blk, spec.ecPerBlock));
  }

  const totalBytes =
    dataCodewords.length + (spec.g1Blocks + spec.g2Blocks) * spec.ecPerBlock;
  const out = new Uint8Array(totalBytes);
  let pos = 0;

  const maxDataLen = Math.max(spec.g1Data, spec.g2Data);
  for (let col = 0; col < maxDataLen; col++) {
    for (let b = 0; b < dataBlocks.length; b++) {
      const blk = dataBlocks[b]!;
      if (col < blk.length) {
        out[pos++] = blk[col]!;
      }
    }
  }
  for (let col = 0; col < spec.ecPerBlock; col++) {
    for (let b = 0; b < ecBlocks.length; b++) {
      out[pos++] = ecBlocks[b]![col]!;
    }
  }

  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Matrix Construction, Function Patterns, BCH Format/Version & ISO Masking
// ─────────────────────────────────────────────────────────────────────────────

function computeFormatBits(ecLevel: QrErrorCorrectionLevel, maskPattern: number): number {
  const ecBits = ecLevel === 'L' ? 0b01 : 0b00;
  const data5 = (ecBits << 3) | (maskPattern & 0x07);
  let rem = data5;
  for (let i = 0; i < 10; i++) {
    rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  }
  return ((data5 << 10) | rem) ^ 0x5412;
}

function computeVersionBits(version: number): number {
  let rem = version;
  for (let i = 0; i < 12; i++) {
    rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
  }
  return (version << 12) | rem;
}

function applyMaskBit(maskPattern: number, row: number, col: number): boolean {
  switch (maskPattern) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return false;
  }
}

function writeFormatInfo(
  modules: Uint8Array,
  size: number,
  ecLevel: QrErrorCorrectionLevel,
  maskPattern: number,
): void {
  const bits = computeFormatBits(ecLevel, maskPattern);
  const getBit = (i: number): number => (bits >>> i) & 1;

  // Copy 1: around top-left finder
  for (let i = 0; i <= 5; i++) modules[i * size + 8] = getBit(i);
  modules[7 * size + 8] = getBit(6);
  modules[8 * size + 8] = getBit(7);
  modules[8 * size + 7] = getBit(8);
  for (let i = 9; i < 15; i++) modules[8 * size + (14 - i)] = getBit(i);

  // Copy 2: top-right & bottom-left finders
  for (let i = 0; i < 8; i++) modules[8 * size + (size - 1 - i)] = getBit(i);
  for (let i = 8; i < 15; i++) modules[(size - 15 + i) * size + 8] = getBit(i);
  // Always-dark module at (size - 8, 8)
  modules[(size - 8) * size + 8] = 1;
}

function evaluatePenalty(modules: Uint8Array, size: number): number {
  let penalty = 0;

  // N1: 5+ consecutive same-color modules in rows & columns
  for (let r = 0; r < size; r++) {
    let runColor = modules[r * size]!;
    let runLen = 1;
    for (let c = 1; c < size; c++) {
      const v = modules[r * size + c]!;
      if (v === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = v;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }
  for (let c = 0; c < size; c++) {
    let runColor = modules[c]!;
    let runLen = 1;
    for (let r = 1; r < size; r++) {
      const v = modules[r * size + c]!;
      if (v === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = v;
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  // N2: 2x2 uniform blocks (+3 each)
  for (let r = 0; r < size - 1; r++) {
    const rowOff = r * size;
    const nextOff = (r + 1) * size;
    for (let c = 0; c < size - 1; c++) {
      const v = modules[rowOff + c]!;
      if (
        v === modules[rowOff + c + 1] &&
        v === modules[nextOff + c] &&
        v === modules[nextOff + c + 1]
      ) {
        penalty += 3;
      }
    }
  }

  // N3: 1:1:3:1:1 finder-like pattern with 4 light modules on either side (+40 each)
  // Pattern A: 1,0,1,1,1,0,1,0,0,0,0  |  Pattern B: 0,0,0,0,1,0,1,1,1,0,1
  const matchesN3 = (get: (idx: number) => number, start: number): boolean => {
    const a =
      get(start) === 1 &&
      get(start + 1) === 0 &&
      get(start + 2) === 1 &&
      get(start + 3) === 1 &&
      get(start + 4) === 1 &&
      get(start + 5) === 0 &&
      get(start + 6) === 1 &&
      get(start + 7) === 0 &&
      get(start + 8) === 0 &&
      get(start + 9) === 0 &&
      get(start + 10) === 0;
    if (a) return true;
    return (
      get(start) === 0 &&
      get(start + 1) === 0 &&
      get(start + 2) === 0 &&
      get(start + 3) === 0 &&
      get(start + 4) === 1 &&
      get(start + 5) === 0 &&
      get(start + 6) === 1 &&
      get(start + 7) === 1 &&
      get(start + 8) === 1 &&
      get(start + 9) === 0 &&
      get(start + 10) === 1
    );
  };

  for (let r = 0; r < size; r++) {
    const rowOff = r * size;
    const getRow = (c: number): number => modules[rowOff + c]!;
    for (let c = 0; c <= size - 11; c++) {
      if (matchesN3(getRow, c)) penalty += 40;
    }
  }
  for (let c = 0; c < size; c++) {
    const getCol = (r: number): number => modules[r * size + c]!;
    for (let r = 0; r <= size - 11; r++) {
      if (matchesN3(getCol, r)) penalty += 40;
    }
  }

  // N4: dark module balance deviation from 50% in 5% steps
  let darkCount = 0;
  const total = size * size;
  for (let i = 0; i < total; i++) {
    darkCount += modules[i]!;
  }
  const k = Math.floor(Math.abs(darkCount * 20 - total * 10) / total);
  penalty += k * 10;

  return penalty;
}

/**
 * Generates a spec-compliant ISO/IEC 18004 QR Code matrix (Byte mode, Versions 1..20,
 * EC levels 'L' and 'M') using Reed-Solomon over GF(256) and official N1..N4 mask scoring.
 */
export function generateQrMatrix(
  data: string,
  ecLevel: QrErrorCorrectionLevel = 'L',
): QrCodeMatrix {
  const payloadBytes = utf8Encode(data);
  const version = selectQrVersion(payloadBytes.length, ecLevel);
  const spec = VERSION_EC_TABLE[ecLevel][version]!;
  const size = 21 + 4 * (version - 1);

  const totalDataCodewords = getDataCodewordCount(spec);
  const dataCodewords = encodeByteModeDataCodewords(payloadBytes, version, totalDataCodewords);
  const allCodewords = buildInterleavedCodewords(dataCodewords, spec);

  const baseModules = new Uint8Array(size * size);
  const isFunction = new Uint8Array(size * size);

  const setFn = (r: number, c: number, dark: boolean): void => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    const idx = r * size + c;
    baseModules[idx] = dark ? 1 : 0;
    isFunction[idx] = 1;
  };

  // 1. Timing patterns (row 6 and col 6)
  for (let i = 0; i < size; i++) {
    const dark = i % 2 === 0;
    setFn(6, i, dark);
    setFn(i, 6, dark);
  }

  // 2. Three 7x7 Finder patterns + 1-module light separators
  const drawFinder = (topR: number, leftC: number): void => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = topR + dr;
        const c = leftC + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const maxDist = Math.max(Math.abs(dr - 3), Math.abs(dc - 3));
        const dark = maxDist !== 2 && maxDist !== 4;
        setFn(r, c, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // 3. Alignment patterns (5x5 for Versions 2..20)
  const centers = ALIGNMENT_CENTERS[version]!;
  const lastIdx = centers.length - 1;
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      // Skip the 3 corners occupied by Finder patterns
      if ((i === 0 && j === 0) || (i === 0 && j === lastIdx) || (i === lastIdx && j === 0)) {
        continue;
      }
      const cr = centers[i]!;
      const cc = centers[j]!;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFn(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // 4. Reserve Format Info areas + Always-Dark Module
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      setFn(8, i, false);
      setFn(i, 8, false);
    }
  }
  for (let i = 0; i < 8; i++) {
    setFn(8, size - 1 - i, false);
    setFn(size - 1 - i, 8, false);
  }
  setFn(size - 8, 8, true);

  // 5. Version Information blocks (Versions 7..20)
  if (version >= 7) {
    const vBits = computeVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const dark = ((vBits >>> i) & 1) === 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(b, a, dark); // top-right (left of top-right finder)
      setFn(a, b, dark); // bottom-left (above bottom-left finder)
    }
  }

  // 6. Zigzag data + EC bit placement (right-to-left 2-column strips, skipping col 6)
  let bitIdx = 0;
  const totalBits = allCodewords.length * 8;
  let upward = true;
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let offset = 0; offset < 2; offset++) {
        const c = rightCol - offset;
        const idx = r * size + c;
        if (isFunction[idx]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (allCodewords[bitIdx >>> 3]! >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        baseModules[idx] = bit;
      }
    }
    upward = !upward;
  }

  // 7. Evaluate all 8 mask patterns using official ISO penalty rules N1..N4
  let bestMask = 0;
  let bestPenalty = Infinity;
  let bestModules: Uint8Array | null = null;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = new Uint8Array(baseModules);
    for (let r = 0; r < size; r++) {
      const rowOff = r * size;
      for (let c = 0; c < size; c++) {
        const idx = rowOff + c;
        if (!isFunction[idx] && applyMaskBit(mask, r, c)) {
          candidate[idx] = candidate[idx]! ^ 1;
        }
      }
    }
    writeFormatInfo(candidate, size, ecLevel, mask);
    const penalty = evaluatePenalty(candidate, size);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  // Ensure bestMask is finalized
  const finalBytes = bestModules ?? baseModules;
  if (!bestModules) {
    writeFormatInfo(finalBytes, size, ecLevel, bestMask);
  }

  const modules: boolean[] = new Array<boolean>(size * size);
  for (let i = 0; i < finalBytes.length; i++) {
    modules[i] = finalBytes[i] === 1;
  }

  return {
    version,
    size,
    ecLevel,
    modules,
  };
}

function escapeXmlAttr(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Renders a `QrCodeMatrix` into a minimal, crisp, self-contained `<svg>` using merged
 * horizontal dark runs (`<path>`), configurable quiet zone (default 4 modules),
 * `shape-rendering="crispEdges"`, and accessible `role="img"` / `aria-label`.
 */
export function renderQrSvg(matrix: QrCodeMatrix, options: QrSvgOptions = {}): string {
  const quiet = Math.max(0, Math.round(options.quietZoneModules ?? 4));
  const sizePx = Math.max(32, Math.round(options.sizePx ?? 256));
  const darkColor = options.darkColor?.trim() || '#1A1E22';
  const lightColor = options.lightColor?.trim() || '#FFFFFF';
  const ariaLabel = escapeXmlAttr(
    options.ariaLabel?.trim() || `QR code (Version ${matrix.version}, EC-${matrix.ecLevel})`,
  );

  const total = matrix.size + quiet * 2;
  const pathParts: string[] = [];

  for (let r = 0; r < matrix.size; r++) {
    const rowOff = r * matrix.size;
    let c = 0;
    while (c < matrix.size) {
      if (!matrix.modules[rowOff + c]) {
        c++;
        continue;
      }
      const startC = c;
      while (c < matrix.size && matrix.modules[rowOff + c]) {
        c++;
      }
      const runLen = c - startC;
      pathParts.push(`M${startC + quiet} ${r + quiet}h${runLen}v1h-${runLen}z`);
    }
  }

  const pathData = pathParts.join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" ` +
    `width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" ` +
    `role="img" aria-label="${ariaLabel}">` +
    `<rect width="${total}" height="${total}" fill="${escapeXmlAttr(lightColor)}"/>` +
    `<path d="${pathData}" fill="${escapeXmlAttr(darkColor)}"/>` +
    `</svg>`
  );
}
