// src/components/app-gate.tsx
// While signed in, waits for the catalog, lists, and submissions to load. One loading screen,
// and if anything fails, one "Try again" screen.
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, spacing } from '../constants/design';
import { useAuth } from '../context/auth-context';
import { useCatalog } from '../context/catalog-context';
import { useGrocery } from '../context/grocery-context';
import { useSubmissions } from '../context/submissions-context';
import { Button } from './ui/button';

export function AppGate({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const catalog = useCatalog();
  const lists = useGrocery();
  const submissions = useSubmissions();

  if (!user) return <>{children}</>;

  const states = [catalog.status, lists.status, submissions.status];

  if (states.every((s) => s === 'ready')) return <>{children}</>;

  // Wait until everything has finished before deciding that something failed.
  if (states.includes('error') && !states.includes('loading')) {
    const message =
      catalog.status === 'error'
        ? catalog.errorMessage
        : 'Could not load your data. Check your internet connection and try again.';

    async function retry() {
      const jobs: Promise<unknown>[] = [];
      if (catalog.status === 'error') jobs.push(catalog.reload());
      if (lists.status === 'error') jobs.push(lists.reload());
      if (submissions.status === 'error') jobs.push(submissions.reload());
      await Promise.all(jobs);
    }

    return (
      <View style={styles.screen}>
        <Text style={styles.emoji}>📡</Text>
        <Text style={styles.title}>Couldn't load your data</Text>
        <Text style={styles.message}>{message}</Text>
        <View style={styles.button}>
          <Button title="Try again" onPress={retry} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.loading}>Loading…</Text>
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