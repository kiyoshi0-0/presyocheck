import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { Notice } from '../../components/ui/notice';
import { TextField } from '../../components/ui/text-field';
import { Txt } from '../../components/ui/txt';
import { useAuth } from '../../context/auth-context';
import { validateEmail } from '../../lib/validation';
import { useThemedStyles, type Theme } from '../../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    forgot: { alignSelf: 'flex-end', marginBottom: t.spacing.lg },
    switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: t.spacing.xl },
  });

export default function LoginScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const emailError = validateEmail(email) ?? undefined;
    const passwordError = password.length === 0 ? 'Enter your password.' : undefined;
    setErrors({ email: emailError, password: passwordError });
    setFormError('');
    if (emailError || passwordError) return;

    setBusy(true);
    const result = await signIn(email.trim().toLowerCase(), password);
    setBusy(false);
    if (!result.ok) setFormError(result.message);
  }

  return (
    <AuthLayout title="Welcome back 👋" subtitle="Log in to see your lists and prices." showBack>
      {formError ? <Notice kind="error" style={{ marginBottom: 16 }}>{formError}</Notice> : null}

      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        returnKeyType="next"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        placeholder="Your password"
        isPassword
        autoCapitalize="none"
        autoComplete="password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <Pressable onPress={() => router.push('/forgot-password')} hitSlop={8} style={styles.forgot}>
        <Txt variant="smallBold" tone="primaryStrong">
          Forgot password?
        </Txt>
      </Pressable>

      <Button title={busy ? 'Logging in…' : 'Log in'} disabled={busy} onPress={submit} />

      <View style={styles.switchRow}>
        <Txt variant="small" tone="textMuted">
          Don't have an account?{' '}
        </Txt>
        <Pressable onPress={() => router.replace('/register')} hitSlop={8}>
          <Txt variant="smallBold" tone="primaryStrong">
            Register
          </Txt>
        </Pressable>
      </View>
    </AuthLayout>
  );
}