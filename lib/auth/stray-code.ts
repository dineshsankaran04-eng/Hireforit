/**
 * If Supabase cannot match an email link's return address to the allow-list, it
 * falls back to the bare Site URL with `?code=` on the home page. Left there, the
 * browser client quietly signs the person in and onboarding is skipped. This sends
 * such a visit through /auth/callback instead, so it follows the normal path.
 * Returns the callback URL to redirect to, or null when nothing needs doing.
 */
export function strayAuthCodeRedirect(url: URL): URL | null {
  if (url.pathname !== "/") return null;
  const code = url.searchParams.get("code");
  if (!code) return null;
  const target = new URL("/auth/callback", url.origin);
  target.searchParams.set("code", code);
  target.searchParams.set("next", "/");
  return target;
}
