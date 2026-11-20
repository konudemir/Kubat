/**
 * User-facing release notes, keyed by BUILD_LABEL (src/lib/version.ts).
 * EVERY change that bumps the build label adds an entry at the TOP:
 * 3–6 short, plain-language bullets written for the user, not technical.
 * Shown once in the "What's new in Kubat" sheet after the update arrives
 * (all entries since the last version the user saw), and in Profile → About.
 */
export type ReleaseNote = { label: string; title: string; notes: string[] };

export const RELEASE_NOTES: ReleaseNote[] = [
  {
    label: '2026-11-20.4',
    title: 'A fresh new look',
    notes: [
      'New Today screen: your calories, workout, water, weight and streak at a glance',
      'New floating navbar with a + button for quick logging (workout, meal, weigh-in, water)',
      'New Progress tab with body, strength and nutrition charts — tap or drag a chart to see values',
      'Profile now opens from your avatar on the Today screen',
      'Smoother animations, new font and a cleaner card design everywhere',
    ],
  },
];
