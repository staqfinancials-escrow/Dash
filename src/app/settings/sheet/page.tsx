import { redirect } from "next/navigation";
import { isAccountsConfigured } from "@/lib/supabase/admin";
import { getCurrentMembership } from "@/lib/auth";
import { getSheetConnection, setGoogleSheetId } from "@/lib/sheet-connections";
import { AccountHeader } from "@/components/AccountHeader";
import styles from "./sheet.module.css";

// Reads the session cookie to find the CEO's org — can't be prerendered.
export const instant = false;

export default async function SheetSettingsPage() {
  if (!isAccountsConfigured()) {
    redirect("/");
  }

  const membership = await getCurrentMembership();
  if (!membership || membership.role !== "ceo") {
    redirect("/");
  }

  const orgId = membership.orgId;
  const connection = await getSheetConnection(orgId);

  async function save(formData: FormData) {
    "use server";
    const sheetId = String(formData.get("sheetId") ?? "").trim();
    if (!sheetId) return;
    await setGoogleSheetId(orgId, sheetId);
    redirect("/settings/sheet");
  }

  return (
    <>
      <AccountHeader membership={membership} />
      <main className={styles.page}>
        <div className={styles.card}>
          <h1>Connect your Google Sheet</h1>
          <p>
            Share the sheet with <strong>{connection?.connectedEmail ?? membership.email}</strong> (already granted
            via your Google sign-in) and paste its ID below — the long id in the sheet&apos;s URL between{" "}
            <code>/d/</code> and <code>/edit</code>.
          </p>
          <form action={save} className={styles.form}>
            <input
              type="text"
              name="sheetId"
              defaultValue={connection?.googleSheetId ?? ""}
              placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
              className={styles.input}
            />
            <button type="submit" className={styles.button}>
              Save
            </button>
          </form>
          {connection?.googleSheetId && (
            <p className={styles.current}>
              <span className={styles.currentDot} aria-hidden="true" />
              Currently reading sheet: <code>{connection.googleSheetId}</code>
            </p>
          )}
        </div>
      </main>
    </>
  );
}
