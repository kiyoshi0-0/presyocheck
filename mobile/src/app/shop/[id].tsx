// src/app/shop/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AmountDialog } from '../../components/ui/amount-dialog';
import { Card } from '../../components/ui/card';
import { Chip } from '../../components/ui/chip';
import { EmptyState } from '../../components/ui/empty-state';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery, type GroceryItem } from '../../context/grocery-context';
import { ALL_STORES, summarizeList } from '../../lib/list-totals';
import { formatPeso, storeNames, type Product, type StoreId } from '../../lib/pricing';
import { estimateFor, summarizeShopping } from '../../lib/shopping';

type ProductLookup = (id: string | undefined) => Product | undefined;

function CheckBox({ checked, onPress }: { checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={[styles.checkbox, checked && styles.checkboxChecked]}
    >
      {checked && <Text style={styles.checkmark}>✓</Text>}
    </Pressable>
  );
}

function describe(item: GroceryItem, getProduct: ProductLookup): { name: string; meta: string } {
  const product = item.productId ? getProduct(item.productId) : undefined;
  if (product) return { name: product.name, meta: `${product.brand} · ${product.size}` };
  if (item.productId) return { name: 'Unavailable product', meta: 'No longer in the catalog' };
  return { name: item.customName ?? 'Unnamed item', meta: 'Custom item' };
}

