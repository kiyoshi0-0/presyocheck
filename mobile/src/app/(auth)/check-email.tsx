// src/app/(auth)/check-email.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { colors, fontSize, radius, spacing } from '../../constants/design';

export default function CheckEmailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email?: string }>();

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <View style={styles.center}>
        <Text style={styles.emoji}>📬</Text>
        <Text style={styles.title}>Check your email</Text>
        <Text style={styles.message}>
          If an account exists for {email ?? 'that address'}, we've sent a link to reset your
          password. It may take a few minutes to arrive. Check your spam folder too.
        </Text>

        <View style={styles.demo}>
          <Text style={styles.demoText}>
            DEMO MODE: no email was actually sent. Real password reset arrives with Supabase.
          </Text>
        </View>
      </View>

      <Button title="Back to log in" onPress={() => router.replace('/login')} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 64, marginBottom: spacing.md },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  message: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  demo: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.xl,
  },
  demoText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
});