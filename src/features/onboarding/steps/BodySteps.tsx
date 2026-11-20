import { useEffect } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Label, Segmented, Text } from '@/components';
import { formatShortDate } from '@/lib/dates';
import { kgToLb, lbToKg, trimNumber, type WeightUnit } from '@/lib/units';
import { spacing, useTheme } from '@/theme';
import { BigChip, PaceSlider } from '../components/Bits';
import { Ruler } from '../components/Ruler';
import { PACE_KG_PER_WEEK, projectedDate, type Goal, type Pace, type Sex } from '../logic/plan';
import { StepTitle } from './Basics';

const CM_PER_IN = 2.54;
export const ftIn = (inches: number) => `${Math.floor(Math.round(inches) / 12)}′${Math.round(inches) % 12}″`;

function BigValue({ value, unit }: { value: string; unit?: string }) {
  return (
    <Text tabular weight="heavy" style={{ fontSize: 34 }} numberOfLines={1}>
      {value}
      {unit ? <Text size="md" color="textSecondary">{` ${unit}`}</Text> : null}
    </Text>
  );
}

/** Weight ruler in the user's unit; value stays in kg. */
export function WeightRuler({ kg, unit, onChange, minKg = 30, maxKg = 250, width }: { kg: number; unit: WeightUnit; onChange: (kg: number) => void; minKg?: number; maxKg?: number; width: number }) {
  if (unit === 'lb') {
    return <Ruler width={width} min={Math.ceil(kgToLb(minKg))} max={Math.floor(kgToLb(maxKg))} step={1} labelEvery={10} value={Math.round(kgToLb(kg))} onChange={(lb) => onChange(Math.round(lbToKg(lb) * 10) / 10)} />;
  }
  return <Ruler width={width} min={Math.ceil(minKg * 2) / 2} max={Math.floor(maxKg * 2) / 2} step={0.5} labelEvery={10} value={Math.round(kg * 2) / 2} onChange={onChange} />;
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

/** Sex, birth year, height, weight — rulers, no typing. */
export function BodyStep({ name, sex, birthYear, heightCm, weightKg, unit, onChange, onUnit }: BodyProps) {
  const { width } = useWindowDimensions();
  const w = width - spacing.xl * 2;
  const thisYear = new Date().getFullYear();
  return (
    <View style={{ gap: spacing.lg }}>
      <StepTitle title={name ? `A bit about you, ${name}` : 'A bit about you'} sub="Scroll the rulers — no typing needed." />
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <BigChip label="Male" icon="male" selected={sex === 'male'} onPress={() => onChange({ sex: 'male' })} />
        <BigChip label="Female" icon="female" selected={sex === 'female'} onPress={() => onChange({ sex: 'female' })} />
      </View>
      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Label>Born in</Label>
          <BigValue value={String(birthYear)} />
        </View>
        <Ruler width={w} min={1930} max={thisYear - 13} step={1} labelEvery={10} value={birthYear} onChange={(v) => onChange({ birthYear: v })} />
      </View>
      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Label>Height</Label>
          <BigValue value={unit === 'lb' ? ftIn(heightCm / CM_PER_IN) : String(Math.round(heightCm))} unit={unit === 'lb' ? undefined : 'cm'} />
        </View>
        {unit === 'lb' ? (
          <Ruler width={w} min={48} max={90} step={1} labelEvery={12} formatLabel={(v) => ftIn(v)} value={Math.round(heightCm / CM_PER_IN)} onChange={(v) => onChange({ heightCm: Math.round(v * CM_PER_IN * 10) / 10 })} />
        ) : (
          <Ruler width={w} min={120} max={220} step={1} labelEvery={10} value={Math.round(heightCm)} onChange={(v) => onChange({ heightCm: v })} />
        )}
      </View>
      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.md }}>
          <Label>Weight</Label>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ width: 120 }}>
              <Segmented<WeightUnit> value={unit} onChange={onUnit} options={[{ value: 'kg', label: 'kg' }, { value: 'lb', label: 'lb' }]} />
            </View>
          </View>
          <BigValue value={fmtKg(weightKg, unit)} unit={unit} />
        </View>
        <WeightRuler width={w} kg={weightKg} unit={unit} onChange={(kg) => onChange({ weightKg: kg })} />
      </View>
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

const PACE_LABEL: Record<Pace, string> = { slow: 'Slow', steady: 'Steady', fast: 'Fast' };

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
      <StepTitle title={lose ? 'Where do you want to land?' : 'What are you building up to?'} />
      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Label>Goal weight</Label>
          <BigValue value={fmtKg(goalWeightKg, unit)} unit={unit} />
        </View>
        <WeightRuler width={w} kg={goalWeightKg} unit={unit} minKg={lose ? 30 : weightKg + 0.5} maxKg={lose ? weightKg - 0.5 : 250} onChange={(kg) => onChange({ goalWeightKg: kg })} />
      </View>
      <View style={{ gap: spacing.sm }}>
        <Label>Pace</Label>
        <PaceSlider<Pace> value={pace} onChange={(p) => onChange({ pace: p })} options={(['slow', 'steady', 'fast'] as Pace[]).map((p) => ({ value: p, label: PACE_LABEL[p], sub: rate(p) }))} />
      </View>
      <View style={{ gap: spacing.sm, alignItems: 'center' }}>
        <Projection fromKg={weightKg} toKg={goalWeightKg} weeks={weeks} />
        <Text weight="bold" align="center" size="lg">
          {date ? `You’ll hit ${fmtKg(goalWeightKg, unit)} ${unit} around ${formatShortDate(date)}${date.getFullYear() !== new Date().getFullYear() ? ` ${date.getFullYear()}` : ''}` : 'Pick a goal weight to see your date'}
        </Text>
        {weeks ? (
          <Text size="sm" color="textSecondary" align="center">
            About {weeks} week{weeks === 1 ? '' : 's'} at a {PACE_LABEL[pace].toLowerCase()} pace
          </Text>
        ) : null}
      </View>
    </View>
  );
}
