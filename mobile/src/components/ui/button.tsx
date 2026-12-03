// src/components/ui/button.tsx
import { StyleSheet, Text } from 'react-native';

import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';
import { PressableScale } from './pressable-scale';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'accent' | 'danger';
  disabled?: boolean;
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    base: {
      minHeight: 52,
      borderRadius: t.radius.md,
      paddingHorizontal: t.spacing.lg,
      paddingVertical: t.spacing.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    disabled: { opacity: 0.5 },
    text: { ...t.type.bodyBold, fontFamily: t.fonts.bodyHeavy, textAlign: 'center' },
  });

export function Button({ title, onPress, variant = 'primary', disabled = false }: ButtonProps) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const c = t.colors;

  const look = {
    primary: { bg: c.primary, fg: c.onPrimary, lifted: true },
    soft: { bg: c.primarySoft, fg: c.primaryStrong, lifted: false },
    accent: { bg: c.accent, fg: c.onAccent, lifted: true },
    danger: { bg: c.dangerSoft, fg: c.danger, lifted: false },
  }[variant];

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      haptic
      accessibilityState={{ disabled }}
      style={[
        styles.base,
        { backgroundColor: look.bg },
        look.lifted && !disabled && t.shadows.card,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.text, { color: look.fg }]}>{title}</Text>
    </PressableScale>
  );
}