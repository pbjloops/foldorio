import type { CompiledScene, ExportOptions, FlatNetResult } from '../types.ts';
import { getExportCopy, resolveSceneTitle } from './shared.ts';
import { exportCricutSvgPages } from './svg.ts';

const CRC32_TABLE = ((): Uint32Array => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    crc = CRC32_TABLE[(crc ^ data[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Pure-TS UTF-8 encoder (zero browser/Node TextEncoder global dependency inside src/core/).
 */
function encodeUtf8(str: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    let code = str.charCodeAt(i);
    if (code < 0x80) {
      bytes.push(code);
    } else if (code < 0x800) {
      bytes.push(0xc0 | (code >>> 6), 0x80 | (code & 0x3f));
    } else if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
      const low = str.charCodeAt(++i);
      code = 0x10000 + (((code - 0xd800) << 10) | (low - 0xdc00));
      bytes.push(
        0xf0 | (code >>> 18),
        0x80 | ((code >>> 12) & 0x3f),
        0x80 | ((code >>> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    } else {
      bytes.push(0xe0 | (code >>> 12), 0x80 | ((code >>> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
  }
  return new Uint8Array(bytes);
}

function writeUint16LE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
}

function writeUint32LE(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff;
  buf[offset + 1] = (val >>> 8) & 0xff;
  buf[offset + 2] = (val >>> 16) & 0xff;
  buf[offset + 3] = (val >>> 24) & 0xff;
}

/**
 * Pure-TS zero-dependency RFC-compliant store-only (method 0) PKZIP archive generator
 * with IEEE CRC-32 checksums and UTF-8 filename flags.
 */
export function createZipArchive(
  files: readonly { readonly name: string; readonly data: Uint8Array | string }[],
): Uint8Array {
  const dosTime = 0x0000;
  const dosDate = 0x5821; // 2024-01-01
  const utf8Flag = 0x0800;

  interface PreparedEntry {
    readonly nameBytes: Uint8Array;
    readonly data: Uint8Array;
    readonly crc: number;
    readonly localHeaderOffset: number;
  }

  let totalLocalBytes = 0;
  let totalCentralBytes = 0;
  const prepared: PreparedEntry[] = [];

  for (const entry of files) {
    const nameBytes = encodeUtf8(entry.name);
    const data = typeof entry.data === 'string' ? encodeUtf8(entry.data) : entry.data;
    const crc = crc32(data);
    prepared.push({
      nameBytes,
      data,
      crc,
      localHeaderOffset: totalLocalBytes,
    });
    totalLocalBytes += 30 + nameBytes.length + data.length;
    totalCentralBytes += 46 + nameBytes.length;
  }

  const eocdBytes = 22;
  const out = new Uint8Array(totalLocalBytes + totalCentralBytes + eocdBytes);

  // 1. Local file headers + stored payloads
  let cursor = 0;
  for (const item of prepared) {
    writeUint32LE(out, cursor, 0x04034b50); // PK\x03\x04
    writeUint16LE(out, cursor + 4, 20);
    writeUint16LE(out, cursor + 6, utf8Flag);
    writeUint16LE(out, cursor + 8, 0); // Method 0 (store)
    writeUint16LE(out, cursor + 10, dosTime);
    writeUint16LE(out, cursor + 12, dosDate);
    writeUint32LE(out, cursor + 14, item.crc);
    writeUint32LE(out, cursor + 18, item.data.length);
    writeUint32LE(out, cursor + 22, item.data.length);
    writeUint16LE(out, cursor + 26, item.nameBytes.length);
    writeUint16LE(out, cursor + 28, 0);
    out.set(item.nameBytes, cursor + 30);
    out.set(item.data, cursor + 30 + item.nameBytes.length);
    cursor += 30 + item.nameBytes.length + item.data.length;
  }

  const centralDirOffset = cursor;

  // 2. Central directory headers
  for (const item of prepared) {
    writeUint32LE(out, cursor, 0x02014b50); // PK\x01\x02
    writeUint16LE(out, cursor + 4, 20);
    writeUint16LE(out, cursor + 6, 20);
    writeUint16LE(out, cursor + 8, utf8Flag);
    writeUint16LE(out, cursor + 10, 0);
    writeUint16LE(out, cursor + 12, dosTime);
    writeUint16LE(out, cursor + 14, dosDate);
    writeUint32LE(out, cursor + 16, item.crc);
    writeUint32LE(out, cursor + 20, item.data.length);
    writeUint32LE(out, cursor + 24, item.data.length);
    writeUint16LE(out, cursor + 28, item.nameBytes.length);
    writeUint16LE(out, cursor + 30, 0);
    writeUint16LE(out, cursor + 32, 0);
    writeUint16LE(out, cursor + 34, 0);
    writeUint16LE(out, cursor + 36, 0);
    writeUint32LE(out, cursor + 38, 0);
    writeUint32LE(out, cursor + 42, item.localHeaderOffset);
    out.set(item.nameBytes, cursor + 46);
    cursor += 46 + item.nameBytes.length;
  }

  // 3. End of central directory record (EOCD)
  writeUint32LE(out, cursor, 0x06054b50); // PK\x05\x06
  writeUint16LE(out, cursor + 4, 0);
  writeUint16LE(out, cursor + 6, 0);
  writeUint16LE(out, cursor + 8, prepared.length);
  writeUint16LE(out, cursor + 10, prepared.length);
  writeUint32LE(out, cursor + 12, totalCentralBytes);
  writeUint32LE(out, cursor + 16, centralDirOffset);
  writeUint16LE(out, cursor + 20, 0);

  return out;
}

function buildReadmeText(
  scene: CompiledScene,
  filenames: readonly string[],
  options?: ExportOptions,
): string {
  const locale = options?.locale ?? scene.document.print.locale ?? 'en';
  const pageSize = options?.pageSize ?? scene.document.print.pageSize ?? 'A4';
  const colorMode = options?.colorMode ?? scene.document.print.colorMode ?? 'color';
  const copy = getExportCopy(locale);
  const title = resolveSceneTitle(scene, locale);
  const modeLabel = colorMode === 'coloring-page' ? copy.coloringModeTag : copy.colorModeTag;

  if (locale === 'de') {
    return [
      `Foldorio - 96-DPI Cricut / Plotter SVG-Paket (${pageSize})`,
      `Szene: ${title}`,
      `Papier: ${scene.paperStock.gsm} g/m² (${scene.paperStock.thicknessMm} mm)`,
      `Modus: ${modeLabel}`,
      `Bögen (${filenames.length}): ${filenames.join(', ')}`,
      '',
      'Hinweise für Cricut Design Space / Silhouette Studio (96 DPI, exakte px-Maße):',
      '- Gruppe #artwork: Farbfüllungen mit 1,5 mm Beschnitt oder Ausmal-Konturen (Print-then-Cut).',
      '- Gruppe #cut: Durchgehende Schnittpfade (Aktion: Schneiden / Cut).',
      '- Gruppe #score-mountain: Bergfalten ohne Strichelung (Aktion: Falzen / Score).',
      '- Gruppe #score-valley: Talfalten ohne Strichelung (Aktion: Falzen / Score).',
      '- Gruppe #annotations: Klebelaschen-Schraffur, Nummern & 50-mm-Kontrolllineal (nicht schneiden).',
      '- Vor dem Schneiden das 50-mm-Kontrolllineal nachmessen.',
    ].join('\n');
  }

  return [
    `Foldorio - 96-DPI Cricut / Plotter SVG Bundle (${pageSize})`,
    `Scene: ${title}`,
    `Paper: ${scene.paperStock.gsm} gsm (${scene.paperStock.thicknessMm} mm)`,
    `Mode: ${modeLabel}`,
    `Sheets (${filenames.length}): ${filenames.join(', ')}`,
    '',
    'Cricut Design Space / Silhouette Studio import guide (96 DPI, exact px dimensions):',
    '- Group #artwork: Matte color fills with 1.5 mm outer bleed or B&W coloring outlines.',
    '- Group #cut: Continuous outer cut perimeters with zero interior slits (assign Cut).',
    '- Group #score-mountain: Solid un-dashed mountain score lines (assign Score).',
    '- Group #score-valley: Solid un-dashed valley score lines (assign Score).',
    '- Group #annotations: 45 deg glue-tab hatching, circled numbers & 50 mm calibration ruler (do not cut).',
    '- Always verify the 50 mm calibration ruler before cutting cardstock.',
  ].join('\n');
}

/**
 * Exports all 96-DPI Cricut SVG sheets + bilingual README.txt as a pure-TS PKZIP archive.
 */
export function exportCricutZipBundle(
  scene: CompiledScene,
  flatNet: FlatNetResult,
  options?: ExportOptions,
): Uint8Array {
  const pages = exportCricutSvgPages(scene, flatNet, options);
  const filenames = pages.map((p) => p.filename);

  const files: Array<{ readonly name: string; readonly data: Uint8Array | string }> = pages.map(
    (p) => ({
      name: p.filename,
      data: p.svg,
    }),
  );
  files.push({
    name: 'README.txt',
    data: buildReadmeText(scene, filenames, options),
  });

  return createZipArchive(files);
}
