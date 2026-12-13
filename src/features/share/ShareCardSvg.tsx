import { forwardRef } from 'react';
import Svg, { G, Rect, Text as SvgText } from 'react-native-svg';

import { BullTile } from '@/components/BullMark';
import { FONT_FAMILY } from '@/theme/fonts';
import { darkColors, lightColors } from '@/theme';
import type { StatTile } from './logic';

export const CARD_W = 1080;
export const CARD_H = 1350;
const PAD = 80;
const GAP = 32;

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * The share image (1080 × 1350, 4:5): bull + wordmark, period, name, up to 8 stat tiles, footer.
 * Drawn only with SVG so it can be exported as PNG (Svg.toDataURL on the phone, canvas on the web).
 */
export const ShareCardSvg = forwardRef<Svg, { width: number; dark: boolean; title: string; name: string; tiles: StatTile[]; footer: string }>(function ShareCardSvg(
  { width, dark, title, name, tiles, footer },
  ref,
) {
  const c = dark ? darkColors : lightColors;
  const font = (w: keyof typeof FONT_FAMILY) => ({ fontFamily: `${FONT_FAMILY[w]}, Inter, Roboto, Arial, sans-serif` });
  const rows = Math.max(1, Math.ceil(tiles.length / 2));
  const top = 420;
  const bottom = CARD_H - 150;
  const tileW = (CARD_W - PAD * 2 - GAP) / 2;
  const tileH = Math.min(230, (bottom - top - GAP * (rows - 1)) / rows);
  return (
    <Svg ref={ref} width={width} height={(width * CARD_H) / CARD_W} viewBox={`0 0 ${CARD_W} ${CARD_H}`}>
      <Rect width={CARD_W} height={CARD_H} fill={c.bg} />
      <G transform={`translate(${PAD} ${PAD}) scale(1.05)`}>
        <BullTile gid="share-bull" />
      </G>
      <SvgText x={PAD + 140} y={PAD + 74} fontSize={56} fill={c.text} {...font('bold')} letterSpacing={-1}>
        Kubat
      </SvgText>
      <SvgText x={PAD} y={300} fontSize={52} fill={c.text} {...font('bold')} letterSpacing={-1}>
        {clip(title, 34)}
      </SvgText>
      {name ? (
        <SvgText x={PAD} y={362} fontSize={34} fill={c.textSecondary} {...font('medium')}>
          {clip(name, 40)}
        </SvgText>
      ) : null}
      {tiles.map((tile, i) => {
        const x = PAD + (i % 2) * (tileW + GAP);
        const y = top + Math.floor(i / 2) * (tileH + GAP);
        const tone = c[tile.tone];
        const valueSize = tile.value.length > 12 ? 44 : 64;
        return (
          <G key={tile.key}>
            <Rect x={x} y={y} width={tileW} height={tileH} rx={36} fill={c.surface} />
            <Rect x={x + 36} y={y + 36} width={44} height={8} rx={4} fill={tone} />
            <SvgText x={x + 36} y={y + 96} fontSize={30} fill={c.textSecondary} {...font('medium')}>
              {clip(tile.label, 24)}
            </SvgText>
            <SvgText x={x + 36} y={y + tileH - 40} fontSize={valueSize} fill={c.text} {...font('bold')} letterSpacing={-1}>
              {clip(tile.value, tile.value.length > 12 ? 18 : 12)}
            </SvgText>
          </G>
        );
      })}
      <SvgText x={PAD} y={CARD_H - 70} fontSize={28} fill={c.textMuted} {...font('medium')}>
        {footer}
      </SvgText>
    </Svg>
  );
});
