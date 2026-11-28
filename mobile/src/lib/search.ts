// src/lib/search.ts
import type { Product } from './pricing';

// Every word you type must appear somewhere in the name, brand, or size.
// "milk 1" finds "Sample Milk, 1 L". Capital letters don't matter.
export function filterProducts(
  products: Product[],
  query: string,
  categoryId: string,
): Product[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return products.filter((p) => {
    if (categoryId !== 'all' && p.categoryId !== categoryId) return false;
    const text = `${p.name} ${p.brand} ${p.size}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}