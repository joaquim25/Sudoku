import {
  COL_OF,
  PEERS,
  ROW_OF,
  UNITS,
  computeCandidates,
  digitBit,
  gridFromString,
  gridToString,
  isFilled,
  isValid,
  maskDigits,
  popcount,
} from '../grid';

describe('grid helpers', () => {
  it('has 27 units (9 rows + 9 cols + 9 boxes)', () => {
    expect(UNITS).toHaveLength(27);
    for (const u of UNITS) expect(u).toHaveLength(9);
  });

  it('every cell has exactly 20 peers', () => {
    for (const peers of PEERS) expect(peers).toHaveLength(20);
  });

  it('ROW_OF and COL_OF agree with flat index', () => {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const i = r * 9 + c;
        expect(ROW_OF[i]).toBe(r);
        expect(COL_OF[i]).toBe(c);
      }
    }
  });

  it('popcount counts bits correctly', () => {
    expect(popcount(0)).toBe(0);
    expect(popcount(0b111111111 << 1)).toBe(9);
    expect(popcount(digitBit(1) | digitBit(5) | digitBit(9))).toBe(3);
  });

  it('maskDigits returns ascending digits', () => {
    expect(maskDigits(digitBit(3) | digitBit(7) | digitBit(1))).toEqual([1, 3, 7]);
  });

  it('roundtrips grid ↔ string', () => {
    const s = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
    const g = gridFromString(s);
    expect(gridToString(g)).toBe(s.replace(/\./g, '.'));
  });

  it('flags invalid grids', () => {
    const dup = gridFromString(
      '11.......2........3........4........5........6........7........8........9........',
    );
    expect(isValid(dup)).toBe(false);
  });

  it('empty grid is valid and not filled', () => {
    const g = gridFromString('.'.repeat(81));
    expect(isValid(g)).toBe(true);
    expect(isFilled(g)).toBe(false);
  });

  it('candidates exclude peer digits', () => {
    const g = gridFromString('1' + '.'.repeat(80));
    const cands = computeCandidates(g);
    expect(cands[0]).toBe(0); // filled cell has no candidates
    // Any peer of cell 0 should not have digit 1 as a candidate.
    for (const p of PEERS[0]!) {
      expect(cands[p]! & digitBit(1)).toBe(0);
    }
  });
});
