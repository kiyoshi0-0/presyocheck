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