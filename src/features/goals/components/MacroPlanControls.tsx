import { Switch, View } from 'react-native';

import { Icon, Row, Text } from '@/components';
import { Pressable } from '@/components/Pressable';
import { haptic } from '@/lib/haptics';
import { t, tk } from '@/lib/i18n';
import type { MacroKey, MacroPlan } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { control, icon, motion, radius, spacing, useTheme } from '@/theme';
import type { MacroTargets } from '../logic';
import { MACRO_KEYS, MAX_LOCKED, restKcal, setShare, shownShares, splitFromGrams, toggleLock } from '../macroPlan';
import { NumField } from './NumField';

const NAMES: Record<MacroKey, string> = { protein_g: tk('Protein'), carbs_g: tk('Carbs'), fat_g: tk('Fat') };

/** Lock buttons, one under each macro field: a locked macro keeps its grams when calories change. */
export function MacroLocks({ targets, plan, onChange }: { targets: MacroTargets; plan: MacroPlan; onChange: (p: MacroPlan) => void }) {
  const { c } = useTheme();
  const toggle = (key: MacroKey) => {
    const next = toggleLock(targets, plan, key);
    if (next === plan) {
      toast.info(t('You can lock {n} macros. One has to follow your calories.', { n: MAX_LOCKED }));
      return;
    }
    haptic.select();
    onChange(next);
  };
  return (
    <Row>
      {MACRO_KEYS.map((key) => {
        const on = plan.locked.includes(key);
        return (
          <Pressable
            key={key}
            onPress={() => toggle(key)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t(on ? 'Unlock {macro}' : 'Lock {macro}', { macro: t(NAMES[key]) })}
            hitSlop={spacing.xs}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: control.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: spacing.xs,
              borderRadius: radius.sm,
              backgroundColor: on ? c.text : c.surfaceRaised,
              opacity: pressed ? motion.pressedOpacity : 1,
            })}>
            <Icon name={on ? 'lock' : 'lock-open'} size={icon.sm} color={on ? c.bg : c.textSecondary} />
            <Text size="xs" weight="semibold" color={on ? 'bg' : 'textSecondary'} numberOfLines={1}>
              {on ? t('Locked') : t('Lock')}
            </Text>
          </Pressable>
        );
      })}
    </Row>
  );
}

/** "Split the rest by percent": the calories the locked macros leave, shared by fixed percentages. */
export function MacroSplit({ targets, plan, onChange }: { targets: MacroTargets; plan: MacroPlan; onChange: (p: MacroPlan) => void }) {
  const { c } = useTheme();
  const shares = shownShares(plan);
  const rest = restKcal(targets, plan);
  return (
    <View style={{ gap: spacing.sm }}>
      {rest < 0 ? (
        <Text size="sm" color="danger">
          {t('Your locked macros are already more than your calorie goal.')}
        </Text>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text>{t('Split by percent')}</Text>
          <Text size="xs" color="textSecondary">
            {t('Calories left after locked macros are shared by these percentages. Grams follow when you change your calories.')}
          </Text>
        </View>
        <Switch
          value={!!plan.split}
          onValueChange={(v) => onChange({ ...plan, split: v ? splitFromGrams(targets, plan) : null })}
          trackColor={{ true: c.accent, false: c.border }}
          thumbColor={c.white}
          accessibilityLabel={t('Split by percent')}
        />
      </View>
      {shares.length > 1 ? (
        <Row style={{ alignItems: 'flex-start' }}>
          {shares.map(({ key, pct }) => (
            <NumField key={key} label={t('{macro} share', { macro: t(NAMES[key]) })} value={pct} suffix="%" decimals={0} onCommit={(n) => Math.round(n) !== pct && onChange(setShare(plan, key, Math.round(n)))} />
          ))}
        </Row>
      ) : null}
    </View>
  );
}
