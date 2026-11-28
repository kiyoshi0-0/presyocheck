// src/app/index.tsx
// TEMPORARY design preview screen. Sample values only, not real prices.

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, radius, spacing, storeColors } from '../constants/design';

type BadgeProps = { label: string; color: string; background: string };

function Badge({ label, color, background }: BadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

type StoreRowProps = { name: string; dot: string; price: string; cheapest?: boolean };

function StoreRow({ name, dot, price, cheapest }: StoreRowProps) {
  return (
    <View style={[styles.storeRow, cheapest && styles.storeRowCheapest]}>
      <View style={[styles.dot, { backgroundColor: dot }]} />
      <Text style={styles.storeName}>{name}</Text>
      {cheapest && <Text style={styles.cheapestTag}>Cheapest</Text>}
      <Text style={styles.storePrice}>{price}</Text>
    </View>
  );
}

export default function DesignPreview() {
  const insets = useSafeAreaInsets();
  const [added, setAdded] = useState(false);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.xxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      <Text style={styles.title}>PresyoCheck</Text>
      <Text style={styles.subtitle}>Design preview (sample values only)</Text>

      <Text style={styles.heading}>Price badges</Text>
      <View style={styles.badgeRow}>
        <Badge label="Verified" color={colors.verified} background={colors.verifiedLight} />
        <Badge label="User-submitted" color={colors.userSubmitted} background={colors.userSubmittedLight} />
        <Badge label="Outdated" color={colors.outdated} background={colors.outdatedLight} />
        <Badge label="No price" color={colors.noPrice} background={colors.noPriceLight} />
      </View>

      <Text style={styles.heading}>Product card</Text>
      <View style={styles.card}>
        <Text style={styles.productName}>Sample Product 1L</Text>
        <Text style={styles.muted}>Sample prices, not real store prices</Text>
        <StoreRow name="Store A" dot={storeColors.dali} price="₱00.00" cheapest />
        <StoreRow name="Store B" dot={storeColors.alfamart} price="₱00.00" />
        <StoreRow name="Store C" dot={storeColors.sevenEleven} price="₱00.00" />

        <Pressable
          onPress={() => setAdded(!added)}
          style={({ pressed }) => [
            styles.button,
            added && styles.buttonAdded,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={[styles.buttonText, added && styles.buttonTextAdded]}>
            {added ? 'Added to list ✓' : '+ Add to list'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary },
  subtitle: { fontSize: fontSize.small, color: colors.textMuted, marginBottom: spacing.xl },
  heading: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  badgeText: { fontSize: fontSize.small, fontWeight: '600' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  productName: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  muted: { fontSize: fontSize.small, color: colors.textMuted, marginBottom: spacing.md },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
  },
  storeRowCheapest: { backgroundColor: colors.primaryLight },
  dot: { width: 12, height: 12, borderRadius: radius.pill, marginRight: spacing.sm },
  storeName: { flex: 1, fontSize: fontSize.body, color: colors.text },
  cheapestTag: {
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.primaryDark,
    marginRight: spacing.sm,
  },
  storePrice: { fontSize: fontSize.price, fontWeight: '800', color: colors.text },
  button: {
    marginTop: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  buttonAdded: { backgroundColor: colors.primaryLight },
  buttonPressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  buttonText: { fontSize: fontSize.body, fontWeight: '700', color: colors.surface },
  buttonTextAdded: { color: colors.primaryDark },
});