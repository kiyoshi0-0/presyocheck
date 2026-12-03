// src/components/ui/text-field.tsx
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

type Props = TextInputProps & {
  label: string;
  error?: string;
  isPassword?: boolean; // hides the text and adds a Show/Hide button
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    wrap: { marginBottom: t.spacing.lg },
    label: { ...t.type.label, color: t.colors.text, marginBottom: t.spacing.xs + 2 },
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: t.colors.surface,
      borderWidth: 1.5,
      borderColor: t.colors.border,
      borderRadius: t.radius.md,
      paddingHorizontal: t.spacing.md,
    },
    boxFocused: { borderColor: t.colors.primary },
    boxError: { borderColor: t.colors.danger },
    boxDisabled: { opacity: 0.65, backgroundColor: t.colors.surfaceAlt },
    input: {
      flex: 1,
      ...t.type.body,
      color: t.colors.text,
      paddingVertical: t.spacing.md,
    },
    toggle: { ...t.type.smallBold, color: t.colors.primaryStrong, paddingLeft: t.spacing.sm },
    error: { ...t.type.small, color: t.colors.danger, marginTop: t.spacing.xs },
  });

export function TextField({ label, error, isPassword = false, onFocus, onBlur, ...inputProps }: Props) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.box,
          focused && styles.boxFocused,
          error ? styles.boxError : null,
          inputProps.editable === false && styles.boxDisabled,
        ]}
      >
        <TextInput
          {...inputProps}
          style={styles.input}
          placeholderTextColor={t.colors.textMuted}
          selectionColor={t.colors.primary}
          keyboardAppearance={t.scheme}
          secureTextEntry={isPassword && hidden}
          autoCorrect={false}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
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