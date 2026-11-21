// Supabase Edge Function: permanently delete the caller's account.
//
// POST { confirm: "DELETE" }  (Authorization: Bearer <user JWT>)
// 200 { ok: true, rows }   -> every row in every public table + the auth user are gone
// 4xx/5xx { error, message }  error: unauthorized | bad_request | not_configured | failed
//
// Used by the app (Profile → Privacy → Delete account) and by the web deletion
// page (web/delete-account/). The service-role key is injected by Supabase into
// this function's environment and never leaves the server. Nothing personal is
// logged (no user id, no e-mail).
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}
const fail = (status: number, error: string, message: string) => reply(status, { error, message });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail(405, 'bad_request', 'Use POST.');
  try {
    const auth = req.headers.get('Authorization') ?? '';
    const token = auth.replace(/^Bearer\s+/i, '');
    const url = Deno.env.get('SUPABASE_URL') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!serviceKey) return fail(503, 'not_configured', 'Account deletion is not available right now.');
    if (!token) return fail(401, 'unauthorized', 'Please sign in again.');

    // 1. Who is calling? (also verified by the platform: verify_jwt = true)
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await admin.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user) return fail(401, 'unauthorized', 'Please sign in again.');

    // 2. Explicit confirmation.
    const body = (await req.json().catch(() => null)) as { confirm?: unknown } | null;
    if (body?.confirm !== 'DELETE') return fail(400, 'bad_request', 'Type DELETE to confirm.');

    // 3. Every row in every public table (catalog-driven, see the migration), then the auth user.
    const { data: rows, error: rowsError } = await admin.rpc('delete_user_account', { p_user: user.id });
    if (rowsError) {
      console.error('delete-account: data delete failed', rowsError.code ?? '');
      return fail(500, 'failed', 'Could not delete your data. Try again.');
    }
    const { error: authError } = await admin.auth.admin.deleteUser(user.id);
    if (authError) {
      console.error('delete-account: auth delete failed', authError.status ?? '');
      return fail(500, 'failed', 'Your data was deleted, but the login could not be removed. Try again.');
    }
    return reply(200, { ok: true, rows: rows ?? 0 });
  } catch (e) {
    console.error('delete-account: unexpected', e instanceof Error ? e.name : typeof e);
    return fail(500, 'failed', 'Something went wrong. Try again.');
  }
});
