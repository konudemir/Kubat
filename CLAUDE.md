# CLAUDE.md — Kubat

Kubat is the owner's **personal all-in-one fitness app** (Android first, iOS-compatible):
**Workouts** (Strong-style), **Diet** (Fuel Log AI-prompt flow + extras), **Runs** (Strava-style GPS), **Profile/Settings**.
The owner updates it almost exclusively by prompting Claude Code **from a phone, with no computer**.
Every push to `main` or `claude/**` deploys automatically to their phone. Optimize for: *it keeps launching*, *updates arrive*, *the next session understands the code*.

## Rules for every session (read first)

1. **Before every push run:** `npx tsc --noEmit` and `npm test` (also `npx expo lint`). CI runs these plus `expo-doctor` and `expo export`; a failure blocks the deploy.
2. **Bump the build label** in `src/lib/version.ts` (`BUILD_LABEL = 'YYYY-MM-DD.N'`) on every change — it's how the owner confirms an update arrived (Profile → App & updates).
3. **Prefer JS-only changes.** Anything that changes the native fingerprint needs a **new APK** (owner must install it manually):
   - adding/removing/upgrading a package with native code, `npx expo install --fix` bumps, Expo SDK upgrades
   - editing `app.config.ts` (except `extra`), config plugins, icons/splash files, `fingerprint.config.js`
   If you do this, say **"⚠️ NEW APK REQUIRED"** clearly in the commit message and in your final reply.
   Check locally: `npx expo-updates runtimeversion:resolve --platform android | jq -r .runtimeVersion` before vs after.
4. **Database changes = new migration file** in `supabase/migrations/` named `YYYYMMDDHHMMSS_description.sql` (timestamp later than all existing). **Never edit an existing migration.** Every new table needs `user_id`, RLS enabled and the 4 own-rows policies (copy the pattern from the initial migration). Then update `src/lib/database.types.ts` (CI prints freshly generated types in the *database* job log — copy them in) and `src/lib/db-types.ts` aliases.
5. **Store metric, display user units.** kg, meters, ml, seconds in state/DB; convert only in UI via `src/lib/units.ts`.
6. **Colors only from `src/theme/colors.ts`** via `useTheme().c.<token>`. Lint forbids raw hex elsewhere.
7. **No giant files** (split anything ~300+ lines). Pure logic goes in `logic/` files with Jest tests in `__tests__/`.
8. **Push to the current branch** (`git push -u origin <branch>`). The workflow deploys `main` and `claude/**` — no merge needed.
9. Never commit secrets or a real `.env` (only `.env.example`). Never create `android/` or `ios/` (CNG/prebuild only). Never create `src/app/` (Expo Router would switch its root there).
10. Use `npx expo install <pkg>` (not plain npm) so versions match the SDK.

## Stack

Expo SDK 58 (React Native 0.88, React 19.3, TypeScript 6 strict) · Expo Router (file-based, JS bottom tabs from `expo-router/js-tabs`) ·
Supabase (auth email+password, Postgres + RLS) · TanStack Query (+ AsyncStorage persistence) · Zustand (persisted local state) ·
expo-updates (runtimeVersion policy **fingerprint**) · EAS Build (APK, internal) + EAS Update (channel `preview`) ·
expo-location + expo-task-manager (background GPS, Android foreground service) · @maplibre/maplibre-react-native v11 (OpenFreeMap `liberty` style, no key) ·
react-native-svg (charts/rings) · expo-notifications (rest timer) · expo-haptics · expo-keep-awake · expo-clipboard · expo-image · expo-crypto (UUIDs).

## Folder map

