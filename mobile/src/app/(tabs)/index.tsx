import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ProductCard } from '../../components/product-card';
import { ProductImage } from '../../components/product-image';
import { EmptyState } from '../../components/ui/empty-state';
import { FadeIn } from '../../components/ui/fade-in';
import { Notice } from '../../components/ui/notice';
import { PressableScale } from '../../components/ui/pressable-scale';
import { PriceTag } from '../../components/ui/price-tag';
import { Txt } from '../../components/ui/txt';
import { useAuth } from '../../context/auth-context';
import { useCatalog } from '../../context/catalog-context';
import { findCheapest, formatPeso, priceGap, storeNames, type Product, type StoreId } from '../../lib/pricing';
import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Magandang umaga';
  if (hour < 18) return 'Magandang hapon';
  return 'Magandang gabi';
}

type Deal = { product: Product; gap: number; store: StoreId; amount: number };

const createStyles = (t: Theme) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: t.colors.background },
    hero: {
      backgroundColor: t.colors.primary,
      borderBottomLeftRadius: 36,
      borderBottomRightRadius: 36,
      paddingHorizontal: t.spacing.lg,
      paddingBottom: t.spacing.xl,
      overflow: 'hidden',
    },
    blobA: {
      position: 'absolute',
      right: -40,
      top: -30,
      width: 160,
      height: 160,
      borderRadius: 80,
      backgroundColor: t.colors.accent,
      opacity: 0.35,
    },
    blobB: {
      position: 'absolute',
      left: -50,
      bottom: -60,
      width: 140,
      height: 140,
      borderRadius: 70,
      backgroundColor: t.colors.onPrimary,
      opacity: 0.12,
    },
    search: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.spacing.sm,
      backgroundColor: t.colors.surface,
      borderRadius: t.radius.pill,
      paddingVertical: t.spacing.md,
      paddingHorizontal: t.spacing.lg,
      marginTop: t.spacing.lg,
      ...t.shadows.pop,
    },
    section: { paddingHorizontal: t.spacing.lg, marginTop: t.spacing.xl },
    sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: t.spacing.md },
    chipRow: { paddingHorizontal: t.spacing.lg, gap: t.spacing.sm },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.spacing.xs + 2,
      backgroundColor: t.colors.surface,
      borderWidth: 1.5,
      borderColor: t.colors.border,
      borderRadius: t.radius.pill,
      paddingVertical: t.spacing.sm,
      paddingHorizontal: t.spacing.md,
    },
    dealRow: { paddingHorizontal: t.spacing.lg, gap: t.spacing.md },
    deal: {
      width: 190,
      backgroundColor: t.colors.surface,
      borderRadius: t.radius.lg,
      borderWidth: 1,
      borderColor: t.colors.border,
      padding: t.spacing.md,
      gap: 4,
      ...t.shadows.card,
    },
    dealImage: { width: '100%', height: 96, borderRadius: t.radius.md, marginBottom: t.spacing.xs },
    dealTag: { alignSelf: 'flex-start', marginTop: t.spacing.xs },
    cards: { gap: t.spacing.md },
  });

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const { user } = useAuth();
  const { categories, products, refreshing, refresh } = useCatalog();
  const firstName = user?.name.split(' ')[0] ?? '';

  const emojiOf = (categoryId: string) => categories.find((c) => c.id === categoryId)?.emoji ?? '🛍️';

  // The three products whose prices were seen most recently.
  const recent = useMemo(
    () => [...products].sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0)).slice(0, 3),
    [products],
  );

  // Products where choosing the right store saves the most.
  const deals = useMemo(() => {
    const list: Deal[] = [];
    for (const product of products) {
      const gap = priceGap(product.prices);
      const cheapest = findCheapest(product.prices);
      if (gap !== null && gap > 0 && cheapest) {
        list.push({ product, gap, store: cheapest.store, amount: cheapest.amount });
      }
    }
    return list.sort((a, b) => b.gap - a.gap).slice(0, 6);
  }, [products]);

  async function onRefresh() {
    const ok = await refresh();
    if (!ok) Alert.alert('Could not refresh', 'Check your internet connection and try again.');
  }

  function openCategory(categoryId: string) {
    // `t` changes every time, so choosing the same category twice still works.
    router.navigate({ pathname: '/compare', params: { category: categoryId, t: String(Date.now()) } });
  }

  return (
    <ScrollView
      style={styles.screen}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[t.colors.primary]} />}
      contentContainerStyle={{ paddingBottom: t.spacing.xxl }}
    >
      <View style={[styles.hero, { paddingTop: insets.top + t.spacing.lg }]}>
        <View style={styles.blobA} />
        <View style={styles.blobB} />
        <Txt variant="bodyBold" tone="onPrimary" style={{ opacity: 0.85 }}>
          {greeting()},
        </Txt>
        <Txt variant="hero" tone="onPrimary">
          {firstName ? `${firstName} 👋` : 'PresyoCheck'}
        </Txt>
        <Txt tone="onPrimary" style={{ opacity: 0.9 }}>
          Find the lowest price. Shop smarter.
        </Txt>

        <PressableScale scaleTo={0.98} onPress={() => router.navigate('/compare')} style={styles.search}>
          <Txt>🔍</Txt>
          <Txt tone="textMuted">Search products…</Txt>
        </PressableScale>
      </View>

      <FadeIn delay={80}>
        <Txt variant="heading" style={[styles.section, { marginBottom: t.spacing.md }]}>
          Categories
        </Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
          {categories.map((c) => (
            <PressableScale key={c.id} haptic scaleTo={0.93} onPress={() => openCategory(c.id)} style={styles.chip}>
              <Txt>{c.emoji}</Txt>
              <Txt variant="smallBold">{c.name}</Txt>
            </PressableScale>
          ))}
        </ScrollView>
      </FadeIn>

      {deals.length > 0 && (
        <FadeIn delay={160}>
          <View style={[styles.section, styles.sectionHead, { marginBottom: t.spacing.md }]}>
            <Txt variant="heading">🔥 Best savings right now</Txt>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.dealRow}>
            {deals.map((d) => (
              <PressableScale
                key={d.product.id}
                scaleTo={0.97}
                style={styles.deal}
                onPress={() => router.push({ pathname: '/product/[id]', params: { id: d.product.id } })}
                accessibilityLabel={`${d.product.name}. Save up to ${formatPeso(d.gap)}`}
              >
                <ProductImage
                  url={d.product.imageUrl}
                  emoji={emojiOf(d.product.categoryId)}
                  label={`Photo of ${d.product.name}`}
                  style={styles.dealImage}
                  emojiSize={40}
                />
                <Txt variant="bodyBold" numberOfLines={2}>
                  {d.product.name}
                </Txt>
                <Txt variant="small" tone="textMuted">
                  {d.product.size} · cheapest at {storeNames[d.store]}
                </Txt>
                <View style={styles.dealTag}>
                  <PriceTag amount={d.amount} tone="deal" />
                </View>
                <Txt variant="smallBold" tone="deal">
                  Save up to {formatPeso(d.gap)}
                </Txt>
              </PressableScale>
            ))}
          </ScrollView>
        </FadeIn>
      )}

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Txt variant="heading">Recently updated prices</Txt>
          <PressableScale onPress={() => router.navigate('/compare')} hitSlop={10}>
            <Txt variant="smallBold" tone="primaryStrong">
              See all ›
            </Txt>
          </PressableScale>
        </View>
        <Notice kind="warn" style={{ marginBottom: t.spacing.md }}>
          SAMPLE DATA: invented values for testing, not real store prices. Pull down to refresh.
        </Notice>
        <View style={styles.cards}>
          {recent.length === 0 ? (
            <EmptyState emoji="🏷️" title="No products yet" message="Products and prices will appear here once they are added." />
          ) : (
            recent.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </View>
      </View>
    </ScrollView>
  );
}