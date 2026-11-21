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
  - **Auth → URL configuration → Site URL**: your web deletion page or homepage (not localhost).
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
5. For runs: allow location **"Allow all the time"** and notifications when asked.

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
| Run stops recording with screen off | Location permission must be "Allow all the time"; also disable battery optimization for Kubat (Android Settings → Apps → Kubat → Battery → Unrestricted). |
| Rest-timer notification missing | Allow notifications for Kubat in Android settings. |
| Changes show "waiting to sync" | You're offline or the server rejected something — Profile → Sync shows details; *Sync now* retries. |
