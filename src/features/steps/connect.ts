import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { connectSteps, openHealthConnect } from './source';
import { useStepCounts } from './store';

/** Ask for the permission (Android's own screen) and switch real steps on. */
export async function turnOnHealthSteps(): Promise<boolean> {
  const result = await connectSteps();
  if (result === 'granted') {
    useStepCounts.setState({ byDay: {}, problem: false });
    useSettings.getState().set({ healthSteps: true });
    toast.success(t('Your real steps are now used'));
    return true;
  }
  if (result === 'denied') toast.info(t('Kubat has no permission to read steps. Allow it in Health Connect.'), { label: t('Open Health Connect'), onPress: openHealthConnect });
  else toast.error(t('Health Connect is not available on this phone. Install or update it from Google Play.'));
  return false;
}

export function turnOffHealthSteps() {
  useSettings.getState().set({ healthSteps: false });
  useStepCounts.setState({ byDay: {}, problem: false });
}
