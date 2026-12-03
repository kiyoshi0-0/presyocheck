import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AuthLayout } from '../../components/auth-layout';
import { Button } from '../../components/ui/button';
import { Chip } from '../../components/ui/chip';
import { EmptyState } from '../../components/ui/empty-state';
import { Notice } from '../../components/ui/notice';
import { TextField } from '../../components/ui/text-field';
import { Txt } from '../../components/ui/txt';
import { useCatalog } from '../../context/catalog-context';
import { useSubmissions, type ObservedWhen } from '../../context/submissions-context';
import { ALL_STORES } from '../../lib/list-totals';
import { formatPeso, storeNames, type StoreId } from '../../lib/pricing';
import { parsePeso } from '../../lib/shopping';
import { useThemedStyles, type Theme } from '../../theme/theme';

const whenOptions: { id: ObservedWhen; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'this_week', label: 'Within the past week' },
];

const createStyles = (t: Theme) =>
  StyleSheet.create({
    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
    gap: { marginTop: t.spacing.lg, marginBottom: t.spacing.sm },
    done: { alignItems: 'center' },
    doneButtons: { alignSelf: 'stretch', gap: t.spacing.sm, marginTop: t.spacing.xl },
  });

export default function SubmitPriceScreen() {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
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
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (!product) {
    return (
      <AuthLayout title="Submit a price" showBack>
        <EmptyState emoji="🤷" title="Product not found" message="This product may have been removed. Go back and try another one." />
      </AuthLayout>
    );
  }

  const productId = product.id;
  const recorded = store ? product.prices.find((p) => p.store === store) : undefined;
  const recordedAmount = recorded?.amount ?? null;

  async function send(chosenStore: StoreId, amount: number) {
    setBusy(true);
    const result = await submitPrice({ productId, store: chosenStore, amount, observedWhen: when, note: note.trim() });
    setBusy(false);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setDone(true);
  }

  function submit() {
    if (busy) return;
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
      Alert.alert('Please double-check', `${formatPeso(amount)} is very different from the recorded price of ${formatPeso(recordedAmount)}. Is it correct?`, [
        { text: 'Check again', style: 'cancel' },
        { text: 'Submit anyway', onPress: () => void send(chosenStore, amount) },
      ]);
      return;
    }
    void send(chosenStore, amount);
  }

  if (done) {
    return (
      <AuthLayout title="Thank you! 🙌">
        <View style={styles.done}>
          <Txt tone="textMuted" style={{ textAlign: 'center' }}>
            Your price was sent for review. It will not appear in comparisons until an administrator verifies it.
          </Txt>
          <View style={styles.doneButtons}>
            <Button title="View my submissions" onPress={() => router.replace('/my-submissions')} />
            <Button title="Done" variant="soft" onPress={() => router.back()} />
          </View>
        </View>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Submit a price" subtitle={`${product.name} · ${product.brand} · ${product.size}`} showBack>
      {formError ? <Notice kind="error" style={{ marginBottom: 16 }}>{formError}</Notice> : null}

      <Txt variant="label" style={{ marginBottom: 8 }}>
        Where did you see it?
      </Txt>
      <View style={styles.chips}>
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
      {errors.store ? (
        <Txt variant="small" tone="danger" style={{ marginTop: 4 }}>
          {errors.store}
        </Txt>
      ) : null}
      {store && (
        <Txt variant="small" tone="textMuted" style={{ marginTop: 8 }}>
          {recordedAmount !== null
            ? `Currently recorded at ${storeNames[store]}: ${formatPeso(recordedAmount)}`
            : `No price is recorded for this size at ${storeNames[store]} yet.`}
        </Txt>
      )}

      <View style={styles.gap}>
        <TextField label="Price you saw (₱)" value={amountText} onChangeText={setAmountText} error={errors.amount} placeholder="0.00" keyboardType="decimal-pad" maxLength={8} />
      </View>

      <Txt variant="label" style={{ marginBottom: 8 }}>
        When did you see it?
      </Txt>
      <View style={styles.chips}>
        {whenOptions.map((o) => (
          <Chip key={o.id} label={o.label} selected={when === o.id} onPress={() => setWhen(o.id)} />
        ))}
      </View>

      <View style={styles.gap}>
        <TextField label="Note (optional)" value={note} onChangeText={setNote} placeholder="e.g. branch name or promo" maxLength={100} />
        <Txt variant="small" tone="textMuted" style={{ marginTop: -8 }}>
          Don't include personal information.
        </Txt>
      </View>

      <Button title={busy ? 'Submitting…' : 'Submit price'} disabled={busy} onPress={submit} />
    </AuthLayout>
  );
}