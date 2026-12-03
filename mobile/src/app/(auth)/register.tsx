import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { Notice } from '../../components/ui/notice';
import { TextField } from '../../components/ui/text-field';
import { Txt } from '../../components/ui/txt';
import { useAuth } from '../../context/auth-context';
import { validateConfirm, validateEmail, validateName, validatePassword } from '../../lib/validation';
import { useThemedStyles, type Theme } from '../../theme/theme';

type Errors = { name?: string; email?: string; password?: string; confirm?: string };

const createStyles = (t: Theme) =>
  StyleSheet.create({
    hint: { marginTop: -t.spacing.sm, marginBottom: t.spacing.lg },
    switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: t.spacing.xl },
  });

export default function RegisterScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const next: Errors = {
      name: validateName(name) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirm: validateConfirm(password, confirm) ?? undefined,
    };
    setErrors(next);
    setFormError('');
    if (next.name || next.email || next.password || next.confirm) return;

    setBusy(true);
    const cleaned = email.trim().toLowerCase();
    const result = await signUp(name.trim(), cleaned, password);
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    if (result.needsConfirmation) {
      router.replace({ pathname: '/check-email', params: { email: cleaned, kind: 'signup' } });
    }
    // If no confirmation is needed, the user is already signed in and the app switches by itself.
  }

  return (
    <AuthLayout title="Create your account ✨" subtitle="Save lists and track prices." showBack>
      {formError ? <Notice kind="error" style={{ marginBottom: 16 }}>{formError}</Notice> : null}

      <TextField label="Name" value={name} onChangeText={setName} error={errors.name} placeholder="Your name" autoCapitalize="words" autoComplete="name" maxLength={40} returnKeyType="next" />
      <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" returnKeyType="next" />
      <TextField label="Password" value={password} onChangeText={setPassword} error={errors.password} placeholder="At least 8 characters" isPassword autoCapitalize="none" autoComplete="new-password" returnKeyType="next" />
      <Txt variant="small" tone="textMuted" style={styles.hint}>
        Use at least 8 characters, with a letter and a number.
      </Txt>
      <TextField label="Confirm password" value={confirm} onChangeText={setConfirm} error={errors.confirm} placeholder="Re-enter your password" isPassword autoCapitalize="none" autoComplete="new-password" returnKeyType="done" onSubmitEditing={submit} />

      <Button title={busy ? 'Creating account…' : 'Create account'} disabled={busy} onPress={submit} />

      <View style={styles.switchRow}>
        <Txt variant="small" tone="textMuted">
          Already have an account?{' '}
        </Txt>
        <Pressable onPress={() => router.replace('/login')} hitSlop={8}>
          <Txt variant="smallBold" tone="primaryStrong">
            Log in
          </Txt>
        </Pressable>
      </View>
    </AuthLayout>
  );
}