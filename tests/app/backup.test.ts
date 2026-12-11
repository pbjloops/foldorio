import { describe, expect, it } from 'vitest';
import { getStarterScene } from '../../src/catalog/index.ts';
import {
  FOLDORIO_BACKUP_KIND,
  FOLDORIO_BACKUP_VERSION,
  createLibraryEntryFromDocument,
  parseWorkspaceBackup,
  serializeWorkspaceBackup,
} from '../../src/app/persistence.ts';
import { parseDocument, serializeDocument } from '../../src/core/model/index.ts';
import { createBookFromDocument, parseBookDocument, serializeBookDocument } from '../../src/core/book/index.ts';

describe('data durability: version: 1 project files & workspace backups', () => {
  it('always emits explicit version: 1 alongside schemaVersion: 1 for documents and books', () => {
    const doc = getStarterScene('storybook-castle');
    const docJson = serializeDocument(doc);
    const parsedRaw = JSON.parse(docJson) as Record<string, unknown>;
    expect(parsedRaw.version).toBe(1);
    expect(parsedRaw.schemaVersion).toBe(1);

    // Backward compatible with legacy files that omit `version`
    const legacy = { ...parsedRaw };
    delete legacy.version;
    const roundTripped = parseDocument(JSON.stringify(legacy));
    expect(roundTripped.version).toBe(1);

    // Rejects unsupported future version
    expect(() => parseDocument(JSON.stringify({ ...parsedRaw, version: 2 }))).toThrow(/version/i);

    // Pop-Up Book also emits version: 1
    const book = createBookFromDocument(doc, getStarterScene('woodland-camp'));
    const bookJson = serializeBookDocument(book);
    const bookRaw = JSON.parse(bookJson) as Record<string, unknown>;
    expect(bookRaw.version).toBe(1);
    expect(bookRaw.schemaVersion).toBe(1);
    expect(parseBookDocument(bookJson).version).toBe(1);
    expect(() => parseBookDocument(JSON.stringify({ ...bookRaw, version: 99 }))).toThrow(/version/i);
  });

  it('round-trips versioned workspace backup JSON containing active project and saved worlds', () => {
    const castle = getStarterScene('storybook-castle');
    const winter = getStarterScene('winter-village');
    const entry = createLibraryEntryFromDocument(winter, '', 'en');

    const backupJson = serializeWorkspaceBackup({
      activeDocument: castle,
      activeBook: null,
      library: [entry],
      exportedAt: '2026-12-11T20:00:00.000Z',
    });

    const parsed = parseWorkspaceBackup(backupJson);
    expect(parsed.version).toBe(FOLDORIO_BACKUP_VERSION);
    expect(parsed.kind).toBe(FOLDORIO_BACKUP_KIND);
    expect(parsed.activeDocument?.id).toBe(castle.id);
    expect(parsed.activeDocument?.version).toBe(1);
    expect(parsed.library).toHaveLength(1);
    expect(parsed.library[0]!.id).toBe(entry.id);

    // Reject wrong version or kind
    const badVer = JSON.stringify({ ...JSON.parse(backupJson), version: 2 });
    expect(() => parseWorkspaceBackup(badVer)).toThrow(/version/i);
    const badKind = JSON.stringify({ ...JSON.parse(backupJson), kind: 'other' });
    expect(() => parseWorkspaceBackup(badKind)).toThrow(/kind/i);
  });
});
