import type { PersistedClient } from '@tanstack/react-query-persist-client';

import { createIdlePersister } from '../idlePersister';

const client = (n: number) => ({ timestamp: n, buster: '', clientState: { queries: [], mutations: [] } }) as PersistedClient;

function setup() {
  const data = new Map<string, string>();
  const storage = {
    getItem: async (k: string) => data.get(k) ?? null,
    setItem: jest.fn(async (k: string, v: string) => void data.set(k, v)),
    removeItem: async (k: string) => void data.delete(k),
  };
  return { data, storage, p: createIdlePersister({ storage, key: 'k', serialize: JSON.stringify, quietMs: 3000, maxMs: 10_000 }) };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('writes once, with the latest data, when changes stop', async () => {
  const { storage, p } = setup();
  for (let i = 1; i <= 3; i++) {
    void p.persistClient(client(i));
    jest.advanceTimersByTime(1000);
  }
  expect(storage.setItem).not.toHaveBeenCalled();
  jest.advanceTimersByTime(3000);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
  expect((await p.restoreClient())?.timestamp).toBe(3);
});

it('does not wait longer than maxMs while changes keep coming', () => {
  const { storage, p } = setup();
  for (let i = 0; i < 11; i++) {
    void p.persistClient(client(i));
    jest.advanceTimersByTime(1000);
  }
  expect(storage.setItem).toHaveBeenCalledTimes(1);
});

it('flush writes at once; signing out drops a waiting save', async () => {
  const { data, storage, p } = setup();
  void p.persistClient(client(1));
  await p.flush();
  expect(data.size).toBe(1);
  void p.persistClient(client(2));
  await p.removeClient();
  jest.advanceTimersByTime(60_000);
  expect(data.size).toBe(0);
  expect(storage.setItem).toHaveBeenCalledTimes(1);
});
