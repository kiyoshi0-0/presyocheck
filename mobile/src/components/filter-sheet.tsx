// src/components/filter-sheet.tsx
// A bottom sheet for choosing how Compare sorts and filters products.
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, radius, spacing } from '../constants/design';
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
import { Button } from './ui/button';
import { Chip } from './ui/chip';

type Props = {
  visible: boolean;
  sort: SortKey;
  filters: BrowseFilters;
  onApply: (sort: SortKey, filters: BrowseFilters) => void;
  onClose: () => void;
};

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
        <Text style={styles.switchLabel}>{label}</Text>
        <Text style={styles.switchDetail}>{detail}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.surface}
      />
    </View>
  );
}

export function FilterSheet({ visible, sort, filters, onApply, onClose }: Props) {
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}
          onPress={() => {}}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Sort & filter</Text>
            <Pressable
              onPress={() => {
                setDraftSort(DEFAULT_SORT);
                setDraft(DEFAULT_FILTERS);
              }}
              hitSlop={10}
            >
              <Text style={styles.reset}>Reset</Text>
            </Pressable>
          </View>

          <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.sectionLabel}>Sort by</Text>
            <View style={styles.chipRow}>
              {SORT_OPTIONS.map((key) => (
                <Chip
                  key={key}
                  label={sortLabels[key]}
                  selected={draftSort === key}
                  onPress={() => setDraftSort(key)}
                />
              ))}
            </View>
            {draftSort === 'cheapest' && draft.store !== 'any' && (
              <Text style={styles.hint}>Sorted by the {storeNames[draft.store]} price.</Text>
            )}

            <Text style={styles.sectionLabel}>Show products that</Text>
            <View style={styles.chipRow}>
              <Chip
                label="Any store"
                selected={draft.store === 'any'}
                onPress={() => setDraft({ ...draft, store: 'any' })}
              />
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
            <View style={styles.buttonCell}>
              <Button title="Cancel" variant="soft" onPress={onClose} />
            </View>
            <View style={styles.buttonCell}>
              <Button title="Show results" onPress={() => onApply(draftSort, draft)} />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.xl,
    maxHeight: '85%',
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: fontSize.heading, fontWeight: '800', color: colors.text },
  reset: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  scroll: { marginTop: spacing.md },
  sectionLabel: {
    fontSize: fontSize.small,
    fontWeight: '700',
    color: colors.textMuted,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  hint: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.sm },
  switches: { marginTop: spacing.lg, gap: spacing.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  switchText: { flex: 1 },
  switchLabel: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  switchDetail: { fontSize: fontSize.small, color: colors.textMuted },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  buttonCell: { flex: 1 },
});