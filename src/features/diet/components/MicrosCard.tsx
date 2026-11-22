import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Card, Icon, Label, ProgressBar, Text } from '@/components';
import type { MealEntryItemRow } from '@/lib/db-types';
import { icon, motion, spacing } from '@/theme';
import { formatMicro, microPercent, MICROS, microsFromJson, sumMicros } from '../logic/micros';

const COLLAPSED = 4;

/**
 * Diet day → vitamins & minerals (AI estimates) as a share of the daily
 * reference. Hidden when nothing logged that day has micronutrient data.
 */
export function MicrosCard({ items }: { items: readonly Pick<MealEntryItemRow, 'micros'>[] }) {
  const [open, setOpen] = useState(false);
  const parsed = items.map((i) => ({ micros: microsFromJson(i.micros) }));
  const withData = parsed.filter((i) => i.micros).length;
  const total = sumMicros(parsed);
  if (!total) return null;
  const rows = MICROS.filter((m) => total[m.key] !== undefined);
  const shown = open ? rows : rows.slice(0, COLLAPSED);
  return (
    <Card style={{ gap: spacing.md }}>
      <View>
        <Label>Vitamins & minerals</Label>
        <Text size="xs" color="textMuted">
          AI estimate from {withData} of {items.length} foods · % of daily reference
        </Text>
      </View>
      {shown.map((m) => {
        const v = total[m.key] ?? 0;
        const pct = microPercent(m.key, v);
        const limit = 'limit' in m && m.limit;
        return (
          <View key={m.key} style={{ gap: spacing.xs }}>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Text size="sm" style={{ flex: 1 }}>
                {m.label}
                {limit ? <Text size="xs" color="textMuted"> · limit</Text> : null}
              </Text>
              <Text size="sm" color="textSecondary">
                {formatMicro(m.key, v)} · {pct}%
              </Text>
            </View>
            <ProgressBar value={Math.min(v, m.ref)} max={m.ref} color={limit && pct > 100 ? 'warning' : limit ? 'textSecondary' : 'success'} height={spacing.xs} />
          </View>
        );
      })}
      {rows.length > COLLAPSED ? (
        <Pressable
          onPress={() => setOpen((o) => !o)}
          accessibilityRole="button"
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.xs, alignSelf: 'center', opacity: pressed ? motion.pressedOpacity : 1 })}>
          <Text size="sm" weight="medium" color="textSecondary">
            {open ? 'Show less' : `Show all ${rows.length}`}
          </Text>
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={icon.sm} tone="textSecondary" />
        </Pressable>
      ) : null}
    </Card>
  );
}
