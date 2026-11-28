// src/constants/design.ts
// PresyoCheck design system: the single source of truth for how the app looks.

export const colors = {
  primary: '#16A34A',
  primaryDark: '#15803D',
  primaryLight: '#DCFCE7',

  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  border: '#E2E8F0',

  danger: '#DC2626',
  dangerLight: '#FEE2E2',

  // Price status badges
  verified: '#16A34A',
  verifiedLight: '#DCFCE7',
  userSubmitted: '#2563EB',
  userSubmittedLight: '#DBEAFE',
  outdated: '#D97706',
  outdatedLight: '#FEF3C7',
  noPrice: '#64748B',
  noPriceLight: '#F1F5F9',
} as const;

// Neutral accent colors (deliberately NOT the stores' brand colors)
export const storeColors = {
  dali: '#8B5CF6',
  alfamart: '#0EA5E9',
  sevenEleven: '#EC4899',
} as const;

// Spacing: always a multiple of 4
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
} as const;

export const fontSize = {
  small: 13,
  body: 16,
  price: 20,
  heading: 18,
  title: 24,
} as const;