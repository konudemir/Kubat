import { centeredColumn, isWideWidth } from '../layout';
import { layout } from '../tokens';

describe('wide layout', () => {
  it('phones stay narrow, desktop windows get the sidebar', () => {
    expect(isWideWidth(360)).toBe(false);
    expect(isWideWidth(430)).toBe(false);
    expect(isWideWidth(899)).toBe(false);
    expect(isWideWidth(900)).toBe(true);
    expect(isWideWidth(1440)).toBe(true);
  });
  it('centers content only when wide', () => {
    expect(centeredColumn(false)).toBeUndefined();
    expect(centeredColumn(true)).toEqual({ width: '100%', maxWidth: layout.contentMaxWidth, alignSelf: 'center' });
    expect(centeredColumn(true, 400)?.maxWidth).toBe(400);
  });
});
