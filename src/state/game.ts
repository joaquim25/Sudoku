import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { CandidateMask, CellIndex, CellValue, Digit, Move, Puzzle } from '@/engine';
import { CELL_COUNT, PEERS, digitBit, maskDigits, nextMove } from '@/engine';
import { asyncStorageAdapter } from '@/storage';
import { StorageKeys } from '@/storage/keys';

type UndoKind = 'value' | 'pencil' | 'erase';

interface UndoEntry {
  kind: UndoKind;
  cell: CellIndex;
  prevValue: CellValue;
  prevPencils: CandidateMask;
  peerPencilDeltas?: { cell: CellIndex; restored: CandidateMask }[];
}

export interface HintInfo {
  cell: CellIndex;
  digit: Digit;
  technique: Move['technique'];
  reason: string;
  kind: Move['kind'];
}

export interface PuzzleMeta {
  isDaily?: boolean;
  dateKey?: string;
}

export interface GameState {
  puzzle: Puzzle | null;
  isDaily: boolean;
  puzzleDate: string | null;
  values: CellValue[];
  pencils: CandidateMask[];
  selectedCell: CellIndex | null;
  pencilMode: boolean;
  mistakes: number;
  errorCells: Set<CellIndex>;
  undoStack: UndoEntry[];
  elapsedSeconds: number;
  hintsUsed: number;
  hint: HintInfo | null;
  isPaused: boolean;
  isComplete: boolean;
  hasHydrated: boolean;

  newGame: (puzzle: Puzzle, meta?: PuzzleMeta) => void;
  selectCell: (cell: CellIndex | null) => void;
  togglePencilMode: () => void;
  setPencilMode: (on: boolean) => void;
  inputDigit: (digit: Digit) => void;
  erase: () => void;
  undo: () => void;
  requestHint: () => void;
  clearHint: () => void;
  tick: (seconds?: number) => void;
  togglePause: () => void;
  reset: () => void;
  setHydrated: (v: boolean) => void;
}

const emptyBoard = (): CellValue[] => new Array<CellValue>(CELL_COUNT).fill(0);
const emptyPencils = (): CandidateMask[] => new Array<CandidateMask>(CELL_COUNT).fill(0);

function computeErrors(values: CellValue[], solution: readonly CellValue[]): Set<CellIndex> {
  const errors = new Set<CellIndex>();
  for (let i = 0; i < CELL_COUNT; i++) {
    const v = values[i]!;
    if (v !== 0 && v !== solution[i]) errors.add(i);
  }
  return errors;
}

