import { View } from 'react-native';

import { Avatar, Icon, Text } from '@/components';
import { icon, motion, radius, spacing, useTheme } from '@/theme';
import { t } from '@/lib/i18n';
import { Pressable } from '@/components/Pressable';

type Props = { name: string; email: string; memberSince: string; initials: string; onEditName: () => void; premium?: boolean };

/** Identity block: avatar, name (tap to edit), e-mail, member since, Premium badge. No gradients, no glow. */
export function ProfileHero({ name, email, memberSince, initials, onEditName, premium }: Props) {
  return (
    <View style={{ alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.lg }}>
      <Avatar initials={initials} size={72} />
      <Pressable
        onPress={onEditName}
        hitSlop={spacing.sm}
        accessibilityRole="button"
        accessibilityLabel={t('Edit name')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm, maxWidth: '90%', opacity: pressed ? motion.pressedOpacity : 1 })}>
        <Text size="xl" weight="semibold" numberOfLines={2} align="center" style={{ flexShrink: 1 }}>
          {name || t('Add your name')}
        </Text>
        <Icon name="pencil" size={icon.sm} tone="textSecondary" />
      </Pressable>
      <Text size="sm" color="textSecondary" numberOfLines={1}>
        {email}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        {premium ? <PremiumBadge /> : null}
        {memberSince ? (
          <Text size="xs" color="textMuted">
            {t('Member since {date}', { date: memberSince })}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** Small "Premium" pill (profiles.is_premium). */
export function PremiumBadge() {
  const { c } = useTheme();
  return (
    <View style={{ paddingHorizontal: spacing.sm, paddingVertical: spacing.xs / 2, borderRadius: radius.pill, backgroundColor: c.accentSoft }}>
      <Text size="xs" weight="semibold" color="accent">
        Premium
      </Text>
    </View>
  );
}
