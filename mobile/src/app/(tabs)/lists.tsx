import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { EmptyState } from '../../components/ui/empty-state';
import { NameDialog } from '../../components/ui/name-dialog';
import { PressableScale } from '../../components/ui/pressable-scale';
import { ProgressBar } from '../../components/ui/progress-bar';
import { Txt } from '../../components/ui/txt';
import { useGrocery, type GroceryList } from '../../context/grocery-context';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

const suggestions = ['Weekly Grocery', 'Monthly Essentials', 'Household Supplies'];

type DialogState = { mode: 'create' } | { mode: 'rename'; list: GroceryList } | null;

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    header: { paddingHorizontal: t.spacing.lg, gap: t.spacing.sm },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl },
    list: { padding: t.spacing.lg, paddingBottom: t.spacing.xxl },
    sep: { height: t.spacing.md },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, marginBottom: t.spacing.md },
    bubble: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: t.colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actions: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.md },
    cell: { flex: 1 },
  });

export default function ListsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { lists, status, refreshing, reload, refresh, createList, renameList, deleteList } = useGrocery();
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
    <View style={[styles.screen, { paddingTop: insets.top + t.spacing.lg }]}>
      <View style={styles.header}>
        <Txt variant="title" tone="primaryStrong">
          Grocery Lists
        </Txt>
        <Txt tone="textMuted" style={{ marginBottom: t.spacing.sm }}>
          Plan your shopping and compare store totals.
        </Txt>
        <Button title="+ New list" variant="accent" disabled={status !== 'ready'} onPress={() => setDialog({ mode: 'create' })} />
      </View>

      {status === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={t.colors.primary} />
          <Txt tone="textMuted" style={{ marginTop: t.spacing.md }}>
            Loading your lists…
          </Txt>
        </View>
      ) : status === 'error' ? (
        <View style={styles.center}>
          <EmptyState emoji="📡" title="Couldn't load your lists" message="Check your internet connection and try again." actionLabel="Try again" onAction={reload} />
        </View>
      ) : (
        <FlatList
          data={lists}
          keyExtractor={(l) => l.id}
          refreshing={refreshing}
          onRefresh={onRefresh}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.sep} />}
          ListEmptyComponent={
            <EmptyState emoji="🛒" title="No lists yet" message="Create your first list, like Weekly Grocery, to start planning." />
          }
          renderItem={({ item }) => {
            const purchased = item.items.filter((i) => i.purchased).length;
            const total = item.items.length;
            return (
              <PressableScale
                scaleTo={0.985}
                onPress={() => router.push({ pathname: '/list/[id]', params: { id: item.id } })}
                accessibilityLabel={`${item.name}. Open list`}
              >
                <Card>
                  <View style={styles.titleRow}>
                    <View style={styles.bubble}>
                      <Txt style={{ fontSize: 24 }}>🛒</Txt>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Txt variant="heading">{item.name}</Txt>
                      <Txt variant="small" tone="textMuted">
                        {total === 0 ? 'No items yet · tap to open' : `${total} ${total === 1 ? 'item' : 'items'} · ${purchased} purchased`}
                      </Txt>
                    </View>
                  </View>
                  {total > 0 && <ProgressBar progress={purchased / total} height={8} />}

                  <View style={{ marginTop: t.spacing.md }}>
                    <Button
                      title="🛒 Start shopping"
                      disabled={total === 0}
                      onPress={() => router.push({ pathname: '/shop/[id]', params: { id: item.id } })}
                    />
                  </View>
                  <View style={styles.actions}>
                    <View style={styles.cell}>
                      <Button title="Rename" variant="soft" onPress={() => setDialog({ mode: 'rename', list: item })} />
                    </View>
                    <View style={styles.cell}>
                      <Button title="Delete" variant="danger" onPress={() => confirmDelete(item)} />
                    </View>
                  </View>
                </Card>
              </PressableScale>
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