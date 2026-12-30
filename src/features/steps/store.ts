import { create } from 'zustand';

/** Step counts read in this session. In memory only: health data that is never saved or sent. */
export const useStepCounts = create<{ byDay: Record<string, number>; problem: boolean }>()(() => ({ byDay: {}, problem: false }));
