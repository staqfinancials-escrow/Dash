/**
 * Exchanges a stored Google refresh token for a short-lived access token.
 * This must use the same OAuth client (id + secret) that Supabase's Google
 * provider used to issue the token in the first place — see DECISIONS.md
 * for why that means the app needs its own copy of those credentials.
 */
export async function getAccessTokenFromRefreshToken(refreshToken: string): Promise<string> {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_OAUTH_CLIENT_ID / GOOGLE_OAUTH_CLIENT_SECRET are not set");
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });

  if (!response.ok) {
    throw new Error(`Google token refresh failed (${response.status}): ${await response.text()}`);
  }

  const json = (await response.json()) as { access_token: string };
  return json.access_token;
}
