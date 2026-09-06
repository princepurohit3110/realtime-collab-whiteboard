import type { Op } from '@collab/shared';
import { create } from 'zustand';

export interface HistoryEntry {
  forward: Op[];
  inverse: Op[];
}

const MAX_HISTORY = 100;

interface HistoryState {
  undoStack: HistoryEntry[];
  redoStack: HistoryEntry[];
  push: (entry: HistoryEntry) => void;
  popUndo: () => HistoryEntry | undefined;
  popRedo: () => HistoryEntry | undefined;
  pushRedo: (entry: HistoryEntry) => void;
  pushUndoOnly: (entry: HistoryEntry) => void;
  clear: () => void;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  undoStack: [],
  redoStack: [],

  push: (entry) => {
    if (entry.forward.length === 0 || entry.inverse.length === 0) return;
    set((state) => ({
      undoStack: [...state.undoStack.slice(-(MAX_HISTORY - 1)), entry],
      redoStack: [],
    }));
  },

  popUndo: () => {
    const stack = get().undoStack;
    if (stack.length === 0) return undefined;
    const entry = stack[stack.length - 1];
    set({ undoStack: stack.slice(0, -1) });
    return entry;
  },

  popRedo: () => {
    const stack = get().redoStack;
    if (stack.length === 0) return undefined;
    const entry = stack[stack.length - 1];
    set({ redoStack: stack.slice(0, -1) });
    return entry;
  },

  pushRedo: (entry) =>
    set((state) => ({
      redoStack: [...state.redoStack.slice(-(MAX_HISTORY - 1)), entry],
    })),

  pushUndoOnly: (entry) =>
    set((state) => ({
      undoStack: [...state.undoStack.slice(-(MAX_HISTORY - 1)), entry],
    })),

  clear: () => set({ undoStack: [], redoStack: [] }),
}));
