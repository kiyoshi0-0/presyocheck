import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '../components/ui/back-button';
import { Card } from '../components/ui/card';
import { EmptyState } from '../components/ui/empty-state';
import { Txt } from '../components/ui/txt';
import { useCatalog } from '../context/catalog-context';
import { useSubmissions, type ObservedWhen, type PriceSubmission, type SubmissionStatus } from '../context/submissions-context';
import { daysAgoLabel } from '../lib/dates';
import { formatPeso, storeNames } from '../lib/pricing';
import { useTheme, useThemedStyles, type Theme } from '../theme/theme';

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

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: t.spacing.xl },
    top: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
    badge: { alignSelf: 'flex-start', borderRadius: t.radius.pill, paddingHorizontal: t.spacing.md, paddingVertical: t.spacing.xs, marginTop: t.spacing.md },
    sep: { height: t.spacing.md },
  });

function SubmissionCard({ s }: { s: PriceSubmission }) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { withdraw } = useSubmissions();
  const { getProduct } = useCatalog();
  const product = getProduct(s.productId);
  const c = t.colors;
  const look = {
    pending: { label: 'Pending review', color: c.userSubmitted, bg: c.userSubmittedSoft },
    verified: { label: 'Verified', color: c.verified, bg: c.verifiedSoft },
    rejected: { label: 'Rejected', color: c.danger, bg: c.dangerSoft },
  }[s.status];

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
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Txt variant="bodyBold">{product ? product.name : 'Unavailable product'}</Txt>
          <Txt variant="small" tone="textMuted">
            {product ? `${product.brand} · ${product.size}` : 'No longer in the catalog'}
          </Txt>
        </View>
        <Txt variant="price">{formatPeso(s.amount)}</Txt>
      </View>

      <Txt variant="small" tone="textMuted" style={{ marginTop: 4 }}>
        {storeNames[s.store]} · {observedLabel[s.observedWhen]}
      </Txt>
      {s.note ? (
        <Txt variant="small" tone="primaryStrong" style={{ marginTop: 4 }}>
          📝 {s.note}
        </Txt>
      ) : null}
      <Txt variant="small" tone="textMuted" style={{ marginTop: 4 }}>
        Submitted {daysAgoLabel(s.submittedAt)}
      </Txt>

      <View style={[styles.badge, { backgroundColor: look.bg }]}>
        <Txt variant="smallBold" style={{ color: look.color }}>
          {look.label}
        </Txt>
      </View>
      <Txt variant="small" tone="textMuted" style={{ marginTop: 4 }}>
        {statusMessage[s.status]}
      </Txt>

      {s.status === 'pending' && (
        <Pressable onPress={confirmWithdraw} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: t.spacing.md }}>
          <Txt variant="smallBold" tone="danger">
            Withdraw
          </Txt>
        </Pressable>
      )}
    </Card>
  );
}

export default function MySubmissionsScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { submissions, pendingCount, status, refreshing, reload, refresh } = useSubmissions();

  async function onRefresh() {
    const ok = await refresh();
    if (!ok) Alert.alert('Could not refresh', 'Check your internet connection and try again.');
  }

  const header = (
    <View style={{ marginBottom: t.spacing.lg }}>
      <BackButton />
      <Txt variant="title">My price submissions</Txt>
      <Txt tone="textMuted" style={{ marginTop: t.spacing.xs }}>
        Prices you submit are checked by an administrator before they appear in comparisons.
      </Txt>
      {submissions.length > 0 && (
        <Txt variant="smallBold" tone="textMuted" style={{ marginTop: t.spacing.md }}>
          {submissions.length} {submissions.length === 1 ? 'submission' : 'submissions'} · {pendingCount} pending
        </Txt>
      )}
    </View>
  );

  const top = insets.top + t.spacing.lg;

  if (status === 'loading' || status === 'error') {
    return (
      <View style={[styles.screen, { paddingTop: top, paddingHorizontal: t.spacing.lg }]}>
        {header}
        <View style={styles.center}>
          {status === 'loading' ? (
            <>
              <ActivityIndicator size="large" color={t.colors.primary} />
              <Txt tone="textMuted" style={{ marginTop: t.spacing.md }}>
                Loading your submissions…
              </Txt>
            </>
          ) : (
            <EmptyState emoji="📡" title="Couldn't load your submissions" message="Check your internet connection and try again." actionLabel="Try again" onAction={reload} />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: top }]}>
      <FlatList
        data={submissions}
        keyExtractor={(s) => s.id}
        ListHeaderComponent={header}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        contentContainerStyle={{ paddingHorizontal: t.spacing.lg, paddingBottom: insets.bottom + t.spacing.xxl }}
        ListEmptyComponent={
          <EmptyState emoji="🏷️" title="No submissions yet" message="Open any product and tap Submit a price when you spot a different price in store." />
        }
        renderItem={({ item }) => <SubmissionCard s={item} />}
      />
    </View>
  );
}