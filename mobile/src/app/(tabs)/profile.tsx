// src/app/(tabs)/profile.tsx
// Basic version: shows who is signed in and lets them log out. Full profile comes next step.
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useAuth } from '../../context/auth-context';

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();

  function confirmLogout() {
    Alert.alert('Log out?', 'Your demo lists will be cleared when you log out.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: signOut },
    ]);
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

      <Card style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name.charAt(0).toUpperCase() ?? '?'}</Text>
        </View>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.email}>{user?.email}</Text>
      </Card>

      <View style={styles.actions}>
        <Button title="Log out" variant="danger" onPress={confirmLogout} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary, marginBottom: spacing.lg },
  card: { alignItems: 'center' },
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
  actions: { marginTop: spacing.xl },
});