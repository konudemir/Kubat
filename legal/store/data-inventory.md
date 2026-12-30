# Data inventory (data minimisation) — DRAFT – NOT LEGAL ADVICE

Every field Kubat stores, why it exists and whether it is used. Source of truth: `supabase/migrations/`.
Keep this list in sync when adding a column (CLAUDE.md "Security & legal rules").
Health = treated as special-category (health) data. All server tables: `id`, `user_id`, `created_at`, `updated_at`
(needed for sync and ownership) — not repeated below.

## Supabase Auth (managed by Supabase)

| Field | Why | Notes |
|---|---|---|
| email | sign-in, password reset, confirmation code | required |
| password hash | sign-in | Supabase stores a bcrypt hash; we never see the password |
| user metadata `birth_year` | age check (18+) at sign-up | year only; copied into `profiles.birth_year` |
| user metadata `consents` | consent records for accounts created before the session exists | copied into `consents` by a trigger |
| sign-in IPs, user agent, timestamps | Supabase auth logs / security | retention per Supabase plan |

## profiles (one row per user)

| Field | Why | Used |
|---|---|---|
| display_name | greeting, avatar initials | yes (optional) |
| sex, birth_year, height_cm, activity_level | BMR/TDEE → suggested targets | yes (health, with consent) |
| goal, goal_weight_kg, goal_pace | plan + projections | yes (health) |
| weight_unit, distance_unit, water_unit, theme | display preferences synced across devices | yes |
| calorie/protein/carbs/fat targets, macro_plan (locked macros, percent split), water_goal_ml, water_small_ml, water_large_ml | rings, bars, on-target checks | yes (health) |
| workouts_per_week, split_core, core_workouts_per_week, on_target_pct, default_rest_seconds, exercise_rest, exercise_alternatives, exercise_units | goals, rest timer, alternative exercises to swipe to in a workout, kg/lb per exercise | yes |
| onboarding_completed | show setup once | yes |
| creatine_setup_done, creatine_used_before, creatine_frequency, creatine_dose_g, creatine_since | creatine card setup; start date for weight-chart marker and maintenance water adjustment | yes (health) |
| is_premium | gate Log with AI (server-checked) | yes, set by hand |

## Health and fitness tables

| Table | Fields | Used |
|---|---|---|
| weigh_ins | date, weight_kg, note | yes; **note has no UI (always null)** |
| body_measurements | date, waist/chest/hips/arms/thighs/neck_cm, body_fat_pct, note | yes; **note has no UI (always null)** |
| meal_entries / meal_entry_items | date, slot, title, note, source, is_favorite, logged_at; item name, amount, kcal, macros, fiber, sugar | yes |
| foods, saved_meals, saved_meal_items | name, serving/amount, kcal, macros, fiber, sugar, favorite, last used | yes |
| water_logs | date, amount_ml, logged_at | yes |
| creatine_logs | date, dose_g (one row per day creatine was taken) | yes (health); start date marks weight charts and adjusts the maintenance estimate |
| diet_day_flags | date, status full / partial / skipped (answer to "Was this a full day of eating?") | yes; excludes partial days from averages and the maintenance estimate |
| fasts | started_at, ended_at, target_hours (fasting timer; ended_at empty = fast in progress) | yes (health) |
| drink_logs | date, logged_at, kind caffeine / alcohol, name, volume_ml, abv_pct, caffeine_mg, alcohol_g, calories, meal_entry_id (link to the food-log entry for its calories) | yes (health); daily caffeine / alcohol totals and the on-device blood alcohol (promille) estimate |
| exercises (custom only) | name, equipment, category, muscles, instructions, notes, tracking type | yes |
| workout_templates, template_exercises | name, notes, position, archived_at, sets, rest, superset group, alternatives | yes |
| workouts, workout_exercises, sets | times, totals, PR flags, weights, reps, duration, distance, set type, superset group, core workout yes/no, notes | yes |
| runs | route polyline, GPS points, splits, pace, elevation | **feature removed** (2026-11-24): no code writes it any more; old rows stay (export + deletion) until the table is dropped |

## Legal / abuse prevention

| Table | Fields | Why |
|---|---|---|
| consents | type, action (accepted/acknowledged/withdrawn), document_version, locale, app_version, created_at (server time) | proof of consent and acknowledgement, re-acceptance on new versions |
| ai_usage | day, requests | per-user daily AI limit + global cost cap; no meal text |

## Not collected

No analytics, crash reporting, advertising IDs, contacts, photos, microphone, push tokens (notifications are local
only) or location (Runs/GPS was removed; the APK has no location permissions). No third-party tracking SDKs (checked in `package.json`).
The camera (since 2026-11-25.4) is used only live for the barcode scanner: no pictures are stored or uploaded; the barcode
number alone is sent to Open Food Facts to look the product up, and nothing from the lookup is stored unless the user logs the food.
Daily step counts (since 2026-12-30.3, Android, only after the user connects Health Connect, `READ_STEPS`) are read live for the
calorie card and kept in memory only: never saved to the account or the queue, never sent anywhere. A correction the user types for
one day (`settings.stepsFix`) is kept on the device only.
The login session is kept in the Android Keystore (expo-secure-store); app backups are off (`allowBackup: false`).

## Removal decisions

- `weigh_ins.note`, `body_measurements.note`: unused and always null. **Not dropped yet** — dropping a column breaks
  upserts from app builds that still send it (the offline queue would reject those writes). Drop them in a later
  migration once every device runs a build that no longer sends them (remove from the write code first).
- `runs.*`: the Runs feature and all location permissions were removed on 2026-11-24. The table only holds old rows
  (still exported and deleted); drop it with a migration once they are no longer wanted.
