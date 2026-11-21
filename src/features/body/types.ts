import { type IconName } from '@/components/Icon';

/** Measurement columns of body_measurements (metric: cm, % for body fat). */
export type MeasureKey = 'waist_cm' | 'chest_cm' | 'hips_cm' | 'arms_cm' | 'thighs_cm' | 'neck_cm' | 'body_fat_pct';

export const MEASURES: { key: MeasureKey; label: string; kind: 'length' | 'percent'; icon: IconName }[] = [
  { key: 'waist_cm', label: 'Waist', kind: 'length', icon: 'circle' },
  { key: 'chest_cm', label: 'Chest', kind: 'length', icon: 'shirt' },
  { key: 'hips_cm', label: 'Hips', kind: 'length', icon: 'body' },
  { key: 'arms_cm', label: 'Arms', kind: 'length', icon: 'dumbbell' },
  { key: 'thighs_cm', label: 'Thighs', kind: 'length', icon: 'footprints' },
  { key: 'neck_cm', label: 'Neck', kind: 'length', icon: 'user' },
  { key: 'body_fat_pct', label: 'Body fat', kind: 'percent', icon: 'droplet' },
];

export function measureInfo(key: string) {
  return MEASURES.find((m) => m.key === key) ?? null;
}
