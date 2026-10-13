import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Supabase Client Configuration & Adapter for Kanchana Renaissance Club
 * 
 * To connect to Supabase:
 * 1. Supply VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in environment variables.
 * 2. Execute `supabase-schema.sql` in your Supabase SQL editor.
 * 
 * Notice:
 * - We never store service_role keys on the frontend.
 * - If Supabase credentials are not provided or invalid, the app explicitly operates
 *   in isolated Demo Mode.
 * - When in production mode, errors are never masked by silent fallbacks to mock data.
 */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = (): boolean => {
  if (!supabaseUrl || !supabaseAnonKey) return false;
  const url = supabaseUrl.trim();
  const key = supabaseAnonKey.trim();
  if (url === '' || key === '') return false;
  if (url.includes('your-project') || url.includes('YOUR_SUPABASE')) return false;
  if (!url.startsWith('https://')) return false;
  return true;
};

// Singleton client instance
export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface ConnectionStatus {
  isConfigured: boolean;
  isConnected: boolean;
  error?: string;
  url?: string;
}

/**
 * Actively checks whether the Supabase database connection is responsive.
 * Does not claim connectivity without genuine verification.
 */
export async function testSupabaseConnection(): Promise<ConnectionStatus> {
  if (!isSupabaseConfigured() || !supabase) {
    return {
      isConfigured: false,
      isConnected: false,
      error: 'VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not configured.',
    };
  }

  try {
    // Attempt a lightweight query against the profiles table
    const { data: _data, error } = await supabase
      .from('profiles')
      .select('count', { count: 'exact', head: true });

    if (error) {
      return {
        isConfigured: true,
        isConnected: false,
        error: error.message || 'Database error while connecting to Supabase',
        url: supabaseUrl,
      };
    }

    return {
      isConfigured: true,
      isConnected: true,
      url: supabaseUrl,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Network error';
    return {
      isConfigured: true,
      isConnected: false,
      error: message,
      url: supabaseUrl,
    };
  }
}
