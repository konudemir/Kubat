import { tk } from '@/lib/i18n';
/**
 * AI-estimated vitamins & minerals (pure, tested). Values are per item, in the
 * unit of the key's suffix. References are EU daily Nutrient Reference Values
 * (Reg. 1169/2011); sodium uses the WHO upper limit (2,000 mg) and is shown
 * as a limit, not a target. Estimates are rough — the UI says so.
 */
export const MICROS = [
  { key: 'sodium_mg', label: tk('Sodium'), unit: 'mg', ref: 2000, limit: true },
  { key: 'potassium_mg', label: tk('Potassium'), unit: 'mg', ref: 2000 },
  { key: 'calcium_mg', label: tk('Calcium'), unit: 'mg', ref: 800 },
  { key: 'iron_mg', label: tk('Iron'), unit: 'mg', ref: 14 },
  { key: 'magnesium_mg', label: tk('Magnesium'), unit: 'mg', ref: 375 },
  { key: 'zinc_mg', label: tk('Zinc'), unit: 'mg', ref: 10 },
  { key: 'vitamin_a_ug', label: tk('Vitamin A'), unit: 'µg', ref: 800 },
  { key: 'vitamin_c_mg', label: tk('Vitamin C'), unit: 'mg', ref: 80 },
  { key: 'vitamin_d_ug', label: tk('Vitamin D'), unit: 'µg', ref: 5 },
  { key: 'vitamin_b12_ug', label: tk('Vitamin B12'), unit: 'µg', ref: 2.5 },
  { key: 'folate_ug', label: tk('Folate'), unit: 'µg', ref: 200 },
] as const;

export type MicroKey = (typeof MICROS)[number]['key'];
export type Micros = Partial<Record<MicroKey, number>>;

export const MICRO_KEYS: MicroKey[] = MICROS.map((m) => m.key);

/** Upper bound per item (anything above is treated as a mistake and dropped). */
const MAX_PER_ITEM: Record<MicroKey, number> = {
  sodium_mg: 20000,
  potassium_mg: 20000,
  calcium_mg: 10000,
  iron_mg: 200,
  magnesium_mg: 5000,
  zinc_mg: 200,
  vitamin_a_ug: 30000,
  vitamin_c_mg: 5000,
  vitamin_d_ug: 1000,
  vitamin_b12_ug: 1000,
  folate_ug: 5000,
};

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(',', '.').replace(/[^\d.]/g, '')) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

/** Read micros from an AI item: a "micros" object, or the same keys on the item itself. null when none. */
export function parseMicros(item: Record<string, unknown>): Micros | null {
  const src = item.micros && typeof item.micros === 'object' && !Array.isArray(item.micros) ? (item.micros as Record<string, unknown>) : item;
  const out: Micros = {};
  for (const k of MICRO_KEYS) {
    const v = num(src[k]);
    if (v !== null && v <= MAX_PER_ITEM[k]) out[k] = v;
  }
  return Object.keys(out).length ? out : null;
}

/** Stored jsonb → Micros (unknown keys / bad values dropped). */
export function microsFromJson(j: unknown): Micros | null {
  return j && typeof j === 'object' && !Array.isArray(j) ? parseMicros({ micros: j }) : null;
}

/** Sum over items (keys missing on some items count as 0 for them); null when no item has any. */
export function sumMicros(items: readonly { micros?: Micros | null }[]): Micros | null {
  const out: Micros = {};
  let any = false;
  for (const i of items) {
    if (!i.micros) continue;
    for (const k of MICRO_KEYS) {
      const v = i.micros[k];
      if (v === undefined) continue;
      any = true;
      out[k] = Math.round(((out[k] ?? 0) + v) * 100) / 100;
    }
  }
  return any ? out : null;
}

export function scaleMicros(m: Micros | null | undefined, factor: number): Micros | null {
  if (!m) return null;
  const f = Number.isFinite(factor) && factor > 0 ? factor : 1;
  const out: Micros = {};
  for (const k of MICRO_KEYS) if (m[k] !== undefined) out[k] = Math.round((m[k] as number) * f * 100) / 100;
  return out;
}

/** Share of the daily reference (0..∞), rounded to whole percent. */
export function microPercent(key: MicroKey, value: number): number {
  const ref = MICROS.find((m) => m.key === key)?.ref ?? 0;
  return ref > 0 ? Math.round((value / ref) * 100) : 0;
}

/** "420 mg" / "1.2 µg" */
export function formatMicro(key: MicroKey, value: number): string {
  const unit = MICROS.find((m) => m.key === key)?.unit ?? '';
  const v = value >= 100 ? Math.round(value) : value >= 10 ? Math.round(value * 10) / 10 : Math.round(value * 100) / 100;
  return `${v} ${unit}`;
}
