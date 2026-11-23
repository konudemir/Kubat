import { create } from 'zustand';

/**
 * In-app confirmation (Kubat's own bottom sheet, never the native Android
 * dialog). `ConfirmHost` (root layout) renders the current request.
 */
export type ConfirmRequest = { title: string; message: string; confirmText: string; destructive: boolean; resolve: (ok: boolean) => void };

export const useConfirm = create<{ current: ConfirmRequest | null }>(() => ({ current: null }));

/** Words that make the confirm button red. */
const DESTRUCTIVE = /delete|discard|remove|withdraw|sign out|erase|clear|\bsil\b|vazgeç|kaldır|geri al|çıkış yap|temizle/i;

/** true for actions that lose data (red button), false for neutral ones like "Replace" or "Finish". */
export function isDestructive(confirmText: string): boolean {
  return DESTRUCTIVE.test(confirmText);
}

/** Confirm an action. Resolves true if confirmed, false if cancelled or dismissed. */
export function confirm(title: string, message = '', confirmText = 'Delete'): Promise<boolean> {
  return new Promise((resolve) => {
    // a newer request replaces an unanswered one (that one counts as cancelled)
    useConfirm.getState().current?.resolve(false);
    useConfirm.setState({ current: { title, message, confirmText, destructive: isDestructive(confirmText), resolve } });
  });
}

/** Answer the open request (called by ConfirmHost). */
export function answerConfirm(ok: boolean) {
  const cur = useConfirm.getState().current;
  if (!cur) return;
  useConfirm.setState({ current: null });
  cur.resolve(ok);
}
