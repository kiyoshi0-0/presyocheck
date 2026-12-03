// src/theme/tokens.ts
// Every colour, size, and font in the app. Change the look here.
import type { TextStyle } from 'react-native';

export type Colors = {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  onPrimary: string; // text on a primary-coloured button
  primarySoft: string; // pale tint of the primary colour
  primaryStrong: string; // primary used as text on a soft background
  accent: string; // sunny yellow
  onAccent: string;
  accentSoft: string;
  deal: string; // savings highlights
  dealSoft: string;
  onDeal: string;
  danger: string;
  dangerSoft: string;
  verified: string;
  verifiedSoft: string;
  userSubmitted: string;
  userSubmittedSoft: string;
  outdated: string;
  outdatedSoft: string;
  noPrice: string;
  noPriceSoft: string;
  overlay: string; // dim layer behind dialogs
  shadow: string;
};

export const lightColors: Colors = {
  background: '#FFF9EF', // warm cream
  surface: '#FFFFFF',
  surfaceAlt: '#FFF0D2',
  text: '#14261D',
  textMuted: '#5C6E63',
  border: '#EADFC9',
  primary: '#0B7A47',
  onPrimary: '#FFFFFF',
  primarySoft: '#DDF5E6',
  primaryStrong: '#075C35',
  accent: '#FFC83D',
  onAccent: '#3A2A00',
  accentSoft: '#FFF1C7',
  deal: '#D43A1F',
  dealSoft: '#FFE3DC',
  onDeal: '#FFFFFF',
  danger: '#C62828',
  dangerSoft: '#FDE3E1',
  verified: '#0B7A47',
  verifiedSoft: '#DDF5E6',
  userSubmitted: '#1D5FD0',
  userSubmittedSoft: '#DEE9FF',
  outdated: '#9A5B00',
  outdatedSoft: '#FFEBC2',
  noPrice: '#5C6E63',
  noPriceSoft: '#EFEAE0',
  overlay: 'rgba(20, 38, 29, 0.55)',
  shadow: '#3A2A00',
};

export const darkColors: Colors = {
  background: '#0C1814', // deep navy-green
  surface: '#14241E',
  surfaceAlt: '#1B3128',
  text: '#EAF5EE',
  textMuted: '#9FB5A8',
  border: '#294236',
  primary: '#4ADE9A', // mint
  onPrimary: '#05241A',
  primarySoft: '#17382B',
  primaryStrong: '#7CF0B8',
  accent: '#FFC83D',
  onAccent: '#3A2A00',
  accentSoft: '#3A3114',
  deal: '#FF7A5C',
  dealSoft: '#3D1F19',
  onDeal: '#2A0A03',
  danger: '#FF8A80',
  dangerSoft: '#3D1C1A',
  verified: '#4ADE9A',
  verifiedSoft: '#17382B',
  userSubmitted: '#8FB4FF',
  userSubmittedSoft: '#1B2B4D',
  outdated: '#FFB84D',
  outdatedSoft: '#3A2B10',
  noPrice: '#9FB5A8',
  noPriceSoft: '#223229',
  overlay: 'rgba(0, 0, 0, 0.65)',
  shadow: '#000000',
};

// Spacing: always a multiple of 4
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

export const fonts = {
  display: 'Fredoka_700Bold',
  displaySemi: 'Fredoka_600SemiBold',
  body: 'Nunito_400Regular',
  bodySemi: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  bodyHeavy: 'Nunito_800ExtraBold',
} as const;

// Text styles. (Custom fonts choose their weight by font name, so there is no fontWeight here.)
export const typography = {
  hero: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38 },
  title: { fontFamily: fonts.display, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: fonts.displaySemi, fontSize: 20, lineHeight: 26 },
  price: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28 },
  priceBig: { fontFamily: fonts.display, fontSize: 40, lineHeight: 46 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  bodyBold: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22 },
  small: { fontFamily: fonts.bodySemi, fontSize: 13, lineHeight: 18 },
  smallBold: { fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 18 },
  label: { fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 18, letterSpacing: 0.2 },
} satisfies Record<string, TextStyle>;

// Neutral accents for telling the three stores apart (deliberately NOT their brand colours).
export const storeColors = {
  dali: '#7C5CE0',
  alfamart: '#1AA0C8',
  sevenEleven: '#E0508F',
} as const;

export function makeShadows(colors: Colors, dark: boolean) {
  return {
    card: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: dark ? 0.3 : 0.08,
      shadowRadius: 12,
      elevation: dark ? 0 : 2,
    },
    pop: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: dark ? 0.4 : 0.16,
      shadowRadius: 16,
      elevation: dark ? 2 : 6,
    },
  } as const;
}