import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { asyncStorageAdapter } from '@/storage';
import { StorageKeys } from '@/storage/keys';
import type { Difficulty } from '@/engine';

import { applyDailyCompletion } from './dailyStreak';

export interface DailyResult {
  difficulty: Difficulty;
  seconds: number;
  mistakes: number;
}

export interface StatsState {
  gamesPlayed: number;
  gamesCompleted: number;
  bestTimeByDifficulty: Partial<Record<Difficulty, number>>;
  currentStreak: number;
  longestStreak: number;
  lastDailyCompletedAt: string | null;
  dailyResults: Record<string, DailyResult>;
  hasOnboarded: boolean;
  hasHydrated: boolean;

  recordStart: () => void;
  recordCompletion: (args: {
    difficulty: Difficulty;
    seconds: number;
    mistakes: number;
    isDaily?: boolean;
    dateKey?: string;
  }) => void;
  setOnboarded: (value: boolean) => void;
  setHydrated: (value: boolean) => void;
  resetAll: () => void;
}

const initial: Omit<StatsState, keyof ActionsOnly> = {
  gamesPlayed: 0,
  gamesCompleted: 0,
  bestTimeByDifficulty: {},
  currentStreak: 0,
  longestStreak: 0,
  lastDailyCompletedAt: null,
  dailyResults: {},
  hasOnboarded: false,
  hasHydrated: false,
};

type ActionsOnly = {
  recordStart: StatsState['recordStart'];
  recordCompletion: StatsState['recordCompletion'];
  setOnboarded: StatsState['setOnboarded'];
  setHydrated: StatsState['setHydrated'];
  resetAll: StatsState['resetAll'];
};

export const useStats = create<StatsState>()(
  persist(
    (set, get) => ({
      ...initial,

      recordStart: () =>
        set((s) => ({
          gamesPlayed: s.gamesPlayed + 1,
        })),

      recordCompletion: ({ difficulty, seconds, mistakes, isDaily, dateKey }) => {
        const s = get();
        const prevBest = s.bestTimeByDifficulty[difficulty];
        const nextBest = prevBest == null || seconds < prevBest ? seconds : prevBest;

        let currentStreak = s.currentStreak;
        let longestStreak = s.longestStreak;
        let lastDailyCompletedAt = s.lastDailyCompletedAt;
        let dailyResults = s.dailyResults;

        if (isDaily && dateKey) {
          const result = applyDailyCompletion(dateKey, s.lastDailyCompletedAt, s.currentStreak);
          currentStreak = result.streak;
          longestStreak = Math.max(longestStreak, currentStreak);
          lastDailyCompletedAt = dateKey;
          dailyResults = {
            ...s.dailyResults,
            [dateKey]: { difficulty, seconds, mistakes },
          };
        }

        set({
          gamesCompleted: s.gamesCompleted + 1,
          bestTimeByDifficulty: { ...s.bestTimeByDifficulty, [difficulty]: nextBest },
          currentStreak,
          longestStreak,
          lastDailyCompletedAt,
          dailyResults,
        });
      },

      setOnboarded: (value) => set({ hasOnboarded: value }),
      setHydrated: (value) => set({ hasHydrated: value }),
      resetAll: () => set({ ...initial, hasHydrated: true }),
    }),
    {
      name: StorageKeys.stats,
      storage: createJSONStorage(() => asyncStorageAdapter),
      partialize: (s) => ({
        gamesPlayed: s.gamesPlayed,
        gamesCompleted: s.gamesCompleted,
        bestTimeByDifficulty: s.bestTimeByDifficulty,
        currentStreak: s.currentStreak,
        longestStreak: s.longestStreak,
        lastDailyCompletedAt: s.lastDailyCompletedAt,
        dailyResults: s.dailyResults,
        hasOnboarded: s.hasOnboarded,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    },
  ),
);
