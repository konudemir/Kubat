/**
 * Ingredient amounts (pure, tested). An amount stays a short text ("2 slices (40 g)",
 * "1 tbsp", "150 g", "1,5 yemek kaşığı") — this module reads it as a number + unit
 * (+ an optional weight/volume in brackets), converts between units, picks a
 * sensible +/− step and writes the text back.
 */
import { trimNumber } from '@/lib/units';

export type Dim = 'mass' | 'volume';
type UnitDef = { key: string; dim: Dim; factor: number; en: [string, string]; tr: string; aliases: string[] };

/** Measured units: `factor` = grams (mass) or ml (volume) in one unit. */
const UNITS: UnitDef[] = [
  { key: 'g', dim: 'mass', factor: 1, en: ['g', 'g'], tr: 'g', aliases: ['g', 'gr', 'grs', 'gram', 'grams', 'gramme', 'grammes', 'gramm'] },
  { key: 'kg', dim: 'mass', factor: 1000, en: ['kg', 'kg'], tr: 'kg', aliases: ['kg', 'kgs', 'kilo', 'kilos', 'kilogram', 'kilograms'] },
  { key: 'oz', dim: 'mass', factor: 28.35, en: ['oz', 'oz'], tr: 'oz', aliases: ['oz', 'ounce', 'ounces'] },
  { key: 'lb', dim: 'mass', factor: 453.6, en: ['lb', 'lb'], tr: 'lb', aliases: ['lb', 'lbs', 'pound', 'pounds'] },
  { key: 'ml', dim: 'volume', factor: 1, en: ['ml', 'ml'], tr: 'ml', aliases: ['ml', 'mls', 'milliliter', 'milliliters', 'millilitre', 'millilitres', 'cc'] },
  { key: 'l', dim: 'volume', factor: 1000, en: ['l', 'l'], tr: 'l', aliases: ['l', 'lt', 'liter', 'liters', 'litre', 'litres', 'litre'] },
  { key: 'floz', dim: 'volume', factor: 29.57, en: ['fl oz', 'fl oz'], tr: 'fl oz', aliases: ['fl oz', 'floz', 'fl. oz', 'fluid ounce', 'fluid ounces'] },
  { key: 'tsp', dim: 'volume', factor: 5, en: ['tsp', 'tsp'], tr: 'çay kaşığı', aliases: ['tsp', 'tsps', 'teaspoon', 'teaspoons', 'çay kaşığı', 'çk'] },
  { key: 'dsp', dim: 'volume', factor: 10, en: ['dessert spoon', 'dessert spoons'], tr: 'tatlı kaşığı', aliases: ['dessert spoon', 'dessert spoons', 'dessertspoon', 'dessertspoons', 'dsp', 'tatlı kaşığı', 'tk'] },
  { key: 'tbsp', dim: 'volume', factor: 15, en: ['tbsp', 'tbsp'], tr: 'yemek kaşığı', aliases: ['tbsp', 'tbsps', 'tbs', 'tablespoon', 'tablespoons', 'yemek kaşığı', 'yk'] },
  { key: 'cup', dim: 'volume', factor: 240, en: ['cup', 'cups'], tr: 'kupa', aliases: ['cup', 'cups', 'kupa'] },
  { key: 'glass', dim: 'volume', factor: 200, en: ['glass', 'glasses'], tr: 'su bardağı', aliases: ['su bardağı', 'glass', 'glasses', 'bardak'] },
  { key: 'teaglass', dim: 'volume', factor: 100, en: ['tea glass', 'tea glasses'], tr: 'çay bardağı', aliases: ['çay bardağı', 'tea glass', 'tea glasses'] },
];
const BY_KEY = new Map(UNITS.map((u) => [u.key, u]));
/** Aliases, longest first, so "fl oz" wins over "oz" and "yemek kaşığı" over anything shorter. */
const ALIASES = UNITS.flatMap((u) => u.aliases.map((a) => [a, u.key] as const)).sort((a, b) => b[0].length - a[0].length);

