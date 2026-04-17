import { generatePuzzle, generatePuzzleLoose, generateDaily } from '../generator';
import { isValid } from '../grid';
import { hasUniqueSolution, solve } from '../solver';

jest.setTimeout(30_000);

describe('generator', () => {
  it('produces a valid easy puzzle with a unique solution', () => {
    const p = generatePuzzle({ seed: 42, difficulty: 'easy' });
    expect(isValid(p.givens)).toBe(true);
    expect(hasUniqueSolution(p.givens)).toBe(true);
    const sol = solve(p.givens);
    expect(sol).not.toBeNull();
    // Solution matches stored solution.
    for (let i = 0; i < 81; i++) expect(sol![i]).toBe(p.solution[i]);
  });

  it('same seed → same puzzle (deterministic)', () => {
    const a = generatePuzzle({ seed: 12345, difficulty: 'easy' });
    const b = generatePuzzle({ seed: 12345, difficulty: 'easy' });
    expect(a.givens).toEqual(b.givens);
  });

  it('generator produces puzzles across difficulties', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const p = generatePuzzleLoose({ seed: 7, difficulty });
      expect(hasUniqueSolution(p.givens)).toBe(true);
      expect(p.clueCount).toBeGreaterThanOrEqual(24);
      expect(p.clueCount).toBeLessThanOrEqual(60);
    }
  });

  it('generateDaily returns same puzzle for same date', () => {
    const date = new Date(Date.UTC(2026, 3, 17));
    const a = generateDaily(date, 'medium');
    const b = generateDaily(date, 'medium');
    expect(a.givens).toEqual(b.givens);
  });
});
