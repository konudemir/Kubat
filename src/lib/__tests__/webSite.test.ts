/* eslint-disable @typescript-eslint/no-require-imports */
const { rewriteSiteHtml, buildConfig, HEADERS } = require('../../../scripts/build-web-site.js') as {
  rewriteSiteHtml: (html: string) => string;
  buildConfig: (template: string, env: Record<string, string | undefined>) => string;
  HEADERS: string;
};

describe('web site build (Cloudflare Pages)', () => {
  it('points links to the static landing page at about.html (the app owns index.html)', () => {
    expect(rewriteSiteHtml('<a href="../index.html">Kubat</a> <a href="../../index.html">x</a>')).toBe('<a href="../about.html">Kubat</a> <a href="../../about.html">x</a>');
    expect(rewriteSiteHtml('<a href="legal/en/privacy.html">P</a>')).toBe('<a href="legal/en/privacy.html">P</a>');
  });
  it('fills only the public Supabase values into config.js', () => {
    const tpl = "window.KUBAT_CONFIG = {\n  supabaseUrl: '', // x\n  supabaseAnonKey: '',\n  contactEmail: '',\n};";
    const out = buildConfig(tpl, { EXPO_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon' });
    expect(out).toContain('supabaseUrl: "https://abc.supabase.co"');
    expect(out).toContain('supabaseAnonKey: "anon"');
    expect(out).toContain("contactEmail: ''");
    expect(buildConfig(tpl, {})).toBe(tpl);
  });
  it('caches hashed bundles forever and revalidates the app shell', () => {
    expect(HEADERS).toMatch(/\/_expo\/static\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/);
    expect(HEADERS).toMatch(/\/index\.html\n {2}Cache-Control: no-cache/);
  });
});
