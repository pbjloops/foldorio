/**
 * LocalStorage Autosave, Offline "My Saved Worlds" Library (IndexedDB + localStorage fallback),
 * & .foldorio.json / .foldorio-book.json File Import/Export.
 * Offline-first, zero network, classroom-safe against Safari/iPad storage limits.
 */

import { parseBookDocument, serializeBookDocument } from '../core/book/index.ts';
import { parseDocument, serializeDocument } from '../core/model/index.ts';
import { FOLDORIO_SCHEMA_VERSION } from '../core/types.ts';
import type { FoldorioBookDocument, FoldorioDocument, LocaleId } from '../core/types.ts';

const STORAGE_KEYS = {
  document: 'foldorio:v1:document',
  book: 'foldorio:v1:book',
  bookSpreadIndex: 'foldorio:v1:bookSpreadIndex',
  locale: 'foldorio:v1:locale',
  muted: 'foldorio:v1:muted',
  nudgeDismissed: 'foldorio:v1:nudgeDismissed',
  libraryFallback: 'foldorio:v1:library',
} as const;

export const LIBRARY_DB_NAME = 'foldorio-library-v1';
export const LIBRARY_STORE_NAME = 'entries';
export const LIBRARY_MAX_ENTRIES = 24;
export const MAX_IMPORT_FILE_BYTES = 10 * 1024 * 1024; // 10 MiB safety cap for local JSON imports
const MAX_THUMBNAIL_DATA_URL_BYTES = 512 * 1024;
const SAFE_THUMBNAIL_DATA_URL_RE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=\s]{8,}$/i;

function sanitizeThumbnailDataUrl(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_THUMBNAIL_DATA_URL_BYTES) {
    return '';
  }
  return SAFE_THUMBNAIL_DATA_URL_RE.test(trimmed) ? trimmed : '';
}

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

function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors in restricted environments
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

export interface SavedBookState {
  readonly book: FoldorioBookDocument;
  readonly activeSpreadIndex: number;
}

export function loadSavedBook(): SavedBookState | null {
  const raw = safeGetItem(STORAGE_KEYS.book);
  if (!raw) {
    return null;
  }
  try {
    const book = parseBookDocument(raw);
    const idxRaw = Number(safeGetItem(STORAGE_KEYS.bookSpreadIndex) ?? '0');
    const activeSpreadIndex =
      Number.isFinite(idxRaw) && idxRaw >= 0 && idxRaw < book.spreads.length
        ? Math.floor(idxRaw)
        : 0;
    return { book, activeSpreadIndex };
  } catch {
    return null;
  }
}

export function saveBookToStorage(book: FoldorioBookDocument, activeSpreadIndex: number): boolean {
  try {
    const serialized = serializeBookDocument(book);
    const ok = safeSetItem(STORAGE_KEYS.book, serialized);
    if (ok) {
      safeSetItem(STORAGE_KEYS.bookSpreadIndex, String(activeSpreadIndex));
    }
    return ok;
  } catch {
    return false;
  }
}

