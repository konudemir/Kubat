# Google Play: Data safety form + Health apps declaration — DRAFT – NOT LEGAL ADVICE

A checklist to fill the Play Console forms. Answers reflect the code on 2026-11-21 (build 2026-11-21.13+) with
Runs/GPS removed (2026-11-24). Re-check before every submission. Items marked **[VERIFY]** depend on settings or vendor
terms that cannot be confirmed from the code.

## Before submitting (blocking)

- [ ] Fill every `[PLACEHOLDER]` in `legal/en/*.md` and `legal/tr/*.md`; get the texts reviewed; bump the versions.
- [ ] Publish the Privacy Notice at a public URL (Play requires a privacy policy link) — e.g. host `web/` (see `web/README.md`).
- [ ] Publish the account deletion page (`web/delete-account/`) and put its URL in Play Console → Data safety → Data deletion.
- [x] APK without `ACCESS_BACKGROUND_LOCATION`, `ACCESS_FINE/COARSE_LOCATION`, `FOREGROUND_SERVICE_LOCATION`
      (Runs/GPS removed 2026-11-24; `blockedPermissions` in app.config.ts). Verify in the built APK's manifest.
- [ ] New APK with `android.allowBackup: false` (or backup rules excluding app storage) — see the report.
- [ ] Target audience: 18+ only (Play Console → App content → Target audience). Not designed for children.

## Data safety — "Does your app collect or share any of the required user data types?" → Yes

Encryption in transit: **Yes** (HTTPS to Supabase, Anthropic, Expo).
Users can request deletion: **Yes** — in the app (Profile → Privacy → Delete account) and on the web page.
Committed to Play Families policy: not applicable (18+).
Independent security review: **No** (don't claim one).

| Play data type | Collected | Shared* | Required/optional | Purposes | Notes |
|---|---|---|---|---|---|
| Personal info → Email address | Yes | No | Required | Account management, App functionality | sign-in, confirmation/reset codes |
| Personal info → Name | Yes | No | Optional | App functionality | display name |
| Personal info → Other info | Yes | No | Required | App functionality, Account management | year of birth (age gate), sex, height |
| Health and fitness → Health info | Yes | No | Required (core feature) | App functionality | weight, body measurements, body fat, meals/calories/macros, water, goals, fasting times, creatine days, caffeine/alcohol drinks |
| Health and fitness → Fitness info | Yes | No | Optional | App functionality | workouts, sets, records |
| App activity → Other user-generated content | Yes | No | Optional | App functionality | meal descriptions/notes; meal text sent to Anthropic only on "Log with AI" |
| Location → Precise location | **No** | No | — | — | Runs/GPS was removed |
| Device or other IDs | **[VERIFY]** | No | — | — | expo-updates may send an install-scoped client ID to Expo when checking for updates; if so declare "Device or other IDs → App functionality" |
| App info and performance (crash logs, diagnostics) | No | — | — | — | no crash reporting SDK |
| Financial info, Messages, Photos, Audio, Files, Calendar, Contacts, Web history | No | — | — | — | the barcode scanner uses the camera on the device only; no photos are stored or sent. Import reads a file the user picks, on the device |

Barcode lookups send only the barcode number to the public Open Food Facts database (openfoodfacts.org); no user data,
so nothing to declare as "shared" (**[VERIFY]**).

\* Play does not count transfers to service providers processing on your behalf (Supabase, Anthropic, Expo) as
"sharing". **[VERIFY]** that each has a data processing agreement in place (see the report).

Data is processed ephemerally? **No** (stored in the account).

## Health apps declaration (Play Console → App content → Health apps)

- [ ] Categories to tick: **Nutrition and weight management**, **Activity and fitness tracking**.
- [ ] Not: medical/clinical, disease management, mental health, period tracking.
- [ ] Statement: Kubat is not a medical device, does not diagnose or treat, and shows the health disclaimer in
      onboarding and in Profile → About.
- [ ] Health Connect permissions: `READ_STEPS` only (since 2026-12-30.3), to estimate the day's burned calories; read on the device,
      not stored or sent. Declare it in the Health Connect section and give the Privacy Notice URL.
- [ ] If Play asks for a disclaimer link: Terms of Use §3.

## Store listing

- [ ] No medical claims in the description/screenshots ("lose X kg", "cure", "diagnose").
- [ ] Mention that Log with AI is Premium and sends meal text to an AI provider.
- [ ] Privacy policy URL, contact e-mail, deletion URL filled.

## Later: App Store (iOS)

- [ ] App Privacy "nutrition labels": Health & Fitness, Contact Info (email), Identifiers (user ID), User Content —
      linked to identity, not used for tracking.
- [ ] Guideline 5.1.1(v): in-app account deletion — done (Profile → Privacy → Delete account).
- [ ] Guideline 5.1.3 (health data): no advertising use, no iCloud storage of health data, accurate disclosures.
- [ ] HealthKit: not used. If added later, it needs its own consent and policy text.
- [ ] Sign in with Apple is only required if other third-party logins are added (email/password only today).
