/**
 * Where the Supabase session (login tokens) is kept: the Android Keystore /
 * iOS Keychain via expo-secure-store, chunked (chunkedStore.ts). Sessions saved
 * by older builds in AsyncStorage are moved over on first read. Web keeps AsyncStorage.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { chunkedStore } from './chunkedStore';

const secure = {
  get: (k: string) => SecureStore.getItemAsync(k),
  set: (k: string, v: string) => SecureStore.setItemAsync(k, v),
  del: (k: string) => SecureStore.deleteItemAsync(k),
};
const legacy = {
  get: (k: string) => AsyncStorage.getItem(k),
  set: (k: string, v: string) => AsyncStorage.setItem(k, v),
  del: (k: string) => AsyncStorage.removeItem(k),
};

export const authStorage = Platform.OS === 'web' ? AsyncStorage : chunkedStore(secure, legacy);
