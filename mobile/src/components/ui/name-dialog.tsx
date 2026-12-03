// src/components/ui/name-dialog.tsx
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';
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
    input: {
      marginTop: t.spacing.md,
      borderWidth: 1.5,
      borderColor: t.colors.border,
      borderRadius: t.radius.md,
      paddingHorizontal: t.spacing.md,
      paddingVertical: t.spacing.md,
      ...t.type.body,
      color: t.colors.text,
      backgroundColor: t.colors.background,
    },
    error: { ...t.type.small, color: t.colors.danger, marginTop: t.spacing.xs },
    suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm, marginTop: t.spacing.md },
    buttons: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.lg },
    buttonCell: { flex: 1 },
  });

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
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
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
            onChangeText={(next) => {
              setText(next);
              if (error) setError('');
            }}
            placeholder={placeholder}
            placeholderTextColor={t.colors.textMuted}
            selectionColor={t.colors.primary}
            keyboardAppearance={t.scheme}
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