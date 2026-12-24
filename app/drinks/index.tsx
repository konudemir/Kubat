import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, IconButton, Divider, Icon, ListItem, ProgressBar, Screen, SectionHeader, SwipeToDelete, Text } from '@/components';
import { AddDrinkSheet } from '@/features/drinks/components/AddDrinkSheet';
import { addDrink, deleteDrink, useDrinkLogs } from '@/features/drinks/api';
import { CAFFEINE_DAILY_LIMIT_MG, caffeineNow, dayTotals, standardDrinks } from '@/features/drinks/logic/calc';
import { useNow } from '@/features/drinks/useNow';
import { useEntryItems } from '@/features/diet/api/queries';
import { addDays, formatDayLabel, formatTime, today } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import { toast } from '@/lib/toast';
import { useSettings } from '@/lib/settings';
import { formatWater, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { router } from '@/lib/nav';

/** Caffeine & alcohol for one day: totals, list, add; link to the promille estimate. */
export default function DrinksScreen() {
  const params = useLocalSearchParams<{ date?: string; add?: string }>();
  const [day, setDay] = useState(params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today());
  const [adding, setAdding] = useState<'caffeine' | 'alcohol' | null>(params.add === 'alcohol' || params.add === 'caffeine' ? params.add : null);
  const q = useDrinkLogs();
  const items = useEntryItems(day);
  const unit = useSettings((s) => s.units.water);
  const now = useNow();
  const rows = (q.data ?? []).filter((r) => r.date === day);
  const tot = dayTotals(rows, day);
  const inBody = day === today() ? caffeineNow(q.data ?? [], now) : 0;

  return (
    <Screen>
      <Stack.Screen options={{ title: t('Caffeine & alcohol') }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-left" label={t('Previous day')} onPress={() => setDay(addDays(day, -1))} />
        <Text weight="semibold">{formatDayLabel(day)}</Text>
        <IconButton icon="chevron-right" label={t('Next day')} disabled={day >= today()} onPress={() => setDay(addDays(day, 1))} />
      </View>

      <Card style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon name="coffee" />
          <Text weight="semibold" style={{ flex: 1 }}>
            {t('Caffeine')}
          </Text>
          <Text weight="semibold" color={tot.caffeineMg > CAFFEINE_DAILY_LIMIT_MG ? 'warning' : 'text'}>
            {t('{mg} of {limit} mg', { mg: tot.caffeineMg, limit: CAFFEINE_DAILY_LIMIT_MG })}
          </Text>
        </View>
        <ProgressBar value={tot.caffeineMg} max={CAFFEINE_DAILY_LIMIT_MG} color={tot.caffeineMg > CAFFEINE_DAILY_LIMIT_MG ? 'warning' : 'accent'} />
        <Text size="xs" color="textSecondary">
          {day === today() && inBody > 0
            ? t('About {mg} mg still in your body (half-life ~5 h). 400 mg a day is the usual safe limit for adults.', { mg: inBody })
            : t('400 mg a day is the usual safe limit for adults.')}
        </Text>
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Icon name="wine" />
          <Text weight="semibold" style={{ flex: 1 }}>
            {t('Alcohol')}
          </Text>
          <Text weight="semibold">{tp(tot.standardDrinks, '{n} standard drink', '{n} standard drinks', { n: trimNumber(tot.standardDrinks, 1) })}</Text>
        </View>
        <Text size="xs" color="textSecondary">
          {t('{g} g pure alcohol · one standard drink = 10 g', { g: trimNumber(tot.alcoholG, 1) })}
        </Text>
        <Button title={t('Blood alcohol (promille)')} icon="activity" variant="secondary" onPress={() => router.push('/drinks/promille')} />
      </Card>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Button title={t('Coffee & tea')} icon="coffee" variant="secondary" onPress={() => setAdding('caffeine')} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={t('Alcohol')} icon="wine" variant="secondary" onPress={() => setAdding('alcohol')} />
        </View>
      </View>

      <SectionHeader title={t('Drinks')} />
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {rows.length === 0 ? (
          <Text color="textSecondary" style={{ padding: spacing.lg }}>
            {t('No drinks logged on this day.')}
          </Text>
        ) : (
          [...rows].reverse().map((r, i) => (
            <View key={r.id}>
              {i > 0 ? <Divider inset /> : null}
              <SwipeToDelete onDelete={() => deleteDrink(r, items.data ?? [])}>
                <ListItem
                  icon={r.kind === 'alcohol' ? 'wine' : 'coffee'}
                  title={r.name || (r.kind === 'alcohol' ? t('Alcohol') : t('Caffeine'))}
                  subtitle={[
                    formatTime(r.logged_at),
                    Number(r.volume_ml) > 0 ? formatWater(Number(r.volume_ml), unit) : null,
                    r.kind === 'alcohol' ? t('{n} std', { n: trimNumber(standardDrinks(Number(r.alcohol_g)), 1) }) : `${Math.round(Number(r.caffeine_mg))} mg`,
                    r.meal_entry_id ? t('in food log') : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  value={Number(r.calories) > 0 ? `${Math.round(Number(r.calories))} kcal` : undefined}
                />
              </SwipeToDelete>
            </View>
          ))
        )}
      </Card>
      {rows.length ? (
        <Text size="xs" color="textMuted" align="center">
          {t('Swipe a drink to delete it (its food-log entry goes too).')}
        </Text>
      ) : null}

      <AddDrinkSheet
        key={adding ?? 'closed'}
        visible={adding !== null}
        initialKind={adding ?? 'caffeine'}
        day={day}
        onClose={() => setAdding(null)}
        onAdd={(d) => {
          addDrink(d);
          toast.success(t('{name} added', { name: d.name.trim() }));
        }}
      />
    </Screen>
  );
}
