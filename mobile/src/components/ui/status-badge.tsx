// src/components/ui/status-badge.tsx
// Shows how trustworthy a price is. These names match our database plan.
import { StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '../../constants/design';

export type PriceStatus = 'verified' | 'user_submitted' | 'outdated' | 'no_price';

const config: Record<PriceStatus, { label: string; color: string; background: string }> = {
  verified: { label: 'Verified', color: colors.verified, background: colors.verifiedLight },
  user_submitted: {
    label: 'User-submitted',
    color: colors.userSubmitted,
    background: colors.userSubmittedLight,
  },
  outdated: { label: 'Outdated', color: colors.outdated, background: colors.outdatedLight },
  no_price: { label: 'No price', color: colors.noPrice, background: colors.noPriceLight },
};

export function StatusBadge({ status }: { status: PriceStatus }) {
  const { label, color, background } = config[status];
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  text: { fontSize: fontSize.small, fontWeight: '600' },
});