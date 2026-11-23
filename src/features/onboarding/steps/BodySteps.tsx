import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Label, Segmented, Text, useFontStyle } from '@/components';
import { formatShortDate } from '@/lib/dates';
import { fixedNumber, kgToLb, lbToKg, trimNumber, type WeightUnit } from '@/lib/units';
import { WeighInTip } from '@/features/body/components/WeighInTip';
import { font, radius, spacing, useTheme } from '@/theme';
import { EASE, enterUp, GlideToggle, PaceSlider } from '../components/Bits';
import { Ruler } from '../components/Ruler';
import { MIN_AGE } from '@/features/legal/logic';
import { ageFromBirthYear, bmi, bmiCategory, PACE_KG_PER_WEEK, projectedDate, type BmiCategory, type Goal, type Pace, type Sex } from '../logic/plan';
import { StepTitle } from './Basics';
import { localeTag, t, tp } from '@/lib/i18n';

const CM_PER_IN = 2.54;
export const ftIn = (inches: number) => `${Math.floor(Math.round(inches) / 12)}′${Math.round(inches) % 12}″`;

function BigValue({ value, unit, active }: { value: string; unit?: string; active?: boolean }) {
  const { c } = useTheme();
  const heavy = useFontStyle('bold');
  const a = useSharedValue(active ? 1 : 0);
  useEffect(() => {
    a.value = withTiming(active ? 1 : 0, { duration: 220, easing: EASE });
  }, [active, a]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1 + a.value * 0.08 }] }));
  const color = useAnimatedStyle(() => ({ color: interpolateColor(a.value, [0, 1], [c.text, c.accent]) }));
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'baseline', transformOrigin: 'right' }, style]}>
      <Animated.Text style={[{ fontSize: font.xl, fontVariant: ['tabular-nums'] }, heavy, color]} numberOfLines={1}>
        {value}
      </Animated.Text>
      {unit ? <Text size="md" color="textSecondary">{` ${unit}`}</Text> : null}
    </Animated.View>
  );
}

/** A card holding one value + its ruler; the border lights up while the ruler is moving. */
function MeasureCard({ label, value, unit, index, extra, children }: { label: string; value: string; unit?: string; index: number; extra?: React.ReactNode; children: (onActive: (a: boolean) => void) => React.ReactNode }) {
  const { c } = useTheme();
  const [active, setActive] = useState(false);
  const a = useSharedValue(0);
  useEffect(() => {
    a.value = withTiming(active ? 1 : 0, { duration: 220, easing: EASE });
  }, [active, a]);
  const border = useAnimatedStyle(() => ({ borderColor: interpolateColor(a.value, [0, 1], [c.surface, c.accent]) }));
  return (
    <Animated.View entering={enterUp(120 + index * 70)}>
      <Animated.View style={[{ backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: 2, paddingTop: spacing.md, overflow: 'hidden' }, border]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, gap: spacing.sm }}>
          <Label>{label}</Label>
          {extra}
          <BigValue value={value} unit={unit} active={active} />
        </View>
        {children(setActive)}
      </Animated.View>
    </Animated.View>
  );
}

/** Live "31 yrs · BMI 24.6 · Healthy range" pill; the dot color glides between ranges. */
function LiveSummary({ age, kg, cm }: { age: number; kg: number; cm: number }) {
  const { c } = useTheme();
  const value = bmi(kg, cm);
  const cat = bmiCategory(value);
  const meta: Record<BmiCategory, { label: string; color: string; idx: number }> = {
    under: { label: t('Below healthy range'), color: c.water, idx: 0 },
    healthy: { label: t('Healthy range'), color: c.success, idx: 1 },
    over: { label: t('Above healthy range'), color: c.warning, idx: 2 },
    obese: { label: t('Well above range'), color: c.danger, idx: 3 },
  };
  const tv = useSharedValue(meta[cat].idx);
  useEffect(() => {
    tv.value = withTiming(meta[cat].idx, { duration: 400, easing: EASE });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat]);
  const colors = [meta.under.color, meta.healthy.color, meta.over.color, meta.obese.color];
  const dot = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(tv.value, [0, 1, 2, 3], colors) }));
  return (
    <Animated.View entering={enterUp(380)} style={{ flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.pill, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border }}>
      <Animated.View style={[{ width: spacing.sm, height: spacing.sm, borderRadius: radius.pill }, dot]} />
      <Text size="sm" weight="semibold" tabular>
        {t('{age} yrs', { age })} · {t('BMI')} {fixedNumber(value, 1)}
      </Text>
      <Text size="sm" color="textSecondary">
        · {meta[cat].label}
      </Text>
    </Animated.View>
  );
}