export default function ShoppingScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lists, updateItem } = useGrocery();
  const { getProduct } = useCatalog();
  const [chosenStore, setChosenStore] = useState<StoreId | null>(null);
  const [priceItemId, setPriceItemId] = useState<string | null>(null);

  const list = lists.find((l) => l.id === id);

  const backButton = (
    <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
      <Text style={styles.backText}>‹ Back</Text>
    </Pressable>
  );

  if (!list) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.padded}>{backButton}</View>
        <EmptyState
          emoji="🤷"
          title="List not found"
          message="This list may have been deleted. Go back and choose another one."
        />
      </View>
    );
  }

  if (list.items.length === 0) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.padded}>{backButton}</View>
        <EmptyState
          emoji="🛒"
          title="Nothing to shop for"
          message="Add some items to this list first, then come back to start shopping."
        />
      </View>
    );
  }

  // Default to the cheapest store that has every price, unless the user picked one.
  const winner = summarizeList(list.items, getProduct).winner;
  const store: StoreId | null = chosenStore ?? winner?.store ?? null;

  const summary = summarizeShopping(list.items, store, getProduct);
  const sorted = [...list.items].sort((a, b) => Number(a.purchased) - Number(b.purchased));
  const priceItem = priceItemId ? list.items.find((i) => i.id === priceItemId) : undefined;
  const priceItemInfo = priceItem ? describe(priceItem, getProduct) : undefined;

  const percent = Math.round((summary.purchasedCount / summary.totalCount) * 100);
  const allDone = summary.remainingCount === 0;

  const header = (
    <View>
      {backButton}
      <Text style={styles.title}>Shopping</Text>
      <Text style={styles.subtitle}>{list.name}</Text>

      <Text style={styles.progressText}>
        {allDone
          ? 'All items purchased 🎉'
          : `${summary.purchasedCount} of ${summary.totalCount} purchased · ${summary.remainingCount} to go`}
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>

      <Text style={styles.sectionLabel}>Estimate prices from</Text>
      <View style={styles.chipRow}>
        {ALL_STORES.map((s) => (
          <Chip
            key={s}
            label={storeNames[s]}
            selected={store === s}
            onPress={() => setChosenStore(s)}
          />
        ))}
      </View>

      <Card style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>{allDone ? 'Trip summary' : 'Spending so far'}</Text>

        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Still to buy (estimate)</Text>
          <Text style={styles.summaryValue}>
            {store ? formatPeso(summary.remainingEstimate) : '—'}
          </Text>
        </View>
        {store && summary.remainingUnpriced > 0 && (
          <Text style={styles.summaryNote}>
            {summary.remainingUnpriced} remaining{' '}
            {summary.remainingUnpriced === 1 ? 'item has' : 'items have'} no {storeNames[store]}{' '}
            price and {summary.remainingUnpriced === 1 ? 'is' : 'are'} not included.
          </Text>
        )}
        {!store && (
          <Text style={styles.summaryNote}>Choose a store above to see estimates.</Text>
        )}

        <View style={[styles.summaryRow, styles.summaryDivider]}>
          <Text style={styles.summaryLabel}>Spent so far</Text>
          <Text style={styles.summaryValue}>{formatPeso(summary.spent)}</Text>
        </View>
        {summary.purchasedCount > summary.spentCount && (
          <Text style={styles.summaryNote}>
            {summary.purchasedCount - summary.spentCount} purchased{' '}
            {summary.purchasedCount - summary.spentCount === 1 ? 'item has' : 'items have'} no
            price entered yet, so this total may be too low.
          </Text>
        )}

        {summary.comparedCount > 0 && summary.difference !== null && (
          <View style={styles.summaryDivider}>
            <Text style={styles.summaryLabel}>
              Estimate vs. actual ({summary.comparedCount}{' '}
              {summary.comparedCount === 1 ? 'item' : 'items'})
            </Text>
            <Text style={styles.summaryNote}>
              Estimated {formatPeso(summary.comparedEstimate)} · Actual{' '}
              {formatPeso(summary.comparedActual)}
            </Text>
            <Text
              style={[
                styles.difference,
                summary.difference > 0 && styles.over,
                summary.difference < 0 && styles.under,
              ]}
            >
              {summary.difference > 0
                ? `${formatPeso(summary.difference)} over the estimate`
                : summary.difference < 0
                  ? `${formatPeso(Math.abs(summary.difference))} under the estimate`
                  : 'Right on the estimate'}
            </Text>
          </View>
        )}
      </Card>

      <Text style={styles.disclaimer}>
        Estimates use recorded prices, which may be outdated or differ in store.
      </Text>
      <Text style={styles.checklistHeading}>Checklist</Text>
    </View>
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
      <FlatList
        data={sorted}
        keyExtractor={(i) => i.id}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
        }}
        renderItem={({ item }) => {
          const { name, meta } = describe(item, getProduct);
          const estimate = estimateFor(item, store, getProduct);

          let estimateText = '';
          if (store && item.productId) {
            estimateText =
              estimate.amount !== null
                ? `Estimate ${formatPeso(estimate.amount)} at ${storeNames[store]}`
                : `No ${storeNames[store]} price recorded`;
          } else if (!item.productId) {
            estimateText = 'No estimate for custom items';
          }

          return (
            <Card style={item.purchased && styles.cardDone}>
              <View style={styles.itemRow}>
                <CheckBox
                  checked={item.purchased}
                  onPress={() => updateItem(list.id, item.id, { purchased: !item.purchased })}
                />
                <View style={styles.itemMain}>
                  <Text style={[styles.itemName, item.purchased && styles.struck]}>
                    {name} × {item.quantity}
                  </Text>
                  <Text style={styles.itemMeta}>{meta}</Text>
                  {item.note ? <Text style={styles.note}>📝 {item.note}</Text> : null}
                  {estimateText ? <Text style={styles.estimate}>{estimateText}</Text> : null}
                  {estimate.status === 'outdated' && estimate.amount !== null && (
                    <Text style={styles.outdated}>That price is outdated</Text>
                  )}
                  {item.purchased && item.actualPrice !== null && (
                    <Text style={styles.paid}>Paid {formatPeso(item.actualPrice)}</Text>
                  )}
                </View>
              </View>
              <Pressable onPress={() => setPriceItemId(item.id)} hitSlop={8}>
                <Text style={styles.priceAction}>
                  {item.actualPrice !== null ? 'Edit price paid' : 'Enter price paid'}
                </Text>
              </Pressable>
            </Card>
          );
        }}
      />

      <AmountDialog
        visible={priceItemId !== null}
        title="Price paid"
        hint={
          priceItem && priceItemInfo
            ? `Total you paid for ${priceItemInfo.name} × ${priceItem.quantity}`
            : undefined
        }
        initialValue={priceItem?.actualPrice != null ? String(priceItem.actualPrice) : ''}
        onCancel={() => setPriceItemId(null)}
        onConfirm={(value) => {
          if (priceItemId) {
            if (value === null) {
              updateItem(list.id, priceItemId, { actualPrice: null });
            } else {
              // Paying for an item also means it has been bought.
              updateItem(list.id, priceItemId, { actualPrice: value, purchased: true });
            }
          }
          setPriceItemId(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: spacing.lg },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.sm },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  progressText: {
    fontSize: fontSize.small,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: spacing.md,
  },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.pill },
  sectionLabel: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryCard: { marginTop: spacing.lg },
  summaryTitle: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.sm,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  summaryLabel: { fontSize: fontSize.body, color: colors.text },
  summaryValue: { fontSize: fontSize.price, fontWeight: '800', color: colors.text },
  summaryNote: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.xs },
  difference: { fontSize: fontSize.body, fontWeight: '800', marginTop: spacing.xs, color: colors.text },
  over: { color: colors.danger },
  under: { color: colors.primaryDark },
  disclaimer: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  checklistHeading: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  separator: { height: spacing.md },
  cardDone: { opacity: 0.6 },
  itemRow: { flexDirection: 'row', gap: spacing.md },
  itemMain: { flex: 1 },
  itemName: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  struck: { textDecorationLine: 'line-through', color: colors.textMuted },
  itemMeta: { fontSize: fontSize.small, color: colors.textMuted, marginTop: 2 },
  note: { fontSize: fontSize.small, color: colors.primaryDark, marginTop: spacing.xs },
  estimate: { fontSize: fontSize.small, color: colors.text, marginTop: spacing.xs },
  outdated: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
  paid: { fontSize: fontSize.small, fontWeight: '700', color: colors.primaryDark, marginTop: spacing.xs },
  priceAction: {
    marginTop: spacing.md,
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.primary,
    alignSelf: 'flex-end',
  },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.surface, fontWeight: '800', fontSize: fontSize.small },
});