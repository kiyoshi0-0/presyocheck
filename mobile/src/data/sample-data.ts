// src/data/sample-data.ts
// DEVELOPMENT ONLY. Invented values for testing the design.
// These are NOT real store prices. Delete this file when real data is connected.

import type { Product } from '../lib/pricing';

export const categories = [
  { id: 'beverages', name: 'Beverages', emoji: '🥤' },
  { id: 'snacks', name: 'Snacks', emoji: '🍿' },
  { id: 'canned', name: 'Canned Goods', emoji: '🥫' },
  { id: 'dairy', name: 'Dairy', emoji: '🥛' },
  { id: 'personal-care', name: 'Personal Care', emoji: '🧴' },
  { id: 'household', name: 'Household', emoji: '🧽' },
  { id: 'frozen', name: 'Frozen', emoji: '🧊' },
  { id: 'noodles', name: 'Instant Noodles', emoji: '🍜' },
  { id: 'rice', name: 'Rice & Grains', emoji: '🌾' },
  { id: 'condiments', name: 'Condiments', emoji: '🧂' },
  { id: 'other', name: 'Other', emoji: '🛍️' },
];

export const sampleProducts: Product[] = [
  {
    id: 'sample-1',
    name: 'Sample Milk',
    brand: 'Sample Brand',
    size: '1 L',
    prices: [
      { store: 'dali', amount: 90, status: 'verified', updatedLabel: 'Updated 2 days ago' },
      { store: 'alfamart', amount: 95, status: 'verified', updatedLabel: 'Updated 2 days ago' },
      { store: 'sevenEleven', amount: 105, status: 'user_submitted', updatedLabel: 'Updated today' },
    ],
  },
  {
    id: 'sample-2',
    name: 'Sample Instant Noodles',
    brand: 'Sample Brand',
    size: '60 g',
    prices: [
      { store: 'dali', amount: 12, status: 'verified', updatedLabel: 'Updated 5 days ago' },
      { store: 'alfamart', amount: 14, status: 'outdated', updatedLabel: 'Updated 45 days ago' },
      { store: 'sevenEleven', amount: null, status: 'no_price', updatedLabel: 'No price recorded' },
    ],
  },
  {
    id: 'sample-3',
    name: 'Sample Bottled Water',
    brand: 'Sample Brand',
    size: '500 ml',
    prices: [
      { store: 'dali', amount: 18, status: 'verified', updatedLabel: 'Updated 1 day ago' },
      { store: 'alfamart', amount: 20, status: 'verified', updatedLabel: 'Updated 1 day ago' },
      { store: 'sevenEleven', amount: 25, status: 'outdated', updatedLabel: 'Updated 60 days ago' },
    ],
  },
];