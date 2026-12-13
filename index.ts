// App entry: Expo Router, plus the Android home-screen widget's background handler.
import 'expo-router/entry';
import { Platform } from 'react-native';

if (Platform.OS === 'android') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { registerWidgetTaskHandler } = require('react-native-android-widget') as typeof import('react-native-android-widget');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { widgetTaskHandler } = require('./src/features/widget/handler') as typeof import('./src/features/widget/handler');
  registerWidgetTaskHandler(widgetTaskHandler);
}
