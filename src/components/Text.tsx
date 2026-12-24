import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

import { guardPress } from '@/lib/navGuard';
import { FONT_FAMILY, useFontsReady } from '@/theme/fonts';
import { font, leading, maxFontScale, tracking, useTheme, weight as fw, type ColorTokens } from '@/theme';

export type TextProps = RNTextProps & {
  size?: keyof typeof font;
  weight?: keyof typeof fw;
  color?: keyof ColorTokens;
  align?: TextStyle['textAlign'];
  /** Kept for compatibility — every Text already uses tabular figures. */
  tabular?: boolean;
};

/** Font style for a weight: Inter family when loaded, else system font + fontWeight. */
export function fontStyle(w: keyof typeof fw, ready: boolean): TextStyle {
  return ready ? { fontFamily: FONT_FAMILY[w] } : { fontWeight: fw[w] };
}

/** Hook version of fontStyle for raw <TextInput>/<RNText> styles (adds tabular figures). */
export function useFontStyle(w: keyof typeof fw = 'regular'): TextStyle {
  const ready = useFontsReady((s) => s.ready);
  return { ...fontStyle(w, ready), fontVariant: ['tabular-nums'] };
}

/**
 * Themed text (Inter, tabular figures so numbers never jump).
 * Sizes come from the 6-step type scale; the system font scale is capped per
 * size (`maxFontScale`) so big numbers and dense rows don't truncate.
 */
export function Text({ size = 'md', weight = 'regular', color = 'text', align, tabular: _t, style, maxFontSizeMultiplier, onPress, ...rest }: TextProps) {
  const { c } = useTheme();
  const ready = useFontsReady((s) => s.ready);
  return (
    <RNText
      maxFontSizeMultiplier={maxFontSizeMultiplier ?? maxFontScale[size]}
      {...rest}
      onPress={guardPress(onPress)}
      style={[
        {
          color: c[color],
          fontSize: font[size],
          lineHeight: leading[size],
          textAlign: align,
          fontVariant: ['tabular-nums'],
          letterSpacing: tracking[size],
        },
        fontStyle(weight, ready),
        style,
      ]}
    />
  );
}

export function Title(props: TextProps) {
  return <Text size="lg" weight="semibold" {...props} />;
}

/** Small muted label above a value or a group ("Protein", "This week"). */
export function Label(props: TextProps) {
  return <Text size="xs" weight="medium" color="textSecondary" {...props} />;
}

/** Column header in data tables (SET · PREVIOUS · KG …). */
export function Caps(props: TextProps) {
  return <Text size="xs" weight="semibold" color="textMuted" {...props} style={[{ textTransform: 'uppercase', letterSpacing: tracking.xs * 6 }, props.style]} />;
}

const UNIT_SIZE: Record<keyof typeof font, keyof typeof font> = { xs: 'xs', sm: 'xs', md: 'xs', lg: 'sm', xl: 'md', display: 'lg' };

/**
 * A number with a smaller, muted unit: "82.4 kg", "1,840 kcal".
 * The unit sits on the same baseline at roughly half the size.
 */
export function Num({
  value,
  unit,
  size = 'xl',
  weight,
  color = 'text',
  unitColor = 'textSecondary',
  prefix,
  align,
  numberOfLines = 1,
}: {
  value: string;
  unit?: string;
  size?: keyof typeof font;
  weight?: keyof typeof fw;
  color?: keyof ColorTokens;
  unitColor?: keyof ColorTokens;
  prefix?: string;
  align?: TextStyle['textAlign'];
  numberOfLines?: number;
}) {
  return (
    <Text size={size} weight={weight ?? (size === 'xl' || size === 'display' ? 'bold' : 'semibold')} color={color} align={align} numberOfLines={numberOfLines} adjustsFontSizeToFit={numberOfLines === 1} minimumFontScale={0.7}>
      {prefix ? (
        <Text size={UNIT_SIZE[size]} weight="medium" color={unitColor}>
          {prefix}
        </Text>
      ) : null}
      {value}
      {unit ? (
        <Text size={UNIT_SIZE[size]} weight="medium" color={unitColor}>
          {` ${unit}`}
        </Text>
      ) : null}
    </Text>
  );
}

/** Back-compat alias: big stat number with a small muted unit. */
export function Stat({ value, unit, size = 'xl', color = 'text' }: { value: string; unit?: string; size?: keyof typeof font; color?: keyof ColorTokens }) {
  return <Num value={value} unit={unit} size={size} color={color} />;
}
