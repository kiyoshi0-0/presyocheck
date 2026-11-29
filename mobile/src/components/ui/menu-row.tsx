// src/components/ui/menu-row.tsx
// One row in a settings-style menu. Put several inside a <Card>.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, spacing } from '../../constants/design';

type Props = {
  label: string;
  detail?: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
  showDivider?: boolean;
};

export function MenuRow({ label, detail, onPress, danger = false, disabled = false, showDivider = true }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        showDivider && styles.divider,
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <View style={styles.main}>
        <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.4 },
  main: { flex: 1 },
  label: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  danger: { color: colors.danger },
  detail: { fontSize: fontSize.small, color: colors.textMuted, marginTop: 2 },
  chevron: { fontSize: fontSize.title, color: colors.textMuted, marginLeft: spacing.sm },
});