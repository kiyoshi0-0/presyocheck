// src/components/ui/amount-dialog.tsx
// A pop-up with a number keyboard for entering the price actually paid.
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { parsePeso } from '../../lib/shopping';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';
import { Button } from './button';

type Props = {
  visible: boolean;
  title: string;
  hint?: string;
  initialValue: string;
  onCancel: () => void;
  onConfirm: (value: number | null) => void; // null = the user cleared the price
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: t.colors.overlay,
      justifyContent: 'flex-start',
      paddingTop: 96,
      paddingHorizontal: t.spacing.lg,
    },
    dialog: {
      backgroundColor: t.colors.surface,
      borderRadius: t.radius.lg,
      padding: t.spacing.xl,
      ...t.shadows.pop,
    },
    title: { ...t.type.heading, color: t.colors.text },
    hint: { ...t.type.small, color: t.colors.textMuted, marginTop: t.spacing.xs },
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: t.spacing.md,
      borderWidth: 1.5,
      borderColor: t.colors.border,
      borderRadius: t.radius.md,
      paddingHorizontal: t.spacing.md,
      backgroundColor: t.colors.background,
    },
    peso: { ...t.type.price, color: t.colors.textMuted, marginRight: t.spacing.sm },
    input: { flex: 1, ...t.type.price, color: t.colors.text, paddingVertical: t.spacing.md },
    error: { ...t.type.small, color: t.colors.danger, marginTop: t.spacing.xs },
    clearHint: { ...t.type.small, color: t.colors.textMuted, marginTop: t.spacing.sm },
    buttons: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.lg },
    buttonCell: { flex: 1 },
  });

export function AmountDialog({ visible, title, hint, initialValue, onCancel, onConfirm }: Props) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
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
              onChangeText={(next) => {
                setText(next);
                if (error) setError('');
              }}
              placeholder="0.00"
              placeholderTextColor={t.colors.textMuted}
              selectionColor={t.colors.primary}
              keyboardAppearance={t.scheme}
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