import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductPicker } from '../../components/product-picker';
import { BackButton } from '../../components/ui/back-button';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { EmptyState } from '../../components/ui/empty-state';
import { NameDialog } from '../../components/ui/name-dialog';
import { PressableScale } from '../../components/ui/pressable-scale';
import { ProgressBar } from '../../components/ui/progress-bar';
import { Txt } from '../../components/ui/txt';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery, type GroceryItem } from '../../context/grocery-context';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    padded: { paddingHorizontal: t.spacing.lg },
    addRow: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.lg },
    cell: { flex: 1 },
    sep: { height: t.spacing.md },
    done: { opacity: 0.6 },
    itemRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
    itemMain: { flex: 1 },
    check: {
      width: 30,
      height: 30,
      borderRadius: 15,
      borderWidth: 2,
      borderColor: t.colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checked: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
    step: {
      width: 34,
      height: 34,
      borderRadius: 17,
      backgroundColor: t.colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    footer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: t.spacing.md },
  });

function CheckBox({ checked, onPress }: { checked: boolean; onPress: () => void }) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      onPress={onPress}
      haptic
      hitSlop={10}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={[styles.check, checked && styles.checked]}
    >
      {checked && (
        <Txt variant="smallBold" style={{ color: t.colors.onPrimary }}>
          ✓
        </Txt>
      )}
    </PressableScale>
  );
}

function QuantityStepper({ value, onChange }: { value: number; onChange: (next: number) => void }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.stepper}>
      <PressableScale
        onPress={() => onChange(value - 1)}
        disabled={value <= 1}
        hitSlop={8}
        accessibilityLabel="Decrease quantity"
        style={[styles.step, value <= 1 && { opacity: 0.4 }]}
      >
        <Txt variant="heading" tone="primaryStrong">
          −
        </Txt>
      </PressableScale>
      <Txt variant="bodyBold" style={{ minWidth: 24, textAlign: 'center' }}>
        {value}
      </Txt>
      <PressableScale onPress={() => onChange(value + 1)} hitSlop={8} accessibilityLabel="Increase quantity" style={styles.step}>
        <Txt variant="heading" tone="primaryStrong">
          +
        </Txt>
      </PressableScale>
    </View>
  );
}

export default function ListDetailsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lists, addItem, updateItem, removeItem } = useGrocery();
  const { getProduct } = useCatalog();
  const [showCustomDialog, setShowCustomDialog] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [noteItemId, setNoteItemId] = useState<string | null>(null);

  const list = lists.find((l) => l.id === id);

  if (!list) {
    return (
      <View style={[styles.screen, styles.padded, { paddingTop: insets.top + t.spacing.lg }]}>
        <BackButton />
        <EmptyState emoji="🤷" title="List not found" message="This list may have been deleted. Go back and choose another one." />
      </View>
    );
  }

  const total = list.items.length;
  const purchasedCount = list.items.filter((i) => i.purchased).length;
  const noteItem = noteItemId ? list.items.find((i) => i.id === noteItemId) : undefined;

  function confirmRemove(item: GroceryItem, displayName: string) {
    Alert.alert('Remove item?', `Remove "${displayName}" from this list?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeItem(list!.id, item.id) },
    ]);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + t.spacing.lg }]}>
      <View style={styles.padded}>
        <BackButton />
        <Txt variant="title">{list.name}</Txt>
        <Txt variant="small" tone="textMuted" style={{ marginTop: 2, marginBottom: t.spacing.sm }}>
          {total === 0 ? 'No items yet' : `${purchasedCount} of ${total} purchased`}
        </Txt>
        <ProgressBar progress={total === 0 ? 0 : purchasedCount / total} />

        <View style={styles.addRow}>
          <View style={styles.cell}>
            <Button title="+ Add product" onPress={() => setShowPicker(true)} />
          </View>
          <View style={styles.cell}>
            <Button title="+ Custom item" variant="soft" onPress={() => setShowCustomDialog(true)} />
          </View>
        </View>
        <View style={{ marginTop: t.spacing.sm }}>
          <Button
            title="Compare store totals"
            variant="accent"
            disabled={total === 0}
            onPress={() => router.push({ pathname: '/list-totals/[id]', params: { id: list.id } })}
          />
        </View>
      </View>

      <FlatList
        data={list.items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: t.spacing.lg, paddingBottom: insets.bottom + t.spacing.xxl }}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={<EmptyState emoji="📝" title="This list is empty" message="Add products from the catalog, or type your own items." />}
        renderItem={({ item }) => {
          const product = item.productId ? getProduct(item.productId) : undefined;
          const displayName = product ? product.name : item.productId ? 'Unavailable product' : (item.customName ?? 'Unnamed item');
          const meta = product
            ? `${product.brand} · ${product.size}`
            : item.productId
              ? 'This product is no longer in the catalog'
              : 'Custom item · no store prices';

          return (
            <Card style={item.purchased && styles.done}>
              <View style={styles.itemRow}>
                <CheckBox checked={item.purchased} onPress={() => updateItem(list.id, item.id, { purchased: !item.purchased })} />
                <View style={styles.itemMain}>
                  <Txt variant="bodyBold" tone={item.purchased ? 'textMuted' : 'text'} style={item.purchased && { textDecorationLine: 'line-through' }}>
                    {displayName}
                  </Txt>
                  <Txt variant="small" tone="textMuted">
                    {meta}
                  </Txt>
                  {item.note ? (
                    <Txt variant="small" tone="primaryStrong" style={{ marginTop: 4 }}>
                      📝 {item.note}
                    </Txt>
                  ) : null}
                </View>
                <QuantityStepper value={item.quantity} onChange={(q) => updateItem(list.id, item.id, { quantity: q })} />
              </View>
              <View style={styles.footer}>
                <Pressable onPress={() => setNoteItemId(item.id)} hitSlop={8}>
                  <Txt variant="smallBold" tone="primaryStrong">
                    {item.note ? 'Edit note' : 'Add note'}
                  </Txt>
                </Pressable>
                <Pressable onPress={() => confirmRemove(item, displayName)} hitSlop={8}>
                  <Txt variant="smallBold" tone="danger">
                    Remove
                  </Txt>
                </Pressable>
              </View>
            </Card>
          );
        }}
      />

      <NameDialog
        visible={showCustomDialog}
        title="Add custom item"
        confirmLabel="Add"
        placeholder="Item name"
        onCancel={() => setShowCustomDialog(false)}
        onConfirm={(name) => {
          addItem(list.id, { customName: name });
          setShowCustomDialog(false);
        }}
      />

      <NameDialog
        visible={noteItemId !== null}
        title="Item note"
        confirmLabel="Save"
        placeholder="e.g. low sugar, 2 packs"
        initialValue={noteItem?.note ?? ''}
        maxLength={100}
        allowEmpty
        onCancel={() => setNoteItemId(null)}
        onConfirm={(text) => {
          if (noteItemId) updateItem(list.id, noteItemId, { note: text });
          setNoteItemId(null);
        }}
      />

      <ProductPicker visible={showPicker} listId={list.id} onClose={() => setShowPicker(false)} />
    </View>
  );
}