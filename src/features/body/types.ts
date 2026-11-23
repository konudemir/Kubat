import { type IconName } from '@/components/Icon';
import { t } from '@/lib/i18n';

/** Measurement columns of body_measurements (metric: cm, % for body fat). */
export type MeasureKey = 'waist_cm' | 'chest_cm' | 'hips_cm' | 'arms_cm' | 'thighs_cm' | 'neck_cm' | 'body_fat_pct';

export const MEASURES: { key: MeasureKey; label: string; kind: 'length' | 'percent'; icon: IconName }[] = [
  { key: 'waist_cm', get label() { return t('Waist'); }, kind: 'length', icon: 'circle' },
  { key: 'chest_cm', get label() { return t('Chest'); }, kind: 'length', icon: 'shirt' },
  { key: 'hips_cm', get label() { return t('Hips'); }, kind: 'length', icon: 'body' },
  { key: 'arms_cm', get label() { return t('Arms'); }, kind: 'length', icon: 'dumbbell' },
  { key: 'thighs_cm', get label() { return t('Thighs'); }, kind: 'length', icon: 'footprints' },
  { key: 'neck_cm', get label() { return t('Neck'); }, kind: 'length', icon: 'user' },
  { key: 'body_fat_pct', get label() { return t('Body fat'); }, kind: 'percent', icon: 'droplet' },
];

export function measureInfo(key: string) {
  return MEASURES.find((m) => m.key === key) ?? null;
}
