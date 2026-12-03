// src/components/ui/status-badge.tsx
// Shows how trustworthy a price is. These names match our database plan.
import { StyleSheet, Text, View } from 'react-native';

import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

export type PriceStatus = 'verified' | 'user_submitted' | 'outdated' | 'no_price';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.spacing.xs + 2,
      alignSelf: 'flex-start',
      paddingHorizontal: t.spacing.md,
      paddingVertical: t.spacing.xs,
      borderRadius: t.radius.pill,
    },
    dot: { width: 8, height: 8, borderRadius: 4 },
    text: { ...t.type.smallBold },
  });

export function StatusBadge({ status }: { status: PriceStatus }) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const c = t.colors;

  const looks: Record<PriceStatus, { label: string; color: string; background: string }> = {
    verified: { label: 'Verified', color: c.verified, background: c.verifiedSoft },
    user_submitted: { label: 'User-submitted', color: c.userSubmitted, background: c.userSubmittedSoft },
    outdated: { label: 'Outdated', color: c.outdated, background: c.outdatedSoft },
    no_price: { label: 'No price', color: c.noPrice, background: c.noPriceSoft },
  };
  const look = looks[status];

  return (
    <View style={[styles.badge, { backgroundColor: look.background }]}>
      <View style={[styles.dot, { backgroundColor: look.color }]} />
      <Text style={[styles.text, { color: look.color }]}>{look.label}</Text>
    </View>
  );
}