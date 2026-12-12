/**
 * Centralized Axios REST API Client for PageTurner Mobile
 * - Connects to the existing Node.js / Express backend (TP3/TP4).
 * - Automatically attaches Authorization: Bearer <JWT> on outgoing requests.
 * - Handles token expiration (401) and propagates session invalidation to AuthContext.
 * - Supports runtime API Base URL updates for physical device testing on LAN.
 */

import axios from 'axios';
import { BACKEND_PORT, DEFAULT_API_URL, STORAGE_KEYS } from '../constants/config';
import { storage } from './storage';
import { normalizeApiUrl, isLoopbackApiUrl } from '../utils/url';
import {
  executeWithTimeout,
  isRequestCanceled,
  REQUEST_TIMEOUT_MS,
} from '../utils/requestGuard';

let currentBaseUrl = DEFAULT_API_URL;
let inMemoryToken = null;
let hasLoadedStoredToken = false;
let unauthorizedListener = null;

const readStorageSafely = async (promise, timeoutMs = 2000) => {
  let timer = null;
  try {
    const timeoutFallback = new Promise((resolve) => {
      timer = setTimeout(() => resolve(null), timeoutMs);
    });
    return await Promise.race([promise, timeoutFallback]);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export const setInMemoryToken = (token) => {
  inMemoryToken = token || null;
  hasLoadedStoredToken = true;
};

export const getInMemoryToken = () => inMemoryToken;

export const setUnauthorizedListener = (listener) => {
  unauthorizedListener = listener;
};

const apiClient = axios.create({
  baseURL: currentBaseUrl,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export const updateApiBaseUrl = (newUrl) => {
  if (!newUrl) return '';
  const cleanUrl = normalizeApiUrl(newUrl, BACKEND_PORT);
  if (!cleanUrl) return '';
  currentBaseUrl = cleanUrl;
  apiClient.defaults.baseURL = cleanUrl;
  return cleanUrl;
};

export const getApiBaseUrl = () => currentBaseUrl;

export const initApiConfig = async () => {
  try {
    const [savedUrl, lastDefaultSnapshot, token] = await Promise.all([
      readStorageSafely(storage.getItem(STORAGE_KEYS.API_URL_OVERRIDE)),
      readStorageSafely(storage.getItem(STORAGE_KEYS.API_DEFAULT_SNAPSHOT)),
      readStorageSafely(storage.getSecureItem(STORAGE_KEYS.JWT_TOKEN)),
    ]);

    const normalizedSaved =
      typeof savedUrl === 'string' ? normalizeApiUrl(savedUrl, BACKEND_PORT) : '';
    const hasExplicitEnvDefault = Boolean(
      process.env.EXPO_PUBLIC_API_URL && process.env.EXPO_PUBLIC_API_URL.trim()
    );
    const defaultChangedSinceSnapshot =
      typeof lastDefaultSnapshot === 'string' &&
      lastDefaultSnapshot.length > 0 &&
      lastDefaultSnapshot !== DEFAULT_API_URL;
    const staleLegacyOverride =
      !lastDefaultSnapshot &&
      hasExplicitEnvDefault &&
      Boolean(normalizedSaved) &&
      normalizedSaved !== DEFAULT_API_URL;

    if (normalizedSaved && (defaultChangedSinceSnapshot || staleLegacyOverride)) {
      await storage.removeItem(STORAGE_KEYS.API_URL_OVERRIDE);
      updateApiBaseUrl(DEFAULT_API_URL);
    } else if (normalizedSaved) {
      updateApiBaseUrl(normalizedSaved);
      if (normalizedSaved !== savedUrl) {
        await storage.setItem(STORAGE_KEYS.API_URL_OVERRIDE, normalizedSaved);
      }
    } else {
      updateApiBaseUrl(DEFAULT_API_URL);
    }

    if (lastDefaultSnapshot !== DEFAULT_API_URL) {
      await storage.setItem(STORAGE_KEYS.API_DEFAULT_SNAPSHOT, DEFAULT_API_URL);
    }

    setInMemoryToken(token);
  } catch (error) {
    console.warn('[API] Initialization warning:', error.message);
    updateApiBaseUrl(DEFAULT_API_URL);
    hasLoadedStoredToken = true;
  }

  return {
    apiUrl: currentBaseUrl,
    token: inMemoryToken,
  };
};

// Request Interceptor: Attach JWT Bearer token synchronously once bootstrapped
apiClient.interceptors.request.use(
  async (config) => {
    let token = inMemoryToken;
    if (!token && !hasLoadedStoredToken) {
      token = await readStorageSafely(storage.getSecureItem(STORAGE_KEYS.JWT_TOKEN), 1500);
      setInMemoryToken(token);
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle expired or invalid JWT responses cleanly
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      const errorMsg = (error.response.data?.error || '').toLowerCase();
      const isAuthEndpoint =
        error.config?.url?.includes('/auth/login') ||
        error.config?.url?.includes('/auth/register');

      if (
        !isAuthEndpoint &&
        (errorMsg.includes('expired') ||
          errorMsg.includes('invalid token') ||
          errorMsg.includes('access denied') ||
          errorMsg.includes('authorization'))
      ) {
        inMemoryToken = null;
        await storage.removeSecureItem(STORAGE_KEYS.JWT_TOKEN);
        await storage.removeItem(STORAGE_KEYS.USER_DATA);
        if (typeof unauthorizedListener === 'function') {
          unauthorizedListener(error.response.data?.error || 'Session expired. Please sign in again.');
        }
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Extract clear, user-friendly error messages from Axios/backend responses
 */
export const getErrorMessage = (error) => {
  if (isRequestCanceled(error)) {
    return 'Request was canceled.';
  }
  if (error?.response?.data) {
    const data = error.response.data;
    if (Array.isArray(data.details) && data.details.length > 0) {
      return data.details.join(' ');
    }
    return data.error || data.message || `Server error (${error.response.status})`;
  }
  const loopbackHint = isLoopbackApiUrl(currentBaseUrl);
  if (
    error?.isTimeout ||
    error?.code === 'ECONNABORTED' ||
    error?.code === 'ETIMEDOUT' ||
    error?.message?.toLowerCase().includes('timeout')
  ) {
    return loopbackHint
      ? `Connection timed out reaching ${currentBaseUrl}. Check that Express is running on port 3000 and run "adb reverse tcp:3000 tcp:3000" for USB debugging.`
      : `Connection timed out reaching ${currentBaseUrl}. Check that the Express server is running and reachable on your Wi-Fi network.`;
  }
  if (error?.request || error?.code === 'ERR_NETWORK') {
    return loopbackHint
      ? `Cannot reach backend at ${currentBaseUrl}. Verify Express is running on port 3000 and USB forwarding (adb reverse tcp:3000 tcp:3000) is active, or tap "Configure Server IP" to switch endpoints.`
      : `Cannot reach backend at ${currentBaseUrl}. Verify the backend server is running and your phone is on the same Wi-Fi network as the host machine.`;
  }
  return error?.message || 'An unexpected error occurred.';
};

/**
 * Format currency amount nicely (handles both decimal seed prices like 14.99 and integer prices like 2500)
 */
export const formatPrice = (value) => {
  const num = Number(value) || 0;
  return Number.isInteger(num)
    ? num.toLocaleString()
    : num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/**
 * Reused Backend REST Endpoints (exact match with TP3/TP4 backend)
 */
export const api = {
  async checkHealth(options = {}) {
    const timeoutMs = options.timeoutMs ?? 5000;
    const response = await executeWithTimeout(
      (signal) => apiClient.get('/health', { signal, timeout: timeoutMs }),
      { timeoutMs, signal: options.signal }
    );
    return response.data;
  },

  async getProducts(params = {}, options = {}) {
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    const response = await executeWithTimeout(
      (signal) => apiClient.get('/products', { params, signal, timeout: timeoutMs }),
      { timeoutMs, signal: options.signal }
    );
    if (!response.data || response.data.success !== true || !Array.isArray(response.data.products)) {
      throw new Error(`Unexpected response from ${currentBaseUrl}/products.`);
    }
    return response.data;
  },

  async getProductById(id, options = {}) {
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    const response = await executeWithTimeout(
      (signal) => apiClient.get(`/products/${id}`, { signal, timeout: timeoutMs }),
      { timeoutMs, signal: options.signal }
    );
    if (!response.data || response.data.success !== true || !response.data.product) {
      throw new Error(`Unexpected product response from ${currentBaseUrl}/products/${id}.`);
    }
    return response.data;
  },

  async createProduct(productData, options = {}) {
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    const response = await executeWithTimeout(
      (signal) => apiClient.post('/products', productData, { signal, timeout: timeoutMs }),
      { timeoutMs, signal: options.signal }
    );
    return response.data;
  },

  async updateProduct(id, productData, options = {}) {
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    const response = await executeWithTimeout(
      (signal) => apiClient.put(`/products/${id}`, productData, { signal, timeout: timeoutMs }),
      { timeoutMs, signal: options.signal }
    );
    return response.data;
  },

  async deleteProduct(id, options = {}) {
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    const response = await executeWithTimeout(
      (signal) => apiClient.delete(`/products/${id}`, { signal, timeout: timeoutMs }),
      { timeoutMs, signal: options.signal }
    );
    return response.data;
  },

  async register(name, email, password, options = {}) {
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    const response = await executeWithTimeout(
      (signal) =>
        apiClient.post(
          '/auth/register',
          { name, email, password },
          { signal, timeout: timeoutMs }
        ),
      { timeoutMs, signal: options.signal }
    );
    return response.data;
  },

  async login(email, password, options = {}) {
    const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
    const response = await executeWithTimeout(
      (signal) =>
        apiClient.post(
          '/auth/login',
          { email, password },
          { signal, timeout: timeoutMs }
        ),
      { timeoutMs, signal: options.signal }
    );
    return response.data;
  },

  async getMe(options = {}) {
    const timeoutMs = options.timeoutMs ?? 6000;
    const response = await executeWithTimeout(
      (signal) => apiClient.get('/auth/me', { signal, timeout: timeoutMs }),
      { timeoutMs, signal: options.signal }
    );
    return response.data;
  },
};

export default apiClient;
