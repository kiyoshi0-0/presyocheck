import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  STORES,
  ageInDays,
  ageLabel,
  formatPeso,
  friendlyError,
  localDateString,
  observedIso,
  parsePeso,
  storeName,
} from '../lib/helpers';
import { supabase } from '../lib/supabase';
import type { Category, CurrentPriceRow } from '../types';

type ProductLite = { id: string; name: string; brand: string; size: string; category_id: string };
type Failure = { name: string; message: string };
type CurrentInfo = { amount: number; observedAt: string };

export function EntryPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductLite[]>([]);
  const [currentRows, setCurrentRows] = useState<CurrentPriceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [storeId, setStoreId] = useState<string>('dali');
  const [dateText, setDateText] = useState(localDateString());
  const [source, setSource] = useState<'admin' | 'official'>('admin');
  const [note, setNote] = useState('');
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('all');

  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [summary, setSummary] = useState('');
  const [failures, setFailures] = useState<Failure[]>([]);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const [cats, prods, cur] = await Promise.all([
      supabase.from('categories').select('id, name, emoji').order('sort_order'),
      supabase
        .from('products')
        .select('id, name, brand, size, category_id')
        .eq('is_active', true)
        .order('name')
        .order('size')
        .limit(1000),
      supabase.from('admin_current_prices').select('*').limit(3000),
    ]);
    const failure = cats.error ?? prods.error ?? cur.error;
    if (failure) {
      setLoadError(friendlyError(failure));
      setLoading(false);
      return;
    }
    setCategories((cats.data ?? []) as Category[]);
    setProducts((prods.data ?? []) as ProductLite[]);
    setCurrentRows((cur.data ?? []) as CurrentPriceRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const currentForStore = useMemo(() => {
    const map = new Map<string, CurrentInfo>();
    for (const r of currentRows) {
      if (r.store_id === storeId) {
        map.set(r.product_id, { amount: Number(r.amount), observedAt: r.observed_at });
      }
    }
    return map;
  }, [currentRows, storeId]);

  const visible = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      if (categoryId !== 'all' && p.category_id !== categoryId) return false;
      const text = `${p.name} ${p.brand} ${p.size}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [products, query, categoryId]);

  const observed = observedIso(dateText);
  const chosenMs = observed ? Date.parse(observed) : null;
  const enteredCount = Object.values(inputs).filter((v) => v.trim() !== '').length;

  function changeStore(next: string) {
    // Typed prices belong to one store, so start fresh when the store changes.
    setStoreId(next);
    setInputs({});
    setRowErrors({});
    setSummary('');
    setFailures([]);
    setFormError('');
  }

  function setInput(productId: string, value: string) {
    setInputs((prev) => ({ ...prev, [productId]: value }));
    setRowErrors((prev) => (prev[productId] ? { ...prev, [productId]: '' } : prev));
  }

  // Fill the visible rows that already have a price with that same price ("still true today").
  function fillUnchanged() {
    setInputs((prev) => {
      const next = { ...prev };
      for (const p of visible) {
        const cur = currentForStore.get(p.id);
        if (cur && (next[p.id] ?? '').trim() === '') next[p.id] = cur.amount.toFixed(2);
      }
      return next;
    });
  }

  async function save() {
    setFormError('');
    setSummary('');
    setFailures([]);

    const iso = observedIso(dateText);
    if (!iso) {
      setFormError('Choose a valid date that is not in the future.');
      return;
    }

    const errors: Record<string, string> = {};
    const list: { productId: string; label: string; amount: number }[] = [];
    for (const p of products) {
      const text = (inputs[p.id] ?? '').trim();
      if (text === '') continue;
      const amount = parsePeso(text);
      if (amount === null) {
        errors[p.id] = 'Enter an amount above ₱0 up to ₱10,000, like 45 or 45.50.';
        continue;
      }
      list.push({ productId: p.id, label: `${p.name} ${p.size}`, amount });
    }
    setRowErrors(errors);
    if (Object.keys(errors).length > 0) {
      setFormError('Fix the highlighted prices first.');
      return;
    }
    if (list.length === 0) {
      setFormError('Enter at least one price.');
      return;
    }

    const ok = window.confirm(
      `Save ${list.length} price${list.length === 1 ? '' : 's'} for ${storeName(storeId)}, seen on ${dateText}?\n\nThey go live in the app immediately.`,
    );
    if (!ok) return;

    setSaving(true);
    setProgress({ done: 0, total: list.length });
    const saved: string[] = [];
    const failed: Failure[] = [];

    for (let i = 0; i < list.length; i += 5) {
      const chunk = list.slice(i, i + 5);
      await Promise.all(
        chunk.map(async (item) => {
          const result = await supabase.rpc('admin_add_price', {
            p_product_id: item.productId,
            p_store_id: storeId,
            p_amount: item.amount,
            p_observed_at: iso,
            p_source: source,
            p_note: note.trim() === '' ? null : note.trim(),
          });
          if (result.error) {
            console.warn('[add price]', item.label, result.error);
            failed.push({ name: item.label, message: friendlyError(result.error) });
          } else {
            saved.push(item.productId);
          }
        }),
      );
      setProgress({ done: Math.min(i + 5, list.length), total: list.length });
    }

    setInputs((prev) => {
      const next = { ...prev };
      for (const id of saved) delete next[id];
      return next;
    });
    setSummary(
      `${saved.length} price${saved.length === 1 ? '' : 's'} saved for ${storeName(storeId)}.` +
        (failed.length > 0 ? ` ${failed.length} could not be saved.` : ''),
    );
    setFailures(failed);
    await load();
    setSaving(false);
  }

  return (
    <section>
      <div className="page-head">
        <h2>Add prices</h2>
        <button className="btn btn-soft" onClick={() => void load()} disabled={loading || saving}>
          Refresh
        </button>
      </div>
      <p className="muted small">
        Type the prices you saw, one store at a time. Only enter prices you actually saw in store, or
        took from an official source. To confirm that a price is <strong>unchanged</strong>, use{' '}
        <strong>Same</strong>: it saves a new dated entry, so the price does not become outdated.
      </p>

      {loadError ? <div className="error-box">{loadError}</div> : null}
      {formError ? <div className="error-box">{formError}</div> : null}
      {summary ? <div className="ok-box">{summary}</div> : null}
      {failures.length > 0 ? (
        <div className="error-box">
          Could not save:
          <ul>
            {failures.map((f, i) => (
              <li key={`${f.name}-${i}`}>
                {f.name}: {f.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="card entry-settings">
        <div className="field">
          <label htmlFor="e-store">Store</label>
          <select id="e-store" value={storeId} onChange={(e) => changeStore(e.target.value)} disabled={saving}>
            {STORES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="e-date">Date seen</label>
          <input
            id="e-date"
            type="date"
            value={dateText}
            max={localDateString()}
            onChange={(e) => setDateText(e.target.value)}
            disabled={saving}
          />
        </div>
        <div className="field">
          <label htmlFor="e-source">Source</label>
          <select
            id="e-source"
            value={source}
            onChange={(e) => setSource(e.target.value === 'official' ? 'official' : 'admin')}
            disabled={saving}
          >
            <option value="admin">I saw it in store / on a receipt</option>
            <option value="official">Official source (flyer, catalog)</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="e-note">Note for all (optional)</label>
          <input
            id="e-note"
            maxLength={100}
            placeholder="e.g. Cavite branch, receipt 12/02"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={saving}
          />
        </div>
      </div>

      {observed === null ? (
        <div className="error-box">Choose a valid date that is not in the future.</div>
      ) : dateText !== localDateString() ? (
        <p className="warn-text">
          ℹ️ A price dated in the past only becomes the current price if it is newer than the one
          already recorded.
        </p>
      ) : null}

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
        <button className="btn btn-soft" onClick={fillUnchanged} disabled={saving}>
          Fill unchanged (shown rows)
        </button>
        <button
          className="btn btn-soft"
          onClick={() => {
            setInputs({});
            setRowErrors({});
          }}
          disabled={saving || enteredCount === 0}
        >
          Clear all
        </button>
      </div>

      {loading ? (
        <p className="muted">Loading products…</p>
      ) : visible.length === 0 ? (
        <div className="card empty">
          <p>No products match.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Product</th>
                <th>Current price at {storeName(storeId)}</th>
                <th>New price (₱)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => {
                const cur = currentForStore.get(p.id);
                const text = inputs[p.id] ?? '';
                const parsed = text.trim() === '' ? null : parsePeso(text);
                const pct = parsed !== null && cur && cur.amount > 0 ? ((parsed - cur.amount) / cur.amount) * 100 : null;
                const big = pct !== null && Math.abs(pct) > 50;
                const wontReplace = parsed !== null && cur && chosenMs !== null && chosenMs < Date.parse(cur.observedAt);
                const stale = cur ? ageInDays(cur.observedAt) > 30 : false;
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <div className="muted small">
                        {p.brand} · {p.size}
                      </div>
                    </td>
                    <td>
                      {cur ? (
                        <>
                          {formatPeso(cur.amount)}{' '}
                          <span className={stale ? 'badge badge-warn' : 'muted small'}>
                            {stale ? `outdated · ${ageLabel(cur.observedAt)}` : ageLabel(cur.observedAt)}
                          </span>
                        </>
                      ) : (
                        <span className="muted">No price yet</span>
                      )}
                    </td>
                    <td>
                      <input
                        className="money-input"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={text}
                        disabled={saving}
                        onChange={(e) => setInput(p.id, e.target.value)}
                      />
                      {rowErrors[p.id] ? <p className="error-text">{rowErrors[p.id]}</p> : null}
                      {big ? <p className="warn-text">⚠️ {pct!.toFixed(0)}% change</p> : null}
                      {wontReplace ? (
                        <p className="warn-text">ℹ️ A newer price exists, so this will not become current.</p>
                      ) : null}
                    </td>
                    <td>
                      {cur ? (
                        <button
                          className="btn btn-soft"
                          disabled={saving}
                          onClick={() => setInput(p.id, cur.amount.toFixed(2))}
                        >
                          Same
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="sticky-bar">
        <span>
          {saving
            ? `Saving ${progress.done} of ${progress.total}…`
            : `${enteredCount} price${enteredCount === 1 ? '' : 's'} ready to save`}
        </span>
        {saving ? (
          <div className="progress">
            <div style={{ width: `${progress.total === 0 ? 0 : (progress.done / progress.total) * 100}%` }} />
          </div>
        ) : null}
        <button className="btn btn-primary" onClick={() => void save()} disabled={saving || enteredCount === 0}>
          Save prices
        </button>
      </div>
    </section>
  );
}