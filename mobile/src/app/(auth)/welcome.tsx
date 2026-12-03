import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { FadeIn } from '../../components/ui/fade-in';
import { Txt } from '../../components/ui/txt';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

const points = [
  { emoji: '🔍', text: 'Compare recorded prices at DALI, Alfamart, and 7-Eleven' },
  { emoji: '🛒', text: 'Build grocery lists and see the total at each store' },
  { emoji: '🕒', text: 'See how recent and how trustworthy each price is' },
];

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    hero: {
      backgroundColor: t.colors.primary,
      borderBottomLeftRadius: 48,
      borderBottomRightRadius: 48,
      alignItems: 'center',
      paddingHorizontal: t.spacing.lg,
      paddingBottom: t.spacing.xxl,
      overflow: 'hidden',
    },
    blobA: { position: 'absolute', right: -50, top: -40, width: 190, height: 190, borderRadius: 95, backgroundColor: t.colors.accent, opacity: 0.4 },
    blobB: { position: 'absolute', left: -60, bottom: -70, width: 170, height: 170, borderRadius: 85, backgroundColor: t.colors.onPrimary, opacity: 0.12 },
    logo: {
      width: 96,
      height: 96,
      borderRadius: 48,
      backgroundColor: t.colors.surface,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: t.spacing.md,
      ...t.shadows.pop,
    },
    body: { paddingHorizontal: t.spacing.lg, marginTop: t.spacing.xl },
    point: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.spacing.md,
      backgroundColor: t.colors.surface,
      borderRadius: t.radius.lg,
      borderWidth: 1,
      borderColor: t.colors.border,
      padding: t.spacing.md,
      marginBottom: t.spacing.sm,
    },
    bubble: { width: 46, height: 46, borderRadius: 23, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
  });

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + t.spacing.xl }}>
      <View style={[styles.hero, { paddingTop: insets.top + t.spacing.xxl }]}>
        <View style={styles.blobA} />
        <View style={styles.blobB} />
        <View style={styles.logo}>
          <Txt style={{ fontSize: 48 }}>🛒</Txt>
        </View>
        <Txt variant="hero" tone="onPrimary">
          PresyoCheck
        </Txt>
        <Txt tone="onPrimary" style={{ opacity: 0.92 }}>
          Find the lowest price. Shop smarter.
        </Txt>
      </View>

      <View style={styles.body}>
        {points.map((p, i) => (
          <FadeIn key={p.text} delay={150 + i * 120}>
            <View style={styles.point}>
              <View style={styles.bubble}>
                <Txt style={{ fontSize: 22 }}>{p.emoji}</Txt>
              </View>
              <Txt style={{ flex: 1 }}>{p.text}</Txt>
            </View>
          </FadeIn>
        ))}

        <View style={{ gap: t.spacing.sm, marginTop: t.spacing.lg }}>
          <Button title="Create account" onPress={() => router.push('/register')} />
          <Button title="Log in" variant="soft" onPress={() => router.push('/login')} />
        </View>

        <Txt variant="small" tone="textMuted" style={{ textAlign: 'center', marginTop: t.spacing.xl }}>
          PresyoCheck is an independent app and is not affiliated with DALI, Alfamart, or 7-Eleven. Prices are recorded by
          administrators and users and may differ in store.
        </Txt>
      </View>
    </ScrollView>
  );
}