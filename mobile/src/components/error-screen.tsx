// src/components/error-screen.tsx
// Shown instead of a blank screen when something unexpected goes wrong.
// It avoids hooks and providers on purpose, so it works even when the app is badly broken.
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '../constants/design';
import { Button } from './ui/button';

type Props = { error: Error; onRetry: () => void };

export function ErrorScreen({ error, onRetry }: Props) {
  return (
    <View style={styles.screen}>
      <Text style={styles.emoji}>😵</Text>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.message}>
        Sorry about that. Your saved lists and account are safe. Please try again.
      </Text>

      {__DEV__ ? (
        <ScrollView style={styles.devBox}>
          <Text style={styles.devTitle}>DEVELOPER DETAIL (not shown to users)</Text>
          <Text style={styles.devText}>{error.message}</Text>
        </ScrollView>
      ) : null}

      <View style={styles.button}>
        <Button title="Try again" onPress={onRetry} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emoji: { fontSize: 56, marginBottom: spacing.md },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text, textAlign: 'center' },
  message: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  devBox: {
    maxHeight: 160,
    alignSelf: 'stretch',
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.lg,
  },
  devTitle: { fontSize: fontSize.small, fontWeight: '700', color: colors.outdated },
  devText: { fontSize: fontSize.small, color: colors.text, marginTop: spacing.xs },
  button: { alignSelf: 'stretch', marginTop: spacing.xl },
});