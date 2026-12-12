/**
 * CartScreen
 * Displays selected books, quantity controls (+ / - with min 1 and stock bounds),
 * item removal, clear cart, total calculation, and checkout confirmation.
 */

import React from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { formatPrice } from '../services/api';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { APP_INFO } from '../constants/config';
import EmptyState from '../components/EmptyState';
import Header from '../components/Header';
import { showConfirm, showMessage } from '../utils/alert';

export const CartScreen = ({ navigation }) => {
  const {
    items,
    totalQuantity,
    totalPrice,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useCart();

  const { isAuthenticated, user } = useAuth();

  const handleConfirmClear = () => {
    showConfirm(
      'Clear Shopping Cart',
      'Are you sure you want to remove all books from your cart?',
      'Clear Cart',
      () => clearCart(),
      true
    );
  };

  const triggerOrderSuccess = (customerName) => {
    showMessage(
      'Order Confirmed!',
      `Thank you, ${customerName}! Your order for ${totalQuantity} book(s) totaling ${formatPrice(totalPrice)} ${APP_INFO.currency} has been placed.`,
      () => {
        clearCart();
        navigation.navigate('CatalogTab');
      }
    );
  };

  const handleCheckout = () => {
    if (items.length === 0) return;

    if (!isAuthenticated) {
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        if (window.confirm('Sign in recommended before checkout. Proceed as Guest?')) {
          triggerOrderSuccess('Guest Customer');
        } else {
          navigation.navigate('AccountTab');
        }
        return;
      }

      Alert.alert(
        'Sign In Recommended',
        'Would you like to sign in to your PageTurner account to track this order, or continue as a guest?',
        [
          {
            text: 'Sign In / Register',
            onPress: () => navigation.navigate('AccountTab'),
          },
          {
            text: 'Continue as Guest',
            onPress: () => triggerOrderSuccess('Guest Customer'),
          },
        ]
      );
    } else {
      triggerOrderSuccess(user?.name || 'Valued Reader');
    }
  };

  const renderCartItem = ({ item }) => {
    const itemPrice = Number(item.price) || 0;
    const itemQty = Number(item.quantity) || 1;
    const subtotal = itemPrice * itemQty;
    const maxStock = item.stock !== null && item.stock !== undefined ? item.stock : 999;
    const canIncrease = itemQty < maxStock;

    return (
      <View style={styles.itemCard}>
        <View style={styles.thumbnailContainer}>
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.thumbnailFallback}>
              <Ionicons name="book-outline" size={24} color={colors.textLight} />
            </View>
          )}
        </View>

        <View style={styles.itemInfo}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemCategory}>{item.category || 'Book'}</Text>
            <TouchableOpacity
              onPress={() => removeFromCart(item._id || item.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel={`Remove ${item.name} from cart`}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>

          <Text style={styles.itemTitle} numberOfLines={2}>
            {item.name}
          </Text>

          <Text style={styles.itemPrice}>
            {formatPrice(itemPrice)} {APP_INFO.currency} each
          </Text>

          <View style={styles.controlsRow}>
            <View style={styles.qtyControl}>
              <TouchableOpacity
                style={[styles.qtyBtn, itemQty <= 1 && styles.qtyBtnDisabled]}
                onPress={() => decreaseQuantity(item._id || item.id)}
                disabled={itemQty <= 1}
              >
                <Ionicons name="remove" size={14} color={colors.text} />
              </TouchableOpacity>

              <Text style={styles.qtyNumber}>{itemQty}</Text>

              <TouchableOpacity
                style={[styles.qtyBtn, !canIncrease && styles.qtyBtnDisabled]}
                onPress={() => increaseQuantity(item._id || item.id)}
                disabled={!canIncrease}
              >
                <Ionicons name="add" size={14} color={colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.itemSubtotal}>
              {formatPrice(subtotal)} {APP_INFO.currency}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.card} />
      <Header title="Shopping Cart" navigation={navigation} showCart={false} />

      {items.length === 0 ? (
        <EmptyState
          icon="cart-outline"
          title="Your Cart is Empty"
          description="You have not added any books to your cart yet. Browse the catalog to discover your next read."
          actionLabel="Browse Books"
          onAction={() => navigation.navigate('CatalogTab')}
        />
      ) : (
        <View style={styles.container}>
          <View style={styles.cartTopBar}>
            <Text style={styles.cartCount}>
              {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in your cart
            </Text>
            <TouchableOpacity onPress={handleConfirmClear}>
              <Text style={styles.clearText}>Clear Cart</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={items}
            keyExtractor={(item) => String(item._id || item.id)}
            renderItem={renderCartItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />

          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>
                {formatPrice(totalPrice)} {APP_INFO.currency}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery</Text>
              <Text style={[styles.summaryValue, styles.freeDelivery]}>Free Delivery</Text>
            </View>

            <View style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>
                {formatPrice(totalPrice)} {APP_INFO.currency}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.checkoutButton}
              onPress={handleCheckout}
              activeOpacity={0.85}
              accessibilityLabel={`Proceed to checkout: Total ${formatPrice(totalPrice)} ${APP_INFO.currency}`}
            >
              <Ionicons name="card-outline" size={20} color="#ffffff" style={{ marginRight: 8 }} />
              <Text style={styles.checkoutText}>Proceed to Checkout</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
  },
  cartTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  cartCount: {
    fontSize: typography.sm,
    color: colors.textMuted,
    fontWeight: typography.medium,
  },
  clearText: {
    fontSize: typography.xs,
    color: colors.danger,
    fontWeight: typography.semibold,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
    ...shadows.subtle,
  },
  thumbnailContainer: {
    width: 70,
    height: 95,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.surfaceSubtle,
    overflow: 'hidden',
    marginRight: spacing.md,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: {
    flex: 1,
    justifyContent: 'space-between',
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemCategory: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: typography.bold,
    textTransform: 'uppercase',
  },
  itemTitle: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.text,
    lineHeight: 18,
    marginTop: 2,
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: typography.xs,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  qtyControl: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
  },
  qtyBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  qtyBtnDisabled: {
    opacity: 0.3,
  },
  qtyNumber: {
    minWidth: 22,
    textAlign: 'center',
    fontSize: typography.xs,
    fontWeight: typography.bold,
    color: colors.text,
  },
  itemSubtotal: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.text,
  },
  summaryCard: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    ...shadows.modal,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  summaryLabel: {
    fontSize: typography.sm,
    color: colors.textMuted,
  },
  summaryValue: {
    fontSize: typography.sm,
    color: colors.text,
    fontWeight: typography.medium,
  },
  freeDelivery: {
    color: colors.success,
    fontWeight: typography.bold,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.sm,
  },
  totalLabel: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
  },
  totalValue: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  checkoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  checkoutText: {
    color: '#ffffff',
    fontSize: typography.md,
    fontWeight: typography.bold,
  },
});

export default CartScreen;
