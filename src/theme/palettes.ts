/**
 * TEMPORARY — palette preview (2026-11-21). Ten candidate palettes the owner
 * tries on the phone (Profile → Preferences → Palettes) to pick one light and
 * one dark. Delete this file, `settings.paletteId`, `app/palettes.tsx` and the
 * Preferences row once the winners are copied into tokens.ts.
 *
 * Every palette fills the full ColorTokens contract (same roles as
 * "Oat & Violet") and passes the same contrast test.
 */
import type { ColorTokens } from './tokens';

export type PaletteMode = 'light' | 'dark';
export type Palette = { id: string; name: string; mode: PaletteMode; idea: string; colors: ColorTokens };

/* ── tiny color helpers (pure) ─────────────────────────────────────────── */
const hex = (n: number) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** Mix `a` toward `b` by t (0..1). */
export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = rgb(a);
  const [r2, g2, b2] = rgb(b);
  return `#${hex(r1 + (r2 - r1) * t)}${hex(g1 + (g2 - g1) * t)}${hex(b1 + (b2 - b1) * t)}`.toUpperCase();
}

type Seed = {
  mode: PaletteMode;
  bg: string;
  surface: string;
  raised: string;
  text: string;
  text2: string;
  muted: string;
  accent: string;
  onAccent: string;
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  water: string;
  workouts: string;
  success: string;
  warning: string;
  danger: string;
  /** Optional overrides. */
  tabBar?: string;
  control?: string;
};

/** Build full tokens from a seed: tints, borders and tab bar are derived the same way for every palette. */
function build(s: Seed): ColorTokens {
  const light = s.mode === 'light';
  const tint = (c: string) => mix(s.surface, c, light ? 0.12 : 0.2);
  return {
    bg: s.bg,
    surface: s.surface,
    surfaceRaised: s.raised,
    border: mix(s.raised, s.text, light ? 0.08 : 0.08),
    control: s.control ?? (light ? '#FFFFFF' : mix(s.raised, s.text, 0.12)),
    text: s.text,
    textSecondary: s.text2,
    textMuted: s.muted,
    accent: s.accent,
    accentPressed: mix(s.accent, light ? '#000000' : '#FFFFFF', 0.14),
    accentSoft: tint(s.accent),
    onAccent: s.onAccent,
    success: s.success,
    successSoft: tint(s.success),
    warning: s.warning,
    danger: s.danger,
    dangerSoft: tint(s.danger),
    calories: s.calories,
    protein: s.protein,
    carbs: s.carbs,
    fat: s.fat,
    water: s.water,
    workouts: s.workouts,
    caloriesSoft: tint(s.calories),
    waterSoft: tint(s.water),
    workoutsSoft: tint(s.workouts),
    routeLine: s.workouts,
    tabBar: s.tabBar ?? (light ? s.surface : mix(s.surface, s.text, 0.05)),
    tabActive: s.text,
    tabInactive: s.muted,
    overlay: light ? 'rgba(15, 15, 20, 0.36)' : 'rgba(0, 0, 0, 0.62)',
    transparent: 'transparent',
    white: '#FFFFFF',
    black: '#000000',
  };
}

