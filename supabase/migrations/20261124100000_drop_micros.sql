-- Vitamins & minerals were removed from Kubat (2026-11-24): drop the AI-estimated
-- micronutrient columns and their data. The app strips a stale "micros" key from
-- queued writes (src/lib/queue/sanitize.ts) so old offline ops still sync.
alter table public.meal_entry_items drop column if exists micros;
alter table public.saved_meal_items drop column if exists micros;
