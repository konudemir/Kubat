import { useState } from 'react';
import { Switch, View } from 'react-native';

import { Button, Chip, Input, Label, Segmented, Sheet, Text } from '@/components';
import { fromDay, today } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { parseDecimal, trimNumber, waterFromDisplay, waterToDisplay } from '@/lib/units';
import { spacing, useTheme } from '@/theme';
import type { DrinkInput } from '../api';
import { alcoholGrams, standardDrinks } from '../logic/calc';
import { presetsOf, type DrinkKind, type DrinkPreset } from '../logic/catalog';

const AGO_MIN = [0, 30, 60, 120, 180];

/** When the drink was had: on `day` at the current clock time, minus `agoMin`. */
export function drinkTime(day: string, agoMin: number, now = new Date()): Date {
  const base = day === today() ? new Date(now) : fromDay(day);
  if (day !== today()) base.setHours(now.getHours(), now.getMinutes(), 0, 0);
  return new Date(base.getTime() - agoMin * 60_000);
}

/**
 * Pick a drink (presets or your own numbers) and when you had it. `onAdd` gets the drink;
 * the caller saves it (Drinks screen) or keeps it as a "what if" (promille page).
 */
export function AddDrinkSheet({
  visible,
  onClose,
  onAdd,
  day = today(),
  initialKind = 'caffeine',
  showFoodLogSwitch = true,
}: {
  visible: boolean;
  onClose: () => void;
  onAdd: (d: DrinkInput) => void;
  day?: string;
  initialKind?: DrinkKind;
  showFoodLogSwitch?: boolean;
}) {
  const { c } = useTheme();
  const unit = useSettings((s) => s.units.water);
  const [kind, setKind] = useState<DrinkKind>(initialKind);
  const [preset, setPreset] = useState<DrinkPreset | null>(null);
  const [name, setName] = useState('');
  const [volume, setVolume] = useState('');
  const [strength, setStrength] = useState('');
  const [kcal, setKcal] = useState('');
  const [ago, setAgo] = useState(0);
  const [toFood, setToFood] = useState(true);

  const reset = () => {
    setPreset(null);
    setName('');
    setVolume('');
    setStrength('');
    setKcal('');
    setAgo(0);
  };
  const close = () => {
    reset();
    onClose();
  };
  const pick = (p: DrinkPreset) => {
    setPreset(p);
    setName(t(p.label));
    setVolume(p.volumeMl > 0 ? trimNumber(waterToDisplay(p.volumeMl, unit), unit === 'ml' ? 0 : 1) : '');
    setStrength(String(p.kind === 'alcohol' ? p.abv : p.caffeineMg));
    setKcal(String(p.kcal));
  };

  const volumeMl = volume.trim() ? waterFromDisplay(parseDecimal(volume) ?? NaN, unit) : 0;
  const strengthN = parseDecimal(strength);
  const kcalN = kcal.trim() ? parseDecimal(kcal) : 0;
  const valid =
    name.trim().length > 0 &&
    Number.isFinite(volumeMl) &&
    volumeMl >= 0 &&
    volumeMl <= 5000 &&
    strengthN !== null &&
    strengthN > 0 &&
    (kind === 'alcohol' ? strengthN <= 100 && 0 < volumeMl : strengthN <= 2000) &&
    kcalN !== null &&
    kcalN >= 0 &&
    kcalN <= 5000;
  const grams = kind === 'alcohol' && valid ? alcoholGrams(volumeMl, strengthN ?? 0) : 0;

  const add = () => {
    if (!valid) return;
    const at = drinkTime(day, ago);
    onAdd({
      kind,
      name,
      volumeMl,
      abvPct: kind === 'alcohol' ? strengthN : null,
      caffeineMg: kind === 'caffeine' ? (strengthN ?? 0) : 0,
      kcal: kcalN ?? 0,
      macros: preset?.macros,
      loggedAt: at,
      toFoodLog: showFoodLogSwitch && toFood,
    });
    close();
  };

  const volLabel = unit === 'ml' ? 'ml' : 'fl oz';
  return (
    <Sheet visible={visible} onClose={close} title={t('Add a drink')} subtitle={t('Pick one or type your own')}>
      <Segmented
        options={[
          { value: 'caffeine', label: t('Coffee & tea') },
          { value: 'alcohol', label: t('Alcohol') },
        ]}
        value={kind}
        onChange={(k) => {
          setKind(k);
          reset();
        }}
      />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {presetsOf(kind).map((p) => (
          <Chip key={p.key} small label={t(p.label)} selected={preset?.key === p.key} onPress={() => pick(p)} />
        ))}
      </View>
      <Input label={t('Name')} value={name} onChangeText={setName} placeholder={kind === 'alcohol' ? t('e.g. Beer') : t('e.g. Coffee')} maxLength={120} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Input label={t('Amount')} value={volume} onChangeText={setVolume} keyboardType="decimal-pad" suffix={volLabel} placeholder="0" />
        </View>
        <View style={{ flex: 1 }}>
          <Input
            label={kind === 'alcohol' ? t('Alcohol') : t('Caffeine')}
            value={strength}
            onChangeText={setStrength}
            keyboardType="decimal-pad"
            suffix={kind === 'alcohol' ? '%' : 'mg'}
            placeholder="0"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Input label={t('Calories')} value={kcal} onChangeText={setKcal} keyboardType="decimal-pad" suffix="kcal" placeholder="0" />
        </View>
      </View>
      {kind === 'alcohol' && grams > 0 ? (
        <Text size="xs" color="textSecondary">
          {t('{g} g alcohol · {n} standard drinks', { g: trimNumber(grams, 1), n: trimNumber(standardDrinks(grams), 1) })}
        </Text>
      ) : null}
      <View style={{ gap: spacing.xs }}>
        <Label>{t('When')}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {AGO_MIN.map((m) => (
            <Chip
              key={m}
              small
              label={m === 0 ? t('Just now') : m < 60 ? t('{n} min ago', { n: m }) : t('{n} h ago', { n: m / 60 })}
              selected={ago === m}
              onPress={() => setAgo(m)}
            />
          ))}
        </View>
      </View>
      {showFoodLogSwitch ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text>{t('Count its calories in my food log')}</Text>
            <Text size="xs" color="textSecondary">
              {t('Adds it as a meal so your calorie total includes it')}
            </Text>
          </View>
          <Switch value={toFood} onValueChange={setToFood} trackColor={{ true: c.accent, false: c.surfaceRaised }} thumbColor={c.white} />
        </View>
      ) : null}
      <Button title={t('Add drink')} icon={kind === 'alcohol' ? 'wine' : 'coffee'} disabled={!valid} onPress={add} />
    </Sheet>
  );
}
