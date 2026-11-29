// src/app/edit-profile.tsx
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { AuthLayout } from '../components/auth-layout';
import { Button } from '../components/ui/button';
import { TextField } from '../components/ui/text-field';
import { colors, fontSize, spacing } from '../constants/design';
import { useAuth } from '../context/auth-context';
import { validateName } from '../lib/validation';

export default function EditProfileScreen() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [error, setError] = useState<string | undefined>();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  const unchanged = name.trim() === (user?.name ?? '');

  async function submit() {
    const nameError = validateName(name) ?? undefined;
    setError(nameError);
    setSaved(false);
    if (nameError) return;

    setBusy(true);
    const result = await updateProfile(name.trim());
    setBusy(false);
    if (result.ok) setSaved(true);
    else setError(result.message);
  }

  return (
    <AuthLayout
      title="Edit profile"
      subtitle="Update how your name appears in the app."
      showBack
      demoText="DEMO MODE: changes are kept in memory only and are lost when the app reloads."
    >
      <TextField
        label="Name"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setSaved(false);
        }}
        error={error}
        autoCapitalize="words"
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={submit}
      />

      <TextField label="Email" value={user?.email ?? ''} editable={false} />
      <Text style={styles.hint}>
        Your email is your sign-in address, so it can't be changed here.
      </Text>

      {saved && <Text style={styles.saved}>Profile saved ✓</Text>}

      <Button
        title={busy ? 'Saving…' : 'Save changes'}
        disabled={busy || unchanged}
        onPress={submit}
      />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  hint: { fontSize: fontSize.small, color: colors.textMuted, marginTop: -spacing.sm, marginBottom: spacing.lg },
  saved: { fontSize: fontSize.body, fontWeight: '700', color: colors.primaryDark, marginBottom: spacing.md },
});