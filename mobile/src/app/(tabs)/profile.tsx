import { useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { MenuRow } from '../../components/ui/menu-row';
import { Txt } from '../../components/ui/txt';
import { useAuth } from '../../context/auth-context';
import { useSubmissions } from '../../context/submissions-context';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    hero: {
      backgroundColor: t.colors.primary,
      borderBottomLeftRadius: 36,
      borderBottomRightRadius: 36,
      alignItems: 'center',
      paddingHorizontal: t.spacing.lg,
      paddingBottom: t.spacing.xl,
      overflow: 'hidden',
    },
    blob: { position: 'absolute', right: -40, top: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: t.colors.accent, opacity: 0.35 },
    avatar: {
      width: 84,
      height: 84,
      borderRadius: 42,
      backgroundColor: t.colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: t.spacing.sm,
      ...t.shadows.pop,
    },
    body: { paddingHorizontal: t.spacing.lg },
    group: { marginTop: t.spacing.xl, marginBottom: t.spacing.sm },
    menu: { paddingVertical: t.spacing.xs },
  });

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { user, signOut } = useAuth();
  const { submissions, pendingCount } = useSubmissions();

  function confirmLogout() {
    Alert.alert('Log out?', 'Your lists and price submissions are saved to your account.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: signOut },
    ]);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingBottom: t.spacing.xxl }}>
      <View style={[styles.hero, { paddingTop: insets.top + t.spacing.lg }]}>
        <View style={styles.blob} />
        <View style={styles.avatar}>
          <Txt variant="hero" tone="onAccent">
            {user?.name.charAt(0).toUpperCase() ?? '?'}
          </Txt>
        </View>
        <Txt variant="title" tone="onPrimary">
          {user?.name}
        </Txt>
        <Txt tone="onPrimary" style={{ opacity: 0.85 }}>
          {user?.email}
        </Txt>
      </View>

      <View style={styles.body}>
        <Txt variant="label" tone="textMuted" style={styles.group}>
          ACCOUNT
        </Txt>
        <Card style={styles.menu}>
          <MenuRow label="Edit profile" detail="Change your name" showDivider={false} onPress={() => router.push('/edit-profile')} />
          <MenuRow label="Change password" onPress={() => router.push('/change-password')} />
        </Card>

        <Txt variant="label" tone="textMuted" style={styles.group}>
          CONTRIBUTIONS
        </Txt>
        <Card style={styles.menu}>
          <MenuRow
            label="My price submissions"
            detail={submissions.length === 0 ? 'Help others by submitting prices you see' : `${submissions.length} total · ${pendingCount} pending`}
            showDivider={false}
            onPress={() => router.push('/my-submissions')}
          />
        </Card>

        <Txt variant="label" tone="textMuted" style={styles.group}>
          APP
        </Txt>
        <Card style={styles.menu}>
          <MenuRow label="Settings" detail="Appearance, your data, and your account" showDivider={false} onPress={() => router.push('/settings')} />
          <MenuRow label="About and privacy" onPress={() => router.push('/about')} />
        </Card>

        <View style={{ marginTop: t.spacing.xl }}>
          <Button title="Log out" variant="danger" onPress={confirmLogout} />
        </View>
      </View>
    </ScrollView>
  );
}