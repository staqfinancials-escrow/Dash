import Link from "next/link";
import type { Membership } from "@/lib/auth";
import styles from "./AccountHeader.module.css";

/** Renders nothing when accounts aren't configured (local dev, unauthenticated). */
export function AccountHeader({ membership }: { membership: Membership | null }) {
  if (!membership) return null;

  return (
    <header className={styles.bar}>
      <div className={styles.inner}>
        <span className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true" />
          Exec dashboard
        </span>
        <div className={styles.right}>
          <span className={styles.email}>{membership.email}</span>
          {membership.role === "ceo" && (
            <Link href="/settings/sheet" className={styles.link}>
              Connect Google Sheet
            </Link>
          )}
          <form action="/auth/signout" method="post">
            <button type="submit" className={styles.signOut}>
              Sign out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
