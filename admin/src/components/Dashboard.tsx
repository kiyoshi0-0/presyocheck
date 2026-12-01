import { supabase } from '../lib/supabase';
import { ProductsPage } from './ProductsPage';

export function Dashboard({ email }: { email: string }) {
  return (
    <div>
      <header className="topbar">
        <strong>🛒 PresyoCheck Admin</strong>
        <span className="topbar-right">
          <span className="muted">{email}</span>
          <button className="btn btn-soft" onClick={() => void supabase.auth.signOut()}>
            Sign out
          </button>
        </span>
      </header>

      <nav className="tabs">
        <button className="tab tab-active">Products</button>
        <button className="tab" disabled title="Coming in the next step">
          Review queue
        </button>
        <button className="tab" disabled title="Coming in the next step">
          Add prices
        </button>
      </nav>

      <main className="content">
        <ProductsPage />
      </main>
    </div>
  );
}