export function clearBookFromStorage(): void {
  safeRemoveItem(STORAGE_KEYS.book);
  safeRemoveItem(STORAGE_KEYS.bookSpreadIndex);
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

export function downloadBookJson(book: FoldorioBookDocument): string {
  const json = serializeBookDocument(book);
  const filename = `${sanitizeFilename(book.title || book.id, 'foldorio-book')}.foldorio-book.json`;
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

export type FileImportResult =
  | { readonly ok: true; readonly kind: 'document'; readonly document: FoldorioDocument }
  | { readonly ok: true; readonly kind: 'book'; readonly book: FoldorioBookDocument }
  | { readonly ok: true; readonly kind: 'backup'; readonly backup: FoldorioWorkspaceBackup }
  | { readonly ok: false; readonly isBookFile: boolean; readonly isBackupFile?: boolean; readonly error: string };

export async function readAndParseDocumentFile(file: File): Promise<DocumentImportResult> {
  try {
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      return { ok: false, error: 'File exceeds maximum supported size (10 MB)' };
    }
    const text = await file.text();
    const document = parseDocument(text);
    return { ok: true, document };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON file';
    return { ok: false, error: message };
  }
}

export async function readAndParseAnyFile(file: File): Promise<FileImportResult> {
  const lowerName = file.name.toLowerCase();
  let isBookFile = lowerName.endsWith('.foldorio-book.json');
  try {
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      return {
        ok: false,
        isBookFile,
        isBackupFile: lowerName.includes('backup'),
        error: 'File exceeds maximum supported size (10 MB)',
      };
    }
    const text = await file.text();
    const parsed: unknown = JSON.parse(text);
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as Record<string, unknown>).kind === FOLDORIO_BACKUP_KIND
    ) {
      const backup = parseWorkspaceBackup(text);
      return { ok: true, kind: 'backup', backup };
    }
    if (
      parsed &&
      typeof parsed === 'object' &&
      (parsed as Record<string, unknown>).kind === 'book'
    ) {
      isBookFile = true;
      const book = parseBookDocument(text);
      return { ok: true, kind: 'book', book };
    }
    if (isBookFile) {
      const book = parseBookDocument(text);
      return { ok: true, kind: 'book', book };
    }
    const document = parseDocument(text);
    return { ok: true, kind: 'document', document };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON file';
    const isBackupFile = lowerName.includes('backup');
    return { ok: false, isBookFile, isBackupFile, error: message };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Versioned 1-Click Workspace Backup Export / Import (`version: 1`)
// ─────────────────────────────────────────────────────────────────────────────

export const FOLDORIO_BACKUP_VERSION = FOLDORIO_SCHEMA_VERSION;
export const FOLDORIO_BACKUP_KIND = 'foldorio-backup' as const;

export interface FoldorioWorkspaceBackup {
  readonly version: typeof FOLDORIO_BACKUP_VERSION;
  readonly kind: typeof FOLDORIO_BACKUP_KIND;
  readonly app: 'foldorio';
  readonly exportedAt: string;
  readonly activeDocument?: FoldorioDocument;
  readonly activeBook?: FoldorioBookDocument;
  readonly activeSpreadIndex?: number;
  readonly library: readonly SavedLibraryEntry[];
}

export interface WorkspaceBackupImportResult {
  readonly ok: boolean;
  readonly importedLibraryCount: number;
  readonly entries: readonly SavedLibraryEntry[];
  readonly activeDocument?: FoldorioDocument;
  readonly activeBook?: FoldorioBookDocument;
  readonly activeSpreadIndex?: number;
  readonly error?: string;
}