/** Weight ruler in the user's unit; value stays in kg. */
export function WeightRuler({
  kg,
  unit,
  onChange,
  minKg = 30,
  maxKg = 250,
  width,
  fadeColor,
  onActiveChange,
}: {
  kg: number;
  unit: WeightUnit;
  onChange: (kg: number) => void;
  minKg?: number;
  maxKg?: number;
  width: number;
  fadeColor?: 'bg' | 'surface';
  onActiveChange?: (a: boolean) => void;
}) {
  if (unit === 'lb') {
    return (
      <Ruler
        width={width}
        fadeColor={fadeColor}
        onActiveChange={onActiveChange}
        min={Math.ceil(kgToLb(minKg))}
        max={Math.floor(kgToLb(maxKg))}
        step={1}
        labelEvery={10}
        value={Math.round(kgToLb(kg))}
        onChange={(lb) => onChange(Math.round(lbToKg(lb) * 10) / 10)}
      />
    );
  }
  return <Ruler width={width} fadeColor={fadeColor} onActiveChange={onActiveChange} min={Math.ceil(minKg * 2) / 2} max={Math.floor(maxKg * 2) / 2} step={0.5} labelEvery={10} value={Math.round(kg * 2) / 2} onChange={onChange} />;
}

export const fmtKg = (kg: number, unit: WeightUnit) => (unit === 'lb' ? String(Math.round(kgToLb(kg))) : trimNumber(Math.round(kg * 2) / 2, 1));

type BodyProps = {
  name: string;
  sex: Sex | null;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  unit: WeightUnit;
  onChange: (p: { sex?: Sex; birthYear?: number; heightCm?: number; weightKg?: number }) => void;
  onUnit: (u: WeightUnit) => void;
};

/** Sex, birth year, height, weight — glide toggle + rulers in cards that light up, with a live summary. */
export function BodyStep({ name, sex, birthYear, heightCm, weightKg, unit, onChange, onUnit }: BodyProps) {
  const { width } = useWindowDimensions();
  const w = width - spacing.xl * 2 - 3;
  const thisYear = new Date().getFullYear();
  return (
    <View style={{ gap: spacing.md }}>
      <StepTitle title={name ? t('A bit about you, {name}', { name }) : t('A bit about you')} sub={t('Slide the rulers — no typing needed.')} />
      <Animated.View entering={enterUp(60)}>
        <GlideToggle<Sex>
          value={sex}
          onChange={(v) => onChange({ sex: v })}
          options={[
            { value: 'male', label: t('Male'), icon: 'mars' },
            { value: 'female', label: t('Female'), icon: 'venus' },
          ]}
        />
      </Animated.View>
      <MeasureCard index={0} label={t('Born in')} value={String(birthYear)}>
        {(onActive) => <Ruler width={w} fadeColor="surface" onActiveChange={onActive} min={1930} max={thisYear - MIN_AGE} step={1} labelEvery={10} value={birthYear} onChange={(v) => onChange({ birthYear: v })} />}
      </MeasureCard>
      <MeasureCard index={1} label={t('Height')} value={unit === 'lb' ? ftIn(heightCm / CM_PER_IN) : String(Math.round(heightCm))} unit={unit === 'lb' ? undefined : 'cm'}>
        {(onActive) =>
          unit === 'lb' ? (
            <Ruler width={w} fadeColor="surface" onActiveChange={onActive} min={48} max={90} step={1} labelEvery={12} formatLabel={(v) => ftIn(v)} value={Math.round(heightCm / CM_PER_IN)} onChange={(v) => onChange({ heightCm: Math.round(v * CM_PER_IN * 10) / 10 })} />
          ) : (
            <Ruler width={w} fadeColor="surface" onActiveChange={onActive} min={120} max={220} step={1} labelEvery={10} value={Math.round(heightCm)} onChange={(v) => onChange({ heightCm: v })} />
          )
        }
      </MeasureCard>
      <MeasureCard
        index={2}
        label={t('Weight')}
        value={fmtKg(weightKg, unit)}
        unit={unit}
        extra={
          <View style={{ width: 104 }}>
            <Segmented<WeightUnit> value={unit} onChange={onUnit} options={[{ value: 'kg', label: t('kg') }, { value: 'lb', label: t('lb') }]} />
          </View>
        }>
        {(onActive) => <WeightRuler width={w} fadeColor="surface" onActiveChange={onActive} kg={weightKg} unit={unit} onChange={(kg) => onChange({ weightKg: kg })} />}
      </MeasureCard>
      <LiveSummary age={ageFromBirthYear(birthYear)} kg={weightKg} cm={heightCm} />
      <WeighInTip />
    </View>
  );
}

