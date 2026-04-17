import { applyDailyCompletion, daysBetween, fromDateKey, toDateKey } from '../dailyStreak';

describe('dailyStreak', () => {
  it('toDateKey formats UTC dates as YYYY-MM-DD', () => {
    expect(toDateKey(new Date(Date.UTC(2026, 3, 1)))).toBe('2026-04-01');
    expect(toDateKey(new Date(Date.UTC(2026, 11, 31)))).toBe('2026-12-31');
  });

  it('fromDateKey roundtrips', () => {
    const d = new Date(Date.UTC(2026, 6, 15));
    expect(toDateKey(fromDateKey(toDateKey(d)))).toBe('2026-07-15');
  });

  it('daysBetween respects the calendar', () => {
    expect(daysBetween('2026-04-01', '2026-04-02')).toBe(1);
    expect(daysBetween('2026-04-01', '2026-04-08')).toBe(7);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
    expect(daysBetween('2026-04-02', '2026-04-01')).toBe(-1);
  });

  it('first-ever completion starts a streak of 1', () => {
    expect(applyDailyCompletion('2026-04-17', null, 0)).toEqual({ streak: 1, extended: true });
  });

  it('completion on consecutive day extends streak', () => {
    expect(applyDailyCompletion('2026-04-18', '2026-04-17', 3)).toEqual({
      streak: 4,
      extended: true,
    });
  });

  it('second completion on the same day is a no-op', () => {
    expect(applyDailyCompletion('2026-04-17', '2026-04-17', 5)).toEqual({
      streak: 5,
      extended: false,
    });
  });

  it('gap of 2+ days resets streak to 1', () => {
    expect(applyDailyCompletion('2026-04-20', '2026-04-17', 10)).toEqual({
      streak: 1,
      extended: true,
    });
  });
});
