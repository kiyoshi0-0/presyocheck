import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackButton } from '../components/ui/back-button';
import { Card } from '../components/ui/card';
import { Notice } from '../components/ui/notice';
import { StatusBadge, type PriceStatus } from '../components/ui/status-badge';
import { Txt } from '../components/ui/txt';
import { useTheme, useThemedStyles, type Theme } from '../theme/theme';

const APP_VERSION = '1.0.0'; // matches app.json; we'll read it automatically later

const badges: { status: PriceStatus; text: string }[] = [
  { status: 'verified', text: 'Checked by an administrator' },
  { status: 'user_submitted', text: 'Submitted by a user, not yet checked' },
  { status: 'outdated', text: 'Older than 30 days, may have changed' },
  { status: 'no_price', text: 'No price recorded for this store' },
];

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    heading: { marginTop: t.spacing.xl, marginBottom: t.spacing.sm },
    badges: { gap: t.spacing.sm, marginVertical: t.spacing.md },
    badgeRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  });

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + t.spacing.lg, paddingBottom: insets.bottom + t.spacing.xxl, paddingHorizontal: t.spacing.lg }}
    >
      <BackButton />
      <Txt variant="title">About PresyoCheck</Txt>
      <Txt variant="small" tone="textMuted" style={{ marginTop: 2, marginBottom: t.spacing.md }}>
        Version {APP_VERSION}
      </Txt>

      <Txt>
        PresyoCheck helps you compare recorded prices at DALI Everyday Grocery, Alfamart, and 7-Eleven Philippines, and plan your
        grocery shopping.
      </Txt>

      <Txt variant="heading" style={styles.heading}>
        How prices work
      </Txt>
      <Card>
        <Txt>
          Prices are entered by administrators and submitted by users. They are not live store prices and can change without notice.
          Every price shows when it was recorded and how much it can be trusted:
        </Txt>
        <View style={styles.badges}>
          {badges.map((b) => (
            <View key={b.status} style={styles.badgeRow}>
              <StatusBadge status={b.status} />
              <Txt variant="small" tone="textMuted" style={{ flex: 1 }}>
                {b.text}
              </Txt>
            </View>
          ))}
        </View>
        <Txt>
          Totals on your lists are estimates. A store with a missing price is never counted as free, and different sizes of a product
          are never compared as if they were the same.
        </Txt>
      </Card>

      <Txt variant="heading" style={styles.heading}>
        Independence
      </Txt>
      <Card>
        <Txt>
          PresyoCheck is an independent app. It is not affiliated with, endorsed by, or sponsored by DALI Everyday Grocery, Alfamart,
          or 7-Eleven. All store names belong to their respective owners.
        </Txt>
      </Card>

      <Txt variant="heading" style={styles.heading}>
        Privacy
      </Txt>
      <Notice kind="warn" style={{ marginBottom: t.spacing.sm }}>
        DRAFT SUMMARY for development. This must be reviewed, and a full privacy policy published at a public web address, before the
        app is released.
      </Notice>
      <Card>
        <Txt>What we plan to store about you:</Txt>
        <Txt style={{ marginTop: 4 }}>• Your name and email address, to run your account</Txt>
        <Txt style={{ marginTop: 4 }}>• Your grocery lists and the items in them</Txt>
        <Txt style={{ marginTop: 4 }}>• Prices you choose to submit</Txt>
        <Txt style={{ marginTop: t.spacing.md }}>
          We do not plan to collect your location, contacts, or payment details. You can delete your account and data at any time from
          Settings.
        </Txt>
        <Txt style={{ marginTop: t.spacing.md }}>
          We aim to handle personal data in line with the Philippine Data Privacy Act of 2012 (RA 10173).
        </Txt>
      </Card>
    </ScrollView>
  );
}