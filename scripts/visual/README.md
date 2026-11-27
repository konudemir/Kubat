# Visual smoke test (no phone needed)

Renders the real app in headless Chromium via the web build, signed in with a fake session and
fake Supabase data (`fixtures.js`), so screens can be screenshotted and checked.

```bash
# 1. web build pointing at a fake Supabase project (requests are intercepted)
EXPO_PUBLIC_SUPABASE_URL=https://abcdefghijklmnop.supabase.co EXPO_PUBLIC_SUPABASE_ANON_KEY=x \
  npx expo export --platform web --output-dir /tmp/kubat-web
# 2. serve it (SPA fallback) on :8081
node scripts/visual/serve.js /tmp/kubat-web 8081 &
# 3. drive it (Playwright is pre-installed in cloud sessions: NODE_PATH=$(npm root -g))
SCHEME=dark NODE_PATH=$(npm root -g) node scripts/visual/flow.js /tmp/shots \
  '[["goto","/today"],["shot","today"],["clickLabel","Quick add"],["shot","quick"]]'
```

Env `LOCALE=tr-TR` = Turkish phone. `VW=1280 VH=800` = desktop browser (sidebar layout; CI runs `smoke.json` at both widths and `smoke-desktop.json` at desktop width). Steps: `goto <path>`, `expect <text>` (must become visible; with `STRICT=1` a miss or a page crash exits 1 — CI uses `smoke.json`), `click <exact text>` (last match), `clickFirst <exact text>`, `clickLabel <accessibility label>` (last match), `clickLabelFirst <label>`, `scroll <dy>`, `drag <dx>` (horizontal finger swipe), `fill [placeholder, value]`,
`type <text>`, `wait <ms>`, `shot <name>`. Env: `SCHEME=light|dark`, `SEEN=<build label>` (last seen release notes; default far
future = no "What's new" sheet), `SETTINGS='{"name":"Demir"}'` (merged into persisted settings).
Writes (POST/PATCH/DELETE) are kept in memory for the run, so re-fetches after a sync still show them. `EMPTY_TPL=1` = account without templates. `PARTIAL=1` = a low-intake day two days ago (partial-day sheet). Web is only a smoke test — native-only modules (maps, notifications) don't run there.
