import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '../../components/ui/back-button';
import { AmountDialog } from '../../components/ui/amount-dialog';
import { Card } from '../../components/ui/card';
import { Chip } from '../../components/ui/chip';
import { Confetti } from '../../components/ui/confetti';
import { EmptyState } from '../../components/ui/empty-state';
import { PressableScale } from '../../components/ui/pressable-scale';
import { ProgressBar } from '../../components/ui/progress-bar';
import { Txt } from '../../components/ui/txt';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery, type GroceryItem } from '../../context/grocery-context';
import { ALL_STORES, summarizeList } from '../../lib/list-totals';
import { formatPeso, storeNames, type Product, type StoreId } from '../../lib/pricing';
import { estimateFor, summarizeShopping } from '../../lib/shopping';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

type ProductLookup = (id: string | undefined) => Product | undefined;

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
    summary: { marginTop: t.spacing.lg },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    divider: { borderTopWidth: 1, borderTopColor: t.colors.border, marginTop: t.spacing.md, paddingTop: t.spacing.md },
    sep: { height: t.spacing.md },
    done: { opacity: 0.6 },
    itemRow: { flexDirection: 'row', gap: t.spacing.md },
    check: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 2,
      borderColor: t.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checked: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  });

function describe(item: GroceryItem, getProduct: ProductLookup): { name: string; meta: string } {
  const product = item.productId ? getProduct(item.productId) : undefined;
  if (product) return { name: product.name, meta: `${product.brand} · ${product.size}` };
  if (item.productId) return { name: 'Unavailable product', meta: 'No longer in the catalog' };
  return { name: item.customName ?? 'Unnamed item', meta: 'Custom item' };
}