const APath = Animated.createAnimatedComponent(Path);

/** Mini projection chart: current -> goal weight over the projected weeks; redraws on change. */
function Projection({ fromKg, toKg, weeks }: { fromKg: number; toKg: number; weeks: number | null }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const W = width - spacing.xl * 2 - spacing.lg * 2;
  const H = 110;
  const draw = useSharedValue(0);
  useEffect(() => {
    draw.value = 0;
    draw.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [weeks, toKg, draw]);
  const len = W * 1.3;
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - draw.value) }));
  const up = toKg > fromKg;
  const y0 = up ? H - 18 : 18;
  const y1 = up ? 18 : H - 18;
  const d = `M8,${y0} C${W * 0.35},${y0} ${W * 0.55},${y1} ${W - 8},${y1}`;
  return (
    <Svg width={W} height={H}>
      <Line x1={8} x2={W - 8} y1={H - 2} y2={H - 2} stroke={c.border} strokeWidth={1} />
      <APath d={d} stroke={c.accent} strokeWidth={4} fill="none" strokeLinecap="round" strokeDasharray={`${len} ${len}`} animatedProps={props} />
      <Circle cx={8} cy={y0} r={6} fill={c.surface} stroke={c.textSecondary} strokeWidth={3} />
      <Circle cx={W - 8} cy={y1} r={7} fill={c.accent} />
    </Svg>
  );
}

const PACE_LABEL: Record<Pace, string> = { get slow() { return t('Slow'); }, get steady() { return t('Steady'); }, get fast() { return t('Fast'); } };

/** Goal weight ruler + pace slider with a live projection. */
export function TargetStep({
  goal,
  weightKg,
  goalWeightKg,
  pace,
  unit,
  weeks,
  onChange,
}: {
  goal: Exclude<Goal, 'maintain'>;
  weightKg: number;
  goalWeightKg: number;
  pace: Pace;
  unit: WeightUnit;
  weeks: number | null;
  onChange: (p: { goalWeightKg?: number; pace?: Pace }) => void;
}) {
  const { width } = useWindowDimensions();
  const w = width - spacing.xl * 2;
  const date = projectedDate(weeks);
  const rate = (p: Pace) => {
    const kg = PACE_KG_PER_WEEK[goal][p];
    return `${unit === 'lb' ? trimNumber(kgToLb(kg), 1) : trimNumber(kg, 2)} ${unit}/wk`;
  };
  const lose = goal === 'lose';
  return (
    <View style={{ gap: spacing.lg }}>
      <StepTitle title={lose ? t('Where do you want to land?') : t('What are you building up to?')} />
      <MeasureCard index={0} label={t('Goal weight')} value={fmtKg(goalWeightKg, unit)} unit={unit}>
        {(onActive) => (
          <WeightRuler
            width={w - 3}
            fadeColor="surface"
            onActiveChange={onActive}
            kg={goalWeightKg}
            unit={unit}
            minKg={lose ? 30 : weightKg + 0.5}
            maxKg={lose ? weightKg - 0.5 : 250}
            onChange={(kg) => onChange({ goalWeightKg: kg })}
          />
        )}
      </MeasureCard>
      <Animated.View entering={enterUp(200)} style={{ gap: spacing.sm }}>
        <Label>{t('Pace')}</Label>
        <PaceSlider<Pace> value={pace} onChange={(p) => onChange({ pace: p })} options={(['slow', 'steady', 'fast'] as Pace[]).map((p) => ({ value: p, label: PACE_LABEL[p], sub: rate(p) }))} />
      </Animated.View>
      <View style={{ gap: spacing.sm, alignItems: 'center' }}>
        <Projection fromKg={weightKg} toKg={goalWeightKg} weeks={weeks} />
        <Text weight="bold" align="center" size="lg">
          {date ? t('You’ll hit {weight} around {date}', { weight: `${fmtKg(goalWeightKg, unit)} ${unit}`, date: `${formatShortDate(date)}${date.getFullYear() !== new Date().getFullYear() ? ` ${date.getFullYear()}` : ''}` }) : t('Pick a goal weight to see your date')}
        </Text>
        {weeks ? (
          <Text size="sm" color="textSecondary" align="center">
            {tp(weeks, 'About {n} week at a {pace} pace', 'About {n} weeks at a {pace} pace', { pace: PACE_LABEL[pace].toLocaleLowerCase(localeTag()) })}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
