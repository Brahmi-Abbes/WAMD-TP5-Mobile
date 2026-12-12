/**
 * Application Configuration & Constants
 * Configures API endpoints for physical Android devices (Expo Go), Android Emulators, and Web.
 */

import { Platform } from 'react-native';
import { normalizeApiUrl } from '../utils/url';

// Host machine's detected Wi-Fi LAN IP (Wi-Fi 2) for physical Android phone testing via Expo Go.
// Update if your computer's local IP changes (run `ipconfig` on Windows or `ifconfig` on macOS/Linux).
export const HOST_LAN_IP = '172.23.137.120';
export const BACKEND_PORT = 3000;

export const API_PRESETS = {
  USB_DEVICE: `http://127.0.0.1:${BACKEND_PORT}/api`,
  LAN_DEVICE: `http://${HOST_LAN_IP}:${BACKEND_PORT}/api`,
  ANDROID_EMULATOR: `http://10.0.2.2:${BACKEND_PORT}/api`,
  LOCALHOST: `http://localhost:${BACKEND_PORT}/api`,
};

/**
 * Determine the default API base URL for the current runtime.
 * Never defaults native mobile builds to localhost unless explicitly set in .env,
 * since localhost/127.0.0.1 on a phone requires `adb reverse tcp:3000 tcp:3000`.
 */
export const getDefaultApiUrl = () => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    const normalized = normalizeApiUrl(process.env.EXPO_PUBLIC_API_URL, BACKEND_PORT);
    if (normalized) {
      return normalized;
    }
  }
  if (Platform.OS === 'web') {
    return API_PRESETS.LOCALHOST;
  }
  return API_PRESETS.LAN_DEVICE;
};

export const DEFAULT_API_URL = getDefaultApiUrl();

export const STORAGE_KEYS = {
  JWT_TOKEN: 'pageturner_jwt_token',
  USER_DATA: '@pageturner_user_data',
  CART_ITEMS: '@pageturner_cart_items',
  API_URL_OVERRIDE: '@pageturner_api_url_override',
  API_DEFAULT_SNAPSHOT: '@pageturner_last_default_api_url',
};

export const DEFAULT_CATEGORIES = [
  'All',
  'Fiction',
  'Sci-Fi',
  'Technology',
  'Non-Fiction',
  'Mystery',
  'Biography',
];

export const FORM_CATEGORIES = [
  'Fiction',
  'Sci-Fi',
  'Technology',
  'Non-Fiction',
  'Mystery',
  'Biography',
  'Classic',
  'Literature',
  'Manga',
  'Philosophy',
  'Self-Improvement',
];

export const APP_INFO = {
  name: 'PageTurner',
  tagline: 'Independent Bookstore',
  currency: 'DA',
  version: '1.0.0',
  studentName: 'Brahmi Abbes',
  course: 'WAMD TD-TP 5',
};
