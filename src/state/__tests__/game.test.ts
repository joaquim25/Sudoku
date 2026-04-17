import { PEERS, generatePuzzle } from '@/engine';

import { useGame } from '../game';

describe('useGame store', () => {
  beforeEach(() => {
    useGame.getState().reset();
  });

  const startFreshPuzzle = () => {
    const p = generatePuzzle({ seed: 42, difficulty: 'easy' });
    useGame.getState().newGame(p);
    return p;
  };

  it('newGame loads givens and resets counters', () => {
    const p = startFreshPuzzle();
    const s = useGame.getState();
    expect(s.values).toEqual(p.givens);
    expect(s.mistakes).toBe(0);
    expect(s.elapsedSeconds).toBe(0);
    expect(s.isPaused).toBe(false);
    expect(s.isComplete).toBe(false);
  });

  it('selectCell records selection', () => {
    startFreshPuzzle();
    useGame.getState().selectCell(5);
    expect(useGame.getState().selectedCell).toBe(5);
  });

  it('entering the correct digit does not increase mistakes', () => {
    const p = startFreshPuzzle();
    const emptyIdx = p.givens.findIndex((v) => v === 0);
    useGame.getState().selectCell(emptyIdx);
    useGame.getState().inputDigit(p.solution[emptyIdx] as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9);
    const s = useGame.getState();
    expect(s.mistakes).toBe(0);
    expect(s.errorCells.has(emptyIdx)).toBe(false);
    expect(s.values[emptyIdx]).toBe(p.solution[emptyIdx]);
  });

  it('entering an incorrect digit increments mistakes and flags the cell', () => {
    const p = startFreshPuzzle();
    const emptyIdx = p.givens.findIndex((v) => v === 0);
    const correct = p.solution[emptyIdx] as number;
    const wrong = (correct === 1 ? 2 : 1) as 1 | 2;
    useGame.getState().selectCell(emptyIdx);
    useGame.getState().inputDigit(wrong);
    const s = useGame.getState();
    expect(s.mistakes).toBe(1);
    expect(s.errorCells.has(emptyIdx)).toBe(true);
  });

  it('givens are locked — inputDigit on a given cell is a no-op', () => {
    const p = startFreshPuzzle();
    const givenIdx = p.givens.findIndex((v) => v !== 0);
    const givenVal = p.givens[givenIdx];
    useGame.getState().selectCell(givenIdx);
    useGame.getState().inputDigit(9);
    expect(useGame.getState().values[givenIdx]).toBe(givenVal);
  });

  it('pencil mode toggles candidates without committing a value', () => {
    const p = startFreshPuzzle();
    const emptyIdx = p.givens.findIndex((v) => v === 0);
    useGame.getState().selectCell(emptyIdx);
    useGame.getState().setPencilMode(true);
    useGame.getState().inputDigit(3);
    useGame.getState().inputDigit(7);
    const s = useGame.getState();
    expect(s.values[emptyIdx]).toBe(0);
    // bits 3 and 7 set
    expect(s.pencils[emptyIdx]! & (1 << 3)).not.toBe(0);
    expect(s.pencils[emptyIdx]! & (1 << 7)).not.toBe(0);
  });

  it('committing a value clears the cell pencils and the digit from peer pencils', () => {
    const p = startFreshPuzzle();
    const emptyIdx = p.givens.findIndex((v) => v === 0);
    const correct = p.solution[emptyIdx] as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    const state = useGame.getState();
    // Prime: put the correct digit as a pencil mark on a peer.
    state.selectCell(0); // cheap: any cell works; pick a peer of emptyIdx
    // Find a specific peer that's empty.
    const peerIdx = PEERS[emptyIdx]!.find((p) => p !== emptyIdx);
    if (peerIdx != null && p.givens[peerIdx] === 0) {
      state.selectCell(peerIdx);
      state.setPencilMode(true);
      state.inputDigit(correct);
      expect(state.pencils[peerIdx]! & (1 << correct)).not.toBe(0);
    }
    state.setPencilMode(false);
    state.selectCell(emptyIdx);
    state.inputDigit(correct);
    if (peerIdx != null && p.givens[peerIdx] === 0) {
      expect(useGame.getState().pencils[peerIdx]! & (1 << correct)).toBe(0);
    }
  });

  it('undo restores the previous value', () => {
    const p = startFreshPuzzle();
    const emptyIdx = p.givens.findIndex((v) => v === 0);
    const correct = p.solution[emptyIdx] as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    useGame.getState().selectCell(emptyIdx);
    useGame.getState().inputDigit(correct);
    expect(useGame.getState().values[emptyIdx]).toBe(correct);
    useGame.getState().undo();
    expect(useGame.getState().values[emptyIdx]).toBe(0);
  });

  it('erase clears value and pencils on the selected cell', () => {
    const p = startFreshPuzzle();
    const emptyIdx = p.givens.findIndex((v) => v === 0);
    const correct = p.solution[emptyIdx] as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
    useGame.getState().selectCell(emptyIdx);
    useGame.getState().inputDigit(correct);
    useGame.getState().erase();
    const s = useGame.getState();
    expect(s.values[emptyIdx]).toBe(0);
    expect(s.pencils[emptyIdx]).toBe(0);
  });

  it('tick advances timer while not paused/complete', () => {
    startFreshPuzzle();
    useGame.getState().tick(1);
    useGame.getState().tick(2);
    expect(useGame.getState().elapsedSeconds).toBe(3);
    useGame.getState().togglePause();
    useGame.getState().tick(5);
    expect(useGame.getState().elapsedSeconds).toBe(3);
  });

  it('detects completion when the final correct digit is placed', () => {
    const p = startFreshPuzzle();
    // Fill every empty cell with the solution's digit.
    const state = useGame.getState();
    for (let i = 0; i < 81; i++) {
      if (p.givens[i] === 0) {
        state.selectCell(i);
        state.inputDigit(p.solution[i] as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9);
      }
    }
    expect(useGame.getState().isComplete).toBe(true);
    expect(useGame.getState().mistakes).toBe(0);
  });
});
