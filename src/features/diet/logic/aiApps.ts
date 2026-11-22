/**
 * "Open in AI": which chat apps we can open and whether the prompt can be
 * prefilled through the link (pure, tested).
 *
 * - ChatGPT: https://chatgpt.com/?q=… prefills the composer (widely used,
 *   not officially documented — the app may or may not keep it).
 * - Claude: https://claude.ai/new?q=… prefills a new chat (the documented
 *   desktop form is claude://claude.ai/new?q=; the web link is the same path).
 * - Gemini: no prefill link exists — copy, then open the app.
 * The prompt is ALWAYS copied as well, so pasting works when a prefill is ignored.
 * https links open the installed app (Android app links) or the website.
 */
export type AiApp = 'chatgpt' | 'claude' | 'gemini';

export const AI_APPS: { id: AiApp; name: string; prefill: boolean }[] = [
  { id: 'chatgpt', name: 'ChatGPT', prefill: true },
  { id: 'claude', name: 'Claude', prefill: true },
  { id: 'gemini', name: 'Gemini', prefill: false },
];

/** Prompts longer than this are not put in the URL (copy + open instead). */
export const MAX_PREFILL_CHARS = 6000;

export function aiAppUrl(app: AiApp, prompt: string): string {
  const q = prompt.length <= MAX_PREFILL_CHARS ? encodeURIComponent(prompt) : '';
  switch (app) {
    case 'chatgpt':
      return q ? `https://chatgpt.com/?q=${q}` : 'https://chatgpt.com/';
    case 'claude':
      return q ? `https://claude.ai/new?q=${q}` : 'https://claude.ai/new';
    case 'gemini':
      return 'https://gemini.google.com/app';
  }
}

export function aiAppName(app: AiApp): string {
  return AI_APPS.find((a) => a.id === app)?.name ?? 'AI';
}
