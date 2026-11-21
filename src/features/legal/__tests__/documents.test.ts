/* eslint-disable @typescript-eslint/no-require-imports */
import { readFileSync } from 'node:fs';

import { LEGAL_DOCS, LEGAL_DOC_IDS } from '../data/documents.generated';

const { buildLegalModule, buildWebPages, OUT } = require('../../../../scripts/build-legal.js') as {
  buildLegalModule: () => string;
  buildWebPages: () => Record<string, string>;
  OUT: string;
};

describe('bundled legal documents', () => {
  it('are in sync with /legal (run `npm run legal` after editing)', () => {
    expect(readFileSync(OUT, 'utf8')).toBe(buildLegalModule());
  });

  it('web copies in web/legal are in sync too', () => {
    const pages = buildWebPages();
    expect(Object.keys(pages)).toHaveLength(6);
    for (const [path, html] of Object.entries(pages)) expect(readFileSync(`${__dirname}/../../../../${path}`, 'utf8')).toBe(html);
  });

  it('exist in English and Turkish with the same version', () => {
    expect([...LEGAL_DOC_IDS]).toEqual(['health_consent', 'privacy', 'terms']);
    for (const id of LEGAL_DOC_IDS) {
      const d = LEGAL_DOCS[id];
      expect(d.version).toMatch(/^\d{4}-\d{2}-\d{2}/);
      expect(d.en.body.length).toBeGreaterThan(500);
      expect(d.tr.body.length).toBeGreaterThan(500);
    }
  });

  it('are clearly marked as drafts while the version is a draft', () => {
    for (const id of LEGAL_DOC_IDS) {
      if (!LEGAL_DOCS[id].version.endsWith('-draft')) continue;
      expect(LEGAL_DOCS[id].en.body).toContain('DRAFT – NOT LEGAL ADVICE');
      expect(LEGAL_DOCS[id].tr.body).toContain('TASLAKTIR – HUKUKİ TAVSİYE DEĞİLDİR');
    }
  });

  it('privacy notice mentions every processor, the clipboard and the rights', () => {
    for (const lang of ['en', 'tr'] as const) {
      const body = LEGAL_DOCS.privacy[lang].body;
      for (const word of ['Supabase', 'Anthropic', 'Expo', 'Google', 'KVKK', 'GDPR']) expect(body).toContain(word);
      expect(body).toMatch(lang === 'en' ? /Clipboard/ : /Pano/);
    }
  });
});
