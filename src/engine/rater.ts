import type { Difficulty, Grid, Move, TechniqueName } from './types';
import { CELL_COUNT } from './types';
import { TECHNIQUES, applyMoves, makeSolveState } from './techniques';

export interface RatingResult {
  solved: boolean;
  difficulty: Difficulty | 'unsolvable-by-human';
  techniqueCounts: Partial<Record<TechniqueName, number>>;
  moveLog: Move[];
}

const DIFFICULTY_BY_MAX_TECHNIQUE: Record<TechniqueName, Difficulty> = {
  'naked-single': 'easy',
  'hidden-single': 'easy',
  'naked-pair': 'medium',
  'hidden-pair': 'medium',
  'naked-triple': 'medium',
  'pointing-pair': 'hard',
  'box-line-reduction': 'hard',
  'x-wing': 'expert',
};

const DIFFICULTY_RANK: Record<Difficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
  expert: 3,
};

export function rate(puzzle: Grid): RatingResult {
  const state = makeSolveState(puzzle);
  const counts: Partial<Record<TechniqueName, number>> = {};
  const log: Move[] = [];
  let maxDifficulty: Difficulty = 'easy';

  for (;;) {
    let empties = 0;
    for (let i = 0; i < CELL_COUNT; i++) if (state.grid[i] === 0) empties++;
    if (empties === 0) {
      return { solved: true, difficulty: maxDifficulty, techniqueCounts: counts, moveLog: log };
    }
    let progressed = false;
    for (const t of TECHNIQUES) {
      const moves = t.find(state);
      if (moves.length === 0) continue;
      counts[t.name] = (counts[t.name] ?? 0) + 1;
      const tierForTechnique = DIFFICULTY_BY_MAX_TECHNIQUE[t.name];
      if (DIFFICULTY_RANK[tierForTechnique] > DIFFICULTY_RANK[maxDifficulty]) {
        maxDifficulty = tierForTechnique;
      }
      applyMoves(state, moves);
      log.push(...moves);
      progressed = true;
      break;
    }
    if (!progressed) {
      return {
        solved: false,
        difficulty: 'unsolvable-by-human',
        techniqueCounts: counts,
        moveLog: log,
      };
    }
  }
}
