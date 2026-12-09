/**
 * Pure TypeScript Base64, JPEG (/DCTDecode) & PNG (IHDR/IDAT/RFC-1951 Inflate -> /FlateDecode RGB)
 * Image Codec for PDF 1.4 XObject Embedding (MIT License).
 *
 * Zero Node APIs, zero browser APIs (`atob`, `Canvas`, `Buffer`), zero external dependencies.
 */

export interface DecodedPdfImage {
  readonly width: number;
  readonly height: number;
  readonly colorSpace: '/DeviceRGB' | '/DeviceGray' | '/DeviceCMYK';
  readonly bitsPerComponent: 8;
  readonly filter: '/DCTDecode' | '/FlateDecode';
  readonly data: Uint8Array;
}

const B64_TABLE = new Int16Array(128).fill(-1);
{
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  for (let i = 0; i < alphabet.length; i++) {
    B64_TABLE[alphabet.charCodeAt(i)] = i;
  }
}

/**
 * Pure-TS RFC 4648 Base64 decoder (zero `atob` / `Buffer`).
 */
export function decodeBase64(b64: string): Uint8Array {
  const len = b64.length;
  // Upper bound output size
  const out = new Uint8Array(Math.ceil((len * 3) / 4));
  let outPos = 0;
  let accum = 0;
  let bits = 0;

  for (let i = 0; i < len; i++) {
    const code = b64.charCodeAt(i);
    if (code === 0x3d) break; // '=' padding
    if (code >= 128) continue;
    const val = B64_TABLE[code]!;
    if (val < 0) continue; // skip whitespace
    accum = (accum << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[outPos++] = (accum >> bits) & 0xff;
    }
  }
  return out.subarray(0, outPos);
}

/**
 * Pure-TS Base64 encoder (useful for deterministic pure-TS encoding).
 */
export function encodeBase64(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  const n = bytes.length;
  for (let i = 0; i < n; i += 3) {
    const b0 = bytes[i]!;
    const b1 = i + 1 < n ? bytes[i + 1]! : 0;
    const b2 = i + 2 < n ? bytes[i + 2]! : 0;
    const triple = (b0 << 16) | (b1 << 8) | b2;
    out += alphabet[(triple >> 18) & 0x3f]!;
    out += alphabet[(triple >> 12) & 0x3f]!;
    out += i + 1 < n ? alphabet[(triple >> 6) & 0x3f]! : '=';
    out += i + 2 < n ? alphabet[triple & 0x3f]! : '=';
  }
  return out;
}

function readU16BE(data: Uint8Array, offset: number): number {
  return ((data[offset]! << 8) | data[offset + 1]!) >>> 0;
}

function readU32BE(data: Uint8Array, offset: number): number {
  return (
    ((data[offset]! << 24) |
      (data[offset + 1]! << 16) |
      (data[offset + 2]! << 8) |
      data[offset + 3]!) >>>
    0
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// JPEG Header & Dimension Parser (/DCTDecode)
// ─────────────────────────────────────────────────────────────────────────────

function parseJpegForPdf(bytes: Uint8Array): DecodedPdfImage | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null;
  }
  let pos = 2;
  while (pos + 1 < bytes.length) {
    if (bytes[pos] !== 0xff) {
      pos++;
      continue;
    }
    while (pos < bytes.length && bytes[pos] === 0xff) pos++;
    if (pos >= bytes.length) break;
    const marker = bytes[pos++]!;

    // Standalone markers with no payload length
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      if (marker === 0xd9) break; // EOI
      continue;
    }

    if (pos + 1 >= bytes.length) break;
    const segLen = readU16BE(bytes, pos);
    if (segLen < 2 || pos + segLen > bytes.length) break;

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);
    if (isSof && segLen >= 8) {
      const height = readU16BE(bytes, pos + 3);
      const width = readU16BE(bytes, pos + 5);
      const components = bytes[pos + 7]!;
      if (width > 0 && height > 0) {
        const colorSpace: DecodedPdfImage['colorSpace'] =
          components === 1 ? '/DeviceGray' : components === 4 ? '/DeviceCMYK' : '/DeviceRGB';
        return {
          width,
          height,
          colorSpace,
          bitsPerComponent: 8,
          filter: '/DCTDecode',
          data: bytes,
        };
      }
      return null;
    }

    pos += segLen;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure-TS RFC 1950 Zlib / RFC 1951 Deflate Inflate & Stored-Block Zlib Writer
// ─────────────────────────────────────────────────────────────────────────────

class BitReader {
  private bytePos: number;
  private bitBuf = 0;
  private bitCount = 0;
  private readonly data: Uint8Array;

