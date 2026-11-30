// src/app/product/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListPickerDialog } from '../../components/list-picker-dialog';
import { ProductImage } from '../../components/product-image';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { EmptyState } from '../../components/ui/empty-state';
import { StatusBadge } from '../../components/ui/status-badge';
import { colors, fontSize, radius, spacing, storeColors } from '../../constants/design';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery } from '../../context/grocery-context';
import {
  differencesFromCheapest,
  findCheapest,
  formatPeso,
  priceGap,
  storeNames,
} from '../../lib/pricing';

export default function ProductDetailsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, getProduct } = useCatalog();
  const product = getProduct(id);
  const { lists, addItem } = useGrocery();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addedTo, setAddedTo] = useState<string | null>(null);

  const backButton = (
    <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
      <Text style={styles.backText}>‹ Back</Text>
    </Pressable>
  );

  if (!product) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.padded}>{backButton}</View>
        <EmptyState
          emoji="🤷"
          title="Product not found"
          message="This product may have been removed. Go back and try another one."
        />
      </View>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const cheapest = findCheapest(product.prices);
  const gap = priceGap(product.prices);
  const differences = differencesFromCheapest(product.prices);
  const missingCount = product.prices.filter((p) => p.amount === null).length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.xxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      {backButton}

      <View style={styles.heroWrap}>
        <ProductImage
          url={product.imageUrl}
          emoji={category?.emoji ?? '🛍️'}
          label={`Photo of ${product.name}`}
          style={styles.hero}
          emojiSize={64}
          fit="contain"
        />
        {!product.imageUrl && <Text style={styles.heroNote}>Product photo coming soon</Text>}
      </View>

      <Text style={styles.name}>{product.name}</Text>
      <Text style={styles.meta}>
        {product.brand} · {product.size} · {category?.name ?? 'Other'}
      </Text>

      <View style={styles.sampleNote}>
        <Text style={styles.sampleNoteText}>
          SAMPLE DATA: invented values for testing, not real store prices.
        </Text>
      </View>

      <Card style={styles.summary}>
        {cheapest ? (
          <>
            <Text style={styles.summaryLabel}>Lowest recorded price</Text>
            <Text style={styles.summaryPrice}>{formatPeso(cheapest.amount)}</Text>
            <Text style={styles.summaryStore}>at {storeNames[cheapest.store]}</Text>
            {gap !== null && gap > 0 && (
              <Text style={styles.summarySave}>
                You can save up to {formatPeso(gap)} compared with the priciest store
              </Text>
            )}
          </>
        ) : (
          <Text style={styles.summaryStore}>No prices recorded for this product yet.</Text>
        )}
      </Card>

      {cheapest?.status === 'outdated' && (
        <View style={styles.warning}>
          <Text style={styles.warningText}>
            The lowest price is outdated. It may have changed, so please check in store.
          </Text>
        </View>
      )}

      <Text style={styles.heading}>Prices by store</Text>
      <Card>
        {product.prices.map((p, index) => {
          const isCheapest = cheapest?.store === p.store;
          return (
            <View
              key={p.store}
              style={[
                styles.row,
                index > 0 && styles.rowDivider,
                isCheapest && styles.rowCheapest,
              ]}
            >
              <View style={[styles.dot, { backgroundColor: storeColors[p.store] }]} />
              <View style={styles.rowMain}>
                <Text style={styles.storeName}>
                  {storeNames[p.store]}
                  {isCheapest ? '  · Cheapest' : ''}
                </Text>
                <StatusBadge status={p.status} />
                <Text style={styles.updated}>{p.updatedLabel}</Text>
              </View>
              <Text style={[styles.price, p.amount === null && styles.noPrice]}>
                {p.amount === null ? '—' : formatPeso(p.amount)}
              </Text>
            </View>
          );
        })}
      </Card>

      {missingCount > 0 && (
        <Text style={styles.footnote}>
          {missingCount} {missingCount === 1 ? 'store has' : 'stores have'} no recorded price for
          this size, so {missingCount === 1 ? 'it was' : 'they were'} left out of the comparison.
        </Text>
      )}

      {cheapest && differences.length > 0 && (
        <>
          <Text style={styles.heading}>Price differences</Text>
          <Card>
            {differences.map((d, index) => (
              <View key={d.store} style={[styles.diffRow, index > 0 && styles.rowDivider]}>
                <Text style={styles.diffText}>
                  {storeNames[cheapest.store]} vs. {storeNames[d.store]}
                </Text>
                <Text style={[styles.diffValue, d.difference === 0 && styles.noPrice]}>
                  {d.difference === 0 ? 'Same price' : `${formatPeso(d.difference)} more`}
                </Text>
              </View>
            ))}
          </Card>
        </>
      )}

      <Text style={styles.disclaimer}>
        Prices are recorded by administrators and users. They are not live store prices and may
        differ from what you see in store.
      </Text>

      <View style={styles.actions}>
        <Button
          title={addedTo ? `Added to ${addedTo} ✓` : '+ Add to list'}
          variant={addedTo ? 'soft' : 'primary'}
          onPress={() => setPickerOpen(true)}
        />
        <Button
          title="🏷️ Saw a different price? Submit it"
          variant="soft"
          onPress={() => router.push({ pathname: '/submit-price/[id]', params: { id: product.id } })}
        />
        <ListPickerDialog
          visible={pickerOpen}
          lists={lists}
          onCancel={() => setPickerOpen(false)}
          onPick={(l) => {
            addItem(l.id, { productId: product.id });
            setAddedTo(l.name);
            setPickerOpen(false);
          }}
          onGoToLists={() => {
            setPickerOpen(false);
            router.navigate('/lists');
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: spacing.lg },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.md },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  heroWrap: { marginBottom: spacing.lg },
  hero: { height: 200, borderRadius: radius.lg },
  heroNote: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  name: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  meta: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  sampleNote: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  sampleNoteText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
  summary: { marginTop: spacing.lg, alignItems: 'center' },
  summaryLabel: { fontSize: fontSize.small, color: colors.textMuted },
  summaryPrice: { fontSize: 36, fontWeight: '800', color: colors.primary, marginTop: spacing.xs },
  summaryStore: { fontSize: fontSize.body, color: colors.text },
  summarySave: {
    fontSize: fontSize.small,
    fontWeight: '600',
    color: colors.primaryDark,
    marginTop: spacing.sm,
    textAlign: 'center',
  },
  warning: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  warningText: { fontSize: fontSize.small, fontWeight: '600', color: colors.outdated },
  heading: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  rowDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowCheapest: { backgroundColor: colors.primaryLight },
  dot: { width: 12, height: 12, borderRadius: radius.pill, marginRight: spacing.sm },
  rowMain: { flex: 1, gap: spacing.xs },
  storeName: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  updated: { fontSize: fontSize.small, color: colors.textMuted },
  price: { fontSize: fontSize.price, fontWeight: '800', color: colors.text },
  noPrice: { color: colors.textMuted },
  footnote: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.sm },
  diffRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  diffText: { fontSize: fontSize.body, color: colors.text },
  diffValue: { fontSize: fontSize.body, fontWeight: '700', color: colors.danger },
  disclaimer: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    marginTop: spacing.xl,
    textAlign: 'center',
  },
  actions: { marginTop: spacing.lg, gap: spacing.sm },
});