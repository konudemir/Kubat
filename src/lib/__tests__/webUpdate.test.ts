import { entryScriptOf } from '../webUpdate';

describe('entryScriptOf', () => {
  it('finds the hashed entry bundle', () => {
    const html =
      '<script src="/_expo/static/js/web/__common-c06f8ce5.js" defer></script><script src="/_expo/static/js/web/entry-dfbe166d1bbda82a.js" defer></script>';
    expect(entryScriptOf(html)).toBe('/_expo/static/js/web/entry-dfbe166d1bbda82a.js');
  });
  it('works on a full script URL and returns null without one', () => {
    expect(entryScriptOf('https://kubat.pages.dev/_expo/static/js/web/entry-abc123.js')).toBe('/_expo/static/js/web/entry-abc123.js');
    expect(entryScriptOf('<html></html>')).toBeNull();
  });
});
