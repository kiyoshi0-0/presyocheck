import { useState } from 'react';

import { AuthLayout } from '../components/auth-layout';
import { Button } from '../components/ui/button';
import { TextField } from '../components/ui/text-field';
import { Txt } from '../components/ui/txt';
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
    <AuthLayout title="Edit profile" subtitle="Update how your name appears in the app." showBack>
      <TextField
        label="Name"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setSaved(false);
        }}
        error={error}
        autoCapitalize="words"
        maxLength={40}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <TextField label="Email" value={user?.email ?? ''} editable={false} />
      <Txt variant="small" tone="textMuted" style={{ marginTop: -8, marginBottom: 16 }}>
        Your email is your sign-in address, so it can't be changed here.
      </Txt>
      {saved && (
        <Txt variant="bodyBold" tone="primaryStrong" style={{ marginBottom: 12 }}>
          Profile saved ✓
        </Txt>
      )}
      <Button title={busy ? 'Saving…' : 'Save changes'} disabled={busy || unchanged} onPress={submit} />
    </AuthLayout>
  );
}