import { memo, useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/Icon';
import { useFocused } from '@/lib/useFocused';
import { radius, useTheme } from '@/theme';
import { ExerciseFigure } from '../figures/ExerciseFigure';
import { EXERCISE_FIGURES } from '../figures/poses';
import { blendFrames, figureBox, type Frame } from '../figures/skeleton';

/** One rep: hold at the start, move, hold at the end, move back (ms). */
const HOLD = 700;
const MOVE = 1100;
const CYCLE = 2 * (HOLD + MOVE);

/** 0 = start pose, 1 = end pose, eased (no overshoot). */
function phase(ms: number): number {
  const t = ms % CYCLE;
  const ease = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2;
  if (t < HOLD) return 0;
  if (t < HOLD + MOVE) return ease((t - HOLD) / MOVE);
  if (t < 2 * HOLD + MOVE) return 1;
  return 1 - ease((t - 2 * HOLD - MOVE) / MOVE);
}

type Box = [number, number, number, number];
const boxes = new Map<string, Box>();

/** Zoom in on the figure (same crop for the whole movement); worked out once per exercise. */
function boxFor(id: string, frames: readonly [Frame, Frame]): Box {
  let b = boxes.get(id);
  if (!b) {
    b = figureBox([frames[0], frames[1], blendFrames(frames[0], frames[1], 0.5)]);
    boxes.set(id, b);
  }
  return b;
}

/**
 * Animates an exercise by moving the figure smoothly from its start to its end
 * position and back, like a real rep (poses drawn in code, see figures/).
 * Thumbnails (still) show the end position. It rests while another screen is on top. Custom exercises show an icon.
 */
export const ExerciseAnimation = memo(ExerciseAnimationView);

function ExerciseAnimationView({ exerciseId, size = 220, still = false }: { exerciseId: string; size?: number; still?: boolean }) {
  const { c } = useTheme();
  const frames = EXERCISE_FIGURES[exerciseId];
  const [p, setP] = useState(still ? 1 : 0);

  const focused = useFocused(!still);

  useEffect(() => {
    if (!frames || still || !focused) return;
    let raf = 0;
    let last = 0;
    const start = Date.now();
    const tick = () => {
      const now = Date.now();
      // ~30 fps is plenty for a small drawing
      if (now - last > 33) {
        last = now;
        setP(phase(now - start));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frames, still, focused]);

  const box = frames ? boxFor(exerciseId, frames) : undefined;
  const frame: Frame | null = useMemo(() => {
    if (!frames) return null;
    if (still) return frames[1];
    if (p <= 0) return frames[0];
    if (p >= 1) return frames[1];
    return blendFrames(frames[0], frames[1], p);
  }, [frames, still, p]);

  const tile = { width: size, height: size * 0.75, borderRadius: radius.md, overflow: 'hidden' as const, backgroundColor: c.surfaceRaised };
  if (!frame) {
    return (
      <View style={[tile, { alignItems: 'center', justifyContent: 'center' }]}>
        <Icon name="dumbbell" size={size / 4} color={c.textMuted} />
      </View>
    );
  }
  return (
    <View style={tile}>
      <ExerciseFigure frame={frame} width={size} box={box} />
    </View>
  );
}
