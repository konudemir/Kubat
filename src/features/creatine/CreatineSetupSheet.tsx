import { useState } from 'react';
import { View } from 'react-native';

import { Button, CalendarSheet, Card, Input, Label, ListItem, Segmented, Sheet, Text } from '@/components';
import { formatDayLabel, today } from '@/lib/dates';
import { useSettings, type CreatineFrequency, type CreatineSetup } from '@/lib/settings';
import { parseDecimal, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';

export const DEFAULT_CREATINE_DOSE_G = 5;
const FREQ: { value: CreatineFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'most_days', label: 'Most days' },
  { value: 'sometimes', label: 'Sometimes' },
];

/**
 * One-time creatine setup (first tap on the Creatine card), editable later
 * from Profile → Preferences → Creatine. Saved to the profile.
 */
export function CreatineSetupSheet({ visible, onClose, onSaved }: { visible: boolean; onClose: () => void; onSaved?: (s: CreatineSetup) => void }) {
  const current = useSettings((s) => s.creatine);
  const set = useSettings((s) => s.set);
  const [before, setBefore] = useState<'yes' | 'no'>(current.usedBefore ? 'yes' : 'no');
  const [freq, setFreq] = useState<CreatineFrequency>(current.frequency ?? 'daily');
  const [dose, setDose] = useState(trimNumber(current.doseG ?? DEFAULT_CREATINE_DOSE_G, 1));
  const [since, setSince] = useState(current.since ?? today());
  const [pick, setPick] = useState(false);
  // reload the saved answers each time the sheet opens
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setBefore(current.usedBefore ? 'yes' : 'no');
      setFreq(current.frequency ?? 'daily');
      setDose(trimNumber(current.doseG ?? DEFAULT_CREATINE_DOSE_G, 1));
      setSince(current.since ?? today());
    }
  }

  const save = () => {
    const g = parseDecimal(dose);
    const next: CreatineSetup = {
      setupDone: true,
      usedBefore: before === 'yes',
      frequency: freq,
      doseG: g && g > 0 && g <= 50 ? g : DEFAULT_CREATINE_DOSE_G,
      since,
    };
    set({ creatine: next });
    onSaved?.(next);
    onClose();
  };

  return (
    <>
      <Sheet visible={visible && !pick} onClose={onClose} title="Creatine" subtitle="A few quick questions so your weight trend and maintenance estimate account for the water creatine adds.">
        <View style={{ gap: spacing.md }}>
          <Label>Have you taken creatine before?</Label>
          <Segmented<'yes' | 'no'> value={before} onChange={setBefore} options={[{ value: 'no', label: 'No, new to it' }, { value: 'yes', label: 'Yes' }]} />
          <Label>How often do you take it?</Label>
          <Segmented<CreatineFrequency> value={freq} onChange={setFreq} options={FREQ} />
          <Input label="Daily dose" value={dose} onChangeText={setDose} keyboardType="decimal-pad" suffix="g" />
          <Card padded={false} raised style={{ paddingHorizontal: spacing.lg }}>
            <ListItem icon="calendar" title={before === 'yes' ? 'Taking it since' : 'Starting on'} value={formatDayLabel(since)} onPress={() => setPick(true)} />
          </Card>
          <Text size="xs" color="textSecondary">
            Creatine usually adds 1–2 kg of water in the first weeks. Kubat marks the start on your weight chart and leaves that water out of your maintenance estimate.
          </Text>
          <Button title="Save" icon="check" large onPress={save} />
        </View>
      </Sheet>
      <CalendarSheet visible={pick} value={since} maxDay={today()} title={before === 'yes' ? 'Taking it since' : 'Starting on'} onSelect={setSince} onClose={() => setPick(false)} />
    </>
  );
}
