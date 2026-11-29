// src/components/ui/amount-dialog.tsx
// A pop-up with a number keyboard for entering the price actually paid.
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '../../constants/design';
import { parsePeso } from '../../lib/shopping';
import { Button } from './button';

type Props = {
  visible: boolean;
  title: string;
  hint?: string;
  initialValue: string;
  onCancel: () => void;
  onConfirm: (value: number | null) => void; // null = the user cleared the price
};

export function AmountDialog({ visible, title, hint, initialValue, onCancel, onConfirm }: Props) {
  const [text, setText] = useState(initialValue);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setText(initialValue);
      setError('');
    }
  }, [visible, initialValue]);

  function submit() {
    const trimmed = text.trim();
    if (trimmed === '') {
      onConfirm(null);
      return;
    }
    const value = parsePeso(trimmed);
    if (value === null) {
      setError('Enter an amount like 45 or 45.50.');
      return;
    }
    onConfirm(value);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.dialog} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}

          <View style={styles.inputRow}>
            <Text style={styles.peso}>₱</Text>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={(t) => {
                setText(t);
                if (error) setError('');
              }}
              placeholder="0.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              maxLength={10}
              autoFocus
              onSubmitEditing={submit}
            />
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Text style={styles.clearHint}>Leave empty and tap Save to clear the price.</Text>

          <View style={styles.buttons}>
            <View style={styles.buttonCell}>
              <Button title="Cancel" variant="soft" onPress={onCancel} />
            </View>
            <View style={styles.buttonCell}>
              <Button title="Save" onPress={submit} />
            </View>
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
    justifyContent: 'flex-start',
    paddingTop: 96,
    paddingHorizontal: spacing.lg,
  },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  hint: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.xs },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  peso: { fontSize: fontSize.price, fontWeight: '700', color: colors.textMuted, marginRight: spacing.sm },
  input: { flex: 1, fontSize: fontSize.price, color: colors.text, paddingVertical: spacing.md },
  error: { color: colors.danger, fontSize: fontSize.small, marginTop: spacing.xs },
  clearHint: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.sm },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  buttonCell: { flex: 1 },
});