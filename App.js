/**
 * PageTurner Mobile Application Root
 * WAMD TD-TP 5 — Full-Stack E-Commerce Mobile App with React Native & Expo
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { CatalogProvider } from './src/context/CatalogContext';
import { CartProvider } from './src/context/CartContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CatalogProvider>
          <CartProvider>
            <AppNavigator />
            <StatusBar style="dark" />
          </CartProvider>
        </CatalogProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
