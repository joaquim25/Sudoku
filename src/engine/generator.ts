import type { CellIndex, CellValue, Difficulty, Digit, Grid, MutableGrid, Puzzle } from './types';
import { CELL_COUNT, DIFFICULTY_ORDER } from './types';
import {
  cloneGrid,
  computeCandidates,
  digitBit,
  emptyGrid,
  maskDigits,
  PEERS,
  popcount,
} from './grid';
import { hasUniqueSolution } from './solver';
import { rate } from './rater';
import { mulberry32 } from './random';
import type { Rng } from './random';

const DIFFICULTY_RANK: Record<Difficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  expert: 3,
};

function fillSolvedGrid(rng: Rng): MutableGrid {
  const grid = emptyGrid();
  const cands = computeCandidates(grid);

  const solve = (): boolean => {
    let bestCell = -1;
    let bestCount = 10;
    for (let i = 0; i < CELL_COUNT; i++) {
      if (grid[i] !== 0) continue;
      const c = popcount(cands[i]!);
      if (c === 0) return false;
      if (c < bestCount) {
        bestCount = c;
        bestCell = i;
      }
    }
    if (bestCell === -1) return true;

    const options = rng.shuffle(maskDigits(cands[bestCell]!));
    const snapshot = cands.slice();
    for (const d of options) {
      grid[bestCell] = d;
      cands[bestCell] = 0;
      const bit = digitBit(d);
      for (const p of PEERS[bestCell]!) cands[p]! &= ~bit;
      if (solve()) return true;
      grid[bestCell] = 0;
      for (let i = 0; i < CELL_COUNT; i++) cands[i] = snapshot[i]!;
    }
    return false;
  };

  if (!solve()) throw new Error('Failed to fill solved grid (should be impossible).');
  return grid;
}

export interface GeneratorOptions {
  seed?: number;
  difficulty: Difficulty;
  /** Abort generation after this many full restarts. */
  maxRestarts?: number;
}

/**
 * Generate a puzzle at exactly the requested difficulty.
 *
 * Algorithm: fill a solved grid, then try to remove each cell in random order.
 * After each removal, accept it only if (a) the puzzle still has a unique
 * solution and (b) the human-solver rating is still ≤ target difficulty. This
 * yields the hardest puzzle that fits the target technique ceiling. Retry with
 * different seeds until the final rating matches the target exactly.
 */
export function generatePuzzle(opts: GeneratorOptions): Puzzle {
  const { seed = Math.floor(Math.random() * 2 ** 32), difficulty, maxRestarts = 30 } = opts;
  const targetRank = DIFFICULTY_RANK[difficulty];

  for (let restart = 0; restart < maxRestarts; restart++) {
    const rng = mulberry32((seed + restart * 0x9e3779b1) >>> 0);
    const solution = fillSolvedGrid(rng);
    const puzzle = cloneGrid(solution);
    const order = rng.shuffle([...Array(CELL_COUNT).keys()] as CellIndex[]);

    for (const i of order) {
      const saved = puzzle[i]!;
      if (saved === 0) continue;
      puzzle[i] = 0;
      if (!hasUniqueSolution(puzzle)) {
        puzzle[i] = saved;
        continue;
      }
      const r = rate(puzzle);
      if (!r.solved) {
        puzzle[i] = saved;
        continue;
      }
      if (DIFFICULTY_RANK[r.difficulty as Difficulty] > targetRank) {
        puzzle[i] = saved;
      }
    }

    const final = rate(puzzle);
    if (final.solved && final.difficulty === difficulty) {
      let clueCount = 0;
      for (let k = 0; k < CELL_COUNT; k++) if (puzzle[k] !== 0) clueCount++;
      return {
        givens: puzzle as Grid,
        solution: solution as Grid,
        difficulty,
        techniqueCounts: final.techniqueCounts,
        clueCount,
      };
    }
  }

  throw new Error(
    `Failed to generate a ${difficulty} puzzle after ${maxRestarts} restarts (seed ${seed}).`,
  );
}

/**
 * Lenient wrapper: if the exact difficulty can't be produced quickly, fall
 * back to the nearest rank. Useful for the daily puzzle, where we'd rather
 * ship *something* than fail.
 */
export function generatePuzzleLoose(opts: GeneratorOptions): Puzzle {
  try {
    return generatePuzzle(opts);
  } catch {
    const targetIdx = DIFFICULTY_ORDER.indexOf(opts.difficulty);
    const neighbours: Difficulty[] = [];
    if (targetIdx > 0) neighbours.push(DIFFICULTY_ORDER[targetIdx - 1]!);
    if (targetIdx < DIFFICULTY_ORDER.length - 1) neighbours.push(DIFFICULTY_ORDER[targetIdx + 1]!);
    for (const alt of neighbours) {
      try {
        return generatePuzzle({ ...opts, difficulty: alt });
      } catch {
        // keep trying the next neighbour
      }
    }
    throw new Error(`Could not generate puzzle near difficulty ${opts.difficulty}`);
  }
}

export function generateDaily(date: Date, difficulty: Difficulty): Puzzle {
  const yyyymmdd =
    date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
  return generatePuzzleLoose({ seed: yyyymmdd, difficulty });
}

export type { CellValue, Digit };
