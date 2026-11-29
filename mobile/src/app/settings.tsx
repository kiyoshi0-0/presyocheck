// src/app/settings.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '../components/ui/card';
import { MenuRow } from '../components/ui/menu-row';
import { colors, fontSize, radius, spacing } from '../constants/design';
import { useAuth } from '../context/auth-context';
import { useGrocery } from '../context/grocery-context';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { deleteAccount } = useAuth();
  const { lists, deleteList } = useGrocery();
  const [notice, setNotice] = useState('');

  function confirmClearLists() {
    Alert.alert(
      'Clear all lists?',
      `This permanently removes all ${lists.length} of your grocery lists and their items.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear all',
          style: 'destructive',
          onPress: () => {
            lists.forEach((l) => deleteList(l.id));
            setNotice('All lists cleared.');
          },
        },
      ],
    );
  }

  function confirmDeleteAccount() {
    Alert.alert(
      'Delete your account?',
      'Your account and all your lists will be permanently deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            const result = await deleteAccount();
            if (!result.ok) Alert.alert('Could not delete account', result.message);
            // On success the app signs the user out and returns to the Welcome screen.
          },
        },
      ],
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.xxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title}>Settings</Text>

      <Text style={styles.groupLabel}>Your data</Text>
      <Card style={styles.menuCard}>
        <MenuRow
          label="Clear all my lists"
          detail={lists.length === 0 ? 'You have no lists' : `${lists.length} ${lists.length === 1 ? 'list' : 'lists'}`}
          disabled={lists.length === 0}
          showDivider={false}
          onPress={confirmClearLists}
        />
      </Card>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <Text style={styles.groupLabel}>Account</Text>
      <Card style={styles.menuCard}>
        <MenuRow
          label="Delete account"
          detail="Permanently remove your account and data"
          danger
          showDivider={false}
          onPress={confirmDeleteAccount}
        />
      </Card>

      <View style={styles.demo}>
        <Text style={styles.demoText}>
          DEMO MODE: deleting an account here only signs you out and clears the demo data. Real
          account deletion arrives with Supabase.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.md },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  groupLabel: {
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  menuCard: { paddingVertical: spacing.xs },
  notice: { fontSize: fontSize.small, fontWeight: '700', color: colors.primaryDark, marginTop: spacing.sm },
  demo: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.xl,
  },
  demoText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
});