import { createSupabaseAdminClient } from "./supabase/admin";

export interface SheetConnection {
  googleSheetId: string | null;
  connectedEmail: string;
  encryptedRefreshToken: string;
}

export async function getSheetConnection(orgId: string): Promise<SheetConnection | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("sheet_connections")
    .select("google_sheet_id, connected_email, encrypted_refresh_token")
    .eq("org_id", orgId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    googleSheetId: data.google_sheet_id,
    connectedEmail: data.connected_email,
    encryptedRefreshToken: data.encrypted_refresh_token,
  };
}

/** Sets which sheet to read, once the CEO has connected Google and knows the sheet's ID. */
export async function setGoogleSheetId(orgId: string, googleSheetId: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("sheet_connections")
    .update({ google_sheet_id: googleSheetId, updated_at: new Date().toISOString() })
    .eq("org_id", orgId);
  if (error) throw error;
}

export async function listOrgsWithSheetConnected(): Promise<{ orgId: string; connectedEmail: string }[]> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin
    .from("sheet_connections")
    .select("org_id, connected_email")
    .not("google_sheet_id", "is", null);
  if (error) throw error;
  return (data ?? []).map((row) => ({ orgId: row.org_id, connectedEmail: row.connected_email }));
}
