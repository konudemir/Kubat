export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      ai_usage: {
        Row: {
          created_at: string
          day: string
          id: string
          requests: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          day: string
          id?: string
          requests?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          day?: string
          id?: string
          requests?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      body_measurements: {
        Row: {
          arms_cm: number | null
          body_fat_pct: number | null
          chest_cm: number | null
          created_at: string
          date: string
          hips_cm: number | null
          id: string
          neck_cm: number | null
          note: string | null
          thighs_cm: number | null
          updated_at: string
          user_id: string
          waist_cm: number | null
        }
        Insert: {
          arms_cm?: number | null
          body_fat_pct?: number | null
          chest_cm?: number | null
          created_at?: string
          date: string
          hips_cm?: number | null
          id?: string
          neck_cm?: number | null
          note?: string | null
          thighs_cm?: number | null
          updated_at?: string
          user_id?: string
          waist_cm?: number | null
        }
        Update: {
          arms_cm?: number | null
          body_fat_pct?: number | null
          chest_cm?: number | null
          created_at?: string
          date?: string
          hips_cm?: number | null
          id?: string
          neck_cm?: number | null
          note?: string | null
          thighs_cm?: number | null
          updated_at?: string
          user_id?: string
          waist_cm?: number | null
        }
        Relationships: []
      }
      consents: {
        Row: {
          action: string
          app_version: string
          created_at: string
          document_version: string
          id: string
          locale: string | null
          type: string
          user_id: string
        }
        Insert: {
          action: string
          app_version?: string
          created_at?: string
          document_version: string
          id?: string
          locale?: string | null
          type: string
          user_id?: string
        }
        Update: {
          action?: string
          app_version?: string
          created_at?: string
          document_version?: string
          id?: string
          locale?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      creatine_logs: {
        Row: {
          created_at: string
          date: string
          dose_g: number | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          dose_g?: number | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          dose_g?: number | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      diet_day_flags: {
        Row: {
          created_at: string
          date: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          status: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      drink_logs: {
        Row: {
          abv_pct: number | null
          alcohol_g: number
          caffeine_mg: number
          calories: number
          created_at: string
          date: string
          id: string
          kind: string
          logged_at: string
          meal_entry_id: string | null
          name: string
          updated_at: string
          user_id: string
          volume_ml: number
        }
        Insert: {
          abv_pct?: number | null
          alcohol_g?: number
          caffeine_mg?: number
          calories?: number
          created_at?: string
          date: string
          id?: string
          kind?: string
          logged_at?: string
          meal_entry_id?: string | null
          name?: string
          updated_at?: string
          user_id?: string
          volume_ml?: number
        }
        Update: {
          abv_pct?: number | null
          alcohol_g?: number
          caffeine_mg?: number
          calories?: number
          created_at?: string
          date?: string
          id?: string
          kind?: string
          logged_at?: string
          meal_entry_id?: string | null
          name?: string
          updated_at?: string
          user_id?: string
          volume_ml?: number
        }
        Relationships: []
      }
      exercises: {
        Row: {
          category: string
          created_at: string
          equipment: string
          id: string
          instructions: string[]
          name: string
          notes: string | null
          primary_muscles: string[]
          secondary_muscles: string[]
          updated_at: string
          user_id: string
          tracking: string
        }
        Insert: {
          category?: string
          created_at?: string
          equipment?: string
          id?: string
          instructions?: string[]
          name: string
          notes?: string | null
          primary_muscles?: string[]
          secondary_muscles?: string[]
          updated_at?: string
          user_id?: string
          tracking?: string
        }
        Update: {
          category?: string
          created_at?: string
          equipment?: string
          id?: string
          instructions?: string[]
          name?: string
          notes?: string | null
          primary_muscles?: string[]
          secondary_muscles?: string[]
          updated_at?: string
          user_id?: string
          tracking?: string
        }
        Relationships: []
      }
      fasts: {
        Row: {
          created_at: string
          ended_at: string | null
          id: string
          started_at: string
          target_hours: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          ended_at?: string | null
          id?: string
          started_at: string
          target_hours?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          id?: string
          started_at?: string
          target_hours?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      foods: {
        Row: {
          calories: number
          carbs_g: number
          created_at: string
          fat_g: number
          fiber_g: number | null
          id: string
          is_favorite: boolean
          last_used_at: string | null
          name: string
          protein_g: number
          serving: string
          sugar_g: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          calories?: number
          carbs_g?: number
          created_at?: string
          fat_g?: number
          fiber_g?: number | null
          id?: string
          is_favorite?: boolean
          last_used_at?: string | null
          name: string
          protein_g?: number
          serving?: string
          sugar_g?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          calories?: number
          carbs_g?: number
          created_at?: string
          fat_g?: number
          fiber_g?: number | null
          id?: string
          is_favorite?: boolean
          last_used_at?: string | null
          name?: string
          protein_g?: number
          serving?: string
          sugar_g?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meal_entries: {
        Row: {
          created_at: string
          date: string
          id: string
          is_favorite: boolean
          logged_at: string
          note: string | null
          slot: string
          source: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          is_favorite?: boolean
          logged_at?: string
          note?: string | null
          slot: string
          source?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          is_favorite?: boolean
          logged_at?: string
          note?: string | null
          slot?: string
          source?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meal_entry_items: {
        Row: {
          amount: string
          calories: number
          carbs_g: number
          created_at: string
          date: string
          fat_g: number
          fiber_g: number | null
          id: string
          meal_entry_id: string
          name: string
          position: number
          protein_g: number
          sugar_g: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: string
          calories?: number
          carbs_g?: number
          created_at?: string
          date: string
          fat_g?: number
          fiber_g?: number | null
          id?: string
          meal_entry_id: string
          name: string
          position?: number
          protein_g?: number
          sugar_g?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: string
          calories?: number
          carbs_g?: number
          created_at?: string
          date?: string
          fat_g?: number
          fiber_g?: number | null
          id?: string
          meal_entry_id?: string
          name?: string
          position?: number
          protein_g?: number
          sugar_g?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_entry_items_meal_entry_id_fkey"
            columns: ["meal_entry_id"]
            isOneToOne: false
            referencedRelation: "meal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          calorie_target: number
          carbs_target_g: number
          created_at: string
          default_rest_seconds: number
          display_name: string
          activity_level: string | null
          birth_year: number | null
          goal: string | null
          goal_pace: string | null
          goal_weight_kg: number | null
          height_cm: number | null
          onboarding_completed: boolean
          on_target_pct: number
          sex: string | null
          distance_unit: string
          exercise_rest: Json
          exercise_units: Json
          exercise_alternatives: Json
          fat_target_g: number
          id: string
          is_premium: boolean
          protein_target_g: number
          theme: string
          updated_at: string
          user_id: string
          water_goal_ml: number
          water_unit: string
          water_large_ml: number | null
          water_small_ml: number | null
          workouts_per_week: number
          split_core: boolean
          core_workouts_per_week: number
          macro_plan: Json
          weight_unit: string
          creatine_setup_done: boolean
          creatine_used_before: boolean | null
          creatine_frequency: string | null
          creatine_dose_g: number | null
          creatine_since: string | null
        }
        Insert: {
          calorie_target?: number
          carbs_target_g?: number
          created_at?: string
          default_rest_seconds?: number
          display_name?: string
          activity_level?: string | null
          birth_year?: number | null
          goal?: string | null
          goal_pace?: string | null
          goal_weight_kg?: number | null
          height_cm?: number | null
          onboarding_completed?: boolean
          on_target_pct?: number
          sex?: string | null
          distance_unit?: string
          exercise_rest?: Json
          exercise_units?: Json
          exercise_alternatives?: Json
          fat_target_g?: number
          id: string
          is_premium?: boolean
          protein_target_g?: number
          theme?: string
          updated_at?: string
          user_id?: string
          water_goal_ml?: number
          water_unit?: string
          water_large_ml?: number | null
          water_small_ml?: number | null
          workouts_per_week?: number
          split_core?: boolean
          core_workouts_per_week?: number
          macro_plan?: Json
          weight_unit?: string
          creatine_setup_done?: boolean
          creatine_used_before?: boolean | null
          creatine_frequency?: string | null
          creatine_dose_g?: number | null
          creatine_since?: string | null
        }
        Update: {
          calorie_target?: number
          carbs_target_g?: number
          created_at?: string
          default_rest_seconds?: number
          display_name?: string
          activity_level?: string | null
          birth_year?: number | null
          goal?: string | null
          goal_pace?: string | null
          goal_weight_kg?: number | null
          height_cm?: number | null
          onboarding_completed?: boolean
          on_target_pct?: number
          sex?: string | null
          distance_unit?: string
          exercise_rest?: Json
          exercise_units?: Json
          exercise_alternatives?: Json
          fat_target_g?: number
          id?: string
          is_premium?: boolean
          protein_target_g?: number
          theme?: string
          updated_at?: string
          user_id?: string
          water_goal_ml?: number
          water_unit?: string
          water_large_ml?: number | null
          water_small_ml?: number | null
          workouts_per_week?: number
          split_core?: boolean
          core_workouts_per_week?: number
          macro_plan?: Json
          weight_unit?: string
          creatine_setup_done?: boolean
          creatine_used_before?: boolean | null
          creatine_frequency?: string | null
          creatine_dose_g?: number | null
          creatine_since?: string | null
        }
        Relationships: []
      }
      runs: {
        Row: {
          activity_type: string
          avg_pace_s_per_km: number | null
          created_at: string
          distance_m: number
          duration_seconds: number
          elapsed_seconds: number
          elevation_gain_m: number | null
          ended_at: string | null
          id: string
          notes: string | null
          points: Json
          polyline: string
          splits: Json
          started_at: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          activity_type?: string
          avg_pace_s_per_km?: number | null
          created_at?: string
          distance_m?: number
          duration_seconds?: number
          elapsed_seconds?: number
          elevation_gain_m?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          points?: Json
          polyline?: string
          splits?: Json
          started_at: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          activity_type?: string
          avg_pace_s_per_km?: number | null
          created_at?: string
          distance_m?: number
          duration_seconds?: number
          elapsed_seconds?: number
          elevation_gain_m?: number | null
          ended_at?: string | null
          id?: string
          notes?: string | null
          points?: Json
          polyline?: string
          splits?: Json
          started_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_meal_items: {
        Row: {
          amount: string
          calories: number
          carbs_g: number
          created_at: string
          fat_g: number
          fiber_g: number | null
          id: string
          name: string
          position: number
          protein_g: number
          saved_meal_id: string
          sugar_g: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: string
          calories?: number
          carbs_g?: number
          created_at?: string
          fat_g?: number
          fiber_g?: number | null
          id?: string
          name: string
          position?: number
          protein_g?: number
          saved_meal_id: string
          sugar_g?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount?: string
          calories?: number
          carbs_g?: number
          created_at?: string
          fat_g?: number
          fiber_g?: number | null
          id?: string
          name?: string
          position?: number
          protein_g?: number
          saved_meal_id?: string
          sugar_g?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_meal_items_saved_meal_id_fkey"
            columns: ["saved_meal_id"]
            isOneToOne: false
            referencedRelation: "saved_meals"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_meals: {
        Row: {
          created_at: string
          id: string
          is_favorite: boolean
          last_used_at: string | null
          name: string
          notes: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_favorite?: boolean
          last_used_at?: string | null
          name: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_favorite?: boolean
          last_used_at?: string | null
          name?: string
          notes?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sets: {
        Row: {
          created_at: string
          done: boolean
          exercise_id: string
          id: string
          is_pr: boolean
          performed_at: string
          position: number
          reps: number
          set_type: string
          updated_at: string
          user_id: string
          weight_kg: number
          workout_exercise_id: string
          workout_id: string
          duration_seconds: number | null
          distance_m: number | null
        }
        Insert: {
          created_at?: string
          done?: boolean
          exercise_id: string
          id?: string
          is_pr?: boolean
          performed_at?: string
          position?: number
          reps?: number
          set_type?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number
          workout_exercise_id: string
          workout_id: string
          duration_seconds?: number | null
          distance_m?: number | null
        }
        Update: {
          created_at?: string
          done?: boolean
          exercise_id?: string
          id?: string
          is_pr?: boolean
          performed_at?: string
          position?: number
          reps?: number
          set_type?: string
          updated_at?: string
          user_id?: string
          weight_kg?: number
          workout_exercise_id?: string
          workout_id?: string
          duration_seconds?: number | null
          distance_m?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sets_workout_exercise_id_fkey"
            columns: ["workout_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_exercises"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sets_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      template_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          exercise_name: string
          id: string
          notes: string | null
          position: number
          rest_seconds: number | null
          sets: Json
          template_id: string
          updated_at: string
          user_id: string
          superset_group: string | null
          alternatives: Json
        }
        Insert: {
          created_at?: string
          exercise_id: string
          exercise_name: string
          id?: string
          notes?: string | null
          position?: number
          rest_seconds?: number | null
          sets?: Json
          template_id: string
          updated_at?: string
          user_id?: string
          superset_group?: string | null
          alternatives?: Json
        }
        Update: {
          created_at?: string
          exercise_id?: string
          exercise_name?: string
          id?: string
          notes?: string | null
          position?: number
          rest_seconds?: number | null
          sets?: Json
          template_id?: string
          updated_at?: string
          user_id?: string
          superset_group?: string | null
          alternatives?: Json
        }
        Relationships: [
          {
            foreignKeyName: "template_exercises_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "workout_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      water_logs: {
        Row: {
          amount_ml: number
          created_at: string
          date: string
          id: string
          logged_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_ml: number
          created_at?: string
          date: string
          id?: string
          logged_at?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          amount_ml?: number
          created_at?: string
          date?: string
          id?: string
          logged_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weigh_ins: {
        Row: {
          created_at: string
          date: string
          id: string
          note: string | null
          updated_at: string
          user_id: string
          weight_kg: number
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          note?: string | null
          updated_at?: string
          user_id?: string
          weight_kg: number
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          note?: string | null
          updated_at?: string
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      workout_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          exercise_name: string
          id: string
          notes: string | null
          position: number
          rest_seconds: number | null
          updated_at: string
          user_id: string
          workout_id: string
          superset_group: string | null
        }
        Insert: {
          created_at?: string
          exercise_id: string
          exercise_name: string
          id?: string
          notes?: string | null
          position?: number
          rest_seconds?: number | null
          updated_at?: string
          user_id?: string
          workout_id: string
          superset_group?: string | null
        }
        Update: {
          created_at?: string
          exercise_id?: string
          exercise_name?: string
          id?: string
          notes?: string | null
          position?: number
          rest_seconds?: number | null
          updated_at?: string
          user_id?: string
          workout_id?: string
          superset_group?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_templates: {
        Row: {
          created_at: string
          id: string
          last_used_at: string | null
          name: string
          notes: string | null
          position: number
          updated_at: string
          user_id: string
          archived_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name: string
          notes?: string | null
          position?: number
          updated_at?: string
          user_id?: string
          archived_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          name?: string
          notes?: string | null
          position?: number
          updated_at?: string
          user_id?: string
          archived_at?: string | null
        }
        Relationships: []
      }
      workouts: {
        Row: {
          created_at: string
          duration_seconds: number
          ended_at: string | null
          id: string
          is_core: boolean | null
          name: string
          notes: string | null
          pr_count: number
          started_at: string
          template_id: string | null
          total_sets: number
          total_volume_kg: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          is_core?: boolean | null
          name: string
          notes?: string | null
          pr_count?: number
          started_at: string
          template_id?: string | null
          total_sets?: number
          total_volume_kg?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          ended_at?: string | null
          id?: string
          is_core?: boolean | null
          name?: string
          notes?: string | null
          pr_count?: number
          started_at?: string
          template_id?: string | null
          total_sets?: number
          total_volume_kg?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workouts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "workout_templates"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      ai_usage_take: {
        Args: { p_global_limit: number; p_user: string; p_user_limit: number }
        Returns: string
      }
      delete_my_data: { Args: never; Returns: undefined }
      delete_user_account: { Args: { p_user: string }; Returns: number }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
