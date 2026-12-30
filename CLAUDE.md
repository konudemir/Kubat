# CLAUDE.md — Kubat

Kubat is the owner's **personal all-in-one fitness app** (Android first, plus a **web app** on Cloudflare Pages since 2026-11-27, iOS-compatible):
**Today** (home dashboard), **Workouts** (Strong-style), **Diet** (Fuel Log AI-prompt flow + extras), **Progress** (charts),
**Profile/Settings** (pushed from the avatar). Runs/GPS was **removed** on 2026-11-24 (code, routes, location permissions, map/location deps; the `runs` table and old rows remain).
The owner updates it almost exclusively by prompting Claude Code **from a phone, with no computer**.
Every push to `main` or `claude/**` deploys automatically to their phone. Optimize for: *it keeps launching*, *updates arrive*, *the next session understands the code*.

## Rules for every session (read first)

1. **Before every push run:** `npx tsc --noEmit` and `npm test` (also `npx expo lint`). CI runs these plus `expo-doctor`, `expo export`,
   the secret scan (`node scripts/secret-scan.js --history`) and the SQL tests (`supabase/tests/run.sh` on Postgres 17); a failure blocks the deploy.
   Changed a migration/RLS/function? Run the SQL tests locally too (see "Local DB check").
2. **Bump the build label** in `src/lib/version.ts` (`BUILD_LABEL = 'YYYY-MM-DD.N'`) on every change — it's how the owner confirms an update arrived (Profile → App & updates).
   **And add a release-notes entry** for that label at the top of `src/lib/releaseNotes.ts` (3–6 plain-language bullets written for the user, e.g. "New floating navbar with a + button for quick logging"). A test fails if the current label has no entry. The app shows them once in the "What's new in Kubat" sheet after the update lands, and in Profile → What's new.
3. **Prefer JS-only changes.** Anything that changes the native fingerprint needs a **new APK** (owner must install it manually):
   - adding/removing/upgrading a package with native code, `npx expo install --fix` bumps, Expo SDK upgrades
   - editing `app.config.ts` (except `extra`), config plugins, icons/splash files, `fingerprint.config.js`
   If you do this, say **"⚠️ NEW APK REQUIRED"** clearly in the commit message and in your final reply.
   Check locally: `npx expo-updates runtimeversion:resolve --platform android | jq -r .runtimeVersion` before vs after.
4. **Database changes = new migration file** in `supabase/migrations/` named `YYYYMMDDHHMMSS_description.sql` (timestamp later than all existing). **Never edit an existing migration.** Every new table needs `user_id uuid not null default auth.uid() references auth.users on delete cascade`, RLS enabled and the 4 own-rows policies `to authenticated` (copy the pattern from the initial migration), a fixture row in `supabase/tests/fixtures.inc.sql`, a line in `legal/store/data-inventory.md`, and (if it holds user data) an entry in `EXPORT_TABLES`. Child tables reference their parent with a composite `(parent_id, user_id)` FK. Then update `src/lib/database.types.ts` (CI prints freshly generated types in the *database* job log — copy them in) and `src/lib/db-types.ts` aliases. The SQL tests fail on any table that breaks these rules. See **Security & legal rules** below.
5. **Store metric, display user units.** kg, meters, ml, seconds in state/DB; convert only in UI via `src/lib/units.ts`.
6. **All design tokens live in `src/theme/tokens.ts`** (colors, spacing, type scale, radii, control/icon sizes, elevation, motion). Colors via `useTheme().c.<token>`; lint forbids raw hex elsewhere. No hard-coded spacing/font sizes/radii in screens.
   Build screens with `<Screen>` / `<TabScreen>` (keyboard avoidance, tab-bar padding) and `Sheet` for bottom sheets.
