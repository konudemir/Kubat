import { View } from 'react-native';

import { Card, Label, Text } from '@/components';
import { fromDay, weekdayInitials } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { radius, spacing, useTheme, type ColorTokens } from '@/theme';
import type { Adherence } from '../logic/adherence';

/** Weekly summary: which days hit the calorie range and the protein goal (dot per day). */
export function AdherenceCard({ a, days }: { a: Adherence; days: string[] }) {
  const rows: { label: string; n: number; color: keyof ColorTokens; hit: (i: number) => boolean | null }[] = [
    { label: t('Calories on target'), n: a.calories, color: 'calories', hit: (i) => a.days[i]?.calories ?? null },
    { label: t('Protein goal hit'), n: a.protein, color: 'protein', hit: (i) => a.days[i]?.protein ?? null },
  ];
  return (
    <Card style={{ gap: spacing.md }}>
      <Label>{t('Goals hit ({n} of {total} days logged)', { n: a.logged, total: days.length })}</Label>
      <View style={{ flexDirection: 'row', gap: spacing.xs }}>
        <View style={{ flex: 1 }} />
        {days.map((d) => (
          <Text key={d} size="xs" color="textMuted" align="center" style={{ width: spacing.xl }}>
            {weekdayInitials()[(fromDay(d).getDay() + 6) % 7]}
          </Text>
        ))}
      </View>
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <View style={{ flex: 1 }}>
            <Text size="sm">{r.label}</Text>
            <Text size="xs" color="textSecondary">
              {`${r.n}/${a.logged}`}
            </Text>
          </View>
          {days.map((d, i) => (
            <Dot key={d} state={r.hit(i)} color={r.color} />
          ))}
        </View>
      ))}
      <Text size="xs" color="textMuted">
        {t('Filled = goal hit, ring = logged but missed, dash = not logged. Protein counts from 90 % of the goal.')}
      </Text>
    </Card>
  );
}

function Dot({ state, color }: { state: boolean | null; color: keyof ColorTokens }) {
  const { c } = useTheme();
  const size = spacing.md;
  return (
    <View style={{ width: spacing.xl, alignItems: 'center' }}>
      {state === null ? (
        <View style={{ width: spacing.sm, height: 2, backgroundColor: c.border, borderRadius: radius.pill }} />
      ) : (
        <View style={{ width: size, height: size, borderRadius: radius.pill, borderWidth: 2, borderColor: c[color], backgroundColor: state ? c[color] : 'transparent' }} />
      )}
    </View>
  );
}
