import { createSupabaseAdminClient } from "./supabase/admin";
import { createSupabaseServerClient } from "./supabase/server";

export type Role = "ceo" | "department_head" | "staff";

export interface Membership {
  userId: string;
  email: string;
  orgId: string;
  role: Role;
  /** Lending-pack area ids this person is scoped to. Ignored for 'ceo', who sees every area. */
  areaIds: string[];
}

/** The signed-in user's membership, or null if nobody is signed in. Never auto-creates one. */
export async function getCurrentMembership(): Promise<Membership | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("memberships")
    .select("org_id, role, area_ids")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    userId: user.id,
    email: user.email ?? "",
    orgId: data.org_id,
    role: data.role,
    areaIds: data.area_ids ?? [],
  };
}

/**
 * First sign-in for a user with no membership anywhere: they become the CEO
 * of a brand-new organization. There's no invite flow yet (section 8 doesn't
 * ask for one), so adding a department head or staff member today means
 * inserting their membership row directly — see DECISIONS.md.
 */
export async function bootstrapOrganizationForNewUser(userId: string, email: string): Promise<string> {
  const admin = createSupabaseAdminClient();

  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({ name: `${email}'s organization` })
    .select("id")
    .single();
  if (orgError) throw orgError;

  const { error: membershipError } = await admin
    .from("memberships")
    .insert({ org_id: org.id, user_id: userId, role: "ceo", area_ids: [] });
  if (membershipError) throw membershipError;

  return org.id;
}
