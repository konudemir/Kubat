import { execSync } from 'child_process';
import { readFileSync } from 'fs';
import { join } from 'path';

import { createNavGuard, PENDING_MAX_MS, SETTLE_MS } from '../navGuard';

const setup = () => {
  const clock = { t: 1000 };
  return { clock, g: createNavGuard(() => clock.t) };
};

describe('navGuard', () => {
  it('is free until a navigation starts, then busy until the slide is over', () => {
    const { clock, g } = setup();
    expect(g.busy()).toBe(false);
    g.begin();
    expect(g.busy()).toBe(true);
    clock.t += 900; // a slow screen: taps made meanwhile arrive after it landed
    g.committed();
    expect(g.busy()).toBe(true);
    clock.t += SETTLE_MS;
    expect(g.busy()).toBe(false);
  });

  it('frees the app at once when the user goes back during the slide', () => {
    const { clock, g } = setup();
    g.begin();
    g.committed();
    clock.t += 100;
    g.committed(); // Android back: not asked for by us
    expect(g.busy()).toBe(false);
  });

  it('never blocks for long when a navigation goes nowhere', () => {
    const { clock, g } = setup();
    g.begin();
    clock.t += PENDING_MAX_MS;
    expect(g.busy()).toBe(false);
  });
});

/** The guard only works if every screen goes through it. */
it('screens use the guarded router and Pressable', () => {
  const root = join(__dirname, '../../..');
  const files = execSync('git ls-files -co --exclude-standard app src', { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter((f) => /\.tsx?$/.test(f) && !f.includes('__tests__'));
  const own = ['src/lib/nav.ts', 'src/components/Pressable.tsx', 'src/components/PressableScale.tsx', 'src/components/Sheet.tsx'];
  const bad: string[] = [];
  for (const f of files) {
    if (own.includes(f)) continue;
    let src: string;
    try {
      src = readFileSync(join(root, f), 'utf8');
    } catch {
      continue; // deleted but not committed yet
    }
    for (const m of src.matchAll(/import \{([^}]*)\} from '(expo-router|react-native)'/g)) {
      const names = m[1].split(',').map((x) => x.trim());
      if (m[2] === 'expo-router' && (names.includes('router') || names.includes('useRouter'))) bad.push(`${f}: import router from '@/lib/nav'`);
      if (m[2] === 'react-native' && names.includes('Pressable')) bad.push(`${f}: import Pressable from '@/components/Pressable'`);
    }
  }
  expect(bad).toEqual([]);
});
