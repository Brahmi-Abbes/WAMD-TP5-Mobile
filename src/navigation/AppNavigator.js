/**
 * AppNavigator
 * Root navigation container managing loading splash and main bottom-tab interface.
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import TabNavigator from './TabNavigator';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../hooks/useAuth';
import { colors } from '../constants/theme';

export const AppNavigator = () => {
  const { isLoading } = useAuth();

  if (isLoading) {
    return <LoadingSpinner message="Starting PageTurner Mobile..." fullScreen />;
  }

  return (
    <NavigationContainer
      theme={{
        dark: false,
        colors: {
          primary: colors.primary,
          background: colors.background,
          card: colors.card,
          text: colors.text,
          border: colors.border,
          notification: colors.primary,
        },
      }}
    >
      <TabNavigator />
    </NavigationContainer>
  );
};

export default AppNavigator;
