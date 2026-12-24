import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { G, Polygon } from 'react-native-svg';

import { t } from '@/lib/i18n';
import { useTheme } from '@/theme';
import { projectBody } from '../logic/body3d';
import { importanceOf, muscleTone } from '../logic/importance';
import { BODY_BOTTOM, BODY_TOP } from '../logic/bodyModel';
import { BODY_MUSCLE_NAMES, type BodyMuscle } from '../logic/regions';
import type { Level } from '../logic/stimulus';

const VIEW_W = 64;
/** Degrees turned per pixel dragged. */
const DRAG = 0.8;

type Props = {
  levels: Partial<Record<BodyMuscle, Level>>;
  height: number;
  /** Starting turn angle in degrees (0 = front, 180 = back). */
  angle?: number;
  /** Turn smoothly to `deg` whenever `n` changes (Front / Side / Back buttons). */
  target?: { deg: number; n: number };
  interactive?: boolean;
  selected?: BodyMuscle | null;
  onSelect?: (m: BodyMuscle) => void;
};

/**
 * The 3D muscle body: drag sideways to turn it, tap a muscle to pick it. Each muscle
 * lights up in the workouts color by its level; surfaces turning away get darker.
 */
export const Body3D = memo(Body3DView);

function Body3DView({ levels, height, angle = 0, target, interactive = true, selected, onSelect }: Props) {
  const { c } = useTheme();
  const [deg, setDeg] = useState(angle);
  const start = useRef(angle);
  const anim = useRef<number | null>(null);
  const current = useRef(angle);

  const stop = () => {
    if (anim.current != null) cancelAnimationFrame(anim.current);
    anim.current = null;
  };
  const set = (d: number) => {
    current.current = ((d % 360) + 360) % 360;
    setDeg(current.current);
  };

  // Turn smoothly to a requested angle (Front / Side / Back buttons).
  useEffect(() => {
    if (!target) return;
    stop();
    const from = current.current;
    const delta = ((target.deg - from + 540) % 360) - 180;
    if (Math.abs(delta) < 0.5) return;
    const t0 = Date.now();
    const dur = 420;
    const step = () => {
      const f = Math.min(1, (Date.now() - t0) / dur);
      const e = 1 - Math.pow(1 - f, 3);
      set(from + delta * e);
      if (f < 1) anim.current = requestAnimationFrame(step);
      else anim.current = null;
    };
    anim.current = requestAnimationFrame(step);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.n]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .activeOffsetX([-6, 6])
        .failOffsetY([-14, 14])
        .onStart(() => {
          stop();
          start.current = current.current;
        })
        .onUpdate((e) => set(start.current + e.translationX * DRAG))
        .onEnd((e) => {
          // A little inertia after a flick (friction ≈ 4/s).
          let v = e.velocityX * DRAG;
          let last = Date.now();
          const step = () => {
            const now = Date.now();
            const dt = (now - last) / 1000;
            last = now;
            v *= Math.exp(-4 * dt);
            if (Math.abs(v) < 8) return void (anim.current = null);
            set(current.current + v * dt);
            anim.current = requestAnimationFrame(step);
          };
          if (Math.abs(v) > 60) anim.current = requestAnimationFrame(step);
        }),
    [],
  );

  useEffect(() => stop, []);

  const items = useMemo(() => projectBody(deg), [deg]);
  const width = (height * VIEW_W) / (BODY_BOTTOM - BODY_TOP + 2);

  const svg = (
    <View style={{ height, width: '100%', alignItems: 'center' }} accessible accessibilityLabel={t('Muscle map body')}>
      <Svg width={width} height={height} viewBox={`${-VIEW_W / 2} ${BODY_TOP - 1} ${VIEW_W} ${BODY_BOTTOM - BODY_TOP + 2}`}>
        {items.map((it) => {
          if (it.kind === 'part')
            return (
              <G key={it.key}>
                <Polygon points={it.outline} fill={c.border} />
                <Polygon points={it.inner} fill={c.surfaceRaised} />
              </G>
            );
          const level = levels[it.muscle];
          const tone = level === undefined ? null : muscleTone(level, importanceOf(it.muscle));
          return (
            <G key={it.key}>
              <Polygon points={it.points} fill={c.textMuted} fillOpacity={0.1 + 0.12 * it.light} />
              <Polygon
                points={it.points}
                fill={tone ? c[tone.color] : c.workouts}
                fillOpacity={tone ? tone.opacity * (0.55 + 0.45 * it.light) : 0}
                stroke={selected === it.muscle ? c.text : c.surface}
                strokeWidth={selected === it.muscle ? 0.9 : 0.45}
                strokeLinejoin="round"
                accessibilityLabel={t(BODY_MUSCLE_NAMES[it.muscle])}
                onPress={interactive && onSelect ? () => onSelect(it.muscle) : undefined}
              />
            </G>
          );
        })}
      </Svg>
    </View>
  );
  return interactive ? <GestureDetector gesture={pan}>{svg}</GestureDetector> : svg;
}
