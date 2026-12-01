// The admin dashboard's connection to Supabase.
// It uses the public (publishable) key only. What an administrator may do is decided by
// the database rules, never by this website. The login is kept only for this browser tab.
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error('Missing Supabase settings. Check admin/.env, then restart with: npm run dev');
}

export const supabase = createClient(url, key, {
  auth: {
    storage: window.sessionStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});