/**
 * TabNavigator
 * Safe-area-aware Bottom Tab Navigator:
 * 1. Books (Catalog & Details)
 * 2. Cart (with live item count badge)
 * 3. Account (Login / Register / Profile)
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import CatalogStackNavigator from './CatalogStackNavigator';
import CartScreen from '../screens/CartScreen';
import AccountStackNavigator from './AccountStackNavigator';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { colors, typography } from '../constants/theme';

const Tab = createBottomTabNavigator();

export const TabNavigator = () => {
  const { totalQuantity } = useCart();
  const { isAuthenticated } = useAuth();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      initialRouteName="CatalogTab"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 54 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: typography.semibold,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'book-outline';

          if (route.name === 'CatalogTab') {
            iconName = focused ? 'book' : 'book-outline';
          } else if (route.name === 'CartTab') {
            iconName = focused ? 'cart' : 'cart-outline';
          } else if (route.name === 'AccountTab') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size || 22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="CatalogTab"
        component={CatalogStackNavigator}
        options={{
          tabBarLabel: 'Books',
        }}
      />
      <Tab.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          tabBarLabel: 'Cart',
          tabBarBadge:
            totalQuantity > 0 ? (totalQuantity > 99 ? '99+' : totalQuantity) : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.primary,
            color: '#ffffff',
            fontSize: 10,
            fontWeight: typography.bold,
          },
        }}
      />
      <Tab.Screen
        name="AccountTab"
        component={AccountStackNavigator}
        options={{
          tabBarLabel: isAuthenticated ? 'Profile' : 'Account',
        }}
      />
    </Tab.Navigator>
  );
};

export default TabNavigator;
