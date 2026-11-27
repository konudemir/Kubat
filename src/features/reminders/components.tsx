import { useState } from 'react';
import { Platform, Switch, View } from 'react-native';

import { Button, Chip, ListItem, Sheet, Text, type IconName } from '@/components';
import { useSettings, type DailyReminder, type WaterReminder } from '@/lib/settings';
import { toast } from '@/lib/toast';
import { today } from '@/lib/dates';
import { spacing, useTheme } from '@/theme';
import { WEIGH_IN_TIP } from './copy';
import { formatTime, reminderTimes } from './logic';
import { allowReminders } from './sync';
import { t } from '@/lib/i18n';

function TimeChips({ value, onPick, from, to }: { value: { hour: number; minute: number }; onPick: (h: number, m: number) => void; from?: number; to?: number }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
      {reminderTimes(from, to).map((tv) => (
        <Chip key={formatTime(tv.hour, tv.minute)} label={formatTime(tv.hour, tv.minute)} selected={tv.hour === value.hour && tv.minute === value.minute} onPress={() => onPick(tv.hour, tv.minute)} />
      ))}
    </View>
  );
}

/** Turn a reminder on only when notifications are allowed. */
async function enableWithPermission(apply: () => void): Promise<boolean> {
  if (!(await allowReminders())) {
    toast.error(t('Allow notifications for Kubat in your phone settings to get reminders'));
    return false;
  }
  apply();
  return true;
}

/** Switch + time for a daily reminder (weigh-in, creatine). */
/** Local reminders need the phone app (expo-notifications can't schedule them in a browser). */
export const REMINDERS_SUPPORTED = Platform.OS !== 'web';

export function DailyReminderRow({ kind, icon, title }: { kind: 'weighReminder' | 'creatineReminder'; icon: IconName; title: string }) {
  const { c } = useTheme();
  const r = useSettings((s) => s[kind]) as DailyReminder;
  const set = useSettings((s) => s.set);
  const [pick, setPick] = useState(false);
  const update = (next: DailyReminder) => set({ [kind]: next } as Partial<ReturnType<typeof useSettings.getState>>);
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <ListItem icon={icon} title={title} subtitle={r.enabled ? t('Every day at {time} · tap to change', { time: formatTime(r.hour, r.minute) }) : t('Off')} chevron={false} onPress={r.enabled ? () => setPick(true) : undefined} />
        </View>
        <Switch
          value={r.enabled}
          accessibilityLabel={title}
          onValueChange={(on) => void (on ? enableWithPermission(() => update({ ...r, enabled: true })) : update({ ...r, enabled: false }))}
          trackColor={{ true: c.accent, false: c.border }}
          thumbColor={c.white}
        />
      </View>
      <Sheet visible={pick} onClose={() => setPick(false)} title={t('{name}: time', { name: title })} subtitle={t('Skipped automatically on days you\'ve already logged it')}>
        <TimeChips
          value={r}
          onPick={(hour, minute) => {
            update({ ...r, hour, minute });
            setPick(false);
          }}
        />
      </Sheet>
    </>
  );
}

/** Switch + window for water reminders. */
export function WaterReminderRow() {
  const { c } = useTheme();
  const r = useSettings((s) => s.waterReminder);
  const set = useSettings((s) => s.set);
  const [pick, setPick] = useState(false);
  const update = (next: WaterReminder) => set({ waterReminder: next });
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <ListItem
            icon="droplet"
            title={t('Water reminders')}
            subtitle={r.enabled ? `Every ${r.everyHours} h, ${formatTime(r.startHour, 0)}–${formatTime(r.endHour, 0)} · tap to change` : t('Off')}
            chevron={false}
            onPress={r.enabled ? () => setPick(true) : undefined}
          />
        </View>
        <Switch
          value={r.enabled}
          accessibilityLabel={t('Water reminders')}
          onValueChange={(on) => void (on ? enableWithPermission(() => update({ ...r, enabled: true })) : update({ ...r, enabled: false }))}
          trackColor={{ true: c.accent, false: c.border }}
          thumbColor={c.white}
        />
      </View>
      <Sheet visible={pick} onClose={() => setPick(false)} title={t('Water reminders')} subtitle={t('They stop for the day once you reach your water goal')}>
        <Text weight="semibold">{t('Every')}</Text>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          {[1, 2, 3, 4].map((h) => (
            <Chip key={h} label={`${h} h`} selected={r.everyHours === h} onPress={() => update({ ...r, everyHours: h })} />
          ))}
        </View>
        <Text weight="semibold">{t('From')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {[6, 7, 8, 9, 10, 11, 12].map((h) => (
            <Chip key={h} label={formatTime(h, 0)} selected={r.startHour === h} onPress={() => update({ ...r, startHour: h })} />
          ))}
        </View>
        <Text weight="semibold">{t('Until')}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {[17, 18, 19, 20, 21, 22, 23].map((h) => (
            <Chip key={h} label={formatTime(h, 0)} selected={r.endHour === h} onPress={() => update({ ...r, endHour: h })} />
          ))}
        </View>
        <Button title={t('Done')} onPress={() => setPick(false)} />
      </Sheet>
    </>
  );
}

/**
 * Offered once (after a weigh-in is logged): "Remind me every day?" with a
 * time. "Not now" asks again in a week; "Don't ask again" never asks again.
 */
export function WeighReminderOffer(props: { visible: boolean; onClose: () => void }) {
  // Web: browsers can't schedule local notifications, so never offer a reminder there.
  return REMINDERS_SUPPORTED ? <WeighReminderOfferSheet {...props} /> : null;
}

function WeighReminderOfferSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const r = useSettings((s) => s.weighReminder);
  const set = useSettings((s) => s.set);
  const [time, setTime] = useState({ hour: r.hour, minute: r.minute });
  const answer = (ask: 'done' | 'later' | 'never') => set({ weighReminderAsk: ask, weighReminderAskedOn: today() });
  return (
    <Sheet
      visible={visible}
      onClose={() => {
        answer('later');
        onClose();
      }}
      title={t('Daily weigh-in reminder?')}
      subtitle={t(WEIGH_IN_TIP)}>
      <Text size="sm" color="textSecondary">
        {t('Pick a time shortly after you usually get up. It is skipped on days you have already weighed in.')}
      </Text>
      <TimeChips value={time} from={5} to={11} onPick={(hour, minute) => setTime({ hour, minute })} />
      <View style={{ gap: spacing.sm }}>
        <Button
          title={t('Remind me at {time}', { time: formatTime(time.hour, time.minute) })}
          icon="bell"
          large
          onPress={async () => {
            const ok = await enableWithPermission(() => set({ weighReminder: { enabled: true, ...time } }));
            if (ok) {
              answer('done');
              toast.success(t('Weigh-in reminder set for {time}', { time: formatTime(time.hour, time.minute) }));
            }
            onClose();
          }}
        />
        <Button
          title={t('Not now')}
          variant="secondary"
          onPress={() => {
            answer('later');
            onClose();
          }}
        />
        <Button
          title={t('Don\'t ask again')}
          variant="ghost"
          onPress={() => {
            answer('never');
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
