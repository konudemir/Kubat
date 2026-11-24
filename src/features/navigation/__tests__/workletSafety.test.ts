/**
 * Guard against the 2026-11-24.1 crash: a gesture/animation worklet runs on
 * the UI thread; calling a plain JS function from it closes the app in release
 * builds. This compiles every app file the way Metro does (babel-preset-expo +
 * the worklets plugin) and checks each function a worklet calls directly is
 * a known worklet. To call JS from a worklet use scheduleOnRN(fn, ...args)
 * (or .runOnJS(true) on the gesture); a helper you call directly must have the
 * 'worklet' directive and be listed in PROJECT_WORKLETS below.
 */
import { transformFileSync } from '@babel/core';
import { readdirSync, statSync } from 'fs';
import { join } from 'path';

import { inEdgeZone, swipeIntent } from '../tabs';

/** Worklets from Reanimated / Worklets themselves. */
const LIBRARY_WORKLETS = new Set([
  'scheduleOnRN', 'runOnJS', 'withTiming', 'withSpring', 'withDelay', 'withSequence', 'withRepeat', 'withDecay',
  'cancelAnimation', 'interpolate', 'interpolateColor', 'clamp',
]);
/** Project functions with the 'worklet' directive (checked below). */
const PROJECT_WORKLETS: Record<string, unknown> = { swipeIntent, inEdgeZone };

function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) {
      if (!/__tests__|node_modules/.test(p)) files(p, out);
    } else if (/\.(tsx?)$/.test(f)) out.push(p);
  }
  return out;
}

const ROOT = join(__dirname, '../../../..');

describe('worklet safety', () => {
  it('project worklet helpers really are worklets', () => {
    for (const [name, fn] of Object.entries(PROJECT_WORKLETS)) {
      expect({ name, worklet: typeof (fn as { __workletHash?: number }).__workletHash === 'number' }).toEqual({ name, worklet: true });
    }
  });

  it('no worklet calls a plain JS function directly', () => {
    const bad: string[] = [];
    for (const f of [...files(join(ROOT, 'app')), ...files(join(ROOT, 'src'))]) {
      const code =
        transformFileSync(f, {
          filename: f,
          presets: ['babel-preset-expo'],
          babelrc: false,
          configFile: false,
          caller: { name: 'metro', platform: 'android', bundler: 'metro' } as never,
        })?.code ?? '';
      const re = /_init_data=\{code:"\(function (\w+)\([^)]*\)\{const\[([^\]]*)\]=this\.__closure;(.*?)\}\)"/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(code))) {
        // Gestures built with .runOnJS(true) run their callbacks on the JS thread: safe.
        const at = code.indexOf(`function ${m[1]}Factory(`);
        const chain = code.slice(code.lastIndexOf('Gesture.', at), at);
        if (at > 0 && chain.includes('.runOnJS(true)')) continue;
        for (const name of m[2].split(',').map((s) => s.trim())) {
          const called = new RegExp(`(^|[^.\\w])${name}\\(`).test(m[3]);
          if (called && !LIBRARY_WORKLETS.has(name) && !(name in PROJECT_WORKLETS)) bad.push(`${f.replace(ROOT, '')}: ${m[1]} calls ${name}()`);
        }
      }
    }
    expect(bad).toEqual([]);
  }, 120_000);
});
