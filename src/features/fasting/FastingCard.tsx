import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Chip, Label, Ring, Sheet, Text } from '@/components';
import { confirm } from '@/lib/confirm';
import type { FastRow } from '@/lib/db-types';
import { formatTime } from '@/lib/dates';
import { haptic } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { deleteFast, endFast, startFast, updateFast, useFasts } from './api';
import { activeFast, FAST_PRESETS, fastStats, fastStatus, finishedFasts, formatElapsed } from './logic';

const STARTED_AGO = [0, 1, 2, 3];

/** Diet: fasting timer (shown when turned on in Preferences, or while a fast is running). */
export function FastingCard() {
  const enabled = useSettings((s) => s.fastingTimer);
  const q = useFasts();
  const list = q.data ?? [];
  const active = activeFast(list);
  if (!enabled && !active) return null;
  return active ? <Running fast={active} /> : <Idle list={list} />;
}

function Idle({ list }: { list: FastRow[] }) {
  const hours = useSettings((s) => s.fastingHours);
  const [ago, setAgo] = useState(0);
  const last = finishedFasts(list)[0];
  const stats = fastStats(list);
  return (
    <Card style={{ gap: spacing.md }}>
      <View>
        <Text weight="semibold">{t('Fasting')}</Text>
        <Text size="xs" color="textSecondary">
          {last
            ? t('Last fast {h} h · {n} of the last {total} reached their goal', { h: trimNumber(fastStatus(last, Date.now()).elapsedSec / 3600, 1), n: stats.reached, total: stats.count })
            : t('Start the timer after your last meal')}
        </Text>
      </View>
      <View style={{ gap: spacing.xs }}>
        <Label>{t('Goal')}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {FAST_PRESETS.map((h) => (
            <Chip key={h} small label={t('{n} h', { n: h })} selected={hours === h} onPress={() => useSettings.getState().set({ fastingHours: h })} />
          ))}
        </View>
      </View>
      <View style={{ gap: spacing.xs }}>
        <Label>{t('Last meal')}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {STARTED_AGO.map((h) => (
            <Chip key={h} small label={h === 0 ? t('Just now') : t('{n} h ago', { n: h })} selected={ago === h} onPress={() => setAgo(h)} />
          ))}
        </View>
      </View>
      <Button
        title={t('Start fast')}
        icon="hourglass"
        onPress={() => {
          startFast(hours, new Date(Date.now() - ago * 3600 * 1000));
          haptic.success();
          setAgo(0);
        }}
      />
    </Card>
  );
}

function Running({ fast }: { fast: FastRow }) {
  const [now, setNow] = useState(Date.now());
  const [edit, setEdit] = useState(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const st = fastStatus(fast, now);
  const hours = Number(fast.target_hours);
  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
      <Ring value={st.elapsedSec} max={st.targetSec} size={96} stroke={spacing.sm} color="accent" overColor="success" celebrate>
        <Text size="xs" weight="semibold">
          {Math.min(999, Math.floor(st.progress * 100))}%
        </Text>
      </Ring>
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text size="xs" color="textSecondary">
          {st.reached ? t('Goal reached') : t('Fasting')}
        </Text>
        <Text size="xl" weight="bold">
          {formatElapsed(st.elapsedSec)}
        </Text>
        <Text size="xs" color="textSecondary">
          {t('Goal {n} h · {time}', { n: trimNumber(hours, 1), time: formatTime(st.goalAt) })}
        </Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
          <Button
            title={t('End fast')}
            small
            onPress={() => {
              endFast(fast);
              if (st.reached) toast.success(t('Fast done: {h} h', { h: trimNumber(st.elapsedSec / 3600, 1) }));
              else haptic.tap();
            }}
          />
          <Button title={t('Edit')} small variant="secondary" onPress={() => setEdit(true)} />
        </View>
      </View>
      <Sheet visible={edit} onClose={() => setEdit(false)} title={t('Fast')} subtitle={t('Started {time}', { time: formatTime(fast.started_at) })}>
        <View style={{ gap: spacing.md }}>
          <Label>{t('Goal')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {FAST_PRESETS.map((h) => (
              <Chip key={h} small label={t('{n} h', { n: h })} selected={hours === h} onPress={() => (updateFast(fast, { target_hours: h }), useSettings.getState().set({ fastingHours: h }))} />
            ))}
          </View>
          <Label>{t('Move the start')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {[-60, -30, 30, 60].map((m) => (
              <Chip
                key={m}
                small
                label={m < 0 ? t('{n} min earlier', { n: -m }) : t('{n} min later', { n: m })}
                onPress={() => {
                  const at = new Date(new Date(fast.started_at).getTime() + m * 60000);
                  if (at.getTime() < Date.now()) updateFast(fast, { started_at: at.toISOString() });
                }}
              />
            ))}
          </View>
          <Button
            title={t('Discard this fast')}
            variant="danger"
            onPress={async () => {
              if (await confirm(t('Discard this fast?'), t('It will not be saved.'), t('Discard'))) {
                setEdit(false);
                deleteFast(fast);
              }
            }}
          />
        </View>
      </Sheet>
    </Card>
  );
}
