import * as Clipboard from 'expo-clipboard';
import { Platform, Share } from 'react-native';

import { env } from '@/lib/env';
import { t } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { equipmentLabel, musclesLabel } from '../exercises';
import type { Exercise } from '../types';
import { encodeShared, shareLink } from './logic';
import { encodeTemplate, SHARED_WORKOUT_PATH, type ShareInput } from './template';

const origin = () => (Platform.OS === 'web' ? window.location.origin : env.webUrl);

/** Share an exercise: name, muscles and link. */
export async function shareExercise(e: Exercise): Promise<void> {
  const about = [musclesLabel(e.primaryMuscles), equipmentLabel(e.equipment)].filter(Boolean).join(' · ');
  await sendLink(e.name, about, shareLink(origin(), encodeShared(e)));
}

/** Share a workout template: name, exercise names and link (no weights, no notes). */
export async function shareTemplate(tpl: ShareInput, byId: ReadonlyMap<string, Exercise>): Promise<void> {
  const code = encodeTemplate(tpl, (id) => byId.get(id));
  await sendLink(tpl.name, tpl.exercises.map((e) => e.name).join(' · '), shareLink(origin(), code, SHARED_WORKOUT_PATH));
}

/** The phone's share sheet; browsers without one get the text copied. */
async function sendLink(title: string, about: string, link: string): Promise<void> {
  const message = `${title}\n${about}\n\n${t('See it in Kubat:')}\n${link}`;
  if (Platform.OS !== 'web') {
    await Share.share({ message }, { dialogTitle: title }).catch(() => toast.error(t('Couldn’t share. Try again.')));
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
