import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Button, Divider, Sheet, Text } from '@/components';
import { useMaintenance } from '@/features/tdee/useMaintenance';
import { useWhatsNew } from '@/features/whatsnew/store';
import type { MealEntryItemRow } from '@/lib/db-types';
import { addDays, formatDayLabel } from '@/lib/dates';
import { useSession } from '@/lib/session';
import { useSettings } from '@/lib/settings';
import { useToday } from '@/lib/useToday';
import { groupNumber } from '@/lib/units';
import { BUILD_LABEL } from '@/lib/version';
import { radius, spacing, useTheme } from '@/theme';
import { setDayFlags, useDayFlags } from '../api/dayFlags';
import { useEntryItems } from '../api/queries';
import { ASK_LOOKBACK_DAYS, daysToAsk, type DayFlagStatus } from '../logic/dayFlags';
import { totalsByDay } from '../logic/totals';
import { t } from '@/lib/i18n';

type Answer = Exclude<DayFlagStatus, 'skipped'>;

/**
 * Mounted once in the tab layout. When the app opens after a day with
 * suspiciously little food logged (below min(1,000 kcal, 50 % of maintenance)),
 * asks "Was <date> a full day of eating?" — all unanswered days in one sheet,
 * each listing its foods. Answers are stored per day (never asked twice);
 * closing without answering stores "skipped".
 */
export function PartialDaysHost() {
  const tv = useToday();
  const uid = useSession((s) => s.session?.user.id ?? null);
  const hydrated = useSettings((s) => s.hydratedForUser);
  const onboarded = useSettings((s) => s.onboardingDone);
  const whatsNewDone = useWhatsNew((s) => s.lastSeen === BUILD_LABEL);
  const items = useEntryItems(addDays(tv, -ASK_LOOKBACK_DAYS), addDays(tv, -1));
  const { flags, loaded } = useDayFlags();
  const { threshold, loading } = useMaintenance();
  const [days, setDays] = useState<string[]>([]);
  const [visible, setVisible] = useState(false);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});

  const pending = useMemo(() => {
    const kcal = new Map<string, number>();
    for (const [d, m] of totalsByDay(items.data ?? [])) kcal.set(d, m.calories);
    return daysToAsk(kcal, flags, threshold, tv);
  }, [items.data, flags, threshold, tv]);

  const ready = !!uid && hydrated === uid && onboarded && whatsNewDone && items.isSuccess && loaded && !loading;
  useEffect(() => {
    if (!ready || visible || !pending.length) return undefined;
    const timer = setTimeout(() => {
      setDays(pending);
      setAnswers({});
      setVisible(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [ready, visible, pending]);

  const finish = () => {
    setDays([]);
    setVisible(false);
    setDayFlags(days.map((date) => ({ date, status: answers[date] ?? 'skipped' })));
  };
  const answer = (date: string, a: Answer) => {
    const next = { ...answers, [date]: a };
    setAnswers(next);
    // single day: answering closes the sheet
    if (days.length === 1) {
      setDays([]);
      setVisible(false);
      setDayFlags([{ date, status: a }]);
    }
  };

  const title = days.length === 1 ? `Was ${formatDayLabel(days[0], tv).toLowerCase() === 'yesterday' ? 'yesterday' : formatDayLabel(days[0], tv)} a full day of eating?` : t('Were these full days of eating?');
  return (
    <Sheet visible={visible} onClose={finish} title={title} subtitle={t('Only a little food was logged. Days you mark as not full are left out of your averages and your maintenance estimate.')}>
      {days.map((d, i) => (
        <View key={d} style={{ gap: spacing.md }}>
          {i ? <Divider /> : null}
          <DayBlock day={d} today={tv} items={(items.data ?? []).filter((x) => x.date === d)} showLabel={days.length > 1} value={answers[d]} onAnswer={(a) => answer(d, a)} />
        </View>
      ))}
      {days.length > 1 ? <Button title={t('Done')} large onPress={finish} style={{ marginTop: spacing.sm }} /> : null}
    </Sheet>
  );
}

function DayBlock({ day, today, items, showLabel, value, onAnswer }: { day: string; today: string; items: MealEntryItemRow[]; showLabel: boolean; value?: Answer; onAnswer: (a: Answer) => void }) {
  const { c } = useTheme();
  const total = items.reduce((s, x) => s + Number(x.calories), 0);
  return (
    <View style={{ gap: spacing.sm }}>
      {showLabel ? <Text weight="semibold">{formatDayLabel(day, today)}</Text> : null}
      <View style={{ backgroundColor: c.surfaceRaised, borderRadius: radius.md, padding: spacing.md, gap: spacing.xs }}>
        {items.map((x) => (
          <View key={x.id} style={{ flexDirection: 'row', gap: spacing.md }}>
            <Text size="sm" style={{ flex: 1 }} numberOfLines={1}>
              {x.name}
            </Text>
            <Text size="sm" color="textSecondary">
              {groupNumber(Number(x.calories))} kcal
            </Text>
          </View>
        ))}
        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.xs }}>
          <Text size="sm" weight="semibold" style={{ flex: 1 }}>
            {t('Total')}
          </Text>
          <Text size="sm" weight="semibold">
            {groupNumber(total)} kcal
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Button title={t('Yes, full day')} icon={value === 'full' ? 'check' : undefined} variant={value === 'full' ? 'primary' : 'secondary'} onPress={() => onAnswer('full')} style={{ flex: 1 }} />
        <Button title={t('No, not all')} icon={value === 'partial' ? 'check' : undefined} variant={value === 'partial' ? 'primary' : 'secondary'} onPress={() => onAnswer('partial')} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
