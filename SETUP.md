# Kubat — one-time setup

Most of this is already done; it's here so you (or a future Claude session) can verify or redo it.

## 1. GitHub Actions secrets  (repo → Settings → Secrets and variables → Actions)

| Secret | Where to get it |
|---|---|
| `EXPO_TOKEN` | expo.dev → Account settings → Access tokens |
| `SUPABASE_ACCESS_TOKEN` | supabase.com → Account → Access tokens |
| `SUPABASE_DB_PASSWORD` | the database password of the project |
| `SUPABASE_PROJECT_REF` | the `xxxx` in `https://xxxx.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase → Project settings → API → Project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project settings → API → anon/public key |
| `CLOUDFLARE_API_TOKEN` | web app only (section 6): Cloudflare → My Profile → API Tokens → Create token → **Custom token** with permission *Account → Cloudflare Pages → Edit* |
| `CLOUDFLARE_ACCOUNT_ID` | web app only: Cloudflare dashboard → Workers & Pages → *Account ID* in the right column |

Optional repository **variables** (same page → *Variables* tab): `CF_PAGES_PROJECT` (Pages project name, default `kubat`),
`KUBAT_CONTACT_EMAIL` (shown on the web deletion page).

The workflow copies the two `EXPO_PUBLIC_*` values into the EAS **preview** environment on every run (EAS builds run on Expo's servers and only see EAS env vars).

## 2. Expo / EAS

- Project `kubat`, id `6400c0bb-1a54-4a28-8673-a7610e393cfa`, owned by the Expo account **`konudemirs-team`** (that is where the project id lives; `owner` in `app.config.ts` must match). Builds/updates: expo.dev → konudemirs-team → kubat.
- The first CI run creates the Android keystore automatically (stored on EAS) and starts the first APK build.

## 3. Supabase settings

- **Auth security settings** (dashboard only — `supabase/config.toml` is just for local dev). Set these once:
  - **Auth → Providers → Email**: enabled, **"Confirm email" ON** (the app asks for the 6-digit code after sign-up),
    **Secure password change ON**, **Minimum password length 8**. If you are on a paid plan, also turn on
    **leaked password protection**.
  - **Auth → Rate limits**: keep them on (defaults are fine: sign-ups/sign-ins 30 per 5 min per IP, token
    verifications 30 per 5 min, e-mails per hour). Set up **custom SMTP** before publishing — the built-in sender
    only allows a few e-mails per hour and is not meant for production.
  - **Auth → URL configuration → Site URL**: the web app address, e.g. `https://kubat.pages.dev` (not localhost) —
    see section 6. **Redirect URLs**: add `https://kubat.pages.dev/**`.
  - **Auth → Email Templates → Confirm signup**: include the code, e.g. `Your Kubat code: {{ .Token }}`.
  - **Auth → Email Templates → Reset password**: include the code, e.g. `Your Kubat reset code: {{ .Token }}`.
  - **Auth → Providers → Anonymous sign-ins**: OFF. **Storage**: no buckets (Kubat doesn't use Storage).
- **Edge Function secrets** (Edge Functions → Secrets): `ANTHROPIC_API_KEY` (AI), optional
  `AI_DAILY_LIMIT_PER_USER` (default 30) and `AI_DAILY_GLOBAL_CAP` (default 500). `SUPABASE_SERVICE_ROLE_KEY`
  is injected by Supabase automatically — never put it in GitHub/EAS secrets or the app.
- Tables, RLS and functions are created by `supabase/migrations/` — the **database** job runs `supabase db push` on every deploy.

## 4. Install the app on your Android phone

1. Open the latest **Deploy** run in GitHub → Actions. The summary says **"NEW APK REQUIRED — install from <link>"** on the first run.
2. Open that expo.dev build link **on your phone** (signed in to expo.dev or via the link's QR/Install button). Wait until the build shows *Finished* (~10–20 min).
3. Tap **Install** → download the `.apk` → open it. Allow "Install unknown apps" for your browser if Android asks.
4. Open Kubat → sign up / sign in.
5. Allow notifications when asked (rest timer and reminders).

## 5. Premium: built-in AI meal logging (optional, any time later)

1. Turn Premium on for your account: Supabase → Table Editor → `profiles` → your row → set `is_premium` to `true`
   (or SQL editor: `update profiles set is_premium = true where id = '<your user id>';`). The app can't change this itself.
2. Create an API key at console.anthropic.com → API keys.
3. Store it as a function secret (never in the app or the repo):
   - Dashboard: Supabase → Edge Functions → Secrets → add `ANTHROPIC_API_KEY`, or
   - CLI: `supabase secrets set ANTHROPIC_API_KEY=sk-ant-... --project-ref <your project ref>`
4. The `ai-meal` function is deployed by the GitHub workflow on every push (job *database*). Secrets take effect
   immediately — no redeploy needed. Until the key exists, *Log with AI* shows "isn't set up yet".
5. Model: `supabase/functions/ai-meal/config.ts` → `AI_MODEL`.

## 6. Web app (Cloudflare Pages)

The **web** job in `deploy.yml` publishes the Expo web build on every push to `main`, after the checks and the database
migrations. The same site also serves the static pages from `web/` (`scripts/build-web-site.js`):

| Address | What |
|---|---|
| `/` (and every app path, e.g. `/diet`) | the Kubat web app (sidebar layout on screens ≥ 900 px wide) |
| `/about` | the old landing page (`web/index.html`) |
| `/legal/en/privacy.html` … `/legal/tr/…` | legal documents (Play Console privacy policy URL) |
| `/delete-account/` | account deletion without the app (Play Console deletion URL) |

One-time setup:
1. Create a free Cloudflare account. Add the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets (section 1).
   Until both exist, the web job builds the site and skips the upload (summary: "Skipped").
2. Push to `main` (or re-run the workflow). The first run creates the Pages project `kubat`. The address is
   `https://kubat.pages.dev`; if that name is taken Cloudflare picks another — it's in the web job's log and in
   Cloudflare → Workers & Pages → kubat. (A custom domain can be added there later.)
3. **Supabase → Auth → URL configuration**: Site URL = that address; Redirect URLs: add `https://<address>/**`.
   Sign-in, sign-up and password reset use 6-digit codes (no links back to the site), so nothing else is needed:
   the API, auth and the Edge Functions already accept requests from any origin (the functions send CORS headers).
4. Put the addresses in Play Console (privacy policy = `/legal/en/privacy.html`, deletion = `/delete-account/`) and replace
   the `[WEB DELETION PAGE URL]` placeholders in `legal/*.md` (then `npm run legal`).

On the web: the login session is kept in the browser's local storage (the phone uses the Android Keystore). Reminders,
the barcode camera (type the number instead) and clipboard auto-read are phone-only. Open tabs check for a new
version when they come back to the front and show **"Update ready · click to reload"**.
Reloading the page on `/delete-account` shows the web deletion page instead of the in-app screen (same result).

## How updates arrive

- JS-only changes → **OTA update** (summary: "✅ OTA update published"). The app checks on launch and whenever you return to it, then shows **"Update ready — tap to restart"**.
- Native changes (new native package, app config/plugins, icons, SDK upgrade) → **new APK** (summary: "🆕 NEW APK REQUIRED — install from <link>"). Install it over the old one (data is kept).
- Check what you're running: **Profile → App & updates** (build label, update ID, message, created-at, channel, runtime version). Tap **Check for updates** to force a check.

## Troubleshooting

| Problem | Fix |
|---|---|
| Update not showing | Fully close Kubat (swipe it away) and reopen it — **twice** (first launch downloads, second applies). Or Profile → *Check for updates* → *Restart*. |
| Summary says NEW APK REQUIRED | Install the APK from the link in the Actions summary; old APKs can't load updates for a new native runtime. |
| Workflow failed at *Checks* | Nothing was deployed. Open the failing step log; ask Claude to fix it (paste the error). |
| Workflow failed at *Database* | A migration failed; the app wasn't updated. Fix with a **new** migration (never edit an applied one). |
| "Kubat isn't configured" screen | `EXPO_PUBLIC_SUPABASE_URL` / `_ANON_KEY` secrets missing or empty — fix secrets, re-run the workflow. |
| Rest-timer notification missing | Allow notifications for Kubat in Android settings. |
| Changes show "waiting to sync" | You're offline or the server rejected something — Profile → Sync shows details; *Sync now* retries. |
