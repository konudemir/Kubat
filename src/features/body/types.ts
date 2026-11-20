import type { Ionicons } from '@expo/vector-icons';

/** Measurement columns of body_measurements (metric: cm, % for body fat). */
export type MeasureKey = 'waist_cm' | 'chest_cm' | 'hips_cm' | 'arms_cm' | 'thighs_cm' | 'neck_cm' | 'body_fat_pct';

export const MEASURES: { key: MeasureKey; label: string; kind: 'length' | 'percent'; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'waist_cm', label: 'Waist', kind: 'length', icon: 'ellipse-outline' },
  { key: 'chest_cm', label: 'Chest', kind: 'length', icon: 'shirt-outline' },
  { key: 'hips_cm', label: 'Hips', kind: 'length', icon: 'body-outline' },
  { key: 'arms_cm', label: 'Arms', kind: 'length', icon: 'barbell-outline' },
  { key: 'thighs_cm', label: 'Thighs', kind: 'length', icon: 'walk-outline' },
  { key: 'neck_cm', label: 'Neck', kind: 'length', icon: 'person-outline' },
  { key: 'body_fat_pct', label: 'Body fat', kind: 'percent', icon: 'water-outline' },
];

export function measureInfo(key: string) {
  return MEASURES.find((m) => m.key === key) ?? null;
}
