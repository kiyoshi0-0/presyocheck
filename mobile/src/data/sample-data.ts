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
    categoryId: 'dairy',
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
    categoryId: 'noodles',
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
    categoryId: 'beverages',
    prices: [
      { store: 'dali', amount: 18, status: 'verified', updatedLabel: 'Updated 1 day ago' },
      { store: 'alfamart', amount: 20, status: 'verified', updatedLabel: 'Updated 1 day ago' },
      { store: 'sevenEleven', amount: 25, status: 'outdated', updatedLabel: 'Updated 60 days ago' },
    ],
  },
  {
    id: 'sample-4',
    name: 'Sample Milk',
    brand: 'Sample Brand',
    size: '500 ml',
    categoryId: 'dairy',
    prices: [
      { store: 'dali', amount: 48, status: 'verified', updatedLabel: 'Updated 3 days ago' },
      { store: 'alfamart', amount: 50, status: 'verified', updatedLabel: 'Updated 3 days ago' },
      { store: 'sevenEleven', amount: 55, status: 'verified', updatedLabel: 'Updated 3 days ago' },
    ],
  },
  {
    id: 'sample-5',
    name: 'Sample Potato Chips',
    brand: 'Sample Snacks Co.',
    size: '60 g',
    categoryId: 'snacks',
    prices: [
      { store: 'dali', amount: 25, status: 'verified', updatedLabel: 'Updated 4 days ago' },
      { store: 'alfamart', amount: 28, status: 'user_submitted', updatedLabel: 'Updated today' },
      { store: 'sevenEleven', amount: 30, status: 'verified', updatedLabel: 'Updated 4 days ago' },
    ],
  },
  {
    id: 'sample-6',
    name: 'Sample Sardines',
    brand: 'Sample Cannery',
    size: '155 g',
    categoryId: 'canned',
    prices: [
      { store: 'dali', amount: 22, status: 'verified', updatedLabel: 'Updated 6 days ago' },
      { store: 'alfamart', amount: 24, status: 'verified', updatedLabel: 'Updated 6 days ago' },
      { store: 'sevenEleven', amount: null, status: 'no_price', updatedLabel: 'No price recorded' },
    ],
  },
  {
    id: 'sample-7',
    name: 'Sample Rice',
    brand: 'Sample Farms',
    size: '1 kg',
    categoryId: 'rice',
    prices: [
      { store: 'dali', amount: 52, status: 'verified', updatedLabel: 'Updated 2 days ago' },
      { store: 'alfamart', amount: null, status: 'no_price', updatedLabel: 'No price recorded' },
      { store: 'sevenEleven', amount: null, status: 'no_price', updatedLabel: 'No price recorded' },
    ],
  },
  {
    id: 'sample-8',
    name: 'Sample Dishwashing Liquid',
    brand: 'Sample Home',
    size: '250 ml',
    categoryId: 'household',
    prices: [
      { store: 'dali', amount: 35, status: 'user_submitted', updatedLabel: 'Updated today' },
      { store: 'alfamart', amount: 38, status: 'verified', updatedLabel: 'Updated 8 days ago' },
      { store: 'sevenEleven', amount: 42, status: 'outdated', updatedLabel: 'Updated 50 days ago' },
    ],
  },
  {
    id: 'sample-9',
    name: 'Sample Shampoo Sachet',
    brand: 'Sample Care',
    size: '12 ml',
    categoryId: 'personal-care',
    prices: [
      { store: 'dali', amount: 6, status: 'verified', updatedLabel: 'Updated 2 days ago' },
      { store: 'alfamart', amount: 7, status: 'verified', updatedLabel: 'Updated 2 days ago' },
      { store: 'sevenEleven', amount: 8, status: 'verified', updatedLabel: 'Updated 2 days ago' },
    ],
  },
];

export function getSampleProduct(id: string | undefined): Product | undefined {
  return sampleProducts.find((p) => p.id === id);
}