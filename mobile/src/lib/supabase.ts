// src/lib/supabase.ts
// The ONE place where the app connects to Supabase. Every screen imports `supabase` from here.
import 'expo-sqlite/localStorage/install'; // gives the app a place to remember the login session
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Missing Supabase settings. Check that mobile/.env has EXPO_PUBLIC_SUPABASE_URL and ' +
      'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then restart with: npx expo start --clear',
  );
}

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true, // keeps users signed in by renewing their session
    persistSession: true,
    detectSessionInUrl: false, // we are an app, not a website
    flowType: 'pkce', // email links carry a one-time code, never the login tokens themselves
  },
});

// Only renew sessions while the app is open and visible (saves battery).
AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});