import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, NumberCell, Sheet, Text } from '@/components';
import { MAX_STEPS } from '@/features/burn/logic/projection';
import { t } from '@/lib/i18n';
import { useSettings } from '@/lib/settings';
import { groupNumber, parseDecimal } from '@/lib/units';
import { toast } from '@/lib/toast';
import { spacing } from '@/theme';
import { turnOnHealthSteps } from './connect';
import { useToday } from '@/lib/useToday';
import { measuredSteps, stepsFixFor } from './logic';
import { openHealthConnect, STEPS_SUPPORTED } from './source';
import { useStepCounts } from './store';

const STEP_CHOICES = [3000, 5000, 8000, 10000, 12000, 15000];

/** Calorie card → steps button: connect the real count (Android), and the usual number used without one. */
export function StepsSheet({ visible, steps, onClose, onSave }: { visible: boolean; steps: number; onClose: () => void; onSave: (n: number) => void }) {
  // null = untouched since opening: show the saved number
  const [text, setText] = useState<string | null>(null);
  const connected = useSettings((s) => s.healthSteps) && STEPS_SUPPORTED;
  const parsed = text === null ? steps : parseDecimal(text);
  const value = parsed === null ? null : Math.round(parsed);
  const valid = value !== null && value >= 0 && value <= MAX_STEPS;
  const close = () => {
    setText(null);
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={close} title={t('Your usual steps')} subtitle={t('About how many steps you take on a normal day')}>
      {STEPS_SUPPORTED ? <HealthPart connected={connected} onDone={close} /> : null}
      <NumberCell width="100%" decimal={false} value={text ?? String(steps)} placeholder="0" accessibilityLabel={t('Steps')} onChangeText={setText} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {STEP_CHOICES.map((n) => (
          <Chip key={n} small label={groupNumber(n)} selected={value === n} onPress={() => setText(String(n))} />
        ))}
      </View>
      {connected ? null : (
        <Text size="xs" color="textSecondary">
          {t('Kubat does not count your steps, it uses this number for every day. Workouts you log are added on top.')}
        </Text>
      )}
      <Button
        title={t('Save')}
        disabled={!valid}
        onPress={() => {
          if (!valid) return;
          onSave(value);
          close();
        }}
      />
    </Sheet>
  );
}

function HealthPart({ connected, onDone }: { connected: boolean; onDone: () => void }) {
  const problem = useStepCounts((s) => s.problem);
  const today = useToday();
  const fix = useSettings((s) => s.stepsFix);
  const count = useStepCounts((s) => s.byDay[today]);
  const empty = count !== undefined && measuredSteps(count, today, fix) === null;
  const [busy, setBusy] = useState(false);
  const connect = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await turnOnHealthSteps();
    setBusy(false);
    if (ok) onDone();
  };
  const working = connected && !problem;
  return (
    <View style={{ gap: spacing.sm }}>
      {working ? <Text weight="semibold">{t('Connected to Health Connect')}</Text> : <Button title={t('Use my real steps')} icon="footprints" variant="secondary" loading={busy} onPress={() => void connect()} />}
      <Text size="xs" color="textSecondary">
        {working && empty
          ? t("No steps for today in Health Connect yet, so your usual number is used. On newer phones (Android 14+) counting starts after you connect: walk a little and check again. Otherwise allow your health app to share steps with Health Connect. Huawei Health may need a bridge app for this.")
          : working
          ? t("Today's number grows as you walk. The number below is only used for days without step data.")
          : connected
            ? t("Kubat can't read your steps right now, so your usual number is used.")
            : t('Kubat reads only your step count from Health Connect. It stays on this phone.')}
      </Text>
      {working && count !== undefined ? <FixToday current={measuredSteps(count, today, fix)} onSave={(n) => {
        // read the count again: it can grow while the sheet is open
        useSettings.getState().set({ stepsFix: stepsFixFor(today, n, useStepCounts.getState().byDay[today]) });
        toast.success(t('Today\'s steps corrected'));
        onDone();
      }} /> : null}
      {connected ? <Button title={t('Open Health Connect')} variant="ghost" onPress={openHealthConnect} /> : null}
    </View>
  );
}

/** Type today's total from another health app; steps counted from now on are added to it. */
function FixToday({ current, onSave }: { current: number | null; onSave: (n: number) => void }) {
  const [text, setText] = useState('');
  const n = parseDecimal(text);
  const valid = n !== null && n > 0 && n <= MAX_STEPS;
  return (
    <View style={{ gap: spacing.sm }}>
      <Text size="sm" weight="semibold">
        {t('Does your health app show a different number today?')}
      </Text>
      <Text size="xs" color="textSecondary">
        {t('Type its number for today. Steps you take from now on are added to it.')}
      </Text>
      <NumberCell width="100%" decimal={false} value={text} placeholder={String(current ?? 0)} accessibilityLabel={t('Steps today')} onChangeText={setText} />
      <Button title={t("Correct today's steps")} variant="secondary" disabled={!valid} onPress={() => (valid ? onSave(n) : undefined)} />
    </View>
  );
}
