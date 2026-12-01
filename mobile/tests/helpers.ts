// Shortcuts for building sample products and list items in tests.
import type { PriceStatus } from '../src/components/ui/status-badge';
import type { GroceryItem } from '../src/context/grocery-context';
import type { Product, StoreId, StorePrice } from '../src/lib/pricing';

export function price(
  store: StoreId,
  amount: number | null,
  status: PriceStatus = 'verified',
): StorePrice {
  return { store, amount, status: amount === null ? 'no_price' : status, updatedLabel: '' };
}

// Prices for the three stores in the order DALI, Alfamart, 7-Eleven. null = no price recorded.
export function threePrices(
  dali: number | null,
  alfamart: number | null,
  sevenEleven: number | null,
): StorePrice[] {
  return [price('dali', dali), price('alfamart', alfamart), price('sevenEleven', sevenEleven)];
}

export function product(
  id: string,
  name: string,
  size: string,
  prices: StorePrice[],
  extra: Partial<Product> = {},
): Product {
  return {
    id,
    name,
    brand: 'Brand',
    size,
    categoryId: 'dairy',
    imageUrl: null,
    updatedAt: null,
    prices,
    ...extra,
  };
}

export function item(
  id: string,
  productId: string | null,
  quantity = 1,
  extra: Partial<GroceryItem> = {},
): GroceryItem {
  return {
    id,
    productId,
    customName: productId === null ? 'Custom item' : null,
    quantity,
    note: '',
    purchased: false,
    actualPrice: null,
    ...extra,
  };
}

// A lookup function like the app's catalog provides: product id -> product.
export function lookup(products: Product[]): (id: string) => Product | undefined {
  const map = new Map(products.map((p) => [p.id, p]));
  return (id) => map.get(id);
}