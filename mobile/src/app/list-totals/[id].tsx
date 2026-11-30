// src/app/list-totals/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '../../components/ui/card';
import { EmptyState } from '../../components/ui/empty-state';
import { colors, fontSize, radius, spacing, storeColors } from '../../constants/design';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery } from '../../context/grocery-context';
import { summarizeList, type ExcludedItem, type StoreTotal } from '../../lib/list-totals';
import { formatPeso, storeNames } from '../../lib/pricing';

const excludedReasons: Record<ExcludedItem['reason'], string> = {
  custom: 'Custom item, no store prices',
  no_prices: 'No store has a recorded price',
  unavailable: 'Product no longer in the catalog',
};

function StoreTotalCard({ s, winner }: { s: StoreTotal; winner: StoreTotal | null }) {
  const isWinner = winner?.store === s.store;
  const extra = winner && s.complete && !isWinner ? s.total - winner.total : null;

  return (
    <Card style={isWinner && styles.winnerCard}>
      <View style={styles.storeHeader}>
        <View style={[styles.dot, { backgroundColor: storeColors[s.store] }]} />
        <View style={styles.storeHeaderMain}>
          <Text style={styles.storeName}>{storeNames[s.store]}</Text>
          {isWinner && <Text style={styles.lowestTag}>Lowest total</Text>}
          {!s.complete && <Text style={styles.partialTag}>Partial total</Text>}
        </View>
        <Text style={[styles.storeTotal, !s.complete && styles.partialAmount]}>
          {formatPeso(s.total)}
        </Text>
      </View>

      {extra !== null && extra > 0 && (
        <Text style={styles.extra}>
          {formatPeso(extra)} more than {storeNames[winner!.store]}
        </Text>
      )}
      {extra !== null && extra === 0 && (
        <Text style={styles.extra}>Same total as {storeNames[winner!.store]}</Text>
      )}

      {!s.complete && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            No price recorded for: {s.missingNames.join(', ')}. This total is not comparable
            with the other stores.
          </Text>
        </View>
      )}

      {s.outdatedCount > 0 && (
        <Text style={styles.note}>
          Includes {s.outdatedCount} outdated {s.outdatedCount === 1 ? 'price' : 'prices'}
        </Text>
      )}
      {s.unverifiedCount > 0 && (
        <Text style={styles.note}>
          Includes {s.unverifiedCount} unverified user-submitted{' '}
          {s.unverifiedCount === 1 ? 'price' : 'prices'}
        </Text>
      )}
    </Card>
  );
}

