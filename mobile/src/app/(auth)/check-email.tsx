// src/app/(auth)/check-email.tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { colors, fontSize, radius, spacing } from '../../constants/design';

export default function CheckEmailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { email, kind } = useLocalSearchParams<{ email?: string; kind?: string }>();
  const isSignup = kind === 'signup';
  const address = email ?? 'that address';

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
          {isSignup
            ? `We've sent a confirmation link to ${address}. Open it to activate your account, then come back and log in.`
            : `If an account exists for ${address}, we've sent a link to reset your password.`}{' '}
          It may take a few minutes to arrive. Check your spam folder too.
        </Text>

        <View style={styles.note}>
          <Text style={styles.noteText}>
            DEVELOPMENT NOTE: emails are only delivered to the project owner's address for now. The
            page the link opens may look like an error. That is normal, and your account is still
            confirmed.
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
  note: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.xl,
  },
  noteText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
});