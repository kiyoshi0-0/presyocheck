import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';

import { useTheme } from '../../theme/theme';

// A bar that fills smoothly. progress is 0 to 1, and it turns yellow when complete.
export function ProgressBar({ progress, height = 12 }: { progress: number; height?: number }) {
  const t = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));
  const v = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    Animated.timing(v, { toValue: clamped, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [clamped, v]);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: t.colors.border, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: clamped >= 1 ? t.colors.accent : t.colors.primary,
          width: v.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
        }}
      />
    </View>
  );
}