/**
 * Activity catalog for the calories-burned calculator. MET values (light /
 * moderate / vigorous) are rounded from the Compendium of Physical Activities
 * (Ainsworth et al., adult compendium 2011 / 2024 update). Names are English
 * keys (tk) — call t(a.name) where shown; Turkish lives in i18n/tr/burn.ts.
 */
import type { IconName } from '@/components/Icon';
import { tk } from '@/lib/i18n';

export type Intensity = 'light' | 'moderate' | 'vigorous';
export const INTENSITIES: Intensity[] = ['light', 'moderate', 'vigorous'];
export type SpeedKind = 'walk' | 'run' | 'cycle';
export type Category = 'cardio' | 'gym' | 'sports' | 'outdoor' | 'daily';

export type Activity = {
  id: string;
  name: string;
  category: Category;
  icon: IconName;
  met: Record<Intensity, number>;
  /** distance can be entered; speed then sets the effort */
  speed?: SpeedKind;
  /** typical speed per intensity, km/h (used to estimate steps already on the counter) */
  typicalKmh?: Record<Intensity, number>;
  /** a step counter counts this activity (walks, runs, hikes) */
  stepsCounted?: boolean;
  /** extra words that should find it in search (English) */
  aka?: string;
};

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'cardio', label: tk('Cardio') },
  { id: 'gym', label: tk('Gym & studio') },
  { id: 'sports', label: tk('Sports') },
  { id: 'outdoor', label: tk('Outdoors') },
  { id: 'daily', label: tk('Daily life') },
];

const m = (light: number, moderate: number, vigorous: number) => ({ light, moderate, vigorous });

