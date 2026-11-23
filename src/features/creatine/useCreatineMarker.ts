import { useMemo } from 'react';

import type { ChartMarker } from '@/components';
import { fromDay } from '@/lib/dates';
import { useSettings } from '@/lib/settings';
import { creatineStart, useCreatineLogs } from './api';
import { t } from '@/lib/i18n';

/** "Creatine" start marker for weight charts (empty when creatine isn't used). */
export function useCreatineMarker(): ChartMarker[] {
  const since = useSettings((s) => s.creatine.since);
  const logs = useCreatineLogs();
  return useMemo(() => {
    const start = creatineStart(since, logs.data ?? []);
    return start ? [{ x: fromDay(start).getTime(), label: t('Creatine'), color: 'textSecondary' as const }] : [];
  }, [since, logs.data]);
}
