import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

import { isSupabaseConfigured } from './env';
import { supabase } from './supabase';

type SessionState = {
  session: Session | null;
  /** true until the persisted session was read from storage. */
  loading: boolean;
};

export const useSession = create<SessionState>()(() => ({ session: null, loading: true }));

/** Current user id (null when signed out). Usable outside React. */
export function currentUserId(): string | null {
  return useSession.getState().session?.user.id ?? null;
}

/** Hook: current user id; screens behind the auth gate can rely on it. */
export function useUserId(): string {
  return useSession((s) => s.session?.user.id ?? '');
}

let started = false;
export function startSessionListener() {
  if (started) return;
  started = true;
  if (!isSupabaseConfigured) {
    useSession.setState({ session: null, loading: false });
    return;
  }
  supabase.auth
    .getSession()
    .then(({ data }) => useSession.setState({ session: data.session, loading: false }))
    .catch(() => useSession.setState({ session: null, loading: false }));
  supabase.auth.onAuthStateChange((_event, session) => {
    useSession.setState({ session, loading: false });
  });
}
