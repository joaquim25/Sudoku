import type { CandidateMask, CellIndex, Digit, Grid, Move, TechniqueName } from './types';
import { CELL_COUNT, DIGITS, N } from './types';
import {
  BOXES,
  BOX_OF,
  COLS,
  COL_OF,
  PEERS,
  ROWS,
  ROW_OF,
  UNITS,
  computeCandidates,
  digitBit,
  maskDigits,
  popcount,
} from './grid';

export interface SolveState {
  grid: Digit[] | (0 | Digit)[];
  cands: CandidateMask[];
}

export function makeSolveState(g: Grid): SolveState {
  return {
    grid: g.slice() as (0 | Digit)[],
    cands: computeCandidates(g),
  };
}

type Finder = (state: SolveState) => Move[];

function unitName(unitIdx: number): string {
  if (unitIdx < N) return `row ${unitIdx + 1}`;
  if (unitIdx < 2 * N) return `column ${unitIdx - N + 1}`;
  return `box ${unitIdx - 2 * N + 1}`;
}

function cellLabel(i: CellIndex): string {
  return `R${ROW_OF[i]! + 1}C${COL_OF[i]! + 1}`;
}

// --- Technique: Naked Single -----------------------------------------------
const findNakedSingle: Finder = (state) => {
  for (let i = 0; i < CELL_COUNT; i++) {
    if (state.grid[i] !== 0) continue;
    const mask = state.cands[i]!;
    if (popcount(mask) === 1) {
      const d = maskDigits(mask)[0]!;
      return [
        {
          kind: 'place',
          cell: i,
          digit: d,
          technique: 'naked-single',
          reason: `${cellLabel(i)} has only one candidate: ${d}.`,
        },
      ];
    }
  }
  return [];
};

// --- Technique: Hidden Single ----------------------------------------------
const findHiddenSingle: Finder = (state) => {
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u]!;
    for (const d of DIGITS) {
      const bit = digitBit(d);
      let count = 0;
      let target = -1;
      for (const i of unit) {
        if (state.grid[i] !== 0) {
          if (state.grid[i] === d) {
            count = -1;
            break;
          }
          continue;
        }
        if (state.cands[i]! & bit) {
          count++;
          target = i;
          if (count > 1) break;
        }
      }
      if (count === 1) {
        return [
          {
            kind: 'place',
            cell: target,
            digit: d,
            technique: 'hidden-single',
            reason: `${d} can only go in ${cellLabel(target)} within ${unitName(u)}.`,
          },
        ];
      }
    }
  }
  return [];
};

// --- Technique: Naked Pair --------------------------------------------------
const findNakedPair: Finder = (state) => {
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u]!;
    const empties = unit.filter((i) => state.grid[i] === 0);
    for (let a = 0; a < empties.length; a++) {
      const ia = empties[a]!;
      const ma = state.cands[ia]!;
      if (popcount(ma) !== 2) continue;
      for (let b = a + 1; b < empties.length; b++) {
        const ib = empties[b]!;
        if (state.cands[ib] !== ma) continue;
        const elims: Move[] = [];
        for (const j of empties) {
          if (j === ia || j === ib) continue;
          const shared = state.cands[j]! & ma;
          if (shared) {
            for (const d of maskDigits(shared)) {
              elims.push({
                kind: 'eliminate',
                cell: j,
                digit: d,
                technique: 'naked-pair',
                reason: `${cellLabel(ia)} and ${cellLabel(ib)} form a naked pair (${maskDigits(ma).join(',')}) in ${unitName(u)}.`,
              });
            }
          }
        }
        if (elims.length) return elims;
      }
    }
  }
  return [];
};

// --- Technique: Hidden Pair -------------------------------------------------
const findHiddenPair: Finder = (state) => {
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u]!;
    const digitCells = new Map<Digit, CellIndex[]>();
    for (const d of DIGITS) digitCells.set(d, []);
    for (const i of unit) {
      if (state.grid[i] !== 0) continue;
      for (const d of maskDigits(state.cands[i]!)) digitCells.get(d)!.push(i);
    }
    const twoCellDigits = DIGITS.filter((d) => digitCells.get(d)!.length === 2);
    for (let a = 0; a < twoCellDigits.length; a++) {
      const da = twoCellDigits[a]!;
      const cellsA = digitCells.get(da)!;
      for (let b = a + 1; b < twoCellDigits.length; b++) {
        const db = twoCellDigits[b]!;
        const cellsB = digitCells.get(db)!;
        if (cellsA[0] !== cellsB[0] || cellsA[1] !== cellsB[1]) continue;
        const keepMask = digitBit(da) | digitBit(db);
        const elims: Move[] = [];
        for (const i of cellsA) {
          const extra = state.cands[i]! & ~keepMask;
          if (extra) {
            for (const d of maskDigits(extra)) {
              elims.push({
                kind: 'eliminate',
                cell: i,
                digit: d,
                technique: 'hidden-pair',
                reason: `${da} and ${db} only fit in ${cellLabel(cellsA[0]!)} and ${cellLabel(cellsA[1]!)} within ${unitName(u)}.`,
              });
            }
          }
        }
        if (elims.length) return elims;
      }
    }
  }
  return [];
};

