import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '../../components/ui/back-button';
import { Card } from '../../components/ui/card';
import { CountUp } from '../../components/ui/count-up';
import { EmptyState } from '../../components/ui/empty-state';
import { FadeIn } from '../../components/ui/fade-in';
import { Notice } from '../../components/ui/notice';
import { Txt } from '../../components/ui/txt';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery } from '../../context/grocery-context';
import { summarizeList, type ExcludedItem, type StoreTotal } from '../../lib/list-totals';
import { formatPeso, storeNames } from '../../lib/pricing';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';
import { storeColors } from '../../theme/tokens';

const excludedReasons: Record<ExcludedItem['reason'], string> = {
  custom: 'Custom item, no store prices',
  no_prices: 'No store has a recorded price',
  unavailable: 'Product no longer in the catalog',
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    hero: {
      backgroundColor: t.colors.primary,
      borderRadius: t.radius.lg,
      padding: t.spacing.xl,
      alignItems: 'center',
      gap: 4,
      marginTop: t.spacing.lg,
      overflow: 'hidden',
      ...t.shadows.pop,
    },
    saveChip: {
      backgroundColor: t.colors.accent,
      borderRadius: t.radius.pill,
      paddingHorizontal: t.spacing.md,
      paddingVertical: t.spacing.xs + 2,
      marginTop: t.spacing.sm,
    },
    heading: { marginTop: t.spacing.xl, marginBottom: t.spacing.sm },
    column: { gap: t.spacing.md },
    winner: { borderColor: t.colors.primary, borderWidth: 2 },
    storeHead: { flexDirection: 'row', alignItems: 'center' },
    dot: { width: 12, height: 12, borderRadius: 6, marginRight: t.spacing.sm },
    pickRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: t.spacing.md, gap: t.spacing.md },
    divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
  });

function StoreTotalCard({ s, winner }: { s: StoreTotal; winner: StoreTotal | null }) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const isWinner = winner?.store === s.store;
  const extra = winner && s.complete && !isWinner ? s.total - winner.total : null;

  return (
    <Card style={isWinner && styles.winner}>
      <View style={styles.storeHead}>
        <View style={[styles.dot, { backgroundColor: storeColors[s.store] }]} />
        <View style={{ flex: 1 }}>
          <Txt variant="bodyBold">{storeNames[s.store]}</Txt>
          {isWinner && (
            <Txt variant="smallBold" tone="primaryStrong">
              🏆 Lowest total
            </Txt>
          )}
          {!s.complete && (
            <Txt variant="smallBold" tone="outdated">
              Partial total
            </Txt>
          )}
        </View>
        <Txt variant="price" tone={s.complete ? 'text' : 'textMuted'}>
          {formatPeso(s.total)}
        </Txt>
      </View>

      {extra !== null && extra > 0 && (
        <Txt variant="smallBold" tone="danger" style={{ marginTop: t.spacing.sm }}>
          {formatPeso(extra)} more than {storeNames[winner!.store]}
        </Txt>
      )}
      {extra !== null && extra === 0 && (
        <Txt variant="smallBold" tone="danger" style={{ marginTop: t.spacing.sm }}>
          Same total as {storeNames[winner!.store]}
        </Txt>
      )}
      {!s.complete && (
        <Notice kind="warn" style={{ marginTop: t.spacing.sm }}>
          No price recorded for: {s.missingNames.join(', ')}. This total is not comparable with the other stores.
        </Notice>
      )}
      {s.outdatedCount > 0 && (
        <Txt variant="small" tone="textMuted" style={{ marginTop: 4 }}>
          Includes {s.outdatedCount} outdated {s.outdatedCount === 1 ? 'price' : 'prices'}
        </Txt>
      )}
      {s.unverifiedCount > 0 && (
        <Txt variant="small" tone="textMuted" style={{ marginTop: 4 }}>
          Includes {s.unverifiedCount} unverified user-submitted {s.unverifiedCount === 1 ? 'price' : 'prices'}
        </Txt>
      )}
    </Card>
  );
}

