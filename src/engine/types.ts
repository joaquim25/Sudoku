export const N = 9;
export const CELL_COUNT = 81;
export const DIGITS: readonly Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export type Digit = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type CellValue = Digit | 0;
export type CellIndex = number;

export type Grid = readonly CellValue[];
export type MutableGrid = CellValue[];

export type CandidateMask = number;

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

export const DIFFICULTY_ORDER: readonly Difficulty[] = [
  'easy',
  'medium',
  'hard',
  'expert',
] as const;

export type TechniqueName =
  | 'naked-single'
  | 'hidden-single'
  | 'naked-pair'
  | 'hidden-pair'
  | 'naked-triple'
  | 'pointing-pair'
  | 'box-line-reduction'
  | 'x-wing';

export interface PlacementMove {
  kind: 'place';
  cell: CellIndex;
  digit: Digit;
  technique: TechniqueName;
  reason: string;
}

export interface EliminationMove {
  kind: 'eliminate';
  cell: CellIndex;
  digit: Digit;
  technique: TechniqueName;
  reason: string;
}

export type Move = PlacementMove | EliminationMove;

export interface Puzzle {
  givens: Grid;
  solution: Grid;
  difficulty: Difficulty;
  techniqueCounts: Partial<Record<TechniqueName, number>>;
  clueCount: number;
}
