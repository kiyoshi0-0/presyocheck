import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '../components/ui/back-button';
import { Card } from '../components/ui/card';
import { Chip } from '../components/ui/chip';
import { MenuRow } from '../components/ui/menu-row';
import { Txt } from '../components/ui/txt';
import { useAuth } from '../context/auth-context';
import { useGrocery } from '../context/grocery-context';
import { useTheme, useThemePreference, useThemedStyles, type Preference, type Theme } from '../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    group: { marginTop: t.spacing.xl, marginBottom: t.spacing.sm },
    menu: { paddingVertical: t.spacing.xs },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm, marginTop: t.spacing.md },
  });

const appearance: { id: Preference; label: string; emoji: string }[] = [
  { id: 'system', label: 'Follow phone', emoji: '📱' },
  { id: 'light', label: 'Light', emoji: '☀️' },
  { id: 'dark', label: 'Dark', emoji: '🌙' },
];

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { preference, setPreference } = useThemePreference();
  const { deleteAccount } = useAuth();
  const { lists, deleteList } = useGrocery();
  const [notice, setNotice] = useState('');

  function confirmClearLists() {
    Alert.alert('Clear all lists?', `This permanently removes all ${lists.length} of your grocery lists and their items.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear all',
        style: 'destructive',
        onPress: () => {
          lists.forEach((l) => deleteList(l.id));
          setNotice('All lists cleared.');
        },
      },
    ]);
  }

  function confirmDeleteAccount() {
    Alert.alert('Delete your account?', 'Your account and all your lists will be permanently deleted. This cannot be undone.', [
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
    ]);
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + t.spacing.lg, paddingBottom: insets.bottom + t.spacing.xxl, paddingHorizontal: t.spacing.lg }}
    >
      <BackButton />
      <Txt variant="title">Settings</Txt>

      <Txt variant="label" tone="textMuted" style={styles.group}>
        APPEARANCE
      </Txt>
      <Card>
        <Txt variant="bodyBold">Theme</Txt>
        <Txt variant="small" tone="textMuted">
          Choose light, dark, or match your phone's setting.
        </Txt>
        <View style={styles.chips}>
          {appearance.map((a) => (
            <Chip key={a.id} label={a.label} emoji={a.emoji} selected={preference === a.id} onPress={() => setPreference(a.id)} />
          ))}
        </View>
      </Card>

      <Txt variant="label" tone="textMuted" style={styles.group}>
        YOUR DATA
      </Txt>
      <Card style={styles.menu}>
        <MenuRow
          label="Clear all my lists"
          detail={lists.length === 0 ? 'You have no lists' : `${lists.length} ${lists.length === 1 ? 'list' : 'lists'}`}
          disabled={lists.length === 0}
          showDivider={false}
          onPress={confirmClearLists}
        />
      </Card>
      {notice ? (
        <Txt variant="smallBold" tone="primaryStrong" style={{ marginTop: t.spacing.sm }}>
          {notice}
        </Txt>
      ) : null}

      <Txt variant="label" tone="textMuted" style={styles.group}>
        ACCOUNT
      </Txt>
      <Card style={styles.menu}>
        <MenuRow label="Delete account" detail="Permanently remove your account and data" danger showDivider={false} onPress={confirmDeleteAccount} />
      </Card>
    </ScrollView>
  );
}