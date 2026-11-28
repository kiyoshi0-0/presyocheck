// src/app/index.tsx
// TEMPORARY design preview screen. Sample values only, not real prices.

import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { StatusBadge } from '../components/ui/status-badge';
import { colors, fontSize, radius, spacing, storeColors } from '../constants/design';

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
        <StatusBadge status="verified" />
        <StatusBadge status="user_submitted" />
        <StatusBadge status="outdated" />
        <StatusBadge status="no_price" />
      </View>

      <Text style={styles.heading}>Product card</Text>
      <Card>
        <Text style={styles.productName}>Sample Product 1L</Text>
        <Text style={styles.muted}>Sample prices, not real store prices</Text>
        <StoreRow name="Store A" dot={storeColors.dali} price="₱00.00" cheapest />
        <StoreRow name="Store B" dot={storeColors.alfamart} price="₱00.00" />
        <StoreRow name="Store C" dot={storeColors.sevenEleven} price="₱00.00" />
        <View style={styles.buttonSpacer}>
          <Button
            title={added ? 'Added to list ✓' : '+ Add to list'}
            variant={added ? 'soft' : 'primary'}
            onPress={() => setAdded(!added)}
          />
        </View>
      </Card>

      <Text style={styles.heading}>Other buttons</Text>
      <View style={styles.buttonColumn}>
        <Button title="Primary button" onPress={() => {}} />
        <Button title="Soft button" variant="soft" onPress={() => {}} />
        <Button title="Delete list" variant="danger" onPress={() => {}} />
        <Button title="Disabled button" disabled onPress={() => {}} />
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
  buttonSpacer: { marginTop: spacing.lg },
  buttonColumn: { gap: spacing.sm },
});