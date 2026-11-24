# Kubat — security & legal hardening report (2026-11-21)

> Status: **for review, nothing here is final.** Legal texts are drafts written by an AI, not legal advice.
> Branch `claude/kubat-security-legal-3wvmq2`, build labels `2026-11-21.12` (Part A) and `2026-11-21.13` (Part B).
> All app changes are OTA. The native runtime fingerprint is unchanged (`7b48c23c…` before and after), so no new APK is needed.

Commits: Part A (security) → a small Part A CI fix → Part C (legal drafts) → Part B (legal mechanics) → Part D (this report + CLAUDE.md).

Tests added: 3 SQL test files run on Postgres 17 in CI (`supabase/tests`: RLS isolation on every table, deletion completeness,
consents/sign-up rules) and Jest suites for the secret scan, password rules, local-data owner, ai-meal input/output validation,
consent versioning, age gate, calorie floor, legal strings EN/TR, bundled docs in sync, markdown, licences and exercise figures.
In total: 369 Jest tests plus the SQL suite. I injected regressions on purpose (an anon policy, an over-broad select policy, a dropped
ownership FK) and the SQL test caught each one.

---

## 1. Security issues found

| # | Severity | Issue | What was done |
|---|---|---|---|
| S1 | **Medium** | **Cross-account references.** Foreign keys ignore RLS. User A could insert a set, meal item or template exercise that pointed at user B's workout, meal or template id. B couldn't see it, but it linked two accounts and leaked whether a uuid exists. It needed B's random uuid, so it was hard to exploit. | Composite `(parent_id, user_id)` FKs on all 7 parent/child links. They are added as NOT VALID and then validated, so the migration can't fail on old data. Covered by a test. |
| S2 | **Medium** | **Data could cross accounts on a shared phone.** The persisted query cache wasn't keyed by user. Pending-write overlays included other users' ops. The "rejected changes" list kept the previous user's rows. Sign-out left the onboarding draft (body data), per-exercise rest and all targets/goals. Queued writes were never *replayed* into another account: they were already tagged with userId. | `useLocalDataGuard` wipes all local data before rendering when a different account signs in. `clearLocal()` now clears every per-user store. The overlay filters by the current user. |
| S3 | **Medium** | **ai-meal had no rate limit.** A Premium user could run up the Anthropic bill. Output was only checked in the app. `console.error(e)` logged whole error objects. The meal slot was sent along with the text. | Per-user 30/day and global 500/day caps (atomic `ai_usage_take`, service role only, configurable by function secrets). 8 KB body cap and 1000-character text limit. Output is validated against the schema with ranges and totals recomputed. Logs carry only the error class/status. Only the meal text is sent. |
| S4 | **Medium** | **Weak auth settings.** Passwords could be 6 characters, and SETUP.md recommended turning email confirmation off. | App: 8-character minimum with a strength hint, and confirmation by 6-digit code (new screen). **Dashboard settings still need you** (part 4). |
| S5 | Low–Medium | **anon had default table and function grants** (Supabase default). Policies were `to authenticated` only, so no rows could leak, but there was no second layer of defence. Functions were executable by PUBLIC by default. | Revoked every anon grant (tables, sequences, functions, default privileges) and PUBLIC execute on our functions. Tested. |
| S6 | Low | `protect_profile_premium()` had no fixed `search_path`. | Fixed. Every function now has `search_path = ''` (tested). |
| S7 | Low (High before publishing) | **Session token in plain AsyncStorage.** Android's default `allowBackup=true` also puts it in Google backups. | Needs a new APK (part 3). |
| S8 | Low (blocks Play review) | `ACCESS_BACKGROUND_LOCATION` and the other location permissions are in the APK although runs are turned off. | **Fixed 2026-11-24**: Runs/GPS removed, permissions blocked (new APK). |
| S9 | Info | "Delete my data" kept the auth user, so there was no real account deletion. | `delete-account` Edge Function: every row plus the auth user. Tested in SQL. |
| S10 | Info | **Secrets.** I scanned the working tree and all 24 commits of history for JWTs, `sk-ant-`, `sb_secret_`, `sbp_`, GitHub/AWS/Google keys, private keys, DB URLs and secret files. **Nothing leaked, so there is no key to rotate.** The service-role key is not in the bundle, the repo or EAS (only `EXPO_PUBLIC_SUPABASE_URL`/`ANON_KEY`, which are public by design). | CI secret scan (tree + history) plus a Jest test. |
| S11 | Info | **npm audit**: 0 critical, 0 high, 23 moderate. All come from `glob` ≤14.0.1 (GHSA-3g3m-2fjr-6pw4) and `minimatch` <11.0.1 (GHSA-g3hv-75wg-m249) inside build/test tooling (`@expo/fingerprint`, jest's `test-exclude`), not the app bundle. npm's only "fix" is a breaking downgrade (expo 52 / jest 29). | Not fixed. Listed. Revisit with the next Expo SDK. |
| S12 | Info | Edge Functions answer `Access-Control-Allow-Origin: *`. | Acceptable: both require a valid user JWT. |
| S13 | To check | I couldn't see in the CI log whether the composite FKs validated on your real data. | Open the *Database* job log of run #25 and search for `left NOT VALID`. If it's there, some old rows point at another user's parent (not expected). |

Checked and OK: RLS on all 18 tables with separate select/insert/update/delete policies (`consents` is append-only: select+insert;
`ai_usage` is server-written: select). Also: no views, no storage buckets in migrations, `is_premium` can't be set by users
(trigger), no `console.*` with personal data in the app, and CI output has no personal data.

## 2. Hosting regions and every place data leaves the phone

**Regions: none of these can be read from the repo. Please confirm them:**
- **Supabase database + Auth**: the project region shown in Supabase → Project Settings → General. If it isn't in the EU, decide
  before launch: moving means a new project and migrating the data.
- **Edge Functions** (`ai-meal`, `delete-account`): Supabase runs them on its edge network, by default in a region close to the caller.
  They can be pinned to a region. Verify with the current Supabase docs and consider pinning to the database region.
- **Anthropic API** (`api.anthropic.com`): processed by Anthropic, by default in the US. Check the current commercial terms and DPA for
  location and retention. The API has an `inference_geo` option for some regions; it is not used today.

**Data flows off the device:**
1. **Supabase** (HTTPS): all account, profile, health and consent data; Auth (email, password hash, IP/user agent in auth logs).
2. **Supabase → Anthropic** (only "Log with AI", Premium): **only the meal text**. No user id, e-mail, name, weight or slot, no metadata.
3. **Supabase Auth e-mails** (confirmation code, password reset): your e-mail address goes to Supabase's mail sender, or to your
   SMTP provider once you set one up.
4. **Expo (u.expo.dev)**: update checks send IP, platform, runtime/update ids and possibly an install-scoped client id. No health data.
5. **User-initiated**: copy/paste prompt into an external AI (the user pastes it; the app shows a note), Share/Save export (OS share sheet).
6. **Web deletion page** (when you host it): the host sees the IP; jsDelivr serves supabase-js.
7. **Not today**: OpenFreeMap map tiles (runs only, off), push (none: notifications are local), analytics/ads/crash reporting (none).
   Fonts and icons are bundled, so there are no Google Fonts calls.
8. **GitHub / EAS Build**: code and CI only, no user data. The SQL tests use a throwaway database.

## 3. Needs a new APK (not done, as requested)

1. **`expo-secure-store`** for the Supabase session, with a chunked adapter (values > 2 KB). Today it is plain AsyncStorage.
2. **`android.allowBackup: false`** (or backup rules excluding app data), so tokens and cached health data aren't in Google backups.
3. **Remove the location permissions** (`ACCESS_BACKGROUND_LOCATION`, `ACCESS_FINE/COARSE_LOCATION`, `FOREGROUND_SERVICE_LOCATION`,
   and the expo-location plugin's background flags) while runs are off. Otherwise Play requires the background-location
   declaration and a video.
4. `expo-sharing`, to share the export as a real `.json` file (nice to have).
5. Splash/notification colors (already parked in CLAUDE.md).
6. Store build: production profile (AAB, `distribution: store`, versionCode) — not a security fix, but needed for Play.

## 4. Things code can't solve (needs you)

**Supabase dashboard** (SETUP.md §3 has the exact list):
- [ ] Turn **Confirm email ON**, set the **minimum password length to 8**, turn on **secure password change** and, on a paid plan,
      **leaked-password protection**.
- [ ] Put `{{ .Token }}` in the **Confirm signup** and **Reset password** e-mail templates. Until then, users get a link: clicking it
      confirms the account, then they sign in.
- [ ] Set up **custom SMTP** (the built-in sender is rate-limited and not for production). Set the **Site URL** (not localhost).
- [ ] Check the **project region**, **backup retention** and that there are **no Storage buckets** and **anonymous sign-ins are off**.
- [ ] Optional: the `AI_DAILY_LIMIT_PER_USER` / `AI_DAILY_GLOBAL_CAP` function secrets (defaults 30 / 500).

**Legal / paperwork (lawyer recommended):**
- [ ] Decide who the **data controller** is (you as an individual or a company) and fill name, address and contact in all `[PLACEHOLDERS]`.
- [ ] **Lawyer review** of all six texts (TR + EN), then remove "draft" and bump the versions. Users then re-accept automatically.
- [ ] **KVKK – VERBİS**: the small-controller exemption may not apply when the main activity is processing special-category (health)
      data. Get advice on registration.
- [ ] **KVKK Art. 9 transfers abroad** (Supabase/Anthropic/Expo, likely the US): since the 2024 amendment, regular transfers need
      adequacy or appropriate safeguards, typically the Kurul's **standard contract**, notified to the Kurum within 5 business days of
      signing. Explicit consent only covers occasional transfers. This is probably the biggest open legal item.
- [ ] **GDPR**: an **EU representative** (Art. 27) if you offer the app to EU users without an EU establishment; a **DPIA** (Art. 35) is
      advisable for health data; keep a **record of processing** (Art. 30).
- [ ] **DPAs**: accept or sign the data processing agreements of Supabase, Anthropic and Expo; check Anthropic's retention terms.
- [ ] A **breach procedure** (KVKK: notify the Kurul within 72 hours; GDPR: 72 hours to the authority).
- [ ] **Host `web/`** (Cloudflare Pages or Netlify are free for private repos), fill `web/config.js`, and put the URLs into the texts
      and the Play Console.
- [ ] **Play Console**: Data safety form, Health apps declaration, target audience 18+, privacy policy URL, deletion URL, content
      rating (checklist in `legal/store/google-play.md`).
- [ ] **Premium/payments** later: Play Billing, distance-sales rules (cayma hakkı, Mesafeli Sözleşmeler Yönetmeliği), invoicing/tax.

## 5. Decisions I wasn't sure about (options)

1. **Privacy Notice checkbox (b) is optional**, as you specified: only (a) Terms and (c) health consent are required, in the app and in
   the DB trigger. An updated notice is shown once per version. *Option:* make (b) required too. Some lawyers prefer a recorded
   acknowledgement.
2. **Consent records are deleted with the account** (cascade), so "no rows remain". *Option:* keep a minimal, pseudonymised proof
   (type, version, timestamp) for the limitation period. Needs a legal decision and a separate table outside the user's rows.
3. **Age with the year only**: someone born this year minus 18 passes even before their birthday, so some 17-year-olds get through.
   *Options:* require a difference of 19 or more (blocks some 18-year-olds) or ask for the month too (more data).
4. **The sign-up trigger refuses any new auth user without birth year and consents**, including dashboard "Add user" and invites.
   *Option:* allow a bypass flag in `app_metadata` (set only by admins).
5. **Legal language = phone language** (Turkish phones get Turkish, everyone else English); the document viewer can switch. The rest of
   the app is English only. *Option:* an in-app language setting.
6. **After withdrawing consent** the app pauses (export / delete account / give consent again), and the data stays until the user
   deletes it. *Options:* delete automatically after N days (needs a scheduled job such as pg_cron), or delete immediately.
7. **The consent gate fails open when offline with nothing cached.** It doesn't lock out offline users; the check runs again online.
   *Option:* fail closed.
8. **One Privacy Notice per language that covers both GDPR and KVKK** (TR = Aydınlatma Metni), with the Açık Rıza Metni kept separate.
   *Option:* separate GDPR (EN) and KVKK (TR) documents.
9. **The AI notice is information, not a separate consent.** AI estimation is a purpose listed in the health-data consent; the
   acknowledgement is stored as `ai_notice`. *Option:* a separate explicit consent for the AI transfer (depends on item 4 of part 4).
10. **Exercise pictures**: I replaced them with stick figures drawn in code (own work; pictogram quality, they read clearly). I also
    **rewrote the instruction texts**, which went beyond the brief: the original text had the same unclear provenance (it reads like a
    commercial site's copy). *Option:* commission or license an illustration set later.
11. **AI limits** are 30 per user per day and 500 per day in total (UTC days). Adjust them with function secrets.
12. **Unused columns** (`weigh_ins.note`, `body_measurements.note`) are not dropped yet. Dropping them would break queued writes from
    older builds. They are documented in `legal/store/data-inventory.md`.
13. **Push target**: I pushed to the `claude/…` branch as you asked (it deploys OTA), not to `main`. CLAUDE.md asks for `main` on
    these dates, and your explicit instruction for this task came first.
14. **"Delete all data, keep the account"** keeps the consent log and the AI usage counter (they belong to the account).
15. The **Turkish texts** were written by an AI. They need review by a native-speaking lawyer.