export const ACTIVITIES: Activity[] = [
  // Cardio
  { id: 'walking', name: tk('Walking'), category: 'cardio', icon: 'footprints', met: m(2.8, 3.5, 5.0), speed: 'walk', typicalKmh: m(3.2, 4.8, 6.4), stepsCounted: true, aka: 'walk stroll treadmill' },
  { id: 'running', name: tk('Running'), category: 'cardio', icon: 'zap', met: m(8.3, 9.8, 11.8), speed: 'run', typicalKmh: m(8, 9.7, 12), stepsCounted: true, aka: 'run jog jogging treadmill' },
  { id: 'cycling', name: tk('Cycling'), category: 'cardio', icon: 'bike', met: m(5.8, 8.0, 10.0), speed: 'cycle', aka: 'bike bicycle road' },
  { id: 'spin', name: tk('Stationary bike'), category: 'cardio', icon: 'bike', met: m(3.5, 6.8, 8.8), aka: 'spinning indoor cycling exercise bike' },
  { id: 'elliptical', name: tk('Elliptical'), category: 'cardio', icon: 'activity', met: m(4.0, 5.0, 7.0), aka: 'cross trainer' },
  { id: 'rowing', name: tk('Rowing machine'), category: 'cardio', icon: 'activity', met: m(4.8, 7.0, 8.5), aka: 'row erg' },
  { id: 'stairs-machine', name: tk('Stair climber'), category: 'cardio', icon: 'arrow-up', met: m(6.0, 9.0, 11.0), aka: 'stairmaster step mill' },
  { id: 'jump-rope', name: tk('Jump rope'), category: 'cardio', icon: 'repeat', met: m(8.8, 11.8, 12.3), aka: 'skipping' },
  { id: 'swimming', name: tk('Swimming'), category: 'cardio', icon: 'droplet', met: m(5.8, 8.3, 9.8), aka: 'swim pool laps' },
  { id: 'hiit', name: tk('HIIT / circuit training'), category: 'cardio', icon: 'flame', met: m(4.3, 6.0, 8.0), aka: 'interval crossfit bootcamp tabata' },
  { id: 'aerobics', name: tk('Aerobics / dance class'), category: 'cardio', icon: 'activity', met: m(5.0, 6.5, 7.3), aka: 'zumba step class' },
  // Gym & studio
  { id: 'weights', name: tk('Weight training'), category: 'gym', icon: 'dumbbell', met: m(3.5, 5.0, 6.0), aka: 'lifting strength resistance gym bodybuilding powerlifting' },
  { id: 'calisthenics', name: tk('Bodyweight training'), category: 'gym', icon: 'body', met: m(2.8, 3.8, 8.0), aka: 'calisthenics push-ups pull-ups home workout' },
  { id: 'yoga', name: tk('Yoga'), category: 'gym', icon: 'body', met: m(2.5, 3.0, 4.0), aka: 'vinyasa power yoga' },
  { id: 'pilates', name: tk('Pilates'), category: 'gym', icon: 'body', met: m(2.8, 3.0, 3.8), aka: 'reformer' },
  { id: 'stretching', name: tk('Stretching / mobility'), category: 'gym', icon: 'body', met: m(2.3, 2.3, 2.8), aka: 'mobility foam roll' },
  { id: 'boxing', name: tk('Boxing / kickboxing'), category: 'gym', icon: 'zap', met: m(5.5, 7.8, 9.0), aka: 'punching bag sparring kick boxing' },
  { id: 'martial-arts', name: tk('Martial arts'), category: 'gym', icon: 'zap', met: m(5.3, 7.5, 10.3), aka: 'karate judo taekwondo bjj jiu jitsu mma' },
  { id: 'climbing', name: tk('Climbing / bouldering'), category: 'gym', icon: 'arrow-up', met: m(5.8, 7.5, 8.0), aka: 'rock climbing wall' },
  // Sports
  { id: 'football', name: tk('Football (soccer)'), category: 'sports', icon: 'circle', met: m(7.0, 8.0, 10.0), aka: 'soccer futsal' },
  { id: 'basketball', name: tk('Basketball'), category: 'sports', icon: 'circle', met: m(6.0, 6.5, 8.0) },
  { id: 'volleyball', name: tk('Volleyball'), category: 'sports', icon: 'circle', met: m(3.0, 4.0, 8.0), aka: 'beach volleyball' },
  { id: 'tennis', name: tk('Tennis'), category: 'sports', icon: 'circle', met: m(5.0, 7.3, 8.0) },
  { id: 'padel', name: tk('Padel / squash'), category: 'sports', icon: 'circle', met: m(6.0, 7.3, 12.0), aka: 'racquetball' },
  { id: 'badminton', name: tk('Badminton'), category: 'sports', icon: 'circle', met: m(5.5, 6.0, 7.0) },
  { id: 'table-tennis', name: tk('Table tennis'), category: 'sports', icon: 'circle', met: m(4.0, 4.0, 5.0), aka: 'ping pong' },
  { id: 'golf', name: tk('Golf (walking)'), category: 'sports', icon: 'circle', met: m(3.5, 4.3, 4.8) },
  { id: 'dancing', name: tk('Dancing'), category: 'sports', icon: 'activity', met: m(4.5, 5.5, 7.8), aka: 'salsa party' },
  { id: 'skating', name: tk('Skating'), category: 'sports', icon: 'activity', met: m(5.0, 7.0, 9.0), aka: 'ice roller inline skateboard' },
  // Outdoors
  { id: 'hiking', name: tk('Hiking'), category: 'outdoor', icon: 'map', met: m(5.3, 6.0, 7.8), speed: 'walk', typicalKmh: m(3.5, 4.5, 5.5), stepsCounted: true, aka: 'trekking mountain trail' },
  { id: 'skiing', name: tk('Skiing / snowboarding'), category: 'outdoor', icon: 'navigation', met: m(4.3, 5.3, 8.0), aka: 'ski snowboard downhill' },
  { id: 'xc-skiing', name: tk('Cross-country skiing'), category: 'outdoor', icon: 'navigation', met: m(6.8, 9.0, 12.5), aka: 'nordic' },
  { id: 'kayaking', name: tk('Kayaking / canoeing'), category: 'outdoor', icon: 'droplet', met: m(3.5, 5.8, 12.0), aka: 'paddle sup' },
  { id: 'surfing', name: tk('Surfing'), category: 'outdoor', icon: 'droplet', met: m(3.0, 4.0, 5.0) },
  { id: 'horse-riding', name: tk('Horse riding'), category: 'outdoor', icon: 'activity', met: m(3.8, 5.5, 7.3), aka: 'horseback equestrian' },
  // Daily life
  { id: 'housework', name: tk('Cleaning the house'), category: 'daily', icon: 'home', met: m(2.3, 3.3, 3.8), aka: 'housework vacuuming mopping chores' },
  { id: 'gardening', name: tk('Gardening'), category: 'daily', icon: 'sun', met: m(2.3, 3.8, 5.0), aka: 'yard work digging weeding' },
  { id: 'mowing', name: tk('Mowing the lawn'), category: 'daily', icon: 'sun', met: m(4.0, 5.5, 6.0), aka: 'lawnmower grass' },
  { id: 'snow', name: tk('Shoveling snow'), category: 'daily', icon: 'navigation', met: m(5.3, 5.3, 7.5) },
  { id: 'moving', name: tk('Moving / carrying boxes'), category: 'daily', icon: 'layers', met: m(4.0, 5.8, 7.5), aka: 'lifting furniture heavy' },
  { id: 'stairs', name: tk('Climbing stairs'), category: 'daily', icon: 'arrow-up', met: m(4.0, 6.0, 8.8), aka: 'steps staircase' },
  { id: 'kids', name: tk('Playing with kids'), category: 'daily', icon: 'user', met: m(2.8, 4.0, 5.8), aka: 'children playground' },
  { id: 'dog', name: tk('Walking the dog'), category: 'daily', icon: 'footprints', met: m(3.0, 3.5, 4.0), speed: 'walk', typicalKmh: m(3.0, 4.0, 5.0), stepsCounted: true, aka: 'dog walk' },
  { id: 'shopping', name: tk('Shopping / errands'), category: 'daily', icon: 'layers', met: m(2.3, 2.5, 3.0), aka: 'groceries' },
  { id: 'cooking', name: tk('Cooking'), category: 'daily', icon: 'utensils', met: m(2.0, 2.5, 3.3), aka: 'kitchen' },
  { id: 'standing', name: tk('Standing work'), category: 'daily', icon: 'body', met: m(1.8, 2.3, 3.0), aka: 'standing desk' },
  { id: 'physical-job', name: tk('Physical job'), category: 'daily', icon: 'dumbbell', met: m(3.0, 4.5, 6.5), aka: 'construction labor warehouse work' },
];

/** Anything else: the user types a name and picks how hard it felt. */
export const CUSTOM_ACTIVITY: Activity = { id: 'custom', name: tk('Other activity'), category: 'daily', icon: 'plus-circle', met: m(3.0, 5.0, 8.0) };

const BY_ID = new Map(ACTIVITIES.map((a) => [a.id, a]));
export const findActivity = (id: string): Activity | undefined => (id === CUSTOM_ACTIVITY.id ? CUSTOM_ACTIVITY : BY_ID.get(id));

const norm = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i');

/**
 * Search: every word of the query must appear in the English name, the
 * localized name or the extra words. `localName` = t(name) for the app language.
 */
export function searchActivities(query: string, localName: (a: Activity) => string, category: Category | null = null): Activity[] {
  const words = norm(query).split(/\s+/).filter(Boolean);
  return ACTIVITIES.filter((a) => {
    if (category && a.category !== category) return false;
    if (!words.length) return true;
    const hay = norm(`${a.name} ${localName(a)} ${a.aka ?? ''}`);
    return words.every((w) => hay.includes(w));
  });
}
