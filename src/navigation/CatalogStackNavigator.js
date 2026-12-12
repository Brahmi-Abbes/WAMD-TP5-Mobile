/**
 * CatalogStackNavigator
 * Native Stack Navigator managing the Catalog flow: ProductsList -> ProductDetails.
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import ProductsScreen from '../screens/ProductsScreen';
import ProductDetailsScreen from '../screens/ProductDetailsScreen';
import { colors } from '../constants/theme';

const Stack = createNativeStackNavigator();

export const CatalogStackNavigator = () => {
  return (
    <Stack.Navigator
      initialRouteName="ProductsList"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="ProductsList" component={ProductsScreen} />
      <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
    </Stack.Navigator>
  );
};

export default CatalogStackNavigator;
