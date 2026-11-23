import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { newId } from '../id';
import { zustandStorage } from '../storage';
import type { NewQueueOp, QueueOp } from './types';

type QueueState = {
  ops: QueueOp[];
  /** Ops that failed permanently (server rejected them). Kept for inspection. */
  failed: QueueOp[];
  lastSyncAt: number | null;
  /** How many failed ops the user has already seen in the warning (it reappears when more fail). */
  failedSeen: number;
  push: (op: NewQueueOp, userId: string) => QueueOp;
  removeHead: (id: string) => void;
  markAttempt: (id: string, error: string) => void;
  moveToFailed: (id: string) => void;
  clearFailed: () => void;
  /** Put rejected ops back in the queue for another try. */
  retryFailed: () => void;
  ackFailed: () => void;
  clearAll: () => void;
  setLastSync: (tv: number) => void;
};

/** Persisted offline write queue (survives app kill). */
export const useQueue = create<QueueState>()(
  persist(
    (set) => ({
      ops: [],
      failed: [],
      lastSyncAt: null,
      failedSeen: 0,
      push: (op, userId) => {
        const full = { ...op, id: newId(), userId, createdAt: Date.now(), attempts: 0 } as QueueOp;
        set((s) => ({ ops: [...s.ops, full] }));
        return full;
      },
      removeHead: (id) => set((s) => ({ ops: s.ops.filter((o) => o.id !== id) })),
      markAttempt: (id, error) =>
        set((s) => ({
          ops: s.ops.map((o) => (o.id === id ? { ...o, attempts: o.attempts + 1, lastError: error } : o)),
        })),
      moveToFailed: (id) =>
        set((s) => {
          const op = s.ops.find((o) => o.id === id);
          return {
            ops: s.ops.filter((o) => o.id !== id),
            failed: op ? [...s.failed, op].slice(-50) : s.failed,
          };
        }),
      clearFailed: () => set({ failed: [], failedSeen: 0 }),
      retryFailed: () => set((s) => ({ ops: [...s.failed.map((o) => ({ ...o, attempts: 0, lastError: undefined })), ...s.ops], failed: [], failedSeen: 0 })),
      ackFailed: () => set((s) => ({ failedSeen: s.failed.length })),
      clearAll: () => set({ ops: [], failed: [], failedSeen: 0 }),
      setLastSync: (tv) => set({ lastSyncAt: tv }),
    }),
    { name: 'kubat-queue', storage: zustandStorage, version: 1 },
  ),
);
