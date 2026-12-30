/** Health Connect (Android): reads the step total, nothing else, and never writes. */
import { stepsFromRecords, type StepRecord } from './logic';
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

const MAX_PAGES = 10;

/**
 * Total steps in the window, null when no app shared any. Health Connect's total
 * removes doubles between phone and watch, but can leave out apps that are not in
 * its priority list: when it is 0 the records are read directly. Throws without permission.
 */
export async function readSteps(window: { startTime: string; endTime: string }): Promise<number | null> {
  const hc = await client();
  const r = await hc.aggregateRecord({ recordType: 'Steps', timeRangeFilter: { operator: 'between', ...window } });
  if (r.COUNT_TOTAL > 0) return r.COUNT_TOTAL;
  const records: StepRecord[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await hc.readRecords('Steps', { timeRangeFilter: { operator: 'between', ...window }, pageSize: 1000, ...(pageToken ? { pageToken } : {}) });
    for (const x of res.records) records.push({ startTime: x.startTime, endTime: x.endTime, count: x.count, origin: x.metadata?.dataOrigin ?? '' });
    pageToken = res.pageToken;
    if (!pageToken) break;
  }
  return stepsFromRecords(records, window);
}

export function openHealthConnect(): void {
  void load()
    .then((hc) => hc.openHealthConnectSettings())
    .catch(() => {});
}
