import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Card, Chip, ChipRow, Label, LineChart, Text } from '@/components';
import { formatShortDate, fromDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { lengthToDisplay, lengthUnitFor, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { useMeasurements } from '../api';
import { seriesFor } from '../logic/measurements';
import { MEASURES, type MeasureKey } from '../types';
import { localeTag, t } from '@/lib/i18n';

/** Progress → Body: measurement trend with a chip per measurement. */
export function MeasurementsChart({ start, end }: { start: string; end: string }) {
  const unit = lengthUnitFor(useSettings((s) => s.units.weight));
  const q = useMeasurements();
  const available = useMemo(() => MEASURES.filter((m) => seriesFor(q.data ?? [], m.key).length > 0), [q.data]);
  const [key, setKey] = useState<MeasureKey | null>(null);
  const cur = available.find((m) => m.key === key) ?? available[0];
  if (!cur) return null;
  const pts = seriesFor(q.data ?? [], cur.key)
    .filter((p) => p.date >= start && p.date <= end)
    .map((p) => ({ x: fromDay(p.date).getTime(), y: cur.kind === 'length' ? lengthToDisplay(p.value, unit) : p.value }));
  const suffix = cur.kind === 'length' ? unit : '%';
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Label style={{ flex: 1 }}>{t('Measurements')}</Label>
        <Text size="xs" weight="semibold" color="accent" onPress={() => router.push({ pathname: '/body/[key]', params: { key: cur.key } })}>
          {t('Details')}
        </Text>
      </View>
      <ChipRow>
        {available.map((m) => (
          <Chip key={m.key} small label={m.label} selected={m.key === cur.key} onPress={() => setKey(m.key)} />
        ))}
      </ChipRow>
      <LineChart
        height={170}
        series={[{ points: pts, color: 'fat', dots: true, fill: true, width: 3 }]}
        formatY={(v) => trimNumber(v, 1)}
        formatX={(x) => formatShortDate(new Date(x))}
        formatTooltip={(p) => `${trimNumber(p.y, 1)} ${suffix} · ${formatShortDate(new Date(p.x))}`}
        emptyText={t('Log {what} twice in this range to see a trend', { what: cur.label.toLocaleLowerCase(localeTag()) })}
      />
    </Card>
  );
}
