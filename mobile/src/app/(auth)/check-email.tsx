import { useLocalSearchParams, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { Notice } from '../../components/ui/notice';
import { Txt } from '../../components/ui/txt';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background, paddingHorizontal: t.spacing.lg },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    bubble: { width: 110, height: 110, borderRadius: 55, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: t.spacing.lg },
  });

export default function CheckEmailScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { email, kind } = useLocalSearchParams<{ email?: string; kind?: string }>();
  const isSignup = kind === 'signup';
  const address = email ?? 'that address';

  return (
    <View style={[styles.screen, { paddingTop: insets.top + t.spacing.xxl, paddingBottom: insets.bottom + t.spacing.xl }]}>
      <View style={styles.center}>
        <View style={styles.bubble}>
          <Txt style={{ fontSize: 54 }}>📬</Txt>
        </View>
        <Txt variant="title">Check your email</Txt>
        <Txt tone="textMuted" style={{ textAlign: 'center', marginTop: t.spacing.sm, paddingHorizontal: t.spacing.md }}>
          {isSignup
            ? `We've sent a confirmation link to ${address}. Tap it to activate your account.`
            : `If an account exists for ${address}, we've sent a link to choose a new password.`}{' '}
          It may take a few minutes to arrive. Check your spam folder too.
        </Txt>
        <Txt variant="smallBold" tone="primaryStrong" style={{ textAlign: 'center', marginTop: t.spacing.md }}>
          Open the link on this phone, the same one you're using now.
        </Txt>
        <Notice kind="warn" style={{ marginTop: t.spacing.xl }}>
          DEVELOPMENT NOTE: emails are only delivered to the project owner's address for now, and only a couple per hour.
        </Notice>
      </View>
      <Button title="Back to log in" onPress={() => router.replace('/login')} />
    </View>
  );
}