import { useCallback, useEffect, useState } from 'react';
import { formatDateTime, formatPeso, friendlyError, storeName } from '../lib/helpers';
import { supabase } from '../lib/supabase';

type AuditRow = {
  id: number;
  actor: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
};

const ACTION_LABELS: Record<string, string> = {
  add_price: 'Added a price',
  verify_price: 'Approved a submitted price',
  reject_price: 'Rejected a submitted price',
  flag_outdated: 'Flagged a price outdated',
  unflag_outdated: 'Removed an outdated flag',
  add_product: 'Added a product',
  edit_product: 'Edited a product',
  deactivate_product: 'Hid a product',
  reactivate_product: 'Showed a product again',
};

function describe(row: AuditRow): string {
  const d = row.details ?? {};
  const parts: string[] = [];

  if (row.entity === 'price') {
    if (typeof d.store_id === 'string') parts.push(storeName(d.store_id));
    const amount = typeof d.amount === 'number' ? d.amount : typeof d.final_amount === 'number' ? d.final_amount : null;
    if (amount !== null) parts.push(formatPeso(amount));
    if (
      typeof d.submitted_amount === 'number' &&
      typeof d.final_amount === 'number' &&
      d.submitted_amount !== d.final_amount
    ) {
      parts.push(`(submitted ${formatPeso(d.submitted_amount)})`);
    }
  } else if (row.entity === 'product') {
    const source = (typeof d.after === 'object' && d.after !== null ? d.after : d) as Record<string, unknown>;
    if (typeof source.name === 'string') parts.push(source.name);
    if (typeof source.size === 'string') parts.push(source.size);
  }
  return parts.join(' · ');
}

export function ActivityPage() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const log = await supabase
      .from('audit_log')
      .select('id, actor, action, entity, entity_id, details, created_at')
      .order('id', { ascending: false })
      .limit(200);
    if (log.error) {
      setError(friendlyError(log.error));
      setLoading(false);
      return;
    }
    const data = (log.data ?? []) as AuditRow[];

    const actorIds = [...new Set(data.map((r) => r.actor).filter((a): a is string => a !== null))];
    const map = new Map<string, string>();
    if (actorIds.length > 0) {
      const profiles = await supabase.from('profiles').select('id, display_name').in('id', actorIds);
      for (const p of profiles.data ?? []) map.set(p.id, p.display_name);
    }
    setRows(data);
    setNames(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section>
      <div className="page-head">
        <h2>Activity</h2>
        <button className="btn btn-soft" onClick={() => void load()} disabled={loading}>
          Refresh
        </button>
      </div>
      <p className="muted small">The latest 200 administrator actions. Entries cannot be edited or deleted.</p>

      {error ? <div className="error-box">{error}</div> : null}

      {loading ? (
        <p className="muted">Loading…</p>
      ) : rows.length === 0 ? (
        <div className="card empty">
          <p>No activity yet.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>What</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{formatDateTime(r.created_at)}</td>
                  <td>{r.actor ? (names.get(r.actor) ?? 'Unknown') : 'Deleted account'}</td>
                  <td>{ACTION_LABELS[r.action] ?? r.action}</td>
                  <td>{describe(r)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}