// src/components/product-picker.tsx
// Full-screen picker: search the catalog and add products to one list.
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, radius, spacing } from '../constants/design';
import { useCatalog } from '../context/catalog-context';
import { useGrocery } from '../context/grocery-context';
import { findCheapest, formatPeso, storeNames } from '../lib/pricing';
import { filterProducts } from '../lib/search';
import { Button } from './ui/button';
import { EmptyState } from './ui/empty-state';

type Props = { visible: boolean; listId: string; onClose: () => void };

export function ProductPicker({ visible, listId, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { lists, addItem } = useGrocery();
  const { products } = useCatalog();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (visible) setQuery('');
  }, [visible]);

  const list = lists.find((l) => l.id === listId);
  const results = useMemo(() => filterProducts(products, query, 'all'), [products, query]);

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.header}>
          <Text style={styles.title}>Add products</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={styles.done}>Done</Text>
          </Pressable>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder="Search products…"
            placeholderTextColor={colors.textMuted}
            autoCorrect={false}
          />
        </View>

        <FlatList
          data={results}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
          ListEmptyComponent={
            <EmptyState
              emoji="🔎"
              title="No products found"
              message="Try a different word. You can also add a custom item."
            />
          }
          renderItem={({ item }) => {
            const cheapest = findCheapest(item.prices);
            const inList = list?.items.find((i) => i.productId === item.id);
            return (
              <View style={styles.row}>
                <View style={styles.rowMain}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.meta}>
                    {item.brand} · {item.size}
                  </Text>
                  <Text style={styles.price}>
                    {cheapest
                      ? `From ${formatPeso(cheapest.amount)} at ${storeNames[cheapest.store]}`
                      : 'No prices recorded'}
                  </Text>
                  {inList && <Text style={styles.inList}>✓ In list ×{inList.quantity}</Text>}
                </View>
                <View style={styles.addCell}>
                  <Button
                    title={inList ? 'Add more' : 'Add'}
                    variant={inList ? 'soft' : 'primary'}
                    onPress={() => addItem(listId, { productId: item.id })}
                  />
                </View>
              </View>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary },
  done: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  searchIcon: { fontSize: fontSize.body, marginRight: spacing.sm },
  input: { flex: 1, fontSize: fontSize.body, color: colors.text, paddingVertical: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  rowMain: { flex: 1 },
  name: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.small, color: colors.textMuted },
  price: { fontSize: fontSize.small, color: colors.text, marginTop: spacing.xs },
  inList: { fontSize: fontSize.small, fontWeight: '700', color: colors.primaryDark, marginTop: 2 },
  addCell: { width: 96 },
});