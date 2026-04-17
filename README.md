# Ember Sudoku

A cross-platform Sudoku app (iOS + Android) built with React Native + Expo + TypeScript. Differentiator: **technique-aware scoring** — the engine detects which human solving techniques each puzzle requires, and the metagame rewards *how* you played, not just that you did.

## Status

**Cycle 1 — Week 1:** Pure-TS engine shipped. Solver, generator (seeded, difficulty-rated), technique detector (8 techniques), 23 unit tests, Jest + ESLint + Prettier + GitHub Actions CI wired up. UI scaffold and first playable board land in Week 2.

## Quickstart

```bash
npm install
npm run typecheck   # strict TS check
npm run lint        # ESLint + Prettier
npm test            # Jest unit tests
```

## Architecture

- `src/engine/` — pure-TS, no framework deps. Generator, solver, rater, technique detector. The engine is the core IP and ships unchanged to every platform (iOS, Android, web).
- `app/` — Expo Router screens (arriving Week 2).
- `src/screens/`, `src/state/`, `src/design/` — UI layer.

See [`CLAUDE.md`](./CLAUDE.md) for conventions and invariants.

## Engine capabilities (current)

| Feature | Status |
| --- | --- |
| Backtracking solver | ✅ |
| Uniqueness check (cap-2 search) | ✅ |
| Deterministic seeded generator | ✅ |
| Difficulty rater (easy / medium / hard / expert) | ✅ |
| Techniques: naked/hidden single, naked/hidden pair, naked triple, pointing pair, box/line reduction, X-wing | ✅ |
| Techniques: swordfish, XY-wing, coloring, chains | Cycle 4 |

## Tech decisions

- **React Native + Expo** — bigger ecosystem than Flutter for solo-dev mobile games, Expo EAS solves CI/CD, OTA updates are first-class.
- **Supabase** (arriving Cycle 2) — Postgres + RLS fits leaderboards and friend graphs better than Firestore.
- **Sentry + PostHog + RevenueCat** — crash, analytics/feature flags, IAP abstraction.

## License

TBD (not yet set).
