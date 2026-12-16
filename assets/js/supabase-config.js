/**
 * supabase-config.js — Central Supabase database configuration.
 *
 * Fill in your Supabase Project URL and anon public key from:
 * Supabase Dashboard -> Project Settings -> API
 */
export const SUPABASE_CONFIG = {
  url: 'https://lorgoyyycprekjeckggy.supabase.co',     // e.g. 'https://xyzcompany.supabase.co'
  anonKey: 'sb_publishable_3oBS3-cqnRGUpFKS9LnE7w_uUPheslS'  // e.g. 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
};

export function isSupabaseConfigured() {
  return Boolean(SUPABASE_CONFIG.url?.trim() && SUPABASE_CONFIG.anonKey?.trim());
}
