import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';
import { Txt } from './txt';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: t.colors.surface,
      borderWidth: 1.5,
      borderColor: t.colors.border,
      borderRadius: t.radius.pill,
      paddingHorizontal: t.spacing.lg,
      marginTop: t.spacing.md,
    },
    icon: { marginRight: t.spacing.sm },
    input: { flex: 1, ...t.type.body, color: t.colors.text, paddingVertical: t.spacing.md },
  });

type Props = TextInputProps & { value: string; onChangeText: (text: string) => void };

export function SearchBox({ value, onChangeText, ...rest }: Props) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.box}>
      <Txt style={styles.icon}>🔍</Txt>
      <TextInput
        {...rest}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={t.colors.textMuted}
        selectionColor={t.colors.primary}
        keyboardAppearance={t.scheme}
        autoCorrect={false}
        returnKeyType="search"
      />
      {value.length > 0 && (
        <Pressable onPress={() => onChangeText('')} hitSlop={12} accessibilityLabel="Clear search">
          <Txt tone="textMuted">✕</Txt>
        </Pressable>
      )}
    </View>
  );
}