// --- Technique: Naked Triple ------------------------------------------------
const findNakedTriple: Finder = (state) => {
  for (let u = 0; u < UNITS.length; u++) {
    const unit = UNITS[u]!;
    const empties = unit.filter((i) => state.grid[i] === 0);
    for (let a = 0; a < empties.length; a++) {
      for (let b = a + 1; b < empties.length; b++) {
        for (let c = b + 1; c < empties.length; c++) {
          const ia = empties[a]!;
          const ib = empties[b]!;
          const ic = empties[c]!;
          const union = state.cands[ia]! | state.cands[ib]! | state.cands[ic]!;
          if (popcount(union) !== 3) continue;
          const digits = maskDigits(union);
          const elims: Move[] = [];
          for (const j of empties) {
            if (j === ia || j === ib || j === ic) continue;
            const shared = state.cands[j]! & union;
            if (shared) {
              for (const d of maskDigits(shared)) {
                elims.push({
                  kind: 'eliminate',
                  cell: j,
                  digit: d,
                  technique: 'naked-triple',
                  reason: `${cellLabel(ia)}, ${cellLabel(ib)}, ${cellLabel(ic)} form a naked triple (${digits.join(',')}) in ${unitName(u)}.`,
                });
              }
            }
          }
          if (elims.length) return elims;
        }
      }
    }
  }
  return [];
};

// --- Technique: Pointing Pair (Box → Row/Col) -------------------------------
const findPointingPair: Finder = (state) => {
  for (let bIdx = 0; bIdx < N; bIdx++) {
    const box = BOXES[bIdx]!;
    for (const d of DIGITS) {
      const bit = digitBit(d);
      const cells: CellIndex[] = [];
      let alreadyPlaced = false;
      for (const i of box) {
        if (state.grid[i] === d) {
          alreadyPlaced = true;
          break;
        }
        if (state.grid[i] === 0 && state.cands[i]! & bit) cells.push(i);
      }
      if (alreadyPlaced || cells.length < 2) continue;
      const rows = new Set(cells.map((i) => ROW_OF[i]!));
      const cols = new Set(cells.map((i) => COL_OF[i]!));
      if (rows.size === 1) {
        const r = [...rows][0]!;
        const elims: Move[] = [];
        for (const j of ROWS[r]!) {
          if (BOX_OF[j] === bIdx) continue;
          if (state.grid[j] === 0 && state.cands[j]! & bit) {
            elims.push({
              kind: 'eliminate',
              cell: j,
              digit: d,
              technique: 'pointing-pair',
              reason: `In box ${bIdx + 1}, ${d} only fits in row ${r + 1}, so it is eliminated elsewhere in that row.`,
            });
          }
        }
        if (elims.length) return elims;
      }
      if (cols.size === 1) {
        const c = [...cols][0]!;
        const elims: Move[] = [];
        for (const j of COLS[c]!) {
          if (BOX_OF[j] === bIdx) continue;
          if (state.grid[j] === 0 && state.cands[j]! & bit) {
            elims.push({
              kind: 'eliminate',
              cell: j,
              digit: d,
              technique: 'pointing-pair',
              reason: `In box ${bIdx + 1}, ${d} only fits in column ${c + 1}, so it is eliminated elsewhere in that column.`,
            });
          }
        }
        if (elims.length) return elims;
      }
    }
  }
  return [];
};

// --- Technique: Box/Line Reduction (Row/Col → Box) --------------------------
const findBoxLineReduction: Finder = (state) => {
  const lines = [
    ...ROWS.map((r, idx) => ({ unit: r, kind: 'row' as const, idx })),
    ...COLS.map((c, idx) => ({ unit: c, kind: 'col' as const, idx })),
  ];
  for (const { unit, kind, idx } of lines) {
    for (const d of DIGITS) {
      const bit = digitBit(d);
      const cells: CellIndex[] = [];
      let placed = false;
      for (const i of unit) {
        if (state.grid[i] === d) {
          placed = true;
          break;
        }
        if (state.grid[i] === 0 && state.cands[i]! & bit) cells.push(i);
      }
      if (placed || cells.length < 2) continue;
      const boxes = new Set(cells.map((i) => BOX_OF[i]!));
      if (boxes.size === 1) {
        const bIdx = [...boxes][0]!;
        const elims: Move[] = [];
        for (const j of BOXES[bIdx]!) {
          const inLine = kind === 'row' ? ROW_OF[j] === idx : COL_OF[j] === idx;
          if (inLine) continue;
          if (state.grid[j] === 0 && state.cands[j]! & bit) {
            elims.push({
              kind: 'eliminate',
              cell: j,
              digit: d,
              technique: 'box-line-reduction',
              reason: `In ${kind} ${idx + 1}, ${d} only fits in box ${bIdx + 1}, so it is eliminated elsewhere in that box.`,
            });
          }
        }
        if (elims.length) return elims;
      }
    }
  }
  return [];
};

