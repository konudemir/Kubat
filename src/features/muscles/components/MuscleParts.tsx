import { View } from 'react-native';

import { Card, Label, ProgressBar, Text } from '@/components';
import { exerciseDisplayName } from '@/features/workouts/exercises';
import { t, tk } from '@/lib/i18n';
import { trimNumber } from '@/lib/units';
import { radius, spacing, useTheme } from '@/theme';
import { BODY_MUSCLE_NAMES } from '../logic/regions';
import type { Level, MuscleScore } from '../logic/stimulus';
import { importanceOf, muscleTone } from '../logic/importance';

const LEVEL_NAMES: Record<Level, string> = {
  0: tk('Missed'),
  1: tk('Some work'),
  2: tk('Maintaining'),
  3: tk('Growth zone'),
  4: tk('Very high'),
};
const LEVEL_RANGES: Record<Level, string> = { 0: '0', 1: '< 4', 2: '4–10', 3: '10–20', 4: '20+' };

export const levelName = (l: Level) => t(LEVEL_NAMES[l]);

/** Small colored square in the level's fill. */
export function LevelSwatch({ level, importance = 1 }: { level: Level; importance?: number }) {
  const { c } = useTheme();
  const tone = muscleTone(level, importance);
  const size = spacing.md;
  return (
    <View style={{ width: size, height: size, borderRadius: radius.sm / 2, backgroundColor: c.surfaceRaised, overflow: 'hidden' }}>
      {tone ? <View style={{ flex: 1, backgroundColor: c[tone.color], opacity: tone.opacity }} /> : null}
    </View>
  );
}

/** Legend: what each color means in weekly sets. */
export function LevelLegend() {
  return (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md, rowGap: spacing.xs, justifyContent: 'center' }}>
        {([0, 1, 2, 3, 4] as Level[]).map((l) => (
          <View key={l} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
            <LevelSwatch level={l} />
            <Text size="xs" color="textSecondary">
              {levelName(l)} · {LEVEL_RANGES[l]}
            </Text>
          </View>
        ))}
      </View>
      <Text size="xs" color="textSecondary" style={{ textAlign: 'center' }}>
        {t('Red and amber are stronger on the muscles that matter most.')}
      </Text>
    </View>
  );
}

/** The picked muscle: weekly sets, level, frequency, growth stimulus and which exercises did it. */
export function MuscleDetail({ score }: { score: MuscleScore }) {
  const top = score.contributors.slice(0, 5);
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
        <Text size="lg" weight="semibold" style={{ flexShrink: 1 }}>
          {t(BODY_MUSCLE_NAMES[score.muscle])}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <LevelSwatch level={score.level} importance={importanceOf(score.muscle)} />
          <Text size="sm" weight="semibold">
            {levelName(score.level)}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.lg }}>
        <Stat label={t('Sets per week')} value={trimNumber(score.perWeek, 1)} />
        <Stat label={t('Days per week')} value={trimNumber(score.frequency, 1)} />
        <Stat label={t('Total sets')} value={trimNumber(score.sets, 1)} />
      </View>
      <View style={{ gap: spacing.xs }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Label>{t('Growth stimulus')}</Label>
          <Text size="sm" weight="semibold">
            {t('{n} %', { n: Math.round(score.stimulus * 100) })}
          </Text>
        </View>
        <ProgressBar value={score.stimulus} max={1} color="workouts" />
        <Text size="xs" color="textSecondary">
          {adviceFor(score)}
        </Text>
      </View>
      {top.length ? (
        <View style={{ gap: spacing.sm }}>
          <Label>{t('Worked by')}</Label>
          {top.map((c) => (
            <View key={c.exerciseId} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
              <Text size="sm" style={{ flex: 1 }} numberOfLines={1}>
                {exerciseDisplayName(c.exerciseId, t('Custom exercise'))}
              </Text>
              <Text size="sm" color="textSecondary">
                {t('{n} sets', { n: trimNumber(c.sets, 1) })}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

function adviceFor(s: MuscleScore): string {
  if (s.level === 0) return t('No sets for this muscle in this period.');
  if (s.level === 1) return t('Under 4 sets a week mostly keeps what you have. Aim for 10–20 to grow it.');
  if (s.level === 2) return t('Enough to maintain and slowly grow. 10–20 sets a week is the growth zone.');
  if (s.level === 3) return s.frequency < 2 ? t('In the growth zone. Spreading it over 2+ days a week can help a little.') : t('In the growth zone — keep it up.');
  return t('Above 20 sets a week: each extra set adds little. Make sure you recover.');
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, gap: spacing.xs }}>
      <Label>{label}</Label>
      <Text size="lg" weight="semibold">
        {value}
      </Text>
    </View>
  );
}

/** Every muscle, most worked first: weekly sets as a bar (full bar = 20). Tap to pick it on the body. */
export function MuscleList({ scores, onPick }: { scores: MuscleScore[]; onPick: (s: MuscleScore) => void }) {
  const rows = [...scores].filter((s) => s.muscle !== 'neck' || s.sets > 0).sort((a, b) => b.perWeek - a.perWeek || a.muscle.localeCompare(b.muscle));
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ gap: spacing.xs }}>
        <Text weight="semibold">{t('Sets per muscle per week')}</Text>
        <Text size="xs" color="textSecondary">
          {t('A set counts fully for the muscle it targets and partly for the ones that help.')}
        </Text>
      </View>
      {rows.map((r) => (
        <View key={r.muscle} style={{ gap: spacing.xs }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
            <Text size="sm" onPress={() => onPick(r)} style={{ flex: 1 }}>
              {t(BODY_MUSCLE_NAMES[r.muscle])}
            </Text>
            <Text size="sm" color="textSecondary">
              {levelName(r.level)}
            </Text>
            <Text size="sm" weight="semibold" style={{ minWidth: spacing.xxl, textAlign: 'right' }}>
              {trimNumber(r.perWeek, 1)}
            </Text>
          </View>
          <ProgressBar value={Math.min(r.perWeek, 20)} max={20} color="workouts" />
        </View>
      ))}
    </Card>
  );
}
