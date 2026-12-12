/**
 * Catalog Context for PageTurner Mobile
 * Centralizes MongoDB product retrieval and protected CRUD synchronization
 * across Catalog List and Product Details screens.
 */

import React, { createContext, useState, useCallback, useRef, useEffect } from 'react';
import { api, getErrorMessage } from '../services/api';
import { isRequestCanceled } from '../utils/requestGuard';

export const CatalogContext = createContext(null);

export const CatalogProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const latestRequestIdRef = useRef(0);
  const activeControllerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (activeControllerRef.current) {
        activeControllerRef.current.abort();
        activeControllerRef.current = null;
      }
    };
  }, []);

  const loadProducts = useCallback(async ({ category = '', search = '', mode = 'initial' } = {}) => {
    if (activeControllerRef.current) {
      activeControllerRef.current.abort();
    }

    const requestId = ++latestRequestIdRef.current;
    const controller = new AbortController();
    activeControllerRef.current = controller;

    if (mode === 'initial') setLoading(true);
    else if (mode === 'search') setSearching(true);
    else if (mode === 'refresh') setRefreshing(true);

    setError(null);
    try {
      const params = {};
      if (category) params.category = category;
      if (search && search.trim()) params.search = search.trim();

      const data = await api.getProducts(params, { signal: controller.signal });
      if (requestId !== latestRequestIdRef.current) {
        return;
      }

      if (data.success && Array.isArray(data.products)) {
        setProducts(data.products);
      } else {
        setProducts([]);
      }
    } catch (err) {
      if (requestId !== latestRequestIdRef.current && isRequestCanceled(err)) {
        return;
      }
      console.warn('[Catalog] Failed to fetch products:', err.message);
      setError(getErrorMessage(err));
    } finally {
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null;
      }
      if (requestId === latestRequestIdRef.current) {
        setLoading(false);
        setSearching(false);
        setRefreshing(false);
      }
    }
  }, []);

  const createBook = async (payload) => {
    try {
      const data = await api.createProduct(payload);
      if (data.success && data.product) {
        setProducts((prev) => [data.product, ...prev]);
        return data.product;
      }
      throw new Error(data.error || 'Failed to create book');
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const updateBook = async (id, payload) => {
    try {
      const data = await api.updateProduct(id, payload);
      if (data.success && data.product) {
        setProducts((prev) =>
          prev.map((item) =>
            String(item._id || item.id) === String(id) ? data.product : item
          )
        );
        return data.product;
      }
      throw new Error(data.error || 'Failed to update book');
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const deleteBook = async (id) => {
    try {
      const data = await api.deleteProduct(id);
      if (data.success) {
        setProducts((prev) =>
          prev.filter((item) => String(item._id || item.id) !== String(id))
        );
        return true;
      }
      throw new Error(data.error || 'Failed to delete book');
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const value = {
    products,
    loading,
    searching,
    refreshing,
    error,
    loadProducts,
    createBook,
    updateBook,
    deleteBook,
  };

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
};
