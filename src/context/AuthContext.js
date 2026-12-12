/**
 * Authentication Context for PageTurner Mobile
 * Manages user session, JWT persistence via Expo SecureStore,
 * /api/auth/me verification, and runtime backend endpoint settings.
 */

import React, { createContext, useState, useEffect, useCallback } from 'react';
import {
  api,
  initApiConfig,
  updateApiBaseUrl,
  getApiBaseUrl,
  setInMemoryToken,
  setUnauthorizedListener,
  getErrorMessage,
} from '../services/api';
import { storage } from '../services/storage';
import { STORAGE_KEYS, DEFAULT_API_URL } from '../constants/config';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [serverHealth, setServerHealth] = useState(null);

  const checkServerStatus = useCallback(async () => {
    try {
      const data = await api.checkHealth();
      setServerHealth({ reachable: true, message: data.message });
      return true;
    } catch {
      setServerHealth({
        reachable: false,
        message: 'Cannot reach backend server. Check Wi-Fi network and LAN IP.',
      });
      return false;
    }
  }, []);

  // Subscribe to 401 token invalidation events from Axios interceptor
  useEffect(() => {
    setUnauthorizedListener((message) => {
      setToken(null);
      setUser(null);
      setAuthError(message);
    });
    return () => setUnauthorizedListener(null);
  }, []);

  // Restore JWT session and API config on app startup
  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        setIsLoading(true);
        await initApiConfig();

        const savedUrl = await storage.getItem(STORAGE_KEYS.API_URL_OVERRIDE);
        if (savedUrl && typeof savedUrl === 'string') {
          setApiUrl(savedUrl);
          updateApiBaseUrl(savedUrl);
        } else {
          setApiUrl(getApiBaseUrl());
        }

        // Non-blocking health check
        checkServerStatus().catch(() => {});

        const savedToken = await storage.getSecureItem(STORAGE_KEYS.JWT_TOKEN);
        if (savedToken) {
          setToken(savedToken);
          setInMemoryToken(savedToken);

          try {
            const meData = await api.getMe();
            if (meData.success && meData.user) {
              setUser(meData.user);
              await storage.setItem(STORAGE_KEYS.USER_DATA, meData.user);
            }
          } catch (profileError) {
            console.warn('[Auth] Stored token invalid or expired:', profileError.message);
            setToken(null);
            setUser(null);
            setInMemoryToken(null);
            await storage.removeSecureItem(STORAGE_KEYS.JWT_TOKEN);
            await storage.removeItem(STORAGE_KEYS.USER_DATA);
          }
        }
      } catch (err) {
        console.warn('[Auth] Bootstrap error:', err.message);
      } finally {
        setIsLoading(false);
      }
    };

    bootstrapAsync();
  }, [checkServerStatus]);

  const login = async (email, password) => {
    setAuthError(null);
    try {
      const data = await api.login(email, password);
      if (data.success && data.token) {
        setToken(data.token);
        setUser(data.user);
        setInMemoryToken(data.token);
        await storage.setSecureItem(STORAGE_KEYS.JWT_TOKEN, data.token);
        await storage.setItem(STORAGE_KEYS.USER_DATA, data.user);
        return { success: true, user: data.user };
      }
      throw new Error(data.error || 'Authentication failed');
    } catch (err) {
      const message = getErrorMessage(err);
      setAuthError(message);
      throw new Error(message);
    }
  };

  const register = async (name, email, password) => {
    setAuthError(null);
    try {
      const data = await api.register(name, email, password);
      return data;
    } catch (err) {
      const message = getErrorMessage(err);
      setAuthError(message);
      throw new Error(message);
    }
  };

  const logout = async () => {
    try {
      setToken(null);
      setUser(null);
      setAuthError(null);
      setInMemoryToken(null);
      await storage.removeSecureItem(STORAGE_KEYS.JWT_TOKEN);
      await storage.removeItem(STORAGE_KEYS.USER_DATA);
    } catch (err) {
      console.warn('[Auth] Logout warning:', err.message);
    }
  };

  const refreshUser = async () => {
    if (!token) return null;
    try {
      const data = await api.getMe();
      if (data.success && data.user) {
        setUser(data.user);
        await storage.setItem(STORAGE_KEYS.USER_DATA, data.user);
        return data.user;
      }
    } catch (err) {
      console.warn('[Auth] refreshUser warning:', err.message);
    }
    return null;
  };

  const setApiBaseUrlOverride = async (newUrl) => {
    if (!newUrl) return false;
    const cleanUrl = newUrl.trim().replace(/\/+$/, '');
    setApiUrl(cleanUrl);
    updateApiBaseUrl(cleanUrl);
    await storage.setItem(STORAGE_KEYS.API_URL_OVERRIDE, cleanUrl);
    return checkServerStatus();
  };

  const resetApiBaseUrl = async () => {
    setApiUrl(DEFAULT_API_URL);
    updateApiBaseUrl(DEFAULT_API_URL);
    await storage.removeItem(STORAGE_KEYS.API_URL_OVERRIDE);
    return checkServerStatus();
  };

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token && user),
    isLoading,
    authError,
    setAuthError,
    apiUrl,
    serverHealth,
    login,
    register,
    logout,
    refreshUser,
    setApiBaseUrlOverride,
    resetApiBaseUrl,
    checkServerStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
