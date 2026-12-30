/** Health Connect (Android): reads the step total, nothing else, and never writes. */
import type { ConnectResult } from './source';

export const STEPS_SUPPORTED: boolean = true;

// Loaded on first use, so a problem in the native module can never stop the app from launching.
const load = () => import('react-native-health-connect');

let ready: Promise<boolean> | null = null;
async function client() {
  const hc = await load();
  ready ??= hc.initialize();
  try {
    await ready;
  } catch (e) {
    ready = null;
    throw e;
  }
  return hc;
}

export async function connectSteps(): Promise<ConnectResult> {
  try {
    const { getSdkStatus, SdkAvailabilityStatus } = await load();
    if ((await getSdkStatus()) !== SdkAvailabilityStatus.SDK_AVAILABLE) return 'unavailable';
    const hc = await client();
    const isSteps = (p: { accessType: string; recordType: string }) => p.accessType === 'read' && p.recordType === 'Steps';
    if ((await hc.getGrantedPermissions()).some(isSteps)) return 'granted';
    const granted = await hc.requestPermission([{ accessType: 'read', recordType: 'Steps' }]);
    return granted.some(isSteps) ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}

/** Total steps in the window; Health Connect removes doubles between phone and watch. Throws without permission. */
export async function readSteps(window: { startTime: string; endTime: string }): Promise<number> {
  const hc = await client();
  const r = await hc.aggregateRecord({ recordType: 'Steps', timeRangeFilter: { operator: 'between', ...window } });
  return r.COUNT_TOTAL;
}

export function openHealthConnect(): void {
  void load()
    .then((hc) => hc.openHealthConnectSettings())
    .catch(() => {});
}
