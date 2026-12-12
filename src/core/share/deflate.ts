/**
 * Pure TypeScript RFC-1951 Raw Deflate (LZ77 + Stored / Fixed / Dynamic Huffman) & Inflate (MIT License).
 * Zero Node APIs (`zlib`), zero browser APIs (`CompressionStream`), zero external dependencies.
 */

const LENGTH_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131,
  163, 195, 227, 258,
] as const;

const LENGTH_EXTRA = [
  0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
] as const;

const DIST_BASE = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049,
  3073, 4097, 6145, 8193, 12289, 16385, 24577,
] as const;

const DIST_EXTRA = [
  0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
] as const;

const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15] as const;

const MAX_INFLATE_BYTES = 2 * 1024 * 1024; // 2 MiB safety cap against deflate bombs

function reverseBits(code: number, bitLen: number): number {
  let out = 0;
  let v = code;
  for (let i = 0; i < bitLen; i++) {
    out = (out << 1) | (v & 1);
    v >>>= 1;
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// Bit Reader & Bit Writer (LSB-first per RFC-1951 Section 3.1.1)
// ─────────────────────────────────────────────────────────────────────────────

class BitReader {
  private bytePos = 0;
  private bitBuf = 0;
  private bitCount = 0;
  private readonly data: Uint8Array;

  constructor(data: Uint8Array) {
    this.data = data;
  }

  readBits(n: number): number {
    if (n === 0) return 0;
    while (this.bitCount < n) {
      if (this.bytePos >= this.data.length) {
        throw new Error('Unexpected end of raw deflate stream');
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
      throw new Error('Unexpected end of stored deflate block header');
    }
    const lo = this.data[this.bytePos++]!;
    const hi = this.data[this.bytePos++]!;
    return lo | (hi << 8);
  }

  readBytes(count: number): Uint8Array {
    this.alignToByte();
    if (this.bytePos + count > this.data.length) {
      throw new Error('Unexpected end of stored deflate block payload');
    }
    const slice = this.data.subarray(this.bytePos, this.bytePos + count);
    this.bytePos += count;
    return slice;
  }
}

class BitWriter {
  private buf: Uint8Array;
  private len = 0;
  private bitBuf = 0;
  private bitCount = 0;

  constructor(initialCapacity = 512) {
    this.buf = new Uint8Array(Math.max(64, initialCapacity));
  }

  private ensure(extra: number): void {
    const needed = this.len + extra;
    if (needed <= this.buf.length) return;
    let cap = this.buf.length * 2;
    while (cap < needed) cap *= 2;
    const next = new Uint8Array(cap);
    next.set(this.buf.subarray(0, this.len), 0);
    this.buf = next;
  }

  writeBits(value: number, n: number): void {
    if (n === 0) return;
    this.bitBuf |= (value & ((1 << n) - 1)) << this.bitCount;
    this.bitCount += n;
    while (this.bitCount >= 8) {
      this.ensure(1);
      this.buf[this.len++] = this.bitBuf & 0xff;
      this.bitBuf >>>= 8;
      this.bitCount -= 8;
    }
  }

  flushToByte(): void {
    if (this.bitCount > 0) {
      this.ensure(1);
      this.buf[this.len++] = this.bitBuf & 0xff;
      this.bitBuf = 0;
      this.bitCount = 0;
    }
  }

  writeRawBytes(bytes: Uint8Array): void {
    this.flushToByte();
    this.ensure(bytes.length);
    this.buf.set(bytes, this.len);
    this.len += bytes.length;
  }

  toUint8Array(): Uint8Array {
    this.flushToByte();
    return this.buf.slice(0, this.len);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Huffman Decoding Tables (RFC-1951 Section 3.2.2)
// ─────────────────────────────────────────────────────────────────────────────

interface HuffmanDecodeTable {
  readonly counts: Int32Array;
  readonly symbols: Int32Array;
  readonly maxBits: number;
}

function buildDecodeTable(lengths: readonly number[]): HuffmanDecodeTable {
  let maxBits = 0;
  for (let i = 0; i < lengths.length; i++) {
    const l = lengths[i]!;
    if (l > maxBits) maxBits = l;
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

function decodeSymbol(reader: BitReader, table: HuffmanDecodeTable): number {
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
  throw new Error('Invalid Huffman code in raw deflate stream');
}

const FIXED_LIT_LENGTHS: readonly number[] = (() => {
  const lens = new Array<number>(288);
  for (let i = 0; i <= 143; i++) lens[i] = 8;
  for (let i = 144; i <= 255; i++) lens[i] = 9;
  for (let i = 256; i <= 279; i++) lens[i] = 7;
  for (let i = 280; i <= 287; i++) lens[i] = 8;
  return lens;
})();

const FIXED_DIST_LENGTHS: readonly number[] = new Array<number>(32).fill(5);
const FIXED_LIT_DECODE = buildDecodeTable(FIXED_LIT_LENGTHS);
const FIXED_DIST_DECODE = buildDecodeTable(FIXED_DIST_LENGTHS);

// ─────────────────────────────────────────────────────────────────────────────
// Pure-TS RFC-1951 Inflate (BTYPE 0, 1, 2)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Decompresses a raw RFC-1951 deflate byte stream (supports stored block type 0,
 * fixed Huffman type 1, and dynamic Huffman type 2).
 */
export function inflateRaw(input: Uint8Array): Uint8Array {
  if (input.length === 0) {
    throw new Error('Empty raw deflate stream');
  }

  const reader = new BitReader(input);
  let out = new Uint8Array(Math.max(256, input.length * 3));
  let outLen = 0;

  const ensureCap = (extra: number): void => {
    const needed = outLen + extra;
    if (needed > MAX_INFLATE_BYTES) {
      throw new Error('Inflated payload exceeds maximum allowed size');
    }
    if (needed <= out.length) return;
    let cap = out.length * 2;
    while (cap < needed) cap *= 2;
    const next = new Uint8Array(Math.min(cap, MAX_INFLATE_BYTES));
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
        throw new Error('Corrupt stored block length in raw deflate stream');
      }
      const chunk = reader.readBytes(len);
      ensureCap(len);
      out.set(chunk, outLen);
      outLen += len;
      continue;
    }

    let litTable: HuffmanDecodeTable;
    let distTable: HuffmanDecodeTable;

    if (btype === 1) {
      litTable = FIXED_LIT_DECODE;
      distTable = FIXED_DIST_DECODE;
    } else if (btype === 2) {
      const hlit = reader.readBits(5) + 257;
      const hdist = reader.readBits(5) + 1;
      const hclen = reader.readBits(4) + 4;

      const clLens = new Array<number>(19).fill(0);
      for (let i = 0; i < hclen; i++) {
        clLens[CL_ORDER[i]!] = reader.readBits(3);
      }
      const clTable = buildDecodeTable(clLens);

      const totalCodes = hlit + hdist;
      const allLens = new Array<number>(totalCodes).fill(0);
      let idx = 0;
      while (idx < totalCodes) {
        const sym = decodeSymbol(reader, clTable);
        if (sym < 16) {
          allLens[idx++] = sym;
        } else if (sym === 16) {
          if (idx === 0) {
            throw new Error('Invalid RLE code 16 at start of code lengths');
          }
          const repeat = reader.readBits(2) + 3;
          const prev = allLens[idx - 1]!;
          for (let r = 0; r < repeat && idx < totalCodes; r++) {
            allLens[idx++] = prev;
          }
        } else if (sym === 17) {
          const repeat = reader.readBits(3) + 3;
          for (let r = 0; r < repeat && idx < totalCodes; r++) {
            allLens[idx++] = 0;
          }
        } else if (sym === 18) {
          const repeat = reader.readBits(7) + 11;
          for (let r = 0; r < repeat && idx < totalCodes; r++) {
            allLens[idx++] = 0;
          }
        } else {
          throw new Error(`Invalid code length symbol ${sym}`);
        }
      }
      litTable = buildDecodeTable(allLens.slice(0, hlit));
      distTable = buildDecodeTable(allLens.slice(hlit));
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
          throw new Error(`Invalid deflate length symbol ${sym}`);
        }
        const length = LENGTH_BASE[lenIdx]! + reader.readBits(LENGTH_EXTRA[lenIdx]!);
        const distSym = decodeSymbol(reader, distTable);
        if (distSym < 0 || distSym >= DIST_BASE.length) {
          throw new Error(`Invalid deflate distance symbol ${distSym}`);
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

  return out.slice(0, outLen);
}

// ─────────────────────────────────────────────────────────────────────────────
// Canonical Huffman Encoding Tables & Length-Limited Tree Builder
// ─────────────────────────────────────────────────────────────────────────────

interface HuffmanEncodeTable {
  readonly codes: Uint16Array; // bit-reversed LSB-first codes ready for BitWriter
  readonly lengths: Uint8Array;
}

function buildEncodeTable(lengths: readonly number[]): HuffmanEncodeTable {
  const n = lengths.length;
  let maxBits = 0;
  for (let i = 0; i < n; i++) {
    if (lengths[i]! > maxBits) maxBits = lengths[i]!;
  }
  const blCount = new Int32Array(maxBits + 1);
  for (let i = 0; i < n; i++) {
    const l = lengths[i]!;
    if (l > 0) blCount[l] = blCount[l]! + 1;
  }
  const nextCode = new Int32Array(maxBits + 1);
  let code = 0;
  for (let bits = 1; bits <= maxBits; bits++) {
    code = (code + blCount[bits - 1]!) << 1;
    nextCode[bits] = code;
  }

  const codes = new Uint16Array(n);
  const lens = new Uint8Array(n);
  for (let sym = 0; sym < n; sym++) {
    const l = lengths[sym]!;
    lens[sym] = l;
    if (l > 0) {
      const canonical = nextCode[l]!;
      nextCode[l] = canonical + 1;
      codes[sym] = reverseBits(canonical, l);
    }
  }
  return { codes, lengths: lens };
}

const FIXED_LIT_ENCODE = buildEncodeTable(FIXED_LIT_LENGTHS);
const FIXED_DIST_ENCODE = buildEncodeTable(FIXED_DIST_LENGTHS);

interface HuffNode {
  readonly freq: number;
  readonly sym: number; // >= 0 for leaf, -1 for internal
  readonly left?: HuffNode;
  readonly right?: HuffNode;
}

function buildCodeLengths(freqs: readonly number[], maxBits: number): number[] {
  const n = freqs.length;
  const lengths = new Array<number>(n).fill(0);
  const active: HuffNode[] = [];
  for (let sym = 0; sym < n; sym++) {
    const f = freqs[sym]!;
    if (f > 0) {
      active.push({ freq: f, sym });
    }
  }

  if (active.length === 0) {
    return lengths;
  }
  if (active.length === 1) {
    lengths[active[0]!.sym] = 1;
    return lengths;
  }

  // Build standard binary Huffman tree
  const nodes: HuffNode[] = [...active];
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.freq - b.freq || a.sym - b.sym);
    const left = nodes.shift()!;
    const right = nodes.shift()!;
    nodes.push({ freq: left.freq + right.freq, sym: -1, left, right });
  }

  let maxDepth = 0;
  const walk = (node: HuffNode, depth: number): void => {
    if (node.sym >= 0) {
      lengths[node.sym] = depth;
      if (depth > maxDepth) maxDepth = depth;
      return;
    }
    if (node.left) walk(node.left, depth + 1);
    if (node.right) walk(node.right, depth + 1);
  };
  walk(nodes[0]!, 0);

  if (maxDepth <= maxBits) {
    return lengths;
  }

  // Length-limit normalization preserving exact Kraft sum = 2^maxBits
  const targetKraft = 1 << maxBits;
  const activeSyms = active.map((a) => a.sym).sort((a, b) => freqs[a]! - freqs[b]!);

  for (const sym of activeSyms) {
    if (lengths[sym]! > maxBits) {
      lengths[sym] = maxBits;
    }
  }

  let kraft = 0;
  for (const sym of activeSyms) {
    kraft += 1 << (maxBits - lengths[sym]!);
  }

  // Fix oversubscription (kraft > targetKraft) by lengthening lowest-frequency symbols with len < maxBits
  while (kraft > targetKraft) {
    let bestSym = -1;
    for (let i = 0; i < activeSyms.length; i++) {
      const sym = activeSyms[i]!;
      if (lengths[sym]! < maxBits) {
        bestSym = sym;
        break;
      }
    }
    if (bestSym < 0) break;
    const oldLen = lengths[bestSym]!;
    lengths[bestSym] = oldLen + 1;
    kraft -= 1 << (maxBits - oldLen - 1);
  }

  // Fix undersubscription (kraft < targetKraft) by shortening highest-frequency symbols where safe
  while (kraft < targetKraft) {
    let progressed = false;
    for (let i = activeSyms.length - 1; i >= 0; i--) {
      const sym = activeSyms[i]!;
      const curLen = lengths[sym]!;
      if (curLen <= 1) continue;
      const gain = 1 << (maxBits - curLen);
      if (kraft + gain <= targetKraft) {
        lengths[sym] = curLen - 1;
        kraft += gain;
        progressed = true;
        break;
      }
    }
    if (!progressed) break;
  }

  return lengths;
}

// ─────────────────────────────────────────────────────────────────────────────
// LZ77 Tokenization (3-byte hash chain + lazy matching)
// ─────────────────────────────────────────────────────────────────────────────

const WINDOW_SIZE = 32768;
const MIN_MATCH = 3;
const MAX_MATCH = 258;
const HASH_BITS = 14;
const HASH_SIZE = 1 << HASH_BITS;
const HASH_MASK = HASH_SIZE - 1;
const MAX_CHAIN_STEPS = 64;

interface LzToken {
  readonly isMatch: boolean;
  readonly litOrLen: number; // literal 0..255 or match length 3..258
  readonly dist: number; // 0 for literal, 1..32768 for match
}

function hash3(data: Uint8Array, pos: number): number {
  return (((data[pos]! << 10) ^ (data[pos + 1]! << 5) ^ data[pos + 2]!) & HASH_MASK) >>> 0;
}

function findBestMatch(
  data: Uint8Array,
  pos: number,
  head: Int32Array,
  prev: Int32Array,
  h: number,
): { readonly len: number; readonly dist: number } {
  const maxLen = Math.min(MAX_MATCH, data.length - pos);
  if (maxLen < MIN_MATCH) return { len: 0, dist: 0 };

  let bestLen = 0;
  let bestDist = 0;
  let candidate = head[h]!;
  let steps = 0;
  const minPos = Math.max(0, pos - WINDOW_SIZE);

  while (candidate >= minPos && steps < MAX_CHAIN_STEPS) {
    steps++;
    const dist = pos - candidate;
    if (dist > 0 && dist <= WINDOW_SIZE) {
      // Quick end-byte filter when we already have a match
      if (
        bestLen < MIN_MATCH ||
        (data[candidate + bestLen] === data[pos + bestLen] && data[candidate] === data[pos])
      ) {
        let len = 0;
        while (len < maxLen && data[candidate + len] === data[pos + len]) {
          len++;
        }
        if (len >= MIN_MATCH && len > bestLen) {
          bestLen = len;
          bestDist = dist;
          if (bestLen >= maxLen) break;
        }
      }
    }
    const nextCand = prev[candidate & (WINDOW_SIZE - 1)]!;
    if (nextCand >= candidate) break;
    candidate = nextCand;
  }

  return { len: bestLen, dist: bestDist };
}

function tokenizeLz77(data: Uint8Array): readonly LzToken[] {
  const n = data.length;
  const tokens: LzToken[] = [];
  if (n === 0) return tokens;

  const head = new Int32Array(HASH_SIZE).fill(-1);
  const prev = new Int32Array(WINDOW_SIZE).fill(-1);

  const insertHash = (pos: number): number => {
    const h = hash3(data, pos);
    prev[pos & (WINDOW_SIZE - 1)] = head[h]!;
    head[h] = pos;
    return h;
  };

  let pos = 0;
  while (pos < n) {
    if (pos + MIN_MATCH <= n) {
      const h = hash3(data, pos);
      const match = findBestMatch(data, pos, head, prev, h);
      insertHash(pos);

      if (match.len >= MIN_MATCH) {
        // Lazy matching: check if pos + 1 yields a strictly longer match
        if (pos + 1 + MIN_MATCH <= n && match.len < 64) {
          const hNext = hash3(data, pos + 1);
          const nextMatch = findBestMatch(data, pos + 1, head, prev, hNext);
          if (nextMatch.len > match.len + 1) {
            tokens.push({ isMatch: false, litOrLen: data[pos]!, dist: 0 });
            pos++;
            continue;
          }
        }

        tokens.push({ isMatch: true, litOrLen: match.len, dist: match.dist });
        const limit = Math.min(pos + match.len, n - MIN_MATCH + 1);
        for (let i = pos + 1; i < limit; i++) {
          insertHash(i);
        }
        pos += match.len;
        continue;
      }
    }

    tokens.push({ isMatch: false, litOrLen: data[pos]!, dist: 0 });
    pos++;
  }

  return tokens;
}

function lengthToCode(len: number): { readonly sym: number; readonly extraBits: number; readonly extraVal: number } {
  for (let i = LENGTH_BASE.length - 1; i >= 0; i--) {
    const base = LENGTH_BASE[i]!;
    if (len >= base) {
      return { sym: 257 + i, extraBits: LENGTH_EXTRA[i]!, extraVal: len - base };
    }
  }
  return { sym: 257, extraBits: 0, extraVal: 0 };
}

function distToCode(dist: number): { readonly sym: number; readonly extraBits: number; readonly extraVal: number } {
  for (let i = DIST_BASE.length - 1; i >= 0; i--) {
    const base = DIST_BASE[i]!;
    if (dist >= base) {
      return { sym: i, extraBits: DIST_EXTRA[i]!, extraVal: dist - base };
    }
  }
  return { sym: 0, extraBits: 0, extraVal: 0 };
}

function encodeStoredBlocks(input: Uint8Array): Uint8Array {
  const maxBlock = 65535;
  const numBlocks = Math.max(1, Math.ceil(input.length / maxBlock));
  const out = new Uint8Array(numBlocks * 5 + input.length);
  let outPos = 0;
  let offset = 0;

  for (let b = 0; b < numBlocks; b++) {
    const isLast = b === numBlocks - 1;
    const blockLen = Math.min(maxBlock, input.length - offset);
    out[outPos++] = isLast ? 0x01 : 0x00;
    out[outPos++] = blockLen & 0xff;
    out[outPos++] = (blockLen >> 8) & 0xff;
    const nlen = blockLen ^ 0xffff;
    out[outPos++] = nlen & 0xff;
    out[outPos++] = (nlen >> 8) & 0xff;
    if (blockLen > 0) {
      out.set(input.subarray(offset, offset + blockLen), outPos);
      outPos += blockLen;
      offset += blockLen;
    }
  }

  return out;
}

function emitTokensWithTables(
  writer: BitWriter,
  tokens: readonly LzToken[],
  litTable: HuffmanEncodeTable,
  distTable: HuffmanEncodeTable,
): void {
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (!tok.isMatch) {
      const sym = tok.litOrLen;
      writer.writeBits(litTable.codes[sym]!, litTable.lengths[sym]!);
    } else {
      const lc = lengthToCode(tok.litOrLen);
      writer.writeBits(litTable.codes[lc.sym]!, litTable.lengths[lc.sym]!);
      if (lc.extraBits > 0) writer.writeBits(lc.extraVal, lc.extraBits);

      const dc = distToCode(tok.dist);
      writer.writeBits(distTable.codes[dc.sym]!, distTable.lengths[dc.sym]!);
      if (dc.extraBits > 0) writer.writeBits(dc.extraVal, dc.extraBits);
    }
  }
  // End-of-block symbol 256
  writer.writeBits(litTable.codes[256]!, litTable.lengths[256]!);
}

function encodeFixedHuffmanBlock(tokens: readonly LzToken[]): Uint8Array {
  const writer = new BitWriter(Math.max(64, tokens.length));
  writer.writeBits(1, 1); // BFINAL = 1
  writer.writeBits(1, 2); // BTYPE = 01 (Fixed Huffman)
  emitTokensWithTables(writer, tokens, FIXED_LIT_ENCODE, FIXED_DIST_ENCODE);
  return writer.toUint8Array();
}

interface ClToken {
  readonly sym: number;
  readonly extraBits: number;
  readonly extraVal: number;
}

function rleCodeLengths(lengths: readonly number[]): readonly ClToken[] {
  const out: ClToken[] = [];
  const n = lengths.length;
  let i = 0;
  while (i < n) {
    const val = lengths[i]!;
    let run = 1;
    while (i + run < n && lengths[i + run] === val) {
      run++;
    }
    if (val === 0) {
      let rem = run;
      while (rem > 0) {
        if (rem >= 11) {
          const take = Math.min(138, rem);
          out.push({ sym: 18, extraBits: 7, extraVal: take - 11 });
          rem -= take;
        } else if (rem >= 3) {
          const take = Math.min(10, rem);
          out.push({ sym: 17, extraBits: 3, extraVal: take - 3 });
          rem -= take;
        } else {
          out.push({ sym: 0, extraBits: 0, extraVal: 0 });
          rem--;
        }
      }
    } else {
      out.push({ sym: val, extraBits: 0, extraVal: 0 });
      let rem = run - 1;
      while (rem > 0) {
        if (rem >= 3) {
          const take = Math.min(6, rem);
          out.push({ sym: 16, extraBits: 2, extraVal: take - 3 });
          rem -= take;
        } else {
          out.push({ sym: val, extraBits: 0, extraVal: 0 });
          rem--;
        }
      }
    }
    i += run;
  }
  return out;
}

function encodeDynamicHuffmanBlock(tokens: readonly LzToken[]): Uint8Array {
  const litFreqs = new Array<number>(286).fill(0);
  const distFreqs = new Array<number>(30).fill(0);
  litFreqs[256] = 1; // EOB always present once

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (!tok.isMatch) {
      litFreqs[tok.litOrLen] = litFreqs[tok.litOrLen]! + 1;
    } else {
      const lc = lengthToCode(tok.litOrLen);
      const dc = distToCode(tok.dist);
      litFreqs[lc.sym] = litFreqs[lc.sym]! + 1;
      distFreqs[dc.sym] = distFreqs[dc.sym]! + 1;
    }
  }

  // Ensure distance tree always has at least 1 active symbol (and valid complete tree)
  let distActiveCount = 0;
  for (let i = 0; i < distFreqs.length; i++) {
    if (distFreqs[i]! > 0) distActiveCount++;
  }
  if (distActiveCount === 0) {
    distFreqs[0] = 1;
    distFreqs[1] = 1;
  } else if (distActiveCount === 1) {
    const dummy = distFreqs[0]! > 0 ? 1 : 0;
    distFreqs[dummy] = 1;
  }

  const litLens = buildCodeLengths(litFreqs, 15);
  const distLens = buildCodeLengths(distFreqs, 15);

  let hlit = 286;
  while (hlit > 257 && litLens[hlit - 1] === 0) hlit--;
  let hdist = 30;
  while (hdist > 1 && distLens[hdist - 1] === 0) hdist--;

  const combinedLens = [...litLens.slice(0, hlit), ...distLens.slice(0, hdist)];
  const clTokens = rleCodeLengths(combinedLens);

  const clFreqs = new Array<number>(19).fill(0);
  for (const t of clTokens) {
    clFreqs[t.sym] = clFreqs[t.sym]! + 1;
  }
  const clLens = buildCodeLengths(clFreqs, 7);

  let hclen = 19;
  while (hclen > 4 && clLens[CL_ORDER[hclen - 1]!] === 0) {
    hclen--;
  }

  const clTable = buildEncodeTable(clLens);
  const litTable = buildEncodeTable(litLens);
  const distTable = buildEncodeTable(distLens);

  const writer = new BitWriter(Math.max(64, tokens.length));
  writer.writeBits(1, 1); // BFINAL = 1
  writer.writeBits(2, 2); // BTYPE = 10 (Dynamic Huffman)
  writer.writeBits(hlit - 257, 5);
  writer.writeBits(hdist - 1, 5);
  writer.writeBits(hclen - 4, 4);

  for (let i = 0; i < hclen; i++) {
    writer.writeBits(clLens[CL_ORDER[i]!]!, 3);
  }

  for (const t of clTokens) {
    writer.writeBits(clTable.codes[t.sym]!, clTable.lengths[t.sym]!);
    if (t.extraBits > 0) {
      writer.writeBits(t.extraVal, t.extraBits);
    }
  }

  emitTokensWithTables(writer, tokens, litTable, distTable);
  return writer.toUint8Array();
}

/**
 * Compresses arbitrary bytes into a standards-compliant raw RFC-1951 deflate stream.
 * Evaluates stored, fixed Huffman + LZ77, and dynamic Huffman + LZ77 and picks the smallest output.
 */
export function deflateRaw(input: Uint8Array): Uint8Array {
  if (input.length === 0) {
    // Minimal 2-byte final fixed-Huffman empty block (BFINAL=1, BTYPE=01, EOB=0000000)
    return new Uint8Array([0x03, 0x00]);
  }

  const tokens = tokenizeLz77(input);
  const fixed = encodeFixedHuffmanBlock(tokens);

  let best = fixed;
  if (input.length >= 24) {
    const dynamic = encodeDynamicHuffmanBlock(tokens);
    if (dynamic.length < best.length) {
      best = dynamic;
    }
  }

  // Only compare stored when payload is small or incompressible
  const storedSize = Math.max(1, Math.ceil(input.length / 65535)) * 5 + input.length;
  if (storedSize < best.length) {
    best = encodeStoredBlocks(input);
  }

  return best;
}
