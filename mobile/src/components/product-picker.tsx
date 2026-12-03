import { useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useCatalog } from '../context/catalog-context';
import { useGrocery } from '../context/grocery-context';
import { findCheapest, formatPeso, storeNames } from '../lib/pricing';
import { filterProducts } from '../lib/search';
import { useThemedStyles, type Theme } from '../theme/theme';
import { Button } from './ui/button';
import { EmptyState } from './ui/empty-state';
import { SearchBox } from './ui/search-box';
import { Txt } from './ui/txt';

type Props = { visible: boolean; listId: string; onClose: () => void };

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: t.spacing.lg },
    search: { paddingHorizontal: t.spacing.lg },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.spacing.md,
      backgroundColor: t.colors.surface,
      borderWidth: 1,
      borderColor: t.colors.border,
      borderRadius: t.radius.lg,
      padding: t.spacing.md,
      marginBottom: t.spacing.md,
    },
    rowMain: { flex: 1 },
    addCell: { width: 100 },
  });

export function ProductPicker({ visible, listId, onClose }: Props) {
  const styles = useThemedStyles(createStyles);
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
      <View style={[styles.screen, { paddingTop: insets.top + 16 }]}>
        <View style={styles.header}>
          <Txt variant="title" tone="primaryStrong">
            Add products
          </Txt>
          <Pressable onPress={onClose} hitSlop={12}>
            <Txt variant="bodyBold" tone="primaryStrong">
              Done
            </Txt>
          </Pressable>
        </View>

        <View style={styles.search}>
          <SearchBox value={query} onChangeText={setQuery} placeholder="Search products…" />
        </View>

        <FlatList
          data={results}
          keyExtractor={(p) => p.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32 }}
          ListEmptyComponent={
            <EmptyState emoji="🔎" title="No products found" message="Try a different word. You can also add a custom item." />
          }
          renderItem={({ item }) => {
            const cheapest = findCheapest(item.prices);
            const inList = list?.items.find((i) => i.productId === item.id);
            return (
              <View style={styles.row}>
                <View style={styles.rowMain}>
                  <Txt variant="bodyBold">{item.name}</Txt>
                  <Txt variant="small" tone="textMuted">
                    {item.brand} · {item.size}
                  </Txt>
                  <Txt variant="small" style={{ marginTop: 4 }}>
                    {cheapest ? `From ${formatPeso(cheapest.amount)} at ${storeNames[cheapest.store]}` : 'No prices recorded'}
                  </Txt>
                  {inList && (
                    <Txt variant="smallBold" tone="primaryStrong">
                      ✓ In list ×{inList.quantity}
                    </Txt>
                  )}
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