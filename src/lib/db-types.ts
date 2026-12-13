import type { Database, Tables } from './database.types';

export type TableName = keyof Database['public']['Tables'];
export type Row<T extends TableName> = Tables<T>;

export type ProfileRow = Row<'profiles'>;
export type ExerciseRow = Row<'exercises'>;
export type TemplateRow = Row<'workout_templates'>;
export type TemplateExerciseRow = Row<'template_exercises'>;
export type WorkoutRow = Row<'workouts'>;
export type WorkoutExerciseRow = Row<'workout_exercises'>;
export type SetRow = Row<'sets'>;
export type FoodRow = Row<'foods'>;
export type SavedMealRow = Row<'saved_meals'>;
export type SavedMealItemRow = Row<'saved_meal_items'>;
export type MealEntryRow = Row<'meal_entries'>;
export type MealEntryItemRow = Row<'meal_entry_items'>;
export type WaterLogRow = Row<'water_logs'>;
export type WeighInRow = Row<'weigh_ins'>;
export type RunRow = Row<'runs'>;
export type BodyMeasurementRow = Row<'body_measurements'>;
export type CreatineLogRow = Row<'creatine_logs'>;
export type FastRow = Row<'fasts'>;
export type DrinkLogRow = Row<'drink_logs'>;
export type DietDayFlagRow = Row<'diet_day_flags'>;
export type AiUsageRow = Row<'ai_usage'>; // server-written (ai-meal rate limit); the app never writes it
export type ConsentRow = Row<'consents'>; // append-only; written by direct insert, never through save()
