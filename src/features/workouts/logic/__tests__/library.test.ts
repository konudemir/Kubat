import type { ExerciseRow } from '@/lib/db-types';
import { exerciseLibrary, filterExercises } from '../../exercises';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const custom = (name: string) => ({ id: name, name, equipment: 'machine', category: 'strength', primary_muscles: ['chest'], secondary_muscles: [], instructions: [], tracking: 'weight_reps' }) as unknown as ExerciseRow;

it('is built once and shared until custom exercises or the language change', () => {
  const rows = [custom('Aaa press')];
  const a = exerciseLibrary(rows, 'en');
  expect(exerciseLibrary(rows, 'en')).toBe(a);
  expect(a.list[0].name).toBe('Aaa press');
  const names = a.list.map((e) => e.name);
  expect(names).toEqual([...names].sort((x, y) => x.localeCompare(y, 'en')));
  expect(exerciseLibrary([...rows, custom('Zzz')], 'en').list).toHaveLength(a.list.length + 1);
  expect(exerciseLibrary(rows, 'tr')).not.toBe(a);
});

it('search matches names and muscles and combines with the filters', () => {
  const { list } = exerciseLibrary([custom('Aaa press')], 'en');
  expect(filterExercises(list, ' AAA ', null, null).map((e) => e.id)).toEqual(['Aaa press']);
  expect(filterExercises(list, 'hamstr', null, null).length).toBeGreaterThan(0);
  expect(filterExercises(list, 'press', 'chest', 'machine').every((e) => e.equipment === 'machine')).toBe(true);
  expect(filterExercises(list, '', null, null)).toHaveLength(list.length);
});
