// src/app/(auth)/welcome.tsx
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/ui/button';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { supabase } from '../../lib/supabase';

const points = [
  { emoji: '🔍', text: 'Compare recorded prices at DALI, Alfamart, and 7-Eleven' },
  { emoji: '🛒', text: 'Build grocery lists and see the total at each store' },
  { emoji: '🕒', text: 'See how recent and how trustworthy each price is' },
];

export default function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // TEMPORARY: connection test. Remove after Phase 4.
  const [testResult, setTestResult] = useState('');
  const [testing, setTesting] = useState(false);

  async function testConnection() {
    setTesting(true);
    setTestResult('');
    try {
      // We are NOT signed in, so our security rules should refuse this request.
      const { data, error } = await supabase.from('stores').select('id');
      if (error && error.code === '42501') {
        setTestResult('✅ Connected. The database refused anonymous access, exactly as designed.');
      } else if (error) {
        setTestResult(`❌ Error: ${error.message} (code: ${error.code ?? 'none'})`);
      } else {
        setTestResult(`⚠️ Anonymous access returned ${data.length} rows. This should not happen. Tell Claude.`);
      }
    } catch (e) {
      setTestResult(`❌ Could not reach Supabase: ${e instanceof Error ? e.message : String(e)}`);
    }
    setTesting(false);
  }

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

      <View style={styles.devBox}>
        <Text style={styles.devTitle}>TEMPORARY: developer connection test</Text>
        <Button
          title={testing ? 'Testing…' : 'Test Supabase connection'}
          variant="soft"
          disabled={testing}
          onPress={testConnection}
        />
        {testResult ? <Text style={styles.devResult}>{testResult}</Text> : null}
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
  devBox: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  devTitle: { fontSize: fontSize.small, fontWeight: '700', color: colors.outdated },
  devResult: { fontSize: fontSize.small, color: colors.text },
  disclaimer: {
    fontSize: fontSize.small,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
  },
});