import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';

import { env } from '@/lib/env';
import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { equipmentLabel, musclesLabel } from '../exercises';
import type { Exercise } from '../types';
import { encodeShared, shareLink } from './logic';

/** Share sheet with the exercise's name, muscles and link; browsers without one get the text copied. */
export async function shareExercise(e: Exercise): Promise<void> {
  const origin = Platform.OS === 'web' ? window.location.origin : env.webUrl;
  const about = [musclesLabel(e.primaryMuscles), equipmentLabel(e.equipment)].filter(Boolean).join(' · ');
  const message = `${e.name}\n${about}\n\n${t('See it in Kubat:')}\n${shareLink(origin, encodeShared(e))}`;
  if (Platform.OS !== 'web') {
    await Share.share({ message }, { dialogTitle: e.name }).catch(() => toast.error(t('Couldn’t share. Try again.')));
    return;
  }
  if (typeof navigator.share === 'function') {
    try {
      return await navigator.share({ text: message });
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return; // closed by the user
    }
  }
  try {
    await Clipboard.setStringAsync(message);
    toast.success(t('Link copied. Paste it in any chat'));
  } catch {
    toast.error(t('Couldn’t share. Try again.'));
  }
}
