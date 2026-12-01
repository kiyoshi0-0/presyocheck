// src/app/reset-password.tsx
// Opened by the link in the password-reset email. Lets the user choose a new password.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AuthLayout } from '../components/auth-layout';
import { Button } from '../components/ui/button';
import { TextField } from '../components/ui/text-field';
import { colors, fontSize, radius, spacing } from '../constants/design';
import { useAuth } from '../context/auth-context';
import { validateConfirm, validatePassword } from '../lib/validation';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { user, link, setNewPassword, dismissLink } = useAuth();

  const [waited, setWaited] = useState(false); // gives a just-opened link a moment to arrive
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const mine = link?.kind === 'recovery' ? link : null;

  function leave() {
    dismissLink();
    router.replace(user ? '/' : '/welcome');
  }

  async function submit() {
    const found = {
      password: validatePassword(password) ?? undefined,
      confirm: validateConfirm(password, confirm) ?? undefined,
    };
    setErrors(found);
    setFormError('');
    if (found.password || found.confirm) return;

    setBusy(true);
    const result = await setNewPassword(password);
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setDone(true);
  }

  // 1. Finished
  if (done) {
    return (
      <View style={styles.center}>
        <Text style={styles.emoji}>✅</Text>
        <Text style={styles.title}>Password updated</Text>
        <Text style={styles.message}>
          Your new password is ready to use. Your account was signed out on other devices.
        </Text>
        <View style={styles.buttons}>
          <Button title="Continue to PresyoCheck" onPress={() => router.replace('/')} />
        </View>
      </View>
    );
  }

  // 2. Checking the link
  if ((!mine && !waited) || mine?.status === 'working') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.message}>Checking your reset link…</Text>
      </View>
    );
  }

  // 3. The link did not work
  if (!mine || mine.status === 'error') {
    return (
      <View style={styles.center}>
        <Text style={styles.emoji}>⚠️</Text>
        <Text style={styles.title}>Link problem</Text>
        <Text style={styles.message}>
          {mine?.message ??
            'This reset link is invalid or was already used. Please request a new one, and open it on this phone.'}
        </Text>
        <View style={styles.buttons}>
          {user ? (
            <Button title="Back to PresyoCheck" onPress={leave} />
          ) : (
            <>
              <Button
                title="Request a new link"
                onPress={() => {
                  dismissLink();
                  router.replace('/forgot-password');
                }}
              />
              <Button title="Back to start" variant="soft" onPress={leave} />
            </>
          )}
        </View>
      </View>
    );
  }

  // 4. The link worked: choose a new password
  return (
    <AuthLayout title="Choose a new password" subtitle="Pick a password you haven't used before.">
      {formError ? (
        <View style={styles.formError}>
          <Text style={styles.formErrorText}>{formError}</Text>
        </View>
      ) : null}

      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        placeholder="At least 8 characters"
        isPassword
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="next"
      />
      <TextField
        label="Confirm new password"
        value={confirm}
        onChangeText={setConfirm}
        error={errors.confirm}
        isPassword
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <Button title={busy ? 'Saving…' : 'Save new password'} disabled={busy} onPress={submit} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  emoji: { fontSize: 56, marginBottom: spacing.md },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text, textAlign: 'center' },
  message: {
    fontSize: fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  buttons: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.xl },
  formError: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  formErrorText: { fontSize: fontSize.small, fontWeight: '600', color: colors.danger },
});