```
app/                      Routes only (Expo Router). Thin screens that compose feature components.
  _layout.tsx             Providers, auth gate (Stack.Protected), update checks, toasts, background task import
  index.tsx               Redirect -> /workouts or /sign-in
  (auth)/                 sign-in, sign-up, forgot-password
  (tabs)/                 workouts, diet, runs, profile (bottom tabs)
  workout/                active, summary, history, [id], template/[id]
  exercises/              index (library, ?pick=1 mode), [id] (about/history/progress), new
  diet/                   add (AI prompt + quick add), review (edit before save), weight, weekly, foods, saved-meals, saved-meal/[id]
  run/                    permissions, active (live map), [id] (summary/detail)
src/
  components/             Shared UI kit (Text, Button, Card, Input, Sheet, Charts, Progress, CalendarSheet, States, Toasts, UpdateBanner)
  theme/                  colors.ts (ONLY place for colors), tokens.ts (spacing/radius/font), index.tsx (useTheme)
  lib/                    supabase client, db access layer, offline queue, session, settings, units, dates, updates, version, toast
  features/
    auth/                 api.ts, AuthShell
    diet/                 api/{queries,mutations}, components/, logic/{prompt,parse,totals,weight}, state/{draft,day}
    workouts/             api/, components/, logic/{strength,restNotifications}, state/{active,restPrefs,picker}, data/exercises.generated.ts
    runs/                 api.ts, components/, logic/geo.ts, state/run.ts, tracking.ts, task.ts, config.ts
    profile/              sync.ts (settings <-> profiles row), account.ts, components/
assets/exercises/<id>/    Bundled free-exercise-db images (0.jpg start, 1.jpg end)
scripts/                  generate-icons.mjs, fetch-exercises.mjs
supabase/                 config.toml, migrations/
.github/workflows/deploy.yml + .github/scripts/
```

## Data layer (important)

- **All reads/writes go through `src/lib/db.ts`.**
  - `useRows({ table, key, fetch, match, sort })` — TanStack Query keyed `[table, ...key]`. `fetch` hits Supabase; `match` is the same filter in JS (used to overlay pending local writes and to update caches optimistically).
  - `save(table, fullRows)` / `remove(table, ids)` — never block on the network: the op is persisted in the **offline queue** (`src/lib/queue/`), applied to every cached query of that table instantly, then flushed FIFO to Supabase (on enqueue, reconnect, app foreground, every 20 s). Network errors retry forever; server rejections retry 4× then move to `failed` (visible in Profile → Sync).
  - Writes are **upserts of full rows** (all NOT NULL columns) — always spread the existing row: `save('foods', { ...food, is_favorite: true })`.
  - When deleting a parent, also `remove()` its children explicitly so local caches update instantly (server cascades anyway).
- IDs are client-generated UUIDs (`newId()` in `src/lib/id.ts`).
- In-progress **workout** (`features/workouts/state/active.ts`) and **run** (`features/runs/state/run.ts`) are local-first Zustand stores persisted to AsyncStorage; they survive app kill. They're written to Supabase only when finished.
- Settings live in `src/lib/settings.ts` (persisted) and mirror to the `profiles` row (`features/profile/sync.ts`).

## Data model (Postgres, all with `id uuid`, `user_id`, `created_at`, `updated_at`, RLS own-rows)

| table | notes |
|---|---|
| profiles | one row per user, `id = user_id`; units, theme, diet targets, water goal, default rest, `exercise_rest` jsonb |
| exercises | custom exercises only (built-ins are bundled in the app) |
| workout_templates → template_exercises | `sets` jsonb `[{reps, weight_kg}]`; `exercise_id` is text (bundled id or custom uuid) |
| workouts → workout_exercises → sets | sets carry denormalized `workout_id`, `exercise_id`, `performed_at`, `is_pr` |
| foods | single foods, macros per serving, `is_favorite` |
| saved_meals → saved_meal_items | reusable meals, logged with a portion multiplier |
| meal_entries → meal_entry_items | `date`, `slot` (breakfast/lunch/dinner/snacks); items carry denormalized `date` |
| water_logs | `date`, `amount_ml` |
| weigh_ins | `date`, `weight_kg` (one per date by convention) |
| runs | `polyline` (Google encoded, precision 5), `splits` jsonb (per km), `points` jsonb `[[t_ms, lat, lng, alt, seg], …]` |

RPC `delete_my_data()` deletes all of the caller's rows.

## Deploy (how updates reach the phone)

