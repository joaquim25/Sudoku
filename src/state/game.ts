import { create } from 'zustand';

import type { CandidateMask, CellIndex, CellValue, Digit, Puzzle } from '@/engine';
import { CELL_COUNT, PEERS, digitBit, maskDigits } from '@/engine';

type UndoKind = 'value' | 'pencil' | 'erase';

interface UndoEntry {
  kind: UndoKind;
  cell: CellIndex;
  prevValue: CellValue;
  prevPencils: CandidateMask;
  peerPencilDeltas?: { cell: CellIndex; restored: CandidateMask }[];
}

export interface GameState {
  puzzle: Puzzle | null;
  values: CellValue[];
  pencils: CandidateMask[];
  selectedCell: CellIndex | null;
  pencilMode: boolean;
  mistakes: number;
  errorCells: Set<CellIndex>;
  undoStack: UndoEntry[];
  elapsedSeconds: number;
  isPaused: boolean;
  isComplete: boolean;

  newGame: (puzzle: Puzzle) => void;
  selectCell: (cell: CellIndex | null) => void;
  togglePencilMode: () => void;
  setPencilMode: (on: boolean) => void;
  inputDigit: (digit: Digit) => void;
  erase: () => void;
  undo: () => void;
  tick: (seconds?: number) => void;
  togglePause: () => void;
  reset: () => void;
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

export const useGame = create<GameState>((set, get) => ({
  puzzle: null,
  values: emptyBoard(),
  pencils: emptyPencils(),
  selectedCell: null,
  pencilMode: false,
  mistakes: 0,
  errorCells: new Set(),
  undoStack: [],
  elapsedSeconds: 0,
  isPaused: false,
  isComplete: false,

  newGame: (puzzle) =>
    set({
      puzzle,
      values: puzzle.givens.slice() as CellValue[],
      pencils: emptyPencils(),
      selectedCell: null,
      pencilMode: false,
      mistakes: 0,
      errorCells: new Set(),
      undoStack: [],
      elapsedSeconds: 0,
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
    // Givens are locked.
    if (puzzle.givens[cell] !== 0) return;

    const prevValue = state.values[cell]!;
    const prevPencils = state.pencils[cell]!;
    const bit = digitBit(digit);

    if (state.pencilMode) {
      // Pencil mode can't toggle on top of a committed value.
      if (prevValue !== 0) return;
      const nextPencils = state.pencils.slice();
      nextPencils[cell] = prevPencils ^ bit;
      set({
        pencils: nextPencils,
        undoStack: [...state.undoStack, { kind: 'pencil', cell, prevValue, prevPencils }],
      });
      return;
    }

    // Value mode.
    if (prevValue === digit) return; // no-op: same digit

    const nextValues = state.values.slice();
    nextValues[cell] = digit;

    // Clear pencils on this cell when a value is committed.
    const nextPencils = state.pencils.slice();
    nextPencils[cell] = 0;

    // Auto-erase this digit from pencil marks in all peers.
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

    set({
      values: nextValues,
      pencils: nextPencils,
      errorCells: nextErrors,
      mistakes: state.mistakes + (isWrong ? 1 : 0),
      isComplete: !isWrong && isBoardComplete(nextValues, puzzle.solution),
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

  tick: (seconds = 1) => {
    const state = get();
    if (state.isPaused || state.isComplete || state.puzzle == null) return;
    set({ elapsedSeconds: state.elapsedSeconds + seconds });
  },

  togglePause: () => set((s) => ({ isPaused: !s.isPaused })),

  reset: () =>
    set({
      puzzle: null,
      values: emptyBoard(),
      pencils: emptyPencils(),
      selectedCell: null,
      pencilMode: false,
      mistakes: 0,
      errorCells: new Set(),
      undoStack: [],
      elapsedSeconds: 0,
      isPaused: false,
      isComplete: false,
    }),
}));

/** Selectors (kept outside the store to avoid re-renders on tick). */
export const selectCellMeta = (cell: CellIndex) => (state: GameState) => ({
  value: state.values[cell]!,
  pencils: state.pencils[cell]!,
  isGiven: state.puzzle ? state.puzzle.givens[cell] !== 0 : false,
  isSelected: state.selectedCell === cell,
  isError: state.errorCells.has(cell),
});

export const pencilDigits = (mask: CandidateMask): Digit[] => maskDigits(mask);