export function serializeWorkspaceBackup(input: {
  readonly activeDocument?: FoldorioDocument | null;
  readonly activeBook?: FoldorioBookDocument | null;
  readonly activeSpreadIndex?: number;
  readonly library: readonly SavedLibraryEntry[];
  readonly exportedAt?: string;
}): string {
  const payload: FoldorioWorkspaceBackup = {
    version: FOLDORIO_BACKUP_VERSION,
    kind: FOLDORIO_BACKUP_KIND,
    app: 'foldorio',
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    ...(input.activeDocument
      ? {
          activeDocument: {
            ...input.activeDocument,
            version: FOLDORIO_SCHEMA_VERSION,
            schemaVersion: FOLDORIO_SCHEMA_VERSION,
          },
        }
      : {}),
    ...(input.activeBook
      ? {
          activeBook: {
            ...input.activeBook,
            version: FOLDORIO_SCHEMA_VERSION,
            schemaVersion: FOLDORIO_SCHEMA_VERSION,
          },
        }
      : {}),
    ...(input.activeBook && input.activeSpreadIndex !== undefined
      ? { activeSpreadIndex: Math.max(0, Math.floor(input.activeSpreadIndex)) }
      : {}),
    library: input.library,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseWorkspaceBackup(json: string): FoldorioWorkspaceBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (err) {
    throw new Error(`Invalid backup JSON: ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup root must be a JSON object');
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.kind !== FOLDORIO_BACKUP_KIND) {
    throw new Error(`Invalid backup kind: expected "${FOLDORIO_BACKUP_KIND}"`);
  }
  if (obj.version !== FOLDORIO_BACKUP_VERSION) {
    throw new Error(`Unsupported backup version: expected ${FOLDORIO_BACKUP_VERSION}`);
  }

  let activeDocument: FoldorioDocument | undefined;
  if (obj.activeDocument !== undefined) {
    activeDocument = parseDocument(JSON.stringify(obj.activeDocument));
  }

  let activeBook: FoldorioBookDocument | undefined;
  if (obj.activeBook !== undefined) {
    activeBook = parseBookDocument(JSON.stringify(obj.activeBook));
  }

  const activeSpreadIndex =
    typeof obj.activeSpreadIndex === 'number' && Number.isFinite(obj.activeSpreadIndex)
      ? Math.max(0, Math.floor(obj.activeSpreadIndex))
      : undefined;

  if (!Array.isArray(obj.library)) {
    throw new Error('Backup library must be an array');
  }

  const validEntries: SavedLibraryEntry[] = [];
  for (const rawEntry of obj.library) {
    const norm = normalizeEntry(rawEntry);
    if (!norm) continue;
    // Validate inner world/book payload strictly
    if (norm.kind === 'book') {
      const validBook = parseBookDocument(norm.payloadJson);
      validEntries.push({
        ...norm,
        payloadJson: serializeBookDocument(validBook),
      });
    } else {
      const validDoc = parseDocument(norm.payloadJson);
      validEntries.push({
        ...norm,
        payloadJson: serializeDocument(validDoc),
      });
    }
  }

  return {
    version: FOLDORIO_BACKUP_VERSION,
    kind: FOLDORIO_BACKUP_KIND,
    app: 'foldorio',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    ...(activeDocument ? { activeDocument } : {}),
    ...(activeBook ? { activeBook } : {}),
    ...(activeSpreadIndex !== undefined ? { activeSpreadIndex } : {}),
    library: sortAndCapEntries(validEntries),
  };
}

export async function downloadWorkspaceBackup(
  activeDocument: FoldorioDocument,
  activeBook: FoldorioBookDocument | null,
  activeSpreadIndex: number,
): Promise<{ readonly filename: string; readonly libraryCount: number }> {
  const library = await listLibraryEntries();
  const json = serializeWorkspaceBackup({
    activeDocument,
    activeBook,
    activeSpreadIndex,
    library,
  });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const filename = `foldorio-backup-${dateStamp}.json`;
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, filename);
  return { filename, libraryCount: library.length };
}

export async function mergeWorkspaceBackupIntoLibrary(
  backup: FoldorioWorkspaceBackup,
): Promise<WorkspaceBackupImportResult> {
  const existing = await listLibraryEntries();
  const byId = new Map<string, SavedLibraryEntry>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const item of backup.library) {
    byId.set(item.id, item);
  }
  const merged = sortAndCapEntries(Array.from(byId.values()));

  const db = await openLibraryDb();
  if (db) {
    const ok = await replaceAllInIdb(db, merged);
    if (ok) {
      safeRemoveItem(STORAGE_KEYS.libraryFallback);
      memoryFallbackEntries = merged;
      return {
        ok: true,
        importedLibraryCount: backup.library.length,
        entries: merged,
        ...(backup.activeDocument ? { activeDocument: backup.activeDocument } : {}),
        ...(backup.activeBook ? { activeBook: backup.activeBook } : {}),
        ...(backup.activeSpreadIndex !== undefined
          ? { activeSpreadIndex: backup.activeSpreadIndex }
          : {}),
      };
    }
    disableLibraryIdb();
  }

  const lsRes = writeLibraryToLocalStorage(merged);
  return {
    ok: lsRes.ok,
    importedLibraryCount: backup.library.length,
    entries: lsRes.entries,
    ...(backup.activeDocument ? { activeDocument: backup.activeDocument } : {}),
    ...(backup.activeBook ? { activeBook: backup.activeBook } : {}),
    ...(backup.activeSpreadIndex !== undefined
      ? { activeSpreadIndex: backup.activeSpreadIndex }
      : {}),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Wave 7: Offline "My Saved Worlds" Library (IndexedDB primary + localStorage fallback)
// ─────────────────────────────────────────────────────────────────────────────

export type SavedLibraryKind = 'world' | 'book';

export interface SavedLibraryEntry {
  readonly id: string;
  readonly kind: SavedLibraryKind;
  readonly title: string;
  readonly titleDe?: string;
  readonly thumbnailDataUrl: string;
  readonly savedAt: number;
  readonly updatedAt: number;
  readonly worldThemeId?: string;
  readonly spreadCount?: number;
  readonly payloadJson: string;
}

export type LibraryPayloadResult =
  | { readonly kind: 'world'; readonly document: FoldorioDocument }
  | { readonly kind: 'book'; readonly book: FoldorioBookDocument }
  | null;

export interface LibrarySaveResult {
  readonly ok: boolean;
  readonly entries: readonly SavedLibraryEntry[];
  readonly trimmed: boolean;
  readonly storage: 'indexeddb' | 'localstorage' | 'memory';
}

let cachedLibraryDb: IDBDatabase | null = null;
let idbDisabled = false;
let memoryFallbackEntries: SavedLibraryEntry[] = [];
let lastLibraryTimestamp = 0;

function nextLibraryTimestamp(): number {
  const now = Date.now();
  lastLibraryTimestamp = now > lastLibraryTimestamp ? now : lastLibraryTimestamp + 1;
  return lastLibraryTimestamp;
}

function disableLibraryIdb(): void {
  idbDisabled = true;
  if (cachedLibraryDb) {
    try {
      cachedLibraryDb.close();
    } catch {
      // Ignore close errors
    }
    cachedLibraryDb = null;
  }
}

function formatDuplicateTitle(baseTitle: string, copySuffix: string): string {
  const suffix = copySuffix.trim() || 'Copy';
  const suffixTag = ` (${suffix})`;
  const maxBaseLen = Math.max(1, 48 - suffixTag.length);
  const trimmedBase = baseTitle.trim().slice(0, maxBaseLen).trimEnd();
  return `${trimmedBase}${suffixTag}`.slice(0, 48);
}

function normalizeEntry(raw: unknown): SavedLibraryEntry | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim().length > 0 ? obj.id : null;
  const kind: SavedLibraryKind | null =
    obj.kind === 'world' || obj.kind === 'book' ? obj.kind : null;
  const title = typeof obj.title === 'string' ? obj.title : '';
  const payloadJson = typeof obj.payloadJson === 'string' ? obj.payloadJson : '';
  if (!id || !kind || payloadJson.length === 0) {
    return null;
  }
  const savedAt = typeof obj.savedAt === 'number' && Number.isFinite(obj.savedAt) ? obj.savedAt : Date.now();
  const updatedAt =
    typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : savedAt;
  const thumbnailDataUrl = sanitizeThumbnailDataUrl(obj.thumbnailDataUrl);
  const titleDe = typeof obj.titleDe === 'string' && obj.titleDe.length > 0 ? obj.titleDe : undefined;
  const worldThemeId =
    typeof obj.worldThemeId === 'string' && obj.worldThemeId.length > 0 ? obj.worldThemeId : undefined;
  const spreadCount =
    typeof obj.spreadCount === 'number' && Number.isFinite(obj.spreadCount)
      ? Math.max(2, Math.floor(obj.spreadCount))
      : undefined;

  return {
    id,
    kind,
    title: title || 'Foldorio World',
    ...(titleDe ? { titleDe } : {}),
    thumbnailDataUrl,
    savedAt,
    updatedAt,
    ...(worldThemeId ? { worldThemeId } : {}),
    ...(spreadCount !== undefined ? { spreadCount } : {}),
    payloadJson,
  };
}

function sortAndCapEntries(entries: readonly SavedLibraryEntry[]): SavedLibraryEntry[] {
  return [...entries]
    .sort((a, b) => b.updatedAt - a.updatedAt || b.savedAt - a.savedAt)
    .slice(0, LIBRARY_MAX_ENTRIES);
}

function readLibraryFromLocalStorage(): SavedLibraryEntry[] {
  const raw = safeGetItem(STORAGE_KEYS.libraryFallback);
  if (!raw) {
    return [...memoryFallbackEntries];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [...memoryFallbackEntries];
    }
    const valid: SavedLibraryEntry[] = [];
    for (const item of parsed) {
      const norm = normalizeEntry(item);
      if (norm) {
        valid.push(norm);
      }
    }
    const sorted = sortAndCapEntries(valid);
    memoryFallbackEntries = sorted;
    return sorted;
  } catch {
    return [...memoryFallbackEntries];
  }
}

function writeLibraryToLocalStorage(
  entries: readonly SavedLibraryEntry[],
): { readonly ok: boolean; readonly entries: SavedLibraryEntry[]; readonly trimmed: boolean } {
  const capped = sortAndCapEntries(entries);
  if (safeSetItem(STORAGE_KEYS.libraryFallback, JSON.stringify(capped))) {
    memoryFallbackEntries = capped;
    return { ok: true, entries: capped, trimmed: false };
  }

  // Quota-safe fallback: strip thumbnails from oldest entries first
  const working = capped.map((e) => ({ ...e }));
  for (let i = working.length - 1; i >= 0; i--) {
    if (working[i]!.thumbnailDataUrl.length > 0) {
      working[i] = { ...working[i]!, thumbnailDataUrl: '' };
      if (safeSetItem(STORAGE_KEYS.libraryFallback, JSON.stringify(working))) {
        memoryFallbackEntries = working;
        return { ok: true, entries: working, trimmed: true };
      }
    }
  }

  // Still tight: drop oldest entries until localStorage accepts it
  while (working.length > 1) {
    working.pop();
    if (safeSetItem(STORAGE_KEYS.libraryFallback, JSON.stringify(working))) {
      memoryFallbackEntries = working;
      return { ok: true, entries: working, trimmed: true };
    }
  }

  memoryFallbackEntries = capped;
  return { ok: false, entries: capped, trimmed: true };
}

async function openLibraryDb(): Promise<IDBDatabase | null> {
  if (idbDisabled) {
    return null;
  }
  if (cachedLibraryDb) {
    return cachedLibraryDb;
  }
  let idbFactory: IDBFactory | undefined;
  try {
    idbFactory = typeof window !== 'undefined' ? window.indexedDB : undefined;
  } catch {
    idbDisabled = true;
    return null;
  }
  if (!idbFactory) {
    idbDisabled = true;
    return null;
  }

  return new Promise<IDBDatabase | null>((resolve) => {
    let settled = false;
    const finish = (db: IDBDatabase | null): void => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      if (db) {
        cachedLibraryDb = db;
        db.onversionchange = () => {
          db.close();
          if (cachedLibraryDb === db) {
            cachedLibraryDb = null;
          }
        };
        db.onclose = () => {
          if (cachedLibraryDb === db) {
            cachedLibraryDb = null;
          }
        };
      }
      resolve(db);
    };

    const timer = window.setTimeout(() => finish(null), 1500);

    try {
      const req = idbFactory.open(LIBRARY_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(LIBRARY_STORE_NAME)) {
          db.createObjectStore(LIBRARY_STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => finish(req.result);
      req.onerror = () => {
        idbDisabled = true;
        finish(null);
      };
      req.onblocked = () => finish(null);
    } catch {
      idbDisabled = true;
      finish(null);
    }
  });
}

async function readAllFromIdb(db: IDBDatabase): Promise<SavedLibraryEntry[] | null> {
  return new Promise<SavedLibraryEntry[] | null>((resolve) => {
    try {
      const tx = db.transaction(LIBRARY_STORE_NAME, 'readonly');
      const store = tx.objectStore(LIBRARY_STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        const valid: SavedLibraryEntry[] = [];
        for (const row of rows) {
          const norm = normalizeEntry(row);
          if (norm) {
            valid.push(norm);
          }
        }
        resolve(sortAndCapEntries(valid));
      };
      req.onerror = () => resolve(null);
      tx.onabort = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function syncAllToIdb(
  db: IDBDatabase,
  nextEntries: readonly SavedLibraryEntry[],
  deleteIds: readonly string[] = [],
  putEntries: readonly SavedLibraryEntry[] = nextEntries,
): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(LIBRARY_STORE_NAME, 'readwrite');
      const store = tx.objectStore(LIBRARY_STORE_NAME);
      for (const id of deleteIds) {
        store.delete(id);
      }
      for (const entry of putEntries) {
        store.put(entry);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function replaceAllInIdb(
  db: IDBDatabase,
  entries: readonly SavedLibraryEntry[],
): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(LIBRARY_STORE_NAME, 'readwrite');
      const store = tx.objectStore(LIBRARY_STORE_NAME);
      store.clear();
      for (const entry of entries) {
        store.put(entry);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function listLibraryEntries(): Promise<SavedLibraryEntry[]> {
  // If a prior session or write fell back to localStorage, treat it as authoritative
  // and attempt to migrate back to IndexedDB cleanly without losing fallback saves.
  if (safeGetItem(STORAGE_KEYS.libraryFallback) !== null) {
    const lsEntries = readLibraryFromLocalStorage();
    const db = await openLibraryDb();
    if (db) {
      const migrated = await replaceAllInIdb(db, lsEntries);
      if (migrated) {
        safeRemoveItem(STORAGE_KEYS.libraryFallback);
      } else {
        disableLibraryIdb();
      }
    }
    memoryFallbackEntries = lsEntries;
    return lsEntries;
  }

  const db = await openLibraryDb();
  if (db) {
    const idbRows = await readAllFromIdb(db);
    if (idbRows !== null) {
      memoryFallbackEntries = idbRows;
      return idbRows;
    }
    disableLibraryIdb();
  }
  return readLibraryFromLocalStorage();
}

export async function saveLibraryEntry(entry: SavedLibraryEntry): Promise<LibrarySaveResult> {
  const existing = await listLibraryEntries();
  const merged = sortAndCapEntries([entry, ...existing.filter((e) => e.id !== entry.id)]);
  const keepIds = new Set(merged.map((e) => e.id));
  const prunedIds = existing.filter((e) => !keepIds.has(e.id)).map((e) => e.id);

  const db = await openLibraryDb();
  if (db) {
    const ok = await syncAllToIdb(db, merged, prunedIds, [entry]);
    if (ok) {
      safeRemoveItem(STORAGE_KEYS.libraryFallback);
      memoryFallbackEntries = merged;
      return { ok: true, entries: merged, trimmed: prunedIds.length > 0, storage: 'indexeddb' };
    }
    disableLibraryIdb();
  }

  const lsRes = writeLibraryToLocalStorage(merged);
  return {
    ok: lsRes.ok,
    entries: lsRes.entries,
    trimmed: lsRes.trimmed || prunedIds.length > 0,
    storage: lsRes.ok ? 'localstorage' : 'memory',
  };
}

export async function renameLibraryEntry(
  id: string,
  rawNextTitle: string,
  _locale?: LocaleId,
): Promise<SavedLibraryEntry[]> {
  void _locale;
  const cleaned = rawNextTitle.replace(/\s+/g, ' ').trim().slice(0, 48);
  const existing = await listLibraryEntries();
  const target = existing.find((e) => e.id === id);
  if (!target || cleaned.length === 0) {
    return existing;
  }

  // Also keep inner document/book title in sync so reopening & PDF export match the renamed title
  let nextPayloadJson = target.payloadJson;
  try {
    if (target.kind === 'book') {
      const parsedBook = parseBookDocument(target.payloadJson);
      const updatedBook: FoldorioBookDocument = {
        ...parsedBook,
        title: cleaned,
        titleDe: cleaned,
      };
      nextPayloadJson = serializeBookDocument(updatedBook);
    } else {
      const parsedDoc = parseDocument(target.payloadJson);
      const updatedDoc: FoldorioDocument = {
        ...parsedDoc,
        title: cleaned,
        titleDe: cleaned,
      };
      nextPayloadJson = serializeDocument(updatedDoc);
    }
  } catch {
    // Keep original payloadJson if parsing fails
  }

  const updated: SavedLibraryEntry = {
    ...target,
    title: cleaned,
    titleDe: cleaned,
    updatedAt: nextLibraryTimestamp(),
    payloadJson: nextPayloadJson,
  };

  const merged = sortAndCapEntries(existing.map((e) => (e.id === id ? updated : e)));
  const db = await openLibraryDb();
  if (db) {
    const ok = await syncAllToIdb(db, merged, [], [updated]);
    if (ok) {
      safeRemoveItem(STORAGE_KEYS.libraryFallback);
      memoryFallbackEntries = merged;
      return merged;
    }
    disableLibraryIdb();
  }
  const lsRes = writeLibraryToLocalStorage(merged);
  return lsRes.entries;
}

export async function duplicateLibraryEntry(
  id: string,
  copySuffix: string,
): Promise<{ readonly created: SavedLibraryEntry | null; readonly entries: SavedLibraryEntry[] }> {
  const existing = await listLibraryEntries();
  const source = existing.find((e) => e.id === id);
  if (!source) {
    return { created: null, entries: existing };
  }

  const now = nextLibraryTimestamp();
  const rand = Math.random().toString(36).slice(2, 7);
  const newId = `lib-${now.toString(36)}-${rand}`;
  const nextTitle = formatDuplicateTitle(source.title, copySuffix);
  const nextTitleDe = source.titleDe
    ? formatDuplicateTitle(source.titleDe, copySuffix)
    : nextTitle;

  let nextPayloadJson = source.payloadJson;
  try {
    if (source.kind === 'book') {
      const parsed = parseBookDocument(source.payloadJson);
      nextPayloadJson = serializeBookDocument({
        ...parsed,
        id: newId,
        title: nextTitle,
        titleDe: nextTitleDe,
      });
    } else {
      const parsed = parseDocument(source.payloadJson);
      nextPayloadJson = serializeDocument({
        ...parsed,
        id: newId,
        title: nextTitle,
        titleDe: nextTitleDe,
      });
    }
  } catch {
    // Preserve raw payload if parse fails
  }

  const created: SavedLibraryEntry = {
    ...source,
    id: newId,
    title: nextTitle,
    titleDe: nextTitleDe,
    savedAt: now,
    updatedAt: now,
    payloadJson: nextPayloadJson,
  };

  const res = await saveLibraryEntry(created);
  return { created, entries: [...res.entries] };
}

export async function deleteLibraryEntry(id: string): Promise<SavedLibraryEntry[]> {
  const existing = await listLibraryEntries();
  const next = existing.filter((e) => e.id !== id);

  const db = await openLibraryDb();
  if (db) {
    const ok = await syncAllToIdb(db, next, [id], []);
    if (ok) {
      safeRemoveItem(STORAGE_KEYS.libraryFallback);
      memoryFallbackEntries = next;
      return next;
    }
    disableLibraryIdb();
  }

  const lsRes = writeLibraryToLocalStorage(next);
  return lsRes.entries;
}

export function parseLibraryEntryPayload(entry: SavedLibraryEntry): LibraryPayloadResult {
  try {
    if (entry.kind === 'book') {
      const book = parseBookDocument(entry.payloadJson);
      return { kind: 'book', book };
    }
    const document = parseDocument(entry.payloadJson);
    return { kind: 'world', document };
  } catch {
    return null;
  }
}

export function createLibraryEntryFromDocument(
  doc: FoldorioDocument,
  thumbnailDataUrl: string,
  locale: LocaleId,
): SavedLibraryEntry {
  const now = nextLibraryTimestamp();
  const rand = Math.random().toString(36).slice(2, 7);
  const resolvedEn = doc.caption?.title?.trim() || doc.title?.trim() || 'Foldorio World';
  const resolvedDe =
    doc.caption?.titleDe?.trim() || doc.titleDe?.trim() || doc.caption?.title?.trim() || resolvedEn;
  const primaryTitle = locale === 'de' ? resolvedDe : resolvedEn;

  return {
    id: `lib-world-${now.toString(36)}-${rand}`,
    kind: 'world',
    title: primaryTitle.slice(0, 48),
    titleDe: resolvedDe.slice(0, 48),
    thumbnailDataUrl,
    savedAt: now,
    updatedAt: now,
    worldThemeId: doc.worldThemeId,
    payloadJson: serializeDocument(doc),
  };
}

export function createLibraryEntryFromBook(
  book: FoldorioBookDocument,
  thumbnailDataUrl: string,
  locale: LocaleId,
): SavedLibraryEntry {
  const now = nextLibraryTimestamp();
  const rand = Math.random().toString(36).slice(2, 7);
  const resolvedEn = book.title?.trim() || 'Pop-Up Book';
  const resolvedDe = book.titleDe?.trim() || resolvedEn;
  const primaryTitle = locale === 'de' ? resolvedDe : resolvedEn;

  return {
    id: `lib-book-${now.toString(36)}-${rand}`,
    kind: 'book',
    title: primaryTitle.slice(0, 48),
    titleDe: resolvedDe.slice(0, 48),
    thumbnailDataUrl,
    savedAt: now,
    updatedAt: now,
    spreadCount: book.spreads.length,
    payloadJson: serializeBookDocument(book),
  };
}

/**
 * Downscales a WebGL2 canvas PNG data URL into a compact, center-cropped JPEG data URL
 * (e.g. 240x160 @ 0.72 for My Saved Worlds thumbnails or 480x320 @ 0.82 for Print 3D Preview).
 * Supports pure-Canvas2D luminance grayscale conversion for B&W Coloring-Page mode.
 */
export async function downscaleDataUrlToJpeg(
  sourceDataUrl: string,
  targetWidth: number,
  targetHeight: number,
  quality = 0.72,
  options?: { readonly grayscale?: boolean },
): Promise<string> {
  if (!sourceDataUrl || !sourceDataUrl.startsWith('data:image/')) {
    return '';
  }
  return new Promise<string>((resolve) => {
    let done = false;
    const finish = (out: string): void => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve(out);
    };
    const timer = window.setTimeout(() => finish(''), 2000);

    const img = new Image();
    img.onload = () => {
      try {
        const sw = img.naturalWidth || img.width;
        const sh = img.naturalHeight || img.height;
        if (sw <= 0 || sh <= 0) {
          finish('');
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish('');
          return;
        }
        ctx.fillStyle = options?.grayscale ? '#ffffff' : '#f6efe2';
        ctx.fillRect(0, 0, targetWidth, targetHeight);

        // Center-crop cover fit so stage framing stays crisp with zero stretching
        const targetAspect = targetWidth / targetHeight;
        const srcAspect = sw / sh;
        let sx = 0;
        let sy = 0;
        let cropW = sw;
        let cropH = sh;
        if (srcAspect > targetAspect) {
          cropW = sh * targetAspect;
          sx = (sw - cropW) * 0.5;
        } else if (srcAspect < targetAspect) {
          cropH = sw / targetAspect;
          sy = (sh - cropH) * 0.5;
        }
        ctx.drawImage(img, sx, sy, cropW, cropH, 0, 0, targetWidth, targetHeight);

        if (options?.grayscale) {
          const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
          const px = imgData.data;
          for (let i = 0; i < px.length; i += 4) {
            const lum = Math.round(0.299 * px[i]! + 0.587 * px[i + 1]! + 0.114 * px[i + 2]!);
            // Gentle contrast stretch so school printers render crisp paper lines
            const boosted = Math.max(0, Math.min(255, Math.round((lum - 128) * 1.12 + 134)));
            px[i] = boosted;
            px[i + 1] = boosted;
            px[i + 2] = boosted;
          }
          ctx.putImageData(imgData, 0, 0);
        }

        finish(canvas.toDataURL('image/jpeg', quality));
      } catch {
        finish('');
      }
    };
    img.onerror = () => finish('');
    img.src = sourceDataUrl;
  });
}
