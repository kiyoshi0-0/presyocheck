// src/components/ui/menu-row.tsx
// One row in a settings-style menu. Put several inside a <Card>.
import { StyleSheet, Text, View } from 'react-native';

import { useThemedStyles, type Theme } from '../../theme/theme';
import { PressableScale } from './pressable-scale';

type Props = {
  label: string;
  detail?: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
  showDivider?: boolean;
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: t.spacing.md },
    divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
    disabled: { opacity: 0.4 },
    main: { flex: 1 },
    label: { ...t.type.bodyBold, color: t.colors.text },
    danger: { color: t.colors.danger },
    detail: { ...t.type.small, color: t.colors.textMuted, marginTop: 2 },
    chevron: { ...t.type.title, color: t.colors.textMuted, marginLeft: t.spacing.sm },
  });

export function MenuRow({
  label,
  detail,
  onPress,
  danger = false,
  disabled = false,
  showDivider = true,
}: Props) {
  const styles = useThemedStyles(createStyles);

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.98}
      style={[styles.row, showDivider && styles.divider, disabled && styles.disabled]}
    >
      <View style={styles.main}>
        <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Text style={styles.chevron}>›</Text>
    </PressableScale>
  );
}