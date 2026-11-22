import { useQuery } from '@tanstack/react-query';
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import type { AiErrorCode } from './logic';

/**
 * Premium flag (profiles.is_premium), refreshed on every launch/focus.
 * Kept out of the 'profiles' query namespace so local profile writes
 * (which never carry is_premium) don't overwrite it in the cache.
 */
export function usePremium(): boolean {
  const userId = useSession((s) => s.session?.user.id ?? null);
  const q = useQuery({
    queryKey: ['premium', userId],
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('is_premium').eq('id', userId!).maybeSingle();
      if (error) throw error;
      return !!data?.is_premium;
    },
  });
  return q.data === true;
}

export type AiMealResult = { ok: true; text: string } | { ok: false; code: AiErrorCode | string; message?: string };

/**
 * Ask the ai-meal Edge Function for the meal's macros (JSON text, same shape as the copy/paste flow).
 * Only the meal text is sent (the function forwards exactly that to Anthropic, nothing else).
 */
export async function requestAiMeal(description: string): Promise<AiMealResult> {
  const { data, error } = await supabase.functions.invoke<{ text: string }>('ai-meal', { body: { description } });
  if (!error && data?.text) return { ok: true, text: data.text };
  if (error instanceof FunctionsHttpError) {
    const res = error.context as Response;
    const body = (await res.json().catch(() => null)) as { error?: string; message?: string } | null;
    // Function not deployed yet behaves like "not configured".
    if (!body?.error && res.status === 404) return { ok: false, code: 'ai_not_configured' };
    return { ok: false, code: body?.error ?? 'ai_error', message: body?.message };
  }
  if (error instanceof FunctionsFetchError) return { ok: false, code: 'offline' };
  return { ok: false, code: 'ai_error' };
}
