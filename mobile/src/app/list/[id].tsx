// src/app/list/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductPicker } from '../../components/product-picker';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { EmptyState } from '../../components/ui/empty-state';
import { NameDialog } from '../../components/ui/name-dialog';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useCatalog } from '../../context/catalog-context';
import { useGrocery, type GroceryItem } from '../../context/grocery-context';

function CheckBox({ checked, onPress }: { checked: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      style={[styles.checkbox, checked && styles.checkboxChecked]}
    >
      {checked && <Text style={styles.checkmark}>✓</Text>}
    </Pressable>
  );
}

function QuantityStepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  return (
    <View style={styles.stepper}>
      <Pressable
        onPress={() => onChange(value - 1)}
        disabled={value <= 1}
        hitSlop={8}
        style={[styles.stepButton, value <= 1 && styles.stepDisabled]}
      >
        <Text style={styles.stepText}>−</Text>
      </Pressable>
      <Text style={styles.quantity}>{value}</Text>
      <Pressable onPress={() => onChange(value + 1)} hitSlop={8} style={styles.stepButton}>
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
}

export default function ListDetailsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lists, addItem, updateItem, removeItem } = useGrocery();
  const { getProduct } = useCatalog();
  const [showCustomDialog, setShowCustomDialog] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [noteItemId, setNoteItemId] = useState<string | null>(null);

  const list = lists.find((l) => l.id === id);

  const backButton = (
    <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
      <Text style={styles.backText}>‹ Back</Text>
    </Pressable>
  );

  if (!list) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.padded}>{backButton}</View>
        <EmptyState
          emoji="🤷"
          title="List not found"
          message="This list may have been deleted. Go back and choose another one."
        />
      </View>
    );
  }

  const total = list.items.length;
  const purchasedCount = list.items.filter((i) => i.purchased).length;
  const percent = total === 0 ? 0 : Math.round((purchasedCount / total) * 100);
  const noteItem = noteItemId ? list.items.find((i) => i.id === noteItemId) : undefined;

  function confirmRemove(item: GroceryItem, displayName: string) {
    Alert.alert('Remove item?', `Remove "${displayName}" from this list?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => removeItem(list!.id, item.id) },
    ]);
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
      <View style={styles.padded}>
        {backButton}
        <Text style={styles.title}>{list.name}</Text>

        <Text style={styles.progressText}>
          {total === 0 ? 'No items yet' : `${purchasedCount} of ${total} purchased`}
        </Text>
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>

        <View style={styles.addRow}>
          <View style={styles.addCell}>
            <Button title="+ Add product" onPress={() => setShowPicker(true)} />
          </View>
          <View style={styles.addCell}>
            <Button
              title="+ Custom item"
              variant="soft"
              onPress={() => setShowCustomDialog(true)}
            />
          </View>
        </View>

        <View style={styles.totalsRow}>
          <Button
            title="Compare store totals"
            disabled={total === 0}
            onPress={() =>
              router.push({ pathname: '/list-totals/[id]', params: { id: list.id } })
            }
          />
        </View>
      </View>

      <FlatList
        data={list.items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <EmptyState
            emoji="📝"
            title="This list is empty"
            message="Add products from the catalog, or type your own items."
          />
        }
        renderItem={({ item }) => {
          const product = item.productId ? getProduct(item.productId) : undefined;
          const displayName = product
            ? product.name
            : item.productId
              ? 'Unavailable product'
              : (item.customName ?? 'Unnamed item');
          const meta = product
            ? `${product.brand} · ${product.size}`
            : item.productId
              ? 'This product is no longer in the catalog'
              : 'Custom item · no store prices';

          return (
            <Card style={item.purchased && styles.cardDone}>
              <View style={styles.itemRow}>
                <CheckBox
                  checked={item.purchased}
                  onPress={() => updateItem(list.id, item.id, { purchased: !item.purchased })}
                />
                <View style={styles.itemMain}>
                  <Text style={[styles.itemName, item.purchased && styles.struck]}>
                    {displayName}
                  </Text>
                  <Text style={styles.itemMeta}>{meta}</Text>
                  {item.note ? <Text style={styles.note}>📝 {item.note}</Text> : null}
                </View>
                <QuantityStepper
                  value={item.quantity}
                  onChange={(q) => updateItem(list.id, item.id, { quantity: q })}
                />
              </View>
              <View style={styles.itemFooter}>
                <Pressable onPress={() => setNoteItemId(item.id)} hitSlop={8}>
                  <Text style={styles.noteAction}>{item.note ? 'Edit note' : 'Add note'}</Text>
                </Pressable>
                <Pressable onPress={() => confirmRemove(item, displayName)} hitSlop={8}>
                  <Text style={styles.remove}>Remove</Text>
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: spacing.lg },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.sm },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  progressText: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.xs },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.primary, borderRadius: radius.pill },
  addRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  addCell: { flex: 1 },
  totalsRow: { marginTop: spacing.sm },
  separator: { height: spacing.md },
  cardDone: { opacity: 0.6 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemMain: { flex: 1 },
  itemName: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  struck: { textDecorationLine: 'line-through', color: colors.textMuted },
  itemMeta: { fontSize: fontSize.small, color: colors.textMuted, marginTop: 2 },
  note: { fontSize: fontSize.small, color: colors.primaryDark, marginTop: spacing.xs },
  checkbox: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkmark: { color: colors.surface, fontWeight: '800', fontSize: fontSize.small },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepButton: {
    width: 32,
    height: 32,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDisabled: { opacity: 0.4 },
  stepText: { fontSize: fontSize.heading, fontWeight: '800', color: colors.primaryDark },
  quantity: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: fontSize.body,
    fontWeight: '700',
    color: colors.text,
  },
  itemFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  noteAction: { fontSize: fontSize.small, fontWeight: '700', color: colors.primary },
  remove: { fontSize: fontSize.small, fontWeight: '700', color: colors.danger },
});