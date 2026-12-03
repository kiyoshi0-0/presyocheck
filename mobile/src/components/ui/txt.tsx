import { Text, type TextProps } from 'react-native';

import { useTheme, type Theme } from '../../theme/theme';
import type { Colors } from '../../theme/tokens';

type Props = TextProps & { variant?: keyof Theme['type']; tone?: keyof Colors };

// Themed text: pick a style (variant) and a colour (tone).
export function Txt({ variant = 'body', tone = 'text', style, ...rest }: Props) {
  const t = useTheme();
  return <Text {...rest} style={[t.type[variant], { color: t.colors[tone] }, style]} />;
}