export default function ListTotalsScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lists } = useGrocery();
  const { getProduct } = useCatalog();
  const list = lists.find((l) => l.id === id);
  const top = insets.top + t.spacing.lg;

  if (!list) {
    return (
      <View style={[styles.screen, { paddingTop: top, paddingHorizontal: t.spacing.lg }]}>
        <BackButton />
        <EmptyState emoji="🤷" title="List not found" message="This list may have been deleted. Go back and choose another one." />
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
      <BackButton />
      <Txt variant="title">Store totals</Txt>
      <Txt tone="textMuted">{list.name}</Txt>
    </View>
  );

  if (list.items.length === 0 || summary.comparableCount === 0) {
    return (
      <View style={[styles.screen, { paddingTop: top, paddingHorizontal: t.spacing.lg }]}>
        {header}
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
      contentContainerStyle={{ paddingTop: top, paddingBottom: insets.bottom + t.spacing.xxl, paddingHorizontal: t.spacing.lg }}
    >
      {header}

      <Notice kind="warn" style={{ marginTop: t.spacing.md }}>
        ESTIMATE ONLY: based on recorded prices, which may be outdated or differ in store. SAMPLE DATA: invented values for testing.
      </Notice>

      <FadeIn>
        <View style={styles.hero}>
          {winner ? (
            <>
              <Txt variant="small" tone="onPrimary" style={{ opacity: 0.9, textAlign: 'center' }}>
                Lowest estimated total from a single store
              </Txt>
              <CountUp value={winner.total} variant="priceBig" tone="onPrimary" />
              <Txt variant="bodyBold" tone="onPrimary">
                🏆 {storeNames[winner.store]}
              </Txt>
              {savings !== null && savings > 0 && (
                <View style={styles.saveChip}>
                  <Txt variant="smallBold" tone="onAccent">
                    Split the shop and save {formatPeso(savings)} more
                  </Txt>
                </View>
              )}
            </>
          ) : (
            <>
              <Txt variant="bodyBold" tone="onPrimary">
                No single store has every price
              </Txt>
              <Txt tone="onPrimary" style={{ textAlign: 'center', opacity: 0.9 }}>
                Each store is missing at least one price, so the totals below are partial and cannot be ranked fairly.
              </Txt>
            </>
          )}
        </View>
      </FadeIn>

      <Txt variant="heading" style={styles.heading}>
        Totals by store
      </Txt>
      <View style={styles.column}>
        {sortedStores.map((s) => (
          <StoreTotalCard key={s.store} s={s} winner={winner} />
        ))}
      </View>

      <Txt variant="heading" style={styles.heading}>
        Cheapest store for each item
      </Txt>
      <Card>
        {picks.map((p, index) => (
          <View key={p.itemId} style={[styles.pickRow, index > 0 && styles.divider]}>
            <View style={{ flex: 1 }}>
              <Txt variant="bodyBold">
                {p.name} × {p.quantity}
              </Txt>
              <Txt variant="small" tone="textMuted">
                {storeNames[p.store]} · {formatPeso(p.unitPrice)} each
              </Txt>
            </View>
            <Txt variant="bodyBold">{formatPeso(p.lineTotal)}</Txt>
          </View>
        ))}
        <View style={[styles.pickRow, styles.divider]}>
          <Txt variant="bodyBold" tone="primaryStrong" style={{ flex: 1 }}>
            If you buy each item where it's cheapest
          </Txt>
          <Txt variant="price" tone="primaryStrong">
            {mixedTotal !== null ? formatPeso(mixedTotal) : '—'}
          </Txt>
        </View>
      </Card>

      {winner && savings !== null && savings > 0 && (
        <Txt variant="smallBold" tone="primaryStrong" style={{ marginTop: t.spacing.sm }}>
          That saves {formatPeso(savings)} compared with buying everything at {storeNames[winner.store]}, but you would need to
          visit more than one store.
        </Txt>
      )}
      {winner && savings === 0 && (
        <Txt variant="smallBold" tone="primaryStrong" style={{ marginTop: t.spacing.sm }}>
          Buying everything at {storeNames[winner.store]} is already the cheapest option.
        </Txt>
      )}

      {excluded.length > 0 && (
        <>
          <Txt variant="heading" style={styles.heading}>
            Not included in the totals
          </Txt>
          <Card>
            {excluded.map((e, index) => (
              <View key={`${e.name}-${index}`} style={[{ paddingVertical: t.spacing.sm }, index > 0 && styles.divider]}>
                <Txt variant="bodyBold">{e.name}</Txt>
                <Txt variant="small" tone="textMuted">
                  {excludedReasons[e.reason]}
                </Txt>
              </View>
            ))}
          </Card>
        </>
      )}

      <Txt variant="small" tone="textMuted" style={{ marginTop: t.spacing.xl, textAlign: 'center' }}>
        Totals cover all items on the list, including ones already marked purchased. Only items with the same product and
        size are compared.
      </Txt>
    </ScrollView>
  );
}