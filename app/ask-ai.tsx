import { Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Card, Divider, Label, ListItem, Screen, Segmented, Text } from '@/components';
import { AskAiActions } from '@/features/askai/components/AskAiActions';
import { ALL_PARTS, anyPart, rangeDays, rangeFor, type Parts, type RangeKind } from '@/features/askai/logic/range';
import { PartPicker } from '@/features/askai/components/PartPicker';
import { useProgressReport } from '@/features/askai/useProgressReport';
import { DayPickerSheet } from '@/features/calendar/components/DayPickerSheet';
import { addDays, formatDayLabel } from '@/lib/dates';
import { t, tp } from '@/lib/i18n';
import { useToday } from '@/lib/useToday';
import { spacing } from '@/theme';

type Picking = 'end' | 'from' | null;

/**
 * Ask AI about your progress: pick a period and what to include (gym, diet,
 * both, everything), then open an AI chat with that data. The AI confirms what
 * it got and asks what the user wants to know. Kubat itself sends nothing.
 */
export default function AskAiScreen() {
  const today = useToday();
  const [kind, setKind] = useState<RangeKind>('week');
  const [parts, setParts] = useState<Parts>(ALL_PARTS);
  const [end, setEnd] = useState<string | null>(null);
  const [from, setFrom] = useState<string | null>(null);
  const [picking, setPicking] = useState<Picking>(null);
  const [expanded, setExpanded] = useState(false);

  const endDay = end ?? today;
  const fromDay = from ?? addDays(endDay, -13);
  const range = useMemo(() => rangeFor(kind, endDay, fromDay), [kind, endDay, fromDay]);
  const { report, loading } = useProgressReport(range, parts);
  const none = !anyPart(parts);
  const days = rangeDays(range);


  return (
    <>
      <Stack.Screen options={{ title: t('Ask AI') }} />
      <Screen>
        <Text size="sm" color="textSecondary">
          {t('Pick a period and what to send. The AI reads your data and asks what you want to know about your progress.')}
        </Text>
        <Card style={{ gap: spacing.md }}>
          <Label>{t('Period')}</Label>
          <Segmented<RangeKind>
            value={kind}
            onChange={setKind}
            options={[
              { value: 'day', label: t('Day') },
              { value: 'week', label: t('Week') },
              { value: 'month', label: t('Month') },
              { value: 'custom', label: t('Custom') },
            ]}
          />
          <View>
            {kind === 'custom' ? (
              <>
                <ListItem icon="calendar" title={t('From')} value={formatDayLabel(range.start, today)} onPress={() => setPicking('from')} />
                <Divider inset />
              </>
            ) : null}
            <ListItem
              icon="calendar"
              title={kind === 'day' ? t('Day') : kind === 'custom' ? t('Until') : t('Ending on')}
              value={formatDayLabel(range.end, today)}
              onPress={() => setPicking('end')}
            />
          </View>
          {kind === 'day' ? null : (
            <Text size="xs" color="textSecondary">
              {`${formatDayLabel(range.start, today)} – ${formatDayLabel(range.end, today)} · ${tp(days, '{n} day', '{n} days')}`}
            </Text>
          )}
        </Card>
        <Card style={{ gap: spacing.md }}>
          <PartPicker value={parts} onChange={setParts} />
          {none ? (
            <Text size="xs" color="danger">
              {t('Pick at least one thing to send.')}
            </Text>
          ) : null}
        </Card>
        <Card style={{ gap: spacing.md }}>
          <Label>{t('What the AI gets')}</Label>
          <Text size="xs" color="textSecondary" selectable numberOfLines={expanded ? undefined : 10}>
            {loading ? t('Loading your data…') : report.text}
          </Text>
          <ListItem
            icon={expanded ? 'chevron-up' : 'chevron-down'}
            title={expanded ? t('Show less') : t('Show everything')}
            subtitle={report.shortened ? t('Long period: some details are summarised to keep it short.') : undefined}
            onPress={() => setExpanded(!expanded)}
            chevron={false}
          />
        </Card>
        <AskAiActions text={report.text} disabled={loading || none} />
        <Text size="xs" color="textMuted">
          {t('Kubat doesn’t send this anywhere itself. It goes only to the AI chat you open or paste it into, and it contains your health data.')}
        </Text>
      </Screen>
      <DayPickerSheet
        visible={picking !== null}
        value={picking === 'from' ? range.start : range.end}
        maxDay={today}
        title={picking === 'from' ? t('From') : t('Until')}
        onSelect={(d) => {
          if (picking === 'from') setFrom(d);
          else setEnd(d === today ? null : d);
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </>
  );
}
