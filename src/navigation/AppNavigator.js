/**
 * AppNavigator
 * Root navigation container managing loading splash and main bottom-tab interface.
 */

import React from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import TabNavigator from './TabNavigator';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../constants/theme';

const navigationTheme = {
  ...DefaultTheme,
  dark: false,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.card,
    text: colors.text,
    border: colors.border,
    notification: colors.primary,
  },
  fonts: DefaultTheme.fonts,
};

export const AppNavigator = () => {
  const { isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner message="Starting PageTurner Mobile..." fullScreen />;
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <TabNavigator />
    </NavigationContainer>
  );
};

export default AppNavigator;
