-- PresyoCheck database, step 9: image_path must be a simple lowercase file path

alter table public.products
  add constraint products_image_path_format
  check (
    image_path is null
    or (image_path ~ '^[a-z0-9][a-z0-9._-]*$' and char_length(image_path) <= 100)
  );