import { randomUUID } from 'expo-crypto';

/** Client-generated UUID v4 (rows are created offline, so ids are made on device). */
export function newId(): string {
  return randomUUID();
}
