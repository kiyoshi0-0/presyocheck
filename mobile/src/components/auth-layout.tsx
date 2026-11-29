// src/components/auth-layout.tsx
// Shared frame for form screens: scrolls, avoids the keyboard, shows an optional demo notice.
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, radius, spacing } from '../constants/design';

const DEFAULT_DEMO_TEXT =
  'DEMO MODE: no real accounts yet. Any valid email and password will work. Real sign-in arrives when we connect Supabase.';

type Props = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  demoText?: string | null; // null hides the notice
  children: ReactNode;
};

export function AuthLayout({
  title,
  subtitle,
  showBack = false,
  demoText = DEFAULT_DEMO_TEXT,
  children,
}: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView
        style={styles.screen}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
          paddingHorizontal: spacing.lg,
        }}
      >
        {showBack && (
          <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
            <Text style={styles.backText}>‹ Back</Text>
          </Pressable>
        )}

        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

        {demoText ? (
          <View style={styles.demo}>
            <Text style={styles.demoText}>{demoText}</Text>
          </View>
        ) : null}

        <View style={styles.content}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.md },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  demo: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.lg,
  },
  demoText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
  content: { marginTop: spacing.xl },
});