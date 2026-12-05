/**
 * How much each muscle is worked by one hard set of an exercise (upper body + core).
 *
 * Scale (per working set):
 *   1.0  prime mover, loaded through a large part of its range — a "direct set"
 *   0.5–0.8  major synergist — an "indirect set" (fractional counting: Pelland et al.,
 *            "The Resistance Training Dose Response", Sports Med 2025 — direct 1 / indirect 0.5
 *            predicted growth best)
 *   0.2–0.4  smaller helper or strong isometric stabiliser
 * Values below ~0.2 are left out (they don't add measurable growth stimulus).
 * Relative values follow EMG and muscle-growth studies, e.g. Barnett 1995 & Trebs 2010
 * (incline press → clavicular pec), Youdas 2010 (pull-up vs chin-up), Lehman 2004 &
 * Fenwick 2009 (rows), Brandão 2020 (bench press grows triceps less than direct work),
 * Maeo 2023 (overhead extension → long-head triceps), Saeterbakken 2013 (standing press → core),
 * Marchetti & Uchida 2011 (pullover is more chest than lats).
 */
import type { MuscleWeights } from '@/features/muscles/logic/regions';

export const UPPER_WEIGHTS: Record<string, MuscleWeights> = {
  // ---- chest
  'Barbell_Bench_Press_-_Medium_Grip': { chest: 1, upperChest: 0.6, frontDelts: 0.6, triceps: 0.5 },
  Dumbbell_Bench_Press: { chest: 1, upperChest: 0.6, frontDelts: 0.5, triceps: 0.4 },
  Smith_Machine_Bench_Press: { chest: 1, upperChest: 0.6, frontDelts: 0.5, triceps: 0.5 },
  Machine_Chest_Press: { chest: 1, upperChest: 0.5, frontDelts: 0.5, triceps: 0.5 },
  Incline_Dumbbell_Press: { upperChest: 1, chest: 0.6, frontDelts: 0.7, triceps: 0.4 },
  Barbell_Incline_Bench_Press: { upperChest: 1, chest: 0.6, frontDelts: 0.7, triceps: 0.5 },
  Incline_Chest_Press_Machine: { upperChest: 1, chest: 0.6, frontDelts: 0.6, triceps: 0.5 },
  Decline_Bench_Press: { chest: 1, upperChest: 0.3, triceps: 0.6, frontDelts: 0.3 },
  Dumbbell_Flyes: { chest: 1, upperChest: 0.6, frontDelts: 0.35 },
  Pec_Deck_Fly: { chest: 1, upperChest: 0.6, frontDelts: 0.25 },
  Cable_Crossover: { chest: 1, upperChest: 0.5, frontDelts: 0.3 },
  Pushups: { chest: 1, upperChest: 0.5, frontDelts: 0.5, triceps: 0.5, abs: 0.25 },
  Dumbbell_Pullover: { chest: 0.8, lats: 0.6, upperChest: 0.4, triceps: 0.4 },
  'Close-Grip_Bench_Press': { triceps: 1, chest: 0.7, upperChest: 0.4, frontDelts: 0.5 },
  'Dips_-_Triceps_Version': { triceps: 1, chest: 0.7, frontDelts: 0.6, upperChest: 0.2 },
  Bench_Dip: { triceps: 1, frontDelts: 0.4, chest: 0.3 },

  // ---- shoulders
  Standing_Military_Press: { frontDelts: 1, sideDelts: 0.6, triceps: 0.6, upperChest: 0.3, traps: 0.3, abs: 0.2 },
  Dumbbell_Shoulder_Press: { frontDelts: 1, sideDelts: 0.6, triceps: 0.5, upperChest: 0.25, traps: 0.25 },
  Machine_Shoulder_Press: { frontDelts: 1, sideDelts: 0.5, triceps: 0.5, upperChest: 0.25 },
  Arnold_Press: { frontDelts: 1, sideDelts: 0.6, triceps: 0.5, upperChest: 0.25 },
  Side_Lateral_Raise: { sideDelts: 1, frontDelts: 0.3, traps: 0.4 },
  Cable_Lateral_Raise: { sideDelts: 1, frontDelts: 0.3, traps: 0.35 },
  Machine_Lateral_Raise: { sideDelts: 1, frontDelts: 0.25, traps: 0.3 },
  Front_Raise: { frontDelts: 1, sideDelts: 0.3, upperChest: 0.35, traps: 0.25 },
  Rear_Delt_Fly: { rearDelts: 1, midBack: 0.6, traps: 0.3, sideDelts: 0.25 },
  Reverse_Fly_Machine: { rearDelts: 1, midBack: 0.6, traps: 0.3, sideDelts: 0.2 },
  Face_Pull: { rearDelts: 1, midBack: 0.6, traps: 0.5, sideDelts: 0.3 },
  Upright_Row: { sideDelts: 1, traps: 0.8, frontDelts: 0.5, biceps: 0.35, forearms: 0.25 },
  Dumbbell_Shrug: { traps: 1, forearms: 0.35 },

  // ---- back
  Bent_Over_Barbell_Row: { midBack: 1, lats: 0.75, rearDelts: 0.6, biceps: 0.5, lowerBack: 0.5, forearms: 0.3, hamstrings: 0.25 },
  'One-Arm_Dumbbell_Row': { midBack: 1, lats: 0.9, rearDelts: 0.5, biceps: 0.5, forearms: 0.25 },
  Seated_Cable_Rows: { midBack: 1, lats: 0.8, rearDelts: 0.5, biceps: 0.5, forearms: 0.25 },
  'T-Bar_Row': { midBack: 1, lats: 0.8, rearDelts: 0.5, biceps: 0.5, lowerBack: 0.4, forearms: 0.25 },
  Chest_Supported_Row: { midBack: 1, lats: 0.7, rearDelts: 0.6, biceps: 0.5 },
  'Iso-Lateral_Row': { midBack: 1, lats: 0.8, rearDelts: 0.5, biceps: 0.5 },
  Inverted_Row: { midBack: 1, lats: 0.7, rearDelts: 0.5, biceps: 0.5, abs: 0.25 },
  Pullups: { lats: 1, midBack: 0.6, biceps: 0.6, rearDelts: 0.35, forearms: 0.35, abs: 0.2 },
  'Chin-Up': { lats: 1, biceps: 0.8, midBack: 0.5, forearms: 0.35, chest: 0.2 },
  'Assisted_Pull-Up': { lats: 1, biceps: 0.5, midBack: 0.5, rearDelts: 0.3, forearms: 0.25 },
  'Wide-Grip_Lat_Pulldown': { lats: 1, midBack: 0.5, biceps: 0.5, rearDelts: 0.35, forearms: 0.25 },
  'Close-Grip_Lat_Pulldown': { lats: 1, biceps: 0.6, midBack: 0.5, rearDelts: 0.25, forearms: 0.25 },
  'Straight-Arm_Pulldown': { lats: 1, triceps: 0.3, rearDelts: 0.3, abs: 0.25 },
  Back_Extension: { lowerBack: 1, glutes: 0.6, hamstrings: 0.6 },
  Dead_Hang: { forearms: 1, lats: 0.25 },

  // ---- arms
  Barbell_Curl: { biceps: 1, forearms: 0.5, frontDelts: 0.2 },
  EZ_Bar_Curl: { biceps: 1, forearms: 0.45 },
  Dumbbell_Curl: { biceps: 1, forearms: 0.4 },
  Incline_Dumbbell_Curl: { biceps: 1, forearms: 0.35 },
  Preacher_Curl: { biceps: 1, forearms: 0.4 },
  Cable_Curl: { biceps: 1, forearms: 0.4 },
  Machine_Bicep_Curl: { biceps: 1, forearms: 0.3 },
  Concentration_Curl: { biceps: 1, forearms: 0.3 },
  Hammer_Curls: { biceps: 0.8, forearms: 0.8 },
  Triceps_Pushdown: { triceps: 1 },
  Overhead_Triceps_Extension: { triceps: 1 },
  Cable_Overhead_Triceps_Extension: { triceps: 1 },
  Skull_Crusher: { triceps: 1 },
  Machine_Triceps_Extension: { triceps: 1 },

  // ---- core
  Plank: { abs: 1, obliques: 0.6, frontDelts: 0.25 },
  Side_Plank: { obliques: 1, abs: 0.4, abductors: 0.5, sideDelts: 0.25 },
  Hollow_Hold: { abs: 1, obliques: 0.4 },
  Crunch: { abs: 1, obliques: 0.35 },
  Cable_Crunch: { abs: 1, obliques: 0.4 },
  Ab_Crunch_Machine: { abs: 1, obliques: 0.35 },
  Hanging_Leg_Raise: { abs: 1, obliques: 0.6, forearms: 0.4, lats: 0.25 },
  Lying_Leg_Raise: { abs: 1, obliques: 0.4 },
  Dead_Bug: { abs: 1, obliques: 0.5 },
  Russian_Twist: { obliques: 1, abs: 0.6 },
  Pallof_Press: { obliques: 1, abs: 0.6, frontDelts: 0.2 },
  Ab_Wheel_Rollout: { abs: 1, obliques: 0.6, lats: 0.4, frontDelts: 0.3, triceps: 0.2 },
  Mountain_Climbers: { abs: 0.8, obliques: 0.4, quads: 0.3, frontDelts: 0.3 },
};
