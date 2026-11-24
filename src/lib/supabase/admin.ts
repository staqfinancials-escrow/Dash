import { createClient } from "@supabase/supabase-js";

/**
 * Service-role client for the app's own server-side code (Server Components,
 * Route Handlers). It bypasses row-level security, which is fine here — the
 * Next.js server is the trusted backend; the RLS policies in
 * supabase/migrations exist as a safety net for any future direct
 * client-side Supabase use, not as this app's primary access control.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

export function isAccountsConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}
