import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AuthLayout } from '../components/auth-layout';
import { Button } from '../components/ui/button';
import { Notice } from '../components/ui/notice';
import { TextField } from '../components/ui/text-field';
import { Txt } from '../components/ui/txt';
import { useAuth } from '../context/auth-context';
import { validateConfirm, validatePassword } from '../lib/validation';
import { useTheme, useThemedStyles, type Theme } from '../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    center: { flex: 1, backgroundColor: t.colors.background, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl },
    bubble: { width: 96, height: 96, borderRadius: 48, backgroundColor: t.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: t.spacing.lg },
    buttons: { alignSelf: 'stretch', gap: t.spacing.sm, marginTop: t.spacing.xl },
  });

export default function ResetPasswordScreen() {
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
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

  const bubble = (emoji: string) => (
    <View style={styles.bubble}>
      <Txt style={{ fontSize: 46 }}>{emoji}</Txt>
    </View>
  );

  if (done) {
    return (
      <View style={styles.center}>
        {bubble('✅')}
        <Txt variant="title">Password updated</Txt>
        <Txt tone="textMuted" style={{ textAlign: 'center', marginTop: t.spacing.md }}>
          Your new password is ready to use. Your account was signed out on other devices.
        </Txt>
        <View style={styles.buttons}>
          <Button title="Continue to PresyoCheck" onPress={() => router.replace('/')} />
        </View>
      </View>
    );
  }

  if ((!mine && !waited) || mine?.status === 'working') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={t.colors.primary} />
        <Txt tone="textMuted" style={{ marginTop: t.spacing.md }}>
          Checking your reset link…
        </Txt>
      </View>
    );
  }

  if (!mine || mine.status === 'error') {
    return (
      <View style={styles.center}>
        {bubble('⚠️')}
        <Txt variant="title">Link problem</Txt>
        <Txt tone="textMuted" style={{ textAlign: 'center', marginTop: t.spacing.md }}>
          {mine?.message ?? 'This reset link is invalid or was already used. Please request a new one, and open it on this phone.'}
        </Txt>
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

  return (
    <AuthLayout title="Choose a new password 🔐" subtitle="Pick a password you haven't used before.">
      {formError ? <Notice kind="error" style={{ marginBottom: 16 }}>{formError}</Notice> : null}
      <TextField label="New password" value={password} onChangeText={setPassword} error={errors.password} placeholder="At least 8 characters" isPassword autoCapitalize="none" autoComplete="new-password" returnKeyType="next" />
      <TextField label="Confirm new password" value={confirm} onChangeText={setConfirm} error={errors.confirm} isPassword autoCapitalize="none" autoComplete="new-password" returnKeyType="done" onSubmitEditing={submit} />
      <Button title={busy ? 'Saving…' : 'Save new password'} disabled={busy} onPress={submit} />
    </AuthLayout>
  );
}