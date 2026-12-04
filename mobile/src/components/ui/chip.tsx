// src/components/ui/chip.tsx
import { StyleSheet, Text } from 'react-native';

import { useThemedStyles, type Theme } from '../../theme/theme';
import { PressableScale } from './pressable-scale';

type ChipProps = {
  label: string;
  emoji?: string;
  selected?: boolean;
  onPress: () => void;
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: t.spacing.xs + 2,
      minHeight: 40,
      backgroundColor: t.colors.surface,
      borderWidth: 1.5,
      borderColor: t.colors.border,
      borderRadius: t.radius.pill,
      paddingVertical: t.spacing.xs + 2,
      paddingHorizontal: t.spacing.md,
    },
    chipSelected: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
    // An explicit line height stops emoji and text from being clipped in half.
    emoji: { fontSize: 16, lineHeight: 22, includeFontPadding: false },
    label: { ...t.type.smallBold, lineHeight: 20, color: t.colors.text },
    labelSelected: { color: t.colors.onPrimary },
  });

export function Chip({ label, emoji, selected = false, onPress }: ChipProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <PressableScale
      onPress={onPress}
      haptic
      scaleTo={0.93}
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {emoji ? <Text style={styles.emoji}>{emoji}</Text> : null}
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </PressableScale>
  );
}