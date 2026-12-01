import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  STORES,
  ageInDays,
  ageLabel,
  formatDate,
  formatPeso,
  friendlyError,
  storeName,
} from '../lib/helpers';
import { supabase } from '../lib/supabase';
import type { CurrentPriceRow, ReviewRow } from '../types';

type StatusFilter = 'all' | 'outdated' | 'fresh' | 'flagged';
type HistoryTarget = { productId: string; storeId: string; title: string };

function HistoryModal({ target, onClose }: { target: HistoryTarget; onClose: () => void }) {
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('admin_price_review')
      .select('*')
      .eq('product_id', target.productId)
      .eq('store_id', target.storeId)
      .order('observed_at', { ascending: false })
      .limit(50)
      .then(({ data, error: err }) => {
        if (cancelled) return;
        if (err) setError(friendlyError(err));
        else setRows((data ?? []) as ReviewRow[]);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [target.productId, target.storeId]);

  return (
    <div className="modal-backdrop">
      <div className="modal modal-wide">
        <h2>Price history</h2>
        <p className="muted small">{target.title}</p>
        {error ? <div className="error-box">{error}</div> : null}
        {loading ? (
          <p className="muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="muted">No history.</p>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Seen</th>
                  <th>Amount</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Reviewed by</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{formatDate(r.observed_at)}</td>
                    <td>{r.amount === null ? '—' : formatPeso(Number(r.amount))}</td>
                    <td>{r.source}</td>
                    <td>
                      <span
                        className={
                          r.status === 'verified'
                            ? 'badge badge-ok'
                            : r.status === 'rejected'
                              ? 'badge badge-danger'
                              : 'badge badge-muted'
                        }
                      >
                        {r.status}
                      </span>
                      {r.is_outdated ? <span className="badge badge-warn">flagged</span> : null}
                    </td>
                    <td>{r.reviewed_by_name ?? r.submitted_by_name ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="modal-buttons">
          <button className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function CurrentPricesPage() {
  const [rows, setRows] = useState<CurrentPriceRow[]>([]);
  const [activeProducts, setActiveProducts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [storeFilter, setStoreFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState<HistoryTarget | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [prices, products] = await Promise.all([
      supabase
        .from('admin_current_prices')
        .select('*')
        .order('product_name')
        .order('product_size')
        .limit(3000),
      supabase.from('products').select('id', { count: 'exact', head: true }).eq('is_active', true),
    ]);
    const failure = prices.error ?? products.error;
    if (failure) {
      setError(friendlyError(failure));
      setLoading(false);
      return;
    }
    setRows((prices.data ?? []) as CurrentPriceRow[]);
    setActiveProducts(products.count ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const active = rows.filter((r) => r.product_active);
    return {
      total: active.length,
      outdated: active.filter((r) => r.outdated).length,
      missing: Math.max(0, activeProducts * STORES.length - active.length),
    };
  }, [rows, activeProducts]);

  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      if (!r.product_active) return false;
      if (storeFilter !== 'all' && r.store_id !== storeFilter) return false;
      if (statusFilter === 'outdated' && !r.outdated) return false;
      if (statusFilter === 'fresh' && r.outdated) return false;
      if (statusFilter === 'flagged' && !r.flagged_outdated) return false;
      const text = `${r.product_name} ${r.product_brand} ${r.product_size}`.toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [rows, storeFilter, statusFilter, query]);

  async function setOutdated(r: CurrentPriceRow, outdated: boolean) {
    const label = `${r.product_name} ${r.product_size} at ${storeName(r.store_id)}`;
    const message = outdated
      ? `Mark the price of ${label} as outdated?\n\nShoppers will see an "Outdated" badge until you add a new price.`
      : `Remove the outdated flag from ${label}?`;
    if (!window.confirm(message)) return;

    setBusyId(r.id);
    setError('');
    setNotice('');
    const result = await supabase.rpc('admin_set_outdated', { p_id: r.id, p_outdated: outdated });
    setBusyId(null);
    if (result.error) {
      setError(friendlyError(result.error));
      return;
    }
    setNotice(outdated ? 'Marked as outdated.' : 'Flag removed.');
    await load();
  }

  return (
    <section>
      <div className="page-head">
        <h2>Current prices</h2>
        <button className="btn btn-soft" onClick={() => void load()} disabled={loading}>
          Refresh
        </button>
      </div>

      <div className="stat-row">
        <div className="stat">
          <strong>{stats.total}</strong>
          <span className="muted small">prices in force</span>
        </div>
        <div className="stat">
          <strong>{stats.outdated}</strong>
          <span className="muted small">outdated</span>
        </div>
        <div className="stat">
          <strong>{stats.missing}</strong>
          <span className="muted small">missing (product + store)</span>
        </div>
      </div>

      <div className="toolbar">
        <input
          className="search"
          placeholder="Search name, brand, size…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)}>
          <option value="all">All stores</option>
          {STORES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
          <option value="all">All prices</option>
          <option value="outdated">Outdated only</option>
          <option value="fresh">Fresh only</option>
          <option value="flagged">Flagged by an admin</option>
        </select>
      </div>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : shown.length === 0 ? (
        <div className="card empty">
          <p>No prices match.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Product</th>
                <th>Store</th>
                <th>Price</th>
                <th>Seen</th>
                <th>Source</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => {
                const stale = ageInDays(r.observed_at) > 30;
                return (
                  <tr key={r.id}>
                    <td>
                      <strong>{r.product_name}</strong>
                      <div className="muted small">
                        {r.product_brand} · {r.product_size}
                      </div>
                    </td>
                    <td>{storeName(r.store_id)}</td>
                    <td>
                      <strong>{formatPeso(Number(r.amount))}</strong>
                    </td>
                    <td>
                      {formatDate(r.observed_at)}
                      <div className="muted small">{ageLabel(r.observed_at)}</div>
                    </td>
                    <td>{r.source}</td>
                    <td>
                      {r.flagged_outdated ? (
                        <span className="badge badge-warn">Flagged outdated</span>
                      ) : stale ? (
                        <span className="badge badge-warn">Older than 30 days</span>
                      ) : (
                        <span className="badge badge-ok">Fresh</span>
                      )}
                    </td>
                    <td className="actions">
                      {r.flagged_outdated ? (
                        <button className="btn btn-soft" disabled={busyId === r.id} onClick={() => void setOutdated(r, false)}>
                          Remove flag
                        </button>
                      ) : (
                        <button className="btn btn-soft" disabled={busyId === r.id} onClick={() => void setOutdated(r, true)}>
                          Flag outdated
                        </button>
                      )}
                      <button
                        className="btn btn-soft"
                        onClick={() =>
                          setHistory({
                            productId: r.product_id,
                            storeId: r.store_id,
                            title: `${r.product_name} · ${r.product_size} · ${storeName(r.store_id)}`,
                          })
                        }
                      >
                        History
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
        A price turns outdated by itself after 30 days. To refresh one, check it in store and add it
        again on the <strong>Add prices</strong> tab (use <strong>Same</strong> if it did not change).
        Flagging is for a price you believe has already changed.
      </p>

      {history ? <HistoryModal target={history} onClose={() => setHistory(null)} /> : null}
    </section>
  );
}