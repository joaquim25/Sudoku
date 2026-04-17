import AsyncStorage from '@react-native-async-storage/async-storage';
import type { StateStorage } from 'zustand/middleware';

/**
 * Adapter that plugs AsyncStorage into Zustand's `persist` middleware.
 * Isolating the adapter here means swapping to MMKV (when we add a dev
 * client) is a one-line change.
 */
export const asyncStorageAdapter: StateStorage = {
  getItem: async (name) => AsyncStorage.getItem(name),
  setItem: async (name, value) => AsyncStorage.setItem(name, value),
  removeItem: async (name) => AsyncStorage.removeItem(name),
};

export { StorageKeys } from './keys';
export type { StorageKey } from './keys';
