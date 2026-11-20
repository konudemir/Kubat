import { CalendarSheet } from '@/components';
import { addDays, fromDay, toDay } from '@/lib/dates';
import { markerDots, useCalendarData } from '../useCalendarData';

/** The shared date picker with calendar markers (workout / diet / body) for ±2 months around the value. */
export function DayPickerSheet(props: { visible: boolean; value: string; onSelect: (d: string) => void; onClose: () => void; title?: string; maxDay?: string }) {
  const v = fromDay(props.value);
  const start = toDay(new Date(v.getFullYear(), v.getMonth() - 2, 1));
  const end = addDays(toDay(new Date(v.getFullYear(), v.getMonth() + 3, 1)), -1);
  const { markers } = useCalendarData(start, end);
  return <CalendarSheet {...props} dots={(d) => markerDots(markers.get(d))} />;
}
