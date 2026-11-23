import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage, type StateStorage } from 'zustand/middleware';

/**
 * AsyncStorage wrapper that coalesces writes (at most one per `ms`).
 * Used for stores that change very often (GPS points every second).
 * Call flush() before anything that must be durable right now.
 */
export function throttledStorage(ms: number) {
  const pending = new Map<string, string>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();

  const write = async (name: string) => {
    timers.delete(name);
    const value = pending.get(name);
    pending.delete(name);
    if (value !== undefined) await AsyncStorage.setItem(name, value);
  };

  const raw: StateStorage & { flush: () => Promise<void> } = {
    getItem: (name) => pending.get(name) ?? AsyncStorage.getItem(name),
    setItem: (name, value) => {
      pending.set(name, value);
      if (!timers.has(name)) timers.set(name, setTimeout(() => void write(name), ms));
    },
    removeItem: async (name) => {
      const tv = timers.get(name);
      if (tv) clearTimeout(tv);
      timers.delete(name);
      pending.delete(name);
      await AsyncStorage.removeItem(name);
    },
    flush: async () => {
      for (const [name, tv] of timers) {
        clearTimeout(tv);
        await write(name);
      }
    },
  };
  return { storage: createJSONStorage(() => raw), flush: raw.flush };
}
