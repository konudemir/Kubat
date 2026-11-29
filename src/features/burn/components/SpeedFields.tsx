import { useState } from 'react';
import { View } from 'react-native';

import { Label, NumberCell, Text } from '@/components';
import { formatDuration } from '@/lib/dates';
import { t } from '@/lib/i18n';
import { distanceFromDisplay, distanceToDisplay, formatDistance, metersPerUnit, parseDecimal, trimNumber, type DistanceUnit } from '@/lib/units';
import { spacing } from '@/theme';
import { paceFromSpeed, speedFromPace, usableSpeed, type Entry } from '../logic/calc';
import type { SpeedKind } from '../logic/catalog';

const KM_PER_MI = 1.609344;

type Props = {
  kind: SpeedKind;
  entry: Entry;
  /** speed actually used (from distance or the typed pace), km/h */
  speedKmh: number | null;
  distanceUnit: DistanceUnit;
  onChange: (patch: Partial<Entry>) => void;
};

/**
 * Distance OR pace (walk / run: min:sec per km or mile; cycling: average speed).
 * Typing one clears the other; the one not typed shows the derived value as a hint.
 */
export function SpeedFields({ kind, entry, speedKmh, distanceUnit, onChange }: Props) {
  const per = metersPerUnit(distanceUnit);
  const typedPace = entry.speedKmh && !entry.distanceM ? paceFromSpeed(entry.speedKmh, per) : null;
  const [paceMin, setPaceMin] = useState(typedPace ? String(Math.floor(Math.round(typedPace) / 60)) : '');
  const [paceSec, setPaceSec] = useState(typedPace ? String(Math.round(typedPace) % 60).padStart(2, '0') : '');
  const derivedPace = speedKmh ? paceFromSpeed(speedKmh, per) : null;
  const toUnitSpeed = (kmh: number) => (distanceUnit === 'km' ? kmh : kmh / KM_PER_MI);
  const speedUnit = distanceUnit === 'km' ? t('km/h') : t('mph');

  const setPace = (minText: string, secText: string) => {
    setPaceMin(minText);
    setPaceSec(secText);
    const m = parseDecimal(minText) ?? 0;
    const sec = Math.min(59, Math.max(0, Math.round(parseDecimal(secText) ?? 0)));
    const kmh = minText.trim() || secText.trim() ? speedFromPace(Math.round(m) * 60 + sec, per) : null;
    onChange({ speedKmh: kmh, distanceM: null });
  };
  const setSpeed = (text: string) => {
    const n = parseDecimal(text);
    onChange({ speedKmh: n && n > 0 ? (distanceUnit === 'km' ? n : n * KM_PER_MI) : null, distanceM: null });
  };

  const fromDistance = !!entry.distanceM;
  const typedBad = !fromDistance && !!entry.speedKmh && !usableSpeed(kind, entry.speedKmh);
  const hint = typedBad
    ? t('That speed looks off, so it is not used.')
    : speedKmh === null
      ? t('Add the distance or your pace and your speed sets the effort, which is more accurate.')
      : fromDistance
        ? kind === 'cycle'
          ? t('Average speed {speed} {unit}', { speed: trimNumber(toUnitSpeed(speedKmh), 1), unit: speedUnit })
          : t('Pace {pace} per {unit}', { pace: derivedPace ? formatDuration(derivedPace) : '—', unit: distanceUnit })
        : t('≈ {distance} in {min} min', { distance: formatDistance((speedKmh * 1000 * entry.minutes) / 60, distanceUnit, 1), min: entry.minutes });

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Label style={{ flex: 1 }}>{t('Distance (optional)')}</Label>
        <NumberCell
          width={88}
          value={entry.distanceM ? trimNumber(distanceToDisplay(entry.distanceM, distanceUnit), 2) : ''}
          placeholder={!fromDistance && speedKmh ? trimNumber(distanceToDisplay((speedKmh * 1000 * entry.minutes) / 60, distanceUnit), 1) : '0'}
          accessibilityLabel={t('Distance (optional)')}
          onChangeText={(v) => {
            const n = parseDecimal(v);
            if (n && n > 0) {
              setPaceMin('');
              setPaceSec('');
            }
            onChange({ distanceM: n && n > 0 ? distanceFromDisplay(Math.min(n, 500), distanceUnit) : null, ...(n && n > 0 ? { speedKmh: null } : {}) });
          }}
        />
        <Text size="sm" color="textSecondary">
          {distanceUnit}
        </Text>
      </View>

      {kind === 'cycle' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Label style={{ flex: 1 }}>{t('Average speed (optional)')}</Label>
          <NumberCell
            width={88}
            value={!fromDistance && entry.speedKmh ? trimNumber(toUnitSpeed(entry.speedKmh), 1) : ''}
            placeholder={speedKmh ? trimNumber(toUnitSpeed(speedKmh), 1) : '—'}
            accessibilityLabel={t('Average speed (optional)')}
            onChangeText={setSpeed}
          />
          <Text size="sm" color="textSecondary">
            {speedUnit}
          </Text>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Label style={{ flex: 1 }}>{t('Pace (optional)')}</Label>
          <NumberCell
            width={52}
            decimal={false}
            value={paceMin}
            placeholder={derivedPace && fromDistance ? String(Math.floor(Math.round(derivedPace) / 60)) : t('min|short')}
            accessibilityLabel={t('Pace minutes')}
            onChangeText={(v) => setPace(v, paceSec)}
          />
          <Text weight="semibold">:</Text>
          <NumberCell
            width={52}
            decimal={false}
            value={paceSec}
            placeholder={derivedPace && fromDistance ? String(Math.round(derivedPace) % 60).padStart(2, '0') : t('sec|short')}
            accessibilityLabel={t('Pace seconds')}
            onChangeText={(v) => setPace(paceMin, v)}
          />
          <Text size="sm" color="textSecondary">
            {t('per {unit}', { unit: distanceUnit })}
          </Text>
        </View>
      )}
      <Text size="xs" color={typedBad ? 'warning' : 'textSecondary'}>
        {hint}
      </Text>
    </View>
  );
}
