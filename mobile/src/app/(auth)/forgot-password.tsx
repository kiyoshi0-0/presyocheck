// src/app/(auth)/forgot-password.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { useAuth } from '../../context/auth-context';
import { validateEmail } from '../../lib/validation';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    const emailError = validateEmail(email) ?? undefined;
    setError(emailError);
    if (emailError) return;

    setBusy(true);
    const cleaned = email.trim().toLowerCase();
    await requestPasswordReset(cleaned);
    setBusy(false);
    router.replace({ pathname: '/check-email', params: { email: cleaned } });
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to reset it."
      showBack
    >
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