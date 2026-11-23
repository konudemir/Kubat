import { haptic } from './haptics';
import { create } from 'zustand';

export type ToastKind = 'info' | 'success' | 'error';
export type ToastAction = { label: string; onPress: () => void };
export type Toast = { id: number; kind: ToastKind; message: string; action?: ToastAction };

type ToastState = {
  toasts: Toast[];
  show: (message: string, kind?: ToastKind, action?: ToastAction) => void;
  dismiss: (id: number) => void;
};

let nextId = 1;

export const useToasts = create<ToastState>()((set) => ({
  toasts: [],
  show: (message, kind = 'info', action) => {
    const id = nextId++;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, kind, message, action }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((tv) => tv.id !== id) })), action ? 5000 : kind === 'error' ? 5000 : 2500);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((tv) => tv.id !== id) })),
}));

/** Fire-and-forget toast from anywhere (also outside React). */
export const toast = {
  info: (m: string, action?: ToastAction) => useToasts.getState().show(m, 'info', action),
  success: (m: string, action?: ToastAction) => {
    haptic.success();
    useToasts.getState().show(m, 'success', action);
  },
  error: (m: string) => useToasts.getState().show(m, 'error'),
};
