// src/components/ui/card.tsx
import { StyleSheet, View, type ViewProps } from 'react-native';

import { useThemedStyles, type Theme } from '../../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    card: {
      backgroundColor: t.colors.surface,
      borderRadius: t.radius.lg,
      borderWidth: 1,
      borderColor: t.colors.border,
      padding: t.spacing.lg,
      ...t.shadows.card,
    },
  });

export function Card({ style, ...props }: ViewProps) {
  const styles = useThemedStyles(createStyles);
  return <View style={[styles.card, style]} {...props} />;
}