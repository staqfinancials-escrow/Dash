import { createSupabaseAdminClient } from "./supabase/admin";

export async function getOrgPackId(orgId: string): Promise<string> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.from("organizations").select("pack_id").eq("id", orgId).single();
  if (error) throw error;
  return data.pack_id ?? "lending";
}
