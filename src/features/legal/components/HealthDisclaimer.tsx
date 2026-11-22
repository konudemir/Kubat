import { View } from 'react-native';

import { Card, Icon, Text } from '@/components';
import { icon, spacing, useTheme } from '@/theme';
import { legalLang, lt } from '../lang';

/** "Not medical advice" card (onboarding before the plan, Profile → About). */
export function HealthDisclaimer({ bare }: { bare?: boolean } = {}) {
  const { c } = useTheme();
  const lang = legalLang();
  const content = (
    <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' }}>
      <Icon name="info" size={icon.md} color={c.textSecondary} />
      <View style={{ flex: 1, gap: spacing.xs }}>
        <Text weight="semibold">{lt(lang, 'disclaimerTitle')}</Text>
        <Text size="sm" color="textSecondary">
          {lt(lang, 'disclaimer')}
        </Text>
      </View>
    </View>
  );
  return bare ? content : <Card>{content}</Card>;
}