/** English count words that change with the number ("1 slice" / "2 slices"); key = singular. */
const COUNT: [string, string][] = [
  ['slice', 'slices'], ['piece', 'pieces'], ['egg', 'eggs'], ['scoop', 'scoops'], ['serving', 'servings'], ['portion', 'portions'],
  ['can', 'cans'], ['bottle', 'bottles'], ['bar', 'bars'], ['handful', 'handfuls'], ['clove', 'cloves'], ['bowl', 'bowls'],
  ['plate', 'plates'], ['pack', 'packs'], ['packet', 'packets'], ['cookie', 'cookies'], ['biscuit', 'biscuits'], ['cracker', 'crackers'],
  ['tortilla', 'tortillas'], ['wrap', 'wraps'], ['fillet', 'fillets'], ['breast', 'breasts'], ['thigh', 'thighs'], ['banana', 'bananas'],
  ['apple', 'apples'], ['date', 'dates'], ['sandwich', 'sandwiches'], ['patty', 'patties'], ['potato', 'potatoes'], ['tomato', 'tomatoes'],
  ['leaf', 'leaves'], ['stick', 'sticks'], ['cube', 'cubes'], ['sachet', 'sachets'], ['spoon', 'spoons'], ['pinch', 'pinches'],
  ['dash', 'dashes'], ['drop', 'drops'], ['strip', 'strips'], ['rasher', 'rashers'], ['link', 'links'], ['wedge', 'wedges'],
];
const COUNT_BY_WORD = new Map(COUNT.flatMap(([s, p]) => [[s, s], [p, s]] as const));

export type Qty = {
  value: number;
  /** Unit text after the number, without the bracketed equivalent ("slices of bread"). */
  unit: string;
  /** Normalized unit ("g", "tbsp", "slice", or the lower-cased text). '' = no unit. */
  key: string;
  /** Measured units only. */
  dim: Dim | null;
  /** "(40 g)" / "(240 ml)": the same amount in a measured unit. */
  eq: { value: number; key: string } | null;
};

