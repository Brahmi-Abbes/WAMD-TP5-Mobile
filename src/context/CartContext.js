/**
 * Shopping Cart Context for PageTurner Mobile
 * Manages cart items, stock-bounded quantity controls, derived totals,
 * and persistent offline storage via AsyncStorage.
 */

import React, { createContext, useState, useEffect, useCallback } from 'react';
import { storage } from '../services/storage';
import { STORAGE_KEYS } from '../constants/config';

export const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadCart = async () => {
      try {
        const saved = await storage.getItem(STORAGE_KEYS.CART_ITEMS);
        if (saved && Array.isArray(saved)) {
          setItems(saved);
        }
      } catch (err) {
        console.warn('[Cart] Failed to restore cart:', err.message);
      } finally {
        setIsLoaded(true);
      }
    };
    loadCart();
  }, []);

  const persistItems = useCallback(async (newItems) => {
    setItems(newItems);
    try {
      await storage.setItem(STORAGE_KEYS.CART_ITEMS, newItems);
    } catch (err) {
      console.warn('[Cart] Failed to persist cart:', err.message);
    }
  }, []);

  const matchesId = (item, id) => {
    if (!item) return false;
    const itemId = item._id !== undefined ? item._id : item.id;
    return String(itemId) === String(id);
  };

  const addToCart = (product, quantityToAdd = 1) => {
    if (!product) return;
    const targetId = product._id !== undefined ? product._id : product.id;
    const existingIndex = items.findIndex((i) => matchesId(i, targetId));

    let updated;
    if (existingIndex > -1) {
      updated = items.map((item, index) => {
        if (index === existingIndex) {
          const maxStock = item.stock !== null && item.stock !== undefined ? item.stock : 999;
          const nextQty = Math.min(item.quantity + quantityToAdd, maxStock);
          return { ...item, quantity: nextQty };
        }
        return item;
      });
    } else {
      const maxStock = product.stock !== null && product.stock !== undefined ? product.stock : 999;
      const initialQty = Math.min(Math.max(quantityToAdd, 1), maxStock > 0 ? maxStock : 1);
      const newItem = {
        _id: targetId,
        id: targetId,
        name: product.name || product.title || 'Untitled Book',
        description: product.description || '',
        price: Number(product.price) || 0,
        category: product.category || 'General',
        imageUrl: product.imageUrl || product.cover || '',
        stock: product.stock !== undefined ? product.stock : null,
        quantity: initialQty,
      };
      updated = [...items, newItem];
    }

    persistItems(updated);
  };

  const removeFromCart = (productId) => {
    const updated = items.filter((item) => !matchesId(item, productId));
    persistItems(updated);
  };

  const increaseQuantity = (productId) => {
    const updated = items.map((item) => {
      if (matchesId(item, productId)) {
        const maxStock = item.stock !== null && item.stock !== undefined ? item.stock : 999;
        if (item.quantity < maxStock) {
          return { ...item, quantity: item.quantity + 1 };
        }
      }
      return item;
    });
    persistItems(updated);
  };

  const decreaseQuantity = (productId) => {
    const updated = items.map((item) => {
      if (matchesId(item, productId) && item.quantity > 1) {
        return { ...item, quantity: item.quantity - 1 };
      }
      return item;
    });
    persistItems(updated);
  };

  const clearCart = () => {
    persistItems([]);
  };

  const getItemQuantity = (productId) => {
    const found = items.find((item) => matchesId(item, productId));
    return found ? found.quantity : 0;
  };

  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);

  const totalPrice = items.reduce((sum, item) => {
    const price = Number(item.price) || 0;
    const qty = Number(item.quantity) || 1;
    return sum + price * qty;
  }, 0);

  const value = {
    items,
    isLoaded,
    totalQuantity,
    totalPrice,
    addToCart,
    removeFromCart,
    increaseQuantity,
    decreaseQuantity,
    clearCart,
    getItemQuantity,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
