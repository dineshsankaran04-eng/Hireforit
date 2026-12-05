import { NextResponse, type NextRequest } from "next/server";
import { pathAfterSignIn } from "@/lib/auth/after-sign-in";
import { safeNextPath } from "@/lib/auth/safe-next";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Where Google and email sign-in links land. Exchanges the one-time code for a
 * session cookie, then sends new people to onboarding and everyone else back to `next`.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNextPath(url.searchParams.get("next"));
  const code = url.searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      return NextResponse.redirect(new URL(await pathAfterSignIn(supabase, data.user.id, next), url.origin));
    }
  }
  return NextResponse.redirect(new URL(`/login?error=link&next=${encodeURIComponent(next)}`, url.origin));
}