const VULGAR: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };
const NUM = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?\s*[½¼¾⅓⅔⅛]?|[½¼¾⅓⅔⅛])`;

/** "1 1/2" → 1.5, "1½" → 1.5, "2,5" → 2.5. */
export function readNumber(s: string): number | null {
  const t = s.trim();
  let m = /^(\d+)\s+(\d+)\/(\d+)$/.exec(t);
  if (m) return Number(m[3]) ? Number(m[1]) + Number(m[2]) / Number(m[3]) : null;
  m = /^(\d+)\/(\d+)$/.exec(t);
  if (m) return Number(m[2]) ? Number(m[1]) / Number(m[2]) : null;
  m = /^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔⅛])?$/.exec(t);
  if (!m || (!m[1] && !m[2])) return null;
  const n = (m[1] ? Number(m[1].replace(',', '.')) : 0) + (m[2] ? VULGAR[m[2]] : 0);
  return Number.isFinite(n) ? n : null;
}

/** Measured unit key for a text ("tablespoons" → tbsp), or null. */
export function measuredKey(text: string): string | null {
  const s = text.trim().toLowerCase().replace(/\.$/, '');
  for (const [a, k] of ALIASES) if (s === a) return k;
  return null;
}

/** Unit key of a unit text: measured unit, count word (singular) or the first word lower-cased. */
function unitKey(text: string): string {
  const s = text.trim().toLowerCase();
  if (!s) return '';
  for (const [a, k] of ALIASES) if (s === a || s.startsWith(`${a} `)) return k;
  const first = s.split(/\s+/)[0].replace(/[.,;:]$/, '');
  return COUNT_BY_WORD.get(first) ?? (first.length > 3 && first.endsWith('s') ? first.slice(0, -1) : first);
}

/**
 * Parse an amount: "150 g", "2 slices (40 g)", "1 tbsp (~14 g)", "½ avocado", "1 1/2 cups",
 * "1.5 × 150 g" (old saved-meal portions). Null without a leading number above 0.
 */
export function parseQty(input: string): Qty | null {
  let s = (input ?? '').trim();
  if (!s) return null;
  let mult = 1;
  const times = new RegExp(String.raw`^(${NUM})\s*[×x*]\s*(?=\d|[½¼¾⅓⅔⅛])`).exec(s);
  if (times) {
    mult = readNumber(times[1]) ?? 1;
    s = s.slice(times[0].length);
  }
  const m = new RegExp(String.raw`^(${NUM})\s*(.*)$`, 's').exec(s);
  if (!m) return null;
  const n = readNumber(m[1]);
  if (n === null || !(n * mult > 0)) return null;
  let rest = m[2].trim();
  let eq: Qty['eq'] = null;
  const br = /\(\s*(?:~|≈|about|approx\.?|ca\.?|yaklaşık|yakl\.)?\s*(\d+(?:[.,]\d+)?)\s*([a-zA-Z. ]+?)\s*\)/.exec(rest);
  if (br) {
    const k = measuredKey(br[2]);
    const v = Number(br[1].replace(',', '.'));
    if (k && v > 0) {
      eq = { value: v * mult, key: k };
      rest = (rest.slice(0, br.index) + rest.slice(br.index + br[0].length)).replace(/\s+/g, ' ').trim();
    }
  }
  const key = unitKey(rest);
  const def = BY_KEY.get(key);
  // "150 g (5.3 oz)": keep the bracket only when it says something new.
  if (def && eq && BY_KEY.get(eq.key)?.dim === def.dim) eq = null;
  return { value: n * mult, unit: rest, key, dim: def?.dim ?? null, eq };
}

/** How much of `dim` (in g or ml) one `q` amount is, or null. */
function magnitude(q: Qty, dim: Dim): number | null {
  const def = BY_KEY.get(q.key);
  if (def?.dim === dim) return q.value * def.factor;
  const e = q.eq ? BY_KEY.get(q.eq.key) : undefined;
  if (q.eq && e?.dim === dim) return q.eq.value * e.factor;
  return null;
}

/** Two unit keys mean the same unit ("slice"/"slices" already share a key). */
const sameKey = (a: string, b: string) => a === b;

/**
 * Ratio between two amounts ("150 g" → "300 g" = 2; "1 tbsp" → "15 ml" = 1;
 * "2 slices (40 g)" → "60 g" = 1.5), or null when they can't be compared.
 */
export function qtyRatio(from: Qty | null, to: Qty | null): number | null {
  if (!from || !to) return null;
  if (sameKey(from.key, to.key)) return to.value / from.value;
  for (const dim of ['mass', 'volume'] as const) {
    const a = magnitude(from, dim);
    const b = magnitude(to, dim);
    if (a && b) return b / a;
  }
  return null;
}

/** How many `key` units one unit of `base` is (null = no conversion known). */
function perBaseUnit(base: Qty, key: string): number | null {
  if (sameKey(base.key, key)) return 1;
  const target = BY_KEY.get(key);
  if (!target) return null;
  const m = magnitude(base, target.dim);
  return m === null ? null : m / base.value / target.factor;
}

/** Value of `base × ratio` expressed in `key` units, or null. */
export function valueIn(base: Qty, ratio: number, key: string): number | null {
  const per = perBaseUnit(base, key);
  return per === null ? null : base.value * per * ratio;
}

/** Ratio to `base` of `value` `key` units, or null. */
export function ratioFor(base: Qty, key: string, value: number): number | null {
  const one = valueIn(base, 1, key);
  return one ? value / one : null;
}

export type UnitOption = { key: string; label: string };

/**
 * Units an ingredient can be shown in: its own unit first, then the measured units
 * it converts to (its own kind, or the kind of its bracketed weight/volume).
 */
export function unitOptions(base: Qty, lang: 'en' | 'tr', imperial = false): UnitOption[] {
  const out: UnitOption[] = [];
  const add = (key: string, label: string) => {
    if (!out.some((o) => o.key === key)) out.push({ key, label });
  };
  add(base.key, BY_KEY.has(base.key) ? unitLabel(base.key, 2, lang) : base.unit.split(/\s+/)[0] || base.key);
  const dims = new Set<Dim>();
  if (base.dim) dims.add(base.dim);
  const e = base.eq ? BY_KEY.get(base.eq.key) : undefined;
  if (e) dims.add(e.dim);
  if (dims.has('mass')) for (const k of imperial ? ['g', 'oz'] : ['g']) add(k, unitLabel(k, 2, lang));
  if (dims.has('volume')) for (const k of ['ml', 'tsp', 'tbsp', lang === 'tr' ? 'glass' : 'cup', ...(imperial ? ['floz'] : [])]) add(k, unitLabel(k, 2, lang));
  return out;
}

/** Display name of a measured unit for a value ("cup" / "cups", "yemek kaşığı"). */
export function unitLabel(key: string, value: number, lang: 'en' | 'tr'): string {
  const def = BY_KEY.get(key);
  if (!def) return key;
  if (lang === 'tr') return def.tr;
  return value === 1 ? def.en[0] : def.en[1];
}

/** Match the count word to the number: "slice" ↔ "slices", "large egg" ↔ "large eggs" (English words, first two only). */
function fitCountWord(unit: string, value: number): string {
  const words = unit.split(' ');
  for (let i = 0; i < Math.min(2, words.length); i++) {
    const w = words[i];
    const pair = COUNT.find(([s, p]) => s === w.toLowerCase() || p === w.toLowerCase());
    if (!pair) continue;
    const word = value === 1 ? pair[0] : pair[1];
    words[i] = w[0] !== w[0].toLowerCase() ? word[0].toUpperCase() + word.slice(1) : word;
    return words.join(' ');
  }
  return unit;
}

/** Round an amount to what people write: whole grams/ml from 10 up, otherwise 2 decimals. */
export function roundQty(value: number, key: string): number {
  const fine = key === 'g' || key === 'ml' ? (value >= 10 ? 1 : 10) : 100;
  return Math.round(value * fine) / fine;
}

/** Round a converted amount: whole grams/ml from 10 up, 1 decimal from 1 up, else 2. */
export function roundConverted(value: number, key: string): number {
  if ((key === 'g' || key === 'ml') && value >= 10) return Math.round(value);
  return value >= 1 ? Math.round(value * 10) / 10 : Math.round(value * 100) / 100;
}

/** Number as written in an amount (app language decimal separator). */
const numText = (n: number) => trimNumber(n, 2);

/**
 * Amount text for `value` in `key`. In the base's own unit the base wording is kept
 * ("3 slices of bread (60 g)", bracket scaled by `ratio`); other units are plain ("60 g").
 */
export function formatQty(base: Qty, key: string, value: number, ratio: number, lang: 'en' | 'tr'): string {
  const v = roundQty(value, key);
  if (sameKey(base.key, key)) {
    const unit = lang === 'en' ? fitCountWord(base.unit, v) : base.unit;
    const eq = base.eq ? ` (${numText(roundQty(base.eq.value * ratio, base.eq.key))} ${unitLabel(base.eq.key, 2, lang)})` : '';
    return `${numText(v)}${unit ? ` ${unit}` : ''}${eq}`;
  }
  return `${numText(v)} ${unitLabel(key, v, lang)}`;
}

/** +/− step for a unit at a value: grams by 5/10/25/50, spoons by ½, pieces by 1 (½ below 1). */
export function stepFor(key: string, value: number): number {
  if (key === 'g' || key === 'ml') return value < 50 ? 5 : value < 200 ? 10 : value < 500 ? 25 : 50;
  if (key === 'kg' || key === 'l') return 0.1;
  if (key === 'oz' || key === 'floz' || key === 'tsp' || key === 'dsp' || key === 'tbsp' || key === 'glass' || key === 'teaglass') return 0.5;
  if (key === 'cup' || key === 'lb') return 0.25;
  return value < 1 || !Number.isInteger(value) ? 0.5 : 1;
}

/** One step up / down, snapped to the step grid (153 g → 160 / 150). Down never reaches 0: it halves instead. */
export function stepQty(key: string, value: number, dir: 1 | -1): number {
  const step = stepFor(key, value);
  const eps = 1e-9;
  if (dir === 1) return Math.floor(value / step + eps) * step + step;
  const down = Math.ceil(value / step - eps) * step - step;
  const next = down > eps ? down : value / 2;
  return roundQty(next, key) > 0 ? next : value;
}
