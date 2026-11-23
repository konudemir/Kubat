import { LEGAL_DOCS, LEGAL_DOC_IDS } from '../data/documents.generated';
import { STRINGS } from '../strings';

/** Letters that only appear in Turkish text. */
const TURKISH = /[çğıİöşüÇĞÖŞÜâÂîÎ]/;
/** English words that must not leak into Turkish text (outside [PLACEHOLDERS] and product names). */
const ENGLISH_WORDS =
  /\b(the|and|your|you|with|delete|draft|privacy|terms|consent|account|settings|log with ai|profile|data|update|version|sign out|export|withdraw|required|optional|continue|saving|language)\b/i;

/** Drop [PLACEHOLDER] brackets (owner fills them in later) and URLs. */
const prose = (s: string) =>
  s
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\S+\.(com|gov\.tr|ai)\S*/g, '')
    .replace(/\(ç\)/g, ''); // KVKK sub-paragraph letter in legal citations, e.g. Art. 5(2)(ç)

describe('no mixed languages', () => {
  it('English legal strings contain no Turkish', () => {
    for (const [k, v] of Object.entries(STRINGS.en)) expect(`${k}: ${v}`).not.toMatch(TURKISH);
  });

  it('Turkish legal strings contain no English words and differ from English', () => {
    for (const [k, v] of Object.entries(STRINGS.tr)) {
      expect(`${k}: ${v.replace(/\{\w+\}/g, '')}`).not.toMatch(new RegExp(`${k}: .*${ENGLISH_WORDS.source}`, 'i'));
      expect(`${k}: ${v}`).not.toBe(`${k}: ${STRINGS.en[k as keyof typeof STRINGS.en]}`);
    }
  });

  it('English documents contain no Turkish, Turkish documents no English', () => {
    for (const id of LEGAL_DOC_IDS) {
      const d = LEGAL_DOCS[id];
      expect(prose(d.en.title + d.en.body)).not.toMatch(TURKISH);
      expect(prose(d.tr.title + d.tr.body)).not.toMatch(ENGLISH_WORDS);
    }
  });
});
