/**
 * Immutable Undo/Redo History Stack for FoldorioDocument snapshots.
 * Capped at 60 snapshots to keep memory bounded on classroom iPads.
 */

import type { FoldorioDocument } from '../core/index.ts';

export const MAX_HISTORY_SNAPSHOTS = 60;

export interface DocumentHistory {
  current(): FoldorioDocument;
  push(next: FoldorioDocument): void;
  undo(): FoldorioDocument | null;
  redo(): FoldorioDocument | null;
  canUndo(): boolean;
  canRedo(): boolean;
  reset(initial: FoldorioDocument): void;
  size(): number;
}

export function createDocumentHistory(
  initial: FoldorioDocument,
  maxSnapshots: number = MAX_HISTORY_SNAPSHOTS,
): DocumentHistory {
  const limit = Math.max(2, Math.floor(maxSnapshots));
  let stack: FoldorioDocument[] = [initial];
  let index = 0;

  return {
    current(): FoldorioDocument {
      const doc = stack[index];
      if (!doc) {
        return initial;
      }
      return doc;
    },

    push(next: FoldorioDocument): void {
      const curr = stack[index];
      if (curr === next) {
        return;
      }
      // Drop any redo future when branching
      if (index < stack.length - 1) {
        stack = stack.slice(0, index + 1);
      }
      stack.push(next);
      if (stack.length > limit) {
        stack = stack.slice(stack.length - limit);
      }
      index = stack.length - 1;
    },

    undo(): FoldorioDocument | null {
      if (index <= 0) {
        return null;
      }
      index -= 1;
      return stack[index] ?? null;
    },

    redo(): FoldorioDocument | null {
      if (index >= stack.length - 1) {
        return null;
      }
      index += 1;
      return stack[index] ?? null;
    },

    canUndo(): boolean {
      return index > 0;
    },

    canRedo(): boolean {
      return index < stack.length - 1;
    },

    reset(nextInitial: FoldorioDocument): void {
      stack = [nextInitial];
      index = 0;
    },

    size(): number {
      return stack.length;
    },
  };
}
