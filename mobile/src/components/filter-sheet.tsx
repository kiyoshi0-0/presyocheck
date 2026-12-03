import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DEFAULT_FILTERS,
  DEFAULT_SORT,
  SORT_OPTIONS,
  sortLabels,
  type BrowseFilters,
  type SortKey,
} from '../lib/browse';
import { ALL_STORES } from '../lib/list-totals';
import { storeNames } from '../lib/pricing';
import { useTheme, useThemedStyles, type Theme } from '../theme/theme';
import { Button } from './ui/button';
import { Chip } from './ui/chip';
import { Txt } from './ui/txt';

type Props = {
  visible: boolean;
  sort: SortKey;
  filters: BrowseFilters;
  onApply: (sort: SortKey, filters: BrowseFilters) => void;
  onClose: () => void;
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: t.colors.overlay, justifyContent: 'flex-end' },
    sheet: {
      backgroundColor: t.colors.surface,
      borderTopLeftRadius: t.radius.lg,
      borderTopRightRadius: t.radius.lg,
      padding: t.spacing.xl,
      maxHeight: '85%',
    },
    grab: {
      alignSelf: 'center',
      width: 44,
      height: 5,
      borderRadius: 3,
      backgroundColor: t.colors.border,
      marginBottom: t.spacing.md,
    },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    scroll: { marginTop: t.spacing.md },
    label: { marginTop: t.spacing.lg, marginBottom: t.spacing.sm },
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
    switches: { marginTop: t.spacing.lg, gap: t.spacing.md },
    switchRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
    switchText: { flex: 1 },
    buttons: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.lg },
    cell: { flex: 1 },
  });

export function FilterSheet({ visible, sort, filters, onApply, onClose }: Props) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();
  const [draftSort, setDraftSort] = useState<SortKey>(sort);
  const [draft, setDraft] = useState<BrowseFilters>(filters);

  // Each time the sheet opens, start from the current choices.
  useEffect(() => {
    if (visible) {
      setDraftSort(sort);
      setDraft(filters);
    }
  }, [visible, sort, filters]);

  function SwitchRow({
    label,
    detail,
    value,
    onChange,
  }: {
    label: string;
    detail: string;
    value: boolean;
    onChange: (next: boolean) => void;
  }) {
    return (
      <View style={styles.switchRow}>
        <View style={styles.switchText}>
          <Txt variant="bodyBold">{label}</Txt>
          <Txt variant="small" tone="textMuted">
            {detail}
          </Txt>
        </View>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: t.colors.border, true: t.colors.primary }}
          thumbColor={t.colors.surface}
        />
      </View>
    );
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={[styles.sheet, { paddingBottom: insets.bottom + t.spacing.lg }]} onPress={() => {}}>
          <View style={styles.grab} />
          <View style={styles.header}>
            <Txt variant="title">Sort & filter</Txt>
            <Pressable
              onPress={() => {
                setDraftSort(DEFAULT_SORT);
                setDraft(DEFAULT_FILTERS);
              }}
              hitSlop={10}
            >
              <Txt variant="bodyBold" tone="primaryStrong">
                Reset
              </Txt>
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Txt variant="label" tone="textMuted" style={styles.label}>
              SORT BY
            </Txt>
            <View style={styles.chips}>
              {SORT_OPTIONS.map((key) => (
                <Chip key={key} label={sortLabels[key]} selected={draftSort === key} onPress={() => setDraftSort(key)} />
              ))}
            </View>
            {draftSort === 'cheapest' && draft.store !== 'any' && (
              <Txt variant="small" tone="textMuted" style={{ marginTop: t.spacing.sm }}>
                Sorted by the {storeNames[draft.store]} price.
              </Txt>
            )}

            <Txt variant="label" tone="textMuted" style={styles.label}>
              SHOW PRODUCTS THAT
            </Txt>
            <View style={styles.chips}>
              <Chip label="Any store" selected={draft.store === 'any'} onPress={() => setDraft({ ...draft, store: 'any' })} />
              {ALL_STORES.map((s) => (
                <Chip
                  key={s}
                  label={`${storeNames[s]} sells`}
                  selected={draft.store === s}
                  onPress={() => setDraft({ ...draft, store: s })}
                />
              ))}
            </View>

            <View style={styles.switches}>
              <SwitchRow
                label="Priced at all 3 stores"
                detail="Easiest to compare fairly"
                value={draft.allStores}
                onChange={(v) => setDraft({ ...draft, allStores: v })}
              />
              <SwitchRow
                label="Hide outdated prices"
                detail="Hides products with any price older than 30 days"
                value={draft.hideOutdated}
                onChange={(v) => setDraft({ ...draft, hideOutdated: v })}
              />
            </View>
          </ScrollView>

          <View style={styles.buttons}>
            <View style={styles.cell}>
              <Button title="Cancel" variant="soft" onPress={onClose} />
            </View>
            <View style={styles.cell}>
              <Button title="Show results" onPress={() => onApply(draftSort, draft)} />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}