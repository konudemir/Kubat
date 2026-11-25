// usage: SCHEME=dark node flow.js <outdir> '<json steps>'  steps: [["goto","/x"],["click","Text"],["expect","Text"],["shot","name"],["wait",ms],["scroll",y]]
const { chromium } = require('playwright');
const out = process.argv[2]; const steps = JSON.parse(process.argv[3]); const scheme = process.env.SCHEME || 'dark';
const session = { access_token: 'x.eyJzdWIiOiJ1MSJ9.y', token_type: 'bearer', expires_in: 360000, expires_at: 4102444800, refresh_token: 'r',
  user: { id: '00000000-0000-0000-0000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'demir@example.com', app_metadata: {}, user_metadata: {}, created_at: '2025-01-01T00:00:00Z' } };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: Number(process.env.VW || 390), height: Number(process.env.VH || 844) }, deviceScaleFactor: 1, colorScheme: scheme, locale: process.env.LOCALE || 'en-GB' });
  await ctx.route(/supabase\.co/, require('./mock'));
  await ctx.route(/u\.expo\.dev/, (r) => r.abort());
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.text().includes('ERR_FAILED')) errors.push('CONSOLE ' + m.text().slice(0, 300)); });
  await page.goto('http://localhost:8081/');
  const extra = JSON.parse(process.env.SETTINGS || '{}');
  await page.evaluate(([s, theme, seen, extra]) => {
    if (!extra.__nosession) localStorage.setItem('sb-abcdefghijklmnop-auth-token', JSON.stringify(s));
    localStorage.setItem('kubat-whatsnew', JSON.stringify({ state: { lastSeen: seen }, version: 1 }));
    localStorage.setItem('kubat-settings', JSON.stringify({ state: { theme, hydratedForUser: s.user.id, name: '', onboardingDone: true, ...extra }, version: 3 }));
  }, [session, scheme, process.env.SEEN || '2099-01-01.1', extra]);
  for (const [op, arg] of steps) {
    try {
      if (op === 'goto') { await page.goto('http://localhost:8081' + arg); await page.waitForTimeout(3000); }
      else if (op === 'click') { await page.getByText(arg, { exact: true }).last().click(); await page.waitForTimeout(900); }
      else if (op === 'clickFirst') { await page.getByText(arg, { exact: true }).first().click(); await page.waitForTimeout(900); }
      else if (op === 'clickLabelFirst') { await page.getByLabel(arg, { exact: true }).first().click(); await page.waitForTimeout(900); }
      else if (op === 'clickLabel') { await page.getByLabel(arg, { exact: true }).last().click(); await page.waitForTimeout(900); }
      else if (op === 'wait') await page.waitForTimeout(arg);
      else if (op === 'scroll') { await page.mouse.move(195, 400); await page.mouse.wheel(0, arg); await page.waitForTimeout(700); }
      else if (op === 'drag') { await page.mouse.move(200, 450); await page.mouse.down(); for (let i = 1; i <= 12; i++) await page.mouse.move(200 + (arg * i) / 12, 452); await page.mouse.up(); await page.waitForTimeout(1200); }
      else if (op === 'type') { await page.keyboard.type(arg); await page.waitForTimeout(300); }
      else if (op === 'fill') { const [ph, val] = arg; await page.getByPlaceholder(ph).first().fill(val); await page.waitForTimeout(300); }
      else if (op === 'expect') await page.getByText(arg, { exact: false }).first().waitFor({ state: 'visible', timeout: 8000 });
      else if (op === 'shot') await page.screenshot({ path: `${out}/${scheme}_${arg}.png` });
    } catch (e) { errors.push(`STEP ${op} ${arg}: ${e.message.split('\n')[0]}`); }
  }
  console.log(errors.slice(0, 20).join('\n'));
  await browser.close();
  // STRICT=1 (CI smoke test): fail on a crash (page error) or a step that didn't work (e.g. an `expect` text never showed).
  if (process.env.STRICT && errors.some((e) => e.startsWith('PAGEERROR') || e.startsWith('STEP'))) process.exit(1);
})();