export default function ListTotalsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lists } = useGrocery();
  const { getProduct } = useCatalog();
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

  const summary = summarizeList(list.items, getProduct);

  const sortedStores = [...summary.stores].sort((a, b) => {
    if (a.complete !== b.complete) return a.complete ? -1 : 1;
    return a.total - b.total;
  });

  const header = (
    <View>
      {backButton}
      <Text style={styles.title}>Store totals</Text>
      <Text style={styles.subtitle}>{list.name}</Text>
    </View>
  );

  if (list.items.length === 0 || summary.comparableCount === 0) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.padded}>{header}</View>
        <EmptyState
          emoji="🧮"
          title={list.items.length === 0 ? 'This list is empty' : 'Nothing to compare yet'}
          message={
            list.items.length === 0
              ? 'Add products from the catalog to see store totals.'
              : 'None of your items have store prices. Custom items cannot be compared.'
          }
        />
      </View>
    );
  }

  const { winner, picks, mixedTotal, savings, excluded } = summary;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.xxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      {header}

      <View style={styles.estimateNote}>
        <Text style={styles.estimateNoteText}>
          ESTIMATE ONLY: based on recorded prices, which may be outdated or differ in store.
          SAMPLE DATA: invented values for testing, not real store prices.
        </Text>
      </View>

      <Card style={styles.hero}>
        {winner ? (
          <>
            <Text style={styles.heroLabel}>Lowest estimated total from a single store</Text>
            <Text style={styles.heroPrice}>{formatPeso(winner.total)}</Text>
            <Text style={styles.heroStore}>at {storeNames[winner.store]}</Text>
          </>
        ) : (
          <>
            <Text style={styles.heroLabel}>No single store has every price</Text>
            <Text style={styles.heroNone}>
              Each store is missing at least one price, so the totals below are partial and cannot
              be ranked fairly.
            </Text>
          </>
        )}
      </Card>

      <Text style={styles.heading}>Totals by store</Text>
      <View style={styles.column}>
        {sortedStores.map((s) => (
          <StoreTotalCard key={s.store} s={s} winner={winner} />
        ))}
      </View>

      <Text style={styles.heading}>Cheapest store for each item</Text>
      <Card>
        {picks.map((p, index) => (
          <View key={p.itemId} style={[styles.pickRow, index > 0 && styles.divider]}>
            <View style={styles.pickMain}>
              <Text style={styles.pickName}>
                {p.name} × {p.quantity}
              </Text>
              <Text style={styles.pickMeta}>
                {storeNames[p.store]} · {formatPeso(p.unitPrice)} each
              </Text>
            </View>
            <Text style={styles.pickTotal}>{formatPeso(p.lineTotal)}</Text>
          </View>
        ))}
        <View style={[styles.pickRow, styles.divider]}>
          <Text style={styles.mixedLabel}>If you buy each item where it's cheapest</Text>
          <Text style={styles.mixedTotal}>{mixedTotal !== null ? formatPeso(mixedTotal) : '—'}</Text>
        </View>
      </Card>

      {winner && savings !== null && savings > 0 && (
        <Text style={styles.savings}>
          That saves {formatPeso(savings)} compared with buying everything at{' '}
          {storeNames[winner.store]}, but you would need to visit more than one store.
        </Text>
      )}
      {winner && savings === 0 && (
        <Text style={styles.savings}>
          Buying everything at {storeNames[winner.store]} is already the cheapest option.
        </Text>
      )}

      {excluded.length > 0 && (
        <>
          <Text style={styles.heading}>Not included in the totals</Text>
          <Card>
            {excluded.map((e, index) => (
              <View key={`${e.name}-${index}`} style={[styles.excludedRow, index > 0 && styles.divider]}>
                <Text style={styles.excludedName}>{e.name}</Text>
                <Text style={styles.excludedReason}>{excludedReasons[e.reason]}</Text>
              </View>
            ))}
          </Card>
        </>
      )}

      <Text style={styles.disclaimer}>
        Totals cover all items on the list, including ones already marked purchased. Only items with
        the same product and size are compared.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: spacing.lg },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.sm },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  estimateNote: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  estimateNoteText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
  hero: { marginTop: spacing.lg, alignItems: 'center' },
  heroLabel: { fontSize: fontSize.small, color: colors.textMuted, textAlign: 'center' },
  heroPrice: { fontSize: 36, fontWeight: '800', color: colors.primary, marginTop: spacing.xs },
  heroStore: { fontSize: fontSize.body, color: colors.text },
  heroNone: {
    fontSize: fontSize.body,
    color: colors.text,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  heading: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  column: { gap: spacing.md },
  winnerCard: { borderColor: colors.primary, borderWidth: 2 },
  storeHeader: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: radius.pill, marginRight: spacing.sm },
  storeHeaderMain: { flex: 1 },
  storeName: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  lowestTag: { fontSize: fontSize.small, fontWeight: '700', color: colors.primaryDark },
  partialTag: { fontSize: fontSize.small, fontWeight: '700', color: colors.outdated },
  storeTotal: { fontSize: fontSize.price, fontWeight: '800', color: colors.text },
  partialAmount: { color: colors.textMuted },
  extra: { fontSize: fontSize.small, color: colors.danger, fontWeight: '600', marginTop: spacing.sm },
  warningBox: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  warningText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
  note: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.xs },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  pickMain: { flex: 1 },
  pickName: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  pickMeta: { fontSize: fontSize.small, color: colors.textMuted },
  pickTotal: { fontSize: fontSize.body, fontWeight: '800', color: colors.text },
  mixedLabel: { flex: 1, fontSize: fontSize.body, fontWeight: '700', color: colors.primaryDark },
  mixedTotal: { fontSize: fontSize.price, fontWeight: '800', color: colors.primaryDark },
  savings: { fontSize: fontSize.small, fontWeight: '600', color: colors.primaryDark, marginTop: spacing.sm },
  excludedRow: { paddingVertical: spacing.sm },
  excludedName: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  excludedReason: { fontSize: fontSize.small, color: colors.textMuted },
  disclaimer: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    marginTop: spacing.xl,
    textAlign: 'center',
  },
});