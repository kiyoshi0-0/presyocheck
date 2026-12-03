import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const EMOJIS = ['🎉', '🛒', '💚', '✨', '🪙', '🎊', '⭐', '🥬'];

// A short burst of falling emoji. It plays each time `active` turns on.
export function Confetti({ active }: { active: boolean }) {
  const { width, height } = useWindowDimensions();
  const [playing, setPlaying] = useState(false);

  const pieces = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        id: i,
        emoji: EMOJIS[i % EMOJIS.length],
        left: ((i * 37) % 100) / 100,
        delay: (i % 7) * 120,
        size: 18 + (i % 4) * 6,
        spin: (i % 2 ? 1 : -1) * (180 + (i % 5) * 60),
        duration: 1700 + (i % 6) * 250,
      })),
    [],
  );
  const values = useRef(pieces.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    if (!active) return;
    setPlaying(true);
    values.forEach((v) => v.setValue(0));
    Animated.parallel(
      pieces.map((p, i) =>
        Animated.timing(values[i], {
          toValue: 1,
          duration: p.duration,
          delay: p.delay,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }),
      ),
    ).start(() => setPlaying(false));
  }, [active, pieces, values]);

  if (!playing) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={p.id}
          style={{
            position: 'absolute',
            top: -40,
            left: p.left * (width - 30),
            opacity: values[i].interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateY: values[i].interpolate({ inputRange: [0, 1], outputRange: [0, height + 80] }) },
              { rotate: values[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin}deg`] }) },
            ],
          }}
        >
          <Text style={{ fontSize: p.size }}>{p.emoji}</Text>
        </Animated.View>
      ))}
    </View>
  );
}