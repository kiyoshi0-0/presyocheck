// src/app/my-submissions.tsx
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { colors, fontSize, radius, spacing } from '../constants/design';
import { useCatalog } from '../context/catalog-context';
import {
  useSubmissions,
  type ObservedWhen,
  type PriceSubmission,
  type SubmissionStatus,
} from '../context/submissions-context';
import { daysAgoLabel } from '../lib/dates';
import { formatPeso, storeNames } from '../lib/pricing';

const statusStyle: Record<SubmissionStatus, { label: string; color: string; background: string }> = {
  pending: { label: 'Pending review', color: colors.userSubmitted, background: colors.userSubmittedLight },
  verified: { label: 'Verified', color: colors.verified, background: colors.verifiedLight },
  rejected: { label: 'Rejected', color: colors.danger, background: colors.dangerLight },
};

const statusMessage: Record<SubmissionStatus, string> = {
  pending: 'Waiting for an administrator to check it.',
  verified: 'Approved. This price can now appear in comparisons.',
  rejected: 'Not accepted. It was not added to the comparisons.',
};

const observedLabel: Record<ObservedWhen, string> = {
  today: 'Seen today',
  yesterday: 'Seen yesterday',
  this_week: 'Seen within the past week',
};

function SubmissionCard({ s }: { s: PriceSubmission }) {
  const { withdraw } = useSubmissions();
  const { getProduct } = useCatalog();
  const product = getProduct(s.productId);
  const st = statusStyle[s.status];

  function confirmWithdraw() {
    Alert.alert('Withdraw this price?', 'It will be removed from the review queue.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Withdraw',
        style: 'destructive',
        onPress: async () => {
          const result = await withdraw(s.id);
          if (!result.ok) Alert.alert('Could not withdraw', result.message);
        },
      },
    ]);
  }

  return (
    <Card>
      <View style={styles.cardTop}>
        <View style={styles.cardMain}>
          <Text style={styles.name}>{product ? product.name : 'Unavailable product'}</Text>
          <Text style={styles.meta}>
            {product ? `${product.brand} · ${product.size}` : 'No longer in the catalog'}
          </Text>
        </View>
        <Text style={styles.amount}>{formatPeso(s.amount)}</Text>
      </View>

      <Text style={styles.detail}>
        {storeNames[s.store]} · {observedLabel[s.observedWhen]}
      </Text>
      {s.note ? <Text style={styles.note}>📝 {s.note}</Text> : null}
      <Text style={styles.detail}>Submitted {daysAgoLabel(s.submittedAt)}</Text>

      <View style={[styles.badge, { backgroundColor: st.background }]}>
        <Text style={[styles.badgeText, { color: st.color }]}>{st.label}</Text>
      </View>
      <Text style={styles.statusMessage}>{statusMessage[s.status]}</Text>

      {s.status === 'pending' && (
        <Pressable onPress={confirmWithdraw} hitSlop={8} style={styles.withdraw}>
          <Text style={styles.withdrawText}>Withdraw</Text>
        </Pressable>
      )}
    </Card>
  );
}

export default function MySubmissionsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { submissions, pendingCount, status, refreshing, reload, refresh } = useSubmissions();

  async function onRefresh() {
    const ok = await refresh();
    if (!ok) Alert.alert('Could not refresh', 'Check your internet connection and try again.');
  }

  const header = (
    <View style={styles.header}>
      <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>
      <Text style={styles.title}>My price submissions</Text>
      <Text style={styles.subtitle}>
        Prices you submit are checked by an administrator before they appear in comparisons.
      </Text>
      {submissions.length > 0 && (
        <Text style={styles.count}>
          {submissions.length} {submissions.length === 1 ? 'submission' : 'submissions'} ·{' '}
          {pendingCount} pending
        </Text>
      )}
    </View>
  );

  if (status === 'loading') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.padded}>{header}</View>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.centerText}>Loading your submissions…</Text>
        </View>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
        <View style={styles.padded}>{header}</View>
        <View style={styles.center}>
          <Text style={styles.errorEmoji}>📡</Text>
          <Text style={styles.errorTitle}>Couldn't load your submissions</Text>
          <Text style={styles.centerText}>Check your internet connection and try again.</Text>
          <View style={styles.retry}>
            <Button title="Try again" onPress={reload} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top + spacing.lg }]}>
      <FlatList
        data={submissions}
        keyExtractor={(s) => s.id}
        ListHeaderComponent={header}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingBottom: insets.bottom + spacing.xxl,
        }}
        ListEmptyComponent={
          <EmptyState
            emoji="🏷️"
            title="No submissions yet"
            message="Open any product and tap Submit a price when you spot a different price in store."
          />
        }
        renderItem={({ item }) => <SubmissionCard s={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: spacing.lg },
  header: { marginBottom: spacing.lg },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.md },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  count: { fontSize: fontSize.small, fontWeight: '600', color: colors.textMuted, marginTop: spacing.md },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  centerText: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.md, textAlign: 'center' },
  errorEmoji: { fontSize: 56, marginBottom: spacing.sm },
  errorTitle: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
  retry: { alignSelf: 'stretch', marginTop: spacing.xl },
  separator: { height: spacing.md },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cardMain: { flex: 1 },
  name: { fontSize: fontSize.body, fontWeight: '700', color: colors.text },
  meta: { fontSize: fontSize.small, color: colors.textMuted },
  amount: { fontSize: fontSize.price, fontWeight: '800', color: colors.text },
  detail: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.xs },
  note: { fontSize: fontSize.small, color: colors.primaryDark, marginTop: spacing.xs },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.md,
  },
  badgeText: { fontSize: fontSize.small, fontWeight: '700' },
  statusMessage: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.xs },
  withdraw: { alignSelf: 'flex-end', marginTop: spacing.md },
  withdrawText: { fontSize: fontSize.small, fontWeight: '700', color: colors.danger },
});