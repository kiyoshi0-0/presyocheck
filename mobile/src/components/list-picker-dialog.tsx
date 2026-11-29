// src/components/list-picker-dialog.tsx
// Pop-up used on the Product Details screen to choose which list receives a product.
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '../constants/design';
import type { GroceryList } from '../context/grocery-context';
import { Button } from './ui/button';

type Props = {
  visible: boolean;
  lists: GroceryList[];
  onCancel: () => void;
  onPick: (list: GroceryList) => void;
  onGoToLists: () => void;
};

export function ListPickerDialog({ visible, lists, onCancel, onPick, onGoToLists }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.dialog} onPress={() => {}}>
          <Text style={styles.title}>Add to which list?</Text>

          {lists.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                You don't have any lists yet. Create one on the Lists tab first.
              </Text>
              <Button title="Go to Lists" onPress={onGoToLists} />
            </View>
          ) : (
            <ScrollView style={styles.scroll}>
              {lists.map((l) => (
                <Pressable
                  key={l.id}
                  onPress={() => onPick(l)}
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                >
                  <Text style={styles.rowName}>{l.name}</Text>
                  <Text style={styles.rowMeta}>
                    {l.items.length} {l.items.length === 1 ? 'item' : 'items'}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          )}

          <View style={styles.cancel}>
            <Button title="Cancel" variant="soft" onPress={onCancel} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  scroll: { maxHeight: 280, marginTop: spacing.md },
  row: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  rowPressed: { backgroundColor: colors.primaryLight },
  rowName: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  rowMeta: { fontSize: fontSize.small, color: colors.textMuted },
  empty: { marginTop: spacing.md, gap: spacing.md },
  emptyText: { fontSize: fontSize.body, color: colors.textMuted },
  cancel: { marginTop: spacing.md },
});