  constructor(data: Uint8Array, startOffset: number) {
    this.data = data;
    this.bytePos = startOffset;
  }

  readBits(n: number): number {
    while (this.bitCount < n) {
      if (this.bytePos >= this.data.length) {
        throw new Error('Unexpected end of deflate stream');
      }
      this.bitBuf |= this.data[this.bytePos++]! << this.bitCount;
      this.bitCount += 8;
    }
    const val = this.bitBuf & ((1 << n) - 1);
    this.bitBuf >>>= n;
    this.bitCount -= n;
    return val;
  }

  alignToByte(): void {
    this.bitBuf = 0;
    this.bitCount = 0;
  }

  readU16LE(): number {
    this.alignToByte();
    if (this.bytePos + 2 > this.data.length) {
      throw new Error('Unexpected end of stored deflate block');
    }
    const lo = this.data[this.bytePos++]!;
    const hi = this.data[this.bytePos++]!;
    return lo | (hi << 8);
  }

  readBytes(count: number): Uint8Array {
    this.alignToByte();
    if (this.bytePos + count > this.data.length) {
      throw new Error('Unexpected end of stored deflate payload');
    }
    const slice = this.data.subarray(this.bytePos, this.bytePos + count);
    this.bytePos += count;
    return slice;
  }
}

interface HuffmanTable {
  readonly counts: Int32Array;
  readonly symbols: Int32Array;
  readonly maxBits: number;
}

function buildHuffmanTable(lengths: readonly number[]): HuffmanTable {
  let maxBits = 0;
  for (let i = 0; i < lengths.length; i++) {
    if (lengths[i]! > maxBits) maxBits = lengths[i]!;
  }
  const counts = new Int32Array(maxBits + 1);
  for (let i = 0; i < lengths.length; i++) {
    const l = lengths[i]!;
    if (l > 0) counts[l] = counts[l]! + 1;
  }
  const offsets = new Int32Array(maxBits + 1);
  let sum = 0;
  for (let b = 1; b <= maxBits; b++) {
    offsets[b] = sum;
    sum += counts[b]!;
  }
  const symbols = new Int32Array(sum);
  for (let sym = 0; sym < lengths.length; sym++) {
    const l = lengths[sym]!;
    if (l > 0) {
      symbols[offsets[l]!] = sym;
      offsets[l] = offsets[l]! + 1;
    }
  }
  return { counts, symbols, maxBits };
}

function decodeSymbol(reader: BitReader, table: HuffmanTable): number {
  let code = 0;
  let first = 0;
  let index = 0;
  for (let len = 1; len <= table.maxBits; len++) {
    code = (code << 1) | reader.readBits(1);
    const count = table.counts[len]!;
    if (code - count < first) {
      return table.symbols[index + (code - first)]!;
    }
    index += count;
    first = (first + count) << 1;
  }
  throw new Error('Invalid Huffman code in deflate stream');
}

const FIXED_LIT_TABLE = (() => {
  const lens = new Array<number>(288);
  for (let i = 0; i <= 143; i++) lens[i] = 8;
  for (let i = 144; i <= 255; i++) lens[i] = 9;
  for (let i = 256; i <= 279; i++) lens[i] = 7;
  for (let i = 280; i <= 287; i++) lens[i] = 8;
  return buildHuffmanTable(lens);
})();

const FIXED_DIST_TABLE = buildHuffmanTable(new Array<number>(32).fill(5));

const LENGTH_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
];
const LENGTH_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];
const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577,
];
const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

