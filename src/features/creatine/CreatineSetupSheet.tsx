import { useState } from 'react';
import { View } from 'react-native';

import { Button, Card, Input, Label, ListItem, Segmented, Sheet, Text } from '@/components';
import { formatDayLabel, today } from '@/lib/dates';
import { useSettings, type CreatineFrequency, type CreatineSetup } from '@/lib/settings';
import { parseDecimal, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';

export const DEFAULT_CREATINE_DOSE_G = 5;
const FREQ: { value: CreatineFrequency; label: string }[] = [
  { value: 'daily', get label() { return t('Daily'); } },
  { value: 'most_days', get label() { return t('Most days'); } },
  { value: 'sometimes', get label() { return t('Sometimes'); } },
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
      <Sheet visible={visible && !pick} onClose={onClose} title={t('Creatine')} subtitle={t('A few quick questions so your weight trend and maintenance estimate account for the water creatine adds.')}>
        <View style={{ gap: spacing.md }}>
          <Label>{t('Have you taken creatine before?')}</Label>
          <Segmented<'yes' | 'no'> value={before} onChange={setBefore} options={[{ value: 'no', label: t('No, new to it') }, { value: 'yes', label: t('Yes') }]} />
          <Label>{t('How often do you take it?')}</Label>
          <Segmented<CreatineFrequency> value={freq} onChange={setFreq} options={FREQ} />
          <Input label={t('Daily dose')} value={dose} onChangeText={setDose} keyboardType="decimal-pad" suffix="g" />
          <Card padded={false} raised style={{ paddingHorizontal: spacing.lg }}>
            <ListItem icon="calendar" title={before === 'yes' ? t('Taking it since') : t('Starting on')} value={formatDayLabel(since)} onPress={() => setPick(true)} />
          </Card>
          <Text size="xs" color="textSecondary">
            {t('Creatine usually adds 1–2 kg of water in the first weeks. Kubat marks the start on your weight chart and leaves that water out of your maintenance estimate.')}
          </Text>
          <Button title={t('Save')} icon="check" large onPress={save} />
        </View>
      </Sheet>
      <DayPickerSheet visible={pick} value={since} maxDay={today()} title={before === 'yes' ? t('Taking it since') : t('Starting on')} onSelect={setSince} onClose={() => setPick(false)} />
    </>
  );
}
