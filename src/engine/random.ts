/**
 * Mulberry32 — small deterministic PRNG so generated puzzles are reproducible
 * given a seed. Critical for daily puzzles (seed = YYYYMMDD) and tests.
 */
export interface Rng {
  next(): number;
  int(maxExclusive: number): number;
  shuffle<T>(arr: T[]): T[];
  pick<T>(arr: readonly T[]): T;
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (max: number): number => Math.floor(next() * max);
  return {
    next,
    int,
    shuffle<T>(arr: T[]): T[] {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [arr[i], arr[j]] = [arr[j]!, arr[i]!];
      }
      return arr;
    },
    pick<T>(arr: readonly T[]): T {
      return arr[int(arr.length)]!;
    },
  };
}
