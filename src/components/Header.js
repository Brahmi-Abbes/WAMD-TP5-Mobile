/**
 * Header Component
 * Top bar showing PageTurner brand, subtitle, optional back button, optional action, and live Cart badge.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../constants/theme';
import { useCart } from '../hooks/useCart';

export const Header = ({
  title,
  showCart = true,
  navigation,
  canGoBack = false,
  rightAction,
}) => {
  const { totalQuantity } = useCart();

  return (
    <View style={styles.header}>
      <View style={styles.leftSection}>
        {canGoBack && navigation ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </TouchableOpacity>
        ) : null}
        <View style={styles.titleBlock}>
          <Text style={styles.brandTitle}>PageTurner</Text>
          {title ? (
            <Text style={styles.subTitle} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.rightSection}>
        {rightAction ? (
          <TouchableOpacity
            style={styles.actionPill}
            onPress={rightAction.onPress}
            activeOpacity={0.8}
            accessibilityLabel={rightAction.label}
          >
            {rightAction.icon ? (
              <Ionicons
                name={rightAction.icon}
                size={15}
                color="#ffffff"
                style={{ marginRight: 4 }}
              />
            ) : null}
            <Text style={styles.actionPillText}>{rightAction.label}</Text>
          </TouchableOpacity>
        ) : null}

        {showCart && navigation ? (
          <TouchableOpacity
            style={styles.cartButton}
            onPress={() => navigation.navigate('CartTab')}
            accessibilityLabel={`Cart with ${totalQuantity} items`}
          >
            <Ionicons name="cart-outline" size={24} color={colors.text} />
            {totalQuantity > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {totalQuantity > 99 ? '99+' : totalQuantity}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.sm,
  },
  titleBlock: {
    flex: 1,
  },
  backButton: {
    marginRight: spacing.md,
    padding: spacing.xs,
  },
  brandTitle: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.text,
    letterSpacing: -0.3,
  },
  subTitle: {
    fontSize: typography.xs,
    color: colors.primary,
    fontWeight: typography.semibold,
    marginTop: 1,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  actionPillText: {
    color: '#ffffff',
    fontSize: typography.xs,
    fontWeight: typography.bold,
  },
  cartButton: {
    padding: spacing.xs,
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -4,
    backgroundColor: colors.primary,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: typography.bold,
  },
});

export default Header;
