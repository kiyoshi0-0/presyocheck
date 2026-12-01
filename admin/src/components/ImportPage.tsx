import { useCallback, useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { parseCsv } from '../lib/csv';
import {
  collapse,
  formatPeso,
  friendlyError,
  localDateString,
  observedIso,
  parsePeso,
  productKey,
  storeName,
} from '../lib/helpers';
import { supabase } from '../lib/supabase';
import type { Category, CurrentPriceRow } from '../types';

type Mode = 'products' | 'prices';
type Status = 'ok' | 'skip' | 'error';
type Phase = 'idle' | 'checked' | 'running' | 'finished';

type ProductPayload = { name: string; brand: string; size: string; category_id: string };
type PricePayload = {
  product_id: string;
  store_id: string;
  amount: number;
  observed_at: string;
  source: 'admin' | 'official';
  note: string | null;
};

type Row = {
  index: number; // 1-based data row (the line under the header is row 1)
  label: string;
  status: Status;
  message: string;
  product?: ProductPayload;
  price?: PricePayload;
  outcome?: 'saved' | 'failed';
  outcomeMessage?: string;
};

type ExistingProduct = { id: string; name: string; brand: string; size: string; is_active: boolean };
type CurrentInfo = { amount: number; observedAt: string };

const MAX_ROWS = 500;
const MAX_FILE_BYTES = 1024 * 1024;

const PRODUCT_COLUMNS = {
  name: ['name', 'productname', 'product'],
  brand: ['brand'],
  size: ['size', 'variant'],
  category: ['category', 'categoryid'],
};
const PRICE_COLUMNS = {
  name: ['name', 'productname', 'product'],
  brand: ['brand'],
  size: ['size', 'variant'],
  store: ['store', 'storeid'],
  amount: ['amount', 'price'],
  date: ['date', 'dateseen', 'observed', 'observedat', 'seen'],
  source: ['source'],
  note: ['note'],
};

function indexColumns(header: string[], wanted: Record<string, string[]>): Record<string, number> {
  const normalized = header.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const result: Record<string, number> = {};
  for (const [key, aliases] of Object.entries(wanted)) {
    result[key] = normalized.findIndex((h) => aliases.includes(h));
  }
  return result;
}

function cell(cells: string[], index: number): string {
  return index >= 0 ? (cells[index] ?? '').trim() : '';
}

function normalizeStore(text: string): string | null {
  const key = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (key === 'dali' || key === 'dalieverydaygrocery') return 'dali';
  if (key === 'alfamart') return 'alfamart';
  if (key === '7eleven' || key === 'seveneleven' || key === '711') return 'seven_eleven';
  return null;
}

function downloadText(filename: string, text: string) {
  const blob = new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function ImportPage() {
  const [mode, setMode] = useState<Mode>('products');
  const [text, setText] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [problem, setProblem] = useState('');
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const [categories, setCategories] = useState<Category[]>([]);
  const [existing, setExisting] = useState<ExistingProduct[]>([]);
  const [currentMap, setCurrentMap] = useState<Map<string, CurrentInfo>>(new Map());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    const [cats, prods, cur] = await Promise.all([
      supabase.from('categories').select('id, name, emoji').order('sort_order'),
      supabase.from('products').select('id, name, brand, size, is_active').limit(3000),
      supabase.from('admin_current_prices').select('*').limit(3000),
    ]);
    const failure = cats.error ?? prods.error ?? cur.error;
    if (failure) {
      setLoadError(friendlyError(failure));
      setLoading(false);
      return;
    }
    const map = new Map<string, CurrentInfo>();
    for (const r of (cur.data ?? []) as CurrentPriceRow[]) {
      map.set(`${r.product_id}|${r.store_id}`, { amount: Number(r.amount), observedAt: r.observed_at });
    }
    setCategories((cats.data ?? []) as Category[]);
    setExisting((prods.data ?? []) as ExistingProduct[]);
    setCurrentMap(map);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function reset() {
    setRows([]);
    setProblem('');
    setPhase('idle');
  }

  async function onPickFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    reset();
    if (file.size > MAX_FILE_BYTES) {
      setProblem('That file is larger than 1 MB. Split it into smaller files.');
      return;
    }
    setText(await file.text());
  }

  // ---- Checking the data ------------------------------------------------------------------

  function analyzeProducts(): { rows: Row[]; problem: string } {
    const table = parseCsv(text);
    if (table.length < 2) return { rows: [], problem: 'Add a header row and at least one data row.' };
    if (table.length - 1 > MAX_ROWS) {
      return { rows: [], problem: `Too many rows. Import at most ${MAX_ROWS} at a time.` };
    }
    const cols = indexColumns(table[0], PRODUCT_COLUMNS);
    const missing = Object.keys(PRODUCT_COLUMNS).filter((k) => cols[k] < 0);
    if (missing.length > 0) {
      return {
        rows: [],
        problem: `Missing column(s): ${missing.join(', ')}. The first row must be: name,brand,size,category`,
      };
    }

    const inDatabase = new Set(existing.map((p) => productKey(p.name, p.brand, p.size)));
    const inFile = new Set<string>();
    const byId = new Map(categories.map((c) => [c.id.toLowerCase(), c.id]));
    const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));

    const result = table.slice(1).map((cells, i): Row => {
      const name = collapse(cell(cells, cols.name));
      const brand = collapse(cell(cells, cols.brand));
      const size = collapse(cell(cells, cols.size));
      const categoryText = collapse(cell(cells, cols.category)).toLowerCase();
      const label = `${name || '(no name)'} · ${size || '?'}`;
      const fail = (message: string): Row => ({ index: i + 1, label, status: 'error', message });

      if (name.length < 1 || name.length > 100) return fail('Name is required (up to 100 characters).');
      if (brand.length < 1 || brand.length > 60) return fail('Brand is required (up to 60 characters).');
      if (size.length < 1 || size.length > 30) return fail('Size is required (up to 30 characters).');
      const categoryId = byId.get(categoryText) ?? byName.get(categoryText);
      if (!categoryId) {
        return fail(`Unknown category "${cell(cells, cols.category)}". Use a category name from the Products tab.`);
      }

      const key = productKey(name, brand, size);
      if (inFile.has(key)) return fail('Duplicate: the same product appears earlier in this file.');
      inFile.add(key);
      if (inDatabase.has(key)) {
        return { index: i + 1, label, status: 'skip', message: 'Already exists, will be skipped.' };
      }
      return {
        index: i + 1,
        label,
        status: 'ok',
        message: 'Ready to add.',
        product: { name, brand, size, category_id: categoryId },
      };
    });
    return { rows: result, problem: '' };
  }

  function analyzePrices(): { rows: Row[]; problem: string } {
    const table = parseCsv(text);
    if (table.length < 2) return { rows: [], problem: 'Add a header row and at least one data row.' };
    if (table.length - 1 > MAX_ROWS) {
      return { rows: [], problem: `Too many rows. Import at most ${MAX_ROWS} at a time.` };
    }
    const cols = indexColumns(table[0], PRICE_COLUMNS);
    const required = ['name', 'brand', 'size', 'store', 'amount'];
    const missing = required.filter((k) => cols[k] < 0);
    if (missing.length > 0) {
      return {
        rows: [],
        problem: `Missing column(s): ${missing.join(', ')}. The first row must include: name,brand,size,store,amount (and optionally date,source,note)`,
      };
    }

    const productByKey = new Map(existing.map((p) => [productKey(p.name, p.brand, p.size), p]));
    const today = localDateString();
    const seen = new Set<string>();

    const result = table.slice(1).map((cells, i): Row => {
      const name = collapse(cell(cells, cols.name));
      const brand = collapse(cell(cells, cols.brand));
      const size = collapse(cell(cells, cols.size));
      const storeText = cell(cells, cols.store);
      const label = `${name || '(no name)'} · ${size || '?'} · ${storeText || '?'}`;
      const fail = (message: string): Row => ({ index: i + 1, label, status: 'error', message });

      if (!name || !brand || !size) return fail('Name, brand, and size are required.');
      const product = productByKey.get(productKey(name, brand, size));
      if (!product) {
        return fail('Product not found. Name, brand, and size must match exactly (capital letters do not matter).');
      }
      if (!product.is_active) return fail('This product is hidden. Show it on the Products tab first.');

      const storeId = normalizeStore(storeText);
      if (!storeId) return fail('Unknown store. Use DALI, Alfamart, or 7-Eleven.');

      const amount = parsePeso(cell(cells, cols.amount));
      if (amount === null) return fail('Invalid amount. Use a number above 0 up to 10000, like 45 or 45.50.');

      const dateText = cell(cells, cols.date) || today;
      const observed = observedIso(dateText);
      if (!observed) return fail('Invalid date. Use YYYY-MM-DD, and not a future date.');

      const sourceText = (cell(cells, cols.source) || 'admin').toLowerCase();
      if (sourceText !== 'admin' && sourceText !== 'official') return fail('Source must be admin or official.');
      const source: 'admin' | 'official' = sourceText === 'official' ? 'official' : 'admin';

      const note = cell(cells, cols.note);
      if (note.length > 100) return fail('The note is longer than 100 characters.');

      const dupKey = `${product.id}|${storeId}|${dateText}`;
      if (seen.has(dupKey)) return fail('Duplicate: this product, store, and date appear earlier in the file.');
      seen.add(dupKey);

      const cur = currentMap.get(`${product.id}|${storeId}`);
      if (cur && cur.amount === amount && localDateString(new Date(cur.observedAt)) === dateText) {
        return { index: i + 1, label, status: 'skip', message: 'Already recorded for that date, will be skipped.' };
      }

      const daysOld = Math.floor((Date.now() - Date.parse(observed)) / 86_400_000);
      return {
        index: i + 1,
        label,
        status: 'ok',
        message:
          `${formatPeso(amount)} at ${storeName(storeId)}, seen ${dateText}.` +
          (daysOld > 30 ? ' Older than 30 days, so it will show as outdated.' : ''),
        price: { product_id: product.id, store_id: storeId, amount, observed_at: observed, source, note: note || null },
      };
    });
    return { rows: result, problem: '' };
  }

  function check() {
    const analysis = mode === 'products' ? analyzeProducts() : analyzePrices();
    setRows(analysis.rows);
    setProblem(analysis.problem);
    setPhase(analysis.rows.length > 0 ? 'checked' : 'idle');
  }

  // ---- Saving -------------------------------------------------------------------------------

  async function runImport() {
    const todo = rows.filter((r) => r.status === 'ok');
    if (todo.length === 0) return;
    const noun = mode === 'products' ? 'product' : 'price';
    if (!window.confirm(`Import ${todo.length} ${noun}${todo.length === 1 ? '' : 's'}?`)) return;

    setPhase('running');
    setProgress({ done: 0, total: todo.length });
    const outcomes = new Map<number, { ok: boolean; message: string }>();

    if (mode === 'products') {
      for (let i = 0; i < todo.length; i += 50) {
        const batch = todo.slice(i, i + 50);
        const payloads = batch.map((r) => r.product as ProductPayload);
        const bulk = await supabase.from('products').insert(payloads);
        if (!bulk.error) {
          for (const r of batch) outcomes.set(r.index, { ok: true, message: 'Saved.' });
        } else {
          // One bad row spoils a whole batch, so retry row by row to find it.
          for (const r of batch) {
            const single = await supabase.from('products').insert(r.product as ProductPayload);
            outcomes.set(
              r.index,
              single.error ? { ok: false, message: friendlyError(single.error) } : { ok: true, message: 'Saved.' },
            );
          }
        }
        setProgress({ done: Math.min(i + 50, todo.length), total: todo.length });
      }
    } else {
      for (let i = 0; i < todo.length; i += 5) {
        const chunk = todo.slice(i, i + 5);
        await Promise.all(
          chunk.map(async (r) => {
            const p = r.price as PricePayload;
            const result = await supabase.rpc('admin_add_price', {
              p_product_id: p.product_id,
              p_store_id: p.store_id,
              p_amount: p.amount,
              p_observed_at: p.observed_at,
              p_source: p.source,
              p_note: p.note,
            });
            outcomes.set(
              r.index,
              result.error ? { ok: false, message: friendlyError(result.error) } : { ok: true, message: 'Saved.' },
            );
          }),
        );
        setProgress({ done: Math.min(i + 5, todo.length), total: todo.length });
      }
    }

    setRows((prev) =>
      prev.map((r) => {
        const o = outcomes.get(r.index);
        return o ? { ...r, outcome: o.ok ? 'saved' : 'failed', outcomeMessage: o.message } : r;
      }),
    );
    setPhase('finished');
    await load(); // refresh the product and price lists used for checking
  }

  const okCount = rows.filter((r) => r.status === 'ok').length;
  const skipCount = rows.filter((r) => r.status === 'skip').length;
  const errorCount = rows.filter((r) => r.status === 'error').length;
  const savedCount = rows.filter((r) => r.outcome === 'saved').length;
  const failedCount = rows.filter((r) => r.outcome === 'failed').length;

  const today = localDateString();

  return (
    <section>
      <div className="page-head">
        <h2>Import from CSV</h2>
      </div>
      <p className="muted small">
        A CSV file is a spreadsheet saved as text (in Excel or Google Sheets: File → Save as → CSV).
        Paste it below or choose a file, <strong>check it</strong>, then import. Nothing is saved
        until you have seen the check results. Import only prices you actually saw, or took from an
        official source.
      </p>

      {loadError ? <div className="error-box">{loadError}</div> : null}

      <div className="seg">
        <button
          className={mode === 'products' ? 'btn btn-primary' : 'btn btn-soft'}
          disabled={phase === 'running'}
          onClick={() => {
            setMode('products');
            reset();
          }}
        >
          Products
        </button>
        <button
          className={mode === 'prices' ? 'btn btn-primary' : 'btn btn-soft'}
          disabled={phase === 'running'}
          onClick={() => {
            setMode('prices');
            reset();
          }}
        >
          Prices
        </button>
      </div>

      <div className="card help">
        {mode === 'products' ? (
          <>
            <p>
              <strong>Columns:</strong> <code>name, brand, size, category</code>. The category is a
              name from the Products tab (like <code>Dairy</code>). Products that already exist are
              skipped. Photos are added afterwards with Edit.
            </p>
            <button
              className="btn btn-soft"
              onClick={() =>
                downloadText(
                  'products-template.csv',
                  'name,brand,size,category\nExample Product,Example Brand,1 L,Dairy\n',
                )
              }
            >
              Download a template
            </button>
          </>
        ) : (
          <>
            <p>
              <strong>Columns:</strong> <code>name, brand, size, store, amount</code>, and
              optionally <code>date, source, note</code>. The product must already exist (the name,
              brand, and size must match). Store: DALI, Alfamart, or 7-Eleven. Date: YYYY-MM-DD
              (blank means today). Source: <code>admin</code> or <code>official</code> (blank means
              admin).
            </p>
            <button
              className="btn btn-soft"
              onClick={() =>
                downloadText(
                  'prices-template.csv',
                  `name,brand,size,store,amount,date,source,note\nExample Product,Example Brand,1 L,DALI,99.00,${today},admin,receipt\n`,
                )
              }
            >
              Download a template
            </button>
          </>
        )}
      </div>

      <div className="field">
        <label htmlFor="csv-text">CSV data</label>
        <textarea
          id="csv-text"
          className="mono"
          rows={9}
          spellCheck={false}
          value={text}
          disabled={phase === 'running'}
          onChange={(e) => {
            setText(e.target.value);
            reset();
          }}
          placeholder={
            mode === 'products'
              ? 'name,brand,size,category\n…'
              : 'name,brand,size,store,amount,date\n…'
          }
        />
        <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => void onPickFile(e)} />
      </div>

      <div className="toolbar">
        <button
          className="btn btn-primary"
          disabled={loading || phase === 'running' || text.trim() === ''}
          onClick={check}
        >
          Check data
        </button>
        <button
          className="btn btn-soft"
          disabled={phase === 'running' || (text === '' && rows.length === 0)}
          onClick={() => {
            setText('');
            reset();
          }}
        >
          Clear
        </button>
      </div>

      {problem ? <div className="error-box">{problem}</div> : null}

      {rows.length > 0 ? (
        <>
          <div className="stat-row">
            <div className="stat">
              <strong>{okCount}</strong>
              <span className="muted small">ready to import</span>
            </div>
            <div className="stat">
              <strong>{skipCount}</strong>
              <span className="muted small">skipped</span>
            </div>
            <div className="stat">
              <strong>{errorCount}</strong>
              <span className="muted small">with problems</span>
            </div>
            {phase === 'finished' ? (
              <>
                <div className="stat">
                  <strong>{savedCount}</strong>
                  <span className="muted small">saved</span>
                </div>
                <div className="stat">
                  <strong>{failedCount}</strong>
                  <span className="muted small">failed</span>
                </div>
              </>
            ) : null}
          </div>

          {phase === 'running' ? (
            <div className="card">
              <p>
                Importing {progress.done} of {progress.total}…
              </p>
              <div className="progress">
                <div style={{ width: `${progress.total === 0 ? 0 : (progress.done / progress.total) * 100}%` }} />
              </div>
            </div>
          ) : null}

          {phase === 'checked' ? (
            <div className="toolbar">
              <button className="btn btn-primary" disabled={okCount === 0} onClick={() => void runImport()}>
                Import {okCount} {mode === 'products' ? 'product' : 'price'}
                {okCount === 1 ? '' : 's'}
              </button>
              {errorCount > 0 ? (
                <span className="warn-text">Rows with problems will not be imported. Fix them in the data and check again.</span>
              ) : null}
            </div>
          ) : null}

          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Item</th>
                  <th>Check</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.index} className={r.status === 'error' ? 'row-error' : ''}>
                    <td>{r.index}</td>
                    <td>{r.label}</td>
                    <td>
                      {r.outcome ? (
                        <span className={r.outcome === 'saved' ? 'badge badge-ok' : 'badge badge-danger'}>
                          {r.outcome === 'saved' ? 'Saved' : 'Failed'}
                        </span>
                      ) : (
                        <span
                          className={
                            r.status === 'ok'
                              ? 'badge badge-ok'
                              : r.status === 'skip'
                                ? 'badge badge-muted'
                                : 'badge badge-danger'
                          }
                        >
                          {r.status === 'ok' ? 'OK' : r.status === 'skip' ? 'Skip' : 'Problem'}
                        </span>
                      )}
                    </td>
                    <td>{r.outcome === 'failed' ? (r.outcomeMessage ?? r.message) : r.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </section>
  );
}