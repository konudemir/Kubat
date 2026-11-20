import { useEffect, useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { font, radius, spacing, touch, useTheme } from '@/theme';
import { Label, Text, useFontStyle } from './Text';

type Props = TextInputProps & { label?: string; error?: string | null; suffix?: string };

export function Input({ label, error, suffix, style, ...rest }: Props) {
  const { c } = useTheme();
  const ff = useFontStyle('medium');
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <Label>{label}</Label> : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: c.surfaceRaised,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: error ? c.danger : c.border,
          paddingHorizontal: spacing.md,
        }}>
        <TextInput
          placeholderTextColor={c.textMuted}
          selectionColor={c.accent}
          {...rest}
          style={[{ flex: 1, minHeight: touch.min + 4, color: c.text, fontSize: font.md, paddingVertical: spacing.sm }, ff, style]}
        />
        {suffix ? <Text color="textSecondary">{suffix}</Text> : null}
      </View>
      {error ? (
        <Text size="xs" color="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Compact numeric cell input (set weight/reps, macro numbers). */
export function NumberCell({
  value,
  onChangeText,
  placeholder,
  width = 64,
  done,
  decimal = true,
  selectTextOnFocus = true,
}: {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  width?: number;
  done?: boolean;
  decimal?: boolean;
  selectTextOnFocus?: boolean;
}) {
  const { c } = useTheme();
  const ff = useFontStyle('semibold');
  // Keep the raw text while typing ("62." / "62,") and only resync when the
  // numeric value changes from outside.
  const [text, setText] = useState(value);
  useEffect(() => {
    const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
    setText((t) => (num(t) === num(value) ? t : value));
  }, [value]);
  return (
    <TextInput
      value={text}
      onChangeText={(t) => {
        setText(t);
        onChangeText(t);
      }}
      placeholder={placeholder}
      placeholderTextColor={c.textMuted}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus={selectTextOnFocus}
      selectionColor={c.accent}
      style={{
        width,
        height: 40,
        borderRadius: radius.md,
        backgroundColor: done ? c.successSoft : c.surfaceRaised,
        color: c.text,
        textAlign: 'center',
        fontSize: font.md,
        padding: 0,
        ...ff,
      }}
    />
  );
}
