import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { font, useTheme, weight as fw, type ColorTokens } from '@/theme';

export type TextProps = RNTextProps & {
  size?: keyof typeof font;
  weight?: keyof typeof fw;
  color?: keyof ColorTokens;
  align?: TextStyle['textAlign'];
  tabular?: boolean;
};

/** Themed text. Use `color="textSecondary"` etc. — never raw colors. */
export function Text({ size = 'md', weight = 'regular', color = 'text', align, tabular, style, ...rest }: TextProps) {
  const { c } = useTheme();
  return (
    <RNText
      {...rest}
      style={[
        {
          color: c[color],
          fontSize: font[size],
          fontWeight: fw[weight],
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
        },
        style,
      ]}
    />
  );
}

export function Title(props: TextProps) {
  return <Text size="xl" weight="bold" {...props} />;
}

export function Label(props: TextProps) {
  return <Text size="xs" weight="semibold" color="textSecondary" {...props} style={[{ textTransform: 'uppercase', letterSpacing: 0.6 }, props.style]} />;
}
