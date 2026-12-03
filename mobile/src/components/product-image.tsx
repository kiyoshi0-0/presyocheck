// src/components/product-image.tsx
// Shows a product photo. If there is no photo, or it cannot be loaded (offline, wrong path,
// deleted file), the category emoji is shown instead, so there is never a blank hole.
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { useThemedStyles, type Theme } from '../theme/theme';

type Props = {
  url: string | null;
  emoji: string;
  label: string; // read aloud by screen readers
  style?: StyleProp<ViewStyle>; // gives the box its size and rounded corners
  emojiSize?: number;
  fit?: 'cover' | 'contain'; // cover fills the box, contain shows the whole photo
};

const createStyles = (t: Theme) =>
  StyleSheet.create({
    box: {
      backgroundColor: t.colors.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    photo: { backgroundColor: t.colors.surface },
  });

export function ProductImage({ url, emoji, label, style, emojiSize = 32, fit = 'cover' }: Props) {
  const styles = useThemedStyles(createStyles);
  const [failed, setFailed] = useState(false);

  // A different photo address gets a fresh chance to load.
  useEffect(() => {
    setFailed(false);
  }, [url]);

  return (
    <View style={[styles.box, style]} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Text style={{ fontSize: emojiSize }}>{emoji}</Text>
      {url && !failed ? (
        <Image
          source={{ uri: url }}
          style={[StyleSheet.absoluteFill, styles.photo]}
          resizeMode={fit}
          onError={() => setFailed(true)}
        />
      ) : null}
    </View>
  );
}