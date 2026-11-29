import { useEffect, useState } from 'react';
import { TextInput, View, type DimensionValue, type TextInputProps } from 'react-native';

import { font, maxFontScale, radius, spacing, touch, useTheme } from '@/theme';
import { Label, Text, useFontStyle } from './Text';

type Props = TextInputProps & { label?: string; error?: string | null; suffix?: string };

/** Text field: elevation-2 fill, accent outline while focused, label above, error below. */
export function Input({ label, error, suffix, style, onFocus, onBlur, ...rest }: Props) {
  const { c } = useTheme();
  const ff = useFontStyle('medium');
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      {label ? <Label>{label}</Label> : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: c.surfaceRaised,
          borderRadius: radius.sm,
          borderWidth: 1,
          borderColor: error ? c.danger : focused ? c.accent : c.surfaceRaised,
          paddingHorizontal: spacing.md,
        }}>
        <TextInput
          placeholderTextColor={c.textMuted}
          selectionColor={c.accent}
          maxFontSizeMultiplier={maxFontScale.md}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[{ flex: 1, minHeight: touch.min + spacing.xs, color: c.text, fontSize: font.md, paddingVertical: spacing.sm }, ff, style]}
        />
        {suffix ? (
          <Text size="sm" color="textSecondary">
            {suffix}
          </Text>
        ) : null}
      </View>
      {error ? (
        <Text size="xs" color="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

/** Numeric cell (set weight/reps, macro numbers): big tap target, numeric keypad, select-all on focus. */
export function NumberCell({
  value,
  onChangeText,
  placeholder,
  width = 64,
  done,
  decimal = true,
  selectTextOnFocus = true,
  accessibilityLabel,
  display,
}: {
  /** Shown instead of the raw value while not editing (e.g. "1:30" for 90 seconds). */
  display?: string;
  value: string;
  onChangeText: (tv: string) => void;
  placeholder?: string;
  width?: DimensionValue;
  done?: boolean;
  decimal?: boolean;
  selectTextOnFocus?: boolean;
  accessibilityLabel?: string;
}) {
  const { c } = useTheme();
  const ff = useFontStyle('semibold');
  const [focused, setFocused] = useState(false);
  // Keep the raw text while typing ("62." / "62,") and only resync when the
  // numeric value changes from outside.
  const [text, setText] = useState(value);
  useEffect(() => {
    const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')));
    setText((tv) => (num(tv) === num(value) ? tv : value));
  }, [value]);
  return (
    <TextInput
      value={!focused && display !== undefined && text.trim() !== '' ? display : text}
      accessibilityLabel={accessibilityLabel}
      onChangeText={(tv) => {
        setText(tv);
        onChangeText(tv);
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      placeholder={placeholder}
      placeholderTextColor={c.textMuted}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      returnKeyType="done"
      selectTextOnFocus={selectTextOnFocus}
      selectionColor={c.accent}
      maxFontSizeMultiplier={maxFontScale.lg}
      style={{
        width,
        height: touch.min,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: focused ? c.accent : c.transparent,
        backgroundColor: done ? c.transparent : c.surfaceRaised,
        color: c.text,
        textAlign: 'center',
        fontSize: font.md,
        padding: 0,
        ...ff,
      }}
    />
  );
}
