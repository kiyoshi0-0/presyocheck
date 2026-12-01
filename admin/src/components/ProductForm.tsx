import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import {
  ALLOWED_TYPES,
  BUCKET,
  MAX_IMAGE_BYTES,
  friendlyError,
  imageUrl,
  slugify,
} from '../lib/helpers';
import { supabase } from '../lib/supabase';
import type { Category, ProductRow } from '../types';

type Props = {
  product: ProductRow | null; // null = adding a new product
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
};

type FieldErrors = { name?: string; brand?: string; size?: string; category?: string };
type ErrorLike = { code?: string; message?: string };

function collapse(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

export function ProductForm({ product, categories, onClose, onSaved }: Props) {
  const [name, setName] = useState(product?.name ?? '');
  const [brand, setBrand] = useState(product?.brand ?? '');
  const [size, setSize] = useState(product?.size ?? '');
  const [categoryId, setCategoryId] = useState(product?.category_id ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [active, setActive] = useState(product?.is_active ?? true);

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [fileError, setFileError] = useState('');

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  // A preview of the photo the admin just picked.
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setFileError('');
    if (!picked) {
      setFile(null);
      return;
    }
    if (!ALLOWED_TYPES[picked.type]) {
      setFileError('Please choose a JPG, PNG, or WebP image.');
      setFile(null);
      e.target.value = '';
      return;
    }
    if (picked.size > MAX_IMAGE_BYTES) {
      setFileError(
        `That image is ${Math.round(picked.size / 1024)} KB. The limit is 500 KB, so please compress it first.`,
      );
      setFile(null);
      e.target.value = '';
      return;
    }
    setFile(picked);
    setRemovePhoto(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setFormError('');

    const clean = {
      name: collapse(name),
      brand: collapse(brand),
      size: collapse(size),
      description: description.trim(),
    };

    const found: FieldErrors = {};
    if (clean.name.length < 1 || clean.name.length > 100) found.name = 'Enter a name (up to 100 characters).';
    if (clean.brand.length < 1 || clean.brand.length > 60) found.brand = 'Enter a brand (up to 60 characters).';
    if (clean.size.length < 1 || clean.size.length > 30) found.size = 'Enter a size like 1 L or 60 g (up to 30 characters).';
    if (!categoryId) found.category = 'Choose a category.';
    setErrors(found);
    if (found.name || found.brand || found.size || found.category) return;

    setBusy(true);
    let newPath: string | null = null;

    try {
      // 1. Upload the new photo first (if one was chosen).
      if (file) {
        const ext = ALLOWED_TYPES[file.type];
        const base = slugify(`${clean.name}-${clean.brand}-${clean.size}`) || 'product';
        const path = `${base}-${Date.now().toString(36)}.${ext}`;
        const upload = await supabase.storage.from(BUCKET).upload(path, file, {
          contentType: file.type,
          cacheControl: '31536000',
          upsert: false,
        });
        if (upload.error) throw upload.error;
        newPath = path;
      }

      const imagePath = newPath ?? (removePhoto ? null : (product?.image_path ?? null));
      const fields = {
        name: clean.name,
        brand: clean.brand,
        size: clean.size,
        category_id: categoryId,
        description: clean.description || null,
        image_path: imagePath,
      };

      // 2. Save the product.
      if (product) {
        const result = await supabase
          .from('products')
          .update({ ...fields, is_active: active })
          .eq('id', product.id)
          .select('id');
        if (result.error) throw result.error;
        if (!result.data || result.data.length === 0) {
          throw { message: 'The product was not updated. You may not have permission.' };
        }
      } else {
        const result = await supabase.from('products').insert({ ...fields, is_active: true });
        if (result.error) throw result.error;
      }

      // 3. Tidy up the old photo if it was replaced or removed (best effort).
      if (product?.image_path && product.image_path !== imagePath) {
        await supabase.storage.from(BUCKET).remove([product.image_path]);
      }

      onSaved();
    } catch (err) {
      // The product was not saved, so don't leave an orphaned photo behind.
      if (newPath) await supabase.storage.from(BUCKET).remove([newPath]);
      const e2 = err as ErrorLike;
      console.warn('[product form]', e2);
      setFormError(
        e2.code === '23505'
          ? 'A product with the same name, brand, and size already exists.'
          : friendlyError(e2),
      );
    } finally {
      setBusy(false);
    }
  }

  const shownPhoto = preview ?? (removePhoto ? null : imageUrl(product?.image_path ?? null));

  return (
    <div className="modal-backdrop">
      <form className="modal" onSubmit={submit} noValidate>
        <h2>{product ? 'Edit product' : 'Add product'}</h2>
        <p className="muted small">
          One product per exact size. "Milk 1 L" and "Milk 500 ml" are separate products.
        </p>

        {formError ? <div className="error-box">{formError}</div> : null}

        <div className="field">
          <label htmlFor="p-name">Name</label>
          <input id="p-name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
          {errors.name ? <p className="error-text">{errors.name}</p> : null}
        </div>

        <div className="form-grid">
          <div className="field">
            <label htmlFor="p-brand">Brand</label>
            <input id="p-brand" value={brand} maxLength={60} onChange={(e) => setBrand(e.target.value)} />
            {errors.brand ? <p className="error-text">{errors.brand}</p> : null}
          </div>
          <div className="field">
            <label htmlFor="p-size">Size</label>
            <input
              id="p-size"
              value={size}
              maxLength={30}
              placeholder="e.g. 1 L, 60 g"
              onChange={(e) => setSize(e.target.value)}
            />
            {errors.size ? <p className="error-text">{errors.size}</p> : null}
          </div>
        </div>

        <div className="field">
          <label htmlFor="p-category">Category</label>
          <select id="p-category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Choose a category…</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji} {c.name}
              </option>
            ))}
          </select>
          {errors.category ? <p className="error-text">{errors.category}</p> : null}
        </div>

        <div className="field">
          <label htmlFor="p-desc">Description (optional)</label>
          <textarea
            id="p-desc"
            rows={3}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <p className="hint">{description.length} / 500</p>
        </div>

        <div className="field">
          <label>Photo (optional)</label>
          <div className="photo-row">
            {shownPhoto ? (
              <img className="thumb thumb-large" src={shownPhoto} alt="" />
            ) : (
              <div className="thumb thumb-large thumb-empty">No photo</div>
            )}
            <div>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPickFile} />
              <p className="hint">
                JPG, PNG, or WebP, 500 KB maximum. Use your own photo or one you have permission to
                use, never one copied from a store's or brand's website.
              </p>
              {product?.image_path && !file ? (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={removePhoto}
                    onChange={(e) => setRemovePhoto(e.target.checked)}
                  />
                  Remove the current photo
                </label>
              ) : null}
            </div>
          </div>
          {fileError ? <p className="error-text">{fileError}</p> : null}
        </div>

        {product ? (
          <label className="check">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Visible in the app
          </label>
        ) : null}

        <div className="modal-buttons">
          <button type="button" className="btn btn-soft" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save product'}
          </button>
        </div>
      </form>
    </div>
  );
}