export const PALETTES: Palette[] = [
  /* ── Light ─────────────────────────────────────────────────────────── */
  {
    id: 'coral-reef',
    name: 'Coral Reef',
    mode: 'light',
    idea: 'Sun-warmed sand, a living coral accent, deep-sea teal and indigo. Energetic but friendly.',
    colors: build({
      mode: 'light',
      bg: '#F5ECE3',
      surface: '#FFFBF7',
      raised: '#F3E9DF',
      text: '#1F1512',
      text2: '#5E4D47',
      muted: '#86736C',
      accent: '#CC3920',
      onAccent: '#FFFFFF',
      calories: '#CC3920',
      protein: '#B02F68',
      carbs: '#9A6C00',
      fat: '#0B8288',
      water: '#1F6BC2',
      workouts: '#4B4CD0',
      success: '#1A7A45',
      warning: '#9C5A00',
      danger: '#C42B2B',
    }),
  },
  {
    id: 'nordic-frost',
    name: 'Nordic Frost',
    mode: 'light',
    idea: 'Cool fog greys, crisp white cards and an electric cobalt. Clean Scandinavian precision.',
    colors: build({
      mode: 'light',
      bg: '#EBEFF4',
      surface: '#FFFFFF',
      raised: '#EEF2F7',
      text: '#0F1726',
      text2: '#4B5568',
      muted: '#6E788A',
      accent: '#2453E6',
      onAccent: '#FFFFFF',
      calories: '#2453E6',
      protein: '#C93366',
      carbs: '#A06600',
      fat: '#7448D4',
      water: '#0A7FA3',
      workouts: '#D14E14',
      success: '#16794A',
      warning: '#A35500',
      danger: '#C42D3A',
    }),
  },
  {
    id: 'matcha',
    name: 'Matcha',
    mode: 'light',
    idea: 'Soft sage paper and a calm pine green, with terracotta and plum as warm counterpoints.',
    colors: build({
      mode: 'light',
      bg: '#E9EDE3',
      surface: '#FBFCF7',
      raised: '#EEF1E8',
      text: '#14201A',
      text2: '#4A584F',
      muted: '#6B7A70',
      accent: '#1C6B4C',
      onAccent: '#FFFFFF',
      calories: '#1C6B4C',
      protein: '#BA4529',
      carbs: '#966D00',
      fat: '#8447AE',
      water: '#2264BE',
      workouts: '#C93D63',
      success: '#2E7A1F',
      warning: '#9E5500',
      danger: '#BF2E2E',
    }),
  },
  {
    id: 'peach-plum',
    name: 'Peach & Plum',
    mode: 'light',
    idea: 'A soft peach glow with a rich plum accent. Warm, confident and a little luxurious.',
    colors: build({
      mode: 'light',
      bg: '#F8E9E1',
      surface: '#FFF9F6',
      raised: '#F7E8E0',
      text: '#241320',
      text2: '#5E4757',
      muted: '#87707F',
      accent: '#7F2A72',
      onAccent: '#FFFFFF',
      calories: '#7F2A72',
      protein: '#CC3A55',
      carbs: '#966800',
      fat: '#0F8380',
      water: '#2A68C6',
      workouts: '#D2561A',
      success: '#1B7A48',
      warning: '#9E5400',
      danger: '#C42E3A',
    }),
  },
  {
    id: 'citrus-pop',
    name: 'Citrus Pop',
    mode: 'light',
    idea: 'Lemon-tinted paper and a juicy tangerine with ink-black text on it. Playful, sporty, loud in a good way.',
    colors: build({
      mode: 'light',
      bg: '#F7F3DF',
      surface: '#FFFEF6',
      raised: '#F4F0DC',
      text: '#191913',
      text2: '#545341',
      muted: '#767461',
      accent: '#E0600E',
      onAccent: '#1A1206',
      calories: '#D85A0B',
      protein: '#C42C66',
      carbs: '#7D6A00',
      fat: '#6447C8',
      water: '#1C6EBE',
      workouts: '#0E7F57',
      success: '#227A2E',
      warning: '#9A5300',
      danger: '#C02A2A',
    }),
  },
  {
    id: 'ink-mint',
    name: 'Ink & Mint',
    mode: 'light',
    idea: 'Swiss-minimal: near-white paper, pure ink buttons, and vivid mint for your numbers. Like a premium tool.',
    colors: build({
      mode: 'light',
      bg: '#F1F2EF',
      surface: '#FFFFFF',
      raised: '#F2F3F0',
      text: '#0D0E11',
      text2: '#4C4F57',
      muted: '#6D7079',
      accent: '#121318',
      onAccent: '#FFFFFF',
      calories: '#0A8C68',
      protein: '#D63A62',
      carbs: '#A26800',
      fat: '#6A4FDB',
      water: '#1E6FD0',
      workouts: '#D9520A',
      success: '#14794A',
      warning: '#9F5500',
      danger: '#C62D35',
    }),
  },
  {
    id: 'desert-clay',
    name: 'Desert Clay',
    mode: 'light',
    idea: 'Sun-baked clay and terracotta, desert teal and twilight indigo. Earthy and grounded.',
    colors: build({
      mode: 'light',
      bg: '#F1E6DA',
      surface: '#FFFAF4',
      raised: '#F2E7DB',
      text: '#22160E',
      text2: '#5C4A3D',
      muted: '#836F62',
      accent: '#B0431F',
      onAccent: '#FFFFFF',
      calories: '#B0431F',
      protein: '#A4305F',
      carbs: '#8C6700',
      fat: '#22777A',
      water: '#2C63AC',
      workouts: '#5148C4',
      success: '#2B7136',
      warning: '#965000',
      danger: '#BD2B28',
    }),
  },

  /* ── Dark ──────────────────────────────────────────────────────────── */
  {
    id: 'midnight-lime',
    name: 'Midnight Lime',
    mode: 'dark',
    idea: 'Near-black with an electric lime that glows like stadium lights. Bold and athletic.',
    colors: build({
      mode: 'dark',
      bg: '#0D100E',
      surface: '#161A17',
      raised: '#20251F',
      text: '#F2F5EE',
      text2: '#A9B0A6',
      muted: '#7E867C',
      accent: '#C5F23A',
      onAccent: '#121806',
      calories: '#C5F23A',
      protein: '#FF6FA3',
      carbs: '#FFC145',
      fat: '#4ECFD6',
      water: '#5EA8FF',
      workouts: '#FF8A4C',
      success: '#4CD388',
      warning: '#FFB347',
      danger: '#FF6B6B',
    }),
  },
  {
    id: 'deep-ocean',
    name: 'Deep Ocean',
    mode: 'dark',
    idea: 'Deep sea navy with bioluminescent aqua. Calm, cool and focused, made for late workouts.',
    colors: build({
      mode: 'dark',
      bg: '#08141D',
      surface: '#0F1F2B',
      raised: '#172A38',
      text: '#EEF5F8',
      text2: '#A1B3BE',
      muted: '#768A97',
      accent: '#3FDCCF',
      onAccent: '#032421',
      calories: '#3FDCCF',
      protein: '#FF7CA9',
      carbs: '#F5BA49',
      fat: '#AA8DFF',
      water: '#67AAFF',
      workouts: '#FF865A',
      success: '#4ED18F',
      warning: '#F7B04F',
      danger: '#FF6F6F',
    }),
  },
  {
    id: 'ember-night',
    name: 'Ember Night',
    mode: 'dark',
    idea: 'Warm charcoal and glowing amber, like a fire in a dark room. Cozy but intense.',
    colors: build({
      mode: 'dark',
      bg: '#15110E',
      surface: '#1F1915',
      raised: '#2A221D',
      text: '#F7F1EB',
      text2: '#B5A89D',
      muted: '#8A7D73',
      accent: '#FF9F43',
      onAccent: '#271503',
      calories: '#FF9F43',
      protein: '#FF6F91',
      carbs: '#E9CB52',
      fat: '#4CC9C0',
      water: '#6AAEFF',
      workouts: '#B58CFF',
      success: '#5CCB86',
      warning: '#F2C14B',
      danger: '#FF6D63',
    }),
  },
];

export function paletteById(id: string | null | undefined): Palette | null {
  return PALETTES.find((p) => p.id === id) ?? null;
}
