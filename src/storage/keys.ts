/**
 * Storage keys — single source of truth so a typo doesn't silently orphan
 * persisted data.
 */
export const StorageKeys = {
  game: 'ember.game.v1',
  stats: 'ember.stats.v1',
  settings: 'ember.settings.v1',
} as const;

export type StorageKey = (typeof StorageKeys)[keyof typeof StorageKeys];
