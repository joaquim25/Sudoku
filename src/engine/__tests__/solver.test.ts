import { gridFromString, gridToString } from '../grid';
import { countSolutions, hasUniqueSolution, isSolved, solve, solveUnique } from '../solver';

const CLASSIC_PUZZLE =
  '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
const CLASSIC_SOLUTION =
  '534678912672195348198342567859761423426853791713924856961537284287419635345286179';

describe('solver', () => {
  it('solves the classic puzzle', () => {
    const g = gridFromString(CLASSIC_PUZZLE);
    const sol = solve(g);
    expect(sol).not.toBeNull();
    expect(gridToString(sol!)).toBe(CLASSIC_SOLUTION);
  });

  it('classic puzzle has a unique solution', () => {
    expect(hasUniqueSolution(gridFromString(CLASSIC_PUZZLE))).toBe(true);
    expect(solveUnique(gridFromString(CLASSIC_PUZZLE))).not.toBeNull();
  });

  it('empty grid is not uniquely solvable', () => {
    const empty = gridFromString('.'.repeat(81));
    expect(hasUniqueSolution(empty)).toBe(false);
    expect(countSolutions(empty, 2)).toBeGreaterThanOrEqual(2);
  });

  it('returns null for inconsistent grids', () => {
    // Row with duplicate 1s is invalid.
    const bad = gridFromString('11' + '.'.repeat(79));
    expect(solve(bad)).toBeNull();
  });

  it('isSolved recognises a full valid grid', () => {
    expect(isSolved(gridFromString(CLASSIC_SOLUTION))).toBe(true);
    expect(isSolved(gridFromString(CLASSIC_PUZZLE))).toBe(false);
  });

  it('countSolutions caps at the requested limit', () => {
    const loose = gridFromString('.'.repeat(81));
    expect(countSolutions(loose, 5)).toBe(5);
  });

  it('solves a hard, near-minimal puzzle (17 clues)', () => {
    // Famous 17-clue puzzle by Arto Inkala style; verified unique.
    const hard =
      '.......1.4.........2...........5.4.7..8...3....1.9....3..4..2...5.1........8.6...';
    const sol = solveUnique(gridFromString(hard));
    expect(sol).not.toBeNull();
  });
});
