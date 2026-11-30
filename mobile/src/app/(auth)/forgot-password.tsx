// src/app/(auth)/forgot-password.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useAuth } from '../../context/auth-context';
import { validateEmail } from '../../lib/validation';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const emailError = validateEmail(email) ?? undefined;
    setError(emailError);
    setFormError('');
    if (emailError) return;

    setBusy(true);
    const cleaned = email.trim().toLowerCase();
    const result = await requestPasswordReset(cleaned);
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.replace({ pathname: '/check-email', params: { email: cleaned, kind: 'reset' } });
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to reset it."
      showBack
      demoText="DEVELOPMENT NOTE: reset emails are only sent to the project owner's address, and finishing a reset inside the app is added in a later step."
    >
      {formError ? (
        <View style={styles.formError}>
          <Text style={styles.formErrorText}>{formError}</Text>
        </View>
      ) : null}

      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={error}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <Button title={busy ? 'Sending…' : 'Send reset link'} disabled={busy} onPress={submit} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  formError: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  formErrorText: { fontSize: fontSize.small, fontWeight: '600', color: colors.danger },
});