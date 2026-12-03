import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ListPickerDialog } from '../../components/list-picker-dialog';
import { ProductImage } from '../../components/product-image';
import { BackButton } from '../../components/ui/back-button';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { CountUp } from '../../components/ui/count-up';
import { EmptyState } from '../../components/ui/empty-state';
import { FadeIn } from '../../components/ui/fade-in';
import { Notice } from '../../components/ui/notice';
import { PriceTag } from '../../components/ui/price-tag';
import { StatusBadge } from '../../components/ui/status-badge';
import { Txt } from '../../components/ui/txt';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery } from '../../context/grocery-context';
import { differencesFromCheapest, findCheapest, formatPeso, priceGap, storeNames } from '../../lib/pricing';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';
import { storeColors } from '../../theme/tokens';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    top: {
      backgroundColor: t.colors.primarySoft,
      borderBottomLeftRadius: 36,
      borderBottomRightRadius: 36,
      paddingHorizontal: t.spacing.lg,
      paddingBottom: t.spacing.xl,
    },
    hero: { height: 220, borderRadius: t.radius.lg, backgroundColor: t.colors.surface },
    body: { paddingHorizontal: t.spacing.lg, marginTop: t.spacing.lg },
    summary: { marginTop: t.spacing.lg, alignItems: 'center', gap: 2 },
    heading: { marginTop: t.spacing.xl, marginBottom: t.spacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: t.spacing.md, paddingHorizontal: t.spacing.sm },
    divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
    rowCheapest: { backgroundColor: t.colors.primarySoft, borderRadius: t.radius.md },
    dot: { width: 12, height: 12, borderRadius: 6, marginRight: t.spacing.sm },
    rowMain: { flex: 1, gap: 2 },
    diffRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: t.spacing.md },
    actions: { marginTop: t.spacing.lg, gap: t.spacing.sm },
  });

export default function ProductDetailsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, getProduct } = useCatalog();
  const product = getProduct(id);
  const { lists, addItem } = useGrocery();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [addedTo, setAddedTo] = useState<string | null>(null);

  if (!product) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + 16, paddingHorizontal: 16 }]}>
        <BackButton />
        <EmptyState emoji="🤷" title="Product not found" message="This product may have been removed. Go back and try another one." />
      </View>
    );
  }

  const category = categories.find((c) => c.id === product.categoryId);
  const cheapest = findCheapest(product.prices);
  const gap = priceGap(product.prices);
  const differences = differencesFromCheapest(product.prices);
  const missingCount = product.prices.filter((p) => p.amount === null).length;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: insets.bottom + t.spacing.xxl }}>
      <View style={[styles.top, { paddingTop: insets.top + t.spacing.lg }]}>
        <BackButton />
        <ProductImage
          url={product.imageUrl}
          emoji={category?.emoji ?? '🛍️'}
          label={`Photo of ${product.name}`}
          style={styles.hero}
          emojiSize={72}
          fit="contain"
        />
        {!product.imageUrl && (
          <Txt variant="small" tone="textMuted" style={{ textAlign: 'center', marginTop: t.spacing.sm }}>
            Product photo coming soon
          </Txt>
        )}
      </View>

      <View style={styles.body}>
        <FadeIn>
          <Txt variant="title">{product.name}</Txt>
          <Txt tone="textMuted">
            {product.brand} · {product.size} · {category?.name ?? 'Other'}
          </Txt>
          <Notice kind="warn" style={{ marginTop: t.spacing.md }}>
            SAMPLE DATA: invented values for testing, not real store prices.
          </Notice>
        </FadeIn>

        <Card style={styles.summary}>
          {cheapest ? (
            <>
              <Txt variant="small" tone="textMuted">
                Lowest recorded price
              </Txt>
              <CountUp value={cheapest.amount} variant="priceBig" tone="deal" />
              <Txt variant="bodyBold">at {storeNames[cheapest.store]}</Txt>
              {gap !== null && gap > 0 && (
                <Txt variant="smallBold" tone="primaryStrong" style={{ textAlign: 'center', marginTop: 4 }}>
                  💰 You can save up to {formatPeso(gap)} compared with the priciest store
                </Txt>
              )}
            </>
          ) : (
            <Txt tone="textMuted">No prices recorded for this product yet.</Txt>
          )}
        </Card>

        {cheapest?.status === 'outdated' && (
          <Notice kind="warn" style={{ marginTop: t.spacing.md }}>
            The lowest price is outdated. It may have changed, so please check in store.
          </Notice>
        )}

        <Txt variant="heading" style={styles.heading}>
          Prices by store
        </Txt>
        <Card>
          {product.prices.map((p, index) => {
            const isCheapest = cheapest?.store === p.store;
            return (
              <View key={p.store} style={[styles.row, index > 0 && styles.divider, isCheapest && styles.rowCheapest]}>
                <View style={[styles.dot, { backgroundColor: storeColors[p.store] }]} />
                <View style={styles.rowMain}>
                  <Txt variant="bodyBold">
                    {storeNames[p.store]}
                    {isCheapest ? '  · Cheapest' : ''}
                  </Txt>
                  <StatusBadge status={p.status} />
                  <Txt variant="small" tone="textMuted">
                    {p.updatedLabel}
                  </Txt>
                </View>
                <PriceTag
                  amount={p.amount}
                  tone={isCheapest ? 'deal' : 'muted'}
                  holeColor={isCheapest ? t.colors.primarySoft : t.colors.surface}
                />
              </View>
            );
          })}
        </Card>

        {missingCount > 0 && (
          <Txt variant="small" tone="textMuted" style={{ marginTop: t.spacing.sm }}>
            {missingCount} {missingCount === 1 ? 'store has' : 'stores have'} no recorded price for this size, so{' '}
            {missingCount === 1 ? 'it was' : 'they were'} left out of the comparison.
          </Txt>
        )}

        {cheapest && differences.length > 0 && (
          <>
            <Txt variant="heading" style={styles.heading}>
              Price differences
            </Txt>
            <Card>
              {differences.map((d, index) => (
                <View key={d.store} style={[styles.diffRow, index > 0 && styles.divider]}>
                  <Txt>
                    {storeNames[cheapest.store]} vs. {storeNames[d.store]}
                  </Txt>
                  <Txt variant="bodyBold" tone={d.difference === 0 ? 'textMuted' : 'danger'}>
                    {d.difference === 0 ? 'Same price' : `${formatPeso(d.difference)} more`}
                  </Txt>
                </View>
              ))}
            </Card>
          </>
        )}

        <Txt variant="small" tone="textMuted" style={{ marginTop: t.spacing.xl, textAlign: 'center' }}>
          Prices are recorded by administrators and users. They are not live store prices and may differ from what you
          see in store.
        </Txt>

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
      </View>
    </ScrollView>
  );
}