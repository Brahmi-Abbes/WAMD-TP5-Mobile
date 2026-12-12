/**
 * BookCard Component
 * Displays an individual product in the 2-column bookstore grid with cover fallback,
 * stock indicator, formatted price, and quick Add-to-Cart action.
 */

import React, { useState } from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { APP_INFO } from '../constants/config';
import { formatPrice } from '../services/api';
import { useCart } from '../hooks/useCart';

export const BookCard = ({ book, onPress }) => {
  const { addToCart } = useCart();
  const [justAdded, setJustAdded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const title = book.name || book.title || 'Untitled Book';
  const authorOrDesc = book.description || 'No description available';
  const coverUrl = book.imageUrl || book.cover || '';
  const price = Number(book.price) || 0;
  const stock = book.stock !== undefined ? book.stock : null;
  const isOutOfStock = stock !== null && stock <= 0;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(book, 1);
    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
    }, 900);
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.88}
      accessibilityLabel={`Book: ${title}, Price: ${formatPrice(price)} ${APP_INFO.currency}`}
    >
      <View style={styles.imageContainer}>
        {coverUrl && !imageError ? (
          <Image
            source={{ uri: coverUrl }}
            style={styles.coverImage}
            resizeMode="cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <View style={styles.fallbackCover}>
            <Ionicons name="book-outline" size={36} color={colors.textLight} />
            <Text style={styles.fallbackText}>PageTurner</Text>
          </View>
        )}

        {stock !== null && (
          <View
            style={[
              styles.stockPill,
              isOutOfStock ? styles.stockPillOut : styles.stockPillIn,
            ]}
          >
            <Text
              style={[
                styles.stockPillText,
                isOutOfStock ? styles.stockTextOut : styles.stockTextIn,
              ]}
            >
              {isOutOfStock ? 'Out of stock' : `${stock} in stock`}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View>
          {book.category ? (
            <Text style={styles.category} numberOfLines={1}>
              {book.category}
            </Text>
          ) : null}

          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>

          <Text style={styles.description} numberOfLines={2}>
            {authorOrDesc}
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.price} numberOfLines={1}>
            {formatPrice(price)} {APP_INFO.currency}
          </Text>

          <TouchableOpacity
            style={[
              styles.addButton,
              isOutOfStock && styles.addButtonDisabled,
              justAdded && styles.addButtonSuccess,
            ]}
            onPress={handleAddToCart}
            disabled={isOutOfStock}
            accessibilityLabel={`Add ${title} to cart`}
          >
            {justAdded ? (
              <Ionicons name="checkmark" size={16} color="#ffffff" />
            ) : isOutOfStock ? (
              <Text style={styles.addButtonTextDisabled}>Out</Text>
            ) : (
              <View style={styles.addButtonInner}>
                <Ionicons name="cart" size={13} color="#ffffff" style={{ marginRight: 3 }} />
                <Text style={styles.addButtonText}>Add</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
    flex: 1,
    marginHorizontal: spacing.xs,
    ...shadows.card,
  },
  imageContainer: {
    width: '100%',
    height: 175,
    backgroundColor: colors.surfaceSubtle,
    position: 'relative',
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  fallbackCover: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSubtle,
  },
  fallbackText: {
    marginTop: spacing.xs,
    fontSize: typography.xs,
    color: colors.textLight,
    fontWeight: typography.medium,
  },
  stockPill: {
    position: 'absolute',
    top: 8,
    right: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  stockPillIn: {
    backgroundColor: 'rgba(240, 247, 243, 0.95)',
    borderColor: colors.successBorder,
  },
  stockPillOut: {
    backgroundColor: 'rgba(255, 245, 243, 0.95)',
    borderColor: colors.dangerBorder,
  },
  stockPillText: {
    fontSize: 9,
    fontWeight: typography.semibold,
    textTransform: 'uppercase',
  },
  stockTextIn: {
    color: colors.success,
  },
  stockTextOut: {
    color: colors.danger,
  },
  content: {
    padding: spacing.md,
    flex: 1,
    justifyContent: 'space-between',
  },
  category: {
    fontSize: 10,
    color: colors.primary,
    fontWeight: typography.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  title: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    lineHeight: 19,
    marginBottom: 4,
  },
  description: {
    fontSize: typography.xs,
    color: colors.textMuted,
    lineHeight: 16,
    marginBottom: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 'auto',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    gap: 4,
  },
  price: {
    fontSize: typography.sm,
    fontWeight: typography.bold,
    color: colors.text,
    flexShrink: 1,
  },
  addButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 56,
  },
  addButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButtonDisabled: {
    backgroundColor: colors.border,
  },
  addButtonSuccess: {
    backgroundColor: colors.success,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: typography.xs,
    fontWeight: typography.semibold,
  },
  addButtonTextDisabled: {
    color: colors.textLight,
    fontSize: typography.xs,
    fontWeight: typography.medium,
  },
});

export default BookCard;