function inflateZlib(zlibBytes: Uint8Array, expectedSizeHint = 4096): Uint8Array {
  if (zlibBytes.length < 6) {
    throw new Error('Zlib stream too short');
  }
  const cmf = zlibBytes[0]!;
  const flg = zlibBytes[1]!;
  if ((cmf & 0x0f) !== 8 || ((cmf << 8) | flg) % 31 !== 0) {
    throw new Error('Invalid zlib header');
  }
  let startOffset = 2;
  if ((flg & 0x20) !== 0) {
    startOffset += 4; // FDICT
  }

  const reader = new BitReader(zlibBytes, startOffset);
  let out = new Uint8Array(Math.max(1024, expectedSizeHint));
  let outLen = 0;

  const ensureCap = (extra: number): void => {
    if (outLen + extra <= out.length) return;
    let cap = out.length * 2;
    while (cap < outLen + extra) cap *= 2;
    const next = new Uint8Array(cap);
    next.set(out.subarray(0, outLen), 0);
    out = next;
  };

  let bfinal = 0;
  while (bfinal === 0) {
    bfinal = reader.readBits(1);
    const btype = reader.readBits(2);

    if (btype === 0) {
      const len = reader.readU16LE();
      const nlen = reader.readU16LE();
      if ((len ^ 0xffff) !== nlen) {
        throw new Error('Corrupt stored block length in zlib stream');
      }
      const chunk = reader.readBytes(len);
      ensureCap(len);
      out.set(chunk, outLen);
      outLen += len;
      continue;
    }

    let litTable: HuffmanTable;
    let distTable: HuffmanTable;

    if (btype === 1) {
      litTable = FIXED_LIT_TABLE;
      distTable = FIXED_DIST_TABLE;
    } else if (btype === 2) {
      const hlit = reader.readBits(5) + 257;
      const hdist = reader.readBits(5) + 1;
      const hclen = reader.readBits(4) + 4;
      const clLens = new Array<number>(19).fill(0);
      for (let i = 0; i < hclen; i++) {
        clLens[CL_ORDER[i]!] = reader.readBits(3);
      }
      const clTable = buildHuffmanTable(clLens);
      const totalCodes = hlit + hdist;
      const allLens = new Array<number>(totalCodes).fill(0);
      let idx = 0;
      while (idx < totalCodes) {
        const sym = decodeSymbol(reader, clTable);
        if (sym < 16) {
          allLens[idx++] = sym;
        } else if (sym === 16) {
          if (idx === 0) throw new Error('Invalid RLE 16 at start of Huffman lengths');
          const repeat = reader.readBits(2) + 3;
          const prev = allLens[idx - 1]!;
          for (let r = 0; r < repeat && idx < totalCodes; r++) allLens[idx++] = prev;
        } else if (sym === 17) {
          const repeat = reader.readBits(3) + 3;
          for (let r = 0; r < repeat && idx < totalCodes; r++) allLens[idx++] = 0;
        } else if (sym === 18) {
          const repeat = reader.readBits(7) + 11;
          for (let r = 0; r < repeat && idx < totalCodes; r++) allLens[idx++] = 0;
        } else {
          throw new Error('Invalid code length symbol in zlib stream');
        }
      }
      litTable = buildHuffmanTable(allLens.slice(0, hlit));
      distTable = buildHuffmanTable(allLens.slice(hlit));
    } else {
      throw new Error('Invalid deflate block type 3');
    }

    while (true) {
      const sym = decodeSymbol(reader, litTable);
      if (sym < 256) {
        ensureCap(1);
        out[outLen++] = sym;
      } else if (sym === 256) {
        break;
      } else {
        const lenIdx = sym - 257;
        if (lenIdx < 0 || lenIdx >= LENGTH_BASE.length) {
          throw new Error('Invalid deflate length code');
        }
        const length = LENGTH_BASE[lenIdx]! + reader.readBits(LENGTH_EXTRA[lenIdx]!);
        const distSym = decodeSymbol(reader, distTable);
        if (distSym < 0 || distSym >= DIST_BASE.length) {
          throw new Error('Invalid deflate distance code');
        }
        const distance = DIST_BASE[distSym]! + reader.readBits(DIST_EXTRA[distSym]!);
        if (distance > outLen) {
          throw new Error('Deflate back-reference exceeds output window');
        }
        ensureCap(length);
        for (let k = 0; k < length; k++) {
          out[outLen] = out[outLen - distance]!;
          outLen++;
        }
      }
    }
  }

  return out.subarray(0, outLen);
}

/**
 * Pure-TS RFC 1950 Zlib stored-block encoder (valid `/FlateDecode` stream accepted by all PDF readers).
 */
