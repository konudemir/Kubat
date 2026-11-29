import { View } from 'react-native';

import { Card, Icon, Label, NumberCell, PressableScale, Segmented, Text } from '@/components';
import { t } from '@/lib/i18n';
import { lengthFromDisplay, lengthToDisplay, lengthUnitFor, parseDecimal, trimNumber, weightFromDisplay, weightToDisplay, type WeightUnit } from '@/lib/units';
import { icon, spacing } from '@/theme';
import type { BurnProfile } from '../logic/calc';

type Props = {
  base: BurnProfile;
  /** fields not in the account (shown with a typical value) */
  missing: (keyof BurnProfile)[];
  override: Partial<BurnProfile>;
  onChange: (o: Partial<BurnProfile>) => void;
  weightUnit: WeightUnit;
};

/** "About you": prefilled from the account; edits only live on this screen. */
export function ProfileCard({ base, missing, override, onChange, weightUnit }: Props) {
  const p = { ...base, ...override };
  const lu = lengthUnitFor(weightUnit);
  const changed = Object.keys(override).length > 0;
  const set = (k: keyof BurnProfile, v: number | null) => {
    const next = { ...override };
    if (v === null || !Number.isFinite(v) || v <= 0) delete next[k];
    else (next as Record<string, unknown>)[k] = v;
    onChange(next);
  };
  const missingText = missing.filter((k) => !(k in override));

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Label style={{ flex: 1 }}>{t('About you')}</Label>
        {changed ? (
          <PressableScale accessibilityRole="button" accessibilityLabel={t('Use my profile')} onPress={() => onChange({})} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <Icon name="reset" size={icon.sm} tone="accent" />
            <Text size="sm" weight="semibold" color="accent">
              {t('Use my profile')}
            </Text>
          </PressableScale>
        ) : null}
      </View>
      <Segmented
        small
        options={[
          { value: 'male', label: t('Male') },
          { value: 'female', label: t('Female') },
        ]}
        value={p.sex}
        onChange={(v) => (v === base.sex ? set('sex', null) : onChange({ ...override, sex: v }))}
      />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Field label={t('Age')} unit={t('years')} value={String(p.age)} decimal={false} onChange={(v) => set('age', v === base.age ? null : v)} />
        <Field
          label={t('Height')}
          unit={lu}
          value={trimNumber(lengthToDisplay(p.heightCm, lu), lu === 'in' ? 1 : 0)}
          onChange={(v) => set('heightCm', v === null ? null : lengthFromDisplay(v, lu))}
        />
        <Field
          label={t('Weight')}
          unit={weightUnit}
          value={trimNumber(weightToDisplay(p.weightKg, weightUnit), 1)}
          onChange={(v) => set('weightKg', v === null ? null : weightFromDisplay(v, weightUnit))}
        />
      </View>
      <Text size="xs" color="textSecondary">
        {changed
          ? t('Changed for this estimate only. Your profile and goals stay as they are.')
          : missingText.length
            ? t('Some values are not in your profile yet, so typical ones are used. Change them here for a better guess.')
            : t('From your profile and latest weigh-in. Change anything here just for this estimate.')}
      </Text>
    </Card>
  );
}

function Field({ label, unit, value, onChange, decimal = true }: { label: string; unit: string; value: string; onChange: (v: number | null) => void; decimal?: boolean }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
      <Text size="xs" color="textSecondary" numberOfLines={1}>
        {label}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <View style={{ flex: 1 }}>
          <NumberCell width="100%" value={value} decimal={decimal} accessibilityLabel={label} onChangeText={(s) => onChange(parseDecimal(s))} />
        </View>
        <Text size="sm" color="textSecondary">
          {unit}
        </Text>
      </View>
    </View>
  );
}
