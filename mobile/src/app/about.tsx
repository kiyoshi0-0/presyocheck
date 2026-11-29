// src/app/about.tsx
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Card } from '../components/ui/card';
import { StatusBadge } from '../components/ui/status-badge';
import { colors, fontSize, radius, spacing } from '../constants/design';

const APP_VERSION = '1.0.0'; // matches app.json; we'll read it automatically later

export default function AboutScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingBottom: insets.bottom + spacing.xxl,
        paddingHorizontal: spacing.lg,
      }}
    >
      <Pressable onPress={() => router.back()} hitSlop={12} style={styles.back}>
        <Text style={styles.backText}>‹ Back</Text>
      </Pressable>

      <Text style={styles.title}>About PresyoCheck</Text>
      <Text style={styles.version}>Version {APP_VERSION}</Text>

      <Text style={styles.body}>
        PresyoCheck helps you compare recorded prices at DALI Everyday Grocery, Alfamart, and
        7-Eleven Philippines, and plan your grocery shopping.
      </Text>

      <Text style={styles.heading}>How prices work</Text>
      <Card>
        <Text style={styles.body}>
          Prices are entered by administrators and submitted by users. They are not live store
          prices and can change without notice. Every price shows when it was recorded and how
          much it can be trusted:
        </Text>
        <View style={styles.badges}>
          <View style={styles.badgeRow}>
            <StatusBadge status="verified" />
            <Text style={styles.badgeText}>Checked by an administrator</Text>
          </View>
          <View style={styles.badgeRow}>
            <StatusBadge status="user_submitted" />
            <Text style={styles.badgeText}>Submitted by a user, not yet checked</Text>
          </View>
          <View style={styles.badgeRow}>
            <StatusBadge status="outdated" />
            <Text style={styles.badgeText}>Older than 30 days, may have changed</Text>
          </View>
          <View style={styles.badgeRow}>
            <StatusBadge status="no_price" />
            <Text style={styles.badgeText}>No price recorded for this store</Text>
          </View>
        </View>
        <Text style={styles.body}>
          Totals on your lists are estimates. A store with a missing price is never counted as
          free, and different sizes of a product are never compared as if they were the same.
        </Text>
      </Card>

      <Text style={styles.heading}>Independence</Text>
      <Card>
        <Text style={styles.body}>
          PresyoCheck is an independent app. It is not affiliated with, endorsed by, or sponsored
          by DALI Everyday Grocery, Alfamart, or 7-Eleven. All store names belong to their
          respective owners.
        </Text>
      </Card>

      <Text style={styles.heading}>Privacy</Text>
      <View style={styles.draft}>
        <Text style={styles.draftText}>
          DRAFT SUMMARY for development. This must be reviewed, and a full privacy policy published
          at a public web address, before the app is released.
        </Text>
      </View>
      <Card>
        <Text style={styles.body}>What we plan to store about you:</Text>
        <Text style={styles.bullet}>• Your name and email address, to run your account</Text>
        <Text style={styles.bullet}>• Your grocery lists and the items in them</Text>
        <Text style={styles.bullet}>• Prices you choose to submit</Text>
        <Text style={[styles.body, styles.gap]}>
          We do not plan to collect your location, contacts, or payment details. You can delete
          your account and data at any time from Settings.
        </Text>
        <Text style={[styles.body, styles.gap]}>
          We aim to handle personal data in line with the Philippine Data Privacy Act of 2012 (RA
          10173).
        </Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  back: { alignSelf: 'flex-start', paddingVertical: spacing.xs, marginBottom: spacing.md },
  backText: { fontSize: fontSize.body, fontWeight: '700', color: colors.primary },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.text },
  version: { fontSize: fontSize.small, color: colors.textMuted, marginTop: spacing.xs, marginBottom: spacing.md },
  heading: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  body: { fontSize: fontSize.body, color: colors.text, lineHeight: 22 },
  gap: { marginTop: spacing.md },
  bullet: { fontSize: fontSize.body, color: colors.text, marginTop: spacing.xs, lineHeight: 22 },
  badges: { gap: spacing.sm, marginVertical: spacing.md },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badgeText: { flex: 1, fontSize: fontSize.small, color: colors.textMuted },
  draft: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  draftText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
});