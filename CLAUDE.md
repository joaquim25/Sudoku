# CLAUDE.md

Conventions and context for Claude / future contributors. Read this before editing.

## Project

**Ember Sudoku** — cross-platform (iOS + Android) Sudoku app. Cut-scope MVP target: ~12 weeks. Stack: React Native + Expo + TypeScript + Supabase (backend lands in a later cycle). Monetization: hybrid — F2P shell (gems, daily rewards, rewarded ads) with ethical core (no energy paywalls, no mid-puzzle interstitials, no loot boxes, no pay-to-win).

Differentiator: **technique-aware scoring**. The solver detects which techniques (naked single → X-wing) were required, and the metagame ("Ember") rewards *how* you played, not just that you did.

Strategic brief: `/root/.claude/plans/did-you-get-my-mighty-ember.md`

## Layout

```
src/engine/         Pure-TS Sudoku engine. No RN or DOM deps. Tested with Jest.
  types.ts          Grid/Digit/Puzzle/Move/Technique types.
  grid.ts           Bitmask helpers, units, peers, parse/serialize.
  solver.ts         Backtracking solver + uniqueness check.
  techniques.ts     Human-style technique detectors (8 implemented).
  rater.ts          Rates a puzzle by replaying with techniques.
  generator.ts      Produces puzzles at target difficulty + seed.
  random.ts         Mulberry32 — deterministic PRNG (daily puzzle, tests).
  index.ts          Public API.
  __tests__/        Jest unit tests.
```

```
app/                Expo Router screens (index, play, stats, onboarding).
src/screens/        Screen-sized components.
src/components/     Smaller building blocks (Board, Cell, NumberPad, Header).
src/state/          Zustand stores (game, stats) + pure helpers (dailyStreak).
src/storage/        AsyncStorage adapter for Zustand `persist` + StorageKeys.
src/design/         Design tokens (Paper & Ink palette, spacing, type).
```

## Scripts

| Command | What |
| --- | --- |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint + Prettier check |
| `npm run format` | Prettier write |
| `npm test` | Jest |
| `npm run test:coverage` | Jest + coverage |
| `npm start` | `expo start` (only once UI lands) |

## Invariants

- **The engine is pure TS.** It must never import from React, React Native, Expo, or any DOM / Node-specific API beyond `Math.random`. This keeps it testable and portable (web, workers, future ports).
- **Grids are 81-cell flat arrays.** `CellValue = 0 | 1..9`. Never a 2D array.
- **Candidates are 10-bit masks** (bit `1<<d` set means digit `d` is a candidate). Bit 0 unused. Use `digitBit`, `maskDigits`, `popcount` from `grid.ts`.
- **Deterministic generation.** Same seed + same difficulty → identical puzzle. Any RNG must flow through `mulberry32`. No `Math.random()` inside the generator.
- **Solver uniqueness.** Anything consumed by the generator or rater must go through `hasUniqueSolution` (cap=2 search). Don't introduce new solver paths without this guarantee.

## Adding a Technique

1. Implement `Finder` in `techniques.ts`. Return `[]` when not applicable; return all eliminations in one unit when found.
2. Register in the `TECHNIQUES` array in solver-progression order (easier techniques first — the rater and generator rely on this).
3. Add the technique name to `TechniqueName` in `types.ts` and map it to a difficulty tier in `rater.ts::DIFFICULTY_BY_MAX_TECHNIQUE`.
4. Add unit test in `__tests__/techniques.test.ts` with a crafted minimal grid that only this technique can make progress on.

## Testing Discipline

- No network / FS in engine tests.
- Generator tests use `jest.setTimeout(30_000)` — if you make the generator slower, fix it don't widen the timeout.
- All generator tests must use fixed seeds so failures are reproducible.

## Monetization Red Lines (refuse to implement)

- Energy / lives systems
- Mid-puzzle interstitials
- Pay-to-win hints (hints must always be earnable via gems or rewarded ads)
- Loot boxes / gacha
- Countdown FOMO timers on purchases
- Non-skippable ads

Any PR introducing the above should be flagged to the user for explicit sign-off.

## Cycle Status

- **Cycle 1 (Weeks 1-3):** Engine ✅ · Playable board ✅ · Daily flow + persistence + onboarding + stats ✅
- **Cycle 2:** Supabase backend, leaderboards, auth
- **Cycle 3:** Monetization (RevenueCat, rewarded ads, gems economy)
- **Cycle 4:** Ember metagame visuals, first variant (Killer)
- **Cycle 5:** Expedition mode (weekly events)
- **Cycle 6:** Polish, soft launch, store submission
