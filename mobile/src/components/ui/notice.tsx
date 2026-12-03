import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme, useThemedStyles, type Theme } from '../../theme/theme';
import { Txt } from './txt';

export type NoticeKind = 'error' | 'ok' | 'warn' | 'info';

const createStyles = (t: Theme) =>
  StyleSheet.create({ box: { borderRadius: t.radius.sm, padding: t.spacing.md } });

export function Notice({
  kind = 'info',
  children,
  style,
}: {
  kind?: NoticeKind;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const styles = useThemedStyles(createStyles);
  const c = t.colors;
  const look = {
    error: [c.dangerSoft, c.danger],
    ok: [c.primarySoft, c.primaryStrong],
    warn: [c.outdatedSoft, c.outdated],
    info: [c.accentSoft, c.text],
  }[kind];

  return (
    <View style={[styles.box, { backgroundColor: look[0] }, style]}>
      <Txt variant="smallBold" style={{ color: look[1] }}>
        {children}
      </Txt>
    </View>
  );
}