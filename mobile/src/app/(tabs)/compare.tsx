// src/app/(tabs)/compare.tsx
import { useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductCard } from '../../components/product-card';
import { Chip } from '../../components/ui/chip';
import { EmptyState } from '../../components/ui/empty-state';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useCatalog } from '../../context/catalog-context';
import { filterProducts } from '../../lib/search';

function Separator() {
  return <View style={styles.separator} />;
}

export default function CompareScreen() {
  const insets = useSafeAreaInsets();
  const { categories, products, refreshing, refresh } = useCatalog();
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');

  const categoryOptions = useMemo(
    () => [{ id: 'all', name: 'All', emoji: '✨' }, ...categories],
    [categories],
  );

  // useMemo: only re-filter when the products, the query, or the category change.
  const results = useMemo(
    () => filterProducts(products, query, categoryId),
    [products, query, categoryId],
  );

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
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categoryOptions}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.chipRow}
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

      <Text style={styles.count}>
        {results.length} {results.length === 1 ? 'product' : 'products'} · sample data
      </Text>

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
          <EmptyState
            emoji="🔎"
            title="No products found"
            message="Try a different word, or choose another category."
          />
        }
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
  count: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.sm,
  },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
  separator: { height: spacing.md },
});