7. **No giant files** (split anything ~300+ lines). Pure logic goes in `logic/` files with Jest tests in `__tests__/`.
8. **Work on `main` and push to `main`** (owner's standing instruction since 2026-11-25): start from the latest `origin/main`
   (`git fetch origin main && git checkout -B main origin/main`) and push with `git push origin HEAD:main`, even if the session
   was set up with another branch name (e.g. `ccr-…`, which does NOT deploy). Don't leave work on side branches: `main` must
   always be the latest version. If the push is rejected, fetch and merge `origin/main` (never force-push `main`).
   Check the deploy started (GitHub Actions → Deploy) and tell the owner.
9. Never commit secrets or a real `.env` (only `.env.example`); CI's secret scan fails the build. Never create `android/` or `ios/` (CNG/prebuild only). Never create `src/app/` (Expo Router would switch its root there).
10. Use `npx expo install <pkg>` (not plain npm) so versions match the SDK.
11. **Every user-visible string is English + Turkish** (see "Language" below): wrap it in `t('English text')` and add the
    Turkish to `src/lib/i18n/tr/<area>.ts` in the same change. `src/lib/i18n/__tests__` fails on any raw English in a screen,
    a missing/English-looking Turkish string, or a `t()` evaluated at module load. No Turkish in English, no English in Turkish.
12. **Commits** (owner's standing rule, 2026-11-24): every commit uses the owner's git identity as the author
    (`git config user.name "Demir Konu"` / `user.email "182016333+konudemir@users.noreply.github.com"` — set it before the
    first commit if the session hasn't) and the message ends with exactly this trailer line, and no other co-author/session trailers:
    `Co-Authored-By: Claude <noreply@anthropic.com>`
13. **Gesture / animation worklets run on the UI thread**: inside `Gesture.*().onX(...)` (without `.runOnJS(true)`) and
    `useAnimatedStyle`, only touch shared values, plain numbers and worklets; call JS (navigation, setState, haptics, any plain
    helper) with `scheduleOnRN(fn, ...args)`. A direct call to a plain function closes the app in release builds (the
    2026-11-24.1 tab-swipe crash). `features/navigation/__tests__/workletSafety.test.ts` compiles the app like Metro and fails on it.
14. **Every change must work on both Android and the web app** (owner's rule, 2026-11-27), at phone width AND desktop width.
    - Phone-only APIs (notifications, camera, file pickers, share sheet, secure store, clipboard reads, haptics, back button,
      expo-updates) need a web fallback or must be hidden on web (`Platform.OS === 'web'`) — see "Web app" below for the
      existing ones. Never let a native-only call crash, or prompt for a permission it can't use, in a browser.
    - Screens use `<Screen>` / `<TabScreen>` / `Sheet` so they get the centered desktop column for free; a screen with its own
      layout uses `centeredColumn(useWide())` from `@/theme`. No layout that only works at 360–430 px.
    - Check it: `scripts/visual/flow.js` at phone width AND with `VW=1280 VH=800` (CI's *visual* job runs both, plus
      `smoke-desktop.json`). Add new screens/texts to `smoke.json`, desktop-only checks to `smoke-desktop.json`.
15. **Smooth + one tap = one screen** (owner's rule, 2026-12-24). Import `router` from `@/lib/nav` and `Pressable` from
    `@/components/Pressable`, never the originals (a test checks). See "Performance & tap guard".

## Stack

Expo SDK 58 (React Native 0.88, React 19.3, TypeScript 6 strict) · Expo Router (file-based, JS bottom tabs from `expo-router/js-tabs`) ·
Supabase (auth email+password, Postgres + RLS) · TanStack Query (+ AsyncStorage persistence) · Zustand (persisted local state) ·
expo-updates (runtimeVersion policy **fingerprint**) · EAS Build (APK, internal) + EAS Update (channel `preview`) ·
react-native-svg (charts/rings) · expo-notifications (rest timer) · expo-haptics · expo-keep-awake · expo-clipboard · expo-image · expo-crypto (UUIDs) ·
expo-secure-store (login session) · expo-camera (barcode scanner) · expo-sharing (export file) — the last three since APK 2026-11-25.4.

## Folder map

```
app/                      Routes only (Expo Router). Thin screens that compose feature components.
  _layout.tsx             Providers, Inter font loading, auth gate (Stack.Protected), update checks, What's new, toasts, background task import
  index.tsx               Redirect -> /today or /sign-in
  (auth)/                 sign-in, sign-up, forgot-password
  (tabs)/                 today, workouts, diet, progress (custom floating tab bar, + button in the middle)
  profile.tsx             Profile/settings (pushed from the avatar on Today)
  calendar.tsx            Month calendar (markers + monthly summary); day/[date].tsx = everything for one day + log to it
  onboarding.tsx          Setup flow (one question per screen; shown while profiles.onboarding_completed = false)
  workout/                active, summary, history, calendar (month of workout days), [id], template/[id] (editor),
                          routine/[id] (a saved workout's page: exercises + sets, sticky Start Workout)
  exercises/              index (library, ?pick=1 mode), [id] (about/history/progress), new
  diet/                   add (AI prompt + quick add), review (edit before save), scan (barcode), weight, weekly, foods (= My ingredients), saved-meals, saved-meal/[id]
  recap.tsx               Month / year recap (from Progress)
  muscles.tsx             3D muscle map (from Progress → Strength): period Week/Month/Year/Days, turnable body, detail, list
  burn.tsx                Calories burned calculator (Today row + quick add; local state only, writes nothing)
  ask-ai.tsx              Ask AI about your progress (Today row under Calories burned): period + scope → text for an AI chat
  drinks/                 index (today's caffeine + alcohol log), promille (blood alcohol what-if, saves only on Save)
  share.tsx               Share a progress card (period + chosen stats → 1080×1350 image)
  body/                   log (log measurements for a date), [key] (one measurement: trend + history)
src/
  components/             Shared UI kit (Icon [Lucide], Text/Num/Label/Caps, Button, Card/SectionHeader, ListItem/Rows/Divider,
                          PressableScale, Input/NumberCell, Sheet, TabScreen, Charts, Progress, Odometer, TrendArrow, Shimmer,
                          SwipeToDelete, MetricTile, Avatar, MonthGrid, CalendarSheet, States (EmptyState, Skeleton, SkeletonRows), Toasts, UpdateBanner;
                          Charts.tsx = LineChart/Sparkline/Legend, BarChart.tsx, chartHooks.ts)
  theme/                  tokens.ts (ONLY place for colors + all tokens; contrast test in __tests__), fonts.ts (Inter), index.tsx (useTheme),
                          layout.ts (useWide / isWideWidth / centeredColumn — desktop web layout, tested)
  lib/                    supabase client, db access layer, offline queue, session, settings, units, dates, updates, version,
                          releaseNotes (+ releaseNotesTr), haptics, chart (pure chart math), toast, secureStorage + chunkedStore (auth session),
                          i18n/ (t/tp/tk, language store + persist, tr/*.ts Turkish strings, guard tests)
  features/
    auth/                 api.ts, AuthShell
    diet/                 api/{queries,mutations}, components/, logic/{prompt,parse,totals,weight,amount,ingredient,ingredients}, state/{draft,day}
    workouts/             api/, components/, logic/{strength,restNotifications,tracking,superset}, state/{active,restPrefs,picker},
                          data/ (exercises.ts core 29 + coaching.ts tips/mistakes, extendedUpper/extendedLower.ts, make.ts x() helper,
                          taxonomy.ts MUSCLES/EQUIPMENT, index.ts ALL_BUILTIN_EXERCISES = 113; library test;
                          weights/{upper,lower}.ts = per-exercise muscle weights, the source of truth for muscles)
    reminders/            logic.ts (planReminders/diffSchedule/shouldOfferWeighReminder, tested), copy.ts, sync.ts, useReminderSync.ts,
                          components.tsx (DailyReminderRow, WaterReminderRow, WeighReminderOffer)
    checkin/              logic.ts (buildCheckin, defaultCheckinWeek, tested) → app/checkin.tsx (Weekly check-in)
    profile/              sync.ts (settings <-> profiles row), account.ts, components/ (ProfileHero, StatsRow, GoalsCard, SettingsGroups, SettingsSections)
    body/                 body measurements: api.ts, logic/measurements.ts (series/summary/merge), components/ (BodyCard, MeasurementsChart), types.ts
    today/                Today dashboard: logic/today.ts (greeting, streak, week strip, template suggestion), components/
    progress/             logic/aggregate.ts (ranges, weekly buckets, nutrition summary, heatmap), components/ (Body/Strength/Nutrition, Heatmap)
    navigation/           TabBar.tsx (floating bar + center +), SidebarNav.tsx (wide/desktop web: sidebar instead of the bar), WorkoutMiniBar.tsx (minimized workout above the tabs),
                          tabs.ts (TAB_ORDER, swipeTarget), TabSwipe.tsx (swipe between tabs)
    export/               logic.ts (buildExport, tested), api.ts (fetch/share/save), ExportSheet.tsx
    import/               logic/{csv,workouts,backup}.ts (tested), api.ts (pick file, save via queue), ImportSheet.tsx
    fasting/              logic.ts (tested), api.ts (fasts table + goal notification), FastingCard, FastingToggleRow
    recap/                logic.ts (periodRange, buildRecap, tested) → app/recap.tsx
    muscles/              3D muscle map: logic/{regions (21 body regions, taxonomy ↔ regions), stimulus (weekly fractional sets,
                          levels, tested), importance (missed-muscle colors, tested), lookup, bodyModel (3D tubes + muscle outlines), body3d (projection, tested)},
                          useMuscleScores, components/ (Body3D, MuscleParts, MuscleGaps, MuscleMapCard, MuscleWeightsCard, MuscleScience)
    steps/                real step count from Health Connect (Android): logic.ts (tested), source(.android).ts, useMeasuredSteps, StepsSheet, HealthStepsRow
    burn/                 calories-burned helper: logic/{calc,catalog}.ts (tested), useBurnBase.ts, labels.ts, components/ → app/burn.tsx
    askai/                logic/{range (day/week/month/custom, Parts gym/food/water/weight/body/creatine/fasting/me), body + extras (report sections), report (buildProgressReport, tested), strings (EN/TR report text)},
                          useProgressReport.ts, components/{AskAiActions (Open in AI sheet + Copy), PartPicker (what to send tiles)}
    premium/              api.ts (usePremium, requestAiMeal), logic.ts (aiErrorMessage)
    drinks/               logic/{catalog,calc,promille} (tested), api.ts (drink_logs, optional meal link), components/ (AddDrinkSheet, DrinksCard)
    streaks/              logic.ts (daily/weekly runs, tested), useStreaks.ts, StreaksCard (Today)
    share/                logic.ts (periods, stat keys, tested), ShareCardSvg.tsx, api.ts (SVG → PNG → share sheet / web download)
    widget/               Android home-screen widget: logic.ts (tested), TodayWidget.tsx, handler.tsx, sync.tsx (useWidgetSync)
    quickadd/             QuickAddSheet.tsx (+ button: start workout, log meal, weigh-in, creatine (above water), water, repeat last meal, templates)
    calendar/             logic/calendar.ts (markers, month summary, local-day placement, tested), useCalendarData.ts,
                          components/ (DayPickerSheet = shared date picker with markers, DaySections)
    onboarding/           logic/plan.ts (BMR/TDEE/targets, tested), state.ts (persisted draft), seed.ts, components/ (Ruler, Bits, Confetti), steps/
    whatsnew/             logic.ts (which notes to show), store.ts (last seen label), WhatsNew.tsx (sheet + host)
    tdee/                 logic.ts (adaptive maintenance, tested), useMaintenance, useAutoTargets, MaintenanceCard
    creatine/             api.ts (creatine_logs, stable ids per day), CreatineCard (Diet), CreatineSetupSheet, useCreatineMarker
    legal/                logic.ts (consent versions/status, age gate, calorie floor — tested), api.ts (useConsents, recordConsents,
                          withdraw, deleteAccount), lang.ts + strings.ts (EN/TR legal UI), markdown.ts, data/*.generated.ts
                          (documents from /legal, licences), components/ (ConsentCheck, LegalMarkdown, HealthDisclaimer, AiNoticeSheet)
    auth/password.ts      8-char minimum + strength hint (tested)
  features/workouts/figures/  exercise pictures drawn in code: skeleton.ts (pure geometry + ik()), build.ts (body() IK pose builder),
                          poses.ts (core figures + merges extra/{upper,lower,cardio}.ts), extra/kit.ts helpers, ExerciseFigure.tsx
app/consent.tsx, privacy.tsx, delete-account.tsx, licenses.tsx, legal/[id].tsx, (auth)/confirm-email.tsx
legal/                    DRAFT legal texts (en/, tr/: privacy, health-consent, terms) + store/ (Play checklist, data inventory)
web/                      static pages deployed with the web app: delete-account/ (Play deletion page), legal/ (generated HTML),
                          index.html (→ /about), config.js (template; filled at deploy)
scripts/                  generate-icons.mjs + brand-svg.mjs (bull logo → all icon/splash PNGs), secret-scan.js, build-legal.js (npm run legal), build-licenses.js (npm run licenses),
                          build-web-site.js (merges web/ into the Expo web export for Cloudflare Pages, tested), visual/ (Playwright smoke test)
supabase/                 config.toml, migrations/, functions/{ai-meal,delete-account}, tests/ (SQL tests + run.sh)
.github/workflows/deploy.yml + .github/scripts/
```

## Language (English + Turkish, 2026-11-23)

- **One app language for everything** (UI, legal screens, notifications, AI prompt, exercise library, release notes):
  `src/lib/i18n` — `useLangPref` (Profile → Preferences → Language: Phone / English / Türkçe; device-only, saved by
  `i18n/persist.ts` as `kubat-lang`; Phone = Turkish when the phone is Turkish, else English). Changing it re-mounts the root
  Stack (`key={lang}`) so every screen re-renders, then reopens Profile.
- **`t('English text', { vars })`** — the key IS the English text; Turkish lives in `src/lib/i18n/tr/{common,today,diet,workouts,muscles,
  profile,progress,onboarding,auth,legal,misc}.ts` (merged in `tr/index.ts`). `tp(n, '{n} set', '{n} sets')` for counts
  (Turkish never pluralizes after a number; it translates the plural key). `tk('Text')` marks a string in a module-level
  constant; call `t(x)` where it is shown, or use a getter (`get label() { return t('All'); }`) — never `t()` at module load.
  A key may carry a context after `|` when one English word needs different Turkish ("Workouts|tab" shows "Workouts" in English,
  "Antrenman" in Turkish — used to keep tab/tile labels short).
- Turkish UI uses informal **"sen"** everywhere (legal *documents* in `/legal/tr` stay formal). Turkish gym terms, no English
  loanwords where a Turkish word exists (Halter, Dambıl, Girya, Ön köprü, Azaltmalı set; set tags I/A/T instead of W/D/F).
- Numbers/dates follow the language: `trimNumber`/`groupNumber`/`fixedNumber` (Turkish "82,5", "2.200"), `formatDistance`;
  `lib/dates` month/day names (`monthNameLong`, `dowLong`, `weekdayInitials`), `formatTime` (24 h), `localeTag()` for
  `toLocale*`. `parseDecimal` accepts comma and dot.
- Exercises: Turkish name/steps/tips/mistakes in `features/workouts/data/tr/exercises{1-4}.ts` (test: every exercise, same counts);
  built-in exercise objects expose them via getters; `exerciseDisplayName(id, storedName)` shows the localized name for rows that
  store `exercise_name`. `muscleLabel` / `equipmentLabel` / `musclesLabel` for taxonomy keys. Search also matches English names.
- AI prompt: `buildMealPrompt()` has an English and a Turkish version (JSON keys stay English; both markers are rejected by the
  clipboard check). Server error text (Supabase auth, Edge Functions) is English: shown only when the app is English.
- Release notes: add the Turkish entry to `src/lib/releaseNotesTr.ts` with every new English entry (test checks counts).
- Legal: `legalLang()` = app language; `features/legal/strings.ts` keeps its own EN/TR table. Delete confirmation word is
  DELETE / SİL (`deleteWordMatches`, also accepts SIL); document versions display as "(draft)" / "(taslak)" (`versionLabel`).
- Visual check in Turkish: `LOCALE=tr-TR` for `scripts/visual/flow.js` (see its README).

## Swipe between tabs (2026-11-23) + Android back (2026-11-24)

- `features/navigation/TabSwipe.tsx` (inside every `TabScreen`): a horizontal pan anywhere on a tab screen moves to the
  next/previous tab in `TAB_ORDER`. It uses manual activation: `swipeIntent(dx, dy)` (tested) activates only when the move is
  clearly sideways and fails as soon as it looks vertical, so scrolling never changes tabs (`features/navigation/tabs.ts`, `swipeTarget` tested); the content follows the finger a
  little and tabs change with a full sideways slide (`sceneStyleInterpolator` in `app/(tabs)/_layout.tsx`).
- The gesture worklets only collect numbers; `finish` (JS thread, via `scheduleOnRN`) picks the tab with `swipeTarget` and
  navigates. Touches that start within `EDGE_ZONE` (24 dp) of the left/right edge are ignored (`inEdgeZone`, Android back gesture).
  `tabIndexOf` only matches an exact tab path (`/diet`, not `/diet/add`).
- **Back** (`useTabBack` in the tabs layout, `back.ts` `backAction` tested): another tab → Today; Today → toast "Press back
  again to exit", a second press within 2 s closes the app. Pushed screens and open sheets keep their own back.
- Horizontal gestures inside must win over it: use `useTabSwipeGesture()` and `blocksExternalGesture(tabSwipe)` (done for
  SwipeToDelete rows — Diet and Today meal rows (`deleteMealWithUndo`), chart scrubbing, `ChipRow`, and Diet's date bar `DayFling` — on Diet, swiping the date changes the day).

## Performance & tap guard (2026-12-24)

- **Tap guard** (`lib/navGuard.ts`, tested): `router.push/back/dismiss` mark a screen change as pending; until it lands (root layout
  `useNavGuard`, navigation `state` event) + 300 ms, every press (`Pressable`, `PressableScale`, `Text onPress`) and every further
  push/back is ignored, so a double tap never opens, saves or goes back twice. `replace`/`navigate` always pass (gates, tabs).
- **Exercise library** is built once and shared (`exerciseLibrary`, keyed by custom rows + language); search text is cached per
  exercise. Sort ISO dates with `cmp` (`lib/order.ts`), not `localeCompare` (very slow on Hermes); names people read keep a collator.
- **Figures**: `figures/paths.ts` merges a frame into a few filled paths (each SVG node is a native view); the crop is cached per
  exercise; the moving figure stops while its screen is covered (`useFocused`).
- **Live workout**: `ExerciseCard` is memoized with plain props and reads the store via `getState()`: never subscribe a card to the
  whole store or pass it new objects. `RestDock` ticks only during a rest.
- **Query cache** is saved by `lib/idlePersister.ts` (3 s after the last change, ≤ 20 s, and on background), not every 2 s.
- `useSettled()` = false while a screen slides in; put heavy below-the-fold parts behind it. Pull-to-refresh spinners go through
  `usePullRefresh` (only a real pull shows them).

## Data layer (important)

- **All reads/writes go through `src/lib/db.ts`.**
  - `useRows({ table, key, fetch, match, sort })` — TanStack Query keyed `[table, ...key]`. `fetch` hits Supabase; `match` is the same filter in JS (used to overlay pending local writes and to update caches optimistically).
  - `save(table, fullRows)` / `remove(table, ids)` — never block on the network: the op is persisted in the **offline queue** (`src/lib/queue/`), applied to every cached query of that table instantly, then flushed FIFO to Supabase (on enqueue, reconnect, app foreground, every 20 s). Network errors retry forever; server rejections retry 4× then move to `failed` (visible in Profile → Sync).
  - Writes are **upserts of full rows** (all NOT NULL columns) — always spread the existing row: `save('foods', { ...food, is_favorite: true })`.
  - When deleting a parent, also `remove()` its children explicitly so local caches update instantly (server cascades anyway).
- IDs are client-generated UUIDs (`newId()` in `src/lib/id.ts`).
- In-progress **workout** (`features/workouts/state/active.ts`) is a local-first Zustand store persisted to AsyncStorage; it survives app kill and is written to Supabase only when finished.
- **Dropped columns**: `lib/queue/sanitize.ts` (`stripDroppedColumns`, tested) removes columns that no longer exist on the server (today: `micros`) from queued upserts right before sending, so old queued ops / rows spread from old cache still sync. Add an entry there whenever a migration drops a column the app used to send.
- Settings live in `src/lib/settings.ts` (persisted) and mirror to the `profiles` row (`features/profile/sync.ts`).

## Drinks, alternatives, streaks, share, widget (2026-12-13.2)

- **Drinks** (`drink_logs`: `kind` caffeine/alcohol, `volume_ml`, `abv_pct`, `caffeine_mg`, `alcohol_g`, `calories`,
  `meal_entry_id` = soft link to the meal that carries its calories when "count in my food log" is on; `deleteDrink` removes
  that meal too). Diet `DrinksCard` (hidden by `settings.drinksTracker`, Preferences switch), Quick add "Drink" tile.
  Caffeine: 5 h half-life, 400 mg/day. Alcohol g = ml × ABV × 0.789; standard drink 10 g.
- **Promille** (`app/drinks/promille.tsx`, `logic/promille.ts`, tested): Widmark (r 0.68 m / 0.55 f / 0.6 unknown), 30 min
  absorption per drink, −0.15 ‰/h, limit 0.5 ‰. Starts from logged alcohol of the last ~24 h; added/removed drinks and the
  About-you weight/sex are screen state only until **Save** (adds/deletes `drink_logs`). Always shows a not-for-driving disclaimer.
- **Exercise alternatives** (`workouts/logic/alternatives.ts`, tested): per template exercise (`template_exercises.alternatives`
  jsonb string[]) or per exercise for every workout (`profiles.exercise_alternatives` jsonb `{id: [ids]}` ↔ `useRestPrefs.altsByExercise`).
  In a live workout `ActiveExercise.baseId` + options = base, template alts, global alts; `ExerciseSwitcher` (Pan, worklet →
  `scheduleOnRN`) swipes the card: left = next option, right = previous (wraps). `switchExercise` stashes the current sets per
  option in `stash`; `expandAlternatives` writes every option that has a completed set when finishing (and for header stats).
  Edit: exercise menu → Alternatives, template editor, exercise page About tab.
- **Streaks** (`features/streaks`, Today when viewing today): food logged, protein ≥ 90 %, water goal, weekly workout goal,
  creatine (if set up), alcohol-free (if drinks tracked); current + best over 120 days; today empty doesn't break a run.
- **Share card** (`app/share.tsx`, Progress list item, Recap header, Workout summary): day/week/month/year ending on any day,
  up to `MAX_STATS` stats; rendered with react-native-svg `toDataURL` → expo-sharing; web = canvas → Web Share / download.
- **Widget** (`react-native-android-widget`, ⚠️ native, APK 2026-12-13.2): root `index.ts` is the entry (`package.json main`)
  and registers the widget task handler on Android. `useWidgetSync` (tabs layout, Android only) writes a snapshot to
  AsyncStorage `kubat-widget` and calls `requestWidgetUpdate`; `clearWidget()` on sign-out. Widget `KubatToday` 4×2, 30 min refresh.

## Data model (Postgres, all with `id uuid`, `user_id`, `created_at`, `updated_at`, RLS own-rows)

| table | notes |
|---|---|
| profiles | one row per user, `exercise_units` jsonb (kg/lb per exercise); `id = user_id`; `is_premium` (set by hand in Supabase; a trigger ignores it from app requests, app never sends it — `ProfileWrite`); `display_name`, onboarding answers (`onboarding_completed`, `sex`, `birth_year`, `height_cm`, `goal`, `goal_weight_kg`, `goal_pace`, `activity_level`), creatine setup (`creatine_setup_done`, `_used_before`, `_frequency`, `_dose_g`, `_since`), units, theme, diet targets, water goal, default rest, `exercise_rest` jsonb |
| exercises | custom exercises only (built-ins are bundled in the app) |
| workout_templates → template_exercises | `sets` jsonb `[{reps, weight_kg}]`; `exercise_id` is text (bundled id or custom uuid); `archived_at` (Archived section, hidden from quick-add / day logging) |
| workouts → workout_exercises → sets | sets carry denormalized `workout_id`, `exercise_id`, `performed_at`, `is_pr` |
| foods | **My ingredients** (UI name since 2026-12-01): `serving` = amount text the macros are for, `is_favorite`, `last_used_at` (orders lists + AI prompt) |
| saved_meals → saved_meal_items | reusable meals, logged with a portion multiplier |
| meal_entries → meal_entry_items | `date`, `slot` (breakfast/lunch/dinner/snacks); items carry denormalized `date` |
| water_logs | `date`, `amount_ml` |
| weigh_ins | `date`, `weight_kg` (one per date by convention) |
| body_measurements | `date` (one per date by convention), `waist_cm`, `chest_cm`, `hips_cm`, `arms_cm`, `thighs_cm`, `neck_cm`, `body_fat_pct` — all nullable |
| creatine_logs | one row per day taken: `date`, `dose_g`; id = `stableUuid(uid:creatine:date)` (tap again = delete) |
| diet_day_flags | answer to "Was <date> a full day of eating?": `date`, `status` full/partial/skipped; id = `stableUuid(uid:dayflag:date)` |
| runs | legacy (feature removed 2026-11-24): `polyline`, `splits`, `points`. No code writes it; still exported/deleted |
| consents | **append-only** (select + insert only, no update/delete grants): `type` terms/privacy/health_consent/ai_notice, `action` accepted/acknowledged/withdrawn, `document_version`, `locale`, `app_version`, `created_at` = server time. Written by direct insert (never the queue) and by the sign-up trigger |
| fasts | fasting timer: `started_at`, `ended_at` (null = running), `target_hours` (1–72) |
| drink_logs | `date`, `logged_at`, `kind`, `name`, `volume_ml`, `abv_pct`, `caffeine_mg`, `alcohol_g`, `calories`, `meal_entry_id` (soft link, no FK) |
| ai_usage | per user per UTC day `requests` (ai-meal rate limit). Users can only read; written by `ai_usage_take()` (service role) |

RPC `delete_my_data()` deletes all of the caller's rows in every user table except `consents`/`ai_usage` (keeps the login).
`delete_user_account(uid)` (service role only) deletes every row in every user table; the `delete-account` Edge Function calls it
and then deletes the auth user. Trigger `on_auth_user_created_legal` refuses sign-ups without Terms + health consent or under 18.

## Deploy (how updates reach the phone)

`.github/workflows/deploy.yml`, on push to `main` / `claude/**` (+ manual dispatch):
1. **checks** — secret scan (tree + history), `npm ci`, `tsc`, `expo lint`, `jest`, `expo-doctor` (3 tries), `expo export --platform android`.
   **visual** (parallel, not a gate) — web build + `STRICT=1 node scripts/visual/flow.js` with `scripts/visual/smoke.json` (opens every
   main screen against the mock Supabase; fails on a page crash or a missing `expect` text); screenshots uploaded as an artifact.
   Add new screens/texts to `smoke.json`.
   **db-tests** (parallel) — all migrations on a throwaway Postgres 17 + `supabase/tests/*.test.sql` (RLS isolation, deletion, consents).
2. **database** (needs checks + db-tests) — Supabase CLI 3.2.0 (pinned; v3 needs `--remote`) `link` + `db push --remote --include-all --yes` (applies new migrations), deploys the `ai-meal` and `delete-account` functions. Prints `supabase gen types` output to the log.
3. **web** (main only, needs checks + database) — `expo export --platform web` + `node scripts/build-web-site.js dist`
   (adds web/ pages, `_headers`, fills web/config.js), then `wrangler pages deploy` to the Cloudflare Pages project
   `kubat` (`vars.CF_PAGES_PROJECT`). Skipped (not failed) until the `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secrets exist. SETUP.md §6.
4. **app** — syncs `EXPO_PUBLIC_SUPABASE_*` secrets into the EAS `preview` environment; computes the runtime fingerprint (`expo-updates runtimeversion:resolve`); if **no Android preview build exists for that fingerprint** → `eas build --profile preview --no-wait` (summary says **NEW APK REQUIRED** + link); then always `eas update --channel preview --environment preview`.
   The commit subject and short SHA are embedded as `EXPO_PUBLIC_UPDATE_MESSAGE` / `EXPO_PUBLIC_COMMIT_SHA` (shown in Profile).

Web app: no OTA — `lib/webUpdate.ts` compares the hashed entry script of a fresh `/` with the running one on launch/foreground
and shows "Update ready · click to reload" (`applyUpdate` reloads the page).
In the app (`src/lib/updates.ts`): on launch and on every return to foreground it checks/fetches updates and shows **"Update ready — tap to restart"**. Profile shows build label, update id, message, created-at, channel, runtime version and a *Check for updates* button. expo-updates also loads downloaded updates on the next cold start, so "close & reopen twice" always works.

## Web app (2026-11-27)

- Same code, `react-native-web` via the Expo web export (single-page app). Hosted on Cloudflare Pages (deploy job **web**).
  Site: `/` = the app (every unknown path falls back to index.html — so never add a `404.html`), `/about` (web/index.html),
  `/legal/{en,tr}/*.html`, `/delete-account/` (static Play deletion page — a hard reload of the in-app `/delete-account`
  route shows it too). `_headers`: hashed bundles immutable, the shell `no-cache`, nosniff/frame-deny.
- **Desktop layout** (window ≥ `layout.wideMinWidth` 900 px, `useWide()`): the tabs layout sets `tabBarPosition: 'left'` and
  renders `SidebarNav` (brand, Quick add, the 4 tabs, minimized workout, Profile) instead of `FloatingTabBar`;
  `useTabBarSpace` drops the bar space; `Screen`/`TabScreen`/live workout center at `contentMaxWidth` 760, sheets/banners/
  rest dock at `sheetMaxWidth` 560 / the column, auth + onboarding at `formMaxWidth` 480. Toasts sit at the bottom.
  Phones never reach 900 dp, so Android is unchanged.
- **Auth**: session in localStorage (`authStorage` = AsyncStorage on web); every auth flow uses 6-digit codes, so only the
  Supabase Site URL / Redirect URLs need the web address (SETUP.md §6). Edge Functions send CORS headers.
- **Web fallbacks (phone-only features)**: reminders + weigh-in reminder offer hidden (`REMINDERS_SUPPORTED`), Profile shows
  "Reminders work in the Android app"; `ensureNotificationPermission` → false (rest countdown + fasting ring still work, no
  notification); barcode screen = typed number only; clipboard auto-read (`ClipboardWatcher`) off + its Profile toggle hidden
  (paste by hand / Paste button); import uses an `<input type=file>`; export downloads the .json; Android back / exit toast /
  haptics are no-ops; secure store → localStorage; crash log + live workout say "this browser".

## Navigation & design system

- **Tabs**: Today · Workouts · [ + ] · Diet · Progress (`app/(tabs)/_layout.tsx`, `TAB_ITEMS` in `features/navigation/TabBar.tsx`).
  The bar is a custom `tabBar` for `expo-router/js-tabs`, absolutely positioned (floating) — **every tab screen must use
  `<TabScreen>` or `<Screen tabs>`** so content gets bottom padding (`useTabBarSpace()`). The center + is not a route; it opens `QuickAddSheet`.
  Default tab = Today (`unstable_settings.initialRouteName` + `app/index.tsx`). Profile = `app/profile.tsx`, pushed from the avatar.
- **Design system** (Part 4 overhaul, 2026-11-21 — "calm, data-first"):
  - **Tokens** (`theme/tokens.ts`): spacing 4/8/12/16/24/32 (`xs…xxl`); type scale 12/14/16/20/28/40 (`xs, sm, md, lg, xl, display`)
    with per-size line height, tracking and `maxFontScale` (caps system font scaling so numbers don't truncate); radii
    `sm 8` (inputs, set rows) / `md 14` (buttons, chips, tiles) / `lg 22` (cards, sheets, tab bar) + `pill` for circles;
    `control` heights 32/36/48/56; `icon` sizes 16/20/24 + one stroke (1.75); `elevation` 0–3 = bg / surface / surfaceRaised
    (no shadows); `motion` fast 150 / base 220, critically damped spring (no overshoot), `pressScale 0.98`, `pressedOpacity 0.6`.
  - **Color — "Desert Clay" (light) + "Ember Night" (dark)** (owner's pick, 2026-11-22.5; light is the default; Theme is
    Light/Dark only — no System). Light = clay paper `#F1E6DA`, cream cards, terracotta accent + calories `#B0431F`.
    Dark = warm charcoal `#15110E`, amber accent + calories `#FF9F43` (dark text on it).
    **Category colors, used the same everywhere** (rings, bars, charts, calendar dots, tags): calories = mint/lime, protein =
    raspberry, carbs = honey, fat = violet (light) / teal (dark), water = blue, workouts = ember (also runs/route). Key cards use a
    soft category tint (`Card tone="calories" | "water" | "workouts"` → `…Soft`): calorie card, water card, Workouts "This week".
    `Card outlined` adds a 1 px edge (`caloriesEdge` for the calories tone, else `border`) — used by `CalorieHero` because
    `caloriesSoft` is close to the light `bg` (owner request 2026-11-24). Still no shadows.
    Weight/body data is neutral ink. Selection states are neutral-inverted (ink fill). Semantic success/warning/danger only where
    they mean something. `__tests__/contrast.test.ts` checks AA text on every surface and tint, 3:1 for category colors, both
    themes. Settings v4 drops the old palette preview and maps System → Light. Splash = light clay `#F1E6DA` with the bull icon tile (also in phone dark mode); notification color terracotta (2026-11-24, app.config.ts).
  - **Type**: Inter, tabular figures on every `<Text>` and `useFontStyle()` input. `<Num value unit>` = big number + smaller muted
    unit on the same baseline ("82.4 kg"); xl/display numbers are bold for contrast. The wordmark size is `brand.wordmark`. `Label` = small muted sentence-case label; `Caps` = table headers only.
    Weights: regular/medium/semibold/bold (no 800).
  - **Icons**: Lucide only (`components/Icon.tsx`, deep imports, semantic names like `plus`, `dumbbell`). Add one = one line there.
    No emoji in UI copy.
  - **Surfaces**: cards = surface, no border, no shadow; lists = rows with hairline `Divider`/`Rows`; settings = small label above a
    card of rows. No gradients or glows anywhere (charts are lines + hairline grid; Sparkline has no fill).
  - **Motion**: only meaningful things animate — calorie `Odometer`, `WaterGlass`, set completion (row tint + check pop), new-PR
    toast, just-logged row highlight; confetti only on the onboarding plan reveal. Everything else: ≤220 ms eased fades/slides.
    `AnimatedNumber` no longer counts (kept for call sites).
  - **Press & haptics**: controls use `PressableScale` (eased 0.98 scale); rows dim (`pressedOpacity`). `haptic.tap` (light) for taps,
    `haptic.select` for pickers, `haptic.success` for saves/sets/PRs — `toast.success` fires it automatically (deduped 400 ms).
  - **Profile avatar**: `ProfileAvatar` (tap → /profile) sits top right on every tab screen (`TabScreen` adds it to the large
    title row and the compact bar; Today has it in its own header).
  - **Headers**: one native-stack header everywhere (bg = screen bg, centered semibold title, minimal back chevron); tab roots use
    `TabScreen` (large title → compact bar). The live workout has its own pinned header (it's full-screen).
  - **Skeletons** mirror real layouts (`SkeletonRows` = ListItem rows; Diet day + Workouts templates have dedicated ones).
  - Reanimated: write shared values from JS handlers with `sv.set(...)`; call JS from worklets with `scheduleOnRN`.

## Feature notes

- **Confirmations**: `confirm(title, message, confirmText)` (`lib/confirm.ts`) shows Kubat's own sheet (`ConfirmHost` in the root
  layout; red button for delete/discard/remove/withdraw/sign out). **Never use `Alert` or other native dialogs.**
- **Clipboard auto-read (AI flow)**: copying the prompt sets `draft.promptCopiedAt`; `ClipboardWatcher` (AppState → active, or screen
  focus, within 30 min) asks once (`settings.clipboardAccess` ask/allow/never, device-only, toggle in Preferences), reads after
  400 ms (Android focus), and only uses text that passes `logic/clipboard.ts` `clipboardMealAnswer` (tested: rejects our prompt,
  the zero template, non-JSON). Then the normal parse → Review.
- **Export**: Profile → Your data → Export my data (`features/export`). `buildExport` (pure, tested) = every table + pending queue
  ops overlaid. Share = the .json written to `Paths.cache` + `expo-sharing` (any size); Save as file = `Directory.pickDirectoryAsync()`.
- **Import** (2026-11-25, Profile → Your data → Import data, `features/import`): `File.pickFileAsync` (expo-file-system, no new
  module) → a Kubat export (`parseBackup`: format/version check, drops profiles/consents/ai_usage/runs and `user_id`; upserted
  through `save()` in `batchesOf` same-column groups of ≤ 500) or a Strong / Hevy CSV (`parseWorkoutCsv`: `;`/`,` CSV; `strong.ts` `strongRow` maps
  all known Strong layouts to one, drops Rest Timer/Note rows; Strong weights in the file's unit, else the one picked in the sheet, or lb for
  machines with "Always pounds"; `strongNames.ts` = Strong names of bundled exercises, Hevy kg/lb + km/mi columns, set types W/D/F). `workoutImportRows` gives stable ids
  (`stableUuid(uid:import:start:name)`), so importing twice adds nothing; exercises match built-ins/custom ones by `nameKey`
  (sorted words without brackets: "Bench Press (Barbell)" = "Barbell Bench Press"), others become custom exercises. PRs are
  not recomputed for imported sets.
- **Barcode scanner** (2026-11-25.4, needs that APK): Add meal → Scan a barcode → `app/diet/scan.tsx` (`CameraView`, EAN/UPC;
  or type the number) → `lookupBarcode` (`world.openfoodfacts.org/api/v2/product/<code>`, only the code is sent, User-Agent
  "Kubat/1.0") → `productToFood` (per 100 g, kJ fallback, TR/EN name, tested) → `ScannedFoodCard` (serving / 100 g / custom)
  → appended to the meal draft → Review. Credited in licences (ODbL); Privacy Notice 2026-11-25 mentions it.
- **Gym tools** (2026-11-25): plate calculator (`PlateCalculatorSheet` from the exercise menu in a live workout, `logic/plates.ts`
  greedy per side, bar + plates per unit in `usePlatePrefs`, device-only, kept on sign-out); exercise Progress tab
  `PercentagesCard` (% of 1RM / rep maxes from the best e1RM, `logic/percentages.ts`, rounded 2.5 kg / 5 lb); Progress → Strength
  muscle map card (`features/muscles`, see "3D muscle map").
- **kg or lb per exercise** (2026-12-25, `logic/weightUnit.ts` tested, `useExerciseUnit.ts`): storage stays kg. Unit = the user's choice
  (`useRestPrefs.unitByExercise` ↔ `profiles.exercise_units`) else `defaultWeightUnit`: machine/cable → lb, dumbbell → kg, anything else →
  the app unit (equipment "other" is guessed from the name). **Show or type one exercise's weight with `useExerciseUnit(id)` / `useUnitOf()`
  (`weightUnitFor` outside React), never `settings.units.weight`**; totals across exercises (volume) and body weight use the app unit.
  Switch: weight column title or menu in a live workout, `WeightUnitRow` (template editor, exercise page). Migration `20261225100000`
  also converted the owner's old machine/cable numbers (pounds stored as kg) once; unrounded, so it can be undone by dividing.
- **Fasting timer** (2026-11-25): `settings.fastingTimer` (Preferences switch, device-only) shows `FastingCard` on Diet; a running
  fast always shows. Start (goal 13/16/18/20 h, last meal now / 1–3 h ago), ring + clock, End / Edit (goal, move start ±30/60 min,
  discard). One local notification `kubat-fast-goal` at the goal (cancelled on end/delete/sign-out).
- **Weight extras** (2026-11-25): Weight screen shows the EMA trend (`emaTrend`) for the latest and every weigh-in; Progress →
  Body draws a dashed projection to `settings.body.goalWeightKg` and a sentence (`goalProjection`: least squares over the last
  28 days, ≥ 4 weigh-ins over ≥ 7 days; reached / eta / away / flat / >2 years).
- **Meal amounts scale** (2026-11-25): in `MealItemsEditor`, editing an item's amount ("150 g" → "200 g", same unit) scales its
  kcal/macros from the value it had when the field got focus (`logic/scale.ts` `withAmount`); ½× / 1.5× / 2× chips (`scaleBy`).
- **Calories burned** (2026-11-29, `app/burn.tsx`, Today row + quick add): an information-only helper — it keeps
  everything in screen state and never writes to the account, the queue or device storage, and nothing feeds targets/TDEE.
  "About you" is prefilled from `settings.body` + latest weigh-in (typical values when missing) and edits are temporary
  (`override`, "Use my profile" resets). Steps (stride from height, pace slow/normal/brisk), logged workouts of today/yesterday
  pulled in automatically (`useWorkoutEntries` with their completed sets → `Entry.sets`, counted set by set by
  `logic/strength.ts` `strengthBurn` (2026-12-04, tested): work time = reps × 3 s or logged time at a MET by muscle mass
  (large legs/lower back 10, medium chest/back/shoulders 7.5, small 5, core 4.5; warm-ups ½), 2 min recovery per set at 3 MET,
  the rest of the session at 1.5 MET, +10 % EPOC; cardio sets by speed/typical MET; method `'sets'`, HR / watch still win;
  edit or leave out locally) and activities from a
  ~48-item catalog (`logic/catalog.ts`, Compendium METs light/moderate/vigorous, search EN + TR + aka words) or a custom one.
  Math (`logic/calc.ts`): net = (MET − 1) × 1.05 × kg × h on top of Mifflin BMR; distance → ACSM walk/run or cycling speed
  bands, or a typed pace / speed (`speedKmh`, `SpeedFields`; distance wins); average HR → Keytel; calories from a watch
  (`deviceKcal` active/total, `DeviceKcalField`) win over every formula and get no ± range; steps already in walk/run entries aren't counted twice; ±20 % range; day = BMR + movement + ~10 %
  digestion. Turkish strings in `i18n/tr/burn.ts`.
- **Day's deficit card** (2026-12-28, owner: the focus is the WHOLE day's deficit if nothing else is eaten, never "so far" / right now):
  `today/components/CalorieCard` (Today, Diet, Calendar → Day) wraps `CalorieHero` with two views (`settings.calorieView` `burn` default /
  `left`; small button above). Order: deficit / surplus (eaten − whole-day burn), then whole-day burn + eaten, calories left tiny.
  `burn/logic/projection.ts` `projectDay` (tested) = full-day resting + digestion + usual steps (`settings.dailySteps`, else by activity
  level; replaced by the real count when Health Connect is on, see below) + finished workouts of that day. Both settings are device-only; never feeds targets/TDEE.
- **Real steps from Health Connect** (2026-12-30.3, owner's request, `features/steps`, ⚠️ native: `react-native-health-connect`,
  `READ_STEPS`, minSdk 26 via `expo-build-properties`): calorie card steps button → `StepsSheet` → "Use my real steps", or Preferences switch
  (`settings.healthSteps`, device-only, default off). `useMeasuredSteps(day)` reads the day's total on focus / foreground and every 30 s for today;
  today = steps so far (resting burn stays whole-day), past days = that day's steps, no data (0 counts as none) / no permission → usual steps. When Health Connect's total is 0 the raw records are read (`stepsFromRecords`: its total skips apps outside its priority list). The owner uses Huawei Health, which seems to have no Health Connect sync (2026-12-30); Android 14+ counts phone steps itself once READ_STEPS is granted. `settings.stepsFix` = the user's typed total for one day (offset on top of the count; for steps before connecting). Counts live in memory
  only (`store.ts`): never save, sync, export or send them (Privacy Notice says so). `source.ts` = stand-in for web/iOS, `source.android.ts` = the
  only file that imports the native module (lazily). Stay on 5.x until React Native ≥ 0.89 (6.x needs it).
- **3D muscle map** (2026-12-05, `app/muscles.tsx`, Progress → Strength `MuscleMapCard` replaces the old "sets per muscle" card):
  every bundled exercise has hand-made weights per body region in `workouts/data/weights/` (1 = direct set, ~0.5 = big
  helper, 0.2–0.4 small helper; values from EMG/growth studies, sources in the file headers — e.g. squats give hamstrings
  nothing (Kubo 2019), incline presses target `upperChest`). **The library's primary/secondary lists must equal
  `taxonomyFromWeights(weights)`** (≥ 0.75 primary, ≥ 0.3 secondary; library test) — change the weights, then the lists.
  Custom exercises: `weightsFromTaxonomy` (primary 1, secondary ½ spread by `TAXONOMY_TO_BODY`). `scoreMuscles` (tested):
  set credit (warm-up 0, drop ½, holds full from 30 s, cardio 30 min ≈ 1 set, ≤ 2) × weight → total, per week
  (periods < 7 days count as a week), training days, level 0–4 (0 / <4 / 4–10 / 10–20 growth zone / >20; Schoenfeld 2017,
  Pelland 2025, Baz-Valle 2022), stimulus = 1 − e^(−sets/k) (10 ≈ 75 %), contributors. The body is real 3D drawn in SVG
  (`bodyModel.ts`: tapered elliptical tubes + muscle outlines in [θ, y] surface coordinates; `body3d.ts` rotates, clips each
  outline to the visible half, Lambert light, painter's order by depth + bias). `Body3D`: Pan (`runOnJS(true)`) turns it with
  a little inertia, Front/Side/Back animate via `target`, tap a muscle = select. Pure JS (no new APK); exercise pages show
  `MuscleWeightsCard` ("Muscles worked per set").
  **Missed muscles** (2026-12-05.3, `logic/importance.ts`, tested): `MUSCLE_IMPORTANCE` key 1 (chest, lats, midBack, quads,
  hamstrings, glutes, sideDelts) / support 0.6 / minor 0.3 / neck 0. `muscleTone(level, importance)` colors both the body and
  `LevelSwatch`: level 0 = `danger`, 1 = `warning` (opacity grows with importance; neck never red), 2–4 = `workouts`.
  `MuscleGaps` card (Balance % = `coverage`, importance-weighted share of 4+ sets/week; missed list via `muscleGaps`); the
  Progress card names up to 3 missed key/support muscles. Drag direction: dragging right turns the body right (φ += dx).
- **Ask AI about your progress** (2026-12-06, `app/ask-ai.tsx`, Today row under Calories burned): pick Day / Week (7 days) /
  Month (30 days) / Custom (from–until, ≤ 366 days) ending on any day, and which parts to send (`PartPicker` tiles, each
  on/off, Select all / Clear: Gym, Food (+ maintenance estimate), Water, Weight, Measurements, Creatine (setup + days
  taken), Fasting (fasts), About me — `Parts` in `logic/range.ts`; sections split into `report.ts`, `body.ts`, `extras.ts`). `buildProgressReport` (pure, tested) writes one plain text in the app language and user units: instructions
  (the AI confirms what it got, asks what the user wants to know, suggests 3 questions, no analysis yet), About me (sex, age,
  height, goal, activity), Training (summary + every workout with sets), Nutrition (goals, averages, per day totals + meals),
  Body. Detail level by period length (≤ 7 d: meal items + notes; ≤ 31 d: meal names; longer: daily totals + best set per
  exercise, empty days skipped) and lowered again above `REPORT_MAX_CHARS`. The screen previews the exact text; Open in AI
  reuses `diet/logic/aiApps.ts` (prefill only ≤ 6000 chars, always copied). Kubat sends nothing itself (user's own paste).
- **Weekly summary** shows `AdherenceCard` (calories on target / protein ≥ 90 % of goal per day, `logic/adherence.ts`).
- **Recap** (`app/recap.tsx`, Progress → Month & year recap): workouts, time, volume, PRs, most-trained exercise, days logged,
  on-target days, avg kcal/protein/water, trend weight change for a calendar month or year.
- **Premium / Log with AI**: Edge Function `supabase/functions/ai-meal` (Deno, `npm:@anthropic-ai/sdk`, model in `config.ts`
  `AI_MODEL`, structured JSON output) checks the JWT user + `profiles.is_premium`, returns `{text}` or `{error}`
  (`ai_not_configured` when the `ANTHROPIC_API_KEY` secret is missing). Deployed by the *database* job (`--use-api`,
  continue-on-error). App: `features/premium` (`usePremium` query key `['premium', uid]`, `requestAiMeal`, friendly
  `aiErrorMessage`), button in `AiDescribe` → same parse → Review. Local check: `npx deno@2 check` in a scratch copy with
  `{"nodeModulesDir":"auto"}` (tsc/eslint ignore `supabase/`).

- **Ingredients (2026-12-01)**: every meal item is an *ingredient* with an amount that stays TEXT (`amount`, no schema
  change) and is read by `diet/logic/amount.ts` (tested): number (decimals, "1 1/2", "½", old "1.5 × 150 g") + unit
  (g/kg/oz/lb, ml/l/fl oz, tsp/dsp/tbsp/cup, Turkish yemek/tatlı/çay kaşığı, su/çay bardağı; English count words
  singular/plural "slice(s)"; anything else = its first word) + optional bracketed weight "2 slices (40 g)" used for
  conversions. `logic/ingredient.ts` (tested) edits an item: `stepItem` (+/− on a grid via `stepQty`), `setQuantity`,
  `setUnit` (unitOptions: own unit + g/oz or ml/tsp/tbsp/cup by kind), `typeAmount`, `setNumber`; every amount change
  scales from `DraftItem.base` (numbers at load / last hand edit → no rounding drift; a hand-typed macro rebases).
  UI: `IngredientCard` + `AmountControl` (stepper, unit sheet, "Type another amount…") inside `MealItemsEditor`
  (Review, saved meals) with "My ingredients" (`IngredientPickerSheet`) / "New ingredient" buttons.
  **My ingredients = the `foods` table** (screen `app/diet/foods.tsx`, Diet → My ingredients); `serving` = the amount
  the numbers are for. Matching is by folded name (`logic/ingredients.ts` `ingredientKey`: case, spaces, Turkish
  letters). Each card shows "In My ingredients" or a "Save ingredient" toggle (`DraftItem.saveIngredient`, also set by
  the AI's `saveIngredient` key and pre-ticked for barcode scans); on save `saveMealIngredients` adds ticked new ones
  and bumps `last_used_at` of used ones. The copy prompt lists them (`ingredientLines`: favorites, then recently used,
  ≤ 2400 chars so the prompt fits an Open-in-AI link) with "use only when I mention it" rules; the premium Edge Function
  does NOT get them (privacy scope unchanged). Re-log with changes: FoodSearch pencil on logged meals, PortionSheet
  "Adjust ingredients first" (saved meals/ingredients at the chosen portion), long-press a meal → "Log again with
  changes" (`startDraftFrom`; Review `?back=1` returns one screen). `scaleAmount` now writes "225 g" / "4 slices (80 g)".
- **Diet AI flow**: `logic/prompt.ts` builds the prompt — instructions ONLY, no food (the user describes the meal in the AI chat).
  The AI replies very briefly (owner, 2026-11-25: one line per meal + one save question, no "your turn" lines; only the JSON message
  ends with "**Done ✅ …**"; at most one clarifying question, only when it changes the total a lot), then answers with
  `{"meals":[{"name","saveAsMeal":bool,"items":[{"name","amount","calories","protein_g","carbs_g","fat_g"}]}]}`.
  `logic/parse.ts` is the robust parser (code fences, prose, string numbers, alt keys, old `{"items"}` shape, recomputes totals) and
  returns `meals` — heavily tested. Draft: first meal = `title/items/saveAsMeal`, the rest `extraMeals` (`loadMeals`); Review shows
  one "Save as regular meal" checkbox per meal (`SaveAsMealCheck`, `ExtraMealCard`); checked meals are logged AND saved to Saved
  meals (same name → updated, not duplicated). "Open in AI" (`logic/aiApps.ts`): ChatGPT `chatgpt.com/?q=`, Claude
  `claude.ai/new?q=` (both prefill; the owner confirmed on the phone, 2026-11-25, that ChatGPT and Claude receive the prompt), Gemini has no prefill (copy + open
  `gemini.google.com/app`). The prompt is always copied too. https links open the installed app (App Links) or the website.
  The premium Edge Function returns the same `meals` shape (saveAsMeal false; the checkbox decides; `validate.ts` checks every
  meal and also returns flattened `items` + `total` for older builds). Draft state is persisted.
- **Live workout (Hevy-style)**: `app/workout/active.tsx` (header hidden) = `WorkoutHeader` (minimize ▾, Finish, Time · Volume ·
  Sets from `sessionStats`, tested) + `ExerciseCard`s with `SetRow` columns SET · PREVIOUS · weight · reps · ✓ (`SET_COLS`).
  PREVIOUS = `previousForSets(lastSession, sets)` (warm-ups ↔ warm-ups, working ↔ working by order; tested). Ticking a set fills
  blanks from PREVIOUS, success haptic, starts the rest timer; a set beating the historic best e1RM gets a trophy + "New PR" toast.
  `RestDock` = bottom bar (−15/+15/Skip), content reserves `REST_DOCK_SPACE`. Minimize = `router.back()`; `WorkoutMiniBar` shows
  above the tab bar while a workout exists (`useTabBarSpace` and toasts add its height). Summary: time, volume, sets, PRs.
- **Meals without slots (2026-11-23)**: the UI has no breakfast/lunch/dinner/snacks. Diet and Calendar → Day show one "Meals"
  card (`MealSlotSection`, entries in logged order) + a big Log meal button; Today's card shows the day's meals. Entries still
  store `slot` (from `slotForTime()`) so the DB and old data are unchanged; `slotLabel`/`MEAL_SLOTS` remain but are unused in UI.
- **Add meal page** (`app/diet/add.tsx`): "How do you want to log it?" with `Choice` rows — With an AI chat (default; shows
  `AiDescribe` with numbered `Step`s: 1 copy prompt, 2 open AI app + describe, 3 copy its final answer, 4 paste here), Pick from
  my foods (`FoodSearch`), Just calories (`QuickMacrosSheet`), Enter it myself (Review). Premium "describe it here" stays on top.
- **Profile sync lives in the ROOT layout** (`useProfileSync(dataReady)` in `app/_layout.tsx`, 2026-11-23): it used to run in the
  tabs layout, so settings changed on onboarding/consent screens (outside the tabs) were never pushed, and the next pull reset
  `onboardingDone` → setup came back again and again. Also `profileToSettingsPatch` (now in `profile/logic.ts`, tested) never
  turns `onboardingDone` back to false, and a pull that sees the server lagging re-pushes local settings.
- **Default name** (`displayName`, tested): explicit name's first word, else the LAST part of the e-mail local part
  ("konu.demir@…" → "Demir": the owner's e-mail is surname.name).
- **Forgotten workouts** (`workouts/logic/stale.ts`, tested; `StaleWorkoutHost` in the tab layout): on open/foreground, an active
  workout started > 6 h ago (not editing, not a backdated log) is discarded if it has no completed set, else Kubat asks to save
  it (duration = until the last completed set) or discard it.
- **Share an exercise** (2026-12-24.2, `features/workouts/share`, tested): share button in the exercise page header → RN `Share`
  (web: Web Share, else copied) with `https://kubat.pages.dev/shared-exercise#<code>` (`env.webUrl`; `encodeShared` = base64url JSON:
  built-in = its id, custom = name/equipment/muscles/steps/tracking). No server or table; the `#` part never reaches the host.
  `app/shared-exercise.tsx` is public (outside `Stack.Protected`): preview, "Add to my exercises" (same name → Open), signed out →
  sign-in hint; an Android browser gets "Open in the Android app" (`kubat://shared-exercise?d=`). `decodeShared` treats links as
  untrusted. Never put personal data in the code. Renaming the route breaks links already sent.
- **Share a workout template** (2026-12-25.2, `share/template.ts` tested, `code.ts`, `addTemplate.ts`, `SharedBits.tsx`): share button in the
  header of `/workout/routine/[id]` → `/shared-workout#<code>` (public, same rules as shared exercises). Carries sets/reps/time, set types, rest, supersets,
  alternatives and custom exercises; **never weights or notes**. Adding uses a stable template id per link (opening it again → Open workout);
  custom exercises are matched by `nameKey` + tracking, else created. `RoutineExerciseCard` is shared with the routine page.
- **Exercise pictures (2026-11-23)**: `frameShapes` draws a solid mannequin (`BODY_W` capsule widths, chest wider than waist,
  near arms outlined over the torso, far limbs lighter); `figureBox` crops the view to the figure so it fills the tile;
  `ExerciseAnimation` tweens start → end pose and back (`blendFrames`/`blendPose`, eased, ~30 fps) instead of crossfading.
- **Food logging (MacroFactor-style)**: `app/diet/add.tsx` opens on **Describe with AI** by default (every entry point, + included;
  `?mode=search` = food search, used by Today's "Search food") = slot chips, three entry points (Describe with AI → `AiDescribe`,
  Quick add → `QuickMacrosSheet` logs kcal/macros directly, Manual → Review), then `FoodSearch`: one search over recent meals
  (grouped by title, `logic/search.ts`, tested), starred meals, my foods and saved meals. Empty query → Recent / Frequent / Favorites.
  Recent meals re-log in one tap; foods & saved meals open `PortionSheet` (servings presets + custom, live macros).
  Diet day = `CalorieCard` (same card as Today) + one card per meal with plain rows (kcal right-aligned).
- **Tracking types** (`logic/tracking.ts`, tested): `weight_reps` / `bodyweight` (added kg, "BW +10 kg") / `duration` (mm:ss) / `cardio`
  (duration + distance, stored as `sets.duration_seconds` + `sets.distance_m`). `exercises.tracking` for custom ones, `trackingFor(id)`
  for built-ins. `SetRow`/`SetHeader` pick columns by tracking (`columnsFor`); PRs use `setScore`/`bestScore`/`prIndexFor` (e1RM,
  reps+load, longest hold, longest distance). Set types normal/warmup/drop/failure (tap the set number; templates too).
- **Supersets** (`logic/superset.ts`, tested): consecutive exercises share `supersetId` (`superset_group` in workout/template
  exercises). Exercise menu: Superset with next / Remove from superset. Rest starts only after the last exercise of the group.
- **Edit a finished workout**: `/workout/[id]` → Edit → `workoutToEditable()` loads it into the active store with `editing`
  (same ids, so saving upserts the same rows and removes deleted sets/exercises; PastWorkoutTiming edits date/start/duration).
- **Workouts**: Epley e1RM; PR = best working set beating historic best e1RM (not on first-ever session). Rest timer: in-app countdown + scheduled local notification (works backgrounded). Per-exercise default rest stored in `useRestPrefs` → `profiles.exercise_rest`.
- **Exercise library**: 113 bundled exercises (`ALL_BUILTIN_EXERCISES` in `features/workouts/data/index.ts`): the core 29 in `exercises.ts`
  (ids kept from the old dataset because they are stored in workouts; tips/mistakes in `coaching.ts`) + `extendedUpper.ts` /
  `extendedLower.ts` / `extendedGym.ts` (gym machines, 2026-11-24; figures `figures/extra/gym.ts`, Turkish `tr/exercises5.ts`) built with `x()` (`make.ts`). Every exercise: 3+ steps, 2+ tips, 1+ mistake, `tracking`, `level`, valid
  muscles/equipment (`taxonomy.ts`), a figure (library test). Extended figures in `figures/extra/*.ts` use `body()` (`build.ts`):
  give hip/shoulder positions + hand/foot targets and it solves elbows/knees by IK. Not drawn (side view can't show them):
  shrugs, hip abduction/adduction, wrist curl, farmer's carry. Pictures are **drawn in code** (`workouts/figures`: side-view stick figure posed by absolute angles, 0 = up, 90 = forward;
  props barbell/dumbbell/bench/bar/cable/pad/platform); `ExerciseAnimation` crossfades start ↔ end. Add an exercise = an entry in
  `exercises.ts` (own words for instructions) + start/end poses in `poses.ts` (tests: every exercise has a figure, every point inside
  the 200×150 view). **Never add third-party exercise images or copied instruction text** (the free-exercise-db photos/text had
  unclear provenance and were removed on 2026-11-21).
- **Units default** from device region (`defaultUnitsForRegion`): US → imperial, GB → km+mi…, else metric.
- **Today**: greeting with name (`settings.name`, else from e-mail), week strip (dots = any log), calorie hero (tap → Diet for that day),
  **Log meal card** (`LogMealCard`, the primary action: meal for the time of day via `slotForTime`, its logged entries → tap to edit,
  Search food / AI prompt / Log with AI (premium) → `/diet/add?mode=ai`, Repeat = `pickRepeatMeal`, tested). No workout card —
  an active workout lives in `WorkoutMiniBar`. water +250/+500, weight + 30-day sparkline, streak = consecutive
  days with FOOD logged (`foodLoggedDays`: calories > 0; water / weigh-ins / workouts alone don't count — owner's rule,
  2026-11-22; same for week-strip dots and Profile → Days logged); still alive if today is empty. Shared start helper: `features/workouts/start.ts`.
- **Progress**: Body / Strength / Nutrition × 1W/1M/3M/1Y/All. Strength PRs come from `sets.is_pr` (`usePRSets`); tapping opens
  `/exercises/[id]?tab=progress`. Heatmap intensity is scaled between the month's min and max volume.
- **Profile** (`app/profile.tsx`, normal header): identity block (avatar, name editable → `settings.name` → `profiles.display_name`,
  e-mail, Premium badge, member since); 2×2 stats card; Daily goals (plain list, Edit sheet); Body card; settings groups
  Preferences / Account / App (technical details collapsed) / Your data (Export, Privacy) / About (health disclaimer, documents,
  licences) / Danger zone (Sign out, Delete account); footer "Kubat · <build label>".
- **Onboarding** (`app/onboarding.tsx`): welcome → name → goal → body (sex, birth year, height, weight rulers) → goal weight + pace
  (skipped for maintain; live projection) → activity → health disclaimer ("I understand") → plan reveal (confetti; Let's go / Adjust). Root layout redirects any signed-in
  user with `settings.onboardingDone = false` once the profile row was pulled (`hydratedForUser === userId`) — existing accounts too.
  Draft persisted per step (`kubat-onboarding`). Entering the plan step writes targets + water goal to settings; Let's go saves the
  answers (`settings.body` → profiles columns), logs today's weight if it changed, marks done. Profile → Redo setup re-seeds and opens it.
  Plan math: Mifflin-St Jeor × activity (1.2/1.375/1.55/1.725); lose 0.25/0.5/0.75 kg/wk, gain 0.15/0.25/0.4 kg/wk;
  deficit ≤ min(25 % TDEE, 1000), surplus ≤ min(15 % TDEE, 500); floor 1200 (f) / 1500 (m); protein 2.2/1.8/2.0 g/kg
  (lose/maintain/gain, ≤ 40 % kcal), fat 25 %, rest carbs; water 35 ml/kg (2–4 l).
  **Motion rule for onboarding: no springs/bounces** (the owner found them shaky) — use `EASE`/`enterUp()` from
  `components/Bits.tsx` (eased timing, no overshoot). Rulers: ticks swell near the center (RN Animated, native driver),
  edge fades, majors on round values (`logic/ruler.ts`), haptic only every 5 steps (throttled) + once when settled.
  Body step: `GlideToggle` (sex), `MeasureCard` (border/value light up while its ruler moves), live age · BMI pill.
- **Calendar** (goal rings, 2026-11-26; equal thirds + every calendar since 2026-11-27.2): every day from sign-up
  (`user.created_at`) to today gets a `DayRing` (`components/DayRing.tsx`, geometry `components/ringArcs.ts`, `MonthGrid ring`
  prop): circle = 9 parts (`RING_ARCS`, since 2026-12-04). **Core split is optional** (2026-12-05.2, Goals → Workouts
  "Track core workouts separately", `settings.splitCore` ↔ `profiles.split_core`, default OFF): off = the whole top third
  (`RING_ARCS.whole`) lights for any workout and there is one weekly goal; on (`RingSpec.split`, `ringSpec(r, show, split)` in
  `logic/ringSpec.ts`, tested) = top third split into workout (2/9, left) + core workout
  (1/9, right), and the weekly goal splits into gym (`workoutsPerWeek`) + core (`coreWorkoutsPerWeek` ↔ `core_workouts_per_week`;
  Workouts tab shows both bars via `useCoreWorkoutIds` + `splitWorkoutCounts`; check-in / Strength chart use `totalWorkoutGoal`) (`workouts/logic/core.ts`, tested: `workouts.is_core` = the user's own answer, null = automatic → name "Core"/"Abs" → more than half of the working sets, cardio left out; custom exercises are recognized by name because imports have no muscles; switch on the workout page `CoreWorkoutRow`), then calories / protein thirds — top = workout, bottom-left = calories ≤ goal, bottom-right = protein ≥ 80 % of goal (`features/calendar/logic/ring.ts`, tested). Hit = solid thick arc; close = thin arc at 0.15–0.45 opacity
  (calories up to +25 % over, protein from 40 % of goal); partial days = empty diet arcs; small grey dot = weigh-in/measurement.
  Legend `RingLegend`; month tile "Diet goals" = days both hit. **Every calendar shows the rings**: `app/calendar.tsx`,
  `app/workout/calendar.tsx`, and every date picker uses `DayPickerSheet` (never `CalendarSheet` directly — it's the bare
  component under it). Old `buildMarkers`/`markerDots` remain (tests) but the UI uses rings Workouts land on the LOCAL day of `started_at`. Shared picker: `components/CalendarSheet` (+ `MonthGrid`, swipe
  to change month); `DayPickerSheet` adds markers and is used by Diet's DateNav and Workout history. Entry points: Today header
  date + calendar button, week-strip long-press (→ day), History calendar button.
  Logging a past workout: `logPastWorkout(startedAt, minutes, template?)` opens the normal editor with a backdated `startedAt`
  and `durationOverride`; `finishWorkout` uses them, so sets get that date. Saving a new meal returns to where logging started
  (`router.dismiss(2)`), editing goes back one screen.
- **Food-logging motion** (trimmed in Part 4): AI parse → `ShimmerCard` "reading your meal…" (750 ms) → Review (`Odometer`
  total). Save → success haptic, navigate back; `logMeal` sets `useJustLogged` so the new row briefly highlights in its meal.
  `Ring` fades to `overColor` past 105 % (+ success haptic with `celebrate`, no glow). `WaterGlass`: level + wave + splash at goal.
  Swipe-to-delete with an Undo toast. Diet day change slides (220 ms) in the swipe direction. Float chips were removed.
- **Water logging**: `WaterTodayCard` (Today, Diet, Day) = animated glass + small / large / Custom buttons
  (Lucide glass icon at two sizes, `CustomWaterSheet`). Sizes from `logic/water.ts` `waterPresets(unit)`: 250/500 ml or 8/16 fl oz; custom input
  validated by `parseWaterInput` (1 ml – 5 l).
- **Goals** (`app/goals.tsx`, Profile → Goals card): calories, macros (g + % of kcal, `macroPercents`), water, goal weight + pace
  (`settings.body`), workouts per week, on-target range (±%), water quick-add buttons. `features/goals/logic.ts` (pure, tested:
  `goalsFromSettings`, `macrosOutOfSync`, `weekProgress`, `toGoalWeight`) + `useGoals()` — **every ring, bar,
  calendar marker and on-target check reads these** (calendar `tolerance`, `nutritionSummary`/`weeklySummary` tolerance,
  WaterTodayCard/QuickAdd water buttons, Workouts "This week x of N", Strength chart goal line). **Macro locks + percent split**
  (2026-12-30, `goals/macroPlan.ts` tested, `settings.macroPlan` ↔ `profiles.macro_plan`): locked macros (max 2) keep their grams; changing calories
  offers "Adjust macros" for the free ones (`fitMacros`), or with "Split by percent" (shares of the calories left) grams follow at once. Synced via profiles `workouts_per_week`, `on_target_pct`, `water_small_ml`, `water_large_ml`.
  `TargetsSection`/`NumField` live in `features/goals/components` (onboarding's Adjust uses the same section).
- **Targets vs recommendation**: targets are fully editable (`TargetsSection`, Profile → Daily goals → Edit, onboarding Adjust).
  The recommendation is computed, not stored: `planFromBody(settings.body, latest weigh-in)` (`useRecommendedPlan`), so it
  follows the synced setup answers. Each field shows "✓ Recommended" or "Recommended X · Use"; "Reset all to recommended"
  appears when anything differs (`customizedFields`). Onboarding writes the recommendation as the initial targets.
- **Starter templates**: every account gets Push / Pull / Legs once (`logic/starterTemplates.ts`, `useStarterTemplates` in the tab
  layout, after a server fetch). Ids are `stableUuid(userId:tpl:key)` so another device upserts the same rows; skipped when a
  template with that id or name ("Push"/"Push day") exists. Local flag `settings.starterTemplatesFor`. A deleted starter may come
  back once on a brand-new device (known, harmless).
- **Body measurements**: metric in DB (cm, %); displayed in cm or inches following the weight unit (`lengthUnitFor`). One row per
  date — logging again merges into that date's row (`mergeForDate`); deleting a value clears just that column.
- **Local DB check**: Postgres 16 exists in cloud sessions (`/usr/lib/postgresql/16/bin`). Init a cluster owned by `postgres` outside the
  project (e.g. `/var/lib/postgresql/kubat`), start it, then `PGHOST=<socket dir> PGPORT=<port> PGUSER=postgres bash supabase/tests/run.sh`
  — it applies every migration on top of `supabase/tests/stub_supabase.sql` (auth schema, roles, Supabase default grants) and runs the tests.
- **Adaptive maintenance (TDEE)** (`features/tdee/logic.ts`, tested): TDEE = avg intake over valid days − slope(trend weight) × 7700.
  Window = 21 days ending yesterday, grows to 28 to find 14 valid days; trend = least-squares line through the window's weigh-ins
  (≥ 4 spanning ≥ 7 days; never two raw weigh-ins); ± = SE of intake mean ⊕ SE of slope × 7700 (min 50); outside 1000–6000 = rejected.
  Creatine: expected water (1.5 kg ramping over 28 days from the start date) is subtracted from those weigh-ins. Fewer than 14
  valid days → `planFromBody` TDEE labeled "Initial estimate". `useMaintenance()` recomputes daily (`useToday`). The
  recommendation (`useRecommendedPlan`) uses the adaptive TDEE via `computePlan({ tdeeOverride })`; `useAutoTargets` (tab layout)
  applies it to calories + macros once a day when `settings.autoTargets` (Goals toggle, **OFF by default since 2026-12-30, owner: goals never change on their own**; editing a
  target turns it off; locks/percentages are kept). Shown by `MaintenanceCard` (Goals, Progress → Nutrition): "2,450 kcal ± 120 · based on N days".
- **Partial days** (`diet/logic/dayFlags.ts`, tested): threshold = min(1000, 50 % of maintenance). `PartialDaysHost` (tab layout,
  after What's new) asks once about unanswered low days from the last 7 (one sheet, foods + total per day). Yes = `full`, No =
  `partial`, closing = `skipped`. `partial` days are excluded from weeklySummary, nutritionSummary, calendar monthSummary /
  markers ('partial' = grey dot) and TDEE; low days count for TDEE only when `full`. `dailyCalories` returns `kcal: null` for
  empty days → `BarChart` draws a muted dash (no 0 bars); partial days are dashed outlines.
- **Vitamins & minerals: removed (2026-11-24)** — UI, prompt + ai-meal schema, parser, columns (migration `drop_micros`). The
  parser and ai-meal validator ignore a `micros` key in old answers; the queue sanitizer strips it from old writes.
- **Weekly check-in** (`app/checkin.tsx`, Today row): week's avg weight + change, avg kcal/protein vs goals, days logged,
  workouts vs goal, maintenance (`buildCheckin`). Any past week via arrows.
- **Sync & cache**: rejected writes show `SyncIssueBanner` (root layout: Retry → `retryFailed`, Details → Profile, Dismiss →
  `ackFailed`; reappears when more fail). Persisted query cache: `persistLimit.ts` (tested) skips range queries > 62 days and
  caps the stored JSON at 1.5 M chars (largest queries dropped first) — Android AsyncStorage reads fail above ~2 MB per value.
  Profile settings are pulled on every launch and on foreground (≥ 5 min apart) unless a local profile write is pending
  (`useProfileSync`, `profileToSettingsPatch`).
- **Creatine**: Diet `CreatineCard` (tap = taken that day, again = undo; first tap → `CreatineSetupSheet`, long-press/Profile →
  Preferences → Creatine edits). `settings.creatine` ↔ profiles. Start = `since` or first log → `LineChart markers` on weight charts.
- **Weigh-ins**: `WeighInTip` (weight screen + onboarding body step).
- **Reminders** (`features/reminders`, device-only settings, OTA-safe: same expo-notifications module/permission as the rest timer):
  weigh-in, creatine (daily time) and water (every N hours in a window, only while under the goal). `useReminderSync` (tab layout)
  keeps a rolling 3-day plan of one-shot DATE notifications (ids `kubat-rem-…`) and skips days already logged (`planReminders` +
  `diffSchedule`, tested), re-planned on data change/foreground. Weigh-in is OFFERED once after logging a weight
  (`WeighReminderOffer`: Not now = ask again after 7 days, Don't ask again = never; `settings.weighReminderAsk`). Creatine/water
  are never offered, only set in Profile → Preferences. Sign-out → `cancelAllReminders` (also the legacy DAILY id).
- **Workouts tab**: "Your Workouts" first — `TemplateCard` (workouts-colored edge, bold name, `templateSummary` "6 exercises ·
  ~50 min · last done 3 days ago" (tested), small muted Edit/Archive/Delete), collapsible Archived (Restore/Delete). Tap →
  `/workout/routine/[id]`. Header: History, Calendar (`/workout/calendar`: MonthGrid with workouts dots, tap day → sessions).
  Exercise page Progress tab lists PRs.
- **Crash log** (`src/lib/crash`, logic tested): `installCrashHandler()` (first thing in `app/_layout.tsx`) wraps React Native's
  global error handler: every uncaught JS error (and worklet errors forwarded to JS) is saved to AsyncStorage `kubat-crashlog`
  (max 20, newest first; a fatal one is awaited ≤ 1.5 s before the app closes). Profile → App → Crash log (`app/crash-log.tsx`)
  lists them with Copy all / Clear. Device-only, never sent anywhere; cleared by `clearLocal()`. Native (Java/C++) crashes are
  not captured. `recordError(e, fatal, source)` logs caught errors too.
- **Logo — "Kubat the Bull"** (owner's choice, 2026-11-24): geometry in `assets/brand/bull.json` (polished from
  `bull-original.svg`), colors `brandColors` in tokens.ts = `COLORS` in `scripts/brand-svg.mjs` (test). `npm run icons`
  (Playwright) renders icon.png (iOS + legacy), adaptive background (gradient) / foreground (head, scale 0.74 = inside the
  safe zone, tested) / monochrome (silhouette), splash-icon.png (tile at 50 % so Android 12's round mask never clips it),
  notification + favicon. In-app: `<BullMark>` (sign-in/up, onboarding welcome, Profile footer). Concepts page: docs/logo-concepts.html.
- **What's new**: `WhatsNewHost` (root layout, signed-in only) compares `BUILD_LABEL` with the persisted last-seen label
  (`kubat-whatsnew`) and shows every entry since then (never seen anything → everything after `NOTES_BASELINE` = 2026-11-20.4).

## Security & legal rules (2026-11-21 — follow for every change)

The app is built as if published (Turkey + EU users, Google Play first). Health data = weight, measurements, body fat,
calories, meals, workouts: **special-category data** (GDPR Art. 9 / KVKK Art. 6), processed only with explicit consent.

- **RLS**: every table in `public` has RLS + own-rows policies `to authenticated` (`user_id = (select auth.uid())`), nothing for `anon`
  (all anon grants revoked, also by default privileges). No views without `security_invoker`. Every function sets `search_path = ''`;
  SECURITY DEFINER functions are never executable by `authenticated`/`anon` and check the caller (service role) themselves.
  `supabase/tests/01_rls_isolation.test.sql` checks all of this automatically for every table — keep it green.
- **Secrets**: the service-role key exists only inside Edge Functions (injected by Supabase). App bundle / EAS / GitHub hold only the
  public URL + anon key. Never log or print keys. `scripts/secret-scan.js` runs in CI and Jest.
- **Auth**: email confirmation on (6-digit code, `app/(auth)/confirm-email.tsx`), password ≥ 8 (`features/auth/password.ts`), reset by code.
  Change password (2026-11-28): Profile → Account → `ChangePasswordSheet` → `changePasswordError` (sign-up rules + confirm, tested)
  → `changePassword` = `supabase.auth.updateUser({ password })`; the session stays (user remains signed in).
  Dashboard settings are listed in SETUP.md (config.toml is local only).
- **Local data**: sign-out → `clearLocal()` (cache, queue, drafts, onboarding, rest prefs, synced settings). `useLocalDataGuard` wipes
  everything when a *different* account signs in on the same phone; the pending-write overlay only uses the current user's ops.
  A new persisted per-user store must be reset in `clearLocal()`.
- **Consents** (`features/legal`): sign-up has 3 separate, unticked boxes — (a) Terms required, (b) Privacy Notice read (acknowledgement,
  optional), (c) explicit health-data consent required — plus year of birth (18+, year only). They travel as sign-up metadata; the DB
  trigger re-checks and writes `consents`. Document versions come from `/legal/*.md` front matter: **changing a version makes every user
  re-accept on next launch** (root layout → `app/consent.tsx`). Withdrawing health consent pauses the app (export / delete / give again).
- **Legal texts**: edit only `/legal/{en,tr}/*.md` (same `version` in both languages), then `npm run legal` (regenerates the app module
  and `web/legal/*.html`; a test fails if you forget). All texts are DRAFT until reviewed by a lawyer — never remove the DRAFT label or
  invent facts (controller, regions, retention); keep `[PLACEHOLDERS]`.
- **New data / processor / purpose** → update the Privacy Notice (both languages, bump version), `legal/store/data-inventory.md` and
  `legal/store/google-play.md`. No analytics, ad or tracking SDKs. Collect nothing that isn't used.
- **AI**: only the meal text goes to Anthropic (no user id, e-mail, name, weight, slot). One-time notice before the first Log with AI
  (`ai_notice` consent). ai-meal validates input/output and enforces per-user (30/day) + global daily caps (`ai_usage_take`).
- **Logging**: no personal data (emails, user ids, weights, meals) in `console.*`, error messages, toasts or CI output. Edge Functions
  log only an error class/status.
- **Deletion**: Delete account = `delete-account` function (all rows + auth user); Delete all data = `delete_my_data()` (keeps login +
  consent log). Web page: `web/delete-account/`. New tables are covered automatically if they have `user_id` (the deletion test checks it).
- **Language**: legal screens/texts follow the app language (Profile → Preferences → Language; default = phone); every legal UI
  string lives in `features/legal/strings.ts` in both languages (tests: same keys, no Turkish letters in English, no English
  words in Turkish).
- **Health disclaimer**: shown in onboarding (own step before the plan) and Profile → About. Calorie targets below 1200 (f) / 1500 (m)
  show a warning (`belowCalorieFloor`).
- **Licences**: Profile → About → Open-source licences (`npm run licenses` after adding a dependency; a test checks direct deps).
  Only add images/fonts/icons with a clear licence, and credit them in `scripts/build-licenses.js` EXTRA.
- Full audit, open items and owner to-dos: `docs/security-legal-report.md`.

## Decisions & assumptions (made autonomously)

- **Expo owner = `konudemirs-team`**: the given EAS project id belongs to that account (not the personal `konudemir` account); EAS refuses a mismatched `owner`.
- **Expo SDK 58** (latest stable at creation). `typedRoutes` off so `tsc` gives the same result locally and in CI.
- **Charts are custom SVG** (`src/components/Charts.tsx`) instead of react-native-gifted-charts: no extra native peer deps (it wants linear-gradient libs), full token theming, pure JS. Swap later if desired (OTA if pure JS).
- **Theme default = light** (light-first since 2026-11-21.9; Desert Clay / Ember Night since 2026-11-22.5); user can choose Light or Dark.
- **Forgot password** uses a 6-digit recovery **code** (OTP) entered in-app — requires the Supabase "Reset password" email template to include `{{ .Token }}` (SETUP.md). No deep links needed.
- **Delete account** (2026-11-21): the `delete-account` Edge Function deletes all rows and the auth user. "Delete all data" keeps the login.
- **expo-doctor version check** (2026-11-27): Expo published newer SDK 58 patches, so `expo.install.exclude` in package.json
  pins the packages listed there (5 more added 2026-12-13, 2 on 2026-12-24) (upgrading = new APK). Remove the list when doing the next deliberate native update
  (`npx expo install --fix`, ⚠️ NEW APK). Editing `expo.install` doesn't change the fingerprint.
- **React-Compiler lint rules** (`react-hooks/set-state-in-effect`, `purity`, `refs`, `preserve-manual-memoization`) are warnings, not errors — the compiler isn't enabled.
- `fingerprint.config.js` skips npm scripts, `.gitignore` and the config `extra` section so those edits stay OTA-only.
- `expo-dev-client` is installed for the `development` profile only; preview builds are normal release APKs.
- Favorites: logged meal entries can be starred (`is_favorite`, long-press a meal → actions) and appear under Favorites in food search; saved meals and foods have their own favorite flag.
- Weigh-ins: one per date (logging again for the same date updates it).
- 2026-11-22: branch `claude/kubat-security-legal-3wvmq2` had applied its migrations (20261121140000/150000) to the shared DB
  without being merged to main, so `db push` on main failed ("Remote migration versions not found"). It was merged into main.
  If that error appears again, find the branch holding those migration files (`git ls-remote`, then `git ls-tree`) and merge it.

## Roadmap

- **Payments for Premium** (later). Today `profiles.is_premium` is flipped by hand.

## Needs next APK

APK 2026-12-30.3 adds `react-native-health-connect` + `expo-build-properties` (real steps, minSdk 26).

APK 2026-12-13.2 adds `react-native-android-widget` (home-screen widget, `index.ts` entry).

Done with APK 2026-11-25.4: `expo-secure-store` for the Supabase session (`lib/secureStorage.ts`, chunked, migrates the old
AsyncStorage session on first read), `android.allowBackup: false`, `expo-sharing` export, `expo-camera` barcode scanner
(CAMERA permission, RECORD_AUDIO blocked), eas.json production = AAB + `distribution: store` + remote autoIncrement versionCode.
Still open before Google Play: a real release review on a production build (signing, Play App Signing, store listing).

## TODO


- Legal: everything in `docs/security-legal-report.md` part 4 (controller details, lawyer review, VERBİS, DPAs, transfers, SMTP).
- Drop the unused `weigh_ins.note` / `body_measurements.note` columns: since 2026-11-25.3 the queue sanitizer strips them from
  every write (`lib/queue/sanitize.ts`); add the drop migration once no build older than that is installed.
- Keyboard handling on Android relies on `KeyboardAvoidingView behavior="padding"` (edge-to-edge doesn't resize the window);
  verify on the phone that inputs in sheets/forms stay visible. If something double-shifts, check `Screen` (header offset).

## QA log (Part 6, 2026-11-20)

Found and fixed during the full-app pass (visual harness in light/dark at 390×844 and 360×640 + code review):
1. Editing a meal from Calendar → Day said "Meal not found" (Review looked up the Diet tab's day) → Review takes `?date=`.
2. Meal draft with an empty date (after sign-out / deep link) showed "Mon 1 Jan 1900" → falls back to today (test).
3. Keyboard covered inputs on Android edge-to-edge (Sheet, Screen, sign-in/up, onboarding only avoided it on iOS) →
   `KeyboardAvoidingView` padding everywhere; `Screen` offsets by the header height (`HeaderHeightContext`).
4. Sheets stayed tappable while animating closed → double actions (e.g. quick-add tile twice) → `pointerEvents` off when closing.
5. Double-submit: onboarding "Let's go", body "Save", review "Save" now guarded.
6. Today and Diet stayed on yesterday after midnight → `useToday()` + `useDietDay.rollToToday` (tests).
7. Swiping a meal row to delete could also trigger the Diet day-switch fling → row pan `blocksExternalGesture` (context).
8. "What's new" on a device that never saw notes showed only the latest entry (would hide Parts 1–5) → counts from
   `NOTES_BASELINE` (tests); brand-new accounts are marked seen after onboarding.
9. Long names truncated the Today greeting on small phones → wraps to 2 lines with a smaller size.
10. Metric tiles truncated labels/subtitles at 360 dp → tighter padding, auto-shrink labels, shorter subs.
11. Bar-chart first/last x labels were clipped → anchored to the edges.
12. Goals card "2200 kcal" truncated → unit moved into the label.
13. What's new build label wrapped mid-label → shown under the title.
14. Some inputs ignored Inter (active workout name/notes, meal editor fields) → `useFontStyle`.
15. Onboarding ruler labels truncated ("1..") on web/RN-web → explicit `maxWidth`.
16. Body card showed empty tiles for unmeasured parts → only measured tiles + "Not tracked yet" hint.
17. Active-workout header timer/Finish flush to the screen edge → padded.
18. Branch `claude/vibrant-fermi-w8mdno` had deployed OTA label 2026-11-20.4 but was never merged to main → merged its
    safe-area fixes; this session's labels start at .5 to avoid a clash.
19. Two different water cards (Diet vs Today) → one `WaterTodayCard` (with the animated glass) everywhere.

## Common tasks (recipes)

- *New screen*: add `app/<area>/<name>.tsx`; use `<Stack.Screen options={{ title }} />` inside it; build UI from `@/components`.
- *New tab*: add `app/(tabs)/<name>.tsx` using `<TabScreen>`, then add it to `TAB_ITEMS` (keep 4 tabs + the center +).
- *Desktop-width check*: same as below with `VW=1280 VH=800` (sidebar layout); `smoke-desktop.json` drives the sidebar.
- *Visual check without a phone*: `EXPO_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co EXPO_PUBLIC_SUPABASE_ANON_KEY=x npx expo export --platform web`,
  serve the folder (SPA fallback), and drive it with the pre-installed Playwright: put a fake session JSON in localStorage
  `sb-abcdefghijklmnop-auth-token` and mock `/rest/v1/*` with fixture rows (see `scripts/visual/`).
- *New table*: migration + RLS (copy pattern) → `database.types.ts` → `db-types.ts` alias → queries with `useRows` + mutations with `save/remove`.
- *Change colors*: edit `src/theme/tokens.ts` only (`npm test` checks contrast in both themes).
- *New icon*: add one line to `src/components/Icon.tsx` (Lucide file name).
- *Change the AI prompt*: `src/features/diet/logic/prompt.ts` (keep the JSON shape; update tests).
- *Local run*: see README.md (needs a dev build because of native modules; Expo Go won't work).
