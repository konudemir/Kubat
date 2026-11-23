import { View } from 'react-native';

import { Card, Label, Num, ProgressBar, Text } from '@/components';
import { useSettings } from '@/lib/settings';
import { groupNumber, trimNumber, weightToDisplay } from '@/lib/units';
import { spacing } from '@/theme';
import { MIN_VALID_DAYS } from './logic';
import { useMaintenance } from './useMaintenance';
import { t } from '@/lib/i18n';

/**
 * "Maintenance · 2,450 kcal ± 120 · based on 18 days" (adaptive) or the
 * setup formula labeled "Initial estimate" with progress toward 14 days.
 */
export function MaintenanceCard({ compact }: { compact?: boolean }) {
  const { maintenance: m, loading } = useMaintenance();
  const unit = useSettings((s) => s.units.weight);
  if (!m) {
    if (loading) return null;
    return (
      <Card style={{ gap: spacing.xs }}>
        <Label>{t('Maintenance')}</Label>
        <Text size="sm" color="textSecondary">
          {t('Finish setup (Profile → Redo setup) for an initial estimate. After 14 days of full logging plus regular weigh-ins it is measured from your own data.')}
        </Text>
      </Card>
    );
  }
  return (
    <Card style={{ gap: spacing.sm }}>
      <Label>{t('Maintenance (TDEE)')}</Label>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm, flexWrap: 'wrap' }}>
        <Num value={groupNumber(m.kcal)} unit="kcal" size="xl" />
        {m.kind === 'adaptive' ? (
          <Text size="sm" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
            ± {m.plusMinus} · based on {m.days} days
          </Text>
        ) : (
          <Text size="sm" weight="medium" color="textSecondary" style={{ paddingBottom: spacing.xs }}>
            {t('Initial estimate')}
          </Text>
        )}
      </View>
      {m.kind === 'initial' ? (
        <>
          <ProgressBar value={Math.min(m.validDays, MIN_VALID_DAYS)} max={MIN_VALID_DAYS} color="calories" track="surfaceRaised" height={spacing.xs} />
          {compact ? null : (
            <Text size="xs" color="textMuted">
              {t('From your setup answers. {n}/{min} full days logged — with regular weigh-ins it switches to your measured burn.', { n: m.validDays, min: MIN_VALID_DAYS })}
            </Text>
          )}
        </>
      ) : compact ? null : (
        <Text size="xs" color="textMuted">
          {t('Measured from what you ate and your weight trend ({change} over the window). Updated every day.', { change: `${m.estimate.weightChangeKg > 0 ? '+' : ''}${trimNumber(weightToDisplay(m.estimate.weightChangeKg, unit), 1)} ${unit}` })}
        </Text>
      )}
    </Card>
  );
}
