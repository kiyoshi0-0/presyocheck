// src/components/ui/button.tsx
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, radius, spacing } from '../../constants/design';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'soft' | 'danger';
  disabled?: boolean;
};

export function Button({ title, onPress, variant = 'primary', disabled = false }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant].container,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Text style={[styles.text, variantStyles[variant].text]}>{title}</Text>
    </Pressable>
  );
}

const variantStyles = {
  primary: {
    container: { backgroundColor: colors.primary },
    text: { color: colors.surface },
  },
  soft: {
    container: { backgroundColor: colors.primaryLight },
    text: { color: colors.primaryDark },
  },
  danger: {
    container: { backgroundColor: colors.dangerLight },
    text: { color: colors.danger },
  },
};

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
  disabled: { opacity: 0.5 },
  text: { fontSize: fontSize.body, fontWeight: '700' },
});