/* eslint-disable @typescript-eslint/no-require-imports */
const { scanText, scanTracked } = require('../../../scripts/secret-scan.js') as {
  scanText: (path: string, text: string) => { rule: string }[];
  scanTracked: (cwd?: string) => { path: string; line: number; rule: string }[];
};

// Built from pieces so this file never contains a real-looking secret.
const jwt = ['eyJ' + 'hbGciOiJIUzI1NiIsInR5cCI6', 'eyJ' + 'yb2xlIjoic2VydmljZV9yb2xlIn0', 'abcdefghijklmnopqrstuv'].join('.');

describe('secret scan', () => {
  it('flags keys, tokens and secret files', () => {
    expect(scanText('src/x.ts', `const k = "${jwt}"`)).toHaveLength(1);
    expect(scanText('a.ts', 'sk-' + 'ant-api03-' + 'x'.repeat(30))[0].rule).toMatch(/Anthropic/);
    expect(scanText('a.ts', 'sb_' + 'secret_' + 'y'.repeat(20))[0].rule).toMatch(/Supabase secret/);
    expect(scanText('a.yml', 'SUPABASE_SERVICE_ROLE_KEY' + '=abcdef0123456789abcdef')[0].rule).toMatch(/assignment/);
    expect(scanText('a.txt', 'postgres://postgres:' + 'hunter22pw@db.example.com:5432/postgres')).toHaveLength(1);
    expect(scanText('.env', 'X=1')[0].rule).toMatch(/file/);
    expect(scanText('android/app/release.keystore', '')).toHaveLength(1);
  });

  it('ignores placeholders and env references', () => {
    expect(scanText('.env.example', 'EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key')).toEqual([]);
    expect(scanText('supabase/config.toml', '#   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...')).toEqual([]);
    expect(scanText('deploy.yml', 'EXPO_TOKEN: ${{ secrets.EXPO_TOKEN }}')).toEqual([]);
    expect(scanText('a.ts', "Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')")).toEqual([]);
  });

  it('finds nothing in the committed files', () => {
    expect(scanTracked()).toEqual([]);
  });
});
