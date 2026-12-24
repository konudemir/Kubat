import { useMemo } from 'react';

import { Card, Label, LineChart, Row, Text } from '@/components';
import { formatShortDate } from '@/lib/dates';
import { distanceToDisplay, formatDistance, trimNumber, weightToDisplay, type DistanceUnit, type WeightUnit } from '@/lib/units';
import { spacing } from '@/theme';
import { bestSet, e1rmTimeline, estimate1RM } from '../logic/strength';
import { formatClock, setLabel, setScore, type SetValues } from '../logic/tracking';
import type { Tracking } from '../types';
import { PercentagesCard } from './PercentagesCard';
import { t } from '@/lib/i18n';
import { router } from '@/lib/nav';
import { cmp } from '@/lib/order';

export type HistoryRow = SetValues & { id: string; workout_id: string; performed_at: string; position: number; is_pr: boolean; weight_kg: number; reps: number; set_type: string };

/** Exercise page → Progress: best set, records and a per-workout chart, for any tracking type. */
export function ExerciseProgress({ tracking, history, units }: { tracking: Tracking; history: HistoryRow[]; units: { weight: WeightUnit; distance: DistanceUnit } }) {
  const unit = units.weight;
  const w = (kg: number) => trimNumber(weightToDisplay(kg, unit), 1);
  const label = (s: SetValues) => setLabel(tracking, s, units.weight, units.distance);
  const prs = useMemo(() => history.filter((s) => s.is_pr).slice(0, 10), [history]);

  // Best scoring set per workout, oldest first.
  const perWorkout = useMemo(() => {
    const m = new Map<string, HistoryRow>();
    for (const s of history) {
      const cur = m.get(s.workout_id);
      if (!cur || setScore(tracking, s) > setScore(tracking, cur)) m.set(s.workout_id, s);
    }
    return [...m.values()].filter((s) => setScore(tracking, s) > 0).sort((a, b) => cmp(a.performed_at, b.performed_at));
  }, [history, tracking]);
  const best = perWorkout.reduce<HistoryRow | null>((b, s) => (!b || setScore(tracking, s) > setScore(tracking, b) ? s : b), null);

  if (tracking === 'weight_reps') {
    const timeline = e1rmTimeline(history);
    const top = bestSet(history);
    const heaviest = history.reduce((m, s) => Math.max(m, s.set_type === 'warmup' ? 0 : s.weight_kg), 0);
    return (
      <>
        <Row gap={spacing.md}>
          <Stat label={t('Best set')} value={top ? `${w(top.weight_kg)} × ${top.reps}` : '—'} />
          <Stat label={t('Est. 1RM')} value={top ? `${w(estimate1RM(top.weight_kg, top.reps))} ${unit}` : '—'} />
          <Stat label={t('Heaviest')} value={heaviest ? `${w(heaviest)} ${unit}` : '—'} />
        </Row>
        {top ? <PercentagesCard oneRmKg={estimate1RM(top.weight_kg, top.reps)} unit={unit} /> : null}
        <Records prs={prs} label={label} empty={t('No PRs yet. A PR is a working set that beats your best estimated 1RM.')} extra={(s) => `1RM ${w(estimate1RM(s.weight_kg, s.reps))}`} />
        <Card style={{ gap: spacing.sm }}>
          <Label>{t('Estimated 1RM per workout')}</Label>
          <LineChart
            series={[{ points: timeline.map((p) => ({ x: new Date(p.date).getTime(), y: weightToDisplay(p.e1rm, unit) })), color: 'workouts', dots: true }]}
            formatY={(v) => trimNumber(v, 0)}
            formatX={(x) => formatShortDate(new Date(x))}
          />
          <Text size="xs" color="textMuted">
            {t('Epley formula: weight × (1 + reps / 30), best working set of each workout.')}
          </Text>
        </Card>
      </>
    );
  }

  const working = history.filter((s) => s.set_type !== 'warmup');
  const totalSec = working.reduce((n, s) => n + (s.duration_seconds ?? 0), 0);
  const totalM = working.reduce((n, s) => n + (s.distance_m ?? 0), 0);
  const totalReps = working.reduce((n, s) => n + (s.reps ?? 0), 0);
  const y = (s: HistoryRow) =>
    tracking === 'duration' ? (s.duration_seconds ?? 0) / 60 : tracking === 'cardio' ? (s.distance_m ? distanceToDisplay(s.distance_m, units.distance) : (s.duration_seconds ?? 0) / 60) : (s.reps ?? 0);
  const chartTitle =
    tracking === 'duration' ? t('Longest hold per workout (min)') : tracking === 'cardio' ? t('Longest distance per workout ({unit})', { unit: units.distance }) : t('Most reps in a set per workout');
  return (
    <>
      <Row gap={spacing.md}>
        <Stat label={t('Best')} value={best ? label(best) : '—'} />
        <Stat label={t('Sessions')} value={String(perWorkout.length)} />
        <Stat
          label={t('Total')}
          value={
            tracking === 'bodyweight'
              ? `${totalReps} ${t('reps')}`
              : tracking === 'cardio' && totalM
                ? formatDistance(totalM, units.distance, 1)
                : formatClock(totalSec) || '—'
          }
        />
      </Row>
      <Records prs={prs} label={label} empty={t('No records yet. Beat your best set to set one.')} />
      <Card style={{ gap: spacing.sm }}>
        <Label>{chartTitle}</Label>
        <LineChart
          series={[{ points: perWorkout.map((s) => ({ x: new Date(s.performed_at).getTime(), y: y(s) })), color: 'workouts', dots: true }]}
          formatY={(v) => trimNumber(v, 1)}
          formatX={(x) => formatShortDate(new Date(x))}
        />
      </Card>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <Label>{label}</Label>
      <Text weight="bold" size="lg" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </Card>
  );
}

function Records({ prs, label, empty, extra }: { prs: HistoryRow[]; label: (s: HistoryRow) => string; empty: string; extra?: (s: HistoryRow) => string }) {
  return (
    <Card style={{ gap: spacing.sm }}>
      <Label>{t('Personal records')}</Label>
      {prs.length === 0 ? (
        <Text size="sm" color="textSecondary">
          {empty}
        </Text>
      ) : (
        prs.map((s) => (
          <Row key={s.id} style={{ justifyContent: 'space-between' }}>
            <Text tabular onPress={() => router.push({ pathname: '/workout/[id]', params: { id: s.workout_id } })}>
              {label(s)}
            </Text>
            <Text size="sm" color="textSecondary">
              {formatShortDate(s.performed_at)}
              {extra ? ` · ${extra(s)}` : ''}
            </Text>
          </Row>
        ))
      )}
    </Card>
  );
}
