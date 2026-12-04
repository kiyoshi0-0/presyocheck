import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Alert, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FilterSheet } from '../../components/filter-sheet';
import { ProductCard } from '../../components/product-card';
import { Chip } from '../../components/ui/chip';
import { EmptyState } from '../../components/ui/empty-state';
import { SearchBox } from '../../components/ui/search-box';
import { Txt } from '../../components/ui/txt';
import { useCatalog } from '../../context/catalog-context';
import { browseProducts, countActive, DEFAULT_FILTERS, DEFAULT_SORT, type BrowseFilters, type SortKey } from '../../lib/browse';
import { useThemedStyles, type Theme } from '../../theme/theme';

type CategoryOption = { id: string; name: string; emoji: string };

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    header: { paddingHorizontal: t.spacing.lg },
    chipScroll: { flexGrow: 0, flexShrink: 0 },
    chipRow: {
      paddingHorizontal: t.spacing.lg,
      paddingVertical: t.spacing.md,
      gap: t.spacing.sm,
      alignItems: 'center',
    },
    summary: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: t.spacing.lg,
      marginBottom: t.spacing.sm,
      gap: t.spacing.sm,
    },
    list: { paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.xxl },
    sep: { height: t.spacing.md },
  });

export default function CompareScreen() {
  const insets = useSafeAreaInsets();
  const styles = useThemedStyles(createStyles);
  const { categories, products, refreshing, refresh } = useCatalog();
  const params = useLocalSearchParams<{ category?: string; t?: string }>();

  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [sort, setSort] = useState<SortKey>(DEFAULT_SORT);
  const [filters, setFilters] = useState<BrowseFilters>(DEFAULT_FILTERS);
  const [sheetOpen, setSheetOpen] = useState(false);

  // The chips are a plain horizontal ScrollView. We remember where each chip sits,
  // so we can scroll the chosen one into view.
  const chipScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const chipX = useRef<Record<string, number>>({});

  const categoryOptions = useMemo<CategoryOption[]>(
    () => [{ id: 'all', name: 'All', emoji: '✨' }, ...categories],
    [categories],
  );

  // Arriving from a Home category chip: select that category and clear the search box.
  useEffect(() => {
    if (params.category && categoryOptions.some((c) => c.id === params.category)) {
      setCategoryId(params.category);
      setQuery('');
    }
  }, [params.category, params.t, categoryOptions]);

  // Keep the selected chip visible ("All" always scrolls back to the very start).
  useEffect(() => {
    const timer = setTimeout(() => {
      const x = chipX.current[categoryId] ?? 0;
      chipScroll.current?.scrollTo({ x: categoryId === 'all' ? 0 : Math.max(0, x - 24), animated: true });
    }, 60);
    return () => clearTimeout(timer);
  }, [categoryId]);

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
    <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
      <View style={styles.header}>
        <Txt variant="title" tone="primaryStrong">
          Compare
        </Txt>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Search products, brands, sizes…" />
      </View>

      <ScrollView
        ref={chipScroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chipRow}
      >
        {categoryOptions.map((c) => (
          <View
            key={c.id}
            onLayout={(e) => {
              chipX.current[c.id] = e.nativeEvent.layout.x;
            }}
          >
            <Chip label={c.name} emoji={c.emoji} selected={categoryId === c.id} onPress={() => setCategoryId(c.id)} />
          </View>
        ))}
      </ScrollView>

      <View style={styles.summary}>
        <Txt variant="small" tone="textMuted" style={{ flex: 1 }}>
          {results.length} {results.length === 1 ? 'product' : 'products'} · sample data
        </Txt>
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
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshing={refreshing}
        onRefresh={onRefresh}
        contentContainerStyle={styles.list}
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
            <EmptyState emoji="🏷️" title="No products yet" message="Products will appear here once they are added." />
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