`.github/workflows/deploy.yml`, on push to `main` / `claude/**` (+ manual dispatch):
1. **checks** — `npm ci`, `tsc`, `expo lint`, `jest`, `expo-doctor` (3 tries), `expo export --platform android`.
2. **database** — Supabase CLI 3.2.0 (pinned; v3 needs `--remote`) `link` + `db push --remote --include-all --yes` (applies new migrations). Prints `supabase gen types` output to the log.
3. **app** — syncs `EXPO_PUBLIC_SUPABASE_*` secrets into the EAS `preview` environment; computes the runtime fingerprint (`expo-updates runtimeversion:resolve`); if **no Android preview build exists for that fingerprint** → `eas build --profile preview --no-wait` (summary says **NEW APK REQUIRED** + link); then always `eas update --channel preview --environment preview`.
   The commit subject and short SHA are embedded as `EXPO_PUBLIC_UPDATE_MESSAGE` / `EXPO_PUBLIC_COMMIT_SHA` (shown in Profile).

In the app (`src/lib/updates.ts`): on launch and on every return to foreground it checks/fetches updates and shows **"Update ready — tap to restart"**. Profile shows build label, update id, message, created-at, channel, runtime version and a *Check for updates* button. expo-updates also loads downloaded updates on the next cold start, so "close & reopen twice" always works.

## Feature notes

- **Diet AI flow**: `logic/prompt.ts` builds the prompt (exact JSON shape `{"items":[{"name","amount","calories","protein_g","carbs_g","fat_g"}],"total":{…}}`); `logic/parse.ts` is the robust parser (code fences, prose, string numbers, alt keys, recomputes totals) — heavily tested. Draft state is persisted so it survives switching to ChatGPT/Claude.
- **Workouts**: Epley e1RM; PR = best working set beating historic best e1RM (not on first-ever session). Rest timer: in-app countdown + scheduled local notification (works backgrounded). Per-exercise default rest stored in `useRestPrefs` → `profiles.exercise_rest`.
- **Exercise library**: 29 exercises from free-exercise-db (public domain). Add more: append ids in `scripts/fetch-exercises.mjs`, run `npm run exercises` (JS/asset-only → OTA).
- **Runs**: one GPS path for foreground+background (`task.ts` → `useRunStore.addLocations`), filters bad fixes (accuracy > 25 m, impossible speed, jitter < 2 m). Pauses start a new segment (no distance across gaps). Foreground-service notification text refreshes every 60 s (`config.ts`). Map style URL in `runs/config.ts`.
- **Units default** from device region (`defaultUnitsForRegion`): US → imperial, GB → km+mi…, else metric.

## Decisions & assumptions (made autonomously)

- **Expo owner = `konudemirs-team`**: the given EAS project id belongs to that account (not the personal `konudemir` account); EAS refuses a mismatched `owner`.
- **Expo SDK 58** (latest stable at creation). `typedRoutes` off so `tsc` gives the same result locally and in CI.
- **Charts are custom SVG** (`src/components/Charts.tsx`) instead of react-native-gifted-charts: no extra native peer deps (it wants linear-gradient libs), full token theming, pure JS. Swap later if desired (OTA if pure JS).
- **Theme default = dark** (dark-first); user can choose System/Light/Dark.
- **Forgot password** uses a 6-digit recovery **code** (OTP) entered in-app — requires the Supabase "Reset password" email template to include `{{ .Token }}` (SETUP.md). No deep links needed.
- **"Delete account data"** deletes all rows via RPC; the auth user itself stays (deleting auth users needs a service-role key/edge function).
- **React-Compiler lint rules** (`react-hooks/set-state-in-effect`, `purity`, `refs`, `preserve-manual-memoization`) are warnings, not errors — the compiler isn't enabled.
- `fingerprint.config.js` skips npm scripts, `.gitignore` and the config `extra` section so those edits stay OTA-only.
- `expo-dev-client` is installed for the `development` profile only; preview builds are normal release APKs.
- Favorites: logged meal entries can be starred (`is_favorite`) and re-logged from the ★ tab; saved meals and foods have their own favorite flag.
- Weigh-ins: one per date (logging again for the same date updates it).

## Common tasks (recipes)

- *New screen*: add `app/<area>/<name>.tsx`; use `<Stack.Screen options={{ title }} />` inside it; build UI from `@/components`.
- *New table*: migration + RLS (copy pattern) → `database.types.ts` → `db-types.ts` alias → queries with `useRows` + mutations with `save/remove`.
- *Change colors*: edit `src/theme/colors.ts` only.
- *Change the AI prompt*: `src/features/diet/logic/prompt.ts` (keep the JSON shape; update tests).
- *Local run*: see README.md (needs a dev build because of native modules; Expo Go won't work).
