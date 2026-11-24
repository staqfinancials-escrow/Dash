import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { bootstrapOrganizationForNewUser } from "@/lib/auth";
import { encryptSecret } from "@/lib/crypto";

/**
 * Exchanges the Google OAuth code for a session, bootstraps a new
 * organization + CEO membership on first sign-in, and stores the Google
 * refresh token (encrypted) against that org so the app can read its sheet
 * later without the user being present.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.session || !data.user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const { user, session } = data;
  const admin = createSupabaseAdminClient();

  const { data: existingMembership } = await admin
    .from("memberships")
    .select("org_id")
    .eq("user_id", user.id)
    .maybeSingle();

  const orgId = existingMembership?.org_id ?? (await bootstrapOrganizationForNewUser(user.id, user.email ?? ""));

  // Google only returns a refresh token when the user actually consents
  // (hence `prompt: "consent"` on the sign-in call); without it there's
  // nothing new to store, so an already-connected org just keeps its token.
  if (session.provider_refresh_token) {
    await admin.from("sheet_connections").upsert({
      org_id: orgId,
      connected_email: user.email ?? "",
      encrypted_refresh_token: encryptSecret(session.provider_refresh_token),
      updated_at: new Date().toISOString(),
    });
  }

  return NextResponse.redirect(`${origin}/`);
}
