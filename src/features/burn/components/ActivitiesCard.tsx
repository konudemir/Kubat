import { View } from 'react-native';

import { Button, Card, Divider, Icon, Label, ListItem, Text } from '@/components';
import { t, tp } from '@/lib/i18n';
import { groupNumber } from '@/lib/units';
import { icon, spacing } from '@/theme';
import { entryBurn, type BurnProfile, type Entry } from '../logic/calc';
import { CUSTOM_ACTIVITY, findActivity } from '../logic/catalog';
import { entryName, intensityLabel } from '../labels';

type Props = {
  profile: BurnProfile;
  entries: Entry[];
  onEdit: (e: Entry) => void;
  onAdd: () => void;
};

/** Logged workouts (pulled in automatically) and anything the user adds. */
export function ActivitiesCard({ profile, entries, onEdit, onAdd }: Props) {
  return (
    <Card style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Icon name="flame" size={icon.md} tone="calories" />
        <Label style={{ flex: 1 }}>{t('Workouts & activities')}</Label>
      </View>
      {entries.length === 0 ? (
        <Text size="sm" color="textSecondary">
          {t('Nothing here yet. Workouts you log in Kubat show up automatically; add a run, a match or a busy day of chores below.')}
        </Text>
      ) : (
        entries.map((e, i) => {
          const b = entryBurn(profile, e);
          const a = findActivity(e.activityId) ?? CUSTOM_ACTIVITY;
          const how =
            b.method === 'device' ? t('from your watch') : b.method === 'hr' ? t('heart rate') : b.method === 'speed' ? t('from your speed') : b.method === 'sets' ? tp(e.sets?.length ?? 0, 'from {n} set', 'from {n} sets') : intensityLabel(e.intensity).toLocaleLowerCase();
          const sub = e.workoutId ? t('{min} min · {how} · from your workout log', { min: e.minutes, how }) : t('{min} min · {how}', { min: e.minutes, how });
          return (
            <View key={e.key}>
              {i > 0 ? <Divider inset /> : null}
              <ListItem
                icon={e.workoutId ? 'dumbbell' : a.icon}
                iconTone={e.workoutId ? 'workouts' : 'textSecondary'}
                title={entryName(e)}
                subtitle={sub}
                value={`${groupNumber(b.net)} kcal`}
                onPress={() => onEdit(e)}
              />
            </View>
          );
        })
      )}
      <Button title={t('Add activity')} icon="plus" variant="secondary" onPress={onAdd} />
    </Card>
  );
}
