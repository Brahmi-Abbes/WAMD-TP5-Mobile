/**
 * Centralized Axios REST API Client for PageTurner Mobile
 * - Connects to the existing Node.js / Express backend (TP3/TP4).
 * - Automatically attaches Authorization: Bearer <JWT> on outgoing requests.
 * - Handles token expiration (401) and propagates session invalidation to AuthContext.
 * - Supports runtime API Base URL updates for physical device testing on LAN.
 */

import axios from 'axios';
import { DEFAULT_API_URL, STORAGE_KEYS } from '../constants/config';
import { storage } from './storage';

let currentBaseUrl = DEFAULT_API_URL;
let inMemoryToken = null;
let unauthorizedListener = null;

export const setInMemoryToken = (token) => {
  inMemoryToken = token;
};

export const getInMemoryToken = () => inMemoryToken;

export const setUnauthorizedListener = (listener) => {
  unauthorizedListener = listener;
};

const apiClient = axios.create({
  baseURL: currentBaseUrl,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export const updateApiBaseUrl = (newUrl) => {
  if (!newUrl) return;
  const cleanUrl = newUrl.trim().replace(/\/+$/, '');
  currentBaseUrl = cleanUrl;
  apiClient.defaults.baseURL = cleanUrl;
};

export const getApiBaseUrl = () => currentBaseUrl;

export const initApiConfig = async () => {
  try {
    const savedUrl = await storage.getItem(STORAGE_KEYS.API_URL_OVERRIDE);
    if (savedUrl && typeof savedUrl === 'string') {
      updateApiBaseUrl(savedUrl);
    } else {
      updateApiBaseUrl(DEFAULT_API_URL);
    }

    const token = await storage.getSecureItem(STORAGE_KEYS.JWT_TOKEN);
    if (token) {
      inMemoryToken = token;
    }
  } catch (error) {
    console.warn('[API] Initialization warning:', error.message);
  }
};

// Request Interceptor: Attach JWT Bearer token
apiClient.interceptors.request.use(
  async (config) => {
    let token = inMemoryToken;
    if (!token) {
      token = await storage.getSecureItem(STORAGE_KEYS.JWT_TOKEN);
      if (token) {
        inMemoryToken = token;
      }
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
  if (error?.response?.data) {
    const data = error.response.data;
    if (Array.isArray(data.details) && data.details.length > 0) {
      return data.details.join(' ');
    }
    return data.error || data.message || `Server error (${error.response.status})`;
  }
  if (error?.code === 'ECONNABORTED' || error?.message?.toLowerCase().includes('timeout')) {
    return `Connection timed out reaching ${currentBaseUrl}. Check that the Express server is running and reachable on your Wi-Fi network.`;
  }
  if (error?.request) {
    return `Cannot reach backend at ${currentBaseUrl}. Verify the backend server is running and your phone is on the same Wi-Fi network as the host machine.`;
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
  async checkHealth() {
    const response = await apiClient.get('/health');
    return response.data;
  },

  async getProducts(params = {}) {
    const response = await apiClient.get('/products', { params });
    return response.data;
  },

  async getProductById(id) {
    const response = await apiClient.get(`/products/${id}`);
    return response.data;
  },

  async createProduct(productData) {
    const response = await apiClient.post('/products', productData);
    return response.data;
  },

  async updateProduct(id, productData) {
    const response = await apiClient.put(`/products/${id}`, productData);
    return response.data;
  },

  async deleteProduct(id) {
    const response = await apiClient.delete(`/products/${id}`);
    return response.data;
  },

  async register(name, email, password) {
    const response = await apiClient.post('/auth/register', {
      name,
      email,
      password,
    });
    return response.data;
  },

  async login(email, password) {
    const response = await apiClient.post('/auth/login', {
      email,
      password,
    });
    return response.data;
  },

  async getMe() {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },
};

export default apiClient;
