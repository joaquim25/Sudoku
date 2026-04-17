/**
 * Pure streak math. Extracted so it's trivial to reason about and test
 * without Zustand, AsyncStorage, or React in the loop.
 *
 * Convention: dates are UTC ISO `YYYY-MM-DD` strings. Callers are
 * responsible for picking the right day (e.g., respecting the user's
 * local timezone if we ever ship that). For now we use UTC everywhere,
 * which is consistent with `generateDaily` in the engine.
 */

export const DAY_MS = 24 * 60 * 60 * 1000;

export function toDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = (date.getUTCMonth() + 1).toString().padStart(2, '0');
  const d = date.getUTCDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
}

export function daysBetween(a: string, b: string): number {
  const da = fromDateKey(a).getTime();
  const db = fromDateKey(b).getTime();
  return Math.round((db - da) / DAY_MS);
}

export interface StreakResult {
  streak: number;
  extended: boolean; // true if this completion pushed the streak forward
}

/**
 * Given the previous streak + last-completed date, compute the new streak
 * after completing the daily for `today`.
 *
 * - Same day as last: no change, not extended.
 * - Exactly next day: streak + 1, extended.
 * - More than one day gap, or no prior completion: streak resets to 1.
 */
export function applyDailyCompletion(
  today: string,
  previousLastDate: string | null,
  previousStreak: number,
): StreakResult {
  if (previousLastDate == null) {
    return { streak: 1, extended: true };
  }
  const gap = daysBetween(previousLastDate, today);
  if (gap === 0) return { streak: previousStreak, extended: false };
  if (gap === 1) return { streak: previousStreak + 1, extended: true };
  return { streak: 1, extended: true };
}
