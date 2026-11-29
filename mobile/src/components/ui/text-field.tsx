// src/components/ui/text-field.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, fontSize, radius, spacing } from '../../constants/design';

type Props = TextInputProps & {
  label: string;
  error?: string;
  isPassword?: boolean; // hides the text and adds a Show/Hide button
};

export function TextField({ label, error, isPassword = false, ...inputProps }: Props) {
  const [hidden, setHidden] = useState(true);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, error ? styles.boxError : null]}>
        <TextInput
          {...inputProps}
          style={styles.input}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && hidden}
          autoCorrect={false}
        />
        {isPassword && (
          <Pressable onPress={() => setHidden(!hidden)} hitSlop={10}>
            <Text style={styles.toggle}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        )}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.lg },
  label: { fontSize: fontSize.small, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  boxError: { borderColor: colors.danger },
  input: { flex: 1, fontSize: fontSize.body, color: colors.text, paddingVertical: spacing.md },
  toggle: { fontSize: fontSize.small, fontWeight: '700', color: colors.primary, paddingLeft: spacing.sm },
  error: { fontSize: fontSize.small, color: colors.danger, marginTop: spacing.xs },
});