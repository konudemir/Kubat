/** Runs without the app UI (Android widget host): reads the stored snapshot and draws the widget. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { WidgetTaskHandlerProps } from 'react-native-android-widget';

import { toDay } from '@/lib/dates';
import { readSnapshot, WIDGET_STORAGE_KEY, widgetView } from './logic';
import { TodayWidget } from './TodayWidget';

export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  if (props.widgetAction === 'WIDGET_DELETED' || props.widgetAction === 'WIDGET_CLICK') return;
  const snap = readSnapshot(await AsyncStorage.getItem(WIDGET_STORAGE_KEY).catch(() => null));
  const view = snap ? widgetView(snap, toDay()) : null;
  props.renderWidget(<TodayWidget snap={snap} view={view} width={props.widgetInfo.width} />);
}