export function encodeZlibStored(raw: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const numBlocks = Math.max(1, Math.ceil(raw.length / maxBlock));
  const out = new Uint8Array(2 + numBlocks * 5 + raw.length + 4);
  let pos = 0;

  // Zlib header: CMF=0x78 (deflate, 32K window), FLG=0x01 (no dict, fastest, 0x7801 % 31 === 0)
  out[pos++] = 0x78;
  out[pos++] = 0x01;

  let offset = 0;
  for (let b = 0; b < numBlocks; b++) {
    const isLast = b === numBlocks - 1;
    const blockLen = Math.min(maxBlock, raw.length - offset);
    out[pos++] = isLast ? 0x01 : 0x00;
    out[pos++] = blockLen & 0xff;
    out[pos++] = (blockLen >> 8) & 0xff;
    const nlen = blockLen ^ 0xffff;
    out[pos++] = nlen & 0xff;
    out[pos++] = (nlen >> 8) & 0xff;
    if (blockLen > 0) {
      out.set(raw.subarray(offset, offset + blockLen), pos);
      pos += blockLen;
      offset += blockLen;
    }
  }

  // Adler-32 checksum (big-endian)
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < raw.length; i++) {
    s1 = (s1 + raw[i]!) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  const adler = ((s2 << 16) | s1) >>> 0;
  out[pos++] = (adler >>> 24) & 0xff;
  out[pos++] = (adler >>> 16) & 0xff;
  out[pos++] = (adler >>> 8) & 0xff;
  out[pos++] = adler & 0xff;

  return out.subarray(0, pos);
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure-TS PNG Decoder (IHDR / PLTE / tRNS / IDAT -> White-Composited RGB)
// ─────────────────────────────────────────────────────────────────────────────

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function unfilterPngScanlines(
  raw: Uint8Array,
  width: number,
  height: number,
  channels: number,
  bitDepth: number,
): Uint8Array {
  const bpp = Math.max(1, Math.ceil((channels * bitDepth) / 8));
  const stride = Math.ceil((width * channels * bitDepth) / 8);
  const out = new Uint8Array(height * stride);

  for (let y = 0; y < height; y++) {
    const srcRowStart = y * (stride + 1);
    if (srcRowStart >= raw.length) break;
    const filterType = raw[srcRowStart]!;
    const dstRowStart = y * stride;
    const prevRowStart = (y - 1) * stride;

    for (let x = 0; x < stride; x++) {
      const filt = raw[srcRowStart + 1 + x] ?? 0;
      const a = x >= bpp ? out[dstRowStart + x - bpp]! : 0;
      const b = y > 0 ? out[prevRowStart + x]! : 0;
      const c = y > 0 && x >= bpp ? out[prevRowStart + x - bpp]! : 0;
      let recon = filt;
      if (filterType === 1) {
        recon = (filt + a) & 0xff;
      } else if (filterType === 2) {
        recon = (filt + b) & 0xff;
      } else if (filterType === 3) {
        recon = (filt + ((a + b) >> 1)) & 0xff;
      } else if (filterType === 4) {
        recon = (filt + paethPredictor(a, b, c)) & 0xff;
      }
      out[dstRowStart + x] = recon;
    }
  }
  return out;
}

function compositeOverWhite(channel: number, alpha: number): number {
  if (alpha >= 255) return channel;
  if (alpha <= 0) return 255;
  return Math.round((channel * alpha + 255 * (255 - alpha)) / 255);
}

function parsePngForPdf(bytes: Uint8Array): DecodedPdfImage | null {
  if (
    bytes.length < 33 ||
    bytes[0] !== 0x89 ||
    bytes[1] !== 0x50 ||
    bytes[2] !== 0x4e ||
    bytes[3] !== 0x47 ||
    bytes[4] !== 0x0d ||
    bytes[5] !== 0x0a ||
    bytes[6] !== 0x1a ||
    bytes[7] !== 0x0a
  ) {
    return null;
  }

  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 6;
  let interlace = 0;
  let palette: Uint8Array | null = null;
  let trns: Uint8Array | null = null;
  const idatChunks: Uint8Array[] = [];
  let totalIdatLen = 0;

  let pos = 8;
  while (pos + 12 <= bytes.length) {
    const chunkLen = readU32BE(bytes, pos);
    const type =
      String.fromCharCode(bytes[pos + 4]!) +
      String.fromCharCode(bytes[pos + 5]!) +
      String.fromCharCode(bytes[pos + 6]!) +
      String.fromCharCode(bytes[pos + 7]!);
    const dataStart = pos + 8;
    const dataEnd = dataStart + chunkLen;
    if (dataEnd + 4 > bytes.length) break;

    if (type === 'IHDR' && chunkLen >= 13) {
      width = readU32BE(bytes, dataStart);
      height = readU32BE(bytes, dataStart + 4);
      bitDepth = bytes[dataStart + 8]!;
      colorType = bytes[dataStart + 9]!;
      interlace = bytes[dataStart + 12]!;
    } else if (type === 'PLTE') {
      palette = bytes.subarray(dataStart, dataEnd);
    } else if (type === 'tRNS') {
      trns = bytes.subarray(dataStart, dataEnd);
    } else if (type === 'IDAT') {
      const chunk = bytes.subarray(dataStart, dataEnd);
      idatChunks.push(chunk);
      totalIdatLen += chunk.length;
    } else if (type === 'IEND') {
      break;
    }

    pos = dataEnd + 4;
  }

  if (width <= 0 || height <= 0 || totalIdatLen === 0 || interlace !== 0) {
    return null;
  }
  if (bitDepth !== 8 && bitDepth !== 16 && !(colorType === 3 && (bitDepth === 1 || bitDepth === 2 || bitDepth === 4))) {
    return null;
  }

  const channels =
    colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : colorType === 4 ? 2 : colorType === 6 ? 4 : 0;
  if (channels === 0) return null;

  const zlibCombined = new Uint8Array(totalIdatLen);
  let off = 0;
  for (const chunk of idatChunks) {
    zlibCombined.set(chunk, off);
    off += chunk.length;
  }

  let inflated: Uint8Array;
  try {
    const stride = Math.ceil((width * channels * bitDepth) / 8);
    inflated = inflateZlib(zlibCombined, height * (stride + 1));
  } catch {
    return null;
  }

  const rawPixels = unfilterPngScanlines(inflated, width, height, channels, bitDepth);
  const rgb = new Uint8Array(width * height * 3);
  const stride = Math.ceil((width * channels * bitDepth) / 8);
  const stepByte = bitDepth === 16 ? 2 : 1;

  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    for (let x = 0; x < width; x++) {
      const dst = (y * width + x) * 3;
      if (colorType === 6) {
        const p = rowOff + x * 4 * stepByte;
        const r = rawPixels[p] ?? 255;
        const g = rawPixels[p + stepByte] ?? 255;
        const b = rawPixels[p + 2 * stepByte] ?? 255;
        const a = rawPixels[p + 3 * stepByte] ?? 255;
        rgb[dst] = compositeOverWhite(r, a);
        rgb[dst + 1] = compositeOverWhite(g, a);
        rgb[dst + 2] = compositeOverWhite(b, a);
      } else if (colorType === 2) {
        const p = rowOff + x * 3 * stepByte;
        rgb[dst] = rawPixels[p] ?? 255;
        rgb[dst + 1] = rawPixels[p + stepByte] ?? 255;
        rgb[dst + 2] = rawPixels[p + 2 * stepByte] ?? 255;
      } else if (colorType === 0) {
        const p = rowOff + x * stepByte;
        const v = rawPixels[p] ?? 255;
        rgb[dst] = v;
        rgb[dst + 1] = v;
        rgb[dst + 2] = v;
      } else if (colorType === 4) {
        const p = rowOff + x * 2 * stepByte;
        const v = rawPixels[p] ?? 255;
        const a = rawPixels[p + stepByte] ?? 255;
        const outV = compositeOverWhite(v, a);
        rgb[dst] = outV;
        rgb[dst + 1] = outV;
        rgb[dst + 2] = outV;
      } else if (colorType === 3 && palette) {
        let palIdx = 0;
        if (bitDepth === 8) {
          palIdx = rawPixels[rowOff + x] ?? 0;
        } else {
          const perByte = 8 / bitDepth;
          const byteVal = rawPixels[rowOff + Math.floor(x / perByte)] ?? 0;
          const shift = 8 - bitDepth * ((x % perByte) + 1);
          palIdx = (byteVal >> shift) & ((1 << bitDepth) - 1);
        }
        const pr = palette[palIdx * 3] ?? 255;
        const pg = palette[palIdx * 3 + 1] ?? 255;
        const pb = palette[palIdx * 3 + 2] ?? 255;
        const pa = trns && palIdx < trns.length ? trns[palIdx]! : 255;
        rgb[dst] = compositeOverWhite(pr, pa);
        rgb[dst + 1] = compositeOverWhite(pg, pa);
        rgb[dst + 2] = compositeOverWhite(pb, pa);
      }
    }
  }

  return {
    width,
    height,
    colorSpace: '/DeviceRGB',
    bitsPerComponent: 8,
    filter: '/FlateDecode',
    data: encodeZlibStored(rgb),
  };
}

/**
 * Decodes a PNG or JPEG base64 data URL into a PDF 1.4-ready Image XObject payload.
 * Returns `null` if the data URL is unsupported or malformed.
 */
export function decodeImageDataUrlForPdf(dataUrl: string): DecodedPdfImage | null {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx < 0) return null;
  const header = dataUrl.slice(0, commaIdx).toLowerCase();
  const b64 = dataUrl.slice(commaIdx + 1);
  if (!header.includes(';base64')) return null;

  const bytes = decodeBase64(b64);
  if (bytes.length < 4) return null;

  if (header.startsWith('data:image/jpeg')) {
    return parseJpegForPdf(bytes);
  }
  if (header.startsWith('data:image/png')) {
    return parsePngForPdf(bytes);
  }
  return null;
}
