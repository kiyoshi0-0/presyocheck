// src/components/error-screen.tsx
// Shown instead of a blank screen when something unexpected goes wrong.
// It brings its own theme, because it can appear when the rest of the app is broken.
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { AppThemeProvider, useThemedStyles, type Theme } from '../theme/theme';
import { Button } from './ui/button';

type Props = { error: Error; onRetry: () => void };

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
    title: { ...t.type.title, color: t.colors.text, textAlign: 'center' },
    message: { ...t.type.body, color: t.colors.textMuted, textAlign: 'center', marginTop: t.spacing.sm },
    devBox: {
      maxHeight: 160,
      alignSelf: 'stretch',
      backgroundColor: t.colors.outdatedSoft,
      borderRadius: t.radius.sm,
      padding: t.spacing.sm,
      marginTop: t.spacing.lg,
    },
    devTitle: { ...t.type.smallBold, color: t.colors.outdated },
    devText: { ...t.type.small, color: t.colors.text, marginTop: t.spacing.xs },
    button: { alignSelf: 'stretch', marginTop: t.spacing.xl },
  });

function ErrorBody({ error, onRetry }: Props) {
  const styles = useThemedStyles(createStyles);

  return (
    <View style={styles.screen}>
      <View style={styles.bubble}>
        <Text style={styles.emoji}>😵</Text>
      </View>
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

export function ErrorScreen(props: Props) {
  return (
    <AppThemeProvider>
      <ErrorBody {...props} />
    </AppThemeProvider>
  );
}