import { aiAppName, aiAppUrl, AI_APPS, MAX_PREFILL_CHARS } from '../aiApps';
import { buildMealPrompt } from '../prompt';

describe('aiAppUrl', () => {
  const p = buildMealPrompt();
  it('prefills ChatGPT and Claude via ?q=', () => {
    expect(aiAppUrl('chatgpt', p)).toBe(`https://chatgpt.com/?q=${encodeURIComponent(p)}`);
    expect(aiAppUrl('claude', p)).toBe(`https://claude.ai/new?q=${encodeURIComponent(p)}`);
  });
  it('round-trips the prompt exactly', () => {
    const q = new URL(aiAppUrl('chatgpt', p)).searchParams.get('q');
    expect(q).toBe(p);
  });
  it('Gemini has no prefill link', () => {
    expect(aiAppUrl('gemini', p)).toBe('https://gemini.google.com/app');
    expect(AI_APPS.find((a) => a.id === 'gemini')?.prefill).toBe(false);
  });
  it('very long prompts are not put in the URL', () => {
    expect(aiAppUrl('claude', 'x'.repeat(MAX_PREFILL_CHARS + 1))).toBe('https://claude.ai/new');
  });
  it('names', () => {
    expect(aiAppName('chatgpt')).toBe('ChatGPT');
  });
});
