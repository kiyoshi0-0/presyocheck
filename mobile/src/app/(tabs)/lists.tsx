// src/app/(tabs)/lists.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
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
  const { lists, createList, renameList, deleteList } = useGrocery();
  const [dialog, setDialog] = useState<DialogState>(null);

  function confirmDelete(list: GroceryList) {
    Alert.alert('Delete this list?', `"${list.name}" and all its items will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteList(list.id) },
    ]);
  }

  function handleConfirm(name: string) {
    if (dialog?.mode === 'create') createList(name);
    if (dialog?.mode === 'rename') renameList(dialog.list.id, name);
    setDialog(null);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Grocery Lists</Text>
        <Text style={styles.subtitle}>Plan your shopping and compare store totals.</Text>
        <Button title="+ New list" onPress={() => setDialog({ mode: 'create' })} />
      </View>

      <FlatList
        data={lists}
        keyExtractor={(l) => l.id}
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
  listContent: { padding: spacing.lg, paddingBottom: spacing.xxl },
  separator: { height: spacing.md },
  pressed: { opacity: 0.85 },
  listName: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  listMeta: { fontSize: fontSize.small, color: colors.textMuted, marginBottom: spacing.md },
  shopRow: { marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  actionCell: { flex: 1 },
});