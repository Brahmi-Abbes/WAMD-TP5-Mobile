/**
 * ProductFormModal Component
 * Allows authenticated users (with valid JWT) to Create or Edit books
 * through the protected POST /api/products and PUT /api/products/:id endpoints.
 */

import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FORM_CATEGORIES } from '../constants/config';
import { colors, spacing, typography, borderRadius, shadows } from '../constants/theme';

export const ProductFormModal = ({
  visible,
  onClose,
  onSubmit,
  productToEdit = null,
}) => {
  const isEditing = Boolean(productToEdit);

  const [name, setName] = useState('');
  const [category, setCategory] = useState(FORM_CATEGORIES[0]);
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      if (productToEdit) {
        setName(productToEdit.name || '');
        setCategory(productToEdit.category || FORM_CATEGORIES[0]);
        setPrice(String(productToEdit.price ?? ''));
        setStock(String(productToEdit.stock ?? 10));
        setImageUrl(productToEdit.imageUrl || '');
        setDescription(productToEdit.description || '');
      } else {
        setName('');
        setCategory(FORM_CATEGORIES[0]);
        setPrice('');
        setStock('10');
        setImageUrl('');
        setDescription('');
      }
      setError('');
      setSubmitting(false);
    }
  }, [visible, productToEdit]);

  const handleSave = async () => {
    setError('');

    if (!name.trim()) {
      setError('Book title is required.');
      return;
    }

    if (!description.trim() || description.trim().length < 5) {
      setError('Description must be at least 5 characters long.');
      return;
    }

    const numPrice = Number(price);
    if (price.trim() === '' || isNaN(numPrice) || numPrice < 0) {
      setError('Price must be a valid non-negative number.');
      return;
    }

    const numStock = Number(stock);
    if (stock.trim() === '' || isNaN(numStock) || numStock < 0 || !Number.isInteger(numStock)) {
      setError('Stock must be a valid non-negative whole integer.');
      return;
    }

    const payload = {
      name: name.trim(),
      description: description.trim(),
      price: numPrice,
      category: category.trim(),
      stock: numStock,
      imageUrl: imageUrl.trim() || undefined,
    };

    setSubmitting(true);
    try {
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save book.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>{isEditing ? 'Edit Book' : 'Add New Book'}</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {error ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={16} color={colors.danger} style={{ marginRight: 6 }} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <Text style={styles.label}>Book Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. Clean Architecture"
              placeholderTextColor={colors.textLight}
              value={name}
              onChangeText={setName}
            />

            <Text style={styles.label}>Category *</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.categoryRow}
            >
              {FORM_CATEGORIES.map((cat) => {
                const selected = cat === category;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, selected && styles.catChipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text style={[styles.catChipText, selected && styles.catChipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={styles.row2}>
              <View style={styles.halfField}>
                <Text style={styles.label}>Price (DA) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 2400"
                  placeholderTextColor={colors.textLight}
                  value={price}
                  onChangeText={setPrice}
                  keyboardType="decimal-pad"
                />
              </View>

              <View style={styles.halfField}>
                <Text style={styles.label}>Stock Count *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 15"
                  placeholderTextColor={colors.textLight}
                  value={stock}
                  onChangeText={setStock}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <Text style={styles.label}>Cover Image URL (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="https://images.unsplash.com/..."
              placeholderTextColor={colors.textLight}
              value={imageUrl}
              onChangeText={setImageUrl}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />

            <Text style={styles.label}>Description / Author (min 5 chars) *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Author name, summary, and book details..."
              placeholderTextColor={colors.textLight}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </ScrollView>

          <View style={styles.footerRow}>
            <TouchableOpacity style={styles.btnCancel} onPress={onClose} disabled={submitting}>
              <Text style={styles.btnCancelText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.btnSave, submitting && { opacity: 0.7 }]}
              onPress={handleSave}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.btnSaveText}>
                  {isEditing ? 'Save Changes' : 'Create Book'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(30, 27, 24, 0.6)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    padding: spacing.xl,
    maxHeight: '88%',
    ...shadows.modal,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  title: {
    fontSize: typography.lg,
    fontWeight: typography.bold,
    color: colors.text,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  errorText: {
    fontSize: typography.xs,
    color: colors.danger,
    flex: 1,
  },
  label: {
    fontSize: 10,
    fontWeight: typography.bold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
    marginTop: spacing.xs,
  },
  input: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.md,
    height: 42,
    fontSize: typography.sm,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  textArea: {
    height: 84,
    paddingTop: spacing.sm,
  },
  categoryRow: {
    marginBottom: spacing.md,
    marginTop: 2,
  },
  catChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.xs,
  },
  catChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catChipText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    fontWeight: typography.medium,
  },
  catChipTextActive: {
    color: '#ffffff',
    fontWeight: typography.semibold,
  },
  row2: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  halfField: {
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  btnCancel: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  btnCancelText: {
    fontSize: typography.sm,
    color: colors.textMuted,
    fontWeight: typography.medium,
  },
  btnSave: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: borderRadius.sm,
    minWidth: 110,
    alignItems: 'center',
  },
  btnSaveText: {
    fontSize: typography.sm,
    color: '#ffffff',
    fontWeight: typography.bold,
  },
});

export default ProductFormModal;
