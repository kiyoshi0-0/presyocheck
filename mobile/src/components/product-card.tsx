// src/components/product-card.tsx
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing, storeColors } from '../constants/design';
import { useCatalog } from '../context/catalog-context';
import { findCheapest, formatPeso, priceGap, storeNames, type Product } from '../lib/pricing';
import { ProductImage } from './product-image';
import { Card } from './ui/card';
import { StatusBadge } from './ui/status-badge';

export function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const { categories } = useCatalog();
  const emoji = categories.find((c) => c.id === product.categoryId)?.emoji ?? '🛍️';
  const cheapest = findCheapest(product.prices);
  const gap = priceGap(product.prices);

  return (
    <Pressable
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: product.id } })}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card>
        <View style={styles.top}>
          <ProductImage
            url={product.imageUrl}
            emoji={emoji}
            label={`Photo of ${product.name}`}
            style={styles.thumb}
            emojiSize={28}
          />
          <View style={styles.topText}>
            <Text style={styles.name}>{product.name}</Text>
            <Text style={styles.meta}>
              {product.brand} · {product.size}
            </Text>
          </View>
        </View>

        {product.prices.map((p) => {
          const isCheapest = cheapest?.store === p.store;
          return (
            <View key={p.store} style={[styles.row, isCheapest && styles.rowCheapest]}>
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

        {gap !== null && gap > 0 && (
          <Text style={styles.gap}>Save up to {formatPeso(gap)} by choosing the cheapest store</Text>
        )}
        <Text style={styles.details}>View details ›</Text>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  thumb: { width: 64, height: 64, borderRadius: radius.md },
  topText: { flex: 1 },
  name: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.small, color: colors.textMuted },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  rowCheapest: { backgroundColor: colors.primaryLight },
  dot: { width: 12, height: 12, borderRadius: radius.pill, marginRight: spacing.sm },
  rowMain: { flex: 1, gap: spacing.xs },
  storeName: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  updated: { fontSize: fontSize.small, color: colors.textMuted },
  price: { fontSize: fontSize.price, fontWeight: '800', color: colors.text },
  noPrice: { color: colors.textMuted },
  gap: {
    marginTop: spacing.sm,
    fontSize: fontSize.small,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  details: {
    marginTop: spacing.sm,
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'right',
  },
});