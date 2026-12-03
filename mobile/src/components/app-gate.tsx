// src/components/app-gate.tsx
// While signed in, waits for the catalog, lists, and submissions to load. One loading screen,
// and if anything fails, one "Try again" screen.
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../context/auth-context';
import { useCatalog } from '../context/catalog-context';
import { useGrocery } from '../context/grocery-context';
import { useSubmissions } from '../context/submissions-context';
import { useTheme, useThemedStyles, type Theme } from '../theme/theme';
import { Button } from './ui/button';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: t.colors.background,
      alignItems: 'center',
      justifyContent: 'center',
      padding: t.spacing.xl,
    },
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
    message: { ...t.type.body, color: t.colors.textMuted, textAlign: 'center', marginTop: t.spacing.sm },
    button: { alignSelf: 'stretch', marginTop: t.spacing.xl },
    loading: { ...t.type.bodyBold, color: t.colors.textMuted, marginTop: t.spacing.md },
  });

export function AppGate({ children }: { children: ReactNode }) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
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
        <View style={styles.bubble}>
          <Text style={styles.emoji}>📡</Text>
        </View>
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
      <ActivityIndicator size="large" color={t.colors.primary} />
      <Text style={styles.loading}>Loading…</Text>
    </View>
  );
}