import { router } from 'expo-router';
import { View } from 'react-native';

import { Card, Icon, PressableScale, Text } from '@/components';
import { today } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { trimNumber } from '@/lib/units';
import { icon, radius, spacing, useTheme } from '@/theme';
import { useDrinkLogs } from '../api';
import { CAFFEINE_DAILY_LIMIT_MG, dayTotals } from '../logic/calc';
import { promille } from '../logic/promille';
import { useNow } from '../useNow';
import { usePromilleBase } from '../usePromilleBase';

/** Diet: today's caffeine and alcohol, quick add buttons; tap → Drinks screen. Hidden when turned off in Preferences. */
export function DrinksCard({ day = today() }: { day?: string }) {
  const { c } = useTheme();
  const enabled = useSettings((s) => s.drinksTracker);
  const q = useDrinkLogs();
  const base = usePromilleBase();
  const now = useNow();
  if (!enabled) return null;
  const rows = q.data ?? [];
  const tot = dayTotals(rows, day);
  const bac = base.weightKg
    ? promille(
        rows.map((r) => ({ at: Date.parse(r.logged_at), grams: Number(r.alcohol_g) })),
        base.weightKg,
        base.sex,
        now,
      ).now
    : 0;
  const parts = [
    tot.caffeineMg > 0 ? t('{mg} mg caffeine', { mg: tot.caffeineMg }) : null,
    tot.alcoholCount > 0 ? tp(tot.standardDrinks, '{n} standard drink', '{n} standard drinks', { n: trimNumber(tot.standardDrinks, 1) }) : null,
  ].filter(Boolean);
  const open = (add?: 'caffeine' | 'alcohol') => router.push({ pathname: '/drinks', params: add ? { date: day, add } : { date: day } });
  return (
    <Card onPress={() => open()} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
      <Icon name="coffee" size={icon.md} tone="textSecondary" />
      <View style={{ flex: 1 }}>
        <Text weight="semibold">{t('Caffeine & alcohol')}</Text>
        <Text size="xs" color={tot.caffeineMg > CAFFEINE_DAILY_LIMIT_MG ? 'warning' : 'textSecondary'} numberOfLines={1}>
          {parts.length ? parts.join(' · ') : t('Nothing logged')}
          {bac > 0 && day === today() ? ` · ${t('~{p} ‰ now', { p: trimNumber(bac, 2) })}` : ''}
        </Text>
      </View>
      {(['caffeine', 'alcohol'] as const).map((k) => (
        <PressableScale
          key={k}
          onPress={() => open(k)}
          accessibilityLabel={k === 'caffeine' ? t('Add coffee or tea') : t('Add alcohol')}
          style={{ width: icon.lg + spacing.md, height: icon.lg + spacing.md, borderRadius: radius.pill, backgroundColor: c.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={k === 'caffeine' ? 'coffee' : 'wine'} size={icon.sm} />
        </PressableScale>
      ))}
    </Card>
  );
}
