import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

/**
 * Which questions each child has recently seen, per module — persisted so
 * that closing and reopening the app does not serve the same questions
 * again (v1 kept this in memory only, which is why kids saw repeats).
 *
 * Keys are `${profileId}::${moduleId}`; values are hashed content keys,
 * oldest → newest, capped by the picker (MAX_HISTORY_PER_MODULE).
 * Kept in its own localStorage entry so it never bloats the profile store.
 */
interface SeenState {
  history: Record<string, string[]>;
  /** Returns a mutable copy; commit it back with `setHistory`. */
  getHistory: (profileId: string | null, moduleId: string) => string[];
  setHistory: (profileId: string | null, moduleId: string, keys: string[]) => void;
  clearAll: () => void;
}

export function seenKey(profileId: string | null, moduleId: string): string {
  return `${profileId ?? 'guest'}::${moduleId}`;
}

// localStorage can throw (private mode, quota, blocked storage); the app
// must keep working without persistence in that case.
const safeStorage = createJSONStorage(() => ({
  getItem: (name: string) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      /* storage full or unavailable — keep the in-memory copy only */
    }
  },
  removeItem: (name: string) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
}));

export const useSeenStore = create<SeenState>()(
  persist(
    (set, get) => ({
      history: {},
      getHistory: (profileId, moduleId) => [...(get().history[seenKey(profileId, moduleId)] ?? [])],
      setHistory: (profileId, moduleId, keys) =>
        set((s) => ({ history: { ...s.history, [seenKey(profileId, moduleId)]: keys } })),
      clearAll: () => set({ history: {} }),
    }),
    { name: 'playlearn_v2_seen', version: 1, storage: safeStorage },
  ),
);
