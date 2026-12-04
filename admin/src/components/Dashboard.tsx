import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ActivityPage } from './ActivityPage';
import { CurrentPricesPage } from './CurrentPricesPage';
import { EntryPage } from './EntryPage';
import { ImportPage } from './ImportPage';
import { ProductsPage } from './ProductsPage';
import { ReviewPage } from './ReviewPage';
import { ThemeToggle } from './ThemeToggle';

type Tab = 'products' | 'review' | 'entry' | 'current' | 'import' | 'activity';

const TABS: { id: Tab; label: string }[] = [
  { id: 'products', label: 'Products' },
  { id: 'review', label: 'Review queue' },
  { id: 'entry', label: 'Add prices' },
  { id: 'current', label: 'Current prices' },
  { id: 'import', label: 'Import' },
  { id: 'activity', label: 'Activity' },
];

export function Dashboard({ email }: { email: string }) {
  const [tab, setTab] = useState<Tab>('products');
  const [pending, setPending] = useState(0);

  // How many submitted prices are waiting for review (shown as a red badge).
  const refreshPending = useCallback(async () => {
    const result = await supabase
      .from('prices')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending');
    if (!result.error) setPending(result.count ?? 0);
  }, []);

  useEffect(() => {
    void refreshPending();
  }, [refreshPending, tab]);

  return (
    <div>
      <header className="topbar">
        <strong>🛒 PresyoCheck Admin</strong>
        <span className="topbar-right">
          <ThemeToggle />
          <span className="muted">{email}</span>
          <button className="btn btn-soft" onClick={() => void supabase.auth.signOut()}>
            Sign out
          </button>
        </span>
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'tab tab-active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            {t.id === 'review' && pending > 0 ? <span className="tab-badge">{pending}</span> : null}
          </button>
        ))}
      </nav>

      <main className="content">
        {tab === 'products' && <ProductsPage />}
        {tab === 'review' && <ReviewPage onChanged={() => void refreshPending()} />}
        {tab === 'entry' && <EntryPage />}
        {tab === 'current' && <CurrentPricesPage />}
        {tab === 'import' && <ImportPage />}
        {tab === 'activity' && <ActivityPage />}
      </main>
    </div>
  );
}