export default function ShoppingScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lists, updateItem } = useGrocery();
  const { getProduct } = useCatalog();
  const [chosenStore, setChosenStore] = useState<StoreId | null>(null);
  const [priceItemId, setPriceItemId] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const wasDone = useRef<boolean | null>(null);

  const list = lists.find((l) => l.id === id);
  const allBought = !!list && list.items.length > 0 && list.items.every((i) => i.purchased);

  // A little party the moment the last item is ticked (not when you just open a finished list).
  useEffect(() => {
    if (wasDone.current === null) {
      wasDone.current = allBought;
      return;
    }
    if (allBought && !wasDone.current) {
      setCelebrate(true);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
    if (!allBought) setCelebrate(false);
    wasDone.current = allBought;
  }, [allBought]);

  const top = insets.top + t.spacing.lg;

  if (!list) {
    return (
      <View style={[styles.screen, { paddingTop: top, paddingHorizontal: t.spacing.lg }]}>
        <BackButton />
        <EmptyState emoji="🤷" title="List not found" message="This list may have been deleted. Go back and choose another one." />
      </View>
    );
  }

  if (list.items.length === 0) {
    return (
      <View style={[styles.screen, { paddingTop: top, paddingHorizontal: t.spacing.lg }]}>
        <BackButton />
        <EmptyState emoji="🛒" title="Nothing to shop for" message="Add some items to this list first, then come back to start shopping." />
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
  const allDone = summary.remainingCount === 0;

  const header = (
    <View>
      <BackButton />
      <Txt variant="title">Shopping</Txt>
      <Txt tone="textMuted">{list.name}</Txt>

      <Txt variant="smallBold" tone="textMuted" style={{ marginTop: t.spacing.md, marginBottom: t.spacing.sm }}>
        {allDone ? 'All items purchased 🎉' : `${summary.purchasedCount} of ${summary.totalCount} purchased · ${summary.remainingCount} to go`}
      </Txt>
      <ProgressBar progress={summary.purchasedCount / summary.totalCount} />

      <Txt variant="small" tone="textMuted" style={{ marginTop: t.spacing.lg, marginBottom: t.spacing.sm }}>
        Estimate prices from
      </Txt>
      <View style={styles.chips}>
        {ALL_STORES.map((s) => (
          <Chip key={s} label={storeNames[s]} selected={store === s} onPress={() => setChosenStore(s)} />
        ))}
      </View>

      <Card style={styles.summary}>
        <Txt variant="heading" style={{ marginBottom: t.spacing.sm }}>
          {allDone ? '🧾 Trip summary' : 'Spending so far'}
        </Txt>

        <View style={styles.row}>
          <Txt>Still to buy (estimate)</Txt>
          <Txt variant="price">{store ? formatPeso(summary.remainingEstimate) : '—'}</Txt>
        </View>
        {store && summary.remainingUnpriced > 0 && (
          <Txt variant="small" tone="textMuted">
            {summary.remainingUnpriced} remaining {summary.remainingUnpriced === 1 ? 'item has' : 'items have'} no {storeNames[store]} price
            and {summary.remainingUnpriced === 1 ? 'is' : 'are'} not included.
          </Txt>
        )}
        {!store && (
          <Txt variant="small" tone="textMuted">
            Choose a store above to see estimates.
          </Txt>
        )}

        <View style={[styles.row, styles.divider]}>
          <Txt>Spent so far</Txt>
          <Txt variant="price">{formatPeso(summary.spent)}</Txt>
        </View>
        {summary.purchasedCount > summary.spentCount && (
          <Txt variant="small" tone="textMuted">
            {summary.purchasedCount - summary.spentCount} purchased{' '}
            {summary.purchasedCount - summary.spentCount === 1 ? 'item has' : 'items have'} no price entered yet, so this total may be too
            low.
          </Txt>
        )}

        {summary.comparedCount > 0 && summary.difference !== null && (
          <View style={styles.divider}>
            <Txt>
              Estimate vs. actual ({summary.comparedCount} {summary.comparedCount === 1 ? 'item' : 'items'})
            </Txt>
            <Txt variant="small" tone="textMuted">
              Estimated {formatPeso(summary.comparedEstimate)} · Actual {formatPeso(summary.comparedActual)}
            </Txt>
            <Txt variant="bodyBold" tone={summary.difference > 0 ? 'danger' : summary.difference < 0 ? 'primaryStrong' : 'text'} style={{ marginTop: 4 }}>
              {summary.difference > 0
                ? `${formatPeso(summary.difference)} over the estimate`
                : summary.difference < 0
                  ? `${formatPeso(Math.abs(summary.difference))} under the estimate 🎯`
                  : 'Right on the estimate 🎯'}
            </Txt>
          </View>
        )}
      </Card>

      <Txt variant="small" tone="textMuted" style={{ marginTop: t.spacing.md, textAlign: 'center' }}>
        Estimates use recorded prices, which may be outdated or differ in store.
      </Txt>
      <Txt variant="heading" style={{ marginTop: t.spacing.xl, marginBottom: t.spacing.sm }}>
        Checklist
      </Txt>
    </View>
  );

  return (
    <View style={[styles.screen, { paddingTop: top }]}>
      <FlatList
        data={sorted}
        keyExtractor={(i) => i.id}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        contentContainerStyle={{ paddingHorizontal: t.spacing.lg, paddingBottom: insets.bottom + t.spacing.xxl }}
        renderItem={({ item }) => {
          const { name, meta } = describe(item, getProduct);
          const estimate = estimateFor(item, store, getProduct);

          let estimateText = '';
          if (store && item.productId) {
            estimateText = estimate.amount !== null ? `Estimate ${formatPeso(estimate.amount)} at ${storeNames[store]}` : `No ${storeNames[store]} price recorded`;
          } else if (!item.productId) {
            estimateText = 'No estimate for custom items';
          }

          return (
            <Card style={item.purchased && styles.done}>
              <View style={styles.itemRow}>
                <PressableScale
                  onPress={() => updateItem(list.id, item.id, { purchased: !item.purchased })}
                  haptic
                  hitSlop={10}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.purchased }}
                  style={[styles.check, item.purchased && styles.checked]}
                >
                  {item.purchased && (
                    <Txt variant="smallBold" style={{ color: t.colors.onPrimary }}>
                      ✓
                    </Txt>
                  )}
                </PressableScale>
                <View style={{ flex: 1 }}>
                  <Txt variant="bodyBold" tone={item.purchased ? 'textMuted' : 'text'} style={item.purchased && { textDecorationLine: 'line-through' }}>
                    {name} × {item.quantity}
                  </Txt>
                  <Txt variant="small" tone="textMuted">
                    {meta}
                  </Txt>
                  {item.note ? (
                    <Txt variant="small" tone="primaryStrong" style={{ marginTop: 4 }}>
                      📝 {item.note}
                    </Txt>
                  ) : null}
                  {estimateText ? (
                    <Txt variant="small" style={{ marginTop: 4 }}>
                      {estimateText}
                    </Txt>
                  ) : null}
                  {estimate.status === 'outdated' && estimate.amount !== null && (
                    <Txt variant="smallBold" tone="outdated">
                      That price is outdated
                    </Txt>
                  )}
                  {item.purchased && item.actualPrice !== null && (
                    <Txt variant="smallBold" tone="primaryStrong" style={{ marginTop: 4 }}>
                      Paid {formatPeso(item.actualPrice)}
                    </Txt>
                  )}
                </View>
              </View>
              <Pressable onPress={() => setPriceItemId(item.id)} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: t.spacing.md }}>
                <Txt variant="smallBold" tone="primaryStrong">
                  {item.actualPrice !== null ? 'Edit price paid' : 'Enter price paid'}
                </Txt>
              </Pressable>
            </Card>
          );
        }}
      />

      <AmountDialog
        visible={priceItemId !== null}
        title="Price paid"
        hint={priceItem && priceItemInfo ? `Total you paid for ${priceItemInfo.name} × ${priceItem.quantity}` : undefined}
        initialValue={priceItem?.actualPrice != null ? String(priceItem.actualPrice) : ''}
        onCancel={() => setPriceItemId(null)}
        onConfirm={(value) => {
          if (priceItemId) {
            if (value === null) updateItem(list.id, priceItemId, { actualPrice: null });
            else updateItem(list.id, priceItemId, { actualPrice: value, purchased: true }); // paying means it was bought
          }
          setPriceItemId(null);
        }}
      />

      <Confetti active={celebrate} />
    </View>
  );
}