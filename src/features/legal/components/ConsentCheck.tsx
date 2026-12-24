import { View } from 'react-native';

import { Icon, Text } from '@/components';
import { haptic } from '@/lib/haptics';
import { icon as iconSize, motion, radius, spacing, useTheme } from '@/theme';
import { lt } from '../lang';
import type { LegalLang } from '../types';
import { router } from '@/lib/nav';
import { Pressable } from '@/components/Pressable';

/** One separate, unticked-by-default consent checkbox with a link to the full text. */
export function ConsentCheck({
  checked,
  onToggle,
  label,
  doc,
  required,
  lang,
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  /** Document id shown by "Read" (app/legal/[id].tsx). */
  doc: 'terms' | 'privacy' | 'health_consent';
  required: boolean;
  lang: LegalLang;
}) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }}>
      <Pressable
        onPress={() => {
          haptic.select();
          onToggle();
        }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={label}
        hitSlop={8}
        style={({ pressed }) => ({ flexDirection: 'row', gap: spacing.md, flex: 1, opacity: pressed ? motion.pressedOpacity : 1 })}>
        <View
          style={{
            width: iconSize.md + spacing.xs,
            height: iconSize.md + spacing.xs,
            borderRadius: radius.sm / 2,
            borderWidth: 2,
            borderColor: checked ? c.accent : c.textMuted,
            backgroundColor: checked ? c.accent : c.transparent,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 1,
          }}>
          {checked ? <Icon name="check" size={iconSize.sm} color={c.onAccent} strokeWidth={3} /> : null}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text size="sm">{label}</Text>
          <Text size="xs" color={required ? 'textSecondary' : 'textMuted'}>
            {lt(lang, required ? 'required' : 'optional')}
          </Text>
        </View>
      </Pressable>
      <Pressable onPress={() => router.push({ pathname: '/legal/[id]', params: { id: doc } })} hitSlop={8} accessibilityRole="link">
        <Text size="sm" weight="semibold" color="accent">
          {lt(lang, 'read')}
        </Text>
      </Pressable>
    </View>
  );
}
