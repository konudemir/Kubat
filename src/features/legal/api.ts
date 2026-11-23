import { useQuery } from '@tanstack/react-query';
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { useMemo } from 'react';

import { clearLocal } from '@/features/profile/account';
import { newId } from '@/lib/id';
import { queryClient } from '@/lib/query';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { supabase } from '@/lib/supabase';
import { BUILD_LABEL } from '@/lib/version';
import { consentRows, consentStatus, CURRENT_VERSIONS, type ConsentRecord, type ConsentStatus, type ConsentType } from './logic';
import type { LegalLang } from './types';
import { t } from '@/lib/i18n';

const KEY = 'consents';

/**
 * The user's consent log (append-only `consents` table). Not part of the offline
 * queue: consents are written directly and need a connection, so a consent
 * is never "given" locally without reaching the server.
 */
export function useConsents(): { status: ConsentStatus | null; rows: ConsentRecord[] | undefined; isError: boolean; refetch: () => void } {
  const userId = useSession((s) => s.session?.user.id ?? null);
  const q = useQuery({
    queryKey: [KEY, userId],
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('consents')
        .select('type, action, document_version, created_at, locale, app_version')
        .eq('user_id', userId!)
        .order('created_at');
      if (error) throw error;
      return (data ?? []) as ConsentRecord[];
    },
  });
  const status = useMemo(() => (q.data ? consentStatus(q.data) : null), [q.data]);
  return { status, rows: q.data, isError: q.isError, refetch: () => void q.refetch() };
}

async function insert(rows: ReturnType<typeof consentRows> | { type: ConsentType; action: 'withdrawn'; document_version: string; locale: LegalLang; app_version: string }[]) {
  const userId = useSession.getState().session?.user.id;
  if (!userId) throw new Error('Not signed in');
  const { error } = await supabase.from('consents').insert(rows.map((r) => ({ ...r, id: newId(), user_id: userId })));
  if (error) throw new Error(error.message);
  await queryClient.invalidateQueries({ queryKey: [KEY] });
}

/** Record that the user gave these items now (current document versions). */
export async function recordConsents(types: readonly ConsentType[], lang: LegalLang): Promise<void> {
  if (!types.length) return;
  await insert(consentRows(types, lang, BUILD_LABEL));
  if (types.includes('privacy')) useSettings.getState().set({ privacyNoticeSeen: CURRENT_VERSIONS.privacy });
}

/** Withdraw the explicit health-data consent (the app then pauses: export / delete / give again). */
export async function withdrawHealthConsent(lang: LegalLang): Promise<void> {
  await insert([{ type: 'health_consent', action: 'withdrawn', document_version: CURRENT_VERSIONS.health_consent, locale: lang, app_version: BUILD_LABEL }]);
}

export type DeleteResult = { ok: true } | { ok: false; message: string; offline?: boolean };

/**
 * Permanently delete the account: the delete-account Edge Function removes every
 * row in every table and the auth user (service role, server-side). Then all
 * local data is cleared and the session is dropped on this device.
 */
export async function deleteAccount(): Promise<DeleteResult> {
  const { error } = await supabase.functions.invoke('delete-account', { body: { confirm: 'DELETE' } });
  if (error) {
    if (error instanceof FunctionsFetchError) return { ok: false, offline: true, message: 'offline' };
    if (error instanceof FunctionsHttpError) {
      const body = (await (error.context as Response).json().catch(() => null)) as { message?: string } | null;
      return { ok: false, message: body?.message ?? t('Server error') };
    }
    return { ok: false, message: t('Server error') };
  }
  await clearLocal();
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  return { ok: true };
}
