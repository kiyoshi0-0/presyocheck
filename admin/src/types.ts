export type Category = { id: string; name: string; emoji: string };

export type ProductRow = {
  id: string;
  name: string;
  brand: string;
  size: string;
  category_id: string;
  description: string | null;
  image_path: string | null;
  is_active: boolean;
};

// One row of the admin_price_review view: any price, with names filled in.
export type ReviewRow = {
  id: string;
  product_id: string;
  product_name: string;
  product_brand: string;
  product_size: string;
  store_id: string;
  store_name: string;
  amount: number | string | null;
  observed_at: string;
  source: string;
  status: string;
  is_outdated: boolean;
  note: string | null;
  created_at: string;
  verified_at: string | null;
  submitted_by_name: string | null;
  reviewed_by_name: string | null;
};

// One row of the admin_current_prices view: the price currently in force.
export type CurrentPriceRow = {
  id: string;
  product_id: string;
  product_name: string;
  product_brand: string;
  product_size: string;
  product_active: boolean;
  store_id: string;
  amount: number | string;
  observed_at: string;
  source: string;
  verified_at: string | null;
  flagged_outdated: boolean;
  outdated: boolean;
};