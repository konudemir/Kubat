import { useState } from 'react';
import { View } from 'react-native';

import { fromDay, monthNameLong, today } from '@/lib/dates';
import { spacing, type ColorTokens } from '@/theme';
import { Button, IconButton } from './Button';
import type { RingSpec } from './DayRing';
import { MonthGrid } from './MonthGrid';
import { Sheet } from './Sheet';
import { Text } from './Text';
import { t } from '@/lib/i18n';

/**
 * The one shared date picker (bottom sheet + MonthGrid). `marked` days get an
 * accent dot; pass `dots` for colored markers (see features/calendar DayPickerSheet).
 */
export function CalendarSheet({
  visible,
  value,
  onSelect,
  onClose,
  marked,
  dots,
  ring,
  title,
  maxDay,
}: {
  visible: boolean;
  value: string;
  onSelect: (day: string) => void;
  onClose: () => void;
  marked?: Set<string>;
  dots?: (day: string) => (keyof ColorTokens)[];
  ring?: (day: string) => RingSpec | null;
  title?: string;
  maxDay?: string;
}) {
  const init = fromDay(value);
  const [ym, setYm] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    const d = fromDay(value);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  }
  const shift = (n: number) => {
    const d = new Date(ym.y, ym.m + n, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  const tv = today();
  return (
    <Sheet visible={visible} onClose={onClose} title={title ?? t('Pick a date')}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <IconButton icon="chevron-left" onPress={() => shift(-1)} label={t('Previous month')} />
        <Text weight="bold" size="lg">
          {monthNameLong(ym.m)} {ym.y}
        </Text>
        <IconButton icon="chevron-right" onPress={() => shift(1)} label={t('Next month')} />
      </View>
      <MonthGrid
        year={ym.y}
        month={ym.m}
        selected={value}
        maxDay={maxDay}
        onShift={shift}
        ring={ring}
        dots={dots ?? (marked ? (d) => (marked.has(d) ? ['accent'] : []) : undefined)}
        onSelect={(d) => {
          onSelect(d);
          onClose();
        }}
      />
      <Button
        title={t('Today')}
        small
        variant="secondary"
        onPress={() => {
          onSelect(tv);
          onClose();
        }}
        style={{ alignSelf: 'center', marginBottom: spacing.sm }}
      />
    </Sheet>
  );
}
