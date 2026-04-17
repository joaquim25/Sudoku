import { gridFromString } from '../grid';
import { TECHNIQUES, makeSolveState } from '../techniques';

function findByName(name: string) {
  return TECHNIQUES.find((t) => t.name === name)!;
}

describe('techniques', () => {
  it('detects a naked single', () => {
    // Row 1: 1-8 placed, column/box constraints leave only 9 for R1C9.
    const g = gridFromString(
      '12345678.' +
        '.........' +
        '.........' +
        '.........' +
        '.........' +
        '.........' +
        '.........' +
        '.........' +
        '.........',
    );
    const state = makeSolveState(g);
    const moves = findByName('naked-single').find(state);
    expect(moves.length).toBeGreaterThan(0);
    expect(moves[0]!.kind).toBe('place');
    expect(moves[0]!.digit).toBe(9);
  });

  it('detects a hidden single in a row', () => {
    // Row 1 has no givens. 1s at R2C4, R3C7, R4C2, R5C3 eliminate 1 from
    // every column of row 1 except column 1, and from boxes 2 and 3.
    // Thus 1 only fits in R1C1 within row 1 → hidden single.
    const g = gridFromString(
      '.........' +
        '...1.....' +
        '......1..' +
        '.1.......' +
        '..1......' +
        '.........' +
        '.........' +
        '.........' +
        '.........',
    );
    const state = makeSolveState(g);
    const moves = findByName('hidden-single').find(state);
    expect(moves.length).toBeGreaterThan(0);
    const m = moves[0]!;
    expect(m.kind).toBe('place');
    expect(m.digit).toBe(1);
    expect(m.cell).toBe(0); // R1C1
  });

  it('every technique finder returns an array (no throws on empty grid)', () => {
    const g = gridFromString('.'.repeat(81));
    const state = makeSolveState(g);
    for (const t of TECHNIQUES) {
      expect(Array.isArray(t.find(state))).toBe(true);
    }
  });
});
