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
  backgroundColor: '#0B1220',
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
      NSLocationWhenInUseUsageDescription:
        'Kubat uses your location to record the route, distance and pace of your runs and walks.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'Kubat keeps recording your run when the screen is off or the app is in the background.',
      UIBackgroundModes: ['location', 'fetch'],
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      foregroundImage: './assets/images/adaptive-icon.png',
      monochromeImage: './assets/images/adaptive-icon-monochrome.png',
      backgroundColor: '#0B1220',
    },
    predictiveBackGestureEnabled: false,
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
      'ACCESS_BACKGROUND_LOCATION',
      'FOREGROUND_SERVICE',
      'FOREGROUND_SERVICE_LOCATION',
      'POST_NOTIFICATIONS',
      'VIBRATE',
      'WAKE_LOCK',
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
        backgroundColor: '#0B1220',
        image: './assets/images/splash-icon.png',
        imageWidth: 200,
        dark: { backgroundColor: '#0B1220', image: './assets/images/splash-icon.png' },
      },
    ],
    [
      'expo-location',
      {
        locationAlwaysAndWhenInUsePermission:
          'Kubat keeps recording your run when the screen is off or the app is in the background.',
        locationWhenInUsePermission:
          'Kubat uses your location to record the route, distance and pace of your runs and walks.',
        isAndroidBackgroundLocationEnabled: true,
        isAndroidForegroundServiceEnabled: true,
      },
    ],
    [
      'expo-notifications',
      {
        color: '#22D3EE',
        icon: './assets/images/notification-icon.png',
      },
    ],
    'expo-localization',
    'expo-image',
    '@maplibre/maplibre-react-native',
    'expo-updates',
    'expo-font',
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    eas: { projectId: EAS_PROJECT_ID },
    router: {},
  },
});
