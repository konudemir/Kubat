import { create } from 'zustand';

/** Step counts (null = read, but no app shared any) read in this session. In memory only: health data that is never saved or sent. */
export const useStepCounts = create<{ byDay: Record<string, number | null>; problem: boolean }>()(() => ({ byDay: {}, problem: false }));
