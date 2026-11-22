/** Languages the legal documents and legal screens exist in. */
export type LegalLang = 'en' | 'tr';

export type LegalText = { title: string; body: string };

/** One versioned legal document in both languages (same version in both). */
export type LegalDocument = { version: string } & Record<LegalLang, LegalText>;
