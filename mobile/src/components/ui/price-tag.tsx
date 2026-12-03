import { View } from 'react-native';

import { formatPeso } from '../../lib/pricing';
import { useTheme } from '../../theme/theme';
import { Txt } from './txt';

type Props = {
  amount: number | null; // null = no price recorded, shown as a dash (never as zero)
  tone?: 'primary' | 'deal' | 'muted';
  big?: boolean;
  holeColor?: string; // the colour behind the tag, so its punched hole looks real
};

// A price drawn like a market price tag, with a punched hole.
export function PriceTag({ amount, tone = 'muted', big = false, holeColor }: Props) {
  const t = useTheme();
  const c = t.colors;
  const look = {
    primary: [c.primarySoft, c.primaryStrong],
    deal: [c.dealSoft, c.deal],
    muted: [c.surfaceAlt, c.text],
  }[tone];
  const hole = big ? 9 : 7;

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: look[0],
        borderRadius: t.radius.md,
        paddingVertical: big ? 6 : 3,
        paddingLeft: big ? 28 : 21,
        paddingRight: big ? 14 : 10,
      }}
    >
      <View
        style={{
          position: 'absolute',
          left: big ? 10 : 8,
          width: hole,
          height: hole,
          borderRadius: hole / 2,
          backgroundColor: holeColor ?? c.surface,
        }}
      />
      <Txt
        variant={big ? 'priceBig' : 'price'}
        style={{ color: amount === null ? c.textMuted : look[1] }}
      >
        {amount === null ? '—' : formatPeso(amount)}
      </Txt>
    </View>
  );
}