function isBoardComplete(values: CellValue[], solution: readonly CellValue[]): boolean {
  for (let i = 0; i < CELL_COUNT; i++) if (values[i] !== solution[i]) return false;
  return true;
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      puzzle: null,
      isDaily: false,
      puzzleDate: null,
      values: emptyBoard(),
      pencils: emptyPencils(),
      selectedCell: null,
      pencilMode: false,
      mistakes: 0,
      errorCells: new Set(),
      undoStack: [],
      elapsedSeconds: 0,
      hintsUsed: 0,
      hint: null,
      isPaused: false,
      isComplete: false,
      hasHydrated: false,

      newGame: (puzzle, meta) =>
        set({
          puzzle,
          isDaily: meta?.isDaily ?? false,
          puzzleDate: meta?.dateKey ?? null,
          values: puzzle.givens.slice() as CellValue[],
          pencils: emptyPencils(),
          selectedCell: null,
          pencilMode: false,
          mistakes: 0,
          errorCells: new Set(),
          undoStack: [],
          elapsedSeconds: 0,
          hintsUsed: 0,
          hint: null,
          isPaused: false,
          isComplete: false,
        }),

      selectCell: (cell) => set({ selectedCell: cell }),

      togglePencilMode: () => set((s) => ({ pencilMode: !s.pencilMode })),
      setPencilMode: (on) => set({ pencilMode: on }),

      inputDigit: (digit) => {
        const state = get();
        const cell = state.selectedCell;
        const puzzle = state.puzzle;
        if (cell == null || puzzle == null || state.isComplete) return;
        if (puzzle.givens[cell] !== 0) return;

        const prevValue = state.values[cell]!;
        const prevPencils = state.pencils[cell]!;
        const bit = digitBit(digit);

        if (state.pencilMode) {
          if (prevValue !== 0) return;
          const nextPencils = state.pencils.slice();
          nextPencils[cell] = prevPencils ^ bit;
          set({
            pencils: nextPencils,
            undoStack: [...state.undoStack, { kind: 'pencil', cell, prevValue, prevPencils }],
          });
          return;
        }

        if (prevValue === digit) return;

        const nextValues = state.values.slice();
        nextValues[cell] = digit;

        const nextPencils = state.pencils.slice();
        nextPencils[cell] = 0;

        const peerDeltas: { cell: CellIndex; restored: CandidateMask }[] = [];
        for (const p of PEERS[cell]!) {
          if (nextPencils[p]! & bit) {
            peerDeltas.push({ cell: p, restored: nextPencils[p]! });
            nextPencils[p]! &= ~bit;
          }
        }

        const isWrong = digit !== puzzle.solution[cell];
        const nextErrors = new Set(state.errorCells);
        if (isWrong) nextErrors.add(cell);
        else nextErrors.delete(cell);

        // Clear a hint once the hinted cell is filled correctly.
        const hint = state.hint && state.hint.cell === cell && !isWrong ? null : state.hint;

        set({
          values: nextValues,
          pencils: nextPencils,
          errorCells: nextErrors,
          mistakes: state.mistakes + (isWrong ? 1 : 0),
          isComplete: !isWrong && isBoardComplete(nextValues, puzzle.solution),
          hint,
          undoStack: [
            ...state.undoStack,
            { kind: 'value', cell, prevValue, prevPencils, peerPencilDeltas: peerDeltas },
          ],
        });
      },

      erase: () => {
        const state = get();
        const cell = state.selectedCell;
        const puzzle = state.puzzle;
        if (cell == null || puzzle == null || state.isComplete) return;
        if (puzzle.givens[cell] !== 0) return;
        const prevValue = state.values[cell]!;
        const prevPencils = state.pencils[cell]!;
        if (prevValue === 0 && prevPencils === 0) return;

        const nextValues = state.values.slice();
        nextValues[cell] = 0;
        const nextPencils = state.pencils.slice();
        nextPencils[cell] = 0;

        const nextErrors = new Set(state.errorCells);
        nextErrors.delete(cell);

        set({
          values: nextValues,
          pencils: nextPencils,
          errorCells: nextErrors,
          undoStack: [...state.undoStack, { kind: 'erase', cell, prevValue, prevPencils }],
        });
      },

      undo: () => {
        const state = get();
        if (state.undoStack.length === 0 || state.puzzle == null) return;
        const stack = state.undoStack.slice();
        const entry = stack.pop()!;

        const nextValues = state.values.slice();
        const nextPencils = state.pencils.slice();
        nextValues[entry.cell] = entry.prevValue;
        nextPencils[entry.cell] = entry.prevPencils;
        if (entry.peerPencilDeltas) {
          for (const d of entry.peerPencilDeltas) nextPencils[d.cell] = d.restored;
        }

        const nextErrors = computeErrors(nextValues, state.puzzle.solution);
        set({
          values: nextValues,
          pencils: nextPencils,
          errorCells: nextErrors,
          undoStack: stack,
          isComplete: false,
        });
      },

      requestHint: () => {
        const state = get();
        if (state.puzzle == null || state.isComplete) return;
        const move = nextMove(state.values);
        if (move == null) {
          set({ hint: null });
          return;
        }
        const hint: HintInfo = {
          cell: move.cell,
          digit: move.digit,
          technique: move.technique,
          reason: move.reason,
          kind: move.kind,
        };
        set({
          hint,
          hintsUsed: state.hintsUsed + 1,
          selectedCell: move.cell,
        });
      },

      clearHint: () => set({ hint: null }),

      tick: (seconds = 1) => {
        const state = get();
        if (state.isPaused || state.isComplete || state.puzzle == null) return;
        set({ elapsedSeconds: state.elapsedSeconds + seconds });
      },

      togglePause: () => set((s) => ({ isPaused: !s.isPaused })),

      reset: () =>
        set({
          puzzle: null,
          isDaily: false,
          puzzleDate: null,
          values: emptyBoard(),
          pencils: emptyPencils(),
          selectedCell: null,
          pencilMode: false,
          mistakes: 0,
          errorCells: new Set(),
          undoStack: [],
          elapsedSeconds: 0,
          hintsUsed: 0,
          hint: null,
          isPaused: false,
          isComplete: false,
        }),

      setHydrated: (v) => set({ hasHydrated: v }),
    }),
    {
      name: StorageKeys.game,
      storage: createJSONStorage(() => asyncStorageAdapter),
      // Only persist what's needed to resume. errorCells, undoStack, and
      // ephemeral UI state (selectedCell, pencilMode, hint, isPaused) are
      // recomputable or intentionally dropped.
      partialize: (s) => ({
        puzzle: s.puzzle,
        isDaily: s.isDaily,
        puzzleDate: s.puzzleDate,
        values: s.values,
        pencils: s.pencils,
        mistakes: s.mistakes,
        elapsedSeconds: s.elapsedSeconds,
        hintsUsed: s.hintsUsed,
        isComplete: s.isComplete,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        state.setHydrated(true);
        if (state.puzzle) {
          // Rebuild error set from persisted values + solution.
          const errs = computeErrors(
            state.values as CellValue[],
            state.puzzle.solution as readonly CellValue[],
          );
          state.errorCells = errs;
        }
      },
    },
  ),
);

export const pencilDigits = (mask: CandidateMask): Digit[] => maskDigits(mask);
