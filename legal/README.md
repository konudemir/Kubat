# Kubat legal documents — DRAFT – NOT LEGAL ADVICE

> Everything in this folder is a **draft written by an AI assistant**, not by a lawyer. It has not been reviewed
> and must not be published as-is. Placeholders in `[SQUARE BRACKETS]` must be filled with real facts.
> Nothing here claims a certification or compliance status.

## Files

| Document | English | Turkish | Shown in the app |
|---|---|---|---|
| Privacy Notice (GDPR + KVKK) | `en/privacy.md` | `tr/privacy.md` (Aydınlatma Metni) | Sign-up (b), Profile → Privacy |
| Explicit consent for health data | `en/health-consent.md` | `tr/health-consent.md` (Açık Rıza Metni) | Sign-up (c), Profile → Privacy |
| Terms of Use | `en/terms.md` | `tr/terms.md` (Kullanım Koşulları) | Sign-up (a), Profile → Privacy |
| Google Play Data safety + Health apps checklist | `store/google-play.md` | — | no (store forms) |
| Data inventory (every field, why it exists) | `store/data-inventory.md` | — | no |

The KVKK Aydınlatma Metni (notice, Art. 10) and the Açık Rıza Metni (explicit consent, Art. 6) are deliberately
**separate documents**: the notice is acknowledged, the consent is given (and can be withdrawn) separately.

## Versioning (how re-acceptance works)

- Every document starts with front matter: `id`, `lang`, `version`, `title`. **Both languages of a document must
  have the same `version`** (a test checks this).
- The app stores each acceptance in the `consents` table with the document `version`. When the version in the app
  differs from what a user accepted, the app asks them to accept again on the next launch.
- Change the `version` only for changes users must re-accept (new purposes, new processors, new data). Typo fixes
  can keep the version.
- After editing any file here run `npm run legal` (regenerates `src/features/legal/data/documents.generated.ts`,
  which the app bundles). `npm test` fails if the generated file is out of date.
- Current versions end in `-draft`. Publishing the reviewed texts with a new version makes every existing account
  re-accept the final texts.
