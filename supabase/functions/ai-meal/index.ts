// Supabase Edge Function: built-in AI meal logging (premium only).
//
// POST { description: string }  (Authorization: Bearer <user JWT>)
// 200  { text }            -> validated JSON {"meals":[{name, saveAsMeal, items}], items, total}; the app parses it with the
//                             same parser as the copy/paste flow and opens Review.
// 4xx/5xx { error, message } with error one of:
//   unauthorized | not_premium | bad_request | rate_limited | ai_not_configured | refused | ai_error
//
// Privacy (see legal/ and CLAUDE.md "Security & legal rules"):
// - ONLY the meal text goes to Anthropic: no user id, e-mail, name, weight or
//   meal slot, and no metadata.user_id.
// - Nothing personal is logged: no meal text, no user id, no e-mail. Errors log
//   only their class name / HTTP status.
//
// Secrets (function secrets, never in the repo):
//   ANTHROPIC_API_KEY (required), AI_DAILY_LIMIT_PER_USER, AI_DAILY_GLOBAL_CAP (optional).
//   SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY are injected by Supabase.
import Anthropic from 'npm:@anthropic-ai/sdk@1.12.0';
import { createClient } from 'npm:@supabase/supabase-js@2.119.2';

import { AI_EFFORT, AI_MODEL, DEFAULT_DAILY_GLOBAL_CAP, DEFAULT_DAILY_LIMIT_PER_USER, MAX_OUTPUT_TOKENS } from './config.ts';
import { MEAL_SCHEMA, SYSTEM_PROMPT, userMessage } from './prompt.ts';
import { validateInput, validateMeal } from './validate.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Requests bigger than this are rejected before parsing (the description limit is far smaller). */
const MAX_BODY_BYTES = 8 * 1024;

function reply(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
}

const fail = (status: number, error: string, message: string) => reply(status, { error, message });

/** Log without personal data: only a label and an error class / status. */
function logError(label: string, e: unknown) {
  const kind = e instanceof Anthropic.APIError ? `${e.constructor.name} ${e.status ?? ''}` : e instanceof Error ? e.name : typeof e;
  console.error(`ai-meal: ${label}: ${kind}`);
}

function intEnv(name: string, fallback: number): number {
  const n = Number(Deno.env.get(name));
  return Number.isInteger(n) && n >= 0 ? n : fallback;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return fail(405, 'bad_request', 'Use POST.');

  try {
    // 1. Who is calling? Verified here AND by the platform (verify_jwt = true).
    const auth = req.headers.get('Authorization') ?? '';
    const token = auth.replace(/^Bearer\s+/i, '');
    if (!token) return fail(401, 'unauthorized', 'Please sign in again.');
    const url = Deno.env.get('SUPABASE_URL') ?? '';
    const supabase = createClient(url, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    const user = userData?.user;
    if (userError || !user) return fail(401, 'unauthorized', 'Please sign in again.');

    // 2. Premium check on the server (RLS: users can only read their own row).
    const { data: profile, error: profileError } = await supabase.from('profiles').select('is_premium').eq('id', user.id).maybeSingle();
    if (profileError) return fail(500, 'ai_error', 'Could not check your plan.');
    if (!profile?.is_premium) return fail(403, 'not_premium', 'Log with AI is a Premium feature.');

    // 3. Input: size cap, then only the meal text (length-limited, control chars stripped).
    const raw = await req.text();
    if (raw.length > MAX_BODY_BYTES) return fail(413, 'bad_request', 'That description is too long.');
    let body: unknown = null;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail(400, 'bad_request', 'Describe your meal first.');
    }
    const input = validateInput(body);
    if (!input.ok) return fail(400, 'bad_request', input.message);

    // 4. Key present?
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
    if (!apiKey) return fail(503, 'ai_not_configured', 'AI is not configured yet.');

    // 5. Rate limits: per user per day + a global daily cap (atomic, server-only function).
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!serviceKey) return fail(503, 'ai_not_configured', 'AI is not configured yet.');
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: verdict, error: limitError } = await admin.rpc('ai_usage_take', {
      p_user: user.id,
      p_user_limit: intEnv('AI_DAILY_LIMIT_PER_USER', DEFAULT_DAILY_LIMIT_PER_USER),
      p_global_limit: intEnv('AI_DAILY_GLOBAL_CAP', DEFAULT_DAILY_GLOBAL_CAP),
    });
    if (limitError) {
      logError('rate limit check failed', limitError);
      return fail(500, 'ai_error', 'Something went wrong. Try again.');
    }
    if (verdict === 'user_limit') return fail(429, 'rate_limited', 'You reached today’s Log with AI limit. Copy AI prompt still works.');
    if (verdict !== 'ok') return fail(429, 'rate_limited', 'Log with AI is busy today. Copy AI prompt still works.');

    // 6. Ask Claude for structured JSON. Only the meal text is sent.
    const client = new Anthropic({ apiKey });
    const response = await client.beta.messages.create({
      model: AI_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM_PROMPT,
      output_config: { effort: AI_EFFORT, format: { type: 'json_schema', schema: MEAL_SCHEMA } },
      messages: [{ role: 'user', content: userMessage(input.description) }],
    });

    if (response.stop_reason === 'refusal') return fail(422, 'refused', "The AI couldn't estimate this meal. Try describing it differently.");
    if (response.stop_reason === 'max_tokens') return fail(502, 'ai_error', 'The AI answer was cut off. Try a shorter description.');
    const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');

    // 7. Validate the answer against the schema (types, lengths, ranges) and recompute totals.
    const meal = validateMeal(text);
    if (!meal) return fail(502, 'ai_error', 'The AI returned an answer Kubat could not read. Try again.');
    return reply(200, { text: JSON.stringify(meal) });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) {
      logError('anthropic auth', e);
      return fail(503, 'ai_not_configured', 'The AI key is invalid.');
    }
    if (e instanceof Anthropic.RateLimitError) {
      logError('anthropic rate limit', e);
      return fail(429, 'ai_error', 'The AI is busy. Try again in a minute.');
    }
    if (e instanceof Anthropic.APIError) {
      logError('anthropic api', e);
      return fail(502, 'ai_error', `AI request failed (${e.status ?? 'network'}).`);
    }
    logError('unexpected', e);
    return fail(500, 'ai_error', 'Something went wrong. Try again.');
  }
});
