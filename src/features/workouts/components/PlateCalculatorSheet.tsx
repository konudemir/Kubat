import { useState } from 'react';
import { View } from 'react-native';

import { Chip, Divider, Input, Label, Sheet, Text } from '@/components';
import { t } from '@/lib/i18n';
import { parseDecimal, trimNumber, type WeightUnit } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';
import { BAR_CHOICES, groupPlates, PLATE_CHOICES, platesFor } from '../logic/plates';
import { usePlatePrefs } from '../state/platePrefs';

/**
 * Plate calculator: type a weight, see the plates for each side of the bar.
 * Bar and available plates are saved per unit (device-only). Re-mount per
 * open (key) so the weight starts from `initial`.
 */
export function PlateCalculatorSheet({ visible, onClose, unit, initial }: { visible: boolean; onClose: () => void; unit: WeightUnit; initial: number | null }) {
  const setup = usePlatePrefs((s) => s.setups[unit]);
  const { setBar, togglePlate } = usePlatePrefs.getState();
  const [value, setValue] = useState(initial ? trimNumber(initial, 2) : '');
  const [edit, setEdit] = useState(false);
  const target = parseDecimal(value) ?? 0;
  const load = platesFor(target, setup);
  const groups = groupPlates(load.perSide);
  const w = (n: number) => `${trimNumber(n, 2)} ${unit}`;

  return (
    <Sheet visible={visible} onClose={onClose} title={t('Plate calculator')} subtitle={t('Plates for each side of the bar')}>
      <View style={{ gap: spacing.md }}>
        <Input value={value} onChangeText={setValue} keyboardType="decimal-pad" placeholder={t('Total weight')} suffix={unit} selectTextOnFocus />
        <BarPicture plates={load.perSide} max={Math.max(...setup.plates, 1)} />
        {target <= 0 ? (
          <Text color="textSecondary">{t('Enter the total weight, bar included.')}</Text>
        ) : groups.length === 0 ? (
          <Text color="textSecondary">{target < setup.bar ? t('Lighter than the bar ({bar}).', { bar: w(setup.bar) }) : t('Just the bar.')}</Text>
        ) : (
          <View style={{ gap: spacing.xs }}>
            <Label>{t('Each side')}</Label>
            <Text size="lg" weight="semibold">
              {groups.map((g) => (g.count > 1 ? `${g.count} × ${trimNumber(g.plate, 2)}` : trimNumber(g.plate, 2))).join('  +  ')}
            </Text>
          </View>
        )}
        {target > 0 && load.missing > 0 ? (
          <Text size="sm" color="warning">
            {t('Closest you can load: {weight} ({missing} short).', { weight: w(load.loaded), missing: w(load.missing) })}
          </Text>
        ) : null}
        <Text size="sm" color="textSecondary">
          {t('Bar: {bar}', { bar: setup.bar ? w(setup.bar) : t('none') })}
          {' · '}
          <Text size="sm" weight="semibold" color="accent" onPress={() => setEdit(!edit)}>
            {edit ? t('Done') : t('Change bar & plates')}
          </Text>
        </Text>
        {edit ? (
          <View style={{ gap: spacing.md }}>
            <Divider />
            <Label>{t('Bar')}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {BAR_CHOICES[unit].map((b) => (
                <Chip key={b} small label={b ? w(b) : t('No bar')} selected={setup.bar === b} onPress={() => setBar(unit, b)} />
              ))}
            </View>
            <Label>{t('Plates you have')}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {PLATE_CHOICES[unit].map((p) => (
                <Chip key={p} small label={trimNumber(p, 2)} selected={setup.plates.includes(p)} onPress={() => togglePlate(unit, p)} />
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Sheet>
  );
}

/** One side of the bar: sleeve + plates drawn heaviest (tallest) first. */
function BarPicture({ plates, max }: { plates: number[]; max: number }) {
  const { c } = useTheme();
  const H = 96;
  return (
    <View style={{ height: H, flexDirection: 'row', alignItems: 'center', backgroundColor: c.surfaceRaised, borderRadius: radius.md, paddingHorizontal: spacing.md }}>
      <View style={{ width: spacing.xl, height: spacing.sm, backgroundColor: c.textMuted, borderRadius: radius.sm }} />
      <View style={{ width: spacing.xs, height: spacing.xl, backgroundColor: c.textMuted, borderRadius: radius.sm }} />
      {plates.slice(0, 14).map((p, i) => (
        <View
          key={i}
          style={{
            width: spacing.md,
            marginLeft: 2,
            height: Math.max(spacing.lg, (H - spacing.md) * Math.sqrt(p / max)),
            backgroundColor: c.workouts,
            borderRadius: radius.sm / 2,
          }}
        />
      ))}
      <View style={{ flex: 1, height: spacing.sm, backgroundColor: c.textMuted, borderRadius: radius.sm, marginLeft: 2 }} />
    </View>
  );
}
