/**
 * CategoryFilter Component
 * Horizontal scrollable category filter chips.
 */

import React from 'react';
import { ScrollView, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, spacing, typography, borderRadius } from '../constants/theme';
import { DEFAULT_CATEGORIES } from '../constants/config';

export const CategoryFilter = ({
  selectedCategory,
  onSelectCategory,
  categories = DEFAULT_CATEGORIES,
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {categories.map((category) => {
        const isSelected =
          (selectedCategory === '' && category === 'All') ||
          selectedCategory.toLowerCase() === category.toLowerCase();

        return (
          <TouchableOpacity
            key={category}
            style={[styles.pill, isSelected && styles.pillActive]}
            onPress={() => onSelectCategory(category === 'All' ? '' : category)}
            activeOpacity={0.75}
            accessibilityLabel={`Filter by ${category}`}
          >
            <Text style={[styles.pillText, isSelected && styles.pillTextActive]}>
              {category}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: spacing.xs,
  },
  pillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pillText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    fontWeight: typography.medium,
  },
  pillTextActive: {
    color: '#ffffff',
    fontWeight: typography.semibold,
  },
});

export default CategoryFilter;
