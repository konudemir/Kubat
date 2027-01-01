# Kubat

Kubat is a personal all-in-one fitness app — **workouts**, **diet** (AI-prompt meal logging, macros, water, weight) and **progress charts** — built and launched with Expo + Supabase.

- Android APK via EAS Build, over-the-air updates via EAS Update (channel `preview`).
- Every push is checked and deployed automatically by `.github/workflows/deploy.yml`.
- One-time setup & troubleshooting: **[SETUP.md](SETUP.md)**

## Run locally

Requires Node 22+.

```bash
npm ci
cp .env.example .env   # fill in your Supabase URL + anon key
npm test               # unit tests (parsers, units, pace/distance, 1RM…)
npx tsc --noEmit       # type check
npx expo lint
```

The app uses native modules (notifications, haptics, gestures), so **Expo Go won't work**. Use a development build:

```bash
npx eas-cli build --profile development --platform android   # once; install the APK
npx expo start --dev-client
```

Other scripts: `npm run icons` (regenerate icon/splash PNGs), `npm run exercises` (re-download bundled exercise data), `npm run doctor`.
