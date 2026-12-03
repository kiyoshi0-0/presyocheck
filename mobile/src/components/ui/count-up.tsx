import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, type StyleProp, type TextStyle } from 'react-native';

import { formatPeso } from '../../lib/pricing';
import type { Theme } from '../../theme/theme';
import type { Colors } from '../../theme/tokens';
import { Txt } from './txt';

type Props = {
  value: number;
  variant?: keyof Theme['type'];
  tone?: keyof Colors;
  style?: StyleProp<TextStyle>;
  duration?: number;
};

// A peso amount that counts up to its value.
export function CountUp({ value, variant = 'price', tone = 'text', style, duration = 700 }: Props) {
  const anim = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const id = anim.addListener(({ value: v }) => setShown(v));
    Animated.timing(anim, {
      toValue: value,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    return () => {
      anim.removeListener(id);
      anim.stopAnimation();
    };
  }, [value, duration, anim]);

  return (
    <Txt variant={variant} tone={tone} style={style} accessibilityLabel={formatPeso(value)}>
      {formatPeso(shown)}
    </Txt>
  );
}