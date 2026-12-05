/**
 * How much each muscle is worked by one hard set of an exercise (legs, hips, full body, cardio).
 * Same scale as upper.ts. Notes on the less obvious values:
 * - Squats and leg presses barely grow the hamstrings (Kubo 2019: full squats grew quads,
 *   adductors and glutes, not hamstrings — they are two-joint muscles kept at similar length),
 *   so hamstrings are left out there and adductors get a real share.
 * - Hip thrusts: glute EMG and growth ≈ squats for the glutes (Contreras 2015, Plotkin 2023), little quad growth.
 * - Deadlift variants: erectors highest in conventional, quads more in trap bar (Swinton 2011),
 *   quads/adductors more in sumo (Escamilla 2002).
 * - Calf work in squats/lunges is tiny; seated calf raises bias the soleus but both count fully for "calves".
 * - Cardio: relative involvement per session; the muscle map scales cardio separately (stimulus.ts).
 */
import type { MuscleWeights } from '@/features/muscles/logic/regions';

export const LOWER_WEIGHTS: Record<string, MuscleWeights> = {
  // ---- squats & presses
  Barbell_Squat: { quads: 1, glutes: 0.75, adductors: 0.6, lowerBack: 0.4, abs: 0.2 },
  Front_Squat: { quads: 1, glutes: 0.6, adductors: 0.5, midBack: 0.3, abs: 0.3, lowerBack: 0.3 },
  Goblet_Squat: { quads: 1, glutes: 0.6, adductors: 0.5, abs: 0.25 },
  Hack_Squat: { quads: 1, glutes: 0.5, adductors: 0.4 },
  Smith_Machine_Squat: { quads: 1, glutes: 0.6, adductors: 0.45 },
  Bodyweight_Squat: { quads: 1, glutes: 0.5, adductors: 0.4 },
  Leg_Press: { quads: 1, glutes: 0.6, adductors: 0.5 },
  Seated_Leg_Press: { quads: 1, glutes: 0.5, adductors: 0.4 },
  Leg_Extensions: { quads: 1 },
  Wall_Sit: { quads: 1, glutes: 0.3 },

  // ---- single leg
  Bulgarian_Split_Squat: { quads: 1, glutes: 0.8, adductors: 0.5, hamstrings: 0.2 },
  Dumbbell_Lunges: { quads: 1, glutes: 0.7, adductors: 0.5, hamstrings: 0.2 },
  Reverse_Lunge: { quads: 1, glutes: 0.8, adductors: 0.5, hamstrings: 0.25 },
  'Step-Up': { quads: 1, glutes: 0.8, hamstrings: 0.2, calves: 0.2 },

  // ---- hinges
  Barbell_Deadlift: { lowerBack: 1, glutes: 0.8, hamstrings: 0.7, quads: 0.5, adductors: 0.5, traps: 0.5, forearms: 0.5, lats: 0.4, midBack: 0.4 },
  Sumo_Deadlift: { glutes: 1, quads: 0.8, adductors: 0.8, lowerBack: 0.7, hamstrings: 0.6, traps: 0.4, forearms: 0.4 },
  Trap_Bar_Deadlift: { quads: 1, glutes: 0.9, lowerBack: 0.6, hamstrings: 0.5, traps: 0.5, forearms: 0.5, adductors: 0.4 },
  Romanian_Deadlift: { hamstrings: 1, glutes: 0.8, lowerBack: 0.6, adductors: 0.4, forearms: 0.4, traps: 0.25 },
  'Single-Leg_Romanian_Deadlift': { hamstrings: 1, glutes: 0.9, abductors: 0.5, lowerBack: 0.4, abs: 0.2 },
  Good_Morning: { hamstrings: 1, lowerBack: 0.8, glutes: 0.6, adductors: 0.3 },
  Kettlebell_Swing: { glutes: 1, hamstrings: 0.8, lowerBack: 0.6, forearms: 0.35, abs: 0.3, quads: 0.25 },

  // ---- glutes, hips, hamstrings, calves
  Barbell_Hip_Thrust: { glutes: 1, hamstrings: 0.35, quads: 0.35, adductors: 0.3 },
  Glute_Bridge: { glutes: 1, hamstrings: 0.4, quads: 0.2 },
  Cable_Glute_Kickback: { glutes: 1, hamstrings: 0.4 },
  Hip_Abduction_Machine: { abductors: 1, glutes: 0.5 },
  Hip_Adduction_Machine: { adductors: 1 },
  Lying_Leg_Curls: { hamstrings: 1, calves: 0.2 },
  Seated_Leg_Curl: { hamstrings: 1, calves: 0.2 },
  Standing_Calf_Raises: { calves: 1 },
  Seated_Calf_Raise: { calves: 1 },
  Calf_Press_Leg_Press: { calves: 1 },

  // ---- full body / conditioning
  Burpee: { quads: 0.6, glutes: 0.5, chest: 0.5, frontDelts: 0.4, triceps: 0.35, abs: 0.35, calves: 0.3 },
  Jump_Rope: { calves: 1, quads: 0.4, sideDelts: 0.2, forearms: 0.2 },

  // ---- cardio
  Treadmill_Run: { calves: 1, quads: 0.7, hamstrings: 0.6, glutes: 0.6, abs: 0.2 },
  Running: { calves: 1, quads: 0.7, hamstrings: 0.6, glutes: 0.6, abs: 0.2 },
  Walking: { calves: 0.6, quads: 0.4, glutes: 0.4, hamstrings: 0.3 },
  Incline_Walk: { glutes: 0.8, calves: 0.8, hamstrings: 0.5, quads: 0.5, lowerBack: 0.2 },
  Stationary_Bike: { quads: 1, glutes: 0.5, hamstrings: 0.35, calves: 0.35 },
  Cycling: { quads: 1, glutes: 0.5, hamstrings: 0.35, calves: 0.35 },
  Rowing_Machine: { quads: 0.8, midBack: 0.8, lats: 0.7, glutes: 0.6, hamstrings: 0.5, biceps: 0.4, rearDelts: 0.4, lowerBack: 0.3, forearms: 0.3 },
  Elliptical: { quads: 0.8, glutes: 0.6, hamstrings: 0.4, calves: 0.3, chest: 0.2, lats: 0.2 },
  Stair_Climber: { glutes: 1, quads: 1, calves: 0.5, hamstrings: 0.4 },
  Swimming: { lats: 1, frontDelts: 0.6, triceps: 0.5, chest: 0.5, sideDelts: 0.4, rearDelts: 0.3, abs: 0.3, quads: 0.3, glutes: 0.2 },
};
