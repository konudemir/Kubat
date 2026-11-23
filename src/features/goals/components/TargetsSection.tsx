import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Label, Row, Text } from '@/components';
import { customizedFields, type Plan } from '@/features/onboarding/logic/plan';
import { useRecommendedPlan } from '@/features/profile/useRecommendedPlan';
import { useSettings } from '@/lib/settings';
import { groupNumber, waterFromDisplay, waterToDisplay } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';
import { macroKcal, macroPercents, macrosOutOfSync, rescaleMacros, type MacroTargets } from '../logic';
import { NumField } from './NumField';
import { belowCalorieFloor, calorieFloor } from '@/features/legal/logic';
import { legalLang, lt } from '@/features/legal/lang';
import { t } from '@/lib/i18n';

/**
 * Daily calories, macros (grams + % of calories) and water. Every field
 * shows its recommended value; changing calories offers to rescale the
 * macros proportionally. Shared by the Goals screen and onboarding's Adjust.
 * `recommended` overrides the saved-answers recommendation (onboarding passes its live plan).
 */
export function TargetsSection({ bare, recommended }: { bare?: boolean; recommended?: Plan | null } = {}) {
  const { c } = useTheme();
  const targets = useSettings((s) => s.targets);
  const waterGoal = useSettings((s) => s.waterGoalMl);
  const waterUnit = useSettings((s) => s.units.water);
  const sex = useSettings((s) => s.body.sex);
  const set = useSettings((s) => s.set);
  const saved = useRecommendedPlan();
  const rec = recommended === undefined ? saved : recommended;
  const [offer, setOffer] = useState<MacroTargets | null>(null);
  const pct = macroPercents(targets);
  const sum = Math.round(macroKcal(targets));
  const custom = rec ? customizedFields({ ...targets, waterMl: waterGoal }, rec) : [];
  const Wrap = bare ? View : Card;

  const setCalories = (calories: number) => {
    const next = { ...targets, calories: Math.round(calories) };
    // A hand-picked goal stops the automatic maintenance-based adjustment.
    set({ targets: next, autoTargets: false });
    // Offer to keep the macro split when the macros no longer add up to the new goal.
    setOffer(macrosOutOfSync(next) ? rescaleMacros(targets, next.calories) : null);
  };
  const setMacro = (key: 'protein_g' | 'carbs_g' | 'fat_g') => (g: number) => {
    set({ targets: { ...targets, [key]: Math.round(g) }, autoTargets: false });
    setOffer(null);
  };

  return (
    <Wrap style={{ gap: spacing.md }}>
      {bare ? null : <Label>{t('Daily targets')}</Label>}
      <NumField label={t('Calories')} value={targets.calories} suffix="kcal" decimals={0} recommended={rec?.calories} onCommit={setCalories} />
      {belowCalorieFloor(targets.calories, sex) ? (
        // Same floors as the plan (1200 f / 1500 m): a manual target below them gets a warning.
        <View style={{ padding: spacing.md, borderRadius: radius.md, backgroundColor: c.dangerSoft }}>
          <Text size="sm" color="danger" weight="semibold">
            {lt(legalLang(), 'calorieWarning', { kcal: groupNumber(calorieFloor(sex)) })}
          </Text>
        </View>
      ) : null}
      {offer ? (
        <View style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: c.accentSoft }}>
          <Text size="sm" weight="semibold">
            {t('Rescale macros to {kcal} kcal?', { kcal: groupNumber(offer.calories) })}
          </Text>
          <Text size="sm" color="textSecondary">
            {t('Protein {p} g · Carbs {c} g · Fat {f} g (same split)', { p: offer.protein_g, c: offer.carbs_g, f: offer.fat_g })}
          </Text>
          <Row>
            <Button title={t('Rescale')} small onPress={() => (set({ targets: offer }), setOffer(null))} />
            <Button title={t('Keep macros')} small variant="ghost" onPress={() => setOffer(null)} />
          </Row>
        </View>
      ) : null}
      <Row style={{ alignItems: 'flex-start' }}>
        <NumField label={t('Protein')} value={targets.protein_g} suffix="g" decimals={0} note={t('{pct}% of kcal', { pct: pct.protein })} recommended={rec?.protein_g} onCommit={setMacro('protein_g')} />
        <NumField label={t('Carbs')} value={targets.carbs_g} suffix="g" decimals={0} note={t('{pct}% of kcal', { pct: pct.carbs })} recommended={rec?.carbs_g} onCommit={setMacro('carbs_g')} />
        <NumField label={t('Fat')} value={targets.fat_g} suffix="g" decimals={0} note={t('{pct}% of kcal', { pct: pct.fat })} recommended={rec?.fat_g} onCommit={setMacro('fat_g')} />
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text size="xs" color={macrosOutOfSync(targets, 0.1) ? 'warning' : 'textSecondary'} style={{ flex: 1 }}>
          {t('Macros add up to {kcal} kcal (4/4/9).', { kcal: groupNumber(sum) })}
        </Text>
        {macrosOutOfSync(targets) && !offer ? (
          <Text size="xs" weight="semibold" color="accent" onPress={() => set({ targets: rescaleMacros(targets, targets.calories) })} suppressHighlighting>
            {t('Fit to {kcal} kcal', { kcal: groupNumber(targets.calories) })}
          </Text>
        ) : null}
      </View>
      <NumField
        label={t('Water goal')}
        value={Math.round(waterToDisplay(waterGoal, waterUnit))}
        decimals={0}
        tolerance={waterUnit === 'ml' ? 50 : 2}
        suffix={waterUnit === 'ml' ? 'ml' : 'fl oz'}
        recommended={rec ? Math.round(waterToDisplay(rec.waterMl, waterUnit)) : undefined}
        onCommit={(n) => set({ waterGoalMl: Math.round(waterFromDisplay(n, waterUnit)) })}
      />
      {rec && custom.length ? (
        <Button
          title={t('Reset to recommended')}
          icon="reset"
          variant="secondary"
          small
          onPress={() => {
            set({ targets: { calories: rec.calories, protein_g: rec.protein_g, carbs_g: rec.carbs_g, fat_g: rec.fat_g }, waterGoalMl: rec.waterMl, autoTargets: true });
            setOffer(null);
          }}
        />
      ) : null}
      {!rec ? (
        <Text size="xs" color="textSecondary">
          {t('Finish setup (Profile → Redo setup) to get recommended targets.')}
        </Text>
      ) : null}
    </Wrap>
  );
}
