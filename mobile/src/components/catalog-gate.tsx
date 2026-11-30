// src/components/catalog-gate.tsx
// While signed in, shows a loading screen (or an error with "Try again") until the catalog is ready.
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, spacing } from '../constants/design';
import { useAuth } from '../context/auth-context';
import { useCatalog } from '../context/catalog-context';
import { Button } from './ui/button';

export function CatalogGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { status, errorMessage, reload } = useCatalog();

  if (!user || status === 'ready') return <>{children}</>;

  if (status === 'error') {
    return (
      <View style={styles.screen}>
        <Text style={styles.emoji}>📡</Text>
        <Text style={styles.title}>Couldn't load prices</Text>
        <Text style={styles.message}>{errorMessage}</Text>
        <View style={styles.button}>
          <Button title="Try again" onPress={reload} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loading}>Loading prices…</Text>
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
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  message: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  button: { alignSelf: 'stretch', marginTop: spacing.xl },
  loading: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.md },
});