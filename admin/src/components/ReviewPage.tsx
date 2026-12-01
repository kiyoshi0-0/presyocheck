import { useCallback, useEffect, useState } from 'react';
import {
  ageLabel,
  formatDate,
  formatPeso,
  friendlyError,
  parsePeso,
} from '../lib/helpers';
import { supabase } from '../lib/supabase';
import type { ReviewRow } from '../types';

type CurrentInfo = { amount: number; observedAt: string };

export function ReviewPage({ onChanged }: { onChanged: () => void }) {
  const [rows, setRows] = useState<ReviewRow[]>([]);
  const [current, setCurrent] = useState<Map<string, CurrentInfo>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [fixes, setFixes] = useState<Record<string, string>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [pending, cur] = await Promise.all([
      supabase
        .from('admin_price_review')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(200),
      supabase.from('current_prices').select('product_id, store_id, amount, observed_at'),
    ]);

    const failure = pending.error ?? cur.error;
    if (failure) {
      setError(friendlyError(failure));
      setLoading(false);
      return;
    }

    const map = new Map<string, CurrentInfo>();
    for (const r of cur.data ?? []) {
      map.set(`${r.product_id}|${r.store_id}`, {
        amount: Number(r.amount),
        observedAt: r.observed_at,
      });
    }
    setRows((pending.data ?? []) as ReviewRow[]);
    setCurrent(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function decide(row: ReviewRow, decision: 'verified' | 'rejected') {
    setError('');
    setNotice('');
    setRowErrors((e) => ({ ...e, [row.id]: '' }));

    const submitted = Number(row.amount);
    let corrected: number | null = null;
    const fix = (fixes[row.id] ?? '').trim();

    if (decision === 'verified' && fix !== '') {
      corrected = parsePeso(fix);
      if (corrected === null) {
        setRowErrors((e) => ({
          ...e,
          [row.id]: 'Enter an amount above ₱0 up to ₱10,000, like 45 or 45.50.',
        }));
        return;
      }
    }

    const finalAmount = corrected ?? submitted;
    const cur = current.get(`${row.product_id}|${row.store_id}`);
    const label = `${row.product_name} ${row.product_size} at ${row.store_name}`;

    if (decision === 'verified') {
      const large = cur && cur.amount > 0 && Math.abs(finalAmount - cur.amount) / cur.amount > 0.5;
      const message = large
        ? `${label}\n\n${formatPeso(finalAmount)} is very different from the current price of ${formatPeso(cur.amount)}. Approve it anyway?`
        : `Approve ${formatPeso(finalAmount)} for ${label}?`;
      if (!window.confirm(message)) return;
    } else if (!window.confirm(`Reject this price for ${label}?\n\nThe shopper will see it as rejected.`)) {
      return;
    }

    setBusyId(row.id);
    const result = await supabase.rpc('admin_review_price', {
      p_id: row.id,
      p_decision: decision,
      p_amount: corrected,
    });
    setBusyId(null);

    if (result.error) {
      setError(friendlyError(result.error));
      if (/already been reviewed|not found/i.test(result.error.message)) void load();
      return;
    }

    setRows((prev) => prev.filter((r) => r.id !== row.id));
    setNotice(
      decision === 'verified'
        ? `Approved ${formatPeso(finalAmount)} for ${label}.`
        : `Rejected the price for ${label}.`,
    );
    onChanged();
    // Reload so the "current price" shown on the other cards is up to date.
    void load();
  }

  return (
    <section>
      <div className="page-head">
        <h2>Review queue</h2>
        <button className="btn btn-soft" onClick={() => void load()} disabled={loading}>
          Refresh
        </button>
      </div>
      <p className="muted small">
        Prices submitted by shoppers. Nothing here appears in the app until you approve it. Check it
        against what you know, correct the amount if needed, then approve or reject.
      </p>

      {error ? <div className="error-box">{error}</div> : null}
      {notice ? <div className="ok-box">{notice}</div> : null}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="card empty">
          <p>🎉 Nothing waiting for review.</p>
        </div>
      ) : (
        <div className="review-list">
          {rows.map((r) => {
            const submitted = Number(r.amount);
            const cur = current.get(`${r.product_id}|${r.store_id}`);
            const diff = cur ? submitted - cur.amount : null;
            const pct = cur && cur.amount > 0 && diff !== null ? (diff / cur.amount) * 100 : null;
            const big = pct !== null && Math.abs(pct) > 50;
            const older = cur ? Date.parse(r.observed_at) < Date.parse(cur.observedAt) : false;
            const busy = busyId === r.id;

            return (
              <div className="card review-card" key={r.id}>
                <div className="review-head">
                  <div>
                    <strong>
                      {r.product_name} · {r.product_size}
                    </strong>
                    <div className="muted small">
                      {r.product_brand} · {r.store_name}
                    </div>
                  </div>
                  <div className="review-amount">{formatPeso(submitted)}</div>
                </div>

                <div className="review-facts">
                  <div>
                    <span className="muted small">Current price</span>
                    <div>
                      {cur ? (
                        <>
                          {formatPeso(cur.amount)}{' '}
                          <span className="muted small">({ageLabel(cur.observedAt)})</span>
                        </>
                      ) : (
                        <span className="muted">None recorded</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <span className="muted small">Difference</span>
                    <div className={diff === null ? '' : diff > 0 ? 'pct-up' : diff < 0 ? 'pct-down' : ''}>
                      {diff === null || pct === null
                        ? '—'
                        : `${diff > 0 ? '+' : diff < 0 ? '−' : ''}${formatPeso(Math.abs(diff))} (${pct > 0 ? '+' : ''}${pct.toFixed(0)}%)`}
                    </div>
                  </div>
                  <div>
                    <span className="muted small">Seen</span>
                    <div>{formatDate(r.observed_at)}</div>
                  </div>
                  <div>
                    <span className="muted small">Submitted</span>
                    <div>
                      {ageLabel(r.created_at)} by {r.submitted_by_name ?? 'unknown'}
                    </div>
                  </div>
                </div>

                {r.note ? <p className="small">📝 {r.note}</p> : null}
                {big ? (
                  <p className="warn-text">
                    ⚠️ More than 50% different from the current price. Check for a typing mistake.
                  </p>
                ) : null}
                {older ? (
                  <p className="warn-text">
                    ℹ️ A newer price is already recorded, so approving this one will not change what
                    shoppers see. It will be kept in the price history.
                  </p>
                ) : null}

                <div className="review-actions">
                  <div className="fix">
                    <label htmlFor={`fix-${r.id}`} className="small muted">
                      Correct the amount (optional)
                    </label>
                    <input
                      id={`fix-${r.id}`}
                      className="money-input"
                      inputMode="decimal"
                      placeholder={submitted.toFixed(2)}
                      value={fixes[r.id] ?? ''}
                      onChange={(e) => setFixes((f) => ({ ...f, [r.id]: e.target.value }))}
                    />
                    {rowErrors[r.id] ? <p className="error-text">{rowErrors[r.id]}</p> : null}
                  </div>
                  <button className="btn btn-primary" disabled={busy} onClick={() => void decide(r, 'verified')}>
                    Approve
                  </button>
                  <button className="btn btn-danger" disabled={busy} onClick={() => void decide(r, 'rejected')}>
                    Reject
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="muted small">
        {rows.length} waiting · oldest first. A shopper who submitted a price can still withdraw it
        until you review it.
      </p>
    </section>
  );
}