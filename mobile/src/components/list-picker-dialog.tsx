import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { GroceryList } from '../context/grocery-context';
import { useThemedStyles, type Theme } from '../theme/theme';
import { Button } from './ui/button';
import { PressableScale } from './ui/pressable-scale';
import { Txt } from './ui/txt';

type Props = {
  visible: boolean;
  lists: GroceryList[];
  onCancel: () => void;
  onPick: (list: GroceryList) => void;
  onGoToLists: () => void;
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: t.colors.overlay, justifyContent: 'center', paddingHorizontal: t.spacing.lg },
    dialog: { backgroundColor: t.colors.surface, borderRadius: t.radius.lg, padding: t.spacing.xl, ...t.shadows.pop },
    scroll: { maxHeight: 280, marginTop: t.spacing.md },
    row: {
      paddingVertical: t.spacing.md,
      paddingHorizontal: t.spacing.md,
      borderRadius: t.radius.md,
      borderWidth: 1.5,
      borderColor: t.colors.border,
      marginBottom: t.spacing.sm,
      backgroundColor: t.colors.background,
    },
    empty: { marginTop: t.spacing.md, gap: t.spacing.md },
    cancel: { marginTop: t.spacing.md },
  });

export function ListPickerDialog({ visible, lists, onCancel, onPick, onGoToLists }: Props) {
  const styles = useThemedStyles(createStyles);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.dialog} onPress={() => {}}>
          <Txt variant="heading">Add to which list?</Txt>

          {lists.length === 0 ? (
            <View style={styles.empty}>
              <Txt tone="textMuted">You don't have any lists yet. Create one on the Lists tab first.</Txt>
              <Button title="Go to Lists" onPress={onGoToLists} />
            </View>
          ) : (
            <ScrollView style={styles.scroll}>
              {lists.map((l) => (
                <PressableScale key={l.id} onPress={() => onPick(l)} scaleTo={0.98} style={styles.row}>
                  <Txt variant="bodyBold">{l.name}</Txt>
                  <Txt variant="small" tone="textMuted">
                    {l.items.length} {l.items.length === 1 ? 'item' : 'items'}
                  </Txt>
                </PressableScale>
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