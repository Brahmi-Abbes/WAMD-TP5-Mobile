/**
 * ProductsScreen (Bookstore Catalog)
 * Retrieves live books from MongoDB via GET /api/products with debounced search,
 * category filtering, pull-to-refresh, loading/error/empty states, and authenticated Add Book.
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  RefreshControl,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { useCatalog } from '../hooks/useCatalog';
import { DEFAULT_CATEGORIES } from '../constants/config';
import { colors, spacing, typography, borderRadius } from '../constants/theme';
import BookCard from '../components/BookCard';
import CategoryFilter from '../components/CategoryFilter';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import EmptyState from '../components/EmptyState';
import Header from '../components/Header';
import ApiConfigModal from '../components/ApiConfigModal';
import ProductFormModal from '../components/ProductFormModal';
import { showMessage } from '../utils/alert';

export const ProductsScreen = ({ navigation }) => {
  const { isAuthenticated, apiUrl } = useAuth();
  const {
    products,
    loading,
    searching,
    refreshing,
    error,
    loadProducts,
    createBook,
  } = useCatalog();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const hasLoadedOnce = useRef(false);
  const productsLengthRef = useRef(0);

  useEffect(() => {
    productsLengthRef.current = products.length;
  }, [products.length]);

  // Debounce search query to prevent flashing and excessive API calls while typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch catalog on mount, filter/search change, or API URL change
  useEffect(() => {
    const mode = !hasLoadedOnce.current || productsLengthRef.current === 0 ? 'initial' : 'search';
    hasLoadedOnce.current = true;
    loadProducts({
      category: selectedCategory,
      search: debouncedSearch,
      mode,
    });
  }, [selectedCategory, debouncedSearch, apiUrl, loadProducts]);

  // Dynamically include any categories returned by MongoDB alongside default ones
  const availableCategories = useMemo(() => {
    const set = new Set(DEFAULT_CATEGORIES);
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  const handleRefresh = useCallback(() => {
    loadProducts({
      category: selectedCategory,
      search: debouncedSearch,
      mode: 'refresh',
    });
  }, [selectedCategory, debouncedSearch, loadProducts]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedCategory('');
  };

  const handleCreateBook = async (payload) => {
    const created = await createBook(payload);
    showMessage('Book Added', `"${created.name}" has been added to the MongoDB catalog.`);
  };

  const renderBookItem = ({ item }) => (
    <BookCard
      book={item}
      onPress={() =>
        navigation.navigate('ProductDetails', {
          id: item._id || item.id,
          title: item.name,
        })
      }
    />
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.card} />
      <Header
        title="Bookstore Catalog"
        navigation={navigation}
        rightAction={
          isAuthenticated
            ? {
                label: 'Add Book',
                icon: 'add',
                onPress: () => setIsAddModalOpen(true),
              }
            : null
        }
      />

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={colors.textLight} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search books by title..."
            placeholderTextColor={colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searching ? (
            <ActivityIndicator size="small" color={colors.primary} style={{ marginRight: 6 }} />
          ) : null}
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color={colors.textLight} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Pills Filter */}
      <View style={styles.filterContainer}>
        <CategoryFilter
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          categories={availableCategories}
        />
      </View>

      {/* Catalog Counter */}
      <View style={styles.counterRow}>
        <Text style={styles.counterText}>
          {loading
            ? 'Loading catalog...'
            : `${products.length} ${products.length === 1 ? 'book' : 'books'} available`}
        </Text>
        {(selectedCategory || searchQuery) && (
          <TouchableOpacity onPress={handleResetFilters}>
            <Text style={styles.resetText}>Clear filters</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Catalog Content */}
      {loading && products.length === 0 ? (
        <LoadingSpinner
          message="Loading books from MongoDB..."
          subtitle={`Connecting to ${apiUrl}`}
          actionLabel="Retry Now"
          onAction={() =>
            loadProducts({ category: selectedCategory, search: debouncedSearch, mode: 'initial' })
          }
          secondaryActionLabel="Configure Server IP"
          onSecondaryAction={() => setIsApiModalOpen(true)}
          fullScreen
        />
      ) : error ? (
        <ErrorMessage
          error={error}
          onRetry={() =>
            loadProducts({ category: selectedCategory, search: debouncedSearch, mode: 'initial' })
          }
          title="Could Not Connect to PageTurner API"
          secondaryActionLabel="Configure Server IP"
          onSecondaryAction={() => setIsApiModalOpen(true)}
        />
      ) : products.length === 0 ? (
        <EmptyState
          icon="search-outline"
          title="No Books Found"
          description={
            searchQuery || selectedCategory
              ? `No titles matched "${searchQuery || selectedCategory}". Try a different keyword.`
              : 'The bookstore catalog is currently empty.'
          }
          actionLabel={searchQuery || selectedCategory ? 'Reset Filters' : 'Refresh Catalog'}
          onAction={searchQuery || selectedCategory ? handleResetFilters : handleRefresh}
        />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item._id || item.id)}
          renderItem={renderBookItem}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        />
      )}

      {/* Runtime API URL Configurator */}
      <ApiConfigModal
        visible={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
        onSaved={(savedUrl) => {
          if (savedUrl === apiUrl) {
            loadProducts({ category: selectedCategory, search: debouncedSearch, mode: 'initial' });
          }
        }}
      />

      {/* Protected Create Product Modal (Authenticated Users) */}
      <ProductFormModal
        visible={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleCreateBook}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  searchSection: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    backgroundColor: colors.card,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 42,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: typography.sm,
    color: colors.text,
    height: '100%',
  },
  filterContainer: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    marginTop: 2,
  },
  counterText: {
    fontSize: typography.xs,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  resetText: {
    fontSize: typography.xs,
    color: colors.primary,
    fontWeight: typography.semibold,
  },
  listContent: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
  },
});

export default ProductsScreen;
