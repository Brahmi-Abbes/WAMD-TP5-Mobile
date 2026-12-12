/**
 * ProductDetailsScreen
 * Retrieves live book details via GET /api/products/:id, lets users select quantity
 * and add to cart, and allows authenticated users to Edit or Delete via JWT-protected APIs.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { api, formatPrice, getErrorMessage } from '../services/api';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';
import { APP_INFO } from '../constants/config';
import { useCart } from '../hooks/useCart';
import { useAuth } from '../hooks/useAuth';
import { useCatalog } from '../hooks/useCatalog';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import Header from '../components/Header';
import ProductFormModal from '../components/ProductFormModal';
import { showConfirm, showMessage } from '../utils/alert';

export const ProductDetailsScreen = ({ route, navigation }) => {
  const { id } = route.params || {};
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { updateBook, deleteBook } = useCatalog();

  const loadProductDetails = useCallback(async () => {
    if (!id) {
      setError('No product ID provided.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setImageError(false);
    try {
      const data = await api.getProductById(id);
      if (data.success && data.product) {
        setProduct(data.product);
      } else {
        setError('Book details could not be found.');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProductDetails();
  }, [loadProductDetails]);

  const price = Number(product?.price) || 0;
  const stock = product?.stock !== undefined ? product.stock : null;
  const isOutOfStock = stock !== null && stock <= 0;
  const maxAllowedQuantity = stock !== null && stock > 0 ? stock : 99;

  const handleIncreaseQty = () => {
    if (quantity < maxAllowedQuantity) {
      setQuantity((prev) => prev + 1);
    }
  };

  const handleDecreaseQty = () => {
    if (quantity > 1) {
      setQuantity((prev) => prev - 1);
    }
  };

  const handleAddToCart = () => {
    if (isOutOfStock || !product) return;
    addToCart(product, quantity);
    setJustAdded(true);
    setTimeout(() => {
      setJustAdded(false);
    }, 1500);
  };

  const handleUpdateSubmit = async (payload) => {
    const updated = await updateBook(product._id || product.id, payload);
    setProduct(updated);
    setImageError(false);
    showMessage('Book Updated', `"${updated.name}" changes saved to MongoDB.`);
  };

  const handleDeletePress = () => {
    if (!product) return;
    showConfirm(
      'Delete Book',
      `Are you sure you want to permanently remove "${product.name}" from the MongoDB catalog?`,
      'Delete',
      async () => {
        setDeleting(true);
        try {
          await deleteBook(product._id || product.id);
          showMessage('Deleted', `"${product.name}" has been deleted.`, () => {
            navigation.goBack();
          });
        } catch (err) {
          showMessage('Delete Failed', err.message || 'Could not delete book.');
        } finally {
          setDeleting(false);
        }
      },
      true
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <Header canGoBack navigation={navigation} title="Book Details" />
        <LoadingSpinner message="Loading book details..." fullScreen />
      </SafeAreaView>
    );
  }

  if (error || !product) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <Header canGoBack navigation={navigation} title="Book Details" />
        <ErrorMessage
          error={error || 'Product not found'}
          onRetry={loadProductDetails}
          title="Could Not Load Book"
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.card} />
      <Header canGoBack navigation={navigation} title={product.category || 'Book Details'} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Cover Image */}
        <View style={styles.imageCard}>
          {product.imageUrl && !imageError ? (
            <Image
              source={{ uri: product.imageUrl }}
              style={styles.coverImage}
              resizeMode="contain"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.fallbackCover}>
              <Ionicons name="book-outline" size={64} color={colors.textLight} />
              <Text style={styles.fallbackText}>No Cover Available</Text>
            </View>
          )}

          {stock !== null && (
            <View
              style={[
                styles.stockBadge,
                isOutOfStock ? styles.stockBadgeOut : styles.stockBadgeIn,
              ]}
            >
              <Ionicons
                name={isOutOfStock ? 'close-circle' : 'checkmark-circle'}
                size={14}
                color={isOutOfStock ? colors.danger : colors.success}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.stockBadgeText,
                  isOutOfStock ? styles.stockTextOut : styles.stockTextIn,
                ]}
              >
                {isOutOfStock ? 'Out of Stock' : `${stock} copies in stock`}
              </Text>
            </View>
          )}
        </View>

        {/* Book Details Card */}
        <View style={styles.detailsContainer}>
          <Text style={styles.categoryBadge}>{product.category}</Text>
          <Text style={styles.title}>{product.name}</Text>
          <Text style={styles.priceTag}>
            {formatPrice(price)} {APP_INFO.currency}
          </Text>

          <View style={styles.divider} />

          <Text style={styles.sectionHeading}>Synopsis & Overview</Text>
          <Text style={styles.description}>
            {product.description || 'No description provided for this title.'}
          </Text>

          <View style={styles.metadataCard}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Format</Text>
              <Text style={styles.metaValue}>Paperback / Standard Print</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Availability</Text>
              <Text
                style={[
                  styles.metaValue,
                  { color: isOutOfStock ? colors.danger : colors.success },
                ]}
              >
                {isOutOfStock ? 'Sold Out' : 'Ready to Dispatch'}
              </Text>
            </View>
          </View>

          {/* Authenticated Management Actions (JWT Protected PUT / DELETE) */}
          {isAuthenticated && (
            <View style={styles.manageSection}>
              <Text style={styles.manageHeading}>Catalog Management (JWT Protected)</Text>
              <View style={styles.manageButtonsRow}>
                <TouchableOpacity
                  style={styles.btnEdit}
                  onPress={() => setIsEditModalOpen(true)}
                  disabled={deleting}
                >
                  <Ionicons name="create-outline" size={16} color={colors.text} style={{ marginRight: 6 }} />
                  <Text style={styles.btnEditText}>Edit Book</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.btnDelete}
                  onPress={handleDeletePress}
                  disabled={deleting}
                >
                  {deleting ? (
                    <ActivityIndicator size="small" color={colors.danger} />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={16} color={colors.danger} style={{ marginRight: 6 }} />
                      <Text style={styles.btnDeleteText}>Delete Book</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar */}
      <View style={styles.bottomBar}>
        {!isOutOfStock && (
          <View style={styles.qtyContainer}>
            <TouchableOpacity
              style={[styles.qtyBtn, quantity <= 1 && styles.qtyBtnDisabled]}
              onPress={handleDecreaseQty}
              disabled={quantity <= 1}
              accessibilityLabel="Decrease quantity"
            >
              <Ionicons name="remove" size={16} color={colors.text} />
            </TouchableOpacity>

            <Text style={styles.qtyText}>{quantity}</Text>

            <TouchableOpacity
              style={[
                styles.qtyBtn,
                quantity >= maxAllowedQuantity && styles.qtyBtnDisabled,
              ]}
              onPress={handleIncreaseQty}
              disabled={quantity >= maxAllowedQuantity}
              accessibilityLabel="Increase quantity"
            >
              <Ionicons name="add" size={16} color={colors.text} />
            </TouchableOpacity>
          </View>
        )}

        <TouchableOpacity
          style={[
            styles.addCartButton,
            isOutOfStock && styles.addCartDisabled,
            justAdded && styles.addCartSuccess,
          ]}
          onPress={handleAddToCart}
          disabled={isOutOfStock}
          activeOpacity={0.85}
        >
          {justAdded ? (
            <View style={styles.buttonInner}>
              <Ionicons name="checkmark-circle" size={20} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.addCartText}>Added to Cart!</Text>
            </View>
          ) : isOutOfStock ? (
            <Text style={styles.addCartTextDisabled}>Currently Unavailable</Text>
          ) : (
            <View style={styles.buttonInner}>
              <Ionicons name="cart" size={19} color="#ffffff" style={{ marginRight: 6 }} />
              <Text style={styles.addCartText}>
                Add to Cart ({formatPrice(price * quantity)} {APP_INFO.currency})
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Edit Modal */}
      <ProductFormModal
        visible={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        onSubmit={handleUpdateSubmit}
        productToEdit={product}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  imageCard: {
    width: '100%',
    height: 270,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  coverImage: {
    width: '85%',
    height: '90%',
  },
  fallbackCover: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    marginTop: spacing.sm,
    fontSize: typography.sm,
    color: colors.textLight,
  },
  stockBadge: {
    position: 'absolute',
    bottom: 12,
    right: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  stockBadgeIn: {
    backgroundColor: 'rgba(240, 247, 243, 0.95)',
    borderColor: colors.successBorder,
  },
  stockBadgeOut: {
    backgroundColor: 'rgba(255, 245, 243, 0.95)',
    borderColor: colors.dangerBorder,
  },
  stockBadgeText: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
  },
  stockTextIn: {
    color: colors.success,
  },
  stockTextOut: {
    color: colors.danger,
  },
  detailsContainer: {
    padding: spacing.xl,
    backgroundColor: colors.card,
    marginTop: spacing.md,
    marginHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  categoryBadge: {
    fontSize: typography.xs,
    color: colors.primary,
    fontWeight: typography.bold,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: typography.xxl,
    fontWeight: typography.bold,
    color: colors.text,
    lineHeight: 30,
    marginBottom: spacing.sm,
  },
  priceTag: {
    fontSize: typography.xl,
    fontWeight: typography.bold,
    color: colors.primary,
  },
  divider: {
    height: 1,
    backgroundColor: colors.borderLight,
    marginVertical: spacing.lg,
  },
  sectionHeading: {
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: typography.sm,
    color: colors.textMuted,
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  metadataCard: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  metaLabel: {
    fontSize: typography.xs,
    color: colors.textMuted,
    fontWeight: typography.medium,
  },
  metaValue: {
    fontSize: typography.xs,
    color: colors.text,
    fontWeight: typography.semibold,
  },
  manageSection: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  manageHeading: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: typography.bold,
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  manageButtonsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  btnEdit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  btnEditText: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.text,
  },
  btnDelete: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  btnDeleteText: {
    fontSize: typography.xs,
    fontWeight: typography.semibold,
    color: colors.danger,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    ...shadows.modal,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    marginRight: spacing.md,
    backgroundColor: colors.surfaceSubtle,
  },
  qtyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnDisabled: {
    opacity: 0.35,
  },
  qtyText: {
    minWidth: 26,
    textAlign: 'center',
    fontSize: typography.md,
    fontWeight: typography.bold,
    color: colors.text,
  },
  addCartButton: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCartDisabled: {
    backgroundColor: colors.border,
  },
  addCartSuccess: {
    backgroundColor: colors.success,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addCartText: {
    color: '#ffffff',
    fontSize: typography.sm,
    fontWeight: typography.bold,
  },
  addCartTextDisabled: {
    color: colors.textLight,
    fontSize: typography.sm,
    fontWeight: typography.medium,
  },
});

export default ProductDetailsScreen;
