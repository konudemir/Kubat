/** The "Kubat Today" Android home-screen widget (react-native-android-widget primitives, not React Native views). */
import { FlexWidget, TextWidget, type ColorProp } from 'react-native-android-widget';

import { darkColors, lightColors, type ColorTokens } from '@/theme/tokens';
import type { WidgetSnapshot, WidgetView } from './logic';

const PAD = 14;

function Bar({ pct, width, color, track }: { pct: number; width: number; color: ColorProp; track: ColorProp }) {
  const w = Math.max(0, Math.round(width));
  const fillW = Math.round(w * pct);
  return (
    <FlexWidget style={{ width: w, height: 6, borderRadius: 3, backgroundColor: track, flexDirection: 'row' }}>
      {fillW > 0 ? <FlexWidget style={{ width: Math.max(6, fillW), height: 6, borderRadius: 3, backgroundColor: color }} /> : null}
    </FlexWidget>
  );
}

export function TodayWidget({ snap, view, width }: { snap: WidgetSnapshot | null; view: WidgetView | null; width: number }) {
  const c: ColorTokens = snap?.dark ? darkColors : lightColors;
  const col = (k: keyof ColorTokens) => c[k] as ColorProp;
  const inner = Math.max(120, width - PAD * 2);
  if (!snap || !view) {
    return (
      <FlexWidget
        clickAction="OPEN_APP"
        style={{ width: 'match_parent', height: 'match_parent', backgroundColor: col('surface'), borderRadius: 22, padding: PAD, justifyContent: 'center', alignItems: 'center' }}>
        <TextWidget text="Kubat" style={{ fontSize: 18, fontWeight: '700', color: col('text') }} />
        <TextWidget text={snap?.labels.openApp ?? 'Open Kubat'} style={{ fontSize: 13, color: col('textSecondary') }} />
      </FlexWidget>
    );
  }
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      accessibilityLabel={`${view.kcalNumber} ${view.kcalCaption}`}
      style={{ width: 'match_parent', height: 'match_parent', backgroundColor: col('surface'), borderRadius: 22, padding: PAD, flexDirection: 'column', justifyContent: 'space-between' }}>
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <FlexWidget style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <TextWidget text={view.kcalNumber} style={{ fontSize: 26, fontWeight: '700', color: view.over ? col('danger') : col('text') }} />
          <TextWidget text={` ${view.kcalCaption}`} style={{ fontSize: 13, color: col('textSecondary'), marginBottom: 4 }} />
        </FlexWidget>
        <TextWidget text={view.streak} style={{ fontSize: 12, fontWeight: '600', color: col('warning') }} maxLines={1} />
      </FlexWidget>
      <Bar pct={view.kcalPct} width={inner} color={view.over ? col('danger') : col('calories')} track={col('surfaceRaised')} />
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
        <FlexWidget style={{ flexDirection: 'column', width: Math.round(inner / 2 - 6) }}>
          <TextWidget text={view.protein} style={{ fontSize: 12, color: col('textSecondary') }} maxLines={1} truncate="END" />
          <Bar pct={view.proteinPct} width={inner / 2 - 6} color={col('protein')} track={col('surfaceRaised')} />
        </FlexWidget>
        <FlexWidget style={{ flexDirection: 'column', width: Math.round(inner / 2 - 6) }}>
          <TextWidget text={view.water} style={{ fontSize: 12, color: col('textSecondary') }} maxLines={1} truncate="END" />
          <Bar pct={view.waterPct} width={inner / 2 - 6} color={col('water')} track={col('surfaceRaised')} />
        </FlexWidget>
      </FlexWidget>
      {view.creatine ? (
        <TextWidget
          text={`${view.creatineDone ? '✓' : '○'} ${view.creatine}`}
          style={{ fontSize: 12, fontWeight: '600', color: view.creatineDone ? col('success') : col('textMuted') }}
        />
      ) : null}
    </FlexWidget>
  );
}
