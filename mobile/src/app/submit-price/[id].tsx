// src/app/submit-price/[id].tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { Chip } from '../../components/ui/chip';
import { EmptyState } from '../../components/ui/empty-state';
import { TextField } from '../../components/ui/text-field';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { useCatalog } from '../../context/catalog-context';
import { useSubmissions, type ObservedWhen } from '../../context/submissions-context';
import { ALL_STORES } from '../../lib/list-totals';
import { formatPeso, storeNames, type StoreId } from '../../lib/pricing';
import { parsePeso } from '../../lib/shopping';

const whenOptions: { id: ObservedWhen; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'this_week', label: 'Within the past week' },
];

export default function SubmitPriceScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { submitPrice } = useSubmissions();
  const { getProduct } = useCatalog();
  const product = getProduct(id);

  const [store, setStore] = useState<StoreId | null>(null);
  const [amountText, setAmountText] = useState('');
  const [when, setWhen] = useState<ObservedWhen>('today');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ store?: string; amount?: string }>({});
  const [formError, setFormError] = useState('');
  const [done, setDone] = useState(false);

  if (!product) {
    return (
      <AuthLayout title="Submit a price" showBack demoText={null}>
        <EmptyState
          emoji="🤷"
          title="Product not found"
          message="This product may have been removed. Go back and try another one."
        />
      </AuthLayout>
    );
  }

  const productId = product.id;
  const recorded = store ? product.prices.find((p) => p.store === store) : undefined;
  const recordedAmount = recorded?.amount ?? null;

  function send(chosenStore: StoreId, amount: number) {
    const result = submitPrice({
      productId,
      store: chosenStore,
      amount,
      observedWhen: when,
      note: note.trim(),
    });
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setDone(true);
  }

  function submit() {
    setFormError('');

    const storeError = store ? undefined : 'Choose the store where you saw this price.';

    const text = amountText.trim();
    const parsed = parsePeso(text);
    let amountError: string | undefined;
    if (text === '') amountError = 'Enter the price you saw.';
    else if (parsed === null) amountError = 'Enter an amount like 45 or 45.50.';
    else if (parsed <= 0) amountError = 'The price must be more than ₱0.';
    else if (parsed > 10000) amountError = 'That looks too high for a grocery item. Please check it.';

    setErrors({ store: storeError, amount: amountError });
    if (!store || amountError || parsed === null) return;

    const chosenStore = store;
    const amount = parsed;

    // Soft warning: a big jump from the recorded price is often a typing mistake.
    if (recordedAmount !== null && Math.abs(amount - recordedAmount) / recordedAmount > 0.5) {
      Alert.alert(
        'Please double-check',
        `${formatPeso(amount)} is very different from the recorded price of ${formatPeso(recordedAmount)}. Is it correct?`,
        [
          { text: 'Check again', style: 'cancel' },
          { text: 'Submit anyway', onPress: () => send(chosenStore, amount) },
        ],
      );
      return;
    }
    send(chosenStore, amount);
  }

  if (done) {
    return (
      <AuthLayout title="Thank you!" demoText={null}>
        <View style={styles.doneWrap}>
          <Text style={styles.doneEmoji}>🙌</Text>
          <Text style={styles.doneText}>
            Your price was sent for review. It will not appear in comparisons until an
            administrator verifies it.
          </Text>
          <View style={styles.doneButtons}>
            <Button title="View my submissions" onPress={() => router.replace('/my-submissions')} />
            <Button title="Done" variant="soft" onPress={() => router.back()} />
          </View>
        </View>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Submit a price"
      subtitle={`${product.name} · ${product.brand} · ${product.size}`}
      showBack
      demoText="DEMO MODE: submissions are kept in memory only. Saving them to the database and administrator review are built in later steps."
    >
      {formError ? (
        <View style={styles.formError}>
          <Text style={styles.formErrorText}>{formError}</Text>
        </View>
      ) : null}

      <Text style={styles.label}>Where did you see it?</Text>
      <View style={styles.chipRow}>
        {ALL_STORES.map((s) => (
          <Chip
            key={s}
            label={storeNames[s]}
            selected={store === s}
            onPress={() => {
              setStore(s);
              setErrors((e) => ({ ...e, store: undefined }));
            }}
          />
        ))}
      </View>
      {errors.store ? <Text style={styles.error}>{errors.store}</Text> : null}
      {store && (
        <Text style={styles.hint}>
          {recordedAmount !== null
            ? `Currently recorded at ${storeNames[store]}: ${formatPeso(recordedAmount)}`
            : `No price is recorded for this size at ${storeNames[store]} yet.`}
        </Text>
      )}

      <View style={styles.fieldGap}>
        <TextField
          label="Price you saw (₱)"
          value={amountText}
          onChangeText={setAmountText}
          error={errors.amount}
          placeholder="0.00"
          keyboardType="decimal-pad"
          maxLength={8}
        />
      </View>

      <Text style={styles.label}>When did you see it?</Text>
      <View style={styles.chipRow}>
        {whenOptions.map((o) => (
          <Chip key={o.id} label={o.label} selected={when === o.id} onPress={() => setWhen(o.id)} />
        ))}
      </View>

      <View style={styles.fieldGap}>
        <TextField
          label="Note (optional)"
          value={note}
          onChangeText={setNote}
          placeholder="e.g. branch name or promo"
          maxLength={100}
        />
        <Text style={styles.hint}>Don't include personal information.</Text>
      </View>

      <Button title="Submit price" onPress={submit} />
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  formError: {
    backgroundColor: colors.dangerLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  formErrorText: { fontSize: fontSize.small, fontWeight: '600', color: colors.danger },
  label: { fontSize: fontSize.small, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  error: { fontSize: fontSize.small, color: colors.danger, marginTop: spacing.xs },
  hint: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.sm },
  fieldGap: { marginTop: spacing.lg, marginBottom: spacing.sm },
  doneWrap: { alignItems: 'center' },
  doneEmoji: { fontSize: 64, marginBottom: spacing.md },
  doneText: { fontSize: fontSize.body, color: colors.textMuted, textAlign: 'center' },
  doneButtons: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.xl },
});