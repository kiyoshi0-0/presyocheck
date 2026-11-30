// src/app/(tabs)/compare.tsx
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterSheet } from '../../components/filter-sheet';
import { ProductCard } from '../../components/product-card';
import { Chip } from '../../components/ui/chip';
import { EmptyState } from '../../components/ui/empty-state';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useCatalog } from '../../context/catalog-context';
import {
  browseProducts,
  countActive,
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  type BrowseFilters,
  type SortKey,
} from '../../lib/browse';

type CategoryOption = { id: string; name: string; emoji: string };

function Separator() {
  return <View style={styles.separator} />;
}

export default function CompareScreen() {
  const insets = useSafeAreaInsets();
  const { categories, products, refreshing, refresh } = useCatalog();
  const params = useLocalSearchParams<{ category?: string; t?: string }>();

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [sort, setSort] = useState<SortKey>(DEFAULT_SORT);
  const [filters, setFilters] = useState<BrowseFilters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);
  const chipList = useRef<FlatList<CategoryOption>>(null);

  const categoryOptions = useMemo<CategoryOption[]>(
    () => [{ id: 'all', name: 'All', emoji: '✨' }, ...categories],
    [categories],
  );

  // Arriving from a Home category chip: select that category and clear the search box.
  // (`t` changes on every tap, so tapping the same chip again still works.)
  useEffect(() => {
    if (params.category && categoryOptions.some((c) => c.id === params.category)) {
      setCategoryId(params.category);
      setQuery('');
    }
  }, [params.category, params.t, categoryOptions]);

  // Keep the selected category chip visible.
  useEffect(() => {
    const index = categoryOptions.findIndex((c) => c.id === categoryId);
    if (index >= 0) {
      chipList.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    }
  }, [categoryId, categoryOptions]);

  const results = useMemo(
    () => browseProducts(products, { query, categoryId, sort, filters }),
    [products, query, categoryId, sort, filters],
  );

  const activeCount = countActive(sort, filters);
  const narrowed = query.trim() !== '' || categoryId !== 'all' || activeCount > 0;

  function clearAll() {
    setQuery('');
    setCategoryId('all');
    setSort(DEFAULT_SORT);
    setFilters(DEFAULT_FILTERS);
  }

  async function onRefresh() {
    const ok = await refresh();
    if (!ok) Alert.alert('Could not refresh', 'Check your internet connection and try again.');
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Compare</Text>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Search products, brands, sizes…"
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
            returnKeyType="search"
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={12}>
              <Text style={styles.clear}>✕</Text>
            </Pressable>
          )}
        </View>
      </View>

      <View>
        <FlatList
          ref={chipList}
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categoryOptions}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.chipRow}
          onScrollToIndexFailed={(info) => {
            chipList.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: true,
            });
          }}
          renderItem={({ item }) => (
            <Chip
              label={item.name}
              emoji={item.emoji}
              selected={categoryId === item.id}
              onPress={() => setCategoryId(item.id)}
            />
          )}
        />
      </View>

      <View style={styles.summaryRow}>
        <Text style={styles.count}>
          {results.length} {results.length === 1 ? 'product' : 'products'} · sample data
        </Text>
        <Chip
          label={activeCount > 0 ? `Sort & filter · ${activeCount}` : 'Sort & filter'}
          emoji="⚙️"
          selected={activeCount > 0}
          onPress={() => setSheetOpen(true)}
        />
      </View>

      <FlatList
        data={results}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProductCard product={item} />}
        ItemSeparatorComponent={Separator}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          narrowed ? (
            <EmptyState
              emoji="🔎"
              title="No products match"
              message="Try a different word, another category, or fewer filters."
              actionLabel="Clear search and filters"
              onAction={clearAll}
            />
          ) : (
            <EmptyState
              emoji="🏷️"
              title="No products yet"
              message="Products will appear here once they are added."
            />
          )
        }
      />

      <FilterSheet
        visible={sheetOpen}
        sort={sort}
        filters={filters}
        onApply={(nextSort, nextFilters) => {
          setSort(nextSort);
          setFilters(nextFilters);
          setSheetOpen(false);
        }}
        onClose={() => setSheetOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  searchIcon: { fontSize: fontSize.body, marginRight: spacing.sm },
  input: { flex: 1, fontSize: fontSize.body, color: colors.text, paddingVertical: spacing.md },
  clear: { fontSize: fontSize.body, color: colors.textMuted, paddingLeft: spacing.sm },
  chipRow: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  count: { flex: 1, fontSize: fontSize.small, color: colors.textMuted },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  separator: { height: spacing.md },
});