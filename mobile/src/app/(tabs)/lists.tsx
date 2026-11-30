// src/app/(tabs)/lists.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { EmptyState } from '../../components/ui/empty-state';
import { NameDialog } from '../../components/ui/name-dialog';
import { colors, fontSize, spacing } from '../../constants/design';
import { useGrocery, type GroceryList } from '../../context/grocery-context';

const suggestions = ['Weekly Grocery', 'Monthly Essentials', 'Household Supplies'];

type DialogState = { mode: 'create' } | { mode: 'rename'; list: GroceryList } | null;

export default function ListsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { lists, status, refreshing, reload, refresh, createList, renameList, deleteList } =
    useGrocery();
  const [dialog, setDialog] = useState<DialogState>(null);

  function confirmDelete(list: GroceryList) {
    Alert.alert('Delete this list?', `"${list.name}" and all its items will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteList(list.id) },
    ]);
  }

  function handleConfirm(name: string) {
    if (dialog?.mode === 'create') void createList(name);
    if (dialog?.mode === 'rename') renameList(dialog.list.id, name);
    setDialog(null);
  }

  async function onRefresh() {
    const ok = await refresh();
    if (!ok) Alert.alert('Could not refresh', 'Check your internet connection and try again.');
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Grocery Lists</Text>
        <Text style={styles.subtitle}>Plan your shopping and compare store totals.</Text>
        <Button
          title="+ New list"
          disabled={status !== 'ready'}
          onPress={() => setDialog({ mode: 'create' })}
        />
      </View>

      {status === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.centerText}>Loading your lists…</Text>
        </View>
      ) : status === 'error' ? (
        <View style={styles.center}>
          <Text style={styles.errorEmoji}>📡</Text>
          <Text style={styles.errorTitle}>Couldn't load your lists</Text>
          <Text style={styles.centerText}>Check your internet connection and try again.</Text>
          <View style={styles.retry}>
            <Button title="Try again" onPress={reload} />
          </View>
        </View>
      ) : (
        <FlatList
          data={lists}
          keyExtractor={(l) => l.id}
          refreshing={refreshing}
          onRefresh={onRefresh}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <EmptyState
              emoji="🛒"
              title="No lists yet"
              message="Create your first list, like Weekly Grocery, to start planning."
            />
          }
          renderItem={({ item }) => {
            const purchased = item.items.filter((i) => i.purchased).length;
            return (
              <Pressable
                onPress={() => router.push({ pathname: '/list/[id]', params: { id: item.id } })}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Card>
                  <Text style={styles.listName}>{item.name}</Text>
                  <Text style={styles.listMeta}>
                    {item.items.length === 0
                      ? 'No items yet · tap to open'
                      : `${item.items.length} ${item.items.length === 1 ? 'item' : 'items'} · ${purchased} purchased`}
                  </Text>

                  <View style={styles.shopRow}>
                    <Button
                      title="🛒 Start shopping"
                      disabled={item.items.length === 0}
                      onPress={() =>
                        router.push({ pathname: '/shop/[id]', params: { id: item.id } })
                      }
                    />
                  </View>

                  <View style={styles.actions}>
                    <View style={styles.actionCell}>
                      <Button
                        title="Rename"
                        variant="soft"
                        onPress={() => setDialog({ mode: 'rename', list: item })}
                      />
                    </View>
                    <View style={styles.actionCell}>
                      <Button title="Delete" variant="danger" onPress={() => confirmDelete(item)} />
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          }}
        />
      )}

      <NameDialog
        visible={dialog !== null}
        title={dialog?.mode === 'rename' ? 'Rename list' : 'New list'}
        confirmLabel={dialog?.mode === 'rename' ? 'Save' : 'Create'}
        initialValue={dialog?.mode === 'rename' ? dialog.list.name : ''}
        suggestions={dialog?.mode === 'create' ? suggestions : []}
        onCancel={() => setDialog(null)}
        onConfirm={handleConfirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.sm },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  centerText: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.md, textAlign: 'center' },
  errorEmoji: { fontSize: 56, marginBottom: spacing.sm },
  errorTitle: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  retry: { alignSelf: 'stretch', marginTop: spacing.xl },
  listContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  separator: { height: spacing.md },
  pressed: { opacity: 0.85 },
  listName: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  listMeta: { fontSize: fontSize.small, color: colors.textMuted, marginBottom: spacing.md },
  shopRow: { marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  actionCell: { flex: 1 },
});