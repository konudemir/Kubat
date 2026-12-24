/**
 * Public runtime config. EXPO_PUBLIC_* vars are inlined into the JS bundle at
 * build/update time (must be accessed as literal `process.env.EXPO_PUBLIC_X`).
 * In CI they come from GitHub secrets (see .github/workflows/deploy.yml).
 */
export const env = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  /** The web app (Cloudflare Pages, deploy.yml → web): share links from the phone point here. */
  webUrl: 'https://kubat.pages.dev',
  /** Commit message of the deployed update (set by CI). */
  updateMessage: process.env.EXPO_PUBLIC_UPDATE_MESSAGE ?? '',
  /** Short commit SHA of the deployed update (set by CI). */
  commitSha: process.env.EXPO_PUBLIC_COMMIT_SHA ?? '',
};

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey);
