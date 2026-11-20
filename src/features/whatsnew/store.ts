import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

/** Last build label whose "What's new" the user has seen (per device). */
export const useWhatsNew = create<{ lastSeen: string | null; markSeen: (label: string) => void }>()(
  persist((set) => ({ lastSeen: null, markSeen: (label) => set({ lastSeen: label }) }), { name: 'kubat-whatsnew', storage: zustandStorage, version: 1 }),
);
