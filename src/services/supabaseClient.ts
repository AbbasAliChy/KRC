/**
 * Supabase Client Configuration & Adapter
 * 
 * To connect to your Supabase project in production:
 * 1. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment (.env).
 * 2. Run the provided `supabase-schema.sql` in your Supabase SQL Editor.
 * 3. The dataService can switch seamlessly between Mock repository and Supabase.
 */

export const isSupabaseConfigured = (): boolean => {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return Boolean(url && anonKey && !url.includes('YOUR_SUPABASE'));
};

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export const getSupabaseConfig = (): SupabaseConfig => {
  return {
    url: import.meta.env.VITE_SUPABASE_URL || '',
    anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  };
};
