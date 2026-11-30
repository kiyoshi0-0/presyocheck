// src/app/(tabs)/profile.tsx
import { useRouter } from 'expo-router';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { MenuRow } from '../../components/ui/menu-row';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useAuth } from '../../context/auth-context';
import { useSubmissions } from '../../context/submissions-context';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { submissions, pendingCount } = useSubmissions();

  function confirmLogout() {
    Alert.alert(
      'Log out?',
      'Your grocery lists are saved to your account. Price submissions are not saved yet and will be cleared.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log out', style: 'destructive', onPress: signOut },
      ],
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingBottom: spacing.xxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      <Text style={styles.title}>Profile</Text>

      <Card style={styles.userCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name.charAt(0).toUpperCase() ?? '?'}</Text>
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </Card>

      <Text style={styles.groupLabel}>Account</Text>
      <Card style={styles.menuCard}>
        <MenuRow
          label="Edit profile"
          detail="Change your name"
          showDivider={false}
          onPress={() => router.push('/edit-profile')}
        />
        <MenuRow label="Change password" onPress={() => router.push('/change-password')} />
      </Card>

      <Text style={styles.groupLabel}>Contributions</Text>
      <Card style={styles.menuCard}>
        <MenuRow
          label="My price submissions"
          detail={
            submissions.length === 0
              ? 'Help others by submitting prices you see'
              : `${submissions.length} total · ${pendingCount} pending`
          }
          showDivider={false}
          onPress={() => router.push('/my-submissions')}
        />
      </Card>

      <Text style={styles.groupLabel}>App</Text>
      <Card style={styles.menuCard}>
        <MenuRow
          label="Settings"
          detail="Manage your data and account"
          showDivider={false}
          onPress={() => router.push('/settings')}
        />
        <MenuRow label="About and privacy" onPress={() => router.push('/about')} />
      </Card>

      <View style={styles.logout}>
        <Button title="Log out" variant="danger" onPress={confirmLogout} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary, marginBottom: spacing.lg },
  userCard: { alignItems: 'center' },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarText: { fontSize: 32, fontWeight: '800', color: colors.primaryDark },
  name: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  email: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  groupLabel: {
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  menuCard: { paddingVertical: spacing.xs },
  logout: { marginTop: spacing.xl },
});