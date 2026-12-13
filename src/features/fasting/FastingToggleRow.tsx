import { Switch } from 'react-native';

import { ListItem } from '@/components';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { useTheme } from '@/theme';

/** Profile → Preferences: show the fasting timer on Diet. */
export function FastingToggleRow() {
  const { c } = useTheme();
  const on = useSettings((s) => s.fastingTimer);
  return (
    <ListItem
      icon="hourglass"
      title={t('Fasting timer')}
      subtitle={t('Shows a fasting card on Diet')}
      right={<Switch value={on} onValueChange={(v) => useSettings.getState().set({ fastingTimer: v })} trackColor={{ true: c.accent, false: c.surfaceRaised }} thumbColor={c.white} />}
    />
  );
}

/** Profile → Preferences: show the caffeine & alcohol card on Diet. */
export function DrinksToggleRow() {
  const { c } = useTheme();
  const on = useSettings((s) => s.drinksTracker);
  return (
    <ListItem
      icon="coffee"
      title={t('Caffeine & alcohol')}
      subtitle={t('Shows a drinks card on Diet')}
      right={<Switch value={on} onValueChange={(v) => useSettings.getState().set({ drinksTracker: v })} trackColor={{ true: c.accent, false: c.surfaceRaised }} thumbColor={c.white} />}
    />
  );
}
