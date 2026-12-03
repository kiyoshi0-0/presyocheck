import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '../components/ui/button';
import { Txt } from '../components/ui/txt';
import { useAuth } from '../context/auth-context';
import { useTheme, useThemedStyles, type Theme } from '../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    center: { flex: 1, backgroundColor: t.colors.background, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl },
    bubble: { width: 96, height: 96, borderRadius: 48, backgroundColor: t.colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: t.spacing.lg },
    buttons: { alignSelf: 'stretch', gap: t.spacing.sm, marginTop: t.spacing.xl },
  });

export default function AuthCallbackScreen() {
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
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

  const bubble = (emoji: string) => (
    <View style={styles.bubble}>
      <Txt style={{ fontSize: 46 }}>{emoji}</Txt>
    </View>
  );

  if ((!mine && !waited) || mine?.status === 'working') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={t.colors.primary} />
        <Txt tone="textMuted" style={{ marginTop: t.spacing.md }}>
          Confirming your email…
        </Txt>
      </View>
    );
  }

  if (mine?.status === 'ready') {
    return (
      <View style={styles.center}>
        {bubble('🎉')}
        <Txt variant="title">Email confirmed</Txt>
        <Txt tone="textMuted" style={{ textAlign: 'center', marginTop: t.spacing.md }}>
          Your account is ready and you're signed in.
        </Txt>
        <View style={styles.buttons}>
          <Button title="Continue to PresyoCheck" onPress={() => leave('/')} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.center}>
      {bubble('⚠️')}
      <Txt variant="title">Link problem</Txt>
      <Txt tone="textMuted" style={{ textAlign: 'center', marginTop: t.spacing.md }}>
        {mine?.message ?? 'This link is invalid or was already used. If you already confirmed your email, just log in.'}
      </Txt>
      <View style={styles.buttons}>
        <Button title={user ? 'Back to PresyoCheck' : 'Go to log in'} onPress={() => leave(user ? '/' : '/login')} />
      </View>
    </View>
  );
}