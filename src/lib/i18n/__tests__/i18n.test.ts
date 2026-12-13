/**
 * Guards the English/Turkish UI. Keys are the English text; Turkish lives in
 * ../tr/*.ts. If a test here fails, add the missing Turkish (or wrap the new
 * English string in t()).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { t, tp } from '..';
import { TR, TR_AREAS } from '../tr';

const ROOT = join(__dirname, '../../../..');
const SKIP = /__tests__|\/i18n\/|\.generated\.|database\.types|\/data\/tr\//;

function sources(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) sources(p, out);
    else if (/\.tsx?$/.test(name) && !SKIP.test(p)) out.push(p);
  }
  return out;
}
const FILES = [...sources(join(ROOT, 'app')), ...sources(join(ROOT, 'src'))].map((p) => ({ path: relative(ROOT, p), text: readFileSync(p, 'utf8') }));

/** Unescape a single-quoted TS literal body. */
const unq = (s: string) => s.replace(/\\'/g, "'").replace(/\\\\/g, '\\');
const LIT = String.raw`'((?:[^'\\]|\\.)*)'`;

function usedKeys(): { key: string; where: string }[] {
  const out: { key: string; where: string }[] = [];
  for (const f of FILES) {
    for (const m of f.text.matchAll(new RegExp(String.raw`(?<![\w.])(?:t|tk|tr)\(\s*${LIT}`, 'g'))) out.push({ key: unq(m[1]), where: f.path });
    // tp(n, 'one', 'other') -> Turkish uses the 'other' form
    for (const m of f.text.matchAll(new RegExp(String.raw`(?<![\w.])tp\([^,]+,\s*${LIT}\s*,\s*${LIT}`, 'g'))) out.push({ key: unq(m[2]), where: f.path });
  }
  return out;
}

/** Turkish that is legitimately the same as English (units, symbols, names). */
const SAME_OK = new Set(['Protein g', '1Y', '{n} set', 'kcal', 'kg', 'lb', 'km', 'ml', 'fl oz', 'kg·cm', 'P', 'D', 'Protein', 'Normal', 'Commit', 'Set', 'Kettlebell', 'Yoga', 'Pilates', 'Badminton', 'Espresso', 'Americano', 'Latte', 'Cappuccino']);
const TURKISH_LETTERS = /[çğıİöşüÇĞÖŞÜâÂîÎ]/;
const ENGLISH_WORDS = /\b(the|and|your|you|with|to|of|for|are|this|that|workout|meal|delete|save|log|logged|edit|weight|day|days|week|goal|set up|sign|tap|add|food|water|settings|profile|privacy|account)\b/i;
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('Turkish UI strings', () => {
  it('every t()/tk()/tp() key used in the code has a Turkish translation', () => {
    const missing = [...new Set(usedKeys().filter((k) => !(k.key in TR)).map((k) => `${k.where}: ${k.key}`))];
    expect(missing).toEqual([]);
  });

  it('no key is defined twice with different Turkish', () => {
    const seen = new Map<string, string>();
    const clash: string[] = [];
    for (const [area, dict] of Object.entries(TR_AREAS))
      for (const [k, v] of Object.entries(dict)) {
        if (seen.has(k) && seen.get(k) !== v) clash.push(`${area}: ${k}`);
        seen.set(k, v);
      }
    expect(clash).toEqual([]);
  });

  it('Turkish differs from English, keeps every {placeholder} and has no English words', () => {
    const bad: string[] = [];
    for (const [en, tr] of Object.entries(TR)) {
      if (!tr.trim()) bad.push(`empty: ${en}`);
      if (tr === en && !SAME_OK.has(en)) bad.push(`same as English: ${en}`);
      if (placeholders(en).join() !== placeholders(tr).join()) bad.push(`placeholders: ${en}`);
      const prose = tr.replace(/\{\w+\}/g, '').replace(/Open Food Facts|Open Database License|ChatGPT|Claude|Gemini|Kubat|Premium|JSON|EXPO_PUBLIC_\w+|SETUP\.md|GitHub|Drive|TDEE|BMI|APK|EZ|Epley|Pallof|Arnold|Scott|Hack|Pec Deck|T-Bar|Smith|RPM/g, '');
      if (ENGLISH_WORDS.test(prose)) bad.push(`English word in Turkish: ${tr}`);
    }
    expect(bad).toEqual([]);
  });

  it('English keys contain no Turkish letters', () => {
    expect(Object.keys(TR).filter((k) => TURKISH_LETTERS.test(k))).toEqual([]);
    expect(t('Workouts|tab', undefined, 'en')).toBe('Workouts');
  });

  it('t / tp switch language and fill placeholders', () => {
    expect(t('Today', undefined, 'en')).toBe('Today');
    expect(t('Today', undefined, 'tr')).toBe('Bugün');
    expect(t('Logged {name}', { name: 'X' }, 'tr')).toBe('X kaydedildi');
    expect(tp(1, '{n} set', '{n} sets', undefined, 'en')).toBe('1 set');
    expect(tp(3, '{n} set', '{n} sets', undefined, 'en')).toBe('3 sets');
    expect(tp(3, '{n} set', '{n} sets', undefined, 'tr')).toBe('3 set');
  });
});

describe('no hard-coded English in screens', () => {
  const ATTR = /\b(title|label|placeholder|message|subtitle|hint|accessibilityLabel|accessibilityHint|confirmText|emptyText|a11y|action|note|sub|caption|suffixText|unit|suffix)="([^"{}]*[A-Za-z]{2}[^"{}]*)"/g;
  const CALL = new RegExp(String.raw`\b(toast\.(?:success|error|info)|confirm|setError|setInfo)\(\s*(?:${LIT}|\x60((?:[^\x60$]|\$\{(?:[^{}]|\{[^{}]*\})*\})*)\x60)`, 'g');
  /** Letters outside ${...} in a template literal = untranslated text. */
  const rawText = (tpl: string) => /[A-Za-z]{2}/.test(tpl.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '').replace(/\bkcal\b/g, ''));
  const ATTR_TPL = /\b(title|label|placeholder|message|subtitle|hint|accessibilityLabel|accessibilityHint|emptyText|a11y|note|sub|unit|value)=\{\x60((?:[^\x60$]|\$\{(?:[^{}]|\{[^{}]*\})*\})*)\x60\}/g;
  const JSX_TEXT = /<(Text|Label|Caps)\b[^<>]*>([^<>{}\n]*[A-Za-z]{2}[^<>{}\n]*)<\//g;
  // Text that is not language: product/brand names, units, code.
  const ALLOWED = /^(Kubat|English|Türkçe|kg|lb|cm|in|ml|km|mi|fl oz|kcal|g|m|%|DELETE|ChatGPT|Claude|Gemini|Premium)$/;

  it('every visible string goes through t()', () => {
    const found: string[] = [];
    for (const f of FILES.filter((x) => x.path.endsWith('.tsx'))) {
      for (const m of f.text.matchAll(ATTR)) if (!ALLOWED.test(m[2].trim())) found.push(`${f.path}: ${m[0]}`);
      for (const m of f.text.matchAll(ATTR_TPL)) if (rawText(m[2])) found.push(`${f.path}: ${m[0]}`);
      for (const m of f.text.matchAll(JSX_TEXT)) if (!ALLOWED.test(m[2].trim())) found.push(`${f.path}: ${m[0]}`);
      for (const m of f.text.matchAll(CALL)) if (m[2] !== undefined || rawText(m[3] ?? '')) found.push(`${f.path}: ${m[0]}`);
      // JSX text next to {expressions}: <Label>Total · {slot}</Label>, No account? <Text>…
      for (const m of f.text.matchAll(/(?<![=\-])>([^<>{}]*[A-Za-z]{2}[^<>{}]*?)(?=[{<])/g)) {
        const txt = m[1].trim();
        if (txt && !/[;=()'`*+?]|&&|\|\|/.test(txt) && !ALLOWED.test(txt.replace(/[·\s]+$/, '').trim())) found.push(`${f.path}: >${txt}`);
      }
      // JSX text with HTML entities (&apos; &quot;) is never translated text
      f.text.split('\n').forEach((l, i) => {
        if (/^\s*[A-Za-z][^<>{}=]*&(apos|quot);/.test(l)) found.push(`${f.path}:${i + 1}: ${l.trim()}`);
      });
      // labels in object literals: { label: 'Text' }
      for (const m of f.text.matchAll(/\b(label|title|subtitle|sub|hint|message): '([^']*[A-Za-z]{2}[^']*)'/g)) if (!ALLOWED.test(m[2].trim())) found.push(`${f.path}: ${m[0]}`);
      // a line of plain words between JSX tags
      const lines = f.text.split('\n');
      lines.forEach((l, i) => {
        const s = l.trim();
        const jsxLine = lines[i - 1]?.trimEnd().endsWith('>') && (lines[i + 1]?.trim().startsWith('</') || lines[i + 1]?.trim().startsWith('{'));
        const plain = s.replace(/\{[^}]*\}/g, '').replace(/[·\s]+/g, ' ').trim();
        if (jsxLine && /^[A-Za-z][^<>=;()]*$/.test(plain) && /[A-Za-z]{2}/.test(plain) && !ALLOWED.test(plain)) found.push(`${f.path}:${i + 1}: ${s}`);
      });
    }
    expect(found).toEqual([]);
  });

  it('labels in module-level constants use tk() or getters (t() there would freeze the language)', () => {
    const found: string[] = [];
    for (const f of FILES) {
      let header = '';
      f.text.split('\n').forEach((l, i) => {
        if (l && !/^[\s})\]/*]/.test(l)) header = l;
        const isFn = /^(export )?(default )?(async )?function\b|=>|^(export )?(const|let) \w+ = (async )?(\(|function)|^(export )?class /.test(header);
        if (/(?<![\w.])t\(/.test(l) && !isFn && !l.includes(' get ') && !header.includes('create<') && !/^\s*(\/\/|\*)/.test(l) && /^(export )?const /.test(header)) found.push(`${f.path}:${i + 1}`);
      });
    }
    expect(found).toEqual([]);
  });
});
