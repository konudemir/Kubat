/** Where real steps come from. Only Android has a source (source.android.ts); web and iOS use this stand-in. */
export type ConnectResult = 'granted' | 'denied' | 'unavailable';

export const STEPS_SUPPORTED: boolean = false;

export async function connectSteps(): Promise<ConnectResult> {
  return 'unavailable';
}

export async function readSteps(_window: { startTime: string; endTime: string }): Promise<number | null> {
  throw new Error('steps_unavailable');
}

export function openHealthConnect(): void {}
