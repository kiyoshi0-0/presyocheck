// src/components/ui/name-dialog.tsx
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fontSize, radius, spacing } from '../../constants/design';
import { Button } from './button';
import { Chip } from './chip';

type Props = {
  visible: boolean;
  title: string;
  confirmLabel: string;
  initialValue?: string;
  suggestions?: string[];
  placeholder?: string;
  maxLength?: number;
  allowEmpty?: boolean;
  onCancel: () => void;
  onConfirm: (name: string) => void;
};

export function NameDialog({
  visible,
  title,
  confirmLabel,
  initialValue = '',
  suggestions = [],
  placeholder = 'List name',
  maxLength = 40,
  allowEmpty = false,
  onCancel,
  onConfirm,
}: Props) {
  const [text, setText] = useState(initialValue);
  const [error, setError] = useState('');

  // Each time the dialog opens, reset the text and clear any old error.
  useEffect(() => {
    if (visible) {
      setText(initialValue);
      setError('');
    }
  }, [visible, initialValue]);

  function submit() {
    const name = text.trim();
    if (!allowEmpty && name.length === 0) {
      setError('Please enter a name.');
      return;
    }
    onConfirm(name);
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable style={styles.dialog} onPress={() => {}}>
          <Text style={styles.title}>{title}</Text>

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={(t) => {
              setText(t);
              if (error) setError('');
            }}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            maxLength={maxLength}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={submit}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          {suggestions.length > 0 && (
            <View style={styles.suggestions}>
              {suggestions.map((s) => (
                <Chip key={s} label={s} onPress={() => setText(s)} />
              ))}
            </View>
          )}

          <View style={styles.buttons}>
            <View style={styles.buttonCell}>
              <Button title="Cancel" variant="soft" onPress={onCancel} />
            </View>
            <View style={styles.buttonCell}>
              <Button title={confirmLabel} onPress={submit} />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // A semi-transparent dark layer behind the dialog (this one-off color isn't in the theme).
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-start',
    paddingTop: 96,
    paddingHorizontal: spacing.lg,
  },
  dialog: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
  },
  title: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  input: {
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: fontSize.body,
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: fontSize.small, marginTop: spacing.xs },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  buttonCell: { flex: 1 },
});