// --- Technique: X-Wing ------------------------------------------------------
function digitPositionsInLine(
  state: SolveState,
  line: readonly CellIndex[],
  d: Digit,
): CellIndex[] | null {
  const bit = digitBit(d);
  const positions: CellIndex[] = [];
  for (const i of line) {
    if (state.grid[i] === d) return null;
    if (state.grid[i] === 0 && state.cands[i]! & bit) positions.push(i);
  }
  return positions;
}

const findXWing: Finder = (state) => {
  for (const d of DIGITS) {
    // Row-based: 2 rows where D has exactly 2 candidate cells in the same 2 cols.
    const rowPairs: { row: number; cols: [number, number] }[] = [];
    for (let r = 0; r < N; r++) {
      const positions = digitPositionsInLine(state, ROWS[r]!, d);
      if (positions && positions.length === 2) {
        rowPairs.push({
          row: r,
          cols: [COL_OF[positions[0]!]!, COL_OF[positions[1]!]!],
        });
      }
    }
    for (let a = 0; a < rowPairs.length; a++) {
      for (let b = a + 1; b < rowPairs.length; b++) {
        const A = rowPairs[a]!;
        const B = rowPairs[b]!;
        if (A.cols[0] !== B.cols[0] || A.cols[1] !== B.cols[1]) continue;
        const elims: Move[] = [];
        for (const c of A.cols) {
          for (const j of COLS[c]!) {
            if (ROW_OF[j] === A.row || ROW_OF[j] === B.row) continue;
            if (state.grid[j] === 0 && state.cands[j]! & digitBit(d)) {
              elims.push({
                kind: 'eliminate',
                cell: j,
                digit: d,
                technique: 'x-wing',
                reason: `X-Wing on ${d}: rows ${A.row + 1}/${B.row + 1} × columns ${A.cols[0] + 1}/${A.cols[1] + 1}.`,
              });
            }
          }
        }
        if (elims.length) return elims;
      }
    }
    // Column-based
    const colPairs: { col: number; rows: [number, number] }[] = [];
    for (let c = 0; c < N; c++) {
      const positions = digitPositionsInLine(state, COLS[c]!, d);
      if (positions && positions.length === 2) {
        colPairs.push({
          col: c,
          rows: [ROW_OF[positions[0]!]!, ROW_OF[positions[1]!]!],
        });
      }
    }
    for (let a = 0; a < colPairs.length; a++) {
      for (let b = a + 1; b < colPairs.length; b++) {
        const A = colPairs[a]!;
        const B = colPairs[b]!;
        if (A.rows[0] !== B.rows[0] || A.rows[1] !== B.rows[1]) continue;
        const elims: Move[] = [];
        for (const r of A.rows) {
          for (const j of ROWS[r]!) {
            if (COL_OF[j] === A.col || COL_OF[j] === B.col) continue;
            if (state.grid[j] === 0 && state.cands[j]! & digitBit(d)) {
              elims.push({
                kind: 'eliminate',
                cell: j,
                digit: d,
                technique: 'x-wing',
                reason: `X-Wing on ${d}: columns ${A.col + 1}/${B.col + 1} × rows ${A.rows[0] + 1}/${A.rows[1] + 1}.`,
              });
            }
          }
        }
        if (elims.length) return elims;
      }
    }
  }
  return [];
};

// --- Ordered technique registry --------------------------------------------
export interface TechniqueEntry {
  name: TechniqueName;
  find: Finder;
}

export const TECHNIQUES: readonly TechniqueEntry[] = [
  { name: 'naked-single', find: findNakedSingle },
  { name: 'hidden-single', find: findHiddenSingle },
  { name: 'naked-pair', find: findNakedPair },
  { name: 'hidden-pair', find: findHiddenPair },
  { name: 'naked-triple', find: findNakedTriple },
  { name: 'pointing-pair', find: findPointingPair },
  { name: 'box-line-reduction', find: findBoxLineReduction },
  { name: 'x-wing', find: findXWing },
] as const;

/**
 * Find the next human-readable move for a grid, scanning techniques from
 * simplest to hardest. Returns the first placement if one exists at the
 * easiest applicable technique; otherwise the first elimination. Used by
 * the hint system.
 */
export function nextMove(values: Grid): Move | null {
  const state = makeSolveState(values);
  for (const t of TECHNIQUES) {
    const moves = t.find(state);
    if (moves.length === 0) continue;
    const placement = moves.find((m) => m.kind === 'place');
    return placement ?? moves[0]!;
  }
  return null;
}

export function applyMoves(state: SolveState, moves: Move[]): void {
  for (const m of moves) {
    if (m.kind === 'place') {
      state.grid[m.cell] = m.digit;
      state.cands[m.cell] = 0;
      const bit = digitBit(m.digit);
      for (const p of PEERS[m.cell]!) state.cands[p]! &= ~bit;
    } else {
      state.cands[m.cell]! &= ~digitBit(m.digit);
    }
  }
}
