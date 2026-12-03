import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { storeColors } from '../theme/tokens';
import { useTheme, useThemedStyles, type Theme } from '../theme/theme';
import { useCatalog } from '../context/catalog-context';
import { findCheapest, formatPeso, priceGap, storeNames, type Product } from '../lib/pricing';
import { ProductImage } from './product-image';
import { Card } from './ui/card';
import { PressableScale } from './ui/pressable-scale';
import { PriceTag } from './ui/price-tag';
import { StatusBadge } from './ui/status-badge';
import { Txt } from './ui/txt';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    top: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, marginBottom: t.spacing.md },
    thumb: { width: 68, height: 68, borderRadius: t.radius.md },
    topText: { flex: 1 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: t.spacing.sm,
      paddingHorizontal: t.spacing.sm,
      borderRadius: t.radius.md,
      borderWidth: 1.5,
      borderColor: 'transparent',
    },
    rowCheapest: { backgroundColor: t.colors.primarySoft, borderColor: t.colors.primary },
    dot: { width: 12, height: 12, borderRadius: 6, marginRight: t.spacing.sm },
    rowMain: { flex: 1, gap: 2 },
    nameLine: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
    ribbon: {
      backgroundColor: t.colors.accent,
      borderRadius: t.radius.pill,
      paddingHorizontal: t.spacing.sm,
      paddingVertical: 1,
    },
    save: {
      marginTop: t.spacing.md,
      backgroundColor: t.colors.dealSoft,
      borderRadius: t.radius.md,
      padding: t.spacing.sm + 2,
    },
    details: { alignSelf: 'flex-end', marginTop: t.spacing.sm },
  });

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { categories } = useCatalog();
  const emoji = categories.find((c) => c.id === product.categoryId)?.emoji ?? '🛍️';
  const cheapest = findCheapest(product.prices);
  const gap = priceGap(product.prices);

  return (
    <PressableScale
      scaleTo={0.985}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
      accessibilityLabel={`${product.name}, ${product.size}. Open details`}
    >
      <Card>
        <View style={styles.top}>
          <ProductImage
            url={product.imageUrl}
            emoji={emoji}
            label={`Photo of ${product.name}`}
            style={styles.thumb}
            emojiSize={30}
          />
          <View style={styles.topText}>
            <Txt variant="heading">{product.name}</Txt>
            <Txt variant="small" tone="textMuted">
              {product.brand} · {product.size}
            </Txt>
          </View>
        </View>

        {product.prices.map((p) => {
          const isCheapest = cheapest?.store === p.store;
          return (
            <View key={p.store} style={[styles.row, isCheapest && styles.rowCheapest]}>
              <View style={[styles.dot, { backgroundColor: storeColors[p.store] }]} />
              <View style={styles.rowMain}>
                <View style={styles.nameLine}>
                  <Txt variant="bodyBold">{storeNames[p.store]}</Txt>
                  {isCheapest && (
                    <View style={styles.ribbon}>
                      <Txt variant="smallBold" tone="onAccent">
                        Cheapest
                      </Txt>
                    </View>
                  )}
                </View>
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

        {gap !== null && gap > 0 && (
          <View style={styles.save}>
            <Txt variant="smallBold" tone="deal">
              💰 Save up to {formatPeso(gap)} by choosing the cheapest store
            </Txt>
          </View>
        )}
        <Txt variant="smallBold" tone="primaryStrong" style={styles.details}>
          View details ›
        </Txt>
      </Card>
    </PressableScale>
  );
}