import type { CandidateMask, CellValue, Digit, Grid, MutableGrid } from './types';
import { CELL_COUNT, DIGITS } from './types';
import { ALL_CANDIDATES, PEERS, computeCandidates, digitBit, isValid, popcount } from './grid';

interface SolverState {
  grid: MutableGrid;
  cands: CandidateMask[];
}

function place(state: SolverState, cell: number, digit: Digit): boolean {
  state.grid[cell] = digit;
  const bit = digitBit(digit);
  state.cands[cell] = 0;
  for (const p of PEERS[cell]!) {
    if (state.cands[p]! & bit) {
      state.cands[p]! &= ~bit;
      if (state.cands[p] === 0 && state.grid[p] === 0) return false;
    }
  }
  return true;
}

function chooseCell(state: SolverState): number {
  let best = -1;
  let bestCount = 10;
  for (let i = 0; i < CELL_COUNT; i++) {
    if (state.grid[i] !== 0) continue;
    const c = popcount(state.cands[i]!);
    if (c < bestCount) {
      bestCount = c;
      best = i;
      if (c <= 1) return i;
    }
  }
  return best;
}

function search(state: SolverState, solutions: MutableGrid[], cap: number): void {
  if (solutions.length >= cap) return;
  const cell = chooseCell(state);
  if (cell === -1) {
    solutions.push(state.grid.slice() as MutableGrid);
    return;
  }
  const mask = state.cands[cell]!;
  if (mask === 0) return;
  for (const d of DIGITS) {
    if (!(mask & digitBit(d))) continue;
    const snapshotGrid = state.grid.slice() as MutableGrid;
    const snapshotCands = state.cands.slice();
    if (place(state, cell, d)) {
      search(state, solutions, cap);
      if (solutions.length >= cap) return;
    }
    state.grid = snapshotGrid;
    state.cands = snapshotCands;
  }
}

function initialState(g: Grid): SolverState | null {
  if (!isValid(g)) return null;
  const grid: MutableGrid = g.slice() as MutableGrid;
  const cands: CandidateMask[] = new Array(CELL_COUNT).fill(ALL_CANDIDATES);
  const state: SolverState = { grid, cands };
  // Apply givens one at a time to get correct candidate masks.
  for (let i = 0; i < CELL_COUNT; i++) {
    const v = g[i]!;
    if (v === 0) continue;
    state.grid[i] = 0; // clear so place() sets it
    state.cands[i] = ALL_CANDIDATES;
    if (!place(state, i, v as Digit)) return null;
  }
  // Reconcile candidates for empty cells against current placements.
  state.cands = computeCandidates(state.grid);
  for (let i = 0; i < CELL_COUNT; i++) {
    if (state.grid[i] === 0 && state.cands[i] === 0) return null;
  }
  return state;
}

export function solve(g: Grid): Grid | null {
  const state = initialState(g);
  if (!state) return null;
  const sols: MutableGrid[] = [];
  search(state, sols, 1);
  return sols[0] ?? null;
}

export function countSolutions(g: Grid, cap = 2): number {
  const state = initialState(g);
  if (!state) return 0;
  const sols: MutableGrid[] = [];
  search(state, sols, cap);
  return sols.length;
}

export function hasUniqueSolution(g: Grid): boolean {
  return countSolutions(g, 2) === 1;
}

export function solveUnique(g: Grid): Grid | null {
  const state = initialState(g);
  if (!state) return null;
  const sols: MutableGrid[] = [];
  search(state, sols, 2);
  return sols.length === 1 ? (sols[0] as Grid) : null;
}

export function isSolved(g: Grid): boolean {
  for (let i = 0; i < CELL_COUNT; i++) if ((g[i] ?? 0) === 0) return false;
  return isValid(g);
}

export function _internal_cellsWithValue(g: Grid, d: Digit): number[] {
  const out: number[] = [];
  for (let i = 0; i < CELL_COUNT; i++) if ((g[i] as CellValue) === d) out.push(i);
  return out;
}
