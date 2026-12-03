// src/components/ui/empty-state.tsx
import { StyleSheet, Text, View } from 'react-native';

import { useThemedStyles, type Theme } from '../../theme/theme';
import { Button } from './button';

type Props = {
  emoji: string;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    wrap: { alignItems: 'center', paddingVertical: t.spacing.xxl, paddingHorizontal: t.spacing.xl },
    bubble: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: t.colors.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: t.spacing.lg,
    },
    emoji: { fontSize: 46 },
    title: { ...t.type.heading, color: t.colors.text, textAlign: 'center' },
    message: {
      ...t.type.body,
      color: t.colors.textMuted,
      textAlign: 'center',
      marginTop: t.spacing.sm,
    },
    action: { alignSelf: 'stretch', marginTop: t.spacing.lg },
  });

export function EmptyState({ emoji, title, message, actionLabel, onAction }: Props) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.wrap}>
      <View style={styles.bubble}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button title={actionLabel} variant="soft" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}