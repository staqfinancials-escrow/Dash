import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Auth-only client for Server Components and Route Handlers: reads/refreshes
 * the signed-in user's session from cookies. Data access (organizations,
 * memberships, sheet_connections) goes through admin.ts instead — see its
 * comment for why.
 */
export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component render, where cookies can't be
          // written — middleware.ts refreshes the session cookie instead.
        }
      },
    },
  });
}
