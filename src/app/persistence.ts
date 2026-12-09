/**
 * LocalStorage Autosave & .foldorio.json File Import/Export.
 * Offline-first, zero network, classroom-safe against Safari/iPad storage limits.
 */

import { parseDocument, serializeDocument } from '../core/index.ts';
import type { FoldorioDocument, LocaleId } from '../core/index.ts';

const STORAGE_KEYS = {
  document: 'foldorio:v1:document',
  locale: 'foldorio:v1:locale',
  muted: 'foldorio:v1:muted',
  nudgeDismissed: 'foldorio:v1:nudgeDismissed',
} as const;

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch (err) {
    // Gracefully handle QuotaExceededError (e.g. large local photo cutouts) or private browsing
    const isQuota =
      err instanceof DOMException &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22);
    if (isQuota) {
      return false;
    }
    return false;
  }
}

export function loadSavedDocument(): FoldorioDocument | null {
  const raw = safeGetItem(STORAGE_KEYS.document);
  if (!raw) {
    return null;
  }
  try {
    return parseDocument(raw);
  } catch {
    return null;
  }
}

export function saveDocumentToStorage(doc: FoldorioDocument): boolean {
  try {
    const serialized = serializeDocument(doc);
    return safeSetItem(STORAGE_KEYS.document, serialized);
  } catch {
    // Ignore serialization or quota errors during transient states
    return false;
  }
}

export function loadSavedLocale(): LocaleId | null {
  const raw = safeGetItem(STORAGE_KEYS.locale);
  if (raw === 'en' || raw === 'de') {
    return raw;
  }
  return null;
}

export function saveLocaleToStorage(locale: LocaleId): void {
  safeSetItem(STORAGE_KEYS.locale, locale);
}

export function loadSavedMuted(): boolean {
  return safeGetItem(STORAGE_KEYS.muted) === '1';
}

export function saveMutedToStorage(muted: boolean): void {
  safeSetItem(STORAGE_KEYS.muted, muted ? '1' : '0');
}

export function loadNudgeDismissed(): boolean {
  return safeGetItem(STORAGE_KEYS.nudgeDismissed) === '1';
}

export function saveNudgeDismissed(): void {
  safeSetItem(STORAGE_KEYS.nudgeDismissed, '1');
}

export function sanitizeFilename(raw: string, fallback = 'foldorio-world'): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    anchor.remove();
    URL.revokeObjectURL(url);
  }, 500);
}

export function downloadDocumentJson(doc: FoldorioDocument): string {
  const json = serializeDocument(doc);
  const filename = `${sanitizeFilename(doc.title || doc.id)}.foldorio.json`;
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, filename);
  return filename;
}

export function downloadBinaryFile(
  bytes: Uint8Array,
  filename: string,
  mimeType: string,
): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: mimeType });
  triggerBlobDownload(blob, filename);
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, filename);
}

export type DocumentImportResult =
  | { readonly ok: true; readonly document: FoldorioDocument }
  | { readonly ok: false; readonly error: string };

export async function readAndParseDocumentFile(file: File): Promise<DocumentImportResult> {
  try {
    const text = await file.text();
    const document = parseDocument(text);
    return { ok: true, document };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON file';
    return { ok: false, error: message };
  }
}
