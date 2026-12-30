import { Switch } from 'react-native';

import { ListItem } from '@/components';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { useTheme } from '@/theme';
import { turnOffHealthSteps, turnOnHealthSteps } from './connect';
import { STEPS_SUPPORTED } from './source';

/** Profile → Preferences: real steps from Health Connect (Android only). */
export function HealthStepsRow() {
  const { c } = useTheme();
  const on = useSettings((s) => s.healthSteps);
  if (!STEPS_SUPPORTED) return null;
  return (
    <ListItem
      icon="footprints"
      title={t('Steps from Health Connect')}
      subtitle={t('Uses your real steps in the calorie card')}
      right={<Switch value={on} onValueChange={(v) => (v ? void turnOnHealthSteps() : turnOffHealthSteps())} trackColor={{ true: c.accent, false: c.surfaceRaised }} thumbColor={c.white} />}
    />
  );
}
