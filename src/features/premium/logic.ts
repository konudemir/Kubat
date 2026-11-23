import { t } from '@/lib/i18n';
/** Error codes returned by the ai-meal Edge Function. */
export type AiErrorCode = 'unauthorized' | 'not_premium' | 'bad_request' | 'rate_limited' | 'ai_not_configured' | 'refused' | 'ai_error' | 'offline';

/** Friendly, specific copy for each failure (never a stack trace). */
export function aiErrorMessage(code: string | null | undefined, serverMessage?: string | null): string {
  switch (code) {
    case 'ai_not_configured':
      return 'Log with AI isn’t set up yet. Use Copy AI prompt for now.';
    case 'not_premium':
      return 'Log with AI is part of Premium. Copy AI prompt works for everyone.';
    case 'unauthorized':
      return 'Your session expired. Sign out and back in, then try again.';
    case 'refused':
      return 'The AI couldn’t estimate this meal. Try describing it differently.';
    case 'offline':
      return 'No connection. Try again when you’re online, or use Copy AI prompt.';
    case 'rate_limited':
      return serverMessage || t('You reached today’s Log with AI limit. Copy AI prompt still works.');
    case 'bad_request':
      return serverMessage || t('Describe your meal first.');
    default:
      return serverMessage || t('Something went wrong. Try again.');
  }
}
