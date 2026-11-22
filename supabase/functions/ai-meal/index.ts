// Supabase Edge Function: built-in AI meal logging (premium only).
//
// POST { description: string, slot?: string }  (Authorization: Bearer <user JWT>)
// 200  { text }            -> JSON {"meals":[{name, saveAsMeal, items}]}; the app parses it with the same
//                             parser as the copy/paste flow and opens Review.
// 4xx/5xx { error, message } with error one of:
//   unauthorized | not_premium | bad_request | ai_not_configured | refused | ai_error
//
// The Anthropic key lives ONLY in the function secret ANTHROPIC_API_KEY:
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
import Anthropic from 'npm:@anthropic-ai/sdk@1.12.0';
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

import { AI_EFFORT, AI_MODEL, MAX_DESCRIPTION_CHARS, MAX_OUTPUT_TOKENS } from './config.ts';
import { MEAL_SCHEMA, SYSTEM_PROMPT, userMessage } from './prompt.ts';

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
    // 1. Who is calling? (JWT is also verified by the platform: verify_jwt = true)
    const auth = req.headers.get('Authorization') ?? '';
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
    const user = userData?.user;
    if (userError || !user) return fail(401, 'unauthorized', 'Please sign in again.');

    // 2. Premium check on the server (RLS: users can only read their own row).
    const { data: profile, error: profileError } = await supabase.from('profiles').select('is_premium').eq('id', user.id).maybeSingle();
    if (profileError) return fail(500, 'ai_error', 'Could not check your plan.');
    if (!profile?.is_premium) return fail(403, 'not_premium', 'Log with AI is a Premium feature.');

    // 3. Input.
    const body = (await req.json().catch(() => null)) as { description?: unknown; slot?: unknown } | null;
    const description = typeof body?.description === 'string' ? body.description.trim() : '';
    const slot = typeof body?.slot === 'string' ? body.slot.slice(0, 20) : null;
    if (!description) return fail(400, 'bad_request', 'Describe your meal first.');
    if (description.length > MAX_DESCRIPTION_CHARS) return fail(400, 'bad_request', 'That description is too long.');

    // 4. Key present?
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) return fail(503, 'ai_not_configured', 'AI is not configured yet.');

    // 5. Ask Claude for structured JSON.
    const client = new Anthropic({ apiKey });
    const response = await client.beta.messages.create({
      model: AI_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM_PROMPT,
      output_config: { effort: AI_EFFORT, format: { type: 'json_schema', schema: MEAL_SCHEMA } },
      messages: [{ role: 'user', content: userMessage(description, slot) }],
    });

    if (response.stop_reason === 'refusal') return fail(422, 'refused', "The AI couldn't estimate this meal. Try describing it differently.");
    const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
    if (!text.trim()) return fail(502, 'ai_error', 'The AI returned an empty answer. Try again.');
    return reply(200, { text, model: response.model });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return fail(503, 'ai_not_configured', 'The AI key is invalid.');
    if (e instanceof Anthropic.RateLimitError) return fail(429, 'ai_error', 'The AI is busy. Try again in a minute.');
    if (e instanceof Anthropic.APIError) return fail(502, 'ai_error', `AI request failed (${e.status ?? 'network'}).`);
    console.error(e);
    return fail(500, 'ai_error', 'Something went wrong. Try again.');
  }
});
