// src/app/(auth)/welcome.tsx
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { colors, fontSize, spacing } from '../../constants/design';

const points = [
  { emoji: '🔍', text: 'Compare recorded prices at DALI, Alfamart, and 7-Eleven' },
  { emoji: '🛒', text: 'Build grocery lists and see the total at each store' },
  { emoji: '🕒', text: 'See how recent and how trustworthy each price is' },
];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: insets.top + spacing.xxl,
        paddingBottom: insets.bottom + spacing.xl,
        paddingHorizontal: spacing.lg,
      }}
    >
      <View style={styles.hero}>
        <Text style={styles.logo}>🛒</Text>
        <Text style={styles.title}>PresyoCheck</Text>
        <Text style={styles.tagline}>Find the lowest price. Shop smarter.</Text>
      </View>

      <View style={styles.points}>
        {points.map((p) => (
          <View key={p.text} style={styles.point}>
            <Text style={styles.pointEmoji}>{p.emoji}</Text>
            <Text style={styles.pointText}>{p.text}</Text>
          </View>
        ))}
      </View>

      <View style={styles.buttons}>
        <Button title="Create account" onPress={() => router.push('/register')} />
        <Button title="Log in" variant="soft" onPress={() => router.push('/login')} />
      </View>

      <Text style={styles.disclaimer}>
        PresyoCheck is an independent app and is not affiliated with DALI, Alfamart, or 7-Eleven.
        Prices are recorded by administrators and users and may differ in store.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  hero: { alignItems: 'center', marginBottom: spacing.xxl },
  logo: { fontSize: 64 },
  title: { fontSize: 32, fontWeight: '800', color: colors.primary, marginTop: spacing.sm },
  tagline: { fontSize: fontSize.body, color: colors.textMuted, marginTop: spacing.xs },
  points: { gap: spacing.lg, marginBottom: spacing.xxl },
  point: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  pointEmoji: { fontSize: 28 },
  pointText: { flex: 1, fontSize: fontSize.body, color: colors.text },
  buttons: { gap: spacing.sm },
  disclaimer: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});