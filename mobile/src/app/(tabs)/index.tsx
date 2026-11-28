// src/app/index.tsx  (Home screen)
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductCard } from '../../components/product-card';
import { colors, fontSize, radius, spacing } from '../../constants/design';
import { categories, sampleProducts } from '../../data/sample-data';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingBottom: spacing.xxl,
      }}
    >
      <View style={styles.padded}>
        <Text style={styles.title}>PresyoCheck</Text>
        <Text style={styles.tagline}>Find the lowest price. Shop smarter.</Text>

        <Pressable
          onPress={() => router.navigate('/compare')}
          style={({ pressed }) => [styles.search, pressed && styles.searchPressed]}
        >
          <Text style={styles.searchIcon}>🔍</Text>
          <Text style={styles.searchText}>Search products…</Text>
        </Pressable>
      </View>

      <Text style={[styles.heading, styles.padded]}>Categories</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {categories.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => {}}
            style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
          >
            <Text style={styles.chipEmoji}>{c.emoji}</Text>
            <Text style={styles.chipText}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.padded}>
        <Text style={styles.heading}>Recently updated prices</Text>
        <View style={styles.sampleNote}>
          <Text style={styles.sampleNoteText}>
            SAMPLE DATA: invented values for testing the design, not real store prices.
          </Text>
        </View>
        <View style={styles.cardColumn}>
                {sampleProducts.slice(0, 3).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  padded: { paddingHorizontal: spacing.lg },
  title: { fontSize: fontSize.title, fontWeight: '800', color: colors.primary },
  tagline: { fontSize: fontSize.body, color: colors.textMuted, marginBottom: spacing.lg },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  searchPressed: { opacity: 0.8, transform: [{ scale: 0.98 }] },
  searchIcon: { fontSize: fontSize.body, marginRight: spacing.sm },
  searchText: { fontSize: fontSize.body, color: colors.textMuted },
  heading: {
    fontSize: fontSize.heading,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  chipPressed: { backgroundColor: colors.primaryLight, transform: [{ scale: 0.96 }] },
  chipEmoji: { fontSize: fontSize.body },
  chipText: { fontSize: fontSize.small, fontWeight: '600', color: colors.text },
  sampleNote: {
    backgroundColor: colors.outdatedLight,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  sampleNoteText: { fontSize: fontSize.small, color: colors.outdated, fontWeight: '600' },
  cardColumn: { gap: spacing.md },
});