import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Input, Text } from '@/components';
import { groupNumber, parseDecimal, trimNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { t } from '@/lib/i18n';

/**
 * Numeric goal field: commits on blur / submit. Under it: an optional note
 * (e.g. "30% of calories") and the recommended value with a one-tap "Use".
 */
export function NumField({
  label,
  value,
  onCommit,
  suffix,
  recommended,
  note,
  tolerance = 1,
  decimals = 1,
}: {
  label: string;
  value: number;
  onCommit: (n: number) => void;
  suffix?: string;
  /** Recommended value in the same display unit (omit when there is none). */
  recommended?: number;
  note?: string;
  /** How far from `recommended` still counts as recommended. */
  tolerance?: number;
  decimals?: number;
}) {
  const [text, setText] = useState(trimNumber(value, decimals));
  useEffect(() => setText(trimNumber(value, decimals)), [value, decimals]);
  const commit = () => {
    const n = parseDecimal(text);
    if (n !== null && n >= 0) onCommit(n);
    else setText(trimNumber(value, decimals));
  };
  const differs = recommended !== undefined && Math.abs(recommended - value) > tolerance;
  return (
    <View style={{ flex: 1, gap: spacing.xs }}>
      <Input label={label} value={text} onChangeText={setText} onBlur={commit} onSubmitEditing={commit} keyboardType="decimal-pad" suffix={suffix} />
      {note ? (
        <Text size="xs" color="textSecondary" numberOfLines={1}>
          {note}
        </Text>
      ) : null}
      {recommended !== undefined ? (
        <Text size="xs" color={differs ? 'textSecondary' : 'success'} numberOfLines={2}>
          {differs ? `${t('Recommended')} ` : t('Recommended')}
          {differs ? (
            <>
              <Text size="xs" weight="semibold" color="textSecondary">
                {groupNumber(recommended, decimals)}
              </Text>
              <Text size="xs" weight="semibold" color="accent" onPress={() => onCommit(recommended)} suppressHighlighting>
                {`  ${t('Use')}`}
              </Text>
            </>
          ) : null}
        </Text>
      ) : null}
    </View>
  );
}
