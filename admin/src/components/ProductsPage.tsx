import { useCallback, useEffect, useMemo, useState } from 'react';
import { friendlyError, imageUrl } from '../lib/helpers';
import { supabase } from '../lib/supabase';
import type { Category, ProductRow } from '../types';
import { ProductForm } from './ProductForm';

type Editing = ProductRow | 'new' | null;

export function ProductsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [priceCounts, setPriceCounts] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [showHidden, setShowHidden] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [cats, prods, prices] = await Promise.all([
      supabase.from('categories').select('id, name, emoji').order('sort_order'),
      supabase
        .from('products')
        .select('id, name, brand, size, category_id, description, image_path, is_active')
        .order('name')
        .order('size')
        .limit(1000),
      supabase.from('current_prices').select('product_id, store_id'),
    ]);

    const failure = cats.error ?? prods.error ?? prices.error;
    if (failure) {
      setError(friendlyError(failure));
      setLoading(false);
      return;
    }

    const counts = new Map<string, number>();
    for (const row of prices.data ?? []) {
      counts.set(row.product_id, (counts.get(row.product_id) ?? 0) + 1);
    }

    setCategories((cats.data ?? []) as Category[]);
    setProducts((prods.data ?? []) as ProductRow[]);
    setPriceCounts(counts);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const categoryLabel = useMemo(
    () => new Map(categories.map((c) => [c.id, `${c.emoji} ${c.name}`])),
    [categories],
  );

  const rows = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      if (!showHidden && !p.is_active) return false;
      if (categoryId !== 'all' && p.category_id !== categoryId) return false;
      const text = `${p.name} ${p.brand} ${p.size}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [products, query, categoryId, showHidden]);

  async function toggleActive(p: ProductRow) {
    const hiding = p.is_active;
    const message = hiding
      ? `Hide "${p.name} ${p.size}" from the app?\n\nShoppers will no longer see it. Grocery lists that contain it will show it as unavailable. You can show it again later.`
      : `Show "${p.name} ${p.size}" in the app again?`;
    if (!window.confirm(message)) return;

    setBusyId(p.id);
    setNotice('');
    setError('');
    const result = await supabase
      .from('products')
      .update({ is_active: !p.is_active })
      .eq('id', p.id)
      .select('id');
    setBusyId(null);

    if (result.error) {
      setError(friendlyError(result.error));
      return;
    }
    if (!result.data || result.data.length === 0) {
      setError('The change was not saved. You may not have permission.');
      return;
    }
    setNotice(hiding ? 'Product hidden.' : 'Product is visible again.');
    await load();
  }

  return (
    <section>
      <div className="page-head">
        <h2>Products</h2>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          + Add product
        </button>
      </div>

      <div className="toolbar">
        <input
          className="search"
          placeholder="Search name, brand, size…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.name}
            </option>
          ))}
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={showHidden}
            onChange={(e) => setShowHidden(e.target.checked)}
          />
          Show hidden products
        </label>
        <button className="btn btn-soft" onClick={() => void load()} disabled={loading}>
          Refresh
        </button>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      {loading ? (
        <p className="muted">Loading products…</p>
      ) : rows.length === 0 ? (
        <div className="card empty">
          <p>No products match.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Name</th>
                <th>Brand</th>
                <th>Size</th>
                <th>Category</th>
                <th>Prices</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const url = imageUrl(p.image_path);
                const count = priceCounts.get(p.id) ?? 0;
                return (
                  <tr key={p.id} className={p.is_active ? '' : 'row-hidden'}>
                    <td>
                      {url ? (
                        <img className="thumb" src={url} alt="" loading="lazy" />
                      ) : (
                        <div className="thumb thumb-empty">—</div>
                      )}
                    </td>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td>{p.brand}</td>
                    <td>{p.size}</td>
                    <td>{categoryLabel.get(p.category_id) ?? p.category_id}</td>
                    <td>
                      <span className={count === 0 ? 'badge badge-warn' : 'badge'}>
                        {count} of 3 stores
                      </span>
                    </td>
                    <td>
                      <span className={p.is_active ? 'badge badge-ok' : 'badge badge-muted'}>
                        {p.is_active ? 'Visible' : 'Hidden'}
                      </span>
                    </td>
                    <td className="actions">
                      <button className="btn btn-soft" onClick={() => setEditing(p)}>
                        Edit
                      </button>
                      <button
                        className={p.is_active ? 'btn btn-danger' : 'btn btn-soft'}
                        disabled={busyId === p.id}
                        onClick={() => void toggleActive(p)}
                      >
                        {p.is_active ? 'Hide' : 'Show'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="muted small">
        {rows.length} shown · {products.length} total. Products are never deleted, only hidden, so
        old lists and price history stay intact.
      </p>

      {editing ? (
        <ProductForm
          product={editing === 'new' ? null : editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            setNotice('Saved.');
            void load();
          }}
        />
      ) : null}
    </section>
  );
}