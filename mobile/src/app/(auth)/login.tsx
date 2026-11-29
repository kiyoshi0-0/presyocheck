// src/app/(auth)/login.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { TextField } from '../../components/ui/text-field';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useAuth } from '../../context/auth-context';
import { validateEmail } from '../../lib/validation';

export default function LoginScreen() {
  const router = useRouter();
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
    <AuthLayout title="Welcome back" subtitle="Log in to see your lists and prices." showBack>
      {formError ? (
        <View style={styles.formError}>
          <Text style={styles.formErrorText}>{formError}</Text>
        </View>
      ) : null}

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
        <Text style={styles.link}>Forgot password?</Text>
      </Pressable>

      <Button title={busy ? 'Logging in…' : 'Log in'} disabled={busy} onPress={submit} />

      <View style={styles.switchRow}>
        <Text style={styles.switchText}>Don't have an account? </Text>
        <Pressable onPress={() => router.replace('/register')} hitSlop={8}>
          <Text style={styles.link}>Register</Text>
        </Pressable>
      </View>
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
  forgot: { alignSelf: 'flex-end', marginBottom: spacing.lg },
  link: { fontSize: fontSize.small, fontWeight: '700', color: colors.primary },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: spacing.xl },
  switchText: { fontSize: fontSize.small, color: colors.textMuted },
});