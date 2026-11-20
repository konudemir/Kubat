import AsyncStorage from '@react-native-async-storage/async-storage';
import { createJSONStorage } from 'zustand/middleware';

/** Shared AsyncStorage-backed storage for persisted Zustand stores. */
export const zustandStorage = createJSONStorage(() => AsyncStorage);
