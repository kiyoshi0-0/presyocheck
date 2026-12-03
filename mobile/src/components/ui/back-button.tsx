import { useRouter } from 'expo-router';
import { StyleSheet } from 'react-native';

import { useThemedStyles, type Theme } from '../../theme/theme';
import { PressableScale } from './pressable-scale';
import { Txt } from './txt';

const createStyles = (t: Theme) =>
  StyleSheet.create({
    back: {
      alignSelf: 'flex-start',
      paddingVertical: t.spacing.xs,
      paddingRight: t.spacing.md,
      marginBottom: t.spacing.md,
    },
  });

export function BackButton({ label = 'Back' }: { label?: string }) {
  const router = useRouter();
  const styles = useThemedStyles(createStyles);
  return (
    <PressableScale
      onPress={() => router.back()}
      hitSlop={12}
      haptic
      scaleTo={0.94}
      accessibilityLabel="Go back"
      style={styles.back}
    >
      <Txt variant="bodyBold" tone="primaryStrong">
        ‹ {label}
      </Txt>
    </PressableScale>
  );
}