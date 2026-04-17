import type { CandidateMask, CellIndex, CellValue, Digit, Grid, MutableGrid } from './types';
import { CELL_COUNT, DIGITS, N } from './types';

export const ALL_CANDIDATES: CandidateMask = 0b111111111 << 1; // bits 1..9

export const ROW_OF: readonly number[] = Array.from({ length: CELL_COUNT }, (_, i) =>
  Math.floor(i / N),
);
export const COL_OF: readonly number[] = Array.from({ length: CELL_COUNT }, (_, i) => i % N);
export const BOX_OF: readonly number[] = Array.from(
  { length: CELL_COUNT },
  (_, i) => Math.floor(ROW_OF[i]! / 3) * 3 + Math.floor(COL_OF[i]! / 3),
);

function buildUnits(): readonly (readonly CellIndex[])[] {
  const rows: CellIndex[][] = Array.from({ length: N }, () => []);
  const cols: CellIndex[][] = Array.from({ length: N }, () => []);
  const boxes: CellIndex[][] = Array.from({ length: N }, () => []);
  for (let i = 0; i < CELL_COUNT; i++) {
    rows[ROW_OF[i]!]!.push(i);
    cols[COL_OF[i]!]!.push(i);
    boxes[BOX_OF[i]!]!.push(i);
  }
  return [...rows, ...cols, ...boxes];
}

export const UNITS: readonly (readonly CellIndex[])[] = buildUnits();
export const ROWS: readonly (readonly CellIndex[])[] = UNITS.slice(0, N);
export const COLS: readonly (readonly CellIndex[])[] = UNITS.slice(N, 2 * N);
export const BOXES: readonly (readonly CellIndex[])[] = UNITS.slice(2 * N, 3 * N);

function buildPeers(): readonly (readonly CellIndex[])[] {
  const peers: CellIndex[][] = Array.from({ length: CELL_COUNT }, () => []);
  for (let i = 0; i < CELL_COUNT; i++) {
    const set = new Set<CellIndex>();
    for (const j of ROWS[ROW_OF[i]!]!) if (j !== i) set.add(j);
    for (const j of COLS[COL_OF[i]!]!) if (j !== i) set.add(j);
    for (const j of BOXES[BOX_OF[i]!]!) if (j !== i) set.add(j);
    peers[i] = [...set];
  }
  return peers;
}

export const PEERS: readonly (readonly CellIndex[])[] = buildPeers();

export function digitBit(d: Digit): CandidateMask {
  return 1 << d;
}

export function maskDigits(mask: CandidateMask): Digit[] {
  const out: Digit[] = [];
  for (const d of DIGITS) if (mask & digitBit(d)) out.push(d);
  return out;
}

export function popcount(mask: CandidateMask): number {
  let m = mask;
  m = m - ((m >> 1) & 0x55555555);
  m = (m & 0x33333333) + ((m >> 2) & 0x33333333);
  m = (m + (m >> 4)) & 0x0f0f0f0f;
  return (m * 0x01010101) >>> 24;
}

export function emptyGrid(): MutableGrid {
  return new Array<CellValue>(CELL_COUNT).fill(0);
}

export function cloneGrid(g: Grid): MutableGrid {
  return g.slice() as MutableGrid;
}

export function gridFromString(s: string): MutableGrid {
  const digits = s.replace(/[^0-9.]/g, '');
  if (digits.length !== CELL_COUNT) {
    throw new Error(`Expected ${CELL_COUNT} cells, got ${digits.length}`);
  }
  const out = emptyGrid();
  for (let i = 0; i < CELL_COUNT; i++) {
    const ch = digits[i]!;
    out[i] = ch === '.' || ch === '0' ? 0 : (Number(ch) as CellValue);
  }
  return out;
}

export function gridToString(g: Grid): string {
  return g.map((v) => (v === 0 ? '.' : String(v))).join('');
}

export function isFilled(g: Grid): boolean {
  for (let i = 0; i < CELL_COUNT; i++) if (g[i] === 0) return false;
  return true;
}

export function isValid(g: Grid): boolean {
  for (const unit of UNITS) {
    let seen = 0;
    for (const i of unit) {
      const v = g[i]!;
      if (v === 0) continue;
      const bit = digitBit(v as Digit);
      if (seen & bit) return false;
      seen |= bit;
    }
  }
  return true;
}

export function computeCandidates(g: Grid): CandidateMask[] {
  const cands: CandidateMask[] = new Array(CELL_COUNT).fill(ALL_CANDIDATES);
  for (let i = 0; i < CELL_COUNT; i++) {
    const v = g[i]!;
    if (v !== 0) {
      cands[i] = 0;
      const bit = digitBit(v as Digit);
      for (const p of PEERS[i]!) cands[p]! &= ~bit;
    }
  }
  return cands;
}
