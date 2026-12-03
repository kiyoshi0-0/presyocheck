import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme, useThemedStyles, type Theme } from '../theme/theme';
import { BackButton } from './ui/back-button';
import { Notice } from './ui/notice';
import { Txt } from './ui/txt';

type Props = {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  demoText?: string | null; // an amber notice box; null or missing hides it
  children: ReactNode;
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    screen: { flex: 1, backgroundColor: t.colors.background },
    content: { marginTop: t.spacing.xl },
  });

export function AuthLayout({ title, subtitle, showBack = false, demoText = null, children }: Props) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const insets = useSafeAreaInsets();

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView
        style={styles.screen}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top + t.spacing.lg,
          paddingBottom: insets.bottom + t.spacing.xxl,
          paddingHorizontal: t.spacing.lg,
        }}
      >
        {showBack && <BackButton />}
        <Txt variant="title">{title}</Txt>
        {subtitle ? (
          <Txt tone="textMuted" style={{ marginTop: t.spacing.xs }}>
            {subtitle}
          </Txt>
        ) : null}
        {demoText ? (
          <Notice kind="warn" style={{ marginTop: t.spacing.lg }}>
            {demoText}
          </Notice>
        ) : null}
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}