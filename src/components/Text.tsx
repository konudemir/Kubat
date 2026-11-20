import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { FONT_FAMILY, useFontsReady } from '@/theme/fonts';
import { font, useTheme, weight as fw, type ColorTokens } from '@/theme';

export type TextProps = RNTextProps & {
  size?: keyof typeof font;
  weight?: keyof typeof fw;
  color?: keyof ColorTokens;
  align?: TextStyle['textAlign'];
  tabular?: boolean;
};

/** Font style for a weight: Inter family when loaded, else system font + fontWeight. */
export function fontStyle(w: keyof typeof fw, ready: boolean): TextStyle {
  return ready ? { fontFamily: FONT_FAMILY[w] } : { fontWeight: fw[w] };
}

/** Hook version of fontStyle for raw <TextInput>/<RNText> styles. */
export function useFontStyle(w: keyof typeof fw = 'regular'): TextStyle {
  const ready = useFontsReady((s) => s.ready);
  return fontStyle(w, ready);
}

/** Themed text (Inter). Use `color="textSecondary"` etc. — never raw colors. */
export function Text({ size = 'md', weight = 'regular', color = 'text', align, tabular, style, ...rest }: TextProps) {
  const { c } = useTheme();
  const ready = useFontsReady((s) => s.ready);
  const big = font[size] >= font.xxl;
  return (
    <RNText
      {...rest}
      style={[
        {
          color: c[color],
          fontSize: font[size],
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
          letterSpacing: big ? -0.6 : font[size] >= font.lg ? -0.2 : 0,
        },
        fontStyle(weight, ready),
        style,
      ]}
    />
  );
}

export function Title(props: TextProps) {
  return <Text size="xl" weight="bold" {...props} />;
}

/** Section label: small, muted, uppercase. */
export function Label(props: TextProps) {
  return <Text size="xs" weight="semibold" color="textSecondary" {...props} style={[{ textTransform: 'uppercase', letterSpacing: 0.8 }, props.style]} />;
}

/** Big stat number with a small muted unit: "1,840 kcal". */
export function Stat({ value, unit, size = 'xxl', color = 'text' }: { value: string; unit?: string; size?: keyof typeof font; color?: keyof ColorTokens }) {
  return (
    <Text size={size} weight="heavy" tabular color={color} numberOfLines={1} adjustsFontSizeToFit>
      {value}
      {unit ? (
        <Text size="sm" weight="medium" color="textSecondary">
          {` ${unit}`}
        </Text>
      ) : null}
    </Text>
  );
}
