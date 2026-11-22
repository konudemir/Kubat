import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';
import type { Activity, Goal, Pace, Sex } from './logic/plan';

export type StepId = 'welcome' | 'name' | 'goal' | 'body' | 'target' | 'activity' | 'disclaimer' | 'plan';
/** 'disclaimer' = health disclaimer (not medical advice), always right before the plan reveal. */
const ALL_STEPS: StepId[] = ['welcome', 'name', 'goal', 'body', 'target', 'activity', 'disclaimer', 'plan'];

/** Steps for the current answers (goal weight + pace is skipped when maintaining). */
export function stepsFor(goal: Goal | null): StepId[] {
  return goal === 'maintain' ? ALL_STEPS.filter((s) => s !== 'target') : ALL_STEPS;
}

export type OnboardingDraft = {
  /** Draft initialized for this user id (else it is re-seeded). */
  userId: string | null;
  step: StepId;
  name: string;
  goal: Goal | null;
  sex: Sex | null;
  birthYear: number;
  heightCm: number;
  weightKg: number;
  goalWeightKg: number | null;
  pace: Pace;
  activity: Activity | null;
};

type State = OnboardingDraft & {
  set: (patch: Partial<OnboardingDraft>) => void;
  seed: (d: OnboardingDraft) => void;
};

/** Onboarding answers so far. PERSISTED per step so killing the app resumes where you left off. */
export const useOnboarding = create<State>()(
  persist(
    (set) => ({
      userId: null,
      step: 'welcome',
      name: '',
      goal: null,
      sex: null,
      birthYear: 1995,
      heightCm: 175,
      weightKg: 75,
      goalWeightKg: null,
      pace: 'steady',
      activity: null,
      set: (patch) => set(patch),
      seed: (d) => set(d),
    }),
    { name: 'kubat-onboarding', storage: zustandStorage, version: 1 },
  ),
);
