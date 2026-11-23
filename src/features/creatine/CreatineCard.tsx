import { useState } from 'react';
import { View } from 'react-native';

import { Card, Icon, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { formatDayLabel, today } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { trimNumber } from '@/lib/units';
import { icon, radius, spacing, useTheme } from '@/theme';
import { setCreatineTaken, useCreatineLogs } from './api';
import { CreatineSetupSheet } from './CreatineSetupSheet';
import { localeTag, t } from '@/lib/i18n';

/**
 * Small Diet-tab card: tap = taken on this day, tap again = undo.
 * The first tap ever opens the one-time setup; long-press edits it.
 */
export function CreatineCard({ day = today() }: { day?: string }) {
  const { c } = useTheme();
  const setup = useSettings((s) => s.creatine);
  const logs = useCreatineLogs();
  const [setupOpen, setSetupOpen] = useState(false);
  const taken = (logs.data ?? []).some((l) => l.date === day);
  const dose = setup.doseG ? `${trimNumber(setup.doseG, 1)} g` : null;

  const toggle = (doseG = setup.doseG) => {
    setCreatineTaken(day, !taken, doseG);
    if (taken) haptic.tap();
    else haptic.success();
  };

  const label = day === today() ? t('today') : formatDayLabel(day).toLocaleLowerCase(localeTag());
  return (
    <>
      <Card
        onPress={() => (setup.setupDone ? toggle() : setSetupOpen(true))}
        onLongPress={() => setSetupOpen(true)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
        <Icon name="pill" size={icon.md} tone={taken ? 'text' : 'textSecondary'} />
        <View style={{ flex: 1 }}>
          <Text weight="semibold">{t('Creatine')}</Text>
          <Text size="xs" color="textSecondary" numberOfLines={1}>
            {!setup.setupDone ? t('Tap to set up') : taken ? `${t('Taken {when}', { when: label })}${dose ? ` · ${dose}` : ''}` : `${t('Tap when taken {when}', { when: label })}${dose ? ` · ${dose}` : ''}`}
          </Text>
        </View>
        <View
          accessibilityLabel={taken ? t('Taken') : t('Not taken')}
          style={{
            width: icon.lg + spacing.xs,
            height: icon.lg + spacing.xs,
            borderRadius: radius.pill,
            borderWidth: taken ? 0 : 1.5,
            borderColor: c.textMuted,
            backgroundColor: taken ? c.text : c.transparent,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          {taken ? <Icon name="check" size={icon.sm} color={c.bg} /> : null}
        </View>
      </Card>
      <CreatineSetupSheet
        visible={setupOpen}
        onClose={() => setSetupOpen(false)}
        onSaved={(s) => {
          // first-time setup started from a tap: count that tap as "taken"
          if (!setup.setupDone && !taken) {
            setCreatineTaken(day, true, s.doseG);
            haptic.success();
          }
        }}
      />
    </>
  );
}
