"use client";

import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import styles from "./login.module.css";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function signInWithGoogle() {
    setPending(true);
    setError(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          // access_type + prompt get a refresh token back on first consent,
          // which the callback route stores so the app can read this
          // organization's Google Sheet without a repeat sign-in.
          queryParams: { access_type: "offline", prompt: "consent" },
          scopes: "https://www.googleapis.com/auth/spreadsheets.readonly",
        },
      });
      if (error) {
        setError(error.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in is not configured yet.");
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <h1>Exec dashboard</h1>
      <p>Sign in with the Google account that owns your scorecard sheet.</p>
      <button className={styles.button} onClick={signInWithGoogle} disabled={pending}>
        {pending ? "Redirecting…" : "Sign in with Google"}
      </button>
      {error && <p className={styles.error}>⚠ {error}</p>}
    </main>
  );
}
