import { useRouter } from 'expo-router';
import { useState } from 'react';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { Notice } from '../../components/ui/notice';
import { TextField } from '../../components/ui/text-field';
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
      title="Forgot your password? 🔑"
      subtitle="Enter your email and we'll send you a link to choose a new one."
      showBack
      demoText="DEVELOPMENT NOTE: reset emails are only sent to the project owner's address, and only a couple per hour."
    >
      {formError ? <Notice kind="error" style={{ marginBottom: 16 }}>{formError}</Notice> : null}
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