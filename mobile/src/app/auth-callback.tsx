// src/app/auth-callback.tsx
// Opened by the link in the "confirm your email" message.
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Button } from '../components/ui/button';
import { colors, fontSize, spacing } from '../constants/design';
import { useAuth } from '../context/auth-context';

export default function AuthCallbackScreen() {
  const router = useRouter();
  const { user, link, dismissLink } = useAuth();
  const [waited, setWaited] = useState(false); // gives a just-opened link a moment to arrive

  useEffect(() => {
    const timer = setTimeout(() => setWaited(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  const mine = link?.kind === 'confirm' ? link : null;

  function leave(target: '/' | '/login') {
    dismissLink();
    router.replace(target);
  }

  if ((!mine && !waited) || mine?.status === 'working') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.message}>Confirming your email…</Text>
      </View>
    );
  }

  if (mine?.status === 'ready') {
    return (
      <View style={styles.center}>
        <Text style={styles.emoji}>🎉</Text>
        <Text style={styles.title}>Email confirmed</Text>
        <Text style={styles.message}>Your account is ready and you're signed in.</Text>
        <View style={styles.buttons}>
          <Button title="Continue to PresyoCheck" onPress={() => leave('/')} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.center}>
      <Text style={styles.emoji}>⚠️</Text>
      <Text style={styles.title}>Link problem</Text>
      <Text style={styles.message}>
        {mine?.message ??
          'This link is invalid or was already used. If you already confirmed your email, just log in.'}
      </Text>
      <View style={styles.buttons}>
        <Button
          title={user ? 'Back to PresyoCheck' : 'Go to log in'}
          onPress={() => leave(user ? '/' : '/login')}
        />
      </View>
    </View>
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
});