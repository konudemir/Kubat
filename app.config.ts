import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic Expo config.
 *
 * IMPORTANT (fingerprint): everything in this object is part of the native
 * fingerprint. Do NOT put values here that change per commit (build label,
 * commit message, secrets) or every push will require a new APK.
 * EXPO_PUBLIC_* env vars are read directly in JS via process.env (Expo inlines
 * them into the bundle), see src/lib/env.ts.
 */
const EAS_PROJECT_ID = '6400c0bb-1a54-4a28-8673-a7610e393cfa';
const BUNDLE_ID = 'com.demirkonu.kubat';
// Splash / window color = the app's light ("Desert Clay") background, `bg` in src/theme/tokens.ts.
// The splash is light even when the phone is in dark mode (light is Kubat's default theme).
const LIGHT_BG = '#F1E6DA';

// Warn (don't fail) when building without Supabase env — the app shows a
// "not configured" screen instead of crashing.
if (!process.env.EXPO_PUBLIC_SUPABASE_URL || !process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
  // eslint-disable-next-line no-console
  console.warn('[app.config] EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY not set.');
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Kubat',
  slug: 'kubat',
  // The EAS project 6400c0bb-… lives under the "konudemirs-team" Expo account
  // (verified in CI: owner must match the project id's account).
  owner: 'konudemirs-team',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'kubat',
  userInterfaceStyle: 'automatic',
  backgroundColor: LIGHT_BG,
  runtimeVersion: { policy: 'fingerprint' },
  updates: {
    url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: BUNDLE_ID,
    // "Kubat the Bull" (scripts/generate-icons.mjs): gradient background layer + bull head foreground + themed-icon silhouette.
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      backgroundImage: './assets/images/adaptive-icon-background.png',
      monochromeImage: './assets/images/adaptive-icon-monochrome.png',
      backgroundColor: '#B0431F',
    },
    predictiveBackGestureEnabled: false,
    // Health data + the login session must not end up in Google's cloud backups (2026-11-25).
    allowBackup: false,
    // No location: Runs/GPS was removed (2026-11-24). blockedPermissions strips them
    // even if a library's manifest would merge them in.
    // CAMERA: only for the barcode scanner (Diet → Add meal → Scan barcode), asked when first used.
    // READ_STEPS: Health Connect, only the step count, asked when the user connects it (src/features/steps).
    permissions: ['POST_NOTIFICATIONS', 'VIBRATE', 'WAKE_LOCK', 'CAMERA', 'android.permission.health.READ_STEPS'],
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      // expo-camera's plugin adds these; the scanner and the file pickers (Storage Access Framework) don't need them.
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.ACCESS_COARSE_LOCATION',
      'android.permission.ACCESS_FINE_LOCATION',
      'android.permission.ACCESS_BACKGROUND_LOCATION',
      'android.permission.FOREGROUND_SERVICE_LOCATION',
    ],
  },
  web: {
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    [
      'expo-splash-screen',
      {
        // The bull icon tile (50 % of splash-icon.png, so Android 12+'s round splash mask never clips it).
        backgroundColor: LIGHT_BG,
        image: './assets/images/splash-icon.png',
        imageWidth: 240,
        dark: { backgroundColor: LIGHT_BG, image: './assets/images/splash-icon.png' },
      },
    ],
    [
      'expo-notifications',
      {
        color: '#B0431F',
        icon: './assets/images/notification-icon.png',
      },
    ],
    'expo-localization',
    // Login session in the Android Keystore (src/lib/secureStorage.ts). Backups are off app-wide (allowBackup).
    ['expo-secure-store', { configureAndroidBackup: false }],
    ['expo-camera', { cameraPermission: 'Kubat uses the camera to scan food barcodes.', microphonePermission: false, recordAudioAndroid: false }],
    'expo-sharing',
    'expo-image',
    'expo-updates',
    'expo-font',
    // Health Connect needs Android 8 (API 26).
    ['expo-build-properties', { android: { minSdkVersion: 26 } }],
    'react-native-health-connect',
    [
      // Home-screen widget "Kubat Today" (src/features/widget; drawn from a snapshot the app writes).
      'react-native-android-widget',
      {
        widgets: [
          {
            name: 'KubatToday',
            label: 'Kubat Today',
            description: 'Calories left, protein, water, creatine and your streak',
            minWidth: '250dp',
            minHeight: '110dp',
            targetCellWidth: 4,
            targetCellHeight: 2,
            resizeMode: 'horizontal|vertical',
            updatePeriodMillis: 1800000,
          },
        ],
      },
    ],
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    eas: { projectId: EAS_PROJECT_ID },
    router: {},
  },
});
