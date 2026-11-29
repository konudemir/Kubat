import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Chip, ChipRow, Divider, Input, ListItem, Text } from '@/components';
import { t } from '@/lib/i18n';
import { groupNumber } from '@/lib/units';
import { spacing } from '@/theme';
import { entryBurn, type BurnProfile } from '../logic/calc';
import { CATEGORIES, CUSTOM_ACTIVITY, searchActivities, type Activity, type Category } from '../logic/catalog';

/** Catalog search: categories, personal "per 30 min" numbers, and "add anything" for what's missing. */
export function ActivityPicker({ profile, onPick }: { profile: BurnProfile; onPick: (a: Activity, customName?: string) => void }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Category | null>(null);
  const list = useMemo(() => searchActivities(query, (a) => t(a.name), cat), [query, cat]);
  const typed = query.trim();
  const per30 = (a: Activity) => entryBurn(profile, { key: '', activityId: a.id, minutes: 30, intensity: 'moderate' }).net;

  return (
    <View style={{ gap: spacing.md }}>
      <Input value={query} onChangeText={setQuery} placeholder={t('Search: running, tennis, gardening…')} autoCorrect={false} returnKeyType="search" accessibilityLabel={t('Search activities')} />
      <ChipRow>
        <Chip small label={t('All')} selected={cat === null} onPress={() => setCat(null)} />
        {CATEGORIES.map((c) => (
          <Chip key={c.id} small label={t(c.label)} selected={cat === c.id} onPress={() => setCat(cat === c.id ? null : c.id)} />
        ))}
      </ChipRow>
      <View>
        {typed ? (
          <>
            <ListItem icon="plus-circle" iconTone="accent" title={t('Add “{name}”', { name: typed })} subtitle={t('Not in the list? Pick how hard it felt next.')} onPress={() => onPick(CUSTOM_ACTIVITY, typed)} />
            <Divider inset />
          </>
        ) : null}
        {list.map((a, i) => (
          <View key={a.id}>
            {i > 0 ? <Divider inset /> : null}
            <ListItem icon={a.icon} title={t(a.name)} subtitle={t('≈ {kcal} kcal per 30 min for you', { kcal: groupNumber(per30(a)) })} onPress={() => onPick(a)} />
          </View>
        ))}
        {!typed ? (
          <>
            <Divider inset />
            <ListItem icon="plus-circle" title={t('Something else')} subtitle={t('Type what you did and how hard it felt')} onPress={() => onPick(CUSTOM_ACTIVITY, '')} />
          </>
        ) : list.length === 0 ? (
          <Text size="sm" color="textSecondary" style={{ paddingTop: spacing.sm }}>
            {t('No match in the catalog, but you can still add it above.')}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
