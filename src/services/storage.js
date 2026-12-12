/**
 * Storage Abstraction Layer
 * - Uses expo-secure-store for encrypted JWT storage on Android/iOS.
 * - Uses AsyncStorage for shopping cart items, user metadata, and API endpoint override.
 * - Falls back gracefully to AsyncStorage on Web where SecureStore is unavailable.
 */

import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const isSecureStoreAvailable = async () => {
  if (Platform.OS === 'web') return false;
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
};

export const storage = {
  async setSecureItem(key, value) {
    try {
      const available = await isSecureStoreAvailable();
      if (available) {
        await SecureStore.setItemAsync(key, value);
      } else {
        await AsyncStorage.setItem(key, value);
      }
    } catch (error) {
      console.warn(`[Storage] Failed to write secure item "${key}":`, error.message);
    }
  },

  async getSecureItem(key) {
    try {
      const available = await isSecureStoreAvailable();
      if (available) {
        return await SecureStore.getItemAsync(key);
      }
      return await AsyncStorage.getItem(key);
    } catch (error) {
      console.warn(`[Storage] Failed to read secure item "${key}":`, error.message);
      return null;
    }
  },

  async removeSecureItem(key) {
    try {
      const available = await isSecureStoreAvailable();
      if (available) {
        await SecureStore.deleteItemAsync(key);
      } else {
        await AsyncStorage.removeItem(key);
      }
    } catch (error) {
      console.warn(`[Storage] Failed to delete secure item "${key}":`, error.message);
    }
  },

  async setItem(key, value) {
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      await AsyncStorage.setItem(key, serialized);
    } catch (error) {
      console.warn(`[Storage] Failed to write item "${key}":`, error.message);
    }
  },

  async getItem(key) {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw === null || raw === undefined) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    } catch (error) {
      console.warn(`[Storage] Failed to read item "${key}":`, error.message);
      return null;
    }
  },

  async removeItem(key) {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.warn(`[Storage] Failed to delete item "${key}":`, error.message);
    }
  },
};
