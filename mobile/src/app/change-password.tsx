// src/app/change-password.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { AuthLayout } from '../components/auth-layout';
import { Button } from '../components/ui/button';
import { TextField } from '../components/ui/text-field';
import { colors, fontSize, radius, spacing } from '../constants/design';
import { useAuth } from '../context/auth-context';
import { validateConfirm, validatePassword } from '../lib/validation';

type Errors = { current?: string; next?: string; confirm?: string };

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { changePassword } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const found: Errors = {
      current: current.length === 0 ? 'Enter your current password.' : undefined,
      next:
        validatePassword(next) ??
        (next === current && current.length > 0
          ? 'Your new password must be different from the current one.'
          : undefined),
      confirm: validateConfirm(next, confirm) ?? undefined,
    };
    setErrors(found);
    setFormError('');
    if (found.current || found.next || found.confirm) return;

    setBusy(true);
    const result = await changePassword(current, next);
    setBusy(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    Alert.alert('Password changed', 'Your password has been updated.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  }

  return (
    <AuthLayout
      title="Change password"
      subtitle="Choose a new password for your account."
      showBack
      demoText="DEMO MODE: no password is stored or changed. To see the error state, enter wrongpass1 as your current password."
    >
      {formError ? (
        <View style={styles.formError}>
          <Text style={styles.formErrorText}>{formError}</Text>
        </View>
      ) : null}

      <TextField
        label="Current password"
        value={current}
        onChangeText={setCurrent}
        error={errors.current}
        isPassword
        autoCapitalize="none"
        autoComplete="current-password"
        returnKeyType="next"
      />
      <TextField
        label="New password"
        value={next}
        onChangeText={setNext}
        error={errors.next}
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

      <Button title={busy ? 'Updating…' : 'Update password'} disabled={busy} onPress={submit} />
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